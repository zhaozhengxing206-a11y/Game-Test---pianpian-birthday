const fs=require('fs'),T=require('../vendor/three.min.js');
process.chdir(__dirname)
const {compileCats}=require('./build.cjs'),{load,validate,write}=require('./settings.cjs')
const spawn=new Function('PP',compileCats()+'\nreturn kitten')(validate(load()))
let lite,seated
const C=Math.cos,S=Math.sin,TA=Math.PI*2
function texture(cal){
 let s=new T.Scene(),kit=spawn(T,s,cal,{grain:{},clay:{},lite,seated});
 // The seated body is meshed in a straight bind pose. Match the paw to
 // that wrist for occlusion, before the in-game skeleton bends the foreleg.
 if(seated){
  const side=cal?1:-1;
  kit.parts.paw.position.set(side*.895,.676,.238);
  kit.parts.paw.rotation.set(0,0,-side*Math.PI/2)
 }
 s.updateMatrixWorld(true);
 const n=kit.verts,p=new Float32Array(3*n),normal=new Float32Array(3*n)
 const group=[],adj=[],omitted=[];
 const indices=[];let id=0
 for(let [name,m] of Object.entries(kit.parts)){
  const a=m.geometry.attributes,mat=m.matrixWorld,rot=new T.Matrix3().getNormalMatrix(mat)
  let v=new T.Vector3();const ia=m.geometry.index.array;
  group.push([name,id,a.position.count])
  for(let i=0;i<a.position.count;i++){
   const base=3*(i+id),part=a.modelType.getX(i)
   v.fromBufferAttribute(a.position,i).applyMatrix4(mat);
   v.toArray(p,base);p[base+1]-=.96
   v.fromBufferAttribute(a.normal,i)
   if(name==='head'&&[4,5].includes(part)&&v.z<0||name==='earR'&&part===0)v.multiplyScalar(-1)
   v.applyMatrix3(rot).normalize()
   v.toArray(normal,base)
  }
  for(let i=0;i<ia.length;i+=3){
   const part=a.modelType.getX(ia[i]);
   if(part===4||part===5)continue
   indices.push(ia[i]+id,ia[i+1]+id,ia[i+2]+id)
  }
  id+=a.position.count
 }
 const edge=Number(process.env.RES||294),D=edge/3.68,O=edge*.5,dirs=Number(process.env.DIRS||62),zmap=new Float32Array(edge*edge)
 const X=new Float32Array(n),Y=new Float32Array(n),Z=new Float32Array(n)
 const ao=new Float32Array(n),count=new Float32Array(n)
 const tri=Uint32Array.from(indices)
 for(let k=0;k<dirs;k++){
  let a=k*2.399963229,y=2*(k+.5)/dirs-1,h=Math.sqrt(1-y*y),l=S(a),r=C(a)
  const ax=l*h,ay=y,az=r*h
  zmap.fill(-100)
  for(let j=0,i=0;j<n;j++,i+=3){
   const v=p[i]*l+p[i+2]*r
   X[j]=O+D*(p[i]*r-p[i+2]*l)
   Y[j]=O+D*(p[i+1]*h-v*y)
   Z[j]=D*(v*h+p[i+1]*y)
  }
  for(let j=0;j<tri.length;j+=3){
   const i0=tri[j],i1=tri[j+1],i2=tri[j+2]
   const x0=X[i0],y0=Y[i0],z0=Z[i0],x1=X[i1],x2=X[i2],y1=Y[i1],y2=Y[i2];
   const l=Math.ceil(Math.min(x0,x1,x2)),r=Math.floor(Math.max(x0,x1,x2)),b=Math.ceil(Math.min(y0,y1,y2)),t=Math.floor(Math.max(y0,y1,y2))
   if(l>r||b>t)continue
   const u=x1-x0,v=x2-x0,f=y1-y0,g=y2-y0,d=(u*g-f*v)
   if(Math.abs(d)<.00001)continue;
   const dz1=Z[i1]-z0,dz2=Z[i2]-z0;
   for(let yi=b;yi<=t;yi++)for(let xi=l;xi<=r;xi++){
    let w=((xi-x0)*g-(yi-y0)*v)/d
    if(w<0||w>1)continue
    let q=((yi-y0)*u-(xi-x0)*f)/d
    if(q<0||w+q>1)continue
    const z=z0+w*dz1+q*dz2,tgt=yi*edge+xi;
    if(zmap[tgt]<z)zmap[tgt]=z
   }
  }
  for(let i=0,j=0;j<n;i+=3,j++){
   const ndotl=normal[i]*ax+normal[i+1]*ay+normal[i+2]*az
   if(ndotl<=.04)continue
   const weight=ndotl*(.84+.26*ay),z=zmap[Math.round(Y[j])*edge+Math.round(X[j])];
   const dz=(z-Z[j])-.46/(ndotl+.045)-.01*D;
   count[j]+=weight;
   if(dz>0)ao[j]+=weight*(.49+.51*Math.exp(-dz/(.43*D)))*Math.min(1,dz*1.2)
  }
 }
 for(let j=0,i=0;j<n;j++,i+=3){
  const cf=ao[j]/Math.max(1,count[j])
  const floor=Math.max(0,Math.min(1,(p[i+1]+.96)/.12))
  ao[j]=Math.max(.33,1-.83*cf)*(1-.34*(1-floor)**2)
 }
 const weight=new Float32Array(n),filtered=new Float32Array(n);
 for(let k=0;k<2;k++){
  filtered.fill(0);weight.fill(0)
  for(let j=0;j<tri.length;j+=3){
   const a=tri[j],b=tri[j+1],c=tri[j+2];
   const q=ao[a]+ao[b]+ao[c]
   filtered[a]+=q;filtered[b]+=q;filtered[c]+=q;weight[a]+=3;weight[b]+=3;weight[c]+=3
  }
  for(let i=0;i<n;i++)if(weight[i])ao[i]=filtered[i]/weight[i]*.69+ao[i]*.31
 }
 const atlas={}
 for(let [name,start,len] of group){
  const out=Buffer.alloc(len)
  for(let i=0;i<len;i++)out[i]=Math.min(255,Math.max(0,Math.round(ao[start+i]*255)))
  atlas[name]=out.toString('base64')
 }
 return atlas
}
const ao={}
for(const [file,lo,sit] of [['ao',false,false],['ao-low',true,false],['ao-still',false,true],['ao-sit',true,true]]){
 lite=lo;seated=sit;console.time(file);ao[file]=JSON.stringify([texture(0),texture(1)]);console.timeEnd(file)
}
for(const [name,content] of Object.entries(ao))write('art/ao/'+name+'.json',content)
