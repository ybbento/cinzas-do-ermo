"use strict";
// v1.3 – stance, practice, weapon proficiency. Profile schema remains v7,
// with a bounded optional map for each character and weapon.
const FIGHT_STYLES={
 edrik:{name:"Duelista do aço",desc:"Contra-ataques exercem +20% pressão. Aparo de 0,20 s.",pressure:1,counter:1.2,parry:.20,block:.65,drain:14,tempo:1,reach:0,tint:"#efcb91"},
 maura:{name:"Corte alquímico",desc:"A ruptura também inflige 28% do dano da arma como veneno. Aparo de 0,16 s.",pressure:.9,counter:1,parry:.16,block:.55,drain:16,tempo:1,reach:0,tint:"#c6dd9c"},
 lys:{name:"Dança da geada",desc:"Intervalo entre cortes 15% menor em movimento, com +12 alcance e ruptura de 128% do dano. Aparo de 0,17 s.",pressure:.85,counter:1,parry:.17,block:.55,drain:16,tempo:.85,reach:12,tint:"#adddf1"},
 orun:{name:"Muralha rúnica",desc:"Golpes exercem +25% pressão; bloqueia 80% do dano frontal e consome menos fôlego. Aparo de 0,23 s.",pressure:1.25,counter:1,parry:.23,block:.80,drain:10,tempo:1.08,reach:0,tint:"#ddd6c5"}
};
const WEAPON_XP_LEVELS=[0,12,35,75,125];
const WEAPON_XP_MAX=125;
const NEW_FORGE_RECIPES={spear:{marks:12,mat:"resin",count:2},greatsword:{marks:18,mat:"tooth",count:2},mace:{marks:15,mat:"salt",count:2}};
let practiceWeapon="equipped",practiceDrill="duel";
function fightStyle(p){return FIGHT_STYLES[p.charId]||FIGHT_STYLES.edrik}
function weaponId(p){const id=p.gearLook?.weapon?.template;return Object.hasOwn(COMBAT_WEAPONS,id)?id:"blade"}
function defaultWeaponMastery(){return Object.fromEntries(Object.keys(CHARACTERS).map(c=>[c,Object.fromEntries(Object.keys(COMBAT_WEAPONS).map(w=>[w,0]))]))}
function normalizeWeaponMastery(raw){const out=defaultWeaponMastery();for(const c of Object.keys(out))for(const w of Object.keys(out[c]))out[c][w]=safeInt(raw?.[c]?.[w],WEAPON_XP_MAX);return out}
function weaponRank(xp){let level=0;for(let i=1;i<WEAPON_XP_LEVELS.length;i++)if(xp>=WEAPON_XP_LEVELS[i])level=i;return level}
function weaponRankFor(p){return weaponRank(profile.weaponMastery?.[p.charId]?.[weaponId(p)]||0)}
function weaponDamageBonus(p){return 1+.02*(p.weaponRank||0)+(p.treeDamage||0)}
function weaponPressureBonus(p){return 1+.04*(p.weaponRank||0)+(p.treePressure||0)}
function initForgeCombat(r){const p=r.player,c=p.combat;p.weaponRank=weaponRankFor(p);
 Object.assign(c,{guardEnergy:100,guard: false,guardLeft:0,guardCd:0,guardSource:null,guardPulse:0});
 Object.assign(r.combatStats,{blocks:0,parries:0,executions:0,weaponXP:0});
}
function weaponUse(points=1){if(!run?.training&&run?.combatStats)run.combatStats.weaponXP=Math.min(30,run.combatStats.weaponXP+points)}
function settleWeaponMastery(r,win){
 const char=r.charId,id=weaponId(r.player),before=profile.weaponMastery[char][id];
 const gained=Math.min(WEAPON_XP_MAX-before,r.combatStats.weaponXP+(win&&r.combatStats.weaponXP>0?8:0));
 profile.weaponMastery[char][id]+=gained;return gained
}
function guardStart(source="keyboard",pulse=0){
 if(mode!=="playing"||!run||run.player.dash>0)return false;
 const p=run.player,c=p.combat;if(c.guard||c.guardCd>0||c.guardEnergy<10)return false;
 c.guard=true;c.guardLeft=fightStyle(p).parry;c.guardSource=source;c.guardPulse=pulse;
 // Guarding interrupts the automatic attack, not the separate dodge invulnerability.
 combatResetChain(p);return true
}
function guardRelease(source=null){
 const c=run?.player?.combat;if(!c||!c.guard||source&&c.guardSource!==source)return false;
 c.guard=false;c.guardLeft=0;c.guardSource=null;c.guardPulse=0;c.guardCd=Math.max(c.guardCd,.48);return true
}
function guardTick(p,dt){
 const c=p.combat;if(!c)return;c.guardCd=Math.max(0,c.guardCd-dt);
 if(c.guard){
  c.guardLeft=Math.max(0,c.guardLeft-dt);c.guardEnergy=Math.max(0,c.guardEnergy-fightStyle(p).drain*dt);
  if(c.guardPulse>0){c.guardPulse-=dt;if(c.guardPulse<=0)guardRelease()}
  if(c.guardEnergy<=0){guardRelease();c.guardCd=1.15;combatFeedback("GUARDA ESGOTADA",1)}
 }else if(c.guardCd<=0)c.guardEnergy=Math.min(100,c.guardEnergy+25*dt)
}
function guardImpact(n,x,y,eligible){
 const p=run.player,c=p.combat,style=fightStyle(p);if(!c.guard)return {mult:1};
 // The guard covers the forward hemisphere, based on input/last facing.
 const dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy),front=(dx*p.lastDir.x+dy*p.lastDir.y)/(d||1);
 if(d>18&&front<-.15)return {mult:1};
 if(eligible&&c.guardLeft>0&&c.guardEnergy>=9){
  c.guardEnergy-=9;c.guardLeft=0;c.counterLeft=COMBAT_RULES.counterWindow;p.heavyCd=0;
  run.combatStats.parries++;combatFeedback("APARO PERFEITO · CONTRA-ATAQUE",COMBAT_RULES.counterWindow);
  effect("guardFlash",p.x,p.y,{r:43,angle:Math.atan2(dy,dx),life:.55,color:"#efd49d"});particles(p.x,p.y,"#f3db9e",13,110);sfx("perfect");return {parried:true,mult:0}
 }
 const cost=10+Math.min(24,n*.36);
 if(c.guardEnergy<cost){c.guardEnergy=0;guardRelease();c.guardCd=1.1;combatFeedback("GUARDA ROMPIDA",1.3);return {mult:1}}
 c.guardEnergy-=cost;run.combatStats.blocks++;combatFeedback("BLOQUEIO · −"+Math.round(style.block*100)+"%",.85);
 effect("guardFlash",p.x,p.y,{r:35,angle:Math.atan2(dy,dx),life:.32,color:"#c9e0d5"});particles(p.x,p.y,"#c5dbc7",7,65);sfx("block");
 return {blocked:true,mult:1-style.block}
}
function executionTarget(p=run.player){
 let best=null,bd=Infinity;
 for(const e of run.enemies){if(e.dead||e.isBoss||e.transition>0||!(e.broken>0)||e.hp/e.maxhp>.28||!dungeonLOS(run.expedition,p,e))continue;
  const d=dist(p,e);if(d<=Math.min(135,p.range)+e.r&&d<bd){best=e;bd=d}
 }return best
}
function tryExecution(p){
 if(combatCounterReady(p))return false;
 const e=executionTarget(p);if(!e)return false;
 const a=Math.atan2(e.y-p.y,e.x-p.x),amount=(e.hp+1)/((MONSTERS[e.type].weak.steel??1)*COMBAT_RULES.exposed);
 p.heavyCd=p.heavyMax;animate(p,"execution",a,.65,7);p.anim.direction=1;p.anim.arc=1.4;
 effect("executionBlade",e.x,e.y,{angle:a,r:e.r+38,life:.68,color:"#ffce81"});run.screenShake=Math.max(run.screenShake,5);
 damage(e,amount,"steel",false);if(e.dead){run.combatStats.executions++;weaponUse(3);combatFeedback("EXECUÇÃO",1.3);sfx("finisher");return true}
 return true
}
function forgeCanCraft(id){
 const q=NEW_FORGE_RECIPES[id];return !!(q&&profile.gear.length<GEAR_CAP&&profile.marks>=q.marks&&profile.bag[q.mat]>=q.count);
}
function craftNewWeapon(id){
 if(!forgeCanCraft(id))return false;const q=NEW_FORGE_RECIPES[id];
 const a=awardGear([{template:id,rarity:"common"}]);if(!a.added.length)return false;
 profile.marks-=q.marks;profile.bag[q.mat]-=q.count;saveProfile();renderMenu();notify(GEAR[id].name+" forjada!");sfx("upgrade");return true
}
function weaponCraftHTML(){return '<section class="forge13"><h3>Armas da nova forja</h3><p>Forja uma arma comum ou descobre versões raras e lendárias nas caçadas.</p><div class="forge13-list">'+Object.entries(NEW_FORGE_RECIPES).map(([id,q])=>'<article>'+artIcon("gear",id,GEAR[id].icon)+'<div><b>'+GEAR[id].name+'</b><small>'+GEAR[id].desc+'</small><small>'+q.marks+' ✦ · '+q.count+' '+MATERIALS[q.mat].name+'</small></div><button class="tiny" data-craft-weapon="'+id+'" '+(forgeCanCraft(id)?"":"disabled")+'>Forjar</button></article>').join("")+'</div></section>'}
function weaponMasteryHTML(){const c=profile.character;return '<section class="forge13"><h3>Maestria de armas · '+CHARACTERS[c].name+'</h3><p>Acertos rendem até 30 pontos por caçada (+8 na vitória). Cada patente dá +2% de dano e +4% de pressão nos golpes da arma. Treino não rende pontos.</p><div class="weapon-mastery">'+Object.entries(COMBAT_WEAPONS).map(([id,w])=>{const xp=profile.weaponMastery[c][id],l=weaponRank(xp),next=WEAPON_XP_LEVELS[l+1]||WEAPON_XP_MAX,from=WEAPON_XP_LEVELS[l],fill=l===4?100:100*(xp-from)/(next-from);return '<article>'+artIcon("gear",id,GEAR[id].icon)+'<div><b>'+w.style+' · '+["Recruta","Aprendiz","Veterano","Mestre","Grão-mestre"][l]+'</b><small>'+xp+' / '+next+' pontos</small><div class="weapon-xp"><i style="width:'+fill+'%"></i></div></div></article>'}).join("")+'</div></section>'}
function practiceHTML(){return '<section class="forge13 training-card"><h3>Pátio dos Vigias</h3><p>Pratica combate em uma arena cercada de Pedra do Freixo. Sem custo, sem perder elixires ou salvar recompensas.</p><div class="practice-drills"><button class="tiny '+(practiceDrill==="dummy"?"on":"alt")+'" data-practice-drill="dummy">Alvo de madeira</button><button class="tiny '+(practiceDrill==="duel"?"on":"alt")+'" data-practice-drill="duel">Duelo contra sentinela</button></div><div class="practice-weapons">'+["equipped",...Object.keys(COMBAT_WEAPONS)].map(id=>'<button class="tiny '+(practiceWeapon===id?"on":"alt")+'" data-practice-weapon="'+id+'">'+(id==="equipped"?"Equipada":COMBAT_WEAPONS[id].style)+'</button>').join("")+'</div><button class="primary practice-start" data-action="practice">Entrar no treino</button><small>Armas de empréstimo comuns. Usa a interação para reiniciar o alvo.</small></section>'}
function trainingConfig(){return {kind:"training",tier:0,ancestor:null,curses:[],relic:null,bonus:0,hp:1,damage:1,speed:1,xp:1,rate:1,playerHP:1,potion:1,wave:1,bosses:0,nextBoss:Infinity,active:null,newRelics:[],notes:[],marks:0}}
function practiceGear(){const items=equippedGear();if(practiceWeapon==="equipped")return items;return [...items.filter(i=>GEAR[i.template].slot!=="weapon"),{id:"loan",template:practiceWeapon,rarity:"common",forge:0}]}
function makeTraining(r){
 r.training={drill:practiceDrill,weapon:practiceWeapon,respawn:0,falls:0};
 r.expedition={limit:{x:480,y:310},props:[],grid:new Map(),sites:[],visited:new Set(),opened:0,discovered:0,marks:0,trial:null,mapOpen:false,mapAt:-1,mapDirty:true};
}
function spawnPracticeTarget(){
 const r=run,p=r.player,drill=r.training.drill;
 const x=p.x>100?Math.max(-350,p.x-130):Math.min(350,p.x+130),y=clamp(p.y,-180,180);
 const e=spawn(drill==="dummy"?"husk":"elite",{x,y});e.practice=true;e.dummy=drill==="dummy";e.variant=null;
 e.hp=e.maxhp=drill==="dummy"?420:560;e.speed=drill==="dummy"?0:65;e.damage=13;e.xp=0;e.attackCd=.9;initPosture(e);return e
}
function resetPractice(){
 if(mode!=="playing"||!run?.training)return false;const r=run,p=r.player;
 r.enemies=[];r.enemyShots=[];r.projectiles=[];r.gems=[];r.effects=[];r.numbers=[];r.bossHazards=[];r.scarFragments=[];p.motion={x:0,y:0};p.lastIncoming=null;
 p.x=p.y=0;p.hp=p.maxhp;p.potions=3;p.inv=p.hitCd=p.dash=p.dashCd=p.heavyCd=p.skillCd=p.runeCd=p.attackCd=p.boltCd=p.wardCd=p.fireCd=p.venomCd=p.shield=p.critHealCd=0;p.anim=null;p.trail=[];guardRelease();p.combat.guardCd=0;p.combat.guardEnergy=100;p.combat.counterLeft=p.combat.dodgeLeft=0;p.deathGuard=false;combatResetChain(p);r.training.respawn=0;spawnPracticeTarget();toast("Treino reiniciado",1.2);return true
}
function practiceTick(r,dt){
 if(!r.training)return;
 if(r.player.hp<=0){r.training.falls++;resetPractice();toast("Recuperaste o fôlego · tenta novamente",2);return}
 if(!r.enemies.some(e=>!e.dead)){r.training.respawn+=dt;if(r.training.respawn>1.2){r.training.respawn=0;spawnPracticeTarget()}}
}
function finishPractice(r){
 // No settlement, quest, profile, stock, XP, reward or cloud save writes.
 r.resultAwarded=true;run=null;menuTab="village";setMode("menu");notify("Treino encerrado · "+r.combatStats.parries+" aparos · "+r.combatStats.blocks+" bloqueios · "+r.combatStats.executions+" execuções")
}
function practiceHUD(r){
 if(!r.training)return;
 $("contractHud").textContent="PÁTIO DOS VIGIAS";$("objective").textContent=r.training.drill==="duel"?"Pratica aparos contra a sentinela":"Pratica combos e ruptura no alvo";
 $("questHud").textContent="Treino livre · sem recompensas";$("worldHud").textContent="Sem custo · armas de empréstimo";
 for(const id of ["bountyHud","depthHud","eventHud"])$(id).textContent="";
 $("exploreText").textContent="G / LB · Reiniciar o alvo";$("mapLegend").textContent="Arena cercada";$("interactHint").classList.remove("hidden");$("interactBtn").textContent="Reiniciar treino";$("touchInteract").classList.remove("inactive");$("touchInteract").classList.add("ready");
}
function drawPracticeArena(c,r){
 if(!r.training)return;
 c.save();const l=r.expedition.limit;for(let x=-l.x;x<=l.x;x+=32)for(const y of [-l.y,l.y]){line(c,x,y-12,x,y+12,"#9c7a50",4);line(c,x,y-5,x+32,y-5,"#64533a",4)}
 for(let y=-l.y;y<=l.y;y+=32)for(const x of [-l.x,l.x]){line(c,x,y-12,x,y+12,"#9c7a50",4);line(c,x,y,x,y+32,"#64533a",4)}
 c.strokeStyle="#e2bb7880";c.lineWidth=2;c.setLineDash([10,8]);c.beginPath();c.arc(0,0,175,0,Math.PI*2);c.stroke();c.setLineDash([]);
 c.fillStyle="#e6cba4";c.font="600 13px system-ui";c.textAlign="center";c.fillText("PÁTIO DE TREINAMENTO",0,-205);c.restore()
}
function drawPracticeDummy(c,e){c.save();c.translate(e.x,e.y);ell(c,0,10,24,9,"#050b08aa");line(c,0,-42,0,13,"#9a7650",9);line(c,-17,11,17,11,"#5c442d",6);line(c,-24,-24,24,-24,"#8f6a43",8);circle(c,0,-24,22,e.flash>0?"#e2bd81":"#b28a52");circle(c,0,-24,15,"#6f4734");circle(c,0,-24,8,"#d6be89");circle(c,0,-24,4,"#7b3f32");c.restore();const y=creatureTop(e);c.fillStyle="#111811";c.fillRect(e.x-23,y,46,4);c.fillStyle="#b8755a";c.fillRect(e.x-23,y,46*clamp(e.hp/e.maxhp,0,1),4)}
function guardHUD(r){
 const p=r.player,c=p.combat,energy=Math.round(c.guardEnergy);$("guardEnergy").textContent=energy+"%";$("guardFill").style.width=energy+"%";
 $("guardStyle").textContent=fightStyle(p).name+" · "+combatWeapon(p).style+" "+["I","II","III","IV","V"][p.weaponRank||0];
 $("guardText").textContent=c.guard?(c.guardLeft>0?"Aparo":"Bloqueando"):c.guardCd>0?"Recupera":"Pronto";
 for(const id of ["dockGuard","touchGuard"]){$(id).classList.toggle("guarding",c.guard);$(id).classList.toggle("guard-low",energy<15)}
 const canExecute=p.heavyCd<=0&&!combatCounterReady(p)&&!!executionTarget(p);
 for(const id of ["dockHeavy","touchHeavy"])$(id).classList.toggle("execute-ready",canExecute);
 if(canExecute){$("heavyName").textContent="Execução";$("heavyText").textContent="Executar!";$("touchHeavy").querySelector("small").textContent="Executar";$("dockHeavy").setAttribute("aria-label","Execução disponível");$("touchHeavy").setAttribute("aria-label","Execução disponível")}
 practiceHUD(r)
}
function drawGuard(c,p){
 const q=p.combat;if(!q?.guard)return;const a=Math.atan2(p.lastDir.y,p.lastDir.x),r=30;
 c.save();c.strokeStyle=q.guardLeft>0?"#f7df9f":"#acd8c6";c.lineWidth=q.guardLeft>0?4:2.6;c.beginPath();c.arc(p.x,p.y,r,a-1.7,a+1.7);c.stroke();c.restore()
}
function bindGuard(id){
 const b=$(id);let pressed=null;
 b.addEventListener("pointerdown",e=>{if(mode!=="playing"||e.button!==0&&e.pointerType==="mouse")return;e.preventDefault();pressed=e.pointerId;b.setPointerCapture?.(e.pointerId);guardStart(id)});
 for(const ev of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(ev,e=>{if(pressed===e.pointerId){pressed=null;guardRelease(id)}});
 b.onclick=e=>{if(!e||e.detail===0)guardStart(id,.65)}
}
