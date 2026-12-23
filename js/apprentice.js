/* Steenhouwerij Manager – apprentice.js
 * Leerling-meestertraject: een leerling koppelen aan een meester, sneller leren, de meesterproef en trouw.
 * Klassiek script: deelt de globale scope met de andere bestanden in js/ (zie index.html voor de volgorde).
 *
 * Velden op een werknemer (allemaal optioneel): master = id van de meester, craft = vak dat geleerd wordt,
 * mdays = begeleide werkdagen, retry = dag vanaf wanneer een nieuwe proef mag, loyal = hier opgeleid.
 */
const MASTER_SK=4,PROOF_SK=3,PROOF_DAYS=10,PROOF_COST=300;
const CRAFT_ROLE={zagen:'Zager',polijsten:'Polijster',kappen:'Steenkapper',cnc:'CNC-operator',graveren:'Graveur',plaatsen:'Plaatser'};
const isApp=w=>w.role==='Leerling';
const masterOf=w=>isApp(w)&&w.master?S.workers.find(x=>x.id===w.master):undefined;
const appOf=m=>S.workers.find(x=>isApp(x)&&x.master===m.id);
const craftsOf=m=>isApp(m)?[]:Object.keys(SKN).filter(k=>m.sk[k]>=MASTER_SK);
/* Mogelijke koppelingen voor een leerling: vrije meesters met hun sterke vakken. */
const mentorOptions=w=>S.workers.filter(m=>m!==w&&!appOf(m)).flatMap(m=>craftsOf(m).map(k=>({m,k})));

/* Ervaring opdoen; bij genoeg ervaring stijgt de vaardigheid. */
function gainSkill(w,k,x){
 w.xp[k]=(w.xp[k]||0)+x*(w.trait==='leer'?2:1);
 if(w.sk[k]<5&&w.xp[k]>=40*(w.sk[k]+1)){w.xp[k]=0;w.sk[k]++;log(`${w.name} is beter geworden in ${SKN[k]} (niveau ${w.sk[k]}). ${isApp(w)?'De opleiding werpt vruchten af!':'Een beter loon houdt de moraal hoog.'}`,'ok')}
}
/* Eén uur werk: de leerling leert 2,5× zo snel in het vak van een aanwezige meester, en leert ook door toe te kijken. */
function learnHour(w,k,rate){
 const m=masterOf(w);gainSkill(w,k,rate*(m&&m.off<=0&&w.craft===k?2.5:1));
 const a=appOf(w);if(a&&a.off<=0&&a.craft===k)gainSkill(a,k,rate*0.8);
}
const mentorSlow=w=>{const a=appOf(w);return a&&a.off<=0?0.9:1};
function startMentor(id,mid,k){
 const w=S.workers.find(x=>x.id===id);if(!w||!isApp(w)||masterOf(w))return;
 const o=mentorOptions(w).find(x=>x.m.id===mid&&x.k===k);if(!o)return;
 if(w.craft!==k)w.mdays=0;
 w.master=mid;w.craft=k;w.morale=clamp(w.morale+5,0,100);
 log(`${o.m.name} neemt ${w.name} onder de vleugels en leert ${w.name.split(' ')[0]} ${SKN[k].toLowerCase()}.`,'ok');toast(`${w.name} gaat in de leer bij ${o.m.name}`);
}
function stopMentor(id){const w=S.workers.find(x=>x.id===id);if(w){log(`${w.name} is niet langer in de leer.`,'');w.master=0}}

