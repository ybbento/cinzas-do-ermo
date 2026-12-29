"use strict";
/* v1.9: optional, expedition-clock lunar campaign. No real-time decay or
   background progression. Rituals and cursed seals are scoped to outdoor contracts. */
const MOON_PHASES=[
 {name:"Lua nova",icon:"●",desc:"Noite escura; criaturas noturnas raras.",chance:.14,pace:1.02},
 {name:"Lua crescente",icon:"☽",desc:"Feras e espectros mais ativos à noite.",chance:.20,pace:1.06},
 {name:"Lua cheia",icon:"○",desc:"Caçada noturna; feras e espectros fortalecidos.",chance:.30,pace:1.12},
 {name:"Eclipse rubro",icon:"◉",desc:"Escuridão durante toda a caçada; altar e chefe lunar.",chance:.36,pace:1.17}
];
const NIGHT_REGIONS=["forest","ruins","mire","frost","ash"],NIGHT_INITIAL=[18,24,36,28,40];
const NIGHT_CREATURES={
 moonfang:{name:"Presalua",family:"Fera noturna",hp:61,speed:114,r:18,damage:15,xp:13,color:"#c7c4dc",dark:"#383b53",weak:{venom:1.65,steel:1.15,salt:.78},drop:"tooth",attack:"pounce",desc:"Uma fera de pelagem prateada que caça sob a luz espectral.",tip:"Veneno e aço. Esquiva do bote anunciado."},
 nightveil:{name:"Vulto da Meia-Noite",family:"Espectro noturno",hp:74,speed:76,r:20,damage:16,xp:15,color:"#b9a7f0",dark:"#3c3156",weak:{salt:1.8,arcane:1.3,steel:.60,venom:.4},drop:"essence",attack:"orb",desc:"Manto de sombras costurado com fagulhas da lua.",tip:"Sal ritual desfaz o manto. Desvia dos orbes."},
 rotling:{name:"Carniçal da Infestação",family:"Maldito infestado",hp:82,speed:69,r:21,damage:17,xp:16,color:"#b5c78b",dark:"#3b5237",weak:{fire:1.7,salt:1.18,venom:.55,steel:.9},drop:"fungus",attack:"claw",desc:"O fungo negro consome o corpo e ergue espinhos vivos.",tip:"Fogo rompe as colônias. Evita o alcance das garras."},
 redharbinger:{name:"Arauto da Lua Rubra",family:"Chefe lunar · Fera",hp:910,speed:65,r:39,damage:26,xp:108,color:"#ed9a9e",dark:"#552e46",weak:{venom:1.55,salt:1.4,steel:.76},drop:"tooth",attack:"boss",element:"arcane",desc:"Um predador mascarado por um crescente sangrento. Renasce em três fases durante o eclipse.",tip:"Veneno ou sal. Entre as marcas do crescente há corredores seguros.",phases:["Crescente rubro","Sangue da lua","Eclipse faminto"],reinforce:["moonfang","rotling"],seal:"fang"},
 hollowabbot:{name:"Abade da Noite Vazia",family:"Chefe lunar · Espectro",hp:960,speed:51,r:40,damage:28,xp:115,color:"#c6b5fa",dark:"#45375f",weak:{salt:1.85,arcane:1.25,steel:.57,venom:.45},drop:"essence",attack:"boss",element:"arcane",desc:"Guardião do altar sem estrelas, com um halo de estilhaços do vazio.",tip:"Sal ritual. Escapa dos anéis e das poças antes das rupturas.",phases:["Voto do vazio","Halo partido","Noite eterna"],reinforce:["nightveil","rotling"],seal:"veil"}
};
const NIGHT_BOSSES={redharbinger:NIGHT_CREATURES.redharbinger,hollowabbot:NIGHT_CREATURES.hollowabbot};
for(const [id,d] of Object.entries(NIGHT_CREATURES)){MONSTERS[id]={...d,nightCreature:true};if(d.phases){BOSS_PHASE_NAMES[id]=d.phases;BOSS_REINFORCE[id]=d.reinforce}}
BEAST_IDS.add("moonfang");BEAST_IDS.add("redharbinger");SPIRIT_IDS.add("nightveil");SPIRIT_IDS.add("hollowabbot");
Object.assign(SITE_TYPES,{nightAltar:{name:"Altar do Eclipse",hint:"Desafiar o chefe lunar",icon:"◉",color:"#de9aca"}});
const NIGHT_RITES={
 blood:{name:"Rito do Sangue",icon:"♢",cost:{herb:2,tooth:1},desc:"+24% dano de arma; −18% vida máxima.",apply:p=>{p.damage*=1.24;p.maxhp=Math.max(1,Math.floor(p.maxhp*.82));p.hp=Math.min(p.hp,p.maxhp)}},
 void:{name:"Rito do Vazio",icon:"✦",cost:{essence:1,salt:1},desc:"+28 poder rúnico; +20% dano recebido.",apply:p=>{p.runePower+=28;p.nightIncoming=(p.nightIncoming||1)*1.20}},
 ash:{name:"Rito da Cinza Negra",icon:"♨",cost:{resin:2,fungus:1},desc:"+18% amplificação elemental de fogo/veneno; −1 elixir (mín. 1).",apply:p=>{p.elementAmp+=.18;p.potions=Math.max(1,p.potions-1)}}
};
const CURSED_SEALS={
 martyr:{name:"Lacre do Mártir",unlock:"Vencer um contrato com ritual",icon:"♢",desc:l=>"+"+(7*l+3)+"% dano de arma; −10% vida máxima.",apply:(p,l)=>{p.damage*=1+.03+.07*l;p.maxhp=Math.max(1,Math.floor(p.maxhp*.9));p.hp=Math.min(p.hp,p.maxhp)}},
 fang:{name:"Presa Rubra",unlock:"Derrotar Arauto da Lua Rubra",icon:"☽",desc:l=>"+"+8*l+" velocidade; +10% dano recebido.",apply:(p,l)=>{p.speed+=8*l;p.nightIncoming=(p.nightIncoming||1)*1.10}},
 veil:{name:"Relicário do Vazio",unlock:"Derrotar Abade da Noite Vazia",icon:"✦",desc:l=>"+"+12*l+" poder rúnico; −1 elixir (mín. 1).",apply:(p,l)=>{p.runePower+=12*l;p.potions=Math.max(1,p.potions-1)}}
};
function defaultNight(){return {enabled:false,turn:0,ritual:null,seal:null,ritesDone:0,regions:Object.fromEntries(NIGHT_REGIONS.map((id,i)=>[id,NIGHT_INITIAL[i]])),bosses:{redharbinger:0,hollowabbot:0},seals:Object.fromEntries(Object.keys(CURSED_SEALS).map(k=>[k,{unlocked:false,xp:0}]))}}
function normalizeNight(raw){
 const d=defaultNight();if(!raw||typeof raw!=="object")return d;
 d.enabled=raw.enabled===true;d.turn=safeInt(raw.turn,1000000);d.ritesDone=safeInt(raw.ritesDone,1000000);
 for(const id of NIGHT_REGIONS)if(raw.regions?.[id]!=null)d.regions[id]=safeInt(raw.regions[id],100);
 for(const id of Object.keys(NIGHT_BOSSES))d.bosses[id]=safeInt(raw.bosses?.[id],1000000);
 for(const id of Object.keys(CURSED_SEALS)){const q=raw.seals?.[id];d.seals[id]={unlocked:q?.unlocked===true||id==="martyr"&&d.ritesDone>0||id==="fang"&&d.bosses.redharbinger>0||id==="veil"&&d.bosses.hollowabbot>0,xp:safeInt(q?.xp,7)};if(!d.seals[id].unlocked)d.seals[id].xp=0}
 d.ritual=Object.hasOwn(NIGHT_RITES,raw.ritual)?raw.ritual:null;d.seal=Object.hasOwn(CURSED_SEALS,raw.seal)&&d.seals[raw.seal].unlocked?raw.seal:null;return d
}
function moonIndex(n=profile.night){return n.turn%MOON_PHASES.length}
function nightSealLevel(q){return q.xp>=7?3:q.xp>=3?2:1}
function nightEligible(id,kind){return kind==="contract"&&NIGHT_REGIONS.includes(id)}
function nightToggle(){if(mode!=="menu")return false;profile.night.enabled=!profile.night.enabled;saveProfile();renderMenu();return true}
function nightCanRite(id,p=profile){return Object.hasOwn(NIGHT_RITES,id)&&Object.entries(NIGHT_RITES[id].cost).every(([k,v])=>p.bag[k]>=v)}
function nightSelectRite(id){if(mode!=="menu"||!profile.night.enabled||id!=="none"&&!nightCanRite(id))return false;profile.night.ritual=id==="none"||profile.night.ritual===id?null:id;saveProfile();renderMenu();return true}
function nightEquipSeal(id){if(mode!=="menu"||!profile.night.enabled||id!=="none"&&(!Object.hasOwn(CURSED_SEALS,id)||!profile.night.seals[id].unlocked))return false;profile.night.seal=id==="none"||profile.night.seal===id?null:id;saveProfile();renderMenu();return true}
function nightBossId(id){return ["ruins","ash"].includes(id)?"hollowabbot":"redharbinger"}
function nightInfestLabel(n){return n>=60?"Infestação crítica":n>=35?"Infestação crescente":"Contida"}
function nightPreview(id){const n=profile.night;if(!n.enabled||!NIGHT_REGIONS.includes(id))return "";const phase=MOON_PHASES[moonIndex(n)];return '<p class="night-preview">'+phase.icon+' '+phase.name+' · '+nightInfestLabel(n.regions[id])+' '+n.regions[id]+'/100</p>'}
function nightForecastHour(id,kind,hour){return profile.night.enabled&&nightEligible(id,kind)&&moonIndex()>=2?21:hour}
function nightHTML(){
 const n=profile.night,idx=moonIndex(n),phase=MOON_PHASES[idx];
 let h='<section class="night-command"><div class="night-moon moon-'+idx+'" aria-hidden="true">'+phase.icon+'</div><div><small>CALENDÁRIO LUNAR · CICLO '+(Math.floor(n.turn/4)+1)+'</small><h3>'+phase.name+'</h3><p>'+phase.desc+'</p><p>Ativa para iniciar a campanha lunar. O calendário só avança ao concluir caçadas externas relevantes (25 s, 12 abates, vitória ou chefe lunar). Sem impacto offline, no treino, em cercos ou endgame.</p><button class="tiny '+(n.enabled?"alt":"")+'" data-night-toggle="1">'+(n.enabled?"Pausar campanha lunar":"Ativar campanha lunar")+'</button></div></section><div class="night-cycle">';
 for(const [i,p] of MOON_PHASES.entries())h+='<span class="'+(i===idx?"current":"")+'">'+p.icon+' '+p.name+'</span>';
 h+='</div><h3 class="night-heading">Infestação dos biomas</h3><div class="night-regions">';
 for(const id of NIGHT_REGIONS){const q=n.regions[id];h+='<article class="night-region"><header>'+artIcon("biome",id,"◆")+'<div><h4>'+CONTRACTS[id].name+'</h4><small>'+nightInfestLabel(q)+'</small></div></header>'+warBar("Infestação",q,q>=60?"#d69a91":q>=35?"#b5a1d4":"#91a97d")+'<p>Chefe do eclipse: '+MONSTERS[nightBossId(id)].name+'</p><button class="tiny alt" data-night-contract="'+id+'">Preparar caçada</button></article>'}
 h+='</div><h3 class="night-heading">Rituais proibidos</h3><p class="section-note">Seleciona um, os ingredientes são consumidos só ao iniciar a próxima caçada externa comum. Vitória com ritual rende +12 marcas e desbloqueia o Lacre do Mártir.</p><div class="night-cards">';
 for(const [id,d] of Object.entries(NIGHT_RITES)){const active=n.ritual===id;h+='<article class="night-card"><h4>'+artIcon("power","voidseal",d.icon)+' '+d.name+'</h4><p>'+d.desc+'</p><small>'+Object.entries(d.cost).map(([k,v])=>v+' '+MATERIALS[k].name+' ('+profile.bag[k]+' teus)').join(' · ')+'</small><button class="tiny '+(active?"on":"alt")+'" data-night-rite="'+(active?"none":id)+'" '+(!n.enabled||!active&&!nightCanRite(id)?"disabled":"")+'>'+(active?"Cancelar ritual":"Preparar ritual")+'</button></article>'}
 h+='</div><h3 class="night-heading">Selos amaldiçoados</h3><p class="section-note">Um selo por vez, além dos três equipamentos. Ganha 1 vínculo por vitória externa e 2 por chefe lunar enquanto equipado. Níveis II e III aos 3 e 7 vínculos. Efeitos só na campanha lunar.</p><div class="night-cards">';
 for(const [id,d] of Object.entries(CURSED_SEALS)){const q=n.seals[id],level=nightSealLevel(q),active=n.seal===id;h+='<article class="night-card"><h4>'+artIcon("reagent","prism",d.icon)+' '+d.name+'</h4><small>'+(q.unlocked?"Nível "+level+"/3 · Vínculo "+q.xp+"/7":d.unlock)+'</small><p>'+d.desc(level)+'</p><button class="tiny '+(active?"on":"alt")+'" data-night-seal="'+(active?"none":id)+'" '+(!n.enabled||!q.unlocked?"disabled":"")+'>'+(q.unlocked?(active?"Desequipar":"Equipar"):"Bloqueado")+'</button></article>'}
 return h+'</div>';
}
function nightPrepareContract(id){if(mode!=="menu"||!NIGHT_REGIONS.includes(id))return false;selected=id;profile.selected=id;changeMode("contract");navigateJournal("contracts");saveProfile();return true}
function initNightRun(r){
 const n=profile.night;if(!n.enabled||!nightEligible(r.contractId,r.endgame.kind)||r.training){r.night=null;return}
 const phase=moonIndex(n),rite=nightCanRite(n.ritual)?n.ritual:null,seal=n.seal&&n.seals[n.seal]?.unlocked?n.seal:null;
 r.night={phase,infestation:n.regions[r.contractId],rite,seal,boss:null,bossWon:null,site:null,settled:false,retryAt:0};
 if(rite){for(const [k,v] of Object.entries(NIGHT_RITES[rite].cost))profile.bag[k]-=v;NIGHT_RITES[rite].apply(r.player);n.ritual=null;saveProfile()}
 else if(n.ritual){n.ritual=null;saveProfile()}
 if(seal)CURSED_SEALS[seal].apply(r.player,nightSealLevel(n.seals[seal]));
 nightClock(r);if(phase===3)placeNightAltar(r);
}
function nightClock(r){if(r.night?.phase===3&&r.world){r.world.phase="Eclipse";r.world.dark=Math.max(.74,r.world.dark)}}
function nightDark(r){return r.night&&(r.world?.phase==="Noite"||r.night.phase===3)}
function nightEnemyChoice(r,roll=null){
 const n=r.night;if(!n||r.frontier?.inside)return null;roll??=Math.random();
 if(n.infestation>=60&&roll<.19)return "rotling";
 if(n.infestation>=35&&roll<.08)return "rotling";
 if(!nightDark(r))return null;
 const chance=MOON_PHASES[n.phase].chance;if(roll<chance)return roll<chance*.53?"moonfang":"nightveil";
 return null
}
function nightSpawnPace(r){const n=r.night;return n?(nightDark(r)?MOON_PHASES[n.phase].pace:1)*(n.infestation>=60?1.10:n.infestation>=35?1.04:1):1}
function nightEnemyScale(e,r){const n=r.night;if(!n||!nightDark(r)||e.isBoss)return;const f=creatureFamily(e.type);if(f==="beast"||f==="spirit"){const mul=1+[.02,.06,.12,.16][n.phase];e.speed*=mul;e.damage*=mul}}
function nightIncoming(p,n){return n*(p.nightIncoming||1)}
function placeNightAltar(r){const n=r.night;if(!n||n.phase!==3||n.site)return false;
 n.site=createWorldSite(r,"nightAltar",r.player,225,430,32,110);n.retryAt=r.t+5;return !!n.site}
