const surfVS=`
attribute vec3 paint;
attribute float modelType;
attribute float ambient;
attribute vec3 shut;
#ifdef PLUME
 attribute float furEnd;
#endif
uniform float blink;
uniform float phase;
uniform float walk;
uniform float bob;
uniform float riseChest;
uniform float friendCat;
#ifdef LIVE_FORE
 uniform mat4 foreSkin[17];
#endif
#ifdef LIVE_TAIL
 uniform mat4 tailSkin[17];
 uniform float tailDepth;
#endif
varying vec2 tex;
varying vec3 base;
varying vec3 norm;
varying vec3 view;
varying vec3 local;
varying float kind;
varying float ao;
varying float guard;
#ifdef PLUME
 varying float tipFade;
#endif
void main(){
 vec3 p=position;
 p+=shut*blink;
 vec3 N=normal;
 guard=step(9.5,modelType);
#ifdef PLUME
 tipFade=furEnd;
#endif
#ifdef LIVE_TAIL
 // uv.y is the longitudinal coordinate of this tail ring. Adjacent segments
 // share their attachment points, including the vertices of the guard coat.
 float tpos=clamp(uv.y*16.,0.,15.99999);
 int jointId=int(floor(tpos));
 float r=tpos-float(jointId);
 mat4 skin=tailSkin[jointId]*(1.-r)+tailSkin[jointId+1]*r;
 p=(skin*vec4(p,1.)).xyz;N=mat3(skin)*N;
 // Compress just the lowermost coat at the sand, never the tail bones.
 if(p.y<.026)p.y=.026*exp((p.y-.026)/.026);
#endif
#ifdef LIVE_FORE
 // One continuous mesh. Proximal vertices blend the chest motion and the
 // first arm frames. Nothing on the flank or haunch follows the wrist.
 float sid=2.*friendCat-1.;
 float u=position.x*sid,dist=length(position.yz-vec2(.676,.238));
 float under=riseChest*(1.-smoothstep(.54,.7,position.y));
 float fw=smoothstep(.18+.093*under,.424+.087*under,u)*(1.-smoothstep(.168,.261,dist));
 float lpos=clamp((u-.213)*16./.682,0.,15.99999);
 int joint=int(floor(lpos));
 float fr=lpos-float(joint);
 mat4 arm=foreSkin[joint]*(1.-fr)+foreSkin[joint+1]*fr;
 float amount=riseChest*smoothstep(.34,.95,p.y);
 vec3 basePose=p+vec3(-.029*sid,.114,.018)*amount;
 basePose.y+=bob*smoothstep(.048,.436,p.y);
 vec3 forePose=(arm*vec4(p,1.)).xyz;
 p=mix(basePose,forePose,fw);
 // Lift the shoulder above the ribs, keeping the hollow of the armpit.
 float fold=under*smoothstep(.243,.38,u)*(1.-smoothstep(.376,.528,u))*(1.-smoothstep(.152,.245,dist));
 p.x-=.083*sid*fold;
 p.z-=.012*fold;
 N=normalize(mix(N,mat3(arm)*N,fw));
#else
 if(abs(modelType-10.*guard-3.)<.1){
   // Four-beat walk. The forepaw rolls at the wrist. The hock leads the hind paw.
   float side=sign(p.x),fore=step(0.,p.z);
   float cur=phase+step(0.,side)*3.141593+(1.-fore)*1.116;
   float swing=sin(cur),extend=-cos(cur);
   float limb=smoothstep(.005,mix(.044,.135,smoothstep(.21,.435,p.y)),abs(p.x))*smoothstep(.045,.223,abs(p.z));
   float weight=walk*limb*(1.-smoothstep(.332,.706,p.y));
   float grounded=1.-smoothstep(.048,.436,p.y);
   float lift=pow(max(0.,swing),1.54);
   // The centerline of the leg swings about the shoulder. Along the final
   // segment the wrist rolls the paw independently. Keep its cross-section.
   vec2 joint=vec2(.153,mix(-.536,.384,fore));
   float curl=lift*(.44+.277*fore)*(.955-.23*extend);
   float arc=-.451*extend+mix(.13,-.596,fore)*lift;
   float angle=mix(curl,arc,smoothstep(.117,.313,p.y));
   float sn=sin(angle),cs=cos(angle);
   mat2 turn=mat2(cs,sn,-sn,cs);
   vec2 delta=vec2(lift*(.118+.084*fore),extend*.226+lift*mix(-.016,.22,fore));
   vec2 posed=joint+delta+turn*(p.yz-joint);
   p.yz=mix(p.yz,posed,weight);
   N.yz=mix(N.yz,turn*N.yz,weight);
   p.x-=side*weight*(.005-.023*lift*fore);
   p.y+=bob*(1.-grounded);
   float liftUp=riseChest*smoothstep(.34,.95,p.y);
   p.y+=.114*liftUp;
   p.x-=.029*liftUp*(2.*friendCat-1.);
   p.z+=.018*liftUp;
 }
#endif
 vec4 p0=modelViewMatrix*vec4(p,1.);
 view=-p0.xyz; norm=normalMatrix*N; local=position;
 base=paint; tex=uv; kind=modelType-10.*guard; ao=ambient;
 gl_Position=projectionMatrix*p0;
#ifdef LIVE_TAIL
 // An equal view-depth bias across the whole tail keeps the front and back
 // of the coat in order, including at close crossings. The projected x/y
 // remain exactly the same. Never move the centerline or the skin.
 if(tailDepth>0.){
  vec4 behind=projectionMatrix*vec4(p0.xy,p0.z-tailDepth,1.);
  gl_Position.z=behind.z*gl_Position.w/behind.w;
 }
#endif
}`;
const surfFS=`
uniform vec2 gaze;
uniform float friendCat;
uniform float blink;
uniform float castShadow;
uniform float clay;
uniform sampler2D grain;
varying vec2 tex;
varying vec3 base;
varying vec3 norm;
varying vec3 view;
varying vec3 local;
varying float kind;
varying float ao;
varying float guard;
#ifdef PLUME
 varying float tipFade;
#endif
float sat(float a){return clamp(a,0.,1.);}
float ss(float a,float b,float f){return smoothstep(a,b,f);}
float oval(vec2 p,vec2 xy,vec2 wh,float soft){
 float d=length((p-xy)/wh),e=max(.027,fwidth(d));
 return 1.-smoothstep(1.-max(soft,e),1.+e,d);
}
vec3 crystal(){
 vec2 p=tex-gaze;
 p.y=mix(p.y,-.028,blink);
 float xside=sign(local.x);
 p.x+=xside*.005;
 float width=1.+.12*xside*gaze.x;
 vec2 q=(p/vec2(.111*width,.126));
 float f=length(q);
 float a=atan(q.y,q.x);
 vec3 honey=mix(vec3(.89,.467,.169),vec3(.616,.651,.265),friendCat);
 float lines=(sin(a*46.+f*3.)+sin(a*84.-f*5.)+sin(a*121.+f*7.))*.027;
 vec3 iris=mix(honey*1.1,vec3(.188,.075,.081),ss(-.85,.55,q.y))*(1.+lines);
 iris=mix(iris,vec3(.156,.065,.084),ss(.83,1.02,f));
 iris=mix(iris,vec3(.105,.043,.071),oval(q,vec2(-.018,.088),vec2(.568,.704),.014));
 float s=ss(-.088,.12,tex.y);
 vec3 eye=mix(vec3(1.,.934,.842),vec3(.797,.590,.518),s*s);
 eye=mix(eye,iris,oval(q,vec2(0.),vec2(1.),.019));
 eye=mix(eye,vec3(.721,.822,.956),.145*oval(q,vec2(.02,.47),vec2(.85,.405),.45));
 eye+=.12*vec3(.84,.55,.30)*oval(q,vec2(.15,-.65),vec2(.61,.178),.7);
 float u=clamp((abs(local.x)-.093)/.303,.0,1.);
 float ceiling=-.033+.060*u-.019*u*u+.148*pow(max(0.,sin(u*3.14159)),.634)+.003*sin(u*3.14159);
 float penumbra=1.-smoothstep(.0,.066,ceiling-(tex.y+.022));
 eye*=.972+.036*ss(-.124,-.042,tex.y)-.05*ss(.079,.145,tex.y)-.205*penumbra;
 eye=mix(eye,vec3(1.,.938,.815),oval(q,vec2(-.353,.392),vec2(.171,.154),.08));
 eye+=vec3(.16,.096,.04)*oval(q,vec2(-.353,.392),vec2(.303,.275),.8);
 eye=mix(eye,vec3(1.,.959,.854),.89*oval(q,vec2(-.053,.611),vec2(.064,.06),.1));
 eye=mix(eye,vec3(1.,.798,.535),.51*oval(q,vec2(.524,-.535),vec2(.087,.069),.2));
 return eye;
}
void main(){
 if(castShadow>.5){gl_FragColor=vec4(1.);return;}
 vec3 N=normalize(norm)*(gl_FrontFacing?1.:-1.);
 vec3 V=normalize(view);
 if(guard>.5)N=normalize(norm);
 float facing=sat(dot(N,V)),edge=(1.-facing)*(1.-.27*guard);
 if(guard>.5&&dot(N,V)<-.18)discard;
 vec3 L=normalize(vec3(-.44,.77,.54));
 vec3 bounce=normalize(vec3(.48,-.66,.33));
 vec3 back=normalize(vec3(-.72,.54,-.42));
 float main=ss(-.52,.9,dot(N,L)),skylight=ss(-1.,.8,N.y);
 float rim=pow(edge,2.1),key=max(0.,dot(N,back));
 float filling=ss(-.18,.98,dot(N,bounce));
 float metal=1.-step(.3,abs(kind-6.));
 float gems=1.-step(.3,abs(kind-2.)),matte=step(.1,abs(kind-4.));
 float fur=kind<1.5||abs(kind-3.)<.12?1.:0.;
 vec3 color=mix(base,vec3(.806,.804,.812),clay);
 vec3 ambientCol=mix(vec3(.594,.496,.544),vec3(.704,.656,.724),skylight);
 vec3 light=ambientCol+vec3(.337,.303,.224)*main+vec3(.152,.13,.071)*filling;
 float cavities=mix(1.,ao,kind>3.5?.51:.703);
 vec3 shade=vec3(cavities,pow(cavities,1.16),pow(cavities,1.12));
 float shine=pow(sat(dot(N,normalize(L+V))),mix(19.,64.,metal));
 vec3 result=color*light*shade;
 result+=vec3(.18,.136,.135)*matte*(.42+.58*main)*(.07+gems*.81+metal*2.12)*shine;
 result+=vec3(1.,.87,.73)*((.36-.26*step(0.,local.y)*step(.5,local.z+.5)*step(local.y,.224))*gems+.33*metal)*pow(sat(dot(N,normalize(V+vec3(-.31,.63,.35)))),144.);
 result+=vec3(.185,.096,.035)*metal*(.32+.68*skylight);
 result+=vec3(.84,.48,.20)*pow(key,3.)*(.244+.72*edge)*matte*shade*(1.-.58*guard);
 result+=vec3(.81,.83,1.)*pow(edge,3.5)*(.03+.107*skylight)*matte*shade;
 float Nl=dot(N,L);
 if(fur>.5){
   vec2 tc=tex*vec2(6.,1.7)+sin(tex.y*13.9+tex.x*4.15)*vec2(.036,0.);
   if(abs(kind-3.)<.1)tc=tex*vec2(1.57,.37)+.026*sin(tex.y*4.);
   
   if(abs(kind-1.)<.1)tc=tex*vec2(2.13,.39)+vec2(cos(tex.y*10.+tex.x*4.)*.008,0.);
#ifdef LIVE_TAIL
   float strand=tex.x+.006*sin(10.*tex.y+tex.x*25.1327)+.004*cos(16.*tex.y-tex.x*18.8496);
   tc=vec2(1.46*strand,.191*tex.y);
#endif
   if(kind<.1&&abs(local.x)>.22&&local.z>0.){
     tc=vec2((local.y-.047*sin(abs(local.x)*8.+local.y*.9))*2.17,local.x*.39);
   }
   float fiber=texture2D(grain,tc).r-.5;
   float grains=texture2D(grain,tc*vec2(1.5,.84)).g-.5;
   if(abs(kind-3.)<.1){
     float angle=atan(abs(local.x)-.206,local.z-(local.z>0.?.389:-.528));
     vec2 cuff=vec2(angle*.15915494+.005*sin(local.y*8.+angle*2.),local.y*.342);
     float band=ss(.11,.31,abs(local.z))*(1.-ss(.272,.59,local.y));
     fiber=mix(fiber,texture2D(grain,cuff).r-.5,band);
     grains=mix(grains,texture2D(grain,cuff*vec2(2.,1.)).g-.5,band);
   }
#ifdef LIVE_TAIL
   float wisp=texture2D(grain,tc*vec2(.36,.81)+.38).r-.5;
   fiber=.84*fiber+.38*wisp;
   result+=base*shade*rim*.05;
#endif
   result+=(fiber*.129+grains*.047)*(.73+rim*.55)*shade*(1.-clay);
   if(guard>.5)result=mix(result,base*light*shade,.61);
   // Soft, indirect warmth from the near sandstone. No emissive fur.
   result+=vec3(.055,.031,.014)*(.36+.64*filling)*shade*(1.-skylight);
   result+=vec3(1.,.815,.674)*rim*.123*(.53+.69*skylight)*shade;
 }
 // A tiny W at the seam of the whisker pads. Use the original coat
 // coordinates so the line stays on the skin at grazing camera angles.
 if(kind<.1&&local.z>.28&&local.y<-.078&&local.y>-.34&&abs(local.x)<.205){
   vec2 p=vec2(abs(local.x),local.y);
   float x=p.x,t=clamp(x/.122,0.,1.);
   float y=-.174+.009*t-.142*t*(1.-t);
   float slope=(.009-.142*(1.-2.*t))/.122;
   float lip=length(vec2(max(0.,x-.122),(p.y-y)*inversesqrt(1.+slope*slope)));
   float groove=length(p-vec2(0.,clamp(p.y,-.175,-.134)));
   float fw=clamp(fwidth(p.y)*.58+fwidth(p.x)*.17,.00062,.018);
   float weight=.0076-.0042*smoothstep(.55,1.0,t);
   float dark=min(lip-weight,groove-.0052);
   vec3 lineColor=mix(vec3(.315,.145,.149),vec3(.353),clay);
   result=mix(result,lineColor,.20*(1.-smoothstep(.003,.015+fw,lip)));
   result=mix(result,lineColor,1.-smoothstep(-fw,fw,dark));
   float dotRadius=min(length(p-vec2(.117,-.118)),min(length(p-vec2(.145,-.129)),length(p-vec2(.104,-.144))));
   result=mix(result,vec3(.608,.328,.263),.47*(1.-smoothstep(.002,.006+fw,dotRadius))*(1.-clay));
 }
 if(kind>6.5){
  result+=(texture2D(grain,tex*vec2(2.6,3.4)).g-.5)*.159;
  result+=.026*sin(tex.y*387.+tex.x*487.);
  result+=rim*vec3(.104,.12,.125);
 }
 result-=max(result-.89,vec3(0.))*.48; if(clay>.5){
   if(abs(kind-4.)<.1)result*=.53;
   if(abs(kind-2.)<.1&&abs(local.x)<.08&&local.y<0.&&local.z>.46)result*=.77;
 }
 if(abs(kind-5.)<.1){
  if(blink>.961)discard;
  result=crystal();if(clay>.5)result=vec3(dot(result,vec3(.24,.58,.18))*.717+.171);
 }
#ifdef PLUME
 gl_FragColor=vec4(result,.94*(1.-smoothstep(.19,1.,tipFade)));
#else
 gl_FragColor=vec4(result,1.);
#endif
}`;
function fibers(T){
 const width=256,data=new Uint8Array(4*width*width);
 let t=197,rand=()=>{t=(1664525*t+1013904223)>>>0;return t/4294967296};
 for(let i=0;i<width*width;i++){
  data[i*4]=rand()*255;data[i*4+1]=rand()*255;data[i*4+2]=128;data[i*4+3]=255;
 }
 const t0=new T.DataTexture(data,width,width,T.RGBAFormat);t0.wrapS=t0.wrapT=T.RepeatWrapping;
 t0.magFilter=T.LinearFilter;t0.minFilter=T.LinearMipMapLinearFilter;t0.generateMipmaps=true;t0.needsUpdate=true;
 return t0
}




