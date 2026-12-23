/* Steenhouwerij Manager – main.js
 * Invoer, spellus en opstarten.
 * Klassiek script: deelt de globale scope met de andere bestanden in js/ (zie index.html voor de volgorde).
 */
function menu(on){document.body.classList.toggle('menu',on);$('#burger').setAttribute('aria-expanded',on);if(on)$('#tabs .on')?.focus()}
$('#burger').addEventListener('click',()=>menu(!document.body.classList.contains('menu')));
$('#dbg').addEventListener('click',()=>menu(false));
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
document.addEventListener('click',e=>{
 lastPt={x:e.clientX||innerWidth/2,y:e.clientY||innerHeight/2};
 if(!S)return;/* het spel is nog aan het laden */
 const b=e.target.closest('[data-a]');
 if(b&&!b.disabled){
  if(b.dataset.a==='trainSel'){const sel=document.getElementById('tr'+b.dataset.id);if(sel&&sel.value){act('train',{id:b.dataset.id,k:sel.value})}return}
  if(b.dataset.a==='mentorSel'){const sel=document.getElementById('mn'+b.dataset.id);if(sel&&sel.value){const[m,k]=sel.value.split(':');act('mentor',{id:b.dataset.id,m,k})}return}
  act(b.dataset.a,b.dataset);
 }
 const s=e.target.closest('[data-s]');
 if(s){const v=+s.dataset.s;if(v===0)S.paused=true;else{S.paused=false;S.speed=v}render(true)}
});
document.addEventListener('change',e=>{
 if(e.target.dataset?.vol)tryVol(e.target.dataset.vol);
 if(e.target.id==='bMat'){S.buy.mat=e.target.value;if(e.target.value==='arduin')S.buy.sup='groeve';else if(S.buy.sup==='groeve')S.buy.sup='groothandel';e.target.blur();render(true)}
 if(e.target.id==='bSup'){S.buy.sup=e.target.value;e.target.blur();render(true)}
 if(e.target.id==='ofOn'){S.office.on=e.target.value==='1';e.target.blur();render(true)}
 if(e.target.id==='ofMk'){S.office.mk=+e.target.value;e.target.blur();render(true)}
 if(e.target.id==='ofMax'){S.office.max=+e.target.value;e.target.blur();render(true)}
 if(e.target.id==='ofBuy'){S.office.buy=e.target.value==='1';e.target.blur();render(true)}
 if(e.target.id==='qSell'){S.quarry.sell=e.target.value==='1';e.target.blur();render(true)}
 if(e.target.id==='qMat'){S.quarry.mat=e.target.value;e.target.blur();render(true)}
 if(e.target.id==='famN'){S.fam=e.target.value.trim().slice(0,24)||S.fam;e.target.blur();render(true)}
 if(e.target.id==='oSort'){S.osort=e.target.value;e.target.blur();render(true)}
 if(e.target.id==='lAmt'){S.bank.amt=+e.target.value;e.target.blur();render(true)}
 if(e.target.id==='lWk'){S.bank.wk=+e.target.value;e.target.blur();render(true)}
 if(e.target.id==='bkFile'){const f=e.target.files[0];if(f)f.text().then(importText,()=>importText(''));e.target.value=''}
 if(e.target.id==='bQty')e.target.value=S.buy.qty;
});
/* Niet hertekenen bij het typen van een aantal: anders verdwijnt de knop Bestellen onder je vinger. */
document.addEventListener('input',e=>{
 if(e.target.dataset?.vol)setVol(e.target.dataset.vol,e.target.value);
 if(e.target.id==='bQty'){S.buy.qty=clamp(Math.round(+e.target.value||1),1,200);const t=$('#bTot');if(t)t.textContent=buyTotal()}
});
document.addEventListener('pointerdown',e=>{if(e.target.closest('#main'))interacting=true},true);
document.addEventListener('pointerup',()=>setTimeout(()=>interacting=false,30),true);
document.addEventListener('pointercancel',()=>interacting=false,true);
document.addEventListener('keydown',e=>{if(e.key!==' '||modalOpen||!S)return;if(e.target.closest?.('input,select,textarea,button')&&!e.target.closest('.spd'))return;e.preventDefault();S.paused=!S.paused;header()});

