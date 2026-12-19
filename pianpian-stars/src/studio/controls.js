function viewer() {
 const $$=s=>Array.from(document.querySelectorAll(s));
 const views=$$('#views button'),container=$('space'),words=$('words'),picture=$('picture');
 const noMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const names={pair:'双猫同行',meet:'对望',sit:'一起看星星',lead:'翩翩',pal:'星星',game:'手机视角'};
 let queuedPaw=false,targetWalk=true,spinning=false,paused=noMotion,startAngle=0,spinTime=0,raf=0,previous=0;
 let noticeTimer=0,hintTimer=0,saveURL=null;
 const open=()=>words.open||picture.open;
 const updatePressed=(el,b)=>el.setAttribute('aria-pressed',b?'true':'false');
 function filters(){
   for(let el of views)updatePressed(el,el.dataset.view===which);
   updatePressed($('spin'),spinning);
   updatePressed($('hold'),paused);
   updatePressed($('lite'),low);
   updatePressed($('stride'),targetWalk);
   $('swat').hidden=which!=='sit';
   $('stride').querySelector('span').textContent=which==='sit'?'对视':'走动';
   $('stride').title=which==='sit'?'让两只猫转头对视':'切换走路与站立';
   $('stride').querySelector('use').setAttribute('href',which==='sit'?'#star':'#foot');
   updatePressed($('stone'),!!shared.clay.value);
   $('playSymbol').setAttribute('href',paused?'#play':'#pause');
   $('hold').querySelector('span').textContent=paused?'继续':'定格';
   $('spin').querySelector('span').textContent=spinning?'停转':'转一圈';
   $('detailTitle').textContent=names[which]+(low?' · 轻量':' · 精细');
   $('count').textContent=triangleCount().toLocaleString('zh-CN')+' 个三角面';
   $('closer').disabled=zoom>=1.818;
   $('farther').disabled=zoom<=.702
 }
 function notify(s){
   clearTimeout(noticeTimer);hideHint();
   $('notice').textContent=s;$('notice').classList.add('on');
   noticeTimer=setTimeout(()=>$('notice').classList.remove('on'),2000);
 }
 function hideHint(){clearTimeout(hintTimer);$('hint').classList.remove('on')}
 function guide(){
   clearTimeout(noticeTimer);$('notice').classList.remove('on');
   if(which==='game')$('hint').textContent='竖屏镜头 · 左右拖动看转身';
   else if(which==='sit')$('hint').textContent='点「伸爪摘星」，或让她们对视';
   else $('hint').textContent=matchMedia('(pointer: coarse)').matches?'单指转动 · 双指缩放':'拖动旋转 · 滚轮缩放';
   clearTimeout(hintTimer);$('hint').classList.add('on');
   hintTimer=setTimeout(hideHint,3600)
 }
 function resize(){
   const screen=which==='game';
   document.body.classList.toggle('is-phone',screen);
   if(screen){
     const h=Math.min(container.clientHeight,container.clientWidth*844/390);
     stage.style.width=(h*390/844)+'px';stage.style.height=h+'px'
   }else{stage.style.width='';stage.style.height=''}
   layout();draw()
 }
 function schedule(){
   if(raf||document.hidden||open()||paused&&!spinning)return;
   raf=requestAnimationFrame(timeStep)
 }
 function timeStep(ms){
   raf=0;
   if(document.hidden||open()||paused&&!spinning){previous=0;return}
   const delta=previous?ms-previous:33.3;
   if(delta<16.02){schedule();return}
   const dt=Math.min(.10,delta/1000);previous=ms;
   if(!paused){
     now+=dt;
     if(queuedPaw&&now-summon>1.208){summon=now;queuedPaw=false}
     gazeLead*=Math.exp(-dt*7.3);tailLag*=Math.exp(-dt*3.72);
     if(Math.abs(gazeLead)<.0001)gazeLead=0;
     if(Math.abs(tailLag)<.0001)tailLag=0;
     walking+=(Number(targetWalk)-walking)*(1-Math.exp(-dt*(which==='sit'?4.2:11)));
     if(Math.abs(walking-Number(targetWalk))<.002)walking=Number(targetWalk);
   }
   if(spinning){
     spinTime+=dt;
     const u=Math.min(1,spinTime/7.75);
     turn=startAngle+Math.PI*2*(u-Math.sin(2*Math.PI*u)*.085);
     if(u>=1){spinning=false;turn=startAngle;filters()}
   }
   draw();schedule()
 }
 function haltSpin(){spinning=false;spinTime=0}
 function resetView(name=which,restore=false){
   const changed=which!==name,game=name==='game';
   if(restore||game||which==='game')low=game;
   if(changed&&[name,which].some(v=>['meet','sit'].includes(v)))targetWalk=!['meet','sit'].includes(name);
   if(restore){room=0;shared.clay.value=0;targetWalk=!['meet','sit'].includes(name);paused=noMotion}
   haltSpin();which=name;zoom=1;turn=0;tilt=.251;gazeLead=tailLag=0;
   walking=Number(targetWalk);now=.981;play=!paused;
   queuedPaw=false;reachLock=null;summon=name==='sit'&&!paused?now+.482:-20;
   if(name==='lead'||name==='pal')turn=-.036;
   if(changed||restore)guide();
   resize();filters();previous=0;schedule();
 }
 function rotateBy(dx,dy){
   hideHint();
   haltSpin();
   turn=(turn+dx)%(Math.PI*2);
   if(!paused&&play&&!noMotion){
    gazeLead=clamp(gazeLead+.62*dx,-.176,.176);
    tailLag=clamp(tailLag-.525*dx,-.361,.361)
   }
   if(which!=='game')tilt=clamp(tilt+dy,.067,.532);
   draw();filters()
 }
 function magnify(mult){
   if(which==='game')return;
   hideHint();
   zoom=clamp(zoom*mult,.7,1.82);draw();filters()
 }
 function freeze(){
   paused=!paused;
   if(paused){
     haltSpin();
     // A paused frame should be useful for a still without catching a blink.
     if(kitties.some(c=>c.uniform.blink.value>.08))now+=.21;
     play=true
   }else play=true;
   previous=0;draw();filters();schedule()
 }
 function oneTurn(){
   if(spinning)haltSpin();else{
    if(zoom>1.08)zoom=1;
    spinning=true;spinTime=0;startAngle=turn;
    if(paused)previous=0;
    schedule()
   }
   draw();hideHint();filters()
 }
 for(const el of views)el.onclick=()=>resetView(el.dataset.view);
 $('closer').onclick=()=>magnify(1.13);
 $('farther').onclick=()=>magnify(1/1.13);
 $('hold').onclick=freeze;
 $('spin').onclick=oneTurn;
 $('swat').onclick=()=>{
   if(which!=='sit')return;
   targetWalk=false;hideHint();haltSpin();reachLock=null;
   if(now<summon||now-summon>1.17){summon=now;queuedPaw=false}
   else if(now-summon>.262)queuedPaw=true;
   paused=false;play=true;previous=0;draw();filters();schedule()
 };
 $('stride').onclick=()=>{
   targetWalk=!targetWalk;
   if(paused){walking=Number(targetWalk);if(targetWalk&&which!=='sit')now=.981;draw()}
   filters();schedule()
 };
 $('home').onclick=()=>resetView(which,true);
 $('stone').onclick=()=>{
   shared.clay.value=1-shared.clay.value;room=shared.clay.value;
   draw();filters();
   notify(room?'素模 · 保留灰度眼神和表情':'恢复角色配色')
 };
 $('lite').onclick=()=>{
   low=!low;draw();filters();
   notify(low?'轻量模型 · 轮廓保留，短毛改用纹理':'精细模型 · 短毛与动态投影')
 };
 let pointers=new Map();
 const gap=()=>{const [a,b]=[...pointers.values()];return a&&b?Math.hypot(a.x-b.x,a.y-b.y):1};
 canvas.addEventListener('pointerdown',e=>{
   if(e.pointerType==='mouse'&&e.button!==0)return;
   e.preventDefault();canvas.setPointerCapture(e.pointerId);
   pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});haltSpin();hideHint();filters()
 });
 canvas.addEventListener('pointermove',e=>{
   if(!pointers.has(e.pointerId))return;
   const a=pointers.get(e.pointerId),old=gap();
   pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(pointers.size>=2){if(old>8)magnify(gap()/old);return}
   const w=stage.clientWidth,h=stage.clientHeight;
   rotateBy((e.clientX-a.x)*4.75/Math.min(w,1.15*h),(e.clientY-a.y)*.98/h)
 });
 const release=e=>pointers.delete(e.pointerId);
 for(const evt of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(evt,release);
 canvas.addEventListener('wheel',e=>{e.preventDefault();magnify(Math.exp(-clamp(e.deltaY,-200,200)*.00142))},{passive:false});
 canvas.addEventListener('dblclick',e=>{e.preventDefault();resetView(which)});
 document.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey)return;
   if(words.open)return;
   if(picture.open)return;
   if(e.key===' '&&e.target.tagName==='BUTTON')return;
   const cmd={ArrowLeft:()=>rotateBy(-.14,0),ArrowRight:()=>rotateBy(.14,0),ArrowUp:()=>rotateBy(0,.042),ArrowDown:()=>rotateBy(0,-.042),' ':freeze,'+':()=>magnify(1.10),'=':()=>magnify(1.10),'-':()=>magnify(.91),Home:()=>resetView(which,true)};
   if(Object.hasOwn(cmd,e.key)){e.preventDefault();cmd[e.key]()}
 });
 $('save').onclick=()=>{
   const x=stage.clientWidth,y=stage.clientHeight,d=Math.min(1920/Math.max(x,y),Math.sqrt(2940000/(x*y)));
   renderer.setPixelRatio(d);renderer.setSize(x,y,false);draw();
   canvas.toBlob(blob=>{
    if(!blob){notify('这个浏览器未能保存图片，请直接截屏');return}
    if(saveURL)URL.revokeObjectURL(saveURL);
    saveURL=URL.createObjectURL(blob);
    $('snapshot').src=saveURL;$('download').href=saveURL;
    $('download').download='翩翩与星星-'+names[which]+'-'+(low?'轻量':'精细')+'.png';
    if(matchMedia('(pointer: coarse)').matches)picture.showModal();
    else {$('download').click();notify('已生成 PNG 预览图')}
   },'image/png');
   layout();draw()
 };
 const row=lines[0];
 $('texts').onclick=()=>{
   $('wordTitle').textContent=row.title;
   $('paras').replaceChildren(...row.p.map(s=>{let p=document.createElement('p');p.textContent=s;return p}));
   $('testCTA').textContent=row.cta;
   $('issue').textContent='星星  ✦  翩翩';
   $('manual').hidden=true;
   $('copyWords').querySelector('span').textContent='复制文案';
   words.showModal();$('exitWords').focus({preventScroll:true})
 };
 $('exitWords').onclick=()=>words.close();
 $('testCTA').onclick=()=>{words.close();resetView('pair',true)};
 $('exitPicture').onclick=()=>picture.close();
 for(const dlg of [picture,words]){
   dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
   dlg.addEventListener('close',()=>{previous=0;schedule()})
 }
 $('copyWords').onclick=async()=>{
   const text=[row.title,...row.p,'【'+row.cta+'】'].join('\n\n');
   const btn=$('copyWords').querySelector('span');
   try{await navigator.clipboard.writeText(text);btn.textContent='已复制'}catch(e){
    const a=$('manual');a.hidden=false;a.value=text;a.focus();a.select();
    if(document.execCommand('copy')){btn.textContent='已复制';a.hidden=true}
    else btn.textContent='请长按文字复制'
   }
 };
 window.addEventListener('blur',()=>{pointers.clear()});
 document.addEventListener('visibilitychange',()=>{previous=0;if(!document.hidden)schedule()});
 window.addEventListener('resize',resize);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();paused=true;explainFailure()});
 canvas.addEventListener('webglcontextrestored',()=>{$('busy').hidden=true;resetView(which,true)});
 if('ResizeObserver' in window)new ResizeObserver(resize).observe(container);
 $('busy').hidden=true;resetView('pair',true)
}


