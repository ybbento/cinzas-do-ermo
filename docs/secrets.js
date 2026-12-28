"use strict";
/* v1.5 — Os Segredos do Ermo. Optional profile extensions, capped encounters,
   equipment management, ecology and field alchemy. Existing v7 saves migrate. */
const FRONTIER_REGIONS=["forest","ruins","mire","frost","ash"];
const MIGRANTS={forest:["spider","snowhound"],ruins:["wolf","cinder"],mire:["knight","ashscorpion"],frost:["wolf","spider"],ash:["shade","snowhound"]};
const FIELD_RECIPES={
 bomb:{name:"Bomba de Brasa",icon:"✹",color:"#f4a36b",kind:"tool",desc:"Explode junto ao alvo próximo: 85 + 80% do dano da arma, em fogo, num raio de 84.",cost:{resin:2,salt:1},charges:2},
 saltbomb:{name:"Granada de Sal",icon:"✧",color:"#b6d8ee",kind:"tool",desc:"Pulso de sal ritual: 72 + 65% do dano da arma, com pressão de postura.",cost:{salt:2,essence:1},charges:2},
 snare:{name:"Laço de Presas",icon:"◇",color:"#d9c18b",kind:"tool",desc:"Armadilha permanece no chão por 18 s; atinge a primeira criatura próxima e desacelera o grupo.",cost:{tooth:2,resin:1},charges:2},
 salve:{name:"Poção de Cicatrização",icon:"✚",color:"#a9d693",kind:"tool",desc:"Recupera 42 de vitalidade (respeita bônus e maldições de cura) e concede 3 s de escudo.",cost:{herb:3,fungus:1},charges:2},
 focus:{name:"Poção de Fôlego",icon:"☽",color:"#abd7dc",kind:"tool",desc:"Restaura fôlego e reduz imediatamente recargas de golpe forte, esquiva e runa em 2 s.",cost:{herb:2,essence:1},charges:2},
 mutagen:{name:"Mutagênico das Cinzas",icon:"✦",color:"#d5abec",kind:"mutation",desc:"+12% dano de fogo e veneno, +7 velocidade durante a próxima caçada.",cost:{essence:2,fungus:2},charges:1},
 carapace:{name:"Mutagênico de Carapaça",icon:"◆",color:"#d6bf8b",kind:"mutation",desc:"+12 vitalidade máxima e +4% defesa durante a próxima caçada.",cost:{tooth:2,salt:2},charges:1}
};
const SECRET_SITES={
 seCave:{name:"Fenda sob a Pedra",icon:"◉",color:"#b6b4df",hint:"Entrar na gruta escondida"},
 seExit:{name:"Passagem de Retorno",icon:"↩",color:"#b6b4df",hint:"Voltar pela passagem"},
 seChamber:{name:"Câmara dos Ossos",icon:"✧",color:"#d2c6e9",hint:"Investigar a câmara"},
 seRuin:{name:"Ruína esquecida",icon:"▥",color:"#d9bb85",hint:"Investigar ruínas"},
 seCache:{name:"Esconderijo de caçador",icon:"◇",color:"#d8c99c",hint:"Recolher tesouro escondido"},
 seMerchant:{name:"Téo, o mascate",icon:"✦",color:"#9cd9ae",hint:"Trocar 2 ervas rubras recolhidas por um elixir"},
 seSurvivor:{name:"Mara, a sobrevivente",icon:"✚",color:"#b1d6bf",hint:"Resgatar a sobrevivente"},
 seRival:{name:"Dário, o caçador rival",icon:"⚔",color:"#e2ad8a",hint:"Aceitar disputa de caça"},
 seMigration:{name:"Rastro de Migração",icon:"⊛",color:"#edab82",hint:"Conter o bando invasor"}
};
Object.assign(SITE_TYPES,SECRET_SITES);
const FRONTIER_EVENT_DATA={seChamber:{count:2,marks:7,mat:"essence",rarity:"rare",label:"Câmara explorada"},seRuin:{count:3,marks:5,mat:"salt",rarity:"rare",label:"Ruínas investigadas"},seSurvivor:{count:3,marks:5,mat:"herb",rarity:null,label:"Sobrevivente resgatada"},seRival:{count:4,marks:6,mat:"tooth",rarity:"rare",label:"Disputa de caça vencida"},seMigration:{count:4,marks:9,mat:"resin",rarity:"epic",label:"Bando invasor contido"}};
function defaultFrontier(){return{regions:Object.fromEntries(FRONTIER_REGIONS.map(id=>[id,{pressure:0,hunts:0,secrets:0,migrations:0}])),stock:Object.fromEntries(Object.keys(FIELD_RECIPES).map(id=>[id,0])),tool:null,mutation:null}}
function normalizeFrontier(raw){
 const f=defaultFrontier();for(const id of FRONTIER_REGIONS){const q=raw?.regions?.[id];f.regions[id]={pressure:safeInt(q?.pressure,100),hunts:safeInt(q?.hunts),secrets:safeInt(q?.secrets),migrations:safeInt(q?.migrations)}}
 for(const id of Object.keys(f.stock))f.stock[id]=safeInt(raw?.stock?.[id],999);
 for(const k of ["tool","mutation"]){const id=raw?.[k];if(typeof id==="string"&&Object.hasOwn(FIELD_RECIPES,id)&&FIELD_RECIPES[id].kind===k&&f.stock[id]>0)f[k]=id}
 return f
}
function pressureTier(n){return n>=60?2:n>=30?1:0}
function pressureLabel(n){return ["Tranquila","Em alerta","Instável"][pressureTier(n)]}
function frontierForecast(id){
 if(!FRONTIER_REGIONS.includes(id))return "";
 const q=profile.frontier.regions[id],tier=pressureTier(q.pressure),m=tier?MIGRANTS[id].map(x=>MONSTERS[x].name).join(" / "):"População local";
 return '<div class="frontier-meter" data-tier="'+tier+'"><span>Ameaça: '+pressureLabel(q.pressure)+' · '+q.pressure+'/100</span><i><em style="width:'+q.pressure+'%"></em></i><small>'+m+(tier===2?' · Rastro de Migração disponível':'')+'</small></div>'
}
function frontierJournalHTML(compact=false){return '<section class="frontier-panel"><h3>Os Segredos do Ermo</h3><p>Caçadas longas e abates perturbam o ecossistema. Outras regiões se acalmam entre expedições. A partir de 30, aparecem espécies migrantes; a partir de 60, surgem bandos invasores e hordas até 8% mais frequentes.</p><p>Descobre grutas, ruínas, esconderijos, mercadores e sobreviventes pelo mapa. A passagem da gruta leva a uma câmara delimitada, com rota de retorno.</p>'+(compact?frontierForecast(selected):FRONTIER_REGIONS.map(id=>'<div class="frontier-region"><b>'+CONTRACTS[id].name+'</b>'+frontierForecast(id)+'<small>'+profile.frontier.regions[id].secrets+' segredos explorados · '+profile.frontier.regions[id].migrations+' bandos contidos</small></div>').join(""))+'</section>'}
function settleFrontier(r,win){
 const f=r.frontier;if(!f?.enabled)return "";
 const q=profile.frontier.regions[r.contractId];if(r.t<20&&r.kills<10&&!f.discoveries&&!win)return "";
 const before=q.pressure,inc=Math.min(20,4+Math.floor(r.kills/15)+(win?7:0)),relief=f.migrationWon?20:0;
 q.pressure=clamp(before+inc-relief,0,100);q.hunts++;q.secrets+=f.discoveries;q.migrations+=Number(f.migrationWon);
 for(const id of FRONTIER_REGIONS)if(id!==r.contractId)profile.frontier.regions[id].pressure=Math.max(0,profile.frontier.regions[id].pressure-4);
 return '<p class="village-result">⌖ Ameaça regional: '+before+' → '+q.pressure+' · '+pressureLabel(q.pressure)+'</p>'+f.notes.map(n=>'<p class="village-result">◇ '+n+'</p>').join("")
}
function regionSpawnPace(r){return r.frontier?.enabled&&r.frontier.tier===2?1.08:1}
function migratedEnemy(r,roll=Math.random()){
 const f=r.frontier;if(!f?.enabled||!f.tier||r.t<30||roll>=(f.tier===2?.18:.09))return null;
 const pool=MIGRANTS[r.contractId];return pool[Math.floor(Math.random()*pool.length)]
}
function fieldCraft(id){
 if(mode!=="menu"||!Object.hasOwn(FIELD_RECIPES,id))return false;const f=profile.frontier,d=FIELD_RECIPES[id];
 if(f.stock[id]>=999||!Object.entries(d.cost).every(([k,v])=>profile.bag[k]>=v))return false;
 for(const [k,v] of Object.entries(d.cost))profile.bag[k]-=v;f.stock[id]++;saveProfile();renderMenu();notify(d.name+" preparado.");return true
}
function fieldEquip(id){
 if(mode!=="menu"||!Object.hasOwn(FIELD_RECIPES,id))return false;const f=profile.frontier,k=FIELD_RECIPES[id].kind;
 if(f[k]===id)f[k]=null;else if(f.stock[id]>0)f[k]=id;else return false;saveProfile();renderMenu();return true
}
function fieldPrep(){
 const f=profile.frontier,out={tool:null,charges:0,mutation:null};
 for(const k of ["tool","mutation"]){const id=f[k];if(id&&f.stock[id]>0){out[k]=id;f.stock[id]--;if(k==="tool")out.charges=FIELD_RECIPES[id].charges;if(!f.stock[id])f[k]=null}}
 return out
}
function fieldSummary(){const f=profile.frontier;return [f.tool&&FIELD_RECIPES[f.tool].name,f.mutation&&FIELD_RECIPES[f.mutation].name].filter(Boolean).join(" · ")}
function fieldAlchemyHTML(){
 const f=profile.frontier;let h='<section class="frontier-panel"><h3>Alquimia de campo</h3><p>Equipa um utensílio e um mutagênico. Cada lote preparado é gasto ao iniciar a caçada (2 usos de campo; mutagênico por toda a run). Usa V, botão do analógico direito ou toque.</p>';
 for(const [id,d]of Object.entries(FIELD_RECIPES)){const eq=f[d.kind]===id,can=f.stock[id]<999&&Object.entries(d.cost).every(([k,v])=>profile.bag[k]>=v);
 h+='<article class="recipe frontier-recipe"><div class="recipe-top"><div><h3 style="color:'+d.color+'">'+d.icon+' '+d.name+'</h3><small>'+(d.kind==="mutation"?"Mutagênico · efeito contínuo":"Utensílio · "+d.charges+" usos")+'</small></div><small>Estoque: <b>'+f.stock[id]+'</b></small></div><p>'+d.desc+'</p><div class="cost">'+Object.entries(d.cost).map(([k,v])=>'<span>'+v+' '+MATERIALS[k].name+'</span>').join("")+'</div><div class="recipe-actions"><button class="tiny" data-field-craft="'+id+'" '+(can?'':'disabled')+'>Fabricar</button><button class="tiny '+(eq?'on':'alt')+'" data-field-equip="'+id+'" aria-pressed="'+eq+'" '+(!eq&&!f.stock[id]?'disabled':'')+'>'+(eq?'Desequipar':'Equipar')+'</button></div></article>'}
 return h+'</section>'
}
function initField(r,prep){r.field={...prep,cd:0,traps:[],used:0};const p=r.player;if(prep.mutation==="mutagen"){p.elementAmp+=.12;p.speed+=7}else if(prep.mutation==="carapace"){p.maxhp+=12;p.hp+=12;p.defense+=.04}}
function fieldUse(){
 const r=run,f=r?.field,p=r?.player;if(mode!=="playing"||!f?.tool||f.charges<=0||f.cd>0)return false;
 const id=f.tool,d=FIELD_RECIPES[id];
 if(id==="salve"){if(p.hp>=p.maxhp){toast("Vitalidade já está cheia",1.5);return false}p.hp=Math.min(p.maxhp,p.hp+42*(r.endgame.potion??1));p.shield=Math.max(p.shield,3);effect("skillRing",p.x,p.y,{r:60,life:.65,type:"salt"})}
 else if(id==="focus"){if(p.combat)p.combat.guardEnergy=100;p.dashCd=Math.max(0,p.dashCd-2);p.runeCd=Math.max(0,p.runeCd-2);p.heavyCd=Math.max(0,p.heavyCd-2);effect("skillRing",p.x,p.y,{r:68,life:.6,type:"arcane"})}
 else if(id==="snare"){f.traps.push({x:p.x,y:p.y,until:r.t+18});effect("skillRing",p.x,p.y,{r:43,life:.6,type:"steel"})}
 else{const t=nearest(230)||p,kind=id==="bomb"?"fire":"salt",n=id==="bomb"?85+p.damage*.8:72+p.damage*.65,rad=84;
 effect(id==="bomb"?"embers":"crownPulse",t.x,t.y,{r:rad,life:.72,type:kind});particles(t.x,t.y,d.color,23,125);
 for(const e of r.enemies)if(!e.dead&&dist(e,t)<rad+e.r&&frontierLOS(r.expedition,t,e))damage(e,n,kind,false,id==="saltbomb"?38:14)
 }
 f.charges--;f.cd=2.8;f.used++;sfx("rune");toast(d.name+" · "+f.charges+" uso(s)",1.6);updateHud();return true
}
function fieldTick(r,dt){
 const f=r.field;if(!f)return;f.cd=Math.max(0,f.cd-dt);
 for(const t of f.traps){if(t.until<r.t)continue;const target=r.enemies.find(e=>!e.dead&&dist(e,t)<e.r+35&&frontierLOS(r.expedition,t,e));if(!target)continue;t.until=0;effect("skillRing",t.x,t.y,{r:75,life:.55,type:"steel"});for(const e of r.enemies)if(!e.dead&&dist(e,t)<75+e.r&&frontierLOS(r.expedition,t,e)){damage(e,42+r.player.damage*.5,"steel",false,36);e.slow=Math.max(e.slow,3)}}
 f.traps=f.traps.filter(t=>t.until>r.t)
}
function fieldHUD(r){
 const f=r.field,id=f?.tool,d=id&&FIELD_RECIPES[id],label=d?d.name:"Sem utensílio",left=f?.charges||0,cd=f?.cd||0,key=currentInput()==="gamepad"?"R3":currentInput()==="touch"?"TOQUE":"V";
 const b=$("dockField"),t=$("touchField");b.querySelector("kbd").textContent=key;b.querySelector(".field-name").textContent=label;b.querySelector(".field-count").textContent=cd>0?cd.toFixed(1)+"s":left+" usos";b.querySelector(".ability-icon").textContent=d?.icon||"◇";t.querySelector("span").textContent=d?.icon||"◇";t.querySelector("small").textContent=cd>0?cd.toFixed(1)+"s":"Kit · "+left;t.classList.toggle("empty-kit",!left);
 for(const el of [b,t]){el.disabled=!left||cd>0;el.classList.toggle("ready",!!left&&cd<=0);el.classList.toggle("cooling",!left||cd>0)}
 $("frontierHud").textContent=r.frontier?.enabled?"Ameaça "+pressureLabel(r.frontier.pressure)+" · "+r.frontier.pressure+"/100"+(r.frontier.inside?" · Gruta":r.frontier.active?" · "+SITE_TYPES[r.frontier.active.site.type].name:"")+(r.frontier.active?" · "+(r.frontier.active.site.type==="seRival"?r.frontier.active.player+" × "+r.frontier.active.rival:r.frontier.active.guards.filter(e=>e.dead).length+"/"+r.frontier.active.guards.length)+" · "+Math.max(0,Math.ceil(r.frontier.active.until-r.t))+"s":""):"";
}
function drawFieldTraps(c,r){for(const t of r.field?.traps||[]){c.save();c.strokeStyle="#e1ce91";c.lineWidth=2;c.setLineDash([4,5]);c.beginPath();c.arc(t.x,t.y,34,0,6.283);c.stroke();c.setLineDash([]);for(let k=0;k<6;k++){const a=k*6.283/6,x=t.x+Math.cos(a)*25,y=t.y+Math.sin(a)*25;poly(c,[[x-4,y-3],[x+4,y-3],[x,y+5]],"#a5ac9f","#2c403a")}c.restore()}}
/* Inventory: deterministic prices, exact stat comparison, second confirmation.
   Equipped items cannot be destroyed; no changes to loot generation. */
