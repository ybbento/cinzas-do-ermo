"use strict";
// v1.0 — O Último Refúgio. Optional v7 fields preserve all previous saves.
const BUILDINGS={
 forge:{name:"Forja da Vigília",icon:"⚒",mat:"resin",base:12,desc:"+3 de dano de espada por nível.",stats:{damage:3},color:"#e4b377"},
 walls:{name:"Paliçada",icon:"▣",mat:"tooth",base:10,desc:"+2,5% de defesa por nível.",stats:{defense:.025},color:"#aebda1"},
 chapel:{name:"Capela das Brasas",icon:"✧",mat:"salt",base:10,desc:"+6 de poder rúnico por nível.",stats:{runePower:6},color:"#d0b9ef"},
 infirmary:{name:"Botica do Freixo",icon:"❧",mat:"herb",base:11,desc:"+8 de vitalidade por nível; +1 elixir nos níveis 1 e 3.",stats:{maxhp:8},color:"#a6cf91"},
 tower:{name:"Torre dos Batedores",icon:"♜",mat:"essence",base:9,desc:"+12 de coleta por nível.",stats:{magnet:12},color:"#a9cfe0"}
};
const FACTIONS={
 iron:{name:"Companhia do Ferro",symbol:"⚒",color:"#d9b98b",desc:"Ferreiros e guardiões. Aço e juramentos protegem os sobreviventes.",regions:["ruins","ash","forge"],perk:"Dano +3 e defesa +1,5% por patente.",stats:{damage:3,defense:.015}},
 ash:{name:"Círculo do Freixo",symbol:"❧",color:"#aed5a0",desc:"Curandeiros, herboristas e batedores das florestas. Preservam a vida entre as cinzas.",regions:["forest","mire"],perk:"Vitalidade +8 e regeneração +0,20/s por patente.",stats:{maxhp:8,heal:.2}},
 veil:{name:"Ordem da Vigília",symbol:"✧",color:"#c3afe9",desc:"Eruditos e exorcistas. Mantêm fechadas as passagens do outro lado.",regions:["frost","crypt"],perk:"Poder rúnico +9 e recarga da habilidade −3% por patente.",stats:{runePower:9,abilityCut:.03}}
};
const ENDINGS={
 iron:{name:"Aurora de Ferro",label:"Levantar uma muralha",color:"#e3bd83",summary:"Os vigias juram defender cada estrada. A Companhia ergue uma muralha de ferro, e a vila resiste à noite com ferramentas convertidas em armas.",perk:"+6 dano e +3% defesa.",stats:{damage:6,defense:.03}},
 ash:{name:"Sementes nas Cinzas",label:"Restaurar a terra",color:"#b5d9a1",summary:"O Círculo devolve os bosques ao povo. De onde a corrupção recua, surgem hortas e caminhos seguros; a vila floresce entre as ruínas.",perk:"+14 vitalidade e +0,35 regeneração/s.",stats:{maxhp:14,heal:.35}},
 veil:{name:"A Última Vigília",label:"Selar o limiar",color:"#c9b7f5",summary:"A Ordem fecha a passagem entre mundos. Os vigias assumem o dever de manter os selos, e os sinos anunciam uma nova alvorada.",perk:"+18 poder rúnico e −5% recarga da habilidade.",stats:{runePower:18,abilityCut:.05}}
};
const WORLD_EVENTS={
 invasion:{name:"Invasão do Breu",icon:"⚔",color:"#ef9e8e",desc:"Elimina seis invasores corrompidos em 35 segundos.",reward:10,time:35},
 caravan:{name:"Caravana sitiada",icon:"▣",color:"#e6cf92",desc:"Protege a caravana: fica dentro do círculo por 15 segundos acumulados, antes de 35 segundos.",reward:10,time:35},
 salvage:{name:"Fragmentos da Ruptura",icon:"◈",color:"#cbb1f4",desc:"Recolhe três fragmentos com Interagir em 35 segundos, sob ataque.",reward:10,time:35}
};
const WORLD_BOSSES={
 rootlord:{name:"Cervo do Freixo Morto",family:"Chefe de mundo · Amaldiçoado",hp:1010,speed:54,r:48,damage:32,xp:115,color:"#a8cb81",dark:"#344c32",weak:{fire:1.65,steel:.75,arcane:1.15},drop:"resin",attack:"boss",desc:"Um cervo colossal de madeira morta, enraizado no coração das brumas.",tip:"Fogo contra a casca; atravessa os espaços entre ondas de raízes.",regions:["forest","mire"],phases:["Raiz antiga","Coroa partida","Floresta faminta"],reward:"runeaxe",reinforce:["brute","wolf"]},
 ironcolossus:{name:"Colosso da Fornalha",family:"Chefe de mundo · Constructo",hp:1210,speed:45,r:49,damage:36,xp:130,color:"#e1a56e",dark:"#553e31",weak:{arcane:1.55,venom:1.35,steel:.7,fire:.78},drop:"tooth",attack:"boss",desc:"Armaduras de uma legião antiga se fundiram em uma única fornalha ambulante.",tip:"Runas e veneno perfuram o metal; desloca-te entre os corredores de fogo.",regions:["ruins","ash"],phases:["Metal adormecido","Forja abrasada","Ferro incandescente"],reward:"plate",reinforce:["knight","brute"]},
 paleherald:{name:"Arauto do Véu Branco",family:"Chefe de mundo · Espectro",hp:1110,speed:58,r:43,damage:33,xp:120,color:"#b6c9ef",dark:"#40496b",weak:{salt:1.75,arcane:1.25,steel:.6,venom:.4},drop:"essence",attack:"boss",desc:"Um peregrino espectral atravessa o gelo levando o silêncio das montanhas.",tip:"Usa sal ritual, evita os círculos de geada e esquiva entre os feixes.",regions:["frost"],phases:["Véu pálido","Geada quebrada","Último vento"],reward:"bellcharm",reinforce:["frostling","shade"]}
};
for(const[id,b]of Object.entries(WORLD_BOSSES)){MONSTERS[id]={...b,worldBoss:true};BOSS_REINFORCE[id]=b.reinforce;BOSS_PHASE_NAMES[id]=b.phases;}
HEAVY_IDS.add("rootlord");HEAVY_IDS.add("ironcolossus");SPIRIT_IDS.add("paleherald");
Object.assign(SITE_TYPES,{
 worldEvent:{name:"Evento mundial",icon:"✷",color:"#e6b578",hint:"Aceitar evento mundial"},
 worldShard:{name:"Fragmento da Ruptura",icon:"◈",color:"#d4b5ff",hint:"Recolher fragmento"},
 worldBoss:{name:"Chefe de mundo",icon:"♜",color:"#ed947f",hint:"Desafiar chefe de mundo"}
});
const VILLAGE_MAX=3,PRESTIGE_MAX=10,REP_THRESHOLDS=[10,30,60];
const madeLevels=()=>Object.fromEntries(Object.keys(BUILDINGS).map(id=>[id,0]));
const madeReps=()=>Object.fromEntries(Object.keys(FACTIONS).map(id=>[id,0]));
const emptyCycle=()=>({regions:[],event:false,boss:false,dungeon:false,endgame:false});
function normalizeSettlement(raw,p={}){
 const a=raw&&typeof raw==="object"?raw:null,c=a?.cycle;
 const buildings=Object.fromEntries(Object.keys(BUILDINGS).map(k=>[k,safeInt(a?.buildings?.[k],VILLAGE_MAX)])),
 rep=Object.fromEntries(Object.keys(FACTIONS).map(k=>[k,safeInt(a?.rep?.[k],100)])),
 rank=safeInt(a?.rank,PRESTIGE_MAX);
 const oldRegions=Object.keys(CONTRACTS).filter(id=>(p.contracts?.[id]?.wins||0)>0);
 const cycle=a?{regions:Array.isArray(c?.regions)?[...new Set(c.regions.filter(k=>Object.hasOwn(CONTRACTS,k)))]:[],event:!!c?.event,boss:!!c?.boss,dungeon:!!c?.dungeon,endgame:!!c?.endgame}:
 {regions:oldRegions,event:false,boss:false,dungeon:oldRegions.some(id=>CONTRACTS[id].dungeon)||Object.values(p.depths?.clears||{}).some(n=>n>0),endgame:Object.values(p.endgame?.ancestral||{}).some(n=>n>0)||Object.values(p.depths?.clears||{}).some(n=>n>0)};
 return {buildings,rep,faction:Object.hasOwn(FACTIONS,a?.faction)?a.faction:null,rank,cycle,ending:Object.hasOwn(ENDINGS,a?.ending)?a.ending:null,
 history:Array.isArray(a?.history)?a.history.filter(x=>Object.hasOwn(ENDINGS,x)).slice(0,PRESTIGE_MAX):[],
 events:Object.fromEntries(Object.keys(WORLD_EVENTS).map(k=>[k,safeInt(a?.events?.[k])])),
 bosses:Object.fromEntries(Object.keys(WORLD_BOSSES).map(k=>[k,safeInt(a?.bosses?.[k])]))};
}
function villageLevel(s=profile.settlement){return Object.values(s.buildings).reduce((a,b)=>a+b,0)}
function villageTitle(s=profile.settlement){const n=villageLevel(s);return n>=15?"Fortaleza":n>=10?"Bastião":n>=5?"Vila murada":n>=2?"Povoado":"Refúgio"}
function buildingCost(id,s=profile.settlement){const d=BUILDINGS[id],n=s.buildings[id]+1;return{marks:d.base+n*5+(n-1)*4,mat:d.mat,count:n+1}}
function canBuild(id){if(!Object.hasOwn(BUILDINGS,id)||profile.settlement.buildings[id]>=VILLAGE_MAX)return false;const c=buildingCost(id);return profile.marks>=c.marks&&profile.bag[c.mat]>=c.count}
function buildVillage(id){
 if(mode!=="menu"||!canBuild(id))return false;const c=buildingCost(id);profile.marks-=c.marks;profile.bag[c.mat]-=c.count;profile.settlement.buildings[id]++;saveProfile();renderMenu();notify(BUILDINGS[id].name+" · nível "+profile.settlement.buildings[id]);sfx("upgrade");return true
}
function factionRank(rep){return REP_THRESHOLDS.filter(n=>rep>=n).length}
function factionTitle(rep){return ["Visitante","Aliado","Veterano","Guardião"][factionRank(rep)]}
function swearFaction(id){if(mode!=="menu"||!Object.hasOwn(FACTIONS,id)||profile.settlement.faction===id)return false;profile.settlement.faction=id;saveProfile();renderMenu();notify("Lealdade: "+FACTIONS[id].name);return true}
function chronicleGoals(s=profile.settlement){
 return [villageLevel(s)>=2&&!!s.faction,!!s.faction&&s.rep[s.faction]>=12&&s.cycle.regions.length>=2,s.cycle.event&&s.cycle.boss&&s.cycle.dungeon]
}
function canChooseEnding(s=profile.settlement){return !s.ending&&chronicleGoals(s).every(Boolean)}
let pendingEnding=null,pendingPrestige=false;
function selectEnding(id){if(mode!=="menu"||!canChooseEnding()||!Object.hasOwn(ENDINGS,id))return false;pendingEnding=id;renderMenu();return true}
function sealEnding(id){const s=profile.settlement;if(mode!=="menu"||pendingEnding!==id||!Object.hasOwn(ENDINGS,id)||!canChooseEnding())return false;s.ending=id;pendingEnding=null;profile.marks+=20;saveProfile();renderMenu();notify(ENDINGS[id].name+" · +20 marcas · desfecho selado");sfx("upgrade");return true}
function canPrestige(s=profile.settlement){return !!s.ending&&s.cycle.endgame&&s.rank<PRESTIGE_MAX}
function requestPrestige(){if(mode!=="menu"||!canPrestige())return false;pendingPrestige=true;renderMenu();return true}
function ascendPrestige(){
 const s=profile.settlement;if(mode!=="menu"||!pendingPrestige||!canPrestige())return false;s.history.push(s.ending);s.rank++;s.ending=null;s.cycle=emptyCycle();pendingPrestige=false;pendingEnding=null;saveProfile();renderMenu();notify("Prestígio "+s.rank+" · começa uma nova crônica");sfx("upgrade");return true
}
function settlementStats(p,s=profile.settlement){
 for(const[id,n]of Object.entries(s.buildings))if(n){const d=BUILDINGS[id];adjustStats(p,Object.fromEntries(Object.entries(d.stats).map(([k,v])=>[k,v*n])))}
 if(s.buildings.infirmary>0)p.potions+=s.buildings.infirmary===3?2:1;
 if(s.faction){const tier=factionRank(s.rep[s.faction]);if(tier)adjustStats(p,Object.fromEntries(Object.entries(FACTIONS[s.faction].stats).map(([k,v])=>[k,v*tier])))}
 if(s.ending)adjustStats(p,ENDINGS[s.ending].stats);
 p.runePower+=s.rank*2;
}
function settlementOpt(opt){opt.bonus+=profile.settlement.rank*.03;return opt}
function goalLine(done,label){return '<li class="'+(done?'fulfilled':'')+'"><i aria-hidden="true">'+(done?'✓':'◇')+'</i><span>'+label+'</span></li>'}
function villageHTML(){
 const s=profile.settlement,n=villageLevel(s);
 let h='<section class="village-hero"><div class="village-hero-info"><span>Pedra do Freixo</span><h3>'+villageTitle(s)+'</h3><p>'+n+' / 15 melhorias · '+Object.values(s.buildings).filter(x=>x>0).length+'/5 construções</p></div><div class="village-growth"><div><i style="width:'+(n/15*100)+'%"></i></div><small>'+(n===15?'A vila está completa.':'Expande a base com marcas e materiais das caçadas.')+'</small></div></section><div class="village-quick"><button class="tiny alt" data-village-tab="factions">Facções</button><button class="tiny alt" data-village-tab="chronicle">Campanha principal</button><button class="tiny alt" data-village-tab="camp">Melhorias do vigia</button></div>'+rareHuntHTML()+practiceHTML()+'<div class="village-buildings">';
 for(const[id,d]of Object.entries(BUILDINGS)){const level=s.buildings[id],c=buildingCost(id);h+='<article class="village-building" style="--building:'+d.color+'"><canvas width="160" height="100" data-building-art="'+id+'" aria-label="'+d.name+', nível '+level+'"></canvas><div class="village-build-content"><div class="building-head"><h4>'+d.name+'</h4><b>'+level+'/3</b></div><div class="building-levels">'+[1,2,3].map(x=>'<i class="'+(x<=level?'built':'')+'"></i>').join("")+'</div><p>'+d.desc+'</p><div class="village-action">'+(level===3?'<span class="building-complete">Completa</span>':'<small>'+c.marks+' ✦ · '+c.count+' '+MATERIALS[c.mat].name+' <em>('+profile.bag[c.mat]+' teus)</em></small><button class="tiny" data-building="'+id+'" '+(canBuild(id)?'':'disabled')+'>'+(level?'Expandir':'Construir')+'</button>')+'</div></div></article>'}
 return h+'</div>'
}
function factionsHTML(){
 const s=profile.settlement;let h='<section class="v1-intro">'+artScene("chronicle","faction-scene")+'<h3>Os três juramentos</h3><p>Jura lealdade a uma facção. Conclusões de caçadas, abates e eventos aumentam a reputação da facção equipada. A patente concede bônus reais; podes trocar a aliança sem apagar reputação.</p></section><div class="faction-grid">';
 for(const[id,f]of Object.entries(FACTIONS)){const rep=s.rep[id],active=s.faction===id,tier=factionRank(rep);h+='<article class="faction-card '+(active?'sworn':'')+'" style="--faction:'+f.color+'"><div class="faction-crest">'+artIcon("settlement",id,f.symbol)+'</div><div class="faction-heading"><h3>'+f.name+'</h3><span>'+factionTitle(rep)+(active?' · Juramento ativo':'')+'</span></div><p>'+f.desc+'</p><div class="rep-meter"><i style="width:'+rep+'%"></i></div><div class="rep-ticks"><span>0</span><span>10</span><span>30</span><span>60</span><span>100</span></div><p class="rep-value">'+rep+'/100 · Patente '+tier+'/3</p><p class="faction-perk">'+f.perk+'</p><small>Regiões favorecidas: '+f.regions.map(x=>CONTRACTS[x].name).join(" · ")+'</small><button class="tiny '+(active?'on':'alt')+'" data-faction="'+id+'" '+(active?'disabled':'')+'>'+(active?'Juramento prestado':'Jurar lealdade')+'</button></article>'}
 return h+'</div>'
}
function chronicleHTML(){
 const s=profile.settlement,g=chronicleGoals(s),c=s.cycle,rep=s.faction?s.rep[s.faction]:0;
 const chapters=[["A chama sob as cinzas","Um abrigo nasce em Pedra do Freixo.",[goalLine(villageLevel(s)>=2,"Construções aprimoradas: "+Math.min(2,villageLevel(s))+"/2"),goalLine(!!s.faction,"Jura lealdade a uma facção")]],["Juramentos do Ermo","A autoridade do novo refúgio precisa ser reconhecida.",[goalLine(rep>=12,"Reputação da facção ativa: "+Math.min(12,rep)+"/12"),goalLine(c.regions.length>=2,"Contratos comuns em regiões diferentes: "+Math.min(2,c.regions.length)+"/2")]],["O limiar partido","O Ermo tenta romper o mundo dos vivos. Responde à ameaça.",[goalLine(c.event,"Conclui um evento mundial"),goalLine(c.boss,"Abate um chefe de mundo"),goalLine(c.dungeon,"Conclui uma masmorra")]]];
 let h='<section class="v1-intro"><h3>O Último Refúgio</h3><p>A campanha central acompanha a reconstrução do vilarejo e a resistência à corrupção. As missões antigas permanecem disponíveis em Caçada → Missões.</p></section><div class="chronicle-chapters">'+chapters.map((a,i)=>'<article class="chronicle-chapter '+(g[i]?'fulfilled':'')+'"><div class="chapter-seal">'+["I","II","III"][i]+'</div><div><h3>'+a[0]+'</h3><p>'+a[1]+'</p><ul>'+a[2].join("")+'</ul></div></article>').join("")+'</div>';
 if(s.ending){const e=ENDINGS[s.ending];h+='<section class="ending-sealed" style="--ending:'+e.color+'"><small>DESFECHO ATUAL</small><h3>'+e.name+'</h3><p>'+e.summary+'</p><strong>'+e.perk+'</strong><button class="tiny" data-village-tab="prestige">Ver prestígio</button></section>'}
 else{const ready=canChooseEnding(s);h+='<section class="v1-intro ending-intro"><h3>O destino da vila</h3><p>'+(ready?'Escolhe como Pedra do Freixo vai enfrentar a próxima era. O desfecho fica selado neste ciclo e concede uma bênção.':'Conclui os três capítulos para escolher o desfecho. As três possibilidades têm bônus distintos.')+'</p></section><div class="ending-grid">'+Object.entries(ENDINGS).map(([id,e])=>'<article class="ending-card '+(pendingEnding===id?'chosen':'')+'" style="--ending:'+e.color+'"><h4>'+e.name+'</h4><p>'+e.summary+'</p><strong>'+e.perk+'</strong><button class="tiny '+(pendingEnding===id?'on':'alt')+'" data-ending="'+id+'" '+(!ready?'disabled':'')+'>'+e.label+'</button>'+(ready&&pendingEnding===id?'<button class="tiny confirm-ending" data-seal-ending="'+id+'">Confirmar desfecho</button><small>A escolha vale até ascender.</small>':'')+'</article>').join("")+'</div>'}
 return h
}
function prestigeHTML(){
 const s=profile.settlement,ok=canPrestige(s),seen=new Set([...s.history,...(s.ending?[s.ending]:[])]);
 return '<section class="prestige-hero"><div class="prestige-insignia">'+artIcon("power","ascension","✥")+'</div><div><small>PRESTÍGIO</small><h3>Vigia '+(s.rank===0?'do Ermo':"Ascendente "+s.rank)+'</h3><p>'+s.rank+'/'+PRESTIGE_MAX+' ascensões · '+seen.size+'/3 finais descobertos</p></div></section><section class="v1-intro"><h3>Ascender sem perder teu legado</h3><p>Cada ascensão reinicia os objetivos da campanha principal e arquiva seu final. Mantém equipamento, maestria, construções, reputação, relíquias e recursos. Bênção do final anterior é substituída pelo próximo.</p><p>Por nível: +2 poder rúnico, +3% ao multiplicador de marcas e +12% vitalidade dos chefes de mundo.</p><ul class="prestige-goals">'+goalLine(!!s.ending,"Sela um dos três finais")+goalLine(s.cycle.endgame,"Derrota ancestral ou vence provação de endgame")+'</ul>'+(ok?'<button class="tiny" data-prestige="ask">Preparar ascensão</button>'+(pendingPrestige?'<div class="prestige-confirm"><p>A campanha central recomeça. Nenhum item ou construção será perdido.</p><button class="tiny on" data-prestige="confirm">Confirmar ascensão</button><button class="tiny alt" data-prestige="cancel">Cancelar</button></div>':''):'<p class="section-note">'+(s.rank>=PRESTIGE_MAX?"Prestígio máximo alcançado.":"Completa os requisitos acima para ascender.")+'</p>')+'</section><section class="v1-intro"><h3>Crônicas arquivadas</h3><div class="ending-archive">'+Object.entries(ENDINGS).map(([id,e])=>'<div style="--ending:'+e.color+'"><span>'+e.name+'</span><b>'+(seen.has(id)?'Descoberto':'Não descoberto')+'</b></div>').join("")+'</div></section>'
}
function outdoorEvent(id,runs=profile.runs){if(CONTRACTS[id]?.dungeon)return null;const ids=Object.keys(WORLD_EVENTS);return ids[(Math.max(0,runs)+Object.keys(CONTRACTS).indexOf(id))%ids.length]}
function outdoorBoss(id){return Object.keys(WORLD_BOSSES).find(k=>WORLD_BOSSES[k].regions.includes(id))||null}
function eventForecastHTML(id){const ev=outdoorEvent(id),boss=outdoorBoss(id);if(!ev)return "";return '<div class="event-forecast"><span style="color:'+WORLD_EVENTS[ev].color+'">'+WORLD_EVENTS[ev].icon+' '+WORLD_EVENTS[ev].name+' · 00:30</span>'+(profile.wins>0?'<span style="color:'+WORLD_BOSSES[boss].color+'">♜ '+WORLD_BOSSES[boss].name+' · 01:10</span>':'<span>Chefe de mundo após a primeira vitória</span>')+'</div>'}
function eventsHTML(){
 let h='<section class="v1-intro"><h3>O Ermo se move</h3><p>Em contratos comuns de superfície, o evento surge aos 30 s e o portal do chefe de mundo aos 70 s (após tua primeira vitória). São opcionais, marcados no mapa e não encerram o contrato principal. Escolhe uma região para caçar.</p></section><div class="world-board">';
 for(const[id,c]of Object.entries(CONTRACTS)){if(c.dungeon)continue;const ev=outdoorEvent(id),boss=outdoorBoss(id),b=WORLD_BOSSES[boss];h+='<article class="world-board-card" style="--faction:'+b.color+'">'+artScene(id,"event-region-art")+'<div class="world-board-head"><h4>'+c.name+'</h4><button class="tiny '+(selected===id&&profile.endgame.mode==="contract"?'on':'alt')+'" data-contract="'+id+'">'+(selected===id&&profile.endgame.mode==="contract"?'Selecionado':'Selecionar')+'</button></div><div class="event-card-info"><b>'+artIcon("settlement",ev,WORLD_EVENTS[ev].icon)+' '+WORLD_EVENTS[ev].name+'</b><span>'+WORLD_EVENTS[ev].desc+' · +'+WORLD_EVENTS[ev].reward+' marcas</span></div><div class="world-boss-info"><canvas width="110" height="122" data-portrait="'+boss+'" aria-label="'+b.name+'"></canvas><div><b>'+b.name+'</b><p>'+b.tip+'</p><small>'+profile.settlement.bosses[boss]+' abates · '+(profile.wins?"Desafio disponível":"Libera após 1 vitória")+'</small></div></div></article>'}
 return h+'</div>'
}
function initSettlementRun(r){
 const s=profile.settlement,enabled=r.endgame.kind==="contract"&&!r.contract.dungeon;
 r.settlement={enabled,faction:s.faction,event:enabled?outdoorEvent(r.contractId):null,boss:enabled&&profile.wins>0?outdoorBoss(r.contractId):null,eventSite:null,bossSite:null,activeEvent:null,activeBoss:null,eventWon:false,bossWon:false,eventFailed:false,notes:[],rank:s.rank};
}
function worldSitePosition(r,center,min,max,rad,spacing=85,avoidEnemies=false,offset=0){
 const m=r.expedition;
 for(let k=0;k<64;k++){const angle=k*2.399+hash(r.worldSeed,k,91)*.6+offset,z=min+(max-min)*(k%8)/7,x=center.x+Math.cos(angle)*z,y=center.y+Math.sin(angle)*z,pt={x,y};if(isClear(m,x,y,rad)&&!caveBarrier(m,center,pt)&&!m.sites.some(s=>!s.done&&dist(s,pt)<spacing)&&(!avoidEnemies||!r.enemies.some(e=>!e.dead&&dist(e,pt)<e.r+rad+8)))return pt}
 return null
}
function createWorldSite(r,type,center,min,max,rad,spacing){
 const xy=worldSitePosition(r,center,min,max,rad,spacing);if(!xy)return null;
 const m=r.expedition,s={id:1000+m.sites.length,type,...xy,seen:true,done:false};m.sites.push(s);m.discovered++;m.mapDirty=true;return s
}
function activateWorldSite(r,s){s.done=true;r.expedition.opened++;r.expedition.mapDirty=true;effect("skillRing",s.x,s.y,{r:70,life:.75,type:"arcane"});}
function activeWorldChallenge(r){return !!(r.settlement?.activeBoss||r.settlement?.activeEvent||r.rare?.boss||r.night?.boss||r.frontier?.active||r.frontier?.inside)}
function worldChallengeBlocked(r){return r.bossSpawned||r.secretActive||activeWorldChallenge(r)||r.depths.trial||r.expedition.trial}
function worldGuard(r,site,i,variant=false){
 const pool=r.contract.roster.filter(([,t])=>t<=r.t),type=pool[i%pool.length][0],def=MONSTERS[type];
 const pos=worldSitePosition(r,site,85,210,def.r,40,true,i*2.399)||freeSpawn(r,site.x+Math.cos(i*2.399)*140,site.y+Math.sin(i*2.399)*140,def.r);
 const e=spawn(type,pos);if(variant&&!e.variant)applyVariant(e,Object.keys(VARIANTS)[i%4],r);return e
}
function startWorldEvent(site){
 const r=run,v=r.settlement;if(mode!=="playing"||!v?.enabled||v.eventSite!==site||site.done||!v.event||worldChallengeBlocked(r)){toast("Conclui o outro desafio primeiro",2);return false}
 const d=WORLD_EVENTS[v.event],ev={id:v.event,site,until:r.t+d.time,guards:[],shards:[],progress:0,next:r.t+7};activateWorldSite(r,site);v.activeEvent=ev;
 if(ev.id==="invasion"){for(let i=0;i<6;i++)ev.guards.push(worldGuard(r,site,i,i%2===0));}
 else if(ev.id==="caravan"){for(let i=0;i<3;i++)ev.guards.push(worldGuard(r,site,i,i===0));}
 else {for(let i=0;i<3;i++){
 const s=createWorldSite(r,"worldShard",site,85,170,18,69)||createWorldSite(r,"worldShard",site,170,240,14,50);
 if(s)ev.shards.push(s);
 }if(ev.shards.length!==3){for(const s of ev.shards)s.done=true;v.activeEvent=null;v.eventFailed=true;v.notes.push("Ruptura instável · não foi possível localizar os 3 fragmentos");toast("A ruptura se desfez",3);return false}for(let i=0;i<3;i++)ev.guards.push(worldGuard(r,site,i,true))}
 toast(d.name.toUpperCase()+" · "+d.desc,4);updateHud();return true
}
function collectWorldShard(site){
 const r=run,ev=r.settlement?.activeEvent;if(!ev||ev.id!=="salvage"||site.done||!ev.shards.includes(site)||r.t>ev.until)return false;
 activateWorldSite(r,site);particles(site.x,site.y,"#cbb1f4",14,75);ev.progress++;toast("Fragmento "+ev.progress+"/3",2);if(ev.progress>=3)completeWorldEvent(r,true);updateHud();return true
}
function completeWorldEvent(r,won){
 const v=r.settlement,ev=v.activeEvent;if(!ev)return false;v.activeEvent=null;for(const s of ev.shards)s.done=true;r.expedition.mapDirty=true;
 if(won){v.eventWon=true;const d=WORLD_EVENTS[ev.id];r.expedition.marks+=d.reward;const item=rollGear("elite",r.contractId);addGearLoot(rollAffixes({...item,rarity:rankOf(item.rarity)<2?"rare":item.rarity}));addLoot("herb",2);v.notes.push(d.name+" concluído · +"+d.reward+" marcas");toast("EVENTO CONCLUÍDO · "+d.name,4);sfx("upgrade")}
 else{v.eventFailed=true;v.notes.push(WORLD_EVENTS[ev.id].name+" · evento perdido");toast("O evento se encerrou",3)}return true
}
function startWorldBoss(site){
 const r=run,v=r.settlement;if(mode!=="playing"||!v?.boss||v.bossSite!==site||site.done||worldChallengeBlocked(r)){toast("Conclui o outro desafio primeiro",2);return false}
 const id=v.boss,m=MONSTERS[id];const pos=worldSitePosition(r,site,110,190,m.r,45,true);if(!pos){toast("O guardião ainda não encontra espaço para despertar",2);return false}
 activateWorldSite(r,site);const e=spawn(id,pos);e.maxhp*=1+v.rank*.12;e.hp=e.maxhp;v.activeBoss=id;
 toast("CHEFE DE MUNDO · "+m.name,4);sfx("rune");updateHud();return true
}
function worldBossDefeated(e){
 const r=run,v=r.settlement,b=WORLD_BOSSES[e.type];if(!b||v.activeBoss!==e.type)return false;v.activeBoss=null;v.bossWon=true;
 const first=profile.settlement.bosses[e.type]===0;r.bossHazards=[];addLoot(b.drop,5);addGearLoot(rollAffixes({template:b.reward,rarity:first?"legendary":"epic"}));r.expedition.marks+=18;v.notes.push(b.name+" abatido · +18 marcas");r.player.hp=Math.min(r.player.maxhp,r.player.hp+25);r.player.potions++;toast("CHEFE DE MUNDO ABATIDO · caçada continua",4);sfx("upgrade");return true
}
function settlementTick(r,dt){
 const v=r.settlement;if(!v?.enabled)return;
 if(r.bossSpawned){for(const site of [v.eventSite,v.bossSite])if(site&&!site.done){site.done=true;r.expedition.mapDirty=true}}else{
 if(r.t>=30&&!v.eventSite){v.eventSite=createWorldSite(r,"worldEvent",r.player,165,290,32,110);if(v.eventSite)toast("EVENTO · "+WORLD_EVENTS[v.event].name+" · marcado no mapa",3.5)}
 if(v.boss&&r.t>=70&&!v.bossSite){v.bossSite=createWorldSite(r,"worldBoss",r.player,200,350,40,110);if(v.bossSite)toast("CHEFE DE MUNDO · "+WORLD_BOSSES[v.boss].name+" · no mapa",3.5)}
 }
 const ev=v.activeEvent;if(!ev)return;
 if(r.t>ev.until){completeWorldEvent(r,false);return}
 if(ev.id==="invasion"){if(ev.guards.every(e=>e.dead)){completeWorldEvent(r,true);return}if(ev.guards.some(e=>!e.dead&&!r.enemies.includes(e))){completeWorldEvent(r,false);return}}
 if(ev.id==="caravan"){if(dist(r.player,ev.site)<125)ev.progress+=dt;if(ev.progress>=15){completeWorldEvent(r,true);return}}
 if(ev.id!=="invasion"&&r.t>=ev.next){ev.next=r.t+7;if(r.enemies.length<155)for(let i=0;i<2;i++)ev.guards.push(worldGuard(r,ev.site,ev.guards.length,i===0))}
}
function settlementPayout(r,win){
 const v=r.settlement,s=profile.settlement,c=s.cycle;if(!v)return "";
 let earned=0;if(v.faction&&r.kills>=15)earned+=3;if(v.faction&&win)earned+=8;if(v.faction&&v.eventWon)earned+=5;if(v.faction&&v.bossWon)earned+=8;
 if(earned&&FACTIONS[v.faction].regions.includes(r.contractId))earned+=2;
 if(earned){const prev=s.rep[v.faction];s.rep[v.faction]=Math.min(100,prev+earned);if(s.rep[v.faction]>prev)v.notes.push(FACTIONS[v.faction].name+" · +"+(s.rep[v.faction]-prev)+" reputação · "+factionTitle(s.rep[v.faction]));}
 if(v.eventWon){s.events[v.event]++;c.event=true}
 if(v.bossWon){s.bosses[v.boss]++;c.boss=true}
 if(win&&r.endgame.kind==="contract"&&!c.regions.includes(r.contractId))c.regions.push(r.contractId);
 if(win&&r.contract.dungeon)c.dungeon=true;
 if(win&&["depths","ancestral"].includes(r.endgame.kind))c.endgame=true;
 return v.notes.map(n=>'<p class="village-result">◇ '+n+'</p>').join("")
}
function settlementHUD(r){
 const v=r.settlement;if(!v){$("eventHud").textContent="";return}const output=[];
 if(v.activeBoss)$("objective").textContent="Chefe de mundo: "+WORLD_BOSSES[v.activeBoss].name;
 else if(v.activeEvent){const ev=v.activeEvent,progress=ev.id==="invasion"?ev.guards.filter(e=>e.dead).length+"/6":ev.id==="caravan"?Math.min(15,Math.floor(ev.progress))+"/15 s":ev.progress+"/3";output.push(WORLD_EVENTS[ev.id].name+" · "+progress+" · "+Math.max(0,Math.ceil(ev.until-r.t))+"s")}
 else if(v.eventWon)output.push("Evento concluído");
 else if(v.eventSite&&!v.eventSite.done&&!r.bossSpawned)output.push(WORLD_EVENTS[v.event].name+" · no mapa");
 if(v.bossWon)output.push("Chefe de mundo abatido");
 else if(v.bossSite&&!v.bossSite.done&&!r.bossSpawned&&!v.activeBoss)output.push("♜ "+WORLD_BOSSES[v.boss].name+" · no mapa");
 $("eventHud").textContent=output.join(" · ");
}
function worldSiteHint(s){if(s.type==="worldEvent")return "Aceitar "+worldSiteLabel(s);if(s.type==="worldBoss")return "Desafiar "+worldSiteLabel(s);return SITE_TYPES[s.type].hint}
function worldSiteLabel(s){
 const v=run?.settlement;if(s.type==="worldEvent")return WORLD_EVENTS[v?.event]?.name||SITE_TYPES[s.type].name;
 if(s.type==="worldBoss")return WORLD_BOSSES[v?.boss]?.name||SITE_TYPES[s.type].name;return SITE_TYPES[s.type].name
}
function worldEventDraw(c,r){
 const ev=r.settlement?.activeEvent;if(!ev)return;if(ev.id==="caravan"){
 c.save();c.strokeStyle="#e6cf92bc";c.lineWidth=2;c.setLineDash([9,8]);c.beginPath();c.arc(ev.site.x,ev.site.y,125,0,6.283);c.stroke();c.setLineDash([]);c.strokeStyle="#e6cf92";c.lineWidth=5;c.beginPath();c.arc(ev.site.x,ev.site.y,125,-Math.PI/2,-Math.PI/2+Math.PI*2*clamp(ev.progress/15,0,1));c.stroke();c.restore()}
}
function worldBossPattern(e,stage,seq){
 const p=run.player,b=WORLD_BOSSES[e.type],a=Math.atan2(p.y-e.y,p.x-e.x);e.state="windup";e.attackKind="phasePattern";e.windup=stage===3?.86:1.15;e.attackTime=e.windup;e.dir={x:Math.cos(a),y:Math.sin(a)};
 const damage=e.damage*.82,color=b.color;
 if(e.type==="rootlord"){for(let i=0;i<(stage===3?4:3);i++)hazard("ring",e.x,e.y,{attackOwner:e.id,r:105+i*90,width:20,delay:e.windup+i*.32,damage,color});if(stage===3)hazard("pool",p.x,p.y,{attackOwner:e.id,r:70,delay:e.windup+.45,life:2,damage:damage*.7,color})}
 else if(e.type==="ironcolossus"){for(let i=0;i<(stage===3?7:5);i++)hazard("line",e.x,e.y,{attackOwner:e.id,angle:a+(i-(stage===3?3:2))*.34,r:500,width:24,delay:e.windup,damage,color});if(stage===3)hazard("ring",e.x,e.y,{attackOwner:e.id,r:128,width:20,delay:e.windup+.45,damage,color})}
 else{for(let i=0;i<(stage===3?5:3);i++){const rad=i===0?0:100+i*11;hazard("pool",p.x+Math.cos(a+i*2.399)*rad,p.y+Math.sin(a+i*2.399)*rad,{attackOwner:e.id,r:65,delay:e.windup+i*.15,life:2.5,damage:damage*.72,color})}if(stage===3)for(const off of [-.3,.3])hazard("line",e.x,e.y,{attackOwner:e.id,angle:a+off,r:485,width:20,delay:e.windup+.5,damage,color})}
}
function drawWorldBossFallback(c,e,t,angle,portrait){
 const b=WORLD_BOSSES[e.type],r=e.r,col=e.flash>0?"#eee5cf":b.color,dark=b.dark,bob=portrait||reduced?0:Math.sin(t*4+(e.phase||0))*3;
 c.save();c.translate(e.x,e.y);if(!portrait)ell(c,0,r*.55,r*1.45,r*.46,"#070d0cb0");c.translate(0,bob);c.scale(Math.cos(angle)<0?-1:1,1);
 if(e.type==="rootlord"){for(const side of [-1,1]){line(c,side*r*.42,r*.3,side*r*.82,r*1.03,dark,12);line(c,side*r*.78,-r*.15,side*r*1.2,r*.55,col,8);line(c,side*r*.22,-r*.73,side*r*.6,-r*1.27,dark,8);line(c,side*r*.6,-r*1.27,side*r*1.05,-r*1.65,col,5);line(c,side*r*.6,-r*1.27,side*r*.45,-r*1.77,col,4)}poly(c,[[-r*.7,-r*.45],[r*.55,-r*.58],[r*.76,r*.15],[r*.35,r*.63],[-r*.48,r*.62]],dark,col,3);for(let i=0;i<5;i++)line(c,-r*.5+i*r*.24,-r*.35,-r*.42+i*r*.21,r*.52,col,2);poly(c,[[-r*.35,-r*.7],[r*.34,-r*.7],[r*.21,-r*.33],[0,-r*.13],[-r*.24,-r*.32]],"#d6d1b0",dark,3)}
 else if(e.type==="ironcolossus"){for(const side of [-1,1]){line(c,side*r*.55,r*.2,side*r*.63,r*.95,dark,16);poly(c,[[side*r*.65,-r*.55],[side*r*1.08,-r*.42],[side*r*1.18,r*.38],[side*r*.71,r*.5]],dark,col,3)}poly(c,[[-r*.72,-r*.65],[r*.72,-r*.65],[r*.58,r*.64],[-r*.58,r*.64]],dark,"#ad8970",3);poly(c,[[-r*.42,-r*.83],[r*.4,-r*.83],[r*.35,-r*.5],[-r*.35,-r*.5]],"#aaa194",dark,3);for(let i=0;i<4;i++)line(c,-r*.42,r*.1+i*r*.12,r*.4,r*.1+i*r*.12,col,4)}
 else{poly(c,[[-r*.54,-r*.77],[-r*.66,r*.23],[-r*.9,r*1.1],[-r*.21,r*.69],[0,r*1.15],[r*.3,r*.64],[r*.9,r*.95],[r*.51,-r*.66]],dark,col,2);for(const side of [-1,1])poly(c,[[side*r*.38,-r*.58],[side*r*1.25,-r*.97],[side*r*1.05,-r*.21],[side*r*.6,r*.52]],"#8297b0aa",col,2);ell(c,0,-r*.56,r*.33,r*.47,"#cbd3d5");ell(c,0,-r*.5,r*.22,r*.30,dark)}
 shine(c,0,0,r*.55,col,.75);circle(c,0,0,r*.17,col);for(const side of [-1,1])circle(c,side*r*.14,-r*.57,3.2,col);c.restore()
}
function renderVillageBuildings(){
 for(const can of document.querySelectorAll("[data-building-art]")){const id=can.dataset.buildingArt,d=BUILDINGS[id],n=profile.settlement.buildings[id],c=can.getContext("2d");if(!d||!c)continue;drawVillageBuilding(c,can.width,can.height,id,n,d.color)}
}
function drawVillageBuilding(c,w,h,id,n,col){
 c.clearRect(0,0,w,h);c.fillStyle="#1b2520";c.fillRect(0,0,w,h);c.save();c.globalAlpha=n?(.70+n*.10):.50;const size=Math.min(w,h-10)*(n?(.85+n*.05):.78);const painted=drawAtlasCell(c,"settlement",id,(w-size)/2,(h-size)/2-4,size,size);c.restore();if(painted){for(let i=0;i<3;i++)circle(c,w/2+(i-1)*11,h-6,3,i<n?col:"#51564d");return}const x=w*.5,y=h*.78;ell(c,x,y,65,18,"#0d1711");c.save();c.translate(x,y);c.globalAlpha=n?1:.32;
 const count=Math.max(1,n);if(id==="walls"){for(let i=-3;i<=3;i++){const height=28+count*9;poly(c,[[i*15-6,4],[i*15-6,-height],[i*15,-height-9],[i*15+6,-height],[i*15+6,4]],"#62503b",col,1.1)}line(c,-53,-10,53,-10,"#8c7b5c",4)}
 else if(id==="tower"){const height=25+count*11;poly(c,[[-21,0],[-19,-height],[19,-height],[21,0]],"#6c7167","#383d34",2);poly(c,[[-26,-height],[0,-height-16],[26,-height]],"#544134",col,2);for(let i=0;i<count;i++){c.fillStyle=col;c.fillRect(-3,-height+10+i*16,6,9)}}
 else{const width=36+count*10,height=18+count*5;poly(c,[[-width,0],[-width,-height],[width,-height],[width,0]],"#68695a","#312c23",2);poly(c,[[-width-5,-height],[0,-height-22-count*5],[width+5,-height]],"#634736",col,2);c.fillStyle="#382c22";c.fillRect(-6,-15,12,15);for(let i=0;i<count;i++){c.fillStyle=col;c.fillRect(-width+8+i*15,-height+6,7,7)}if(id==="chapel"){line(c,0,-height-30-count*5,0,-height-8,col,3);line(c,-7,-height-23-count*5,7,-height-23-count*5,col,3)}if(id==="forge"){c.fillStyle="#5c554e";c.fillRect(width-15,-height-15,8,24);shine(c,width-13,-4,12,"#ed9c61",.7)}if(id==="infirmary")for(let i=0;i<count;i++)ell(c,-width+9+i*15,5,7,4,"#81a878")}
 c.restore();if(n)for(let i=0;i<n;i++)circle(c,w/2+(i-(n-1)/2)*11,h-7,3,col);
}
