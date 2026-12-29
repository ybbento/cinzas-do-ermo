const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
class Node{
 constructor(){this.classList={add(){},remove(){},toggle(){}};this.style={};this.childNodes=[];this.textContent="";this.innerHTML="";this.disabled=false;this.dataset={};this.scrollTop=0;this.events={};this.tagName="BUTTON";this.id=""}
 addEventListener(name,fn){this.events[name]=fn} setAttribute(){} focus(){} scrollIntoView(){} getClientRects(){return [{}]} click(){this.onclick?.()} setPointerCapture(){} append(...x){this.childNodes.push(...x)} replaceChildren(...x){this.childNodes=x} querySelector(){return new Node()} querySelectorAll(){return []} getContext(){return{setTransform(){}}} getBoundingClientRect(){return{left:0,top:0,width:100,height:100}}
}
const nodes=new Map(),storage=new Map();storage.set("cinzas-do-ermo-profile-v1",JSON.stringify({version:2,marks:17,best:120,kills:52,wins:1,runs:3,up:{vital:2,steel:1,herbs:0},bag:{resin:3,salt:3,tooth:2,herb:4,essence:1,fungus:2},stock:{fire:0,salt:0,venom:0,potion:0,tonic:0},bestiary:{husk:12},contracts:{forest:{wins:1,best:120,runs:3}},selected:"forest",loadout:{oil:null}}));
const cx=vm.createContext({console,Math,Map,Set,JSON,Number,Array,Date,Infinity,innerWidth:1200,innerHeight:800,devicePixelRatio:1,performance:{now:()=>0},navigator:{maxTouchPoints:0},matchMedia:()=>({matches:false}),localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},document:{getElementById:k=>{if(!nodes.has(k))nodes.set(k,new Node());return nodes.get(k)},createElement:()=>new Node(),addEventListener(){},querySelectorAll:()=>[]},addEventListener(){},requestAnimationFrame(){},setTimeout:()=>0,clearTimeout(){},window:{}});
vm.runInContext(["docs/art.js","docs/content.js","docs/systems.js","docs/adventure.js","docs/campaign.js","docs/legacy.js","docs/endgame.js","docs/input.js","docs/choices.js","docs/heroes.js","docs/sprites.js","docs/creatures.js","docs/immersion.js","docs/scenery.js","docs/soundscape.js","docs/world.js","docs/tactics.js","docs/depths.js","docs/settlement.js","docs/arena.js","docs/combat.js","docs/forge-combat.js","docs/scars.js","docs/secrets.js","docs/mobile.js","docs/oaths.js","docs/war.js","docs/trade.js","docs/night.js","docs/legacy2.js","docs/game.js"].map(f=>fs.readFileSync(f,"utf8")).join("\n"),cx);
const r=s=>vm.runInContext(s,cx),eq=(s,v)=>assert.equal(r(s),v),near=(s,v)=>assert(Math.abs(r(s)-v)<.001);
eq("profile.version",7);eq("profile.marks",17);eq("profile.bestiary.husk",12);eq("profile.up.vital",2);eq("profile.gear.length",3);eq("equippedGear().length",3);eq("normalizeProfile({version:1,marks:42,up:{}}).marks",42);
eq('craft("fire")',true);eq("profile.bag.resin",1);eq("profile.stock.fire",1);eq('craft("fire")',false);r('equip("fire");start()');eq("run.prep.oil","fire");eq("profile.stock.fire",0);eq("run.player.maxhp",122);eq("run.player.damage",29);
r('let husk=spawn("husk"),shade=spawn("shade");husk.hp=1000;shade.hp=1000;');near('damage(husk,100,"fire")',155);near('damage(shade,100,"steel")',55);near('damage(shade,100,"salt")',180);r("husk.hp=1000;strike(husk,100)");near("husk.hp",1000-100-45*1.55);
r("keys.add('d');update(.1);keys.clear()");assert(r("run.player.x")>0);r("heavy();castRune();dash();charSkill()");eq("run.player.heavyCd",2.45);eq("run.player.runeCd",9);eq("run.player.dashCd",2.8);eq("run.player.skillCd",17);eq("run.player.anim.kind","skill");
r('setMode("paused");let stamp=run.t;update(3)');eq("run.t",r("stamp"));r('setMode("playing");gainXp(18)');eq("mode","choice");assert.equal(nodes.get("choiceCards").childNodes.length,3);nodes.get("choiceCards").childNodes[0].onclick();eq("mode","playing");
r('let wolf=spawn("wolf");wolf.x=run.player.x+140;wolf.y=run.player.y;beginAttack(wolf,"pounce")');eq("wolf.state","windup");r("executeAttack(wolf)");eq("wolf.state","pounce");r('let caster=spawn("shade");beginAttack(caster,"orb");executeAttack(caster)');assert(r("run.enemyShots.length")>0);
r('run.up.blade=3;run.up.ember=2;run.pending=1;chooseUpgrade()');assert(nodes.get("choiceCards").childNodes[0].innerHTML.includes("Lâmina Solar"));nodes.get("choiceCards").childNodes[0].onclick();eq("run.up.solar",1);r("husk.hp=1000;husk.dead=false;run.prep.oil=null;strike(husk,100)");near("husk.hp",1000-100-58*1.55);
r('addLoot("herb",2);addGearLoot({template:"plate",rarity:"epic"});run.t=run.contract.time;update(.01)');eq("run.bossSpawned",true);r('let boss=run.enemies.find(e=>e.isBoss);damage(boss,999999,"salt");boss.transition=0;damage(boss,999999,"salt");boss.transition=0;damage(boss,999999,"salt");update(.01)');eq("mode","result");eq("profile.bestiary.boss",1);eq("profile.contracts.forest.wins",2);eq("profile.evolutions.solar",1);eq("profile.gear.length",5);let marks=r("profile.marks");r("finish(true)");eq("profile.marks",marks);eq("profile.gear.length",5);
r('let plate=profile.gear.find(i=>i.template==="plate"&&i.rarity==="epic");equipGear(plate.id)');eq("profile.equipped.armor",r("plate.id"));near("gearStats(plate).maxhp",24.96);
r('profile.character="orun";start()');eq("run.up.ward",1);eq("run.charId","orun");assert(r("run.player.maxhp")>155);r("charSkill()");eq("run.player.shield",4.5);r("let oldHP=run.player.hp;hitPlayer(100,-100,0)");assert(r("oldHP-run.player.hp")<35);r("finish(false,true)");
r('profile.character="lys";start()');eq("run.up.bolt",1);r("charSkill()");eq("run.projectiles.length",5);assert(r("run.projectiles.every(x=>x.pierce===3&&x.style==='signature')"));r("run.up.harpoon=1;run.up.bolt=4;spawn('husk');fireBolt()");eq("run.projectiles.length",7);r("finish(false,true)");
r('profile.character="maura";start()');eq("run.up.venom",1);r('run.enemies=[];let testHusk=spawn("husk");testHusk.x=0;testHusk.y=0;charSkill()');assert(r("testHusk.dead"));r("finish(false,true)");
for(const id of ["ruins","mire"]){r('selected="'+id+'";start();run.t=run.contract.time;update(.01)');eq("run.bossSpawned",true);assert(r("run.enemies.some(e=>e.type===run.contract.boss)"));r("finish(false,true)")}
eq("normalizeProfile(JSON.parse(localStorage.getItem(profileKey))).version",7);assert(r("normalizeProfile(JSON.parse(localStorage.getItem(profileKey))).gear.length>=5"));
r('selected="forest";profile.character="edrik";start();run.player.maxhp=10000;run.player.hp=10000;for(let i=0;i<6000;i++){if(mode==="choice"){document.getElementById("choiceCards").childNodes[0].onclick()}if(mode!=="playing")break;if(i%180===0)castRune();if(i%45===0)heavy();if(i%330===0)charSkill();keys.clear();keys.add(["w","d","s","a"][Math.floor(i/88)%4]);update(.05)}');assert(r("Number.isFinite(run.player.hp)&&Number.isFinite(run.player.x)&&Number.isFinite(run.t)"));assert(r("run.enemies.length<=155"));
console.log("PASS regressão v0.3: migração, quatro vigias e habilidades, equipamento/raridades, fraquezas, crafting, evolução garantida e efeito real, loot, chefes, persistência, simulação longa.");
// V0.4: migration and talent/forge ownership, collision and exploration.
r('profile=normalizeProfile({version:3,marks:200,character:"edrik",gear:starterGear(),gearSeq:3,equipped:{weapon:"g1",armor:"g2",charm:"g3"},bag:starterBag(),up:{},evolutions:{solar:2}});selected="forest"');eq("profile.mastery.edrik.points",1);eq("profile.evolutions.solar",2);eq("profile.gear[0].forge",0);
eq('unlockTalent("edrik","sweep")',false);eq('unlockTalent("edrik","edge")',true);eq("profile.mastery.edrik.points",0);eq("profile.mastery.maura.points",1);r("start()");eq("run.player.damage",32);eq("run.expedition.sites.length",13);assert(r("run.expedition.discovered>=1"));assert(r("run.expedition.props.some(q=>q.collision>0)"));
r('let m=run.expedition,rock=m.props.find(q=>q.collision>20&&isClear(m,q.x-q.collision-15,q.y,13));let actor={x:rock.x-rock.collision-15,y:rock.y,r:13};moveSolid(actor,rock.collision*3,0,m)');assert(r("isClear(m,actor.x,actor.y,actor.r)"));assert(r("actor.x<rock.x"));r('actor={x:m.limit.x-14,y:0,r:13};moveSolid(actor,150,0,m)');assert(r("actor.x<=m.limit.x-13"));
r('let chest=m.sites.find(s=>s.type==="chest");run.player.x=chest.x;run.player.y=chest.y;visitMap(run);let n=run.gearLoot.length');eq("useSite()",true);eq("run.gearLoot.length",r("n")+1);eq("run.expedition.marks",3);eq("useSite()",false);eq("run.expedition.opened",1);
r('let treasure=m.sites.find(s=>s.type==="treasure");run.player.x=treasure.x;run.player.y=treasure.y;visitMap(run)');eq("useSite()",true);eq("m.marks",10);eq("m.opened",2);
r('let trial=m.sites.find(s=>s.type==="trial");run.player.x=trial.x;run.player.y=trial.y;visitMap(run);useSite();run.kills+=7;updateExpedition(.05)');eq("m.trial",null);eq("m.marks",16);
r('run.t=61;let beforeMastery=profile.mastery.edrik.points;finish(false,true)');eq("profile.mastery.edrik.points",r("beforeMastery")+1);eq("profile.exploration.opened",3);eq('unlockTalent("edrik","sweep")',true);
r('let oldMarks=profile.marks,oldResin=profile.bag.resin;profile.gear[0].forge=0;let cost=forgeCost(profile.gear[0]);');eq('forgeWeapon("g1")',true);eq("profile.gear[0].forge",1);eq("profile.marks",r("oldMarks-cost.marks"));eq("profile.bag.resin",r("oldResin-cost.count"));near("gearStats(profile.gear[0]).damage",2.26);eq('forgeWeapon("g2")',false);
r('let saved=normalizeProfile(JSON.parse(localStorage.getItem(profileKey)));');eq("saved.gear[0].forge",1);eq('saved.mastery.edrik.nodes.includes("sweep")',true);eq('saved.mastery.edrik.points',0);
r('profile.gear=[{id:"g11",template:"sabre",rarity:"legendary",forge:2},{id:"g12",template:"plate",rarity:"legendary"},{id:"g13",template:"moon",rarity:"legendary"}];profile.equipped={weapon:"g11",armor:"g12",charm:"g13"};start();run.player.hp=1');r("hitPlayer(999999,-100,0)");eq("run.player.deathGuard",true);near("run.player.hp",r("run.player.maxhp*.25"));r("run.player.inv=0;run.player.hitCd=0;hitPlayer(999999,-100,0)");assert(r("run.player.hp<=0"));r("run.player.hp=1;run.player.hitCd=0;potion()");near("run.player.hp",65);r("dash()");eq("run.player.dashCd",2);eq("run.player.attackCd",0);
r('profile.gear=[{id:"g21",template:"fang",rarity:"legendary"},{id:"g22",template:"mantle",rarity:"legendary"},{id:"g23",template:"dusk",rarity:"legendary"}];profile.equipped={weapon:"g21",armor:"g22",charm:"g23"};start();run.player.hp-=10;let hp=run.player.hp;let dummy=spawn("husk");dummy.hp=1000');near('damage(dummy,100,"steel",true)',205);near("run.player.hp",r("hp")+2);r("charSkill()");assert(r("run.player.shield>=1.8"));
for(const id of ["forest","ruins","mire"]){r('selected="'+id+'";start();run.enemies=[];globalThis.guard=spawn(run.contract.boss);damage(guard,1e6,"arcane")');eq("guard.stage",2);near("guard.hp",r("guard.maxhp*.70"));eq("damage(guard,1200)",0);r("guard.transition=0;beginBossPattern(guard)");assert(r("run.bossHazards.length>0"));const kind={forest:"line",ruins:"ring",mire:"pool"}[id];eq("run.bossHazards[0].kind",kind);r('damage(guard,1e6,"arcane")');eq("guard.stage",3);near("guard.hp",r("guard.maxhp*.35"));r('guard.transition=0;damage(guard,1e6,"arcane");update(.01)');eq("mode","result");}
console.log("PASS v0.4: migração, árvores e pré-requisitos, forja, colisões/limites, tesouros e desafio, recompensas únicas, persistência, efeitos lendários e 3 fases nos 3 chefes.");
r('selected="forest";profile.gear=[{id:"g31",template:"blade",rarity:"legendary"},{id:"g32",template:"leather",rarity:"legendary"},{id:"g33",template:"ashcharm",rarity:"legendary"}];profile.equipped={weapon:"g31",armor:"g32",charm:"g33"};start();run.enemies=[];globalThis.foe=spawn("husk");foe.x=70;foe.y=0;foe.hp=10000;foe.maxhp=10000;let beforeWave=run.effects.length;for(let i=0;i<4;i++){foe.x=70;foe.y=0;sword()}');eq("run.player.autoHits",4);assert(r('run.effects.some(x=>x.kind==="skillRing"&&x.type==="steel")'));r("run.player.hp=50;dash()");eq("run.player.hp",59);r("castRune()");eq("run.player.hp",67);
r('profile.gear=[{id:"g41",template:"runeaxe",rarity:"legendary"},{id:"g42",template:"cloak",rarity:"legendary"},{id:"g43",template:"bellcharm",rarity:"legendary"}];profile.equipped={weapon:"g41",armor:"g42",charm:"g43"};start();run.enemies=[];globalThis.foe=spawn("husk");foe.x=0;foe.y=0;foe.hp=10000;foe.maxhp=10000;run.player.crit=0;let originalHP=foe.hp;castRune()');near("originalHP-foe.hp",r("run.player.runePower*1.3"));r('addLoot("tooth");addLoot("tooth");addLoot("tooth")');eq("run.loot.tooth",4);r('run.player.skillCd=10;foe.hp=1;damage(foe,99,"steel")');near("run.player.skillCd",9.5);
console.log("PASS efeitos exclusivos dos 12 modelos lendários.");
// v0.5: v4 profile migration; chained missions and guaranteed rewards; underground routes, walls, sealed encounters.
r('globalThis.legacy=normalizeProfile({version:4,marks:99,up:{steel:3},bag:starterBag(),gear:starterGear().map((i,n)=>({...i,forge:n===0?3:0})),mastery:{edrik:{earned:3,nodes:["edge","sweep"]}},exploration:{opened:21,discovered:45},character:"edrik",selected:"ruins",equipped:{weapon:"g1",armor:"g2",charm:"g3"}});profile=legacy;selected="forest"');eq("profile.version",7);eq("profile.gear[0].forge",3);eq("profile.mastery.edrik.earned",3);eq("profile.exploration.opened",21);eq("profile.campaign.lament.step",0);eq("Object.keys(CONTRACTS).length",7);eq("Object.keys(MONSTERS).length",39);eq("Object.keys(BOSS_PHASE_NAMES).length",25);
r('start();run.expedition.opened=1;finish(false,true)');eq("profile.campaign.lament.progress",1);eq("profile.campaign.lament.step",0);
r('start();run.expedition.opened=2;finish(false)');eq("profile.campaign.lament.step",1);eq("profile.campaign.lament.progress",0);assert(nodes.get("resultQuest").innerHTML.includes("Marcas na trilha"));r("globalThis.mark5=profile.marks;finish(false)");eq("profile.marks",r("mark5"));
r('selected="frost";start();run.killed={frostling:7,snowhound:7};finish(false)');eq("profile.campaign.lament.step",2);assert(r('profile.gear.some(i=>i.rarity==="rare")'));
r('start();finish(false)');eq("profile.campaign.lament.step",2);r("start();finish(true)");eq("profile.campaign.lament.step",3);assert(r('profile.gear.some(i=>i.rarity==="epic")'));
r('selected="ruins";start();run.killed={knight:6,shade:6};finish(false)');eq("profile.campaign.cinder.step",1);
r('selected="ash";start();run.expedition.opened=4;finish(false)');eq("profile.campaign.cinder.step",2);r("start();finish(true)");eq("profile.campaign.cinder.step",3);
for(const [id,form,kind] of [["frost","ice","line"],["ash","obsidian","pool"]]){
 r('selected="'+id+'";start();run.t=run.contract.time;update(.01)');assert(r('run.expedition.props.some(q=>q.form==="'+form+'"&&q.collision>0)'));eq("run.bossSpawned",true);
 r('globalThis.guard5=run.enemies.find(e=>e.isBoss);damage(guard5,1e7,"arcane");guard5.transition=0;beginBossPattern(guard5)');eq("guard5.stage",2);eq("run.bossHazards[0].kind",kind);r('damage(guard5,1e7,"arcane");guard5.transition=0;damage(guard5,1e7,"arcane");update(.01)');eq("mode","result");
}
for(const [id,count] of [["crypt",7],["forge",9]]){
 r('selected="'+id+'";start()');eq("run.expedition.dungeon",true);eq("run.expedition.rooms.length",count);eq("run.expedition.links.length",count-1);eq("run.expedition.rooms.filter(a=>a.type==='seal').length",3);
 // 30 seeds per dungeon: graph connectivity, valid corridor tile spans, reproducibility.
 r('globalThis.layouts5=new Set();for(let seed5=1;seed5<=30;seed5++){run.worldSeed=seed5;generateDungeon(run);const m5=run.expedition,reached=new Set([0]);for(let n=0;n<m5.rooms.length;n++)for(const [a,b] of m5.links){if(reached.has(a))reached.add(b);if(reached.has(b))reached.add(a);const aa=m5.rooms[a],bb=m5.rooms[b];for(let t=0;t<=1;t+=.1)if(!isClear(m5,aa.x+(bb.x-aa.x)*t,aa.y+(bb.y-aa.y)*t,45))throw new Error("blocked path")}if(reached.size!==m5.rooms.length)throw new Error("disconnected");const layout=JSON.stringify(m5.rooms.map(a=>[a.gx,a.gy,a.type]));layouts5.add(layout);generateDungeon(run);if(layout!==JSON.stringify(run.expedition.rooms.map(a=>[a.gx,a.gy,a.type])))throw new Error("nondeterministic")}');assert(r("layouts5.size>25"));
 r('globalThis.dm5=run.expedition;globalThis.wall5=[[1,0],[-1,0],[0,1],[0,-1]].find(([dx,dy])=>!dm5.floor.has((dx*4)+","+(dy*4)));globalThis.actor5={x:0,y:0,r:13};moveSolid(actor5,wall5[0]*500,wall5[1]*500,dm5)');assert(r("isClear(dm5,actor5.x,actor5.y,13)&&Math.hypot(actor5.x,actor5.y)<270"));eq("isClear(dm5,dm5.limit.x+200,0,13)",false);
 r('run.player.x=145;run.player.y=0;updateDungeon(run)');eq("useSite()",true);eq("dm5.opened",1);r('globalThis.broom5=dm5.rooms[dm5.bossRoom];run.player.x=broom5.x;run.player.y=broom5.y;updateDungeon(run);run.t=300;update(.01)');eq("run.bossSpawned",false);
 r('globalThis.pot5=run.player.potions;for(const room5 of dm5.rooms.filter(a=>a.type==="seal")){run.player.x=room5.x;run.player.y=room5.y;updateDungeon(run);for(const e of [...run.enemies])if(e.roomId===room5.id&&!e.dead){if(!dungeonLOS(dm5,run.player,e))throw Error("invalid guardian spawn");damage(e,1e7,"arcane")}updateDungeon(run)}');eq("dm5.seals",3);eq("run.player.potions",r("pot5")+3);eq("run.bossSpawned",false);
 r('run.player.x=broom5.x;run.player.y=broom5.y;updateDungeon(run);globalThis.boss5=run.enemies.find(e=>e.isBoss);damage(boss5,1e7,"arcane");boss5.transition=0;beginBossPattern(boss5)');eq("run.bossSpawned",true);eq("boss5.stage",2);assert(r("run.enemies.some(e=>!e.dead&&!e.isBoss&&e.roomId===dm5.bossRoom)"));r('damage(boss5,1e7,"arcane");boss5.transition=0;damage(boss5,1e7,"arcane");update(.01)');eq("mode","result");assert(nodes.get("resultQuest").innerHTML.includes(id==="crypt"?"O arquivo dos mortos":"A promessa de ferro"));
}
eq("profile.campaign.lament.step",4);eq("profile.campaign.cinder.step",4);assert(r('profile.gear.filter(i=>i.rarity==="legendary").length>=2'));eq("normalizeProfile(JSON.parse(localStorage.getItem(profileKey))).campaign.cinder.step",4);assert(r("campaignHTML().includes('concluída')"));
console.log("PASS v0.5: migração v4, oito missões, recompensas únicas, dois biomas, quatro novos chefes, 60 masmorras conectadas e reprodutíveis, paredes, baú, selos, reforços, vitória e persistência.");
// v0.6 — profile migrations, equipment thresholds, 8 specializations, permanent mutually exclusive story choices and optional bosses.
r('profile=normalizeProfile({version:5,marks:123,up:{steel:2},bag:starterBag(),mastery:{edrik:{earned:5,nodes:["edge","sweep"]}},exploration:{opened:41,discovered:70},campaign:{lament:{step:2,progress:0}},gear:starterGear().map((i,n)=>({...i,forge:n===0?4:0})),gearSeq:3,equipped:{weapon:"g1",armor:"g2",charm:"g3"},character:"edrik",selected:"crypt"});selected="forest";setMode("menu")');eq("profile.version",7);eq("profile.marks",123);eq("profile.mastery.edrik.earned",5);eq("profile.gear[0].forge",4);eq("profile.campaign.lament.step",2);eq("profile.exploration.opened",41);eq("Object.keys(profile.legacy.choices).length",0);eq("Object.keys(profile.specialization).length",0);eq("Object.keys(SETS).length",4);eq("Object.values(SPECIALIZATIONS).flat().length",12);eq("Object.keys(MONSTERS).length",39);eq("Object.keys(BOSS_PHASE_NAMES).length",25);
r('profile=defaultProfile();selected="forest";setMode("menu");profile.gear=Object.keys(GEAR).map((template,i)=>({id:"g"+(i+1),template,rarity:"common",forge:0}));profile.gearSeq=12;profile.equipped={weapon:profile.gear.find(i=>i.template==="blade").id,armor:profile.gear.find(i=>i.template==="plate").id,charm:profile.gear.find(i=>i.template==="moon").id};start()');eq('hasSet(run.player,"iron",2)',true);eq('hasSet(run.player,"iron")',false);eq("run.player.damage",33);eq("run.player.maxhp",124);r('finish(false,true);setMode("menu");equipSet("iron");start();charSkill()');eq('hasSet(run.player,"iron")',true);near("run.player.shield",2.2);assert(r("run.player.defense>=.05"));
r('finish(false,true);setMode("menu");equipSet("wind");start();run.player.hp=50;run.player.attackCd=.8;dash()');eq('hasSet(run.player,"wind")',true);eq("run.player.hp",57);eq("run.player.attackCd",0);
r('finish(false,true);setMode("menu");equipSet("saltcircle");start();castRune()');eq("run.player.runeCd",7);assert(r("run.player.runePower>90"));
r('finish(false,true);setMode("menu");equipSet("twilight");start();globalThis.z6=spawn("husk");z6.hp=1000;run.player.hp=50');near('damage(z6,100,"steel",true)',200);eq("run.player.hp",52);assert(r("setsHTML().includes('Ativo')"));
r('finish(false,true);setMode("menu");profile=defaultProfile();selected="forest"');eq('selectSpec("duelist")',false);r('profile.mastery.edrik.earned=3;profile.mastery.edrik.points=3');eq('selectSpec("duelist")',true);r('start()');near('run.player.skillAmp',.35);eq("run.player.damage",33);r('finish(false,true);setMode("menu");selectSpec("vanguard");start();charSkill()');near("run.player.shield",2.5);eq("run.player.maxhp",126);r('finish(false,true);setMode("menu");selectSpec("none")');eq("selectedSpec()",null);
r('profile.character="maura";profile.mastery.maura.earned=3;profile.mastery.maura.points=3;selectSpec("pyre");start()');near("run.player.elementAmp",.18);r('run.enemies=[];globalThis.pyre6=spawn("husk");pyre6.hp=500;pyre6.x=210;pyre6.y=0;charSkill()');assert(r("pyre6.hp<500"));r('finish(false,true);setMode("menu");selectSpec("herbalist");start();run.player.hp=25;charSkill()');eq("run.player.hp",41);near("run.player.heal",.95);
r('finish(false,true);setMode("menu");profile.character="lys";profile.mastery.lys.earned=3;profile.mastery.lys.points=3;selectSpec("sharpshot");start();charSkill()');eq("run.projectiles.length",7);r('finish(false,true);setMode("menu");selectSpec("wayfarer");start();dash();charSkill()');near("run.player.dashMax",2.3);eq("run.player.dashCd",0);
r('finish(false,true);setMode("menu");profile.character="orun";profile.mastery.orun.earned=3;profile.mastery.orun.points=3;selectSpec("sentinel");start();charSkill()');near("run.player.shield",6.5);r('finish(false,true);setMode("menu");selectSpec("runekeeper");start();castRune();charSkill()');eq("run.player.runeCd",0);r('finish(false,true);setMode("menu");globalThis.saved6=normalizeProfile(JSON.parse(localStorage.getItem(profileKey)));');eq('saved6.specialization.orun',"runekeeper");assert(r("normalizeSpecs({edrik:'pyre'},profile.mastery).edrik===undefined"));
r('profile=defaultProfile();selected="forest";setMode("menu");start();globalThis.story6=run.expedition.sites.find(s=>s.type==="story");globalThis.hp6=run.player.maxhp;run.player.x=story6.x;run.player.y=story6.y');eq("useSite()",true);eq("mode","story");r("globalThis.storyStamp=run.t;update(.05)");eq("run.t",r("storyStamp"));eq("closeStory()",true);eq("story6.done",false);eq("useSite()",true);eq("resolveStory('mercy')",true);eq("profile.legacy.choices.pilgrim","mercy");eq("story6.done",true);eq("run.player.maxhp",r("hp6"));eq("resolveStory('bargain')",false);assert(r("JSON.parse(localStorage.getItem(profileKey)).legacy.choices.pilgrim==='mercy'"));assert(r("run.expedition.sites.some(s=>s.type==='secret')"));
r('globalThis.sec6=run.expedition.sites.find(s=>s.type==="secret");run.player.x=sec6.x;run.player.y=sec6.y');eq("activateSecret(sec6)",false);r('for(const s of run.expedition.sites.filter(s=>s.type==="chest").slice(0,2))s.done=true');eq("activateSecret(sec6)",true);eq("profile.legacy.discovered.eclipse",true);eq("run.secretActive","eclipse");r('run.t=run.contract.time+1;update(.01)');eq("run.bossSpawned",false);
r('globalThis.secretBoss6=run.enemies.find(e=>e.type==="eclipse");damage(secretBoss6,1e7,"salt");secretBoss6.transition=0;beginBossPattern(secretBoss6)');eq("secretBoss6.stage",2);assert(r("run.bossHazards.filter(h=>h.kind==='line').length>=4"));r('damage(secretBoss6,1e7,"salt");secretBoss6.transition=0;damage(secretBoss6,1e7,"salt")');eq("run.secretActive",null);eq("run.winPending",undefined);eq("mode","playing");assert(r('run.gearLoot.some(i=>i.template==="dusk"&&i.rarity==="legendary")'));r("update(.01)");eq("run.bossSpawned",true);r("finish(false,true)");eq("profile.bestiary.eclipse",1);assert(nodes.get("resultLegacy").innerHTML.includes("primeira derrota"));
r('setMode("menu");start()');eq("run.player.maxhp",r("hp6")+8);eq("run.expedition.sites.some(s=>s.type==='story')",false);eq("run.expedition.sites.some(s=>s.type==='secret')",true);r('run.expedition.sites.filter(s=>s.type==="chest").slice(0,2).forEach(s=>s.done=true);globalThis.sec6=run.expedition.sites.find(s=>s.type==="secret");run.player.x=sec6.x;run.player.y=sec6.y;activateSecret(sec6);globalThis.secretBoss6=run.enemies.find(e=>e.type==="eclipse");for(let i=0;i<3;i++){secretBoss6.transition=0;damage(secretBoss6,1e7,"salt")}');assert(r('run.gearLoot.some(i=>i.template==="dusk"&&i.rarity==="epic")'));assert(!r('run.gearLoot.some(i=>i.template==="dusk"&&i.rarity==="legendary")'));r("finish(false,true)");
for(const [contract,story,choice,boss,gear,kind] of [["crypt","burial","remember","mourner","mantle","ring"],["forge","forgepromise","bind","slagwyrm","runeaxe","pool"]]){
 r('setMode("menu");selected="'+contract+'";start();globalThis.ss6=run.expedition.sites.find(s=>s.type==="story");run.player.x=ss6.x;run.player.y=ss6.y;useSite()');eq("mode","story");eq('resolveStory("'+choice+'")',true);eq('profile.legacy.choices.'+story,choice);r('globalThis.sec6=run.expedition.sites.find(s=>s.type==="secret");run.player.x=sec6.x;run.player.y=sec6.y');eq("activateSecret(sec6)",false);
 r('run.expedition.seals=2');eq("activateSecret(sec6)",true);eq("run.secretActive",boss);r('globalThis.secretBoss6=run.enemies.find(e=>e.type==="'+boss+'");damage(secretBoss6,1e7,"arcane");secretBoss6.transition=0;beginBossPattern(secretBoss6)');eq("secretBoss6.stage",2);eq("run.bossHazards[0].kind",kind);
 r('damage(secretBoss6,1e7,"arcane");secretBoss6.transition=0;damage(secretBoss6,1e7,"arcane")');eq("run.secretActive",null);eq("run.winPending",undefined);assert(r('run.gearLoot.some(i=>i.template==="'+gear+'"&&i.rarity==="legendary")'));r("finish(false,true)");eq("profile.bestiary."+boss,1);
}
r('setMode("menu");selected="ruins";start();globalThis.ss6=run.expedition.sites.find(s=>s.type==="story");run.player.x=ss6.x;run.player.y=ss6.y;useSite();resolveStory("ring");finish(false,true);setMode("menu");start()');eq("profile.legacy.choices.bellstory","ring");near("run.player.elementAmp",.10);near("run.player.runePower",81);near("run.player.defense",.03);assert(r("worldHTML().includes('Abatido 1×')"));eq("normalizeProfile(JSON.parse(localStorage.getItem(profileKey))).legacy.choices.forgepromise","bind");
console.log("PASS v0.6: migração de v5, 4 conjuntos 2/3 peças, 8 especializações e efeitos, 4 decisões persistentes, 3 chefes secretos opcionais, requisitos, fases e recompensas primeira/repetição.");