let inventoryFilter={slot:"all",rarity:"all"},inventoryPending=null;
function inventoryFilterHTML(){
 const btn=(k,v,label)=>'<button class="tiny '+(inventoryFilter[k]===v?'on':'alt')+'" data-inv-filter="'+k+':'+v+'" aria-pressed="'+(inventoryFilter[k]===v)+'">'+label+'</button>';
 return '<section class="inventory-tools"><div><small>Tipo</small>'+btn("slot","all","Todos")+slotOrder.map(s=>btn("slot",s,GEAR_SLOTS[s].name)).join("")+'</div><div><small>Raridade</small>'+btn("rarity","all","Todas")+Object.keys(RARITIES).map(k=>btn("rarity",k,RARITIES[k].name)).join("")+'</div></section>'
}
function setInventoryFilter(value){const [k,v]=String(value).split(":");if(k==="slot"&&(v==="all"||slotOrder.includes(v))||k==="rarity"&&(v==="all"||Object.hasOwn(RARITIES,v))){inventoryFilter[k]=v;inventoryPending=null;renderMenu();return true}return false}
function inventoryVisible(i){return(inventoryFilter.slot==="all"||GEAR[i.template].slot===inventoryFilter.slot)&&(inventoryFilter.rarity==="all"||i.rarity===inventoryFilter.rarity)}
function inventoryPayment(i,kind){const rank=rankOf(i.rarity),slot=GEAR[i.template].slot;return kind==="sell"?{marks:2+rank*3+(i.forge||0)}:{mat:slot==="armor"?"herb":slot==="charm"?"essence":i.template==="fang"?"tooth":"resin",count:1+rank+(i.forge||0)}}
function inventoryDispose(id,kind,confirming=false){
 if(mode!=="menu"||!["sell","dismantle"].includes(kind))return false;const i=profile.gear.find(x=>x.id===id);if(!i||Object.values(profile.equipped).includes(id))return false;
 if(!confirming){inventoryPending={id,kind};renderMenu();return true}
 if(inventoryPending?.id!==id||inventoryPending.kind!==kind)return false;const pay=inventoryPayment(i,kind);if(pay.marks)profile.marks+=pay.marks;else profile.bag[pay.mat]+=pay.count;profile.gear=profile.gear.filter(x=>x.id!==id);inventoryPending=null;saveProfile();renderMenu();notify(kind==="sell"?"Equipamento vendido.":"Equipamento desmontado.");return true
}
function inventoryCompare(i){const slot=GEAR[i.template].slot,base=profile.gear.find(x=>x.id===profile.equipped[slot]);if(base?.id===i.id)return "";
 const a=gearStats(i),b=base?gearStats(base):{},rows=[];for(const k of new Set([...Object.keys(a),...Object.keys(b)])){const d=STAT_DEFS[k],v=(a[k]||0)-(b[k]||0);if(Math.abs(v)<.00001||!d)continue;const val=Number((v*(d.percent?100:1)).toFixed(2));rows.push('<span class="'+(v>0?'up':'down')+'">'+(val>0?'+':'')+String(val).replace(".",",")+(d.percent?'%':'')+(d.minus?' redução de ':' ')+d.name+'</span>')}
 return '<div class="gear-compare"><small>Comparado '+(base?'a '+GEAR[base.template].name:'ao espaço vazio')+'</small><div>'+(rows.join("")||'Sem diferença nos atributos diretos')+'</div></div>'
}
function inventoryActions(i){if(Object.values(profile.equipped).includes(i.id))return '<small class="gear-locked">Equipado · protegido</small>';
 const s=inventoryPayment(i,"sell"),d=inventoryPayment(i,"dismantle"),pending=inventoryPending?.id===i.id;
 return '<div class="inventory-action-row">'+(pending?'<span>Confirmar '+(inventoryPending.kind==="sell"?'venda':'desmontagem')+' de '+GEAR[i.template].name+'?</span><button class="tiny danger" data-inv-confirm="'+inventoryPending.kind+':'+i.id+'">Confirmar</button><button class="tiny alt" data-inv-cancel="1">Cancelar</button>':'<button class="tiny alt" data-inv-dispose="sell:'+i.id+'">Vender · '+s.marks+' ✦</button><button class="tiny alt" data-inv-dispose="dismantle:'+i.id+'">Desmontar · '+d.count+' '+MATERIALS[d.mat].name+'</button>')+'</div>'
}
/* Ecology and optional locations. A cave pocket has solid rock boundaries in
   the same procedural map; enter/exit through a linked one-way-to-each-side gate. */
