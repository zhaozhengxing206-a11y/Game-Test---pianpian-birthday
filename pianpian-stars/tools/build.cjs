'use strict'
const fs=require('node:fs'), path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict')
const {read,write,load,join,validate,esc,js}=require('./settings.cjs')
const b64=f=>fs.readFileSync(join(f)).toString('base64')
const inject=(s,items)=>{
 for (const [key,value] of Object.entries(items)){
  assert(s.includes(key),'模板缺少 '+key)
  s=s.replace(key,()=>value)
 }
 return s
}
const compileCats=()=>['model','surface','groom','rig'].map(k=>read('src/cats/'+k+'.js')).join('\n')
const three=()=>{const src=read('vendor/three.min.js');const pos=src.indexOf('/**');assert(pos>=0);return '!'+src.slice(pos)}
function assemble(cfg=load()){
 const {story,journey,music,effects,cats,assets}=validate(cfg)
 const a=Object.fromEntries(assets.map(v=>[v.id,'data:image/webp;base64,'+b64(v.file)]))
 const rig=compileCats()
 const scene=inject(read('src/world.js'),{'/*RIG*/':rig,'null/*PACK*/':read('art/ao/ao-low.json'),'null/*SEATED*/':read('art/ao/ao-sit.json')})
 const licenses=[],mit=read('vendor/three-MIT.txt')
 let css=inject(read('src/design.css'),{'{{flapSeconds}}':String(effects.flapSeconds),'{{flapDelay}}':String(effects.flapDelay)})
 for(const [name,alias] of [['ZCOOLKuaiLe','Round'],['MaShanZheng','Ink']]){
   licenses.push(read('art/fonts/'+name+'-OFL.txt'))
   css='@font-face{font-family:'+alias+';src:url(data:font/woff2;base64,'+b64('art/fonts/'+name+'.woff2')+') format("woff2");font-display:swap}\n'+css
 }
 const t=story.note,htmlText=s=>esc(s).replace(/\r?\n/g,'<br>')
 const secret='<svg class="emblem" aria-hidden="true"><use href="#clothstar"/></svg><h2>'+htmlText(t.title)+'</h2>'+t.p.map(v=>'<p>'+htmlText(v)+'</p>').join('')+'<button class="primary" id="got">'+htmlText(t.cta)+'</button>'
 const main=inject(read('src/main.js'),{'/*CONCERT*/':read('src/song.js'),'null/*NOTE*/':js(secret)})
 const page=inject(read('src/page.html'),{
  '{{dedication}}':esc(story.dedication),'{{opening}}':esc(story.opening),'{{wishPrompt}}':esc(story.wishPrompt),
  '{{granted}}':esc(story.granted),'{{fireHelp}}':esc(story.fireHelp),
  '{{wishes}}':story.wishes.map(s=>'<button>'+esc(s)+'</button>').join('\n    '),
  '/*STYLE*/':css,'/*THREE*/':three(),'/*PLAN*/':js({story,journey,music,effects,cats}),
  '/*ART*/':js(a),'/*WORLD*/':scene,'/*SCORE*/':read('src/score.js'),'/*EFFECTS*/':read('src/effects.js'),
  '/*MAIN*/':read('src/sparks.js')+'\n'+main,
  '<!--CREDITS-->':'<script type="application/json" id="art-notes">'+js({name:'翩翩的星星',medium:'Original solo birthday game. Illustrated backgrounds, procedural kittens and Web Audio.',fonts:licenses,three:mit})+'</script>'
 })
 const studio=inject(read('src/studio/preview.html'),{
  '/*WORDS*/':js([t]),'/*PLAN*/':js({cats}),'/*STYLE*/':read('src/studio/preview.css'),
  '/*ART*/':a.chase.split(',')[1],'/*THREE*/':'/*'+mit+'*/\n'+three(),
  '/*BAKE*/':read('art/ao/ao.json'),'/*LOW*/':read('art/ao/ao-low.json'),'/*PERCH*/':read('art/ao/ao-still.json'),'null/*SEATED*/':read('art/ao/ao-sit.json'),
  '/*FILES*/':rig+'\n'+['stage','scene','controls'].map(k=>read('src/studio/'+k+'.js')).join('\n')
 })
 for (const [name,out] of Object.entries({page,studio})){
  const missing=out.match(/\/\*(?:WORDS|STYLE|FILES|PLAN|ART|PERCH|SEATED|BAKE|RIG|MAIN|CONCERT|EFFECTS|SCORE|THREE|WORLD|NOTE|PACK)\*\/|\{\{\w+\}\}/)
  assert(!missing,name+' 未替换项目 '+missing?.[0])
  for(const m of out.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(m[1],{filename:name+'.js'})
  assert(!/<(?:script|img|link)\b[^>]*\b(?:src|href)=["']https?:/i.test(out),'离线版引用了外部文件')
 }
 return {page,studio}
}
function site(page,cfg,url){
 const u=new URL(url)
 assert(u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!u.hash&&u.pathname.endsWith('/'),'请输入以 / 结束的 HTTPS 目录地址')
 const s=cfg.share, meta={type:'website',locale:'zh_CN',site_name:s.siteName,title:s.title,description:s.description,url:u.href,image:new URL('share-cover.jpg',u).href,'image:type':'image/jpeg','image:width':512,'image:height':512,'image:alt':s.alt}
 const tags=['<title>'+esc(s.title)+'</title>','<meta name="description" content="'+esc(s.description)+'">','<link rel="canonical" href="'+esc(u.href)+'">',
 ...Object.entries(meta).map(([k,v])=>'<meta property="og:'+k+'" content="'+esc(v)+'">'),'<link rel="image_src" href="'+esc(meta.image)+'">','<link rel="apple-touch-icon" href="./share-cover.jpg">','<link rel="icon" sizes="512x512" type="image/jpeg" href="./share-cover.jpg">'].join('\n')
 return page.replace(/<title>[\s\S]*?(?=<style>)/,()=>tags+'\n')
}
function build(cfg=load(),siteUrl){
 const {page,studio}=assemble(cfg),online=siteUrl?site(page,cfg,siteUrl):null
 write('play/index.html',page);write('play/cats.html',studio)
 if(online){write('site/index.html',online);write('site/share-cover.jpg',fs.readFileSync(join('art/share/share-cover.jpg')))}
 console.log('已重建 play/index.html ('+Buffer.byteLength(page)+' B) 和 play/cats.html ('+Buffer.byteLength(studio)+' B)')
 if(online)console.log('已在 site/ 生成站点文件。未上传。')
 return {page,studio}
}
module.exports={assemble,site,build,compileCats}
if(require.main===module) {
 const args=process.argv.slice(2)
 assert(args.length===0||(args.length===2&&args[0]==='--site'),'node tools/build.cjs [--site https://example.org/folder/]')
 build(load(),args[1])
}