// v0.7 — actual spawn/combat/rewards, progress migration and challenge settings.
r('profile=normalizeProfile({version:6,marks:88,wins:2,up:{vital:1},gear:starterGear(),equipped:{weapon:"g1",armor:"g2",charm:"g3"},mastery:{edrik:{earned:3,nodes:[]}},specialization:{edrik:"duelist"},legacy:{choices:{pilgrim:"mercy"}},campaign:{lament:{step:2,progress:0}},selected:"forest"});selected="forest";setMode("menu")');
eq("profile.version",7);eq("profile.endgame.unlocked",1);eq("profile.marks",88);eq("profile.specialization.edrik","duelist");eq("profile.legacy.choices.pilgrim","mercy");eq("profile.campaign.lament.step",2);
r('profile=defaultProfile();selected="forest";setMode("menu")');eq("chooseTier(1)",false);eq('changeMode("ancestral","antlerking")',false);eq('equipRelic("hearth")',false);
function beat7(){r('globalThis.b7=run.enemies.find(e=>e.isBoss&&!e.dead);for(let i=0;i<3;i++){b7.transition=0;damage(b7,1e7,"salt")}')}
r('start();run.t=run.contract.time;update(.01)');beat7();r('update(.01)');eq("mode","result");eq("profile.endgame.unlocked",1);eq("profile.endgame.clears[0]",1);
r('setMode("menu");chooseTier(1);toggleCurse("fury");toggleCurse("thirst");toggleCurse("frailty")');eq('toggleCurse("haste")',false);r('start();globalThis.e7=spawn("husk");run.player.hp=20;potion()');near("e7.maxhp",34*1.3);near("e7.damage",10*1.2*1.25);near("run.player.hp",20+42*.55);eq("run.player.maxhp",80);near("run.endgame.bonus",2.2);assert(r("rarityBoost([64,27,7.5,1.2,.3])[4]>.3"));r('run.t=run.contract.time;update(.01)');beat7();r('update(.01)');eq("profile.endgame.unlocked",2);eq("profile.endgame.clears[1]",1);assert(r("profile.endgame.owned.includes('hearth')"));assert(nodes.get("resultEndgame").innerHTML.includes("Coração da Vigília"));
r('setMode("menu");toggleCurse("fury");toggleCurse("thirst");toggleCurse("frailty");toggleCurse("haste");equipRelic("hearth");chooseTier(2);start()');eq("run.player.maxhp",132);near("run.player.heal",.6);r('globalThis.e7=spawn("husk")');near("e7.speed",63*1.16*1.18);r('run.t=run.contract.time;update(.01)');beat7();r('update(.01)');eq("profile.endgame.unlocked",3);
for(const [id,artifact,pattern,tier] of [["antlerking","antler","line",1],["crystalqueen","prism","ring",2],["suneater","brand","pool",3]]){
 r('setMode("menu");changeMode("contract");chooseTier(0);changeMode("ancestral","'+id+'");start()');eq("run.endgame.tier",tier);eq("run.contract.boss",id);eq("run.contract.time",165);
 r('run.t=165;update(.01);globalThis.b7=run.enemies.find(e=>e.type==="'+id+'");damage(b7,1e7,"arcane");b7.transition=0;beginBossPattern(b7)');eq("b7.stage",2);eq("run.bossHazards[0].kind",pattern);
 r('damage(b7,1e7,"arcane");b7.transition=0;damage(b7,1e7,"arcane");update(.01)');eq("mode","result");eq("profile.endgame.ancestral."+id,1);assert(r('profile.endgame.owned.includes("'+artifact+'")'));assert(r("run.gearLoot.some(x=>x.rarity==='legendary')"));
}
r('setMode("menu");changeMode("contract");chooseTier(0);toggleCurse("haste");equipRelic("none");changeMode("endless","forest");start()');eq("run.endgame.kind","endless");eq("run.expedition.sites.some(s=>s.type==='story'||s.type==='secret')",false);r('globalThis.campaign7=JSON.stringify(profile.campaign);globalThis.wins7=profile.wins;globalThis.hp7=spawn("husk").hp');
for(let i=1;i<=4;i++){
 r('run.t=run.endgame.nextBoss;endSpawnTick(run)');beat7();eq("run.endgame.bosses",i);eq("run.endgame.wave",i+1);eq("run.winPending",undefined);eq("mode","playing");eq("run.endgame.active",null);
}
assert(r('spawn("husk").hp>hp7*2'));r('finish(false,true)');eq("profile.endgame.endless.waves",4);eq("profile.wins",r("wins7"));eq("JSON.stringify(profile.campaign)",r("campaign7"));eq("profile.endgame.owned.length",6);assert(nodes.get("resultEndgame").innerHTML.includes("Estrela sem Aurora"));r('globalThis.saved7=normalizeProfile(JSON.parse(localStorage.getItem(profileKey)))');eq("saved7.endgame.owned.length",6);eq("saved7.endgame.mode","endless");
r('setMode("menu");equipRelic("hourglass");start();run.player.skillCd=10;globalThis.e7=spawn("husk");damage(e7,1e7)');near("run.player.skillCd",9.85);r('finish(false,true);setMode("menu");equipRelic("antler");start();run.player.hp=25;for(let i=0;i<5;i++)damage(spawn("husk"),1e7)');eq("run.player.hp",30);r('finish(false,true);setMode("menu");equipRelic("prism");start();castRune()');near("run.player.shield",1.7);r('finish(false,true);setMode("menu");equipRelic("brand");start()');near("run.player.elementAmp",.25);r('finish(false,true);setMode("menu");equipRelic("star");start()');near("run.player.crit",.17);near("run.player.skillAmp",.20);
r('run.up={bolt:5,tempo:3,ward:5,regen:3,rune:4,magnet:3};run.enemies=[];globalThis.e7=spawn("husk",{x:100,y:0});e7.hp=1e5;run.projectiles=[];for(const id of ["silverstorm","sanctuary","voidseal"]){const d=EVOLUTIONS.find(x=>x.id===id);if(!eligibleUpgrade(d))throw Error(id);run.up[id]=1;d.apply(run.player)}fireBolt()');eq("run.projectiles.filter(x=>x.kind==='salt').length",3);r('run.player.hp=20;sanctuaryTick(run,.1)');eq("run.player.hp",22);r("run.player.runeCd=0;castRune()");near("run.player.shield",1.2);assert(r("run.effects.some(x=>x.kind==='crownPulse'&&x.type==='salt')"));r('run.level=25;run.up.potion=10000');eq("eligibleUpgrade(UPG.find(x=>x.id==='potion'))",true);eq("eligibleUpgrade(UPG.find(x=>x.id==='ascension'))",true);
r('finish(false,true);setMode("menu");changeMode("contract");start();run.level=30');eq("eligibleUpgrade(UPG.find(x=>x.id==='ascension'))",false);
console.log("PASS v0.7: migração v6, 4 dificuldades, 4 maldições, 6 relíquias, 3 ancestrais, 4 ondas infinitas, persistência, 3 evoluções e melhorias infinitas.");

// v0.7.1 — UI integration: section navigation, search normalization, action dock, and preserved gameplay states.
eq('Object.keys(journalSections).length',26);
eq('normalizeSearch("  Óleo de SAL Pálido ")',"oleo de sal palido");
r('setMode("menu");navigateJournal("bestiary")');assert.equal(nodes.get("journalTitle").textContent,"Bestiário");assert.equal(nodes.get("journalSection").value,"bestiary");
r('navigateJournal("gear")');assert.equal(nodes.get("journalTitle").textContent,"Equipamentos");
r('navigateJournal("invalid")');eq("menuTab","gear");
r('profile=defaultProfile();selected="forest";start()');assert.equal(nodes.get("game").dataset.mode,"playing");nodes.get("dockSkill").onclick();assert(r("run.player.skillCd>0"));nodes.get("dockRune").onclick();assert(r("run.player.runeCd>0"));nodes.get("dockHeavy").onclick();assert(r("run.player.heavyCd>0"));nodes.get("dockDash").onclick();assert(r("run.player.dashCd>0"));r('run.player.hp=10');nodes.get("dockPotion").onclick();assert(r("run.player.hp>10"));
r('setMode("paused")');assert.equal(nodes.get("game").dataset.mode,"paused");assert.equal(nodes.get("hud").inert,true);assert(nodes.get("pauseDetail").textContent.includes("Vale das Brumas"));r('setMode("playing")');assert.equal(nodes.get("hud").inert,false);
console.log("PASS v0.7.1: 23 seções, normalização de busca, navegação, cinco botões de habilidade, pausa e modo visual.");

// v0.7.2 — simulated browser-standard gamepad, UI routing, and multitouch pointer state.
eq('gamepadVector(.1,.05).x',0);
near('Math.hypot(gamepadVector(1,1).x,gamepadVector(1,1).y)',1);
near('gamepadVector(.6,0).x',.5);
eq('standardPads([{mapping:"",connected:true},{mapping:"standard",connected:true},null]).length',1);
r('profile=defaultProfile();selected="forest";setMode("menu");start();globalThis.padFixture={index:0,mapping:"standard",id:"Xbox Wireless Controller",connected:true,axes:[0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};globalThis.padNow=0;globalThis.padFrame=(indices=[],axes=[0,0])=>{padFixture.axes=axes;padFixture.buttons=Array.from({length:17},(_,i)=>({pressed:indices.includes(i),value:indices.includes(i)?1:0}));pollGamepad(padNow+=16,[padFixture])};padFrame();padFrame([],[1,0])');
eq("activeInput","gamepad");eq("padMove.x",1);r("let beforePad=run.player.x;update(.1)");assert(r("run.player.x>beforePad"));
r("padFrame([0],[1,0])");assert(r("run.player.dashCd>0"));r("padFrame();padFrame([1])");assert(r("run.player.runeCd>0"));r("padFrame();padFrame([2])");assert(r("run.player.heavyCd>0"));r("padFrame();padFrame([3])");assert(r("run.player.skillCd>0"));
r("run.player.hp=15;padFrame();padFrame([5])");assert(r("run.player.hp>15"));eq("run.player.potions",1);
r("padFrame();padFrame([8])");eq("run.expedition.mapOpen",true);r("padFrame();padFrame([8])");eq("run.expedition.mapOpen",false);
r('let chestPad=run.expedition.sites.find(s=>s.type==="chest");run.player.x=chestPad.x;run.player.y=chestPad.y;visitMap(run);padFrame();padFrame([4])');eq("chestPad.done",true);
r("padFrame();padFrame([9])");eq("mode","paused");eq("padMove.x",0);r("padFrame();padFrame([9])");eq("mode","playing");
r("padFrame();padFrame([],[0,1]);pollGamepad(padNow+=16,[])");eq("mode","paused");eq("padMove.y",0);eq("activeInput","keyboard");
r('setMode("menu");navigateJournal("contracts");padFrame();padFrame([5])');eq("menuTab","oaths");r('padFrame();padFrame([4])');eq("menuTab","contracts");
r('padFrame();padFrame([1])');eq("mode","title");r('setMode("menu");openControls()');eq("mode","controls");r("closeControls()");eq("mode","menu");
r('setMode("menu");navigateJournal("gear");navigateGroup("archive")');eq("menuTab","bestiary");eq('groupForTab("relics")',"hunter");
r('setMode("menu");profile=defaultProfile();selected="forest";setInputPreference("touch");start()');eq("currentInput()","touch");eq("document.getElementById('game').dataset.touch","true");
nodes.get("game").events.pointerdown({pointerType:"touch"});eq("activeInput","touch");
const baseJoy=nodes.get("joystick"),skillTouch=nodes.get("touchSkill");
baseJoy.events.pointerdown({pointerId:31,clientX:92,clientY:50,preventDefault(){}});eq("joy.id",31);assert(r("joy.x>.9"));baseJoy.events.pointerdown({pointerId:32,clientX:0,clientY:0,preventDefault(){}});eq("joy.id",31);
skillTouch.events.pointerdown({pointerId:32,pointerType:"touch",preventDefault(){}});assert(r("run.player.skillCd>0"));eq("joy.id",31);assert(r("joy.x>.9"));baseJoy.events.pointerup({pointerId:31});eq("joy.id",null);eq("joy.x",0);
r('setInputPreference("keyboard")');eq("currentInput()","keyboard");eq("document.getElementById('game').dataset.touch","false");r('setInputPreference("auto")');
// In the VM, populate the same visible control sets the browser provides.
r('setMode("title");pollGamepad(padNow+=16,[])');
const titleUI=nodes.get("titleScreen");
const pcLink=nodes.get("downloadPcBtn")||cx.document.getElementById("downloadPcBtn");
pcLink.tagName="A";let pcDownloads=0;pcLink.onclick=()=>pcDownloads++;
titleUI.querySelectorAll=selector=>[nodes.get("playBtn"),nodes.get("controlsBtn"),nodes.get("fullscreenBtn"),...(selector.includes("a[href]")?[pcLink]:[])];
r('padFrame();padFrame([13])');eq('padFocused===document.getElementById("controlsBtn")',true);
r('padFrame();padFrame([0])');eq("mode","controls");r('padFrame();padFrame([1])');eq("mode","title");
const publishedWindows=JSON.parse(fs.readFileSync("distribution/windows/release.json","utf8"));
const pcHtml=fs.readFileSync("docs/index.html","utf8");
const expectedDownload="https://github.com/ybbento/cinzas-do-ermo/releases/download/"+publishedWindows.version+"/"+publishedWindows.asset;
assert(pcHtml.includes('id="downloadPcBtn"')&&pcHtml.includes('href="'+expectedDownload+'"'));
eq('padTargets().includes(document.getElementById("downloadPcBtn"))',true);
const savedBeforePc=r('JSON.stringify(profile)');
r('focusPad(document.getElementById("downloadPcBtn"));padFrame();padFrame([0])');assert.equal(pcDownloads,1);
eq("mode","title");eq("JSON.stringify(profile)",savedBeforePc);
console.log("PASS download Windows: link da release versionada, foco e ativação por controle, perfil intacto.");
r('setMode("menu");profile=defaultProfile();selected="forest";start();gainXp(18)');eq("mode","choice");
nodes.get("choiceScreen").querySelectorAll=()=>nodes.get("choiceCards").childNodes;
r('padFrame();padFrame([0])');eq("mode","playing");assert(r('Object.keys(run.up).length>0'));
console.log("PASS v0.7.2: deadzone analógica, cinco ações do controle, mapa, interação, pausa e desconexão, troca de abas, retorno, controles, multitouch e preferências.");