function nightTick(r){const n=r.night;if(n?.phase===3&&!n.site&&r.t>=n.retryAt&&!r.bossSpawned&&!r.frontier?.inside)placeNightAltar(r)}
function startNightBoss(s){
 const r=run,n=r?.night;if(mode!=="playing"||!n||n.phase!==3||s!==n.site||s.done||dist(s,r.player)>55||worldChallengeBlocked(r)){toast("Conclui o outro desafio e aproxima-te do altar",2);return false}
 const id=nightBossId(r.contractId),d=NIGHT_BOSSES[id],pos=worldSitePosition(r,s,100,200,d.r,50,true);
 if(!pos){toast("Não há espaço para o chefe despertar",2);return false}
 activateWorldSite(r,s);n.boss=spawn(id,pos);toast(d.name.toUpperCase(),4);sfx("rune");updateHud();return true
}
function nightBossDefeated(e){
 if(!Object.hasOwn(NIGHT_BOSSES,e.type))return false;
 const r=run,n=r.night;if(n?.boss===e&&!n.bossWon){n.boss=null;n.bossWon=e.type;r.bossHazards=[];r.expedition.marks+=20;addLoot(NIGHT_BOSSES[e.type].drop,4);r.player.hp=Math.min(r.player.maxhp,r.player.hp+20);toast("CHEFE LUNAR ABATIDO · caçada continua",4);sfx("upgrade")}
 return true
}
function settleNight(r,win){
 const n=r.night,p=profile.night;if(!n||n.settled)return {marks:0,html:""};n.settled=true;
 if(!(win||n.bossWon||r.t>=25||r.kills>=12))return {marks:0,html:""};
 const old=p.regions[r.contractId],idx=NIGHT_REGIONS.indexOf(r.contractId),next=NIGHT_REGIONS[(idx+1)%NIGHT_REGIONS.length];let marks=0,notes=[];
 p.regions[r.contractId]=clamp(old+(win?-22:10)+(n.phase===3?5:0)-(n.bossWon?18:0),0,100);
 p.regions[next]=clamp(p.regions[next]+(p.regions[r.contractId]>=45?6:n.phase===3?4:-2),0,100);
 p.turn=Math.min(1000000,p.turn+1);
 if(win&&n.rite){p.ritesDone=Math.min(1000000,p.ritesDone+1);marks+=12;p.seals.martyr.unlocked=true;notes.push("Ritual cumprido · +12 marcas")}
 if(n.bossWon){const d=NIGHT_BOSSES[n.bossWon];p.bosses[n.bossWon]=Math.min(1000000,p.bosses[n.bossWon]+1);const seal=p.seals[d.seal],first=!seal.unlocked;seal.unlocked=true;notes.push(d.name+" abatido"+(first?" · "+CURSED_SEALS[d.seal].name+" desbloqueado":""))}
 if(n.seal&&p.seals[n.seal]?.unlocked){const q=p.seals[n.seal],before=nightSealLevel(q);q.xp=Math.min(7,q.xp+(win?1:0)+(n.bossWon?2:0));if(nightSealLevel(q)>before)notes.push(CURSED_SEALS[n.seal].name+" · novo nível "+nightSealLevel(q))}
 notes.push("Infestação: "+old+" → "+p.regions[r.contractId]+" · próxima "+MOON_PHASES[moonIndex(p)].name);
 return {marks,html:notes.map(x=>'<p class="night-result">☽ '+x+'</p>').join("")}
}
function nightHUD(r){const n=r.night;if(!n)return "";if(n.boss)return "Eclipse · "+MONSTERS[n.boss.type].name;if(n.site&&!n.site.done)return "Eclipse · altar marcado";return MOON_PHASES[n.phase].name+" · Infestação "+n.infestation+"%"}
function nightPattern(e,stage,seq){
 const p=run.player,b=NIGHT_BOSSES[e.type],a=Math.atan2(p.y-e.y,p.x-e.x),delay=stage===3?1.05:1.35;
 e.state="windup";e.attackKind="phasePattern";e.windup=e.attackTime=delay;e.dir={x:Math.cos(a),y:Math.sin(a)};
 const damage=e.damage*.8,color=b.color;
 if(e.type==="redharbinger"){
  for(let i=-stage;i<=stage;i++)hazard("line",e.x,e.y,{attackOwner:e.id,element:"arcane",angle:a+i*.48,r:380,width:18+stage,delay,damage,color});
  if(stage>=2)hazard("ring",e.x,e.y,{attackOwner:e.id,element:"arcane",r:145,width:21,delay:delay+.55,damage,color})
 }else{
  for(let i=0;i<stage+1;i++)hazard("ring",e.x,e.y,{attackOwner:e.id,element:"arcane",r:95+98*i,width:19,delay:delay+i*.4,damage,color});
  if(stage>=2)for(let i=0;i<stage;i++)hazard("pool",p.x+Math.cos(i*2.4)*i*76,p.y+Math.sin(i*2.4)*i*76,{attackOwner:e.id,element:"arcane",r:55,delay:delay+.45+i*.24,life:1.9,damage:damage*.65,color})
 }
}
function drawNightSite(c,s,t){
 if(s.type!=="nightAltar")return false;const x=s.x,y=s.y;
 poly(c,[[x-30,y+13],[x-21,y-12],[x-12,y-25],[x+14,y-25],[x+25,y-10],[x+31,y+13]],"#54414f","#bc9abc",2);
 for(const v of [-1,1]){poly(c,[[x+v*24,y+8],[x+v*27,y-36],[x+v*12,y-25]],"#5c455c","#c3a0c7")}
 circle(c,x,y-24,14,"#d797a8");circle(c,x+5,y-27,12,"#2d233f");if(!s.done)shine(c,x,y-22,45,"#d996d9",.35);return true
}
function drawNightMonster(c,e,t,angle,portrait=false){
 const d=NIGHT_CREATURES[e.type],boss=!!d.phases,r=e.r||d.r,ink=e.flash>0?"#eee2d9":d.color,dark=d.dark,pose=creaturePose(e,t,angle),sway=portrait||reduced?0:pose.step;
 c.save();c.translate(e.x,e.y);if(!portrait){ell(c,0,r*.65,r*1.3,r*.44,"#0b0d15bb");c.translate(Math.cos(angle)*pose.push,-(reduced?0:pose.bob));c.rotate(reduced?0:pose.tilt)}const pts=a=>a.map(([x,y])=>[x*r,y*r]);
 if(e.type==="moonfang"||e.type==="redharbinger"){
  const sign=Math.cos(angle)<0&&!portrait?-1:1;c.scale(sign,1);
  if(boss){for(const side of [-1,1]){line(c,side*r*.47,r*.24,side*r*.72,r*.85+sway*side*3,dark,11);line(c,side*r*.72,r*.85,side*r*.94,r*.94,ink,4)}poly(c,pts([[-.65,-.73],[-.9,-.1],[-.48,.57],[.44,.57],[.91,-.23],[.58,-.85]]),dark,ink,2);line(c,r*.52,-r*.4,r*1.18,r*.30,ink,9);line(c,-r*.5,-r*.37,-r*1.14,r*.4,ink,9);for(const side of [-1,1])for(let j=0;j<3;j++)line(c,side*r*1.08+j*3,r*.35,side*r*1.35+j*3,r*.6,ink,2.5)}
  else{for(const side of [-1,1])for(let j=0;j<2;j++){const x=side*r*(.61+j*.43);line(c,x,r*.16,x+sway*side*3,r*.91,dark,5);line(c,x+sway*side*3,r*.91,x+7,r*.94,ink,2.5)}poly(c,pts([[-1.16,-.17],[-.82,-.55],[.62,-.64],[1.02,-.24],[.52,.38],[-.71,.43]]),dark,ink,1.4);poly(c,pts([[-.97,-.24],[-1.62,-.67],[-1.27,.16]]),ink)}
  const hx=boss?0:.84,hy=boss?-.84:-.42;poly(c,pts([[hx-.42,hy-.11],[hx-.39,hy-.6],[hx-.1,hy-.28],[hx+.21,hy-.59],[hx+.43,hy-.06],[hx+.63,hy+.24],[hx+.14,hy+.42],[hx-.35,hy+.18]]),ink,dark,1.5);line(c,(hx+.18)*r,(hy+.03)*r,(hx+.42)*r,(hy+.05)*r,"#f3d1a6",3);
 }else if(e.type==="rotling"){
  for(const s of [-1,1]){line(c,s*r*.35,r*.35,s*r*.54,r*.89+sway*s*3,dark,8);line(c,s*r*.56,-r*.22,s*r*1.02,r*.28,ink,7);for(let j=0;j<3;j++)line(c,s*r*.97,r*.26,s*r*(1.23+j*.09),r*(.48+j*.09),ink,2)}
  poly(c,pts([[-.68,-.48],[-.64,.41],[-.28,.66],[.49,.49],[.72,-.3]]),dark,ink,1.4);ell(c,0,-r*.57,r*.31,r*.38,"#596547",ink);for(let i=0;i<5;i++){const x=(i-2)*r*.27,y=-r*(.68+Math.abs(i-2)*.10);line(c,x,-r*.16,x,y,ink,3);ell(c,x,y,r*.17,r*.11,ink)}
 }else{
  poly(c,pts([[-.30,-1.08],[-.79,-.59],[-.94,.29],[-.58,.78],[-.18,.53],[.04,1.02],[.43,.65],[.94,.83],[.76,-.36],[.21,-1.03]]),dark,ink,1.8);
  for(const s of [-1,1]){line(c,s*r*.47,-r*.45,s*r*.95,-r*.06,ink,boss?5:3);poly(c,pts([[s*.86,-.19],[s*1.24,.05],[s*.99,.41]]),ink)}ell(c,0,-r*.69,r*.26,r*.34,"#171327",ink);circle(c,-r*.095,-r*.69,2.5,"#f8e2fa");circle(c,r*.095,-r*.69,2.5,"#f8e2fa");
 }
 if(boss){c.strokeStyle=ink;c.lineWidth=2.2;c.beginPath();c.arc(0,-r*.72,r*.72,-Math.PI*.95,Math.PI*.65);c.stroke();for(let j=0;j<5+(e.stage||1);j++){const a=j*6.283/(5+(e.stage||1))+(portrait?0:t*.5);poly(c,pts([[Math.cos(a)*1.17,Math.sin(a)*1.17-.65],[Math.cos(a+.11)*1.29,Math.sin(a+.11)*1.29-.65],[Math.cos(a-.11)*1.35,Math.sin(a-.11)*1.35-.65]]),ink)}}
 shine(c,0,-r*.1,r*.52,ink,portrait?.22:.24+pose.wind*.25);poly(c,pts([[-.14,-.24],[.14,-.24],[.22,.04],[0,.22],[-.22,.04]]),ink);c.restore()
}
