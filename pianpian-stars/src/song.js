const {bells:pitches,bellColors:tones,notes:scoreNotes}=PP.music;
 const tune=scoreNotes.map(n=>n.midi),rhythm=scoreNotes.map(n=>n.beats);
 const keys=scoreNotes.map(n=>n.bell-1),harmony=scoreNotes.map(n=>n.harmony);
 const bars=[0,6,12,19,25],endNote=k=>k>=0&&bars.includes(k+1),lineOf=k=>k<6?0:k<12?1:k<19?2:3;
const slidePart=k=>k>=14&&k<18;
const keyNotes=[62,64,65,67,69,71,72,74,76,77,79,81,83];
let bells=[],whites=[],lastChime=0,nextSweepNote=0,hold=null,gesture=null,tappedEnd=-1;
const heldFor=k=>k===24?PP.music.finalHoldMs:PP.music.holdMs;
const pointOnBell=i=>rectOf(bells[i],91/196);
let duetToken=0,noteStep=0,songMode='off',swingTimers=[];
function buildBells(){
 $('bells').innerHTML=tones.map((t,i)=>{
  let f=(i+.5)/5,x=(22+f*800)/844,y=-35+390*x*(1-x);
  return `<button class="bell" id="b${i}" aria-label="星铃 ${i+1}" style="--tone:${t};left:${100*f}%;top:${y*.5}%">
   <svg viewBox="0 0 100 196" aria-hidden="true"><defs>
   <radialGradient id="felt${i}" cx=".35" cy=".26" r=".81"><stop stop-color="${t}"/><stop offset=".62" stop-color="${t}"/><stop offset="1" stop-color="#55576b"/></radialGradient>
   <radialGradient id="shade${i}" cx=".3" cy=".19" r=".65"><stop stop-color="#fffffc" stop-opacity=".27"/><stop offset=".96" stop-color="#fff" stop-opacity="0"/></radialGradient>
   </defs>
   <path d="M50 0V154" stroke="#d8d4ce" stroke-width="3"/><path d="M50 0V156" stroke="#85819b" stroke-width="2" stroke-dasharray="1 4"/>
   <circle cx="50" cy="4" r="6" fill="url(#felt${i})"/><circle cx="50" cy="26" r="4" fill="#c8c3c8"/><circle cx="50" cy="44" r="9" fill="url(#felt${i})"/>
   <circle cx="50" cy="91" r="40" fill="url(#felt${i})"/><circle cx="50" cy="91" r="40" fill="url(#shade${i})"/>
   <circle cx="50" cy="91" r="32.8" fill="none" stroke="#f5ebde" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="4 5"/>
   <use href="#clothstar" x="31" y="71" width="38" height="38" style="color:#f6f0e5"/>
   <path d="M42 91q3.5 5 6 0m5 0q3.5 5 6 0" stroke="#60586a" stroke-width="1.6" fill="none" stroke-linecap="round"/>
   <circle cx="50" cy="142" r="4" fill="#d0cacc"/><circle cx="50" cy="158" r="9" fill="url(#felt${i})"/>
   <g class="halo" fill="none" stroke="#ffe1a1" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="50" cy="91" r="47" stroke-width="2.3"/>
    <circle cx="50" cy="91" r="53" stroke-width="1" stroke-dasharray="1 8"/>
    <path d="M39 185L50 177L61 185" stroke-width="4"/>
   </g>
   <circle class="meter" cx="50" cy="91" r="47" transform="rotate(-90 50 91)" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100" fill="none" stroke-width="6" stroke-linecap="round" stroke="#ffde87"/>
   </svg></button>`
 }).join('');
 bells=all('.bell');
 bells.forEach((b,i)=>{b.onclick=e=>{if(!e.detail)hitBell(i,'click')}});
 // Match the perspective of the painted piano in the background.
 const edges=[0,54,135,216,294,371,449,525,601,677,753,831,910,941];
 const black=[0,2,3,4,6,7,9,10,11];
 const names=['哆','升哆','来','升来','咪','发','升发','嗦','升嗦','啦','升啦','西'];
 function key(n,x,w,sharp,tilt){
  const btn=document.createElement('button');btn.className=sharp?'black':'white';btn.dataset.n=n;
  btn.setAttribute('aria-label','琴键 '+names[n%12]+(Math.floor(n/12)-1));
  btn.style.cssText='left:'+(x*100/941)+'%;width:'+(w*100/941)+'%;--slant:'+tilt+'deg';
  if(!sharp)btn.innerHTML='<svg aria-hidden="true"><use href="#spark"/></svg>';
  btn.onclick=e=>{if(!e.detail)playKey(btn,'click')};
  $('piano').append(btn);return btn
 }
 whites=keyNotes.map((n,i)=>key(n,edges[i],edges[i+1]-edges[i],false,Math.atan((edges[i]-450)*.001)*180/Math.PI));
 for(const [i,x] of black.entries())key(keyNotes[x]+1,[6,84,230,309,445,525,654,733,872][i]-19,38,true,[-35,-29,-17,-12,-2,6,19,25,37][i]);
 attachInstrument($('instrument'),false);attachInstrument($('piano'),true)
}
function layoutInstrument(x,y,w,h){
 Object.assign($('piano').style,{left:x+'px',top:(y+h*1508/1672)+'px',width:w+'px',height:(h*126/1672)+'px'});
 if(songMode==='answer')showSlide()
}
function aim(i,k=-1){
 bells.forEach((b,j)=>{
  b.classList.toggle('active',i===j);
  b.classList.toggle('long',i===j&&endNote(k)&&songMode==='answer');
  if(j===i)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')
 });
 for(const b of whites)b.classList.toggle('aimed',+b.dataset.n===tune[k])
}
function keyGlow(b){
 if(!b)return;
 clearTimeout(b.dim);b.classList.add('lit');
 b.dim=setTimeout(()=>b.classList.remove('lit'),460)
}
function ring(i,n,subtle=false,k=-1){
 const b=bells[i],pos=pointOnBell(i),time=performance.now();
 clearTimeout(swingTimers[i]);b.classList.remove('struck');void b.offsetWidth;
 b.classList.add('struck');swingTimers[i]=setTimeout(()=>b.classList.remove('struck'),535);
 const partner=k>=0&&(time-lastChime>125||endNote(k))?harmony[k]:0;
 // Coalesced pointer events should still play an arpeggio, even on a quick swipe.
 let delay=0;
 if(k>=14&&k<=18&&songMode==='answer'){
  delay=Math.max(0,nextSweepNote-time);nextSweepNote=time+delay+94
 }else nextSweepNote=0;
 if(k>=0)lastChime=time;
 Score.duet(n,partner,i,subtle,endNote(k),delay/1000);
 const white=whites[keyNotes.indexOf(n)];keyGlow(white);
 Spark.note(...pos,tones[i],subtle?.68:1);Fx.dust(...pos,tones[i],subtle?7:15,.84);
 if(partner&&white)Spark.pop(...rectOf(white,.66),'sun',.44)
}
function showSlide(){
 const svg=$('glide');svg.replaceChildren();
 if(songMode!=='answer'||!slidePart(noteStep))return;
 const base=$('instrument').getBoundingClientRect(),g=game.getBoundingClientRect();
 const pos=i=>{let [x,y]=pointOnBell(i);return [x-base.x+g.x,y-base.y+g.y]};
 const w=base.width/5,r=w*.405;
 const pair=[];
 for(let i=keys[noteStep];i>=1;i--){
  const a=pos(i),b=pos(i-1),ang=Math.atan2(b[1]-a[1],b[0]-a[0]),span=Math.hypot(b[0]-a[0],b[1]-a[1]);
  pair.push('<g transform="translate('+a[0]+' '+a[1]+') rotate('+(ang*180/Math.PI)+')"><path d="M'+r+' 0 H'+(span-r)+'"/><path class="tip" d="M'+(span*.5-3)+' -3 l4 3 -4 3"/></g>')
 }
 const [a,b]=pos(keys[noteStep]),[x,y]=pos(0);
 const bottom=Math.max(...bells.map((_,i)=>pos(i)[1]))+w*.91;
 svg.innerHTML=pair.join('')+'<path class="swipe" d="M'+a+' '+(b+w*.79)+' Q'+((x+a)/2)+' '+(bottom+w*.20)+' '+x+' '+(y+w*.79)+'"/><path class="tip" d="M'+(x+9)+' '+(y+w*.79-1)+' l-9 1 4 8"/>'
}
function sing(k){
 const intro=$('musicIntro');intro.classList.toggle('lyric',k>=0);
 if(k<0){intro.textContent='你弹生日歌，我来配和声。';return}
 const line=lineOf(k),words=line===2?'祝翩翩生日快乐':'祝你生日快乐';
 intro.innerHTML=[...words].map((c,i)=>{
  const j=i+bars[line];
  return '<span class="'+(j<k?'lit':j===k?'sing':'')+'">'+c+'</span>'
 }).join('')
}
function progress(k){
 const line=lineOf(k),a=bars[line],end=bars[line+1];
 $('barNo').textContent='第'+['一','二','三','四'][line]+'句';
 $('pips').innerHTML=Array.from({length:end-a},(_,j)=>'<i class="'+(k>a+j?'past':k===a+j?'active':'')+(a+j===end-1?' sustain':'')+'"></i>').join('');
 $('scoreline').setAttribute('aria-label','第 '+(line+1)+' 句，共 4 句，第 '+(k-a+1)+' 个音')
}
function indicate(){
 const k=noteStep,i=keys[k],end=endNote(k);
 progress(k);aim(i,k);showSlide();
 const text=end?'按住亮星，直到光圈蓄满':slidePart(k)?'从亮星向左滑，也可以逐颗点':(k===1||k===7||k===13||k===20)?'再点一次同一颗星':'轻点发亮的星星';
 $('musicHint').innerHTML=end?'<b>长按</b>亮星，直到光圈蓄满':slidePart(k)?'从亮星<b>向左滑</b>，也可以逐颗点':text;
 sing(end&&tappedEnd===k?k:k-1);
 say(text+'，从左数第'+(i+1)+'颗。')
}
function startMusic(){
 ++duetToken;stopGesture();nextSweepNote=0;noteStep=0;tappedEnd=-1;songMode='answer';lastChime=0;
 $('musicTitle').textContent='会唱歌的星星';$('playing').hidden=false;$('musicNext').hidden=true;
 $('assist').querySelector('span').textContent='听这一句';
 $('again').innerHTML=icon('note')+'听完整合奏';indicate()
}
function completeNote(k){
 if(k!==noteStep||songMode!=='answer')return;
 tappedEnd=-1;noteStep++;
 const pos=pointOnBell(keys[k]);
 if(endNote(k)){
   Spark.pop(...pos,'sun',1.25);Fx.dust(...pos,'#fff0b9',40,1.32);
   if(gesture)gesture.done=true;
   if(noteStep===tune.length){
    songMode='free';aim(-1);showSlide();$('playing').hidden=true;$('musicNext').hidden=false;
    $('musicIntro').classList.remove('lyric');$('musicTitle').textContent='唱给翩翩';$('musicIntro').textContent='合奏完成！试试下方的琴键吧。';
    say('生日歌完成，可以自由弹奏，也可以去许愿了。');
    for(let i=0;i<5;i++)later(()=>{if(songMode==='free')Spark.pop(...pointOnBell(i),['ice','rose','sun','ice','rose'][i],.86)},90+i*94);
    return
   }
 }
 const next=pointOnBell(keys[noteStep]);
 if(keys[k]!==keys[noteStep])Spark.fly(pos,next,'sun',endNote(k)?.48:.26,'song');
 indicate()
}

