// Layer behind the models. This texture is the empty game landscape.
function landscape(T,scene,image) {
 const map=new T.Texture(image);map.needsUpdate=true;
 const uniforms={desert:{value:map},room:{value:0},screen:{value:new T.Vector2()},iris:{value:1},shift:{value:0}};
 const mat=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms,vertexShader:`
 varying vec2 at;
 void main(){at=uv;gl_Position=vec4(2.*position.xy, .999, 1.);}
 `,fragmentShader:`
 uniform sampler2D desert;
 uniform float room;
 uniform float shift;
 uniform float iris;
 uniform vec2 screen;
 varying vec2 at;
 float speckle(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
 }
 vec3 focus(vec2 p,vec2 d,float softness){
  vec2 a=vec2(d.x,0.),b=vec2(0.,d.y); 
  float bias=softness*2.7;
  vec3 c=texture2D(desert,p,bias).rgb*4.;
  c+=(texture2D(desert,p+a,bias).rgb+texture2D(desert,p-a,bias).rgb+texture2D(desert,p+b,bias).rgb+texture2D(desert,p-b,bias).rgb)*2.;
  c+=texture2D(desert,p+a+b,bias).rgb+texture2D(desert,p-a+b,bias).rgb+texture2D(desert,p+a-b,bias).rgb+texture2D(desert,p-a-b,bias).rgb;
  return c/16.;
 }
 void main(){
  float grain=speckle(gl_FragCoord.xy)-.5;
  float aspect=screen.x/screen.y;
  vec3 col;
  if(room>1.5){
   // The fitted background in portrait has the same bottom anchor as the game.
   float w=max(aspect,min(aspect*1.04,941./1672.));
   vec2 uv=vec2(.5+(at.x-.5)*aspect/w,at.y*941./(w*1672.));
   col=texture2D(desert,uv).rgb;
   col=mix(col,vec3(.061,.146,.328),smoothstep(.82,.999,uv.y));
   col*=.91+.09*smoothstep(.0,.15,at.y);
   col+=.01*grain;
  }else if(room>.5){
   vec3 low=vec3(.687,.677,.733),hi=vec3(.287,.303,.415);
   col=mix(low,hi,smoothstep(.06,1.22,at.y));
   col+=vec3(.106,.08,.08)*exp(-3.8*dot(at-.45,at-.45))+.011*grain;
  }else{
   float port=1.-smoothstep(.61,1.48,aspect);
   vec2 p=vec2(.5+(at.x-.5)*mix(.91,.69,port)-.028+shift*.008,
      mix(at.y*.524+.001,at.y*.765+.003,port));
   float far=smoothstep(.185,.441,p.y);
   float strength=mix(.085,.809,far);
   col=focus(p,strength*vec2(.0095,.0049),strength);
   // Keep the cooler lavender shade on the near dune next to the peach ridges.
   col=mix(col,vec3(.333,.382,.632),(.153+.13*far)*iris);
   col+=vec3(.026,.022,.019)*smoothstep(.31,.56,p.y);
   float dune=1.-smoothstep(.133,.405,p.y);
   col+=grain*mix(.009,.049,dune);
   col+=.012*dune*(speckle(floor(p*vec2(1206.,628.)))-.5);
   col*=1.-.135*dot(at-.5,at-.5);
  }
  gl_FragColor=vec4(col,1.);
 }`});
 const screen=new T.Mesh(new T.PlaneGeometry(1,1),mat);screen.renderOrder=-1000;screen.frustumCulled=false;scene.add(screen);
 return uniforms
}

