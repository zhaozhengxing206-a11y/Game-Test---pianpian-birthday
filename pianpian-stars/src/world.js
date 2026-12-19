// Four scenes reuse the same articulated kittens. World coordinates remain
// independent of phone size. The portrait and seated shots have their own lens.
const World=(()=>{
 const T=window.THREE,cv=document.getElementById('world'),button=document.getElementById('seekStar'),ping=document.getElementById('mark');
 const pi=Math.PI,TAU=pi*2,S=Math.sin,C=Math.cos,clip=(x,a,b)=>Math.max(a,Math.min(b,x)),rand=Math.random;
 let w=1,h=1,active=false,mode='',ready=false,clock=0,frame=0,scene,camera,renderer,ctx,hero,pal,star,sd,halo,shadowMap,stamp=0,marks=[],count=0,collect=null,wait=0,keys={},last=0;
 const H=4.35,Z=11,tilt=.135,scale=2*Math.tan(26*pi/180),si=S(tilt),co=C(tilt);
 const point=(x,y,z)=>{let d=(Z-z)*co+(H-y)*si;return [w/2+x*h/(scale*d),h*(.5+((H-y)*co-(Z-z)*si)/(scale*d)),h/(d*scale)]};
 function ground(u,v){let y=(v-.5)*scale,q=H*(co-y*si)/(y*co+si);return {x:(u-.5)*(w/h)*scale*(q*co+H*si),z:Z-q}}
 // Slot 0 is a close-up, expressed in local 3D space below. Only walk targets use viewport ratios.
 const slots=[null,...PP.journey.walk.map(p=>[p.x,p.y])];
 const total=slots.length;
 let stop={x:0,z:0},target=ground(.5,.76);
 function place(a,u,v){let p=ground(u,v);a.x=p.x;a.z=p.z}
 function restrict(a){let [X,Y]=point(a.x,0,a.z);let p=ground(clip(X/w,.232,.768),clip(Y/h,.695,.893));a.x=p.x;a.z=p.z}

 const first=document.getElementById('firstStar'),modal=document.getElementById('dlg'),still=matchMedia('(prefers-reduced-motion:reduce)');
 const follow=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt)),arc=(a,b)=>Math.atan2(S(b-a),C(b-a));
 const packed=null/*PACK*/,restAtlas=null/*SEATED*/;
 /*RIG*/
 let closeup,shared,ell=0,shine=null,aimX=0,aimY=0,focus=0,finished=-1,rise=0;
 let lens={width:5.46,anchor:.807,pitch:.267};
 function screen(x,y,z){
  if(mode==='walk')return point(x,y,z);
  const q=w/lens.width;
  return [w/2+q*x,lens.anchor*h+q*(z*S(lens.pitch)-y*C(lens.pitch)),q]
 }
 function compose(){
  const sit=mode==='stars',ending=mode==='run';
  const delta=clip((w/h-.54)*.22,-.022,.06);
  lens=sit?{width:4.37,pitch:.223,anchor:.796-delta*.39}:ending?{width:5.58,pitch:.204,anchor:.794-delta*.36}:{width:5.46,pitch:.285,anchor:.814-delta*.28};
  if(!renderer)return;
  const {width,anchor,pitch}=lens;
  closeup.position.set(0,8*S(pitch),8*C(pitch));closeup.lookAt(0,0,0);
  closeup.left=-width*.5;closeup.right=width*.5;closeup.top=anchor*h/w*width;closeup.bottom=(anchor-1)*h/w*width;
  closeup.updateProjectionMatrix()
 }
 function resize(W,HH){
  const old=mode==='walk'&&ready&&hero?[hero,pal,stop].map(p=>{const [x,y]=point(p.x,0,p.z);return [x/w,y/h]}):null;
  w=Math.max(1,W);h=Math.max(1,HH);
  if(!ready)return;
  if(old){[hero,pal,stop].forEach((p,i)=>place(p,...old[i]));pal.goal=null;pal.pause=0}
  if(count>0&&count<total)target=ground(...slots[count]);
  const dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(1680000/(w*h)));
  if(renderer){
   if(Math.abs(renderer.getPixelRatio()-dpr)>.001)renderer.setPixelRatio(dpr);
   if(cv.width!==Math.floor(w*dpr)||cv.height!==Math.floor(h*dpr))renderer.setSize(w,h,false);
   camera.aspect=w/h;camera.updateProjectionMatrix()
  }else if(ctx){cv.width=w*dpr;cv.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)}
  compose()
 }
 let materials=new Map(),atlas;
 function add(parent,o,x=0,y=0,z=0){parent.add(o);o.position.set(x,y,z);return o}
 function group(parent,...v){return add(parent,new T.Group(),...v)}
 function mat(c){if(!materials.has(c))materials.set(c,new T.MeshLambertMaterial({color:c}));return materials.get(c)}
 function mesh(p,g,c,...v){return add(p,new T.Mesh(g,typeof c==='object'?c:mat(c)),...v)}
 function yarn(p,c,pts,r=.012,n=12){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a))),n,r,6,false),c)}
 function starMesh(p,c,r,...v){
  let shape=new T.Shape(),pts=[];
  for(let j=0;j<10;j++){let a=j*pi/5,l=r*(j%2?.57:1);pts.push([l*S(a),l*C(a)])}
  function btw(j,t){let a=pts[(10+j)%10],b=pts[(11+j)%10];return [a[0]*(1-t)+b[0]*t,a[1]*(1-t)+b[1]*t]}
  shape.moveTo(...btw(-1,.76));
  for(let j=0;j<10;j++){shape.quadraticCurveTo(...pts[j],...btw(j,.24));shape.lineTo(...btw(j,.76))}
  shape.closePath();let g=new T.ExtrudeGeometry(shape,{depth:r*.2,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:r*.089,bevelThickness:r*.2,curveSegments:4});g.translate(0,0,-r*.1);return mesh(p,g,c,...v)
 }
 function fadeMap(){
  const m=document.createElement('canvas');m.width=m.height=96;let c=m.getContext('2d'),g=c.createRadialGradient(48,48,1,48,48,48);
  for(let [x,a] of [[0,1],[.23,.81],[.5,.43],[.74,.15],[1,0]])g.addColorStop(x,'rgba(255,255,255,'+a+')');
  c.fillStyle=g;c.fillRect(0,0,96,96);return new T.CanvasTexture(m)
 }
 function contact(o,x,z,a,b,opacity=.58,color=0x21192f){let m=mesh(o,new T.PlaneGeometry(a,b),new T.MeshBasicMaterial({map:shadowMap,color,transparent:true,opacity,depthWrite:false}),x,.002,z);m.rotation.x=-pi/2;return m}

 function actor(friend){
  const a={pal:friend,x:0,z:0,y:0,angle:0,sc:1,rigs:[],foot:[],base:[],echo:[]};
  if(!renderer)return a;
  const group3=a.shadow=group(scene);
  const shade=(x,z,width,depth,op)=>contact(group3,x,z,width,depth,op,0x351938);
  a.base=[shade(.049,-.06,1.855,2.41,.41),shade(0,-.035,1.118,1.95,.33)];
  for(let j=0;j<2;j++)for(let i of [-1,1])a.foot.push(shade(i*(j?.205:.217),j?.403:-.482,.578,.636,.85));
  for(let i=0;i<6;i++)a.echo.push(shade(0,0,.548,.587,.2));
  return a
 }
 function dress(a,sitting){
  if(!renderer)return;
  const j=+sitting;
  a.rigs[j]??=kitten(T,scene,a.pal,{...shared,seated:sitting},(j?restAtlas:packed)[+a.pal]);
  a.cat=a.rigs[j];for(const f of a.rigs)if(f)f.main.visible=f===a.cat;
  for(const m of a.echo)m.visible=sitting
 }
 function make(){
  if(ready)return;
  if(T)try{
   let gl=cv.getContext('webgl2',{antialias:true,alpha:true,premultipliedAlpha:true})||cv.getContext('webgl',{antialias:true,alpha:true,premultipliedAlpha:true});
   if(gl)renderer=new T.WebGLRenderer({canvas:cv,context:gl,alpha:true,antialias:true});
  }catch(e){renderer=null}
  if(renderer){
   scene=new T.Scene();camera=new T.PerspectiveCamera(52,w/h,.1,45);camera.position.set(0,H,Z);camera.rotation.x=-tilt;
   renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;
   scene.add(new T.HemisphereLight(0xf3f2ff,0xffc5bf,1.88));
   add(scene,new T.DirectionalLight(0xffecd6,1.98),-4,7,4);
   add(scene,new T.DirectionalLight(0xffc48f,2.64),3,4,-6);

   shadowMap=fadeMap();closeup=new T.OrthographicCamera(-3,3,6,-6,.1,56);
   shared={quality:0,lite:true,grain:{value:fibers(T)},clay:{value:0}};
   star=group(scene);starMesh(star,new T.MeshLambertMaterial({color:0xfff4db,emissive:0x75695d}),.255,0,0,0);
   for(let s of [-1,1])yarn(star,0x705c68,[[s*.041,.016,.081],[s*.064,-.003,.081],[s*.091,.015,.081]],.009,6);
   yarn(star,0x855d6b,[[-.023,-.038,.081],[0,-.051,.081],[.022,-.038,.081]],.006,6);
   halo=add(star,new T.Sprite(new T.SpriteMaterial({map:shadowMap,color:0xe4e9ff,blending:T.AdditiveBlending,opacity:.46,depthWrite:false})),0,0,0);
   halo.scale.setScalar(1.18);
   // A collectible remains readable even when a waving tail crosses it.
   let depth=1;
   star.traverse(o=>{if(o.material){o.renderOrder=o===halo?1:++depth;o.material.depthTest=false;o.material.depthWrite=false;o.material.transparent=true}});
   sd=contact(scene,0,0,.82,.47,.23);
   for(let i=0;i<32;i++){let m=contact(scene,0,0,.157,.284,.28);m.visible=false;marks.push({mesh:m,t:0})}
  }else{
   ctx=cv.getContext('2d');
   atlas=[ART.cat0,ART.cat1].map(src=>{let im=new Image();if(src)im.src=src;return im});
   for(let i=0;i<32;i++)marks.push({t:0})
  }
  hero=actor(false);pal=actor(true);ready=true;resize(w,h)
 }
 function enter(which,onPick){
  active=['walk','oasis','run','stars'].includes(which);mode=which;cv.hidden=!active;
  cancelAnimationFrame(frame);frame=0;
  if(!active)return;
  make();compose();keys={};collect=onPick;wait=0;ell=0;shine=null;last=performance.now();
  aimX=aimY=focus=rise=0;finished=-1;
  count=mode==='walk'?1:mode==='oasis'?0:total;
  button.hidden=mode!=='walk';ping.hidden=true;
  if(mode==='oasis')first.disabled=false;
  for(let o of marks){o.t=0;if(o.mesh)o.mesh.visible=false}
  for(let a of [hero,pal]){
   Object.assign(a,{liftStart:-20,reach:0,origin:0,cast:null,aim:0,fromAim:0,toAim:0,starY:0,delayed:0,step:0,phase:a.pal?-.753:0,move:0,lead:0,lag:0,jump:0,land:0,speed:0,last:0,stance:.61,pause:0,goal:null,pace:0,pan:0,watch:0,tilt:0,glance:0,roll:0,y:0});
   dress(a,mode==='stars')
  }
  if(mode==='walk'){
   const margin=clip((.553-w/h)*.435,0,.048);
   place(hero,.527+margin,.838);place(pal,.216+margin,.803);
   hero.angle=.5;pal.angle=.651;target=ground(...slots[1]);stop={x:hero.x,z:hero.z}
  }
  update(0);draw();frame=requestAnimationFrame(loop)
 }
 function look(j,i,cast){
  if(!active||mode!=='stars')return;
  const m=document.getElementById('s'+j+'-'+i);
  if(m){
   const r=m.getBoundingClientRect(),q=cv.getBoundingClientRect();
   aimX=clip(((r.left-q.left+r.width*.5)/w-.5)*1.19,-.41,.41);
   aimY=clip(((r.top-q.top+r.height*.5)/h-.33)*.69,-.105,.105)
  }else{aimX=(j?1:-1)*.18;aimY=0}
  // Capture the current pose on a quick second tap so no joint snaps home.
  const a=j?hero:pal;
  a.liftStart=clock;a.origin=a.reach;a.cast=cast;
  a.fromAim=a.aim;
  a.toAim=clip((.26-Math.abs(aimX)/1.19)*5.26,-1,1);a.starY=aimY;
  focus=1.03
 }
 function pawPoint(a){
  if(renderer&&a.cat.parts.paw){
   const v=a.cat.parts.paw.localToWorld(new T.Vector3(0,.175,.002));
   return screen(v.x,v.y,v.z).slice(0,2)
  }
  return screen(a.x+(a.pal?-1:1)*(.607-.012*a.aim)*a.sc,1.815*a.sc,a.z-.623).slice(0,2)
 }
 // Place the front of the head just ahead of the trunk while cornering.
 // Angular velocity is low-pass filtered, so the tail keeps moving at a stop.
 function steer(a,desired,rate,dt){
  // On the way back to her idle stance, unwind the turn she just made.
  // Always picking the shortest arc at ±π can turn two half-turns into a spin.
  const raw=desired-a.angle;
  const delta=a.pal&&Math.abs(raw)<3.774?raw:arc(a.angle,desired),turn=clip(delta*8.1,-rate,rate);
  a.lead=follow(a.lead,clip(delta*.39,-.32,.32),15.4,dt);
  a.lag=follow(a.lag,clip(-.109*turn,-.57,.57),5.56,dt);
  a.angle+=turn*dt;
  if(a.pal)a.angle=arc(0,a.angle);
  return delta
 }
 function takeStep(a,dest,limit,dt){
  const dx=dest.x-a.x,dz=dest.z-a.z,len=Math.hypot(dx,dz),moving=len>.014;
  const settling=!moving&&count<total&&(a.pal||a.speed<.45&&wait<.29);
  const to=a.pal?hero:target;
  let facing=moving?Math.atan2(dx,dz):a.angle;
  if(a.pal&&moving){
   facing=clip(facing,-2.89,2.89);
   // Turn the last step into a glance, leaving the feet planted once she stops.
   const glance=clip((hero.x-a.x)*.28,-.475,.475);
   if(!a.goal||len<.418)facing+=(glance-facing)*smooth01((.418-len)/.415)
  }
  if(settling){
   if(a.pal){
    const desire=clip((to.x-a.x)*.285,-.384,.384);
    if(!a.goal&&Math.abs(arc(a.angle,desire))>.37)a.stance=desire;
    facing=a.stance
   }else facing=clip((to.x-a.x)*.31,-.65,.65)
  }
  if(!moving&&count===total){
   const other=a.pal?hero:pal;
   facing=a.jump>.164?a.angle:clip((other.x-a.x)*(a.pal?.318:.44),-.725,.725)
  }
  const delta=steer(a,facing,moving?(a.pal?5.33:6.96):(a.pal?2.92:3.49),dt);
  const ease=1-.76*clip((Math.abs(delta)-.75)/2.125,0,1);
  const speed=moving?Math.min(limit,Math.sqrt(2*11.46*len))*ease:0;
  a.speed=follow(a.speed,speed,a.speed>speed?15:10.2,dt);
  const dist=moving?Math.min(len,dt*a.speed):0;
  if(dist>0){
   const u=dist/len;a.x+=dx*u;a.z+=dz*u;
   a.phase+=dist*(a.pal?6.573:6.025);
   a.step+=dist;
   if(a.step>(a.pal?.453:.493)){
    a.step-=(a.pal?.453:.493);
    const s=(a.last++%2?1:-1)*.147,q=marks[stamp++%marks.length];q.t=4.94;
    q.x=a.x+C(a.angle)*s-.159*S(a.angle);q.z=a.z-S(a.angle)*s-.159*C(a.angle);q.a=a.angle;
    if(q.mesh){q.mesh.position.set(q.x,.001,q.z);q.mesh.rotation.order='YXZ';q.mesh.rotation.y=a.angle;q.mesh.visible=true}
   }
  }else if(Math.abs(delta)>.24)a.phase+=dt*6.65;
  const intent=dist>0?Math.min(1,a.speed/1.22):Math.min(.254,Math.abs(delta)*.183);
  a.move=follow(a.move,intent,intent>a.move?14.8:11.2,dt);
  if(a.delayed>0){a.delayed-=dt;if(a.delayed<=0)a.jump=.44}
  if(a.jump>0){a.jump-=dt;if(a.jump<=0){a.jump=0;a.land=1}}
  a.land=follow(a.land,0,12,dt)
 }
 function stepShadows(a,step,sit){
  const c=a.cat;
  a.shadow.position.set(a.x,0,a.z);a.shadow.rotation.y=c.main.rotation.y;
  a.shadow.scale.setScalar(a.sc);
  const mix=1-2.28*a.y;
  a.base[0].material.opacity=.403*mix;a.base[1].material.opacity=.353*mix;
  for(let i=0;i<4;i++){
   const m=a.foot[i],cur=step+i%2*pi+(i<2?1.116:0),lift=Math.max(0,S(cur))**1.54;
   m.position.z=sit?(i<2?-.186:.395):(i<2?-.502:.408)+a.move*(-C(cur)*.226+(i>=2?.22*lift:-.016*lift));
   m.material.opacity=.833*(1-.88*lift*a.move)*(1-4.04*a.y);
   if(sit&&i===(a.pal?3:2))m.material.opacity*=clip(1-a.reach*4.6,0,1);
   m.scale.setScalar(1+.36*lift*a.move)
  }
  if(sit){
   for(let i=0;i<a.echo.length;i++){
    const k=3+i*2,j=c.flexible.matrices[k].elements;
    const pos=c.flexible.rest[k],m=a.echo[i];
    const y=j[1]*pos.x+j[5]*pos.y+j[9]*pos.z+j[13];
    m.position.x=j[0]*pos.x+j[4]*pos.y+j[8]*pos.z+j[12];
    m.position.z=j[2]*pos.x+j[6]*pos.y+j[10]*pos.z+j[14];
    m.material.opacity=clip(.44-1.14*y,.048,.334)
   }
  }
 }
 function pose(a,controls,twist=0){
  a.act={phase:a.phase,lead:a.lead,lag:a.lag,land:a.land,hop:a.y/.214,steady:mode==='walk'?.682:1,motion:still.matches?.29:1,...controls};
  a.twist=twist;
  if(!renderer)return;
  const c=a.cat;
  c.main.position.set(a.x,a.y,a.z);c.main.scale.setScalar(a.sc);
  const change=c.pose(clock,a.angle,a.move,false,twist,a.act);
  stepShadows(a,change.step,c.seated)
 }
 function walkPose(a,dt){
  const friend=a.pal;
  a.sc=(friend?PP.cats.body.pal:PP.cats.body.hero)*clip(w/h*2.27,.885,1);
  a.y=(friend?.173:.214)*Math.max(0,S(a.jump/.44*pi));
  const f=a.move;
  const intent=(friend?hero:count===total?pal:target).x-a.x;
  const sign=clip(intent*.48,-1,1);
  const glance=friend?clip(arc(a.angle,Math.atan2(intent,hero.z-a.z)),-.414,.414):.096*sign-.089;
  const watch=friend?clip((hero.z-a.z)*.046,-.12,.186):0;
  // She watches the pickup. A single small hop celebrates the last star.
  const nod=friend&&count<total?.096*S(clip((.76-wait)/.54,0,1)*pi):0;
  a.pan=follow(a.pan,glance*(1-f),5.86,dt);
  a.tilt=follow(a.tilt,watch*(1-f),5.68,dt);
  pose(a,{pan:a.pan,pitch:(friend?-.183:-.19)+.059*f+a.tilt-nod,bank:(friend?.051:-.022)*(1-.39*f),eyeX:.025*sign,eyeY:.003},-.094)
 }
 function beacon(x,y,z,r,kind){
  shine={x,y,z,r};
  // Float the jewel inside a fixed hit area, so holding or tapping it is stable.
  const [u,v]=screen(x,kind==='walk'?.55:kind==='oasis'?.256:y,z);
  const b=kind==='walk'?button:kind==='oasis'?first:null;
  if(b){b.style.left=u+'px';b.style.top=v+'px'}
  if(!renderer)return;
  // Before a tap the star can be picked through a passing tail. During
  // the approach it recedes into the scene behind the walker's head.
  const walkingToIt=kind==='walk'&&Math.hypot(stop.x-x,stop.z-z)<.47;
  star.traverse(o=>{if(o.material)o.material.depthTest=walkingToIt});
  star.visible=true;sd.visible=kind!=='run';
  star.position.set(x,y,z);star.rotation.set(kind==='walk'?-.34:-.24,.246*C(clock*1.836),.147*S(clock*2.135));
  star.scale.setScalar(r);
  sd.position.set(x,.003,z);sd.scale.setScalar(r);
  halo.material.opacity=.476+.086*S(clock*3.1)
 }
 function seek(){
  if(!active||mode!=='walk'||count>=total||wait>0||document.getElementById('dlg').open)return;
  stop={...target};ping.hidden=true
 }
 function tap(X,Y){
  if(mode!=='walk'||count===total||wait>0)return;
  let [x,y]=point(target.x,.52,target.z);
  if(Math.hypot(x-X,y-Y)<Math.max(w*.14,43)){seek();return}
  stop=ground(clip(X/w,.232,.768),clip(Y/h,.7,.893));ping.hidden=false;
  let [u,v]=point(stop.x,.01,stop.z);ping.style.left=u+'px';ping.style.top=v+'px'
 }

 // The calico takes a straight parallel path to her own spot on the sand.
 // Near the left edge she hangs back where she can see her friend.
 function companionSpot(dest){
  const [u,v]=point(dest.x,0,dest.z),x=u/w,y=v/h;
  const recess=1-smooth01((x-.248)/.252);
  const gap=(.314+.084*smooth01((y-.758)/.105))*clip(.524/(w/h),.9,1);
  // Leave space behind a player who chooses a more distant, left-hand point.
  const far=(1-smooth01((x-.236)/.157))*(1-smooth01((y-.751)/.105));
  const depth=.014*smooth01((y-.775)/.08)*smooth01((x-.39)/.125);
  return ground(Math.max(.183-.043*far,x-gap),clip(y-.032-depth-.132*recess,.687-.053*far,.820))
 }
 function accompany(dt){
  const a=pal;
  const dx=stop.x-hero.x,dz=stop.z-hero.z,travel=Math.hypot(dx,dz);
  const moving=travel>.025&&wait<=0&&count<total;
  if(moving){
   const goal=companionSpot(stop),d=Math.hypot(goal.x-a.x,goal.z-a.z);
   // Small adjustments by the leader only warrant a glance. Commit once
   // to longer steps and let their momentum come to rest without orbiting.
   const near=Math.hypot(stop.x-a.x,stop.z-a.z)<1.57;
   const room=point(a.x,0,a.z)[0]>.24*w;
   if(d>.892||a.goal||(near&&d>(room?.346:.618))){
    if(!a.goal&&travel>.72)a.pause=dx<-.42?0:.092;
    if(!a.goal||Math.hypot(a.goal.x-goal.x,a.goal.z-goal.z)>.14){
     a.pace=clip(d*(dx<-.4?3.09:2.66)/Math.max(travel,.76),1.24,PP.journey.partnerMax);
     a.goal=goal
    }
   }
  }
  a.pause=Math.max(0,a.pause-dt);
  if(a.goal&&Math.hypot(a.goal.x-a.x,a.goal.z-a.z)<.023)a.goal=null;
  if(!a.goal||a.pause>0){takeStep(a,a,0,dt);return}
  takeStep(a,a.goal,a.pace,dt)
 }
 function walk(dt){
  if(count<total){
   let xx=(keys.arrowright||keys.d?1:0)-(keys.arrowleft||keys.a?1:0),zz=(keys.arrowdown||keys.s?1:0)-(keys.arrowup||keys.w?1:0);
   if((xx||zz)&&wait<=0){stop={x:hero.x+xx*.337,z:hero.z+zz*.337};restrict(stop);ping.hidden=true}
   takeStep(hero,stop,PP.journey.walkSpeed,dt);
   if(Math.hypot(stop.x-hero.x,stop.z-hero.z)<.05)ping.hidden=true;
   if(wait>0){
    wait-=dt;if(wait<=0){target=ground(...slots[count]);button.hidden=false}
   }else if(Math.hypot(hero.x-target.x,hero.z-target.z)<.315){
    let [x,y]=point(target.x,hero.move>.02?.246:.55,target.z);count++;stop={x:hero.x,z:hero.z};hero.jump=.44;pal.delayed=count===total?.137:0;
    wait=.76;ping.hidden=true;button.hidden=true;collect(count,x,y)
   }
  }else {stop={x:hero.x,z:hero.z};takeStep(hero,stop,1,dt)}
  accompany(dt);
  walkPose(hero,dt);walkPose(pal,dt);
  for(let o of marks)if(o.t>0){
   o.t-=dt;
   if(o.mesh){o.mesh.visible=o.t>0;o.mesh.material.opacity=Math.min(.411,.124*o.t)}
  }
  if(count<total&&wait<=0){
   const d=Math.hypot(hero.x-target.x,hero.z-target.z);
   const q=clip((d-.33)/1.154,0,1),away=q*q*(3-2*q);
   const approach=hero.move>.02&&Math.hypot(stop.x-target.x,stop.z-target.z)<.47;
   const u=approach?away:1;
   button.style.opacity=approach?String(clip((d-.92)/.76,0,1)):'1';
   beacon(target.x,.224+(.326+.062*S(clock*2.8))*u,target.z,.812+.188*u,'walk')
  }
 }
 // A small anticipation before the star lifts, then a shared glance.
 function portrait(dt,ending){
  const light=ending||first.disabled;
  rise=follow(rise,light?1:0,ending?2.69:5.86,dt);
  const t=clock,slow=still.matches?.25:1;
  const up=ending?(.49+.32*C(1.57*ell)*slow):rise;
  const approach=ending?Math.min(1,ell/.825):1;
  const ease=approach*approach*(3-2*approach);
  if(!light){const p=PP.journey.first;beacon(p.x,p.y+p.amplitude*S(2.85*t),p.z,1.075,'oasis')}
  else if(ending)beacon(.079*S(1.73*t),1.806+.21*rise+.075*C(2.77*t),.36,.941,'run');
  for(const a of [hero,pal]){
   const f=a.pal,sign=f?1:-1;
   const peek=Math.pow(Math.max(0,S(t*.93+(f?0:.46))),4)*slow;
   a.sc=f?PP.cats.body.closePal:1;
   a.x=(f?-1.147:1.115)-sign*(1-ease)*.27;
   a.z=(f?-.138:.107)-(1-ease)*.245;
   a.angle=f?.945:-.888;
   a.move=ending?.656*S(pi*approach):0;
   a.phase=ending?ease*3.766+(f?-.895:.145):0;
   const pan=sign*((f?-.235:-.227)+.144*peek+(ending?.13-.086*up:0));
   const pitch=ending?-.125-.267*up:(f?.126:.145)-.074*peek-rise*.366;
   pose(a,{pan,pitch,bank:sign*((f?.082:.101)+.049*peek),eyeX:sign*(ending?.036:.024),eyeY:ending?.014:-.033+.05*up},f?.03:-.465)
  }
 }
 const smooth01=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
 function watch(dt){
  const won=document.getElementById('constellation').classList.contains('complete');
  if(won&&finished<0)finished=ell;
  const finalLook=finished>=0?Math.exp(-Math.pow((ell-finished-1.72)/.823,2)):0;
  focus=Math.max(0,focus-dt);
  const track=clip(focus*1.98,0,1);
  const quiet=still.matches?.385:1;
  for(let a of [hero,pal]){
   const f=a.pal,side=f?1:-1;
   const together=quiet*Math.max(0,C(ell*.836+(f?0:.61)))**9;
   a.x=f?-.771:.759;a.z=f?-.115:0;
   const age=clock-a.liftStart,up=smooth01(age/(f?.248:.238)),down=smooth01((age-(f?.41:.44))/.433);
   const r=a.reach=(a.origin+(1-a.origin)*up)*(1-down);
   const pulse=quiet*r*S((age-.191)*14.42)*Math.max(0,1-Math.abs(age-.389)/.284);
   a.aim=(a.fromAim+(a.toAim-a.fromAim)*up)*(1-down);
   a.sc=f?PP.cats.body.closePal:1;a.angle=pi-side*reachTurn(r);
   const urge=.357*together+.77*finalLook;
   const head=(-side*(.183+urge)+(-aimX+side*.078)*track)*(1-r)+side*(.145-.22*a.aim)*r;
   const nod=(aimY*track-.011+.252*urge+.025*S(clock*1.84+(f?1:0))*quiet)*(1-r)-(.105-.67*a.starY)*r;
   a.pan=follow(a.pan,head,7.43+11*r,dt);
   a.tilt=follow(a.tilt,nod,6.64+8*r,dt);
   a.roll=follow(a.roll,(side*(-.054-.137*urge)-.158*aimX*track)*(1-r)+side*.094*r,8.8,dt);
   pose(a,{pan:a.pan,pitch:-.237+a.tilt,bank:a.roll,eyeX:-side*.021,eyeY:.011,reach:r,pawAim:a.aim,pulse});
   // Project the paw after skinning. The sparkle stays on its tip on slow GPUs.
   if(a.cast&&r>.947&&age>.119){const emit=a.cast;a.cast=null;emit(pawPoint(a))}
  }
 }
 function update(dt){
  shine=null;
  if(renderer)star.visible=sd.visible=false;
  if(mode==='walk')walk(dt);
  else if(mode==='stars')watch(dt);
  else portrait(dt,mode==='run')
 }
 // The offline Canvas fallback contains directional frames rendered from these
 // exact same meshes. It is only used when WebGL cannot be acquired.
 function flat(){
  const c=ctx;c.clearRect(0,0,w,h);
  function spot(x,y,rx,ry,opacity){
   c.save();c.translate(x,y);c.scale(rx,ry);
   const g=c.createRadialGradient(0,0,0,0,0,1);
   g.addColorStop(0,'rgba(35,19,43,'+opacity+')');g.addColorStop(1,'rgba(46,24,51,0)');
   c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
  }
  function toy(a){
   const im=atlas[+a.pal];if(!im.complete||!im.naturalWidth)return;
   const [x,y]=screen(a.x,0,a.z),sc=screen(a.x,.85,a.z)[2]*a.sc;
   const cw=im.naturalWidth/12,ch=im.naturalHeight/16;
   const t=clock+(a.pal?.69:0),time=still.matches?0:t;
   let col=(Math.round(a.angle/TAU*12)%12+12)%12;
   let row=a.move>.17?(4+((Math.round(a.phase/TAU*8)%8+8)%8)):Math.round(1.5-1.5*C(time*1.93));
   if(mode!=='walk'){
    row=mode==='oasis'?12:mode==='run'?13:14;
    col=Math.round(5.5-5.5*C(time*1.72));
    if(row===14&&a.reach>.043){row=15;col=Math.round(a.reach*11)}
    else if(row===14&&focus>.29)col=clip(Math.round(5.5-10.46*aimX),0,11)
   }
   spot(x,y,sc*.851,sc*(mode==='walk'?.51:.289),.61-a.y);
   c.drawImage(im,col*cw,row*ch,cw,ch,x-1.625*sc,y-(2.21875+a.y/a.sc)*sc,3.25*sc,2.875*sc)
  }
  function lamp(g){
   const [x,y,u]=screen(g.x,g.y,g.z),r=g.r*u*.251;
   c.save();c.translate(x,y);c.rotate(.113*S(clock*2.135));c.scale(r,r);
   const aura=c.createRadialGradient(0,0,.25,0,0,2.19);
   aura.addColorStop(0,'rgba(255,239,179,.83)');aura.addColorStop(1,'rgba(255,226,171,0)');
   c.fillStyle=aura;c.fillRect(-2.2,-2.2,4.4,4.4);c.lineJoin='round';
   c.beginPath();
   for(let i=0;i<10;i++){const a=i*pi/5,v=i%2?.57:1;c.lineTo(v*S(a),-v*C(a))}
   c.closePath();c.lineWidth=.197;c.strokeStyle='#ffde99';c.stroke();c.fillStyle='#fff5cd';c.fill();
   c.lineWidth=.078;c.strokeStyle='#663444';c.lineCap='round';c.beginPath();
   for(let i of [-1,1]){c.moveTo(i*.189,-.053);c.quadraticCurveTo(i*.28,.09,i*.375,-.053)}
   c.moveTo(-.11,.161);c.quadraticCurveTo(0,.272,.11,.161);c.stroke();c.restore()
  }
  for(const o of marks)if(o.t>0){const [x,y,u]=point(o.x,0,o.z);spot(x,y,u*.092,u*.063,Math.min(.43,o.t*.13))}
  
  const actors=[pal,hero];
  const behind=shine&&mode==='walk'&&Math.hypot(stop.x-shine.x,stop.z-shine.z)<.47;
  if(behind)actors.push(shine);
  for(const v of actors.sort((a,b)=>a.z-b.z))v===shine?lamp(v):toy(v);
  if(shine&&!behind)lamp(shine)
 }
 function draw(){
  if(!renderer){flat();return}
  for(const a of [hero,pal]){
   const cat=a.cat,depth=cat.parts.tail.material.uniforms.tailDepth;
   depth.value=0;
   if(mode!=='walk')continue;
   // Compute visual layering only. Never perturb a cat's position or pose.
   const other=a===hero?pal:hero,tail=cat.parts.tail,spine=cat.flexible;
   other.cat.neck.updateWorldMatrix(true,false);tail.updateWorldMatrix(true,false);
   const h=other.cat.neck.matrixWorld.elements,p=tail.matrixWorld.elements;
   if(Math.hypot(h[12]-p[12],h[14]-p[14])>3.05)continue;
   const v=tail.userData.probe??(tail.userData.probe=new T.Vector3());
   const [faceX,faceY,pixels]=point(h[12],h[13],h[14]);
   let gap2=Infinity,offset=0;
   for(let j=1;j<17;j++){
    v.copy(spine.rest[j]).applyMatrix4(spine.matrices[j]).applyMatrix4(tail.matrixWorld);
    const [x,y]=point(v.x,v.y,v.z);
    gap2=Math.min(gap2,(x-faceX)**2+(y-faceY)**2);
    offset=Math.max(offset,(v.z-h[14])*co+(v.y-h[13])*si)
   }
   const gap=Math.sqrt(gap2)/(pixels*other.sc);
   depth.value=(offset+.44*other.sc)*smooth01((1.069-gap)/.236)
  }
  renderer.render(scene,mode==='walk'?camera:closeup)
 }
 function loop(ms){
  frame=0;if(!active)return;frame=requestAnimationFrame(loop);
  const delta=(ms-last)/1000;
  if(delta<(still.matches&&mode!=='walk'?.032:.0135))return;
  last=ms;
  if(document.hidden||modal.open)return;
  // Use sub-steps so a slow graphics frame cannot make a paw snap or skip a star.
  const dt=clip(delta,0,.104),n=mode==='walk'?Math.ceil(dt/.025):1;
  for(let i=0;i<n;i++){clock+=dt/n;ell+=dt/n;update(dt/n)}
  draw()
 }
 const area=document.getElementById('walk');
 area.addEventListener('pointerdown',e=>{
  if(e.target.closest('button'))return;
  let q=cv.getBoundingClientRect();tap(e.clientX-q.left,e.clientY-q.top)
 });
 area.addEventListener('pointermove',e=>{
  if(!e.buttons||e.target.closest('button'))return;
  let q=cv.getBoundingClientRect();tap(e.clientX-q.left,e.clientY-q.top)
 });
 button.onclick=seek;
 window.addEventListener('keydown',e=>{if(mode==='walk'&&!document.getElementById('dlg').open&&/^(arrow(left|right|up|down)|[wasd])$/i.test(e.key)){keys[e.key.toLowerCase()]=1;e.preventDefault()}});
 window.addEventListener('keyup',e=>delete keys[e.key.toLowerCase()]);window.addEventListener('blur',()=>keys={});
 return {enter,resize,seek,look,total,get count(){return count},get engine(){return renderer?'webgl':ctx?'canvas':'idle'}}
})();



