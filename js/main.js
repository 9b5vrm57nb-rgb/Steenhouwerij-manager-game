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
 if(e.target.id==='bMat'){S.buy.mat=e.target.value;if(e.target.value==='arduin')S.buy.sup='groeve';else if(S.buy.sup==='groeve')S.buy.sup='groothandel';e.target.blur();render(true)}
 if(e.target.id==='bSup'){S.buy.sup=e.target.value;e.target.blur();render(true)}
 if(e.target.id==='ofOn'){S.office.on=e.target.value==='1';e.target.blur();render(true)}
 if(e.target.id==='ofMk'){S.office.mk=+e.target.value;e.target.blur();render(true)}
 if(e.target.id==='ofMax'){S.office.max=+e.target.value;e.target.blur();render(true)}
 if(e.target.id==='ofBuy'){S.office.buy=e.target.value==='1';e.target.blur();render(true)}
 if(e.target.id==='qSell'){S.quarry.sell=e.target.value==='1';e.target.blur();render(true)}
 if(e.target.id==='qMat'&&!S.quarry.owned){S.quarry.mat=e.target.value;e.target.blur();render(true)}
 if(e.target.id==='lAmt'){S.bank.amt=+e.target.value;e.target.blur();render(true)}
 if(e.target.id==='lWk'){S.bank.wk=+e.target.value;e.target.blur();render(true)}
 if(e.target.id==='bkFile'){const f=e.target.files[0];if(f)f.text().then(importText,()=>importText(''));e.target.value=''}
 if(e.target.id==='bQty')e.target.value=S.buy.qty;
});
/* Niet hertekenen bij het typen van een aantal: anders verdwijnt de knop Bestellen onder je vinger. */
document.addEventListener('input',e=>{
 if(e.target.id==='bQty'){S.buy.qty=clamp(Math.round(+e.target.value||1),1,200);const t=$('#bTot');if(t)t.textContent=buyTotal()}
});
document.addEventListener('pointerdown',e=>{if(e.target.closest('#main'))interacting=true},true);
document.addEventListener('pointerup',()=>setTimeout(()=>interacting=false,30),true);
document.addEventListener('pointercancel',()=>interacting=false,true);
document.addEventListener('keydown',e=>{if(e.key!==' '||modalOpen)return;if(e.target.closest?.('input,select,textarea,button')&&!e.target.closest('.spd'))return;e.preventDefault();S.paused=!S.paused;header()});

function loop(){
 checkAway();
 if(S&&!S.paused&&!S.over&&!modalOpen){
  tick();tickN++;if(Date.now()-seenT<AWAY)seenT=Date.now();
  const live=['overzicht','productie','personeel','machines'].includes(S.tab);
  if((live&&tickN%2===0)||tickN%6===0)render();else header();
 }
 setTimeout(loop,S&&!S.paused?Math.round(650/S.speed):250);
}
/* Oude saves aanvullen met velden die er later bij kwamen. */
function migrate(){
 S.backupAt??=0;S.project??=null;S.projOffer??=null;S.projNext??=0;S.gallery??=[];for(const k in MATS){S.stock[k]??=0;S.prices[k]??=1}
 if(!S.bank)S.bank={amt:20000,wk:52};S.xp??=0;S.lvl??=1;S.ready??=[];S.missions??=[];S.cnt??={};S.streak??=0;S.clients??={};S.inv??={};S.daily??={last:'',streak:0};S.crate??=false;S.staff??={};S.office??={hired:false,name:'',lvl:1,xp:0,wage:260,mk:0.1,max:5,buy:true,on:true,st:{offers:0,won:0,lost:0,val:0}};S.quarry??={owned:false,mat:'arduin',lvl:1,sell:true,tot:0,sold:0};S.rival??={name:'Steenhouwerij Van Rompaey',rep:Math.max(25,S.rep-5),cd:0,stolen:0};S.ev??=null;S.evDone??={};S.sound??=true;S.tut??=99;S.legacy??={pts:0,gen:1};[...S.workers,...S.cands].forEach(w=>{if(w.trait===undefined)w.trait=Math.random()<0.65?pick(Object.keys(TRAITS)):''});syncEvent();if(!S.wage2){S.wage2=1;[...S.workers,...S.cands].forEach(w=>{if(w.wage<fair(w)*0.85)w.wage=Math.round(fair(w))})}fillMissions();
}
function start(d){
 if(d&&d.v===1&&d.workers)S=d;else{const l=loadLS();if(l&&l.v===1)S=l;else newGame()}
 S.paused=true;migrate();
 window.claude?.hot?.snapshot?.(()=>S);
 render(true);
 if(S.over)showBankrupt();
 if(S.intro){S.intro=false;showModal('Welkom, steenhouwer!',`<div class="big">⚒</div>`+`<p>Je erft een kleine werkplaats met een <b>brugzaag</b>, een <b>kantenpolijstmachine</b> en een <b>vlakpolijstmachine</b>, twee vakmensen, 15 m² arduin en ${eur(30000)} op de bank.</p><p>Neem aanvragen aan, koop steen in, plan de productie en groei uit tot een meester-steenhouwerij.</p><p>Maak voor elke aanvraag een <b>offerte</b>: vraag je meer, dan is de kans kleiner dat de klant tekent. Bouw een band op met <b>vaste klanten</b> en speel met elk <b>niveau</b> nieuwe steensoorten en machines vrij.</p><p>Neem een <b>verkoper</b> aan die offertes maakt en opdrachten binnenhaalt, en hou concurrent <b>Van Rompaey</b> in het oog.</p><p>Haal elke dag je <b>dagbeloning</b> op en activeer <b>bonussen</b> zoals Turbo en Gouden deal op het juiste moment.</p><p>Voltooi <b>missies</b>, stijg in <b>niveau</b>, lever op tijd voor een <b>reeks-bonus</b> en tik op <b>Innen</b> om je geld binnen te halen.</p><p class="mut">Druk op ▶ bovenaan om de tijd te laten lopen. Het tabblad Uitleg vertelt je alles.</p>`,[{l:'Aan de slag',p:1,f:()=>{S.tab='orders'}}])}
 S.offers=S.offers.filter(feasible);if(S.offers.length<3)freshOffers(3);
 offlineCheck();
 if(dailyReady()&&!S.over)showDaily();
 loop();
 setInterval(save,20000);
 try{navigator.storage?.persist?.()?.catch?.(()=>{})}catch(e){}
}
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
