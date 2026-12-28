"use strict";
// v0.9 — Breu Encantado. All persistent additions are optional in the v7 save.
const VARIANTS={
 fury:{name:"Furioso",symbol:"▲",color:"#f4a066",desc:"+30% velocidade, +35% dano. Evita o alcance."},
 iron:{name:"Blindado",symbol:"◆",color:"#bdd2ed",desc:"+65% vitalidade. Mantém o dano elemental."},
 regen:{name:"Regenerante",symbol:"✚",color:"#a9e7a1",desc:"Recupera 7% da vida máxima por segundo após 2,5 s sem sofrer dano."},
 volatile:{name:"Volátil",symbol:"✷",color:"#f5a1e7",desc:"Explode em uma área marcada 1,1 s após morrer. Esquiva para fora."}
};
const DEPTH_MODS={
 frenzy:{name:"Caçada frenética",desc:"Criaturas +22% velocidade.",speed:1.22},
 carapace:{name:"Carapaça abissal",desc:"Criaturas +28% vitalidade.",hp:1.28},
 drain:{name:"Sede de sangue",desc:"Elixires curam 30% menos.",potion:.70},
 swarm:{name:"Ecos corrompidos",desc:"55% das criaturas comuns são variantes.",variants:.55},
 wrath:{name:"Ira subterrânea",desc:"Criaturas +25% dano.",damage:1.25}
};
const AFFIXES={
 brutal:{name:"Brutal",slot:"weapon",stats:{damage:5}},
 swift:{name:"Veloz",slot:"weapon",stats:{intervalCut:.07}},
 runic:{name:"Rúnico",slot:"weapon",stats:{runePower:12}},
 sturdy:{name:"Robusto",slot:"armor",stats:{maxhp:16}},
 guarded:{name:"Guardião",slot:"armor",stats:{defense:.045}},
 light:{name:"Leve",slot:"armor",stats:{speed:9}},
 keen:{name:"Perspicaz",slot:"charm",stats:{crit:.045}},
 renewal:{name:"Revigorante",slot:"charm",stats:{heal:.35}},
 magnetic:{name:"Magnético",slot:"charm",stats:{magnet:20}}
};
const ENCHANTS={
 ember:{name:"Selo da Brasa",slot:"weapon",mat:"resin",stats:{damage:3, runePower:5}},
 shelter:{name:"Selo da Pedra",slot:"armor",mat:"salt",stats:{maxhp:9,defense:.025}},
 twilight:{name:"Selo do Crepúsculo",slot:"charm",mat:"essence",stats:{crit:.025,abilityCut:.035}}
};
const FAMILIARS={
 crow:{name:"Corvo de Cinzas",symbol:"✦",color:"#c9adf4",wins:0,desc:"Ataca à distância com dano arcano a cada 2,4 s.",cd:2.4,range:330},
 hound:{name:"Cão do Breu",symbol:"◆",color:"#edb087",wins:1,desc:"Investida de aço a cada 2 s em inimigos próximos.",cd:2,range:155},
 wisp:{name:"Fagulha Rúnica",symbol:"◈",color:"#9fe1d5",wins:3,desc:"Protege por 1,5 s e restaura 4 HP a cada 8 s se houver perigo.",cd:8,range:210}
};
function normalizeDepths(p){
 const a=p?.depths;
 return {familiar:Object.hasOwn(FAMILIARS,a?.familiar)&&p.wins>=FAMILIARS[a.familiar].wins?a.familiar:null,
  variants:Object.fromEntries(Object.keys(VARIANTS).map(id=>[id,safeInt(a?.variants?.[id])])),
  clears:{crypt:safeInt(a?.clears?.crypt),forge:safeInt(a?.clears?.forge)},chests:safeInt(a?.chests)};
}
function normalizeAffixes(i){
 const slot=GEAR[i.template].slot,limit=rankOf(i.rarity)>=3?2:rankOf(i.rarity)>=1?1:0;
 const affixes=Array.isArray(i.affixes)?[...new Set(i.affixes.filter(id=>Object.hasOwn(AFFIXES,id)&&AFFIXES[id].slot===slot))].slice(0,limit):[];
 const enchant=Object.hasOwn(ENCHANTS,i.enchant?.id)&&ENCHANTS[i.enchant.id].slot===slot&&safeInt(i.enchant.level,3)>0?{id:i.enchant.id,level:safeInt(i.enchant.level,3)}:null;
 return {affixes,enchant}
}
function rollAffixes(i){
 const rank=rankOf(i.rarity),n=rank>=3?2:rank>=2?1:rank===1&&Math.random()<.4?1:0,options=Object.keys(AFFIXES).filter(id=>AFFIXES[id].slot===GEAR[i.template].slot),a=[];
 for(let k=0;k<n;k++)a.push(options.splice(Math.floor(Math.random()*options.length),1)[0]);
 return {...i,affixes:a}
}
function itemExtraStats(i,stats){
 const {affixes,enchant}=normalizeAffixes(i);
 for(const id of affixes)for(const[k,v]of Object.entries(AFFIXES[id].stats))stats[k]=(stats[k]||0)+v;
 if(enchant)for(const[k,v]of Object.entries(ENCHANTS[enchant.id].stats))stats[k]=(stats[k]||0)+v*enchant.level;
 return stats
}
function extraGearHTML(i){
 const {affixes,enchant}=normalizeAffixes(i);
 return (affixes.length?'<p class="affix-line">✦ '+affixes.map(id=>AFFIXES[id].name).join(" · ")+'</p>':'')+(enchant?'<p class="enchant-line">◈ '+ENCHANTS[enchant.id].name+' '+enchant.level+'/3</p>':'')
}
function enchantCost(i){const id=Object.keys(ENCHANTS).find(k=>ENCHANTS[k].slot===GEAR[i.template].slot),n=(i.enchant?.level||0)+1;return{id,n,marks:6+n*4+rankOf(i.rarity)*2,mat:ENCHANTS[id].mat,count:n+1}}
function canEnchant(i){if(!i||i.enchant?.level>=3)return false;const cost=enchantCost(i);return profile.marks>=cost.marks&&profile.bag[cost.mat]>=cost.count}
function enchantGear(id){
 if(mode!=="menu")return false;const i=profile.gear.find(x=>x.id===id);if(!canEnchant(i))return false;
 const c=enchantCost(i);profile.marks-=c.marks;profile.bag[c.mat]-=c.count;i.enchant={id:c.id,level:c.n};saveProfile();renderMenu();notify(ENCHANTS[c.id].name+" · nível "+c.n);sfx("upgrade");return true
}
let forgeView="reinforce";
function forgeHTML(){return '<div class="forge-switch"><button class="tiny '+(forgeView==="reinforce"?"on":"alt")+'" data-forgeview="reinforce">Reforçar armas</button><button class="tiny '+(forgeView==="enchant"?"on":"alt")+'" data-forgeview="enchant">Encantar equipamentos</button></div>'+(forgeView==="enchant"?enchantHTML():weaponCraftHTML()+weaponMasteryHTML()+forgeWeaponHTML())}
function switchForgeView(view){if(!["reinforce","enchant"].includes(view))return;forgeView=view;$("journalBody").scrollTop=0;renderMenu()}
function enchantHTML(){
 let h='<section class="depth-panel"><h3>Encantamentos</h3><p class="section-note">Aplica até três níveis de um selo conforme o tipo do equipamento. O reforço e os afixos permanecem.</p>';
 for(const i of [...profile.gear].sort((a,b)=>Number(profile.equipped[GEAR[b.template].slot]===b.id)-Number(profile.equipped[GEAR[a.template].slot]===a.id)||rankOf(b.rarity)-rankOf(a.rarity))){
  const c=enchantCost(i),n=i.enchant?.level||0,d=ENCHANTS[c.id],g=GEAR[i.template];
  h+='<article class="depth-card" style="--tone:'+RARITIES[i.rarity].color+'"><div class="depth-card-head"><h4>'+artIcon("gear",i.template,g.icon,"recipe-icon")+' '+g.name+'</h4><small>'+RARITIES[i.rarity].name+' · '+n+'/3</small></div>'+extraGearHTML(i)+'<p>'+d.name+' · '+statsLabel(i)+(n<3?'<br>Próximo: '+statsLabel({...i,enchant:{id:c.id,level:c.n}}):'')+'</p>'+(n<3?'<div class="depth-card-foot"><small>'+c.marks+' ✦ · '+c.count+' '+MATERIALS[c.mat].name+'</small><button class="tiny" data-enchant="'+i.id+'" '+(canEnchant(i)?'':'disabled')+'>Encantar '+c.n+'</button></div>':'<small>Encantamento máximo</small>')+'</article>'
 }
 return h+'</section>'
}
function chooseFamiliar(id){if(mode!=="menu"||id!=="none"&&(!Object.hasOwn(FAMILIARS,id)||profile.wins<FAMILIARS[id].wins))return false;profile.depths.familiar=id==="none"||profile.depths.familiar===id?null:id;saveProfile();renderMenu();return true}
function familiarHTML(){
 let h='<section class="depth-panel familiar-panel"><h3>Familiares de combate</h3><p class="section-note">Leva um companheiro. Ele segue o vigia e usa seu poder automaticamente.</p>';
 for(const[id,d]of Object.entries(FAMILIARS)){const locked=profile.wins<d.wins,active=profile.depths.familiar===id;h+='<article class="depth-card familiar-card '+(active?'chosen':'')+'" style="--tone:'+d.color+'">'+artIcon("settlement",id,d.symbol,"familiar-emblem familiar-painted")+'<div><h4>'+d.name+'</h4><p>'+d.desc+'</p><button class="tiny '+(active?'on':'alt')+'" data-familiar="'+id+'" '+(locked?'disabled':'')+'>'+(locked?'Libera com '+d.wins+(d.wins===1?' vitória':' vitórias'):active?'Dispensar':'Levar à caçada')+'</button></div></article>'}
 return h+'</section>'
}
function variantHTML(){return '<section class="depth-panel"><h3>Variantes corrompidas</h3><p class="section-note">A corrupção fortalece criaturas comuns ao longo da partida. A cor e o símbolo indicam o poder especial.</p>'+Object.entries(VARIANTS).map(([id,d])=>'<article class="depth-card variant-card" style="--tone:'+d.color+'"><div class="depth-card-head"><h4>'+d.symbol+' '+d.name+'</h4><small>'+profile.depths.variants[id]+' abates</small></div><p>'+d.desc+'</p></article>').join("")+'</section>'}
function depthModifiers(id,sequence){
 const pool=Object.keys(DEPTH_MODS),rng=seeded((sequence+17)*19231+(id==="forge"?931:113));const a=pool.splice(Math.floor(rng()*pool.length),1)[0];return[a,pool[Math.floor(rng()*pool.length)]]
}
function augmentDepthConfig(opt){if(opt.kind!=="depths")return opt;opt.mods=depthModifiers(selected,profile.runs);opt.bonus+=.5;for(const id of opt.mods){const d=DEPTH_MODS[id];for(const key of ["speed","hp","damage","potion"])opt[key]*=d[key]||1}return opt}
function depthsHTML(){
 const eg=profile.endgame,a=endConfig(),locked=eg.unlocked<1;
 return '<section class="depth-panel"><h3>Provações das profundezas</h3><p class="section-note">Vence o primeiro contrato para liberar. Cada expedição gera duas condições aleatórias, mantém três selos e garante item épico ou lendário ao derrotar o guardião. +50% no multiplicador de marcas.</p>'+["crypt","forge"].map(id=>{const active=a.kind==="depths"&&selected===id,mods=depthModifiers(id,profile.runs);return '<article class="depth-card '+(active?'chosen':'')+'" style="--tone:#caa1ea"><div class="depth-card-head"><h4>'+CONTRACTS[id].name+'</h4><small>'+profile.depths.clears[id]+' concluídas</small></div><div class="modifier-list">'+mods.map(k=>'<div><b>'+DEPTH_MODS[k].name+'</b><span>'+DEPTH_MODS[k].desc+'</span></div>').join("")+'</div><button class="tiny '+(active?'on':'alt')+'" data-depths="'+id+'" '+(locked||active?'disabled':'')+'>'+(locked?'Bloqueada':active?'Selecionada':'Iniciar provação')+'</button></article>'}).join("")+'</section>'
}
function applyVariant(e,id,r){
 if(e.isBoss||!Object.hasOwn(VARIANTS,id)||e.variant)return false;e.variant=id;e.variantLastHit=r.t;e.xp*=1.5;
 if(id==="fury"){e.speed*=1.30;e.damage*=1.35}
 if(id==="iron"){e.maxhp*=1.65;e.hp=e.maxhp;if(e.postureMax)initPosture(e)}
 return true
}
function variantSpawn(e,r,forced=null){
 if(e.isBoss||!r.depths)return;if(forced){applyVariant(e,forced,r);return}
 if(e.type==="elite")return;
 const chance=r.endgame.mods?.includes("swarm")?.55:r.endgame.kind==="depths"?.32:r.t>=40?Math.min(.25,.09+r.endgame.tier*.045+r.t*.0002):0;
 if(hash(e.id,14,r.worldSeed)<chance){const ids=Object.keys(VARIANTS);applyVariant(e,ids[Math.floor(hash(e.id,29,r.worldSeed)*ids.length)],r)}
}
function variantDeath(e,r){
 if(!e.variant)return;r.depths.kills[e.variant]=(r.depths.kills[e.variant]||0)+1;
 if(e.variant==="volatile"&&r.depths.blasts.length<16){r.depths.blasts.push({x:e.x,y:e.y,r:82,left:1.1,damage:Math.max(12,e.damage*1.2)});effect("danger",e.x,e.y,{r:82,life:1.1})}
}
function variantTick(r,dt){
 for(const e of r.enemies)if(!e.dead&&e.variant==="regen"&&r.t-e.variantLastHit>=2.5)e.hp=Math.min(e.maxhp,e.hp+e.maxhp*.07*dt);
 for(const b of r.depths.blasts){b.left-=dt;if(b.left<=0){effect("volatileBlast",b.x,b.y,{r:b.r,life:.5,type:"fire"});particles(b.x,b.y,VARIANTS.volatile.color,16,145);combatThreat(b.damage,b.x,b.y,q=>dist(b,q)<b.r+r.player.r&&dungeonLOS(r.expedition,b,q),"fire")}}
 r.depths.blasts=r.depths.blasts.filter(b=>b.left>0)
}
function initDepths(r){
 const fid=profile.depths.familiar;r.depths={kills:{},chests:0,blasts:[],trial:null,notes:[],familiar:fid?{id:fid,x:r.player.x-40,y:r.player.y+25,r:8,cd:.5,anim:0,dir:0}:null};
 const m=r.expedition;
 if(m.dungeon){const a=m.rooms.find(a=>a.type==="treasure");if(a){const s=m.sites.find(s=>s.type==="treasure"&&s.x===a.x&&s.y===a.y);if(s)s.type="cursedChest"}}else{const chests=m.sites.filter(s=>s.type==="chest");if(chests.length>1)chests.at(-1).type="cursedChest"}
}
function openCursedChest(s){
 const r=run,m=r.expedition;if(r.depths.trial){toast("Termina a provação anterior",2);return false}
 s.done=true;if(!s.seen){s.seen=true;m.discovered++}m.opened++;m.mapDirty=true;
 const pool=r.contract.roster.filter(([id])=>!MONSTERS[id].secret&&!MONSTERS[id].ancestral),ids=Object.keys(VARIANTS),guards=[];
 for(let i=0;i<3;i++){
  const type=pool[i%pool.length][0],rad=MONSTERS[type].r;let pos=null;
  for(let k=0;k<24;k++){const a=i*2.094+k*2.399,rz=80+Math.floor(k/8)*35;const q={x:s.x+Math.cos(a)*rz,y:s.y+Math.sin(a)*rz};if(isClear(m,q.x,q.y,rad)&&dungeonLOS(m,s,q)&&dist(q,r.player)>50&&guards.every(g=>dist(q,g)>rad+g.r+8)){pos=q;break}}
  const e=spawn(type,pos||{x:s.x,y:s.y});if(e.variant){e.variantLastHit=r.t}else applyVariant(e,ids[(i+Math.floor(r.worldSeed%ids.length))%ids.length],r);guards.push(e)
 }
 r.depths.trial={guards,end:r.t+28};effect("skillRing",s.x,s.y,{r:110,life:1,type:"arcane"});particles(s.x,s.y,"#c9a1f2",26,120);toast("BAÚ AMALDIÇOADO · derrota os 3 guardiões em 28 s!",4);updateHud();return true
}
function depthTick(r,dt){
 variantTick(r,dt);const t=r.depths.trial;
 if(t){if(t.guards.every(e=>e.dead)&&r.t<=t.end){r.depths.trial=null;r.depths.chests++;r.expedition.marks+=9;const item=rollGear("boss",r.contractId);addGearLoot(rollAffixes({...item,rarity:rankOf(item.rarity)<3?"epic":item.rarity}));addLoot("essence",2);r.depths.notes.push("Baú amaldiçoado purificado · +9 marcas");toast("MALDIÇÃO ROMPIDA · equipamento e 9 marcas!",4);sfx("upgrade")}
 else if(r.t>t.end||t.guards.some(e=>!e.dead&&!r.enemies.includes(e))){r.depths.trial=null;r.depths.notes.push("Baú amaldiçoado · provação perdida");toast("A maldição selou o tesouro.",3)}}
 familiarTick(r,dt)
}
function familiarTick(r,dt){
 const f=r.depths.familiar;if(!f)return;const p=r.player,d=FAMILIARS[f.id],t=r.t;f.cd=Math.max(0,f.cd-dt);f.anim=Math.max(0,f.anim-dt);
 const a=t*.65+(f.id==="crow"?1.2:2.5),q={x:p.x+Math.cos(a)*53,y:p.y+Math.sin(a)*39},dd=dist(f,q);
 if(dist(f,p)>125||!isClear(r.expedition,f.x,f.y,7)){f.x=p.x;f.y=p.y}
 else if(dd>1){f.dir=Math.atan2(q.y-f.y,q.x-f.x);moveSolid(f,(q.x-f.x)*Math.min(1,dt*6),(q.y-f.y)*Math.min(1,dt*6),r.expedition)}
 if(f.cd>0)return;const e=nearest(d.range,p);if(!e||!dungeonLOS(r.expedition,f,e))return;f.cd=d.cd;f.anim=.42;f.attackTo={x:e.x,y:e.y};
 if(f.id==="wisp"){p.shield=Math.max(p.shield,1.5);p.hp=Math.min(p.maxhp,p.hp+4);effect("familiarWard",p.x,p.y,{r:57,life:.65,type:"salt"});particles(p.x,p.y,d.color,10,55)}
 else{const a=Math.atan2(e.y-f.y,e.x-f.x);f.dir=a;effect("familiarStrike",f.x,f.y,{r:dist(f,e),angle:a,life:.35,type:f.id==="crow"?"arcane":"steel",color:d.color});damage(e,f.id==="crow"?12+p.runePower*.18:13+p.damage*.55,f.id==="crow"?"arcane":"steel");particles(e.x,e.y,d.color,8,105)}
}
function settleDepths(r,win){
 const a=profile.depths;for(const[id,n]of Object.entries(r.depths.kills))a.variants[id]=(a.variants[id]||0)+n;a.chests+=r.depths.chests;
 if(win&&r.endgame.kind==="depths"){a.clears[r.contractId]++;const item=rollGear("boss",r.contractId);addGearLoot(rollAffixes({...item,rarity:rankOf(item.rarity)<3?"epic":item.rarity}));r.depths.notes.push("Provação vencida · equipamento épico ou superior · +12 marcas");return 12}
 return 0
}
function depthHUD(r){
 const t=r.depths.trial,f=r.depths.familiar,mods=r.endgame.mods;
 if(t)$("exploreText").textContent="Baú: "+t.guards.filter(e=>e.dead).length+"/3 · "+Math.max(0,Math.ceil(t.end-r.t))+"s";
 $("depthHud").textContent=(mods?mods.map(id=>DEPTH_MODS[id].name).join(" · "):"")+(f?(mods?" · ":"")+FAMILIARS[f.id].symbol+" "+FAMILIARS[f.id].name:"");
}
function drawVariant(c,e){
 if(!e.variant)return;const d=VARIANTS[e.variant],t=run.t;c.save();c.translate(e.x,e.y);const r=e.r*1.34;
 ell(c,0,4,r,r*.5,d.color+"25");c.strokeStyle=d.color;c.lineWidth=2;c.setLineDash([4,5]);c.beginPath();c.ellipse(0,4,r,r*.53,0,t,6.283+t);c.stroke();c.setLineDash([]);if(visualDetail())shine(c,0,0,r*1.8,d.color,.12);
 c.restore()
}
function drawVariantMarker(c,e){if(!e.variant)return;const d=VARIANTS[e.variant],y=creatureTop(e)-9;c.save();c.font="bold 13px system-ui";c.textAlign="center";c.strokeStyle="#101318";c.lineWidth=4;c.strokeText(d.symbol,e.x,y);c.fillStyle=d.color;c.fillText(d.symbol,e.x,y);c.restore()
}
function drawFamiliar(c,r){
 const f=r.depths.familiar;if(!f)return;const d=FAMILIARS[f.id],bounce=reduced?0:Math.sin(r.t*9)*2,attack=f.anim>0?Math.sin(f.anim/.42*Math.PI):0;c.save();const leap=f.id==="hound"&&f.attackTo?attack*.87:0;c.translate(f.x+(f.attackTo?(f.attackTo.x-f.x)*leap:0),f.y+(f.attackTo?(f.attackTo.y-f.y)*leap:0));ell(c,0,6,14,5,"#070b0bb0");shine(c,0,-4,28,d.color,.20+attack*.18);c.rotate(f.dir);
 if(f.id==="crow"){
  c.translate(0,-13+bounce);const wing=(reduced?0:Math.sin(r.t*16))*(7+attack*3);poly(c,[[-3,-2],[-12,-9-wing],[-23,-10-wing],[-18,-5-wing],[-20,-3-wing],[-12,1],[-3,3]],"#51415f","#af99cb",1.1);poly(c,[[-4,0],[-12,9+wing],[-23,10+wing],[-17,4+wing],[-20,3+wing],[-11,0]],"#312a3b","#8570a1",1.1);ell(c,-2,0,10,4.8,"#2b2535");poly(c,[[-8,-1],[-18,-4],[-21,0],[-15,4],[-8,3]],"#44394f","#83739c",.8);circle(c,7,-1.5,4.6,"#4c4058");poly(c,[[10,-3],[17,-.5],[11,1]],"#c9a76e","#33262c",.6);circle(c,8,-3,1.6,d.color)
 }else if(f.id==="hound"){
  const gait=reduced?0:Math.sin(r.t*13);c.translate(0,-5+bounce*.5);for(const v of [-8,6])line(c,v,3,v+gait*3,9,"#302a29",4);ell(c,-4,0,13,7,"#322727");poly(c,[[6,-6],[8,-12],[12,-5],[16,-3],[19,1],[10,3],[5,1]],"#60473b","#231f22",1.5);line(c,-14,0,-22,-5+gait*2,"#533d32",3);circle(c,13,-4,1.8,d.color);line(c,4,-6,3,5,d.color,1.6)
 }else{
  c.rotate(r.t*1.4);const z=10+attack*5;poly(c,[[0,-z],[z*.68,0],[0,z],[-z*.68,0]],"#b8ebe1","#ebfff3",1.3);c.strokeStyle=d.color;c.beginPath();c.arc(0,0,z+6,0,6.283);c.stroke();for(let i=0;i<3;i++){const a=i*2.094;circle(c,Math.cos(a)*(z+7),Math.sin(a)*(z+7),2,d.color)}
 }
 c.restore()
}
function drawDepthFX(c,e){
 if(!visualDetail()&&!["familiarStrike","familiarWard","volatileBlast"].includes(e.kind))return;
 const f=clamp(e.t/e.life,0,1),alpha=1-f,rad=e.r||45,col=e.color||DAMAGE_TYPES[e.type]?.color||"#e8c48e";
 if(!["familiarStrike","familiarWard","volatileBlast","rune","skillRing","skillBurst","heavy","rift","solar","embers","crownPulse"].includes(e.kind))return;
 c.save();c.translate(e.x,e.y);c.globalAlpha=alpha;
 if(e.kind==="familiarStrike"){c.rotate(e.angle);const end=rad*Math.min(1,f*2.8);line(c,0,0,end,0,col,6*alpha+1);line(c,0,0,end,0,"#f4edde",1.4);for(let i=0;i<4;i++){const x=end*i/4;poly(c,[[x,-5],[x+9,0],[x,5],[x+3,0]],col)}}
 else if(["heavy","rift","solar","skillBurst"].includes(e.kind)){c.rotate(e.angle||0);const z=rad*(.7+.32*f);for(let i=0;i<3;i++){c.strokeStyle=i===0?"#fff1cd":col;c.lineWidth=2.6-i*.65;c.beginPath();c.arc(0,0,z-i*7,-1.5+f*.4,1.35-f*.25);c.stroke()}}
 else {const z=rad*(.32+.68*f);c.strokeStyle=e.kind==="volatileBlast"?"#eca7da":col;c.lineWidth=2;c.beginPath();c.arc(0,0,z,0,6.283);c.stroke();for(let i=0;i<8;i++){const a=i*Math.PI/4+f*.85,x=Math.cos(a)*z,y=Math.sin(a)*z;poly(c,[[x,y-5],[x+3,y],[x,y+5],[x-3,y]],c.strokeStyle)}if(visualDetail()){c.globalAlpha=alpha*.32;c.beginPath();c.arc(0,0,z*.72,0,6.283);c.stroke()}}
 c.restore()
}

function renderFamiliarPortraits(){
 for(const can of document.querySelectorAll("[data-familiar-portrait]")){const id=can.dataset.familiarPortrait,c=can.getContext("2d");if(!c||!Object.hasOwn(FAMILIARS,id))continue;c.clearRect(0,0,can.width,can.height);c.save();c.translate(can.width/2,can.height*.61);c.scale(2.3,2.3);drawFamiliar(c,{t:.7,depths:{familiar:{id,x:0,y:0,dir:-.2,anim:0}}});c.restore()}
}
