const $=id=>document.getElementById(id), game=$('game'), dlg=$('dlg'),inside=$('inside'), all=s=>[...document.querySelectorAll(s)];
let scene='cover',changing=false,seq=0,timers=[],notice,photoUrl=null,stageSi=0;
const artCache={},motion=Fx.reduced?8:PP.effects.transitionMs;
const selected=new Set();
const {stops,backgrounds:artKey}=PP.journey;
const oasisLines=PP.story.blessings;
const fill={hero:'#173f78',oasis:'#0a2054',chase:'#0c275a',run:'#0a2759',sky:'#0d2253',box:'#263352',wish:'#1e3985',moon:'#283669'};
function icon(id){return '<svg aria-hidden="true" class="icon"><use href="#'+id+'"/></svg>'}
function later(fn,ms){const mark=seq,tm=setTimeout(()=>{timers=timers.filter(n=>n!==tm);if(mark===seq)fn()},ms);timers.push(tm);return tm}
function say(str){$('speak').textContent=str}
function notify(str){$('toast').textContent=str;$('toast').classList.add('show');clearTimeout(notice);notice=setTimeout(()=>$('toast').classList.remove('show'),2200)}
function rectOf(e,ratio=.5){const b=e.getBoundingClientRect();const g=game.getBoundingClientRect();return [b.left-g.left+b.width*.5,b.top-g.top+b.height*ratio]}
function updateSound(){$('sound').innerHTML=icon(Score.on?'note':'mute');$('sound').title=Score.on?'关闭声音':'打开声音';$('sound').setAttribute('aria-label',$('sound').title);$('sound').setAttribute('aria-pressed',Score.on);$('sound').classList.toggle('on',Score.on)}
function toggleSound(){let on=Score.on;const changed=Score.set(!on,true);updateSound();if(changed){Score.chime(76,true);notify('声音已开启')}else notify(on?'已静音':'这个浏览器暂时无法播放声音，可静音游玩')}
window.addEventListener('gift-sound',updateSound);
function ensureMusic(){Score.start();updateSound()}
function loadArt(key){
 if(!artCache[key]){const img=new Image();img.alt='';img.decoding=key==='hero'?'sync':'async';img.fetchPriority=key==='hero'?'high':'auto';img.src=ART[key];artCache[key]=img}
 return artCache[key]
}
function layout(){
 const w=game.clientWidth,h=game.clientHeight,key=artKey[scene],layer=$('artLayer'),img=loadArt(key),ratio=941/1672;
 const W=key==='wish'?w:key==='box'?Math.max(w,h*ratio):Math.max(w,Math.min(w*1.04,h*ratio)),H=W/ratio,X=(w-W)/2,Y=h-H;
 if(layer.firstElementChild!==img){
  layer.replaceChildren(img);layer.style.backgroundColor=fill[key];$('ambience').src=ART[key];
  if(key==='wish')for(let nm of ['blow','rise','awake']){const frame=loadArt(nm);frame.className='expression '+nm;layer.append(frame)}
 }
 for(const child of layer.children)Object.assign(child.style,{left:X+'px',top:Y+'px',width:W+'px',height:H+'px',maskImage:Y>.25?'linear-gradient(transparent,black 12%)':'none'});
 const anchor=(id,x,y)=>Object.assign($(id).style,{left:(X+W*x)+'px',top:(Y+H*y)+'px'});
 anchor('wick',...PP.journey.wick);anchor('plush',...PP.journey.paper);
 game.style.setProperty('--skyfill',Math.max(0,Y)+'px');
 if(key==='wish'){
  game.style.setProperty('--wish-cap',(Y+H*.401)+'px');
  requestAnimationFrame(fitWishes)
 }
 Fx.resize(w,h);Spark.resize(w,h);if(key==='box')layoutInstrument(X,Y,W,H);Fx.flower(X+W*.87,Y+H*.644);World.resize(w,h)
}
function go(to,inst=false){
 if(changing||!$(to))return;
 if(dlg.open)dlg.close();
 if(scene==='music')stopGesture();changing=true;seq++;for(const t of timers)clearTimeout(t);timers=[];duetToken++;$('toast').classList.remove('show');
 if(!inst)$('veil').classList.add('on');
 const show=()=>{
  scene=to;stageSi=stops.findIndex(s=>s[0]===(['walk','run'].includes(to)?'oasis':to));
  for(const el of all('.scene')){el.classList.toggle('current',el.id===scene);el.inert=el.id!==scene}
  game.dataset.scene=scene;$('location').textContent=stops[stageSi][1];
  $('artLayer').className='';$('pockets').hidden=stageSi!==1;
  Score.scene(to);Fx.scene(to);Spark.clear();layout();$(to).scrollTop=0;
  World.enter(to,picked);
  if(to==='oasis'){$('firstStar').disabled=false;setWalk(0)}
  if(to==='walk')setWalk(1);
  if(to==='run'){setWalk(World.total);$('lastLine').textContent=oasisLines[World.total-1];Score.chime(84,true)}
  if(to==='stars')startStars();
  if(to==='music')startMusic();
  if(to==='wish')startWish();
  if(to==='lights'){
   Score.arpeggio([48,55,60,64,67,72,76,79,84],.116,.104);
   later(()=>Fx.fire(game.clientWidth*.17,game.clientHeight*.24,true),290);
   later(()=>Fx.flowerFire(game.clientWidth*.86,game.clientHeight*.218),860)
  }
  if(to==='cover')selected.clear();
  say($(to).getAttribute('aria-label'));
  $('veil').classList.remove('on');changing=false
 };
 if(inst){show();return}
 const artReady=(to==='wish'?['wish','blow','rise','awake']:[artKey[to]]).map(key=>{
   const preview=loadArt(key);return preview.decode?preview.decode().catch(()=>{}):Promise.resolve()
 });
 Promise.all([...artReady,new Promise(r=>window.setTimeout(r,Fx.reduced?0:motion))]).then(show)
}
function start(){if(changing)return;selected.clear();ensureMusic();Score.arpeggio([60,64,67,72],.1,.09);go('oasis')}
function modal(content,kind=''){
 if(scene==='music')stopGesture();
 dlg.className=kind;inside.innerHTML=content;if(!dlg.open)dlg.showModal();$('closeDlg').focus({preventScroll:true});
}
function hide(){dlg.close()}
function secret(){
 Score.arpeggio([72,76,79],.11,.07);
 modal(null/*NOTE*/,'firstNote');
 $('got').onclick=()=>{hide();start()}
}
function showRoute(){
 modal(`<h2>今晚去哪里？</h2><p class="hint">点一下，就能回到喜欢的那一幕。</p><div class="routeList">${stops.map(([s,label,title],i)=>`<button data-jump="${s}" class="${i===stageSi?'sel':''}"><span>0${i+1}</span>${title}${i===stageSi?'<small>在这里</small>':icon('arrow')}</button>`).join('')}</div>`);
 inside.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>go(b.dataset.jump))
}
$('start').onclick=start;$('routeBtn').onclick=showRoute;
$('plush').onclick=()=>secret();
$('sound').onclick=toggleSound;$('closeDlg').onclick=hide;
dlg.addEventListener('click',e=>{if(e.target===dlg){const b=dlg.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)hide()}});
const root=document.documentElement,fsAvailable=document.fullscreenEnabled||document.webkitFullscreenEnabled||false;
$('full').hidden=!fsAvailable;
$('full').onclick=async()=>{try{if(document.fullscreenElement||document.webkitFullscreenElement)await(document.exitFullscreen||document.webkitExitFullscreen).call(document);else await(root.requestFullscreen||root.webkitRequestFullscreen).call(root)}catch(e){notify('当前窗口不支持全屏，仍可正常游玩')}};
function fullscreenUpdate(){const isFull=!!(document.fullscreenElement||document.webkitFullscreenElement);$('full').innerHTML=icon(isFull?'exit':'expand');$('full').title=isFull?'退出全屏':'全屏';$('full').setAttribute('aria-label',$('full').title);layout()}
document.addEventListener('fullscreenchange',fullscreenUpdate);document.addEventListener('webkitfullscreenchange',fullscreenUpdate);
window.addEventListener('resize',layout);if(window.visualViewport)window.visualViewport.addEventListener('resize',layout);
$('toMusic').onclick=()=>go('music');$('toWish').onclick=()=>go('wish');$('toLights').onclick=()=>go('lights');
$('restart').onclick=()=>go('cover');
$('lights').addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;let g=game.getBoundingClientRect();Fx.flowerFire(e.clientX-g.left,e.clientY-g.top);Spark.pop(e.clientX-g.left,e.clientY-g.top,'rose',1.03);Score.chime([69,72,74,76,79,81][Math.floor(Math.random()*6)],true)});

