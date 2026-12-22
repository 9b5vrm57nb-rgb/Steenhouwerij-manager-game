/* Steenhouwerij Manager – rival.js
 * Het verhaal rond Van Rompaey: aanbestedingen, personeel wegkapen en de grote keuze aan het einde.
 * Klassiek script: deelt de globale scope met de andere bestanden in js/ (zie index.html voor de volgorde).
 *
 * S.story = {ch: hoofdstuk (0–5), won, lost, next: dag van de volgende aanbesteding, tender, poach: dag van de volgende poging,
 *            stole: aantal weggekaapte vakmensen, end: '' | 'over' (overgenomen) | 'vrede'}
 */
const TAKEOVER=150000,ST_LVL=3,FINAL_LVL=12,WIN_POACH=3,WIN_FINAL=6;
const newStory=()=>({ch:0,won:0,lost:0,next:0,tender:null,poach:0,stole:0,end:''});
const CHAPTERS=[
 {n:'Hoog bezoek',d:`Vanaf niveau ${ST_LVL} komt je concurrent kennismaken.`},
 {n:'De eerste aanbesteding',d:'Win een aanbesteding van Van Rompaey.',g:1},
 {n:'Het wordt menens',d:`Win in totaal ${WIN_POACH} aanbestedingen.`,g:WIN_POACH},
 {n:'Vuil spel',d:`Van Rompaey aast op je personeel. Win in totaal ${WIN_FINAL} aanbestedingen, bereik niveau ${FINAL_LVL} en heb minstens 10 reputatie meer dan hij.`,g:WIN_FINAL},
 {n:'De keuze',d:'Neem Van Rompaey over, of sluit vrede.'}
];
/* Na het einde van het verhaal bied je tegen een nieuwe speler. */
const bidder=()=>S.story.end?{name:'Marbrerie Lacroix',rep:60}:S.rival;

