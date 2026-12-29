"use strict";
/* 2.0 — O Legado dos Vigias. Orthogonal, normalized v7 extensions.
   Campaign epilogue, heirloom weapons and optional deep expeditions. */
const LEGEND_HEROES={
 naira:{unlock:"Conclui as Catacumbas do Lamento (contrato ou provação).",ready:p=>(p.contracts.crypt?.wins||0)>0||(p.depths.clears.crypt||0)>0,name:"Naira",title:"A Exorcista do Limiar",role:"Sal e controle",desc:"Uma guardiã das inscrições esquecidas, retorna das catacumbas sob um véu de prata.",passive:"Círculo de Sal I, +14 poder rúnico e +4% defesa; −8 vitalidade.",skill:"Liturgia do Silêncio",skillDesc:"Pulso de sal de 170 de alcance: 95 + 60% poder rúnico, desacelera os inimigos e concede escudo por 2 s.",cd:19,stats:{runePower:14,defense:.04,maxhp:-8},starting:{ward:1},visual:{cape:"#796783",trim:"#cfbfe0",armor:"#c1c4c0",hood:"#c9c3b8",glow:"#d5c5ff",style:"ranger"}},
 varek:{unlock:"Abate qualquer chefe lunar durante um eclipse.",ready:p=>Object.values(p.night.bosses).some(n=>n>0),name:"Varek",title:"O Ferreiro da Brasa",role:"Ruptura e fogo",desc:"Guardou o último braseiro até a lua sangrar. As marcas da forja o tornaram um vigia errante.",passive:"Brasa Errante I, +16 vitalidade, +6 dano de arma, −12 velocidade.",skill:"Martelo de Cinábrio",skillDesc:"Impacto de fogo (105 + 85% do dano da arma), 120 de alcance e grande pressão; repele e incendeia.",cd:20,stats:{maxhp:16,damage:6,speed:-12},starting:{ember:1},visual:{cape:"#883f2e",trim:"#e8a26b",armor:"#62575a",hood:"#473133",glow:"#ffad6a",style:"guardian"}}
};
Object.assign(CHARACTERS,LEGEND_HEROES);
Object.assign(FIGHT_STYLES,{
 naira:{name:"Rito do silêncio",desc:"Apara em 0,18 s; +10% pressão e +7 alcance.",pressure:1.10,counter:1.1,parry:.18,block:.62,drain:14,tempo:1,reach:7,tint:"#d5b9f4"},
 varek:{name:"Pancada da forja",desc:"Mais pressão (+30%), aparo de 0,20 s; ataques um pouco mais lentos.",pressure:1.30,counter:1.1,parry:.20,block:.68,drain:13,tempo:1.10,reach:0,tint:"#efb580"}
});
Object.assign(TALENTS,{
 naira:[[ {id:"litany",name:"Litania",desc:"+12 poder rúnico",stats:{runePower:12}},{id:"veilguard",name:"Véu de sal",desc:"+6% defesa",stats:{defense:.06}},{id:"silence",name:"Silêncio eterno",desc:"+35% dano de R",stats:{skillAmp:.35}} ],[{id:"lantern",name:"Lanterna cinérea",desc:"+24 coleta",stats:{magnet:24}},{id:"mercy",name:"Misericórdia",desc:"+14 vitalidade",stats:{maxhp:14}},{id:"rite",name:"Rito veloz",desc:"−18% recarga de R",stats:{abilityCut:.18}}]],
 varek:[[ {id:"anvil",name:"Bigorna",desc:"+5 dano",stats:{damage:5}},{id:"tempered",name:"Ferro temperado",desc:"+0,25 multiplicador golpe forte",stats:{heavyPower:.25}},{id:"kiln",name:"Coração de brasa",desc:"+35% dano de R",stats:{skillAmp:.35}} ],[{id:"cinderheart",name:"Coração de cinza",desc:"+16 vitalidade",stats:{maxhp:16}},{id:"slag",name:"Carapaça de escória",desc:"+5% defesa",stats:{defense:.05}},{id:"smolder",name:"Brasa viva",desc:"+18% amplificação elemental",stats:{elementAmp:.18}}]]
});
Object.assign(TALENT_BRANCHES,{naira:["Liturgia","Misericórdia"],varek:["Bigorna","Fornalha"]});
Object.assign(SPECIALIZATIONS,{
 naira:[{id:"exorcist",name:"Exorcista-Mor",role:"Poder rúnico",desc:"+18 poder rúnico; +15% R.",stats:{runePower:18,skillAmp:.15}},{id:"silverveil",name:"Véu de Prata",role:"Proteção",desc:"+16 vitalidade e +0,3 HP/s.",stats:{maxhp:16,heal:.3}}],
 varek:[{id:"emberlord",name:"Mestre da Fornalha",role:"Fogo",desc:"+18% amplificação elemental.",stats:{elementAmp:.18}},{id:"hammerward",name:"Guardião da Bigorna",role:"Ruptura",desc:"+8 dano e +4% defesa.",stats:{damage:8,defense:.04}}]
});
Object.assign(ART_KEYS.skill,{naira:["power","voidseal"],varek:["power","ember"]});
Object.assign(ART_KEYS.tab,{legend:["power","ascension"],challenges:["power","compass"],weaponpaths:["gear","hammer"]});
const LEGEND_TITLES={
 first:{title:"Vigia da primeira chama",desc:"Conclui 1 caçada.",goal:1,metric:p=>p.wins},
 hunter:{title:"Caçador das mil sombras",desc:"Abate 1.000 criaturas.",goal:1000,metric:p=>p.kills},
 cartographer:{title:"Cartógrafo do Ermo",desc:"Descobre 75 locais.",goal:75,metric:p=>p.exploration.discovered},
 realms:{title:"Senhor dos sete domínios",desc:"Vence nos sete contratos.",goal:7,metric:p=>Object.keys(CONTRACTS).filter(id=>(p.contracts[id]?.wins||0)>0).length},
 luna:{title:"Caçador da Lua Rubra",desc:"Abate os dois chefes lunares.",goal:2,metric:p=>Object.values(p.night.bosses).filter(n=>n>0).length},
 stronghold:{title:"Guardião do Freixo",desc:"Aprimora 15 construções.",goal:15,metric:p=>villageLevel(p.settlement)},
 deep:{title:"Vigia do Abismo",desc:"Conclui uma descida de três andares.",goal:1,metric:p=>Object.values(p.legado.descents).reduce((a,b)=>a+b,0)},
 weapons:{title:"Mestre das sete armas",desc:"Desbloqueia a raiz das sete armas.",goal:7,metric:p=>Object.values(p.legado.weapons).filter(q=>q.nodes.includes("root")).length},
 finale:{title:"Guardião do Último Limiar",desc:"Derrota o Usurpador do Limiar.",goal:1,metric:p=>p.legado.finale},
 prestige:{title:"Vigia imortal",desc:"Ascende uma vez.",goal:1,metric:p=>p.settlement.rank},
 timebound:{title:"Sentinela dos dias",desc:"Resgata 5 desafios periódicos.",goal:5,metric:p=>p.legado.claims},
 technique:{title:"Mestre dos reflexos",desc:"Acumula 30 aparos e esquivas perfeitas.",goal:30,metric:p=>p.legado.reflexes}
};
const WEAPON_PATHS={
 blade:{name:"Aço da Vigília",root:["Fio juramentado","+5% dano de arma",{treeDamage: .05}],a:[["Longo corte","+14 alcance",{range:14}],["Corte soberano","+12% dano de arma",{treeDamage:.12}]],b:[["Gume de contenção","+14% pressão",{treePressure:.14}],["Última guarda","+5% defesa",{defense:.05}]]},
 sabre:{name:"Dança do Luar",root:["Lâmina leve","−5% intervalo do ataque",{intervalCut:.05}],a:[["Passo rápido","+12 velocidade",{speed:12}],["Vendaval","−12% intervalo do ataque",{intervalCut:.12}]],b:[["Gume lunar","+5% crítico",{crit:.05}],["Dança cortante","+14% dano de arma",{treeDamage:.14}]]},
 runeaxe:{name:"Forja Rúnica",root:["Runa entalhada","+10 poder rúnico",{runePower:10}],a:[["Inscrição profunda","+14 poder rúnico",{runePower:14}],["Eco do selo","+16 poder rúnico",{runePower:16}]],b:[["Machado de impacto","+16% pressão",{treePressure:.16}],["Ruptura do Freixo","+0,30 multiplicador do golpe forte",{heavyPower:.30}]]},
 fang:{name:"Presa do Breu",root:["Fio voraz","+4% crítico",{crit:.04}],a:[["Presa venenosa","+12% amplificação elemental",{elementAmp:.12}],["Corrosão antiga","+14% amplificação elemental",{elementAmp:.14}]],b:[["Instinto feroz","+8% dano de arma",{treeDamage:.08}],["Sede de sangue","+1 HP por abate",{killHeal:1}]]},
 spear:{name:"Ponta da Geada",root:["Haste reforçada","+10 alcance",{range:10}],a:[["Ponta longa","+18 alcance",{range:18}],["Estocada certeira","+12% dano de arma",{treeDamage:.12}]],b:[["Guarda de lança","+14% pressão",{treePressure:.14}],["Ponta da muralha","+5% defesa e +8 alcance",{defense:.05,range:8}]]},
 greatsword:{name:"Colheita do Freixo",root:["Lâmina pesada","+5% dano de arma",{treeDamage:.05}],a:[["Gume colossal","+0,22 multiplicador do golpe forte",{heavyPower:.22}],["Segador","+15% dano de arma",{treeDamage:.15}]],b:[["Ferro paciente","+18 vitalidade",{maxhp:18}],["Guardião da colheita","+22% pressão",{treePressure:.22}]]},
 mace:{name:"Bigorna do Ermo",root:["Cabeça reforçada","+8% pressão",{treePressure:.08}],a:[["Rompe-couraças","+18% pressão",{treePressure:.18}],["Martelo profundo","+0,28 multiplicador do golpe forte",{heavyPower:.28}]],b:[["Voto da bigorna","+4% defesa",{defense:.04}],["Muralha de aço","+22 vitalidade",{maxhp:22}]]}
};
const PATH_NODES=["root","a1","a2","b1","b2"],PATH_REQUIRE={root:{rank:1,cost:8,pre:null},a1:{rank:2,cost:15,pre:"root"},a2:{rank:3,cost:22,pre:"a1"},b1:{rank:2,cost:15,pre:"root"},b2:{rank:3,cost:22,pre:"b1"}};
function pathNode(id,node){const d=WEAPON_PATHS[id];return node==="root"?d.root:d[node[0]][Number(node[1])-1]}
function blankPeriod(){return {key:"",progress:0,claimed:false}}
function defaultLegado(){return {heroes:[],titles:[],title:null,weapons:Object.fromEntries(Object.keys(WEAPON_PATHS).map(k=>[k,{nodes:[],path:null}])),descent:null,descents:{crypt:0,forge:0},finale:0,finaleBest:0,reflexes:0,claims:0,daily:blankPeriod(),weekly:blankPeriod()}}
function validPeriod(p){return typeof p?.key==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(p.key)&&Number.isFinite(Date.parse(p.key+"T00:00:00Z"))?{key:p.key,progress:safeInt(p.progress,100000),claimed:p.claimed===true}:blankPeriod()}
function normalizeLegado(raw,p){
 const d=defaultLegado();raw=raw&&typeof raw==="object"?raw:{};
 d.heroes=Array.isArray(raw.heroes)?[...new Set(raw.heroes.filter(x=>Object.hasOwn(LEGEND_HEROES,x)))]:[];
 d.titles=Array.isArray(raw.titles)?[...new Set(raw.titles.filter(x=>Object.hasOwn(LEGEND_TITLES,x)))]:[];
 d.finale=safeInt(raw.finale,1000000);d.finaleBest=safeInt(raw.finaleBest);d.reflexes=safeInt(raw.reflexes);d.claims=safeInt(raw.claims,1000000);
 d.descent=["crypt","forge"].includes(raw.descent)?raw.descent:null;
 for(const id of ["crypt","forge"])d.descents[id]=safeInt(raw.descents?.[id],1000000);
 for(const id of Object.keys(WEAPON_PATHS)){const a=raw.weapons?.[id],q=d.weapons[id];if(Array.isArray(a?.nodes))for(const n of PATH_NODES)if(a.nodes.includes(n)&&(!PATH_REQUIRE[n].pre||q.nodes.includes(PATH_REQUIRE[n].pre)))q.nodes.push(n);q.path=["a","b"].includes(a?.path)&&q.nodes.includes(a.path+"1")?a.path:q.nodes.includes("a1")?"a":q.nodes.includes("b1")?"b":null}
 d.daily=validPeriod(raw.daily);d.weekly=validPeriod(raw.weekly);p.legado=d;refreshLegend(p);
 d.title=d.titles.includes(raw.title)?raw.title:null;return d
}
function refreshLegend(p=profile){const l=p.legado;if(!l)return [];const notes=[];
 for(const [id,h] of Object.entries(LEGEND_HEROES))if(!l.heroes.includes(id)&&h.ready(p)){l.heroes.push(id);notes.push("Novo vigia: "+h.name)}
 for(const [id,t] of Object.entries(LEGEND_TITLES))if(!l.titles.includes(id)&&t.metric(p)>=t.goal){l.titles.push(id);notes.push("Título: "+t.title)}
 return notes
}
function heroUnlocked(id,p=profile){return Object.hasOwn(CHARACTERS,id)&&(!Object.hasOwn(LEGEND_HEROES,id)||p.legado.heroes.includes(id)||LEGEND_HEROES[id].ready(p))}
function legendSelectHero(id){if(mode!=="menu"||!heroUnlocked(id))return false;profile.character=id;refreshLegend();saveProfile();renderMenu();return true}
function legendTitle(id){if(mode!=="menu")return false;refreshLegend();if(id!=="none"&&!profile.legado.titles.includes(id))return false;profile.legado.title=id==="none"||profile.legado.title===id?null:id;saveProfile();renderMenu();return true}
function legendHTML(){
 const l=profile.legado;let h='<section class="legacy2-hero"><small>REGISTRO DOS VIGIAS</small><h3>O Legado dos Vigias</h3><p>'+l.titles.length+' / '+Object.keys(LEGEND_TITLES).length+' títulos · '+(4+l.heroes.length)+'/6 vigias</p><p>'+(l.title?LEGEND_TITLES[l.title].title:"Nenhum título ativo")+'</p></section><div class="legacy2-cards">';
 for(const [id,d] of Object.entries(LEGEND_TITLES)){const earned=l.titles.includes(id),n=earned?d.goal:Math.min(d.goal,d.metric(profile));h+='<article class="legacy2-card '+(earned?"earned":"")+'"><h4>'+artIcon("power",earned?"ascension":"vigor",earned?"✦":"◈")+' '+d.title+'</h4><p>'+d.desc+'</p>'+warBar("Progresso",n/d.goal*100,"#bea77a")+'<small>'+n+'/'+d.goal+'</small><button class="tiny alt" data-legend-title="'+(l.title===id?"none":id)+'" '+(!earned?"disabled":"")+'>'+(earned?(l.title===id?"Remover título":"Exibir título"):"Bloqueado")+'</button></article>'}
 return h+'</div><h3 class="legacy2-heading">Vigias secretos</h3>'+Object.entries(LEGEND_HEROES).map(([id,d])=>'<article class="legacy2-card"><h4>'+d.name+' · '+d.title+'</h4><p>'+d.unlock+'</p><button class="tiny alt" data-village-tab="characters">'+(heroUnlocked(id)?"Ver vigia":"Ver requisitos")+'</button></article>').join("")+deepHTML()+finaleHTML()
}
function pathRank(id){return weaponRank(profile.weaponMastery[profile.character]?.[id]||0)}
function upgradePath(id,node){if(mode!=="menu"||!Object.hasOwn(WEAPON_PATHS,id)||!Object.hasOwn(PATH_REQUIRE,node))return false;const q=profile.legado.weapons[id],req=PATH_REQUIRE[node];if(q.nodes.includes(node)||pathRank(id)<req.rank||profile.marks<req.cost||req.pre&&!q.nodes.includes(req.pre))return false;profile.marks-=req.cost;q.nodes.push(node);if(node!=="root"&&!q.path)q.path=node[0];refreshLegend();saveProfile();renderMenu();return true}
function selectPath(id,path){if(mode!=="menu"||!Object.hasOwn(WEAPON_PATHS,id)||!["a","b"].includes(path)||!profile.legado.weapons[id].nodes.includes(path+"1"))return false;profile.legado.weapons[id].path=path;saveProfile();renderMenu();return true}
let viewedWeaponPath="blade";
function weaponPathsHTML(){
 const id=Object.hasOwn(WEAPON_PATHS,viewedWeaponPath)?viewedWeaponPath:"blade",q=profile.legado.weapons[id],d=WEAPON_PATHS[id],rank=pathRank(id),n=profile.weaponMastery[profile.character]?.[id]||0;
 let h='<section class="legacy2-hero"><h3>Árvores de armas</h3><p>Os nós são permanentes por tipo de arma. Aprende com marcas e patente de '+CHARACTERS[profile.character].name+'. Escolhe um ramo ativo; podes alternar entre ramos aprendidos antes da caçada.</p></section><div class="legacy2-weapon-select">'+Object.keys(WEAPON_PATHS).map(k=>'<button class="tiny '+(k===id?"on":"alt")+'" data-weapon-view="'+k+'">'+artIcon("gear",k,GEAR[k].icon)+' '+GEAR[k].name+'</button>').join("")+'</div><h3 class="legacy2-heading">'+d.name+'</h3><p>Patente '+rank+'/4 · '+n+'/'+WEAPON_XP_MAX+' maestria · '+q.nodes.length+'/5 nós</p>';
 const nodeHTML=key=>{const [name,desc]=pathNode(id,key),v=PATH_REQUIRE[key],owned=q.nodes.includes(key),ready=rank>=v.rank&&profile.marks>=v.cost&&(!v.pre||q.nodes.includes(v.pre));return '<article class="legacy2-card '+(owned?"earned":"")+'"><h4>'+name+'</h4><p>'+desc+'</p><small>Patente '+v.rank+' · '+v.cost+' marcas</small><button class="tiny alt" data-path-node="'+id+':'+key+'" '+(owned||!ready?"disabled":"")+'>'+(owned?"Aprendido":ready?"Aprender":"Bloqueado")+'</button></article>'};
 h+=nodeHTML("root")+'<div class="legacy2-paths">'+["a","b"].map((k,i)=>'<section><h4>'+ (i?"Ramo II":"Ramo I")+(q.path===k?" · ativo":"")+'</h4>'+nodeHTML(k+"1")+nodeHTML(k+"2")+'<button class="tiny '+(q.path===k?"on":"alt")+'" data-path-select="'+id+':'+k+'" '+(!q.nodes.includes(k+"1")||q.path===k?"disabled":"")+'>'+(q.path===k?"Ativo":"Ativar ramo")+'</button></section>').join("")+'</div>';return h
}
function applyWeaponPath(p,id,profileObj=profile){const q=profileObj.legado?.weapons[id];if(!q)return;for(const n of q.nodes)if(n==="root"||n[0]===q.path)adjustStats(p,pathNode(id,n)[2])}
const DAILY_GOALS=[{name:"O Ermo à espreita",metric:"kills",goal:75,marks:12,desc:"Abate 75 criaturas."},{name:"Passos de batedor",metric:"sites",goal:5,marks:12,desc:"Interage com 5 locais."},{name:"A arte do aço",metric:"reflexes",goal:8,marks:14,desc:"Realiza 8 aparos ou esquivas perfeitas."},{name:"O contrato do dia",metric:"wins",goal:1,marks:14,desc:"Vence 1 contrato ou provação."}];
const WEEKLY_GOALS=[{name:"Expurgo do Ermo",metric:"kills",goal:450,marks:42,desc:"Abate 450 criaturas."},{name:"Trilhas esquecidas",metric:"sites",goal:24,marks:40,desc:"Interage com 24 locais."},{name:"Sete noites de vigília",metric:"wins",goal:5,marks:45,desc:"Vence 5 contratos ou provações."},{name:"Mestre da peleia",metric:"reflexes",goal:35,marks:44,desc:"Realiza 35 aparos ou esquivas perfeitas."}];
function challengeKeys(now=new Date()){
 const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now),a=Object.fromEntries(parts.map(x=>[x.type,x.value])),daily=a.year+"-"+a.month+"-"+a.day,day=new Date(daily+"T00:00:00Z");day.setUTCDate(day.getUTCDate()-(day.getUTCDay()+6)%7);return{daily,weekly:day.toISOString().slice(0,10)}
}
function challengeDef(kind,key){const pool=kind==="daily"?DAILY_GOALS:WEEKLY_GOALS,day=Math.floor(Date.parse(key+"T00:00:00Z")/86400000),n=kind==="daily"?day:Math.floor(day/7);return pool[((n%pool.length)+pool.length)%pool.length]||pool[0]}
function refreshChallenges(p=profile,now=new Date()){
 const keys=challengeKeys(now);let changed=false;for(const id of ["daily","weekly"]){const q=p.legado[id];if(!q.key||q.key<keys[id]){p.legado[id]={key:keys[id],progress:0,claimed:false};changed=true}else q.progress=Math.min(q.progress,challengeDef(id,q.key).goal)}
 return changed
}
function claimChallenge(kind,now=new Date()){if(mode!=="menu"||!["daily","weekly"].includes(kind))return false;refreshChallenges(profile,now);const q=profile.legado[kind],d=challengeDef(kind,q.key);if(q.key!==challengeKeys(now)[kind]||q.claimed||q.progress<d.goal)return false;q.claimed=true;profile.legado.claims++;profile.marks+=d.marks;refreshLegend();saveProfile();renderMenu();notify("Desafio concluído · +"+d.marks+" marcas");return true}
function challengesHTML(){if(refreshChallenges())saveProfile();return '<section class="legacy2-hero"><h3>Desafios do Ermo</h3><p>Objetivos cumulativos em contratos e provações. Renovam à meia-noite (horário de Brasília); semana começa na segunda. Resgata antes da renovação. Sem placares ou validação no servidor.</p></section><div class="legacy2-cards">'+["daily","weekly"].map(id=>{const q=profile.legado[id],d=challengeDef(id,q.key);return '<article class="legacy2-card"><small>'+(id==="daily"?"DIÁRIO":"SEMANAL")+" · "+q.key+'</small><h4>'+d.name+'</h4><p>'+d.desc+'</p>'+warBar("Progresso",q.progress/d.goal*100,"#b5c798")+'<p>'+q.progress+'/'+d.goal+' · '+d.marks+' marcas</p><button class="tiny alt" data-challenge-claim="'+id+'" '+(q.claimed||q.progress<d.goal?"disabled":"")+'>'+(q.claimed?"Resgatado":"Resgatar recompensa")+'</button></article>'}).join("")+'</div>'}
function initLegadoRun(r){r.legado={descent:!r.training&&r.endgame.kind==="contract"&&r.contract.dungeon&&profile.legado.descent===r.contractId?{floor:1,total:3,seed:r.worldSeed,guard:null,stair:null}:null,final:r.endgame.kind==="final",period:null,notes:[],settled:false};if(!r.training&&["contract","depths"].includes(r.endgame.kind)){const changed=refreshChallenges();r.legado.period=challengeKeys();if(changed)saveProfile()}}
function settleLegado(r,win){
 const l=profile.legado,q=r.legado;if(!q||q.settled||r.training)return "";q.settled=true;
 const reflex=safeInt((r.combatStats?.parries||0)+(r.combatStats?.perfects||0));l.reflexes=Math.min(1e8,l.reflexes+reflex);
 if(win&&q.descent?.floor===3){l.descents[r.contractId]++;q.notes.push("Três andares concluídos")}
 if(win&&q.final&&q.finalWon){l.finale++;l.finaleBest=l.finaleBest?Math.min(l.finaleBest,Math.floor(r.t)):Math.floor(r.t);q.notes.push("O Último Limiar foi selado")}
 if(q.period){for(const id of ["daily","weekly"]){const a=l[id];if(a.key!==q.period[id]||a.claimed)continue;const d=challengeDef(id,a.key),gain=d.metric==="kills"?r.kills:d.metric==="sites"?r.expedition.opened:d.metric==="reflexes"?reflex:Number(win);const before=a.progress;a.progress=Math.min(d.goal,a.progress+safeInt(gain));if(before<d.goal&&a.progress===d.goal)q.notes.push("Desafio "+(id==="daily"?"diário":"semanal")+" pronto para resgate");}}
 q.notes.push(...refreshLegend());
 return q.notes.map(n=>'<p class="village-result">✦ '+n+'</p>').join("")
}
function legendHeroSkill(r){
 const p=r.player;if(r.charId==="naira"){const rad=170;effect("skillRing",p.x,p.y,{r:rad,life:.9,type:"salt"});p.shield=Math.max(p.shield,2);for(const e of r.enemies)if(!e.dead&&dist(e,p)<rad+e.r&&dungeonLOS(r.expedition,p,e)){damage(e,(95+p.runePower*.60)*(1+p.skillAmp),"salt",false,25);e.slow=Math.max(e.slow,2.8)}particles(p.x,p.y,"#d6c0fb",35,170);sfx("rune")}
 else if(r.charId==="varek"){const rad=120;effect("skillRing",p.x,p.y,{r:rad,life:.75,type:"fire"});effect("embers",p.x,p.y,{r:rad,life:.9,type:"fire"});for(const e of r.enemies)if(!e.dead&&dist(e,p)<rad+e.r&&dungeonLOS(r.expedition,p,e)){damage(e,(105+p.damage*.85)*(1+p.skillAmp),"fire",false,65);knock(e,p,48)}particles(p.x,p.y,"#ef9d5e",32,180);sfx("heavy")}
}
function deepHTML(){return '<h3 class="legacy2-heading">Descidas abissais</h3><p>Três andares procedurais; cada andar exige três selos e um guardião. Conserva tua build e o saque já recolhido (recolhe os orbes antes de descer), mas as criaturas ficam mais fortes. Vence o guardião do terceiro andar para concluir o contrato.</p><div class="legacy2-cards">'+["crypt","forge"].map(id=>'<article class="legacy2-card">'+artScene(id)+'<h4>'+CONTRACTS[id].name+'</h4><p>'+profile.legado.descents[id]+' descidas concluídas</p><button class="tiny '+(profile.legado.descent===id?"on":"alt")+'" data-deep-prepare="'+id+'">Preparar descida</button>'+(profile.legado.descent===id?'<button class="tiny alt" data-deep-prepare="none">Voltar à masmorra comum</button>':'')+'</article>').join("")+'</div>'}
function prepareDescent(id){if(mode!=="menu"||!["crypt","forge","none"].includes(id))return false;profile.legado.descent=id==="none"?null:id;if(id!=="none"){selected=id;changeMode("contract");navigateJournal("contracts")}saveProfile();renderMenu();return true}
Object.assign(SITE_TYPES,{deepStair:{name:"Escada abissal",hint:"Descer ao próximo andar",icon:"⇩",color:"#e2d1aa"}});
function deepGuardStep(r,room,near){
 const d=r.legado?.descent;if(!d||d.floor>=d.total)return false;if(r.expedition.seals<r.expedition.sealsNeeded||r.secretActive)return false;
 if(near&&!d.guard){const elite=spawn("elite",{x:room.x,y:room.y-100,roomId:room.id});elite.maxhp*=1.45;elite.hp=elite.maxhp;elite.damage*=1.08;initPosture(elite);d.guard=elite;room.active=true;toast("Guardião do andar · derrota a sentinela",3)}
 if(d.guard?.dead&&!d.stair){room.cleared=true;r.expedition.marks+=4;const s={id:9000+d.floor,type:"deepStair",x:room.x,y:room.y,seen:true,done:false};r.expedition.sites.push(s);r.expedition.discovered++;r.expedition.mapDirty=true;d.stair=s;toast("PASSAGEM LIBERADA · interage com a escada",4)}
 return true
}
function descendFloor(s){
 const r=run,d=r?.legado?.descent,m=r?.expedition;if(mode!=="playing"||!d||d.floor>=d.total||d.stair!==s||!d.guard?.dead||dist(r.player,s)>55||s.done||r.secretActive||r.depths.trial)return false;
 s.done=true;m.opened++;const totals={marks:m.marks,opened:m.opened,discovered:m.discovered};d.floor++;d.guard=d.stair=null;r.worldSeed=(d.seed+d.floor*2654435761)>>>0;r.bossSpawned=false;r.enemies=[];r.enemyShots=[];r.projectiles=[];r.gems=[];r.bossHazards=[];r.effects=[];r.particles=[];r.numbers=[];r.depths.blasts=[];r.oathPowers.stakes=[];r.player.x=r.player.y=r.cam.x=r.cam.y=0;r.player.dash=0;r.player.inv=1.2;r.player.hp=Math.min(r.player.maxhp,r.player.hp+Math.floor(r.player.maxhp*.25));r.player.potions++;guardRelease();generateDungeon(r);Object.assign(r.expedition,{marks:totals.marks,opened:totals.opened,discovered:totals.discovered+1});if(r.depths.familiar){r.depths.familiar.x=-40;r.depths.familiar.y=25}r.world.baseRooms=1;r.world.baseDiscovered=totals.discovered;toast("ANDAR "+d.floor+"/"+d.total+" · três novos selos",4);updateHud();return true
}
function deepObjective(r){const q=r.legado?.descent;if(!q)return null;const prefix="Andar "+q.floor+"/"+q.total+" · ";return prefix+(q.stair?"Desce pela escada":q.guard&&!q.guard.dead?"Derrota a sentinela":r.bossSpawned?"Derrota "+MONSTERS[r.contract.boss].name:r.expedition.seals<3?"Selos "+r.expedition.seals+"/3":"Encontra a câmara do guardião")}
function scaleDeepEnemy(e,r){const q=r.legado?.descent;if(!q)return;const f=q.floor-1;e.maxhp*=1+f*.12;e.hp=e.maxhp;e.damage*=1+f*.08;e.xp*=1+f*.08}
function drawDeepStair(c,s){if(s.type!=="deepStair")return false;const x=s.x,y=s.y;ell(c,x,y+9,36,20,"#14131be0");poly(c,[[x-30,y-22],[x+30,y-22],[x+32,y+22],[x-32,y+22]],"#393238","#d0b28c",2);for(let i=0;i<6;i++){const w=25-i*2;line(c,x-w,y-13+i*6,x+w,y-13+i*6,"#c9ac7ca8",2)}shine(c,x,y,46,"#dfcda3",.23);return true}

