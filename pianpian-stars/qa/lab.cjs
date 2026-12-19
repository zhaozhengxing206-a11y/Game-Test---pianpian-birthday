const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url')
const hooks=`
 labInit(){
  cancelAnimationFrame(frame);frame=0;clock=.142;collect=()=>{};update(0);draw();
  if(ready&&renderer)return [hero.cat.tris,pal.cat.tris]
 },
 sim(n,dt,autoseek=false,redraw=true){
  for(let j=0;j<n;j++){
   if(autoseek&&wait<=0&&count<total)seek();
   clock+=dt;ell+=dt;update(dt)
  }
  if(redraw)draw();
  return this.stats()
 },
 push:tap,slots,walkTo(u,v){stop=ground(u,v)},
 furBounds(){
  const edge={body:Infinity,fluff:Infinity,other:Infinity,ground:Infinity},v=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),hd=new T.Vector3();
  for(const who of [hero,pal]){
   const other=who===pal?hero:pal,cat=who.cat,tail=cat.parts.tail,frames=cat.flexible.matrices;
   other.cat.neck.getWorldPosition(hd);
   for(const object of [tail,...tail.children]){
    const attrs=object.geometry.attributes,p=attrs.position,u=attrs.uv;
    let gap=1e9;
    for(let i=object===tail?0:2;i<p.count;i+=object===tail?1:3){
     const t=Math.max(0,Math.min(15.99999,u.getY(i)*16)),j=Math.floor(t);
     v.fromBufferAttribute(p,i);
     a.copy(v).applyMatrix4(frames[j]);b.copy(v).applyMatrix4(frames[j+1]);
     v.lerpVectors(a,b,t-j);
     if(v.y<.026)v.y=.026*Math.exp((v.y-.026)/.026);
     v.applyMatrix4(tail.matrixWorld);
     const [x,y]=screen(v.x,v.y,v.z);
     gap=Math.min(gap,x,w-x,y,h-y);
     edge.ground=Math.min(edge.ground,v.y);
     edge.other=Math.min(edge.other,v.distanceTo(hd)-.542*other.sc)
    }
    const k=object===tail?'body':'fluff';
    edge[k]=Math.min(edge[k],gap)
   }
  }
  return edge
 },
 stats(){
  const sample=a=>{
   if(!a.cat)return null;
   const c=a.cat,m=c.main;
   m.updateMatrixWorld(true);
   const proj=p=>{let [x,y]=screen(p.x,p.y,p.z);return [+(x/w).toFixed(4),+(y/h).toFixed(4)]};
   const tip=c.parts.tail.localToWorld(c.flexible.tip()),hd=c.neck.localToWorld(new T.Vector3());
   const inRig=c.flexible.rest.map((v,i)=>v.clone().applyMatrix4(c.flexible.matrices[i]));
   const tailCenters=inRig.map(v=>c.parts.tail.localToWorld(v.clone()));
   const tail=tailCenters.map(q=>[...proj(q),q.y]);
   const stretch=Math.max(...inRig.slice(1).map((v,i)=>Math.abs(v.distanceTo(inRig[i])/c.flexible.rest[i+1].distanceTo(c.flexible.rest[i])-1)));
   const norm=(v)=>v.transformDirection(c.parts.paw.matrixWorld).toArray();
   const pad=c.seated?norm(new T.Vector3(0,0,1)):null,tipDir=c.seated?norm(new T.Vector3(0,1,0)):null;
   return {pad,tipDir,tail,stretch,reach:a.reach,aim:a.aim,paw:a.cat.seated?pawPoint(a):[],x:a.x,y:a.y,z:a.z,angle:a.angle,phase:a.phase,speed:a.speed,w:a.move,
    neck3:hd.toArray(),front:c.neck.rotation.toArray().slice(0,3),head:c.neck.position.toArray(),lead:a.lead,lag:a.lag,
    tailTip:c.flexible.tip().toArray(),neck2:proj(hd),tip2:proj(tip),feet2:proj(m.localToWorld(new T.Vector3())),tipHeight:tip.y}
  };
  return {clock,ell,count,wait,a:sample(hero),b:sample(pal),shine,engine:this.engine}
 },
`
const sampleHarness=async(opt={})=>{
 const b=await chromium.launch({channel:process.env.CHANNEL||'chrome',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
 try{
 const {width=390,height=844,dpr=1,low=false}=opt
 const p=await b.newPage({offline:true,hasTouch:true,isMobile:true,viewport:{width,height},deviceScaleFactor:dpr})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,633))})
 p.on('console',c=>{if(c.type()==='error'){errors.push(c.text());console.log('error',c.text().slice(0,500))}})
 if(low)await p.addInitScript(()=>{const og=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...a){if(/^webgl/.test(k))return null;return og.call(this,k,...a)}})
 fs.mkdirSync(path.resolve(__dirname,'../.aitest'),{recursive:true});const index=path.resolve(__dirname,'../play/index.html')
 const dist=path.resolve(__dirname,'../.aitest/qa-'+process.pid+'.html')
 const s=fs.readFileSync(index,'utf8').replace('return {enter,resize,seek,look,total,','return {'+hooks+'enter,resize,seek,look,total,')
 fs.writeFileSync(dist,s)
 try{await p.goto(pathToFileURL(dist).href);await p.evaluate(()=>document.fonts.ready)}
 finally{fs.unlinkSync(dist)}
 await p.evaluate(()=>{window.setPart=async name=>{go(name,true);let tris=World.labInit();await document.querySelector('#artLayer img').decode();return tris}})
 return {p,b,errors}
 }catch(e){await b.close();throw e}
}
module.exports=sampleHarness
