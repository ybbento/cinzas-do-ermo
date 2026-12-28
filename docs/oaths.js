"use strict";
/* Orders persist in the profile; their objectives are a snapshot of one
   ordinary surface expedition. All rewards pass through the regular result. */
const OATH_REGIONS=["forest","ruins","mire","frost","ash"];
const OATH_ORDERS={
 scout:{name:"Juramento da Trilha",title:"Batedores da Bruma",icon:"compass",offset:0,material:"herb",marks:9,rep:2,tasks:[["sites",3],["kills",18]]},
 hunt:{name:"Juramento da Lâmina",title:"Caçadores da Aurora",icon:"blade",offset:1,material:"tooth",marks:14,rep:3,tasks:[["kills",35],["elite",1]]},
 duel:{name:"Juramento da Guarda",title:"Escudos de Cinza",icon:"heavy",offset:2,material:"salt",marks:12,rep:3,tasks:[["defense",2],["breaks",2],["kills",12]]}
};
const OATH_LABELS={sites:"Locais explorados",kills:"Abates",elite:"Sentinela",defense:"Esquivas perfeitas ou aparos",breaks:"Posturas rompidas"};
function defaultOaths(){return {active:null,done:{scout:0,hunt:0,duel:0}}}
function normalizeOaths(raw){
 const d=defaultOaths();
 for(const id of Object.keys(OATH_ORDERS))d.done[id]=safeInt(raw?.done?.[id],1000000);
 if(Object.hasOwn(OATH_ORDERS,raw?.active)&&d.done[raw.active]<1000000)d.active=raw.active;
 return d;
}
function oathStanding(o){
 const rep=Object.keys(OATH_ORDERS).reduce((sum,id)=>sum+o.done[id]*OATH_ORDERS[id].rep,0);
 return {rep,rank:rep>=36?"Mestre dos Juramentos":rep>=18?"Vigia Insigne":rep>=6?"Vigia de Confiança":"Recruta"};
}
function oathOffer(id,o=profile.oaths){
 if(!Object.hasOwn(OATH_ORDERS,id))return null;
 const d=OATH_ORDERS[id],seq=o.done[id],tier=1+Math.min(2,Math.floor(seq/3));
 return {...d,id,seq,tier,region:OATH_REGIONS[(seq+d.offset)%OATH_REGIONS.length],
  marks:d.marks+3*(tier-1),count:2+tier,
  rarity:tier===3?"epic":"rare",
  tasks:d.tasks.map(([key,n])=>({key,n:n+(key==="kills"?7*(tier-1):key==="elite"?0:tier-1)}))};
}
function selectOath(id){
 if(mode!=="menu"||!Object.hasOwn(OATH_ORDERS,id)||profile.oaths.done[id]>=1000000)return false;
 if(profile.oaths.active&&profile.oaths.active!==id)return false;
 const offer=oathOffer(id);profile.oaths.active=id;selected=profile.selected=offer.region;
 profile.endgame.mode="contract";profile.endgame.ancestor=null;
 saveProfile();renderMenu();return true;
}
function releaseOath(){
 if(mode!=="menu"||!profile.oaths.active)return false;
 profile.oaths.active=null;saveProfile();renderMenu();return true;
}
function oathsHTML(){
 const o=profile.oaths,s=oathStanding(o),count=Object.values(o.done).reduce((a,b)=>a+b,0);
 let h='<div class="oath-standing"><div>'+artIcon("power","ascension","✦")+'<h3>'+s.rank+'</h3></div><span>'+s.rep+' reputação · '+count+' cumprido(s)</span></div><p class="section-note">Assume um juramento por vez. Cumpre todos os objetivos na mesma caçada comum indicada; recolhe a recompensa ao encerrar, mesmo sem vencer o chefe. Um juramento cumprido traz outro à região seguinte. As metas crescem até o grau III.</p>';
 for(const id of Object.keys(OATH_ORDERS)){
  const q=oathOffer(id,o),active=o.active===id,ready=active&&selected===q.region&&endConfig().kind==="contract",blocked=!!o.active&&!active||q.seq>=1000000;
  h+='<article class="oath-card '+(active?"oath-active":"")+'"><div class="oath-heading">'+artIcon("power",q.icon,"✦","oath-seal")+'<div><h3>'+q.name+'</h3><small>'+q.title+' · Grau '+["I","II","III"][q.tier-1]+' · #'+(q.seq+1)+'</small></div>'+(active?'<b class="oath-bound">Ativo</b>':'')+'</div><div class="oath-region">'+CONTRACTS[q.region].name+'</div><ul>'+q.tasks.map(t=>'<li><span>'+OATH_LABELS[t.key]+'</span><b>'+t.n+'</b></li>').join("")+'</ul><div class="oath-pay"><span>'+q.marks+' ✦</span><span>+'+q.rep+' reputação</span><span>'+q.count+' '+MATERIALS[q.material].name+'</span><span style="color:'+RARITIES[q.rarity].color+'">Equipamento '+RARITIES[q.rarity].name+'</span></div><div class="oath-actions">'+(active?'<button class="tiny '+(ready?"on":"")+'" data-oath="'+id+'" '+(ready?"disabled":"")+'>'+(ready?"Caçada preparada":"Preparar caçada")+'</button><button class="tiny alt" data-oath-release="1">Cancelar juramento</button>':'<button class="tiny" data-oath="'+id+'" '+(blocked?"disabled":"")+'>Assumir juramento</button>')+'</div></article>';
 }
 return h;
}
function initOathRun(r){
 const offer=profile.oaths.active?oathOffer(profile.oaths.active):null;
 r.oath=!r.training&&r.endgame.kind==="contract"&&offer&&r.contractId===offer.region?{offer,settled:false}:null;
 r.oathPowers={chainCd:0,stakeCd:0,stakes:[],reaction:0,counters:0,vowCd:0};
}
function oathMetric(r,key){
 switch(key){
 case "sites":return r.expedition?.opened||0;
 case "kills":return r.kills||0;
 case "elite":return r.killed?.[r.contract.elite]||0;
 case "defense":return (r.combatStats?.perfects||0)+(r.combatStats?.parries||0);
 case "breaks":return r.combatStats?.breaks||0;
 default:return 0;
 }
}
function oathHUD(r){
 if(!r.oath)return "";
 const q=r.oath.offer,done=q.tasks.every(t=>oathMetric(r,t.key)>=t.n);
 return done?"Juramento pronto · encerra a caçada":"Juramento · "+q.tasks.map(t=>Math.min(t.n,oathMetric(r,t.key))+"/"+t.n+" "+({sites:"locais",kills:"abates",elite:"sentinela",defense:"defesas",breaks:"rupturas"})[t.key]).join(" · ");
}
function settleOath(r){
 const runOath=r.oath,q=runOath?.offer,o=profile.oaths;
 if(r.training||r.endgame.kind!=="contract"||!q||runOath.settled||o.active!==q.id||o.done[q.id]!==q.seq||q.region!==r.contractId)return {marks:0,message:""};
 runOath.settled=true;
 if(!q.tasks.every(t=>oathMetric(r,t.key)>=t.n))return {marks:0,message:"Juramento pendente: os objetivos recomeçam na próxima caçada."};
 o.done[q.id]++;o.active=null;
 r.loot[q.material]+=q.count;
 const templates=Object.keys(GEAR);
 r.gearLoot.push(rollAffixes({template:templates[Math.floor(Math.random()*templates.length)],rarity:q.rarity}));
 return {marks:q.marks,message:"Juramento cumprido: "+q.name+" · +"+q.marks+" ✦ · +"+q.rep+" reputação"};
}
// Powers use the same resistance, collision, posture and boss-phase pipeline
// as existing weapons. They never apply damage directly to enemy health.
const OATH_POWERS=[
 {id:"chain",icon:"ϟ",name:"Corrente Rúnica",type:"RÚNICO · ARCANO",max:4,desc:"Descarga automática entre inimigos próximos; cada salto perde 18% de força. Mais níveis, mais saltos.",apply:()=>{}},
 {id:"stake",icon:"◇",name:"Estacas de Sal",type:"RUNA · SAL",max:4,desc:"Cria uma estaca por 5 s. Pulsos de sal a cada segundo ferem e pressionam inimigos em redor.",apply:()=>{}},
 {id:"vow",icon:"◆",name:"Voto da Guarda",type:"REAÇÃO · AÇO",max:4,desc:"Uma esquiva perfeita ou um aparo bem-sucedido gera uma onda de aço e pressão de postura.",apply:()=>{}}
];
EVOLUTIONS.push(
 {id:"stormcrown",icon:"ϟ",name:"Coroa da Tormenta",type:"EVOLUÇÃO · ARCANO",max:1,req:{chain:3,rune:2},desc:"A corrente ganha 2 alvos, +35% de dano e atordoa criaturas comuns brevemente.",apply:()=>{}},
 {id:"thornfort",icon:"◇",name:"Bastião de Espinhos",type:"EVOLUÇÃO · SAL",max:1,req:{stake:3,ward:2},desc:"Até 3 estacas ativas, pulsos maiores, +25% de dano e pressão reforçada com lentidão.",apply:()=>{}},
 {id:"revenge",icon:"◆",name:"Revanche do Vigia",type:"EVOLUÇÃO · REAÇÃO",max:1,req:{vow:3,heavy:2},desc:"Contra-ataques também disparam a onda; +40% de dano, raio maior e escudo breve.",apply:()=>{}}
);
function oathPowerTarget(r,from,max,seen=new Set()){
 let found=null,best=max*max;
 for(const e of r.enemies){
  if(e.dead||e.transition>0||seen.has(e))continue;
  const d=(e.x-from.x)**2+(e.y-from.y)**2;
  if(d<best&&dungeonLOS(r.expedition,from,e)&&dungeonLOS(r.expedition,r.player,e)){found=e;best=d}
 }
 return found;
}
function oathPowerTick(r,dt){
 const s=r.oathPowers;if(!s)return;
 const p=r.player,up=r.up,chain=up.chain||0,stake=up.stake||0,vow=up.vow||0;
 const reaction=oathMetric(r,"defense"),counters=r.combatStats?.counters||0;
 const reacted=reaction>s.reaction, countered=counters>s.counters;
 s.reaction=reaction;s.counters=counters;
 s.chainCd=Math.max(0,s.chainCd-dt);s.stakeCd=Math.max(0,s.stakeCd-dt);s.vowCd=Math.max(0,s.vowCd-dt);
 if(chain&&!s.chainCd){
  const evolved=!!up.stormcrown,seen=new Set();let from=p,hit=oathPowerTarget(r,p,300,seen);
  if(hit){
   s.chainCd=4-chain*.36;
   for(let i=0;hit&&i<1+chain+(evolved?2:0);i++){
    seen.add(hit);effect("oathChain",from.x,from.y,{toX:hit.x,toY:hit.y,life:.36,type:"arcane",strong:evolved});
    const dealt=damage(hit,(15+chain*11)*.82**i*(evolved?1.35:1),"arcane",false,4+chain*2);
    if(dealt&&evolved&&!hit.isBoss)hit.stun=Math.max(hit.stun,.28);
    from=hit;hit=oathPowerTarget(r,from,150,seen);
   }
  }
 }
 if(stake&&!s.stakeCd){
  const target=oathPowerTarget(r,p,240);
  if(target){
   const evolved=!!up.thornfort,rad=50+stake*7+(evolved?24:0);
   s.stakeCd=3.8-stake*.48;
   const ward={x:target.x,y:target.y,left:5,pulse:0,rad};
   effect("oathStake",ward.x,ward.y,{r:rad,life:5,type:"salt",strong:evolved});
   ward.fx=r.effects[r.effects.length-1];s.stakes.push(ward);
   while(s.stakes.length>(evolved?3:2)){const old=s.stakes.shift();old.fx.t=old.fx.life}
  }
 }
 for(const a of s.stakes){
  a.left-=dt;a.pulse-=dt;if(a.left<=0||a.pulse>0)continue;
  a.pulse+=1;
  effect("oathPulse",a.x,a.y,{r:a.rad,life:.42,type:"salt",strong:!!up.thornfort});
  for(const e of r.enemies)if(!e.dead&&dist(e,a)<a.rad+e.r&&dungeonLOS(r.expedition,a,e)){
   const dealt=damage(e,(8+stake*6)*(up.thornfort?1.25:1),"salt",false,(up.thornfort?8:3)+stake*2);
   if(dealt&&up.thornfort&&!e.isBoss)e.slow=Math.max(e.slow||0,.65);
  }
 }
 s.stakes=s.stakes.filter(a=>a.left>0);
 if(vow&&!s.vowCd&&(reacted||up.revenge&&countered)){
  const evolved=!!up.revenge,rad=72+vow*10+(evolved?30:0);
  s.vowCd=.65;effect("oathPulse",p.x,p.y,{r:rad,life:.45,type:"steel",strong:evolved});
  if(evolved)p.shield=Math.max(p.shield,1);
  for(const e of r.enemies)if(!e.dead&&dist(e,p)<rad+e.r)damage(e,(16+vow*10)*(evolved?1.4:1),"steel",false,10+vow*4);
 }
}
function drawOathFX(c,e){
 if(!["oathChain","oathStake","oathPulse"].includes(e.kind))return false;
 const f=clamp(e.t/e.life,0,1),color=e.kind==="oathChain"?"#c7b7ff":e.type==="salt"?"#e0e8ba":"#f1c991";
 c.save();c.translate(e.x,e.y);c.strokeStyle=color;c.fillStyle=color;c.lineCap="round";
 if(e.kind==="oathChain"){
  const dx=e.toX-e.x,dy=e.toY-e.y,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
  c.globalAlpha=(1-f)*.9;c.lineWidth=e.strong?4:2.5;c.beginPath();c.moveTo(0,0);
  for(let i=1;i<7;i++){const a=i/7,z=Math.sin(i*5.1+f*8)*(e.strong?14:8);c.lineTo(dx*a+nx*z,dy*a+ny*z)}
  c.lineTo(dx,dy);c.stroke();c.globalAlpha=(1-f)*.8;c.strokeStyle="#fff5e5";c.lineWidth=1;c.stroke();
 }else if(e.kind==="oathStake"){
  c.globalAlpha=Math.min(.8,(1-f)*2);c.lineWidth=1.4;c.beginPath();c.arc(0,0,e.r,0,Math.PI*2);c.stroke();
  c.beginPath();c.moveTo(-9,5);c.lineTo(0,-18);c.lineTo(9,5);c.lineTo(0,12);c.closePath();c.fill();c.strokeStyle="#627160";c.stroke();
 }else{
  c.globalAlpha=(1-f)*.14;c.beginPath();c.arc(0,0,e.r*(.35+f*.65),0,Math.PI*2);c.fill();
  c.globalAlpha=(1-f)*.9;c.lineWidth=e.strong?3.5:2;c.stroke();
 }
 c.restore();return true;
}