const FINAL_BOSS_ID="usurper";
const FINAL_BOSS={name:"Usurpador do Limiar",family:"Chefe final · Entidade",hp:2380,speed:53,r:49,damage:37,xp:170,color:"#cab8ef",dark:"#4b395f",weak:{salt:1.5,arcane:1.32,steel:.86,venom:.65},drop:"essence",attack:"boss",element:"arcane",desc:"A coroa partida que alimentava as rupturas do Ermo. Sua armadura aprisiona uma entidade de além do mundo.",tip:"Usa sal ou runas. As áreas marcadas explodem em sequência; evita o centro dos anéis e os corredores de ruptura.",phases:["Coroa partida","Trono em ruínas","Último limiar"],reinforce:["nightveil","rotling"]};
MONSTERS[FINAL_BOSS_ID]={...FINAL_BOSS};BOSS_PHASE_NAMES[FINAL_BOSS_ID]=FINAL_BOSS.phases;BOSS_REINFORCE[FINAL_BOSS_ID]=FINAL_BOSS.reinforce;SPIRIT_IDS.add(FINAL_BOSS_ID);
function finaleReady(p=profile){return !!(p.settlement.ending||p.settlement.history.length||p.legado.finale)}
function finaleHTML(){const ok=finaleReady(),l=profile.legado;return '<section class="legacy2-final"><div><small>EPÍLOGO · O ÚLTIMO LIMIAR</small><h3>'+FINAL_BOSS.name+'</h3><p>A origem da corrupção ergue-se depois do desfecho de Pedra do Freixo. Uma arena isolada, três fases e 180 segundos. Leva teu melhor equipamento.</p><p>'+(ok?"Vitórias: "+l.finale+(l.finaleBest?" · melhor "+timeFmt(l.finaleBest):""):"Sela um dos três finais da campanha para liberar.")+'</p><button class="tiny" data-finale="launch" '+(!ok?"disabled":"")+'>'+(l.finale?"Desafiar novamente":"Enfrentar o Usurpador")+'</button></div><canvas width="148" height="172" data-portrait="usurper" aria-label="Retrato do Usurpador do Limiar"></canvas></section>'}
function finaleLaunch(){if(mode!=="menu"||!finaleReady())return false;menuTab="chronicle";return start(false,null,true)!==false}
function finaleOpt(){const opt=trainingConfig();opt.kind="final";opt.relic=profile.endgame.relic;opt.bonus=1;opt.damage=.96;return opt}
function finaleContract(){return {...CONTRACTS.ruins,name:"O Último Limiar",boss:FINAL_BOSS_ID,time:180,reward:0,dungeon:false}}
function makeFinalArena(r){
 const m=r.expedition={limit:{x:620,y:420},props:[],grid:new Map(),sites:[],visited:new Set(),opened:0,discovered:0,marks:0,trial:null,mapOpen:false,mapAt:-1,mapDirty:true};
 // Fixed arena with unobstructed center and four raised pillars along the edge.
 for(const [x,y] of [[-450,-270],[450,-270],[-450,270],[450,270]]){const q={x,y,r:37,h:.22,form:"ruin",collision:30};m.props.push(q);const key=Math.floor(x/CELL)+","+Math.floor(y/CELL);m.grid.set(key,[q])}
 visitMap(r)
}
function finaleTick(r){
 const q=r.legado;if(!q?.final||q.finalWon)return;
 if(!q.finalWave&&r.t>=.5){q.finalWave=true;for(let i=0;i<7;i++){const a=i*6.283/7;spawn(i%3===0?"nightveil":"husk",{x:Math.cos(a)*255,y:Math.sin(a)*255})}toast("O limiar se abre · prepara-te",3)}
 if(!r.bossSpawned&&r.t>=10){r.bossSpawned=true;spawn(FINAL_BOSS_ID,{x:0,y:-215});toast("USURPADOR DO LIMIAR",4);sfx("rune")}
 if(r.t>=r.contract.time)q.finalFailed=true
}
function finalBossDefeated(e){if(e.type!==FINAL_BOSS_ID)return false;const r=run;if(r.legado?.final&&!r.legado.finalWon){const first=!profile.legado.finale;r.legado.finalWon=true;r.bossHazards=[];addLoot("essence",first?8:4);addGearLoot(rollAffixes({template:"runeaxe",rarity:first?"legendary":"epic"}));r.expedition.marks+=first?30:12;r.winPending=true;toast("O ÚLTIMO LIMIAR FOI SELADO",4)}return true}
function finalePattern(e,stage,seq){
 const p=run.player,a=Math.atan2(p.y-e.y,p.x-e.x),delay=stage===3?1.12:1.45,color=stage===3?"#f0be90":"#b9a4e9",d=e.damage*.78;e.state="windup";e.attackKind="phasePattern";e.attackTime=e.windup=delay;e.dir={x:Math.cos(a),y:Math.sin(a)};
 if(seq%2===0){for(let k=0;k<stage+1;k++)hazard("ring",e.x,e.y,{attackOwner:e.id,element:"arcane",r:94+k*87,width:20,delay:delay+k*.40,damage:d,color});if(stage>=2)hazard("pool",p.x,p.y,{attackOwner:e.id,element:"arcane",r:59,delay:delay+.35,life:1.6,damage:d*.65,color})}
 else {for(let k=-stage;k<=stage;k++)hazard("line",e.x,e.y,{attackOwner:e.id,element:"arcane",angle:a+k*.53,r:430,width:24,delay,damage:d,color});if(stage===3)for(let k=0;k<3;k++){const x=p.x+Math.cos(k*2.094)*86,y=p.y+Math.sin(k*2.094)*86;hazard("pool",x,y,{attackOwner:e.id,element:"arcane",r:46,delay:delay+.50+k*.24,life:1.8,damage:d*.65,color})}}
}
function finaleObjective(r){return r.legado?.final?"Último Limiar · "+(r.bossSpawned?"Derrota o Usurpador":"Prepara-te para o usurpador")+" · "+timeFmt(Math.max(0,180-r.t)):null}
let finalBossFrames=[];
function initFinaleArt(){readAtlas("assets/v20/usurper.webp",3,1,256,frames=>{finalBossFrames=frames})}
function drawFinalBoss(c,e,t,angle,portrait=false){
 const v=FINAL_BOSS,stage=e.stage||1,r=e.r||v.r,im=finalBossFrames[stage-1],pose=creaturePose(e,t,angle);
 c.save();c.translate(e.x,e.y);if(!portrait){ell(c,0,r*.65,r*1.33,r*.53,"#100c1dcc");shine(c,0,-r*.1,r*1.25,stage===3?"#f5bb88":v.color,.20);c.translate(0,-pose.bob);c.rotate(reduced?0:pose.tilt)}
 if(im){const size=r*2.26,w=size*im.width/im.height;if(e.flash>0)c.globalAlpha=.8;c.drawImage(im,-w/2,r*.72-size,w,size)}
 else{const color=stage===3?"#f2bf8e":v.color;poly(c,[[-r*.7,-r*.8],[-r*.94,r*.6],[0,r*.88],[r*.96,r*.52],[r*.69,-r*.77]],v.dark,color,2);poly(c,[[-r*.55,-r*.52],[0,-r*.72],[r*.55,-r*.52],[r*.4,r*.46],[0,r*.66],[-r*.4,r*.46]],"#655775",color,2);ell(c,0,-r*.86,r*.3,r*.37,"#292033",color);circle(c,0,-r*.90,4,color);for(let k=0;k<5;k++){const a=k*1.256+t*.6;poly(c,[[Math.cos(a)*r*.71,-r+Math.sin(a)*r*.42],[Math.cos(a+.15)*r*.98,-r+Math.sin(a+.15)*r*.56],[Math.cos(a-.1)*r*.98,-r+Math.sin(a-.1)*r*.56]],color)}}
 if(!portrait&&stage>=2){for(let j=0;j<stage+2;j++){const a=t*.9+j*6.283/(stage+2),x=Math.cos(a)*r*1.05,y=Math.sin(a)*r*.58;circle(c,x,y,3.2,stage===3?"#e9b889":v.color)}}c.restore()
}
/* Spatial index for high projectile counts; geometry and collision rules stay identical. */
function balancedSpawnInterval(t,pace){return Math.max(.15,.25/Math.sqrt(pace),(1.11-t*.004)/pace)}
function projectileGrid(enemies){if(enemies.length<40)return null;const grid=new Map(),size=128;for(const e of enemies){if(e.dead)continue;const k=Math.floor(e.x/size)+","+Math.floor(e.y/size);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(e)}return grid}
function projectileCandidates(grid,q,enemies){if(!grid)return enemies;const x=Math.floor(q.x/128),y=Math.floor(q.y/128),out=[];for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){const a=grid.get((x+dx)+","+(y+dy));if(a)out.push(...a)}return out.sort((a,b)=>a.id-b.id)}
