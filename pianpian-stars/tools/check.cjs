'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const {load,read,validate,join,fields,scenes}=require('./settings.cjs')
const {assemble,site,compileCats}=require('./build.cjs')
const {exportsFor}=require('./catalog.cjs')
const cfg=validate(load()),result=assemble(cfg)
const same=(f,content)=>{
 const a=read(f),b=content.replace(/\r\n/g,'\n')
 assert(a===b,'需要重建 '+f+'。运行 node tools/build.cjs 和 node tools/catalog.cjs')
}
same('play/index.html',result.page)
same('play/cats.html',result.studio)
for(const [f,body] of Object.entries(exportsFor(cfg)))same(f,body.replace(/^\uFEFF/,''))
for(const k of scenes)assert(result.page.includes('class="scene'+(k==='cover'?' current':'')+'" id="'+k+'"')||result.page.includes('id="'+k+'" class="scene'),'缺少场景 '+k)
for(const [f,out] of Object.entries(result)){
 assert(!/file:\/\/\/|[A-Z]:[\\/]Users[\\/]|\\AppData\\|"prompts"\s*:/i.test(out),f+' 夹带原机路径或私人制作说明')
 assert(!out.includes('/*PLAN*/'))
 assert(out.includes('tailSkin[17]')&&out.includes('foreSkin[17]')&&out.includes('LIVE_TAIL'),f+' 骨骼缺失')
}
const base='https://example.org/game/sandbox/'
const deployment=site(result.page,cfg,base)
assert(deployment.includes(base+'share-cover.jpg')&&deployment.includes('property="og:url" content="'+base+'"'))
assert(deployment.slice(deployment.indexOf('<style>'))===result.page.slice(result.page.indexOf('<style>')))
for(const n of ['ZCOOLKuaiLe','MaShanZheng']){
 assert(fs.readFileSync(join('art/fonts/'+n+'.woff2')).subarray(0,4).toString()==='wOF2')
 assert(fs.statSync(join('art/fonts/'+n+'.ttf')).size>100000)
}
const S=require('../vendor/three.min.js')
const kitten=new Function('PP',compileCats()+'\nreturn kitten')(cfg)
let samples=0
for(const [id,seated,lite] of [['ao',false,false],['ao-low',false,true],['ao-still',true,false],['ao-sit',true,true]]){
 const ao=JSON.parse(read('art/ao/'+id+'.json'))
 for(const cal of [false,true]){
  const a=kitten(S,new S.Scene(),cal,{lite,seated,quality:0,grain:{},clay:{}},ao[+cal])
  for(const [key,mesh] of Object.entries(a.parts)){
   const expected=mesh.geometry.attributes.position.count
   const got=Buffer.from(ao[+cal][key]||'','base64').length
   assert.equal(got,expected,id+' / '+key+' 网格已变，请重新烘焙')
  }
  assert.equal(a.flexible.matrices.length,17)
  if(seated)assert.equal(a.reachRig.matrices.length,17)
  for(let i=0;i<=180;i++){
   const t=i/60,r=Math.sin(i*Math.PI/180)**2
   a.pose(t,seated?Math.PI:-1,!!seated?0:r,false,0,{phase:t*5,reach:seated?r:0,pawAim:.2,lag:.03})
   a.main.updateMatrixWorld(true)
   for(const mat of a.flexible.matrices)assert(mat.elements.every(Number.isFinite),'尾巴的变换矩阵无效')
   samples++
  }
 }
}
for(const [key,change] of [
 ['wishes',q=>q.story.wishes.pop()],['notes',q=>q.music.notes[2].bell=7],
 ['slots',q=>q.journey.walk[0].x=0],['sequence',q=>q.effects.candle.awake=1],
 ['tail',q=>q.cats.tailProfile[0]=1.2],['wing',q=>q.journey.wingPoints[1]=q.journey.wingPoints[0]]
]){
 const copy=structuredClone(cfg);change(copy);assert.throws(()=>validate(copy),'校验未捕获 '+key)
}
for(const f of ['qa','tools','src','src/cats','src/studio'])for(const n of fs.readdirSync(join(f))){
 if(/\.(?:cjs|js)$/.test(n))new vm.Script(read(f+'/'+n),{filename:f+'/'+n})
}
console.log('已验证 '+scenes.length+' 个场景、'+cfg.assets.length+' 张游戏贴图、'+fields(cfg).length+' 个参数、'+cfg.music.notes.length+' 个音和 '+samples+' 个模型姿态。')
console.log('两份离线页面、配置和资源清单一致。')