// v0.7.3: choice previews use a snapshot, never mutate the actual build, and
// respect evolved weapon variants. Permanent decisions require two activations.
r('setMode("menu");profile=defaultProfile();selected="forest";start();run.player.damage=25;run.up.blade=2;globalThis.preview73=choicePreview(UPG.find(u=>u.id==="blade"),run)');
eq("run.player.damage",25);eq("preview73[0].before","25");eq("preview73[0].after","31");
r('run.up.bolt=3;run.up.harpoon=1;globalThis.boltPreview73=choicePreview(UPG.find(u=>u.id==="bolt"),run)');eq("boltPreview73[0].before","66");eq("boltPreview73[0].after","79");
r('run.up.ember=2;run.up.blade=3;run.pending=1;chooseUpgrade()');assert(nodes.get("choiceCards").childNodes[0].innerHTML.includes("Requisitos cumpridos"));assert(nodes.get("choiceCards").childNodes[0].innerHTML.includes("3/3"));nodes.get("choiceCards").childNodes[0].onclick();eq("run.up.solar",1);eq("mode","playing");
r('globalThis.story73=run.expedition.sites.find(x=>x.type==="story");run.player.x=story73.x;run.player.y=story73.y;useSite()');eq("mode","story");
nodes.get("storyCards").childNodes[0].onclick();eq("mode","story");eq("run.storySelection","mercy");eq("profile.legacy.choices.pilgrim",undefined);assert(nodes.get("storyCards").childNodes[0].innerHTML.includes("Confirmar decisão permanente"));
nodes.get("storyCards").childNodes[1].onclick();eq("run.storySelection","bargain");eq("profile.legacy.choices.pilgrim",undefined);nodes.get("storyCards").childNodes[1].onclick();eq("profile.legacy.choices.pilgrim","bargain");eq("mode","playing");
eq("heroFacing(-Math.PI/2).view","back");eq("heroFacing(Math.PI/2).view","front");eq("heroFacing(Math.PI).flip",true);eq("heroFacing(0).flip",false);
r('globalThis.pose73=hunterPose({charId:"lys",lastDir:{x:0,y:-1},moving:true,walk:2},0)');near("pose73.dir",-Math.PI/2);eq("pose73.walking",true);
r('globalThis.pixels73=new Uint8ClampedArray(9*4).fill(252);for(let i=3;i<pixels73.length;i+=4)pixels73[i]=220;pixels73[16]=30;pixels73[17]=40;pixels73[18]=50;globalThis.box73=decodeHeroMatte(pixels73,3,3)');eq("pixels73[3]",0);eq("pixels73[19]",255);eq("box73.w",1);eq("box73.x",1);eq("box73.y",1);
console.log("PASS v0.7.3: prévia de atributos sem mutação, arma evoluída, requisitos, confirmação narrativa em dois passos, direção e recorte do sprite.");
// v0.7.4: atlas registry, actual motion, real enemy states and isolated VFX.
eq('ENEMY_ATLASES.flatMap(x=>x.ids).length',27);
eq('ENEMY_ATLASES.flatMap(x=>x.ids).every(id=>id in MONSTERS)',true);
eq('new Set(ENEMY_ATLASES.flatMap(x=>x.ids)).size',27);
eq('creatureFamily("wolf")',"beast");eq('creatureFamily("shade")',"spirit");eq('creatureFamily("ashscorpion")',"arthropod");
r('selected="forest";profile=defaultProfile();start();globalThis.animated=spawn("wolf",{x:100,y:0});beginAttack(animated,"pounce");animated.attackTime=animated.windup*.5');
near('creaturePose(animated,1,0).wind',.5);assert(r('creaturePose(animated,1,0).sy<1'));
r('executeAttack(animated)');eq('creaturePose(animated,1,0).pounce',true);assert(r('creaturePose(animated,1,0).push>0'));
r('globalThis.hv=run.player;let priorHp074=hv.hp;let oldX074=hv.x;hv.x+=8;heroVisualTick(hv,run,.05,oldX074,hv.y)');
assert(r('hv.visualMotion.pace>0&&hv.hp===priorHp074'));eq('heroFrameKey({...hunterPose(hv,0),pace:1,view:"back"})',"runBack");
eq('heroFrameKey({...hunterPose(hv,0),progress:.5,swing:true,view:"front"})',"attack");
r('for(let i=0;i<60;i++){rememberEnemyDeath(animated,"steel");hv.visualMotion.stepAt=0;hv.x+=8;heroVisualTick(hv,run,.05,hv.x-8,hv.y)}');
eq('run.visualDeaths.length',38);eq('run.visualSteps.length',24);
r('updateVisuals(run,2)');eq('run.visualDeaths.length',0);eq('run.visualSteps.length',0);
r('setVisualPreference("light")');eq('visualDetail()',false);eq('visualPreference',"light");r('setVisualPreference("detailed")');eq('visualDetail()',true);
eq('profile.version',7);eq('Object.keys(BIOME_VFX).length',7);
console.log("PASS v0.7.4: registro dos 27 sprites, estados das criaturas, poses de herói, limites de efeitos, preferências visuais e perfil v7.");

// v0.7.5: original scenery, independent mixer, and spatial audio rules.
eq("SCENERY_SHEETS.flatMap(x=>x.ids).length",20);
eq('sceneryArtId("tree","ash")',"charred");eq('sceneryArtId("pine","mire")',"willow");
eq('siteArtId({type:"chest",done:true})',"openChest");eq('siteArtId({type:"seal",done:false})',"altar");
eq('Object.keys(AUDIO_BIOMES).length',7);eq('audioBiome("frost").step',"wet");
eq('normalizeAudioPrefs({music:74,ambience:-20,effects:123,enabled:false}).music',80);
eq('normalizeAudioPrefs({music:null}).music',60);
eq('normalizeAudioPrefs({enabled:false}).enabled',false);
r('setAudioVolume("music",40);setAudioVolume("effects",60)');eq("audioPreferences.music",40);eq("JSON.parse(localStorage.getItem(AUDIO_KEY)).effects",60);
near('spatialAudio(0,0,{x:0,y:0},500).gain',1);
near('spatialAudio(500,0,{x:0,y:0},500).gain',0);
near('spatialAudio(150,0,{x:0,y:0},500).pan',.5);
eq('musicTension({player:{x:0,y:0},enemies:[{x:500,y:0,isBoss:true}]})',1);
eq('musicTension({player:{x:0,y:0},enemies:[{x:500,y:0,isBoss:true,dead:true}]})',0);
r('var stepRun={t:1,contract:{biome:"forest"}};var stepPlayer={x:0,y:0,dash:0};footstepTick(stepPlayer,stepRun,.1,0,0)');eq('stepRun.audioSteps.side',0);
r('stepPlayer.x=45;footstepTick(stepPlayer,stepRun,.1,0,0)');eq('stepRun.audioSteps.side',1);
r('stepRun.t=1.01;stepPlayer.x=95;footstepTick(stepPlayer,stepRun,.01,45,0)');eq('stepRun.audioSteps.side',1);
console.log("PASS v0.7.5: atlas, estados dos objetos, 7 perfis, preferências de áudio, espacialização, tensão e passos por deslocamento.");

// v0.8 — deterministic rotating forecasts and run-local clock.
eq('Object.keys(WORLD_WEATHER).length',11);eq('Object.keys(WORLD_ROUTES).length',7);
for(const id of ["forest","ruins","mire","frost","ash","crypt","forge"]){
 for(let runs=0;runs<24;runs++){
  assert(r('WORLD_ROUTES[CONTRACTS["'+id+'"].biome].includes(worldForecast("'+id+'",'+runs+').weather)'));
  assert(r('worldForecast("'+id+'",'+runs+').weather===worldForecast("'+id+'",'+runs+').weather'));
 }
}
eq('worldForecast("forest",0).weather',"clear");eq('worldForecast("forest",1).weather',"mist");
eq('worldForecast("crypt",5).hour',null);eq('worldForecast("ash",2,"endless").bounty',null);
eq('worldPhase(4)',"Noite");eq('worldPhase(6)',"Alvorada");eq('worldPhase(12)',"Dia");eq('worldPhase(18)',"Crepúsculo");eq('worldHourLabel(23.75)',"23:45");
assert(r('worldDark(0)>worldDark(12)'));eq('worldPlayerSpeed({world:{weather:"blizzard"}})',.91);near('worldSpawnRate({world:{weather:"storm",phase:"Noite"}})',1.13*1.09);
near('worldEnemySpeed({type:"shade",isBoss:false},{world:{weather:"mist",phase:"Noite"}})',1.15*1.11);
eq('worldEnemySpeed({type:"boss",isBoss:true},{world:{weather:"storm",phase:"Noite"}})',1);
r('profile=normalizeProfile({version:7,runs:0,character:"edrik",selected:"forest",up:{}});selected="forest";setMode("menu");menuTab="contracts";renderMenu()');
assert(nodes.get("journalBody").innerHTML.includes("forecast-card"));
assert(nodes.get("journalBody").innerHTML.includes("Serviço")||nodes.get("journalBody").innerHTML.includes("Descobre 4 novos locais"));
r('start()');eq('run.world.weather',"clear");eq('run.world.hour',7);eq('run.world.bounty',"discover");
r('run.t=53;worldTick(run,.05)');eq('run.world.weather',"mist");near('run.world.hour',7+53/12);eq('run.world.previous',"clear");assert(r('run.world.blend<1'));
r('run.t=180;worldTick(run,.05)');eq('run.world.phase',"Noite");eq('run.world.weather',"storm");
r('setMode("paused");var freeze08=run.world.hour;update(10)');eq('run.world.hour',r('freeze08'));
r('setMode("playing");run.expedition.discovered=run.world.baseDiscovered+4;worldTick(run,.05)');eq('worldBountyProgress(run)',4);eq('run.world.bountyReady',true);eq('worldPayout(run,false).task',5);eq('worldPayout(run,false).hazard',0);
r('var reward08=profile.marks;finish(false,true)');assert(nodes.get("resultWorld").innerHTML.includes("Marcas na névoa"));assert(r("profile.marks>=reward08+5"));r('var claimed08=profile.marks;finish(false,true)');eq('profile.marks',r('claimed08'));

// Explicit actual adverse conditions, movement, and reward. No change to base stats.
r('profile.runs=2;selected="forest";setMode("menu");start()');eq('run.world.weather',"rain");eq('run.world.phase',"Noite");eq('run.world.forecast.bonus',7);
r('run.enemies=[];run.spawn=999;keys.clear();keys.add("d");var x08=run.player.x;update(.04);keys.clear()');
near('run.player.x-x08',r('run.player.speed*.96*.04*(1-Math.exp(-.04*23))'));
eq('worldPayout(run,true).hazard',7);
r('run.world.weather="storm";run.world.phase="Noite";run.t=0;run.spawn=0;run.world.forecast.weather="storm";run.world.forecast.route=["storm"];run.world.forecast.slot=0;run.world.forecast.hour=22;update(.01)');near('run.spawn',r('(1.11-run.t*.004)/(run.endgame.rate*worldSpawnRate(run))'));
r('finish(false,true);selected="crypt";setMode("menu");start()');eq('run.world.hour',null);r('run.t=91;worldTick(run,.1)');eq('run.world.hour',null);eq('run.world.phase',"Subsolo");eq('worldSpawnRate(run)',1);
r('finish(false,true);selected="forest";profile.endgame.mode="endless";start()');eq('run.world.bounty',null);eq('worldPayout(run,true).hazard',0);

// Tactical movement, bounded group attacks and locked prediction.
eq('tacticRole({type:"wolf"})',"flank");eq('tacticRole({type:"spider"})',"ranged");eq('tacticRole({type:"brute"})',"heavy");eq('tacticRole({type:"boss",isBoss:true})',"boss");
r('var flank08a=tacticVector({type:"wolf",id:1,r:17},{r:13},200,0,200,true);var flank08b=tacticVector({type:"wolf",id:2,r:17},{r:13},200,0,200,true)');assert(r('flank08a.y>0&&flank08b.y<0'));assert(r('tacticVector({type:"spider",id:1,r:18},{r:13},150,0,150,true).x<0'));
r('run.enemies=[];run.player.x=0;run.player.y=0;run.world.velocity={x:0,y:150};var caster08=spawn("shade",{x:220,y:0});beginAttack(caster08,"orb");var lock08={...caster08.target};run.player.y=-90;var shots08=run.enemyShots.length;executeAttack(caster08)');
assert(r('lock08.y>0&&lock08.y<=74'));assert(r('run.enemyShots.length===shots08+1&&run.enemyShots.at(-1).vy>0'));
r('run.player.x=0;run.player.y=0;run.enemies=[];var pack08=[];for(let i=0;i<5;i++){var w08=spawn("wolf",{x:100+i*12,y:0});w08.attackCd=0;pack08.push(w08)}updateEnemies(.01)');
assert(r('pack08.filter(e=>e.state==="windup").length<=2'));assert(r('pack08.filter(e=>e.state==="windup").length>0'));
eq('tacticCanAttack({type:"wolf"},{flank:2})',false);eq('tacticCanAttack({type:"boss",isBoss:true},{flank:2})',true);
r('var mock08={limit:{x:1000,y:1000},grid:new Map([["0,0",[{x:52,y:0,collision:21}] ]])};var walker08={id:3,type:"husk",r:15,x:0,y:0};var steer08=tacticDetour(walker08,mock08,{x:1,y:0,seek:1},{t:1})');
assert(r('Math.abs(steer08.y)>.1'));assert(r('isClear(mock08,walker08.x,walker08.y,15)'));
console.log("PASS v0.8: 11 condições, sete regiões, relógio, pausa, clima na velocidade e hordas, cinco serviços, previsão e recompensa única, IA por papel, flanqueamento, tiro travado, limite de ataques e desvio.");
for (const [task,goal,marks] of [["discover",4,5],["kills",30,6],["loot",2,5],["chambers",3,5],["seals",2,6]]){
 const sample={world:{bounty:task,baseDiscovered:1,baseRooms:1,forecast:{bonus:0}},endgame:{kind:"contract"},kills:30,expedition:{discovered:5,opened:2,seals:2,rooms:[{seen:true},{seen:true},{seen:true},{seen:true}]}};
 cx.sample08=sample;eq('worldBountyProgress(sample08)',goal);eq('worldPayout(sample08,false).task',marks);
}
delete cx.sample08;
console.log("PASS v0.8: pagamento dos cinco tipos de serviço, inclusive retirada.");

// v0.9 — optional fields, compatible load; deterministic modifiers, actual stats and earned loot.
r('profile=normalizeProfile({version:7,wins:0,up:{},bag:starterBag(),gear:starterGear(),equipped:{weapon:"g1",armor:"g2",charm:"g3"}});selected="forest";setMode("menu")');
eq('profile.depths.familiar',null);eq('changeMode("depths","crypt")',false);eq('chooseFamiliar("hound")',false);eq('chooseFamiliar("crow")',true);eq('profile.depths.familiar',"crow");
r('profile.marks=200;profile.bag.resin=20;profile.bag.salt=20;profile.bag.essence=20;var before09=profile.marks;var c09=enchantCost(profile.gear[0]);var base09=gearStats(profile.gear[0]).damage');
eq('enchantGear("g1")',true);eq('profile.marks',r('before09-c09.marks'));near('gearStats(profile.gear[0]).damage',r('base09+3'));eq('enchantGear("g1")',true);eq('enchantGear("g1")',true);eq('enchantGear("g1")',false);
r('var it09=rollAffixes({template:"plate",rarity:"epic"});var award09=awardGear([it09]).added[0]');eq('award09.affixes.length',2);eq('new Set(award09.affixes).size',2);assert(r('award09.affixes.every(a=>AFFIXES[a].slot==="armor")'));eq('normalizeAffixes({...award09,affixes:["brutal","light","light","guarded","__proto__"],enchant:{id:"twilight",level:999}}).affixes.join(",")',"light,guarded");eq('normalizeAffixes({...award09,enchant:{id:"twilight",level:999}}).enchant',null);
r('saveProfile();var saved09=normalizeProfile(JSON.parse(localStorage.getItem(profileKey)))');eq('saved09.gear[0].enchant.level',3);eq('saved09.depths.familiar',"crow");eq('saved09.gear.find(i=>i.id===award09.id).affixes.length',2);
r('start();run.enemies=[];run.spawn=999;run.player.x=0;run.player.y=0;var basef09=spawn("husk",{x:100,y:0});var fHP09=basef09.hp;run.depths.familiar.cd=0;familiarTick(run,.1)');assert(r('basef09.hp<fHP09'));assert(r('run.effects.some(e=>e.kind==="familiarStrike")'));
r('run.enemies=[];var fury09=spawn("husk",{x:160,y:0});var v09=fury09.speed,d09=fury09.damage;applyVariant(fury09,"fury",run)');near('fury09.speed',r('v09*1.30'));near('fury09.damage',r('d09*1.35'));eq('applyVariant(fury09,"iron",run)',false);
r('var iron09=spawn("husk",{x:180,y:0});var hp09=iron09.hp;applyVariant(iron09,"iron",run)');near('iron09.hp',r('hp09*1.65'));
r('var regen09=spawn("husk",{x:130,y:0});applyVariant(regen09,"regen",run);regen09.hp=regen09.maxhp*.5;var wounded09=regen09.hp;run.t=2;variantTick(run,1)');near('regen09.hp',r('wounded09'));r('run.t=3;variantTick(run,1)');near('regen09.hp',r('wounded09+regen09.maxhp*.07'));
r('var vol09=spawn("husk",{x:25,y:0});applyVariant(vol09,"volatile",run);damage(vol09,99999);var pHP09=run.player.hp;variantTick(run,.5)');eq('run.depths.blasts.length',1);near('run.player.hp',r('pHP09'));r('variantTick(run,.61)');eq('run.depths.blasts.length',0);assert(r('run.player.hp<pHP09'));eq('run.depths.kills.volatile',1);
r('var chest09=run.expedition.sites.find(s=>s.type==="cursedChest");run.player.x=chest09.x;run.player.y=chest09.y;run.enemies=[];var oldGear09=run.gearLoot.length;var oldChestMarks09=run.expedition.marks');eq('useSite()',true);eq('useSite()',false);eq('run.depths.trial.guards.length',3);assert(r('run.depths.trial.guards.every(e=>e.variant&&isClear(run.expedition,e.x,e.y,e.r))'));eq('run.gearLoot.length',r('oldGear09'));
r('for(const e of run.depths.trial.guards)damage(e,1e7);depthTick(run,.01)');eq('run.depths.trial',null);eq('run.depths.chests',1);eq('run.gearLoot.length',r('oldGear09+1'));eq('run.expedition.marks',r('oldChestMarks09+9'));assert(r('rankOf(run.gearLoot.at(-1).rarity)>=3'));r('finish(false,true)');eq('profile.depths.chests',1);assert(r('profile.depths.variants.volatile>=1'));
r('setMode("menu");chooseFamiliar("none");start();var chestFail09=run.expedition.sites.find(s=>s.type==="cursedChest");run.player.x=chestFail09.x;run.player.y=chestFail09.y;useSite();var noLoot09=run.gearLoot.length;run.t+=29;depthTick(run,.01)');eq('run.depths.trial',null);eq('run.gearLoot.length',r('noLoot09'));eq('run.depths.chests',0);r('finish(false,true)');
r('setMode("menu");profile.wins=3;profile.endgame.unlocked=1;var layouts09=new Set();for(let i=0;i<40;i++){const a=depthModifiers("crypt",i);if(a.length!==2||a[0]===a[1])throw Error("mods inválidos");layouts09.add([...a].sort().join(","))}');assert(r('layouts09.size>=8'));
eq('chooseFamiliar("hound")',true);r('start();run.enemies=[];var hound09=spawn("husk",{x:70,y:0});var houndHP09=hound09.hp;run.depths.familiar.cd=0;familiarTick(run,.1)');assert(r('hound09.hp<houndHP09'));r('finish(false,true);setMode("menu")');eq('chooseFamiliar("wisp")',true);r('start();run.enemies=[];spawn("husk",{x:80,y:0});run.depths.familiar.cd=0;run.player.hp=run.player.maxhp-10;var wispHP09=run.player.hp;familiarTick(run,.1)');near('run.player.hp',r('wispHP09+4'));near('run.player.shield',1.5);r('finish(false,true);setMode("menu");chooseFamiliar("none")');
for(const id of ["crypt","forge"]){
 eq('changeMode("depths","'+id+'")',true);eq('endConfig().kind',"depths");eq('endConfig().tier',1);eq('chooseTier(0)',false);
 r('var mods09=endConfig().mods;var exp09=endConfig();start()');eq('run.endgame.mods.join(",")',r('mods09.join(",")'));eq('run.expedition.sealsNeeded',3);assert(r('run.expedition.sites.some(s=>s.type==="cursedChest")'));near('run.endgame.bonus',r('DIFFICULTIES[1].reward+.5'));near('run.endgame.potion',r('mods09.includes("drain")?.70:1'));
 r('var mob09=spawn("elite",{x:100,y:100});var hpMod09=DIFFICULTIES[1].hp*(mods09.includes("carapace")?1.28:1)');near('mob09.maxhp',r('MONSTERS.elite.hp*hpMod09'));near('mob09.speed',r('MONSTERS.elite.speed*DIFFICULTIES[1].speed*(mods09.includes("frenzy")?1.22:1)'));
 r('run.enemies=[];for(const a of run.expedition.rooms.filter(a=>a.type==="seal")){run.player.x=a.x;run.player.y=a.y;updateDungeon(run);for(const e of run.enemies.filter(e=>!e.dead&&e.roomId===a.id)){damage(e,1e7,"arcane")}updateDungeon(run)}');eq('run.expedition.seals',3);
 r('var room09=run.expedition.rooms[run.expedition.bossRoom];run.player.x=room09.x;run.player.y=room09.y;updateDungeon(run);var boss09=run.enemies.find(e=>e.isBoss);for(let i=0;i<3;i++){boss09.transition=0;damage(boss09,1e7,"arcane")}update(.01)');eq('mode',"result");eq('profile.depths.clears.'+id,1);assert(r('run.gearLoot.some(i=>rankOf(i.rarity)>=3)'));assert(nodes.get('resultEndgame').innerHTML.includes('Provação vencida'));r('var payout09=profile.marks;finish(true)');eq('profile.marks',r('payout09'));r('setMode("menu")');
}
eq('normalizeProfile(JSON.parse(localStorage.getItem(profileKey))).endgame.mode',"depths");eq('normalizeProfile(JSON.parse(localStorage.getItem(profileKey))).depths.clears.forge',1);
console.log("PASS v0.9: afixos e selos, migração e persistência, 4 variantes, 3 familiares, baús com êxito/falha, duas provações, 40 sorteios, atributos e recompensas únicas.");

