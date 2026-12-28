"use strict";
/* Original monster art, all existing species, with motion tied to the real
   enemy state machine. No changes to stats, attack timing, drops or hitboxes. */
const ENEMY_ATLASES=[
 {file:"assets/chefes-de-mundo.png",cols:3,rows:1,cuts:{x:[0,696/2172,1444/2172,1]},ids:["rootlord","ironcolossus","paleherald"]},
 {file:"assets/creaturas-erma-a.png",cuts:{y:[0,353/1086,714/1086,1]},ids:["husk","wolf","shade","brute","spider","knight","elite","boss","bell","mire","frostling","snowhound"]},
 {file:"assets/creaturas-erma-b.png",cuts:{x:[0,358/1448,714/1448,1084/1448,1],y:[0,339/1086,678/1086,1]},ids:["frostboss","cinder","ashscorpion","ashboss","cryptwarden","forgemaw","eclipse","mourner","slagwyrm","antlerking","crystalqueen","suneater"]}
];
const creatureFrames={};
const BEAST_IDS=new Set(["wolf","snowhound","eclipse","antlerking"]);
const ARTHROPOD_IDS=new Set(["spider","ashscorpion","slagwyrm"]);
const SPIRIT_IDS=new Set(["shade","boss","cryptwarden","mourner"]);
const HEAVY_IDS=new Set(["brute","elite","knight","bell","mire","frostboss","ashboss","forgemaw","crystalqueen","suneater"]);
function creatureFamily(id){return BEAST_IDS.has(id)?"beast":ARTHROPOD_IDS.has(id)?"arthropod":SPIRIT_IDS.has(id)?"spirit":HEAVY_IDS.has(id)?"heavy":"walker"}
function initCreatureArt(){for(const sheet of ENEMY_ATLASES)readAtlas(sheet.file,sheet.cols||4,sheet.rows||3,256,frames=>{sheet.ids.forEach((id,i)=>{if(frames[i])creatureFrames[id]={art:frames[i],flash:hitSprite(frames[i])}});$("game").dataset.creatures=String(Object.keys(creatureFrames).length);if(mode==="menu"&&["bestiary","endgame","events"].includes(menuTab))renderPortraits()},sheet.cuts)}
function creaturePose(e,t,angle){
 const family=creatureFamily(e.type),phase=(e.walk||0)+(e.phase||0),step=Math.sin(phase),
 wind=e.state==="windup"?clamp(1-e.attackTime/Math.max(.001,e.windup||1),0,1):0,
 pounce=e.state==="pounce",strike=e.swing>0?clamp(e.swing/.36,0,1):0,
 transition=e.transition>0?Math.min(1,e.transition/1.2):0,travel=e.state!=="windup"&&!transition,
 attackAngle=(e.state==="windup"||pounce||strike)&&e.dir?Math.atan2(e.dir.y,e.dir.x):angle,
 fly=family==="spirit";
 const prep=wind*wind,impact=strike*strike,r=e.r||15,recoil=clamp((e.impact||0)/.15,0,1),broken=e.broken>0;
 return{family,phase,step,wind,prep,pounce,strike,impact,transition,broken,flip:Math.cos(attackAngle)<0,angle:attackAngle,
  bob:fly?Math.sin(t*2.8+(e.phase||0))*r*.14+2:travel?Math.abs(step)*r*(family==="heavy"?.035:.083):0,
  push:pounce?r*.43:impact*r*.19-prep*r*.13-recoil*r*.14,
  tilt:(pounce?.16:impact*.12-prep*.09-recoil*.16-(broken?.17:0))*Math.cos(attackAngle),
  sx:1+prep*(family==="beast"?.12:.07)+(pounce?.12:impact*.08),
  sy:1-prep*(family==="beast"?.17:.10)+(pounce?-.06:impact*.045)-(broken?.16:recoil*.045)
 }
}
function creatureDimensions(e,im){const family=creatureFamily(e.type),r=e.r||MONSTERS[e.type].r,body=e.isBoss||MONSTERS[e.type].attack==="boss"?2.95:family==="beast"?2.12:family==="arthropod"?2.05:family==="heavy"?2.92:2.85,aspect=im.width/im.height;let h=r*body,w=h*aspect,cap=r*(family==="beast"||family==="arthropod"?3.9:3.35);if(w>cap){w=cap;h=w/aspect}return{w,h,feet:r*.69,top:r*.69-h}}
function drawCreaturePortrait(c,e,w,h){const f=creatureFrames[e.type];if(!f)return false;const im=f.art,z=Math.min(w*.89/im.width,h*.88/im.height),dw=im.width*z,dh=im.height*z;c.drawImage(im,(w-dw)/2,(h-dh)/2,dw,dh);return true}
function creatureTop(e){const f=creatureFrames[e.type];return f?e.y+creatureDimensions(e,f.art).top-4:e.y-e.r-11}
function drawCreatureDecal(c,e,t,pose,m){
 const r=e.r||m.r;
 c.save();c.translate(e.x,e.y+r*.52);ell(c,3,3,r*1.22,r*.46,"#0508059e");ell(c,0,3,r*.77,r*.28,"#020604a0");
 if(e.isBoss){const col=m.color,stage=Math.max(1,e.stage||1);c.strokeStyle=col+"90";c.lineWidth=stage>1?2.2:1.5;c.beginPath();c.ellipse(0,0,r*1.46,r*.67,0,0,Math.PI*2);c.stroke();c.strokeStyle=col+"42";c.beginPath();c.ellipse(0,0,r*1.65,r*.79,0,0,Math.PI*2);c.stroke();
  if(!reduced)for(let i=0;i<6+stage*2;i++){const a=t*.28+i*6.283/(6+stage*2);const x=Math.cos(a)*r*1.6,y=Math.sin(a)*r*.75;line(c,x,y,x*.88,y*.88,col,stage>2?2.6:1.6)}
 }else if(e.type==="elite"){c.strokeStyle="#d3ac7085";c.lineWidth=1.35;c.beginPath();c.ellipse(0,0,r*1.3,r*.55,0,0,Math.PI*2);c.stroke()}
 if(pose.family==="spirit"){c.globalAlpha*=.22;ell(c,0,0,r*1.2,r*.48,m.color);c.globalAlpha=1}
 c.restore()
}
function drawCreatureCutout(c,im,d,pose,e){
 const w=d.w,h=d.h,x=-w/2,y=d.top,phase=pose.phase;
 if(reduced||pose.broken||pose.family==="spirit"||pose.wind||pose.strike||pose.pounce||pose.transition){c.drawImage(im,x,y,w,h);return}
 // Articulated lower body: shift each foot/paw on opposing beats. A small
 // overlap at the joints keeps the torso continuous, even at subpixel scales.
 const split=Math.floor(im.height*(pose.family==="arthropod"?.58:.70)),dh=h*(im.height-split)/im.height,half=Math.floor(im.width/2),lw=w*half/im.width,top=y+h*split/im.height;
 const stride=pose.step*e.r*(pose.family==="heavy"?.05:.10);
 if(split<2||half<1){c.drawImage(im,x,y,w,h);return}
 c.drawImage(im,0,split-2,half,im.height-split+2,x,top-1+stride,lw,dh+1);
 c.drawImage(im,half,split-2,im.width-half,im.height-split+2,x+lw,top-1-stride,w-lw,dh+1);
 c.drawImage(im,0,0,im.width,split+2,x,y,w,h*(split+2)/im.height)
}
function drawCreatureArt(c,e,t,angle,portrait=false){
 const m=MONSTERS[e.type],f=creatureFrames[e.type];if(!f)return false;
 const pose=creaturePose(e,t,angle),im=e.flash>0?f.flash:f.art,d=creatureDimensions(e,im),r=e.r;
 if(!portrait)drawCreatureDecal(c,e,t,pose,m);
 c.save();c.translate(e.x,e.y);if(portrait){c.drawImage(im,-d.w/2,-d.h/2,d.w,d.h);c.restore();return true}
 if(pose.family==="spirit")c.globalAlpha*=.84+.10*Math.sin(t*3+(e.phase||0));
 const push=pose.push,shake=!reduced&&pose.transition?Math.sin(t*43)*r*.045:0;
 c.translate(Math.cos(pose.angle)*push+shake,Math.sin(pose.angle)*push*.55-(reduced?0:pose.bob));c.translate(0,d.feet);c.rotate(reduced?0:pose.tilt);c.scale(pose.flip?-pose.sx:pose.sx,pose.sy);c.translate(0,-d.feet);
 if(pose.transition)c.globalAlpha*=.83+.15*Math.sin(t*13);
 drawCreatureCutout(c,im,d,pose,e);c.restore();
 // Charge highlight remains aligned to the real telegraph. Boss phases gain
 // a readable coloured core and orbiting sparks without large screen flashes.
 if(pose.wind||pose.transition){c.save();const q=pose.wind||pose.transition,col=(e.attackKind==="venom"?"#b4e18b":e.attackKind==="orb"?"#cab3f2":m.color);c.globalAlpha=.45*q;ell(c,e.x+Math.cos(pose.angle)*r*.34,e.y+d.top*.48,r*.42,r*.36,col);c.restore()}
 return true
}
function monsterSprite(c,e,t=0,angle=0,portrait=false){if(!drawCreatureArt(c,e,t,angle,portrait))monsterSpriteFallback(c,e,t,angle,portrait)}