function frontierLOS(m,a,b){if(!dungeonLOS(m,a,b))return false;if(!m||m.dungeon)return true;const n=Math.max(1,Math.ceil(dist(a,b)/18));for(let i=1;i<n;i++)if(!isClear(m,a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n,1))return false;return true}
function initFrontier(r){
 const enabled=!r.training&&!r.expedition.dungeon&&r.endgame.kind==="contract",pressure=enabled?profile.frontier.regions[r.contractId].pressure:0;
 r.frontier={enabled,pressure,tier:pressureTier(pressure),placed:false,inside:false,cave:null,active:null,notes:[],discoveries:0,migrationWon:false,predations:0};if(!enabled)return;
}
function secretSite(r,type,xy,options={}){const m=r.expedition,s={id:4000+m.sites.length,type,...xy,seen:false,done:false,...options};m.sites.push(s);m.mapDirty=true;return s}
function secretLocation(r,min=350,max=1300,rad=45,spacing=165,offset=0){return worldSitePosition(r,{x:0,y:0},min,max,rad,spacing,false,offset)}
function placeFrontier(r){
 const f=r.frontier,m=r.expedition;if(!f?.enabled||f.placed)return;f.placed=true;
 const max=Math.min(m.limit.x,m.limit.y)*.86;let n=0;
 for(const type of ["seMerchant","seRuin","seCache","seSurvivor","seRival",...(f.tier===2?["seMigration"]:[])]){
 const xy=secretLocation(r,type==="seMerchant"?230:350,type==="seMerchant"?650:max,42,160,n++*1.19);if(xy){const site=secretSite(r,type,xy);if(type==="seMerchant")f.merchant={site,home:{...xy},next:r.t,phase:hash(r.worldSeed,1,56)*6.283}}
 }
 const entry=secretLocation(r,380,max,45,170,2.7);if(!entry)return;
 let center=null;for(let k=0;k<160;k++){const a=k*2.399+hash(r.worldSeed,k,331)*.3,z=max*(.58+.39*(k%8)/7),pt={x:Math.cos(a)*z,y:Math.sin(a)*z};
 if(Math.abs(pt.x)>m.limit.x-190||Math.abs(pt.y)>m.limit.y-190||dist(entry,pt)<420||dist(r.player,pt)<340||m.sites.some(q=>dist(q,pt)<290)||r.enemies.some(e=>!e.dead&&dist(e,pt)<210))continue;
 center=pt;break}
 if(!center)return;
 // Reserve the pocket before inserting a rock ring: remove only scenery inside
 // the distant new clearing, never existing sites or terrain near the player.
 m.props=m.props.filter(q=>dist(q,center)>170+q.collision);m.grid=new Map();
 for(const q of m.props)if(q.collision){const k=Math.floor(q.x/CELL)+","+Math.floor(q.y/CELL);if(!m.grid.has(k))m.grid.set(k,[]);m.grid.get(k).push(q)}
 // These rocks close the perimeter. Clear interior and all spawn/portal positions.
 const cave={x:center.x,y:center.y,r:126,entered:false,entry:null,exit:null,chamber:null};
 const rocks=Array.from({length:15},(_,i)=>{const a=i*6.283/15;return{x:center.x+Math.cos(a)*126,y:center.y+Math.sin(a)*126,r:35,collision:31,h:hash(i,r.worldSeed,4),form:"rock",cave:true}});
 if(rocks.some(q=>!isClear(m,q.x,q.y,q.collision)))return;
 for(const q of rocks){m.props.push(q);const k=Math.floor(q.x/CELL)+","+Math.floor(q.y/CELL);if(!m.grid.has(k))m.grid.set(k,[]);m.grid.get(k).push(q)}
 cave.entry=secretSite(r,"seCave",entry);cave.exit=secretSite(r,"seExit",{x:center.x-58,y:center.y+16},{sealed:true});cave.chamber=secretSite(r,"seChamber",{x:center.x+46,y:center.y-16},{sealed:true});f.cave=cave
}
function inCave(r,q){const c=r.frontier?.cave;return !!c&&dist(c,q)<99}
function caveBarrier(m,a,b){const r=run;if(!r?.frontier?.cave||r.expedition!==m)return false;return inCave(r,a)!==inCave(r,b)}
function secretMark(r,s,complete=true){if(!s.seen){s.seen=true;r.expedition.discovered++}if(!s.visited){s.visited=true;r.frontier.discoveries++;r.expedition.opened++}if(complete)s.done=true;r.expedition.mapDirty=true}
function caveTravel(r,s){
 const f=r.frontier,c=f.cave,p=r.player;const enter=s===c.entry;
 if(enter&&(f.active||worldChallengeBlocked(r)||f.inside)){toast("Conclui a peleia antes de entrar na gruta",2);return false}
 if(!enter&&(!f.inside||s!==c.exit))return false;
 if(!enter&&f.active){toast("Conclui a investigação da câmara ou aguarda o fim do desafio",2);return false}
 const dest=enter?c.exit:c.entry;if(!isClear(r.expedition,dest.x,dest.y,p.r))return false;
 secretMark(r,s,false);f.inside=enter;if(r.world)r.world.cave=enter;c.entered=true;c.exit.sealed=false;c.chamber.sealed=false;
 if(enter){for(const q of [c.exit,c.chamber])if(!q.seen){q.seen=true;r.expedition.discovered++}}
 p.x=dest.x;p.y=dest.y;p.motion={x:0,y:0};p.dash=0;p.inv=Math.max(p.inv,.8);p.trail=[];r.cam.x=p.x;r.cam.y=p.y;r.expedition.mapDirty=true;visitMap(r);toast(enter?"GRUTA ESCONDIDA · investiga a câmara ou volta pela passagem":"DE VOLTA À TRILHA",3);return true
}
function secretGuard(r,s,i,type){
 const d=MONSTERS[type],m=r.expedition;let pos=null;
 if(s.type==="seChamber"){const c=r.frontier.cave;for(let k=0;k<12;k++){const a=(i*3+k)*.63,x=c.x+Math.cos(a)*62,y=c.y+Math.sin(a)*62;if(isClear(m,x,y,d.r)&&dist({x,y},r.player)>d.r+25&&!r.enemies.some(e=>!e.dead&&dist(e,{x,y})<e.r+d.r+5)){pos={x,y};break}}}
 else pos=worldSitePosition(r,s,68,150,d.r,39,true,i*2.399);
 if(!pos)return null;const e=spawn(type,pos);e.secretGuard=true;e.home={x:pos.x,y:pos.y};e.homeRange=s.type==="seChamber"?160:380;return e
}
function secretUse(s){
 const r=run,f=r?.frontier,m=r?.expedition,p=r?.player;
 if(mode!=="playing"||!f?.enabled||!SECRET_SITES[s.type]||s.done||s.sealed||dist(s,p)>55)return false;
 if(s.type==="seCave"||s.type==="seExit")return caveTravel(r,s);
 if(s.type==="seCache"){secretMark(r,s);addLoot("herb",2);addLoot("tooth",2);m.marks+=4;addGearLoot(rollAffixes({template:rollGear("elite",r.contractId).template,rarity:"rare"}));f.notes.push("Esconderijo de caçador encontrado");toast("ESCONDERIJO · equipamento raro e +4 marcas",3);return true}
 if(s.type==="seMerchant"){if(r.loot.herb<2){toast("O mascate pede 2 ervas rubras recolhidas nesta caçada",3);return false}r.loot.herb-=2;p.potions++;secretMark(r,s);f.notes.push("Troca com Téo, o mascate");toast("NEGÓCIO FECHADO · +1 elixir",2.5);return true}
 if(f.active||!f.inside&&worldChallengeBlocked(r)||f.inside&&s.type!=="seChamber"){toast("Conclui o outro desafio primeiro",2);return false}
 const d=FRONTIER_EVENT_DATA[s.type];if(!d)return false;const guards=[],pool=s.type==="seMigration"?MIGRANTS[r.contractId]:r.contract.roster.filter(([,t])=>t<=r.t).map(([id])=>id);
 for(let i=0;i<d.count;i++){const type=pool[i%pool.length],e=secretGuard(r,s,i,type);if(!e){for(const g of guards)g.dead=true;toast("Não há espaço para o encontro · tenta novamente",2);return false}guards.push(e)}
 secretMark(r,s);f.active={site:s,guards,until:r.t+32,player:0,rival:0,rivalAt:r.t+3,rivalActor:s.type==="seRival"?{x:s.x,y:s.y,r:12,swing:0}:null};toast(s.type==="seRival"?"DISPUTA · abate mais criaturas que Dário":"INVESTIGAÇÃO · derrota "+d.count+" guardiões",3);updateHud();return true
}
function completeSecret(r,won){
 const f=r.frontier,a=f.active;if(!a)return;f.active=null;const s=a.site,d=FRONTIER_EVENT_DATA[s.type];
 if(!won){for(const e of a.guards)if(!e.dead)e.dead=true;f.notes.push(SITE_TYPES[s.type].name+" · encontro encerrado");toast("Encontro encerrado",2);return}
 if(s.type==="seMigration")f.migrationWon=true;r.expedition.marks+=d.marks;addLoot(d.mat,3);
 if(d.rarity)addGearLoot(rollAffixes({template:rollGear("elite",r.contractId).template,rarity:d.rarity}));
 if(s.type==="seSurvivor"){r.player.hp=Math.min(r.player.maxhp,r.player.hp+30);r.player.potions++}
 f.notes.push(d.label+" · +"+d.marks+" marcas");toast(d.label.toUpperCase()+" · +"+d.marks+" marcas",3);sfx("upgrade")
}
function frontierTick(r,dt=0){
 const f=r.frontier;if(!f?.enabled)return;if(!f.placed&&r.t>=6)placeFrontier(r);
 const trader=f.merchant;if(trader&&!trader.site.done&&!f.inside&&r.t>=trader.next){trader.next=r.t+.4;const s=trader.site,angle=r.t*.13+trader.phase,q={x:trader.home.x+Math.cos(angle)*50,y:trader.home.y+Math.sin(angle)*38};
 if(dist(s,r.player)>100&&isClear(r.expedition,q.x,q.y,15)){s.x+=clamp(q.x-s.x,-10,10);s.y+=clamp(q.y-s.y,-10,10);r.expedition.mapDirty=true}}
 const a=f.active;if(!a)return;
 if(a.rivalActor){const actor=a.rivalActor,e=a.guards.filter(e=>!e.dead).sort((a,b)=>dist(a,actor)-dist(b,actor))[0];
 if(e){const d=dist(actor,e),angle=Math.atan2(e.y-actor.y,e.x-actor.x);if(d>e.r+32)moveSolid(actor,Math.cos(angle)*Math.min(95*dt,d-e.r-23),Math.sin(angle)*Math.min(95*dt,d-e.r-23),r.expedition,true);
 if(r.t>=a.rivalAt&&d<e.r+47&&frontierLOS(r.expedition,actor,e)){a.rivalAt=r.t+1.3;e.hp-=35;e.flash=.15;e.stun=.1;actor.swing=r.t+.28;effect("enemySlash",actor.x,actor.y,{r:40,angle,life:.4});if(e.hp<=0){e.dead=true;e.rivalKill=true;a.rival++;toast("Dário abateu uma criatura",1.5)}}}}
 a.player=a.guards.filter(e=>e.dead&&!e.rivalKill&&!e.ecoKilled).length;const cleared=a.guards.every(e=>e.dead);
 if(cleared)completeSecret(r,a.site.type!=="seRival"||a.player>a.rival);else if(r.t>=a.until)completeSecret(r,false)
}
/* Low-frequency bounded predator/prey lookup and tactical steering.
   Bosses, room guards, challenge guards and training keep their previous logic. */
