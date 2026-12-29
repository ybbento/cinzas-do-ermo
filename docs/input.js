"use strict";
/* Presentation/input layer: standard Gamepad API, controller navigation, and multi-touch.
   No changes to profile storage, simulation timing, combat cooldowns or rewards. */
const CAMP_GROUPS={expedition:["contracts","oaths","challenges","campaign","events","endgame"],hunter:["characters","gear","sets","talents","specs","forge","weaponpaths","alchemy","relics"],settlement:["village","factions","war","trade","chronicle","prestige"],archive:["bestiary","world","night","legend","camp"]};
const PAD_BUTTON={dash:0,rune:1,heavy:2,skill:3,interact:4,potion:5,guard:6,map:8,pause:9,field:11,up:12,down:13,left:14,right:15};
const INPUT_KEY="cinzas-do-ermo-input-v1";
let activeInput="keyboard",inputPreference="auto",padMove={x:0,y:0},padIndex=null,padPrior=[],padKind="xbox",padRepeat={direction:null,at:0},padFocused=null,padConnected=false,padConnectionText="",controlsReturn="title";
function gamepadVector(x,y,deadzone=.2){x=Number.isFinite(x)?x:0;y=Number.isFinite(y)?y:0;const d=Math.hypot(x,y);if(d<=deadzone)return{x:0,y:0};const strength=Math.min(1,(d-deadzone)/(1-deadzone));return{x:x/d*strength,y:y/d*strength}}
function padPressed(pad,index){const v=pad.buttons?.[index];return typeof v==="number"?v>.5:!!(v?.pressed||v?.value>.5)}
function standardPads(pads){return Array.from(pads||[]).filter(p=>p&&p.connected!==false&&p.mapping==="standard")}
function padLabels(){return padKind==="ps"?{guard:"L2",heavy:"□",skill:"△",rune:"○",dash:"×",potion:"R1",interact:"L1",back:"○",map:"Share",pause:"Options"}:{guard:"LT",heavy:"X",skill:"Y",rune:"B",dash:"A",potion:"RB",interact:"LB",back:"B",map:"View",pause:"Menu"}}
function currentInput(){return inputPreference==="touch"?"touch":activeInput==="touch"&&inputPreference==="keyboard"?"keyboard":activeInput}
function setInput(kind){if(kind==="touch"&&inputPreference==="keyboard")kind="keyboard";if(activeInput===kind)return;activeInput=kind;if(kind!=="gamepad"){padMove={x:0,y:0};clearPadFocus()}if(kind!=="touch"){joy.x=joy.y=0;resetStick()}syncInputUI();if(kind==="gamepad"&&mode!=="playing")focusPadFirst()}
function syncInputUI(){
 const input=currentInput(),game=$("game"),labels=padLabels(),pad=activeInput==="gamepad",touching=input==="touch";
 game.dataset.input=input;game.dataset.navigation=pad?"gamepad":input;game.dataset.touch=String(touching);$("touchControls").classList.toggle("hidden",!touching||mode!=="playing");$("inputChip").textContent=pad?"Controle conectado":touching?"Toque":"Teclado e mouse";
 $("titlePrompt").textContent=pad?(padKind==="ps"?"× Confirmar · ○ Voltar · direcional":"A Confirmar · B Voltar · direcional"):touching?"Toque para escolher":"Mouse ou teclado · controle compatível";
 $("menuHint").textContent=pad?(padKind==="ps"?"L1 / R1 Abas · × Confirmar · ○ Voltar":"LB / RB Abas · A Confirmar · B Voltar"):touching?"Escolhe tua próxima caçada":"Esc Voltar · seleciona tua caçada";
 $("backKey").textContent=pad?labels.back:touching?"‹":"Esc";
 for(const [key,k] of [["Guard","C"],["Heavy","F"],["Skill","R"],["Rune","Q"],["Dash","␣"],["Potion","E"]]){const el=$("dock"+key).querySelector("kbd");if(el)el.textContent=pad?labels[key.toLowerCase()]:k}
 $("mapBtn").textContent=pad?labels.map:touching?"▣":"M";$("mapBtn").title=pad?labels.map+" · Mapa":touching?"Mapa":"M · Mapa";
 const hint=document.querySelector?.(".bottomhud>small");if(hint)hint.textContent=pad?"Analógico · Mover  |  "+labels.interact+" · Explorar  |  "+labels.map+" · Mapa  |  "+labels.pause+" · Pausa":"WASD · Mover  |  Espada automática  |  G · Explorar  |  M · Mapa  |  Esc · Pausa";
 $("inputPreference").value=inputPreference;if(typeof syncMobilePresentation==="function")syncMobilePresentation();if(mode==="choice"||mode==="story")choiceInputHints();
}
function setInputPreference(value){if(!["auto","touch","keyboard"].includes(value))return;inputPreference=value;try{localStorage.setItem(INPUT_KEY,value)}catch{}if(value==="touch"&&activeInput!=="gamepad")activeInput="touch";if(value==="keyboard"&&activeInput==="touch")activeInput="keyboard";if(value==="auto"&&activeInput!=="gamepad")activeInput=touch?"touch":"keyboard";syncInputUI()}
function showPadConnection(text){if(text===padConnectionText)return;padConnectionText=text;$("padStatus").textContent=text}
function initInput(){
 try{const saved=localStorage.getItem(INPUT_KEY);if(["auto","touch","keyboard"].includes(saved))inputPreference=saved}catch{}
 activeInput=(inputPreference==="touch"||inputPreference==="auto"&&touch)?"touch":"keyboard";syncInputUI();
 showPadConnection(typeof navigator.getGamepads==="function"?"Conecta um controle USB ou Bluetooth e aperta um botão.":"Este ambiente não disponibiliza a Gamepad API; teclado e toque continuam disponíveis.");
 $("inputPreference").addEventListener("change",e=>setInputPreference(e.target.value));if(typeof initMobilePreferences==="function")initMobilePreferences();
 $("game").addEventListener("pointerdown",e=>{if(e.pointerType==="touch"||e.pointerType==="pen")setInput("touch");else if(e.pointerType==="mouse"&&inputPreference!=="touch")setInput("keyboard")},true);
 document.addEventListener("fullscreenchange",()=>{$("fullscreenLabel").textContent=document.fullscreenElement?"Sair da tela cheia":"Tela cheia"});
}
async function toggleFullscreen(){try{if(document.fullscreenElement){await document.exitFullscreen?.()}else if(document.documentElement?.requestFullscreen){await document.documentElement.requestFullscreen()}else{notify("Tela cheia não disponível neste navegador.")}}catch{notify("Toca ou clica em Tela cheia para autorizar no navegador.")}}
function openControls(){controlsReturn=mode;setMode("controls")}
function closeControls(){setMode(controlsReturn==="paused"?"paused":controlsReturn==="menu"?"menu":"title")}
function groupForTab(tab){return Object.keys(CAMP_GROUPS).find(g=>CAMP_GROUPS[g].includes(tab))||"expedition"}
function syncCampSection(){const group=groupForTab(menuTab);document.querySelectorAll(".tabs").forEach(el=>el.dataset.group=group);document.querySelectorAll("[data-group-tab]").forEach(b=>{const active=b.dataset.groupTab===group;b.classList.toggle("active",active);b.setAttribute("aria-current",active?"page":"false")});$("journalBody").dataset.tab=menuTab}
function navigateGroup(group){if(!CAMP_GROUPS[group])return;if(group===groupForTab(menuTab))return;navigateJournal(CAMP_GROUPS[group][0])}
function cycleJournal(delta){const tabs=Object.values(CAMP_GROUPS).flat(),i=tabs.indexOf(menuTab);navigateJournal(tabs[(i+delta+tabs.length)%tabs.length]);const el=document.querySelector?.('[data-tab="'+menuTab+'"]');if(el)focusPad(el)}
function clearPadFocus(){padFocused?.classList.remove("pad-focus");padFocused=null}
function padScreen(){return ({title:"titleScreen",menu:"menu",controls:"controlsScreen",choice:"choiceScreen",story:"storyScreen",paused:"pauseScreen",result:"resultScreen"})[mode]}
function padTargets(){const id=padScreen();if(!id)return[];return Array.from($(id).querySelectorAll("button,select,summary,a[href]")).filter(el=>!el.disabled&&!el.hidden&&el.getClientRects?.().length&&el.getBoundingClientRect().width>0)}
function focusPad(el){if(!el)return;clearPadFocus();padFocused=el;el.classList.add("pad-focus");el.focus?.({preventScroll:true});el.scrollIntoView?.({block:"nearest",inline:"nearest",behavior:"instant"})}
function focusPadFirst(){const targets=padTargets();if(!targets.length)return;if(padFocused&&targets.includes(padFocused)){focusPad(padFocused);return}const requested=mode==="title"?$("playBtn"):mode==="menu"?document.querySelector?.('[data-tab="'+menuTab+'"]'):mode==="paused"?$("resumeBtn"):mode==="result"?$("retryBtn"):null;focusPad(targets.includes(requested)?requested:targets[0])}
function movePadFocus(dir){
 const targets=padTargets();if(!targets.length)return;if(!targets.includes(padFocused)){focusPadFirst();return}
 const from=padFocused.getBoundingClientRect(),x=from.left+from.width*.5,y=from.top+from.height*.5,vector={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[dir];let best=null,score=Infinity;
 for(const el of targets){if(el===padFocused)continue;const r=el.getBoundingClientRect(),dx=r.left+r.width*.5-x,dy=r.top+r.height*.5-y,forward=dx*vector[0]+dy*vector[1];if(forward<=4)continue;const cross=Math.abs(dx*vector[1]-dy*vector[0]);const candidate=forward+cross*2.65+cross*cross/(forward+15)*.3;if(candidate<score){best=el;score=candidate}}
 if(best){focusPad(best);return}
 const i=targets.indexOf(padFocused),delta=dir==="up"||dir==="left"?-1:1;focusPad(targets[(i+delta+targets.length)%targets.length])
}
function confirmPad(){
 const targets=padTargets();if(!targets.includes(padFocused))focusPadFirst();const el=padFocused;if(!el)return;
 if(el.tagName==="SELECT"&&el.id.startsWith("audio-")){cycleAudioVolume(el.id.slice(6));return}
 if(el.tagName==="SELECT"&&el.id==="visualPreference"){const opts=["auto","detailed","light"];setVisualPreference(opts[(opts.indexOf(visualPreference)+1)%opts.length]);return}
 if(el.tagName==="SELECT"&&typeof cycleMobilePreference==="function"&&cycleMobilePreference(el.id))return;
 if(el.tagName==="SELECT"&&el.id==="inputPreference"){const options=["auto","touch","keyboard"];setInputPreference(options[(options.indexOf(inputPreference)+1)%options.length]);return}
 const oldMode=mode,oldData={...el.dataset},oldRect=el.getBoundingClientRect();el.click?.();
 if(mode!==oldMode){clearPadFocus();focusPadFirst();return}
 const next=padTargets();if(next.includes(el)){focusPad(el);return}const match=next.find(b=>Object.keys(oldData).length&&Object.entries(oldData).every(([k,v])=>b.dataset[k]===v));if(match){focusPad(match);return}
 let nearest=null,dist=Infinity;for(const b of next){const rect=b.getBoundingClientRect(),d=Math.hypot(rect.left-oldRect.left,rect.top-oldRect.top);if(d<dist){dist=d;nearest=b}}focusPad(nearest);
}
function backPad(){if(mode==="menu")setMode("title");else if(mode==="controls")closeControls();else if(mode==="paused")setMode("playing");else if(mode==="story")closeStory();else if(mode==="result"){$("menuBtn").onclick()}clearPadFocus();if(mode!=="playing")focusPadFirst()}
function selectPadDirection(down,v){if(down[12])return"up";if(down[13])return"down";if(down[14])return"left";if(down[15])return"right";if(Math.max(Math.abs(v.x),Math.abs(v.y))<.45)return null;return Math.abs(v.x)>Math.abs(v.y)?v.x<0?"left":"right":v.y<0?"up":"down"}
function pollGamepad(now,sample){
 let pads;try{pads=sample===undefined?Array.from(navigator.getGamepads?.()||[]):Array.from(sample||[])}catch{pads=[]}
 const supported=standardPads(pads),pad=supported.find(p=>p.index===padIndex)||supported[0];
 if(!pad){
   const had=padConnected;padConnected=false;padIndex=null;padPrior=[];padMove={x:0,y:0};padRepeat={direction:null,at:0};
   if(had&&activeInput==="gamepad"){if(mode==="playing"){setMode("paused");notify("Controle desconectado. Caçada pausada.")}setInput(inputPreference==="touch"||touch&&inputPreference==="auto"?"touch":"keyboard")}
   if(typeof navigator.getGamepads==="function"||sample!==undefined)showPadConnection(pads.some(Boolean)?"Controle detectado sem mapeamento padrão; usa um compatível com a Gamepad API.":"Conecta um controle USB ou Bluetooth e aperta um botão.");return
 }
 const down=Array.from({length:17},(_,i)=>padPressed(pad,i)),v=gamepadVector(pad.axes?.[0],pad.axes?.[1]),used=down.some(Boolean)||Math.hypot(v.x,v.y)>.18;
 const kind=/playstation|dualshock|dualsense|sony|054c/i.test(pad.id||"")?"ps":"xbox";
 if(!padConnected||padIndex!==pad.index){padConnected=true;padIndex=pad.index;padPrior=down;padKind=kind;padRepeat={direction:null,at:0};padMove={x:0,y:0};showPadConnection("Controle padrão conectado · "+(kind==="ps"?"layout PlayStation":"layout Xbox / compatível"));if(used){setInput("gamepad");syncInputUI()}return}
 const previous=padPrior,just=i=>down[i]&&!previous[i];padPrior=down;
 if(used)setInput("gamepad");if(activeInput!=="gamepad"){padMove={x:0,y:0};return}
 if(kind!==padKind){padKind=kind;syncInputUI()}
 if(mode==="playing"){
   const dx=(down[15]?1:0)-(down[14]?1:0),dy=(down[13]?1:0)-(down[12]?1:0),m=Math.hypot(v.x+dx,v.y+dy);padMove={x:(v.x+dx)/Math.max(1,m),y:(v.y+dy)/Math.max(1,m)};
   if(just(PAD_BUTTON.pause)){setMode("paused");padMove={x:0,y:0};focusPadFirst();return}
   // Preserve facing for a dash pressed in the same frame as the movement stick.
   if(Math.hypot(padMove.x,padMove.y)>.1&&run?.player)run.player.lastDir={...padMove};
   if(just(PAD_BUTTON.guard))guardStart("gamepad");else if(!down[PAD_BUTTON.guard])guardRelease("gamepad");
   for(const [id,fn] of [["dash",dash],["rune",castRune],["heavy",()=>heavy(false)],["skill",charSkill],["interact",useSite],["potion",potion],["field",fieldUse],["map",toggleMap]]){if(mode==="playing"&&just(PAD_BUTTON[id]))fn()}
   return
 }
 padMove={x:0,y:0};
 if(just(9)){if(mode==="paused"){setMode("playing");clearPadFocus()}else if(mode==="menu"){start();clearPadFocus()}return}
 if(just(1)){backPad();return}
 if(mode==="menu"&&(just(4)||just(5))){cycleJournal(just(5)?1:-1);return}
 if(just(0)){confirmPad();return}
 const dir=selectPadDirection(down,v);if(!dir){padRepeat={direction:null,at:0};return}
 if(dir!==padRepeat.direction){padRepeat={direction:dir,at:now+310};movePadFocus(dir)}else if(now>=padRepeat.at){padRepeat.at=now+125;movePadFocus(dir)}
}
function syncPadMode(){padMove={x:0,y:0};padRepeat={direction:null,at:0};clearPadFocus();if(activeInput==="gamepad"&&mode!=="playing")requestAnimationFrame(()=>focusPadFirst())}
function touchAction(id,action){const b=$(id);let lastPress=-Infinity;b.addEventListener("pointerdown",e=>{if(e.pointerType!=="touch"&&e.pointerType!=="pen")return;e.preventDefault();lastPress=performance.now();action()});b.onclick=e=>{if(e&&performance.now()-lastPress<550&&e.detail!==0)return;action()}}
