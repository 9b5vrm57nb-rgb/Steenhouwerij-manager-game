/* Steenhouwerij Manager – save.js
 * Nieuw spel, bewaren en laden.
 * Klassiek script: deelt de globale scope met de andere bestanden in js/ (zie index.html voor de volgorde).
 */
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
function newGame(leg){
 S={v:1,gid:newId(),/* spellen die de speler zelf heeft losgelaten: die mogen in iCloud vervangen worden */cloudSkips:S?[...(S.cloudSkips||[]),S.gid||''].slice(-8):[],rem:false,day:0,hour:0,cash:30000,rep:20,speed:1,paused:true,uid:1,
  stock:{arduin:15,marmer:0,graniet:0,zandsteen:0,kalksteen:0,kwartsiet:0,travertijn:0,onyx:0},
  incoming:[],machines:[],workers:[],cands:[],offers:[],jobs:[],up:{},loans:[],hist:[],weeks:[],log:[],led:[],week:{},prices:{},
  overtime:false,wage2:1,xp:0,lvl:1,ready:[],missions:[],cnt:{},streak:0,clients:{},inv:{turbo:1,energie:1},daily:{last:'',streak:0},crate:false,office:{hired:false,name:'',lvl:1,xp:0,wage:260,mk:0.1,max:5,buy:true,on:true,st:{offers:0,won:0,lost:0,val:0}},quarry:{owned:false,mat:'arduin',sell:true,veins:[]},rival:{name:'Steenhouwerij Van Rompaey',rep:25,cd:0,stolen:0},ppl:{d:0,next:9,last:[]},bond:[],wall:[],tabs:[],tabNew:[],st:newStats(),vol:{...VOL0},diff:'gewoon',diffSet:false,fam:pick(LN),boss:null,tree:[],heirs:null,wk:null,cups:[],verSeen:VERSION,vib:true,story:newStory(),rescue:false,evLast:[],osort:'nieuw',okan:false,ev:null,evDone:{},sound:true,backupAt:0,project:null,projOffer:null,projNext:0,gallery:[],tut:0,staff:{},stats:{done:0,rev:0,late:0,resto:0,broken:0},ach:{},boost:{},frost:0,over:false,tab:'overzicht',bank:{amt:20000,wk:52},buy:{mat:'arduin',sup:'groeve',qty:10},intro:true};
 S.legacy=leg||{pts:0,gen:1};S.boss=newPerson('');wk();checkTabs(true);S.cash+=1000*S.legacy.pts;
 for(const k in MATS)S.prices[k]=1;
 addMachine('zaag');addMachine('kant');addMachine('polijst');
 S.workers.push(mkWorker('Allround',{zagen:2,polijsten:2,kappen:1,plaatsen:1},'Jan Peeters'));
 S.workers.push(mkWorker('Polijster',{zagen:1,polijsten:3},'Sofie Maes'));
 genCands();
 for(let i=0;i<4;i++)genOffer(true);
 fillMissions();
 log('Welkom in je eigen steenhouwerij! Neem je eerste aanvragen aan.','');
}
/* Laatste moment waarop de speler het spel zag of het echt liep; alles daarna telt als "weg". */
const AWAY=10*60000;let seenT=Date.now();
const LS_KEY='steenhouwerij_v1';
/* Tweede bewaarplaats (IndexedDB), voor als de browser localStorage wist of vol is. */
let dbP=null;
function openDB(){
 return dbP??=new Promise((ok,no)=>{const r=indexedDB.open('steenhouwerij',1);r.onupgradeneeded=()=>r.result.createObjectStore('spel');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);r.onblocked=()=>no(new Error('bezet'))});
}
const hasDB=()=>{try{return typeof indexedDB!=='undefined'&&!!indexedDB}catch(e){return false}};
function saveDB(text){
 if(!hasDB())return;
 openDB().then(db=>{db.transaction('spel','readwrite').objectStore('spel').put(text,LS_KEY)}).catch(()=>{dbP=null});
}
/* Leest de tweede kopie. Duurt het te lang of lukt het niet, dan gaan we zonder verder. */
function loadDB(){
 if(!hasDB())return Promise.resolve(null);
 return Promise.race([
  openDB().then(db=>new Promise(ok=>{const r=db.transaction('spel').objectStore('spel').get(LS_KEY);r.onsuccess=()=>{try{ok(r.result?JSON.parse(r.result):null)}catch(e){ok(null)}};r.onerror=()=>ok(null)})),
  new Promise(ok=>setTimeout(()=>ok(null),1500))
 ]).catch(()=>null);
}
const isSave=d=>!!d&&d.v===1&&Array.isArray(d.workers);
/* Kies de recentste van de twee; bij gelijke stand wint localStorage. */
function newestSave(a,b){a=isSave(a)?a:null;b=isSave(b)?b:null;return a&&b?((b.lastSeen||0)>(a.lastSeen||0)?b:a):a||b}
function save(){
 if(!S)return false;
 S.lastSeen=seenT;const t=JSON.stringify(S);saveDB(t);saveNative(t);
 try{localStorage.setItem(LS_KEY,t);return true}catch(e){return hasDB()}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)save();else checkAway()});
addEventListener('pagehide',()=>save());
/* Op een gsm bevriest de browser een open spel op de achtergrond: bij terugkeer krijg je alsnog je opbrengst. */
function checkAway(){
 if(!S||document.hidden)return;
 const last=seenT;seenT=Date.now();if(seenT-last>=AWAY)offlineCheck(last);
}
/* Opnieuw beginnen (nieuw spel of na een faillissement): erfgoedpunten en generatie blijven behouden. */
function restart(){
 const {tabs,wall,tree,boss,fam,cups,wk,diff,sound,vol,vib,rem,verSeen}=S;
 newGame(S.legacy);Object.assign(S,{tabs,wall,tree,boss,fam,cups,wk,sound,vol,vib,rem,verSeen});setDiff(diff);
}
const legacyNote=()=>S.legacy.pts?`<p class="ok">Je ${S.legacy.pts} erfgoedpunten van vorige generaties blijf je behouden.</p>`:'';
function showBankrupt(){showModal('Failliet',`<p>Je kas staat op ${eur(S.cash)}. De bank trekt de stekker uit je steenhouwerij.</p><p>Je werkte ${S.stats.done} opdrachten af en haalde ${eur(S.stats.rev)} omzet.</p>${legacyNote()}`,[{l:'Nieuw spel',p:1,f:startOver}])}
function loadLS(){try{const t=localStorage.getItem(LS_KEY);return t?JSON.parse(t):null}catch(e){return null}}
