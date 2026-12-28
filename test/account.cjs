// Test the actual account module against a small simulated Firebase SDK.
// No Firebase login, credentials, or cloud writes take place in this test.
const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const source=fs.readFileSync('docs/account.js','utf8').replace(/\bimport\(/g,'fakeImport(');
const base='cinzas-do-ermo-profile-v1';
const fresh=(marks=0)=>({version:7,up:{},marks});
async function boot({sdkUnavailable=false,config=true}={}){
 const nodes={},storage=new Map([[base,JSON.stringify(fresh(17))]]),remote=new Map(),decisions=[];
 let profile=fresh(17),uid='first',atTitle=true,denied=false;
 const node=k=>nodes[k]||=( {disabled:false,hidden:false,textContent:'',events:{},addEventListener(name,fn){this.events[name]=fn}} );
 const auth={currentUser:null};
 const snap=ref=>({exists:()=>remote.has(ref),data:()=>remote.get(ref)});
 const sdk={
  initializeApp:()=>({}), getAuth:()=>auth, getFirestore:()=>({}), setPersistence:async()=>{},
  inMemoryPersistence:{}, GoogleAuthProvider:class {},
  signInWithPopup:async()=>{auth.currentUser={uid};return{user:auth.currentUser}},
  signOut:async()=>{auth.currentUser=null},
  doc:(_db,collection,id)=>collection+'/'+id,
  getDocFromServer:async ref=>{if(denied)throw Object.assign(Error('hidden detail'),{code:'permission-denied'});return snap(ref)},
  serverTimestamp:()=>123,
  runTransaction:async (_db,fn)=>{if(denied)throw Object.assign(Error('hidden detail'),{code:'permission-denied'});let write;await fn({get:async ref=>snap(ref),set:(ref,data)=>write=[ref,data]});if(write)remote.set(...write)}
 };
 const cx={console,ERMO_FIREBASE_CONFIG:config?{apiKey:'test',authDomain:'test',projectId:'test',appId:'test'}:null,
  ermoGame:{atTitle:()=>atTitle,readProfile:()=>structuredClone(profile),newProfile:()=>fresh(),replaceProfile:p=>{assert(atTitle);profile=structuredClone(p);return true}},
  document:{getElementById:node},
  localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
  confirm:()=>{assert(decisions.length,'unexpected confirmation');return decisions.shift()},
  setTimeout:()=>1,clearTimeout:()=>{},fakeImport:async()=>{if(sdkUnavailable)throw Error('SDK unavailable');return sdk}
 };
 const running=vm.runInNewContext('(async()=>{'+source+'\n})()',cx);
 assert.equal(node('playBtn').disabled,false,'visitor play must work during SDK boot');
 await running;
 return{node,storage,remote,decisions,cx,auth,profile:()=>profile,setUid:s=>uid=s,setTitle:v=>atTitle=v,setDenied:v=>denied=v,click:async k=>node(k).events.click()};
}
(async()=>{
 const t=await boot();assert.equal(t.node('accountSign').disabled,false);
 t.decisions.push(true);await t.click('accountSign');assert.equal(t.profile().marks,17);assert.equal(t.remote.get('players/first').revision,1);
 assert.equal(t.node('accountSign').textContent,'Sair da conta Google');
 assert.equal(t.cx.ermoAccount.onSave(fresh(31)),true);await t.click('accountSync');assert.equal(JSON.parse(t.remote.get('players/first').payload).marks,31);assert.equal(t.remote.get('players/first').revision,2);
 assert.equal(JSON.parse(t.storage.get(base)).marks,17);await t.click('accountSign');assert.equal(t.profile().marks,17);
 t.setUid('second');t.decisions.push(false);await t.click('accountSign');assert.equal(t.profile().marks,0);assert.equal(t.remote.get('players/second').revision,1);
 await t.click('accountSign');t.setUid('first');await t.click('accountSign');assert.equal(t.profile().marks,31);
 t.remote.set('players/first',{payload:JSON.stringify(fresh(64)),revision:3});t.cx.ermoAccount.onSave(fresh(42));await t.click('accountSync');assert.match(t.node('accountStatus').textContent,/Outro dispositivo/);
 t.decisions.push(false);await t.click('accountSync');assert.equal(t.profile().marks,64);assert.equal(JSON.parse(t.storage.get(base)).marks,17);
 await t.click('accountSign');t.setDenied(true);await t.click('accountSign');assert.equal(t.profile().marks,17);assert.equal(t.auth.currentUser,null);assert.match(t.node('accountStatus').textContent,/Não foi possível abrir/);assert.match(t.node('accountStatus').textContent,/Código: permission-denied/);assert(!t.node('accountStatus').textContent.includes('hidden detail'));
 t.setTitle(false);await t.click('accountSign');assert.equal(t.auth.currentUser,null);
 const fallback=await boot({sdkUnavailable:true});assert.equal(fallback.node('accountSign').disabled,true);assert.equal(fallback.node('playBtn').disabled,false);
 const unset=await boot({config:false});assert.equal(unset.node('accountSign').disabled,true);assert.equal(unset.node('playBtn').disabled,false);
 console.log('PASS contas (SDK simulado): visitante durante boot e falha, cadastro, sincronização, isolamento entre perfis, conflito, logout e erro de acesso.');
})().catch(err=>{console.error(err);process.exitCode=1});
