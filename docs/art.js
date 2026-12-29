"use strict";
// v1.0.1: only presentation. All atlas art is original and self-hosted.
// Keep one coordinate registry for inventory, choices, and controls. Canvas combat rules are unchanged.
const ART_ATLASES={
 gear:{file:"gear.webp",cols:4,rows:4,ids:["blade","sabre","runeaxe","fang","leather","plate","mantle","cloak","ashcharm","moon","dusk","bellcharm","satchel","shield","hammer","mark"]},
 power:{file:"powers.webp",cols:5,rows:5,ids:["blade","tempo","reach","vigor","swift","magnet","bolt","ward","ember","venom","rune","crit","regen","heavy","potion","solar","saltcrown","harpoon","cauldron","rift","silverstorm","sanctuary","voidseal","ascension","compass"]},
 reagent:{file:"reagents.webp",cols:4,rows:4,ids:["resin","salt","tooth","herb","essence","fungus","fire","saltOil","venom","potion","tonic","hearth","hourglass","star","antler","prism"]},
 settlement:{file:"settlement.webp",cols:4,rows:4,ids:["forge","walls","chapel","infirmary","tower","iron","ash","veil","crow","hound","wisp","brand","invasion","caravan","salvage","map"]},
 biome:{file:"biomes.webp",cols:2,rows:4,ids:["forest","ruins","mire","frost","ash","crypt","forge","chronicle"]}
};
const ART_KEYS={
 power:{chain:["power","rune"],stormcrown:["power","voidseal"],stake:["power","ward"],thornfort:["power","saltcrown"],vow:["gear","shield"],revenge:["power","heavy"]},
 gear:{spear:["power","reach"],greatsword:["power","blade"],mace:["gear","hammer"]},
 recipe:{fire:["reagent","fire"],salt:["reagent","saltOil"],venom:["reagent","venom"],potion:["reagent","potion"],tonic:["reagent","tonic"]},
 relic:{hearth:["reagent","hearth"],hourglass:["reagent","hourglass"],star:["reagent","star"],antler:["reagent","antler"],prism:["reagent","prism"],brand:["settlement","brand"]},
 skill:{edrik:["power","reach"],maura:["power","cauldron"],lys:["power","silverstorm"],orun:["power","saltcrown"]},
 damage:{steel:["power","blade"],fire:["power","ember"],salt:["power","ward"],arcane:["power","rune"],venom:["power","venom"]},
 slot:{weapon:["gear","blade"],armor:["gear","plate"],charm:["gear","ashcharm"]},
 camp:{vital:["power","vigor"],steel:["power","blade"],herbs:["gear","satchel"]},
 set:{iron:["gear","plate"],wind:["gear","moon"],saltcircle:["power","ward"],twilight:["gear","dusk"]},
 curse:{fury:["power","heavy"],haste:["power","swift"],thirst:["power","vigor"],frailty:["power","voidseal"]},
 group:{expedition:["gear","blade"],hunter:["gear","shield"],settlement:["settlement","forge"],archive:["settlement","map"]},
 tab:{night:["gear","moon"],trade:["settlement","caravan"],war:["settlement","invasion"],oaths:["settlement","iron"],contracts:["power","compass"],campaign:["settlement","map"],events:["settlement","invasion"],endgame:["reagent","antler"],characters:["gear","shield"],gear:["gear","satchel"],sets:["gear","plate"],talents:["power","ascension"],specs:["power","crit"],forge:["gear","hammer"],alchemy:["power","potion"],relics:["reagent","prism"],village:["settlement","forge"],factions:["settlement","iron"],chronicle:["settlement","map"],prestige:["power","ascension"],bestiary:["reagent","tooth"],world:["power","compass"],camp:["power","vigor"]}
};
function artCell(group,id){
 const key=ART_KEYS[group]?.[id];if(key)[group,id]=key;
 const a=ART_ATLASES[group],idx=a?.ids.indexOf(id)??-1;
 if(idx<0)return null;
 const col=idx%a.cols,row=Math.floor(idx/a.cols);
 return {group,id,idx,col,row,cols:a.cols,rows:a.rows,file:a.file,x:a.cols===1?0:col/(a.cols-1)*100,y:a.rows===1?0:row/(a.rows-1)*100}
}
function artStyle(group,id){
 const a=artCell(group,id);return a?'--atlas:url("assets/art/'+a.file+'");--atlas-size:'+(a.cols*100)+'% '+(a.rows*100)+'%;--atlas-pos:'+a.x+'% '+a.y+'%':''
}
function artIcon(group,id,glyph="",extra=""){
 const a=artCell(group,id);return a?'<span aria-hidden="true" class="art-icon '+extra+'" data-art-icon="'+a.group+':'+a.id+'" style=\''+artStyle(group,id)+'\'>'+glyph+'</span>':glyph
}
function artScene(id,extra=""){
 const a=artCell("biome",id);return a?'<span class="region-art '+extra+'" aria-hidden="true" style=\''+artStyle("biome",id)+'\'></span>':""
}
function applyArtIcon(el,group,id,glyph){
 if(!el)return;const a=artCell(group,id);if(!a)return;
 const k=a.group+":"+a.id;if(el.dataset.artIcon===k)return;
 el.dataset.artIcon=k;el.classList.add("art-icon");el.setAttribute("style",artStyle(group,id));if(glyph!==undefined)el.textContent=glyph;
}
function initArtUI(){
 for(const b of document.querySelectorAll("[data-group-tab]"))applyArtIcon(b.querySelector("span"),"group",b.dataset.groupTab);
 for(const b of document.querySelectorAll(".tabs [data-tab]"))applyArtIcon(b.querySelector("span"),"tab",b.dataset.tab);
 applyArtIcon(document.querySelectorAll(".marks > span")[0],"gear","mark");
 for(const [sel,group,id] of [['[data-jump="characters"] .summary-icon',"gear","shield"],['[data-jump="gear"] .summary-icon',"gear","satchel"]])applyArtIcon(document.querySelectorAll(sel)[0],group,id);
 for(const [id,group,key] of [["dockGuard","gear","shield"],["touchGuard","gear","shield"],["dockHeavy","power","heavy"],["dockRune","power","rune"],["dockDash","power","swift"],["dockPotion","recipe","potion"],["touchHeavy","power","heavy"],["touchRune","power","rune"],["touchDash","power","swift"],["touchPotion","recipe","potion"],["touchInteract","settlement","map"]])applyArtIcon(document.getElementById(id)?.querySelector("[data-action-art]"),group,key);
}
function updateSkillArt(charId){
 for(const id of ["dockSkill","touchSkill"])applyArtIcon(document.getElementById(id)?.querySelector("[data-action-art]"),"skill",charId);
}
// The canvas previews and items consume the same atlas. If loading fails, old draw routines remain.
const artImages={};
if(typeof Image!=="undefined")for(const [group,a] of Object.entries(ART_ATLASES)){
 const img=new Image();artImages[group]=img;if(group==="settlement")img.onload=()=>{if(typeof mode!=="undefined"&&mode==="menu"&&menuTab==="village")renderVillageBuildings()};img.src="assets/art/"+a.file;
}
function drawAtlasCell(c,group,id,x,y,w,h){
 const a=artCell(group,id),im=a&&artImages[a.group];if(!im?.complete||!im.naturalWidth||!c?.drawImage)return false;
 const sw=im.naturalWidth/a.cols,sh=im.naturalHeight/a.rows;
 const inset=a.group==="biome"?0:.045;
 c.drawImage(im,(a.col+inset)*sw,(a.row+inset)*sh,sw*(1-2*inset),sh*(1-2*inset),x,y,w,h);return true;
}
