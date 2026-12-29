"use strict";
/* Original artwork atlas, four heroes × two facing views.
   Art animation is separate from combat logic and hitboxes. Directional flip,
   articulated weapon, stride, dash lean, casting and shields stay procedural. */
const HERO_ORDER=["edrik","maura","lys","orun"];
const HERO_HEIGHT={edrik:65,maura:63,lys:62,orun:69};
const HERO_HAND={edrik:{front:[.31,.53],back:[.88,.53]},maura:{front:[.26,.54],back:[.79,.52]},lys:{front:[.17,.56],back:[.88,.56]},orun:{front:[.23,.55],back:[.88,.55]}};
const heroFrames={},heroActionFrames={},heroSideFrames={};
const HERO_SIDE_HAND={
 edrik:{sideIdle:[.64,.55],sideA:[.81,.35],sideB:[.83,.35]},
 maura:{sideIdle:[.64,.56],sideA:[.84,.32],sideB:[.86,.32]},
 lys:{sideIdle:[.66,.56],sideA:[.81,.33],sideB:[.83,.33]},
 orun:{sideIdle:[.51,.52],sideA:[.77,.45],sideB:[.78,.45]}
};
function initHeroSideArt(){readAtlas("assets/v11/hero-side.webp",4,3,256,frames=>{
 let count=0;for(let row=0;row<3;row++)for(let col=0;col<4;col++)if(frames[row*4+col]){(heroSideFrames[HERO_ORDER[col]]??={})[["sideIdle","sideA","sideB"][row]]=frames[row*4+col];count++}
 $("game").dataset.heroSide=String(count)
})}
const HERO_ACTION_HAND={
 edrik:{runFront:[.47,.48],runBack:[.83,.37],attack:[.90,.53]},
 maura:{runFront:[.45,.48],runBack:[.78,.34],attack:[.87,.48]},
 lys:{runFront:[.55,.53],runBack:[.79,.35],attack:[.91,.56]},
 orun:{runFront:[.53,.49],runBack:[.89,.31],attack:[.17,.23]}
};
function initHeroActionArt(){readAtlas("assets/vigias-movimento.png",4,3,256,frames=>{
 let count=0;for(let row=0;row<3;row++)for(let col=0;col<4;col++)if(frames[row*4+col]){(heroActionFrames[HERO_ORDER[col]]??={})[["runFront","runBack","attack"][row]]=frames[row*4+col];count++}
 $("game").dataset.heroAction=String(count)
})}
function heroFrameKey(pose,reduceMotion=reduced){if(pose.view==="side")return !reduceMotion&&pose.pace>.25&&!pose.swing&&!pose.cast?(Math.sin(pose.step||0)>=0?"sideA":"sideB"):"sideIdle";if((pose.swing||pose.cast)&&pose.view==="front"&&pose.progress>.12&&pose.progress<.88)return "attack";if(pose.pace>.32&&!reduceMotion)return pose.view==="back"?"runBack":"runFront";return pose.view}
function heroSwingAngle(pose){const q=pose.progress,dir=pose.direction||1,arc=pose.arc||1.65;if(pose.thrust&&pose.swing)return pose.dir+Math.sin(q*Math.PI)*.08;if(pose.guard)return pose.dir-.65;return pose.dir+(pose.swing?dir*(q<.18?-arc*.7-arc*.3*q/.18:q<.67?-arc+2*arc*Math.sin((q-.18)/.49*Math.PI/2):arc-arc*.56*(q-.67)/.33):pose.cast?-.9:.55)}
let heroArtReady=false;
function heroFacing(angle){const y=Math.sin(angle);return{view:Math.abs(y)<.52?"side":y<0?"back":"front",flip:Math.cos(angle)<-.07}}
/* The generated atlas contains a light studio matte. Remove only edge-connected
   near-neutral pixels; retain white highlights and armor inside the silhouette.
   This is done once when decoding the original game atlas, not each frame. */