// A low-angle directional projection of both animated silhouettes onto the sand.
// The near-field contact darkening is separately bound to each footfall.
function sunset(T,renderer,scene,cast){
 const edge=384,r=4;
 const target=new T.WebGLRenderTarget(edge,edge,{generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter,magFilter:T.LinearFilter});
 const sun=new T.OrthographicCamera(-r,r,r,-r,.01,40);sun.layers.set(1);
 sun.position.set(-7.4,10,-4.85);sun.lookAt(0,0,0);sun.updateMatrixWorld(true);
 const matrix=new T.Matrix4().multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse);
 const uniforms={pmap:{value:target.texture},cameraLight:{value:matrix},strength:{value:.294}};
 const floor=new T.Mesh(new T.PlaneGeometry(18,18,1,1),
   new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,vertexShader:`
    varying vec2 uvFloor;
    uniform mat4 cameraLight;
    void main(){
      vec4 p = modelMatrix * vec4(position,1.);
      uvFloor = (cameraLight*p).xy*.5+.5;
      gl_Position = projectionMatrix * viewMatrix * p;
    }`,
    fragmentShader:`
    uniform sampler2D pmap;
    uniform float strength;
    varying vec2 uvFloor;
    void main(){
      vec2 uv=uvFloor;
      if(max(abs(uv.x-.5),abs(uv.y-.5))>=.492)discard;
      vec2 d=vec2( .00812,0.);
      float bias=1.79;
      float m=texture2D(pmap,uv,bias+1.5).r*2.;
      m+=texture2D(pmap,uv+d,bias).r+texture2D(pmap,uv-d,bias).r+texture2D(pmap,uv+d.yx,bias).r+texture2D(pmap,uv-d.yx,bias).r;
      m+=texture2D(pmap,uv+d+d.yx,bias).r+texture2D(pmap,uv-d+d.yx,bias).r+texture2D(pmap,uv+d-d.yx,bias).r+texture2D(pmap,uv-d-d.yx,bias).r;
      gl_FragColor=vec4(.137,.109,.253,.10*m*strength);
    }`}));
 floor.rotation.x=-Math.PI/2;floor.renderOrder=-25;floor.position.y=-.003;
 scene.add(floor);
 return {floor,uniforms,project(){
  cast.value=1;
  renderer.setRenderTarget(target);renderer.render(scene,sun);
  renderer.setRenderTarget(null);
  cast.value=0;
 }}
}
// Only the scale check uses the distant game camera and its floating star marker.
function starMarker(T,scene,disc){
 const g=new T.Group();scene.add(g);
 const shape=new T.Shape(),v=[];
 for(let i=0;i<10;i++){const t=i*Math.PI/5,r=i%2?.146:.255;v.push([Math.sin(t)*r,Math.cos(t)*r])}
 const pt=(j,t)=>{const a=v[(j+10)%10],b=v[(j+11)%10];return [a[0]*(1-t)+b[0]*t,a[1]*(1-t)+b[1]*t]};
 shape.moveTo(...pt(-1,.76));
 for(let j=0;j<10;j++){shape.quadraticCurveTo(...v[j],...pt(j,.24));shape.lineTo(...pt(j,.76))}
 shape.closePath();
 const mesh=new T.ExtrudeGeometry(shape,{depth:.05,bevelThickness:.047,bevelSize:.023,bevelSegments:4,curveSegments:5});mesh.translate(0,0,-.025);
 const core=put(g,new T.Mesh(mesh,new T.MeshStandardMaterial({color:0xffefce,roughness:.83,emissive:0x685546})));
 const feature=(arr,r)=>{
  let p=new T.CatmullRomCurve3(arr.map(([x,y])=>new T.Vector3(x,y,.074)),false,'catmullrom');
  put(g,new T.Mesh(new T.TubeGeometry(p,10,r,6,false),new T.MeshBasicMaterial({color:0x78545c})))
 };
 for(let sign of [-1,1])feature([[sign*.042,.014],[sign*.064,-.003],[sign*.087,.014]],.010);
 feature([[-.022,-.039],[0,-.05],[.022,-.039]],.006);
 const light=new T.HemisphereLight(0xfff7ef,0xd49794,2.19);scene.add(light);
 put(scene,new T.DirectionalLight(0xfff8ed,1.76),-.45,1,.5);
 const halo=put(g,new T.Sprite(new T.SpriteMaterial({map:disc,color:0xffe7d9,blending:T.AdditiveBlending,opacity:.38,depthWrite:false})));
 halo.scale.setScalar(1.106);
 const pool=new T.Mesh(new T.PlaneGeometry(.835,.5),new T.MeshBasicMaterial({transparent:true,map:disc,color:0x37244e,opacity:.22,depthWrite:false}));pool.rotation.x=-Math.PI/2;scene.add(pool);
 return {update(game,point,t){
   pool.visible=g.visible=!!game;
   if(!game)return;
   const both=!!point.meet;
   g.position.set(point.x,(both?1.94+.34*Math.abs(Math.sin(point.spin)):.55)+.062*Math.sin(t*(both?1.677:2.8)),point.z);
   g.scale.setScalar(both?.716:1);
   g.rotation.set(-.34,.25*Math.cos(t*1.86),.138*Math.sin(t*2.12));
   pool.visible=!both;pool.position.set(point.x,.002,point.z);
   halo.material.opacity=.44+.093*Math.sin(t*3.1)
 }}
}

