"use strict";
/* Compact HUD: no lost objectives. Large, paused expedition ledger works with
   touch, keyboard and standard gamepad. No writes to the player profile. */
const COMPACT_QUERY="(max-width: 600px), (orientation: landscape) and (max-height: 550px)";
function compactViewport(){return matchMedia(COMPACT_QUERY).matches}
function updateCompactAlert(r){
 const urgent=r.frontier?.active||r.frontier?.inside?$("frontierHud").textContent:
   r.settlement?.activeEvent?$("eventHud").textContent:
   r.depths?.trial||r.expedition?.trial?$("exploreText").textContent:
   r.rare&&!r.rare.won&&!r.rare.failed?$("rareHud").textContent:"";
 const el=$("compactAlert");if(el&&el.textContent!==urgent)el.textContent=urgent;
}
function refreshExpeditionLedger(){
 if(!run||!$("ledgerMap")||!$("ledgerFacts"))return;
 // Read the same HUD fields used during the run, so conditions cannot diverge.
 if(run.expedition)run.expedition.mapDirty=true;updateHud();
 const can=$("ledgerMap"),source=$("minimap"),c=can.getContext("2d");
 if(c?.drawImage){c.clearRect(0,0,can.width,can.height);c.drawImage(source,0,0,can.width,can.height)}
 $("ledgerMapLegend").textContent=[$("exploreText").textContent,$("mapLegend").textContent].filter(Boolean).join(" · ");
 const entries=[
  ["Contrato",["contractHud","objective","questHud"]],
  ["Região",["worldHud","bountyHud","frontierHud"]],
  ["Eventos e rastros",["eventHud","rareHud","depthHud"]],
  ["Vigia",["charHud","hpText","levelText","killsText","xpText"]],
  ["Combate",["guardStyle","comboText","guardEnergy","combatFeedback","resistHud"]],
  ["Preparações",["oilHud","setHud","relicHud"]],
  ["Chefe",run.enemies.some(e=>e.isBoss&&!e.dead)?["bossName","bossHealth","bossWeak","bossPostureText"]:[]]
 ];
 const facts=$("ledgerFacts");facts.replaceChildren();
 function section(title,lines){
   const valid=lines.filter(Boolean);if(!valid.length)return;
   const block=document.createElement("section"),head=document.createElement("h3");
   head.textContent=title;block.append(head);
   for(const line of valid){const p=document.createElement("p");p.textContent=line;block.append(p)}
   facts.append(block);
 }
 const prefix={hpText:"Vida: ",xpText:"Experiência: ",guardEnergy:"Fôlego: ",comboText:"Combo: ",bossHealth:"Vida do chefe: "};
 for(const [title,ids] of entries)section(title,ids.filter(id=>!$(id).hidden&&$(id).textContent.trim()).map(id=>(prefix[id]||"")+$(id).textContent.trim()));
 section("Poderes",UPG.filter(x=>run.up[x.id]).map(x=>x.name+" · "+run.up[x.id]));
 const field=run.field,tool=field?.tool&&FIELD_RECIPES[field.tool],mutation=field?.mutation&&FIELD_RECIPES[field.mutation];
 section("Alquimia de campo",[tool?tool.name+" · "+field.charges+" usos restantes":"Sem utensílio",mutation?mutation.name:""]);
 section("Ingredientes recolhidos",Object.entries(run.loot).filter(([,n])=>n>0).map(([id,n])=>MATERIALS[id].name+" × "+n));
}
function openExpeditionLedger(){
 if(mode!=="playing"||!run||!$("expeditionLedger"))return;
 setMode("paused");$("expeditionLedger").open=true;
 // Scroll is deliberately left at the top; the return button is always first.
 $("pauseScreen").scrollTop=0;
}

function setCompactPrep(open){
 $("menu").dataset.prepOpen=String(!!open);
 const button=$("campPrepToggle");if(!button)return;button.setAttribute("aria-expanded",String(!!open));
 button.textContent=open?"Ocultar preparo":"Preparação";
}
