const lab=require('./lab.cjs'),assert=require('node:assert/strict')
;(async()=>{
const {p,b,errors}=await lab()
try{
 for(const [width,height] of [[390,844],[360,640],[375,900]]){
  await p.setViewportSize({width,height});await p.waitForTimeout(160);
  const metrics=await p.evaluate(async()=>{
   const frames=[]
   for(const name of ['oasis','walk','run','stars']){
    await setPart(name)
    const minimum={body:1e4,fluff:1e4,other:1e4,ground:1e4}
    for(let i=0;i<(name==='walk'?450:337);i++){
     if(name==='stars'&&i%34===0)World.look(Math.floor(i/34)%2,Math.floor(i/68)%5);
     const s=World.sim(2,1/60,name==='walk',false),q=World.furBounds()
     for(const k in q)minimum[k]=Math.min(q[k],minimum[k]);
     if(name==='walk'&&s.count===5&&i>70)break
    }
    frames.push([name,...Object.values(minimum).map(x=>+x.toFixed(4))])
   }
   return frames
  })
  for(const [name,margin,fur,,floor] of metrics){assert(margin>0&&fur>=-.05&&floor>=-.001,'轮廓越界 '+name)}
  console.log(width,height,'edge, fuzz, head, ground',JSON.stringify(metrics))
 }
 assert.deepEqual(errors,[])
}finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,549));process.exitCode=1})