/* ---- Aanbestedingen ---- */
const STYLES={scherp:{f:[0.68,0.86],t:'wil dit werk absoluut en gaat scherp bieden'},gewoon:{f:[0.80,0.96],t:'houdt het bij een gewone prijs'},duur:{f:[0.92,1.10],t:'heeft het druk en vraagt veel'}};
const BIDS=[[-0.2,'−20%'],[-0.1,'−10%'],[0,'Richtprijs'],[0.1,'+10%'],[0.2,'+20%']];
const TADV=0.3;/* voorschot bij winst, zodat je de steen kunt betalen */
const HINT_OK=0.8;/* zo vaak klopt het gerucht */
function genTender(){
 const st=S.story;let o=null;
 for(let i=0;i<25;i++){const x=genOffer();if(!x)continue;S.offers=S.offers.filter(y=>y!==x);if(!o||(o.cl==='part'&&x.cl!=='part'))o=x;if(o.cl!=='part')break}
 if(!o)return null;
 /* pas groter vanaf niveau 10, en nooit zo groot dat je hele opslag vol ligt: dat legt je andere werk stil */
 const lim=cap()*0.6/waste(),m2=r1(Math.max(0.3,Math.min(o.m2*(S.lvl>=10?1.4:1),lim))),hours=estHours(o.steps,o.mat,m2);
 const keys=Object.keys(STYLES),hint=pick(keys),real=Math.random()<HINT_OK?hint:pick(keys.filter(k=>k!==hint));
 const pay=Math.round(stdPay(o.cl,o.mat,m2,hours)*1.2/10)*10;
 st.tender={o:{...o,m2,hours,pay,days:Math.ceil(hours/5)+9,exp:0},hint,f:R(STYLES[real].f[0],STYLES[real].f[1]),till:S.day+7};
 log(`Nieuwe aanbesteding: ${o.n} voor ${o.client}. ${bidder().name} biedt ook mee.`,'ok');toast('Nieuwe aanbesteding! Kijk bij Concurrent.');
 return st.tender;
}
/* Een goede naam telt mee: met meer reputatie mag je iets duurder zijn dan de ander. */
const bidEdge=t=>clamp((S.rep-bidder().rep)/600+((S.clients[t.o.client]||{}).rel>=50?0.03:0),-0.06,0.1);
const bidWins=(t,mk)=>(1+mk)*(1-bidEdge(t))<=t.f;
/* Eerlijke kans volgens wat de speler weet: het gerucht klopt in 80% van de gevallen. */
function bidChance(t,mk){
 const need=(1+mk)*(1-bidEdge(t)),p=k=>{const[a,b]=STYLES[k].f;return clamp((b-need)/(b-a),0,1)};
 return Object.keys(STYLES).reduce((a,k)=>a+p(k)*(k===t.hint?HINT_OK:(1-HINT_OK)/2),0);
}
function askBid(){
 const t=S.story.tender;if(!t)return;
 const col=c=>c>0.7?'#12b886':c>0.4?'#f08c00':'#e03131';
 showModal('Jouw bod',`<p style="text-align:center"><b>${esc(t.o.n)}</b> voor ${esc(t.o.client)}<br><span class="mut">${num(t.o.m2)} m² ${MATS[t.o.mat].s} · ${t.o.days} dagen</span></p><p style="text-align:center"><b>Gerucht:</b> ${esc(bidder().name)} ${STYLES[t.hint].t}.</p><p class="mut" style="text-align:center">Je mag één keer bieden. De laagste prijs wint, maar ook je naam telt mee. Bij winst krijg je 30% voorschot.</p>`,
  BIDS.map(([mk,l])=>{const c=bidChance(t,mk);return{l:`<span class="ol">${l}</span><b>${eur(Math.round(t.o.pay*(1+mk)/10)*10)}</b><span class="oc" style="color:${col(c)}">${Math.round(c*100)}% kans</span>`,p:mk===0,f:()=>placeBid(mk)}}).concat([{l:'Nog even nadenken'}]),'offer');
}
function placeBid(mk){
 const st=S.story,t=st.tender;if(!t)return;
 const o=t.o,b=bidder(),mine=Math.round(o.pay*(1+mk)/10)*10,his=Math.round(o.pay*t.f/10)*10,win=bidWins(t,mk);
 st.tender=null;st.next=S.day+RI(14,22);
 const bids=`<table><tbody><tr><td>Jouw bod</td><td class="n"><b>${eur(mine)}</b></td></tr><tr><td>${esc(b.name)}</td><td class="n"><b>${eur(his)}</b></td></tr></tbody></table>`;
 if(win){
  const adv=Math.round(mine*TADV/10)*10;o.pay=mine-adv;o.adv=adv;accept(o,true);earn(adv,'Voorschot '+o.client);st.won++;cnt('tender');addRep(2);if(!st.end)S.rival.rep=clamp(S.rival.rep-4,5,95);
  const xp=30+S.lvl*8;
  log(`Aanbesteding gewonnen: ${o.n} voor ${o.client}, ${eur(mine)}.`,'ok');sound('lvl');confetti();
  showModal('Gewonnen!',`<p style="text-align:center"><b>${esc(o.client)}</b> kiest voor jou.${mine>his?' Je was duurder, maar je goede naam gaf de doorslag.':''}</p>${bids}<p class="mut" style="text-align:center">Je krijgt meteen ${eur(adv)} voorschot, de rest als het werk klaar is. +${xp} XP en extra reputatie.</p>`,[{l:'Aan het werk!',p:1}]);
  offerStone(o.mat);gainXP(xp);storyCheck();
 }else{
  st.lost++;if(!st.end)S.rival.rep=clamp(S.rival.rep+2,5,95);
  log(`Aanbesteding verloren: ${b.name} kreeg ${o.n} voor ${o.client}.`,'warn');
  showModal('Net niet',`<p style="text-align:center"><b>${esc(b.name)}</b> krijgt de opdracht van ${esc(o.client)}.${his>mine?' Dat bod lag hoger, maar hun naam gaf de doorslag.':''}</p>${bids}<p class="mut" style="text-align:center">Volgende keer beter. Een hogere reputatie geeft je een voorsprong.</p>`,[{l:'Verder',p:1}]);
 }
}