const PREDATOR_PREY={wolf:["husk","spider"],snowhound:["frostling","husk"],spider:["husk","wolf"],ashscorpion:["cinder","wolf"]};
function ecoTarget(r,e,grid,d){
 if(!r.frontier?.enabled||r.t<9||e.isBoss||e.type==="elite"||e.roomId!==null||e.secretGuard||r.frontier.active||r.frontier.inside||activeWorldChallenge(r)||r.secretActive||r.bossSpawned||r.expedition.trial||r.depths.trial||!PREDATOR_PREY[e.type]||d<155)return null;
 const eco=e.eco??={next:0,prey:null};if(r.t>=eco.next){eco.next=r.t+.55;eco.prey=null;const ix=Math.floor(e.x/58),iy=Math.floor(e.y/58);let best=186;
 for(let x=-3;x<=3;x++)for(let y=-3;y<=3;y++)for(const q of grid.get((ix+x)+","+(iy+y))||[]){if(q.dead||q===e||q.secretGuard||q.roomId!==null||!PREDATOR_PREY[e.type].includes(q.type))continue;const z=dist(e,q);if(z<best&&frontierLOS(r.expedition,e,q)){best=z;eco.prey=q}}
 }
 const q=eco.prey;return q&&!q.dead&&dist(e,q)<200?q:null
}
function ecoDirective(r,e,grid,d,dt){
 if(!r.frontier?.enabled||r.t<9||e.isBoss||e.dummy||e.type==="elite"||e.roomId!==null)return null;const p=r.player,def=MONSTERS[e.type],role=tacticRole(e),v=e.eco??={next:0,prey:null};
 const aim=(q,seek=1)=>{const dx=q.x-e.x,dy=q.y-e.y,dl=Math.hypot(dx,dy)||1;return{x:dx/dl,y:dy/dl,seek}};
 if(e.secretGuard&&e.home&&(r.frontier.inside!==inCave(r,e)||dist(e,e.home)>e.homeRange||dist(p,e.home)>e.homeRange+80)){return{...aim(e.home,.8),block:true,state:"territory"}}
 if(e.secretGuard)return null;
 if(r.frontier.active||r.frontier.inside||activeWorldChallenge(r)||r.secretActive||r.bossSpawned||r.expedition.trial||r.depths.trial)return null;
 if(!v.fled&&e.hp/e.maxhp<.24&&d<160&&["flank","ranged","walker"].includes(role)){v.fled=true;v.fleeUntil=r.t+1.45}
 if(v.fleeUntil>r.t){const a=aim(p,1.12);return{x:-a.x,y:-a.y,seek:1.12,block:true,state:"flee"}}
 const prey=ecoTarget(r,e,grid,d);
 if(prey){const dis=dist(e,prey);if(dis<e.r+prey.r+12&&e.attackCd<=0&&frontierLOS(r.expedition,e,prey)){prey.hp-=e.damage*.65;prey.flash=.12;prey.stun=.13;e.attackCd=1.05;e.swing=.24;effect("enemySlash",e.x,e.y,{r:35,angle:Math.atan2(prey.y-e.y,prey.x-e.x),life:.32});if(prey.hp<=0){prey.dead=true;prey.ecoKilled=true;r.frontier.predations++}}return{...aim(prey,dis<e.r+prey.r+7?.22:.9),block:true,state:"hunt"}}
 if(role==="flank"&&d>125&&d<245&&!v.ambushed&&e.id%3===0){v.ambushed=true;v.waitUntil=r.t+.65}
 if(v.waitUntil>r.t)return{x:0,y:0,seek:0,block:true,state:"ambush"};
 if(role==="flank"&&d>95&&d<300){const sign=e.id%2?1:-1,angle=Math.atan2(e.y-p.y,e.x-p.x)+sign*.75,goal={x:p.x+Math.cos(angle)*105,y:p.y+Math.sin(angle)*105};return{...aim(goal,.9),block:false,state:"flank"}}
 return null
}
function drawEcoMark(c,e,r){
 if(e.ecoState==="ambush"||e.ecoState==="flee"||e.ecoState==="hunt"){c.save();c.fillStyle=e.ecoState==="flee"?"#e6cf99":e.ecoState==="hunt"?"#d1ad7d":"#f2c488";c.font="bold 11px system-ui";c.textAlign="center";c.fillText(e.ecoState==="ambush"?"!":e.ecoState==="flee"?"↗":"◇",e.x,e.y-e.r-9);c.restore()}
}
function drawSecretSite(c,s,t){
 if(!SECRET_SITES[s.type])return false;const x=s.x,y=s.y,d=SITE_TYPES[s.type];c.save();c.translate(x,y);
 if(s.type==="seCave"||s.type==="seExit"){poly(c,[[-36,9],[-31,-21],[-14,-45],[10,-45],[30,-19],[36,10]],"#505d60",d.color,1.5);ell(c,0,-9,19,25,"#090d17");line(c,-25,6,-15,-15,"#89918d",3);line(c,26,6,15,-17,"#89918d",3)}
 else if(s.type==="seRuin"){poly(c,[[-30,12],[-26,-40],[-12,-42],[-11,-10],[12,-10],[13,-34],[29,-35],[30,12]],"#686f68","#c2c0a6",1.8);line(c,-28,-15,-12,-15,"#303c37",3);line(c,13,-16,30,-16,"#303c37",3)}
 else if(s.type==="seCache"||s.type==="seChamber"){poly(c,[[-25,12],[-24,-12],[-16,-20],[17,-20],[25,-12],[24,12]],"#504335",d.color,2);line(c,-23,-6,24,-6,d.color,2);circle(c,0,-2,4,d.color)}
 else if(s.type==="seMigration"){for(let i=0;i<4;i++){const a=i*1.55;ell(c,Math.cos(a)*17,Math.sin(a)*8-8,5,9,d.color)}}
 else{if(s.type==="seMerchant"){poly(c,[[-32,-13],[-23,-34],[21,-34],[32,-13]],"#435b4d",d.color,2);line(c,-26,-13,-26,13,"#aa8d6a",3);line(c,26,-13,26,13,"#aa8d6a",3);c.fillStyle="#6d583e";c.fillRect(-27,4,54,8)}
 const col=s.type==="seMerchant"?"#66745d":s.type==="seSurvivor"?"#8d7458":"#725344";poly(c,[[-11,-17],[11,-17],[16,12],[-16,12]],col,"#202d26",1.2);circle(c,0,-24,8,"#c8b593");poly(c,[[-11,-23],[0,-37],[12,-23]],"#45504a");if(s.type==="seRival")line(c,10,5,27,-30,"#d1d5ce",3);if(s.type==="seSurvivor")line(c,-13,2,13,-11,"#c6b9a5",3)}
 c.restore();return true
}
function drawRivalNPC(c,r){const a=r.frontier?.active;if(!a?.rivalActor||!inView(a.rivalActor,r.cam,65))return;drawSecretSite(c,{...a.site,...a.rivalActor},r.t)}
function drawCaveFloor(c,r){const cave=r?.frontier?.cave;if(!cave||!cave.entered&&!inCave(r,r.player)||!inView(cave,r.cam,140))return;const x=cave.x,y=cave.y;c.save();circle(c,x,y,120,"#262a30");circle(c,x,y,99,"#343a3d");for(let i=0;i<14;i++){const a=i*2.4,z=18+hash(i,r.worldSeed,77)*78;ell(c,x+Math.cos(a)*z,y+Math.sin(a)*z,10,4,"#56606780")}c.restore()}
/* Original equipment accents anchored to the current sprite's torso, different
   outlines for leather, plate, mantle and cloak. Weapon silhouettes are already
   drawn individually; add distinctive colors and ornamentation per template. */