// v1.0 — settlement, world encounters, faction standing, narrative and non-destructive ascension.
r('profile=normalizeProfile({version:7,marks:123,wins:5,up:{steel:2},bag:starterBag(),gear:starterGear(),equipped:{weapon:"g1",armor:"g2",charm:"g3"},contracts:{forest:{wins:2},crypt:{wins:1}},endgame:{ancestral:{antlerking:1}},depths:{clears:{forge:1}},selected:"forest"});selected=profile.selected;setMode("menu")');
eq('profile.version',7);eq('profile.marks',123);eq('profile.settlement.cycle.regions.join(",")',"forest,crypt");eq('profile.settlement.cycle.dungeon',true);eq('profile.settlement.cycle.endgame',true);eq('villageLevel()',0);eq('profile.settlement.ending',null);
r('profile=defaultProfile();selected="forest";setMode("menu");navigateJournal("village")');assert(nodes.get("journalBody").innerHTML.includes("Pedra do Freixo"));eq('groupForTab("village")',"settlement");eq('groupForTab("events")',"expedition");eq('buildVillage("forge")',false);
r('profile.marks=900;for(const k of Object.keys(profile.bag))profile.bag[k]=100;var initialVillageMarks=profile.marks;var price10=buildingCost("forge")');eq('buildVillage("forge")',true);eq('profile.marks',r('initialVillageMarks-price10.marks'));eq('profile.bag.resin',r('100-price10.count'));eq('buildVillage("forge")',true);eq('buildVillage("forge")',true);eq('buildVillage("forge")',false);
eq('buildVillage("walls")',true);eq('buildVillage("chapel")',true);eq('buildVillage("infirmary")',true);eq('buildVillage("tower")',true);eq('villageLevel()',7);eq('villageTitle()',"Vila murada");eq('swearFaction("ash")',true);
r('start()');eq('run.player.damage',36);eq('run.player.maxhp',114);near('run.player.defense',.025);eq('run.player.runePower',79);eq('run.player.potions',3);eq('run.player.magnet',133);eq('run.settlement.faction',"ash");
r('run.kills=15;finish(true)');eq('profile.settlement.rep.ash',13);eq('factionRank(profile.settlement.rep.ash)',1);eq('profile.settlement.cycle.regions.includes("forest")',true);assert(nodes.get("resultWorld").innerHTML.includes("reputação"));r('var repOnce10=profile.settlement.rep.ash;finish(true)');eq('profile.settlement.rep.ash',r('repOnce10'));
r('setMode("menu");start()');eq('run.player.maxhp',122);near('run.player.heal',.2);r('finish(false,true);setMode("menu");swearFaction("iron")');eq('profile.settlement.rep.ash',13);eq('profile.settlement.rep.iron',0);r('swearFaction("ash");start();finish(false,true);setMode("menu")');eq('profile.settlement.rep.ash',13);eq('canChooseEnding()',false);
for(const [id,win] of [["invasion",true],["caravan",true],["salvage",true],["invasion",false]]){
 r('selected="forest";profile.endgame.mode="contract";start();run.enemies=[];run.settlement.event="'+id+'";run.t=29;settlementTick(run,.01)');eq('run.settlement.eventSite',null);
 r('run.t=30;settlementTick(run,.01);var eventSite10=run.settlement.eventSite');assert(r('eventSite10.seen&&isClear(run.expedition,eventSite10.x,eventSite10.y,32)'));r('run.player.x=eventSite10.x;run.player.y=eventSite10.y;var eventCount10=profile.settlement.events["'+id+'"];var eventMarks10=run.expedition.marks');
 eq('useSite()',true);eq('startWorldEvent(eventSite10)',false);eq('run.settlement.activeEvent.id',id);
 if(win&&id==="invasion"){eq('run.settlement.activeEvent.guards.length',6);assert(r('new Set(run.settlement.activeEvent.guards.map(e=>Math.round(e.x)+","+Math.round(e.y))).size>=5'));r('for(const e of run.settlement.activeEvent.guards)damage(e,1e7,"fire");settlementTick(run,.01)')}
 if(win&&id==="caravan"){r('run.player.x=eventSite10.x+200;settlementTick(run,4)');near('run.settlement.activeEvent.progress',0);r('run.player.x=eventSite10.x;run.player.y=eventSite10.y;settlementTick(run,10)');near('run.settlement.activeEvent.progress',10);r('settlementTick(run,5)')}
 if(win&&id==="salvage"){eq('run.settlement.activeEvent.shards.length',3);r('var shards10=[...run.settlement.activeEvent.shards];for(const s of shards10){run.player.x=s.x;run.player.y=s.y;useSite()}');assert(r('shards10.every(s=>s.done)'))}
 if(!win)r('run.t+=36;settlementTick(run,.01)');
 eq('run.settlement.activeEvent',null);eq('run.settlement.eventWon',win);eq('run.expedition.marks',r('eventMarks10+'+(win?10:0)));r('finish(false,true)');eq('profile.settlement.events["'+id+'"]',r('eventCount10+'+(win?1:0)));r('var counted10=profile.settlement.events["'+id+'"];finish(false,true)');eq('profile.settlement.events["'+id+'"]',r('counted10'));r('setMode("menu")');
}
eq('profile.settlement.cycle.event',true);assert(r('outdoorEvent("crypt")===null&&outdoorBoss("crypt")===null'));
for(const [region,id,kind] of [["forest","rootlord","ring"],["ruins","ironcolossus","line"],["frost","paleherald","pool"]]){
 r('profile.endgame.mode="contract";selected="'+region+'";start();run.enemies=[];run.t=70;settlementTick(run,.01);var gate10=run.settlement.bossSite');
 eq('run.settlement.boss',id);assert(r('gate10&&gate10.seen'));r('run.player.x=gate10.x;run.player.y=gate10.y');
 eq('useSite()',true);eq('run.settlement.activeBoss',id);eq('startWorldBoss(gate10)',false);r('var world10=run.enemies.find(e=>e.type==="'+id+'");damage(world10,1e7,"arcane")');eq('world10.stage',2);near('world10.hp',r('world10.maxhp*.7'));r('world10.transition=0;beginBossPattern(world10)');eq('run.bossHazards[0].kind',kind);r('damage(world10,1e7,"arcane");world10.transition=0;damage(world10,1e7,"arcane")');
 eq('run.settlement.activeBoss',null);eq('run.settlement.bossWon',true);eq('run.winPending',undefined);assert(r('run.gearLoot.some(i=>i.template===WORLD_BOSSES["'+id+'"].reward&&i.rarity==="legendary")'));
 r('finish(false,true)');eq('profile.settlement.bosses["'+id+'"]',1);eq('profile.settlement.cycle.boss',true);r('setMode("menu")')
}
r('selected="ruins";start();finish(true);setMode("menu");selected="crypt";start();finish(true);setMode("menu")');eq('profile.settlement.cycle.dungeon',true);eq('canChooseEnding()',true);eq('sealEnding("iron")',false);
r('navigateJournal("chronicle");var sealMarks10=profile.marks');eq('selectEnding("ash")',true);eq('sealEnding("iron")',false);eq('sealEnding("ash")',true);eq('profile.marks',r('sealMarks10+20'));eq('sealEnding("ash")',false);eq('profile.settlement.ending',"ash");eq('canPrestige()',false);
r('changeMode("depths","crypt");start();finish(true);setMode("menu");navigateJournal("prestige")');eq('canPrestige()',true);r('var preserve10=JSON.stringify([profile.gear,profile.bag,profile.marks,profile.settlement.buildings,profile.settlement.rep,profile.legacy,profile.endgame,profile.depths])');
eq('ascendPrestige()',false);eq('requestPrestige()',true);eq('ascendPrestige()',true);eq('profile.settlement.rank',1);eq('profile.settlement.ending',null);eq('profile.settlement.history.join(",")',"ash");eq('profile.settlement.cycle.regions.length',0);eq('profile.settlement.cycle.boss',false);eq('JSON.stringify([profile.gear,profile.bag,profile.marks,profile.settlement.buildings,profile.settlement.rep,profile.legacy,profile.endgame,profile.depths])',r('preserve10'));eq('canPrestige()',false);
r('var saved10=normalizeProfile(JSON.parse(localStorage.getItem(profileKey)))');eq('saved10.settlement.rank',1);eq('saved10.settlement.history[0]',"ash");eq('saved10.settlement.bosses.rootlord',1);eq('saved10.settlement.buildings.forge',3);near('endConfig().bonus',r('DIFFICULTIES[profile.endgame.tier].reward+.5+.03'));
r('profile.endgame.mode="contract";selected="forest";start();run.t=70;settlementTick(run,.01);var scaledGate=run.settlement.bossSite;run.player.x=scaledGate.x;run.player.y=scaledGate.y;useSite();var scaledBoss=run.enemies.find(e=>e.type==="rootlord")');near('scaledBoss.maxhp',r('MONSTERS.rootlord.hp*run.endgame.hp*1.12'));
r('var imported10=normalizeSettlement({buildings:{forge:999,walls:-1},rep:{iron:101},faction:"no",rank:100,ending:"bad",cycle:{regions:["forest","not", "forest"]},history:["iron","invalid"]})');eq('imported10.buildings.forge',3);eq('imported10.buildings.walls',0);eq('imported10.rep.iron',100);eq('imported10.faction',null);eq('imported10.rank',10);eq('imported10.cycle.regions.join(",")',"forest");eq('imported10.history.join(",")',"iron");
for(const ending of ["iron","ash","veil"]){
 r('var blessings10={...normalizeSettlement(null),ending:"'+ending+'"};var bp10={damage:20,maxhp:100,runePower:60,skillMax:20,defense:0,heal:0,potions:2};settlementStats(bp10,blessings10)');
 if(ending==="iron"){eq('bp10.damage',26);near('bp10.defense',.03)}
 if(ending==="ash"){eq('bp10.maxhp',114);near('bp10.heal',.35)}
 if(ending==="veil"){eq('bp10.runePower',78);near('bp10.skillMax',19)}
}
console.log("PASS v1.0: migração v7, 15 construções e custos, 3 facções, 3 eventos com sucesso/falha, 3 chefes de mundo com fases e recompensas, campanha com 3 finais e prestígio preservando progresso.");
eq('VERSION',"1.9");
for(const [group,keys] of [["gear",r("Object.keys(GEAR)")],["power",r("UPG.map(u=>u.id)")],["reagent",r("Object.keys(MATERIALS)")],["recipe",r("Object.keys(RECIPES)")],["relic",r("Object.keys(MYTHICS)")],["skill",r("Object.keys(CHARACTERS)")],["biome",r("Object.keys(CONTRACTS)")],["settlement",r("[...Object.keys(BUILDINGS),...Object.keys(FACTIONS),...Object.keys(FAMILIARS),...Object.keys(WORLD_EVENTS)]")],["tab",r("Object.keys(journalSections)")]])for(const key of keys)assert(r('!!artCell('+JSON.stringify(group)+','+JSON.stringify(key)+')'),group+":"+key);
eq('Object.values(ART_ATLASES).reduce((a,s)=>a+s.ids.length,0)',81);
eq('artCell("gear","blade").idx',0);eq('artCell("gear","mark").idx',15);eq('artCell("power","voidseal").idx',22);eq('artCell("recipe","salt").id',"saltOil");eq('artCell("relic","brand").group',"settlement");eq('artCell("biome","forge").row',3);eq('artIcon("unknown","id","?")',"?");
assert(r('gearHTML().includes("data-art-icon=\\\"gear:")'));
assert(r('evolutionGuide().includes("data-art-icon=\\\"power:")'));
assert(r('relicHTML().includes("data-art-icon=\\\"reagent:")'));
assert(r('villageHTML().includes("data-building-art")'));
assert(r('eventsHTML().includes("event-region-art")'));
assert(r('renderUpgradeCard(UPG[0],0,run).innerHTML.includes("choice-painted")'));
assert(r('artStyle("gear","blade").includes("gear.webp")'));
eq('drawAtlasCell(null,"power","blade",0,0,10,10)',false);
console.log("PASS v1.0.1: atlas de 81 artes, cobertura dos itens/poderes/mapas/facções, IDs e coordenadas, integração das telas e fallback.");

// v1.1 — deterministic rendering, independent of collision/reward logic.
eq('ARENA_MATERIALS.join(",")',"forest,ruins,mire,frost,ash,crypt,forge,trail");
assert(r('Object.values(CONTRACTS).every(c=>ARENA_MATERIALS.includes(c.biome))'));
for(const id of ["forest","ruins","mire","frost","ash","crypt","forge"]){
 r('var foliage11=[];for(let i=-10;i<10;i++)for(let j=-10;j<10;j++){const a=foliagePlan("'+id+'",i,j,123),b=foliagePlan("'+id+'",i,j,123);if(JSON.stringify(a)!==JSON.stringify(b))throw Error("vegetação não determinística");if(a)foliage11.push(a)}');
 assert(r('foliage11.every(a=>ARENA_FOLIAGE.includes(a.id)&&Math.abs(a.y-trailY(a.x))>=42&&Math.hypot(a.x,a.y)>=32)'));
 assert(r(id==="crypt"||id==="forge"?'foliage11.length===0':'foliage11.length>20&&foliage11.length<=400'));
}
eq('heroFacing(0).view',"side");eq('heroFacing(Math.PI).view',"side");eq('heroFacing(Math.PI).flip',true);
eq('heroFrameKey({view:"side",pace:0})',"sideIdle");
eq('heroFrameKey({view:"side",pace:1,step:1})',"sideA");eq('heroFrameKey({view:"side",pace:1,step:4})',"sideB");
eq('heroFrameKey({view:"side",pace:1,step:1,swing:true})',"sideIdle");
eq('heroFrameKey({view:"side",pace:1,step:1},true)',"sideIdle");
assert(r('arenaLightLevel(CONTRACTS.forest,{dark:.8})>arenaLightLevel(CONTRACTS.forest,{dark:0})'));
near('arenaLightLevel(CONTRACTS.crypt,null)',.57);
assert(r('arenaSun({hour:6,dark:0},CONTRACTS.forest).length>arenaSun({hour:12,dark:0},CONTRACTS.forest).length'));
eq('arenaDepthOrder([{y:12,r:10},{y:40,r:10}],[{y:6,r:8}],{y:4}).map(a=>a.kind).join(",")',"enemy,prop,player,prop");
eq('arenaDepthOrder([{y:0,r:0}],[{y:0,r:0}],null).map(a=>a.kind).join(",")',"prop,enemy");
r('var scene11={player:{x:0,y:0},t:4,world:{dark:.8},effects:[],expedition:{rooms:[],sites:Array.from({length:60},(_,i)=>({type:"chest",x:i,y:i,seen:true,done:false}))}}');
assert(r('collectArenaLights(scene11,{x:0,y:0},CONTRACTS.forest).length<=14'));
eq('collectArenaLights(scene11,{x:0,y:0},CONTRACTS.forest)[0].x',0);
for(const file of ["terrain.webp","foliage.webp","hero-side.webp"]){const h=fs.readFileSync("docs/assets/v11/"+file);assert.equal(h.toString("ascii",0,4),"RIFF");assert.equal(h.toString("ascii",8,12),"WEBP")}
console.log("PASS v1.1: materiais, vegetação determinística fora da trilha, orientação, poses, movimento reduzido, luz diurna/noturna e de masmorra, ordenação e limite de luzes.");

