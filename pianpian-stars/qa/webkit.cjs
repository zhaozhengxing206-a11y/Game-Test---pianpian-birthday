const {webkit}=require('playwright'),assert=require('node:assert/strict'),path=require('path'),{pathToFileURL}=require('url')
process.chdir(__dirname)
require('node:fs').mkdirSync('../.aitest',{recursive:true})
;(async()=>{
 const browser=await webkit.launch({headless:true});
 try{
 for(const [width,height] of [[390,844],[360,640]]){
  const p=await browser.newPage({isMobile:true,hasTouch:true,deviceScaleFactor:1,viewport:{width,height}});
  let faults=[];
  await p.route(/^https?:/,route=>{faults.push('network request');return route.abort()});
  p.on('pageerror',e=>{console.log(e.message);faults.push(e.message)})
  p.on('console',m=>{if(m.type()==='error')console.log('error',m.text().slice(0,180))})
  p.setDefaultTimeout(12500)
  const tap=x=>p.tap(x),shot=x=>p.screenshot({path:'../.aitest/wk-'+width+'-'+x+'.jpg',quality:95});
  const wait=async x=>{await p.waitForSelector('#'+x+'.current');await p.waitForTimeout(318)};
  try{
  await p.goto(pathToFileURL(path.resolve('../play/index.html')).href);
  await p.evaluate(()=>document.fonts.ready);await tap('#start');await wait('oasis');
  console.log('WebKit',browser.version(),width,await p.evaluate(()=>[World.engine,Score.on]));
  await shot('oasis');await tap('#firstStar');await wait('walk')
  for(let i=2;i<=5;i++){
   await p.waitForSelector('#seekStar:visible');await tap('#seekStar');await p.waitForFunction(n=>World.count===n,i)
  }
  await wait('run');await shot('run');await tap('#look');await wait('stars');
  for(const i of [0,1,2,3,4]){await tap('#s1-'+i);await p.waitForTimeout(251);if(i===2)await shot('paw')}
  await p.waitForSelector('#constellation.complete');await p.waitForTimeout(1628);await shot('name');
  await tap('#toMusic');await wait('music');await p.waitForTimeout(1378);await tap('#routeBtn');await tap('[data-jump=wish]');await wait('wish');
  assert.equal(await p.locator('#choices button').count(),11)
  console.log('Wishes',await p.evaluate(()=>[choices.scrollHeight,choices.clientHeight,scrollCue.hidden,choices.children[0].clientHeight]))
  await tap('#choices button:nth-child(1)');await tap('#choices button:nth-child(4)');
  const node=p.locator('#choices button:nth-child(11)');
  await node.evaluate(n=>n.scrollIntoView({block:'nearest'}));await p.waitForTimeout(473);await node.tap();
  assert.equal(await p.locator('#choices [aria-pressed=true]').count(),3);
  await p.waitForTimeout(625);await shot('wish');await tap('#blowBtn');await p.waitForSelector('#artLayer.awake');
  await tap('#toLights');await wait('lights');await tap('#restart');await wait('cover');
  assert.deepEqual(faults,[]);console.log('PASS',width,height)
  }catch(e){await shot('error').catch(()=>{});throw e}finally{await p.close()}
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