const ARMOR_LOOK={leather:{body:"#654c38",edge:"#c3aa77"},plate:{body:"#697f83",edge:"#c0d4d1"},mantle:{body:"#4d456f",edge:"#c8b1ea"},cloak:{body:"#385c50",edge:"#a7c9a7"}};
const WEAPON_LOOK={blade:"#d1dadd",sabre:"#91c7d4",fang:"#adbd88",runeaxe:"#7dc8ce",spear:"#ccc8a9",greatsword:"#afc1d3",mace:"#c0a2a0"};
function drawEquipmentOverlay(c,p,pose,size,width){
 const item=p.gearLook?.armor,d=ARMOR_LOOK[item?.template];if(!d)return;const w=Math.min(13,width*.19),y=17-size*.61,h=size*.23,side=pose.view==="side",facing=pose.view==="back";
 c.save();c.translate(side?w*.19:0,y);
 if(item.template==="plate"){poly(c,[[-w,-3],[w,-3],[w*.83,h*.63],[0,h],[-w*.83,h*.63]],d.body,"#263333",1.6);line(c,-w,0,w,0,d.edge,2);line(c,0,1,0,h*.72,"#d3dfdf",1);for(const s of [-1,1])ell(c,s*w,-1,w*.56,4,d.body)}
 else if(item.template==="leather"){poly(c,[[-w,-2],[w,-2],[w*.76,h],[-w*.76,h]],d.body,"#33291e",1.2);line(c,-w,-1,w*.65,h,d.edge,2);for(let i=0;i<3;i++)circle(c,w*.65,i*h/3,1.2,d.edge)}
 else if(item.template==="mantle"){poly(c,[[-w,-3],[w,-3],[w*1.22,h*.88],[0,h*.62],[-w*1.22,h*.88]],d.body,"#282338",1.3);line(c,0,0,0,h*.6,d.edge,1.7);for(const s of [-1,1])poly(c,[[s*w*.58,2],[s*w*.34,5],[s*w*.58,9],[s*w*.8,5]],d.edge)}
 else{poly(c,[[-w*1.1,-2],[w*1.1,-2],[w*.95,h*1.13],[0,h*.85],[-w*.95,h*1.13]],d.body,"#1d382c",1.2);line(c,-w*.8,0,0,h*.55,d.edge,1.6);line(c,w*.8,0,0,h*.55,d.edge,1.6)}
 if(!facing)circle(c,0,2,2.1,RARITIES[item.rarity]?.color||d.edge);c.restore()
}
let adaptiveLight=false,perfAvg=16,perfSlow=0,perfFast=0,lastDrawMode=null,drawInvalid=true;
function trackFrameCost(ms){
 if(visualPreference!=="auto"||touch){adaptiveLight=false;perfSlow=perfFast=0;return}if(mode!=="playing")return;
 if(ms<=0||ms>500)return;perfAvg=perfAvg*.94+ms*.06;
 if(perfAvg>31){perfSlow++;perfFast=0;if(perfSlow>75)adaptiveLight=true}else if(perfAvg<20){perfFast++;perfSlow=0;if(perfFast>240)adaptiveLight=false}else{perfSlow=perfFast=0}
}
function inView(q,cam,margin=55){return Math.abs(q.x-cam.x)<W/(2*zoom)+margin&&Math.abs(q.y-cam.y)<H/(2*zoom)+margin}
function weatherWind(r,t){const style=WORLD_WEATHER[r?.world?.weather]?.style||"clear";return (["rain","blizzard","ash"].includes(style)?1.7:1)*(.8+.2*Math.sin(t*.5))}