// GitHub edition: bridge must never switch an ongoing run or mix guest/owner save slots.
r('setMode("title");profile=defaultProfile();profile.marks=31;saveProfile()');
eq('ermoGame.readProfile().marks',31);
eq('ermoGame.replaceProfile({...ermoGame.newProfile(),marks:52})',true);
eq('profile.marks',52);
r('globalThis.ermoAccount={onSave:p=>{globalThis.accountSave=p.marks;return true},onTitle(){}};saveProfile()');
eq('accountSave',52);
eq('JSON.parse(localStorage.getItem(profileKey)).marks',31);
r('setMode("menu")');
eq('ermoGame.replaceProfile(ermoGame.newProfile())',false);
eq('profile.marks',52);
console.log('PASS edição pública: ponte de perfil e isolamento do armazenamento visitante/conta.');
// v1.2 — real combat outcomes, timing, collision and one-use counter; no persistent schema changes.
r('globalThis.ermoAccount=null;profile=defaultProfile();selected="forest";setMode("menu");start();run.enemies=[];var p12=run.player;p12.x=p12.y=0;p12.crit=0;run.prep.oil=null;var foe12=spawn("husk",{x:65,y:0});foe12.hp=foe12.maxhp=2000;foe12.postureMax=1000;var base12=p12.damage');
for(const [step,power] of [[0,1],[1,1.10],[2,1.45]]){
 r('foe12.x=65;foe12.y=0;var hp12=foe12.hp;sword()');near('hp12-foe12.hp',r('base12')*power);eq('p12.anim.combo',step);
 eq('p12.combat.chain',(step+1)%3);eq('p12.anim.direction',step===1?-1:1)
}
eq('run.combatStats.combos',1);near('foe12.posture',61);
r('foe12.x=65;foe12.y=0;sword();combatTick(p12,2.11)');eq('p12.combat.chain',0);
r('foe12.x=65;foe12.y=0;sword();hitPlayer(1,-10,0)');eq('p12.combat.chain',0);
r('p12.x=p12.y=0;p12.inv=p12.hitCd=0;run.enemies=[];var guard12=spawn("elite",{x:70,y:0});guard12.hp=guard12.maxhp=4000;guard12.postureMax=60;guard12.posture=0;guard12.state="walk"');
eq('postureGuard(guard12)',true);near('damage(guard12,100,"steel",false,15)',82*.85);
r('beginAttack(guard12,"slam");var owner12=guard12.id;');eq('postureGuard(guard12)',false);eq('run.effects.some(e=>e.attackOwner===owner12)',true);
r('damage(guard12,20,"arcane",false,100)');eq('guard12.broken',2);eq('guard12.state',"walk");eq('guard12.attackTime',0);eq('run.effects.some(e=>e.attackOwner===owner12)',false);
near('damage(guard12,100,"steel")',125*.85);eq('run.combatStats.breaks',1);
r('var hpPos12={x:guard12.x,y:guard12.y};updateEnemies(.05)');eq('guard12.x',r('hpPos12.x'));eq('guard12.y',r('hpPos12.y'));
r('postureTick(guard12,2);damage(guard12,1,"steel",false,500)');eq('guard12.broken',0);eq('guard12.posture',0);
r('postureTick(guard12,1);damage(guard12,1,"steel",false,20);postureTick(guard12,3)');assert(r('guard12.posture<20'));
r('var iron12=spawn("husk"),oldPosture12=iron12.postureMax;applyVariant(iron12,"iron",run)');assert(r('iron12.postureMax>oldPosture12'));eq('postureGuard(iron12)',true);
r('p12.x=p12.y=0;run.enemies=[];var boss12=spawn("boss",{x:80,y:0});boss12.stage=2;boss12.hp=boss12.maxhp*.65;boss12.posture=boss12.postureMax-1;beginBossPattern(boss12);var nHaz12=run.bossHazards.length');
assert(r('nHaz12>0'));r('var keepHaz12={attackOwner:999,age:0,delay:1};run.bossHazards.push(keepHaz12);damage(boss12,1,"arcane",false,50)');
near('boss12.broken',1.1);eq('run.bossHazards.some(h=>h.attackOwner===boss12.id)',false);eq('run.bossHazards.includes(keepHaz12)',true);
r('damage(boss12,1e7,"salt")');eq('boss12.stage',3);near('boss12.hp',r('boss12.maxhp*.35'));eq('boss12.broken',0);eq('boss12.posture',0);eq('damage(boss12,100,"salt",false,1000)',0);
r('run.enemies=[];p12.x=p12.y=0;p12.inv=p12.hitCd=0;p12.dashCd=0;p12.lastDir={x:1,y:0};p12.heavyCd=2;dash();var hpD12=p12.hp;hitPlayer(20,0,0)');
eq('p12.hp',r('hpD12'));eq('run.combatStats.perfects',1);near('p12.combat.counterLeft',1.4);eq('p12.heavyCd',0);r('hitPlayer(20,0,0)');eq('run.combatStats.perfects',1);
r('var rip12=spawn("husk",{x:65,y:0});rip12.hp=rip12.maxhp=3000;rip12.postureMax=1000;rip12.x=65;rip12.y=0;var beforeRip12=rip12.hp;heavy()');
near('beforeRip12-rip12.hp',r('p12.damage*p12.heavyPower*1.5'));eq('p12.combat.counterLeft',0);eq('run.combatStats.counters',1);eq('p12.anim.kind',"counter");r('heavy()');eq('run.combatStats.counters',1);
r('p12.dashCd=0;p12.inv=p12.hitCd=0;dash();combatTick(p12,.17);hitPlayer(20,0,0)');eq('run.combatStats.perfects',1);eq('p12.hp',r('hpD12'));
r('p12.dashCd=0;p12.inv=p12.hitCd=0;p12.x=p12.y=0;dash();p12.x=40;combatThreat(20,0,0,q=>Math.hypot(q.x,q.y)<20)');eq('run.combatStats.perfects',2);
r('setMode("paused");var held12=p12.combat.counterLeft;update(3)');eq('p12.combat.counterLeft',r('held12'));r('setMode("playing");combatTick(p12,1.41)');eq('combatCounterReady(p12)',false);
r('p12.dashCd=0;p12.inv=p12.hitCd=0;p12.x=p12.y=0;keys.add("d");dash();keys.clear();keys.add("w");update(.03);keys.clear()');eq('p12.combat.dashDir.x',1);eq('p12.combat.dashDir.y',0);
r('p12.dashCd=0;p12.inv=p12.hitCd=0;dash();hitPlayer(5,p12.x,p12.y,false)');eq('run.combatStats.perfects',2);
r('p12.dash=0;p12.dashCd=0;p12.inv=.25;p12.hitCd=0;hitPlayer(5,p12.x,p12.y)');eq('run.combatStats.perfects',2);
r('p12.dashCd=0;p12.inv=p12.hitCd=0;dash();hitPlayer(5,0,0);p12.inv=p12.hitCd=0;p12.dash=0;hitPlayer(5,0,0)');eq('run.combatStats.perfects',3);eq('combatCounterReady(p12)',false);
r('p12.dashCd=0;p12.inv=p12.hitCd=0;run.enemies=[];dash();hitPlayer(5,0,0);heavy()');eq('run.combatStats.counters',1);eq('combatCounterReady(p12)',false);
assert(r('combatWeapon({gearLook:{weapon:{template:"runeaxe"}}}).pressure>combatWeapon({gearLook:{weapon:{template:"sabre"}}}).pressure'));
assert(r('heroSwingAngle({dir:0,progress:.35,swing:true,direction:1})!==heroSwingAngle({dir:0,progress:.35,swing:true,direction:-1})'));
r('finish(false,true)');assert(nodes.get("resultCombat").textContent.includes("Esquivas perfeitas: 4"));
eq("profile.version",7);eq('Object.hasOwn(profile,"combatStats")',false);
console.log("PASS v1.2: 3 golpes e multiplicadores, pressão/guarda/recuperação, quebra e cancelamento de telegráficos, chefes e fases, esquiva precisa/near-miss/atrasada, pausa, direção travada, contra-ataque único, perda/expiração e estatísticas.");
// v1.3 — styles, actual guard outcomes, execution, forge and isolated training.
r('profile=defaultProfile();selected="forest";setMode("menu");start();run.enemies=[];var p13=run.player;p13.crit=0;p13.defense=0;p13.resSteel=0;p13.lastDir={x:1,y:0};var hp13=p13.hp');
eq('Object.keys(COMBAT_WEAPONS).length',7);eq('Object.keys(FIGHT_STYLES).length',6);
eq('guardStart()',true);eq('guardStart()',false);near('p13.combat.guardLeft',.20);
eq('hitPlayer(20,80,0)',false);near('p13.hp',r('hp13'));eq('run.combatStats.parries',1);near('p13.combat.guardEnergy',91);near('p13.combat.counterLeft',1.4);
r('guardTick(p13,.3);hitPlayer(20,80,0)');near('hp13-p13.hp',7);eq('run.combatStats.blocks',1);eq('run.combatStats.parries',1);
r('p13.x=p13.y=0;p13.inv=p13.hitCd=0;hitPlayer(20,-80,0)');near('hp13-p13.hp',27);eq('run.combatStats.blocks',1);eq('combatCounterReady(p13)',false);
eq('guardRelease()',true);eq('guardStart()',false);r('guardTick(p13,.6)');eq('guardStart()',true);
r('p13.combat.guardLeft=0;p13.combat.guardEnergy=1;p13.inv=p13.hitCd=0;p13.x=p13.y=0;hitPlayer(20,80,0)');eq('p13.combat.guard',false);near('p13.combat.guardEnergy',0);assert(r('p13.combat.guardCd>=1'));
r('guardTick(p13,5);p13.x=p13.y=0;p13.hp=p13.maxhp;guardStart();setMode("paused")');eq('p13.combat.guard',false);r('setMode("playing");guardTick(p13,.6)');
r('run.enemies=[];var ex13=spawn("husk",{x:65,y:0});ex13.hp=28;ex13.maxhp=100;ex13.broken=1;var chief13=spawn("boss",{x:45,y:0});chief13.hp=1;chief13.broken=1;chief13.stage=3;p13.heavyCd=0');
eq('executionTarget()===ex13',true);r('heavy()');eq('ex13.dead',true);eq('chief13.dead',false);eq('run.combatStats.executions',1);eq('p13.anim.kind',"execution");eq('run.combatStats.weaponXP',3);eq('executionTarget()',null);
r('weaponUse(100);var saveWeapon13=weaponId(p13);finish(true)');eq('profile.weaponMastery.edrik[saveWeapon13]',38);eq('profile.weaponMastery.maura[saveWeapon13]',0);eq('profile.weaponMastery.edrik.spear',0);eq('weaponRank(38)',2);
r('finish(true);setMode("menu");start()');eq('profile.weaponMastery.edrik[saveWeapon13]',38);eq('run.player.weaponRank',2);near('weaponDamageBonus(run.player)',1.04);near('weaponPressureBonus(run.player)',1.08);
eq('normalizeProfile({version:7}).weaponMastery.edrik.blade',0);
eq('normalizeWeaponMastery({edrik:{spear:999,blade:-5},bogus:{spear:125}}).edrik.spear',125);
eq('normalizeWeaponMastery({edrik:{spear:999,blade:-5},bogus:{spear:125}}).edrik.blade',0);
eq('Object.hasOwn(normalizeWeaponMastery({bogus:{spear:125}}),"bogus")',false);
r('finish(false,true);profile=defaultProfile();profile.marks=100;profile.bag.resin=4;profile.bag.tooth=4;profile.bag.salt=4;setMode("menu")');
for(const id of ["spear","greatsword","mace"]){eq('craftNewWeapon("'+id+'")',true);eq('profile.gear.some(i=>i.template==="'+id+'"&&i.rarity==="common")',true)}
eq('profile.marks',55);eq('profile.bag.resin',2);eq('profile.bag.tooth',2);eq('profile.bag.salt',2);
r('profile.marks=0');eq('craftNewWeapon("spear")',false);
for(const id of ["edrik","maura","lys","orun"]){
 r('profile=defaultProfile();profile.character="'+id+'";selected="forest";setMode("menu");start();run.enemies=[];var q13=run.player;var f13=spawn("husk",{x:65,y:0});f13.hp=f13.maxhp=2000;f13.postureMax=1000;q13.crit=0;q13.moving=true;run.prep.oil=null;var b13=q13.damage;var old13=f13.hp;for(let ii=0;ii<3;ii++){f13.x=65;f13.y=0;sword()}');
 const want=id==="lys"?3.38:id==="maura"?3.55+.28*r('MONSTERS.husk.weak.venom??1'):3.55;
 near('old13-f13.hp',r('b13')*want);near('f13.posture',61*r('FIGHT_STYLES["'+id+'"].pressure'));
 near('q13.attackCd',r('q13.interval*FIGHT_STYLES["'+id+'"].tempo'));
 r('guardStart()');near('q13.combat.guardLeft',r('FIGHT_STYLES["'+id+'"].parry'));r('guardRelease();finish(false,true)');
}
r('profile=defaultProfile();profile.marks=37;profile.stock.fire=2;profile.loadout.oil="fire";selected="crypt";practiceWeapon="spear";practiceDrill="dummy";setMode("menu");var beforeTraining13=JSON.stringify(profile);var storedTraining13=localStorage.getItem(profileKey);start(true)');
eq('run.training.drill',"dummy");eq('weaponId(run.player)',"spear");eq('run.enemies[0].dummy',true);eq('profile.stock.fire',2);eq('selected',"crypt");eq('run.prep.oil',null);eq('run.endgame.kind',"training");eq('JSON.stringify(profile)',r('beforeTraining13'));
r('var dummy13=run.enemies[0];dummy13.x=155;dummy13.y=0;dummy13.hp=dummy13.maxhp=2000;run.player.crit=0;var flank13=spawn("husk",{x:0,y:100});flank13.hp=flank13.maxhp=2000;dummy13.x=130;dummy13.y=0;flank13.x=-142;flank13.y=0;sword()');
assert(r('dummy13.hp<2000'));near('flank13.hp',2000);eq('run.player.anim.thrust',true);eq('run.combatStats.weaponXP',0);
r('damage(dummy13,1e5,"steel");damage(flank13,1e5,"steel");practiceTick(run,1.3)');eq('run.gems.length',0);eq('run.gearLoot.length',0);eq('run.enemies.filter(e=>!e.dead).length',1);
r('run.player.hp=0;practiceTick(run,.01)');eq('run.training.falls',1);eq('run.player.hp',r('run.player.maxhp'));eq('useSite()',true);
r('for(let ii=0;ii<150;ii++)update(.05)');eq('mode',"playing");eq('run.level',1);eq('run.world.hour',12);eq('run.combatStats.weaponXP',0);
r('finish(false,true)');eq('mode',"menu");eq('menuTab',"village");eq('JSON.stringify(profile)',r('beforeTraining13'));eq('localStorage.getItem(profileKey)',r('storedTraining13'));eq('selected',"crypt");
r('practiceDrill="duel";practiceWeapon="mace";start(true);for(let ii=0;ii<180;ii++)update(.05)');
eq('run.training.drill',"duel");eq('weaponId(run.player)',"mace");eq('run.enemies.filter(e=>!e.dead).length',1);eq('run.level',1);r('finish(false,true)');
eq('JSON.stringify(profile)',r('beforeTraining13'));eq('localStorage.getItem(profileKey)',r('storedTraining13'));
console.log("PASS v1.3: quatro estilos com efeitos reais, sete armas, custos, guarda frontal e traseira, aparo único, bloqueio e fôlego, execução não-chefe, maestria limitada e isolada, treino/recuperação/saída sem alterar save.");
// v1.4 — swept movement, impact mitigation, family variations, wounds and rare duels.
eq('Object.keys(RESISTANCE_TYPES).length',5);eq('normalizeProfile({version:7,trackRare:true}).trackRare',true);eq('normalizeProfile({version:7,trackRare:"yes"}).trackRare',false);
r('var wall14={limit:{x:160,y:160},grid:new Map([["0,0",[{x:40,y:0,collision:12}]]])};var mover14={x:0,y:0,r:10};moveSolid(mover14,100,0,wall14)');
assert(r('mover14.x<=18.01&&mover14.x>16&&isClear(wall14,mover14.x,mover14.y,10)'));
r('moveSolid(mover14,45,65,wall14)');assert(r('mover14.y>40&&isClear(wall14,mover14.x,mover14.y,10)'));
r('var bullet14={x:0,y:0,vx:900,vy:0,life:1};traceShot(bullet14,.15,wall14,()=>false)');assert(r('bullet14.life<=0&&bullet14.x<40'));
r('var bullet14b={x:0,y:60,vx:900,vy:0,life:1};var shotCross14=false;traceShot(bullet14b,.15,wall14,b=>{if(b.x>=56){shotCross14=true;b.life=0;return true}return false})');eq('shotCross14',true);assert(r('bullet14b.x<65'));
r('var sm14={};var vv14=walkVelocity(sm14,1,0,.05,false);var vx14=vv14.x;for(let i=0;i<8;i++)walkVelocity(sm14,1,0,.05,false)');
assert(r('vx14>0&&vx14<1&&sm14.motion.x>.99'));r('walkVelocity(sm14,1,0,.05,true)');eq('sm14.motion.x',0);
r('profile=defaultProfile();profile.gear.push({id:"g7",template:"plate",rarity:"common"});profile.equipped.armor="g7";selected="forest";setMode("menu");start();run.enemies=[];run.expedition.grid.clear();var pl14=run.player;var health14=pl14.hp;hitPlayer(10,70,0,true,"steel")');
near('resistance(pl14,"steel")',.14);near('health14-pl14.hp',10*.86*.975);eq('pl14.lastIncoming.kind',"steel");
r('pl14.inv=pl14.hitCd=0;health14=pl14.hp;hitPlayer(10,70,0,true,"fire")');near('health14-pl14.hp',10*.96*.975);
r('pl14.resSteel=2');near('resistance(pl14,"steel")',.6);near('resistance(gearStats({template:"mantle",rarity:"epic"}),"arcane")',.12*2.08);
r('run.enemies=[];pl14.x=pl14.y=0;for(let i=0;i<14;i++){var b=spawn("husk",{x:-70,y:0});b.x=b.y=0;b.phase=0}separateBodies(run,.05)');assert(r('Math.hypot(pl14.x,pl14.y)<=5.5001&&isClear(run.expedition,pl14.x,pl14.y,pl14.r)'));
r('run.enemies=[];pl14.x=60;pl14.y=0;pl14.inv=pl14.hitCd=0;pl14.defense=pl14.resSteel=0;var wolf14=spawn("wolf",{x:0,y:0});wolf14.x=wolf14.y=0;wolf14.familySeq=1;wolf14.attackCd=0;updateEnemies(.05)');
eq('wolf14.attackKind',"rake");eq('wolf14.familySeq',2);eq('wolf14.state',"windup");assert(r('run.effects.some(e=>e.kind==="scarTelegraph"&&e.attackOwner===wolf14.id)'));
r('pl14.x=-60;health14=pl14.hp;executeAttack(wolf14)');near('pl14.hp',r('health14'));
r('pl14.x=60;beginAttack(wolf14,"rake");executeAttack(wolf14)');near('health14-pl14.hp',r('wolf14.damage*.90'));eq('pl14.lastIncoming.kind',"steel");
for(const [id,k] of [["husk","rake"],["knight","cleave"],["brute","cleave"],["shade","hexFan"],["spider","spitFan"],["snowhound","rake"],["cinder","emberCut"],["frostling","emberCut"]])eq('familyAlternate({type:"'+id+'"})',k);
r('var shade14=spawn("shade",{x:0,y:0});shade14.x=shade14.y=0;run.enemyShots=[];pl14.x=200;pl14.y=0;run.world.velocity={x:0,y:0};beginAttack(shade14,"hexFan");pl14.y=100;executeAttack(shade14)');
eq('run.enemyShots.length',3);eq('run.enemyShots.every(b=>b.kind==="arcane")',true);near('run.enemyShots[1].vy',0);
r('var cut14=spawn("husk",{x:60,y:0});cut14.hp=cut14.maxhp=1000;damage(cut14,330,"steel");');eq('cut14.woundStage',1);
r('damage(cut14,350,"steel")');eq('cut14.woundStage',2);r('damage(cut14,1000,"steel",false,40)');eq('cut14.dead',true);assert(r('run.scarFragments.length>0&&run.scarFragments.length<=72&&run.scarFragments.some(f=>f.piece==="limb")'));eq('run.visualDeaths.at(-1).fragmented',true);
r('scarTick(run,2)');eq('run.scarFragments.length',0);
r('finish(false,true);profile=defaultProfile();selected="ruins";setMode("menu");menuTab="contracts";renderMenu()');assert(nodes.get("journalBody").innerHTML.includes("Ativar rastreamento"));eq('toggleRareHunt()',true);eq('profile.trackRare',true);
function beginRare14(region,id){
 r('selected="'+region+'";setMode("menu");start();run.enemies=[];run.spawn=999');
 eq('run.rare.id',id);r('run.t=8.1;rareTick(run)');eq('run.rare.site.type',"rareTrack");
 for(let i=0;i<3;i++){r('var clue14=run.rare.site;run.player.x=clue14.x;run.player.y=clue14.y');eq('useSite()',true);eq('clue14.done',true);eq('run.rare.count',i+1);eq('rareUseSite(clue14)',false);r('run.t+=.8;rareTick(run)')}
 eq('run.rare.site.type',"rareLair");r('var lair14=run.rare.site;run.player.x=lair14.x;run.player.y=lair14.y;run.settlement.activeEvent={}');eq('useSite()',false);r('run.settlement.activeEvent=null');
 eq('useSite()',true);eq('run.rare.boss.type',id);eq('activeWorldChallenge(run)',true);eq('lair14.done',true);eq('executionTarget()',null)
}
for(const [region,id,reward] of [["ruins","ironvow","plate"],["forest","frostveil","mantle"]]){
 beginRare14(region,id);r('var duel14=run.rare.boss;var count14=run.enemies.length;beginBossPattern(duel14)');
 eq('duel14.attackKind',id==="ironvow"?"duelCut":"veilReap");eq('run.effects.some(e=>e.kind==="scarTelegraph"&&e.attackOwner===duel14.id)',true);
 r('damage(duel14,1e7,"arcane")');eq('bossPhase(duel14)',2);near('duel14.hp',r('duel14.maxhp*.70'));eq('run.enemies.length',r('count14'));r('duel14.transition=0;duel14.attackSeq=1;beginBossPattern(duel14)');eq('duel14.attackKind',"duelCross");eq('run.bossHazards.length',2);
 r('postureTick(duel14,1.6);duel14.posture=duel14.postureMax-1;damage(duel14,1,"arcane",false,500)');eq('duel14.broken',1.1);eq('run.bossHazards.length',0);
 r('damage(duel14,1e7,"arcane");duel14.transition=0');eq('bossPhase(duel14)',3);near('duel14.hp',r('duel14.maxhp*.35'));
 r('var marks14=run.expedition.marks;damage(duel14,1e7,"arcane")');eq('duel14.dead',true);eq('run.rare.won',true);eq('run.rare.boss',null);eq('activeWorldChallenge(run)',false);eq('!!run.winPending',false);eq('run.expedition.marks-marks14',18);eq('run.gearLoot.filter(i=>i.template==="'+reward+'"&&i.rarity==="legendary").length',1);
 r('var oldpay14=run.expedition.marks');eq('rareDefeated(duel14)',false);eq('run.expedition.marks',r('oldpay14'));r('finish(false,true)');eq('profile.bestiary["'+id+'"]',1);
}
beginRare14("ruins","ironvow");r('var repeat14=run.rare.boss;run.t=run.contract.time;update(.01)');eq('run.bossSpawned',false);
r('damage(repeat14,1e7,"arcane");repeat14.transition=0;damage(repeat14,1e7,"arcane");repeat14.transition=0;damage(repeat14,1e7,"arcane")');eq('run.rare.won',true);eq('run.gearLoot.some(i=>i.template==="plate"&&i.rarity==="epic")',true);
r('update(.01)');eq('run.bossSpawned',true);assert(r('run.enemies.some(e=>e.type===run.contract.boss)'));r('finish(false,true)');eq('profile.bestiary.ironvow',2);
r('selected="forest";start();run.t=8.5;rareTick(run);run.bossSpawned=true;rareTick(run)');eq('run.rare.failed',true);eq('run.rare.site.done',true);r('finish(false,true);selected="crypt";start()');eq('run.rare',null);
r('finish(false,true);setMode("menu");start(true)');eq('run.rare',null);r('finish(false,true)');
console.log("PASS v1.4: varredura, deslizamento, separação limitada, projéteis, cinco resistências e mitigação real, oito famílias/ataques, ferimentos e fragmentos, rastros e dois duelos de três fases, recompensas únicas e retorno ao chefe principal.");
r(`globalThis.ermoRenderCalls=0;
var mockGradient={addColorStop:(offset,col)=>{if(typeof col!=="string"||col.startsWith("#")&&![4,5,7,9].includes(col.length))throw Error("invalid CSS "+col)}};
var mockAPIs={createPattern:()=>({}),createRadialGradient:(...args)=>{if(args.some(n=>!Number.isFinite(n))||args[2]<0||args[5]<0)throw Error("bad gradient "+args);return mockGradient},createLinearGradient:()=>mockGradient,measureText:()=>({width:40}),getImageData:()=>({data:new Uint8Array(4)}),setTransform(){},drawImage(){ermoRenderCalls++},save(){},restore(){},scale(){},translate(){},rotate(){},fillRect(){},strokeRect(){},clearRect(){},beginPath(){},closePath(){},moveTo(){},lineTo(){},quadraticCurveTo(){},bezierCurveTo(){},arc(){},ellipse(){},stroke(){},fill(){},fillText(){},strokeText(){},setLineDash(){},rect(){},clip(){}};
Object.assign(ctx,mockAPIs);
var oldCreate11=document.createElement;document.createElement=(tag)=>{const node=oldCreate11(tag);if(tag==="canvas")node.getContext=()=>({...mockAPIs,globalAlpha:1});return node};
for(const id of ARENA_MATERIALS)arenaTextures.set(id,{width:512,height:512});
for(const id of ARENA_FOLIAGE)arenaFoliage.set(id,{width:128,height:192});
for(const id of HERO_ORDER)heroSideFrames[id]={sideIdle:{width:90,height:256},sideA:{width:180,height:256},sideB:{width:180,height:256}};
profile=defaultProfile();setVisualPreference("detailed");
for(const id of Object.keys(CONTRACTS)){selected=id;setMode("menu");start();run.player.lastDir={x:1,y:0};effect("comboBlade",run.player.x,run.player.y,{r:80,angle:0,arc:1.8,direction:-1,life:.4,step:2});effect("postureBreak",run.player.x,run.player.y,{r:35,life:.5});effect("perfectDodge",run.player.x,run.player.y,{r:45,life:.6});effect("counterBlade",run.player.x,run.player.y,{r:110,angle:0,arc:2.45,life:.4});draw();finish(false,true);setMode("menu")}
profile=defaultProfile();profile.trackRare=true;selected="ruins";setMode("menu");start();run.t=9;rareTick(run);draw();run.enemies=[];for(const id of Object.keys(DUAL_HUNTS)){const e=spawn(id,{x:60,y:0});e.woundStage=2;e.woundFlash=.3;beginBossPattern(e);draw()}const victim=spawn("wolf",{x:100,y:60});damage(victim,1e5,"steel",false,50);draw();finish(false,true);
for(const w of ["spear","greatsword","mace"]){practiceWeapon=w;practiceDrill="dummy";setMode("menu");start(true);run.enemies[0].x=65;run.enemies[0].y=0;sword();draw();guardStart();draw();finish(false,true)}
`);
console.log("PASS smoke-test de renderização simulada: 7 regiões, cenários, vigias, 3 armas novas, rastros, duelistas, ferimentos e fragmentos.");

