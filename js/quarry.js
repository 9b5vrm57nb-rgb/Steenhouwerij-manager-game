/* Steenhouwerij Manager – quarry.js
 * De eigen groeve: meerdere steensoorten (aders) ontginnen, elk met een eigen productie en uitbreiding.
 * Klassiek script: deelt de globale scope met de andere bestanden in js/ (zie index.html voor de volgorde).
 *
 * S.quarry = {owned, mat (keuze in de aankooplijst), sell, veins:[{mat,lvl,tot,sold}]}
 */
const QBUY=120000,QVEIN=75000,QSWAP=5000,QCOST=15,QPROD=[6,12,20],QUP=[60000,100000];
const veinOf=mat=>S.quarry.veins.find(v=>v.mat===mat);
/* Steensoorten die je al kent, maar nog niet ontgint. */
const freeMats=()=>Object.keys(MATS).filter(k=>unl('mats',k)&&!veinOf(k));
/* De steen die in de aankooplijst gekozen is. */
const quarryPick=()=>{const f=freeMats();return f.includes(S.quarry.mat)?S.quarry.mat:f[0]};
const quarryCost=()=>S.quarry.owned?QVEIN:QBUY;
/* Netto-opbrengst per werkdag als je alles zou verkopen. */
const veinDay=(mat,lvl)=>QPROD[lvl-1]*(MATS[mat].p*S.prices[mat]*0.8-QCOST);

/* Oude saves hadden één steensoort met de gegevens rechtstreeks op S.quarry. */
function migrateQuarry(){
 const q=S.quarry;
 if(!Array.isArray(q.veins))q.veins=q.owned?[{mat:q.mat,lvl:q.lvl,tot:q.tot,sold:q.sold}]:[];
 const seen=new Set();
 q.veins=q.veins.filter(v=>v&&Object.hasOwn(MATS,v.mat)&&!seen.has(v.mat)&&seen.add(v.mat)).map(v=>({mat:v.mat,lvl:clamp(Math.round(+v.lvl)||1,1,3),tot:+v.tot||0,sold:+v.sold||0}));
 q.owned=q.veins.length>0;
 delete q.lvl;delete q.tot;delete q.sold;
}
function buyVein(){
 const q=S.quarry,mat=quarryPick(),c=quarryCost();
 if(S.lvl<QLVL||!mat||S.cash<c)return;
 const first=!q.owned;
 spend('invest',c,first?'Eigen groeve':'Groeve: '+MATS[mat].s);
 q.owned=true;q.veins.push({mat,lvl:1,tot:0,sold:0});q.mat=quarryPick()||mat;
 confetti();sound('lvl');gainXP(first?100:60);
 log(first?`Je bent eigenaar van een groeve ${MATS[mat].s}!`:`Je groeve wint nu ook ${MATS[mat].s}.`,'ok');toast(`${MATS[mat].s}: elke werkdag ${QPROD[0]} m²`);
}
function upVein(i){
 const v=S.quarry.veins[i];if(!v||v.lvl>=3)return;
 const c=QUP[v.lvl-1];if(S.cash<c)return;
 spend('invest',c,`Uitbreiding groeve ${MATS[v.mat].s}`);v.lvl++;log(`Groeve ${MATS[v.mat].s} uitgebreid naar ${QPROD[v.lvl-1]} m² per dag.`,'ok');
}
function askSwap(i){
 const v=S.quarry.veins[i],f=freeMats();if(!v||!f.length)return;
 showModal('Andere steen winnen',`<p style="text-align:center">In plaats van <b>${MATS[v.mat].s}</b>. De productie per dag blijft gelijk. Dit kost ${eur(QSWAP)}.</p>`,
  f.map(k=>({l:`<span class="sw" style="background:${MATS[k].c}"></span>${MATS[k].s}`,f:()=>{if(S.cash<QSWAP)return toast('Niet genoeg geld');spend('invest',QSWAP,'Nieuwe ader in de groeve');log(`De groeve wint nu ${MATS[k].s} in plaats van ${MATS[v.mat].s}.`,'ok');v.mat=k;v.tot=0;v.sold=0}})).concat({l:'Toch niet',p:1}));
}
/* Elke werkdag: eerst wat opdrachten nodig hebben, dan een voorraadje, en de rest wordt verkocht. */
function quarryDay(){
 const q=S.quarry;if(!q.owned)return;
 const need={};for(const j of S.jobs){const n=(j.mt?0:j.m2*waste())+(j.extra||0);if(n>0)need[j.mat]=(need[j.mat]||0)+n}
 const short=k=>Math.max(0,(need[k]||0)-S.stock[k]);
 const waiting=Object.keys(need).some(k=>short(k)>0);
 /* samen hoogstens 60% van de opslag, zodat er plaats blijft voor bestellingen */
 const share=cap()*Math.min(0.5,0.6/q.veins.length);
 let earned=0,sold=0;
 spend('mat',q.veins.reduce((a,v)=>a+QPROD[v.lvl-1],0)*QCOST,'Ontginning groeve');
 for(const v of [...q.veins].sort((a,b)=>short(b.mat)-short(a.mat))){
  const prod=QPROD[v.lvl-1],want=waiting?short(v.mat):share-S.stock[v.mat];
  const keep=r1(clamp(Math.min(want,cap()-stockTot()),0,prod)),sur=r1(prod-keep);
  S.stock[v.mat]=r1(S.stock[v.mat]+keep);v.tot=r1(v.tot+prod);
  if(sur>0&&q.sell){const e=Math.round(sur*MATS[v.mat].p*S.prices[v.mat]*0.8);v.sold+=e;earned+=e;sold+=sur}
 }
 if(earned>0)earn(earned,`Overschot groeve verkocht (${num(sold)} m²)`);
}