function decodeHeroMatte(data,w,h){
 const n=w*h,marked=new Uint8Array(n),queue=new Int32Array(n);let head=0,tail=0;
 function isMatte(i){const a=i*4,r=data[a],g=data[a+1],b=data[a+2];return data[a+3]<15||(Math.min(r,g,b)>=222&&Math.max(r,g,b)-Math.min(r,g,b)<=25)}
 function visit(i){if(i<0||i>=n||marked[i]||!isMatte(i))return;marked[i]=1;queue[tail++]=i}
 for(let x=0;x<w;x++){visit(x);visit((h-1)*w+x)}for(let y=0;y<h;y++){visit(y*w);visit(y*w+w-1)}
 while(head<tail){const i=queue[head++],x=i%w;if(x>0)visit(i-1);if(x<w-1)visit(i+1);visit(i-w);visit(i+w)}
 let minX=w,minY=h,maxX=-1,maxY=-1;
 for(let i=0;i<n;i++){const a=i*4,x=i%w,y=Math.floor(i/w);if(marked[i]){data[a+3]=0;continue}
   // Remove the narrow bright fringe at silhouette boundaries, while leaving
   // opaque painted metal/fur intact in the interior.
   const edge=(x>0&&marked[i-1])||(x<w-1&&marked[i+1])||(i>=w&&marked[i-w])||(i<n-w&&marked[i+w]);
   const light=Math.min(data[a],data[a+1],data[a+2]);
   data[a+3]=edge&&light>164?Math.round(255*Math.max(.15,Math.min(1,(247-light)/83))):255;
   if(data[a+3]>25){minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y)}
 }
 return maxX>=minX?{x:minX,y:minY,w:maxX-minX+1,h:maxY-minY+1}:null
}
function initHunterArt(){
 if(typeof Image!=="function")return;
 const image=new Image();image.onload=()=>{
  try{
   const sheet=document.createElement("canvas");const sc=sheet.getContext("2d",{willReadFrequently:true});if(!sc)return;
   const nextFrames={};
   for(let row=0;row<2;row++)for(let col=0;col<4;col++){
     const x=Math.round(col*image.naturalWidth/4),y=Math.round(row*image.naturalHeight/2),
     w=Math.round((col+1)*image.naturalWidth/4)-x,h=Math.round((row+1)*image.naturalHeight/2)-y;
     sheet.width=w;sheet.height=h;sc.clearRect(0,0,w,h);sc.drawImage(image,x,y,w,h,0,0,w,h);
     const pixels=sc.getImageData(0,0,w,h),box=decodeHeroMatte(pixels.data,w,h);if(!box||box.h<h*.55)throw Error("Invalid hero sprite");sc.putImageData(pixels,0,0);
     const frame=document.createElement("canvas");frame.width=box.w;frame.height=box.h;
     frame.getContext("2d").drawImage(sheet,box.x,box.y,box.w,box.h,0,0,box.w,box.h);
     const id=HERO_ORDER[col];(nextFrames[id]??={})[row?"back":"front"]=frame;
   }
   Object.assign(heroFrames,nextFrames);heroArtReady=true;
   $("game").dataset.heroArt="ready";
  }catch{heroArtReady=false;$("game").dataset.heroArt="fallback"}
 };image.onerror=()=>{$("game").dataset.heroArt="fallback"};
 image.src="assets/vigias-arena.png";
}
function hunterPose(p,t){
 const anim=p.anim,kind=anim?.kind||"idle",dir=anim&&kind!=="dash"&&!p.combat?.guard?anim.angle:Math.atan2(p.lastDir?.y??0,p.lastDir?.x??1),
 progress=anim?clamp(1-anim.left/anim.life,0,1):0,
 motion=p.visualMotion,pace=motion?.pace??(p.moving?1:0),step=motion?.phase??(p.walk||0)*.82,walking=pace>.12||kind==="dash",
 swing=kind==="slash"||kind==="heavy"||kind==="counter"||kind==="execution"||kind==="skill"&&p.charId==="edrik",
 cast=kind==="rune"||kind==="skill"&&p.charId!=="edrik",
 pulse=Math.sin(progress*Math.PI);
 return{dir,kind,progress,pace,walking,step,swing,cast,pulse,direction:anim?.direction||1,arc:anim?.arc||1.65,combo:anim?.combo??0,thrust:!!anim?.thrust,guard:!!p.combat?.guard,recoil:motion?.recoil||0,bob:reduced?0:Math.abs(Math.sin(step))*3.2*pace+Math.sin(t*2.1)*.42*(1-pace),flip:heroFacing(dir).flip,view:heroFacing(dir).view}
}
function drawHunterArmament(c,p,pose,hand,scale=1){
 const v=(CHARACTERS[p.charId]||CHARACTERS.edrik).visual,item=p.gearLook?.weapon,wp=item?.template||"blade",
 edge=item&&RARITIES[item.rarity]?RARITIES[item.rarity].color:v.glow,
 swing=heroSwingAngle(pose),
 dx=Math.cos(swing),dy=Math.sin(swing),nx=-dy,ny=dx,
 reach=(wp==="spear"?53:wp==="greatsword"?49:wp==="mace"?30:wp==="runeaxe"?25:wp==="fang"?31:wp==="sabre"?34:36)*scale;
 c.save();c.translate(hand.x,hand.y);if(pose.thrust&&pose.swing&&!reduced)c.translate(dx*pose.pulse*13,dy*pose.pulse*13);const hilt=5*scale,base={x:dx*hilt,y:dy*hilt},tip={x:dx*reach,y:dy*reach};
 if(pose.swing&&visualDetail()&&pose.progress>.23&&pose.progress<.81){
   c.save();for(let i=2;i>=1;i--){const a=swing-i*.22;c.globalAlpha*=.42;line(c,Math.cos(a)*hilt,Math.sin(a)*hilt,Math.cos(a)*reach,Math.sin(a)*reach,edge,1.6*scale)}c.restore()
 }
 // Dark outline and metallic spine preserve the silhouette against bright terrain.
 line(c,-dx*3,-dy*3,base.x,base.y,"#201b16",5*scale);line(c,-dx*2,-dy*2,base.x,base.y,"#a48e69",2.6*scale);
 if(wp==="spear"){
   line(c,-dx*16,-dy*16,tip.x,tip.y,"#362b20",5.4*scale);line(c,-dx*16,-dy*16,tip.x,tip.y,"#9a7b53",2.9*scale);
   poly(c,[[tip.x-dx*6+nx*5,tip.y-dy*6+ny*5],[tip.x+dx*13,tip.y+dy*13],[tip.x-dx*6-nx*5,tip.y-dy*6-ny*5]],"#d4e1de","#283632",1.1);line(c,tip.x-dx*5,tip.y-dy*5,tip.x+dx*9,tip.y+dy*9,edge,1.6)
 }else if(wp==="mace"){
   line(c,base.x,base.y,tip.x,tip.y,"#4c3827",5*scale);line(c,base.x,base.y,tip.x,tip.y,"#ad9270",2.4*scale);
   const mx=tip.x+dx*5,my=tip.y+dy*5;poly(c,Array.from({length:10},(_,i)=>{const a=i*Math.PI/5,rad=i%2?6:12;return[mx+Math.cos(a)*rad,my+Math.sin(a)*rad]}),"#9aa9a6","#313c36",1.5);circle(c,mx,my,5,"#aebbb7");circle(c,mx,my,2.1,edge);
 }else if(wp==="runeaxe"){
 line(c,base.x,base.y,tip.x,tip.y,"#342f24",4.5*scale);line(c,base.x,base.y,tip.x,tip.y,"#af9e7a",2.4*scale);
 poly(c,[[tip.x+nx*9,tip.y+ny*9],[tip.x+dx*7+nx*10,tip.y+dy*7+ny*10],[tip.x+dx*12,tip.y+dy*12],[tip.x+dx*6-nx*8,tip.y+dy*6-ny*8],[tip.x-nx*7,tip.y-ny*7]],"#9cbbc3","#273635",1.5);line(c,tip.x+dx*6+nx*9,tip.y+dy*6+ny*9,tip.x+dx*11,tip.y+dy*11,edge,1.8)
 }else{
 const wid=wp==="greatsword"?5.5:wp==="fang"?4:2.75;const bend=wp==="sabre"?4:0;
 poly(c,[[base.x+nx*wid,base.y+ny*wid],[tip.x+nx*(1+bend),tip.y+ny*(1+bend)],[tip.x+dx*4+nx*bend,tip.y+dy*4+ny*bend],[tip.x-nx+nx*bend,tip.y-ny+ny*bend],[base.x-nx*wid,base.y-ny*wid]],WEAPON_LOOK[wp]||"#cad7d5","#26342e",1.1);
 line(c,base.x+nx*.3,base.y+ny*.3,tip.x+nx*bend,tip.y+ny*bend,edge,1.45);
 line(c,base.x-nx*5,base.y-ny*5,base.x+nx*5,base.y+ny*5,"#312a20",4);line(c,base.x-nx*4,base.y-ny*4,base.x+nx*4,base.y+ny*4,v.trim,2.2)
 }
 if(pose.swing){line(c,tip.x,tip.y,tip.x+dx*7,tip.y+dy*7,edge,2.1)}
 c.restore()
}
function drawHunterAura(c,p,t,v,pose){
 c.save();const y=p.y+10,rr=19+Math.sin(t*2.6)*.85;
 const col=combatCounterReady(p)?"#b8f8ee":v.glow;c.strokeStyle=col+"7c";c.lineWidth=1;
 c.beginPath();c.ellipse(p.x,y,rr,rr*.48,0,0,Math.PI*2);c.stroke();
 // Short class-coloured facing mark on the ground plane.
 const a=pose.dir;c.strokeStyle=col;c.lineWidth=2;
 line(c,p.x+Math.cos(a)*rr*.83,y+Math.sin(a)*rr*.4,p.x+Math.cos(a)*rr*1.12,y+Math.sin(a)*rr*.58,col,1.8);
 if(pose.cast){const n=p.charId==="orun"?6:p.charId==="maura"?4:3,rad=25+pose.pulse*14;const g=c.createRadialGradient(p.x,p.y-9,2,p.x,p.y-9,rad);g.addColorStop(0,col+"60");g.addColorStop(1,col+"00");circle(c,p.x,p.y-9,rad,g);for(let i=0;i<n;i++){const q=t*3+i*6.283/n;circle(c,p.x+Math.cos(q)*rad,p.y-7+Math.sin(q)*rad*.5,1.8+pose.pulse,col)}}
 if(p.shield>0){const sr=32+Math.sin(t*8)*2;shine(c,p.x,p.y,sr+10,"#cce5f6",.19);c.strokeStyle="#cde4ffbe";c.lineWidth=2.2;c.beginPath();c.arc(p.x,p.y,sr,0,6.283);c.stroke();for(let i=0;i<6;i++){const a=t*.7+i*6.283/6;circle(c,p.x+Math.cos(a)*sr,p.y+Math.sin(a)*sr,2.5,"#dcefff")}}
 c.restore()
}
const LEGEND_HERO_ORDER=["edrik","maura","lys","orun","naira","varek"],legendHeroFrames={};
function initLegendHeroArt(){readAtlas("assets/v20/vigias.webp",6,3,256,frames=>{
 let count=0;for(let j=0;j<3;j++)for(let i=0;i<6;i++){const im=frames[j*6+i];if(im){(legendHeroFrames[LEGEND_HERO_ORDER[i]]??={})[["front","back","side"][j]]=im;count++}}
 $("game").dataset.heroLegendArt=String(count);if(LEGEND_HERO_ORDER.slice(0,4).some(id=>!legendHeroFrames[id]?.front||!legendHeroFrames[id]?.back||!legendHeroFrames[id]?.side)){initHunterArt();initHeroActionArt();initHeroSideArt()}
})}
function drawLegendHero(c,p,t,ghost=false){
 const id=p.charId,ch=CHARACTERS[id],pose=hunterPose(p,t),im=legendHeroFrames[id]?.[pose.view];if(!im||!ch)return false;const v=ch.visual;
 const size=(id==="orun"||id==="varek"?72:66),w=size*im.width/im.height,bob=ghost?0:pose.bob,hand={x:pose.flip?-w*.22:w*.22,y:-size*.40};
 c.save();c.translate(p.x,p.y);if(!ghost){ell(c,2,13,w*.60,8,"#07100cc7");ell(c,0,14,w*.36,5,"#000b")}
 if(p.inv>0&&Math.floor(t*19)%2===0)c.globalAlpha*=.68;c.translate(0,-bob);
 if(!reduced&&pose.swing)c.translate(Math.cos(pose.dir)*pose.pulse*6,Math.sin(pose.dir)*pose.pulse*2);
 c.translate(0,14);c.rotate(reduced?0:Math.cos(pose.dir)*(pose.pace*.075+pose.pulse*.10));c.translate(0,-14);
 if(pose.view==="back")drawHunterArmament(c,p,pose,hand,.98);
 c.save();if(pose.flip)c.scale(-1,1);
 const y=14-size;if(pose.walking&&!reduced&&pose.view!=="side"){
 const split=Math.floor(im.height*.76),top=size*split/im.height,half=Math.floor(im.width/2),lw=w*half/im.width,stride=Math.sin(pose.step)*2.4*Math.max(.25,pose.pace);
 c.drawImage(im,0,split,half,im.height-split,-w/2,y+top+stride,lw,size-top);c.drawImage(im,half,split,im.width-half,im.height-split,-w/2+lw,y+top-stride,w-lw,size-top);c.drawImage(im,0,0,im.width,split,-w/2,y,w,top)
 }else c.drawImage(im,-w/2,y,w,size);
 drawEquipmentOverlay(c,p,pose,size,w);c.restore();if(pose.view!=="back")drawHunterArmament(c,p,pose,hand,.98);c.restore();
 if(!ghost)drawHunterAura(c,p,t,v,pose);return true
}
function drawHunter(c,p,t,ghost=false){
 if(drawLegendHero(c,p,t,ghost))return;
 if(Object.hasOwn(LEGEND_HEROES,p.charId)){drawHunterFallback(c,p,t,ghost);return}
 const id=HERO_ORDER.includes(p.charId)?p.charId:"edrik",ch=CHARACTERS[id],v=ch.visual,pose=hunterPose(p,t);
 if(pose.view==="side"&&!heroSideFrames[id]?.sideIdle)pose.view=Math.sin(pose.dir)<-.18?"back":"front";
 const key=heroFrameKey(pose),side=pose.view==="side",action=side?heroSideFrames[id]?.[key]||heroSideFrames[id]?.sideIdle:heroActionFrames[id]?.[key],im=action||heroFrames[id]?.[pose.view];
 if(!im){drawHunterFallback(c,p,t,ghost);c.save();c.translate(p.x,p.y-7);drawEquipmentOverlay(c,p,pose,43,41);c.restore();return}
 const size=HERO_HEIGHT[id]*(action&&key==="attack"?.91:side&&key!=="sideIdle"?.95:1),width=size*im.width/im.height,centerX=-width/2,y=17-size,bob=ghost?0:pose.bob;
 c.save();c.translate(p.x,p.y);
 if(!ghost){
   ell(c,3,14,Math.max(19,width*.52),10,"#07100cc7");
   ell(c,1,15,Math.max(14,width*.36),6,"#000b");
 }
 if(p.inv>0&&Math.floor(t*19)%2===0)c.globalAlpha*=.68;
 c.translate(0,-bob);
 // Keep the feet grounded; lean during running, lunges and dodges. A slight
 // split stride moves the bottom of the sprite without deforming the costume.
 const lean=(pose.kind==="dash"?.30:pose.kind==="counter"?pose.pulse*.23:pose.swing?pose.pulse*(pose.combo===2?.22:.13):pose.pace*.074)*Math.cos(pose.dir)-pose.recoil*.085*Math.cos(pose.dir);
 if(!reduced&&pose.swing)c.translate(Math.cos(pose.dir)*pose.pulse*(pose.kind==="execution"?13:pose.kind==="counter"?8:pose.thrust?10:pose.combo===2?5:2),Math.sin(pose.dir)*pose.pulse*2);c.translate(0,15);c.rotate(reduced?0:lean);c.scale(1+(pose.swing?.035*pose.pulse:0),1-(pose.kind==="dash"?.14:0));c.translate(0,-15);
 const handUV=side?HERO_SIDE_HAND[id][key]:action?HERO_ACTION_HAND[id][key]:HERO_HAND[id][pose.view],hx=centerX+width*handUV[0],hy=y+size*handUV[1];
 const hand={x:pose.flip?-hx:hx,y:hy};
 // Rear-facing weapons pass under the character; front-facing blades are above.
 if(pose.view==="back")drawHunterArmament(c,p,pose,hand,.98);
 c.save();if(pose.flip)c.scale(-1,1);
 if(pose.walking&&!reduced&&!side){
  const split=Math.floor(im.height*.78),sh=im.height-split,top=size*split/im.height,dh=size*sh/im.height,half=Math.floor(im.width/2),lw=width*half/im.width;
  const stride=Math.sin(pose.step)*(action?1.8:2.3)*Math.max(.25,pose.pace);
  // Render feet first, keep the original waist and cape crisp above them.
  c.drawImage(im,0,split-2,half,sh+2,centerX,y+top-1+stride,lw,dh+1);
  c.drawImage(im,half,split-2,im.width-half,sh+2,centerX+lw,y+top-1-stride,width-lw,dh+1);
  c.drawImage(im,0,0,im.width,split+2,centerX,y,width,top+size*2/im.height)
 }else c.drawImage(im,centerX,y,width,size);
 drawEquipmentOverlay(c,p,pose,size,width);
 c.restore();
 if(pose.view!=="back")drawHunterArmament(c,p,pose,hand,.98);
 c.restore();if(!ghost)drawHunterAura(c,p,t,v,pose)
}
