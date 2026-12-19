// The exposed paw has its own bones. Its foreleg and the chest must be a
// single closed surface in both LODs, even between supplied keyframes.
const T=require('../vendor/three.min.js'),fs=require('fs'),assert=require('node:assert/strict')
process.chdir(__dirname)
const src=require('../tools/build.cjs').compileCats()
const make=new Function('PP',src+'\nreturn kitten')({cats:require('../config/cats.json')})
for(const lite of [false,true])for(const cal of [false,true]){
 const c=make(T,new T.Scene(),cal,{lite,seated:true,grain:{},clay:{}})
 const g=c.parts.body.geometry,ids=g.index.array,vertices=g.attributes.position,n=vertices.count;
 const roots=[...Array(n).keys()],root=i=>roots[i]===i?i:(roots[i]=root(roots[i])),uses=new Map()
 for(let k=0;k<ids.length;k+=3){
   for(let j=0;j<3;j++){
    const x=ids[k+j],y=ids[k+(j+1)%3],key=Math.min(x,y)*n+Math.max(x,y);
    roots[root(y)]=root(x);
    const e=uses.get(key)||[0,0];e[0]++;e[1]+=x>y?1:-1;uses.set(key,e)
   }
 }
 const pieces=new Set(roots.map((v,i)=>root(i))).size
 const open=[...uses.values()].filter(x=>x[0]!==2||x[1]!==0).length
 const euler=n-uses.size+ids.length/3;
 const side=cal?1:-1;
 let start=0,end=0;
 for(let i=0;i<n;i++){
  if(vertices.getX(i)*side<-.21)start++;
  if(vertices.getX(i)*side>.86)end++
 }
 console.log({lite,cal,n,faces:ids.length/3,pieces,open,euler,start,end})
 if(euler!==2){
  let around=Array.from({length:n},()=>new Map())
  for(let m=0;m<ids.length;m+=3)for(let j=0;j<3;j++)around[ids[m+j]].set(ids[m+(j+1)%3],ids[m+(j+2)%3])
  for(const [i,a] of around.entries()){
   let k=a.keys().next().value,l=k,h=0;
   do{l=a.get(l);h++}while(l!==k&&h<=a.size)
   if(h!==a.size)console.log('pinch',i,'xyz',vertices.getX(i),vertices.getY(i),vertices.getZ(i))
  }
 }
 assert.equal(pieces,1);assert.equal(open,0);assert.equal(euler,2);assert(start>20&&end>20)
 assert(!c.parts.fore)
 let max=0,min=1,step=0;const p=new T.Vector3(),c0=p.clone(),c1=p.clone(),m=new T.Matrix4()
 for(const aim of [0,1,-1])for(let j=0;j<=144;j++){
  const r=j/144;c.pose(j/60,0,0,true,0,{reach:r,pawAim:aim,pulse:Math.sin(r*7)*r})
  const frames=c.reachRig.matrices
  for(const f of frames)assert(Math.abs(f.determinant()-1)<1e-6)
  // The center of the rounded mesh cap must remain inside the paw.
  p.set(side*.895,.676,.238).applyMatrix4(frames[16])
  c0.copy(p).sub(c.parts.paw.position).applyQuaternion(c.parts.paw.quaternion.clone().invert()).divide(c.parts.paw.scale)
  const gap=Math.min(Math.hypot(c0.x/.111,(c0.y+.048)/.116,(c0.z+.022)/.098),Math.hypot(c0.x/.147,(c0.y-.011)/.138,(c0.z-.004)/.099))
  max=Math.max(max,gap);min=Math.min(min,gap)
  if(j)step=Math.max(step,c1.distanceTo(p));c1.copy(p)
 }
 console.log('wrist center at ellipsoid radius',min.toFixed(4),max.toFixed(4),'step',step.toFixed(4))
 assert(max<.85);assert(step<.03)
}
