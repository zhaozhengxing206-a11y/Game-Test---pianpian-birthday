// All kitten geometry is built here. Right-handed coordinates: +Z faces forward.
function catCurve(cal,seated=false){
 // A softly tapered tail. Different carriage, hook and tip length for the pair.
 if(!seated)return cal?
  [[0,.581,-.466,.073],[-.018,.646,-.746,.091],[-.047,.742,-.939,.113],[-.039,.908,-1.078,.131],[-.015,1.12,-1.126,.139],[.011,1.339,-1.135,.142],[.043,1.525,-1.105,.139],[.081,1.663,-1.035,.131],[.125,1.753,-.904,.114],[.157,1.773,-.782,.103],[.18,1.748,-.697,.087],[.193,1.723,-.649,.061],[.198,1.704,-.627,.0002]]:
  [[0,.573,-.492,.071],[.021,.615,-.729,.093],[.034,.714,-.94,.119],[.021,.877,-1.078,.13],[-.017,1.061,-1.126,.139],[-.052,1.231,-1.115,.144],[-.079,1.397,-1.081,.146],[-.108,1.54,-1.042,.134],[-.163,1.647,-.965,.119],[-.207,1.704,-.876,.106],[-.243,1.72,-.794,.091],[-.258,1.708,-.739,.059],[-.262,1.698,-.72,.0002]];
 const dir=cal?1:-1;
 return [[0,.287,-.365,.069],[.07,.196,-.606,.091],[.204,.138,-.762,.113],[.391,.121,-.838,.123],[.577,.123,-.82,.127],[.748,.127,-.734,.131],[.89,.126,-.594,.13],[.97,.13,-.427,.12],[.993,.14,-.263,.111],[.967,.16,-.134,.101],[.916,.184,-.041,.089],[.86,.204,.016,.06],[.827,.212,.038,.0002]]
   .map(([x,y,z,r],i)=>[dir*x*(cal?1.015:.964),y+(cal?.019:0)*Math.max(0,i-8),z+(cal?.014:-.009)*Math.max(0,i-6),r])
}
// Raised foreleg. Anatomical pivots are shoulder, elbow and carpus. The
// section lengths open out as the shoulder blade slides up the ribcage.
// Set the shoulders before the paw climbs. The planted hindquarters stay put.
function reachTurn(r){
 const pivot=Math.min(1,r/.68);
 return .34-.435*pivot*pivot*(3-2*pivot)
}
function reachPath(side,r=0,aim=0,tap=0){
 const s=Math.sin,c=Math.cos,t=r*r*(3-2*r),h=s(Math.PI*r);
 // Tuck the elbow forward, load the other foreleg, then extend the wrist
 // above it. Horizontal travel eases to a stop well before the toes rise.
 const q=Math.min(1,r/.49),tuck=q*q*(3-2*q);
 const a=-1.476+2.545*r+.023*aim*t,b=-1.754+3.103*r+.041*aim*t+.05*tap;
 const S=[side*(.202+.035*tuck),.693+.163*t+.009*tap,.238+.039*t+.021*h];
 const E=[S[0]+side*(.259*c(-1.476)*(1-tuck)+.211*tuck),S[1]+(.259+.063*t)*s(a),S[2]-.108+.212*t-.021*h];
 const W=[E[0]+side*(.253*c(-1.754)*(1-tuck)+(.084-.007*aim*t)*tuck),E[1]+(.253+.143*t)*s(b),E[2]+.214+.105*h+.055*t+.026*tap];
 return [S,E,W]
}
function sculpture(T,cal,lite=false,seated=false){
const P=Math.PI,TA=P*2,sin=Math.sin,cos=Math.cos,abs=Math.abs,sq=x=>x*x,ex=Math.exp,V=(...a)=>new T.Vector3(...a),cl=x=>Math.min(1,Math.max(0,x)),smooth=t=>cl(t)**2*(3-2*cl(t)),step=(l,h,t)=>smooth((t-l)/(h-l)),lerp=(a,b,t)=>a+(b-a)*t;
const cc=new Map();
const rgb=c=>{if(typeof c!=='number')return c;if(!cc.has(c))cc.set(c,[c>>16&255,c>>8&255,c&255].map(v=>v/255));return cc.get(c)};
function mix(c,b,t){let q=rgb(b);return rgb(c).map((v,i)=>lerp(v,q[i],cl(t)))}
function fade(c,f){return rgb(c).map(v=>v*f)}
const white=0xfff0da,creme=0xffd7b4,pale=0xffe7c9,copper=0xe8803b,umber=0x453848,ink=0x2f2234,peach=0xf9ae92;
const faceColor=cal?white:creme,flank=cal?umber:creme,lash=0x411f26;
const bins={};let bucket='body',type=0;
function buf(name=bucket){return bins[name]??(bins[name]={v:[],c:[],u:[],k:[],i:[],n:[],blink:[]})}
function point(pos,color,uv=[0,0],kind=type,morph=[0,0,0]){
 const a=buf();a.v.push(...pos);a.c.push(...rgb(color));a.u.push(...uv);a.k.push(kind);a.blink.push(...morph);return a.v.length/3-1
}
function tri(i,j,k){buf().i.push(i,j,k)}
function quad(a,b,c,d){tri(a,b,c);tri(c,d,a)}
function grid(n,m,fn,wrap=false){
 if(lite){
   const trim=m===16&&n===46;
   n=Math.min(n,Math.max(n<12?4:8,Math.round(n*(n>120?.51:n>35?.61:.56))));
   if(!trim)m=Math.min(m,Math.max(m<8?3:6,Math.round(m*(m>73?.5:.56))));
 }
 const base=buf().v.length/3,span=n+1;
 for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
  const u=i/n,v=j/m,a=base+i+j*span;fn(u,v,i,j);
  if(i&&j)quad(a-1-span,a-span,a,a-1)
 }
 if(wrap){let b=buf();b.weld??=[];for(let j=0;j<=m;j++)b.weld.push([base+j*span,base+j*span+n])}
}
function ell(x,y,z,a,b,d,c,kind=0,n=20,m=14,rot=0){
 grid(n,m,(u,v)=>{
  const θ=TA*u,φ=P*(v-.5),p=sin(θ)*cos(φ),q=sin(φ),r=cos(θ)*cos(φ);
  point([x+a*p*cos(rot)-b*q*sin(rot),y+a*p*sin(rot)+b*q*cos(rot),z+d*r],typeof c==='function'?c(p,q,r):c,[u,v],kind)
 },true)
}
// Smooth loft along a path with a tapered elliptical section. Width can vary at every keyframe.
function loft(path,col,kind=0,side=[0,0,1],n=14,m=20,adjust=null){
 let curve=new T.CatmullRomCurve3(path.map(p=>V(...p.slice(0,3))),false,'catmullrom',.54);
 const ramp=new T.CatmullRomCurve3(path.map(p=>V(p[3],p[4]??p[3],0)),false,'catmullrom',.36);
 let mid,A,B,rad;const pole=V(...side);
 grid(n,m,(u,v,i)=>{
  if(!i){
    mid=curve.getPoint(v);const tangent=curve.getTangent(v);
    A=V().crossVectors(pole,tangent).normalize();B=V().crossVectors(tangent,A);
    rad=ramp.getPoint(v)
  }
  const t=u*TA,p=mid.clone().addScaledVector(A,cos(t)*Math.max(.00005,rad.x)).addScaledVector(B,sin(t)*Math.max(.00005,rad.y));
  const paint=typeof col==='function'?col(v,u,p):col;
  if(adjust)adjust(p,u,v);
  point([p.x,p.y,p.z],paint,[u,v],kind)
 },true)
}
function lock(path,col,side=[0,0,1],n=20,m=23,finish=null){
 loft(path,(v,u,p)=>{
  const color=typeof col==='function'?col(v,u,p):col;
  return fade(color,(.92+.08*sin(u*TA))*(.985+.022*cos(19*TA*u+v*1.2)+.008*sin(7*TA*u+v))+.037*v)
 },1,side,n,m,finish)
}
function area(points,z,depth,col,bevel=.007){
 const sh=new T.Shape();sh.moveTo(...points[0]);
 for(let i=1;i<points.length;i++)sh.lineTo(...points[i]);sh.closePath();
 const g=new T.ExtrudeGeometry(sh,{depth,steps:1,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:lite?2:4});
 const attr=g.attributes.position;
 for(let i=0;i<attr.count;i+=3){
  const base=buf().v.length/3;
  for(let t=0;t<3;t++){let X=attr.getX(i+t),Y=attr.getY(i+t);point([X,Y,(typeof z==='function'?z(X,Y):z)+attr.getZ(i+t)],col,[X,Y],bucket==='bag'?7:bucket==='jewels'?6:2)}
  tri(base,base+1,base+2)
 }
 g.dispose()
}
// The body is one continuous implicit surface. Legs, hocks, soft paws and toes flow into it.
function body(){
 // For the seated rig the reaching leg is meshed with the chest in a
 // neutral side extension. There is no cut or separate end cap at the root.
 const armLevel=.676,armDepth=.238,armSide=cal?1:-1;
 function armField(u,y,z){
  const r=.155-.022*step(.34,.575,u)-.044*step(.57,.811,u);
  const v=y-armLevel,d=z-armDepth,w=u-.895;
  const shaft=Math.sqrt(sq(v)+sq(d)+sq(Math.max(.216-u,0,u-.816)))-r;
  if(u<.654)return shaft;
  // Continue the same signed surface all the way into the base of the toes.
  const heel=(Math.sqrt(sq(v/.111)+sq((w+.048)/.116)+sq((d+.022)/.098))-1)*.098;
  const palm=(Math.sqrt(sq(v/.147)+sq((w-.011)/.138)+sq((d-.004)/.099))-1)*.099;
  return merge(shaft,merge(heel,palm,.032),.048)
 }
 const merge=(a,b,h)=>Math.min(a,b)-sq(Math.max(0,h-abs(a-b)))/h*.25;
 const field=(x,y,z)=>{
  const activePaw=seated&&x*armSide>0;
  x=abs(x);
  if(activePaw&&x>.447)return armField(x,y,z);
  function e(cx,cy,cz,rx,ry,rz,angle=0){
   let u=y-cy,v=z-cz;
   return (Math.sqrt(sq((x-cx)/rx)+sq((u*cos(angle)+v*sin(angle))/ry)+sq((v*cos(angle)-u*sin(angle))/rz))-1)*Math.min(rx,ry,rz)
  }
  let torso=merge(e(0,.565,-.157,.351,.323,.659),e(0,.60,.242,.333,.362,.410),.115);
  torso=merge(torso,e(0,.827,.376,.304,.383,.303,.14),.11);
  let f=e(.207,.465,.318,.158,.288,.174,-.187);
  f=merge(f,e(.205,.285,.362,.119,.234,.132,-.155),.056);
  let b=e(.206,.459,-.475,.197,.311,.222,.34);
  b=merge(b,e(.217,.254,-.544,.127,.242,.138,.24),.059);
  const paw=(px,pz)=>{
   const X=x-px,Z=z-pz;
   let a=(Math.sqrt(sq(X/.151)+sq((y-.102)/.109)+sq((Z+.029)/.148))-1)*.11;
   if(y<.226&&abs(X)<.20&&Z>0){
    for(let k=-1;k<2;k++){
     let t=e(px+k*.088,.08,pz+.093-.023*abs(k),.070,.085,.099);
     a=merge(a,t,.018)
    }
   }
   return a
  };
  f=merge(f,paw(.205,.407),.038);b=merge(b,paw(.217,-.502),.041);
  if(seated){
    torso=merge(e(0,.386,-.181,.375,.422,.452),e(0,.647,.129,.328,.427,.34,.425),.087);
    torso=merge(torso,e(0,.957,.255,.302,.367,.292,.20),.111);
    f=merge(e(.197,.55,.272,.146,.328,.143,-.114),e(.183,.291,.338,.11,.279,.115,-.13),.057);
    f=activePaw?armField(x,y,z):merge(f,paw(.183,.388),.05);
    b=merge(e(.244,.296,-.209,.195,.277,.322,.28),e(.267,.111,-.078,.164,.114,.273),.075);
    b=merge(b,paw(.293,.07),.035);
  }
  return Math.max(-y,merge(merge(torso,f,activePaw?.093:seated?.064:.052),b,.066))
 };
 const unit=lite?.038:.022,core=lite?28:44,extra=seated?(lite?16:27):0,sx=core+extra,sy=lite?39:65,sz=lite?48:80,xc=(core-1)*.5+(cal?0:extra),zc=lite?24:41,stride=sx*sy,bufF=new Float32Array(stride*sz),verts=new Int32Array(stride*sz).fill(-1);
 const corner=[0,1,sx,sx+1,stride,stride+1,stride+sx,stride+sx+1],sides=[1,sx,stride],links=[];
 for(let i=0;i<8;i++)for(let axis of [1,2,4])if(!(i&axis))links.push([i,i+axis]);
 for(let z=0;z<sz;z++)for(let y=0;y<sy;y++)for(let x=0;x<sx;x++)bufF[z*stride+y*sx+x]=field((x-xc)*unit,(y-1.4)*unit,(z-zc)*unit);
 for(let z=0;z<sz-1;z++)for(let y=0;y<sy-1;y++)for(let x=0;x<sx-1;x++){
  const j=z*stride+y*sx+x,inside=bufF[j]<0;
  if(!corner.some(k=>(bufF[k+j]<0)!==inside))continue;
  let X=0,Y=0,Z=0,N=0;
  for(let [a,b] of links){
   let v=bufF[j+corner[a]],r=bufF[j+corner[b]];if((v<0)===(r<0))continue;
   let t=v/(v-r);X+=lerp(a&1,b&1,t);Y+=lerp(a>>1&1,b>>1&1,t);Z+=lerp(a>>2,b>>2,t);N++;
  }
  X=(x+X/N-xc)*unit;Y=(y+Y/N-1.4)*unit;Z=(z+Z/N-zc)*unit;
  const dg=Math.min(abs(abs(X)-(Z>0?.205:.217)),.24);
  const grooves=ex(-sq((dg-.045)/.011)) * step(.063,.139,Z-(Z>0?.407:-.502)) * step(.18,.074,Y);
  if(grooves>.01){Y-=.008*grooves*step(.05,.16,Y);Z-=.008*grooves}
  const paleMix=step(.25,.16,Y+.018*sin(Z*15))+.92*step(.41,.62,Z);
  let color=mix(creme,white,paleMix);
  if(cal){
   let q=sin(7*Z+X*6-1.51*Y)+.34*sin(10*Y-2*Z)+.08*cos(28*Y+12*X);
   color=mix(umber,copper,step(-.073,.073,q));
   const front=step(.072,.24,Z),leg=step(.11,.27,abs(X))*step(.68,.48,Y);
   const socks=step(.317,.287,Y+.025*sin(Z*6+X*12)+.013*cos(X*30));
   const patches=mix(umber,copper,step(.417,.455,Y-.105*(Z-.29)+.03*sin(15*X)));
   color=mix(color,white,Math.max(step(.184,.325,Z+.052*cos(Y*7)+.082*X),step(.507,.46,Y+.052*cos(Z*9.7)+.09*X)));
   color=mix(color,mix(patches,white,socks),leg*front);
   if(seated){
    let saddle=sin(Y*8.5+Z*2+X*4.9)+.4*cos(X*11-Z*.55);
    color=mix(umber,copper,step(-.07,.07,saddle));
    color=mix(color,white,Math.max(step(.31,.405,Z+.092*X),step(.19,.162,Y-.04*sin(17*Z))*.91,step(.844,1.05,Y)))
   }
  }
  let uv=[Z+X*.22,Y];
  if(seated&&X*armSide>.2){
   const u=X*armSide,h=Y-armLevel,d=Z-armDepth,around=Math.atan2(h,d)/TA;
   const root=step(.218,.417,u)*step(.271,.164,Math.hypot(h,d));
   const edge=u+.037*sin(around*TA+.22)+.012*sin(around*3*TA);
   const patch=cal?mix(umber,copper,step(.436,.518,edge)):creme;
   color=mix(color,mix(patch,cal?white:0xffe6cf,step(cal?.535:.594,cal?.605:.875,edge)),root);
   uv=[lerp(uv[0],around,root),lerp(Y,1.05-u,root)]
  }
  color=fade(color,.96+.04*step(.02,.28,Y)-.139*grooves);
  verts[j]=point([X,Y,Z],color,uv,3);
  for(let ax=0;ax<3;ax++){
   if((bufF[j+sides[ax]]<0)===inside)continue;
   let a=sides[(ax+1)%3],b=sides[(ax+2)%3],ids=[j,j-a,j-a-b,j-b].map(k=>verts[k]);
   if(ids.some(v=>v<0))continue;if(!inside)ids.reverse();quad(...ids)
  }
 }
}
body();
if(seated){
 bucket='paw';
 // Only the four individual toes and the pads ride the rigid end joint.
 // The back of the paw, wrist, elbow, shoulder and chest share one skin.
 const fleece=cal?white:0xffe6cf;
 const pad=(x,y,z)=>mix(0xc87969,0xffb3a5,.44+.21*y+.322*z);
 for(let i=0;i<4;i++){
  const a=(i-1.5)/1.5,x=a*.109,y=.136-.036*a*a;
  ell(x,y,.004,.055+.005*(1-a*a),.071,.089,fleece,0,20,15,-a*.265);
  ell(x,y+.008,.083,.030,.037,.016,pad,2,16,12,-a*.276)
 }
 ell(-.038,-.013,.095,.046,.042,.015,pad,2,20,14,-.2);
 ell(.038,-.013,.095,.046,.042,.015,pad,2,20,14,.2);
 ell(0,.007,.094,.055,.057,.019,pad,2,19,14)
}
bucket='tail';
// A thicker undercoat toward the outer half, tapering to the existing curl.
// catCurve is also the bind curve. Leave its control points entirely untouched.
const fullness=PP.cats.tailProfile;
const pelt=catCurve(cal,seated).map(([x,y,z,r],j)=>[x,y,z,r*fullness[j]]);
const spine=new T.CatmullRomCurve3(pelt.map(([x,y,z])=>V(x,y,z)),false,'catmullrom',.54),center=V();
function brushedEdge(p,u,v){
 if(!u)spine.getPoint(v,center);
 const a=TA*u+.078*sin(v*9.2)+.044*cos(v*19.+(cal?.7:0));
 const scale=step(.12,.39,v)*step(1,.90,v);
 const tuft=.011*sin(6*a-11*v)+.007*cos(4*a+23*v)+.004*sin(8*a+29*v);
 p.sub(center).multiplyScalar(1+scale*tuft).add(center)
}
lock(pelt,
 (t,u,p)=>{let v=t+.014*sin(11*t+u*TA*3)+.004*cos(u*TA*31+t*24);return cal?mix(mix(mix(umber,copper,step(.263,.278,v)),umber,step(.38,.40,v)),white,step(.539,.568,v)):mix(0xffcfab,0xffeddb,step(.4,.83,v))},seated?[0,1,0]:[1,0,0],34,68,brushedEdge);

