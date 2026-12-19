const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),{pathToFileURL}=require('url'),assert=require('node:assert/strict');
process.chdir(path.resolve(__dirname,'..'))
require('node:fs').mkdirSync('.aitest',{recursive:true})
;(async()=>{
 const b=await chromium.launch({channel:process.env.CHANNEL||'chrome',headless:true})
 try{
 const page=await b.newPage({viewport:{width:393,height:852},offline:true,hasTouch:true,isMobile:true});page.setDefaultTimeout(17000)
 const err=[];page.on('pageerror',e=>err.push(e.message))
 const f=path.resolve(process.argv[2]||'play/index.html')
 await page.goto(pathToFileURL(f).href)
 await page.tap('#start');await page.waitForSelector('#oasis.current');await page.tap('#routeBtn');await page.tap('[data-jump=music]');await page.waitForSelector('#music.current')
 await page.waitForTimeout(480);
 await page.tap('#b0');await page.tap('#b0');await page.tap('#assist');await page.waitForFunction(()=>songMode==='answer')
 assert.equal(await page.evaluate(()=>noteStep),2)
 const expect=await page.evaluate(()=>tune);
 await page.evaluate(()=>{const run=Score.duet;window.played=[];Score.duet=(n,...a)=>{window.played.push(n);return run(n,...a)}})
 for(let i=2;i<25;i++){
   const k=await page.evaluate(()=>keys[noteStep]);
   if(i===5){await page.keyboard.down('3');await page.waitForTimeout(80);await page.evaluate(()=>showRoute());await page.keyboard.up('3');await page.waitForTimeout(700);
   assert.equal(await page.evaluate(()=>noteStep),5);await page.tap('#closeDlg');await page.evaluate(()=>played.pop())}
   await page.tap('#b'+k)
   if([5,11,18,24].includes(i)){if(await page.evaluate(()=>noteStep)===i){await page.tap('#b'+k);await page.evaluate(()=>played.pop())}}
 }
 assert.equal(await page.evaluate(()=>songMode),'free')
 assert.deepEqual(await page.evaluate(()=>played),expect.slice(2))
 await page.evaluate(()=>played.length=0);await page.tap('#again');await page.waitForFunction(()=>songMode==='free')
 assert.deepEqual(await page.evaluate(()=>played),expect)
 await page.tap('#retry');assert.deepEqual(await page.evaluate(()=>[songMode,noteStep,hold]),['answer',0,null])
 await page.tap('#assist');await page.tap('#routeBtn');await page.tap('[data-jump=wish]');await page.waitForSelector('#wish.current');await page.waitForTimeout(680)
 assert.equal(await page.evaluate(()=>hold),null)
 assert.deepEqual(err,[])
 console.log('PASS. Demo resumes, cancelling hold, 25 pitches, full playback, retry, change chapters.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
