"use strict";
// v1.2: all timing is in simulation seconds; nothing is added to the save.
const COMBAT_RULES=Object.freeze({comboWindow:2.1,perfectWindow:.16,counterWindow:1.4,breakNormal:2.0,breakBoss:1.1,exposed:1.25,guard:.82});
const COMBO_STEPS=[
 {name:"Corte",power:1,pressure:13,life:.29,arc:1.68,force:9},
 {name:"Reverso",power:1.10,pressure:17,life:.32,arc:1.72,force:10},
 {name:"Ruptura",power:1.45,pressure:31,life:.42,arc:2.02,force:22}
];
const COMBAT_WEAPONS={
 blade:{style:"Espada",pressure:1,arc:1,speed:1,wind:1},
 sabre:{style:"Sabre",pressure:.86,arc:1.04,speed:.9,wind:-1},
 fang:{style:"Presa",pressure:.85,arc:.89,speed:.88,wind:1},
 runeaxe:{style:"Machado",pressure:1.32,arc:1.13,speed:1.13,wind:1},
 spear:{style:"Lança",pressure:.9,arc:.48,speed:.88,wind:1,tempo:.94,reach:24,thrust:true},
 greatsword:{style:"Espadão",pressure:1.28,arc:1.18,speed:1.25,wind:-1,tempo:1.23,reach:6},
 mace:{style:"Maça",pressure:1.55,arc:.85,speed:1.13,wind:1,tempo:1.13,reach:-12}
};
function combatWeapon(p){return COMBAT_WEAPONS[p.gearLook?.weapon?.template]||COMBAT_WEAPONS.blade}
function initCombat(r){
 r.player.combat={chain:0,chainLeft:0,dodgeLeft:0,dodgeUsed:false,dodgeOrigin:null,dashDir:null,counterLeft:0,feedback:"",feedbackLeft:0};
 r.combatStats={combos:0,breaks:0,perfects:0,counters:0};initForgeCombat(r);
}
function combatTick(p,dt){
 const c=p.combat;if(!c)return;
 for(const k of ["chainLeft","dodgeLeft","counterLeft","feedbackLeft"])c[k]=Math.max(0,c[k]-dt);
 if(c.chainLeft<=0)c.chain=0;
}
function combatFeedback(text,life=1.2){const c=run.player.combat;if(!c)return;c.feedback=text;c.feedbackLeft=life}
function combatResetChain(p){if(p.combat){p.combat.chain=0;p.combat.chainLeft=0}}
function combatComboStep(p){return p.combat?.chain||0}
function combatComboHit(p,step){
 const c=p.combat;if(!c)return;c.chain=(step+1)%3;c.chainLeft=COMBAT_RULES.comboWindow;
 if(step===2){run.combatStats.combos++;combatFeedback("COMBO · RUPTURA",1.05)}
}
function combatGuardType(e){return e.variant==="iron"||tacticRole(e)==="heavy"}
function initPosture(e){
 const scale=Math.sqrt(Math.max(1,e.maxhp));
 e.postureMax=Math.round(e.isBoss?clamp(92+scale*2.5,130,245):clamp(24+scale*3,38,108)*(combatGuardType(e)?1.35:1));
 e.posture=0;e.postureDelay=0;e.broken=0;e.postureImmune=0;e.impact=0;
}
function postureGuard(e){return combatGuardType(e)&&!e.isBoss&&!e.broken&&e.state==="walk"&&e.posture<e.postureMax*.65}
function combatDamageScale(e,kind,impact){
 if(e.broken>0)return COMBAT_RULES.exposed;
 return impact>0&&kind==="steel"&&postureGuard(e)?COMBAT_RULES.guard:1;
}
function postureHit(e,pressure,kind){
 if(!pressure||e.dead||e.hp<=0||e.transition>0||e.broken>0||e.postureImmune>0)return;
 if(!e.postureMax)initPosture(e);
 const weakness=MONSTERS[e.type].weak[kind]??1;
 e.impact=.15;e.posture=Math.min(e.postureMax,e.posture+pressure*clamp(weakness,.65,1.45));e.postureDelay=1.5;
 if(e.posture<e.postureMax)return;
 e.broken=e.isBoss?COMBAT_RULES.breakBoss:COMBAT_RULES.breakNormal;
 e.postureImmune=e.broken+(e.isBoss?2.3:.65);
 if(e.state==="windup")run.bossHazards=run.bossHazards.filter(h=>h.attackOwner!==e.id||h.fired);
 e.state="walk";e.attackTime=0;e.swing=0;e.attackCd=Math.max(e.attackCd,e.broken+.4);
 // Existing telegraphs of cancelled wind-ups are explicitly removed. Already-fired hazards remain.
 run.effects=run.effects.filter(a=>a.attackOwner!==e.id);
 run.combatStats.breaks++;combatFeedback(e.isBoss?"POSTURA DO CHEFE QUEBRADA":"POSTURA QUEBRADA");
 effect("postureBreak",e.x,e.y,{r:e.r+19,life:.65});
 particles(e.x,e.y,"#edc783",e.isBoss?18:9,115);
 if(run.numbers.length<100)run.numbers.push({x:e.x,y:creatureTop(e)-11,txt:"RUPTURA",t:0,life:.85,color:"#ffe2a6",bold:true});
 run.screenShake=Math.max(run.screenShake,e.isBoss?4:2);sfx("posture");
}
function postureTick(e,dt){
 if(!e.postureMax)initPosture(e);
 e.impact=Math.max(0,e.impact-dt);e.postureImmune=Math.max(0,e.postureImmune-dt);
 if(e.broken>0){e.broken=Math.max(0,e.broken-dt);if(e.broken===0){e.posture=0;e.postureDelay=0}return e.broken>0}
 e.postureDelay=Math.max(0,e.postureDelay-dt);
 if(e.postureDelay<=0)e.posture=Math.max(0,e.posture-e.postureMax*.28*dt);
 return false;
}
function combatResetPosture(e){e.posture=0;e.broken=0;e.postureDelay=0;e.postureImmune=1.5}
function combatStartDash(p){
 const c=p.combat;if(!c)return;
 let x=(keys.has("d")||keys.has("arrowright")?1:0)-(keys.has("a")||keys.has("arrowleft")?1:0)+joy.x+padMove.x;
 let y=(keys.has("s")||keys.has("arrowdown")?1:0)-(keys.has("w")||keys.has("arrowup")?1:0)+joy.y+padMove.y;
 if(Math.hypot(x,y)<.01){x=p.lastDir.x;y=p.lastDir.y}
 const len=Math.hypot(x,y)||1;c.dashDir={x:x/len,y:y/len};p.lastDir={...c.dashDir};
 c.dodgeLeft=COMBAT_RULES.perfectWindow;c.dodgeUsed=false;c.dodgeOrigin={x:p.x,y:p.y};
}
function combatCanPerfect(p){const c=p.combat;return !!(c&&p.dash>0&&p.inv>0&&p.hitCd<=0&&c.dodgeLeft>0&&!c.dodgeUsed)}
function combatPerfect(p){
 if(!combatCanPerfect(p))return false;
 const c=p.combat;c.dodgeUsed=true;c.counterLeft=COMBAT_RULES.counterWindow;p.heavyCd=0;
 run.combatStats.perfects++;combatFeedback("ESQUIVA PERFEITA · CONTRA-ATAQUE",COMBAT_RULES.counterWindow);
 effect("perfectDodge",p.x,p.y,{r:53,life:.65});particles(p.x,p.y,"#a9f3ed",15,125);sfx("perfect");
 return true;
}
// Only an actual incoming impact or a narrowly avoided impact at the dash origin qualifies.
// This also rewards crossing the edge of an AoE, not just overlapping while invulnerable.
function combatNearMiss(contains){
 const p=run.player,c=p.combat;
 return combatCanPerfect(p)&&c.dodgeOrigin&&dist(p,c.dodgeOrigin)>=p.r&&contains(c.dodgeOrigin)&&combatPerfect(p);
}
function combatThreat(n,x,y,contains,kind="steel"){
 if(contains(run.player)){hitPlayer(n,x,y,true,kind);return true}
 return combatNearMiss(contains);
}
function combatCounterReady(p){return (p.combat?.counterLeft||0)>0}
function combatConsumeCounter(p){if(!combatCounterReady(p))return false;p.combat.counterLeft=0;return true}
function combatCounterHit(){run.combatStats.counters++;combatFeedback("CONTRA-ATAQUE!",1.15);sfx("counter")}
function drawCombatFX(c,e){
 if(!["comboBlade","counterBlade","postureBreak","perfectDodge","impactSpark","guardFlash","executionBlade","thrust"].includes(e.kind))return false;
 const f=clamp(e.t/e.life,0,1),al=1-f,r=e.r||25;
 c.save();c.translate(e.x,e.y);
 const col=e.kind==="perfectDodge"?"#b4f8ef":e.kind==="counterBlade"?"#a2eee7":e.kind==="postureBreak"?"#f1c77e":e.color||"#e9d4ab";
 if(e.kind==="thrust"){const a=e.angle||0,dx=Math.cos(a),dy=Math.sin(a),spread=4+f*8;c.globalAlpha=al;line(c,dx*r*.20,dy*r*.20,dx*r*(.72+.28*f),dy*r*(.72+.28*f),col,5);c.globalAlpha=al*.65;line(c,dx*r*.35-dy*spread,dy*r*.35+dx*spread,dx*r,dy*r,col,1.7);line(c,dx*r*.35+dy*spread,dy*r*.35-dx*spread,dx*r,dy*r,col,1.7)}
 else if(e.kind==="executionBlade"){const a=e.angle||0;c.globalAlpha=al;line(c,-Math.cos(a)*r,-Math.sin(a)*r,Math.cos(a)*r,Math.sin(a)*r,"#ffde98",6);line(c,-Math.cos(a+.7)*r*.7,-Math.sin(a+.7)*r*.7,Math.cos(a+.7)*r*.7,Math.sin(a+.7)*r*.7,"#f2b86b",3)}
 else if(e.kind==="guardFlash"){c.globalAlpha=al;c.strokeStyle=e.color||col;c.lineWidth=4;c.beginPath();c.arc(0,0,r*(.75+f*.45),e.angle-1.55,e.angle+1.55);c.stroke()}
 else if(e.kind==="comboBlade"||e.kind==="counterBlade"){
  const direction=e.direction||1,a=e.angle||0,arc=e.arc||1.7,front=a+direction*(f-.5)*arc*1.55;
  const rad=r*(.78+.22*f),start=front-direction*arc*.83,end=front+direction*.23;
  c.globalAlpha=al*.84;c.strokeStyle=col;c.lineWidth=e.step===2||e.kind==="counterBlade"?8:4;c.beginPath();c.arc(0,0,rad,start,end,direction<0);c.stroke();
  c.globalAlpha=al;c.strokeStyle="#fff4d9";c.lineWidth=e.step===2?3:1.8;c.beginPath();c.arc(0,0,rad+3,start,end,direction<0);c.stroke();
  if(!reduced){c.globalAlpha=al*.35;c.strokeStyle=col;c.lineWidth=2;c.beginPath();c.arc(0,0,rad*.78,start,end,direction<0);c.stroke()}
 }else if(e.kind==="impactSpark"){
  for(let i=0;i<(reduced?3:7);i++){const a=(e.angle||0)+(i-3)*.38;const d=r*(.32+f*.8);c.globalAlpha=al;line(c,Math.cos(a)*d*.42,Math.sin(a)*d*.42,Math.cos(a)*d,Math.sin(a)*d,col,i===3?3:1.3)}
 }else{
  const rad=r*(.55+f*.7);c.globalAlpha=al*.88;c.strokeStyle=col;c.lineWidth=2.8;c.beginPath();c.arc(0,0,rad,0,Math.PI*2);c.stroke();
  if(!reduced)for(let i=0;i<8;i++){const a=i*Math.PI/4+f*.2;line(c,Math.cos(a)*rad*.8,Math.sin(a)*rad*.8,Math.cos(a)*rad*1.14,Math.sin(a)*rad*1.14,col,2)}
 }
 c.restore();return true;
}
function drawPosture(c,e){
 if(!e.postureMax||!e.broken&&e.posture<=0&&!postureGuard(e))return;
 const top=creatureTop(e)-(e.hp<e.maxhp&&!e.isBoss?7:0),w=Math.max(24,e.r*2),ratio=e.broken>0?e.broken/(e.isBoss?COMBAT_RULES.breakBoss:COMBAT_RULES.breakNormal):e.posture/e.postureMax;
 c.save();c.fillStyle="#101812e5";c.fillRect(e.x-w/2,top-5,w,4);c.fillStyle=e.broken>0?"#fff0ac":"#e7b16b";c.fillRect(e.x-w/2,top-5,w*clamp(ratio,0,1),4);
 if(e.broken>0){c.fillStyle="#ffdf9b";c.textAlign="center";c.font="bold 11px system-ui";c.fillText("VULNERÁVEL",e.x,top-9)}
 else if(postureGuard(e)){c.fillStyle="#d5c6a2";c.fillRect(e.x-w/2,top-5,3,4)}
 c.restore();
}
function combatHUD(r,boss){
 const p=r.player,c=p.combat;if(!c)return;
 $("comboText").textContent=(c.chain+1)+"/3 · "+COMBO_STEPS[c.chain].name;
 $("comboPips").dataset.step=String(c.chain);$("comboFill").style.width=100*clamp(c.chainLeft/COMBAT_RULES.comboWindow,0,1)+"%";
 const counter=combatCounterReady(p),message=counter?"CONTRA-ATAQUE · "+c.counterLeft.toFixed(1)+"s":c.feedbackLeft>0?c.feedback:"";
 $("combatFeedback").textContent=message;$("combatFeedback").classList.toggle("hidden",!message);$("combatFeedback").classList.toggle("counter-ready",counter);
 $("heavyName").textContent=counter?"Contra-ataque":"Golpe forte";
 for(const id of ["dockHeavy","touchHeavy"]){$(id).classList.toggle("counter-ready",counter);$(id).setAttribute("aria-label",counter?"Contra-ataque disponível":"Golpe forte")}
 if(counter){$("heavyText").textContent="Agora!";$("touchHeavy").querySelector("small").textContent="Contra!"}
 $("bossPosture").classList.toggle("hidden",!boss);
 if(boss){$("bossPostureText").textContent=boss.broken>0?"VULNERÁVEL · "+boss.broken.toFixed(1)+"s":boss.postureImmune>0?"RECUPERANDO POSTURA":"POSTURA";$("bossPostureFill").style.width=100*clamp(boss.broken>0?boss.broken/COMBAT_RULES.breakBoss:boss.posture/boss.postureMax,0,1)+"%";$("bossPosture").classList.toggle("broken",boss.broken>0)}
}
function combatResult(r){const s=r.combatStats;$("resultCombat").textContent="Combos: "+s.combos+" · Posturas: "+s.breaks+" · Esquivas perfeitas: "+s.perfects+" · Contra-ataques: "+s.counters+" · Bloqueios: "+s.blocks+" · Aparos: "+s.parries+" · Execuções: "+s.executions}
