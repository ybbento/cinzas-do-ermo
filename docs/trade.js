"use strict";
/* v1.8 — Caravanas do Ermo. All economy state belongs to the existing
   profile. No wall-clock timers, remote writes or random reroll on reload. */
const TRADE_GOODS={resin:5,salt:5,tooth:6,herb:4,essence:9,fungus:5};
const TRADE_ROUTES={forest:{name:"Caminho do Freixo",base:14},ruins:{name:"Estrada dos Sinos",base:18},mire:{name:"Passagem das Juncas",base:20},frost:{name:"Trilha da Geada",base:22},ash:{name:"Estrada Rubra",base:24}};
function defaultTrade(){return {deliveries:0,failures:0,marketTurn:0,bought:{},sold:{},routes:Object.fromEntries(WAR_IDS.map(id=>[id,{delivered:0,next:0}]))}}
function normalizeTrade(raw,w){
 const d=defaultTrade();if(!raw||typeof raw!=="object"){d.marketTurn=w.turn;return d}
 d.deliveries=safeInt(raw.deliveries,1000000);d.failures=safeInt(raw.failures,1000000);d.marketTurn=w.turn;
 if(raw.marketTurn===w.turn)for(const id of Object.keys(TRADE_GOODS)){d.bought[id]=safeInt(raw.bought?.[id],12);d.sold[id]=safeInt(raw.sold?.[id],12)}
 for(const id of WAR_IDS){const q=raw.routes?.[id];d.routes[id]={delivered:safeInt(q?.delivered,1000000),next:Math.min(w.turn+2,safeInt(q?.next,1000002))}}
 return d;
}
function tradeStock(id,p=profile){
 if(!Object.hasOwn(TRADE_GOODS,id))return null;
 const w=p.war,t=p.trade,source=WAR_IDS.find(k=>WAR_TERRITORIES[k].mat===id),region=w.regions[source],owned=region?.claimed?region.post+1:0,scarce=w.enabled&&w.supplyBroken?2:0;
 const buy=Math.max(2,TRADE_GOODS[id]+scarce+(w.enabled&&region?.corruption>=60?2:0)-owned);
 const stock=3+owned+Math.min(2,Math.floor(t.deliveries/3));
 const left=t.marketTurn===w.turn?Math.max(0,stock-(t.bought[id]||0)):stock;
 const sell=Math.max(1,Math.floor(TRADE_GOODS[id]*.45)); // always under minimum purchase
 const demand=t.marketTurn===w.turn?Math.max(0,4-(t.sold[id]||0)):4;
 return {buy,sell,left,demand,source,owned};
}
function tradeRefresh(){const t=profile.trade;if(t.marketTurn!==profile.war.turn){t.marketTurn=profile.war.turn;t.bought={};t.sold={}}}
function tradeExchange(id,side){
 if(mode!=="menu"||!["buy","sell"].includes(side))return false;
 const q=tradeStock(id);if(!q)return false;
 if(side==="buy"&&(!q.left||profile.marks<q.buy)||side==="sell"&&(!q.demand||profile.bag[id]<1))return false;
 tradeRefresh();const t=profile.trade;
 if(side==="buy"){t.bought[id]=(t.bought[id]||0)+1;profile.marks-=q.buy;profile.bag[id]++}
 else{t.sold[id]=(t.sold[id]||0)+1;profile.marks+=q.sell;profile.bag[id]--}
 saveProfile();renderMenu();sfx("loot");return true;
}
function tradePlan(id,p=profile){
 if(!WAR_IDS.includes(id))return null;
 const q=p.war.regions[id],t=p.trade.routes[id];
 if(id!=="forest"&&!q.claimed||p.war.turn<t.next)return null;
 const risk=Math.max(0,Math.min(3,Math.floor((q.corruption+q.contest*.5)/30)));
 return {kind:"escort",region:id,risk,post:q.claimed?q.post:0,first:t.delivered===0,owner:p.settlement.faction||"watch"};
}
function tradeHTML(){
 const p=profile,t=p.trade,w=p.war;
 let h='<section class="war-command trade-command"><div class="war-command-body"><small>INTENDÊNCIA · TURNO '+w.turn+'</small><h3 class="trade-title">'+artIcon("settlement","caravan","▣")+' Caravanas do Ermo</h3><div class="war-summary"><span><b>'+t.deliveries+'</b> entregas</span><span><b>'+t.failures+'</b> perdas</span><span><b>'+p.marks+'</b> marcas</span></div><p>Escolta a carroça, protege-a de duas emboscadas e chega ao destino. A entrega reduz ameaça e corrupção. As rotas avançadas exigem domínio. A primeira rota aceita qualquer vigia; iniciar escolta ativa a guerra.</p><button class="tiny alt" data-village-tab="war">Mapa de guerra</button></div></section><h3 class="trade-heading">Rotas de abastecimento</h3><div class="trade-routes">';
 for(const id of WAR_IDS){
  const q=w.regions[id],s=t.routes[id],plan=tradePlan(id),locked=id!=="forest"&&!q.claimed,delay=Math.max(0,s.next-w.turn);
  const risk=Math.max(0,Math.min(3,Math.floor((q.corruption+q.contest*.5)/30)));
  h+='<article class="trade-route"><header>'+artIcon("biome",id,"◆")+'<div><h4>'+TRADE_ROUTES[id].name+'</h4><small>'+WAR_TERRITORIES[id].post+' · '+(q.claimed?"Posto "+q.post+"/2":"Sem domínio")+'</small></div></header><p>Risco: <b>'+["Baixo","Moderado","Alto","Crítico"][risk]+'</b> · '+s.delivered+' entregas</p><p>Recompensa: '+(TRADE_ROUTES[id].base+risk*3+(s.delivered?0:8))+' ✦ + ingredientes'+(s.delivered?'':' · primeira entrega')+'</p><button class="tiny" data-war-sortie="escort:'+id+'" '+(plan?"":"disabled")+'>'+(locked?"Conquista o posto":delay?"Disponível em "+delay+" turno"+(delay===1?"":"s"):"Escoltar caravana")+'</button></article>';
 }
 h+='</div><h3 class="trade-heading">Mercado do Freixo</h3><p class="section-note">Compra e vende uma unidade por vez. Estoque e procura renovam a cada turno de guerra. Postos conquistados e reconstruídos reduzem preços; corrupção e falta de suprimentos encarecem o mercado.</p><div class="trade-market">';
 for(const id of Object.keys(TRADE_GOODS)){
  const q=tradeStock(id),m=MATERIALS[id];
  h+='<article class="trade-good"><header>'+artIcon("reagent",id,m.icon)+'<div><h4>'+m.name+'</h4><small>Na bolsa: '+p.bag[id]+' · estoque: '+q.left+' · procura: '+q.demand+'</small></div></header><div class="trade-actions"><button class="tiny" data-trade="buy:'+id+'" '+(!q.left||p.marks<q.buy?"disabled":"")+'>Comprar '+q.buy+' ✦</button><button class="tiny alt" data-trade="sell:'+id+'" '+(!q.demand||!p.bag[id]?"disabled":"")+'>Vender '+q.sell+' ✦</button></div></article>';
 }
 return h+'</div>';
}
function tradeVillageSummary(){return '<div class="war-village-link"><span>▣ Caravanas e mercado · '+profile.trade.deliveries+' entregas</span><button class="tiny alt" data-village-tab="trade">Intendência</button></div>'}
Object.assign(SITE_TYPES,{tradeCart:{name:"Carroça",hint:"Protege os suprimentos",icon:"▣",color:"#e4c38b"},tradeExit:{name:"Destino",hint:"Conclui a escolta",icon:"⚑",color:"#8bc3a2"}});
function setupTradeEscort(r,spec){
 const m=r.expedition,w=r.warMission;
 m.sites=[{id:8100,type:"tradeCart",x:-410,y:0,seen:true,done:false,war:true},{id:8101,type:"tradeExit",x:410,y:0,seen:true,done:false,war:true}];
 w.cart=m.sites[0];w.maxIntegrity=w.integrity=110+spec.post*22;w.wave=0;w.waveUnits=[];w.deadline=r.contract.time;w.waiting=false;w.moving=false;
 r.player.x=-385;r.player.y=42;r.cam.x=r.player.x;r.cam.y=r.player.y;
 m.mapDirty=true;visitMap(r);
}
function tradeEnemyDirective(r,e,dt,speed){
 const w=r.warMission;if(w?.kind!=="escort"||!e.tradeRaider||e.state!=="walk"||dist(e,r.player)<85)return false;
 const cart=w.cart,d=dist(e,cart);if(d<39+e.r){
  if(e.attackCd<=0){e.attackCd=1.1;e.swing=.36;effect("enemySlash",e.x,e.y,{angle:Math.atan2(cart.y-e.y,cart.x-e.x),r:e.r+29,life:.28});particles(cart.x,cart.y,"#d6b185",3,42)}
  return true;
 }
 const v=tacticDetour(e,r.expedition,{x:(cart.x-e.x)/d,y:(cart.y-e.y)/d,seek:1},r),x=e.x,y=e.y;
 moveSolid(e,v.x*speed*dt,v.y*speed*dt,r.expedition,true);e.walk+=Math.hypot(e.x-x,e.y-y)*.18;return true;
}
function tradeEscortTick(r,dt){
 const w=r.warMission,p=r.player,cart=w.cart,exit=r.expedition.sites[1];
 w.moving=false;
 const close=w.waveUnits.filter(e=>!e.dead&&!e.broken&&!e.stun&&dist(e,cart)<60+e.r);
 w.integrity=Math.max(0,w.integrity-close.length*2.8*dt);
 if(!w.integrity){w.failed=true;return}
 if(w.waiting){
  if(w.waveUnits.every(e=>e.dead)){w.waiting=false;w.integrity=Math.min(w.maxIntegrity,w.integrity+10);toast("Emboscada repelida · segue com a carroça",3);sfx("upgrade")}
  return;
 }
 if(dist(p,cart)>145)return;
 const checkpoint=[-155,155][w.wave]??exit.x;
 w.moving=true;cart.x=Math.min(checkpoint,cart.x+29*dt);r.expedition.mapDirty=true;
 if(cart.x>=checkpoint&&w.wave<2){
  w.wave++;w.waiting=true;w.moving=false;
  const types=w.risk>=2?["husk",r.contract.roster[1]?.[0]||"knight","knight","husk"]:["husk","wolf","husk"];
  w.waveUnits=warSpawn(r,types,3+w.wave+w.risk,cart);for(const e of w.waveUnits)e.tradeRaider=true;
  toast("EMBOSCADA · "+w.wave+"/2",3);return;
 }
 if(cart.x>=exit.x){w.success=true;r.winPending=true;cart.done=exit.done=true;r.expedition.mapDirty=true;toast("CARAVANA ENTREGUE!",3);sfx("upgrade")}
}
function tradeObjective(r){const w=r.warMission;return (w.waiting?"Emboscada "+w.wave+"/2 · "+w.waveUnits.filter(e=>!e.dead).length+" inimigos":dist(r.player,w.cart)>145?"Aproxima-te da carroça":"Escolta · "+Math.floor((w.cart.x+410)/820*100)+"%")+" · Carga "+Math.ceil(w.integrity/w.maxIntegrity*100)+"%"}
function tradeStatus(r){return "Caravana · Restam "+timeFmt(Math.max(0,r.warMission.deadline-r.t))}
function settleTrade(r,win,meaningful){
 const m=r.warMission,t=profile.trade,w=profile.war,s=t.routes[m.region],q=w.regions[m.region];
 let marks=0,note="Escolta interrompida · rota inalterada";
 if(win&&m.success){
  marks=TRADE_ROUTES[m.region].base+m.risk*3+(s.delivered===0?8:0);
  t.deliveries=Math.min(1000000,t.deliveries+1);s.delivered=Math.min(1000000,s.delivered+1);
  r.loot[WAR_TERRITORIES[m.region].mat]+=3+m.post;r.loot.herb+=2;
  q.corruption=Math.max(0,q.corruption-12);q.contest=Math.max(0,q.contest-18);
  if(m.owner!=="watch"&&FACTIONS[m.owner])profile.settlement.rep[m.owner]=Math.min(100,profile.settlement.rep[m.owner]+3);
  // Campaign still advances; a successful delivery then offsets the new pressure.
  warAdvance(r,true);w.threat=Math.max(0,w.threat-27);
  if(w.threat<60)w.supplyBroken=false;
  s.next=Math.min(1000002,w.turn+1);note="Caravana entregue · rota abastecida · +"+marks+" marcas";
 }else if(meaningful){
  t.failures=Math.min(1000000,t.failures+1);warAdvance(r,false);w.threat=Math.min(100,w.threat+6);if(w.threat>=90)w.supplyBroken=true;
  s.next=Math.min(1000002,w.turn+1);note="Caravana perdida · pressão de abastecimento aumentou";
 }
 return {marks,html:'<p class="war-result">▣ '+note+'</p>'};
}
function drawTradeArena(c,r){
 const w=r.warMission,cart=w.cart,exit=r.expedition.sites[1];c.save();
 // Road and destination marker keep the moving objective readable.
 line(c,-460,0,460,0,"#b7a07b21",44);c.strokeStyle="#d9be8370";c.lineWidth=2;c.setLineDash([10,12]);c.beginPath();c.moveTo(-460,0);c.lineTo(460,0);c.stroke();c.setLineDash([]);
 ell(c,exit.x,exit.y,46,36,"#87b99544","#88c5a1",2);line(c,exit.x,exit.y+14,exit.x,exit.y-52,"#d7c6a5",4);poly(c,[[exit.x+2,exit.y-52],[exit.x+35,exit.y-45],[exit.x+30,exit.y-24],[exit.x+2,exit.y-28]],"#598361","#acd4ab",2);
 c.translate(cart.x,cart.y);ell(c,0,10,42,22,"#09110ca0");
 for(const s of [-1,1]){circle(c,s*23,15,11,"#b8a078");circle(c,s*23,15,8.5,"#28221c");for(let a=0;a<Math.PI*2;a+=Math.PI/2)line(c,s*23,15,s*23+Math.cos(a+w.cart.x*.08)*8,15+Math.sin(a+w.cart.x*.08)*8,"#a58b62",2)}
 poly(c,[[-35,-22],[24,-22],[35,9],[-32,9]],"#624932","#c9a875",2);for(let x=-25;x<27;x+=12)line(c,x,-19,x,7,"#ad936b",2);
 poly(c,[[-32,-23],[-20,-40],[18,-40],[30,-23]],"#8c806b","#c9b58e",2);line(c,28,3,52,3,"#916f46",4);
 // A small draft mule with harness and gait tied to the wagon's distance.
 const gait=w.moving?Math.sin(cart.x*.16)*5:0;
 ell(c,61,12,23,11,"#09110c90");
 for(let i=0;i<4;i++){const x=46+i*9,y=11+(i%2?gait:-gait);line(c,x,0,x-2,y,"#766353",4);line(c,x-2,y,x+2,y,"#28291f",3)}
 ell(c,58,-6,20,10,"#89705b");poly(c,[[65,-5],[72,-24],[82,-25],[85,-17],[78,-7]],"#8e775d","#483b2e",1);
 poly(c,[[75,-24],[73,-36],[78,-30],[81,-24],[86,-33],[87,-25]],"#b2956f","#493d32",1);
 ell(c,84,-18,8,5,"#9e896b");circle(c,83,-22,1.5,"#231c17");line(c,48,-10,67,2,"#3e3529",3);line(c,38,-4,80,-19,"#a48a65",1.5);
 c.fillStyle="#141b15";c.fillRect(-36,-53,72,8);c.fillStyle=w.integrity<w.maxIntegrity*.35?"#e18470":"#8cbc85";c.fillRect(-35,-52,70*w.integrity/w.maxIntegrity,6);
 c.fillStyle="#f1d7a8";c.font="bold 12px system-ui";c.textAlign="center";c.strokeStyle="#111811";c.lineWidth=3;c.strokeText("CARAVANA",0,-59);c.fillText("CARAVANA",0,-59);c.restore();
}