function setWalk(n){
 const total=World.total;
 $('walkTitle').textContent=['','追上那颗星','左边还有一颗','看，沙丘上有光','最后一颗星','五颗星，集齐了'][n];
 $('walkHelp').textContent=n===total?'':'点发光的星星，或点沙地走过去';
 if(n<total)$('companion').textContent=oasisLines[Math.max(0,n-1)];
 if($('pockets').children.length!==total)$('pockets').innerHTML=Array.from({length:total},()=>'<svg aria-hidden="true"><use href="#clothstar"/></svg>').join('');
 Array.from($('pockets').children).forEach((el,i)=>el.classList.toggle('found',i<n));
 $('pockets').setAttribute('aria-label','已收集 '+n+' / '+total+' 颗星星');
 if(n>0&&n<total)say('第'+n+'颗星。'+oasisLines[n-1]);
}
function picked(n,x,y){
 const notes=PP.journey.chords;
 setWalk(n);
 const end=rectOf($('pockets').children[n-1]);
 Spark.pop(x,y,'sun',1.18);Spark.fly([x,y],end,'sun',.61,'rise');
 later(()=>Spark.pop(...end,'sun',.54),580);
 Fx.dust(x,y,'#ffdf9c',44,1.28);Score.arpeggio(notes[n-1],.103,.098);
 if(n===1)later(()=>go('walk'),700);
 if(n===World.total)later(()=>go('run'),830)
}
$('firstStar').onclick=()=>{if(changing||$('firstStar').disabled)return;$('firstStar').disabled=true;picked(1,...rectOf($('firstStar')))};
$('look').onclick=()=>go('stars');

