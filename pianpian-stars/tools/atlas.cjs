// Render the non-WebGL path from the same meshes, motion and baked occlusion.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict')
const {read,load,validate,write}=require('./settings.cjs'),{compileCats}=require('./build.cjs')
const maps={},cfg=validate(load())
;(async()=>{
 const b=await chromium.launch({channel:process.env.CHANNEL||'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({offline:true,viewport:{width:800,height:540}})
 const errs=[]
 p.on('pageerror',err=>{console.error(err);errs.push(err.message)})
 p.on('console',c=>{if(c.type()==='error'){console.error(c.text().slice(0,400));errs.push(c.text().slice(0,100))}})
 await p.addScriptTag({content:read('vendor/three.min.js')})
 await p.addScriptTag({content:'const PP='+JSON.stringify({cats:cfg.cats})+';\n'+compileCats()+'\nconst liteAO='+read('art/ao/ao-low.json')+';const sitAO='+read('art/ao/ao-sit.json')+';'})
 for(let friend of [false,true]){
  const {url,clips}=await p.evaluate(cal=>{
   const T=THREE,pi=Math.PI,TAU=2*pi,cos=Math.cos,sin=Math.sin;
   const cw=208,ch=184,atlas=document.createElement('canvas'),can=document.createElement('canvas');
   atlas.width=cw*12;atlas.height=ch*16;
   const ctx=atlas.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
   const renderer=new T.WebGLRenderer({canvas:can,alpha:true,antialias:true,preserveDrawingBuffer:true});
   renderer.setClearColor(0,0);renderer.setSize(cw*2,ch*2,false);renderer.outputColorSpace=T.SRGBColorSpace;
   const shared={quality:0,lite:true,grain:{value:fibers(T)},clay:{value:0}};
   const cam=new T.OrthographicCamera(-1.625,1.625,2.21875,-.65625,.1,40);
   const scene=new T.Scene(),clips=[];
   const actor=kitten(T,scene,cal,shared,liteAO[+cal]);
   const seat=kitten(T,scene,cal,{...shared,seated:true},sitAO[+cal]);
   const a=cal?1:-1;
   for(let row=0;row<16;row++){
    const pitch=row<12?.418:row===12?.285:row===13?.204:.223;
    cam.position.set(0,8*sin(pitch),8*cos(pitch));cam.lookAt(0,0,0);cam.updateProjectionMatrix();
    actor.main.visible=row<14;seat.main.visible=row>=14;
    for(let col=0;col<12;col++){
     const progress=col/11,sp=progress*2-1;
     if(row<12){
      const walk=row>=4,phase=TAU*(row-4)/8,tm=walk?.8+(row-4)*.14:row*.471+.1;
      actor.pose(tm,col/12*TAU,walk?1:0,false,-.094,{phase,pan:walk?0:-.073,pitch:(cal?-.219:-.19)+(walk?.059:0),bank:cal?.042:-.021,eyeX:cal?.022:.011,eyeY:.004,steady:.682})
     }else if(row<14){
      const run=row===13;
      actor.pose(1.66*progress,cal?.945:-.888,0,false,cal?.03:-.465,{phase:0,pan:a*(-.203+.043*sp+(run?.066:0)),pitch:run?-.262-.073*sp:.13-.032*sp,bank:a*(cal?.082:.101),eyeX:a*(run?.036:.024),eyeY:run?.014:-.033})
     }else if(row===15){
      const r=progress;
      seat.pose(1.13+progress*.249,pi-a*reachTurn(r),0,false,0,{phase:0,reach:r,pan:a*(-.217+.362*r),pitch:-.237-.114*r,bank:a*(-.054+.156*r),eyeX:-a*.021,eyeY:.011})
     }else{
      seat.pose(1.778*progress,pi-a*.34,0,false,0,{phase:0,pan:-a*.271+.32*sp,pitch:-.226+.043*sp,bank:-.054*a+.071*sp,eyeX:-a*.021,eyeY:.011})
     }
     renderer.render(scene,cam);ctx.drawImage(can,col*cw,row*ch,cw,ch)
    }
   }
   const data=ctx.getImageData(0,0,atlas.width,atlas.height).data;
   for(let row=0;row<16;row++)for(let col=0;col<12;col++){
    const edge=(x,y)=>data[4*((row*ch+y)*atlas.width+col*cw+x)+3];
    let cut=false;
    for(let j=0;j<ch;j++)if(edge(0,j)>15||edge(cw-1,j)>15)cut=true;
    for(let j=0;j<cw;j++)if(edge(j,0)>15||edge(j,ch-1)>15)cut=true;
    if(cut)clips.push([row,col])
   }
   const url=atlas.toDataURL('image/webp',.88);
   renderer.dispose();renderer.forceContextLoss();
   return {url,clips}
  },friend)
  assert.ok(url.startsWith('data:image/webp;base64,'))
  const img=Buffer.from(url.split(',')[1],'base64')
  console.log(friend?'calico':'cream',img.length,'clipped frames',JSON.stringify(clips));
  assert.equal(clips.length,0)
  maps[friend?'calico':'cream']=img
 }
 assert.deepEqual(errs,[])
 for(const [name,buf] of Object.entries(maps))write('art/atlas/'+name+'.webp',buf)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