/* ---- Personeel wegkapen ---- */
function poachTarget(){
 const l=S.workers.filter(w=>!isApp(w)&&w.off<=0);if(S.workers.length<3||!l.length)return null;
 const top=l.sort((a,b)=>sumSk(b)-sumSk(a)).slice(0,3);return pick(top);
}
const sumSk=w=>Object.values(w.sk).reduce((a,b)=>a+b,0);
const talkChance=w=>clamp(0.2+w.morale/140+(w.trait==='gezellig'?0.1:0),0.2,0.9);
function poach(w){
 const st=S.story,first=w.name.split(' ')[0],raise=Math.round(w.wage*1.15);
 if(w.loyal){
  w.morale=clamp(w.morale+5,0,100);log(`${S.rival.name} wilde ${w.name} wegkapen, maar die blijft je trouw.`,'ok');
  showModal('Trouw is trouw',`<p style="text-align:center">Van Rompaey bood <b>${esc(w.name)}</b> een pak meer loon. Het antwoord: “Ik heb hier het vak geleerd. Ik blijf.” ♥︎</p>`,[{l:'Mooi zo',p:1}]);return;
 }
 const gone=()=>{S.workers=S.workers.filter(x=>x!==w);st.stole++;S.rival.rep=clamp(S.rival.rep+3,5,95);log(`${w.name} vertrekt naar ${S.rival.name}.`,'bad');toast(`${esc(w.name)} vertrekt naar Van Rompaey`)};
 showModal('Van Rompaey kaapt!',`<p style="text-align:center">Van Rompaey biedt <b>${esc(w.name)}</b> (${esc(w.role)}) een hoger loon. ${esc(first)} twijfelt en komt met je praten.</p><p class="mut" style="text-align:center">Wie bij jou is opgeleid, blijft je altijd trouw.</p>`,[
  {l:`Loon naar ${eur(raise)}/dag`,p:1,f:()=>{w.wage=raise;w.morale=clamp(w.morale+15,0,100);log(`${w.name} blijft, voor ${eur(raise)} per dag.`,'ok')}},
  {l:`Ompraten (${Math.round(talkChance(w)*100)}%)`,f:()=>{if(Math.random()<talkChance(w)){w.morale=clamp(w.morale+5,0,100);log(`Je praatte ${w.name} om: die blijft.`,'ok');toast(`${esc(w.name)} blijft bij jou!`)}else gone()}},
  {l:'Laten gaan',f:gone}]);
}

