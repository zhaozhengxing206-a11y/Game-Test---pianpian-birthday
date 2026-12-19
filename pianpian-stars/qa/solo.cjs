const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),{pathToFileURL}=require('url'),assert=require('assert/strict')
process.chdir(path.resolve(__dirname,'..'))
require('node:fs').mkdirSync('.aitest',{recursive:true})
const story=require('../config/story.json')
const load=pathToFileURL(path.resolve(process.argv[2]||'play/index.html')).href
async function check(browser,width,height,touch,fallback,reduce=false){
 const c=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?2:1,offline:true,acceptDownloads:true,reducedMotion:reduce?'reduce':'no-preference'})
 const p=await c.newPage();p.setDefaultTimeout(18000)
 const key=width+'x'+height+(fallback?'2D':'3D');let errors=[],external=[]
 p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/https?:/.test(r.url().slice(0,6)))external.push(r.url())})
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
 await p.addInitScript(()=>{const orig=AudioNode.prototype.connect;window.audioPeak=0;window.voiceCount=0;AudioNode.prototype.connect=function(dest,...args){if(this instanceof OscillatorNode)window.voiceCount++;if(dest instanceof AudioDestinationNode){const an=this.context.createAnalyser();an.fftSize=1024;const buf=new Float32Array(an.fftSize);orig.call(this,an);orig.call(an,dest);setInterval(()=>{an.getFloatTimeDomainData(buf);window.audioPeak=Math.max(window.audioPeak,...buf)},70);return dest}return orig.call(this,dest,...args)}})
 const click=async q=>{if(touch)await p.tap(q);else await p.click(q)}
 const wait=async s=>{await p.waitForSelector('#'+s+'.current');await p.waitForFunction(()=>!changing);await p.waitForTimeout(reduce?40:375);assert.equal(await p.locator('#game').getAttribute('data-scene'),s)}
 const shot=async s=>p.screenshot({path:'.aitest/play-'+key+'-'+s+'.jpg',quality:86})
 try{
 if(fallback)await p.addInitScript(()=>{const orig=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...a){if(/^webgl/.test(kind))return null;return orig.call(this,kind,...a)}})
 await p.goto(load);await p.evaluate(()=>document.fonts.ready);await wait('cover')
 assert.equal(await p.locator('#cover h1 span').count(),5)
 await click('#plush');assert(await p.locator('#dlg').isVisible());const words=await p.locator('#inside').innerText();for(const line of [story.note.title,...story.note.p.flatMap(t=>t.split('\n')),story.note.cta])assert.ok(words.includes(line));await shot('words');if(fallback)await click('#closeDlg')
 assert.equal((await p.locator('.dedication').first().innerText()).trim(),story.dedication);assert.equal(await p.locator('#artLayer img').evaluate(e=>e.complete&&e.naturalWidth>0),true)
 await click(fallback?'#start':'#got');await wait('oasis');await shot('oasis');await click('#firstStar');await wait('walk');assert.equal(await p.locator('#pockets svg').count(),5);assert.equal(await p.locator('#pockets .found').count(),1)
 const eng=await p.evaluate(()=>World.engine);console.log(key,eng)
 assert.equal(eng,fallback?'canvas':'webgl');await shot('walk')
 assert(await p.evaluate(()=>Score.on))
 await click('#sound');assert(!await p.evaluate(()=>Score.on));await click('#sound')
 if(!fallback){await click('#routeBtn');assert.equal(await p.locator('.routeList button').count(),6);await click('#closeDlg')}
 const bb=await p.locator('#game').boundingBox()
 const pointClick=async(x,y)=>{let X=bb.x+bb.width*x,Y=bb.y+bb.height*y;if(touch)await p.touchscreen.tap(X,Y);else await p.mouse.click(X,Y)}
 await pointClick(.42,.751);await p.waitForTimeout(480);
 for(let i=2;i<=5;i++){
    await p.waitForSelector('#seekStar:visible')
    const sx=await p.locator('#seekStar').boundingBox()
    if(touch)await p.touchscreen.tap(sx.x+sx.width*.5,sx.y+sx.height*.5);else await p.mouse.click(sx.x+sx.width*.5,sx.y+sx.height*.5)
    await p.waitForFunction(n=>World.count===n,i);assert.equal(await p.locator('#pockets .found').count(),i);if(i<5)assert.equal(await p.evaluate(()=>scene),'walk');await p.waitForTimeout(842);await shot('grab'+i)
 }
 await wait('run');assert.equal(await p.locator('#run h2').innerText(),'五颗星，集齐了');assert.equal(await p.locator('#pockets .found').count(),5);await shot('run');await click('#look');await wait('stars');await shot('stars');assert.equal(await p.locator('#starHelp').textContent(),'请点亮星星，另一边交给我')
 for(let i of [2,1,3,0,4])await click('#s1-'+i)
 await p.waitForSelector('#toMusic:visible');assert.equal(await p.locator('.point.done').count(),10)
 assert.equal(await p.locator('#starTitle').textContent(),'翩翩');await shot('name')
 await click('#toMusic');await wait('music');assert.equal(await p.locator('#musicTitle').textContent(),'会唱歌的星星')
 await p.waitForFunction(()=>songMode==='answer')
 const expectStep=async n=>assert.equal(await p.evaluate(()=>noteStep),n)
 await shot('listen')
 await click('#b1');await expectStep(0)
 await click('#assist');assert.equal(await p.evaluate(()=>songMode),'demo')
 await p.waitForTimeout(250);await click('#assist');await expectStep(0)
 await click('#piano .aimed');await expectStep(1)
 for(const k of [0,1,0,3])await click('#b'+k)
 await expectStep(5)
 await click('#b2');await expectStep(5);await click('#b2');await expectStep(6)
 for(const k of [0,0,1,0,4])await click('#b'+k)
 await expectStep(11)
 const spot=async k=>{let b=await p.locator('#b'+k).boundingBox();return [b.x+b.width*.5,b.y+b.height*.46]}
 const cdp=touch?await c.newCDPSession(p):null;
 const move=async (type,k)=>{
  const [x,y]=await spot(k);
  if(touch){await cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:type==='End'?[]:[{x,y}]});return}
  if(type!=='End')await p.mouse.move(x,y);
  if(type==='Start')await p.mouse.down();if(type==='End')await p.mouse.up()
 }
 await move('Start',3);await p.waitForTimeout(270);await shot('hold');await p.waitForFunction(()=>noteStep===12);await move('End',3);
 await click('#b0');await click('#b0');await expectStep(14)
 await p.waitForTimeout(490);await shot('glide');await move('Start',4);
 if(!fallback){await move('Move',3);await p.waitForTimeout(105);await move('Move',2);await p.waitForTimeout(96);await shot('playing')}
 await move('Move',0);await p.waitForFunction(()=>noteStep===19);await move('End',0)
 for(const k of [4,4,3,1,2])await click('#b'+k)
 await expectStep(24);await p.keyboard.down('2');await p.waitForFunction(()=>noteStep===25);await p.keyboard.up('2');
 await p.waitForSelector('#toWish:visible');assert.equal(await p.evaluate(()=>songMode),'free');await p.waitForTimeout(530);await shot('musicDone')
 if(!fallback){
  await click('#again');assert.equal(await p.evaluate(()=>songMode),'replay');await click('#b1');assert.equal(await p.evaluate(()=>songMode),'free')
  await click('#sound');assert.equal(await p.evaluate(()=>Score.on),false);const old=await p.evaluate(()=>voiceCount);await click('#again');assert.equal(await p.evaluate(()=>songMode),'replay');await p.waitForTimeout(485);assert.equal(await p.evaluate(()=>Score.on),false);assert.equal(await p.evaluate(()=>voiceCount),old);await click('#again');await click('#sound')
 }
 await click('#toWish');await wait('wish');
 const lit=async()=>assert(await p.evaluate(()=>getComputedStyle(document.querySelector('.flame')).opacity==='1'&&document.querySelector('#wick').className===''&&getComputedStyle(document.querySelector('.flame')).height!=='0px'))
 await lit();assert(await p.locator('#blowBtn').isDisabled());
 const wishStrings=await p.locator('#choices button:visible').allTextContents();for(const txt of ['年收入翻倍','组建自己的团队','让好项目主动找上门'])assert(wishStrings.includes(txt));assert.equal(await p.getByText('做出自己的代表作').count(),0);await click('#wick');await lit()
 assert.equal(await p.locator('#choices button:visible').count(),11);assert.equal(await p.locator('#flipWishes').count(),0);
 await click('#allWishes');assert.equal(await p.locator('#choices [aria-pressed=true]').count(),11);
 await click('#allWishes');assert(await p.locator('#blowBtn').isDisabled());await lit();
 for(let n=1;n<=11;n++){
  const target=p.locator('#choices button:nth-child('+n+')');
  await target.evaluate(b=>b.scrollIntoView({block:'nearest'}));await p.waitForTimeout(63);
  await click('#choices button:nth-child('+n+')');await lit();assert.equal(await p.locator('#choices [aria-pressed=true]').count(),n)
 }
 assert.equal(await p.locator('#wishHint').innerText(),'已选 11 / 11 个心愿');
 await click('#choices button:nth-child(9)');assert.equal(await p.locator('#choices [aria-pressed=true]').count(),10);
 await p.locator('#choices').evaluate(el=>el.scrollTop=0);await p.waitForTimeout(130);
 await click('#choices button:nth-child(3)');assert.equal(await p.locator('#choices [aria-pressed=true]').count(),9);
 assert.equal(await p.locator('#choices button:nth-child(9)').getAttribute('aria-pressed'),'false');
 assert.equal(await p.locator('#choices button:nth-child(11)').getAttribute('aria-pressed'),'true');
 await p.waitForTimeout(fallback?700:2345);await lit();await shot('selected')
 await click(fallback?'#blowBtn':'#wick');await p.waitForSelector('#artLayer.blowing');await p.waitForSelector('#wick.out');await p.waitForSelector('#artLayer.awake');await p.waitForTimeout(620);
 assert.equal(await p.locator('#wick .flame').evaluate(el=>getComputedStyle(el).opacity),'0')
 assert.equal(await p.locator('img.awake').evaluate(el=>el.complete&&+getComputedStyle(el).opacity===1),true);await shot('opened');
 await click('#toLights');await wait('lights')
 await pointClick(.5,.36);await p.waitForTimeout(620);await shot('flares')
 const saving=p.waitForEvent('download');await click('#save');const dl=await saving;assert(dl.suggestedFilename().includes('合照'));console.log('Photo',dl.suggestedFilename(),fs.statSync(await dl.path()).size)
 await p.locator('#keptPic').evaluate(el=>el.decode());assert.deepEqual(await p.locator('#keptPic').evaluate(el=>[el.naturalWidth,el.naturalHeight]),[1080,1920]);
 await shot('photo');await click('#closeDlg');
 await click('#routeBtn');await click('[data-jump=wish]');await wait('wish');await lit();assert.equal(await p.locator('#choices [aria-pressed=true]').count(),0);assert.equal(await p.locator('#choices').evaluate(e=>e.scrollTop),0);assert.equal(await p.locator('#wishHint').innerText(),'心愿可多选');
 await click('#routeBtn');await click('[data-jump=lights]');await wait('lights');await click('#restart');await wait('cover');
 const metrics=await p.evaluate(()=>({audioPeak:window.audioPeak,notes:window.voiceCount,missing:[...document.querySelectorAll('[id]')].filter(e=>e.id==='letter').length}))
 assert(metrics.notes>15&&metrics.audioPeak>.0001);assert.equal(metrics.missing,0);
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);console.log(key,'PASS',metrics);
 }catch(e){await shot('error');console.log('errors',errors);throw e}finally{await c.close()}
}
;(async()=>{const b=await chromium.launch({channel:process.argv[3]||process.env.CHANNEL||'chrome',headless:true,args:['--enable-unsafe-swiftshader']});try{
 if(process.argv[4]==='mobile')await check(b,390,844,true,false);else await Promise.all([check(b,390,844,true,false),check(b,360,640,true,true,true),check(b,1280,850,false,false)])
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
