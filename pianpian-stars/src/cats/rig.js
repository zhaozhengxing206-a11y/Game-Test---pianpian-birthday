function put(p,o,x=0,y=0,z=0){p.add(o);o.position.set(x,y,z);return o}
// Sixteen articulated intervals, evaluated in root space. A segment is
// transported relative to its preceding joint instead of stretching the tip.
function makeTailRig(T,cal,seated){
 const vec=()=>new T.Vector3();
 const curve=new T.CatmullRomCurve3(catCurve(cal,seated).map(v=>vec().fromArray(v)),false,'catmullrom',.54);
 const rest=Array.from({length:17},(_,i)=>curve.getPoint(i/16));
 const bones=rest.map(()=>new T.Matrix4()),rot=new T.Euler(0,0,0,'YXZ');
 const P=vec(),d=vec(),Q=vec(),H=vec();
 // Rotary follow-through is delayed along the tail. This leaves the root
 // planted and lets the tip finish a turn well after the hind feet stop.
 const delay=new Float32Array(17);
 const sat=x=>Math.min(1,Math.max(0,x)),smooth=x=>sat(x)**2*(3-2*sat(x));
 const reachOf=rest.map((v,i)=>i?rest[i].distanceTo(rest[i-1]):0);
 for(let i=1;i<=16;i++)reachOf[i]+=reachOf[i-1];
 const arc=reachOf.map(d=>d/reachOf[16]);
 let prev=-1,tailLift=0,tailFollow=0;
 function animate(t,step,walk,strength,lag,hop,reaching=0,excitement=0){
  const s=Math.sin,c=Math.cos;
  const dt=t-prev,reset=prev<0||dt<0||dt>.22;
  if(reset){delay.fill(lag);tailFollow=tailLift=reaching}
  if(seated&&dt>0&&!reset){
   // A relaxed tail follows the shoulder with a brief delay, then settles.
   tailLift+=(reaching-tailLift)*(1-Math.exp(-dt*(reaching>tailLift?15.6:9.9)));
   tailFollow+=(tailLift-tailFollow)*(1-Math.exp(-dt*(cal?14.8:12.2)))
  }
  prev=t;
  const gait=walk*(.77+.23*walk);
  const period=cal?4.09:4.78,hand=cal?1:-1;
  P.copy(rest[0]);
  for(let i=0;i<=16;i++){
   const k=arc[i],smoothIn=smooth(k/.325),bend=smooth((k-.135)/.81),tip=smooth((k-.57)/.417);
   const u=t-.39*k-.137*k*k+(cal?.65:2.66);
   const tempo=(cal?1.263:1.095)*u+.319*s(.86*u+1.1);
   const pause=.45+.55*smooth(.58+.65*c(.994*u-.18));
   const balance=s(tempo-.667*k)*pause;
   const counter=s(1.24*tempo+.716+1.738*k);
   const phase=s(step-.762-1.971*k);
   const wave=(u+.22*s(u*.735)+.35)%period;
   const snap=(Math.exp(-((wave-.78)**2)/.065)-.62*Math.exp(-((wave-1.164)**2)/.143))
              +.54*Math.exp(-((wave-2.98)**2)/.228)*s(6.87*(wave-2.472));
   const whip=hand*tip*(snap+.28*s(2.23*u-1.317*k+.367));
   if(dt>0&&!reset)delay[i]+=((i===0?lag:.178*lag+.822*delay[i-1])-delay[i])*(1-Math.exp(-dt*(i===0?41:22+13*(1-k))));
   const wind=(delay[i]*.87+.13*lag)*(.17+.88*bend);
   const w=smoothIn*strength;
   if(seated){
    // Sweep along the sand, lifting the last third on a cue. The curled end
    // sometimes stays still, sometimes gives a separate little answering flick.
    const sweep=(.153+.238*bend)*balance+.092*bend*counter+.529*whip;
    const air=smooth((k-.517)/.447);
    const cue=tailLift*(1-tip)+tailFollow*tip;
    const lick=.263+.196*s(tempo*1.546+.56)+.33*Math.max(0,snap)+.68*cue+.125*excitement;
    rot.set(-w*air*lick,hand*w*(sweep+.21*cue+.118*excitement),hand*w*air*(.087-.074*balance+.171*snap),'YXZ')
   }else{
    // Carry the middle section high at a walk, with a soft counterbalance.
    // At rest the tip may curl or unfold independently of the base.
    const balanceZ=.28*balance+.086*bend*counter+.075*gait*phase;
    const rootRise=.119*gait+.126*hop+.054*counter-.094;
    const tipRoll=tip*(.295*s(tempo*1.53-.83)+.135*counter)+.71*whip;
    rot.set(w*(rootRise*(1-bend)+.057*balance+.044*phase*gait+tipRoll-.137*hop),
     w*((.107+.207*k)*balance+.068*counter+.064*gait*phase-.42*whip+wind*.91),
     w*(balanceZ+.347*whip+.46*wind-.06*hop*hand),'YXZ')
   }
   const M=bones[i].makeRotationFromEuler(rot);
   if(i){
    d.subVectors(rest[i],rest[i-1]);
    // Average the neighboring rotation frames and renormalize for length.
    const length=d.length();
    Q.copy(d).applyMatrix4(M);
    const a=bones[i-1].elements,x=d.x,y=d.y,z=d.z;
    H.set(a[0]*x+a[4]*y+a[8]*z,a[1]*x+a[5]*y+a[9]*z,a[2]*x+a[6]*y+a[10]*z);
    P.add(Q.add(H).setLength(length))
   }
   M.setPosition(Q.copy(P).sub(d.copy(rest[i]).applyMatrix4(M)))
  }
 }
 return {rest,matrices:bones,animate,tip:()=>rest[16].clone().applyMatrix4(bones[16])}
}
// Seventeen frames follow a smooth centreline through shoulder, elbow and
// wrist. Local +Y is the toe axis. Local +Z is the pad normal.
function makeForeleg(T,cal){
 const side=cal?1:-1,vec=()=>new T.Vector3();
 const control=Array.from({length:5},vec);
 const curve=new T.CatmullRomCurve3(control,false,'catmullrom',.47);
 const frames=Array.from({length:17},()=>new T.Matrix4());
 const A=vec(),B=vec(),P=vec(),D=vec(),Tn=vec(),axis=new T.Vector3(side,0,0);
 const rot=new T.Quaternion(),neutral=vec();
 const palmRest=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),side*Math.PI*.5);
 const palmTurn=new T.Quaternion(),handle=vec();
 function skeleton(paw){
  palmTurn.copy(paw.quaternion).multiply(palmRest);
  // Shortest-arc frames from the straight bind limb keep the shoulder,
  // wrist and fur normals in agreement even when the elbow changes sign.
  for(let i=0;i<frames.length;i++){
   const u=i/16,bind=.213+.682*u;
   curve.getPoint(u,P);curve.getTangent(u,Tn);
   rot.setFromUnitVectors(axis,Tn);
   // Blend into the exact toe frame before the palm begins. No free sleeve
   // end and no visible ring when the toes turn toward the sky.
   if(i>=10){
    const v=Math.min(1,(i-9)/5),ease=v*v*(3-2*v);
    handle.set(side*(bind-.895),0,0).applyQuaternion(palmTurn).add(paw.position);
    P.lerp(handle,ease);
    rot.slerp(palmTurn,ease)
   }
   neutral.set(side*bind,.676,.238).applyQuaternion(rot);
   frames[i].makeRotationFromQuaternion(rot).setPosition(P.sub(neutral))
  }
 }
 const hand=new T.Matrix4();
 let last=-1;
 function pose(paw,r,aim,tap){
  if(r===0&&last===0)return;
  const pts=reachPath(side,r,aim,tap);
  control[0].fromArray(pts[0]);control[2].fromArray(pts[1]);control[4].fromArray(pts[2]);
  const h=Math.sin(r*Math.PI),t=r*r*(3-2*r);
  // Pitch the paw progressively from toes forward, pads down to toes up,
  // pads forward. The same right-handed frame works on both sides, even at
  // full extension. An interpolated palm normal can roll over at the wrist.
  const pitch=.019+1.414*t-.07*h+.049*tap;
  const yaw=side*(.066*h+(.017-.109*aim)*t);
  const sp=Math.sin(pitch),cp=Math.cos(pitch),sy=Math.sin(yaw),cy=Math.cos(yaw);
  A.set(cy,0,-sy);
  D.set(sy*cp,sp,cy*cp);
  B.crossVectors(A,D);
  const tip=control[control.length-1];
  paw.position.copy(tip).addScaledVector(D,.063+.041*r);
  paw.position.y-=.093*(1-r);
  paw.position.x+=side*.012*r;
  paw.quaternion.setFromRotationMatrix(hand.makeBasis(A,D,B));
  tip.copy(paw.position);
  // Seated elbow clears the ribcage instead of folding back through it.
  control[0].z+=.046*(1-t);
  control[2].z+=.166*(1-t);
  control[2].x+=side*.029*(1-t);
  control[1].lerpVectors(control[0],control[2],.49);
  control[3].lerpVectors(control[2],tip,.5);
  control[1].x+=side*(.017+.019*h);
  control[2].lerp(A.lerpVectors(control[1],control[3],.5),.27);
  skeleton(paw);
  last=r
 }
 return {pose,matrices:frames}
}
function kitten(T,scene,cal,shared,packed){
 const seated=!!shared.seated;
 const bins=sculpture(T,cal,!!shared.lite,seated);
 const main=new T.Group(),neck=new T.Group();
 scene.add(main);main.add(neck);
 const uniform={riseChest:{value:0},castShadow:shared.cast||{value:0},gaze:{value:new T.Vector2()},friendCat:{value:cal?1:0},phase:{value:0},walk:{value:0},bob:{value:0},blink:{value:0},grain:shared.grain,clay:shared.clay};
 const flexible=makeTailRig(T,cal,seated);
 const reachRig=seated?makeForeleg(T,cal):null;
 const foreMaterial=seated?new T.ShaderMaterial({uniforms:{...uniform,foreSkin:{value:reachRig.matrices}},defines:{LIVE_FORE:1},vertexShader:surfVS,fragmentShader:surfFS,side:T.DoubleSide}):null;
 const tailMaterial=new T.ShaderMaterial({uniforms:{...uniform,tailSkin:{value:flexible.matrices},tailDepth:{value:0}},defines:{LIVE_TAIL:1},vertexShader:surfVS,fragmentShader:surfFS,side:T.DoubleSide});
 const mat=new T.ShaderMaterial({uniforms:uniform,vertexShader:surfVS,fragmentShader:surfFS,side:T.DoubleSide});
 const parts={};let verts=0,tris=0;
 const headBits=['head','earL','earR','clip'];
 for(let [label,b] of Object.entries(bins)){
  const n=b.v.length/3;
  const geo=new T.BufferGeometry();
  const ambient=new Float32Array(n).fill(1);
  if(packed?.[label]){
    let str=atob(packed[label]);
    if(str.length!==n)throw Error('Inconsistent mesh '+label);
    for(let i=0;i<n;i++)ambient[i]=str.charCodeAt(i)/255
  }
  for(let [name,a,size] of [['position',b.v,3],['paint',b.c,3],['modelType',b.k,1],['uv',b.u,2],['shut',b.blink,3],['ambient',ambient,1]])geo.setAttribute(name,new T.Float32BufferAttribute(a,size));
  geo.setIndex(b.i);geo.computeVertexNormals();
  for(let [i,j] of b.weld||[]){
   const norm=geo.attributes.normal,u=new T.Vector3().fromBufferAttribute(norm,i).add(new T.Vector3().fromBufferAttribute(norm,j)).normalize();
   norm.setXYZ(i,u.x,u.y,u.z);norm.setXYZ(j,u.x,u.y,u.z)
  }
  verts+=n;tris+=b.i.length/3;
  const material=label==='tail'?tailMaterial:(seated&&label==='body')?foreMaterial:mat;
  let mesh=parts[label]=new T.Mesh(geo,material);mesh.frustumCulled=false;mesh.layers.enable(1);
  (headBits.includes(label)?neck:main).add(mesh);
  // The phone model only needs the silhouette hairs on the tail.
  const density=label==='tail'&&shared.quality===0?PP.cats.tailDensity:shared.quality;
  if(density>0){
   const guard=groom(T,geo,label,density);
   if(guard){
    const fur=label==='tail'?new T.ShaderMaterial({
     uniforms:tailMaterial.uniforms,defines:{LIVE_TAIL:1,PLUME:1},
     vertexShader:surfVS,fragmentShader:surfFS,
     side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true
    }):material;
    const tips=new T.Mesh(guard,fur);
    mesh.add(tips);tips.frustumCulled=false;tips.name='coat'
   }
  }
 }
 const anchor=new T.Vector3(),fixed=new T.Vector3(),ears=[parts.earL,parts.earR];
 if(cal&&!seated)parts.tail.scale.setScalar(PP.cats.calicoTail);
 neck.scale.setScalar(1.05);
 if(parts.clip){
  // Anchor to the now uncovered forehead, close to the base of the ear.
  parts.clip.position.set(.276,.320,.283);
  parts.clip.rotation.set(-.561,.416,-.117,'YXZ')
 }
 function pose(t,yaw,walk=0,still=false,tailOffset=0,act={}){
  const sin=Math.sin,cos=Math.cos,step=act.phase??(t*5.38+(cal?-1.176+.148*sin(.933*t+.768):.04*sin(1.188*t)));
  const noise=still?0:(act.motion??1),hop=act.hop||0;
  const lift=seated?Math.min(1,Math.max(0,act.reach||0)):0;
  const chest=lift*lift*(3-2*lift);
  const side=cal?1:-1;
  uniform.riseChest.value=chest;
  if(reachRig)reachRig.pose(parts.paw,lift,act.pawAim||0,act.pulse||0);
  const cycle=step-.18,weight=walk*(.84+.16*noise);
  const sway=sin(cycle)*weight,roll=sin(cycle-.42)*weight;
  const beat=.5-.5*cos(2*cycle-.14);
  const slow=t*(cal?1.47:1.264)+(cal?1.58:0);
  const breath=(sin(t*(cal?2.47:2.16)+(cal?1.46:0))+.18*sin(2.98*t+.2))*.0064*noise;
  const torso=(beat*.035-.017)*weight+breath;
  const lateral=act.lead||0,lag=act.lag??0;
  const curious=cos(slow*.79-.46)*noise*(1-.48*walk);
  const b=still?0:Math.max(0,1-Math.abs((t+(cal?1.551:.37))%(cal?4.2:3.65)-.088)/.085);
  uniform.blink.value=sin(b*1.571);
  uniform.phase.value=step;uniform.walk.value=walk;uniform.bob.value=torso;
  uniform.gaze.value.set((act.eyeX??(cal?.039:.025))+noise*.0038*sin(1.24*t+cal)+.05*lateral,
   (act.eyeY??.002)+.0036*curious+.0028*weight*sin(2*step+.6));
  main.rotation.y=yaw+.019*sway;
  const steadiness=act.steady??1;
  const nod=weight*steadiness*(.023*cos(cycle*2-.52)+.006*sin(cycle-.61))+.018*sin(slow*1.07)*noise;
  const pan=.042*roll*steadiness+.052*curious+lateral+(act.pan??(cal?-.301:-.344));
  const bank=.038*sin(cycle-.72)*steadiness*weight+.023*sin(slow-.45)*noise+.094*lateral+(act.bank??(cal?.068:-.019));
  const pitch=(act.pitch??(cal?-.128:-.091))+nod-.072*hop+(act.land||0)*.065;
  neck.rotation.set(pitch,pan,bank,'YXZ');
  // A short lever from the base of the neck keeps the face, pin and ears
  // together. The vertical movement arrives slightly after each paw.
  const headLift=breath+.0105*sin(slow-.72)*noise-.0162*cos(2*cycle-.654)*weight*steadiness;
  const shift=.027*sin(cycle-.43)*weight*steadiness+.006*curious+.106*lateral;
  const reach=.016*sin(2*step+.23)*weight*steadiness+.008*sin(slow+.57)*noise;
  neck.position.set(shift-.119*chest*side-.166*(bank-(act.bank??(cal?.068:-.019))), (seated?1.343:1.242)+.11*chest+headLift+.016*hop-.029*(act.land||0),
    (seated?.312:.463)+.018*chest+reach+.13*nod+.026*hop);
  if(parts.bag){
   if(seated){
     parts.bag.position.set(.13-.01*chest,.513+torso+.024*chest,-.584);parts.bag.rotation.set(-.422-.038*chest,2.844,-.158+.036*chest,'YXZ')
   }else{
     parts.bag.position.set(-.385,.515+torso-.005*weight*cos(step*2-.4),-.116-.017*sway);
     parts.bag.rotation.set(.062+.027*weight*cos(step*2),-1.264,-.245+.066*roll-.04*lag,'YXZ')
   }
  }
  parts.jewels.position.set(-.061*side*chest,torso+(seated?.073:0)+.105*chest,(seated?-.134:0)+.018*chest);
  const tail=parts.tail;
  if(seated)tail.rotation.set(0,0,0);
  else tail.rotation.set((cal?-.053:-.062)+.016*noise*sin(t*1.02)+.011*roll,(cal?.158:.198)+tailOffset+.024*noise*sin(t*1.12+cal)-.014*roll,.016*roll,'YXZ');
  anchor.set(0,seated?.296:.608,seated?-.37:-.58);
  tail.position.copy(anchor).sub(fixed.copy(anchor).multiply(tail.scale).applyEuler(tail.rotation));tail.position.y+=torso*(seated?.14:.74);
  flexible.animate(t,step,walk,noise,lag,hop,act.reach||0,act.pulse||0);
  for(let i=0;i<2;i++){
   const s=i?1:-1,m=ears[i],angle=noise*.012*sin(t*2.37+cal+s)+.021*weight*sin(step*2-.66)+noise*.118*Math.pow(Math.max(0,cos(.882*t+cal*1.85+s*.3)),92);
   m.rotation.z=-s*angle;
   anchor.set(s*.345,.225,0);m.position.copy(anchor).sub(fixed.copy(anchor).applyEuler(m.rotation))
  }
  return {step,bob:torso}
 }
 pose(0,0,0,true);
 let coat=0;
 main.traverse(child=>{if(child.name==='coat')coat+=child.geometry.attributes.position.count/3});
 return {main,parts,neck,pose,uniform,mat,cal,verts,tris,coat,flexible,seated,reachRig}
}