// Each long note has three equivalent controls: press, tap twice or use a key.
function endHold(why){
 if(!hold)return;
 const {k,button,meter,start,raf}=hold;
 cancelAnimationFrame(raf);hold=null;button.classList.remove('holding');
 meter.setAttribute('stroke-dashoffset','100');
 if(scene!=='music'||k!==noteStep||songMode!=='answer')return;
 if(why==='cancel'){indicate();return}
 if(why==='finish'||performance.now()-start>=heldFor(k)){
   completeNote(k);return
 }
 tappedEnd=k;
 $('musicHint').innerHTML='再点一次亮星，也能弹出长音';
 say('再点一次或按住这颗星')
}
function stopGesture(){
 gesture=null;endHold('cancel')
}
function startHold(k,id){
 const button=bells[keys[k]],meter=button.querySelector('.meter');
 sing(k);const state=hold={button,meter,k,id,start:performance.now(),raf:0};
 const pos=pointOnBell(keys[k]);let last=0;
 button.classList.add('holding');
 $('musicHint').textContent='按住，等金色光圈合拢';
 function advance(now){
  if(state!==hold)return;
  if(changing||scene!=='music'||dlg.open||document.hidden){stopGesture();return}
  const u=Math.max(0,(now-state.start)/heldFor(k));
  if(u>=1){endHold('finish');return}
  meter.setAttribute('stroke-dashoffset',100*(1-u));
  if(now-last>32){last=now;const angle=2*Math.PI*u-Math.PI/2,r=button.clientWidth*.47;
    Spark.sweep(pos[0]+Math.cos(angle)*r,pos[1]+Math.sin(angle)*r,'sun')
  }
  state.raf=requestAnimationFrame(advance)
 }
 state.raf=requestAnimationFrame(advance)
}
function hitBell(i,id='click',drag=false){
 if(scene!=='music'||changing||dlg.open||hold||i<0||i>=5)return;
 if(songMode==='demo'||songMode==='replay')endPlay();
 if(songMode==='free'){ring(i,pitches[i]);return}
 if(songMode!=='answer')return;
 let k=noteStep;
 if(i!==keys[k]){
   if(!drag){
    ring(i,pitches[i],true);
    Spark.pop(...pointOnBell(keys[k]),'sun',.49)
   }
   return
 }
 ring(i,tune[k],false,k);
 if(!endNote(k)||tappedEnd===k||id==='click')completeNote(k);
 else startHold(k,id)
}
function playKey(b,id){
 if(!b||hold||scene!=='music'||changing||dlg.open)return;
 if(songMode==='demo'||songMode==='replay')endPlay();
 const n=Number(b.dataset.n);
 if(n===tune[noteStep]&&songMode==='answer'){hitBell(keys[noteStep],id);return}
 keyGlow(b);Score.duet(n,0,2,true,false);Spark.note(...rectOf(b,.47),'#ffe5a4',.74)
}
function attachInstrument(zone,piano){
 zone.oncontextmenu=e=>e.preventDefault();
 zone.addEventListener('pointerdown',e=>{
  if(e.button>0||gesture||hold||changing||scene!=='music'||dlg.open)return;
  const el=e.target.closest('button');if(!el)return;
  e.preventDefault();zone.setPointerCapture(e.pointerId);
  const index=+el.id[1];
  gesture={id:e.pointerId,piano,index,el,done:false};
  if(piano)playKey(el,e.pointerId);else hitBell(index,e.pointerId)
 });
 zone.addEventListener('pointermove',e=>{
  const g=gesture;if(!g||g.id!==e.pointerId||g.done||dlg.open||scene!=='music')return;
  const box=game.getBoundingClientRect();
  Spark.sweep(e.clientX-box.x,e.clientY-box.y,piano?'sun':'ice');
  if(hold)return;
  if(piano){
   const b=document.elementFromPoint(e.clientX,e.clientY)?.closest('#piano button');
   if(b&&b!==g.el){g.el=b;playKey(b,e.pointerId)}return
  }
  const rect=zone.getBoundingClientRect();
  if(e.clientY<rect.top||e.clientY>rect.bottom+rect.width*.16)return;
  const frac=(e.clientX-rect.left)*5/rect.width;
  if(frac<-.25||frac>5.25||Math.abs(frac-g.index-.5)<.58)return;
  const dest=Math.max(0,Math.min(4,Math.floor(frac)));
  // Fill missed columns during a fast swiping gesture even on 30 Hz screens.
  while(g.index!==dest&&!hold&&!g.done){
   g.index+=Math.sign(dest-g.index);hitBell(g.index,g.id,true)
  }
 });
 const release=e=>{
  if(gesture?.id!==e.pointerId)return;
  gesture=null;if(hold?.id===e.pointerId)endHold(e.type==='pointerup'?'release':'cancel')
 };
 for(const type of ['pointerup','pointercancel','lostpointercapture'])zone.addEventListener(type,release)
}
window.addEventListener('keyup',e=>{if(hold?.id==='key:'+e.key.toLowerCase())endHold('release')});
window.addEventListener('blur',stopGesture);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopGesture()});
function endPlay(){
 ++duetToken;
 if(songMode==='demo'){
  songMode='answer';$('assist').querySelector('span').textContent='听这一句';indicate()
 }else if(songMode==='replay'){
  songMode='free';aim(-1);$('musicIntro').classList.remove('lyric');$('again').innerHTML=icon('note')+'听完整合奏';
  $('musicIntro').textContent='星铃和琴键都可以自由弹奏。'
 }
}
function listenPhrase(full){
 if(scene!=='music'||changing||dlg.open)return;
 if(songMode==='replay'||songMode==='demo'){endPlay();return}
 if(!Score.on)notify('已静音，点右上角音符可开启声音');
 stopGesture();
 let id=++duetToken,line=lineOf(noteStep),k=full?0:bars[line],end=full?tune.length:bars[line+1];
 songMode=full?'replay':'demo';showSlide();
 if(full){
  $('again').innerHTML=icon('replay')+'停止播放';$('musicIntro').textContent='翩翩和星星的生日合奏'
 }else{
  $('musicHint').textContent='听完这一句，接着刚才的音弹';
  $('assist').querySelector('span').textContent='继续弹奏'
 }
 const advance=()=>{
   if(id!==duetToken||scene!=='music')return;
   if(dlg.open||document.hidden){later(advance,130);return}
   if(k>=end){endPlay();return}
   sing(k);if(!full)progress(k);
   aim(keys[k],k);ring(keys[k],tune[k],false,k);
   if(endNote(k))Spark.pop(...pointOnBell(keys[k]),'sun',.84);
   const delay=rhythm[k]*PP.music.beatMs;k++;later(advance,delay)
 };
 advance()
}
$('assist').onclick=()=>listenPhrase(false);
$('again').onclick=()=>listenPhrase(true);
$('retry').onclick=startMusic;

