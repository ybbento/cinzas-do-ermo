// Firebase authentication and account-isolated game saves.
// No network calls until the deployment owner configures the public Firebase app.
const config=globalThis.ERMO_FIREBASE_CONFIG;
const game=globalThis.ermoGame;
const sign=document.getElementById("accountSign"), status=document.getElementById("accountStatus"),
      sync=document.getElementById("accountSync"), play=document.getElementById("playBtn");
const maxChars=300000, base="cinzas-do-ermo-profile-v1";
let service=null, active=null, revision=0, pending=null, timer=null, inFlight=null, blocked=false, changing=false;
const report=t=>{status.textContent=t};
// Expose only a whitelisted error code, never an error payload, token or UID.
function errorCode(err){
 const raw=typeof err?.code==="string"?err.code:
  ["invalid-save","profile-switch","permission-denied","unavailable","not-found","save-conflict"].includes(err?.message)?err.message:"unknown";
 return /^[a-z0-9/-]{1,64}$/.test(raw)?raw:"unknown";
}
function cloudError(err){
 const code=errorCode(err);
 const hint={
  "permission-denied":"O Firestore recusou o acesso. Confere as regras publicadas para a coleção players.",
  "unauthenticated":"O Firestore não reconheceu tua sessão Google. Tenta entrar novamente.",
  "not-found":"Banco não encontrado. Confere o Firestore (default) do projeto.",
  "unavailable":"Firestore indisponível. Confere a internet e tenta novamente.",
  "deadline-exceeded":"O Firestore demorou a responder. Tenta novamente.",
  "resource-exhausted":"A cota do Firestore foi atingida. Tenta mais tarde.",
  "failed-precondition":"O Firestore precisa de uma configuração adicional. Confere o console.",
  "invalid-save":"O save online não está no formato esperado.",
  "profile-switch":"O perfil só pode ser aberto no menu principal."
 }[code]||"Não foi possível comunicar com o Firestore.";
 return hint+" (Código: "+code+")";
}
function authError(err){
 const code=errorCode(err);
 return ({
  "auth/popup-blocked":"A janela Google foi bloqueada. Permite pop-ups e tenta de novo.",
  "auth/popup-closed-by-user":"Entrada cancelada.",
  "auth/cancelled-popup-request":"Entrada cancelada.",
  "auth/unauthorized-domain":"O domínio do jogo não está autorizado no Firebase Authentication.",
  "auth/operation-not-allowed":"O método Google não está ativado no Firebase Authentication.",
  "auth/network-request-failed":"Sem comunicação com o Google. Confere tua internet."
 }[code]||"Entrada Google indisponível.")+" (Código: "+code+")";
}
const cacheKey=uid=>base+":google:"+uid;
const draftKey=uid=>cacheKey(uid)+":draft";
function read(key){try{return JSON.parse(localStorage.getItem(key)||"null")}catch{return null}}
function write(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}}
function valid(p){return p&&[1,2,3,4,5,6,7].includes(p.version)&&p.up&&typeof p.up==="object"}
function parse(s){try{const p=JSON.parse(s);return valid(p)?p:null}catch{return null}}
function setBusy(on){changing=on;sign.disabled=on;play.disabled=on;sync.disabled=on}
function showState(){
 sign.textContent=active?"Sair da conta Google":"Entrar com Google";
 sync.hidden=!active;sync.disabled=changing;
}
function saveLocal(p){
 if(!active)return false;
 const json=JSON.stringify(p);
 const localOK=write(cacheKey(active.uid),p);
 if(json.length>maxChars){report("Perfil grande demais para a nuvem. Exporta uma cópia no Arquivo.");return true}
 pending=json;write(draftKey(active.uid),{revision,payload:json});
 report(blocked?"Conflito de sincronização · usa Sincronizar":localOK?"Progresso local salvo · sincronizando…":"Armazenamento local indisponível · tentando salvar na nuvem…");
 clearTimeout(timer);if(!blocked)timer=setTimeout(()=>flush(),1800);
 return true;
}
globalThis.ermoAccount={onSave:saveLocal,onTitle:()=>{if(active&&pending&&!blocked)flush()}};
async function flush(){
 if(!active||!pending||blocked)return !pending;
 if(inFlight){await inFlight;return pending&&!blocked?flush():!pending}
 const uid=active.uid, json=pending, expected=revision, db=service.db;
 const ref=service.doc(db,"players",uid);
 inFlight=(async()=>{
   try{
     await service.runTransaction(db,async tx=>{
       const snapshot=await tx.get(ref);
       const actual=snapshot.exists()?snapshot.data().revision:0;
       if(actual!==expected)throw new Error("save-conflict");
       tx.set(ref,{payload:json,revision:expected+1,updatedAt:service.serverTimestamp()});
     });
     if(active?.uid!==uid)return false;
     revision=expected+1;
     if(pending===json){pending=null;try{localStorage.removeItem(draftKey(uid))}catch{}}
     else write(draftKey(uid),{revision,payload:pending});
     report(pending?"Sincronizando progresso…":"Progresso sincronizado com Google");
     return true;
   }catch(err){
     if(active?.uid===uid){
       blocked=err.message==="save-conflict";
       report(blocked?"Outro dispositivo atualizou teu perfil. Usa Sincronizar.":cloudError(err)+" Teu progresso ficou neste aparelho.");
     }
     return false;
   }
 })();
 const ok=await inFlight;inFlight=null;
 if(ok&&pending&&!blocked)return flush();return ok&&!pending;
}
async function loadAccount(user){
 if(!user||!game.atTitle())return;
 setBusy(true);
 const guestBefore=game.readProfile();let switched=false;
 try{
   report("Google autenticado · abrindo o perfil no Firestore…");
   const snap=await service.getDocFromServer(service.doc(service.db,"players",user.uid));
   const remote=snap.exists()?snap.data():null;
   let data=remote?parse(remote.payload):null;
   if(remote&&(!data||!Number.isInteger(remote.revision)||remote.revision<1))throw new Error("invalid-save");
   const draft=read(draftKey(user.uid));
   revision=remote?.revision||0; pending=null; blocked=false;
   if(draft&&parse(draft.payload)){
     if(draft.revision===revision||confirm("Há um progresso local pendente e outro na nuvem. Usar o progresso deste aparelho? Cancelar mantém a nuvem e preserva o rascunho local em uma cópia.")){
       data=parse(draft.payload);pending=draft.payload;
     }else{
       write(cacheKey(user.uid)+":backup:"+Date.now(),parse(draft.payload));
       try{localStorage.removeItem(draftKey(user.uid))}catch{}
     }
   }
   if(!data){
     const guest=game.readProfile();
     data=confirm("Conta nova. Importar teu progresso de visitante deste navegador? Cancelar começa uma nova jornada.")?guest:game.newProfile();
     pending=JSON.stringify(data);
   }
   active=user;
   if(!game.replaceProfile(data))throw new Error("profile-switch");
   switched=true;write(cacheKey(user.uid),data);
   if(pending){write(draftKey(user.uid),{revision,payload:pending});await flush()}
   showState();if(!pending)report("Conta Google conectada · progresso sincronizado");
 }catch(err){
   active=null; pending=null; blocked=false;revision=0;
   if(switched&&game.atTitle())game.replaceProfile(guestBefore);
   report("Não foi possível abrir o perfil online. "+cloudError(err)+" Teu progresso de visitante está preservado.");
   try{await service.signOut(service.auth)}catch{}
 }finally{setBusy(false);showState()}
}
async function resolveSync(){
 if(!active||!game.atTitle())return;
 setBusy(true);
 try{
   if(blocked){
     const uid=active.uid;
     const snapshot=await service.getDocFromServer(service.doc(service.db,"players",uid));
     const remote=snapshot.exists()?snapshot.data():null;
     if(!remote||!parse(remote.payload)||!Number.isInteger(remote.revision))throw new Error("invalid-save");
     if(confirm("Outro aparelho salvou depois de ti. Substituir o progresso online pelo progresso deste aparelho? Cancelar mantém o progresso online e guarda uma cópia local.")){
       revision=remote.revision;blocked=false;
     }else{
       write(cacheKey(uid)+":backup:"+Date.now(),game.readProfile());
       game.replaceProfile(parse(remote.payload));write(cacheKey(uid),parse(remote.payload));
       revision=remote.revision;blocked=false;pending=null;
       try{localStorage.removeItem(draftKey(uid))}catch{}
       report("Progresso online carregado; cópia anterior preservada neste aparelho.");
     }
   }
   if(pending)await flush();else if(!blocked)report("Progresso sincronizado com Google");
 }catch(err){report("Não foi possível sincronizar. "+cloudError(err))}
 finally{setBusy(false);showState()}
}
async function signClick(){
 if(changing||!service||!game.atTitle())return;
 if(active){
   setBusy(true);
   try{
     const ok=await flush();
     if(!ok&&!confirm("Há progresso ainda não sincronizado. Sair mesmo assim? A cópia fica neste aparelho e será oferecida no próximo acesso.")){return}
     await service.signOut(service.auth);
     active=null;pending=null;revision=0;blocked=false;clearTimeout(timer);
     game.replaceProfile(read(base)||game.newProfile());report("Modo visitante · progresso salvo neste navegador");
   }catch{report("Não foi possível sair. Tenta novamente.")}
   finally{setBusy(false);showState()}
 }else{
   setBusy(true);
   try{
     const result=await service.signInWithPopup(service.auth,new service.GoogleAuthProvider());
     await loadAccount(result.user);
   }catch(err){
     report(authError(err)+" Tu podes jogar como visitante.");
     try{await service.signOut(service.auth)}catch{}
   }finally{setBusy(false);showState()}
 }
}
sign.addEventListener("click",signClick);sync.addEventListener("click",resolveSync);
if(!config?.apiKey||!config?.authDomain||!config?.projectId||!config?.appId){
 sign.disabled=true;report("Modo visitante · o login Google aguarda ativação pelo administrador.");
}else{
 // A slow or blocked SDK must never prevent playing as a visitor.
 sign.disabled=true;sync.disabled=true;report("Conectando ao serviço de contas… · visitante disponível");
 try{
   const version="12.8.0", baseUrl="https://www.gstatic.com/firebasejs/"+version+"/";
   const [app,auth,db]=await Promise.all([import(baseUrl+"firebase-app.js"),import(baseUrl+"firebase-auth.js"),import(baseUrl+"firebase-firestore.js")]);
   const client=app.initializeApp(config);
   service={...auth,...db,auth:auth.getAuth(client),db:db.getFirestore(client)};
   // Use an explicit sign-in on each browser session; no profile switch during an active run.
   await auth.setPersistence(service.auth,auth.inMemoryPersistence);
   if(service.auth.currentUser)await auth.signOut(service.auth);
   report("Modo visitante · entra com Google para sincronizar teu progresso");
   setBusy(false);showState();
 }catch{setBusy(false);sign.disabled=true;report("Serviço de contas indisponível · modo visitante")}
}
