"use strict";
/* v1.1 — Reconstruction of the Ermo. Render-only: no collision, reward,
   spawn or profile changes. Assets are decoded once; no per-frame readback. */
const ARENA_MATERIALS=["forest","ruins","mire","frost","ash","crypt","forge","trail"];
const ARENA_FOLIAGE=["fern","grass","bramble","mushrooms","branches","rubble","reeds","lilies","frostgrass","icechips","dryweed","slag"];
const ARENA_PLANTS={
 forest:["fern","grass","bramble","mushrooms","branches","grass","fern"],
 ruins:["rubble","grass","branches","bramble","rubble"],
 mire:["reeds","lilies","fern","mushrooms","reeds","grass"],
 frost:["frostgrass","icechips","frostgrass","rubble"],
 ash:["dryweed","slag","slag","branches"],
 crypt:[],forge:[]
};
const arenaTextures=new Map(),arenaPatterns=new Map(),arenaFoliage=new Map();
let arenaShadowStamp=null,arenaGlowStamp=null,arenaFogStamp=null,arenaLightCanvas=null;
function arenaCanvas(w,h){const a=document.createElement("canvas");a.width=w;a.height=h;return a}
function mirroredMaterial(im,index,size=256){
 const cols=4,rows=2,col=index%cols,row=Math.floor(index/cols),sw=im.naturalWidth/cols,sh=im.naturalHeight/rows;
 const inset=.021,src=[(col+inset)*sw,(row+inset)*sh,sw*(1-2*inset),sh*(1-2*inset)];
 const ca=arenaCanvas(size*2,size*2),g=ca.getContext("2d");if(!g?.drawImage)return null;
 g.imageSmoothingQuality="high";
 // Mirrors meet at the same image edge, eliminating hard tiled seams.
 for(let y=0;y<2;y++)for(let x=0;x<2;x++){
  g.save();g.translate(x?2*size:0,y?2*size:0);g.scale(x?-1:1,y?-1:1);
  g.drawImage(im,...src,0,0,size,size);g.restore()
 }
 return ca;
}
function loadArenaArt(){
 if(typeof Image!=="function")return;
 const image=new Image();image.onload=()=>{
  try{for(let i=0;i<ARENA_MATERIALS.length;i++){const tile=mirroredMaterial(image,i);if(tile)arenaTextures.set(ARENA_MATERIALS[i],tile)}
   $("game").dataset.terrainArt=String(arenaTextures.size);arenaPatterns.clear()
  }catch{$("game").dataset.terrainArt="fallback"}
 };
 image.onerror=()=>{$("game").dataset.terrainArt="fallback"};
 image.onerror=()=>{image.onerror=()=>$("game").dataset.terrainArt="fallback";image.src="assets/v11/terrain.webp"};image.src="assets/v20/terrain.webp";
 readAtlas("assets/v11/foliage.webp",4,3,192,frames=>{
  for(let i=0;i<ARENA_FOLIAGE.length;i++)if(frames[i])arenaFoliage.set(ARENA_FOLIAGE[i],frames[i]);
  $("game").dataset.foliageArt=String(arenaFoliage.size)
 });
}
function materialPattern(c,id){
 if(!arenaTextures.has(id)||typeof c.createPattern!=="function")return null;
 // Main render context is stable; patterns follow the world transform.
 if(!arenaPatterns.has(id)){const p=c.createPattern(arenaTextures.get(id),"repeat");if(p)arenaPatterns.set(id,p)}
 return arenaPatterns.get(id)||null;
}
function trailY(x){return Math.sin(x/385)*98+Math.sin(x/120)*14+135}
function arenaBounds(cam,pad=0){return {left:cam.x-W/(2*zoom)-pad,right:cam.x+W/(2*zoom)+pad,top:cam.y-H/(2*zoom)-pad,bottom:cam.y+H/(2*zoom)+pad}}
function insideArenaView(v,x,y,pad=0){return x>=v.left-pad&&x<=v.right+pad&&y>=v.top-pad&&y<=v.bottom+pad}
function drawSurfaceMaterial(c,cam,contract,seed){
 const p=materialPattern(c,contract.biome);if(!p)return false;
 const v=arenaBounds(cam,60),w=v.right-v.left,h=v.bottom-v.top,b=contract.biome;
 c.save();c.fillStyle=p;c.fillRect(v.left,v.top,w,h);
 // Tinted material, subtly darken rather than repaint all terrain with flat colour.
 c.fillStyle=contract.palette.ground;c.globalAlpha=b==="frost"?.10:.15;c.fillRect(v.left,v.top,w,h);c.globalAlpha=1;
 // Very slow low-frequency patches break up the mirrored repeat without seams.
 if(visualDetail()){const cell=360;for(let i=Math.floor(v.left/cell)-1;i<=Math.ceil(v.right/cell);i++)for(let j=Math.floor(v.top/cell)-1;j<=Math.ceil(v.bottom/cell);j++){
  const n=hash(i,j,seed+534);if(n>.72)continue;const x=(i+.22+hash(i,j,seed+535)*.55)*cell,y=(j+.18+hash(i,j,seed+536)*.65)*cell,r=cell*(.37+n*.22);
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,n<.32?"#0917112b":contract.palette.accent+"20");g.addColorStop(1,"#00000000");c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
 }}
 // Preserve the exact route used by the placement/collision rules.
 const road=materialPattern(c,"trail");c.lineJoin=c.lineCap="round";c.beginPath();
 for(let x=v.left-120,i=0;x<=v.right+120;x+=21,i++)i?c.lineTo(x,trailY(x)):c.moveTo(x,trailY(x));
 c.strokeStyle="#11170f49";c.lineWidth=79;c.stroke();
 c.strokeStyle=road||contract.palette.path;
 for(const [width,alpha] of [[72,.18],[61,.31],[48,b==="frost"?.36:b==="ruins"?.42:.63]]){c.lineWidth=width;c.globalAlpha=alpha;c.stroke()}
 c.restore();return true
}
function drawDungeonMaterial(c,x,y,size,b,tone){
 const p=materialPattern(c,b);if(!p)return false;
 c.save();c.fillStyle=p;c.fillRect(x,y,size+1,size+1);c.globalAlpha=.18;c.fillStyle=tone;c.fillRect(x,y,size+1,size+1);c.restore();return true
}
function drawDungeonBevel(c,x,y,size,dx,dy,accent){
 // Boundary geometry follows the original floor set. Nothing changes collision.
 const width=dx?12:15,ex=dx>0?x+size-width:x,ey=dy>0?y+size-width:y;
 c.save();c.fillStyle="#091011d9";
 if(dx)c.fillRect(ex, y,width,size);else c.fillRect(x,ey,size,width);
 c.fillStyle="#080c1090";
 if(dx)c.fillRect(ex+(dx>0?4:0),y,8,size);else c.fillRect(x,ey+(dy>0?5:0),size,10);
 c.strokeStyle=accent+"55";c.lineWidth=1.7;c.beginPath();
 if(dx){const xx=dx>0?ex+1:ex+width-1;c.moveTo(xx,y);c.lineTo(xx,y+size)}else{const yy=dy>0?ey+1:ey+width-1;c.moveTo(x,yy);c.lineTo(x+size,yy)}c.stroke();c.restore()
}
function foliagePlan(b,i,j,seed){
 const pool=ARENA_PLANTS[b];if(!pool?.length)return null;
 const h=hash(i,j,seed+714),s=80;
 // Static deterministic non-colliding dressing. Placement never consumes RNG.
 if(h>(b==="forest"||b==="mire"?.59:b==="ruins"?.36:.43))return null;
 const x=i*s+hash(i,j,seed+715)*s,y=j*s+hash(i,j,seed+716)*s;
 if(Math.abs(y-trailY(x))<42||Math.hypot(x,y)<32)return null;
 const id=pool[Math.floor(hash(i,j,seed+717)*pool.length)],scale=.72+hash(i,j,seed+718)*.66;
 return {id,x,y,scale,flip:h>.27,phase:hash(i,j,seed+719)*6.283}
}
function drawArenaUnderstory(c,cam,contract,seed,t){
 if(contract.dungeon||!arenaFoliage.size)return;
 const v=arenaBounds(cam,80),detail=visualDetail(),cell=80,lim=detail?180:88;
 let n=0;c.save();c.globalAlpha=.86;
 for(let i=Math.floor(v.left/cell);i<=Math.ceil(v.right/cell)&&n<lim;i++)for(let j=Math.floor(v.top/cell);j<=Math.ceil(v.bottom/cell)&&n<lim;j++){
  const d=foliagePlan(contract.biome,i,j,seed);if(!d||run?.frontier?.inside&&inCave(run,d)||(!detail&&hash(i,j,seed+720)>.65))continue;
  const im=arenaFoliage.get(d.id);if(!im)continue;n++;
  const high=["fern","grass","reeds","frostgrass","dryweed"].includes(d.id),h=(high?28:18)*d.scale,w=Math.min(55,h*im.width/im.height);
  c.save();c.translate(d.x,d.y);if(d.flip)c.scale(-1,1);
  if(high&&detail&&!reduced)c.rotate(Math.sin(t*1.65+d.phase)*.043*weatherWind(run,t));
  // Anchored plant bases, no collision or pick-up indicator.
  c.drawImage(im,-w/2,-h+4,w,h);c.restore()
 }
 c.restore();
}
function makeSoftStamp(kind){
 const ca=arenaCanvas(128,128),c=ca.getContext("2d");if(!c?.createRadialGradient)return null;
 const g=c.createRadialGradient(64,64,0,64,64,63);
 if(kind==="shadow"){g.addColorStop(0,"#041009cb");g.addColorStop(.46,"#09120dd0");g.addColorStop(1,"#09120d00")}
 else if(kind==="mask"){g.addColorStop(0,"#ffffffff");g.addColorStop(.24,"#ffffffed");g.addColorStop(.57,"#ffffff90");g.addColorStop(1,"#ffffff00")}
 else{g.addColorStop(0,"#ffffff99");g.addColorStop(.32,"#ffffff59");g.addColorStop(1,"#ffffff00")}
 c.fillStyle=g;c.fillRect(0,0,128,128);return ca
}
function arenaSun(w,contract){
 if(contract.dungeon)return {angle:1.1,length:.18,alpha:.22};
 const hour=w?.hour??9,dark=clamp(w?.dark??.1,0,1),a=(hour-6)/12*Math.PI;
 return {angle:.55+a*.78,length:clamp(.9-Math.sin(a)*.52,.32,1.05)*(1-dark*.44),alpha:.34+dark*.08}
}
function shadowSprite(c,x,y,width,height,sun){
 if(!arenaShadowStamp)arenaShadowStamp=makeSoftStamp("shadow");if(!arenaShadowStamp)return;
 c.save();c.globalAlpha*=sun.alpha;c.translate(x+Math.cos(sun.angle)*height*sun.length*.31,y+Math.sin(sun.angle)*height*sun.length*.31);c.rotate(sun.angle);
 const reach=width+height*sun.length;c.drawImage(arenaShadowStamp,-width*.58,-width*.45,reach,width*.90);c.restore()
}
function drawArenaShadows(c,props,entities,r,contract){
 if(!visualDetail())return;const sun=arenaSun(r?.world,contract);
 for(const q of props){if(["pool","lava"].includes(q.form))continue;const tall=["pine","tree","snowpine","ruin","obsidian"].includes(q.form);shadowSprite(c,q.x,q.y+q.r*.23,q.r*1.8,q.r*(tall?2.8:1.15),sun)}
 if(r){shadowSprite(c,r.player.x,r.player.y+12,28,57,sun);
  for(let k=0;k<Math.min(entities.length,55);k++){const e=entities[k];if(creatureFamily(e.type)==="spirit")continue;shadowSprite(c,e.x,e.y+e.r*.48,e.r*1.6,e.r*(e.isBoss?2.6:1.8),sun)}
 }
}
function collectArenaLights(r,cam,contract,props=[]){
 if(!r)return [];
 const v=arenaBounds(cam,160),detail=visualDetail(),p=r.player,stage=r.world||{},night=clamp(stage.dark||0,0,1);
 const sources=[{x:p.x,y:p.y-6,r:r.frontier?.inside?135:contract.dungeon?245:178+night*45,color:contract.dungeon?"#efbc7b":"#d7c18c",power:.89,glow:.18}];
 const add=(x,y,rad,color,power,glow)=>{if(insideArenaView(v,x,y,rad*.5))sources.push({x,y,r:rad,color,power,glow})};
 if(contract.dungeon)for(const a of r.expedition?.rooms||[]){
  if(!insideArenaView(v,a.x,a.y,285))continue;
  for(const side of [-1,1]){const flick=reduced?0:Math.sin(r.t*5.4+a.id*2+side)*.05;
   add(a.x+side*196,a.y-195,158,contract.biome==="forge"?"#f7a15e":"#eac994",.74+flick,.13+flick*.4)}
 }
 for(const s of r.expedition?.sites||[]){if(!s.seen||s.done)continue;const col=SITE_TYPES[s.type]?.color||"#d8c28a";add(s.x,s.y-6,90,col,.40+(reduced?0:Math.sin(r.t*2.1+s.id)*.055),.09)}
 for(const q of props){if(q.form==="lava")add(q.x,q.y,q.r*3.4,"#f09247",.53,.18)}
 if(detail)for(const e of (r.effects||[])){if(!["rune","skillRing","skillBurst","blast","solar","embers","rift","crownPulse"].includes(e.kind))continue;
  const f=clamp(1-e.t/e.life,0,1);if(f<.05)continue;add(e.x,e.y,Math.min(170,(e.r||45)*1.35),DAMAGE_TYPES[e.type]?.color||"#e9cc9b",.58*f,.20*f)
 }
 // Player always present, other lights nearest camera first. Bounded even with hordes.
 return [sources[0],...sources.slice(1).sort((a,b)=>Math.hypot(a.x-cam.x,a.y-cam.y)-Math.hypot(b.x-cam.x,b.y-cam.y)).slice(0,detail?13:6)];
}
function drawArenaLocalGlows(c,sources){
 c.save();for(const s of sources){if(s.glow<=0)continue;
  const g=c.createRadialGradient(s.x,s.y,0,s.x,s.y,s.r*.82);g.addColorStop(0,s.color);g.addColorStop(.28,s.color+"87");g.addColorStop(1,"#00000000");
  c.globalAlpha=s.glow;c.fillStyle=g;c.fillRect(s.x-s.r,s.y-s.r,s.r*2,s.r*2)
 }c.restore()
}
function arenaLightLevel(contract,world){return world?.cave?.66:contract.dungeon?.57:.055+clamp(world?.dark??.1,0,.88)*.47}
function drawArenaLighting(c,contract,world,cam,sources){
 if(!arenaGlowStamp)arenaGlowStamp=makeSoftStamp("mask");if(!arenaGlowStamp)return false;
 const scale=visualDetail()?.38:.25,w=Math.max(1,Math.ceil(W*scale)),h=Math.max(1,Math.ceil(H*scale));
 if(!arenaLightCanvas)arenaLightCanvas=arenaCanvas(w,h);
 if(arenaLightCanvas.width!==w||arenaLightCanvas.height!==h){arenaLightCanvas.width=w;arenaLightCanvas.height=h}
 const g=arenaLightCanvas.getContext("2d");if(!g?.drawImage||!g.clearRect)return false;
 g.clearRect(0,0,w,h);g.globalCompositeOperation="source-over";
 const alpha=arenaLightLevel(contract,world),rgb=contract.biome==="forge"?"24,11,15":contract.dungeon?"9,13,27":"8,17,28";
 g.fillStyle="rgba("+rgb+","+alpha+")";g.fillRect(0,0,w,h);
 g.globalCompositeOperation="destination-out";
 for(const s of sources){const x=(W*.5+(s.x-cam.x)*zoom)*scale,y=(H*.5+(s.y-cam.y)*zoom)*scale,r=s.r*zoom*scale;
  g.globalAlpha=clamp(s.power,0,1);g.drawImage(arenaGlowStamp,x-r,y-r,r*2,r*2)}
 g.globalAlpha=1;g.globalCompositeOperation="source-over";c.drawImage(arenaLightCanvas,0,0,W,H);return true
}
function drawArenaMist(c,contract,world,t,cam){
 const cfg=WORLD_WEATHER[world?.weather]||WORLD_WEATHER.clear,b=contract.biome,
 dense=cfg.style==="fog"||cfg.style==="blizzard"||b==="mire",detail=visualDetail();
 const v=BIOME_VFX[b]||BIOME_VFX.forest;
 c.save();
 const rad=Math.hypot(W,H)*.68,grad=c.createRadialGradient(W/2,H/2,Math.min(W,H)*.17,W/2,H/2,rad);
 grad.addColorStop(0,"#00000000");grad.addColorStop(.62,dense?v.fog+"12":"#08120d0d");grad.addColorStop(1,contract.dungeon?"#02040ba6":"#07140f80");c.fillStyle=grad;c.fillRect(0,0,W,H);
 if(detail&&!reduced){
  if(!arenaFogStamp)arenaFogStamp=makeSoftStamp("fog");
  if(arenaFogStamp){const n=dense?5:3;for(let k=0;k<n;k++){
   const w=Math.min(W*1.25,680+W*.35),h=Math.min(H*.23,145),x=((k*W*.61+t*(6+k*2)-cam.x*.13)%(W+w)+W+w)%(W+w)-w*.5,y=H*(.18+(k%4)*.23)+Math.sin(t*.19+k)*26;
   c.globalAlpha=dense?.20:.065;c.drawImage(arenaFogStamp,x-w/2,y-h/2,w,h)
  }}
 }
 c.restore()
}
function drawArenaAtmosphere(c,contract,world,t,cam,sources){
 if(!drawArenaLighting(c,contract,world,cam,sources)){drawErmoAtmosphere(c,contract,t,cam,W,H,world);return}
 // Weather particles remain, but the old dark veil is replaced by the local-light mask.
 if(world&&!world.cave)worldAtmosphere(c,contract,world,t,cam,W,H,true);else if(!world?.cave)drawBiomeWeather(c,contract,t,cam,W,H);
 drawArenaMist(c,contract,world,t,cam);
}
function arenaDepthOrder(props,enemies,player){
 const a=props.map(q=>({kind:"prop",item:q,y:q.y+q.r*.28}));
 for(const e of enemies)a.push({kind:"enemy",item:e,y:e.y+(e.r||0)*.52});
 if(player)a.push({kind:"player",item:player,y:player.y+14});
 return a.sort((a,b)=>a.y-b.y||Number(b.kind==="prop")-Number(a.kind==="prop"))
}
