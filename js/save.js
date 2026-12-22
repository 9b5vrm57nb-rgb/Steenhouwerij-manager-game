/* Steenhouwerij Manager – save.js
 * Nieuw spel, bewaren en laden.
 * Klassiek script: deelt de globale scope met de andere bestanden in js/ (zie index.html voor de volgorde).
 */
function newGame(leg){
 S={v:1,day:0,hour:0,cash:30000,rep:20,speed:1,paused:true,uid:1,
  stock:{arduin:15,marmer:0,graniet:0,zandsteen:0,kalksteen:0,kwartsiet:0,travertijn:0,onyx:0},
  incoming:[],machines:[],workers:[],cands:[],offers:[],jobs:[],up:{},loans:[],hist:[],weeks:[],log:[],led:[],week:{},prices:{},
  overtime:false,wage2:1,xp:0,lvl:1,ready:[],missions:[],cnt:{},streak:0,clients:{},inv:{turbo:1,energie:1},daily:{last:'',streak:0},crate:false,office:{hired:false,name:'',lvl:1,xp:0,wage:260,mk:0.1,max:5,buy:true,on:true,st:{offers:0,won:0,lost:0,val:0}},quarry:{owned:false,mat:'arduin',sell:true,veins:[]},rival:{name:'Steenhouwerij Van Rompaey',rep:25,cd:0,stolen:0},verSeen:VERSION,story:newStory(),rescue:false,evLast:[],osort:'nieuw',okan:false,ev:null,evDone:{},sound:true,backupAt:0,project:null,projOffer:null,projNext:0,gallery:[],tut:0,staff:{},stats:{done:0,rev:0,late:0,resto:0,broken:0},ach:{},boost:{},frost:0,over:false,tab:'overzicht',bank:{amt:20000,wk:52},buy:{mat:'arduin',sup:'groeve',qty:10},intro:true};
 S.legacy=leg||{pts:0,gen:1};S.cash+=1000*S.legacy.pts;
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
function save(){if(S)S.lastSeen=seenT;try{localStorage.setItem('steenhouwerij_v1',JSON.stringify(S));return true}catch(e){return false}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)save();else checkAway()});
addEventListener('pagehide',()=>save());
/* Op een gsm bevriest de browser een open spel op de achtergrond: bij terugkeer krijg je alsnog je opbrengst. */
function checkAway(){
 if(!S||document.hidden)return;
 const last=seenT;seenT=Date.now();if(seenT-last>=AWAY)offlineCheck(last);
}
/* Opnieuw beginnen (nieuw spel of na een faillissement): erfgoedpunten en generatie blijven behouden. */
function restart(){newGame(S.legacy)}
const legacyNote=()=>S.legacy.pts?`<p class="ok">Je ${S.legacy.pts} erfgoedpunten van vorige generaties blijf je behouden.</p>`:'';
function showBankrupt(){showModal('Failliet',`<p>Je kas staat op ${eur(S.cash)}. De bank trekt de stekker uit je steenhouwerij.</p><p>Je werkte ${S.stats.done} opdrachten af en haalde ${eur(S.stats.rev)} omzet.</p>${legacyNote()}`,[{l:'Nieuw spel',p:1,f:()=>{restart();render()}}])}
function loadLS(){try{const t=localStorage.getItem('steenhouwerij_v1');return t?JSON.parse(t):null}catch(e){return null}}
