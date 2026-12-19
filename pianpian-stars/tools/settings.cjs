// Authoritative inputs live in config/. This module is used by build, verification and table export.
'use strict'
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict')
const base = path.resolve(__dirname, '..')
const join = file => path.join(base, file)
const read = file => fs.readFileSync(join(file), 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g,'\n')
const keys = ['assets','story','journey','cats','music','effects','share']
const load = (dir=join('config')) => Object.fromEntries(keys.map(k => [k, JSON.parse(fs.readFileSync(path.join(dir,k+'.json'),'utf8').replace(/^\uFEFF/,''))]))
function write(file, value) {
 const target = join(file)
 fs.mkdirSync(path.dirname(target),{recursive:true})
 fs.writeFileSync(target,value)
}
const esc = s => String(s).replace(/[&<>"']/g, x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
const js = s => JSON.stringify(s).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029')
const scenes=['cover','oasis','walk','run','stars','music','wish','lights']
const artIDs=['hero','chase','box','wish','blow','rise','awake','moon','cat0','cat1']
function sizeWebP(b) {
 assert(b.toString('ascii',0,4)==='RIFF' && b.toString('ascii',8,12)==='WEBP','需要有效的 WebP')
 const name=b.toString('ascii',12,16)
 if(name==='VP8X')return [1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)]
 if(name==='VP8L'){const bits=b.readUInt32LE(21);return [(bits&16383)+1,((bits>>>14)&16383)+1]}
 assert.equal(name,'VP8 '); return [b.readUInt16LE(26)&16383,b.readUInt16LE(28)&16383]
}
// Each field has one stable key and one writing location. This is also the spreadsheet contract.
function fields(cfg) {
 const result=[]
 function item(id,title,unit,min,max,note,type='number'){
   const value=id.split('.').reduce((o,k)=>o?.[k],cfg)
   if(type==='text'){
     assert(typeof value==='string' && value.trim().length>0 && [...value].length<=max && !/[<>\x00-\x08\x0b-\x1f]/u.test(value),id+' 必须为 1 到 '+max+' 字的纯文本')
   } else assert(typeof value==='number' && Number.isFinite(value) && value>=min && value<=max && (type!=='int'||Number.isInteger(value)),id+' 应在 '+min+' 到 '+max+' 之间'+(type==='int'?'，取整数':''))
   result.push({id,title,value,unit,min,max,note,type})
 }
 const txt=(k,t,n,help)=>item(k,t,'字',1,n,help,'text')
 for(const [k,t,n] of [['dedication','封面题签',18],['opening','开场白',24],['note.title','纸星星标题',14],['note.p.0','纸星星第一段',40],['note.p.1','纸星星第二段',70],['note.cta','彩蛋按钮',10],['starHelp','星座操作提示',24],['afterStars','星座完成提示',18],['wishPrompt','许愿标题',20],['granted','吹烛祝福',30],['fireHelp','烟花操作提示',20]])txt('story.'+k,t,n,k==='note.p.1'?'允许单元格内换行':'按竖屏留白控制字数')
 for(let i=0;i<5;i++)txt('story.blessings.'+i,'第 '+(i+1)+' 颗星',26,i===4?'集齐后停留在画面中':'收集后的陪伴文案')
 for(let i=0;i<cfg.story.wishes.length;i++)txt('story.wishes.'+i,'心愿 '+String(i+1).padStart(2,'0'),12,'双列显示，可多选和全选')
 for(const [k,t] of [['x','水平'],['y','高度'],['z','纵深'],['amplitude','上下浮动幅度']]){
   const [a,b]=({x:[-.5,.5],y:[.12,.6],z:[1,1.8],amplitude:[0,.1]})[k]
   item('journey.first.'+k,'首颗星'+t,'场景单位',a,b,'首颗星由近景相机投影')
 }
 cfg.journey.walk.forEach((p,i)=>{
  item('journey.walk.'+i+'.x','第 '+(i+2)+' 颗星横坐标','画宽比例',.14,.86,'从画面左侧量起')
  item('journey.walk.'+i+'.y','第 '+(i+2)+' 颗星纵坐标','画高比例',.69,.89,'落点投影，从画面顶部量起')
 })
 cfg.journey.wingPoints.forEach((p,i)=>{
   item('journey.wingPoints.'+i+'.x','蝶翼点 '+(i+1)+' 横坐标','SVG 单位',340,586,'画布宽 620，另一侧镜像')
   item('journey.wingPoints.'+i+'.y','蝶翼点 '+(i+1)+' 纵坐标','SVG 单位',30,296,'画布高 326，轮廓随点位更新')
 })
 item('journey.walkSpeed','白猫最高步速','单位／秒',1.2,3.5,'调整后检查追星路线')
 item('journey.partnerMax','三花跟随速度上限','单位／秒',1.3,3.9,'保留原先自然跟随方式')
 for(const [k,l] of [['wick','蜡烛'],['paper','纸星星']])for(const axis of [0,1])item('journey.'+k+'.'+axis,l+(axis?'纵坐标':'横坐标'),axis?'原画高比例':'原画宽比例',.05,.95,'原画上的点击锚点')
 cfg.cats.tailProfile.forEach((v,i)=>item('cats.tailProfile.'+i,'尾巴截面 '+String(i+1).padStart(2,'0'),'半径倍率',i===0||i===12?1:.9,i===0||i===12?1:1.32,i===0||i===12?'端点固定为 1':'从尾根至尾尖，改后重新烘焙'))
 item('cats.tailDensity','轻量尾毛密度','密度系数',.05,.25,'改后重绘兼容图集')
 item('cats.calicoTail','三花站姿尾巴','缩放倍率',.95,1.06,'改后检查尾尖边界')
 for(const [k,t] of [['hero','行走白猫'],['pal','行走三花'],['closePal','近景三花']])item('cats.body.'+k,t,'缩放倍率',.66,1,'改后检查相机边界')
 for(const [k,t,unit,min,max,help] of [
  ['master','音频总增益','倍率',.01,1,'所有声音共用同一出口'],
  ['ambientBeat','背景节拍','秒',.35,1.4,'与间隔数组相乘'],['finaleBeat','烟花节拍','秒',.35,1.4,'仅在烟花场景使用'],
  ['beatMs','合奏拍长','毫秒',100,550,'完整回放的速度'],['holdMs','句尾长按','毫秒',250,1800,'前三句的最后一个音'],['finalHoldMs','收尾长按','毫秒',250,2200,'第 25 个音']
 ])item('music.'+k,t,unit,min,max,help,unit==='毫秒'?'int':'number')
 for(const [k,t,u,lo,hi,help] of [
  ['transitionMs','场景切换等待','毫秒',0,850,'减少动效时另走短路径'],
  ['pairMs','另一只猫响应','毫秒',150,1000,'自动补亮另一侧星点'],
  ['flapSeconds','蝶翼扇动周期','秒',1.2,6,'完成星座后循环'],['flapDelay','首次扇动延时','秒',0,3,'完成星座后生效'],
  ['trailMax','拖尾粒子上限','粒',50,450,'只限制星尘队列'],['twinkleMax','微星数量上限','颗',40,400,'同时受屏幕面积限制'],
  ['burstMax','烟花同时保留上限','组',2,10,'减少动效时最多保留两组'],
  ...[['bend','烛焰倾斜'],['out','烛焰熄灭'],['rise','表情过渡'],['awake','两人睁眼'],['spark','祝福烟花']].map(([id,name])=>['candle.'+id,name,'毫秒',10,3500,'相对点击吹灭的时刻，严格递增'])
 ])item('effects.'+k,t,u,lo,hi,help,u==='秒'?'number':'int')
 for(const [id,label,max] of [['title','分享标题',40],['description','分享说明',120],['siteName','网站名称',30],['alt','封面替代文字',100]])txt('share.'+id,label,max,'只影响显式生成的站点')
 return result
}
function validate(cfg) {
 const {assets,story:s,journey:j,cats:c,music:m,effects:e,share}=cfg
 const len=(v,n,id)=>assert(Array.isArray(v)&&v.length===n,id+' 应为 '+n+' 项')
 const num=(x,min,max)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max
 const midi=x=>Number.isInteger(x)&&num(x,21,108)
 assert.deepEqual(assets.map(v=>v.id),artIDs,'贴图 ID、顺序须与图集加载逻辑一致')
 for(const a of assets) {
   assert(/^art\/(web|atlas)\/[a-zA-Z0-9_-]+\.webp$/.test(a.file),a.file)
   assert(/^art\/masters\/[a-zA-Z0-9_-]+\.png$/.test(a.master)||a.master==='src/cats/model.js')
   const size=a.id.startsWith('cat')?[2496,2944]:[941,1672]
   assert.deepEqual([a.width,a.height],size)
   assert.deepEqual(sizeWebP(fs.readFileSync(join(a.file))),size,a.file+' 尺寸不匹配')
   if(a.master.endsWith('.png')){const h=fs.readFileSync(join(a.master));assert.equal(h.toString('ascii',1,4),'PNG');assert.deepEqual([h.readUInt32BE(16),h.readUInt32BE(20)],size,a.master)}
 }
 len(s.blessings,5,'祝福');len(s.note.p,2,'彩蛋');len(s.wishes,11,'心愿')
 assert.equal(new Set(s.wishes.map(x=>x.trim())).size,11,'心愿请勿重复')
 len(j.walk,4,'沙丘坐标');len(j.wingPoints,5,'蝶翼锚点');len(j.chords,5,'收集和弦')
 assert(j.chords.every(q=>q.length&&q.every(midi)),'收集音高')
 assert.deepEqual(j.stops.map(v=>v[0]),['cover','oasis','stars','music','wish','lights'])
 for(const p of j.stops)assert(p.length===3 && p.every(v=>typeof v==='string'&&v.length&& !/[<>]/.test(v)),'章节名称')
 assert.deepEqual(Object.keys(j.backgrounds).sort(),[...scenes].sort())
 for(const id of scenes)assert(artIDs.slice(0,8).includes(j.backgrounds[id]),'未知画面 '+id)
 len(j.wick,2,'烛芯位置');len(j.paper,2,'彩蛋位置')
 len(c.tailProfile,13,'尾巴外形');len(m.notes,25,'合奏音符');len(m.bells,5,'星铃');len(m.bellColors,5,'星铃颜色')
 assert(m.bells.every(midi)&&m.bellColors.every(v=>/^#[a-f\d]{6}$/i.test(v)))
 assert(m.ambient.length>0&&m.ambient.every(v=>v===0||midi(v)))
 assert(m.intervals.length>0&&m.intervals.every(v=>num(v,.1,6)))
 for(const [i,n] of m.notes.entries())assert(midi(n.midi)&&(n.harmony===0||midi(n.harmony))&&Number.isInteger(n.bell)&&num(n.bell,1,5)&&num(n.beats,.25,8),'第 '+(i+1)+' 个音符无效')
 assert.deepEqual(m.notes.slice(14,19).map(n=>n.bell),[5,4,3,2,1],'第三句滑奏要保留从右向左的五个落点')
 const q=e.candle; assert(q.bend<q.out&&q.out<q.rise&&q.rise<q.awake&&q.awake<q.spark,'吹蜡烛的时间必须递增')
 const a=j.wingPoints;for(let i=0;i<a.length;i++)for(let k=0;k<i;k++)assert(Math.hypot(a[k].x-a[i].x,a[k].y-a[i].y)>=65,'蝶翼星点过近')
 assert(share.legacyUrl.startsWith('https://'))
 fields(cfg);return cfg
}
module.exports={read,write,load,validate,fields,base,join,esc,js,keys,scenes}