// A pair of luminous butterfly wings. All five pairs can be gathered in any order.
const nodes=PP.journey.wingPoints.map(p=>[p.x,p.y]);
const anchors=[[310,169],...nodes,[310,169]];
const handles=['Q351 110','Q488 30','C569 96 551 144','C526 194 524 257','C441 301 392 270','Q329 203'];
const segments=handles.map((c,i)=>c+' '+anchors[i+1].join(' '));
const curves=segments.map((seg,i)=>'M'+anchors[i].join(' ')+seg);
const wingpath='M310 169 '+segments.join(' ')+'Z';
let lit,starWon=false,butterflyTap=0;
function buildWings(){
 let panels='';
 ['left','right'].forEach((side,j)=>{
   let color=j?'#f5e8cd':'#a8cff7';
   let buttons='';
   const svg=`<defs><linearGradient id="silk-${j}" x1="0" x2="1" y1=".5" y2=".32"><stop stop-color="#ffecbd" stop-opacity=".38"/><stop offset=".31" stop-color="${color}" stop-opacity=".075"/><stop offset=".73" stop-color="${color}" stop-opacity=".20"/><stop offset="1" stop-color="${color}" stop-opacity=".43"/></linearGradient></defs><g class="wing ${side}" ${!j?'transform="translate(620 0) scale(-1 1)"':''}><path class="trace" d="${wingpath}"/><g class="lace"><path d="${wingpath}" fill="url(#silk-${j})"/><g class="vein"><path d="M310 169 Q459 174 497 164 M318 168Q469 70 553 51Q507 133 318 168 M372 136Q458 131 518 82Q467 143 346 163 M311 170Q378 176 478 289 M331 178Q442 178 494 161Q448 181 478 289 M341 184Q460 200 467 268Q448 214 341 184 M377 119Q432 72 515 55"/><path d="M377 118 Q450 76 516 57 M440 97Q499 89 549 55 M456 174Q502 184 493 232Q498 193 466 185"/></g><g fill="${color}">${[[522,83,3],[490,108,2.6],[442,132,2.4],[448,212,3.1],[438,233,2.2],[476,199,2.2],[486,147,3],[461,149,2.4],[401,254,2.1]].map(([x,y,r])=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'"/>').join('')}</g></g>${curves.map((path,i)=>`<path id="w${j}-${i}" class="wLine" d="${path}" pathLength="1"/>`).join('')}</g>`;
   nodes.forEach(([x,y],i)=>{buttons+=`<button class="point ${j?'gold':'blue'}" aria-label="${j?'翩翩的白色':'星星的蓝色'}星点 ${i+1}" data-side="${j}" data-i="${i}" id="s${j}-${i}" style="left:${(j?x:620-x)/6.2}%;top:${y/3.26}%"><i></i></button>`})
   // The outline, veins and all five lights share the same hinge at (310,169).
   panels+=`<div class="wingPanel ${side}"><svg viewBox="0 0 620 326" preserveAspectRatio="none" aria-hidden="true">${svg}</svg>${buttons}</div>`
 });
 $('wings').innerHTML=`<g stroke="#e7e2d9" stroke-width="1.6" stroke-linecap="round" fill="none"><path d="M310 167Q310 117 272 106Q264 101 269 97Q275 93 277 100M310 167Q310 117 348 106Q356 101 351 97Q345 93 343 100"/><path fill="#ece5d7" d="M310 148Q298 167 310 214Q322 167 310 148Z"/><circle cx="310" cy="144" r="3" fill="#fff8d6"/></g>`;
 $('points').innerHTML=panels;
 $('stars').addEventListener('click',releaseButterflies);
 for(let p of all('.point')){
  const pick=()=>{if(!dlg.open)grab(+p.dataset.side,+p.dataset.i)};
  p.onpointerdown=e=>{if(e.button<=0){e.preventDefault();pick()}};
  p.onclick=e=>{if(e.detail===0)pick()}
 }
 $('constellation').onpointermove=e=>{if(!e.buttons&&e.pressure===0)return;const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest('.point');if(hit)grab(+hit.dataset.side,+hit.dataset.i)}
}
function releaseButterflies(e){
 if(!starWon||scene!=='stars'||changing||dlg.open||e.target.closest('#toMusic,.point'))return;
 const name=e.target.closest('#flutterName'),sky=game.getBoundingClientRect();
 const [x,y]=name?rectOf(name,.58):e.detail===0?rectOf($('constellation')):[e.clientX-sky.left,e.clientY-sky.top];
 const i=butterflyTap++;
 Spark.pop(x,y,i%2?'ice':'sun',name?.78:.95);
 Spark.flutter(x,y,name?'name':'sky',i);
 Score.chime([76,79,81,84,86,79][i%6],true);
 if(!Fx.reduced){
  // The glow is independent of the wings' motion, so rapid taps never reset a beat.
  for(const el of [$('flutterName'),$('points')]){
   if(!el.animate)continue;
   for(const a of el.getAnimations())if(a.id==='lit-by-tap')a.cancel();
   el.animate([{filter:'brightness(1)'},{offset:.21,filter:'brightness(1.56)'},{filter:'brightness(1)'}],
    {duration:680,easing:'ease-out',id:'lit-by-tap'})
  }
 }
}
function startStars(){
 butterflyTap=0;$('points').inert=false;$('flutterWings').hidden=true;$('stars').classList.remove('litSky');
 starWon=false;lit=[new Set(),new Set()];$('constellation').classList.remove('complete');$('toMusic').hidden=true;$('starCount').hidden=false;
 $('starTitle').className='';$('starTitle').textContent='一人一边';$('starHelp').textContent=PP.story.starHelp;
 for(const el of all('.point')){el.classList.remove('done');el.classList.toggle('waiting',el.classList.contains('blue'));el.setAttribute('aria-pressed','false')}
 for(const el of all('.wLine'))el.classList.remove('on');updateStars()
}
function updateStars(){
 const counts=lit.map(set=>set.size),started=new Set([...lit[0],...lit[1]]).size;
 $('starCount').textContent=started===0?'轻点或划过发光的星星':'已点亮 '+started+' / '+nodes.length+' 组星星';
 lit.forEach((set,j)=>{
  let next=nodes.findIndex((_,i)=>!lit[0].has(i)&&!lit[1].has(i));
  for(let i=0;i<nodes.length;i++)$('s'+j+'-'+i).classList.toggle('guide',i===next&&j===1);
  for(let i=0;i<curves.length;i++)if((i===0||set.has(i-1))&&(i===5||set.has(i)))$('w'+j+'-'+i).classList.add('on')
 });
 if(!starWon&&counts[0]+counts[1]===nodes.length*2){
  starWon=true;$('constellation').classList.add('complete');$('stars').classList.add('litSky');
  $('starTitle').className='skyName';
  $('starTitle').innerHTML='<button type="button" id="flutterName" aria-label="翩翩，轻点放飞蝴蝶">'+[...'翩翩'].map((s,i)=>'<span style="--i:'+i+'">'+s+'</span>').join('')+'</button>';
  $('starHelp').textContent=PP.story.afterStars;
  $('starCount').hidden=true;$('toMusic').hidden=false;$('flutterWings').hidden=false;
  if($('points').contains(document.activeElement))$('flutterName').focus({preventScroll:true});
  $('points').inert=true;
  say('翩翩。轻点名字或星空，放飞蝴蝶。也可以听星星唱歌了。');
  const w=game.clientWidth,h=game.clientHeight;
  for(const [i,x,y] of [[0,.115,.22],[1,.872,.164],[2,.89,.319]]){
    later(()=>{Spark.pop(w*x,h*y,i===1?'ice':'rose',.75);Fx.fire(w*x,h*y,true);Score.chime([72,76,79][i],true)},200+i*410)
  }
  later(()=>{Score.arpeggio([60,67,72,74,76,79,84],.092,.087);Fx.dust(...rectOf($('constellation')),'#fff1c8',55,2.2)},120)
 }
}
function lightOne(j,i){
 if(lit[j].has(i)||scene!=='stars')return;
 lit[j].add(i);const b=$('s'+j+'-'+i);
 World.look(j,i,from=>{
  if(scene!=='stars')return;
  const tint=j?'sun':'ice';
  Spark.pop(...from,tint,.44);Spark.fly(from,rectOf(b),tint,.337,'reach')
 });
 b.classList.add('done');b.setAttribute('aria-pressed','true');
 Spark.pop(...rectOf(b),j?'sun':'ice',.82);Fx.dust(...rectOf(b),j?'#efe6d2':'#9dc5fa',20,1.1);Score.chime([67,72,74,76,79][i]-(j?0:12),!j);updateStars()
}
function grab(j,i){
 if(starWon||changing||scene!=='stars'||!Number.isInteger(i)||i<0||i>=nodes.length||!lit[j])return;
 // Grab the touched wing once, including when a drag crosses its mirror.
 if(lit[0].has(i)||lit[1].has(i))return;
 const other=1-j;
 lightOne(j,i);
 Spark.flutter(...rectOf($('s'+j+'-'+i)),'star',j);
 Spark.fly(rectOf($('s'+j+'-'+i)),rectOf($('s'+other+'-'+i)),other?'sun':'ice',.37,'pair');
 later(()=>lightOne(other,i),PP.effects.pairMs)
}
function nextStar(side=1){
 const i=nodes.findIndex((_,k)=>!lit[0].has(k)&&!lit[1].has(k));
 if(i>=0)grab(side,i)
}
/*CONCERT*/
let blowing=false;
const wishButtons=all('#choices button'),wishList=$('choices');
// Use complete rows at rest and leave breathing room around the art.
function fitWishes(){
 if(scene!=='wish'||$('ask').hidden)return;
 const box=$('ask'),unit=game.clientWidth/100,style=getComputedStyle(box);
 const cap=parseFloat(style.maxHeight)-(wishList.getBoundingClientRect().top-box.getBoundingClientRect().top);
 if(!(cap>20))return;
 const gaps=1.21*unit,minimum=Math.max(Math.min(29.2,unit*10.16),unit*8.29);
 const pad=1.35*unit;
 let count=6;
 while(count>1&&(cap-pad-(count-1)*gaps)/count<minimum)count--;
 const row=Math.floor(Math.min(Math.max(34,10.34*unit),(cap-pad-(count-1)*gaps)/count)*10)*.1;
 const stride=row+gaps,before=parseFloat(wishList.style.getPropertyValue('--row-step'))||stride;
 const idx=Math.round(wishList.scrollTop/before);
 wishList.style.setProperty('--wish-row',row+'px');
 wishList.style.setProperty('--row-step',stride+'px');
 wishList.style.setProperty('--list-height',(row*count+gaps*(count-1)+pad)+'px');
 wishList.scrollTop=idx*stride;
 wishScroll()
}
function wishScroll(){
 if(scene!=='wish'||$('ask').hidden)return;
 const span=wishList.scrollHeight-wishList.clientHeight,offset=wishList.scrollTop;
 const more=span>1;
 $('scrollCue').hidden=!more;
 $('scrollCue').classList.toggle('up',more&&span-offset<4);
 wishList.classList.toggle('above',more&&offset>2);
 wishList.classList.toggle('below',more&&span-offset>2)
}
wishList.addEventListener('scroll',wishScroll,{passive:true});
if(typeof ResizeObserver!=='undefined')new ResizeObserver(wishScroll).observe(wishList);
function updateWishes(){
 const n=selected.size,filled=n===wishButtons.length;
 for(const [i,b] of wishButtons.entries())b.setAttribute('aria-pressed',String(selected.has(i)));
 $('blowBtn').disabled=!n;
 $('wishHint').textContent=n?'已选 '+n+' / '+wishButtons.length+' 个心愿':'心愿可多选';
 $('allWishes').textContent=filled?'清空':'全选';
 $('allWishes').setAttribute('aria-label',filled?'清空所有心愿':'全选所有心愿')
}
$('allWishes').onclick=()=>{
 if(blowing||scene!=='wish')return;
 const all=selected.size===wishButtons.length;
 if(all)selected.clear();else wishButtons.forEach((_,i)=>selected.add(i));
 clearTimeout(notice);$('toast').classList.remove('show');updateWishes();
 if(all)Score.chime(62,true);
 else{
  Score.arpeggio([67,72,76,79],.055,.058);
  const end=rectOf($('blowBtn')),r=wishList.getBoundingClientRect();
  for(let i=0;i<wishButtons.length;i++){
   const b=wishButtons[i],q=b.getBoundingClientRect();
   if(q.top<r.top-1||q.bottom>r.bottom+1)continue;
   const [x,y]=rectOf(b);Spark.pop(x-q.width*.397,y,'sun',.24)
  }
  Spark.fly(rectOf($('allWishes')),end,'sun',.59,'wish')
 }
};
function startWish(){
 blowing=false;selected.clear();
 $('wish').className='scene current';$('artLayer').className='';$('wick').className='';$('wick').disabled=false;
 $('ask').hidden=false;$('wished').hidden=true;$('toLights').hidden=true;
 $('blowBtn').hidden=false;$('blowBtn').disabled=true;
 wishList.scrollTop=0;$('allWishes').disabled=false;fitWishes();
 for(const b of wishButtons)b.disabled=false;
 updateWishes();
 for(const k of ['blow','rise','awake'])loadArt(k).decode().catch(()=>{})
}
function chooseWish(i){
 if(blowing||scene!=='wish')return;
 const b=wishButtons[i],checked=!selected.has(i);
 if(!b||b.hidden)return;
 clearTimeout(notice);$('toast').classList.remove('show');
 if(checked)selected.add(i);else selected.delete(i);
 updateWishes();
 Score.chime(checked?[67,69,72,74,76,79,64,67,69,72,74,76][i]:60,true);
 if(checked){
  const [x,y]=rectOf(b),from=[x-b.clientWidth*.397,y];
  Spark.pop(...from,'sun',.61);Spark.fly(from,rectOf($('blowBtn')),'sun',.52,'wish');
  Fx.dust(x,y,'#fff1bb',16,.61);
 }else Spark.pop(...rectOf(b),'ice',.32)
}
all('#choices button').forEach((b,i)=>b.onclick=()=>chooseWish(i));
function blowOut(){
 if(blowing||changing||scene!=='wish')return;
 if(!selected.size){notify('先选一个心愿吧');return}
 blowing=true;$('wish').classList.add('blowing');clearTimeout(notice);$('toast').classList.remove('show');
 $('blowBtn').disabled=$('wick').disabled=$('allWishes').disabled=true;for(const b of wishButtons)b.disabled=true;
 $('artLayer').className='blowing';
 later(()=>{$('wick').className='bending';Score.breeze()},PP.effects.candle.bend);
 later(()=>{
  $('wick').className='out';$('ask').hidden=true;$('blowBtn').hidden=true;
  const start=rectOf($('wick'),.74);
  Fx.dust(...start,'#ffe7ba',24,.55);Spark.pop(...start,'sun',.86);
  for(const s of [-1,1])Spark.fly(start,[game.clientWidth*(s<0?.14:.845),game.clientHeight*(s<0?.196:.168)],s<0?'sun':'rose',s<0?.48:.92,'candle');
  Score.arpeggio([79,76,72,67],.114,.07);
 },PP.effects.candle.out);
 if(!Fx.reduced)later(()=>{$('artLayer').className='openingPose'},PP.effects.candle.rise);
 later(()=>{
  $('artLayer').className='awake';$('wished').hidden=false;$('toLights').hidden=false;
  $('wish').className='scene current granted';say('蜡烛吹灭了，翩翩和星星一起睁开眼睛。翩翩，生日快乐！');
  Fx.fire(game.clientWidth*.14,game.clientHeight*.196,true);Score.arpeggio([55,60,64,67,72,76],.09,.057)
 },PP.effects.candle.awake);
 later(()=>Fx.fire(game.clientWidth*.845,game.clientHeight*.168,true),PP.effects.candle.spark)
}
$('wick').onclick=$('blowBtn').onclick=blowOut;
async function souvenir(){
 if(photoUrl)return photoUrl;
 const img=loadArt('moon');await img.decode().catch(()=>{});await document.fonts.load('88px Round','贾翩翩生日快乐');await document.fonts.ready;
 const cv=document.createElement('canvas');cv.width=1080;cv.height=1920;const g=cv.getContext('2d');
 g.drawImage(img,0,0,cv.width,cv.height);g.textAlign='center';g.textBaseline='middle';
 g.shadowColor='rgba(34,24,65,.75)';g.shadowBlur=14;g.shadowOffsetY=6;
 g.fillStyle='#fff2db';g.font='37px Round, sans-serif';g.fillText('翩 翩  &  星 星',540,123);
 g.font='93px Round, sans-serif';g.fillStyle='#fff5e0';g.fillText('贾翩翩，生日快乐',540,237);
 for(const [x,y,r] of [[120,226,20],[947,202,24],[967,246,9],[165,164,7]]){
  g.save();g.translate(x,y);g.rotate(.17);g.beginPath();for(let i=0;i<8;i++){let R=i%2?r*.26:r*(i%4?.82:1.23);g.lineTo(R*Math.sin(i*Math.PI/4),-R*Math.cos(i*Math.PI/4))}g.closePath();g.fillStyle='#ffe2a2';g.shadowBlur=22;g.shadowColor='#ffb887';g.fill();g.restore()
 }
 photoUrl=cv.toDataURL('image/png');cv.width=cv.height=1;return photoUrl
}
async function showPhoto(download){
 try{
  const url=await souvenir();
  modal('<img alt="翩翩·星星的月牙泉纪念合照" id="keptPic"><a id="getPic" download="翩翩和星星-月牙泉合照.png">下载合照</a><div class="hint">也可以长按图片，保存到相册</div>','poster');
  $('keptPic').src=$('getPic').href=url;
  if(download)$('getPic').click()
 }catch(err){
  modal('<img id="keptPic" alt="翩翩·星星的月牙泉合照"><div class="hint">长按图片或点击右键，保存到相册</div>','poster');$('keptPic').src=ART.moon
 }
}
$('save').onclick=()=>showPhoto(true);
window.addEventListener('keydown',e=>{
 if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||changing||dlg.open)return;
 const k=e.key.toLowerCase();if(k==='m'){toggleSound();return}
 if(k==='escape'&&scene!=='cover'){showRoute();return}
 if(scene==='wish'&&!blowing&&/^(arrow(left|right|up|down)|home|end)$/.test(k)){
  e.preventDefault();
  const i=wishButtons.indexOf(document.activeElement),last=wishButtons.length-1;
  const shift={arrowleft:-1,arrowright:1,arrowup:-2,arrowdown:2};
  const n=k==='end'?last:k==='home'||i<0?0:Math.max(0,Math.min(last,i+shift[k]));
  wishButtons[n].focus({preventScroll:true});
  const q=wishButtons[n].getBoundingClientRect(),r=wishList.getBoundingClientRect();
  if(q.top<r.top+3)wishList.scrollTop+=q.top-r.top-5;
  else if(q.bottom>r.bottom-3)wishList.scrollTop+=q.bottom-r.bottom+5;
  return
 }
 if(scene==='music'&&/^[1-5]$/.test(k)){e.preventDefault();hitBell(Number(k)-1,'key:'+k);return}
 if(scene==='music'&&(k===' '||k==='enter')&&e.target.closest('.bell')){e.preventDefault();hitBell(+e.target.closest('.bell').id[1],'key:'+k);return}
 if(scene==='stars'&&!starWon&&(k==='a'||k==='l'||k==='arrowleft'||k==='arrowright')){e.preventDefault();nextStar(k==='a'||k==='arrowleft'?0:1);return}
 if((k==='enter'||k===' ')&&!e.target.closest('button,a')){
  e.preventDefault();
  if(scene==='cover')start();
  else if(scene==='oasis')$('firstStar').click();
  else if(scene==='walk')World.seek();
  else if(scene==='run')go('stars');
  else if(scene==='stars'){if(starWon)go('music');else nextStar()}
  else if(scene==='music'&&songMode==='answer')hitBell(keys[noteStep],'key:'+k);
  else if(scene==='music'&&!$('musicNext').hidden)go('wish');
  else if(scene==='wish'){if(!$('toLights').hidden)go('lights');else blowOut()}
  else if(scene==='lights')showPhoto(false)
 }
});
game.addEventListener('pointerdown',e=>{
 if(dlg.open||changing||e.button>0)return;
 const box=game.getBoundingClientRect(),x=e.clientX-box.left,y=e.clientY-box.top;
 if(e.target.closest('.primary,.textBtn,#plush,#allWishes'))Spark.pop(x,y,'sun',.67);
 else if(scene==='walk'&&!e.target.closest('button')&&y>game.clientHeight*.42)Spark.pop(x,y,'ice',.44);
},{capture:true,passive:true});
game.addEventListener('pointermove',e=>{
 if((!e.buttons&&!e.pressure)||dlg.open||changing)return;
 const activeArea=scene==='stars'&&!starWon&&e.target.closest('#constellation')||scene==='walk'&&!e.target.closest('button')||scene==='lights'&&!e.target.closest('button');
 if(!activeArea)return;
 const b=game.getBoundingClientRect();
 if(scene==='walk'&&e.clientY-b.top<b.height*.45)return;
 Spark.sweep(e.clientX-b.left,e.clientY-b.top,scene==='walk'?'sun':scene==='stars'?'ice':'rose')
},{passive:true});
function init(){
 buildWings();buildBells();updateSound();go('cover',true);
 const preload=()=>['chase','wish','blow','rise','awake','moon'].forEach(loadArt);
 loadArt('hero').decode().catch(()=>{}).then(()=>{if(window.requestIdleCallback)requestIdleCallback(preload);else setTimeout(preload,450)})
}
init();