bucket='head';
const bell=(x,y,xr,yr)=>ex(-sq(x/xr)-sq(y/yr));
function ringAt(y){
 const q=y/.477,h=Math.sqrt(Math.max(0,1-q*q));
 // Broad upper skull, a gentle eye socket, wide cheeks and a compact chin.
 return [h*(.537-.003*q+.041*ex(-sq((q+.28)/.405))-.058*step(-.52,-.99,q)),h*(.468-.013*q)]
}
function front(x,y,z){
 const xx=abs(x);
 let val=.079*bell(xx-.070,y+.158,.112,.091)
     +.036*bell(x,y+.127,.087,.153)
     +.042*bell(xx-.268,y+.153,.177,.123)
     +.061*bell(x,y+.255,.154,.094)
     -.009*bell(x,y+.166,.021,.041)
     -.006*bell(xx-.076,y+.209,.067,.023)
     -.037*bell(xx-.231,y-.013,.144,.132)
     +.013*bell(xx-.235,y-.135,.146,.063);
 return z+val*step(.03,.28,z)
}
function face(x,y){const [a,b]=ringAt(y);return front(x,y,b*Math.sqrt(Math.max(0,1-sq(x/Math.max(.0001,a)))))}
function facial(x,y,z){
 const X=abs(x),edge=.011*sin(15*x+y*6)+.004*sin(29*y+6*x),fr=step(.007,.24,z);
 let q=cal?mix(umber,copper,step(-.026,.01,x+.067+.105*y+edge+.136*sin(6*z+1.4)*(1-fr))):mix(0xffdfbf,0xfac198,.25+.39*step(-.24,.47,y));
 const cheek=.038*sin(X*5.25+1.39)+.042*step(.312,.58,X);
 let milk=step(-.025,.015,(-.061-cheek)-y+edge)*fr;
 if(cal){
  const blaze=step(-.011,.012,.098-y*.242-abs(x-.012*sin(9*y)+.084*y)+edge*.41);
  milk=cl(Math.max(blaze*fr,step(-.016,.014,-.094-.048*cos(5.8*x)+edge-y-.056*step(.38,.57,X))*fr))
 }
 q=mix(q,white,milk*(cal?1:.92));
 q=mix(q,cal?0xffddbd:0xffc38d,(.48+.37*X)*step(-.082,-.208,y+.048*step(.16,.51,X))*fr*step(.093,.395,X));
 q=mix(q,0xffab82,bell(X-.346,y+.12,.105,.056)*fr*(cal?.18:.153));
 q=mix(q,X>.05?0x9f442d:creme,bell(X-.257,y-.035,.16,.106)*fr*.24);
 q=mix(q,0xffb098,.14*bell(x,y+.103,.085,.046)*fr);
 q=mix(q,0xfff8e7,(.852*bell(X-.077,y+.162,.107,.072)+.56*bell(x,y+.256,.124,.072))*fr);
 q=mix(q,0xb97957,.181*bell(X-.066,y+.209,.078,.016)*fr);
 return q
}
grid(164,92,(u,v)=>{
 const y=.477*sin((v-.5)*P),a=(u-.5)*TA,[rx,rz]=ringAt(y);
 const x=rx*sin(a),z=front(x,y,rz*cos(a));
 const flank=abs(a),f=step(.64,1.12,flank);
 // Two upward-turning fur planes grow continuously from each cheek.
 const spike=(c,r,b,t)=>Math.pow(cl(1-Math.sqrt(sq((flank-c)/r)+sq((y-b)/t)+.000036)),1.48)*f;
 const A=spike(1.306,.589,-.128,.182),B=spike(1.344,.546,-.279,.15);
 const X=x+Math.sign(x)*(.137*A+.176*B),Y=y+.112*A+.087*B,Z=z-.013*A-.055*B;
 point([X,Y,Z],facial(x,y,z),[u,v],0)
},true);
// Brows, shaped eyelids and the curved, lens-like surface between them. A second
// set of vertex positions moves the upper and lower lids to a common resting arc.
const eyeRoot=.093,eyeW=.303;
function aperture(f){
 const arch=Math.max(0,sin(P*f))**.634;
 const line=-.033+.060*f-.019*f*f,curve=.003*sin(P*f);
 return [line+.148*arch+curve,line-.065*arch+curve,line-.031*arch]
}
function band(s,knots,c,k=4,detail=27){
 // knots contain x,y and width, with optional depth and optional closed y.
 const shape=new T.CatmullRomCurve3(knots.map(p=>V(p[0],p[1],p[2])),false,'catmullrom');
 const extra=new T.CatmullRomCurve3(knots.map(p=>V(p[3]??.007,p[4]??p[1],0)),false,'catmullrom');
 grid(detail,6,(u,v)=>{
  const p=shape.getPoint(u),z=extra.getPoint(u),t=shape.getTangent(u);
  const q=(v*2-1)*p.z;
  const x=s*(p.x-t.y*q),y=p.y+t.x*q,cy=z.y+t.x*q;
  const bump=z.x+.51*p.z*sin(P*v);
  const Z=face(x,y)+bump,cz=face(x,cy)+bump;
  point([x,y,Z],c,[u,v],k,[0,cy-y,cz-Z])
 })
}
for(const s of [-1,1]){
 const brown=cal&&s<0?0xef9956:cal?0x80391f:0xb46845;
 band(s,[[.133,.187,.0006,.004],[.158,.213,.013,.008],[.197,.227,.016],[.254,.215,.011],[.295,.197,.0002,.004]],brown,4);
 grid(44,24,(u,v)=>{
  const [hi,lo,shut]=aperture(u),x=s*(eyeRoot+u*eyeW),y=lerp(lo,hi,v);
  const Z=face(x,y)+.005+.042*Math.pow(Math.max(0,sin(P*u)*sin(P*v)),.77);
  const closedZ=face(x,shut)+.004;
  point([x,y,Z],[1,1,1],[x-s*.244,y-.022],5,[0,shut-y,closedZ-Z])
 });
 for(let up of [false,true]){
  grid(48,6,(u,v)=>{
   const x=s*(eyeRoot+eyeW*u),q=aperture(u),a=u*P;
   const d=up?.012+.014*sin(a)+.007*u:.004+.003*sin(a);
   const t=(v-.36)*d*(.33+.67*Math.max(0,sin(a))**.35);
   const y=up?q[0]+t:q[1]-t,cy=q[2]+(up?t:-t);
   const depth=(up?.013:.01)+sin(P*v)*.005;
   const z=face(x,y)+depth;
   point([x,y,z],up?lash:0x7c4538,[u,v],4,[0,cy-y,face(x,cy)+depth-z])
  })
 }
 band(s,[[.335,.112,.0004,.016,.004],[.368,.081,.009,.015,.005],[.393,.042,.016,.013,.014],[.415,.044,.010,.01,.026],[.442,.071,.0001,.006,.055]],lash,4);
 band(s,[[.379,.052,.0005,.011,.013],[.402,.029,.009,.012,.016],[.426,.029,.0001,.008,.027]],lash,4);
}
// Rolled triangular nose, rounded muzzle and a closed, double-curved smile.
// The mouth line belongs to the continuous face shader. No floating lip planes.
grid(40,25,(u,v)=>{
 const f=(v-.5)*P,t=TA*u,a=sin(f),b=cos(f);
 const x=.053*b*sin(t)*(1+.411*a);
 const y=-.121+.035*a+.005*Math.pow(x/.054,2)-.003*bell(x,a-.808,.014,.38);
 const z=face(x,y)+.0045+.029*cos(t)*b;
 point([x,y,z],mix(0xb65c51,0xff9f8d,.545+a*.428),[u,v],2)
},true);
for(let i of [-1,1]){
 let x=i*.028,y=-.132;
 ell(x,y,face(x,y)+.024,.007,.0038,.0038,0x994a41,4,12,8,-i*.332);
}
ell(-.016,-.106,face(-.016,-.106)+.029,.0085,.0032,.002,0xffd7ba,4,12,6);

