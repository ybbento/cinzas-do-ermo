"use strict";
/* Separate audio-only state: no gameplay RNG, no changes to the saved hunter.
   All loops and effects were composed/generated for Cinzas do Ermo. */
const AUDIO_KEY="cinzas-do-ermo-audio-v1",AUDIO_LEVELS=[0,20,40,60,80,100],AUDIO_DEFAULT={music:60,ambience:60,effects:80,enabled:true};
const AUDIO_BIOMES={
 forest:{amb:"amb-forest",filter:11500,rate:1,step:"earth",stepRate:1,stepFilter:6200},
 ruins:{amb:"amb-forest",filter:1500,rate:.83,step:"earth",stepRate:1.16,stepFilter:8200},
 mire:{amb:"amb-mire",filter:11000,rate:1,step:"wet",stepRate:.95,stepFilter:4200},
 frost:{amb:"amb-frost",filter:12000,rate:1,step:"wet",stepRate:1.23,stepFilter:7600},
 ash:{amb:"amb-forge",filter:2400,rate:.86,step:"earth",stepRate:.92,stepFilter:4900},
 crypt:{amb:"amb-crypt",filter:6800,rate:1,step:"earth",stepRate:1.13,stepFilter:9000},
 forge:{amb:"amb-forge",filter:12000,rate:1,step:"earth",stepRate:1.05,stepFilter:7200}
};
const SAMPLE_IDS=["step-earth-1","step-earth-2","step-earth-3","step-wet-1","step-wet-2","step-wet-3","creature-1","creature-2","creature-boss"];
let audioPreferences={...AUDIO_DEFAULT};
const ermoAudio={unlocked:false,master:null,musicGain:null,musicFilter:null,ambientGain:null,fxGain:null,buffers:new Map(),pending:new Map(),failed:new Map(),music:null,ambient:null,desired:null,token:0,lastTick:-Infinity,active:0,step:0,lastCry:-Infinity,cries:new Map(),preloaded:false};
function audioLevel(v,fallback){const n=Number(v);return v!==null&&v!==""&&Number.isFinite(n)?AUDIO_LEVELS.reduce((a,b)=>Math.abs(b-n)<Math.abs(a-n)?b:a):fallback}
function normalizeAudioPrefs(v={}){v=v&&typeof v==="object"?v:{};return {music:audioLevel(v.music,AUDIO_DEFAULT.music),ambience:audioLevel(v.ambience,AUDIO_DEFAULT.ambience),effects:audioLevel(v.effects,AUDIO_DEFAULT.effects),enabled:typeof v.enabled==="boolean"?v.enabled:true}}
function audioBiome(b){return AUDIO_BIOMES[b]||AUDIO_BIOMES.forest}
function syncAudioControls(){
 $("soundBtn").textContent=sound?"♫":"×";$("soundBtn").setAttribute("aria-label",sound?"Desativar som":"Ativar som");
 $("settingsSound").textContent=sound?"Som ligado":"Som desligado";
 for(const key of ["music","ambience","effects"])$("audio-"+key).value=String(audioPreferences[key]);
 $("game").dataset.audioEnabled=String(sound);
}
function storeAudioPreferences(){try{localStorage.setItem(AUDIO_KEY,JSON.stringify(audioPreferences))}catch{}}
function setErmoSound(enabled){sound=!!enabled;audioPreferences.enabled=sound;storeAudioPreferences();syncAudioControls();if(sound)unlockErmoAudio();audioSceneTick(performance.now(),true)}
function setAudioVolume(key,value){if(!["music","ambience","effects"].includes(key))return;audioPreferences[key]=audioLevel(value,audioPreferences[key]);storeAudioPreferences();syncAudioControls();audioSceneTick(performance.now(),true)}
function cycleAudioVolume(key){if(!["music","ambience","effects"].includes(key))return;setAudioVolume(key,AUDIO_LEVELS[(AUDIO_LEVELS.indexOf(audioPreferences[key])+1)%AUDIO_LEVELS.length])}
function initSoundscape(){
 try{audioPreferences=normalizeAudioPrefs(JSON.parse(localStorage.getItem(AUDIO_KEY)||"{}"))}catch{}
 sound=audioPreferences.enabled;syncAudioControls();$("game").dataset.audioState="locked";
 for(const key of ["music","ambience","effects"])$("audio-"+key).addEventListener("change",e=>setAudioVolume(key,e.target.value));
 for(const evt of ["pointerdown","keydown","touchend"])document.addEventListener(evt,unlockErmoAudio,{passive:true});
 document.addEventListener("visibilitychange",()=>audioSceneTick(performance.now(),true))
}
function ensureErmoAudio(){
 if(ermoAudio.master)return true;
 try{
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;
  audioCtx??=new AC();const g=()=>audioCtx.createGain(),filter=()=>{const f=audioCtx.createBiquadFilter();f.type="lowpass";return f};
  let a=ermoAudio;a.master=g();a.master.gain.value=0;a.musicGain=g();a.musicFilter=filter();a.ambientGain=g();a.fxGain=g();
  a.musicGain.connect(a.musicFilter);a.musicFilter.connect(a.master);a.ambientGain.connect(a.master);a.fxGain.connect(a.master);
  const compressor=audioCtx.createDynamicsCompressor();compressor.threshold.value=-16;compressor.ratio.value=3;a.master.connect(compressor);compressor.connect(audioCtx.destination);return true
 }catch{return false}
}
function ramp(param,value,seconds=.15){
 const t=audioCtx.currentTime;param.cancelScheduledValues(t);param.setTargetAtTime(value,t,Math.max(.01,seconds))
}
function audioAsset(id){return "assets/audio/"+id+".mp3"}
function loadErmoBuffer(id){
 const a=ermoAudio;if(a.buffers.has(id))return Promise.resolve(a.buffers.get(id));if(a.pending.has(id))return a.pending.get(id);
 if((a.failed.get(id)||-Infinity)>performance.now()||!audioCtx)return Promise.resolve(null);
 const p=fetch(audioAsset(id)).then(r=>{if(!r.ok)throw Error("audio "+r.status);return r.arrayBuffer()}).then(b=>audioCtx.decodeAudioData(b)).then(b=>{a.buffers.set(id,b);$("game").dataset.audioBuffers=String(a.buffers.size);return b}).catch(()=>{a.failed.set(id,performance.now()+15000);return null}).finally(()=>a.pending.delete(id));a.pending.set(id,p);return p
}
function unlockErmoAudio(){
 if(!sound||!ensureErmoAudio())return;
 const a=ermoAudio;
 const ready=()=>{if(audioCtx.state!=="running")return;a.unlocked=true;$("game").dataset.audioState="running";if(!a.preloaded){a.preloaded=true;for(const id of SAMPLE_IDS)loadErmoBuffer(id)}audioSceneTick(performance.now(),true)};
 if(audioCtx.state==="running"){if(!a.unlocked)ready();return}
 audioCtx.resume().then(ready).catch(()=>{$("game").dataset.audioState="locked"})
}
function audioLoop(buffer){const source=audioCtx.createBufferSource();source.buffer=buffer;source.loop=true;return source}
function startErmoMusic(){
 const a=ermoAudio;if(a.music||a.starting)return;a.starting=true;
 loadErmoBuffer("vigilia-das-cinzas").then(b=>{a.starting=false;if(!b||a.music)return;const s=audioLoop(b);s.connect(a.musicGain);s.start();a.music=s;$("game").dataset.music="ready"})
}
function switchAmbience(biome){
 const a=ermoAudio;if(a.desired===biome)return;a.desired=biome;const conf=audioBiome(biome),token=++a.token;
 loadErmoBuffer(conf.amb).then(b=>{
  if(token!==a.token)return;if(!b){a.desired=null;return}
  const source=audioLoop(b),gain=audioCtx.createGain(),f=audioCtx.createBiquadFilter(),old=a.ambient;
  f.type="lowpass";f.frequency.value=conf.filter;source.playbackRate.value=conf.rate;gain.gain.value=0;
  source.connect(f);f.connect(gain);gain.connect(a.ambientGain);source.start();ramp(gain.gain,1,.55);
  if(old){ramp(old.gain.gain,0,.28);old.source.onended=()=>{old.source.disconnect();old.gain.disconnect();old.filter.disconnect()};old.source.stop(audioCtx.currentTime+1.5)}
  a.ambient={source,gain,filter:f};$("game").dataset.ambience=biome
 })
}
function musicTension(r){
 if(!r?.player)return 0;let pressure=0;for(const e of r.enemies||[]){if(e.dead)continue;const d=Math.hypot(e.x-r.player.x,e.y-r.player.y);if(e.isBoss&&d<760)return 1;if(d<380)pressure+=1-d/380}return clamp(pressure/7,0,1)
}
function audioSceneTick(now=performance.now(),force=false){
 const a=ermoAudio;if(!a.unlocked||!a.master||!audioCtx)return;if(!force&&now-a.lastTick<240)return;a.lastTick=now;
 const active=mode==="playing",inRun=!!run&&!["title","menu"].includes(mode)&&!(mode==="controls"&&controlsReturn!=="paused"),t=active?musicTension(run):0;
 const audible=sound&&!document.hidden;ramp(a.master.gain,audible?.85:0,.08);
 if(!audible)return;
 ramp(a.musicGain.gain,(active?.51+.2*t:inRun?.24:.45)*audioPreferences.music/100);
 const weather=inRun?run.world?.weather:null,atmospheric=["storm","rain","blizzard","forgeheat","heatwave"].includes(weather);ramp(a.ambientGain.gain,(active?(atmospheric?.82:.66):inRun?.2:.25)*audioPreferences.ambience/100);
 ramp(a.fxGain.gain,.8*audioPreferences.effects/100);
 ramp(a.musicFilter.frequency,active?3900+7200*t:inRun?1700:3000,.4);
 $("game").dataset.audioTension=t.toFixed(2);
 if(audioPreferences.music>0)startErmoMusic();
 const biome=inRun?run.contract.biome:"forest";if(audioPreferences.ambience>0)switchAmbience(biome);if(a.ambient){const base=audioBiome(biome).filter;const damp=["mist","cryptfog","blizzard"].includes(weather)?.65:1;ramp(a.ambient.filter.frequency,base*damp,.45)}
}
function spatialAudio(x,y,p,range){const dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy);return {gain:Math.pow(clamp(1-d/range,0,1),1.4),pan:clamp(dx/(range*.6),-.86,.86)}}
function playErmoSample(id,opts={}){
 const a=ermoAudio;if(!sound||audioPreferences.effects===0||mode!=="playing"||document.hidden||!a.unlocked||audioCtx?.state!=="running")return false;
 const buffer=a.buffers.get(id);if(!buffer){loadErmoBuffer(id);return false}if(a.active>=12)return false;
 try{
  const s=audioCtx.createBufferSource(),g=audioCtx.createGain(),f=audioCtx.createBiquadFilter();s.buffer=buffer;s.playbackRate.value=opts.rate||1;g.gain.value=opts.gain??.45;f.type="lowpass";f.frequency.value=opts.filter||8000;s.connect(f);f.connect(g);
  let pan=null;if(audioCtx.createStereoPanner){pan=audioCtx.createStereoPanner();pan.pan.value=opts.pan||0;g.connect(pan);pan.connect(a.fxGain)}else g.connect(a.fxGain);
  a.active++;s.onended=()=>{a.active=Math.max(0,a.active-1);s.disconnect();f.disconnect();g.disconnect();pan?.disconnect()};s.start();return true
 }catch{return false}
}
function footstepTick(p,r,dt,oldX,oldY){
 if(!r||!p)return;const state=r.audioSteps??={distance:0,last:-Infinity,side:0};
 const moved=Math.hypot(p.x-oldX,p.y-oldY);if(moved<.1){state.distance=Math.min(state.distance,12);return}
 state.distance+=Math.min(moved,80);const dashing=p.dash>0,spacing=dashing?53:40,interval=dashing?.105:.16;
 if(state.distance<spacing||r.t-state.last<interval)return;state.distance%=spacing;state.last=r.t;state.side++;
 const profile=audioBiome(r.contract.biome),wet=["rain","storm","snow","blizzard"].includes(r.world?.weather);playErmoSample("step-"+(wet?"wet":profile.step)+"-"+(1+state.side%3),{rate:profile.stepRate*(dashing?1.17:1)*(state.side%2?.97:1.03),filter:profile.stepFilter,gain:dashing?.34:.25,pan:state.side%2?.09:-.09})
}
function cueCreature(e,reason="attack"){
 if(!run||!e||mode!=="playing"||!sound||!ermoAudio.unlocked)return;const a=ermoAudio,t=run.t,range=e.isBoss?980:630,s=spatialAudio(e.x,e.y,run.player,range);
 if(s.gain<.035)return;const family=creatureFamily(e.type),key=e.isBoss?"boss:"+e.id:family;
 if(!e.isBoss&&(t-a.lastCry<.42||t-(a.cries.get(key)??-Infinity)<3.8))return;
 if(e.isBoss&&reason==="attack"&&t-(a.cries.get(key)??-Infinity)<2.65)return;
 const def=e.isBoss?["creature-boss",.90,3400,.88]:family==="spirit"?["creature-2",1.16,820,.57]:family==="arthropod"?["creature-2",1.38,4200,.5]:family==="beast"?["creature-1",1.11,5100,.67]:family==="heavy"?["creature-1",.76,2400,.76]:["creature-1",.95,3700,.55];
 if(playErmoSample(def[0],{rate:def[1],filter:def[2],gain:def[3]*s.gain,pan:s.pan})){a.lastCry=t;a.cries.set(key,t)}
}
function resetErmoCues(){ermoAudio.lastCry=-Infinity;ermoAudio.cries.clear()}