/* ---- Verloop van het verhaal ---- */
function storyDay(){
 const st=S.story;
 if(st.ch===0){
  if(S.lvl<ST_LVL||S.day<7)return;
  st.ch=1;st.next=S.day+RI(2,4);
  showModal('Hoog bezoek',`<p>Een dure wagen stopt voor je deur. Het is <b>Gustaaf Van Rompaey</b>, van de grootste steenhouwerij in de streek.</p><p>“Zo, dus jij bent de nieuwe. Schattig atelier. We zien elkaar wel bij de volgende <b>aanbesteding</b>.”</p><p class="mut">Vanaf nu bied je soms tegen Van Rompaey op. Volg het verhaal bij Meer → Concurrent.</p>`,[{l:'Dat zullen we zien',p:1}]);
  return;
 }
 if(st.tender&&S.day>=st.tender.till){
  log(`Je bood niet op tijd: ${bidder().name} kreeg ${st.tender.o.n} voor ${st.tender.o.client}.`,'warn');
  st.tender=null;st.next=S.day+RI(10,16);if(!st.end)S.rival.rep=clamp(S.rival.rep+1,5,95);
 }
 /* kun je het werk niet meer maken (vakman weg, machine verkocht), dan vervalt de aanbesteding zonder nadeel */
 if(st.tender&&!feasible(st.tender.o)){st.tender=null;st.next=S.day+3}
 if(!st.tender&&S.day>=st.next)genTender();
 if(st.ch===3&&!st.end&&S.day>=st.poach){st.poach=S.day+RI(35,55);const w=poachTarget();if(w)poach(w)}
 storyCheck();
}
function storyCheck(){
 const st=S.story;
 if(st.ch===1&&st.won>=1){
  st.ch=2;showModal('Een telefoontje',`<p>“Van Rompaey hier. Beginnersgeluk, dat was het. Geniet er maar van.”</p><p class="mut">Je won je eerste aanbesteding. Win er in totaal ${WIN_POACH} om hem echt zenuwachtig te maken.</p>`,[{l:'Ophangen',p:1}]);
 }
 if(st.ch===2&&st.won>=WIN_POACH){
  st.ch=3;st.poach=S.day+RI(8,15);showModal('Vuil spel',`<p>Je hoort het bij de bakker: Van Rompaey verliest klanten en is <b>woest</b>. Hij belt nu je vakmensen op en belooft ze gouden bergen.</p><p class="mut">Hou de moraal hoog, of leid zelf mensen op: die blijven je trouw.</p>`,[{l:'Laat maar komen',p:1}]);
 }
 if(st.ch===3&&st.won>=WIN_FINAL&&S.lvl>=FINAL_LVL&&S.rep>=S.rival.rep+10){
  st.ch=4;showModal('Aan tafel',`<p>Gustaaf Van Rompaey staat weer voor je deur. Deze keer te voet.</p><p>“Je hebt gewonnen. Mijn zaak draait slecht en ik word er niet jonger op. Koop me uit, of laten we de strijdbijl begraven.”</p><p class="mut">Je hoeft niet meteen te kiezen. De keuze wacht bij Meer → Concurrent.</p>`,[{l:'Ik denk erover na',p:1}]);
 }
}
function endStory(kind){
 const st=S.story;if(st.ch!==4||st.end)return;
 if(kind==='over'){
  if(S.cash<TAKEOVER)return toast('Niet genoeg geld');
  showModal('Van Rompaey overnemen?',`<p>Je betaalt <b>${eur(TAKEOVER)}</b>. Je krijgt:</p><p>● 3 extra plaatsen voor machines<br>● 100 m² extra opslag<br>● een brugzaag van niveau 2<br>● zijn dochter Lien, een topsteenkapper die je trouw blijft</p><p class="mut">De huur stijgt met ${eur(500)} per week.</p>`,[{l:'Overnemen',p:1,f:()=>{
   if(st.end||S.cash<TAKEOVER)return;spend('invest',TAKEOVER,'Overname Van Rompaey');st.end='over';st.ch=5;st.poach=0;
   addMachine('zaag',85);S.machines[S.machines.length-1].lvl=2;
   const w=mkWorker('Steenkapper',{kappen:5,zagen:2},'Lien Van Rompaey');w.loyal=1;w.morale=85;S.workers.push(w);
   finale('De overname',`<p style="text-align:center">Het bord boven de poort gaat naar beneden en het jouwe gaat omhoog. <b>Lien Van Rompaey</b> schudt je de hand: “Papa zei altijd dat je er niets van kon. Ik wist beter.”</p>`,6);
  }},{l:'Toch niet'}]);
 }else showModal('Vrede sluiten?','<p>Je geeft Van Rompaey een hand. Jullie sturen voortaan klanten naar elkaar door:</p><p>● 15% meer nieuwe aanvragen, voorgoed<br>● geen gekaapte aanvragen, prijsoorlogen of weggelokt personeel meer</p><p class="mut">Dit kost niets, maar je kunt hem daarna niet meer overnemen.</p>',[{l:'Vrede sluiten',p:1,f:()=>{
   if(st.end)return;st.end='vrede';st.ch=5;
   finale('Vrede',`<p style="text-align:center">Jullie drinken samen een pint. “Op de steen,” zegt Van Rompaey. “En op eerlijke concurrentie.”</p>`,8);
  }},{l:'Toch niet'}]);
}
function finale(t,html,rep){
 delete S.boost.prijsoorlog;addRep(rep);cnt('verhaal');confetti();sound('lvl');
 log(S.story.end==='over'?'Je nam Steenhouwerij Van Rompaey over!':'Jij en Van Rompaey sloten vrede.','ok');
 showModal(t,`<div class="big">⚒︎</div>${html}<p class="mut" style="text-align:center">+300 XP en reputatie. Aanbestedingen gaan door: ${esc(bidder().name)} dient zich al aan.</p>`,[{l:'Op naar meer',p:1}]);gainXP(300);
}