// v1.5 — normalized optional profile, actual field kit costs/uses and inventory transactions.
r('profile=normalizeProfile({version:7,marks:42,gear:starterGear(),equipped:{weapon:"g1",armor:"g2",charm:"g3"},frontier:{regions:{forest:{pressure:999,hunts:4,secrets:3},ash:{pressure:-8}},stock:{bomb:4,mutagen:2,focus:-3},tool:"bomb",mutation:"mutagen"}});selected="forest";setMode("menu")');
eq('profile.version',7);eq('profile.marks',42);eq('profile.frontier.regions.forest.pressure',100);eq('profile.frontier.regions.ash.pressure',0);eq('profile.frontier.stock.focus',0);eq('profile.frontier.tool',"bomb");eq('normalizeFrontier({tool:"__proto__"}).tool',null);
r('profile=defaultProfile();selected="forest";setMode("menu")');assert(r('frontierJournalHTML().includes("Ameaça")'));eq('fieldCraft("bomb")',true);eq('profile.bag.resin',1);eq('profile.bag.salt',2);eq('fieldCraft("bomb")',false);eq('fieldEquip("bomb")',true);eq('fieldEquip("mutagen")',false);
r('profile.bag.essence=3;profile.bag.fungus=3;fieldCraft("mutagen");fieldEquip("mutagen");start()');
eq('run.field.tool',"bomb");eq('run.field.charges',2);eq('profile.frontier.stock.bomb',0);eq('profile.frontier.mutation',null);near('run.player.elementAmp',.12);
r('run.enemies=[];var bomb15=spawn("husk",{x:80,y:0});bomb15.hp=1000;bomb15.maxhp=1000;var b15hp=bomb15.hp');
eq('fieldUse()',true);assert(r('bomb15.hp<b15hp-100'));eq('run.field.charges',1);eq('fieldUse()',false);r('fieldTick(run,3)');eq('fieldUse()',true);eq('run.field.charges',0);eq('fieldUse()',false);
r('run.field={tool:"snare",charges:2,cd:0,traps:[],used:0};run.enemies=[];var trapped15=spawn("wolf",{x:20,y:0});trapped15.hp=1000;fieldUse();fieldTick(run,.05)');eq('run.field.traps.length',0);assert(r('trapped15.hp<1000&&trapped15.slow===3'));
r('run.field={tool:"salve",charges:2,cd:0,traps:[],used:0};run.player.hp=run.player.maxhp');eq('fieldUse()',false);r('run.player.hp=10;run.endgame.potion=.55');eq('fieldUse()',true);near('run.player.hp',10+42*.55);eq('run.player.shield',3);
r('run.field={tool:"focus",charges:2,cd:0,traps:[],used:0};run.player.combat.guardEnergy=5;run.player.dashCd=3;run.player.heavyCd=4;run.player.runeCd=5;fieldUse()');eq('run.player.combat.guardEnergy',100);eq('run.player.dashCd',1);eq('run.player.heavyCd',2);eq('run.player.runeCd',3);
r('finish(false,true);profile=defaultProfile();setMode("menu");profile.gear.push({id:"g4",template:"spear",rarity:"rare",forge:2},{id:"g5",template:"plate",rarity:"epic",forge:0});profile.gearSeq=5');
eq('inventoryDispose("g1","sell")',false);eq('inventoryDispose("g4","sell",true)',false);eq('setInventoryFilter("slot:armor")',true);eq('inventoryVisible(profile.gear.find(i=>i.id==="g4"))',false);eq('setInventoryFilter("rarity:epic")',true);eq('inventoryVisible(profile.gear.find(i=>i.id==="g5"))',true);assert(r('inventoryCompare(profile.gear.find(i=>i.id==="g5")).includes("Couro de Andarilho")'));
r('var marks15=profile.marks;inventoryDispose("g4","sell")');eq('profile.gear.length',5);eq('profile.marks',r('marks15'));eq('inventoryDispose("g4","sell",true)',true);eq('profile.marks',r('marks15')+10);eq('inventoryDispose("g4","sell",true)',false);
r('var herb15=profile.bag.herb;inventoryDispose("g5","dismantle")');eq('inventoryDispose("g5","dismantle",true)',true);eq('profile.bag.herb',r('herb15')+4);eq('profile.gear.length',3);eq('normalizeProfile(JSON.parse(localStorage.getItem(profileKey))).gear.length',3);
r('setInventoryFilter("slot:all");setInventoryFilter("rarity:all");profile=defaultProfile();profile.frontier.regions.forest.pressure=65;profile.frontier.regions.ruins.pressure=31;selected="forest";start();run.t=35;run.kills=30');
eq('run.frontier.tier',2);near('regionSpawnPace(run)',1.08);assert(r('MIGRANTS.forest.includes(migratedEnemy(run,0))'));eq('migratedEnemy(run,.9)',null);
r('finish(false,true)');eq('profile.frontier.regions.forest.pressure',71);eq('profile.frontier.regions.ruins.pressure',27);eq('profile.frontier.regions.forest.hunts',1);
r('start();finish(false,true)');eq('profile.frontier.regions.forest.pressure',71);r('selected="crypt";start()');eq('run.frontier.enabled',false);eq('migratedEnemy(run,0)',null);r('finish(false,true);setMode("menu");start(true)');eq('run.frontier.enabled',false);eq('run.field.charges',0);r('finish(false,true)');
console.log("PASS v1.5: migração v7 e pressão persistente, migração de espécies, alquimia de campo, cura sob maldição, fôlego, estoque, equipamentos, comparação, filtros e venda/desmontagem confirmadas.");

// 50 layouts across all surface regions: valid portals, solid rock ring, guarded room, return,
// NPC trades, all optional encounters explicitly tested with real damage/reward settlement.
r('profile=defaultProfile();setMode("menu");var layouts15=0;for(const id of FRONTIER_REGIONS){selected=id;for(let seed=1;seed<=10;seed++){start();run.worldSeed=seed*313;makeExpedition(run);initFrontier(run);run.t=6.2;placeFrontier(run);const c=run.frontier.cave;if(!c)throw Error("missing grotto "+id+" "+seed);if(c.exit.sealed!==true||c.chamber.sealed!==true||!isClear(run.expedition,c.exit.x,c.exit.y,13)||!isClear(run.expedition,c.chamber.x,c.chamber.y,13))throw Error("bad portal");if(!run.expedition.sites.some(s=>s.type==="seMerchant"))throw Error("missing trader");for(let i=0;i<15;i++){const a=i*6.283/15;if(isClear(run.expedition,c.x+Math.cos(a)*126,c.y+Math.sin(a)*126,13))throw Error("open cave ring")}layouts15++}}');eq('layouts15',50);
r('profile=defaultProfile();profile.frontier.regions.forest.pressure=70;selected="forest";setMode("menu");start();run.t=10;run.enemies=[];placeFrontier(run);var c15=run.frontier.cave;run.player.x=c15.entry.x;run.player.y=c15.entry.y');
eq('useSite()',true);eq('run.frontier.inside',true);eq('c15.exit.sealed',false);assert(r('inCave(run,run.player)&&!dungeonLOS(run.expedition,run.player,c15.entry)'));
r('run.player.x=c15.chamber.x;run.player.y=c15.chamber.y');eq('useSite()',true);eq('run.frontier.active.guards.length',2);r('var loot15=run.gearLoot.length;for(const g of run.frontier.active.guards)damage(g,1e6,"arcane");frontierTick(run,.05)');eq('run.frontier.active',null);eq('run.gearLoot.length',r('loot15')+1);eq('secretUse(c15.chamber)',false);
r('draw();run.player.x=c15.exit.x;run.player.y=c15.exit.y');eq('useSite()',true);eq('run.frontier.inside',false);near('dist(run.player,c15.entry)',0);
r('var trader15=run.frontier.merchant.site;run.player.x=trader15.x;run.player.y=trader15.y;run.loot.herb=0');eq('useSite()',false);r('run.loot.herb=2;var pots15=run.player.potions');eq('useSite()',true);eq('run.loot.herb',0);eq('run.player.potions',r('pots15')+1);eq('useSite()',false);
for(const type of ["seCache","seRuin","seSurvivor","seRival","seMigration"]){
 r('var site15=run.expedition.sites.find(s=>s.type==="'+type+'");if(!site15)throw Error("site missing");run.player.x=site15.x;run.player.y=site15.y;run.enemies=[];var before15=run.expedition.marks');
 eq('useSite()',true);if(type!=="seCache"){assert(r('run.frontier.active.guards.length>=3'));eq('activeWorldChallenge(run)',true);r('for(const g of run.frontier.active.guards)damage(g,1e6,"arcane");frontierTick(run,.05)');eq('run.frontier.active',null)}
 assert(r('run.expedition.marks>before15'));eq('secretUse(site15)',false);
}
eq('run.frontier.migrationWon',true);r('run.t=35;run.kills=30;finish(false,true)');eq('profile.frontier.regions.forest.migrations',1);eq('profile.frontier.regions.forest.pressure',56);assert(r('profile.frontier.regions.forest.secrets>=8'));
r('profile=defaultProfile();selected="forest";setMode("menu");start();run.t=12;placeFrontier(run);run.enemies=[];var fail15=run.expedition.sites.find(s=>s.type==="seRuin");run.player.x=fail15.x;run.player.y=fail15.y;secretUse(fail15);var beforeFail15=run.expedition.marks;run.t+=34;frontierTick(run,.05)');eq('run.frontier.active',null);eq('run.expedition.marks',r('beforeFail15'));
console.log("PASS v1.5: 50 mapas de grutas, anel de colisão, ida/volta, câmara guardada, troca, esconderijo, ruína, sobrevivente, rival, migração, expiração e loot único.");

// Predator/prey, flee/ambush/flank, viewport culling and automatic detail reduction.
// Open centre of map so tests are independent of prop placement.
r('profile=defaultProfile();selected="forest";setMode("menu");start();run.t=15;run.player.x=-155;run.player.y=0;run.enemies=[];var predator15=spawn("wolf",{x:35,y:0});var prey15=spawn("husk",{x:63,y:0});predator15.attackCd=0;prey15.hp=2;var countKill15=run.kills;var hunt15=ecoDirective(run,predator15,makeGrid(),190,.05)');
eq('hunt15.state',"hunt");eq('prey15.dead',true);eq('run.kills',r('countKill15'));eq('run.frontier.predations',1);
r('var flee15=spawn("wolf",{x:-70,y:0});flee15.hp=flee15.maxhp*.12;var retreat15=ecoDirective(run,flee15,makeGrid(),85,.05)');eq('retreat15.state',"flee");assert(r('retreat15.x>0&&retreat15.block'));
r('var amb15=spawn("wolf",{x:15,y:0});amb15.id=300;var ambush15=ecoDirective(run,amb15,makeGrid(),170,.05)');eq('ambush15.state',"ambush");eq('ambush15.block',true);
r('run.t+=1;var flank15=ecoDirective(run,amb15,makeGrid(),170,.05)');eq('flank15.state',"flank");eq('flank15.block',false);
r('setVisualPreference("auto");for(let i=0;i<180;i++)trackFrameCost(45)');eq('adaptiveLight',true);eq('visualDetail()',false);r('for(let i=0;i<350;i++)trackFrameCost(14)');eq('adaptiveLight',false);eq('inView({x:100000,y:0},{x:0,y:0})',false);
r('run.player.lastDir={x:1,y:0};for(const template of ["leather","plate","mantle","cloak"]){run.player.gearLook.armor={template,rarity:"rare"};draw()}run.field={tool:"snare",charges:1,cd:0,traps:[],used:0};fieldUse();draw();finish(false,true)');
console.log("PASS v1.5: predação real sem recompensa ao jogador, fuga, emboscada, flanco, redução automática de detalhe, culling e renderização das quatro armaduras/armadilha.");

// v1.5.1: compact map opens a paused ledger, copies current objectives and
// does not modify persistent progress. Desktop still toggles a live minimap.
r('selected="forest";profile=defaultProfile();start();let beforeMobile=JSON.stringify(profile);let mobileClock=run.t;globalThis.oldMedia=matchMedia;globalThis.matchMedia=()=>({matches:true})');
eq("compactViewport()",true);
r('toggleMap()');eq("mode","paused");eq('$("expeditionLedger").open',true);
eq('run.t',r('mobileClock'));r("update(5)");eq("run.t",r("mobileClock"));
assert(nodes.get("ledgerFacts").childNodes.length>=5);
assert(nodes.get("ledgerMapLegend").textContent.includes("locais"));
eq("JSON.stringify(profile)",r("beforeMobile"));r('$("resumeBtn").onclick()');eq("mode","playing");eq('$("expeditionLedger").open',false);
r('globalThis.matchMedia=oldMedia;toggleMap()');eq("mode","playing");eq("run.expedition.mapOpen",true);
r('toggleMap()');eq("run.expedition.mapOpen",false);
r('profile.trackRare=true;start();updateHud()');assert(nodes.get("compactAlert").textContent.includes("RASTRO"));
console.log("PASS v1.5.1: mapa compacto pausa/retoma sem progresso alterado; caderno atualizado; minimapa desktop preservado; alerta de rastreamento.");
r('setMode("menu");setCompactPrep(true)');eq('$("menu").dataset.prepOpen',"true");
r('navigateJournal("alchemy")');eq('$("menu").dataset.prepOpen',"false");eq("menuTab","alchemy");
console.log("PASS v1.5.1: preparação recolhível, navegação mantém a área do caderno.");
r('globalThis.oldGetEl=document.getElementById;document.getElementById=id=>["campPrepToggle","mobileMapBtn","expeditionLedger","ledgerFacts","ledgerMap","compactAlert"].includes(id)?null:oldGetEl(id);setMode("menu");navigateJournal("contracts");start();setMode("paused");setMode("playing");toggleMap();document.getElementById=oldGetEl');
eq("mode","playing");eq("run.expedition.mapOpen",true);
console.log("PASS v1.5.1: scripts novos toleram HTML anterior em cache sem controles novos.");

// v1.5.2: mobile preferences are validated and persist locally, never in profile.
r('profile=defaultProfile();setMode("menu");var prefProfile152=JSON.stringify(profile);var save152=localStorage.getItem(profileKey)');
eq('normalizeMobilePreferences({hud:"full",hand:"right",size:"large",opacity:"invalid"}).hud',"full");
eq('normalizeMobilePreferences({hud:"full",hand:"right",size:"large",opacity:"invalid"}).opacity',"normal");
eq('normalizeMobilePreferences(null).hand',"left");
eq('setMobilePreference("hud","full")',true);
eq('setMobilePreference("hand","right")',true);
eq('setMobilePreference("size","large")',true);
eq('setMobilePreference("opacity","soft")',true);
eq('setMobilePreference("opacity","unknown")',false);
eq('setMobilePreference("__proto__","full")',false);
eq('JSON.parse(localStorage.getItem(MOBILE_PREFS_KEY)).hand',"right");
eq('$("game").dataset.mobileSize',"large");
eq('JSON.stringify(profile)',r('prefProfile152'));eq('localStorage.getItem(profileKey)',r('save152'));
r('mobilePreferences={...MOBILE_DEFAULTS};initMobilePreferences()');eq("mobilePreferences.hand","right");
r('$("mobileReset").onclick()');eq("mobilePreferences.hud","essential");eq("mobilePreferences.hand","left");
eq('cycleMobilePreference("mobileSize")',true);eq('mobilePreferences.size',"large");
r('$("mobileReset").onclick()');
// Real upgrade callbacks: browsing does not spend the level; only confirmation
// applies the selected upgrade; keyboard/controller continue to work normally.
r('selected="forest";start();setInputPreference("touch");setInput("touch");globalThis.matchMedia=()=>({matches:true});run.pending=1;chooseUpgrade();var upgradeSnapshot152=JSON.stringify(run.up)');
eq('mobileChoiceEnabled()',true);eq('$("game").dataset.mobileChoice',"true");eq('$("mobileChoiceNav").childNodes.length',3);
r('$("mobileChoiceNav").childNodes[1].onclick()');eq('mobileChoiceIndex',1);eq('run.pending',1);eq('JSON.stringify(run.up)',r('upgradeSnapshot152'));
r('var selected152=$("choiceCards").childNodes[1].dataset.upgrade;var rank152=run.up[selected152]||0;setInput("gamepad")');
eq('mobileChoiceEnabled()',false);eq('$("game").dataset.mobileChoice',"false");
r('setInput("touch");$("mobileChoiceConfirm").onclick()');eq('run.up[selected152]',r('rank152')+1);eq('run.pending',0);eq('mode',"playing");
r('$("mobileChoiceConfirm").onclick()');eq('run.up[selected152]',r('rank152')+1);
r('run.pending=1;chooseUpgrade();globalThis.matchMedia=oldMedia;syncMobilePresentation()');eq('mobileChoiceEnabled()',false);eq('$("game").dataset.mobileChoice',"false");r('$("choiceCards").childNodes[0].onclick()');eq('mode',"playing");
r('setInputPreference("auto");globalThis.matchMedia=oldMedia;globalThis.oldGet152=document.getElementById;document.getElementById=id=>["mobilePreferences","mobileChoice","mobileChoiceNav","mobileChoiceScroll","mobileChoicePreview","mobileChoiceConfirm","mobileHud","mobileHand","mobileSize","mobileOpacity","mobileReset"].includes(id)?null:oldGet152(id);initMobilePreferences();run.pending=1;chooseUpgrade();$("choiceCards").childNodes[0].onclick();document.getElementById=oldGet152');
eq('mode',"playing");
console.log("PASS v1.5.2: preferências locais validadas e restauráveis; prévia de melhorias sem consumo; confirmação aplica uma única vez; gamepad, rotação, teclado e HTML antigo preservados.");

