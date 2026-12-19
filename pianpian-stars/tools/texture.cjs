// Export a named master to WebP without editing the original art.
'use strict'
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path')
const {join,load,write}=require('./settings.cjs')
const [key,flag]=process.argv.slice(2)
const asset=load().assets.find(a=>a.id===key&&a.master.startsWith('art/masters/'))
if(!asset||!/^art\/masters\/[\w-]+\.png$/.test(asset.master)||!/^art\/web\/[\w-]+\.webp$/.test(asset.file)||flag&&flag!=='--write')throw Error('用法 node tools/texture.cjs hero [--write]')
;(async()=>{
 const b=await chromium.launch({channel:process.env.CHANNEL||'chrome',headless:true})
 try{
  const p=await b.newPage({offline:true})
  const url=await p.evaluate(async src=>{
   const img=new Image();img.src=src;await img.decode()
   const {naturalWidth:w,naturalHeight:h}=img
   if(w!==941||h!==1672)throw Error('需要 941 × 1672 的 PNG。请先核对画面裁切和热点。')
   const c=document.createElement('canvas');c.width=w;c.height=h
   c.getContext('2d').drawImage(img,0,0)
   return c.toDataURL('image/webp',.9)
  },'data:image/png;base64,'+fs.readFileSync(join(asset.master)).toString('base64'))
  if(!url.startsWith('data:image/webp;'))throw Error('当前浏览器不能编码 WebP')
  const out=flag==='--write'?asset.file:'.aitest/'+key+'.webp'
  if(flag==='--write'&&fs.existsSync(join(out)))write('.aitest/textures/'+Date.now()+'-'+path.basename(out),fs.readFileSync(join(out)))
  write(out,Buffer.from(url.split(',')[1],'base64'))
  console.log(out)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
