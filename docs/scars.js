"use strict";
// v1.4 — bounded movement, incoming damage types, family attacks, rare tracks and duels.
const RESISTANCE_TYPES={steel:{name:"Físico",stat:"resSteel",color:"#e5d5bb"},fire:{name:"Fogo",stat:"resFire",color:"#f0a16a"},venom:{name:"Veneno",stat:"resVenom",color:"#a2cf83"},frost:{name:"Geada",stat:"resFrost",color:"#aed9f2"},arcane:{name:"Arcano",stat:"resArcane",color:"#c6a9f0"}};
for(const d of Object.values(RESISTANCE_TYPES))STAT_DEFS[d.stat]={name:"Res. "+d.name,percent:true};
Object.assign(GEAR.leather.stats,{resSteel:.04,resVenom:.07});
Object.assign(GEAR.plate.stats,{resSteel:.14,resFire:.04});
Object.assign(GEAR.mantle.stats,{resArcane:.12,resFrost:.09});
Object.assign(GEAR.cloak.stats,{resFrost:.13,resVenom:.06,resFire:.06});
const DUAL_HUNTS={
 ironvow:{name:"O Juramento Partido",family:"Chefe raro · Duelista de ferro",hp:1140,speed:78,r:32,damage:29,xp:72,color:"#d2ab75",dark:"#4b3830",weak:{arcane:1.45,venom:1.15,steel:.78},drop:"salt",attack:"boss",desc:"Um cavaleiro sem brasão que desafia os vigias entre ruínas e cinzas. Alterna cortes, estocadas e cruzamentos de lâmina.",tip:"Apara o aço frontal, esquiva para fora dos cortes cruzados. Runas rompem a armadura.",regions:["ruins","ash"],phases:["Juramento","Lâminas gêmeas","Última estocada"],reward:"plate",material:"salt",signs:["Fragmento de couraça","Marca de lâmina","Brasão quebrado"],lair:"Círculo do Juramento",element:"steel"},
 frostveil:{name:"A Ceifadora do Véu",family:"Chefe raro · Duelista espectral",hp:1190,speed:89,r:31,damage:28,xp:72,color:"#b2d6e7",dark:"#33445b",weak:{salt:1.55,fire:1.3,steel:.8,venom:.5},drop:"essence",attack:"boss",desc:"Uma caçadora de outro inverno. A foice e os rastros de névoa antecipam seus movimentos.",tip:"Sal ritual e fogo. O frio de seus golpes é menos eficaz contra mantos resistentes à geada.",regions:["forest","mire","frost"],phases:["Névoa","Foice do inverno","Véu rasgado"],reward:"mantle",material:"essence",signs:["Geada deslocada","Rastro de névoa","Fragmento de véu"],lair:"Clareira do Véu",element:"frost"}
};
for(const [id,m] of Object.entries(DUAL_HUNTS)){MONSTERS[id]={...m,rareBoss:true};BOSS_PHASE_NAMES[id]=m.phases}
Object.assign(SITE_TYPES,{rareTrack:{name:"Vestígio raro",icon:"⌖",color:"#ddc17e",hint:"Investigar vestígio"},rareLair:{name:"Covil da criatura rara",icon:"✷",color:"#e5a76f",hint:"Desafiar criatura rara"}});
function resistance(p,kind){const d=RESISTANCE_TYPES[kind==="shadow"?"arcane":kind];return d?clamp(p[d.stat]||0,0,.60):0}
function incomingKind(e,attack=e?.attackKind){
 if(e?.type&&WAR_BOSSES[e.type])return WAR_BOSSES[e.type].element;
 if(e?.type&&DUAL_HUNTS[e.type])return DUAL_HUNTS[e.type].element;
 if(["venom","spitFan"].includes(attack))return "venom";
 if(["orb","hexFan"].includes(attack))return "arcane";
 if(["frostling","snowhound","frostboss","crystalqueen","paleherald"].includes(e?.type))return "frost";
 if(["cinder","ashscorpion","ashboss","forgemaw","slagwyrm","suneater"].includes(e?.type))return "fire";
 if(["shade","boss","cryptwarden","mourner","eclipse"].includes(e?.type))return "arcane";
 if(["mire","spider"].includes(e?.type))return "venom";
 if(attack==="bossRing")return "arcane";
 return "steel"
}
function resistanceText(p){return Object.entries(RESISTANCE_TYPES).filter(([k])=>resistance(p,k)>0).map(([k,v])=>v.name+" "+Math.round(resistance(p,k)*100)+"%").join(" · ")||"Sem resistência específica"}
function resistanceHTML(){const armor=equippedGear().find(i=>GEAR[i.template].slot==="armor"),p=armor?gearStats(armor):{};return '<section class="scar-resists"><h3>Resistências da armadura</h3><div>'+Object.entries(RESISTANCE_TYPES).map(([id,d])=>'<span style="--resist:'+d.color+'">'+d.name+' <b>'+Math.round(resistance(p,id)*100)+'%</b></span>').join("")+'</div><small>Redução por tipo, multiplicada pela defesa geral e pelo bloqueio. Máximo de 60% por tipo.</small></section>'}
function hitResistance(p,n,kind){const reduction=resistance(p,kind);p.lastIncoming={kind,until:run.t+2.2,reduction};return n*(1-reduction)}
// Responsive acceleration during ordinary motion; dodge remains locked/instant.
function walkVelocity(p,dx,dy,dt,dashing){const v=p.motion??={x:0,y:0};if(dashing){v.x=v.y=0;return{x:dx,y:dy}}const f=1-Math.exp(-dt*(dx||dy?23:32));v.x+=(dx-v.x)*f;v.y+=(dy-v.y)*f;if(Math.hypot(v.x,v.y)<.015)v.x=v.y=0;return v}
// Sweep in increments smaller than a character radius, then slide along a viable
// tangent. Every accepted position is clear; no tunnelling through thin walls.
function sweepMove(entity,dx,dy,m,steer=false){
 if(!Number.isFinite(dx)||!Number.isFinite(dy))return 0;
 if(!m){entity.x+=dx;entity.y+=dy;return Math.hypot(dx,dy)}
 const rad=entity.r||12,ox=entity.x,oy=entity.y,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/Math.max(3,Math.min(7,rad*.45)))),mx=dx/n,my=dy/n;
 for(let j=0;j<n;j++){
  const x=entity.x,y=entity.y;
  const clear=(a,b)=>isClear(m,a,b,rad);
  if(clear(x+mx,y+my)){entity.x=x+mx;entity.y=y+my;continue}
  let lo=0,hi=1;for(let i=0;i<5;i++){const f=(lo+hi)*.5;if(clear(x+mx*f,y+my*f))lo=f;else hi=f}
  entity.x=x+mx*lo;entity.y=y+my*lo;
  const ax=mx*(1-lo),ay=my*(1-lo);
  // Larger component first, then the other; movement budget cannot grow.
  const axis=Math.abs(ax)>=Math.abs(ay)?[[ax,0],[0,ay]]:[[0,ay],[ax,0]];
  for(const [vx,vy] of axis)if(clear(entity.x+vx,entity.y+vy)){entity.x+=vx;entity.y+=vy}
  if(steer&&Math.hypot(entity.x-x,entity.y-y)<.001){const side=entity.id%2?1:-1;for(const sign of [side,-side])if(clear(x-my*sign,y+mx*sign)){entity.x=x-my*sign;entity.y=y+mx*sign;break}}
 }
 return Math.hypot(entity.x-ox,entity.y-oy)
}
function separateBodies(r,dt){
 const p=r.player;if(p.dash>0||dt<=0)return;
 // Only nearby bodies, bounded correction and legal static collision checks.
 let budget=dt*110;for(const e of r.enemies){if(e.dead||e.transition>0||budget<=0)continue;let dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy),req=p.r+e.r*.82;if(d>=req)continue;
  if(d<.001){dx=Math.cos(e.phase||0);dy=Math.sin(e.phase||0);d=1}
  const overlap=req-d,step=Math.min(overlap,dt*92,budget),weight=e.isBoss||e.dummy?1:.65;
  budget-=step*weight;sweepMove(p,dx/d*step*weight,dy/d*step*weight,r.expedition);
  if(!e.isBoss&&!e.dummy&&e.state==="walk")sweepMove(e,-dx/d*step*(1-weight),-dy/d*step*(1-weight),r.expedition);
 }
}
// Segment checks use short substeps to avoid skipping wall or target at low FPS.
function traceShot(b,dt,m,onStep){
 const dx=b.vx*dt,dy=b.vy*dt,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/6));
 for(let i=0;i<n&&b.life>0;i++){b.x+=dx/n;b.y+=dy/n;if(!isClear(m,b.x,b.y,2)){b.life=0;break}if(onStep(b))break}
 b.life-=dt;
}
const EXTRA_ATTACKS={
 rake:{time:.47,reach:58,arc:1.1,power:.90,cd:1.55,name:"Garra lateral"},
 cleave:{time:.72,reach:71,arc:1.38,power:1.05,cd:2.1,name:"Corte de flanco"},
 hexFan:{time:.78,reach:290,shots:3,spread:.29,speed:170,power:.72,cd:2.3,name:"Tridente espectral"},
 spitFan:{time:.70,reach:265,shots:3,spread:.29,speed:188,power:.64,cd:2.3,name:"Salva tóxica"},
 emberCut:{time:.53,reach:62,arc:1.16,power:1.08,cd:1.75,name:"Arco elemental"},
 duelCut:{time:.66,reach:120,arc:1.45,power:1.02,cd:1.38,name:"Corte amplo"},
 duelThrust:{time:.58,reach:178,width:18,power:1.18,cd:1.45,name:"Estocada"},
 veilReap:{time:.72,reach:142,arc:1.65,power:1.06,cd:1.40,name:"Ceifa glacial"},
 duelCross:{time:.83,reach:205,width:17,power:.84,cd:1.60,name:"Cortes cruzados"}
};
function familyAlternate(e){
 const id=e.type,d=MONSTERS[id];if(d.attack==="boss")return null;
 if(["frostling","cinder"].includes(id))return "emberCut";
 if(d.attack==="pounce")return "rake";
 if(d.attack==="venom")return "spitFan";
 if(d.attack==="orb")return "hexFan";
 if(d.attack==="slam"||id==="knight")return "cleave";return "rake"
}
function selectFamilyAttack(e,d){const alt=familyAlternate(e);return alt&&(e.familySeq||0)%2===1?alt:d.attack}
function attackRange(e,k){const a=EXTRA_ATTACKS[k];if(a)return a.shots?a.reach:a.width?a.reach-22:e.r+a.reach-14;return k==="claw"?e.r+30:k==="slam"?e.r+45:k==="pounce"?195:k==="orb"||k==="venom"?275:e.isBoss?225:70}
function scarAttackLabel(id){const e={type:id},a=familyAlternate(e);return DUAL_HUNTS[id]?"Duelo em 3 fases; cortes e estocadas telegrafados":a?"Alterna "+EXTRA_ATTACKS[a].name.toLowerCase()+" e ataque principal":""}
function duelPattern(e,stage,seq){
 const k=e.type==="ironvow"?(stage===1?["duelCut","duelThrust"]:stage===2?["duelThrust","duelCross","duelCut"]:["duelCross","duelThrust","duelCut"]):(stage===1?["veilReap","duelThrust"]:stage===2?["veilReap","duelCross","duelThrust"]:["duelCross","veilReap","duelThrust"]);
 beginAttack(e,k[(seq-1)%k.length]);
}
function extraAttackBegin(e,k){
 const a=EXTRA_ATTACKS[k];if(!a)return false;const angle=Math.atan2(e.dir.y,e.dir.x),stage=e.isBoss?bossPhase(e):1,col=RESISTANCE_TYPES[incomingKind(e,k)]?.color||"#e4d0aa";
 e.windup=a.time*(stage===3?.82:1);e.attackTime=e.windup;
 if(k==="duelCross"){for(let i=0;i<2;i++)hazard("line",e.x,e.y,{attackOwner:e.id,angle:angle+(i?-.42:.42),r:a.reach,width:a.width,delay:e.windup+i*.33,damage:e.damage*a.power,color:col,element:incomingKind(e,k)});}
 else if(a.shots){for(let i=0;i<a.shots;i++)effect("dangerLine",e.x,e.y,{angle:angle+(i-1)*a.spread,r:a.reach,attackOwner:e.id,life:e.windup,width:8})}
 else if(a.width)effect("dangerLine",e.x,e.y,{angle,r:a.reach,attackOwner:e.id,life:e.windup,width:a.width});
 else effect("scarTelegraph",e.x,e.y,{angle,r:e.r+a.reach,arc:a.arc,attackOwner:e.id,life:e.windup,color:col});
 return true
}
function extraAttackExecute(e,k){
 const a=EXTRA_ATTACKS[k];if(!a)return false;const p=run.player,angle=Math.atan2(e.dir.y,e.dir.x),kind=incomingKind(e,k),col=RESISTANCE_TYPES[kind]?.color||"#dfc6a3";
 if(k==="duelCross"){}else if(a.shots){for(let i=0;i<a.shots;i++)shootEnemy(e,angle+(i-1)*a.spread,a.speed,kind,e.damage*a.power)}
 else{
  const reach=a.width?a.reach:e.r+a.reach;
  effect(a.width?"scarLunge":"scarSlice",e.x,e.y,{angle,r:reach,arc:a.arc||.12,width:a.width||10,life:.38,color:col});
  const contains=q=>{const dx=q.x-e.x,dy=q.y-e.y,d=Math.hypot(dx,dy),forward=dx*e.dir.x+dy*e.dir.y,side=-dx*e.dir.y+dy*e.dir.x;return (a.width?forward>=-p.r&&forward<=reach+p.r&&Math.abs(side)<=a.width+p.r:d<=reach+p.r&&(d<e.r+p.r||forward/(d||1)>=Math.cos(a.arc)))&&dungeonLOS(run.expedition,e,q)};
  combatThreat(e.damage*a.power,e.x,e.y,contains,kind)
 }
 e.state="walk";e.attackCd=a.cd/(1+(e.isBoss?(bossPhase(e)-1)*.18:0));return true
}
function drawScarFX(c,e){
 if(!["scarTelegraph","scarLunge","scarSlice"].includes(e.kind))return false;
 const q=clamp(e.t/e.life,0,1),a=e.angle,r=e.r;
 c.save();c.translate(e.x,e.y);c.rotate(a);c.strokeStyle=e.kind==="scarTelegraph"?"#ecab76":e.color;c.fillStyle=e.kind==="scarTelegraph"?"#bf654147":e.color;
 if(e.kind==="scarLunge"){c.globalAlpha=(1-q)*.65;c.fillRect(0,-e.width,r,e.width*2);line(c,0,0,r,0,"#fff1d4",2)}
 else{c.globalAlpha=e.kind==="scarTelegraph"?.65:1-q;c.beginPath();c.moveTo(0,0);c.arc(0,0,r,-e.arc,e.arc);c.closePath();if(e.kind==="scarTelegraph")c.fill();c.lineWidth=e.kind==="scarTelegraph"?2:6*(1-q)+1;c.stroke();if(e.kind!=="scarTelegraph"){c.beginPath();c.arc(0,0,r*.76,-e.arc,e.arc);c.lineWidth=1.5;c.stroke()}}
 c.restore();return true
}
// Wounds are visible during the fight; severe hits shed stylized fragments.
function woundEnemy(e,kind,pressure){
 if(e.dummy)return;
 const h=e.hp/e.maxhp,stage=h<=.35?2:h<=.70?1:0;
 if(stage>(e.woundStage||0)){e.woundStage=stage;e.woundFlash=.4;if(!reduced)particles(e.x,e.y-e.r*.5,MONSTERS[e.type].color,stage===2?9:5,80)}
 if(e.hp<=0&&!e.isBoss&&(pressure>=30||e.broken>0)&&!reduced)fragmentEnemy(e,kind)
}
function fragmentEnemy(e,kind){
 const r=run,arr=r.scarFragments??=[],col=MONSTERS[e.type].color,angle=Math.atan2(e.y-r.player.y,e.x-r.player.x);
 e.fragmented=true;const family=creatureFamily(e.type);for(let i=0;i<(visualDetail()?5:2);i++){const a=angle+(i-2)*.64;arr.push({x:e.x,y:e.y-e.r*.4,vx:Math.cos(a)*(48+i*13),vy:Math.sin(a)*(48+i*13),spin:(i%2?-1:1)*5,angle:a,life:.68+i*.06,max:.68+i*.06,r:Math.max(3,e.r*(.19+i*.035)),col,family,piece:i===0?"limb":"chip"})}
 if(arr.length>72)arr.splice(0,arr.length-72)
}
function scarTick(r,dt){
 if(r.scarFragments){for(const f of r.scarFragments){f.x+=f.vx*dt;f.y+=f.vy*dt;f.vx*=Math.exp(-dt*3);f.vy*=Math.exp(-dt*3);f.angle+=f.spin*dt;f.life-=dt}r.scarFragments=r.scarFragments.filter(f=>f.life>0)}
 for(const e of r.enemies)e.woundFlash=Math.max(0,(e.woundFlash||0)-dt);
}
function drawScars(c,e){
 if(!e.woundStage||e.dummy)return;const y=e.y-e.r*.57,sz=e.r*(e.isBoss?.6:.7),col=creatureFamily(e.type)==="spirit"?"#c6c5e5":"#c27c60";
 c.save();c.globalAlpha=e.woundFlash>0?.88:.64;for(let i=0;i<e.woundStage;i++){line(c,e.x-sz*.65+i*sz*.55,y-sz*.45,e.x+sz*.18+i*sz*.55,y+sz*.36,"#261d1d",3.7);line(c,e.x-sz*.65+i*sz*.55,y-sz*.45,e.x+sz*.18+i*sz*.55,y+sz*.36,col,1.45)}c.restore()
}
function drawPlayerScar(c,p){if(p.hp/p.maxhp>.35)return;const a=Math.atan2(p.lastDir.y,p.lastDir.x),x=p.x+Math.cos(a)*5,y=p.y-14;c.save();c.globalAlpha=.75;line(c,x-5,y-5,x+4,y+4,"#30211c",3);line(c,x-5,y-5,x+4,y+4,"#b78366",1.3);c.restore()}
function drawScarFragments(c,r){for(const f of r.scarFragments||[]){c.save();c.translate(f.x,f.y);c.rotate(f.angle);c.globalAlpha=Math.min(1,f.life/f.max)*.85;const s=f.r;ell(c,0,4,s,3,"#12141477");
 if(f.piece==="limb"&&["beast","arthropod","walker"].includes(f.family)){
  // Stylized silhouette: a separated paw, claw or bracer with no anatomical gore.
  line(c,-s*1.8,-s*.35,0,s*.1,"#242721",s*1.08);line(c,-s*1.8,-s*.35,0,s*.1,f.col,s*.66);
  if(f.family==="arthropod"){line(c,0,0,s*1.2,-s*.9,f.col,s*.5);line(c,0,0,s*1.1,s*.9,f.col,s*.5)}
  else{line(c,0,0,s*.8,s*.7,f.col,s*.8);for(let k=0;k<3;k++)line(c,s*.7,s*.25+k*s*.23,s*1.23,s*.15+k*s*.3,"#dfceb1",1)}
 }else{poly(c,[[-s*.7,-s],[s*.8,-s*.46],[s*.4,s],[-s*.72,s*.36]],f.col,"#252725",1.2);line(c,-s*.4,-s*.6,s*.36,s*.55,"#f0d6b2",.8)}
 c.restore()}}