// v1.6 — optional renewable expedition orders, persisted with old saves.
r('profile=defaultProfile();selected="forest";setMode("menu");navigateJournal("oaths")');
assert(nodes.get("journalBody").innerHTML.includes("Juramento da Trilha"));
eq('normalizeOaths({active:"__proto__",done:{scout:3.9,hunt:-3,duel:Infinity}}).active',null);
eq('normalizeOaths({active:"scout",done:{scout:3.9}}).done.scout',3);
eq('normalizeProfile({version:7}).oaths.active',null);
eq('selectOath("invalid")',false);
eq('selectOath("scout")',true);
eq('profile.selected',"forest");eq('profile.oaths.active',"scout");
eq('selectOath("hunt")',false);eq('JSON.parse(localStorage.getItem(profileKey)).oaths.active',"scout");
r('start(true)');eq('run.oath',null);r('finish(false,true)');eq('profile.oaths.active',"scout");
r('selected="ruins";start()');eq('run.oath',null);r('finish(false,true);setMode("menu");selectOath("scout");changeMode("endless","forest");start()');eq('run.oath',null);
r('finish(false,true);setMode("menu");selectOath("scout");start()');
eq('run.oath.offer.id',"scout");assert(r('oathHUD(run).includes("0/3 locais")'));
r('run.expedition.opened=2;run.kills=18;finish(false,true)');
eq('profile.oaths.done.scout',0);eq('profile.oaths.active',"scout");
assert(nodes.get("resultQuest").innerHTML.includes("pendente"));
r('setMode("menu");start();run.expedition.opened=3;run.kills=18;var gear16=profile.gear.length,herbs16=profile.bag.herb');
assert(r('oathHUD(run).includes("pronto")'));
r('finish(false,true)');eq('profile.oaths.done.scout',1);eq('profile.oaths.active',null);
eq('profile.gear.length',r('gear16')+1);eq('profile.bag.herb',r('herbs16')+3);
eq('profile.gear.at(-1).rarity',"rare");eq('oathStanding(profile.oaths).rep',2);
assert(nodes.get("resultQuest").innerHTML.includes("Juramento cumprido"));
r('var marks16=profile.marks;finish(false,true)');eq('profile.marks',r('marks16'));eq('settleOath(run).marks',0);
eq('normalizeProfile(JSON.parse(localStorage.getItem(profileKey))).oaths.done.scout',1);
eq('oathOffer("scout").region',"ruins");
r('setMode("menu");selectOath("scout");releaseOath()');eq('oathOffer("scout").region',"ruins");eq('profile.oaths.active',null);
r('profile.oaths.done.hunt=6');eq('oathOffer("hunt").tier',3);eq('oathOffer("hunt").rarity',"epic");eq('oathOffer("hunt").tasks[0].n',49);
eq('selectOath("hunt")',true);r('start();run.kills=49;run.killed.elite=1;finish(false,true)');eq('profile.oaths.done.hunt',7);
r('setMode("menu");selectOath("duel");start();run.combatStats.perfects=1;run.combatStats.parries=1;run.combatStats.breaks=2;run.kills=12;finish(false,true)');eq('profile.oaths.done.duel',1);
console.log("PASS v1.6: juramentos renováveis, metas únicas por expedição, exclusão de treino/endgame, recompensa real, dificuldade, reputação, cancelamento e persistência.");

// Powers: actual damage, bounded links/wards, normal phase and LOS handling.
r('profile=defaultProfile();selected="forest";start();run.enemies=[];run.player.x=0;run.player.y=0;run.up={chain:1};var oathEnemies=Array.from({length:5},(_,i)=>{let e=spawn("husk",{x:30+i*28,y:0});e.x=30+i*28;e.y=0;e.hp=e.maxhp=10000;return e});oathPowerTick(run,.05)');
eq('oathEnemies.filter(e=>e.hp<10000).length',2);
eq('run.effects.filter(e=>e.kind==="oathChain").length',2);
r('run.up.chain=3;run.up.rune=2;var crown16=EVOLUTIONS.find(e=>e.id==="stormcrown")');eq('eligibleUpgrade(crown16)',true);
r('run.up.stormcrown=1;run.oathPowers.chainCd=0;for(const e of oathEnemies)e.hp=10000;oathPowerTick(run,.05)');
eq('oathEnemies.filter(e=>e.hp<10000).length',5);assert(r('oathEnemies.every(e=>e.stun>=.28)'));
r('run.up={stake:3,ward:2};run.enemies=oathEnemies;for(const e of oathEnemies)e.hp=10000;oathPowerTick(run,.05)');
eq('run.oathPowers.stakes.length',1);assert(r('oathEnemies[0].hp<10000'));
r('var stakeHP16=oathEnemies[0].hp;oathPowerTick(run,1)');assert(r('oathEnemies[0].hp<stakeHP16'));
eq('eligibleUpgrade(EVOLUTIONS.find(e=>e.id==="thornfort"))',true);
r('run.up.thornfort=1;for(let i=0;i<5;i++){run.oathPowers.stakeCd=0;oathPowerTick(run,.05)}');
eq('run.oathPowers.stakes.length',3);assert(r('run.oathPowers.stakes.every(a=>a.rad===95)'));
r('run.enemies=[];oathPowerTick(run,5.1)');eq('run.oathPowers.stakes.length',0);
r('run.enemies=oathEnemies;run.up={};run.combatStats.perfects+=1;oathPowerTick(run,.05);run.up={vow:3,heavy:2};for(const e of oathEnemies)e.hp=10000;oathPowerTick(run,.05)');
eq('oathEnemies[0].hp',10000);
r('run.combatStats.parries+=1;oathPowerTick(run,.05)');assert(r('oathEnemies[0].hp<10000'));
eq('eligibleUpgrade(EVOLUTIONS.find(e=>e.id==="revenge"))',true);
r('run.up.revenge=1;run.oathPowers.vowCd=0;var vowHP16=oathEnemies[0].hp;run.combatStats.counters+=1;oathPowerTick(run,.05)');assert(r('oathEnemies[0].hp<vowHP16'));eq('run.player.shield',1);
r('var fxCtx16=new Proxy({}, {get:(o,k)=>o[k]||(()=>{}),set:(o,k,v)=>(o[k]=v,true)});for(const e of run.effects.filter(e=>e.kind.startsWith("oath")))if(!drawOathFX(fxCtx16,e))throw Error(e.kind)');
console.log("PASS v1.6: corrente sem alvos repetidos, evoluções, pulsos e limite de estacas, reação sem retroatividade, escudo, efeitos gráficos.");
// Keep locked boss transitions and the line-of-sight checks in the damage path.
r('run.enemies=[];run.up={chain:4,stormcrown:1};var oathBoss16=spawn(run.contract.boss,{x:120,y:0});oathBoss16.x=120;oathBoss16.y=0;oathBoss16.transition=.5;var oathBossHP16=oathBoss16.hp;run.oathPowers.chainCd=0;oathPowerTick(run,.05)');
eq('oathBoss16.hp',r('oathBossHP16'));
r('oathBoss16.transition=0;run.oathPowers.chainCd=0;oathPowerTick(run,.05)');assert(r('oathBoss16.hp<oathBossHP16'));
r('run.enemies=[];var oathWall16=spawn("husk",{x:150,y:0});oathWall16.x=150;oathWall16.y=0;oathWall16.hp=10000;var oathMap16=run.expedition;run.expedition={dungeon:true,floor:new Set()};run.oathPowers.chainCd=0;oathPowerTick(run,.05);run.expedition=oathMap16');eq('oathWall16.hp',10000);
console.log("PASS v1.6: poderes respeitam transições invulneráveis e paredes.");

// v1.7 — isolated campaign state, migration, faction conflicts, repair.
r('profile=defaultProfile();selected="forest";setMode("menu");navigateJournal("war")');
eq('profile.war.enabled',false);eq('profile.war.turn',0);eq('profile.war.threat',18);
eq('Object.keys(profile.war.regions).length',5);assert(nodes.get("journalBody").innerHTML.includes("Torre da Geada"));
eq('normalizeProfile({version:7}).war.enabled',false);
eq('normalizeWar({turn:-7,threat:600,regions:{forest:{owner:"<img>",claimed:true,post:9,rival:"<script>"}}}).regions.forest.owner',"ash");
eq('normalizeWar({regions:{forest:{owner:"watch",claimed:true,post:9}}}).regions.forest.post',2);
eq('normalizeWar({regions:{forest:{owner:"watch",claimed:true}}}).regions.forest.conquests',1);
eq('warPlan("defense")',null);eq('warPlan("siege","crypt")',null);eq('warRepair("forest")',false);
r('start();run.t=40;run.kills=18;finish(false,true)');eq('profile.war.turn',0);
r('setMode("menu");warEnable();start();run.t=1;finish(false,true)');eq('profile.war.turn',0);
r('setMode("menu");start(true);finish(false,true)');eq('profile.war.turn',0);
r('profile.endgame.mode="endless";start();run.t=50;finish(false,true)');eq('profile.war.turn',0);
r('profile.endgame.mode="contract";for(let i=0;i<3;i++){start();run.t=35;run.kills=15;finish(false,true)}');
eq('profile.war.turn',3);assert(r('profile.war.threat>=60'));assert(r('!!warPlan("defense")'));eq('profile.war.regions.forest.contest',20);
r('profile.war.turn=0;profile.war.regions.forest.contest=59;var oldOwner17=profile.war.regions.forest.owner;start();run.t=31;finish(false,true)');
assert(r('profile.war.regions.forest.owner!==oldOwner17'));eq('profile.war.last.type',"shift");
// Captured posts can be lost to pressure, but the paid upgrades remain.
r('profile.war.regions.forest={...profile.war.regions.forest,owner:"watch",rival:"iron",claimed:true,post:2,contest:75,conquests:1};profile.war.turn=0;start();run.t=30;finish(false,true)');
eq('profile.war.regions.forest.claimed',false);eq('profile.war.regions.forest.owner',"iron");eq('profile.war.regions.forest.post',2);eq('profile.war.last.type',"lost");
console.log("PASS v1.7: campanha opcional, normalização, turnos significativos, rivalidades, tomada/perda territorial, reparos preservados.");

// Gameplay: both capture circles must be occupied, boss is spawned only after
// both stages, three real boss phases, no old campaign or contract credits.
r('profile=defaultProfile();selected="forest";setMode("menu");swearFaction("veil");profile.oaths.active="scout";var prevOath17=JSON.stringify(profile.oaths);var prevCampaign17=JSON.stringify(profile.campaign);var prevEndgame17=JSON.stringify(profile.endgame);var normalWin17=profile.wins');
eq('warLaunch("siege","mire")',true);eq('mode',"playing");eq('run.endgame.kind',"war");eq('run.contractId',"mire");eq('run.oath',null);eq('run.warMission.boss',"thornmatron");eq('run.expedition.sites.length',2);eq('run.warMission.stage',0);eq('isClear(run.expedition,-235,0,13)',true);eq('isClear(run.expedition,235,0,13)',true);
r('run.t=.6;warTick(run,.1)');assert(r('run.enemies.length>0'));eq('run.warMission.charge',0);
r('run.player.x=-235;run.player.y=0;warTick(run,4)');eq('run.warMission.charge',4);
r('run.player.x=0;warTick(run,2)');eq('run.warMission.charge',3);
r('run.player.x=-235;warTick(run,5)');eq('run.warMission.stage',1);eq('run.expedition.sites[0].done',true);eq('run.bossSpawned',false);
r('run.player.x=235;warTick(run,8)');eq('run.warMission.stage',2);eq('run.bossSpawned',true);
eq('run.warMission.bossUnit.type',"thornmatron");
r('var warBoss17=run.warMission.bossUnit;beginBossPattern(warBoss17)');
assert(r('run.bossHazards.some(h=>h.kind==="pool"&&h.element==="venom")'));
r('damage(warBoss17,1e6,"fire")');eq('warBoss17.stage',2);assert(r('warBoss17.hp>0'));eq('damage(warBoss17,10000,"fire")',0);
r('warBoss17.transition=0;damage(warBoss17,1e6,"fire")');eq('warBoss17.stage',3);
r('warBoss17.transition=0;damage(warBoss17,1e6,"fire")');eq('run.warMission.success',true);eq('run.winPending',true);
r('update(.01)');eq('mode',"result");eq('profile.war.regions.mire.claimed',true);eq('profile.war.regions.mire.owner',"veil");eq('profile.war.regions.mire.corruption',0);eq('profile.war.regions.mire.conquests',1);eq('profile.war.sieges',1);eq('profile.war.bosses.thornmatron',1);eq('profile.bestiary.thornmatron',1);eq('profile.gear.at(-1).rarity',"legendary");eq('profile.settlement.rep.veil',6);
eq('profile.wins',r('normalWin17'));eq('JSON.stringify(profile.oaths)',r('prevOath17'));eq('JSON.stringify(profile.campaign)',r('prevCampaign17'));eq('JSON.stringify(profile.endgame)',r('prevEndgame17'));
assert(nodes.get("resultWorld").innerHTML.includes("conquistado"));eq('profile.war.turn',1);
r('var warMarks17=profile.marks;finish(true)');eq('profile.marks',r('warMarks17'));eq('profile.war.sieges',1);
r('$("retryBtn").onclick()');eq('mode',"menu");eq('menuTab',"war");eq('warCanSiege("mire")',false);
r('profile.marks=100;profile.bag.fungus=20');eq('warRepair("mire")',true);eq('profile.war.regions.mire.post',1);eq('profile.marks',80);eq('profile.bag.fungus',17);
eq('warRepair("mire")',true);eq('profile.war.regions.mire.post',2);eq('warRepair("mire")',false);
r('selected="mire";start()');eq('run.player.potions',3);var mireHP17=r('run.player.maxhp'),mireRune17=r('run.player.runePower');r('selected="forest";start()');eq('run.player.potions',2);eq('run.player.maxhp',mireHP17-12);eq('run.player.runePower',mireRune17-8);
eq('normalizeProfile(JSON.parse(localStorage.getItem(profileKey))).war.regions.mire.post',2);
console.log("PASS v1.7: duas posições, chefe real com três fases, recompensa e reputação únicas, isolamento das missões/juramentos, reconstrução e bônus locais.");

// Corrupted-only commanders, distinct hazards and render pass.
r('profile=defaultProfile();setMode("menu");var warPatterns17=[];for(const id of ["forest","ruins","mire","frost","ash"]){let q=warPlan("siege",id);warPatterns17.push(q.boss)}');
assert.deepEqual(Array.from(r('warPatterns17')),["gatecaptain","gatecaptain","thornmatron","veilwarden","cinderknell"]);
r('profile.war.regions.forest.corruption=60');eq('warPlan("siege","forest").boss',"thornmatron");
r('warLaunch("siege","frost");var warFakeCtx17=new Proxy({}, {get:(o,k)=>o[k]||(k==="createRadialGradient"?()=>({addColorStop(){}}):()=>{}),set:(o,k,v)=>(o[k]=v,true)});for(const id of Object.keys(WAR_BOSSES)){let e=spawn(id,{x:100,y:0});e.stage=3;run.bossHazards=[];warPattern(e,3,1);if(!run.bossHazards.length)throw Error(id);drawWarMonster(warFakeCtx17,e,0,0);drawWarMonster(warFakeCtx17,e,0,0,true)}drawWarArena(warFakeCtx17,run)');
r('finish(false,true)');eq('profile.war.sieges',0);eq('profile.war.regions.frost.claimed',false);
// Timeout cannot grant capture. No standard bosses or old side events spawn.
r('setMode("menu");warLaunch("siege","forest");run.t=run.contract.time;update(.01)');eq('mode',"result");eq('profile.war.sieges',0);eq('profile.war.losses',1);eq('profile.war.regions.forest.claimed',false);
console.log("PASS v1.7: comandantes exclusivos, fraquezas e padrões, desenho de arena e criaturas, retirada/tempo limite sem conquista.");

// Village assault: the invaders move toward the wall, deal actual structure
// damage, all three waves must be repelled; failure affects ordinary supplies.
r('profile=defaultProfile();profile.war.enabled=true;profile.war.threat=75;profile.settlement.buildings.walls=2;setMode("menu")');eq('warLaunch("defense")',true);
eq('run.warMission.maxIntegrity',130);eq('run.warMission.wave',0);
r('run.t=1.1;warTick(run,.1)');eq('run.warMission.wave',1);eq('run.warMission.waveUnits.length',4);
r('var invader17=run.warMission.waveUnits[0];invader17.x=220;invader17.y=0;run.player.x=-230;run.player.y=100;warEnemyDirective(run,invader17,.1,70)');assert(r('invader17.x<220'));
r('invader17.x=35;invader17.y=0;invader17.stun=0;var wall17=run.warMission.integrity;warTick(run,1)');assert(r('run.warMission.integrity<wall17'));
r('run.warMission.integrity=0;warTick(run,.01);update(.01)');eq('mode',"result");eq('profile.war.supplyBroken',true);eq('profile.war.defenses',0);eq('profile.war.losses',1);
r('selected="forest";start()');eq('run.player.potions',1);r('finish(false,true);setMode("menu");warLaunch("defense")');
r('run.t=1.1;warTick(run,.1);run.player.x=0;run.player.y=0;for(let n=1;n<=3;n++){if(run.warMission.wave!==n)throw Error("wave "+n);for(const e of run.warMission.waveUnits)damage(e,1e6,"fire");warTick(run,.05);if(n<3){run.t=run.warMission.nextWave+.01;warTick(run,.05)}}');
eq('run.warMission.success',true);r('update(.01)');eq('profile.war.defenses',1);eq('profile.war.supplyBroken',false);assert(r('profile.war.threat<60'));
eq('profile.gear.at(-1).rarity',"epic");assert(nodes.get("resultWorld").innerHTML.includes("defendida"));
r('selected="forest";start()');eq('run.player.potions',2);
console.log("PASS v1.7: invasão, IA da muralha e perda de integridade, três ondas, derrota com suprimentos afetados e defesa restaura o Freixo.");
// Full frame-loop smoke test with actual inputs/motion, AI, capture, boss spawn,
// upgrades and painting on the pre-existing simulated Canvas context.
r('profile=defaultProfile();selected="forest";setMode("menu");setInputPreference("keyboard");warLaunch("siege","forest");run.player.hp=run.player.maxhp=10000;for(let i=0;i<1500&&mode!=="result";i++){if(mode==="choice")$("choiceCards").childNodes[0].onclick();if(mode!=="playing")break;keys.clear();const m=run.warMission,target=m.stage===0?-235:m.stage===1?235:0;if(Math.abs(run.player.x-target)>25)keys.add(run.player.x>target?"a":"d");if(Math.abs(run.player.y)>20)keys.add(run.player.y>0?"w":"s");if(i%90===0)castRune();if(i%55===0)heavy();update(.05);if(i%120===0)draw()}keys.clear()');
assert(r('run.warMission.stage===2&&run.warMission.bossUnit?.type==="gatecaptain"'));
assert(r('Number.isFinite(run.player.hp)&&run.enemies.length<=25'));
eq('run.settlement.activeEvent',null);eq('run.rare',null);eq('run.frontier.enabled',false);
console.log("PASS v1.7: ciclo real de atualização com movimento, IA, melhorias, objetivos e renderização da arena.");

// v1.8 — constrained economy, backwards compatible profile, no offline refresh.
r('profile=defaultProfile();setMode("menu");navigateJournal("trade")');
assert(nodes.get("journalBody").innerHTML.includes("Caminho do Freixo"));
assert(nodes.get("journalBody").innerHTML.includes("Mercado do Freixo"));
eq('groupForTab("trade")',"settlement");
eq('normalizeProfile({version:7}).trade.deliveries',0);
r('var tradeBad18=normalizeTrade({deliveries:-1,failures:Infinity,marketTurn:0,bought:{herb:99},sold:{herb:-4},routes:{forest:{delivered:3.9,next:100}}},defaultWar())');
eq('tradeBad18.deliveries',0);eq('tradeBad18.failures',0);eq('tradeBad18.bought.herb',12);eq('tradeBad18.sold.herb',0);eq('tradeBad18.routes.forest.delivered',3);eq('tradeBad18.routes.forest.next',2);
eq('tradeExchange("herb","buy")',false);eq('tradeExchange("__proto__","sell")',false);
r('profile.marks=100;profile.bag.herb=12;var herbCost18=tradeStock("herb").buy;var herbSell18=tradeStock("herb").sell');
assert(r('herbCost18>herbSell18'));
eq('tradeExchange("herb","buy")',true);eq('profile.bag.herb',13);eq('profile.marks',r('100-herbCost18'));
eq('tradeExchange("herb","buy")',true);eq('tradeExchange("herb","buy")',true);eq('tradeStock("herb").left',0);eq('tradeExchange("herb","buy")',false);
r('for(let i=0;i<4;i++)if(!tradeExchange("herb","sell"))throw Error("sell "+i)');
eq('tradeExchange("herb","sell")',false);eq('tradeStock("herb").demand',0);
eq('normalizeProfile(JSON.parse(localStorage.getItem(profileKey))).trade.bought.herb',3);
r('profile=normalizeProfile(JSON.parse(localStorage.getItem(profileKey)))');eq('tradeStock("herb").left',0);
r('profile.war.turn++');eq('tradeStock("herb").left',3);eq('tradeStock("herb").demand',4);
r('profile.war.enabled=true;profile.war.regions.forest.corruption=65;profile.war.supplyBroken=true');eq('tradeStock("herb").buy',8);
r('profile.war.regions.forest={...profile.war.regions.forest,claimed:true,owner:"watch",post:2}');
eq('tradeStock("herb").buy',5);eq('tradeStock("herb").left',6);
r('profile.war.regions.forest.claimed=false');eq('tradeStock("herb").buy',8);
assert(r('Object.keys(TRADE_GOODS).every(k=>tradeStock(k).buy>tradeStock(k).sell)'));
console.log("PASS v1.8: mercado com compra/venda real, limites persistentes, estoque por turno, escassez, desconto de posto e migração.");

