// One foreground document, one audio engine, one output for all music and effects.
const Score=(()=>{
 const preference='pianpian-stars-muted-v3', channelName='pianpian-birthday-sound-v3';
 let ctx=null,master=null,limiter=null,clock=0,next=0,step=0,section='cover',foreground=!document.hidden;
 let chosen=false,enabled=false,channel=null,claimed=0,since=0;
 const sources=new Set(),voiceId=Math.random().toString(36).slice(2);
 const {ambient:melody,intervals:gap}=PP.music;
 const readPref=()=>{try{return localStorage.getItem(preference)==='1'}catch(_){return false}};
 function savePref(muted){try{localStorage.setItem(preference,muted?'1':'0')}catch(_){}}
 function publish(type){
  try{since=Math.max(Date.now(),since+1);claimed=since;channel?.postMessage({type,at:since,id:voiceId})}catch(_){}
 }
 function refresh(){window.dispatchEvent(new Event('gift-sound'))}
 function silencedElsewhere(){
  enabled=false;chosen=true;shutdown();refresh()
 }
 try{
  channel=new BroadcastChannel(channelName);
  channel.onmessage=({data:d})=>{
   if(!d||d.id===voiceId||!Number.isFinite(d.at))return;
   since=Math.max(d.at,since);
   if(d.at<claimed||d.at===claimed&&d.id<voiceId)return;
   if(d.type==='mute'||d.type==='play'&&enabled){
    claimed=d.at;silencedElsewhere()
   }
  }
 }catch(_){}
 window.addEventListener('storage',e=>{if(e.key===preference&&e.newValue==='1')silencedElsewhere()});
 function stopVoices(mode='all'){
  for(const s of [...sources]){
   if(mode!=='all'&&s.kind!==mode)continue;
   sources.delete(s);
   try{s.source.stop()}catch(_){}
   try{s.source.disconnect()}catch(_){}
  }
 }
 function shutdown(){
  clearInterval(clock);clock=0;next=0;
  if(!ctx)return;
  const old=ctx;
  try{master.gain.cancelScheduledValues(old.currentTime);master.gain.setValueAtTime(0,old.currentTime);master.disconnect()}catch(_){}
  stopVoices();ctx=master=limiter=null;
  try{old.close().catch(()=>{})}catch(_){}
 }
 function open(){
  if(!enabled||!foreground||document.hidden)return false;
  if(ctx){if(ctx.state!=='running')ctx.resume().catch(()=>{});return true}
  try{
   const Device=window.AudioContext||window.webkitAudioContext;
   ctx=new Device();
   limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-13;limiter.knee.value=9;limiter.ratio.value=5;
   master=ctx.createGain();master.gain.value=PP.music.master;limiter.connect(master);master.connect(ctx.destination);
   ctx.resume().catch(()=>{});next=ctx.currentTime+.82;clock=window.setInterval(tick,72);
   publish('play');return true
  }catch(_){shutdown();enabled=false;return false}
 }
 function set(on,manual=false){
  if(manual){chosen=true;savePref(!on)}
  enabled=!!on;
  if(!enabled){shutdown();if(manual)publish('mute')}
  else {foreground=!document.hidden;open()}
  return enabled
 }
 function start(){
  if(!chosen){chosen=true;set(!readPref())}
  else if(enabled)open();
  return enabled
 }
 function hide(){foreground=false;shutdown()}
 function show(){
  if(document.hidden||!document.hasFocus())return;
  foreground=true;
  if(enabled&&readPref()){silencedElsewhere();return}
  if(enabled&&!ctx){open();refresh()}
 }
 window.addEventListener('pagehide',hide);
 window.addEventListener('pageshow',show);
 window.addEventListener('blur',hide);
 window.addEventListener('focus',show);
 document.addEventListener('visibilitychange',()=>document.hidden?hide():show());
 document.addEventListener('freeze',hide);
 document.addEventListener('resume',show);
 function resumeOnGesture(){
  if(!enabled||document.hidden)return;
  if(!foreground||!ctx)show();
  if(ctx&&ctx.state!=='running')ctx.resume().catch(()=>{})
 }
 document.addEventListener('pointerdown',resumeOnGesture,{capture:true,passive:true});
 document.addEventListener('keydown',resumeOnGesture,true);
 const playable=()=>enabled&&foreground&&ctx&&!document.hidden;
 const hz=k=>440*2**((k-69)/12);
 function schedule(source,t,until,kind){
  const record={source,kind};sources.add(record);
  source.onended=()=>{sources.delete(record);try{source.disconnect()}catch(_){}};
  source.start(t);source.stop(until)
 }
 function sound(k,kind='bell',at=0,vol=.1,dur=1.62,pan=0,ambient=false){
  if(!playable())return;
  const t=ctx.currentTime+at,f=hz(k),p=ctx.createStereoPanner?ctx.createStereoPanner():ctx.createGain();
  if(p.pan)p.pan.value=pan;p.connect(limiter);
  const parts=ambient?[[1,.96],[2,.175],[3,.036]]:kind==='bell'?[[1,.94],[2,.244],[3.006,.051],[4.02,.029]]:[[1,.92],[2,.26],[3,.084],[4,.053]];
  const attack=ambient?.062:kind==='bell'?.009:.021;
  for(const [mult,strength] of parts){
   const osc=ctx.createOscillator(),env=ctx.createGain(),len=dur/Math.pow(mult,.38);
   osc.type='sine';osc.frequency.value=f*mult;
   env.gain.setValueAtTime(.00001,t);env.gain.linearRampToValueAtTime(vol*strength,t+attack);
   env.gain.exponentialRampToValueAtTime(vol*strength*.36,t+attack+Math.min(.235,len*.28));
   env.gain.exponentialRampToValueAtTime(.000015,t+len);
   osc.connect(env);env.connect(p);schedule(osc,t,t+len+.012,ambient?'ambient':'cue')
  }
 }
 function tick(){
  if(!playable()||section==='music'||next>ctx.currentTime+.09)return;
  const i=step++%melody.length,beat=section==='lights'?PP.music.finaleBeat:PP.music.ambientBeat,d=gap[i%gap.length]*beat;
  const when=Math.max(.004,next-ctx.currentTime);
  // This single voice finishes a note before starting the next one.
  if(melody[i])sound(melody[i],'key',when,.058,Math.max(.32,d-.035),0,true);
  next=ctx.currentTime+when+d
 }
 function space(seconds){
  if(!playable()||section==='music')return;
  next=Math.max(next,ctx.currentTime+seconds)
 }
 function scene(name){
  if(ctx){
   if(name==='music'||section==='music'||name==='cover')stopVoices();
   next=Math.max(next,ctx.currentTime+.8)
  }
  section=name
 }
 function arpeggio(notes,t=.13,volume=.105){
  if(!playable())return;
  space(notes.length*t+.78);
  notes.forEach((n,i)=>sound(n,'lute',t*i,volume*.86,1.5,(i/notes.length-.5)*.32))
 }
 function chime(n,soft=false){
  if(!playable())return;
  space(.65);sound(n,'bell',0,soft?.094:.146,1.42,.03)
 }
 function breeze(){
  if(!playable())return;
  space(.94);
  const frames=Math.round(ctx.sampleRate*.54),buffer=ctx.createBuffer(1,frames,ctx.sampleRate),arr=buffer.getChannelData(0);
  for(let i=0;i<frames;i++)arr[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/frames)**1.5;
  const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();
  src.buffer=buffer;f.type='lowpass';f.frequency.setValueAtTime(1650,ctx.currentTime);f.frequency.exponentialRampToValueAtTime(420,ctx.currentTime+.53);
  g.gain.value=.115;src.connect(f);f.connect(g);g.connect(limiter);schedule(src,ctx.currentTime,ctx.currentTime+.56,'cue')
 }
 // One plucked note and an occasional lower answer share the mute control.
 function duet(note,bass,slot,quiet,long,delay=0){
  if(!playable()||section!=='music')return;
  const level=quiet?.084:.137;
  sound(note,'bell',delay,level,long?2.27:1.32,(slot-2)*.11);
  if(bass)sound(bass,'lute',delay+.025,level*.485,long?2.11:1.02,-.2)
 }
 return {duet,breeze,scene,chime,arpeggio,set,start,get on(){return enabled}};
})();

