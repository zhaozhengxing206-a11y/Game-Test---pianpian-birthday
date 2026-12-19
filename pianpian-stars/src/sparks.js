// Foreground interaction effects. Idle scenes spend no time on this canvas.
const Spark=(()=>{
 const sheet=document.getElementById('sparkles'),g=sheet.getContext('2d');
 const calm=Fx.reduced,TAU=2*Math.PI,rand=(a,b)=>a+Math.random()*(b-a);
 const pal={sun:['#ffd37d','#ff9965','#fff3bd'],ice:['#8edaff','#baa9ff','#ddfaff'],rose:['#ffa1b0','#e3acff','#ffecba']};
 const glints=new Map();
 let w=0,h=0,s=1,queue=[],task=0,sweepTime=0;
 const twinkle=new Path2D('M0 -1 Q.096 -.15 .83 0 Q.095 .11 0 1 Q-.094 .11 -.83 0 Q-.097 -.15 0 -1Z');
 const quaver=new Path2D('M1 4 L1 -11 Q11 -7 7 -1 Q7 -5 3 -5 L3 5 C3 10 -7 12 -7 7 C-7 4 -3 2 1 4Z');
 const star=new Path2D();
 for(let i=0;i<10;i++){let a=i*TAU/10-TAU/4,r=i%2?.48:1;star.lineTo(Math.cos(a)*r,Math.sin(a)*r)}
 star.closePath();
 function resize(W,H){
  const d=Math.min(devicePixelRatio||1,2,Math.sqrt(3300000/(W*H)));
  if(w===W&&h===H&&sheet.width===Math.round(W*d))return;
  clear();w=W;h=H;s=w/390;sheet.width=Math.round(w*d);sheet.height=Math.round(h*d);g.setTransform(d,0,0,d,0,0);
  g.lineCap='round';g.lineJoin='round'
 }
 function clear(){
  queue=[];if(task)cancelAnimationFrame(task);task=0;g.clearRect(0,0,w,h)
 }
 function tex(color){
  if(glints.has(color))return glints.get(color);
  let c=document.createElement('canvas');c.width=c.height=96;
  const ctx=c.getContext('2d'),grad=ctx.createRadialGradient(48,48,0,48,48,48);
  for(const [r,tint] of [[0,'#fffdee'],[.085,color+'ef'],[.25,color+'86'],[.6,color+'20'],[1,color+'00']])grad.addColorStop(r,tint);
  ctx.fillStyle=grad;ctx.fillRect(0,0,96,96);glints.set(color,c);return c
 }
 function shine(x,y,r,col,v){
  if(v<.012||r<.1)return;
  g.globalAlpha=Math.min(v,1);g.drawImage(tex(col),x-r,y-r,r*2,r*2)
 }
 function stamp(p,x,y,r,angle,color,alpha){
  if(alpha<.01)return;
  g.save();g.translate(x,y);g.rotate(angle);g.scale(r,r);g.globalAlpha=Math.min(1,alpha);
  g.fillStyle=color;g.fill(p);g.restore()
 }
 function line(x,y,x1,y1,c,width,v){
  g.beginPath();g.moveTo(x,y);g.lineTo(x1,y1);g.strokeStyle=c;
  g.lineWidth=width;g.globalAlpha=Math.min(1,Math.max(0,v));g.stroke()
 }
 function enqueue(a){
  if(queue.length>=300)queue.splice(queue.findIndex(p=>p.kind==='dust'),1);
  queue.push(a);if(!task)task=requestAnimationFrame(render)
 }
 function seed(x,y,power,colors,num,now,rise=false){
  for(let i=0;i<num;i++){
   const a=(i+Math.random())*TAU/num,rad=rand(19,102)*power*s;
   const vx=Math.cos(a)*rad,vy=(rise?-Math.abs(Math.sin(a)):Math.sin(a))*rad-16*s*power;
   enqueue({kind:'dust',x,y,dx:vx,dy:vy,at:now+rand(0,55),life:rand(400,1020),color:colors[i%colors.length],
    size:s*rand(1.65,4.87)*power**.52,phase:rand(0,TAU),tw:i%4===0,trail:i%3===1,force:power})
  }
 }
 function pulse(x,y,col,power,at){
  enqueue({kind:'wave',x,y,at,life:calm?300:570,color:col,r:s*64*power})
 }
 function pop(x,y,name='sun',power=1){
  const now=performance.now(),p=pal[name];pulse(x,y,p[0],power,now);
  if(calm)return;
  const rise=y>h*.74;
  seed(x,y,power,p,Math.ceil(25*power),now,rise);
  if(power>.72)enqueue({kind:'wave',x,y,at:now+88,life:650,color:p[2],r:44*s*power,thin:true})
 }
 function note(x,y,col,force=1){
  const now=performance.now();pulse(x,y,col,force,now);
  if(calm)return;
  seed(x,y,force,[col,'#ffe69f','#fff4d0'],Math.round(17*force),now,true);
  for(let j=0;j<(force>.8?2:1);j++){
   const dir=j?1:-1;
   enqueue({kind:'note',at:now+j*102,x,y,life:rand(810,1110),dx:s*dir*rand(21,51),dy:s*rand(76,113)*force,
    color:j?col:'#ffecb1',size:s*force*(j?.85:1.08),angle:dir*rand(.18,.51)})
  }
 }
 function sweep(x,y,name){
  if(calm)return;
  const now=performance.now();if(now-sweepTime<12)return;
  sweepTime=now;seed(x,y,.44,pal[name],3,now,true);
  enqueue({kind:'wave',x,y,at:now,life:237,color:pal[name][0],r:20*s,thin:true})
 }
 function fly(start,end,shade,duration,type){
  if(calm)return;
  const [x,y]=start,[ex,ey]=end,dx=ex-x,dy=ey-y,dir=ex<w/2?-1:1;
  let ax=x+dx*.32,ay=y+dy*.3,bx=ex-dx*.3,by=ey-dy*.3;
  if(type==='candle'){
   // Carry the light around the outside of the two faces.
   ax=x+dir*w*.73;ay=y-h*.014;bx=w*.5+dir*w*.55;by=ey+h*.13
  }else if(type==='rise'){
   ax=x+(x<w*.5?.21:-.21)*w;ay=y-h*.33;bx=ex+w*.16;by=ey+h*.05
  }else if(type==='reach'){ax=x;ay=y+dy*.45;bx=ex-dx*.11;by=y+dy*.84}
  else if(type==='pair'){ay-=w*.117;by-=w*.11}
  else if(type==='wish'){ax+=28*s;ay-=s*16;by-=s*21}
  else{ay-=36*s;by-=31*s}
  enqueue({kind:'comet',x,y,ax,ay,bx,by,ex,ey,at:performance.now(),life:duration*1000*1.27,color:pal[shade][0],size:type==='reach'?.678:type==='wish'?.57:type==='song'?.8:1,tip:type!=='song'})
 }
 function arc(a,t){
  const q=1-t,m=3*t*q;
  return [a.x*q**3+a.ax*m*q+a.bx*m*t+a.ex*t**3,a.y*q**3+a.ay*m*q+a.by*m*t+a.ey*t**3]
 }
 // Cache only one wing per tint. The two wings bank and fold about the body
 // independently of the particle trail. All coordinates use the portrait canvas.
 const wings=new Map();
 function wingTexture(c){
  if(wings.has(c))return wings.get(c);
  const sheet=document.createElement('canvas');sheet.width=120;sheet.height=192;
  const ctx=sheet.getContext('2d');ctx.setTransform(4,0,0,4,4,100);
  const wing=new Path2D('M0 1C2 -10 16 -20 24 -21C26 -16 23 -5 15 -2C21 0 21 8 16 12Q14 14 13 17Q11 13 8 12Q2 11 0 1Z');
  const ink=ctx.createLinearGradient(0,0,24,-5);
  for(const [a,b] of [[0,'#fffdf3'],[.26,c+'dc'],[.64,c+'6f'],[1,'#fffde3']])ink.addColorStop(a,b);
  ctx.fillStyle=ink;ctx.fill(wing);
  ctx.lineJoin='round';ctx.lineWidth=1.15;ctx.strokeStyle='#fff8df';ctx.stroke(wing);
  ctx.lineWidth=.53;ctx.strokeStyle='#fffdf0c4';
  ctx.stroke(new Path2D('M.8 1Q10 -6 24 -21M1 1Q10 -3 15 -2M1 1Q9 3 13 16M1 1Q13 0 18 5M1 1Q13 -4 20 -13'));
  ctx.fillStyle='#ffffef';
  for(const [x,y,r] of [[21,-14,1.1],[19,-11,.85],[17,-9,.63],[15,7,1.3],[12,6,.65]]){
   ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill()
  }
  wings.set(c,sheet);return sheet
 }
 function flutter(x,y,kind,index){
  const now=performance.now(),name=kind==='name',single=kind==='star',n=single?1:calm?2:6;
  const live=queue.filter(a=>a.kind==='butterfly');
  for(let j=0;j<live.length+n-22;j++)queue.splice(queue.indexOf(live[j]),1);
  const clamp=(u,a,b)=>Math.min(b,Math.max(a,u));
  for(let i=0;i<n;i++){
   const side=single?(x>w/2?-1:1):((i+index)%2?1:-1);
   const pair=i>>1;
   const at=now+(single?42:pair*86+(i%2)*31);
   const color=single?(index?'#ffc574':'#8adcff'):['#ffbf71','#65ccff','#cb9cff','#ff956c','#8cafff','#ffca7d'][(i+index)%6];
   const sx=x+(name?.083*w:0)*side;
   const tx=name? (.5+side*[.35,.404,.255][pair])*w:
    single?sx+side*w*.165:sx+side*w*[.36,.215,.31][pair];
   let ex=clamp(tx,.069*w,.931*w);
   if(!name&&!single&&Math.abs(sx-ex)<.13*w)ex=clamp(sx-side*w*[.21,.43,.148][pair],.07*w,.93*w);
   const destY=name?y+w*[-.236,.432,.12][pair]:y-w*(single?.16:[.237,.48,.096][pair]);
   const ey=clamp(destY,Math.max(.158*w,.058*h),.78*h),dx=ex-sx,dy=ey-y;
   const flight=single?rand(870,1150):rand(1980,2390)+pair*115;
   const curl=single?-.063*w:((pair===1?1:-1)*w*rand(.072,.145));
   const ax=sx+dx*(name?.57:.42),ay=y+dy*.26+curl,bx=sx+dx*1.03,by=y+dy*.68-curl*.62;
   enqueue({kind:'butterfly',x:sx,y,ax,ay,bx,by,ex,ey,at,life:calm?660:flight,color,side,
    size:s*(single?.338:[.644,.53,.397][pair])*rand(.92,1.09),phase:rand(0,TAU),speed:rand(.0105,.0142),
    ripple:w*(single?.011:.022),single})
  }
 }
 function butterflyAt(a,t){
  if(calm)return [a.x+a.side*w*.09,a.y];
  const p=1-(1-t)**1.55,[x,y]=arc(a,p),v=a.ripple*Math.sin(Math.PI*t);
  return [x+v*Math.sin(t*15+a.phase),y+v*Math.sin(t*12+a.phase*2)]
 }
 function drawButterfly(a,f,ms){
  const [x,y]=butterflyAt(a,f),c=a.color;
  const v=Math.min(1,f*8,(1-f)*4.6),u=a.size*(.64+.36*v);
  const beat=calm?0:(ms-a.at)*a.speed+a.phase;
  const spread=.21+.79*Math.abs(Math.cos(beat));
  const tilt=calm?a.side*.24:a.side*.26+.41*Math.sin(f*8+a.phase);
  if(!calm&&!a.single){
   let lx=x,ly=y;
   for(let i=1;i<=10;i++){
    const t=f-i*.016;if(t<=0)break;
    const [px,py]=butterflyAt(a,t),z=(11-i)*v/10;
    line(lx,ly,px,py,c,s*.82,z*.5);
    if(i%2){
     const qx=px+Math.cos(t*92+a.phase)*s*i*.85,qy=py+i*s*.5;
     shine(qx,qy,s*5.8,c,z*.83);stamp(twinkle,qx,qy,s*2.45,.16,'#fff8e1',z)
    }
    lx=px;ly=py
   }
  }
  shine(x,y,56*u,c,v*(.4+.14*spread));
  const leaf=wingTexture(c);
  g.save();g.globalCompositeOperation='source-over';g.translate(x,y);g.rotate(tilt);g.scale(u,u);
  g.globalAlpha=v;
  for(const dir of [-1,1]){
   g.save();g.scale(dir*(spread+dir*.053*Math.sin(beat)),1);
   g.transform(1,(spread-1)*.32,0,1,0,0);g.drawImage(leaf,-1,-25,30,48);g.restore()
  }
  g.fillStyle='#fffceb';g.beginPath();g.ellipse(0,1,1.25,8.3,0,0,TAU);g.fill();
  g.strokeStyle='#fffdec';g.lineWidth=.9;g.beginPath();
  for(const dir of [-1,1]){g.moveTo(0,-4);g.quadraticCurveTo(dir,-10,dir*5,-12)}
  g.stroke();g.restore()
 }
 function render(ms){
  g.clearRect(0,0,w,h);g.globalCompositeOperation='lighter';
  for(let i=queue.length-1;i>=0;i--){
   const a=queue[i],f=(ms-a.at)/a.life;
   if(f<0)continue;
   if(f>=1){queue.splice(i,1);continue}
   const left=1-f,fade=left**1.6,k=1-left**2.55,c=a.color;
   if(a.kind==='dust'){
    const x=a.x+a.dx*k,y=a.y+a.dy*k+f*f*35*s*a.force;
    const v=Math.min(1,left*1.65)*(.68+.32*Math.cos(f*14+a.phase)),r=a.size*(.42+.58*left);
    if(a.trail&&f<.51)line(x,y,x-a.dx*.115*fade,y-a.dy*.115*fade,c,r*.38,v*.85);
    shine(x,y,r*3.6,c,v*.83);
    if(a.tw)stamp(twinkle,x,y,r*1.84,.34*Math.cos(f*7+a.phase),'#fff9de',v*1.32)
   }else if(a.kind==='wave'){
    const r=a.r*(calm?.39:.12+.88*k);
    shine(a.x,a.y,a.r*(.82+.38*k),c,fade*(a.thin?.26:.61));
    if(!calm){
     g.strokeStyle=c;g.lineWidth=s*(a.thin?.86:1.75)*(.4+left);g.globalAlpha=.88*fade;
     g.beginPath();g.arc(a.x,a.y,r,0,TAU);g.stroke();
     if(!a.thin)for(let j=0;j<5;j++){
      const t=j*TAU/5+f*.63,x=a.x+Math.cos(t)*r,y=a.y+Math.sin(t)*r;
      stamp(twinkle,x,y,a.r*.147*left,t*.16,'#ffe6b6',left);shine(x,y,10*s,c,fade*.67)
     }
    }
   }else if(a.kind==='butterfly'){
    drawButterfly(a,f,ms)
   }else if(a.kind==='note'){
    const x=a.x+a.dx*(.24+.68*k)+Math.sin(f*7)*7*s,y=a.y-a.dy*(.21+.81*f);
    const z=Math.sin(f*Math.PI)**.72;
    shine(x,y,s*25,c,.49*z);stamp(quaver,x,y,a.size*(.79+.21*z),a.angle*Math.sin(6*f),c,z)
   }else if(a.kind==='comet'){
    const progress=f*1.27,front=Math.min(1,progress),size=s*a.size;
    let [x,y]=arc(a,front);
    const lum=Math.min(1,(1.27-progress)*3.9);
    if(progress<=1){
     shine(x,y,size*25,c,.95);stamp(a.tip?star:twinkle,x,y,size*7.5,f*4,'#fff3c8',1)
    }
    for(let j=1;j<=20;j++){
     const t=progress-.0135*j;if(t<0||t>1)continue;
     const [nx,ny]=arc(a,t),v=(1-j/21)*lum;
     line(x,y,nx,ny,c,(1+v*5)*size,.28*v);
     line(x,y,nx,ny,'#fffae1',size*(.61+1.65*v),.95*v);
     if(j%3===1)shine(x+Math.sin(ms*.033+j)*5*size,y+Math.cos(ms*.027+j)*6*size,size*9,c,.78*v);
     x=nx;y=ny
    }
   }
  }
  task=queue.length?requestAnimationFrame(render):0;
  if(!task)g.clearRect(0,0,w,h)
 }
 return {pop,note,fly,clear,resize,sweep,flutter}
})();