function loop(){
 checkAway();
 if(S&&!S.paused&&!S.over&&!modalOpen){
  tick();tickN++;if(Date.now()-seenT<AWAY)seenT=Date.now();
  const live=['overzicht','productie','personeel','machines'].includes(S.tab);
  if((live&&tickN%2===0)||tickN%6===0)render();else header();
 }
 audioTick();
 setTimeout(loop,S&&!S.paused?Math.round(650/S.speed):250);
}
/* Oude saves aanvullen met velden die er later bij kwamen. */
function migrate(){
 S.gid??=newId();S.cloudSkips??=[];S.rem??=false;S.vib??=true;S.verSeen??='';S.backupAt??=0;S.story??=newStory();S.rescue??=false;S.evLast??=[];S.osort??='nieuw';S.okan??=false;S.project??=null;S.projOffer??=null;S.projNext??=0;S.gallery??=[];for(const k in MATS){S.stock[k]??=0;S.prices[k]??=1}
 if(!S.bank)S.bank={amt:20000,wk:52};S.xp??=0;S.lvl??=1;S.ready??=[];S.missions??=[];S.cnt??={};S.streak??=0;S.clients??={};S.inv??={};S.daily??={last:'',streak:0};S.crate??=false;S.staff??={};S.office??={hired:false,name:'',lvl:1,xp:0,wage:260,mk:0.1,max:5,buy:true,on:true,st:{offers:0,won:0,lost:0,val:0}};S.quarry??={owned:false,mat:'arduin',sell:true,veins:[]};migrateQuarry();migrateNames();S.rival??={name:'Steenhouwerij Van Rompaey',rep:Math.max(25,S.rep-5),cd:0,stolen:0};S.ev??=null;S.evDone??={};S.sound??=true;S.vol??={...VOL0};S.tut??=99;S.legacy??={pts:0,gen:1};migrateFamily();S.cups??=[];wk();[...S.workers,...S.cands].forEach(w=>{if(w.trait===undefined)w.trait=Math.random()<0.65?pick(Object.keys(TRAITS)):''});syncEvent();if(!S.wage2){S.wage2=1;[...S.workers,...S.cands].forEach(w=>{if(w.wage<fair(w)*0.85)w.wage=Math.round(fair(w))})}fillMissions();if(!S.st||!S.st.mat||!S.st.tpl)S.st=newStats(S.day);migrateTabs();migratePeople();
}
/* Oude spellen: bestaande namen van steden en bedrijven vervangen door verzonnen namen, met behoud van de band. */
function migrateNames(){
 const f=o=>{if(o&&Object.hasOwn(RENAMED,o.client))o.client=RENAMED[o.client]};
 for(const k of Object.keys(S.clients))if(Object.hasOwn(RENAMED,k)){
  const a=S.clients[k],b=S.clients[RENAMED[k]];
  S.clients[RENAMED[k]]=b?{...a,...b,rel:Math.max(a.rel,b.rel),jobs:a.jobs+b.jobs,rev:a.rev+b.rev}:a;delete S.clients[k];
 }
 [...S.offers,...S.jobs,...S.ready,...S.gallery,S.project,S.projOffer,S.story.tender&&S.story.tender.o].forEach(f);
}
function start(d,fromDB){
 if(d&&d.v===1&&d.workers)S=d;else{const l=newestSave(loadLS(),fromDB);if(l)S=l;else newGame()}
 S.paused=true;migrate();
 window.claude?.hot?.snapshot?.(()=>S);
 render(true);
 if(S.over)showBankrupt();
 if(S.intro){S.intro=false;showModal('Welkom, steenhouwer!',`<div class="big">⚒︎</div><p style="text-align:center">Je erft een kleine werkplaats met twee vakmensen, drie machines en ${eur(30000)}.</p><p style="text-align:center">Neem een <b>aanvraag</b> aan, laat je team eraan werken en tik op <b>Innen</b> als ze klaar is.</p><p class="mut" style="text-align:center">De rondleiding wijst je de weg.</p>`,[{l:'Aan de slag',p:1,f:()=>{S.tab='orders'}}]);if(!S.diffSet)askDiff(setDiff)}
 S.offers=S.offers.filter(feasible);if(S.offers.length<3)freshOffers(3);
 offlineCheck();
 if(dailyReady()&&!S.over)showDaily();
 loop();
 setInterval(save,20000);
 try{navigator.storage?.persist?.()?.catch?.(()=>{})}catch(e){}
}
if(window.claude?.hot?.ready)window.claude.hot.ready(d=>start(d));
else if(isNative())Promise.all([loadDB(),loadNative()]).then(([x,n])=>{
 const mine=newestSave(newestSave(loadLS(),x),n.local),c=cloudChoice(mine,n.cloud);
 cloudLast=n.cloud;if(c==='neem')start(n.cloud);else{start({},mine);if(c==='vraag')askCloud(n.cloud)}
 save();nativeSelfTest();
});
else if(hasDB())loadDB().then(x=>start({},x));
else start(window.claude?.hot?.data??{});
