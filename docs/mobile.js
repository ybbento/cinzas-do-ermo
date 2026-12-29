"use strict";
/* Compact HUD: no lost objectives. Large, paused expedition ledger works with
   touch, keyboard and standard gamepad. No writes to the player profile. */
const COMPACT_QUERY="(max-width: 600px), (orientation: landscape) and (max-height: 550px)";
function compactViewport(){return matchMedia(COMPACT_QUERY).matches}
function updateCompactAlert(r){
 const urgent=r.warMission?warStatus(r):r.night?.boss?nightHUD(r):r.frontier?.active||r.frontier?.inside?$("frontierHud").textContent:
   r.settlement?.activeEvent?$("eventHud").textContent:
   r.depths?.trial||r.expedition?.trial?$("exploreText").textContent:
   r.rare&&!r.rare.won&&!r.rare.failed?$("rareHud").textContent:oathHUD(r)||nightHUD(r);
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

// v1.5.2 — device-specific presentation only. Do not synchronize these settings
// to Firebase or change the saved character/contract profile.
const MOBILE_PREFS_KEY="cinzas-do-ermo-mobile-v1";
const MOBILE_DEFAULTS=Object.freeze({hud:"essential",hand:"left",size:"normal",opacity:"normal"});
const MOBILE_OPTIONS=Object.freeze({hud:["essential","full"],hand:["left","right"],size:["small","normal","large"],opacity:["soft","normal","solid"]});
const MOBILE_SELECTS={mobileHud:"hud",mobileHand:"hand",mobileSize:"size",mobileOpacity:"opacity"};
let mobilePreferences={...MOBILE_DEFAULTS},mobileChoiceIndex=0;
function normalizeMobilePreferences(data){
 const out={...MOBILE_DEFAULTS};for(const key of Object.keys(out))if(MOBILE_OPTIONS[key].includes(data?.[key]))out[key]=data[key];return out;
}
function applyMobilePreferences(){
 const game=$("game");for(const [key,value] of Object.entries(mobilePreferences))game.dataset["mobile"+key[0].toUpperCase()+key.slice(1)]=value;
 for(const [id,key] of Object.entries(MOBILE_SELECTS)){const el=$(id);if(el)el.value=mobilePreferences[key]}
}
function saveMobilePreferences(){
 applyMobilePreferences();try{localStorage.setItem(MOBILE_PREFS_KEY,JSON.stringify(mobilePreferences))}catch{}
}
function setMobilePreference(key,value){
 if(!Object.hasOwn(MOBILE_OPTIONS,key)||!MOBILE_OPTIONS[key].includes(value))return false;
 mobilePreferences={...mobilePreferences,[key]:value};saveMobilePreferences();return true;
}
function cycleMobilePreference(id){
 const key=MOBILE_SELECTS[id];if(!Object.hasOwn(MOBILE_SELECTS,id))return false;
 const opts=MOBILE_OPTIONS[key];return setMobilePreference(key,opts[(opts.indexOf(mobilePreferences[key])+1)%opts.length]);
}
function initMobilePreferences(){
 try{mobilePreferences=normalizeMobilePreferences(JSON.parse(localStorage.getItem(MOBILE_PREFS_KEY)||"null"))}catch{mobilePreferences={...MOBILE_DEFAULTS}}
 applyMobilePreferences();
 for(const [id,key] of Object.entries(MOBILE_SELECTS))$(id)?.addEventListener("change",e=>setMobilePreference(key,e.target.value));
 if($("mobileReset"))$("mobileReset").onclick=()=>{mobilePreferences={...MOBILE_DEFAULTS};saveMobilePreferences()};
 syncMobilePresentation();
 addEventListener("resize",()=>{if(joy.id!==null){joy.x=joy.y=0;resetStick();}syncMobilePresentation();});
}
function mobileChoiceEnabled(){
 return !!$("mobileChoice")&&compactViewport()&&currentInput()==="touch"&&activeInput!=="gamepad";
}
function syncMobilePresentation(){
 const pager=$("mobileChoice");if(!pager)return;
 const enabled=mobileChoiceEnabled(),game=$("game"),wasEnabled=game.dataset.mobileChoice==="true";game.dataset.mobileChoice=String(enabled);
 // All original cards remain unchanged; the desktop/controller choices restore
 // themselves if the input or orientation changes mid-selection.
 if(mode==="choice"&&enabled&&!wasEnabled&&$("mobileChoiceNav").childNodes.length)showMobileChoice(mobileChoiceIndex);
}
function prepareMobileChoices(picks){
 const nav=$("mobileChoiceNav");if(!nav||!$("mobileChoiceConfirm"))return;
 mobileChoiceIndex=0;nav.replaceChildren();
 for(const [i,d] of picks.entries()){
   const b=document.createElement("button");b.type="button";b.className="mobile-choice-tab";
   b.textContent=(i+1)+" · "+d.name;b.setAttribute("aria-pressed","false");
   b.onclick=()=>{if(mode==="choice")showMobileChoice(i)};nav.append(b);
 }
 $("mobileChoiceConfirm").disabled=!picks.length;
 $("mobileChoiceConfirm").onclick=()=>{
   if(mode!=="choice"||!mobileChoiceEnabled())return;
   const card=$("choiceCards").childNodes[mobileChoiceIndex];
   if(card&&!$("mobileChoiceConfirm").disabled)card.onclick();
 };
 if(picks.length)showMobileChoice(0);
}
function showMobileChoice(index){
 const nav=$("mobileChoiceNav"),preview=$("mobileChoicePreview"),scroll=$("mobileChoiceScroll"),confirm=$("mobileChoiceConfirm"),source=$("choiceCards").childNodes[index];
 if(!nav||!preview||!scroll||!confirm||!source)return;
 // Previewing or switching cards never spends a level. Only the distinct
 // confirmation button invokes the original, validated choice callback.
 mobileChoiceIndex=index;
 for(const [i,b] of Array.from(nav.childNodes).entries())b.setAttribute("aria-pressed",String(i===index));
 preview.className="choice mobile-preview-card"+(source.className.includes(" evo")?" evo":"");preview.dataset.family=source.dataset.family;
 preview.innerHTML=source.innerHTML;
 preview.querySelector?.(".choice-confirm")?.remove?.();preview.querySelector?.(".choice-key")?.remove?.();
 confirm.textContent=source.className.includes(" evo")?"Despertar evolução":"Escolher melhoria";
 confirm.disabled=false;scroll.scrollTop=0;
}
