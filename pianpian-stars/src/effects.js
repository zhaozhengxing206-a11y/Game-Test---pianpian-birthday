// Stars, sparks, and ballistic fireworks, rendered independently from the painted scenery.
const Fx=(()=>{
 const canvas=document.getElementById('sky'),c=canvas.getContext('2d',{alpha:true});
 const silent=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let w,h,d,stage='cover',tiny=[],drift=[],bursts=[],projectiles=[],trail=[],fireAt=0,shootAt=0,shooting=[],now=0,last=0,flowerPos={x:0,y:0},ribbons=[],lake=[];
 const PI=Math.PI,T=2*PI,rand=(a,b)=>a+(b-a)*Math.random(),cache={};
 function texture(color){
  if(cache[color])return cache[color];
  const s=document.createElement('canvas');s.width=s.height=80;let p=s.getContext('2d');
  let g=p.createRadialGradient(40,40,0,40,40,40);g.addColorStop(0,'#ffffff');g.addColorStop(.076,color);g.addColorStop(.17,color+'a9');g.addColorStop(.42,color+'3f');g.addColorStop(1,color+'00');p.fillStyle=g;p.fillRect(0,0,80,80);
  cache[color]=s;return s
 }
 function glow(x,y,r,col,alpha){c.globalAlpha=Math.min(1,Math.max(0,alpha));c.drawImage(texture(col),x-r,y-r,r*2,r*2)}
 function resize(W,H){w=W;h=H;d=Math.min(window.devicePixelRatio||1,2,Math.sqrt(4300000/(w*h)));canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);c.setTransform(d,0,0,d,0,0);tiny=[];drift=[];
  // Small groups of reflected stars, restricted to the crescent's actual shoreline.
  const W0=Math.max(w,Math.min(w*1.04,h*941/1672)),H0=W0*1672/941;
  const shore=[[.178,.62,.627],[.25,.607,.626],[.34,.599,.625],[.44,.594,.62],[.55,.574,.603],[.636,.567,.592],[.69,.56,.58],[.737,.546,.564],[.78,.524,.549],[.806,.511,.53]];
  lake=Array.from({length:74},(_,i)=>{let j=Math.floor(rand(0,9)),a=shore[j],b=shore[j+1],z=rand(0,1),p=a.map((v,n)=>v+z*(b[n]-v));return [(w-W0)*.5+W0*p[0],(h-H0)+H0*(rand(p[1],p[2])-.042),rand(0,T),rand(.8,2.9),rand(.2,1)]});
  for(let i=0;i<Math.min(w*h/6600,PP.effects.twinkleMax);i++)tiny.push([Math.random(),Math.random(),rand(1.7,6),rand(.6,2.7),rand(0,T)]);
  for(let i=0;i<Math.min(w*h/18800+17,102);i++)drift.push([Math.random(),Math.random(),rand(2.5,7.3),rand(.6,1.45),rand(0,T)])
 }
 function scene(s){stage=s;trail=[];bursts=[];shooting=[];projectiles=[];ribbons=[];fireAt=0;shootAt=now+rand(1.7,4)}
 function line(x,y,a,b,col,size,alpha){c.globalAlpha=Math.min(1,Math.max(0,alpha));c.lineWidth=size;c.strokeStyle=col;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()}
 function dust(x,y,tint='#dbe6ff',n=22,force=1){
  if(silent)n=Math.min(n,5);
  for(let i=0;i<n;i++){const a=rand(0,T),v=rand(10,96)*force;trail.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-21,t:0,life:rand(.35,1.2),sz:rand(3,12),tint})}
  if(trail.length>PP.effects.trailMax)trail.splice(0,trail.length-PP.effects.trailMax)
 }
 const colors=[['#93b6ed','#e7f1ff'],['#c2addf','#ffdeed'],['#93d2d1','#cae8f1'],['#adb9f5','#ebd5ee'],['#ffc091','#fff0b7'],['#ff9998','#ffefd0']];
 function explode(x,y,size=1,ci=Math.floor(rand(0,colors.length)),bloom=false){
  const swatch=bloom?['#c1b4f4','#f3e5df']:colors[ci],speed=Math.min(w,h)*(bloom?.295:rand(.185,.28))*size,items=[],n=silent?30:bloom?155:Math.floor(rand(72,106));
  for(let i=0;i<n;i++){
   let a=(i/n)*T+rand(-.02,.02),s=speed*(i%4!==0?Math.sqrt(1-rand(-.89,.89)**2):rand(.24,.65)),life=rand(1.21,2.35);
   if(bloom){
    const petal=i%5,theta=(i/5|0)/(n/5)*T,u=.53-.448*Math.cos(theta),v=.277*Math.sin(theta)*(.88+.42*u);
    a=(petal/5)*T-PI/2+Math.atan2(v,u);s=speed*Math.hypot(u,v);
    life=rand(1.8,2.44)
   }
   items.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life,phase:rand(0,T),col:swatch[i%3===0?1:0],sz:bloom?rand(5,8):rand(3,7),tail:[],thick:Math.random()>.72})
  }
  if(bloom&&!silent){for(let i=0;i<34;i++){const s=rand(.015,.31)*speed,a=i/34*T;items.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:rand(1.5,2.24),phase:rand(0,T),col:'#d8ebff',sz:rand(4,8),tail:[],thick:true})}}
  bursts.push({x,y,age:0,items,col:swatch[0],size,bloom});if(bursts.length>(silent?2:PP.effects.burstMax))bursts.shift()
 }
 function fire(x,y,direct=false){
  if(direct||silent){explode(x,y,1);return}
  projectiles.push({x0:x+rand(-.07,.07)*w,y0:h*.327,x,y,t:0,len:rand(.65,.92),prev:[]})
 }
 function fireworks(delta){
  if(stage==='lights'&&now>fireAt&&!silent){let tx=(Math.random()<.5?rand(.06,.206):rand(.803,.945));fire(w*tx,h*rand(.13,.251));fireAt=now+rand(.86,1.78)}
  for(let i=projectiles.length-1;i>=0;i--){
   let a=projectiles[i];a.t+=delta;const r=a.t/a.len,t=1-(1-r)**1.45;
   if(r>=1){explode(a.x,a.y,rand(.78,1.17));projectiles.splice(i,1);continue}
   const x=a.x0+(a.x-a.x0)*r,y=a.y0+(a.y-a.y0)*t;
   a.prev.unshift([x,y]);if(a.prev.length>13)a.prev.pop();
   for(let j=1;j<a.prev.length;j++) line(...a.prev[j-1],...a.prev[j],'#acc7fd',1.25,.8*(1-j/13));
   glow(x,y,9,'#e2e7fd',.95)
  }
  for(let i=bursts.length-1;i>=0;i--){
   const f=bursts[i];f.age+=delta;let t=f.age;
   if(t>2.48){bursts.splice(i,1);continue}
   if(t<.45)glow(f.x,f.y,83*f.size,f.col,.7*(1-t/.45));
   for(let a of f.items){
    if(t>a.life)continue;const q=1-t/a.life,g=Math.min(w,h)*(f.bloom?.035:.068);
    a.tail.unshift(a.x,a.y);if(a.tail.length>(f.bloom?4:10))a.tail.length=f.bloom?4:10;
    a.vx*=Math.exp(-delta*1.42);a.vy=a.vy*Math.exp(-delta*1.42)+g*delta;a.x+=delta*a.vx;a.y+=delta*a.vy;
    const alpha=Math.min(1,q*1.5)*(.77+.23*Math.cos(a.phase+t*15));
    line(a.x,a.y,a.tail[a.tail.length-2],a.tail[a.tail.length-1],a.col,a.thick?1.5:.8,alpha*.9);glow(a.x,a.y,a.sz,a.col,alpha)
   }
   if(stage==='stars'&&t<1.54){for(let u of lake){let [x,y,ph]=u,energy=(1-t/1.54)*Math.exp(-((f.x-x)**2)/(w*w*.021))*(.52+.45*Math.sin(ph+now*6));if(energy>.08)line(x-2.4*energy,y,x+3.8*energy,y,f.col,1.3,energy*.62)}}
  }
 }
 function follow(x,y,ex,ey){if(!silent)ribbons.push({x,y,ex,ey,at:now})}
 function arch(r,k){let a=1-k,l=r.x>w*.5?-.23:.24;
  return [a*a*r.x+2*k*a*(r.x+w*l)+k*k*r.ex,a*a*r.y+2*k*a*(r.ey+h*.06)+k*k*r.ey]}
 function skyThread(){
  for(let j=ribbons.length-1;j>=0;j--){
   let r=ribbons[j],p=(now-r.at)/.71;if(p>1.26){ribbons.splice(j,1);continue}
   let a=arch(r,Math.min(1,p));
   if(p<=1)glow(a[0],a[1],14,'#f1e7d9',.91);
   for(let k=1;k<=26;k++){
    let t=p-.01*k;if(t>1||t<0)continue;let b=arch(r,t);
    line(...a,...b,'#e9e9fc',1.55-.047*k,.8*(1-k/27));if(k%4===0)glow(b[0]+2*Math.sin(k+now),b[1],4.4,'#e9e6f3',.48*(1-k/27));a=b
   }
  }
 }
 function draw(ms){
  requestAnimationFrame(draw);
  if(document.hidden||!w||ms-last<(silent?65:1000/58)-1)return;
  const delta=Math.min(.05,(ms-last)/1000);last=ms;now+=delta;
  c.clearRect(0,0,w,h);c.globalCompositeOperation='lighter';
  const time=silent?0:now;
  if(true){
   let edge=stage==='cover'?(w/h<1.1?.46:.59):stage==='music'?.8:stage==='wish'?.45:.5;
   for(const s of tiny){
    const x=s[0]*w,y=s[1]*h*edge;if((stage==='wish'||stage==='cover')&&w/h>=1.1&&s[0]>.49&&s[1]>.25)continue;
    const p=(Math.sin(time*s[3]+s[4])*.5+.5)**3;
    glow(x,y,s[2]*(.7+p*.5),s[3]>1.4?'#ece4da':'#c7dbed',.14+p*.72)
   }
   for(const s of drift){
    const x=(s[0]*w+time*s[3]*5+Math.sin(s[4]+time*.4)*24+w)%w,y=(s[1]*h+h*3-(time*s[3]*8)%(h*2))%h;
    if(stage==='cover'&&y>h*.392&&y<h*.71||stage==='wish'&&y>h*.38&&y<h*.725)continue;
    glow(x,y,s[2],'#d4dbed',(.11+.42*(.5+.5*Math.sin(time*s[3]+s[4]))) * (stage==='music'?.52:1))
   }
   if(stage==='cover'){
    for(let i=0;i<15;i++){let f=(time*.2+i/15)%1,p=i*2.4+time*1.4,r=f*Math.min(w,h)*.14;
     glow(flowerPos.x+Math.cos(p)*r*.54,flowerPos.y-r*1.18+Math.sin(p)*r*.34,4+i%6,'#e6e8ef',Math.sin(PI*f)*.85)}
    glow(flowerPos.x,flowerPos.y,Math.min(w,h)*.1,'#dbe0f3',.32+.12*Math.sin(time*2))
   }
   if(!silent&&['stars','walk','lights'].includes(stage)&&now>shootAt){shootAt=now+rand(4,8);shooting.push({x:rand(.23,.9)*w,y:rand(.015,.18)*h,age:0,dx:-Math.min(w,h)*.32})}
   for(let i=shooting.length-1;i>=0;i--){let a=shooting[i];a.age+=delta;let r=a.age/1.1;if(r>=1){shooting.splice(i,1);continue}let x=a.x+r*a.dx,y=a.y-r*a.dx*.42;
    for(let j=0;j<24;j++)line(x-j*a.dx*.014,y+j*a.dx*.014*.42,x-(j+1)*a.dx*.014,y+(j+1)*a.dx*.014*.42,'#d3def7',1.4-j*.04,(1-j/24)*Math.sin(r*PI)*.88);
    glow(x,y,7,'#f5f4e9',Math.sin(r*PI))
   }
   if(['walk','stars','run','oasis'].includes(stage)){
    for(const [x,y,ph,s,amp] of lake){
     let a=(.5+.5*Math.sin(ph+time*s))**5*amp,dy=.61*Math.sin(ph+time*1.5);if(a<.075)continue;
     line(x-2*a,y+dy,x+2.5*a,y+dy,'#b9d1f9',.75,.64*a);glow(x,y+dy,4.6*a,'#c8dcfa',.39*a)
    }
   }
   if(stage==='walk'||stage==='oasis')skyThread();
   if(stage==='lights'||stage==='stars'||stage==='wish')fireworks(delta)
  }
  for(let i=trail.length-1;i>=0;i--){const a=trail[i];a.t+=delta;if(a.t>a.life){trail.splice(i,1);continue}
   a.x+=a.vx*delta;a.y+=a.vy*delta;a.vy+=17*delta;a.vx*=Math.exp(-delta*.76);glow(a.x,a.y,a.sz,a.tint,1-a.t/a.life)}
 }
 requestAnimationFrame(draw);
 return {resize,scene,dust,fire,follow,flowerFire(x,y){explode(x,y,1.02,0,true)},flower(x,y){flowerPos={x,y}},get reduced(){return silent}}
})();


