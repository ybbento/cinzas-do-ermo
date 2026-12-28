"use strict";
/* Original environmental art. Cache atlas cuts once, retain procedural fallback
   on a failed image load; placement and existing collision radii are unchanged. */
const SCENERY_SHEETS=[
 {url:"assets/ermo-cenarios.png",cols:4,rows:3,ids:["pine","deadTree","rock","shrub","column","ruin","willow","stump","snowpine","ice","obsidian","charred"],cuts:{y:[0,362/1086,721/1086,1]}},
 {url:"assets/ermo-objetos.png",cols:4,rows:2,ids:["chest","openChest","altar","shrine","sarcophagus","brazier","bones","crates"]}
];
const sceneryFrames=new Map(),dungeonTileCache=new Map();
function initSceneryArt(){
 for(const sheet of SCENERY_SHEETS)readAtlas(sheet.url,sheet.cols,sheet.rows,384,frames=>{
  sheet.ids.forEach((id,i)=>{if(frames[i])sceneryFrames.set(id,frames[i])});
  $("game").dataset.scenery=String(sceneryFrames.size)
 },sheet.cuts);
}
function sceneryArtId(form,b,h=0){
 if(form==="tree")return b==="ash"?"charred":b==="mire"?"willow":"deadTree";
 if(form==="ruin")return h<.085?"column":"ruin";
 if(form==="pine")return b==="mire"?"willow":"pine";
 if(["rock","snowpine","ice","obsidian"].includes(form))return form;
 return null
}
function sceneryDimensions(id,r,ratio){
 const tree=["pine","deadTree","willow","snowpine","charred","column"].includes(id);
 const height=r*(tree?2.8:id==="rock"?1.13:id==="ruin"?2.1:["ice","obsidian"].includes(id)?1.85:id==="brazier"?1.75:1.3);
 const width=Math.min(r*(tree?2.5:2.6),height*ratio);
 return {w:width,h:width/ratio,feet:r*(tree?.34:.45)}
}
function drawScenerySprite(c,id,x,y,r,opts={}){
 const im=sceneryFrames.get(id);if(!im)return false;
 const {w,h,feet}=sceneryDimensions(id,r,im.width/im.height);
 c.save();if(opts.shadow!==false)ell(c,x,y+feet*.4,Math.min(r*.87,w*.43),Math.max(4,r*.25),"#06110e9c");
 c.translate(x,y+feet);if(opts.flip)c.scale(-1,1);if(opts.sway)c.rotate(opts.sway);
 c.drawImage(im,-w/2,-h,w,h);c.restore();return true
}
function drawNaturalProp(c,q,contract,near){
 const {x,y,r,h,form}=q,id=sceneryArtId(form,contract.biome,h);if(!id||!sceneryFrames.has(id))return false;
 const tree=["pine","deadTree","willow","snowpine","charred"].includes(id),seed=hash(x,y,23);
 if(id==="charred"&&visualDetail())shine(c,x,y-r*.2,r*1.24,"#a94b22",.23);
 if(tree&&!near&&seed>.54)drawScenerySprite(c,seed>.78?"stump":"shrub",x+r*.8,y+r*.1,r*.46,{flip:seed>.8});
 return drawScenerySprite(c,id,x,y,r,{flip:seed>.5,sway:tree&&visualDetail()?Math.sin((run?.t??menuTime)*1.25+seed*8)*(["storm","rain","blizzard"].includes(run?.world?.weather)?.032:.017):0})
}
function siteArtId(s){
 if(s.type==="worldShard")return "chest";if(s.type==="worldEvent"||s.type==="worldBoss")return "altar";
 if(s.type==="cursedChest")return s.done?"openChest":"chest";
 return ["chest","treasure"].includes(s.type)?s.done?"openChest":"chest":["trial","altar","seal","reliquary"].includes(s.type)?"altar":"shrine"
}
function drawSiteArt(c,s,d,t){
 const id=siteArtId(s);
 const ok=drawScenerySprite(c,id,s.x,s.y,id==="altar"||id==="shrine"?33:29,{shadow:false});
 if(ok&&!s.done&&s.type==="cursedChest"){c.save();c.strokeStyle=d.color;c.lineWidth=1.7;c.setLineDash([5,4]);c.beginPath();c.ellipse(s.x,s.y+9,33,15,0,t*.5,t*.5+6.283);c.stroke();c.restore();shine(c,s.x,s.y-9,32,d.color,.3)}
 if(ok&&!s.done&&visualDetail()){shine(c,s.x,s.y-9,32,d.color,.11+Math.sin(t*3+s.id)*.045)}
 return ok
}
function drawDungeonBrazier(c,x,y,r,color,t,seed){
 if(!sceneryFrames.has("brazier"))return false;
 shine(c,x,y-r*.8,78,color,.24+.07*Math.sin(t*5.7+seed));
 drawScenerySprite(c,"brazier",x,y,r);
 circle(c,x+Math.sin(t*6+seed)*1.2,y-r*.92,2.1,color);return true
}
function drawDungeonDressing(c,a,b){
 const id=b==="forge"?"crates":"sarcophagus";
 drawScenerySprite(c,id,a.x-140,a.y+138,26,{flip:a.id%2===0});
 if(a.id%2===0)drawScenerySprite(c,"bones",a.x+132,a.y+146,20,{flip:true})
}
function dungeonTileDetail(c,x,y,size,b,variant){
 if(typeof document==="undefined"||!visualDetail())return;
 const key=b+":"+variant+":"+size;let tile=dungeonTileCache.get(key);
 if(!tile){tile=document.createElement("canvas");tile.width=tile.height=size;const g=tile.getContext("2d");
  if(!g?.fillRect)return;
  for(let i=0;i<23;i++){const a=hash(i,variant,57),v=hash(i,variant,91),s=2+hash(i,variant,19)*9;g.fillStyle=i%3===0?"#bdb39b13":"#10171220";g.fillRect(a*(size-s),v*(size-s),s,Math.max(1,s*.37))}
  dungeonTileCache.set(key,tile)
 }
 c.drawImage(tile,x,y)
}
