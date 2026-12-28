"use strict";
/* v0.7.4 visual-only atmosphere and motion. No RNG from the game simulation,
   no additional hit entities, bounded ephemeral lists, preference not in save. */
const VISUAL_KEY="cinzas-do-ermo-visual-v1";
let visualPreference="auto";
const BIOME_VFX={
 forest:{light:"#d4b77a",fog:"#adc4a2",mote:"#e1d19c",ground:"#746d45",style:"motes"},
 ruins:{light:"#d7c69d",fog:"#a6bcc2",mote:"#acbec8",ground:"#6c7770",style:"dust"},
 mire:{light:"#c6ce8a",fog:"#9cab71",mote:"#d4e585",ground:"#819654",style:"rain"},
 frost:{light:"#b8dfef",fog:"#d0e9f4",mote:"#f0faff",ground:"#9fb7c6",style:"snow"},
 ash:{light:"#f2ac69",fog:"#bf8169",mote:"#ffb665",ground:"#945838",style:"embers"},
 crypt:{light:"#c9bded",fog:"#8999ba",mote:"#b5c8dc",ground:"#797c8e",style:"dust"},
 forge:{light:"#ed9c55",fog:"#c9916e",mote:"#ffc077",ground:"#9f6336",style:"embers"}
};
function visualDetail(){return !reduced&&(visualPreference==="detailed"||visualPreference==="auto"&&!touch&&!adaptiveLight)}
function setVisualPreference(value){if(!["auto","detailed","light"].includes(value))return;visualPreference=value;drawInvalid=true;try{localStorage.setItem(VISUAL_KEY,value)}catch{}$("visualPreference").value=value;$("game").dataset.visual=value}
function initImmersion(){try{const value=localStorage.getItem(VISUAL_KEY);if(["auto","detailed","light"].includes(value))visualPreference=value}catch{}setVisualPreference(visualPreference);$("visualPreference").addEventListener("change",e=>setVisualPreference(e.target.value))}
function visualHash(x){const z=Math.sin(x*127.1+311.7)*43758.5453123;return z-Math.floor(z)}
function smoothVisual(current,target,dt,rate){return current+(target-current)*(1-Math.exp(-dt*rate))}
function walkPhase(v){return (v%(Math.PI*2)+Math.PI*2)%(Math.PI*2)}
function heroVisualTick(p,r,dt,previousX,previousY){
 const dx=p.x-previousX,dy=p.y-previousY,d=Math.hypot(dx,dy),moving=d>.05;
 const v=p.visualMotion??={pace:0,phase:0,foot:0,stepAt:0,recoil:0};v.pace=smoothVisual(v.pace,moving?Math.min(1,d/(Math.max(.001,dt)*Math.max(1,p.speed))):0,dt,15);
 v.phase=walkPhase(v.phase+d*.145);v.recoil=Math.max(0,v.recoil-dt*4);v.stepAt-=dt;
 if(moving&&v.stepAt<=0&&!reduced){v.stepAt=p.dash>0?.052:.14;v.foot^=1;const marks=r.visualSteps??=[];const a=Math.atan2(dy,dx),side=v.foot?1:-1;marks.push({x:p.x-Math.cos(a)*9-Math.sin(a)*side*5,y:p.y-Math.sin(a)*9+Math.cos(a)*side*5,life:.46,max:.46,angle:a,side});if(marks.length>24)marks.shift()}
}
function rememberEnemyDeath(e,kind){if(!run)return;const list=run.visualDeaths??=[];list.push({fragmented:!!e.fragmented,type:e.type,x:e.x,y:e.y,r:e.r,isBoss:e.isBoss,stage:e.stage,phase:e.phase,angle:Math.atan2(e.y-run.player.y,e.x-run.player.x),color:DAMAGE_TYPES[kind]?.color||MONSTERS[e.type].color,life:e.isBoss?.9:.54,max:e.isBoss?.9:.54});if(list.length>38)list.shift()}
function updateVisuals(r,dt){for(const a of r.visualDeaths||[])a.life-=dt;for(const a of r.visualSteps||[])a.life-=dt;if(r.visualDeaths)r.visualDeaths=r.visualDeaths.filter(a=>a.life>0);if(r.visualSteps)r.visualSteps=r.visualSteps.filter(a=>a.life>0)}
function drawDeathRemnants(c,r){for(const d of r.visualDeaths||[]){const f=creatureFrames[d.type],p=1-d.life/d.max;if(!f){if(DUAL_HUNTS[d.type]){c.save();c.translate(d.x,d.y);c.globalAlpha=(1-p)*.85;c.rotate(reduced?0:p*.55);c.scale(1+p*.1,1-p*.7);drawDuelist(c,{...d,x:0,y:0,state:"walk"},r.t,d.angle);c.restore()}continue;}const dim=creatureDimensions(d,f.art),isSpirit=creatureFamily(d.type)==="spirit";c.save();c.translate(d.x,d.y);c.globalAlpha=(1-p)*.76;const s=reduced?0:p;
 if(isSpirit){c.translate(0,-s*d.r*.8);c.scale(1+s*.13,1+s*.15)}else{c.translate(0,dim.feet);c.rotate(Math.sin(d.angle)*s*.65);c.scale(1+s*.18,1-s*.65);c.translate(0,-dim.feet)}
 if(d.fragmented&&!reduced){const crop=Math.floor(f.art.width*.83);c.drawImage(f.art,0,0,crop,f.art.height,-dim.w/2,dim.top,dim.w*.83,dim.h)}else c.drawImage(f.art,-dim.w/2,dim.top,dim.w,dim.h);c.restore();if(!reduced&&visualDetail()){c.save();c.globalAlpha=(1-p)*.3;for(let i=0;i<4;i++){const a=visualHash(i+d.x)*6.283,spread=d.r*(.4+p*.95);circle(c,d.x+Math.cos(a)*spread,d.y+Math.sin(a)*spread*.45,1.4+p*.6,d.color)}c.restore()}}
}
function drawFootsteps(c,r,contract){if(reduced)return;const col=(BIOME_VFX[contract.biome]||BIOME_VFX.forest).ground;for(const a of r.visualSteps||[]){const p=1-a.life/a.max;c.save();c.translate(a.x,a.y);c.rotate(a.angle);c.globalAlpha=(1-p)*.26;ell(c,0,1,5.3+p*8,2.6+p*4,col);if(visualDetail())ell(c,-p*11,a.side*2,p*6+1.5,2+p*3,col);c.restore()}}
function enrichTerrainTile(c,biome,index,pal){
 // Baked microtexture once per cached tile, rather than a filter per frame.
 if(!c.getImageData)return;try{const im=c.getImageData(0,0,144,144),a=im.data;let state=(index+1)*73856093+(biome.length+1)*19349663;
  for(let y=0;y<144;y++)for(let x=0;x<144;x++){state^=state<<13;state^=state>>>17;state^=state<<5;const grain=((state>>>0)%101-50)*.13,patch=Math.sin(x*.073+y*.026+index)*2.4+Math.cos(y*.093-x*.041)*2.1,edge=Math.sin(x*.31+y*.29)*1.3,k=(y*144+x)*4,delta=grain+patch+edge;for(let j=0;j<3;j++)a[k+j]=clamp(a[k+j]+delta,0,255)}
  c.putImageData(im,0,0)
  if(["forest","mire","ash","frost"].includes(biome))for(let j=0;j<29;j++){const x=visualHash(j*7+index*33)*144,y=visualHash(j*13+index*51)*144,r=visualHash(j+index*17)*3+1;ell(c,x+1,y+1,r*1.6,r*.9,"#141b1435");ell(c,x,y,r,r*.55,biome==="frost"?"#d5e9eb44":biome==="ash"?"#bd805c33":"#a1b48623")}
 }catch{}
}
function drawLanternGround(c,r,contract){if(!r)return;const p=r.player,v=BIOME_VFX[contract.biome]||BIOME_VFX.forest,rad=contract.dungeon?184:155;
 const g=c.createRadialGradient(p.x,p.y,10,p.x,p.y,rad);g.addColorStop(0,v.light+"34");g.addColorStop(.48,v.light+"17");g.addColorStop(1,v.light+"00");c.save();c.fillStyle=g;c.fillRect(p.x-rad,p.y-rad,rad*2,rad*2);c.restore();
 // Sites have a restrained glimmer, still use the original interaction markers.
 if(visualDetail())for(const s of r.expedition?.sites||[]){if(s.done||!s.seen||Math.abs(s.x-p.x)>650||Math.abs(s.y-p.y)>500)continue;const rr=29+Math.sin(r.t*2+(s.x+s.y)*.01)*3,gl=c.createRadialGradient(s.x,s.y,2,s.x,s.y,rr);gl.addColorStop(0,v.light+"27");gl.addColorStop(1,v.light+"00");c.fillStyle=gl;c.fillRect(s.x-rr,s.y-rr,rr*2,rr*2)}
}
function drawBiomeWeather(c,contract,t,cam,w,h){
 if(reduced)return;const v=BIOME_VFX[contract.biome]||BIOME_VFX.forest,detail=visualDetail(),n=detail?48:19,style=v.style;
 c.save();for(let i=0;i<n;i++){const a=visualHash(i+71),b=visualHash(i*31+19),speed=8+a*24,drift=style==="rain"?-55:style==="embers"?28:style==="snow"?12:4;
  const x=((a*w*1.5+t*drift-cam.x*.12+Math.sin(t*.6+i)*9)%(w+30)+w+30)%(w+30)-15;
  const y=((b*h*1.5+t*(style==="embers"?-speed:style==="rain"?speed*5:style==="snow"?speed:4)-cam.y*.1)%(h+30)+h+30)%(h+30)-15;
  c.globalAlpha=(style==="rain"?.14:.17)+.18*Math.abs(Math.sin(i+t*.6));if(style==="rain"){line(c,x,y,x-7,y+17,v.mote,.7+visualHash(i)*.4)}else if(style==="embers"){line(c,x,y,x-3,y+8,v.mote,1.25);if(detail)circle(c,x,y,1.65,v.light)}else if(style==="snow"){circle(c,x,y,1.1+a*1.4,v.mote)}else{circle(c,x,y,1.1+a*.85,v.mote);if(detail&&i%7===0){c.globalAlpha*=.35;circle(c,x,y,5,v.mote)}}
 }c.restore()
}
function drawErmoAtmosphere(c,contract,t,cam,w,h,world=null){
 const v=BIOME_VFX[contract.biome]||BIOME_VFX.forest,rad=Math.hypot(w,h)*.65,g=c.createRadialGradient(w*.5,h*.5,Math.min(w,h)*.19,w*.5,h*.5,rad);
 g.addColorStop(0,"#00000000");g.addColorStop(.52,v.fog+"07");g.addColorStop(1,contract.dungeon?"#05080dd0":world?"rgba(7,19,13,"+(.26+world.dark*.34).toFixed(3)+")":"#07130dc4");c.save();c.fillStyle=g;c.fillRect(0,0,w,h);
 if(visualDetail()){for(let i=0;i<3;i++){const x=((t*(9+i*4)+i*w*.51-cam.x*.07)%(w+440)+w+440)%(w+440)-220,y=h*(.29+i*.29),rr=Math.min(350,w*.48);const mist=c.createRadialGradient(x,y,0,x,y,rr);mist.addColorStop(0,v.fog+"15");mist.addColorStop(1,v.fog+"00");c.fillStyle=mist;c.fillRect(x-rr,y-rr,rr*2,rr*2)}}
 c.restore();if(world)worldAtmosphere(c,contract,world,t,cam,w,h);else drawBiomeWeather(c,contract,t,cam,w,h)
}
function drawAttackAccents(c,e){
 if(!visualDetail()||!["slash","heavy","solar","rift","skillBurst","blast","rune","skillRing"].includes(e.kind))return;
 const q=clamp(e.t/e.life,0,1),col=DAMAGE_TYPES[e.type]?.color||"#ead5ac";if(q>=.85)return;c.save();c.translate(e.x,e.y);c.globalAlpha=(1-q)*.58;
 if(["slash","heavy","solar","rift","skillBurst"].includes(e.kind)){const a=e.angle||0,rr=e.r*(.48+.52*q),spread=e.kind==="slash"?1.3:1.55;for(let k=0;k<6;k++){const f=k/5,ang=a-spread+f*spread*2,rad=rr*(.94+visualHash(k+e.x)*.13);line(c,Math.cos(ang)*rad,Math.sin(ang)*rad,Math.cos(ang)*(rad+7+q*9),Math.sin(ang)*(rad+7+q*9),col,1.4)}}
 else{const rr=e.r*(.35+.65*q);for(let k=0;k<10;k++){const a=k*Math.PI*.2+q*.55;line(c,Math.cos(a)*rr,Math.sin(a)*rr,Math.cos(a)*(rr+7),Math.sin(a)*(rr+7),col,1.2)}}c.restore()
}
