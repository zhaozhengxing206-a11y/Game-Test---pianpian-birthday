const T=THREE,$=x=>document.getElementById(x),stage=$('stage'),canvas=$('model');
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true});
renderer.setClearColor(0,0);
const scene=new T.Scene(),camera=new T.OrthographicCamera(-2.5,2.5,1.5,-1.5,.01,100);
const shared={cast:{value:0},quality:1,grain:{value:fibers(T)},clay:{value:0}};
let kitties,worldLight,env;
 const versions={};
 function use(lite,sit) {
  const index=Number(lite)+2*Number(sit);
  if(kitties===versions[index]&&kitties)return;
  if(kitties)kitties.forEach(c=>c.main.visible=false);
  if(!versions[index]){
   const pack=sit?(lite?sitting:perch):(lite?reduced:baked);
   const input={...shared,lite,seated:sit,quality:lite?0:shared.quality};
   versions[index]=[false,true].map((cal,i)=>{
    const cat=kitten(T,scene,cal,input,pack[i]);
    shadows(cat);return cat
   });
  }
  kitties=versions[index]
 }
function shadow(){
 const c=document.createElement('canvas');c.width=c.height=128;
 const ctx=c.getContext('2d'),a=ctx.createRadialGradient(64,64,2,64,64,64);
 for(let [u,o] of [[0,1],[.27,.81],[.61,.26],[.87,.045],[1,0]])a.addColorStop(u,'rgba(255,255,255,'+o+')');
 ctx.fillStyle=a;ctx.fillRect(0,0,128,128);return new T.CanvasTexture(c)
}
const shade=shadow();
function shadows(cat){
 const blob=(x,z,w,d,a)=>{let mat=new T.MeshBasicMaterial({map:shade,transparent:true,opacity:a,color:0x331d43,depthWrite:false});const m=put(cat.main,new T.Mesh(new T.PlaneGeometry(w,d),mat),x,.003,z);m.rotation.x=-Math.PI/2;return m};
 if(cat.seated){
  for(let i=0;i<8;i++){
   const t=cat.flexible.rest[2+i*2];blob(t.x,t.z,.62,.564,.217)
  }
 }
 blob(.06,-.066,1.67,2.3,.39);blob(0,-.037,.98,1.92,.32);
 cat.toes=[];
 for(let j=0;j<2;j++)for(let i of [-1,1])cat.toes.push(blob(i*(j?.205:.217),j?.403:-.482,.57,.615,.87))
}
let low=false,room=0,gazeLead=0,tailLag=0,reachLock=null,summon=-20;
function reachEase(t,friend){
 const pulse=u=>{const a=clamp(u);return a*a*(3-2*a)};
 return pulse(t/(friend?.248:.238))*(1-pulse((t-(friend?.41:.44))/.433))
}
let which='pair',turn=0,tilt=.251,zoom=1,walking=1,now=.981,play=false,marker;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(v,b));
const lerp=(a,b,t)=>a+(b-a)*t;
const gameCamera=new T.PerspectiveCamera(52,390/844,.1,45);
gameCamera.position.set(0,4.35,11);gameCamera.rotation.x=-.135;
function ground(u,v,aspect){
 const height=4.35,depth=11,si=Math.sin(.135),co=Math.cos(.135),scale=2*Math.tan(26*Math.PI/180);
 const y=(v-.5)*scale,q=height*(co-y*si)/(y*co+si);
 return {x:(u-.5)*aspect*scale*(q*co+height*si),z:depth-q}
}
function layout(){
 const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight);
 const target=Math.min(devicePixelRatio||1,2.5,Math.sqrt(3750000/(w*h)));
 renderer.setPixelRatio(target);
 renderer.setSize(w,h,false);
}
function updateFeet(cat,step){
 if(cat.seated){
  for(let i=0;i<2;i++)cat.toes[i].position.z=-.181;
  cat.toes[cat.cal?3:2].material.opacity=.82*(1-cat.uniform.riseChest.value);
  return
 }
 for(let i=0;i<4;i++){
  const m=cat.toes[i],cur=step+i%2*Math.PI+(i<2?1.116:0),lift=Math.max(0,Math.sin(cur))**1.54;
  m.position.z=(i<2?-.502:.408)+walking*(-Math.cos(cur)*.226+(i>=2?.22*lift:-.016*lift));
  m.material.opacity=.85*(1-.88*lift*walking);
  m.scale.setScalar(1+.36*lift*walking)
 }
}
function draw(){
 const sit=which==='sit';use(low,sit);
 const ratio=Math.max(1,stage.clientWidth)/Math.max(1,stage.clientHeight),game=which==='game',meet=which==='meet',pair=game||sit||meet||which==='pair';
 const portrait=clamp((1.23-ratio)/.57),port=pair?portrait:0;
 const ease=clamp(Math.abs(Math.sin(turn*.5))*2.68),wide=ease*ease*(3-2*ease),above=clamp((tilt-.271)/.262);
 const width=sit?Math.max(4.32,(2.579+.24*wide+.27*above)*ratio)/zoom:meet?Math.max(5.446,(2.525+.79*Math.abs(Math.sin(turn))*Math.sin(tilt+.25)+Math.max(0,tilt-.21)*1.25)*ratio)/zoom:Math.max(pair?4.74-.59*port+wide*(1.393+.32*port):2.98+.346*wide,(pair?2.517+.234*wide+.27*above:2.385+above*.26)*ratio)/zoom;
 const pitch=sit?tilt-.037:meet?tilt-.061:tilt+.135*port,aim=sit?.979:meet?1.062:.946-.045*port;
 camera.left=-width/2;camera.right=-camera.left;camera.top=-camera.left/ratio;camera.bottom=-camera.top;
 camera.position.set(0,aim+Math.sin(pitch)*8,Math.cos(pitch)*8);
 camera.lookAt(0,aim,0);camera.updateProjectionMatrix();
 gameCamera.aspect=ratio;gameCamera.updateProjectionMatrix();
 marker.update(game||meet,meet?{x:0,z:.55,meet:true,spin:turn}:ground(.811,.746,ratio),now);
 for(const cat of kitties){
  const f=cat.cal;
  cat.main.visible=pair||(f?which==='pal':which==='lead');
  if(!cat.main.visible)continue;
  const gesture={lead:gazeLead,lag:tailLag};
  if(sit){
   const x=f?-.771:.759,z=f?-.115:0,side=f?1:-1;
   cat.main.position.set(x*Math.cos(turn)+z*Math.sin(turn),0,z*Math.cos(turn)-x*Math.sin(turn));
   cat.main.scale.setScalar(f?.935:1);
   const sharedLook=play?.35*Math.pow(Math.max(0,Math.cos(now*.836+(f?0:.62))),9):0;
   const urge=sharedLook+(.806-sharedLook)*walking;
   const beat=now-summon-(f?.36:0);
   const raised=reachLock==null?reachEase(beat,f):Array.isArray(reachLock)?reachLock[Number(f)]:reachLock;
   const tap=Math.sin((beat-.191)*14.42)*Math.max(0,1-Math.abs(beat-.389)/.284)*raised;
   const {step}=cat.pose(now,turn+Math.PI-side*reachTurn(raised),0,!play,0,{
    reach:raised,pulse:tap,pan:-side*(.183+urge)*(1-raised)+side*.145*raised+gazeLead*.75,
    pitch:-.246+(.252*urge+(play?.023*Math.sin(now*1.84+(f?1:0)):0))*(1-raised)-.111*raised,
    bank:side*((-.054-.137*urge)*(1-raised)+.094*raised),eyeX:-side*.021,eyeY:.011});
   updateFeet(cat,step)
  }else if(game){
   const pt=ground((f?.216:.527)+clamp((.553-ratio)*.435,0,.048),f?.803:.838,ratio);
   cat.main.position.set(pt.x,0,pt.z);cat.main.scale.setScalar(f?.783:.846);
   const {step}=cat.pose(now,turn+(f?.631:.50),walking,!play,-.094,{...gesture,pan:f?-.012:-.022,pitch:(f?-.219:-.19)+.059*walking,bank:(f?.047:-.022)*(1-.39*walking),eyeX:.019,eyeY:.003,steady:.682});
   updateFeet(cat,step);
  }else if(meet){
   const x=f?-1.154:1.129,z=f?-.131:.118;
   cat.main.position.set(x*Math.cos(turn)+z*Math.sin(turn),0,z*Math.cos(turn)-x*Math.sin(turn));
   cat.main.scale.setScalar(f?.935:1);
   const {step}=cat.pose(now,turn+(f?.957:-.866),walking,!play,f?.03:-.465,gesture);
   cat.neck.rotation.y+=f?.054:.587;
   cat.neck.rotation.x+=f?-.031:.018;
   cat.neck.rotation.z+=f?.006:-.085;
   cat.uniform.gaze.value.x=f?.042:-.035;
   cat.uniform.gaze.value.y=(f?-.004:-.018)+(play?.006*Math.sin(1.677*now):.001);
   updateFeet(cat,step);
  }else{
   const x=pair?(f?lerp(-1.044,-.874,port)-wide*.256:lerp(1.136,.914,port)+wide*.22):0;
   const z=pair?(f?lerp(-.584,-1.764,port):lerp(.479,1.577,port)):0;
   cat.main.position.set(x,0,z);
   cat.main.scale.setScalar(pair&&f?.926-.033*port:1);
   const {step}=cat.pose(now,turn+(f?.834:.817)-port*.146,walking,!play,0,gesture);
   cat.neck.rotation.x-=port*.066;
   updateFeet(cat,step)
  }
 }
 env.room.value=game?2:room;
 env.screen.value.set(stage.clientWidth,stage.clientHeight);
 worldLight.floor.visible=!low;
 if(!low)worldLight.project();
 renderer.render(scene,game?gameCamera:camera)
}
function frame(opts={}){
 low=opts.low??(opts.which==='game');room=opts.room??(opts.clay?1:0);
 which=opts.which??'pair';turn=opts.yaw??0;tilt=opts.tilt??.251;zoom=opts.zoom??1;now=opts.at??.981;reachLock=opts.reach??null;summon=opts.summon??-20;walking=opts.walk??Number(which!=='meet'&&which!=='sit');gazeLead=opts.lead??0;tailLag=opts.lag??0;shared.clay.value=opts.clay??0;play=!!opts.play;
 draw()
}
function triangleCount(){
 return kitties.filter(c=>c.main.visible).reduce((n,c)=>n+c.tris+c.coat,0)
}
function startup(){
 env=landscape(T,scene,$('back'));
 marker=starMarker(T,scene,shade);
 worldLight=sunset(T,renderer,scene,shared.cast);
 if(window.QA){
   document.documentElement.classList.add('clean');
   window.addEventListener('resize',()=>{layout();draw()});
   layout();draw()
 }else viewer();
 window.ready=true;
}
if($('back').complete)startup();else $('back').addEventListener('load',startup,{once:true});