/* ---- Scherm ---- */
function quarryArt(){
 const vs=S.quarry.veins,w=180/vs.length;
 const blocks=vs.map((v,i)=>`<rect x="${60+i*w}" y="46" width="${w+0.5}" height="44" fill="${MATS[v.mat].c}"/><path d="M${60+i*w} 61h${w}M${60+i*w} 76h${w}M${60+i*w+w/2} 46v15M${60+i*w+w/3} 61v15M${60+i*w+w/2} 76v14" stroke="#0003"/>`).join('');
 return`<svg viewBox="0 0 300 90" style="width:100%;height:auto;border-radius:12px" aria-hidden="true"><path d="M0 90 L0 40 L40 20 L90 35 L130 10 L190 30 L240 15 L300 35 L300 90Z" fill="#c9b48a"/>${blocks}<path d="M60 90V46h180v44" fill="none" stroke="#0005" stroke-width="2"/><g transform="translate(196,24)"><rect width="34" height="16" rx="3" fill="#fcc419"/><rect x="22" y="-10" width="10" height="12" fill="#fab005"/><circle cx="7" cy="18" r="5" fill="#343a40"/><circle cx="27" cy="18" r="5" fill="#343a40"/></g></svg>`;
}
function buyVeinCard(){
 const q=S.quarry,f=freeMats(),c=quarryCost(),mat=quarryPick();
 if(!f.length)return`<div class="card"><h3>Nog een steensoort</h3><p class="ok">Je ontgint alle steensoorten die je kent.</p></div>`;
 return`<div class="card"><div class="row sp"><h3>${q.owned?'Nog een steensoort':'Groeve kopen'}</h3><b>${eur(c)}</b></div>
  <p class="mut">${q.owned?`Win er een steen bij: elke werkdag ${QPROD[0]} m² extra, met een eigen uitbreiding.`:`Je groeve levert elke werkdag ${QPROD[0]} m² steen voor amper ${eur(QCOST)}/m². Wat je niet nodig hebt, verkoop je aan 80% van de marktprijs. Later kun je er andere steensoorten bij kopen voor ${eur(QVEIN)} per steen.`}</p>
  <label class="f">Steensoort<select id="qMat">${f.map(k=>`<option value="${k}" ${mat===k?'selected':''}>${MATS[k].s} (markt ${eur(MATS[k].p*S.prices[k])}/m²)</option>`).join('')}</select></label>
  <div class="wl mut">Alles verkocht levert dat nu ongeveer ${eur(veinDay(mat,1))} per werkdag op.</div>
  <button class="p" style="margin-top:10px" data-a="qBuy" ${S.cash<c?'disabled':''}>${q.owned?'Steen toevoegen':'Groeve kopen'}</button>${lack(c)}</div>`;
}
V.groeve=()=>{
 const q=S.quarry;
 if(S.lvl<QLVL&&!q.owned)return`<div class="sec"><h2>Eigen groeve</h2></div><div class="card"><h3>🔒 Vanaf niveau ${QLVL}</h3><p class="mut">Koop je eigen groeve en win je eigen steen, veel goedkoper dan bij de groothandel. Je kunt er meerdere steensoorten ontginnen. Wat je niet nodig hebt, verkoop je met winst.</p>${pbar(S.lvl/QLVL*100,'p')}<div class="mut">Je bent niveau ${S.lvl}</div></div>`;
 if(!q.owned)return`<div class="sec"><h2>Eigen groeve</h2></div>${buyVeinCard()}`;
 const n=q.veins.length;
 return`<div class="sec"><h2>Eigen groeve</h2><span class="mut">${n} ${n===1?'steensoort':'steensoorten'}</span></div>
 <div class="card" style="background:linear-gradient(160deg,#fff,#fff4dc)">${quarryArt()}
  <div class="mut" style="margin-top:6px">${q.veins.reduce((a,v)=>a+QPROD[v.lvl-1],0)} m² per werkdag · ${eur(q.veins.reduce((a,v)=>a+v.sold,0))} aan overschot verkocht</div></div>
 <div class="grid" style="margin-top:12px">${q.veins.map((v,i)=>{const c=QUP[v.lvl-1];return`<div class="card"><div class="row sp"><h3><span class="sw" style="background:${MATS[v.mat].c}"></span>${MATS[v.mat].s}</h3><span class="chip">Niveau ${v.lvl}/3</span></div>
  <div class="mut">${QPROD[v.lvl-1]} m² per werkdag · ${num(v.tot)} m² gewonnen · ${eur(v.sold)} verkocht</div>
  <div class="row" style="margin-top:8px">${v.lvl<3?`<button class="p" data-a="qUp" data-i="${i}" ${S.cash<c?'disabled':''}>Naar ${QPROD[v.lvl]} m² · ${eur(c)}</button>`:'<span class="ok">Maximaal uitgebreid</span>'}${freeMats().length?`<button data-a="qSwap" data-i="${i}">Andere steen</button>`:''}</div>${v.lvl<3?lack(c):''}</div>`}).join('')}
  ${buyVeinCard()}
  <div class="card"><h3>Overschot</h3><p class="mut">De groeve levert eerst wat je opdrachten nodig hebben en legt daarna een voorraad aan. Wat overblijft:</p><select id="qSell" aria-label="Overschot"><option value="1" ${q.sell?'selected':''}>Verkopen aan de groothandel</option><option value="0" ${q.sell?'':'selected'}>Laten liggen</option></select></div>
 </div>`;
};
