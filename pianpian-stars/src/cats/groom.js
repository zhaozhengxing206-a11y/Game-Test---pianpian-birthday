// Short tapered guard hairs grow from the skinned surfaces. Same transform as the roots.
// Coordinates and the random seed remain stable during motion and camera orbit.
function groom(T,geometry,label,scale=1){
 if(!['body','tail','head','earL','earR','fore','paw'].includes(label)||!scale)return;
 const a=geometry.attributes,idx=geometry.index.array,pos=a.position,uv=a.uv,nrm=a.normal,tag=a.modelType,paint=a.paint,ao=a.ambient;
 const out={position:[],normal:[],paint:[],modelType:[],uv:[],shut:[],ambient:[]};
 let seed=107+label.length;const rand=()=>{seed=Math.imul(1664525,seed)+1013904223|0;return(seed>>>0)/4294967296}
 const v=()=>new T.Vector3(),A=v(),B=v(),C=v(),AB=v(),AC=v(),D=v(),N=v(),P=v(),X=v(),Y=v(),Y1=v(),W=v(),dir=v(),Temp=v(),color=v();
 const head=label==='head',body=label==='body'||label==='fore',tail=label==='tail',ear=label.startsWith('ear');
 for(let q=0;q<idx.length;q+=3){
  let i=idx[q],j=idx[q+1],k=idx[q+2],type=tag.getX(i);
  if(type!==1&&type!==3&&type!==0)continue;
  A.fromBufferAttribute(pos,i);B.fromBufferAttribute(pos,j);C.fromBufferAttribute(pos,k);
  AB.subVectors(B,A);AC.subVectors(C,A);
  const area=D.crossVectors(AB,AC).length()*.5;
  const density=tail?6040:body?2710:head&&type===1?5810:ear?2490:3900;
  const count=Math.floor(area*density*scale+rand());
  if(!count)continue;
  if(type===1){
   const u=uv.getX(j)-uv.getX(i),r=uv.getX(k)-uv.getX(i),side=u*(uv.getY(k)-uv.getY(i))-r*(uv.getY(j)-uv.getY(i));
   dir.copy(AC).multiplyScalar(u).addScaledVector(AB,-r).normalize().multiplyScalar(Math.sign(side))
  }
  for(let z=0;z<count;z++){
   let u=rand(),t=rand();if(u+t>1){u=1-u;t=1-t}const r=1-u-t;
   P.copy(A).addScaledVector(AB,u).addScaledVector(AC,t);
   const x=P.x,y=P.y,h=P.z;
   if(head&&!type&&h>.164&&y<.244&&y>-.268&&Math.abs(x)<.44)continue;
   if(ear&&type===0&&uv.getY(i)>.50)continue;
   N.fromBufferAttribute(nrm,i).multiplyScalar(r).addScaledVector(X.fromBufferAttribute(nrm,j),u).addScaledVector(X.fromBufferAttribute(nrm,k),t).normalize();
   if(label==='earR'&&type===0)N.negate();
   let len=.025,down=0,drift=0,plume=0;
   if(type===1){
    D.copy(dir);len=.021;
    if(tail){
     const along=uv.getY(i)*r+uv.getY(j)*u+uv.getY(k)*t;
     const az=(uv.getX(i)*r+uv.getX(j)*u+uv.getX(k)*t)*2*Math.PI;
     plume=Math.min(1,Math.max(0,(along-.044)*3.2),Math.max(.14,(1-along)*8.2));
     drift=.11*Math.sin(8*az-11*along)+.079*Math.cos(5*az+19*along);
     down=.66+.31*Math.sin(6*az-17*along+.71)*Math.cos(9*along+az);
     len=.034+plume*(.021+.021*down)
    }
   }
   else if(label==='paw'){
    D.set(.31*x,.83,-.12);len=.014
   }else if(body){
    D.set(x*.38,y>.46?-.52:-1.,y>.38?-.97:y>.18?-.13:.21);len=y<.26?.013:.029
   }else if(head){
    D.set(x*1.26,(y+.056)*1.53,-.51);len=.024;
    if(y<-.065&&Math.abs(x)>.382){len=.038;D.set(Math.sign(x)*.8,.14,-.56)}
   }else D.set(x*.82,.4,-.36);
   D.addScaledVector(N,-D.dot(N)).normalize();
   if(D.lengthSq()<.3)continue;
   W.crossVectors(N,D).normalize();
   const roll=(rand()-.5)*2.88;
   Y1.copy(W).multiplyScalar(Math.cos(roll)).addScaledVector(N,Math.sin(roll));
   if(tail){
    D.addScaledVector(W,drift+(rand()-.5)*.32).addScaledVector(N,.105+plume*(.086+.093*down)+.221*rand());
   }else D.addScaledVector(W,(rand()-.5)*.32).addScaledVector(N,.099+.238*rand());
   // A few very long isolated hairs would shimmer in the phone silhouette.
   D.multiplyScalar(len*(tail&&scale<.5?.582+.51*rand():.61+.71*rand()));
   const sz=(.001+.00155*rand())*(tail?(scale<.5?2.07:1.27):1);
   P.addScaledVector(N,-.0018);Y.copy(P).add(D);
   color.fromBufferAttribute(paint,i).multiplyScalar(r).addScaledVector(X.fromBufferAttribute(paint,j),u).addScaledVector(X.fromBufferAttribute(paint,k),t);
   const oc=ao.getX(i)*r+ao.getX(j)*u+ao.getX(k)*t;
   const change=.967+.097*rand();
   for(let h=0;h<3;h++){
    if(h===2)Temp.copy(Y);else Temp.copy(P).addScaledVector(Y1,h===0?sz:-sz);
    const f=change*(h===2?(tail?1.068:1.035):1.);
    out.position.push(Temp.x,Temp.y,Temp.z);out.normal.push(N.x,N.y,N.z);
    out.paint.push(color.x*f,color.y*f,color.z*f);
    out.modelType.push(10+type);out.ambient.push(oc);out.uv.push(uv.getX(i),tail?uv.getY(i)*r+uv.getY(j)*u+uv.getY(k)*t:uv.getY(i));out.shut.push(0,0,0)
   }
  }
 }
 const obj=new T.BufferGeometry()
 for(let [name,arr] of Object.entries(out))obj.setAttribute(name,new T.Float32BufferAttribute(arr,a[name].itemSize))
 if(tail){
  // Each triangular hair is rooted at the first two vertices. A continuous
  // fade toward its point keeps individual tips soft at phone resolution.
  const fade=new Float32Array(obj.attributes.position.count);
  for(let j=2;j<fade.length;j+=3)fade[j]=1;
  obj.setAttribute('furEnd',new T.BufferAttribute(fade,1))
 }
 return obj
}



