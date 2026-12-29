"use strict";
/* v0.8: run-local world clock and deterministic forecasts. No changes to the
   v7 save format, gameplay RNG, core enemy HP/damage, or boss phase machinery. */
const WORLD_WEATHER={
 clear:{name:"Céu limpo",icon:"☀",style:"motes",color:"#e6d7a1",move:1,pace:1,threat:1,bonus:0,brief:"Condições favoráveis"},
 mist:{name:"Névoa densa",icon:"≋",style:"fog",color:"#bacbbd",move:1,pace:1.08,threat:1.11,bonus:4,brief:"Espectros e feras mais ágeis"},
 rain:{name:"Chuva",icon:"☂",style:"rain",color:"#b4c9db",move:.96,pace:1.04,threat:1,bonus:4,brief:"Movimento −4%"},
 storm:{name:"Temporal",icon:"ϟ",style:"storm",color:"#abbbd5",move:.93,pace:1.13,threat:1.07,bonus:8,brief:"Movimento −7% · hordas mais rápidas"},
 snow:{name:"Neve",icon:"❄",style:"snow",color:"#dae9f3",move:.96,pace:1.04,threat:1,bonus:4,brief:"Movimento −4%"},
 blizzard:{name:"Nevasca",icon:"❆",style:"blizzard",color:"#d9edf5",move:.91,pace:1.13,threat:1.12,bonus:8,brief:"Movimento −9% · feras mais ágeis"},
 ashfall:{name:"Chuva de cinzas",icon:"♨",style:"ash",color:"#e7ae8c",move:.97,pace:1.06,threat:1.06,bonus:4,brief:"Movimento −3% · ameaças reforçadas"},
 heatwave:{name:"Onda de calor",icon:"♨",style:"heat",color:"#e9a96d",move:.94,pace:1.1,threat:1.1,bonus:8,brief:"Movimento −6% · pesados mais ágeis"},
 cryptfog:{name:"Véu espectral",icon:"◇",style:"fog",color:"#c1addc",move:1,pace:1,threat:1.11,bonus:5,brief:"Espectros mais ágeis"},
 subterranean:{name:"Ar imóvel",icon:"◈",style:"dust",color:"#b1b8ba",move:1,pace:1,threat:1,bonus:0,brief:"Condições estáveis"},
 forgeheat:{name:"Forja incandescente",icon:"♨",style:"heat",color:"#ffab6c",move:.94,pace:1,threat:1.1,bonus:5,brief:"Movimento −6% · pesados mais ágeis"}
};
const WORLD_ROUTES={
 forest:["clear","mist","rain","storm"],
 ruins:["mist","clear","storm","rain"],
 mire:["rain","mist","storm","clear"],
 frost:["snow","blizzard","clear","mist"],
 ash:["ashfall","heatwave","clear","ashfall"],
 crypt:["subterranean","cryptfog"],
 forge:["forgeheat","subterranean","ashfall"]
};
const WORLD_HOURS=[7,17,22,4];
const WATCH_BOUNTIES={
 discover:{name:"Marcas na névoa",short:"Locais descobertos",goal:4,marks:5,desc:"Descobre 4 novos locais"},
 loot:{name:"Busca do Vigia",short:"Interações",goal:2,marks:5,desc:"Conclui 2 interações de exploração"},
 kills:{name:"Limpa as trilhas",short:"Abates",goal:30,marks:6,desc:"Abate 30 criaturas"},
 chambers:{name:"Cartografia antiga",short:"Câmaras",goal:3,marks:5,desc:"Descobre 3 novas câmaras"},
 seals:{name:"Rito dos selos",short:"Selos",goal:2,marks:6,desc:"Ativa 2 selos"}
};
function worldForecast(id,runs=0,kind="contract"){
 const contract=CONTRACTS[id]||CONTRACTS.forest,b=contract.biome;
 const list=WORLD_ROUTES[b]||WORLD_ROUTES.forest,serial=Math.max(0,Math.floor(Number(runs)||0)),region=Math.max(0,Object.keys(CONTRACTS).indexOf(id));
 const slot=(serial+region)%list.length,weather=list[slot],hour=nightForecastHour(id,kind,contract.dungeon?null:WORLD_HOURS[(serial+region*3)%WORLD_HOURS.length]);
 const bounty=kind==="contract"?(contract.dungeon?["chambers","seals"][(serial+region)%2]:["discover","kills","loot"][(serial+region)%3]):null;
 return {weather,slot,route:list.slice(),hour,bounty,bonus:WORLD_WEATHER[weather].bonus+(hour!==null&&(hour>=20||hour<5)?3:0)}
}
function worldPhase(hour){
 if(hour===null)return "Subsolo";if(hour>=5&&hour<7)return "Alvorada";if(hour>=7&&hour<17)return "Dia";if(hour>=17&&hour<20)return "Crepúsculo";return "Noite"
}
function worldHourLabel(hour){if(hour===null)return "Subsolo";const mins=Math.floor((hour%24+24)%24*60+1e-6)%1440;return String(Math.floor(mins/60)).padStart(2,"0")+":"+String(mins%60).padStart(2,"0")}
function worldDark(hour){return hour===null?.42:clamp(.5-.55*Math.sin((hour-6)*Math.PI/12),0,.88)}
function forecastLabel(f){const v=WORLD_WEATHER[f.weather];return (f.hour===null?"":worldHourLabel(f.hour)+" · ")+v.icon+" "+v.name}
function worldForecastHTML(id){
 const f=worldForecast(id,profile.runs),w=WORLD_WEATHER[f.weather],b=WATCH_BOUNTIES[f.bounty];
 return '<div class="forecast-card"><div><strong>'+forecastLabel(f)+'</strong><span>'+w.brief+(f.hour!==null&&worldPhase(f.hour)==="Noite"?" · noite hostil":"")+'</span></div>'+(f.bonus?'<em>+'+f.bonus+' ✦ na vitória</em>':'')+'</div><small class="forecast-task">'+b.desc+' · +'+b.marks+' ✦</small>'
}
function initWorld(r,forecast){
 const m=r.expedition;const f=forecast||worldForecast(r.contractId,profile.runs,r.endgame.kind);
 r.world={forecast:f,weather:f.weather,previous:f.weather,blend:1,hour:f.hour,phase:worldPhase(f.hour),dark:worldDark(f.hour),segment:0,bounty:f.bounty,baseDiscovered:m.discovered||0,baseRooms:m.rooms?.filter(a=>a.seen).length||0,velocity:{x:0,y:0},bountyReady:false};
}
function worldWeather(r){return WORLD_WEATHER[r?.world?.weather]||WORLD_WEATHER.clear}
function worldPlayerSpeed(r){return worldWeather(r).move}
function worldSpawnRate(r){return worldWeather(r).pace*(r?.world?.phase==="Noite"?1.09:1)*nightSpawnPace(r)}
function worldEnemySpeed(e,r){
 if(e.isBoss)return 1;const w=worldWeather(r),fam=creatureFamily(e.type),night=r?.world?.phase==="Noite";
 let n=night?(fam==="spirit"?1.15:fam==="beast"?1.09:1.025):1;
 if(["mist","cryptfog"].includes(r?.world?.weather)&&(fam==="spirit"||fam==="beast"))n*=w.threat;
 if(r?.world?.weather==="blizzard"&&fam==="beast")n*=w.threat;
 if(["heatwave","forgeheat","ashfall"].includes(r?.world?.weather)&&fam==="heavy")n*=w.threat;
 if(r?.world?.weather==="storm")n*=w.threat;
 return n
}
function worldBountyProgress(r){
 const w=r?.world,b=WATCH_BOUNTIES[w?.bounty],m=r?.expedition;if(!b||!m)return 0;
 const n=w.bounty==="discover"?m.discovered-w.baseDiscovered:w.bounty==="loot"?m.opened:w.bounty==="kills"?r.kills:w.bounty==="seals"?m.seals:(m.rooms?.filter(a=>a.seen).length||0)-w.baseRooms;
 return clamp(n||0,0,b.goal)
}
function worldPayout(r,win){
 const w=r?.world,b=WATCH_BOUNTIES[w?.bounty];
 // Forecast hazard bonus only for a completed common contract; auxiliary task
 // can be settled even upon withdrawal, with the existing single-result guard.
 return {hazard:win&&r.endgame.kind==="contract"?(w?.forecast?.bonus||0):0,task:b&&worldBountyProgress(r)>=b.goal?b.marks:0,name:b?.name||""}
}
function worldTick(r,dt){
 const w=r?.world;if(!w)return;const f=w.forecast,k=Math.floor(r.t/(r.contract.dungeon?60:52)),next=f.route[(f.slot+k)%f.route.length];
 if(next!==w.weather){w.previous=w.weather;w.weather=next;w.blend=0;w.segment=k}
 w.blend=Math.min(1,w.blend+dt*.48);
 w.hour=f.hour===null?null:(f.hour+r.t/12)%24;w.dark=worldDark(w.hour);w.phase=worldPhase(w.hour);
 const b=WATCH_BOUNTIES[w.bounty];if(b&&!w.bountyReady&&worldBountyProgress(r)>=b.goal){w.bountyReady=true;toast("Serviço cumprido · +"+b.marks+" marcas ao encerrar",2.5)}
}
function worldPlayerMotion(r,dt,x,y){
 if(!r.world||dt<=0)return;const p=r.player,v=r.world.velocity,alpha=1-Math.exp(-dt*7),dx=(p.x-x)/dt,dy=(p.y-y)/dt,s=Math.hypot(dx,dy),max=p.speed*1.15,k=s>max?max/s:1;
 v.x+=(dx*k-v.x)*alpha;v.y+=(dy*k-v.y)*alpha
}
function updateWorldHUD(r){
 const w=r?.world;if(!w)return;const weather=worldWeather(r),b=WATCH_BOUNTIES[w.bounty],node=$("worldHud"),clock=w.hour===null?"Subsolo":worldHourLabel(w.hour)+" "+w.phase;
 const label=clock+" · "+weather.icon+" "+weather.name+(weather.move<1?" · −"+Math.round((1-weather.move)*100)+"% mov.":"")+(r.night?" · "+MOON_PHASES[r.night.phase].name:"");
 if(node.textContent!==label)node.textContent=label;node.title=weather.brief+(w.phase==="Noite"?" · Hordas +9%; espectros e feras mais rápidos.":"");
 const task=$("bountyHud");task.hidden=!b;if(b){const n=worldBountyProgress(r);task.textContent=(n>=b.goal?"✓ ":"")+b.short+" "+n+"/"+b.goal+" · +"+b.marks+" ✦";task.classList.toggle("complete",n>=b.goal)}
 const game=$("game");game.dataset.weather=w.weather;game.dataset.dayPhase=w.phase;
}
function worldResultHTML(p){return [p.hazard?'<p>☽ Contrato adverso · +'+p.hazard+' marcas</p>':"",p.task?'<p>✓ '+p.name+' · +'+p.task+' marcas</p>':""].join("")}