/* ---- Scherm ---- */
function tenderCard(){
 const t=S.story.tender;if(!t)return'';
 const o=t.o,left=t.till-S.day,w=offerWarn(o);
 return`<div class="card tend"><div class="row sp"><h3>Aanbesteding: ${esc(o.n)}</h3><b style="font-family:Fredoka,sans-serif;font-size:20px;color:#2b8a3e">±${eur(o.pay)}</b></div>
  <div class="mut">${esc(o.client)} ${tierChip(o.client)} · <span class="sw" style="background:${MATS[o.mat].c}"></span>${MATS[o.mat].s} ${num(o.m2)} m² · ${o.days} dagen</div>
  <div class="row" style="margin:6px 0">${o.steps.map(s=>`<span class="chip">${OPS[s].n}</span>`).join('')}</div>
  <p style="margin:6px 0"><b>Gerucht:</b> ${esc(bidder().name)} ${STYLES[t.hint].t}.</p>
  ${w.length?`<div class="wl warn">${w.map(x=>'⚠︎ '+esc(x)).join('<br>')}</div>`:''}
  <div class="row sp" style="margin-top:8px"><button class="p" data-a="bid">Bod uitbrengen</button><span class="mut">nog ${left} ${left===1?'dag':'dagen'}</span></div></div>`;
}
const tenderMini=()=>S.story.tender?`<div class="card tend" style="margin-top:12px"><div class="row sp"><div style="flex:1"><h3 style="margin:0">Aanbesteding</h3><span class="mut">${esc(S.story.tender.o.n)} · nog ${S.story.tender.till-S.day} d</span></div><button class="p" data-a="tab" data-t="rivaal">Bekijken</button></div></div>`:'';
function rivalCard(){
 const rv=S.rival;
 return`<div class="card" style="border-color:#ffa8a8;box-shadow:0 4px 0 #ffa8a8"><div class="row sp"><h3>${esc(rv.name)}</h3>${S.boost.prijsoorlog?`<span class="chip" style="background:#e03131;color:#fff">Prijsoorlog · ${S.boost.prijsoorlog}d</span>`:''}</div>
  <div class="mut">Jouw reputatie ${Math.round(S.rep)}</div>${pbar(S.rep,'g')}<div class="mut">Van Rompaey ${Math.round(rv.rep)}</div>${pbar(rv.rep,'b')}
  <p class="mut" style="margin:6px 0">Hoe sterker de concurrent t.o.v. jou, hoe vaker hij aanvragen wegkaapt (al ${rv.stolen} keer). Een reclamecampagne helpt.</p>
  <button class="p" data-a="campaign" ${rv.cd>0||S.cash<campCost()?'disabled':''}>${rv.cd>0?`Volgende campagne over ${rv.cd} dagen`:`Reclamecampagne ${eur(campCost())}`}</button>${rv.cd>0?'':lack(campCost())}</div>`;
}
V.rivaal=()=>{
 const st=S.story;
 const choice=st.ch===4?`<div class="card ready"><h3>De keuze is aan jou</h3><p>Van Rompaey wil praten. Wat doe je?</p><div class="row"><button class="p" data-a="stOver" ${S.cash<TAKEOVER?'disabled':''}>Overnemen ${eur(TAKEOVER)}</button><button data-a="stVrede">Vrede sluiten</button></div>${lack(TAKEOVER)}</div>`:'';
 const goal=(c,i)=>i!==st.ch?'':i===3?`<small class="mut">${Math.min(st.won,WIN_FINAL)}/${WIN_FINAL} gewonnen · niveau ${S.lvl}/${FINAL_LVL} · reputatie ${Math.round(S.rep)} tegen ${Math.round(S.rival.rep)}</small>${pbar(st.won/WIN_FINAL*100,'p')}`:c.g?`<small class="mut">${st.won}/${c.g} gewonnen</small>${pbar(st.won/c.g*100,'p')}`:'';
 return`<div class="sec"><h2>${st.end?'Concurrentie':'De strijd met Van Rompaey'}</h2><span class="mut">${st.won} gewonnen · ${st.lost} verloren</span></div>
 <div class="grid">${choice}${tenderCard()||(st.ch?`<div class="card"><h3>Aanbestedingen</h3><p class="mut" style="margin:0">Er loopt nu geen aanbesteding. Om de paar weken komt er een nieuwe.</p></div>`:'')}
 ${st.end?`<div class="card"><h3>${st.end==='over'?'Van Rompaey is nu van jou':'Vrede met Van Rompaey'}</h3><p class="mut" style="margin:0">${st.end==='over'?'Zijn werkplaats geeft je 3 extra machineplaatsen en 100 m² opslag.':'Jullie sturen klanten naar elkaar door: 15% meer aanvragen.'} Bij aanbestedingen is ${esc(bidder().name)} je nieuwe tegenstander.</p></div>`:rivalCard()}
 <div class="card"><h3>Het verhaal</h3>${CHAPTERS.map((c,i)=>`<div class="phs ${i<st.ch?'done':i===st.ch?'cur':''}"><span class="nr">${i<st.ch?'✓':i+1}</span><div class="tx"><b>${i<=st.ch?c.n:'???'}</b>${i<=st.ch?`<br><small class="mut">${c.d}</small>`:''}${goal(c,i)}</div></div>`).join('')}</div></div>`;
};