// Hollow ear shells. The rim rolls inward and then recedes to the pink concha.
for(let s of [-1,1]){
 bucket=s<0?'earL':'earR';
 const col=cal?(s<0?umber:copper):creme;
 const rim=new T.CatmullRomCurve3([[.134,.275],[.185,.402],[.306,.553],[.468,.652],[.522,.647],[.568,.566],[.585,.44],[.572,.276],[.50,.15],[.355,.146],[.22,.16]].map(([x,y])=>V(x,y,0)),true,'catmullrom');
 const ctr=V(.39,.356,0);
 const profiles=[[.002,-.158,0],[.45,-.139,0],[.82,-.086,0],[.971,-.035,0],[1,.003,0],[.985,.052,0],[.949,.089,0],[.875,.114,.02],[.835,.12,.10],[.786,.116,.47],[.749,.101,.86],[.683,.084,1],[.593,.061,1],[.49,.047,1],[.355,.041,1],[.18,.038,1],[.001,.036,1]];
 grid(46,profiles.length-1,(u,v,i,j)=>{
  const [rad,depth,pink]=profiles[j],a=ctr.clone().lerp(rim.getPoint(u),rad);
  const h=depth+.053-.335*(a.x-.386)-.187*(a.y-.36);
  const color=mix(col,mix(0xff9c8a,0xffc29a,rad**2+.43*(a.y-.35)),pink);
  point([s*a.x,a.y,h],color,[u,v],0)
 },true);
 // A single tapered inner-ear tuft, tucked below the rim.
 lock([[.332*s,.211,.091,.024,.019],[.376*s,.261,.139,.059,.027],[.418*s,.298,.151,.039,.022],[.475*s,.320,.141,.017,.012],[.506*s,.321,.12,.0006,.0004]],mix(white,0xf9ae98,.176),[.2*s,0,1],18,21)
}
bucket='head';
// Smooth natural short coat above both brows. Accessories sit on the skull.
// Collar details. All pieces retain a three-dimensional profile from the side.
if(!cal){
 bucket='clip';
 ell(0,.005,-.044,.082,.041,.061,0x556c9e,2,24,13,-.17);
 const p=[];
 for(let i=0;i<10;i++){
  const a=i*P*.2+.14,rad=i%2?.073:.132;
  p.push([rad*sin(a),rad*cos(a)])
 }
 const ring=new T.CatmullRomCurve3(p.map(([x,y])=>V(x,y,0)),true,'catmullrom',.32);
 const contour=Array.from({length:50},(_,i)=>ring.getPoint(i/50).toArray().slice(0,2));
 area(contour,0,.028,0x6a8bc7,.009);
 area(contour.map(([x,y])=>[x*.85,y*.85]),.035,.006,0x94b5fa,.0055);
 for(let i=0;i<25;i++){
   const [x,y]=contour[i*2],[u,v]=contour[i*2+1];
   loft([[x*.73,y*.73,.0469,.00191],[u*.73,v*.73,.0469,.00191]],0xffedc2,2,[0,0,1],5,2)
  }
}
bucket='jewels';
const chain=(t,r=0)=>[((seated&&cal?.322:.336)+r)*sin(t),.827-.155*cos(t),.427+(.275+r)*cos(t)-(seated?.104*Math.max(0,-cos(t))+(cal?.034*Math.max(0,cos(t)):0):0)];
const twine=Array.from({length:37},(_,i)=>[...chain(TA*i/36),cal?.019:.021,cal?.018:.013]);
loft(twine,cal?0x694741:0xbd9586,2,[0,1,0],10,80);
if(!cal){
 for(let j=-7;j<8;j++){
  const r=TA*j/15,p=chain(r,.013);
  const c=[0xefa1b9,0xffc591,0x8fc3b0,0xc5b5da,0x97b8d8,0xf6d7b9,0xb3abde,0xa3ceb4,0xf0a8ae,0xffdeb8,0xb7bfdf,0x99c4be,0xecbd9b,0x92b2d2,0xb997cf][(j+15)%15];
  ell(...p,.071,.071,.071,c,2,18,12)
 }
}else{
 // Brass loop and a closed crescent, with a regular curved inner edge.
 const link=Array.from({length:15},(_,i)=>[.027*cos(TA*i/14),.652+.037*sin(TA*i/14),seated?.686:.72,.009]);
 loft(link,0xf6b557,6,[0,0,1],8,26);
 const crescent=[];
 for(let j=0;j<=27;j++){
  const a=.942+(TA-1.884)*j/27;
  crescent.push([.082*cos(a),.582+.082*sin(a)])
 }
 for(let j=0;j<=24;j++){
  const a=-1.50-(TA-3)*j/24;
  crescent.push([.047+.066*cos(a),.582+.066*sin(a)])
 }
 area(crescent,seated?.674:.708,.022,0xffbe53,.006);
 // Satchel strap circles the ribcage and tucks into the top corners.
 const bandway=[[-.413,.61,-.302],[-.358,.758,-.239],[-.221,.89,-.168],[.00,.928,-.097],[.202,.892,.012],[.307,.813,.131],[.341,.752,.291],[.334,.731,.425],[.274,.689,.561],[.145,.677,.655],[0,.662,.68],[-.162,.665,.653],[-.276,.659,.556],[-.351,.636,.419],[-.378,.599,.273],[-.426,.596,.082]];
 // The bag slides around onto the lower back when the kitten sits.
 const seatedStrap=[[-.103,.548,-.606],[-.154,.62,-.523],[-.187,.68,-.426],[-.184,.744,-.247],[-.19,.784,-.159],[-.20,.842,-.094],[-.20,.918,-.043],[-.176,.976,-.035],[-.144,1.039,-.047],[0,1.06,-.078],[.153,1.039,-.049],[.182,.976,-.031],[.203,.915,-.046],[.218,.844,-.061],[.216,.783,-.122],[.229,.724,-.21],[.233,.686,-.349],[.275,.65,-.443],[.303,.615,-.528]];
 loft((seated?seatedStrap.map(([x,y,z])=>[x,y-.073,z+.134]):bandway).map((p,i)=>[...p,.015,.031]),0x3b557f,7,[0,1,0],12,88);
 if(seated){
  // Stitch the top of the shoulder straps and the collar together.
  for(const s of [-1,1]){
   const buckle=Array.from({length:19},(_,i)=>[.159*s+.031*cos(TA*i/18),.945+.034*sin(TA*i/18),.086+.013*sin(TA*i/18),.007]);
   loft(buckle,0xe4a557,6,[0,0,1],7,24)
  }
 }
 bucket='bag';
 // Rounded flaps in local coordinates, broad side facing the viewer.
 const rect=(cx,cy,w,h,r)=>Array.from({length:40},(_,j)=>{
  const corner=Math.floor(j/10),a=(corner+(j%10)/9)*P*.5;
  return [cx+((corner===0||corner===3)?1:-1)*(w/2-r)+r*cos(a),cy+(corner<2?1:-1)*(h/2-r)+r*sin(a)]
 });
 area(rect(0,0,.371,.299,.073),-.06,.117,0x2a426d,.033);
 area(rect(0,-.004,.368,.275,.069),.066,.015,0x3f6095,.016);
 area(rect(0,.068,.384,.164,.056),.086,.033,0x5074ad,.014);
 for(let i=0;i<9;i++)loft([[-.154+i*.036,-.094,.098,.0026],[-.133+i*.036,-.094,.098,.0026]],0x8298be,7,[0,0,1],5,2);
 const border=rect(0,.068,.37,.149,.047);
 loft([...border,border[0]].map(([x,y])=>[x,y,.134,.0045]),0x7693bf,7,[0,0,1],6,66);
 for(let i of [-1,1]){
  const buckle=rect(.206*i,.086,.052,.082,.015);
  loft([...buckle,buckle[0]].map(([x,y])=>[x,y,.036,.009]),0xde9858,6,[0,0,1],7,30)
 }
 area(rect(0,-.019,.058,.081,.016),.104,.031,0x31466b,.008);
 ell(0,.017,.144,.038,.038,.015,0xde9154,6,21,14);ell(0,.017,.151,.030,.030,.014,0xffc477,6,21,14)
}
return bins
}