function drawRareTrack(c,s,t){
 if(!["rareTrack","rareLair"].includes(s.type))return false;
 const col=SITE_TYPES[s.type].color,x=s.x,y=s.y;c.save();c.translate(x,y);
 if(s.type==="rareTrack"){for(let i=0;i<3;i++){c.save();c.translate(-18+i*16,(i%2?-1:1)*7);c.rotate(-.48);ell(c,0,0,7.5,4.3,col);for(let j=0;j<3;j++)circle(c,6+j*1.6,-3+j*3.1,1.8,col);c.restore()}if(!s.done){c.strokeStyle=col;c.lineWidth=1.3;c.setLineDash([4,6]);c.beginPath();c.arc(0,0,28,0,6.283);c.stroke();c.setLineDash([])}}
 else{c.strokeStyle=col;c.lineWidth=2;c.beginPath();c.ellipse(0,1,36,19,0,0,6.283);c.stroke();for(let i=0;i<6;i++){const a=i*Math.PI/3,xx=Math.cos(a)*29,yy=Math.sin(a)*14;poly(c,[[xx-4,yy+4],[xx,yy-12],[xx+4,yy+4]],"#655e4b",col,1.1)}poly(c,[[-11,0],[0,-18],[11,0],[0,12]],"#47372b",col,1.5);if(!s.done)shine(c,0,-4,39,col,.32)}
 c.restore();return true
}
function drawDuelist(c,e,t,angle,portrait=false){
 const m=DUAL_HUNTS[e.type],spectral=e.type==="frostveil",pose=creaturePose(e,t,angle),sz=e.r/32,wind=pose.wind||0,atk=pose.strike||0;
 c.save();c.translate(e.x,e.y);c.scale(sz,sz);if(!portrait)ell(c,0,10,35,12,"#090f14b0");
 c.translate(0,-(reduced?0:pose.bob));c.rotate(reduced?0:pose.tilt);if(!portrait&&pose.flip)c.scale(-1,1);
 if(spectral&&!portrait){c.globalAlpha=.8+.10*Math.sin(t*2);shine(c,0,-18,41,"#99cfe6",.22)}
 const trim=spectral?"#9bc8e0":"#ae8255",body=spectral?"#536b85":"#66564e",edge=spectral?"#d7ecf4":"#dfc49e",dark=spectral?"#223747":"#282828";
 const wave=reduced?0:Math.sin(t*4)*3;
 poly(c,[[-15,-40],[-28,11+wave],[-12,19],[0,13],[20,21-wave],[29,5],[13,-40]],dark,trim,1.7);
 line(c,-8,-1,-12,14,"#161e22",10);line(c,8,-1,13,14,"#161e22",10);
 poly(c,[[-13,-35],[13,-35],[17,-5],[4,5],[-14,-4]],body,edge,1.6);
 for(let i=0;i<3;i++)line(c,-10,-27+i*7,10,-27+i*7,trim,2);
 poly(c,[[-14,-49],[-7,-61],[7,-61],[14,-47],[8,-35],[-8,-35]],dark,trim,2);
 if(spectral){poly(c,[[-14,-51],[0,-67],[15,-51],[8,-42],[-8,-42]],body,edge,1.4);line(c,-8,-47,8,-47,"#c9f5ff",3)}
 else{poly(c,[[-11,-51],[0,-55],[11,-51],[9,-39],[-9,-39]],"#999a8c",trim,1.4);line(c,-8,-46,8,-46,"#2c1716",3);line(c,0,-46,0,-39,"#312622",1.5)}
 c.save();c.translate(15,-23);c.rotate(-.8-wind*.9+atk*1.9);line(c,0,0,18,9,body,11);circle(c,18,9,5,trim);if(spectral){line(c,15,12,15,-39,edge,3.7);poly(c,[[15,-39],[43,-38],[49,-28],[35,-32],[15,-32]],edge,trim,1.3)}
 else{line(c,12,9,24,9,trim,4);poly(c,[[14,7],[20,7],[18,-34],[16,-42],[14,-34]],edge,trim,1.2)}c.restore();
 c.save();c.translate(-15,-23);c.rotate(.6+wind*.7-atk*1.4);line(c,0,0,-16,10,body,10);circle(c,-16,10,5,trim);if(!spectral){line(c,-25,10,-6,10,trim,4);poly(c,[[-19,6],[-13,6],[-14,-27],[-17,-37],[-19,-26]],edge,trim,1.2)}else circle(c,-16,10,7,"#a5d0e9");c.restore();
 if(e.flash>0){c.globalAlpha=.45;line(c,-11,-29,12,-12,"#fff2dc",4)}
 c.restore()
}
function rareForRegion(id){return Object.keys(DUAL_HUNTS).find(k=>DUAL_HUNTS[k].regions.includes(id))||null}
function rareHuntHTML(){
 const id=rareForRegion(selected);if(!id||endConfig().kind!=="contract")return '<section class="scar-tracker"><h3>Rastreamento raro</h3><p>Seleciona um contrato comum de superfície para investigar rastros.</p></section>';
 const m=DUAL_HUNTS[id],active=profile.trackRare;
 return '<section class="scar-tracker"><div><span class="scar-kicker">CAÇADAS RARAS</span><h3>'+m.name+'</h3><p>'+CONTRACTS[selected].name+' · '+(profile.bestiary[id]||0)+' abates</p><p>Segue 3 vestígios marcados no mapa, investiga o covil e desafia o duelista. Primeira vitória: armadura lendária; demais: épica.</p></div><button class="tiny '+(active?'on':'alt')+'" data-rare-hunt="1" aria-pressed="'+active+'">'+(active?'Rastreamento ativo':'Ativar rastreamento')+'</button></section>'
}
function toggleRareHunt(){if(mode!=="menu"||!rareForRegion(selected)||endConfig().kind!=="contract")return false;profile.trackRare=!profile.trackRare;saveProfile();renderMenu();return true}
function initRareHunt(r){const id=!r.training&&profile.trackRare&&r.endgame.kind==="contract"&&!r.expedition.dungeon?rareForRegion(r.contractId):null;r.rare=id?{id,count:0,site:null,boss:null,won:false,failed:false,notes:[],nextAt:8}:null}
function nextRareSite(r){
 const h=r.rare;if(!h||h.site||h.won||h.failed||h.boss)return false;const isLair=h.count>=3;
 const site=createWorldSite(r,isLair?"rareLair":"rareTrack",r.player,isLair?205:150,isLair?315:260,isLair?34:14,80);if(!site)return false;
 site.rareId=h.id;site.step=h.count;h.site=site;toast(isLair?"COVIL LOCALIZADO · "+DUAL_HUNTS[h.id].lair:"VESTÍGIO "+(h.count+1)+"/3 · marcado no mapa",3.5);return true
}
function rareSiteName(s){const d=DUAL_HUNTS[s.rareId];if(!d)return SITE_TYPES[s.type].name;return s.type==="rareLair"?d.lair:d.signs[s.step]||"Vestígio raro"}
function rareUseSite(s){
 const r=run,h=r.rare;if(!h||h.site!==s||s.done||dist(r.player,s)>55||h.failed||h.won)return false;
 if(r.bossSpawned||r.secretActive||r.settlement.activeBoss||r.settlement.activeEvent||r.depths.trial||r.expedition.trial||r.frontier?.active||r.frontier?.inside){toast("Conclui o outro desafio primeiro",2);return false}
 if(s.type==="rareTrack"){activateWorldSite(r,s);h.site=null;h.count++;h.nextAt=r.t+.7;toast("VESTÍGIO "+h.count+"/3 · "+rareSiteName(s),2.6);return true}
 const d=DUAL_HUNTS[h.id],pos=worldSitePosition(r,s,90,145,d.r,48,true);if(!pos){toast("Sem espaço para o duelo · tenta de novo",2);return false}
 activateWorldSite(r,s);h.site=null;h.boss=spawn(h.id,pos);toast("DUELO RARO · "+d.name,4);sfx("rune");return true
}
function rareTick(r){
 const h=r.rare;if(!h||h.won||h.failed||h.boss)return;
 if(r.bossSpawned){h.failed=true;if(h.site)h.site.done=true;r.expedition.mapDirty=true;h.notes.push("Rastro perdido quando o guardião principal despertou");return}
 if(r.t>=h.nextAt&&!h.site&&!activeWorldChallenge(r)&&!r.secretActive&&!r.expedition.trial&&!r.depths.trial){if(!nextRareSite(r))h.nextAt=r.t+2}
}
function rareDefeated(e){
 const r=run,h=r.rare;if(!h||h.boss!==e||h.won)return false;h.won=true;h.boss=null;r.bossHazards=r.bossHazards.filter(a=>a.attackOwner!==e.id);r.effects=r.effects.filter(a=>a.attackOwner!==e.id);const d=DUAL_HUNTS[e.type],first=!(profile.bestiary[e.type]||0);
 r.expedition.marks+=first?18:10;addLoot(d.material,4);addGearLoot(rollAffixes({template:d.reward,rarity:first?"legendary":"epic"}));r.player.hp=Math.min(r.player.maxhp,r.player.hp+20);h.notes.push(d.name+" · "+(first?"primeira caça rara":"caça rara")+" · +"+(first?18:10)+" marcas");toast("CRIATURA RARA ABATIDA · caçada continua",4);sfx("upgrade");return true
}
function rareHUD(r){
 const h=r.rare,p=r.player;const incoming=p.lastIncoming&&p.lastIncoming.until>r.t?p.lastIncoming:null;
 $("resistHud").textContent=(p.hp/p.maxhp<=.35?"FERIDO · ":"")+(incoming?(RESISTANCE_TYPES[incoming.kind==="shadow"?"arcane":incoming.kind]?.name||"Impacto")+" · "+Math.round(incoming.reduction*100)+"% resistido":"");
 if(!h){$("rareHud").textContent="";return}
 if(h.boss){$("objective").textContent="Duelo raro: "+DUAL_HUNTS[h.id].name;$("rareHud").textContent="DUELO · "+h.count+"/3 vestígios";return}
 if(h.won){$("rareHud").textContent="Caçada rara concluída";return}
 if(h.failed){$("rareHud").textContent="Rastro perdido";return}
 const site=h.site,dx=site?site.x-p.x:0,dy=site?site.y-p.y:0,d=Math.hypot(dx,dy),dir=site?["L","SE","S","SO","O","NO","N","NE"][(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+8)%8]:"";
 $("rareHud").textContent="RASTRO "+h.count+"/3"+(site?" · "+(h.count>=3?"covil":rareSiteName(site))+" · "+dir+" "+Math.round(d)+" passos":" · procurando…")
}