/* Readable conditions; lightweight gradients and bounded particle counts.
   Daylight responds continuously to the clock. Reduced motion keeps the
   gameplay cues and the atmospheric colors while disabling moving overlays. */
function worldAtmosphere(c,contract,w,t,cam,width,height,lightingApplied=false){
 if(!w)return;const cfg=WORLD_WEATHER[w.weather],dark=w.dark,cx=width*.5,cy=height*.5,rad=Math.hypot(width,height)*.66;
 c.save();if(!contract.dungeon&&!lightingApplied){
  if(dark<.4){const g=c.createLinearGradient(0,0,width*.6,height);g.addColorStop(0,"#fbd4861d");g.addColorStop(.75,"#eac39100");c.globalAlpha=1-dark;c.fillStyle=g;c.fillRect(0,0,width,height)}
  if(w.phase==="Crepúsculo"||w.phase==="Alvorada"){c.globalAlpha=.11;c.fillStyle=w.phase==="Crepúsculo"?"#a75029":"#dfb46f";c.fillRect(0,0,width,height)}
  c.globalAlpha=1;const shade=c.createRadialGradient(cx,cy,Math.min(width,height)*.11,cx,cy,rad);shade.addColorStop(0,"rgba(14,24,45,"+(dark*.11).toFixed(3)+")");shade.addColorStop(.52,"rgba(14,24,45,"+(dark*.34).toFixed(3)+")");shade.addColorStop(1,"rgba(8,17,34,"+(dark*.59).toFixed(3)+")");c.fillStyle=shade;c.fillRect(0,0,width,height)
 }
 const fog=cfg.style==="fog"||cfg.style==="blizzard";if(fog||cfg.style==="heat"||cfg.style==="storm"){
  c.globalAlpha=.65+.35*w.blend;const g=c.createRadialGradient(cx,cy,Math.min(width,height)*.09,cx,cy,rad);g.addColorStop(0,cfg.color+"02");g.addColorStop(.52,cfg.color+(fog?"16":"0b"));g.addColorStop(1,cfg.color+(fog?"46":"29"));c.fillStyle=g;c.fillRect(0,0,width,height)
 }
 if(reduced){c.restore();return}
 const detail=visualDetail(),style=cfg.style,n=(detail?58:25)*(style==="storm"||style==="blizzard"?1.5:1);
 for(let i=0;i<Math.floor(n);i++){
  const a=visualHash(i*3+73),b=visualHash(i*41+19),s=14+a*33;
  const drift=style==="rain"?-42:style==="storm"?-120:style==="blizzard"?95:style==="snow"?24:style==="ash"?35:6;
  const fall=style==="storm"?290:style==="rain"?180:style==="blizzard"?105:style==="snow"?s:style==="ash"?-s*.6:7;
  const x=((a*width*1.54+t*drift-cam.x*.11+Math.sin(t*.55+i)*7)%(width+40)+width+40)%(width+40)-20;
  const y=((b*height*1.64+t*fall-cam.y*.13)%(height+40)+height+40)%(height+40)-20;
  c.globalAlpha=(.1+.21*a)*(.55+.45*w.blend);
  if(style==="rain"||style==="storm"){line(c,x,y,x-(style==="storm"?13:6),y+(style==="storm"?25:14),cfg.color,detail?1.1:.8)}
  else if(style==="blizzard"||style==="snow"){circle(c,x,y,1.1+a*1.5,cfg.color)}
  else if(style==="ash"||style==="heat"){line(c,x,y,x-3,y+4,cfg.color,1.3);if(detail)circle(c,x,y,a*1.4+.7,cfg.color)}
  else if(style==="fog"){if(i%6!==0)continue;const rr=Math.min(180,width*.34),g=c.createRadialGradient(x,y,0,x,y,rr);g.addColorStop(0,cfg.color+"40");g.addColorStop(1,cfg.color+"00");c.fillStyle=g;c.fillRect(x-rr,y-rr,rr*2,rr*2)}
  else circle(c,x,y,1+a*.9,cfg.color)
 }
 // An occasional soft storm luminance pulse, not repeated flashing.
 if(style==="storm"&&detail){const phase=t%13.7;if(phase<.65){c.globalAlpha=.05*Math.sin(phase/.65*Math.PI);c.fillStyle="#ccdfff";c.fillRect(0,0,width,height)}}
 c.restore()
}