// Routes are gated by ownership except the relief route. Integration with
// real war/game result, ambush damage, completion and cooldown.
r('profile=defaultProfile();setMode("menu");navigateJournal("trade")');
eq('tradePlan("mire")',null);assert(r('!!tradePlan("forest")'));
eq('warLaunch("escort","mire")',false);
r('profile.war.regions.mire.claimed=true;profile.war.regions.mire.owner="watch";profile.war.regions.mire.post=2');
eq('tradePlan("mire").post',2);r('profile.war.regions.mire.claimed=false');eq('tradePlan("mire")',null);
eq('warLaunch("escort","forest")',true);
eq('run.endgame.kind',"war");eq('run.warMission.kind',"escort");eq('run.contract.time',180);eq('run.expedition.sites.length',2);
eq('profile.war.enabled',true);eq('run.warMission.cart.x',-410);eq('run.warMission.maxIntegrity',110);
r('run.player.x=0;run.player.y=0;warTick(run,1)');eq('run.warMission.cart.x',-410);
r('run.player.x=-410;warTick(run,1)');eq('run.warMission.cart.x',-381);
r('run.player.x=-155;run.warMission.cart.x=-156;warTick(run,.1)');
eq('run.warMission.waiting',true);eq('run.warMission.wave',1);assert(r('run.warMission.waveUnits.length>=4'));
r('var raider18=run.warMission.waveUnits[0];raider18.x=50;raider18.y=0;run.player.x=-400;run.player.y=130;tradeEnemyDirective(run,raider18,.05,70)');assert(r('raider18.x<50'));
r('raider18.x=-155;raider18.y=0;var integrity18=run.warMission.integrity;warTick(run,1)');
assert(r('run.warMission.integrity<integrity18'));eq('run.warMission.cart.x',-155);
r('run.player.x=-155;for(const e of run.warMission.waveUnits)damage(e,1e6,"fire");warTick(run,.01)');
eq('run.warMission.waiting',false);
r('run.warMission.cart.x=154;run.player.x=155;warTick(run,.1)');
eq('run.warMission.wave',2);eq('run.warMission.waiting',true);
r('for(const e of run.warMission.waveUnits)damage(e,1e6,"fire");warTick(run,.01);run.warMission.cart.x=409;run.player.x=410;warTick(run,.1)');
eq('run.warMission.success',true);eq('run.winPending',true);
r('var herb18=profile.bag.herb;update(.01)');eq('mode',"result");eq('profile.trade.deliveries',1);eq('profile.trade.routes.forest.delivered',1);eq('profile.war.turn',1);eq('profile.war.regions.forest.corruption',20);assert(r('profile.bag.herb>=herb18+5'));eq('profile.wins',0);eq('profile.war.sieges',0);assert(nodes.get("resultTitle").textContent.includes("Caravana entregue"));
r('var marks18=profile.marks;finish(true)');eq('profile.marks',r('marks18'));eq('profile.trade.deliveries',1);
r('$("retryBtn").onclick()');eq('menuTab',"trade");eq('tradePlan("forest")',null);eq('profile.trade.routes.forest.next',2);
eq('normalizeProfile(JSON.parse(localStorage.getItem(profileKey))).trade.routes.forest.next',2);
r('selected="forest";start();run.t=26;finish(false,true);setMode("menu")');assert(r('!!tradePlan("forest")'));
r('warLaunch("escort","forest");finish(false,true)');eq('profile.trade.failures',0);eq('profile.war.turn',2);
r('setMode("menu");warLaunch("escort","forest");run.warMission.integrity=0;update(.01)');eq('mode',"result");eq('profile.trade.failures',1);eq('profile.trade.deliveries',1);eq('profile.war.turn',3);eq('tradePlan("forest")',null);
console.log("PASS v1.8: escolta real, avanço por proximidade, duas ondas, IA e dano à carroça, recompensa única, derrota, espera, domínio e resultado separado.");

// Exercise actual frame, movement, waves, damage, level choices and renderer.
r('profile=defaultProfile();setMode("menu");setInputPreference("keyboard");warLaunch("escort","forest");run.player.hp=run.player.maxhp=5000;for(let i=0;i<3400&&mode!=="result";i++){if(mode==="choice")$("choiceCards").childNodes[0].onclick();if(mode!=="playing")break;keys.clear();const m=run.warMission,p=run.player;const target=m.waiting?m.waveUnits.find(e=>!e.dead)||m.cart:m.cart;if(Math.abs(p.x-target.x)>28)keys.add(p.x>target.x?"a":"d");if(Math.abs(p.y-target.y)>28)keys.add(p.y>target.y?"w":"s");if(i%65===0)castRune();if(i%40===0)heavy();update(.05);if(i%100===0)draw()}keys.clear()');
eq('mode',"result");eq('profile.trade.deliveries',1);assert(r('run.kills>=8'));
console.log("PASS v1.8: simulação contínua completa de uma escolta com ataques, movimentação, níveis e renderização.");

// v1.9: optional moon, persistent infestation, real rituals and seals, two optional bosses.
r('profile=defaultProfile();setMode("menu");selected="forest";navigateJournal("night")');
eq('normalizeProfile({version:7,marks:44}).night.enabled',false);eq('normalizeProfile({version:7,marks:44}).marks',44);
eq('normalizeNight({enabled:true,turn:8,regions:{forest:140,mire:-7},seals:{martyr:{xp:77,unlocked:false},fang:{xp:77,unlocked:true}},seal:"bad"}).regions.forest',100);
eq('normalizeNight({seals:{martyr:{xp:77,unlocked:false}}}).seals.martyr.xp',0);
eq('groupForTab("night")',"archive");assert(nodes.get("journalBody").innerHTML.includes("Calendário")||nodes.get("journalBody").innerHTML.includes("CALENDÁRIO"));
eq('nightToggle()',true);eq('moonIndex()',0);eq('nightEquipSeal("martyr")',false);
r('profile.bag=Object.fromEntries(Object.keys(MATERIALS).map(k=>[k,20]));start();globalThis.hp19=run.player.maxhp;globalThis.dmg19=run.player.damage;finish(false,true);setMode("menu")');
eq('profile.night.turn',0);eq('nightSelectRite("blood")',true);r('start()');
eq('run.night.rite',"blood");eq('profile.night.ritual',null);eq('profile.bag.herb',18);eq('profile.bag.tooth',19);
near('run.player.damage',r('dmg19*1.24'));eq('run.player.maxhp',r('Math.floor(hp19*.82)'));
eq('nightEnemyChoice(run,.01)',r('nightDark(run)?"moonfang":null'));
r('run.night.infestation=70');eq('nightEnemyChoice(run,.01)',"rotling");r('run.night.infestation=20;run.world.phase="Noite"');eq('nightEnemyChoice(run,.01)',"moonfang");eq('nightEnemyChoice(run,.12)',"nightveil");eq('nightEnemyChoice(run,.99)',null);
r('globalThis.riteAwards19=profile.marks;finish(true);setMode("menu")');
eq('profile.night.turn',1);eq('profile.night.regions.forest',0);eq('profile.night.ritesDone',1);eq('profile.night.seals.martyr.unlocked',true);assert(r('profile.marks>=riteAwards19+12'));
eq('nightEquipSeal("martyr")',true);r('start()');near('run.player.damage',r('dmg19*1.10'));eq('run.player.maxhp',r('Math.floor(hp19*.90)'));
r('finish(true);setMode("menu")');eq('profile.night.turn',2);eq('profile.night.seals.martyr.xp',1);eq('nightForecastHour("forest","contract",9)',21);eq('nightForecastHour("forest","war",9)',9);
r('start()');eq('run.night.phase',2);eq('run.world.phase',"Noite");r('run.t=26;finish(false,true);setMode("menu")');eq('profile.night.turn',3);
eq('nightSelectRite("void")',true);r('start()');eq('run.night.phase',3);eq('run.world.phase',"Eclipse");near('nightIncoming(run.player,50)',60);assert(r('run.night.site&&isClear(run.expedition,run.night.site.x,run.night.site.y,24)'));assert(r('nightSpawnPace(run)>1'));
r('globalThis.eclipse19=run.night.site;run.player.x=eclipse19.x;run.player.y=eclipse19.y');eq('useSite()',true);eq('run.night.boss.type',"redharbinger");eq('useSite()',false);
r('globalThis.boss19=run.night.boss;beginBossPattern(boss19)');assert(r('run.bossHazards.some(h=>h.kind==="line")'));
r('damage(boss19,1e8,"salt");boss19.transition=0;beginBossPattern(boss19)');eq('boss19.stage',2);assert(r('run.bossHazards.some(h=>h.kind==="ring")'));
r('damage(boss19,1e8,"salt");boss19.transition=0;damage(boss19,1e8,"salt")');eq('boss19.stage',3);eq('boss19.dead',true);eq('run.night.bossWon',"redharbinger");assert(!r('run.winPending'));r('finish(false,true);setMode("menu")');
eq('profile.night.turn',4);eq('profile.night.bosses.redharbinger',1);eq('profile.night.seals.fang.unlocked',true);eq('profile.night.seals.martyr.xp',3);eq('nightSealLevel(profile.night.seals.martyr)',2);
r('profile.night.turn=7;selected="ruins";start();run.player.x=run.night.site.x;run.player.y=run.night.site.y');eq('useSite()',true);eq('run.night.boss.type',"hollowabbot");
r('globalThis.abbot19=run.night.boss;damage(abbot19,1e8,"salt");abbot19.transition=0;beginBossPattern(abbot19)');eq('abbot19.stage',2);assert(r('run.bossHazards.some(h=>h.kind==="ring")&&run.bossHazards.some(h=>h.kind==="pool")'));
r('damage(abbot19,1e8,"salt");abbot19.transition=0;damage(abbot19,1e8,"salt");finish(true);setMode("menu")');eq('profile.night.seals.veil.unlocked',true);eq('profile.night.seals.martyr.xp',6);
r('selected="forest";start();finish(true);setMode("menu")');eq('profile.night.seals.martyr.xp',7);eq('nightSealLevel(profile.night.seals.martyr)',3);
r('nightSelectRite("ash");start(true)');eq('run.night',null);eq('profile.night.ritual',"ash");r('finish(false,true);setMode("menu");warLaunch("escort","forest")');eq('run.night',null);eq('profile.night.ritual',"ash");r('finish(false,true);setMode("menu")');
eq('nightToggle()',true);r('globalThis.frozen19=profile.night.turn;start();finish(true);setMode("menu")');eq('profile.night.turn',r('frozen19'));eq('profile.night.ritual',"ash");eq('normalizeProfile(JSON.parse(localStorage.getItem(profileKey))).night.seals.martyr.xp',7);
console.log("PASS v1.9: migração, ativação, quatro fases, infestação, spawn, rituais e selos com efeitos, dois chefes opcionais, três fases, recompensas, vínculo, treino/escolta e pausa da campanha.");
r('profile=defaultProfile();profile.night.enabled=true;profile.night.turn=3;selected="forest";start();for(const id of Object.keys(NIGHT_CREATURES)){const e=spawn(id,{x:run.player.x+150,y:run.player.y});for(const t of [0,.3,1.1]){drawNightMonster(ctx,e,t,.7);drawNightMonster(ctx,e,t,0,true)}}draw();finish(false,true)');
console.log("PASS v1.9: renderização dos cinco novos monstros, retratos, altar e HUD durante o eclipse.");

// v2.0: migration, six distinct heroes, twelve titles and all seven weapon trees.
r('profile=defaultProfile();setMode("menu");navigateJournal("legend")');
eq('Object.keys(CHARACTERS).length',6);eq('Object.keys(LEGEND_TITLES).length',12);
eq('Object.keys(WEAPON_PATHS).length',7);eq('PATH_NODES.length',5);
eq('legendSelectHero("naira")',false);eq('legendSelectHero("varek")',false);
eq('normalizeProfile({version:7,character:"naira",marks:44}).character',"edrik");
eq('normalizeProfile({version:7,marks:44}).marks',44);
r('profile.contracts.crypt={wins:1,best:125,runs:1};profile.wins=1;profile.night.bosses.redharbinger=1;refreshLegend()');
eq('heroUnlocked("naira")',true);eq('heroUnlocked("varek")',true);eq('legendTitle("first")',true);
eq('normalizeProfile(JSON.parse(localStorage.getItem(profileKey))).legado.title',"first");
for(const id of ["naira","varek"]){
 eq('legendSelectHero("'+id+'")',true);
 r('selected="forest";start();run.enemies=[];globalThis.hero20=spawn("husk",{x:65,y:0});hero20.hp=hero20.maxhp=1000;charSkill()');
 eq('run.charId',id);assert(r('hero20.hp<900'));assert(r(id==="naira"?'run.player.shield>=2&&hero20.slow>=2':'hero20.x>65'));drawSafe20();
 r('finish(false,true);setMode("menu")')
}
function drawSafe20(){r('draw()')}
r('profile=defaultProfile();setMode("menu");profile.marks=1000;profile.weaponMastery.edrik.blade=12');
eq('upgradePath("blade","a1")',false);eq('upgradePath("blade","root")',true);eq('upgradePath("blade","root")',false);
eq('profile.marks',992);eq('upgradePath("blade","a1")',false);
r('profile.weaponMastery.edrik.blade=75');
for(const n of ["a1","a2","b1","b2"])eq('upgradePath("blade","'+n+'")',true);
eq('profile.marks',918);eq('profile.legado.weapons.blade.path',"a");
r('selected="forest";start()');near('weaponDamageBonus(run.player)',1.23);eq('run.player.treePressure||0',0);
r('finish(false,true);setMode("menu")');eq('selectPath("blade","b")',true);r('start()');near('weaponDamageBonus(run.player)',1.11);near('run.player.treePressure',.14);
r('finish(false,true);setMode("menu")');
eq('normalizeProfile({version:7,legado:{weapons:{blade:{nodes:["a2","root","b1"],path:"a"}}}}).legado.weapons.blade.nodes.join(",")',"root,b1");
eq('normalizeProfile({version:7,legado:{weapons:{blade:{nodes:["a2","root","b1"],path:"a"}}}}).legado.weapons.blade.path',"b");
for(const id of ["sabre","runeaxe","fang","spear","greatsword","mace"]){
 r('profile.weaponMastery.edrik["'+id+'"]=125');
 for(const n of ["root","a1","a2","b1","b2"])eq('upgradePath("'+id+'","'+n+'")',true);
 eq('selectPath("'+id+'","b")',true);
 assert(r('Object.values(pathNode("'+id+'","b2")[2]).every(Number.isFinite)'));
}
assert(r('profile.legado.titles.includes("weapons")'));
console.log("PASS v2.0: seis vigias, requisitos, habilidades reais, doze títulos, migração, 35 nós, custos, patentes, escolhas e modificadores reais.");

// Daily/weekly boundaries, one-time payment, accumulated metrics, no training.
eq('challengeKeys(new Date("2026-12-28T02:59:00Z")).daily',"2026-12-27");
eq('challengeKeys(new Date("2026-12-28T02:59:00Z")).weekly',"2026-12-21");
eq('challengeKeys(new Date("2026-12-28T03:00:00Z")).daily',"2026-12-28");
eq('challengeKeys(new Date("2026-12-28T03:00:00Z")).weekly',"2026-12-28");
r('profile=defaultProfile();setMode("menu");selected="forest";start();run.kills=1000;run.expedition.opened=30;run.combatStats.parries=40;finish(true);setMode("menu")');
assert(r('profile.legado.daily.progress===challengeDef("daily",profile.legado.daily.key).goal'));
r('globalThis.marks20=profile.marks;globalThis.pay20=challengeDef("daily",profile.legado.daily.key).marks');
eq('claimChallenge("daily")',true);eq('profile.marks',r('marks20+pay20'));eq('claimChallenge("daily")',false);
eq('normalizeProfile(JSON.parse(localStorage.getItem(profileKey))).legado.daily.claimed',true);
r('globalThis.week20=profile.legado.weekly.progress;start(true);run.kills=1000;finish(true);setMode("menu")');eq('profile.legado.weekly.progress',r('week20'));
r('globalThis.cal20=defaultProfile();refreshChallenges(cal20,new Date("2026-12-28T03:00:00Z"));cal20.legado.daily.progress=5;refreshChallenges(cal20,new Date("2026-12-29T03:00:00Z"))');
eq('cal20.legado.daily.progress',0);eq('cal20.legado.weekly.key',"2026-12-28");
r('refreshChallenges(cal20,new Date("2026-12-28T03:00:00Z"))');eq('cal20.legado.daily.key',"2026-12-29");
console.log("PASS v2.0: renovação à meia-noite em Brasília, semana segunda-feira, metas, resgate único, migração, treino isolado e retrocesso do relógio.");

// Actual dungeon progression: two sentinels gate stairs; third floor has full boss.
r('profile=defaultProfile();setMode("menu");prepareDescent("crypt");start();globalThis.seed20=run.worldSeed;run.up.blade=3;run.player.potions=4;addLoot("salt",2)');
eq('run.legado.descent.floor',1);eq('descendFloor({})',false);
for(let floor=1;floor<=2;floor++){
 r('globalThis.room20=run.expedition.rooms.find(x=>x.type==="boss");run.player.x=room20.x;run.player.y=room20.y;updateDungeon(run)');
 eq('run.legado.descent.guard',null);eq('run.bossSpawned',false);
 r('run.expedition.seals=3;updateDungeon(run)');
 eq('run.legado.descent.guard.type',"elite");eq('run.bossSpawned',false);
 r('damage(run.legado.descent.guard,1e8,"salt");updateDungeon(run);globalThis.stair20=run.legado.descent.stair');
 assert(r('!!stair20'));eq('useSite()',true);
 eq('run.legado.descent.floor',floor+1);eq('run.expedition.seals',0);eq('descendFloor(stair20)',false);
 assert(r('run.worldSeed!==seed20'));eq('run.up.blade',3);eq('run.player.potions',4+floor);eq('run.loot.salt',2);
 eq('run.player.x',0);eq('run.player.y',0);assert(r('run.expedition.marks>=4'));
}
r('room20=run.expedition.rooms.find(x=>x.type==="boss");run.player.x=room20.x;run.player.y=room20.y;run.expedition.seals=3;updateDungeon(run);globalThis.deepBoss20=run.enemies.find(e=>e.isBoss)');
eq('run.bossSpawned',true);assert(r('!!deepBoss20'));r('for(let i=0;i<3;i++){damage(deepBoss20,1e8,"salt");deepBoss20.transition=0}');
eq('deepBoss20.dead',true);r('update(.01)');eq('mode',"result");eq('profile.legado.descents.crypt',1);assert(r('heroUnlocked("naira")&&profile.legado.titles.includes("deep")'));
r('setMode("menu");prepareDescent("none");start()');eq('run.legado.descent',null);r('finish(false,true);setMode("menu")');
console.log("PASS v2.0: três andares reais, selos, sentinelas, escadas únicas, novos mapas, build e saque, chefão de três fases, registros de conclusão.");

// Campaign epilogue. Real boss, three phases and reward; no ordinary contract win.
r('profile=defaultProfile();setMode("menu")');eq('finaleLaunch()',false);
r('profile.settlement.ending="iron"');eq('finaleLaunch()',true);
eq('run.legado.final',true);eq('run.legado.period',null);
r('run.t=.6;finaleTick(run)');eq('run.enemies.length',7);
r('run.t=10;finaleTick(run);globalThis.usurper20=run.enemies.find(e=>e.type==="usurper");beginBossPattern(usurper20)');
assert(r('run.bossHazards.some(h=>h.kind==="line")'));drawSafe20();
r('damage(usurper20,1e8,"salt");usurper20.transition=0;beginBossPattern(usurper20)');eq('usurper20.stage',2);assert(r('run.bossHazards.some(h=>h.kind==="ring")'));drawSafe20();
r('damage(usurper20,1e8,"salt");usurper20.transition=0;beginBossPattern(usurper20)');eq('usurper20.stage',3);assert(r('run.bossHazards.some(h=>h.kind==="pool")'));drawSafe20();
r('damage(usurper20,1e8,"salt");update(.01)');
eq('mode',"result");eq('profile.legado.finale',1);eq('profile.wins',0);assert(r('profile.gear.some(g=>g.template==="runeaxe"&&g.rarity==="legendary")'));
r('$( "retryBtn").onclick()');eq('menuTab',"chronicle");eq('finaleLaunch()',true);r('run.t=180;update(.01)');eq('mode',"result");eq('profile.legado.finale',1);
console.log("PASS v2.0: epílogo bloqueado até desfecho, arena, onda, três fases, desenhos, recompensa lendária, derrota por tempo, retorno à campanha.");

// Spatial index and bounded effects; all near targets remain candidates.
r('setMode("menu");selected="forest";start();run.enemies=[];for(let i=0;i<80;i++)run.enemies.push({id:i,x:(i%10)*100-400,y:Math.floor(i/10)*100-400,dead:false});globalThis.idx20=projectileGrid(run.enemies)');
assert(r('idx20 instanceof Map'));assert(r('projectileCandidates(idx20,{x:0,y:0},run.enemies).length<80'));
assert(r('run.enemies.filter(e=>Math.hypot(e.x,e.y)<80).every(e=>projectileCandidates(idx20,{x:0,y:0},run.enemies).includes(e))'));
r('run.enemies=[];run.particles=[];for(let i=0;i<20;i++)particles(0,0,"#ffffff",100)');eq('run.particles.length',550);
near("balancedSpawnInterval(0,1)",1.11);near("balancedSpawnInterval(700,12)",.15);
console.log("PASS v2.0: indexação de projéteis conserva alvos próximos; partículas limitadas a 550.");
for(const f of ["vigias","terrain","usurper"]){const b=fs.readFileSync("docs/assets/v20/"+f+".webp");assert.equal(b.subarray(0,4).toString(),"RIFF");assert.equal(b.subarray(8,12).toString(),"WEBP");assert(b.length<400000)}
console.log("PASS v2.0: três atlas WebP originais, cada um abaixo de 400 kB.");
