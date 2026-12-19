'use strict'
const {chromium}=require('playwright')
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),{join}=require('../tools/settings.cjs')
;(async()=>{
 const b=await chromium.launch({channel:process.env.CHANNEL||'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:1280,height:820},offline:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push('External request')})
  await p.goto(pathToFileURL(join('play/cats.html')).href)
  await p.waitForFunction(()=>window.ready)
  const buttons=p.locator('[data-view]')
  const ids=await buttons.evaluateAll(items=>items.map(s=>s.dataset.view))
  for(const id of ids){
   await p.click('[data-view="'+id+'"]')
   if(id==='sit'){await p.click('#swat');await p.waitForTimeout(570)}
   await p.waitForTimeout(170)
   const report=await p.evaluate(()=>{
    const canvas=document.getElementById('model')
    const c=document.createElement('canvas');c.width=120;c.height=80
    const g=c.getContext('2d');g.drawImage(canvas,0,0,120,80)
    const data=g.getImageData(0,0,120,80).data
    let visible=0;for(let i=3;i<data.length;i+=4)if(data[i]>20)visible++
    return [canvas.width,canvas.height,visible]
   })
   console.log(id,report);assert(report[2]>90,'画面为空 '+id)
  }
  await p.click('#stone');await p.click('#lite')
  await p.click('#texts');await p.waitForSelector('#words[open]')
  await p.click('#exitWords')
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
