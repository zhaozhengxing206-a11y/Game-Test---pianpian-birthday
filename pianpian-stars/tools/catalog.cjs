'use strict'
// XLSX is an optional editor. The build always reads config/*.json.
const fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto')
const {read,load,validate,fields,join,write,scenes,js}=require('./settings.cjs')
const groups=[
 ['文字和心愿','story','封面、彩蛋、五句祝福和心愿','config/story.json'],
 ['关卡和星座','journey','追星路线、蝶翼星点和点击位置','config/journey.json'],
 ['猫咪外形','cats','尾巴轮廓、毛量和角色比例','config/cats.json'],
 ['声音和节拍','music','音量、背景节奏和长按时长','config/music.json'],
 ['动效时序','effects','转场、烟花、蝶翼和吹蜡烛','config/effects.json'],
 ['分享信息','share','网站标题、简介和分享封面说明','config/share.json']
]
const catalog=cfg=>{
 const data=fields(validate(cfg))
 const tune=groups.map(([name,key,title,source])=>({
  name,key,title,source,head:['项目','当前值','单位','最小值','最大值','用途与限制','字段路径'],
  rows:data.filter(v=>v.id.startsWith(key+'.')).map(v=>[v.title,v.value,v.unit,v.min,v.max,v.note,v.id])
 }))
 const notes={name:'生日乐谱',key:'notes',title:'生日歌四句合奏与交互落点',source:'config/music.json',head:['音序','主音 MIDI','拍数','铃号','和声 MIDI','操作','乐句'],rows:cfg.music.notes.map((n,i)=>[i+1,n.midi,n.beats,n.bell,n.harmony,[5,11,18,24].includes(i)?'按住':i>=14&&i<18?'左滑或轻点':'轻点',i<6?1:i<12?2:i<19?3:4])}
 const artwork={name:'贴图索引',key:'images',title:'游戏用图与可编辑源文件',source:'config/assets.json',head:['标识','场景','宽度 px','高度 px','游戏文件','制作来源','用途'],rows:cfg.assets.map(a=>[a.id,a.scene,a.width,a.height,a.file,a.master,a.usage])}
 const flow={name:'场景索引',key:'scenes',title:'八个内部场景与单人流程',source:'config/journey.json 和 src/main.js',head:['场景','章节','底图','操作','进入条件','接续场景'],rows:scenes.map((name,i)=>[name,['封面','月牙泉','月牙泉','月牙泉','星空','音乐盒','许愿','烟花'][i],cfg.journey.backgrounds[name],['开始或打开纸星星彩蛋','轻点近景星星','点沙地或追亮星','选择一起看星星','点亮一侧，三花补齐另一侧','按提示弹琴，也可看示范','选心愿，点击吹灭','点烟花，保存合照或重玩'][i],['打开网页','选择出发','已捡第一颗星','已捡齐五颗','点击一起看星星','点亮五组星点并继续','完成四句后继续','两人睁眼后继续'][i],scenes[i+1]||'cover'])}
 const quick={name:'项目索引',key:'index',title:'翩翩的星星  资源与参数',source:'配置以 config 文件夹内的 JSON 为准。表格导入与回退见 docs/PARAMETERS.md。',head:['工作表','用途','对应文件','应用方式'],rows:[...tune,notes,artwork,flow].map(v=>[v.name,v.title,v.source,['images','scenes'].includes(v.key)?'查阅':'导入后重建'])}
 return [quick,...tune,notes,artwork,flow]
}
function csv(rows){
 const quote=s=>'"'+String(s).replaceAll('"','""')+'"'
 return '\ufeff'+rows.map(row=>row.map(quote).join(',')).join('\r\n')+'\r\n'
}
function countFiles(dir){
 return fs.readdirSync(join(dir),{withFileTypes:true})
  .filter(d=>!d.name.startsWith('.')&&!d.name.startsWith('~')&&!['Thumbs.db','desktop.ini','__pycache__','node_modules'].includes(d.name))
  .flatMap(d=>d.isDirectory()?countFiles(dir+'/'+d.name):d.isFile()?[dir+'/'+d.name]:[]).sort()
}
function guide(cfg){
 const books=[
  ['docs/DEPLOY.md','运行与迁移','直接试玩、手机预览、配置环境和迁移资料。'],
  ['AI_HANDOFF.md','AI 项目记忆','已定稿的体验、不可遗漏的动作和下一步检查。'],
  ['docs/LOGIC.md','代码与场景流程','从第一颗星追到生日烟花，定位每段脚本。'],
  ['docs/ART.md','美术与模型','原画、贴图、字体、光照烘焙和动作。'],
  ['docs/PARAMETERS.md','配置与改表','改文案、调整节奏，预检工作簿并导入。'],
  ['AGENTS.md','开发与验收','重建、测试、备份与发布边界。']
 ].map(([file,title,about])=>({file,title,about,body:read(file)}))
 return read('src/guide.html').replace('/*LIBRARY*/',()=>js({assets:cfg.assets,books}))
}
function exportsFor(cfg){
 const tables=catalog(cfg), list=fields(cfg)
 const names={'masters':'原画','web':'游戏图','atlas':'兼容图集','fonts':'字体与授权','ao':'猫咪遮蔽数据','share':'分享物料'}
 const records=['art','vendor','src','config','docs/images'].flatMap(countFiles).map(p=>{
   const parts=p.split('/'),b=fs.readFileSync(join(p))
   const group=names[parts[1]]||({'src':'运行与预览源码','vendor':'第三方库','config':'配置','docs':'验收参考'})[parts[0]]
   const a=cfg.assets.find(v=>v.file===p||v.master===p)
   const size=a&&p!=='src/cats/model.js'?a.width+' × '+a.height:''
   return [p,group,a?.id||'',size,b.length,crypto.createHash('sha256').update(b).digest('hex')]
 })
 return {'START.html':guide(cfg),'catalog/assets.csv':csv([['相对路径','类别','贴图 ID','像素尺寸','文件字节','SHA-256'],...records]),'catalog/parameters.csv':csv([['字段路径','项目','当前值','单位','下限','上限','用途与限制'],...list.map(v=>[v.id,v.title,v.value,v.unit,v.min,v.max,v.note])]),'catalog/music.csv':csv([tables[7].head,...tables[7].rows])}
}
function generate(cfg=load()){
 const result=exportsFor(cfg)
 for (const [k,v] of Object.entries(result))write(k,v)
 console.log('已导出资源清单、参数和乐谱。参数项 '+fields(cfg).length+'，旋律 '+cfg.music.notes.length+' 音。')
}
if(require.main===module){
 const cfg=load()
 if(process.argv.includes('--describe'))console.log(JSON.stringify(catalog(cfg)))
 else generate(cfg)
}
module.exports={catalog,exportsFor,generate}
