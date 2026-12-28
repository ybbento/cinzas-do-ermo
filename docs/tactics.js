"use strict";
/* v0.8 bounded local tactics. Distinct enemy roles, telegraphed predictive
   aim and stable obstacle detours. No extra attacks, HP or collision bypass. */
function tacticRole(e){
 if(e.isBoss)return "boss";const d=MONSTERS[e.type];if(!d)return "walker";
 if(d.attack==="pounce")return "flank";
 if(d.attack==="orb"||d.attack==="venom")return "ranged";
 if(d.attack==="slam")return "heavy";return "walker"
}
function tacticLabel(type){const role=tacticRole({type,isBoss:MONSTERS[type].attack==="boss"});return {boss:"Padrões próprios e fases",flank:"Cerca pelos flancos e prepara botes",ranged:"Mantém distância e prevê teu movimento",heavy:"Pressiona de frente · golpe de área",walker:"Avança em grupo e evita obstáculos"}[role]}
function attackCounts(r){
 const p=r.player,counts={flank:0,ranged:0,heavy:0,walker:0};
 for(const e of r.enemies){if(e.dead||e.isBoss||!["windup","pounce"].includes(e.state)||Math.hypot(e.x-p.x,e.y-p.y)>480)continue;counts[tacticRole(e)]++}
 return counts
}
function tacticCanAttack(e,counts){
 if(e.isBoss)return true;const role=tacticRole(e),limits={flank:2,ranged:4,heavy:3,walker:6};
 return (counts[role]||0)<limits[role]
}
function tacticRecordAttack(e,counts){if(!e.isBoss){const key=tacticRole(e);counts[key]=(counts[key]||0)+1}}
function tacticAim(e,p,r,attack){
 const v=r?.world?.velocity||{x:0,y:0},ranged=["orb","venom","hexFan","spitFan"].includes(attack);
 if(!ranged)return {x:p.x,y:p.y};
 // Modest lead; never relocates projectiles or adjusts a locked aim afterward.
 const d=Math.hypot(p.x-e.x,p.y-e.y),lead=Math.min(.58,.23+d/680);
 return {x:p.x+clamp(v.x*lead,-74,74),y:p.y+clamp(v.y*lead,-74,74)}
}
function tacticVector(e,p,dx,dy,d,visible,seek=1){
 if(!visible)return {x:dx/d,y:dy/d,seek};
 const role=tacticRole(e),side=e.id%2?1:-1,ux=dx/d,uy=dy/d;
 if(role==="boss")return {x:ux,y:uy,seek:d<85?.24:1};
 let radial=1,tangent=0;
 if(role==="flank"&&d>100&&d<425){tangent=side*(d>200?.76:.40);radial=d<155?.45:.82}
 else if(role==="ranged"){
  if(d<185){radial=-.72;tangent=side*.48}
  else if(d<275){radial=d<225?-.08:.12;tangent=side*.75}
  else{radial=.95;tangent=side*.23}
 }else if(role==="heavy"){radial=d<e.r+p.r+18?.46:1}
 else if(role==="walker"&&d<200&&d>72){radial=.91;tangent=side*.22}
 const x=ux*radial-uy*tangent,y=uy*radial+ux*tangent,k=Math.max(1,Math.hypot(x,y));return {x:x/k,y:y/k,seek:1}
}
function tacticDetour(e,m,v,r){
 if(!m||m.dungeon||!m.grid||e.isBoss)return v;const len=Math.hypot(v.x,v.y);if(len<.05)return v;
 const t=r.t,cache=e.tacticRoute??={next:-Infinity,angle:0,side:e.id%2?1:-1},a=Math.atan2(v.y,v.x),probe=Math.min(66,Math.max(34,e.r+22));
 const clear=angle=>isClear(m,e.x+Math.cos(angle)*probe,e.y+Math.sin(angle)*probe,e.r)&&isClear(m,e.x+Math.cos(angle)*probe*.52,e.y+Math.sin(angle)*probe*.52,e.r);
 if(t>=cache.next){
  cache.next=t+.24;cache.angle=0;
  if(!clear(a)){
   let found=false;for(const s of [cache.side,-cache.side]){for(const turn of [.58,1.0,1.53,2.12])if(clear(a+s*turn)){cache.angle=s*turn;cache.side=s;found=true;break}if(found)break}
  }
 }
 return cache.angle?{x:Math.cos(a+cache.angle)*len,y:Math.sin(a+cache.angle)*len,seek:v.seek}:v
}
