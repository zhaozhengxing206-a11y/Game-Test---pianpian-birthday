const {chromium}=require('playwright'),path=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');
process.chdir(path.resolve(__dirname,'..'))
require('node:fs').mkdirSync('.aitest',{recursive:true})
const file=pathToFileURL(path.resolve(process.argv[2]||'play/index.html')).href;
(async()=>{
 const browser=await chromium.launch({headless:true,channel:process.argv[3]||process.env.CHANNEL||'chrome'});
 try{
 const context=await browser.newContext({offline:true,viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 const errs=[];
 context.on('page',p=>p.on('pageerror',e=>errs.push(e.message)));
 await context.addInitScript(()=>{
  window.contexts=[];window.notesMade=0;window.meters=[];window.maximum=0;
  const Native=window.AudioContext;
  window.AudioContext=class extends Native{constructor(...args){super(...args);window.contexts.push(this)}};
  const link=AudioNode.prototype.connect;
  AudioNode.prototype.connect=function(other,...args){
   if(this instanceof OscillatorNode)++notesMade;
   if(other instanceof AudioDestinationNode){
    const meter=this.context.createAnalyser();meter.fftSize=2048;link.call(this,meter);window.meters.push(meter)
   }
   return link.call(this,other,...args)
  };
  setInterval(()=>{for(const m of meters){if(m.context.state!=='running')continue;
   const buf=new Float32Array(m.fftSize);m.getFloatTimeDomainData(buf);
   for(const f of buf)window.maximum=Math.max(maximum,Math.abs(f))}},30)
 });
 const start=async()=>{
  const p=await context.newPage();p.setDefaultTimeout(10000);await p.goto(file);await p.click('#start');await p.waitForSelector('#oasis.current');await p.waitForTimeout(520);return p;
 };
 const counts=async p=>p.evaluate(()=>({on:Score.on,active:contexts.filter(c=>c.state==='running').length,open:contexts.filter(c=>c.state!=='closed').length,ctx:contexts.length,peak:maximum,notes:notesMade,sound:document.getElementById('sound').getAttribute('aria-pressed')}));
 const quiet=async p=>{await p.waitForTimeout(160);const z=await counts(p);assert.equal(z.active,0);assert.equal(z.open,0);assert.equal(z.on,false);assert.equal(z.sound,'false');return z};
 const a=await start();
 const init=await counts(a);console.log('initial music',init);assert.equal(init.active,1);assert(init.peak>.005);
 await a.click('#sound');const muted=await quiet(a);
 await a.evaluate(()=>{window.maximum=0;Score.arpeggio([60,65,69,72]);Score.chime(67);Score.breeze();go('music',true)});
 await a.waitForTimeout(1100);
 await a.evaluate(()=>{songMode='free';document.getElementById('again').click()});
 await a.waitForTimeout(1400);let replay=await quiet(a);assert.equal(replay.notes,muted.notes);assert.equal(replay.peak,0);console.log('mute, chapter and replay',replay);
 await a.evaluate(()=>go('wish',true));await a.click('#choices button:first-child');await a.click('#blowBtn');await a.waitForSelector('#wish.granted');
 const blow=await quiet(a);assert.equal(blow.notes,muted.notes);console.log('mute during candle and fireworks',blow);
 for(let i=0;i<4;i++){
   await a.click('#sound');await a.waitForTimeout(145);let v=await counts(a);assert.equal(v.open,1);assert(v.peak>0);await a.click('#sound');await quiet(a)
 }
 await a.reload();await a.click('#start');const reloaded=await quiet(a);assert.equal(reloaded.ctx,0);console.log('muted after restart and reload',reloaded);
 await a.click('#sound');await a.waitForTimeout(180);
 await a.evaluate(()=>window.dispatchEvent(new Event('blur')));await a.waitForTimeout(120);assert.equal((await counts(a)).open,0);
 await a.evaluate(()=>window.dispatchEvent(new Event('focus')));await a.waitForTimeout(170);assert.equal((await counts(a)).active,1);
 const b=await start();await b.waitForTimeout(460);
 const dup=[await counts(a),await counts(b)];console.log('two tabs',dup);assert.equal(dup[0].open+dup[1].open,1);
 await b.click('#sound');await b.waitForTimeout(220);const after=[await counts(a),await counts(b)];console.log('two tabs after mute',after);assert.equal(after[0].open+after[1].open,0);
 await a.bringToFront();await a.waitForTimeout(210);assert.equal((await counts(a)).open,0);assert.deepEqual(errs,[]);console.log('AUDIO PASS');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