/* ---- Meesterproef ---- */
function proofState(w){
 if(!isApp(w)||!w.craft)return'';
 if((w.mdays||0)<PROOF_DAYS||w.sk[w.craft]<PROOF_SK)return'leren';
 return S.day<(w.retry||0)?'wachten':w.off>0?'weg':'klaar';
}
function proofChance(w){
 const m=masterOf(w);
 return clamp(0.6+(m?0.08*(m.sk[w.craft]-3):0)+0.1*(w.sk[w.craft]-PROOF_SK)+(w.morale-55)/250+(w.trait==='perfect'?0.08:0)-(w.fat>60?0.1:0)+(w.retry?0.12:0),0.35,0.95);
}
function startProof(id){
 const w=S.workers.find(x=>x.id===id);if(!w||proofState(w)!=='klaar')return;
 if(S.cash<PROOF_COST)return toast('Niet genoeg geld');
 showModal('Meesterproef',`<p style="text-align:center"><b>${esc(w.name)}</b> maakt twee dagen lang een proefstuk ${SKN[w.craft].toLowerCase()} voor de vakjury.</p><div class="big" style="font-size:44px">${Math.round(proofChance(w)*100)}%</div><p class="mut" style="text-align:center">kans op slagen. Een sterke meester, een goede moraal en een uitgeruste leerling helpen. Lukt het niet, dan mag het na tien dagen opnieuw, met meer kans.</p>`,[
  {l:`Starten ${eur(PROOF_COST)}`,p:1,f:()=>{if(proofState(w)!=='klaar'||S.cash<PROOF_COST)return;w.pch=proofChance(w);spend('other',PROOF_COST,'Meesterproef '+w.name);w.off=2;w.why='Meesterproef';log(`${w.name} begint aan de meesterproef.`,'')}},{l:'Nog even oefenen'}]);
}
/* Aangeroepen in endDay() als de twee dagen om zijn. */
function endProof(w){
 const m=masterOf(w),k=w.craft,ok=Math.random()<(w.pch??0.6);delete w.pch;
 if(!ok){
  w.retry=S.day+10;w.morale=clamp(w.morale-8,0,100);log(`${w.name} is niet geslaagd voor de meesterproef. Over tien dagen mag het opnieuw.`,'warn');
  showModal('Net niet',`<p style="text-align:center">De jury vond het proefstuk van <b>${esc(w.name)}</b> nog niet goed genoeg. Over tien dagen mag het opnieuw, en dan is de kans groter.</p>`,[{l:'Volgende keer beter',p:1}]);return;
 }
 w.role=CRAFT_ROLE[k];w.loyal=1;w.master=0;dreamHit(m,'leer');newDream(w);say(w,'Geslaagd voor de meesterproef');w.morale=clamp(w.morale+25,0,100);if(m)m.morale=clamp(m.morale+10,0,100);
 addRep(3);cnt('gezel');confetti();sound('lvl');
 log(`${w.name} is geslaagd voor de meesterproef en is nu ${w.role.toLowerCase()}!`,'ok');
 showModal('Geslaagd!',`<div class="big">⚒︎</div><p style="text-align:center"><b>${esc(w.name)}</b> slaagt voor de meesterproef en is nu een volwaardige <b>${w.role.toLowerCase()}</b>.${m?` ${esc(m.name)} glundert van trots.`:''}</p><p style="text-align:center">Je krijgt <b>80 XP</b> en extra reputatie. Wie bij jou is opgeleid, blijft trouw: minder vraag naar opslag en bijna nooit ontslag.</p>`,[{l:'Proficiat!',p:1}]);
 gainXP(80);
}
/* Per werkdag: tel begeleide dagen, geef wat oefening (ook als er weinig werk in dat vak is) en maak koppelingen los als de meester weg is. */
function mentorDay(){
 for(const w of S.workers)if(isApp(w)&&w.master){const m=masterOf(w);if(!m)w.master=0;else if(m.off<=0&&w.off<=0){w.mdays=(w.mdays||0)+1;gainSkill(w,w.craft,3)}}
}

/* ---- Kaart bij Personeel ---- */
function mentorBlock(w){
 if(!isApp(w)){const a=appOf(w);return a?`<div class="ment"><b>Meester van ${esc(a.name)}</b> <span class="mut">· leert ${SKN[a.craft].toLowerCase()} aan, werkt zelf 10% trager</span></div>`:''}
 const m=masterOf(w),st=proofState(w);
 if(!m&&st!=='klaar'&&st!=='wachten'&&w.why!=='Meesterproef'){
  const o=mentorOptions(w);
  return`<div class="ment"><b>In de leer gaan</b>${o.length?`<div class="mut">Een meester leert het vak 2,5 keer zo snel aan.</div><div class="row" style="margin-top:6px"><select id="mn${w.id}" aria-label="Meester kiezen">${o.map(x=>`<option value="${x.m.id}:${x.k}">${esc(x.m.name)} · ${SKN[x.k]}</option>`).join('')}</select><button class="p" data-a="mentorSel" data-id="${w.id}">Koppelen</button></div>`:`<div class="mut">Je hebt een vrije meester nodig: een vakman met vaardigheid ${MASTER_SK} of meer.</div>`}</div>`;
 }
 const k=w.craft,sk=w.sk[k],pr=Math.min(1,(sk+(sk<5?(w.xp[k]||0)/(40*(sk+1)):0))/PROOF_SK),d=Math.max(0,PROOF_DAYS-(w.mdays||0));
 return`<div class="ment"><div class="row sp"><b>${m?`In de leer bij ${esc(m.name)}`:'Opleiding'}</b><span class="chip">${SKN[k]}</span></div>${pbar(pr*100,'p')}
 <div class="mut">${w.why==='Meesterproef'?'Werkt aan de meesterproef …':st==='wachten'?`Nieuwe proef over ${w.retry-S.day} dag(en)`:st==='leren'?`Nog te doen voor de meesterproef: ${[sk<PROOF_SK?`vaardigheid ${PROOF_SK}`:'',d?`${d} begeleide werkdag(en)`:''].filter(Boolean).join(' en ')}`:'Klaar voor de meesterproef!'}</div>
 <div class="row" style="margin-top:6px">${st==='klaar'?`<button class="y glow" data-a="proof" data-id="${w.id}">Meesterproef (${Math.round(proofChance(w)*100)}% kans)</button>`:''}${m&&w.why!=='Meesterproef'?`<button data-a="mentorStop" data-id="${w.id}">Loskoppelen</button>`:''}</div></div>`;
}
