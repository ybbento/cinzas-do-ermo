"use strict";
/* A turn-based frontier campaign, isolated from normal contracts. The war
   state advances only when a meaningful expedition is settled, never offline. */
const WAR_TERRITORIES={
 forest:{post:"Aldeia do Lume",owner:"ash",corruption:32,mat:"herb",boss:"thornmatron"},
 ruins:{post:"Bastião do Sino",owner:"iron",corruption:46,mat:"tooth",boss:"cinderknell"},
 mire:{post:"Povoado das Juncas",owner:"wild",corruption:64,mat:"fungus",boss:"thornmatron"},
 frost:{post:"Torre da Geada",owner:"veil",corruption:70,mat:"salt",boss:"veilwarden"},
 ash:{post:"Posto de Cinábrio",owner:"iron",corruption:82,mat:"resin",boss:"cinderknell"}
};
const WAR_IDS=Object.keys(WAR_TERRITORIES),WAR_FACTIONS=["iron","ash","veil"],WAR_OWNERS=["wild","watch",...WAR_FACTIONS],WAR_RAID=60;
const WAR_BOSSES={
 gatecaptain:{name:"Capitão dos Grilhões",family:"Chefe de cerco · Constructo",hp:670,speed:49,r:35,damage:22,xp:82,color:"#c7b393",dark:"#4a3d31",weak:{arcane:1.45,venom:1.2,steel:.78},drop:"tooth",attack:"boss",element:"steel",desc:"Uma armadura juramentada ao último estandarte. Correntes arrastam pelo chão e trancam a passagem da guarnição.",tip:"Runas contra as placas. Afasta-te do traçado das correntes e volta à luta depois do impacto.",phases:["Portão fechado","Grilhões partidos","Última barricada"],reinforce:["husk","knight"]},
 thornmatron:{name:"Matriarca do Espinhal",family:"Chefe territorial · Corrompido",hp:865,speed:47,r:42,damage:26,xp:102,color:"#b4c77e",dark:"#3c5032",weak:{fire:1.7,salt:1.2,steel:.72,venom:.6},drop:"fungus",attack:"boss",element:"venom",desc:"Uma coroa de galhos parasitas abriga o coração negro dos povoados tomados.",tip:"Queima as raízes. Não permanece nas poças de espinhos.",phases:["Raiz faminta","Seiva negra","Bosque em fúria"],reinforce:["husk","spider"]},
 cinderknell:{name:"Fundidor das Cinzas",family:"Chefe territorial · Corrompido",hp:975,speed:43,r:44,damage:28,xp:112,color:"#ebaa6c",dark:"#583a2d",weak:{arcane:1.6,venom:1.3,fire:.52,steel:.8},drop:"resin",attack:"boss",element:"fire",desc:"Uma fornalha de guerra fundida a uma máscara de ferro, carregando o braseiro de uma cidade perdida.",tip:"Usa runas e veneno. As fendas de fogo abrem em leque, com espaços para esquiva.",phases:["Ferro rubro","Forja rompida","Último incêndio"],reinforce:["knight","cinder"]},
 veilwarden:{name:"Soberano do Véu Partido",family:"Chefe territorial · Corrompido",hp:915,speed:57,r:38,damage:26,xp:106,color:"#bbcce8",dark:"#414768",weak:{salt:1.75,fire:1.2,steel:.65,venom:.35},drop:"essence",attack:"boss",element:"frost",desc:"Uma figura de gelo e tecido que leva consigo os fragmentos do sino de uma aldeia devorada.",tip:"Sal ritual. Alterna entre os intervalos dos anéis e não fica parado nas marcas de geada.",phases:["Véu cristalino","Ecos quebrados","Noite gelada"],reinforce:["shade","frostling"]}
};
for(const [id,d] of Object.entries(WAR_BOSSES)){MONSTERS[id]={...d,warBoss:true};BOSS_REINFORCE[id]=d.reinforce;BOSS_PHASE_NAMES[id]=d.phases}
for(const id of ["gatecaptain","thornmatron","cinderknell"])HEAVY_IDS.add(id);
SPIRIT_IDS.add("veilwarden");
Object.assign(SITE_TYPES,{
 warGate:{name:"Portão oeste",hint:"Mantém a posição no círculo",icon:"▣",color:"#dbb879"},
 warFlag:{name:"Estandarte leste",hint:"Mantém a posição no círculo",icon:"⚑",color:"#b9d6a4"},
 warBeacon:{name:"Muralha do Freixo",hint:"Protege a muralha",icon:"⌂",color:"#e1c39a"}
});
function warRival(id,owner,turn=0){
 const list=WAR_FACTIONS.filter(f=>f!==owner);
 return list[(WAR_IDS.indexOf(id)+turn)%list.length];
}
function defaultWar(){
 return {enabled:false,turn:0,threat:18,supplyBroken:false,sieges:0,defenses:0,losses:0,bosses:Object.fromEntries(Object.keys(WAR_BOSSES).map(k=>[k,0])),
  regions:Object.fromEntries(WAR_IDS.map(id=>{const d=WAR_TERRITORIES[id];return[id,{owner:d.owner,claimed:false,post:0,corruption:d.corruption,contest:0,rival:warRival(id,d.owner),conquests:0}]})),last:null};
}
function normalizeWar(raw){
 const w=defaultWar();if(!raw||typeof raw!=="object")return w;
 w.enabled=raw.enabled===true;w.turn=safeInt(raw.turn,1000000);w.threat=raw.threat==null?w.threat:safeInt(raw.threat,100);w.supplyBroken=raw.supplyBroken===true;
 for(const k of ["sieges","defenses","losses"])w[k]=safeInt(raw[k],1000000);
 for(const k of Object.keys(w.bosses))w.bosses[k]=safeInt(raw.bosses?.[k],1000000);
 for(const id of WAR_IDS){
  const a=raw.regions?.[id],d=w.regions[id];if(!a||typeof a!=="object")continue;
  d.owner=WAR_OWNERS.includes(a.owner)?a.owner:d.owner;
  d.claimed=a.claimed===true&&d.owner!=="wild";d.post=safeInt(a.post,2);
  d.conquests=Math.max(d.claimed?1:0,safeInt(a.conquests,1000000));
  d.corruption=a.corruption==null?d.corruption:safeInt(a.corruption,100);
  d.contest=safeInt(a.contest,100);d.rival=WAR_FACTIONS.includes(a.rival)&&a.rival!==d.owner?a.rival:warRival(id,d.owner,w.turn);
 }
 const l=raw.last;if(l&&WAR_IDS.includes(l.region)&&["shift","lost","press"].includes(l.type)&&WAR_FACTIONS.includes(l.actor))w.last={type:l.type,region:l.region,actor:l.actor};
 w.enabled=w.enabled||w.turn>0||w.sieges>0||w.defenses>0||WAR_IDS.some(id=>w.regions[id].claimed);
 return w;
}
function warOwner(id){return FACTIONS[id]?.name||(id==="watch"?"Companhia dos Vigias":"Sem domínio")}
function warOwnerColor(id){return FACTIONS[id]?.color||(id==="watch"?"#e5ce9c":"#b6b9ac")}
function warCanSiege(id,w=profile.war){
 if(!WAR_IDS.includes(id))return false;const q=w.regions[id];
 return !q.claimed||q.corruption>=60||q.contest>=30;
}
function warPlan(kind,id){
 const w=profile.war;if(kind==="escort")return tradePlan(id);if(kind==="defense"&&w.threat>=WAR_RAID)return {kind,region:"forest",threat:w.threat};
 if(kind!=="siege"||!warCanSiege(id))return null;
 const q=w.regions[id],d=WAR_TERRITORIES[id];
 return {kind,region:id,owner:profile.settlement.faction||"watch",corruption:q.corruption,boss:q.corruption>=60?d.boss:"gatecaptain",first:!q.conquests};
}
function warLaunch(kind,id){
 if(mode!=="menu")return false;const spec=warPlan(kind,id);
 if(!spec)return false;profile.war.enabled=true;menuTab=kind==="escort"?"trade":"war";start(false,spec);return true;
}
function warEnable(){if(mode!=="menu"||profile.war.enabled)return false;profile.war.enabled=true;saveProfile();renderMenu();return true}
function warPostCost(id){
 const d=WAR_TERRITORIES[id],n=profile.war.regions[id].post+1;
 return {marks:12+n*8,mat:d.mat,count:2+n};
}
function warRepair(id){
 if(mode!=="menu"||!WAR_IDS.includes(id))return false;
 const q=profile.war.regions[id],c=warPostCost(id);
 if(!q.claimed||q.post>=2||profile.marks<c.marks||profile.bag[c.mat]<c.count)return false;
 profile.marks-=c.marks;profile.bag[c.mat]-=c.count;q.post++;
 saveProfile();renderMenu();notify(WAR_TERRITORIES[id].post+" · nível "+q.post);sfx("upgrade");return true;
}
function warBuff(p,id,opt){
 if(!profile.war.enabled||opt.kind!=="contract"&&opt.kind!=="war")return;
 if(opt.kind==="war"&&opt.warKind==="defense")return;
 const w=profile.war,q=w.regions[id];
 if(q?.claimed){p.maxhp+=q.post*6;p.runePower+=q.post*4;if(q.post===2)p.potions++}
 if(opt.kind==="contract"&&w.supplyBroken)p.potions=Math.max(1,p.potions-1);
}
function warOpt(spec){
 const o=trainingConfig();return {...o,kind:"war",warKind:spec.kind,bonus:1+profile.settlement.rank*.03,relic:profile.endgame.relic};
}
function warContract(base,spec){
 return {...base,name:spec.kind==="escort"?"Escolta · "+TRADE_ROUTES[spec.region].name:spec.kind==="defense"?"Defesa de Pedra do Freixo":"Cerco · "+WAR_TERRITORIES[spec.region].post,boss:spec.boss||base.boss,time:spec.kind==="escort"?180:spec.kind==="defense"?150:220,reward:0};
}
function warMessage(w){
 if(!w.last)return "As fronteiras aguardam tua primeira campanha.";
 const l=w.last,region=WAR_TERRITORIES[l.region].post,actor=warOwner(l.actor);
 return l.type==="lost"?actor+" tomou "+region+" dos vigias. Reconquista o posto.":l.type==="shift"?actor+" assumiu "+region+".":actor+" pressiona "+region+".";
}
function warThreatLabel(w){return w.threat>=WAR_RAID?"Invasão disponível":w.threat>=35?"Sob ameaça":"Em vigília"}
function warVillageSummary(){
 const w=profile.war;
 return '<div class="war-village-link '+(w.threat>=WAR_RAID?"war-danger":"")+'"><span>⚑ Guerra do Ermo · '+(w.enabled?warThreatLabel(w)+' ('+w.threat+'/100)':"Campanha disponível")+(w.supplyBroken?' · suprimentos danificados':'')+'</span><button class="tiny alt" data-village-tab="war">Mapa de guerra</button></div>';
}
function warBar(label,n,color){
 return '<div class="war-meter"><span>'+label+'</span><b>'+n+'/100</b><i aria-hidden="true" style="--fill:'+n+'%;--ink:'+color+'"></i></div>';
}
function warHTML(){
 const w=profile.war,owned=WAR_IDS.filter(id=>w.regions[id].claimed).length;
 let h='<section class="war-command">'+artScene("chronicle","war-banner")+'<div class="war-command-body"><small>CAMPANHA TERRITORIAL · TURNO '+w.turn+'</small><h3>A Guerra do Ermo</h3><div class="war-summary"><span><b>'+owned+'/5</b> territórios</span><span><b>'+w.sieges+'</b> cercos vencidos</span><span><b>'+w.defenses+'</b> defesas</span></div><p>Aliança: '+warOwner(profile.settlement.faction||"watch")+'</p><p>'+warMessage(w)+'</p>'+(!w.enabled?'<p>Ativa a campanha ou inicia um cerco para começar os conflitos.</p><button class="tiny" data-war-enable="1">Ativar campanha</button>':"")+'<button class="tiny alt" data-village-tab="trade">Rotas e comércio</button></div></section>'+
 '<section class="war-raid '+(w.threat>=WAR_RAID?"war-danger":"")+'"><h3>Pedra do Freixo</h3>'+warBar("Ameaça de invasão",w.threat,w.threat>=WAR_RAID?"#db8b76":"#d0b374")+'<p>'+(w.threat>=WAR_RAID?"Invasores a caminho. Protege a muralha em três ondas.":"A ameaça cresce ao encerrar expedições relevantes; invasão disponível a partir de 60.")+'</p>'+(w.supplyBroken?'<p class="war-warning">Suprimentos danificados: −1 elixir nas caçadas comuns até defender a vila.</p>':'')+'<button class="tiny" data-war-sortie="defense" '+(w.threat<WAR_RAID?"disabled":"")+'>Defender o vilarejo</button></section>'+
 '<p class="section-note">Conquista posições: permanece 8 s em cada um dos dois círculos, depois derrota o comandante. Operações de guerra têm dificuldade própria (sem maldições). Prepara o vigia antes de partir. Mudanças de domínio acontecem por caçada, não em tempo real.</p><div class="war-territories">';
 for(const id of WAR_IDS){
  const d=WAR_TERRITORIES[id],q=w.regions[id],c=warPostCost(id),boss=q.corruption>=60?d.boss:"gatecaptain",can=warCanSiege(id),repair=q.claimed&&q.post<2&&profile.marks>=c.marks&&profile.bag[c.mat]>=c.count;
  h+='<article class="war-region '+(q.claimed?"war-owned":"")+'" style="--owner:'+warOwnerColor(q.owner)+'">'+artScene(id,"war-region-art")+
   '<div class="war-region-body"><header><div><small>'+CONTRACTS[id].name+'</small><h3>'+d.post+'</h3></div><span class="war-flag">'+(q.claimed?"⚑ Teu domínio":"◇ "+(q.owner==="wild"?"Indomado":"Disputado"))+'</span></header>'+
   '<p class="war-owner">'+warOwner(q.owner)+'</p>'+warBar("Corrupção",q.corruption,q.corruption>=60?"#ca83ce":"#a2a875")+warBar("Pressão de "+FACTIONS[q.rival].name,q.contest,"#d1a477")+
   '<p class="war-post">Posto '+q.post+'/2'+(q.claimed&&q.post?' · +'+q.post*6+' vida, +'+q.post*4+' runa'+(q.post===2?' e +1 elixir':''):' · '+(q.claimed?'reconstrói para receber bônus locais':'reconstrução disponível após conquista'))+'</p>'+
   '<p class="war-boss">'+(q.corruption>=60?'☠ Chefe corrompido: ':'⚔ Comandante: ')+MONSTERS[boss].name+'</p>'+
   '<div class="war-actions"><button class="tiny" data-war-sortie="siege:'+id+'" '+(!can?"disabled":"")+'>'+(can?(q.claimed?"Retomar posições":"Iniciar cerco"):"Território seguro")+'</button><button class="tiny alt" data-war-repair="'+id+'" '+(!repair?"disabled":"")+'>'+(q.post===2?"Posto completo":"Reconstruir · "+c.marks+" ✦ + "+c.count+" "+MATERIALS[c.mat].name)+'</button></div></div></article>';
 }
 return h+'</div>';
}
// A deterministic rival takes one frontier per campaign turn. Posts slow
// incursions, but are retained as buildings if the region changes hands.
function warAdvance(r,win){
 const w=profile.war;
 if(!w.enabled||w.turn>=1000000)return;
 w.turn++;
 const mission=r.warMission,exclude=["siege","escort"].includes(mission?.kind)?mission.region:null;
 let id=WAR_IDS[(w.turn-1)%WAR_IDS.length];if(id===exclude)id=WAR_IDS[(w.turn)%WAR_IDS.length];
 const q=w.regions[id],candidate=q.rival;
 q.contest=clamp(q.contest+20-(q.claimed?q.post*6:0),0,100);q.corruption=clamp(q.corruption+8,0,100);
 const takeover=q.contest>=(q.claimed?80:60);
 if(takeover){
  const lost=q.claimed;q.owner=candidate;q.claimed=false;q.contest=0;q.rival=warRival(id,q.owner,w.turn);
  w.last={type:lost?"lost":"shift",region:id,actor:candidate};
 }else w.last={type:"press",region:id,actor:candidate};
 if(win&&!mission&&WAR_IDS.includes(r.contractId)){
  const target=w.regions[r.contractId];target.corruption=Math.max(0,target.corruption-10);target.contest=Math.max(0,target.contest-8);
 }
 if(mission?.kind!=="defense"||!mission.success)w.threat=clamp(w.threat+14+(q.corruption>=60?3:0),0,100);
 if(w.threat>=90)w.supplyBroken=true;
}
function settleWar(r,win){
 const w=profile.war,m=r.warMission,meaningful=r.t>=25||r.kills>=12||win||m?.failed;
 if(!m){
  if(!w.enabled||r.endgame.kind!=="contract"||!meaningful)return {marks:0,html:""};
  warAdvance(r,win);return {marks:0,html:'<p class="war-result">⚑ '+warMessage(w)+' · Ameaça ao Freixo: '+w.threat+'/100</p>'};
 }
 if(m.settled)return {marks:0,html:""};m.settled=true;if(m.kind==="escort")return settleTrade(r,win,meaningful);
 let marks=0,note="";
 if(win&&m.success){
  if(m.kind==="siege"){
   const q=w.regions[m.region],first=q.conquests===0,firstBoss=w.bosses[m.boss]===0&&m.boss!=="gatecaptain";
   q.owner=m.owner;q.claimed=true;q.conquests=Math.min(1000000,q.conquests+1);q.corruption=Math.max(0,q.corruption-(m.boss==="gatecaptain"?30:65));q.contest=0;q.rival=warRival(m.region,q.owner,w.turn);
   w.sieges=Math.min(1000000,w.sieges+1);w.bosses[m.boss]=Math.min(1000000,w.bosses[m.boss]+1);
   marks=first?26:17;const keys=Object.keys(GEAR),template=keys[Math.floor(Math.random()*keys.length)];r.gearLoot.push(rollAffixes({template,rarity:firstBoss?"legendary":"epic"}));r.loot[WAR_TERRITORIES[m.region].mat]+=4;
   if(m.owner!=="watch")profile.settlement.rep[m.owner]=Math.min(100,profile.settlement.rep[m.owner]+6);
   note=WAR_TERRITORIES[m.region].post+" conquistado · "+warOwner(m.owner)+" · +"+marks+" marcas"+(firstBoss?" · primeiro chefe territorial: lendário":"");
  }else{
   w.defenses=Math.min(1000000,w.defenses+1);w.threat=Math.max(0,w.threat-55);w.supplyBroken=false;marks=24;
   r.loot.herb+=3;r.loot.resin+=3;r.gearLoot.push(rollAffixes({template:rollGear("elite","forest").template,rarity:"epic"}));note="Pedra do Freixo defendida · suprimentos restaurados · +24 marcas";
  }
 }else if(meaningful){
  w.losses=Math.min(1000000,w.losses+1);
  if(m.kind==="defense"){w.supplyBroken=true;w.threat=Math.min(100,w.threat+10);note="Defesa falhou · suprimentos danificados"}
  else {const q=w.regions[m.region];q.contest=Math.min(100,q.contest+12);q.corruption=Math.min(100,q.corruption+5);note="Cerco falhou · a pressão sobre o posto aumentou"}
 }else note="Operação interrompida · domínio inalterado";
 if(meaningful)warAdvance(r,win);
 return {marks,html:'<p class="war-result">⚑ '+note+'</p>'};
}
// Compact battlefields with fixed usable objective positions; obstacles are
// real collision props. The markers use the existing minimap, not a second HUD.
function makeWarArena(r,spec){
 const m=r.expedition={limit:{x:560,y:350},props:[],grid:new Map(),sites:[],visited:new Set(),opened:0,discovered:0,marks:0,trial:null,mapOpen:false,mapAt:-1,mapDirty:true};
 const positions=[[-320,-215],[-90,-220],[155,-225],[340,-220],[-300,215],[-80,217],[165,225],[345,215]];
 for(const [x,y] of positions){
  const q={x,y,r:28,h:.13,form:r.contract.biome==="frost"?"ice":r.contract.biome==="ash"?"obsidian":"ruin",collision:22};m.props.push(q);
  const key=Math.floor(x/CELL)+","+Math.floor(y/CELL);if(!m.grid.has(key))m.grid.set(key,[]);m.grid.get(key).push(q);
 }
 const sites=spec.kind==="siege"?[{type:"warGate",x:-235,y:0},{type:"warFlag",x:235,y:0}]:[{type:"warBeacon",x:0,y:0}];
 for(const [i,s] of sites.entries())m.sites.push({...s,id:8000+i,seen:true,done:false,war:true});
 r.warMission={...spec,stage:0,charge:0,spawnAt:.5,spawnSerial:0,success:false,failed:false,settled:false,deadline:r.contract.time,wave:0,waveUnits:[],nextWave:1,integrity:100,maxIntegrity:100,bossUnit:null};
 if(spec.kind==="escort")setupTradeEscort(r,spec);
 if(spec.kind==="defense"){
  const maximum=100+15*profile.settlement.buildings.walls;r.warMission.integrity=r.warMission.maxIntegrity=maximum;
 }
 visitMap(r);
}
function warSpawn(r,types,n,center=null,defense=false){
 const w=r.warMission;let spawned=[];
 for(let i=0;i<n;i++){
  const index=w.spawnSerial++,type=types[index%types.length],angle=index*2.399;
  const point=center?{x:center.x+Math.cos(angle)*175,y:center.y+Math.sin(angle)*175}:{x:Math.cos(angle)*455,y:Math.sin(angle)*265};
  const e=spawn(type,{x:clamp(point.x,-485,485),y:clamp(point.y,-285,285)});
  if(defense)e.warRaider=true;
  spawned.push(e);
 }
 return spawned;
}
function warBossDefeated(e){
 if(!Object.hasOwn(WAR_BOSSES,e.type))return false;
 const r=run,w=r.warMission;
 if(w?.kind==="siege"&&w.stage===2&&w.bossUnit===e&&!w.success&&!w.failed){
  w.success=true;r.winPending=true;r.bossHazards=[];addLoot(MONSTERS[e.type].drop,3);toast("ESTANDARTE CONQUISTADO!",4);sfx("upgrade");
 }
 return true;
}
function warEnemyDirective(r,e,dt,speed){
 const w=r.warMission,p=r.player;
 if(w?.kind==="escort")return tradeEnemyDirective(r,e,dt,speed);
 if(w?.kind!=="defense"||!e.warRaider||e.state!=="walk"||dist(e,p)<90)return false;
 const q=r.expedition.sites[0],d=dist(e,q);if(d<45+e.r){
  if(e.attackCd<=0){e.attackCd=1.15;e.swing=.36;const angle=Math.atan2(q.y-e.y,q.x-e.x);
   effect("enemySlash",e.x,e.y,{angle,r:e.r+25,life:.28});particles(q.x,q.y,"#d1b58b",3,42)}
  return true
 }
 const dx=(q.x-e.x)/d,dy=(q.y-e.y)/d,v=tacticDetour(e,r.expedition,{x:dx,y:dy,seek:1},r),x=e.x,y=e.y;
 moveSolid(e,v.x*speed*dt,v.y*speed*dt,r.expedition,true);e.walk+=Math.hypot(e.x-x,e.y-y)*.18;return true;
}
function warTick(r,dt){
 const w=r.warMission;if(!w||w.success||w.failed)return;
 if(r.t>=w.deadline){w.failed=true;return}
 if(w.kind==="escort"){tradeEscortTick(r,dt);return}
 if(w.kind==="siege"){
  const site=r.expedition.sites[w.stage];const live=r.enemies.filter(e=>!e.dead).length;
  if(r.t>=w.spawnAt&&live<17){
   warSpawn(r,["husk",r.contract.roster[1]?.[0]||"knight",r.contract.roster[2]?.[0]||"shade","husk"],w.spawnSerial===0?6:2,site||null);
   w.spawnAt=r.t+3.6;
  }
  if(w.stage<2){
   w.charge=clamp(w.charge+(dist(r.player,site)<=88?dt:-dt*.5),0,8);
   if(w.charge>=8){
    site.done=true;r.expedition.mapDirty=true;w.stage++;w.charge=0;
    r.player.hp=Math.min(r.player.maxhp,r.player.hp+20);
    if(w.stage===2){
     w.bossUnit=spawn(w.boss,{x:0,y:-125});r.bossSpawned=true;toast(MONSTERS[w.boss].name+" defende o posto!",4);sfx("rune");
    }else{toast("Portão tomado · avança ao estandarte leste!",3);sfx("upgrade")}
   }
  }
 }else{
  const site=r.expedition.sites[0];let attackers=0;
  for(const e of w.waveUnits)if(!e.dead&&!e.broken&&!e.stun&&dist(e,site)<68+e.r)attackers+=e.type==="elite"?2:1;
  w.integrity=Math.max(0,w.integrity-(attackers*2.3)*dt);
  if(!w.integrity){w.failed=true;return}
  if(w.wave&&w.waveUnits.every(e=>e.dead)&&!w.nextWave){
   if(w.wave>=3){w.success=true;r.winPending=true;site.done=true;r.expedition.mapDirty=true;toast("VILA DEFENDIDA!",4);sfx("upgrade");return}
   w.nextWave=r.t+2;r.player.hp=Math.min(r.player.maxhp,r.player.hp+16);toast("Onda repelida · prepara a próxima!",2);
  }
  if(w.nextWave&&r.t>=w.nextWave){
   w.wave++;w.nextWave=0;
   const types=w.wave===1?["husk","wolf","husk"]:w.wave===2?["husk","knight","shade"]:["elite","husk","knight","shade"];
   w.waveUnits=warSpawn(r,types,3+w.wave+Number(w.wave===3),null,true);
   if(w.wave===3&&!w.waveUnits.some(e=>e.type==="elite"))w.waveUnits.push(...warSpawn(r,["elite"],1,null,true));
   toast("INVASÃO · ONDA "+w.wave+"/3",3);
  }
 }
}
function warObjective(r){
 const w=r.warMission;if(!w)return "";
 if(w.kind==="escort")return tradeObjective(r);
 if(w.kind==="defense")return "Onda "+w.wave+"/3 · Muralha "+Math.ceil(w.integrity/w.maxIntegrity*100)+"%";
 if(w.stage<2)return (w.stage===0?"Portão oeste":"Estandarte leste")+" · "+Math.floor(w.charge)+"/8 s";
 return "Derrota "+MONSTERS[w.boss].name;
}
function warStatus(r){
 const w=r.warMission;if(!w)return "";
 if(w.kind==="escort")return tradeStatus(r);
 return (w.kind==="defense"?"Defende a muralha":"Cerco · "+Math.min(2,w.stage)+"/2 posições")+" · Restam "+timeFmt(Math.max(0,w.deadline-r.t));
}
function warPattern(e,stage,seq){
 const p=run.player,b=WAR_BOSSES[e.type],a=Math.atan2(p.y-e.y,p.x-e.x),delay=stage===3?.94:1.22;
 e.state="windup";e.attackKind="phasePattern";e.windup=e.attackTime=delay;e.dir={x:Math.cos(a),y:Math.sin(a)};
 const damage=e.damage*.78,color=b.color;
 if(e.type==="thornmatron"){
  for(let i=0;i<stage+2;i++){const z=i?80+24*i:0;hazard("pool",p.x+Math.cos(a+i*2.4)*z,p.y+Math.sin(a+i*2.4)*z,{attackOwner:e.id,r:60+stage*3,delay:delay+i*.18,life:2+stage*.35,damage:damage*.72,color})}
 }else if(e.type==="cinderknell"){
  const n=1+stage*2;for(let i=0;i<n;i++)hazard("line",e.x,e.y,{attackOwner:e.id,angle:a+(i-(n-1)/2)*.37,r:475,width:18+stage*2,delay,damage,color});
  if(stage===3)hazard("pool",p.x,p.y,{attackOwner:e.id,r:62,delay:delay+.45,life:2,damage:damage*.7,color})
 }else if(e.type==="veilwarden"){
  for(let i=0;i<stage+1;i++)hazard("ring",e.x,e.y,{attackOwner:e.id,r:105+i*92,width:20,delay:delay+i*.36,damage,color});
  if(stage>=2)hazard("pool",p.x,p.y,{attackOwner:e.id,r:60,delay:delay+.7,life:2.2,damage:damage*.72,color})
 }else{
  for(let i=0;i<stage*2-1;i++)hazard("line",e.x,e.y,{attackOwner:e.id,angle:a+(i-stage+1)*.52,r:380,width:20,delay,damage,color});
  if(stage>=2)hazard("ring",e.x,e.y,{attackOwner:e.id,r:112,width:20,delay:delay+.4,damage,color})
 }
}
// Original silhouettes for the four new commanders; keyed to real movement,
// windup, hit feedback and phase. No external assets are required.
function drawWarMonster(c,e,t,angle,portrait=false){
 const b=WAR_BOSSES[e.type],r=e.r||b.r,ink=e.flash>0?"#f2e8cd":b.color,dark=b.dark,
  stride=portrait||reduced?0:Math.sin(e.walk||0)*r*.075,charge=e.state==="windup"?1-e.attackTime/Math.max(.1,e.windup):0;
 c.save();c.translate(e.x,e.y);if(!portrait){ell(c,0,r*.57,r*1.19,r*.38,"#08100caa");c.translate(0,-charge*4);c.rotate(Math.sign(Math.cos(angle))*charge*.1)}
 const pts=a=>a.map(([x,y])=>[x*r,y*r]);
 if(e.type==="veilwarden"){
  poly(c,pts([[-.34,-1.12],[-.74,-.68],[-1.04,.12],[-.6,.88],[-.17,.55],[.15,1.12],[.51,.63],[.94,.86],[.76,-.45],[.27,-1.11]]),dark,ink,1.5);
  for(const s of [-1,1]){poly(c,pts([[s*.34,-.9],[s*.99,-1.3],[s*.81,-.56],[s*.52,-.35]]),"#788eac",ink);line(c,s*r*.55,-r*.44,s*r*1.11,r*.38,ink,4);poly(c,pts([[s*1.1,.38],[s*1.37,.15],[s*1.2,.66]]),ink)}
  ell(c,0,-r*.7,r*.26,r*.39,"#101a2b",ink);circle(c,-r*.11,-r*.68,3,ink);circle(c,r*.11,-r*.68,3,ink);
 }else{
  for(const s of [-1,1]){line(c,s*r*.42,r*.37,s*r*.6,r*.91+s*stride,dark,10);line(c,s*r*.6,r*.91+s*stride,s*r*.86,r*.94+s*stride,ink,5)}
  poly(c,pts([[-.72,-.58],[-.84,.05],[-.47,.67],[.47,.67],[.84,.05],[.72,-.58],[.3,-.76],[-.3,-.76]]),dark,ink,1.5);
  if(e.type==="thornmatron"){
   for(const s of [-1,1])for(let i=0;i<3;i++){const x=s*r*(.34+i*.19),y=-r*(.62+i*.21);line(c,s*r*.33,-r*.12,x,y,ink,4);line(c,x,y,x+s*r*.23,y-r*.3,dark,3);poly(c,[[x,y-r*.12],[x+s*r*.32,y-r*.18],[x+s*r*.12,y+r*.08]],ink)}
   for(const s of [-1,1]){line(c,s*r*.65,-r*.2,s*r*1.14,r*.24,dark,10);line(c,s*r*1.14,r*.24,s*r*1.28,r*.65,ink,4)}
   ell(c,0,-r*.52,r*.32,r*.38,"#232d27",ink);circle(c,-r*.11,-r*.54,3,ink);circle(c,r*.11,-r*.54,3,ink);
  }else if(e.type==="cinderknell"){
   for(const s of [-1,1]){poly(c,pts([[s*.55,-.48],[s*1.21,-.7],[s*1.15,.15],[s*.75,.32]]),dark,ink,2);line(c,s*r*.94,.08*r,s*r*1.03,.72*r,ink,10)}
   for(let i=0;i<4;i++)line(c,-r*.43,-r*.1+i*r*.15,r*.43,-r*.1+i*r*.15,"#20190f",4);
   poly(c,pts([[-.39,-.61],[-.31,-1.17],[.31,-1.17],[.39,-.61],[0,-.39]]),ink,"#48332c",2);line(c,-r*.24,-r*.78,r*.24,-r*.78,"#371910",5);
  }else{
   poly(c,pts([[-.83,-.47],[-1.23,-.23],[-1.12,.61],[-.66,.37]]),"#796e60",ink,2);line(c,r*.86,-r*.18,r*1.17,r*.51,dark,10);line(c,r*1.17,r*.51,r*1.42,-r*.24,ink,5);
   for(let i=0;i<4;i++){c.strokeStyle=ink;c.lineWidth=2;c.beginPath();c.ellipse(r*.72+i*r*.14,r*.36+i*r*.1,r*.15,r*.09,.4,0,Math.PI*2);c.stroke()}
   poly(c,pts([[-.38,-.68],[-.24,-1.12],[0,-1.26],[.24,-1.12],[.38,-.68],[.24,-.45],[-.24,-.45]]),ink,dark,2);line(c,-r*.23,-r*.79,r*.23,-r*.79,"#24271f",4);
  }
 }
 const glow=!portrait?Math.max(.25,charge):.5;shine(c,0,-r*.05,r*.4,ink,glow*.4);poly(c,pts([[0,-.3],[.19,-.07],[0,.19],[-.19,-.07]]),ink);
 if(!portrait){c.strokeStyle=ink+"88";c.lineWidth=1+(e.stage||1)*.55;c.beginPath();c.ellipse(0,r*.52,r*(1.33+.08*(e.stage||1)),r*.52,0,0,Math.PI*2);c.stroke()}
 c.restore();
}
function drawWarArena(c,r){
 const w=r.warMission;if(!w)return;if(w.kind==="escort"){drawTradeArena(c,r);return}
 const l=r.expedition.limit;c.save();
 // Palisade and gatehouses make the war arena visually distinct.
 for(let x=-l.x+12;x<l.x;x+=28)for(const y of [-l.y+12,l.y-12]){
  line(c,x,y-11,x,y+9,"#91724b",4);line(c,x,y-4,x+28,y-4,"#594633",3);
 }
 for(const s of r.expedition.sites){
  const active=w.kind==="defense"||r.expedition.sites[w.stage]===s,rad=w.kind==="defense"?70:88,col=s.done?"#86b99b":active?"#e3c184":"#9b8e71";
  ell(c,s.x,s.y+4,rad,rad*.9,col+"18");c.strokeStyle=col;c.lineWidth=active?2.4:1.2;c.setLineDash([8,6]);c.beginPath();c.arc(s.x,s.y,rad,0,Math.PI*2);c.stroke();c.setLineDash([]);
  if(w.kind==="defense"){
   // Four stone piers and a brazier, drawn as the actual objective landmark.
   for(const x of [-35,35]){poly(c,[[s.x+x-12,s.y+18],[s.x+x-12,s.y-27],[s.x+x+12,s.y-27],[s.x+x+12,s.y+18]],"#5d6157","#c1a97e",1.4)}
   line(c,s.x-44,s.y-12,s.x+44,s.y-12,"#79624b",9);shine(c,s.x,s.y-31,55,"#e8ad60",.32);circle(c,s.x,s.y-28,7,"#e9bd81");
  }else{
   line(c,s.x,s.y+17,s.x,s.y-55,"#cbb17e",4);
   poly(c,[[s.x+2,s.y-54],[s.x+43,s.y-47],[s.x+35,s.y-20],[s.x+2,s.y-28]],s.done?"#526c4b":s.type==="warGate"?"#6f4041":"#6b5a36",col,1.4);
   if(active&&w.stage<2){c.strokeStyle="#f3d28a";c.lineWidth=4;c.beginPath();c.arc(s.x,s.y,rad+6,-Math.PI/2,-Math.PI/2+Math.PI*2*w.charge/8);c.stroke()}
  }
  c.textAlign="center";c.font="600 13px system-ui";c.strokeStyle="#121813";c.lineWidth=3;c.fillStyle=col;const label=w.kind==="defense"?"MURALHA · "+Math.ceil(w.integrity/w.maxIntegrity*100)+"%":s.done?"POSIÇÃO CONQUISTADA":s.type==="warGate"?"PORTÃO OESTE":"ESTANDARTE LESTE";c.strokeText(label,s.x,s.y-72);c.fillText(label,s.x,s.y-72);
 }
 c.restore();
}
