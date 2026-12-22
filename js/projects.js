/* Steenhouwerij Manager – projects.js
 * Grote projecten: gebouwen in 3 tot 5 fases, met voorschot, betaling per fase, bonus en een galerij.
 * Klassiek script: deelt de globale scope met de andere bestanden in js/ (zie index.html voor de volgorde).
 */
const PLVL=10,ADV=0.2,PBONUS=0.25;
/* Per fase: k = deel van de tekening, st = mogelijke werkwijzen (enkel haalbare worden gekozen). Elk project heeft minstens 3 fases die met de basismachines kunnen. */
const PROJ={
 plein:{n:'Stadsplein met fontein',l:10,d:'Het marktplein krijgt een nieuw hart, met een fontein waar iedereen afspreekt.',ph:[
  {k:'bestrating',n:'Bestrating',mats:['arduin','graniet','zandsteen'],m2:[18,34],st:[['zagen','boucharderen'],['zagen','vlammen'],['zagen','zoeten']]},
  {k:'boorden',n:'Boordstenen',mats:['arduin','graniet'],m2:[8,14],st:[['zagen','kanten']]},
  {k:'trap',n:'Trappen',mats:['arduin','graniet'],m2:[8,14],st:[['zagen','kanten','frijnen'],['zagen','kanten','zoeten']]},
  {k:'bekken',n:'Fonteinbekken',mats:['arduin','marmer'],m2:[7,12],st:[['zagen','kanten','polijsten']]},
  {k:'beeld',n:'Fonteinbeeld',mats:['marmer','kalksteen'],m2:[2,4],st:[['zagen','beeldhouwen','zoeten']]}]},
 stadhuis:{n:'Stadhuis',l:10,d:'Het oude stadhuis wordt van plint tot gevel in ere hersteld.',ph:[
  {k:'plint',n:'Plint',mats:['arduin'],m2:[10,18],st:[['zagen','kanten','frijnen'],['zagen','kanten','zoeten']]},
  {k:'gevel',n:'Gevelbekleding',mats:['kalksteen','zandsteen'],m2:[20,36],st:[['zagen','kanten','zoeten']]},
  {k:'trap',n:'Bordestrap',mats:['arduin','graniet'],m2:[8,14],st:[['zagen','kanten','zoeten'],['zagen','kanten','vlammen']]},
  {k:'zuilen',n:'Zuilen',mats:['kalksteen','arduin','travertijn'],m2:[8,14],st:[['zagen','draaien','zoeten']]},
  {k:'plaat',n:'Wapenschild',mats:['arduin','marmer'],m2:[2,4],st:[['zagen','polijsten','graveren']]}]},
 station:{n:'Stationshal',l:13,d:'Duizenden reizigers per dag zullen over jouw vloer lopen.',ph:[
  {k:'gevel',n:'Gevelbekleding',mats:['arduin','kalksteen','travertijn'],m2:[22,40],st:[['zagen','kanten','zoeten']]},
  {k:'vloer',n:'Vloer van de hal',mats:['graniet','marmer','travertijn'],m2:[24,44],st:[['zagen','polijsten']]},
  {k:'perron',n:'Perronranden',mats:['arduin','graniet'],m2:[12,20],st:[['zagen','kanten','boucharderen'],['zagen','kanten']]},
  {k:'zuilen',n:'Zuilen',mats:['marmer','arduin','travertijn'],m2:[10,18],st:[['zagen','draaien','polijsten']]},
  {k:'balie',n:'Loketbalie',mats:['onyx','marmer'],m2:[4,8],st:[['zagen','kanten','polijsten']]}]},
 kathedraal:{n:'Kathedraal',l:16,d:'Het grootste werk van je leven: hier kijken ze over honderd jaar nog naar.',ph:[
  {k:'gevel',n:'Gevelstenen',mats:['zandsteen','kalksteen'],m2:[26,48],st:[['zagen','kanten','frijnen'],['zagen','kanten','zoeten']]},
  {k:'vloer',n:'Koorvloer',mats:['marmer','arduin'],m2:[22,40],st:[['zagen','polijsten'],['zagen','zoeten']]},
  {k:'zuilen',n:'Portaalzuilen',mats:['kalksteen','arduin'],m2:[12,20],st:[['zagen','draaien','zoeten']]},
  {k:'altaar',n:'Altaar',mats:['marmer','onyx'],m2:[5,9],st:[['zagen','kanten','polijsten']]},
  {k:'beeld',n:'Heiligenbeelden',mats:['kalksteen','marmer'],m2:[3,5],st:[['zagen','beeldhouwen','zoeten']]}]}
};
const projTotal=p=>p.phases.reduce((a,f)=>a+f.pay,0);
const projAdvance=p=>Math.round(projTotal(p)*ADV/10)*10;
const projBonus=p=>Math.round(projTotal(p)*PBONUS*(1-(p.late||0)/p.phases.length)/10)*10;
const projDays=p=>p.phases.reduce((a,f)=>a+f.days,0);

/* Stelt een project voor dat je nu volledig kunt maken, of null. */
function genProject(force){
 const keys=Object.keys(PROJ).filter(k=>S.lvl>=PROJ[k].l&&(!force||k===force));
 const made={};S.gallery.forEach(g=>made[g.key]=(made[g.key]||0)+1);
 while(keys.length){
  const key=force||wpick(keys,keys.map(k=>1/(1+(made[k]||0)*2)));keys.splice(keys.indexOf(key),1);
  const phases=[];
  for(const f of PROJ[key].ph){
   const st=f.st.filter(s=>s.every(x=>!canStep(x))),mats=f.mats.filter(m=>unl('mats',m));if(!st.length||!mats.length)continue;
   const mat=pick(mats),ok=st.filter(s=>!s.includes('vlammen')||mat==='graniet');if(!ok.length)continue;
   const steps=pick(ok);
   const m2=r1(Math.min(R(f.m2[0],f.m2[1])*Math.min(2,1+(S.lvl-PLVL)*0.05),cap()*0.8/waste()));
   const hours=estHours(steps,mat,m2);
   phases.push({k:f.k,n:f.n,mat,m2,steps,hours,pay:Math.round(stdPay('inst',mat,m2,hours)*1.1/10)*10,days:Math.ceil(hours/5)+6});
  }
  if(phases.length>=3)return{id:id(),key,client:pick(CL.inst.names),phases,at:0,late:0,st:[],exp:S.day+10};
  if(force)return null;
 }
 return null;
}
function projectDay(){
 if(S.projOffer&&S.day>=S.projOffer.exp){log(`Het project ${PROJ[S.projOffer.key].n} ging naar een andere steenhouwerij.`,'');S.projOffer=null;S.projNext=S.day+15}
 if(S.lvl>=PLVL&&!S.project&&!S.projOffer&&S.day>=S.projNext&&!weekend(S.day)&&Math.random()<0.12){
  S.projOffer=genProject();if(S.projOffer){const n=PROJ[S.projOffer.key].n;log(`Groot project: ${S.projOffer.client} vraagt jou voor ${n}. Kijk bij Projecten.`,'ok');toast(`Groot project: ${n}!`)}
 }
}
function startPhase(){
 const p=S.project,f=p.phases[p.at];
 accept({id:id(),tpl:'project',n:`${PROJ[p.key].n}: ${f.n.toLowerCase()}`,client:p.client,cl:'inst',mat:f.mat,m2:f.m2,steps:f.steps,pay:Math.round(f.pay*(1-ADV)/10)*10,days:f.days,hours:f.hours,req:'',proj:p.id},true);
}
function startProject(){
 const p=S.projOffer;if(!p||S.project)return;
 S.projOffer=null;S.project=p;p.start=S.day;p.adv=projAdvance(p);earn(p.adv,'Voorschot '+PROJ[p.key].n);
 startPhase();coins();fxText('+'+eur(p.adv),'#e67700');sound('coin');toast('Project gestart!');offerStone(p.phases[0].mat);
}
/* Aangeroepen vanuit finish() als de opdracht van een fase klaar is. */
function phaseDone(j,st,late){
 const p=S.project;if(!p||p.id!==j.proj)return;
 p.st.push(st);if(late)p.late++;p.at++;
 if(p.at<p.phases.length){startPhase();log(`${PROJ[p.key].n}: fase ${p.at} van ${p.phases.length} is klaar. Volgende fase: ${p.phases[p.at].n.toLowerCase()}.`,'ok');return}
 const bonus=projBonus(p),n=PROJ[p.key].n,stars=Math.round(p.st.reduce((a,b)=>a+b,0)/p.st.length),xp=Math.round(projTotal(p)/100),it=randItem();
 S.gallery.push({key:p.key,client:p.client,day:S.day,st:stars,tot:p.adv+Math.round(projTotal(p)*(1-ADV))+bonus});
 S.project=null;S.projNext=S.day+20;
 if(bonus)earn(bonus,'Projectbonus '+n);addRep(6);addItem(it);cnt('project');
 log(`Project voltooid: ${n} voor ${p.client}! Bonus ${eur(bonus)}.`,'ok');confetti();sound('lvl');
 showModal('Project voltooid!',`${projSvg(p.key)}<p style="text-align:center"><b>${n}</b> voor ${esc(p.client)}<br><span class="stars">${STAR(stars)}</span></p><p style="text-align:center">Je krijgt <b>${eur(bonus)}</b> bonus${p.late?` (${p.late} ${p.late===1?'fase was':'fases waren'} te laat)`:', want alles was op tijd'}, <b>${xp} XP</b> en de bonus <b>${ITEMS[it].n}</b>. Het gebouw staat nu in je galerij.</p>`,[{l:'Prachtig!',p:1}]);
 gainXP(xp);
}
/* Stoppen kost het voorschot voor de fases die niet af zijn, plus een schadevergoeding. */
const stopCost=()=>{const p=S.project;return Math.round((p.adv*(p.phases.length-p.at)/p.phases.length+p.phases[p.at].pay*0.15)/10)*10};
function askStopProject(){
 const p=S.project;if(!p)return;const c=stopCost();
 showModal('Project stopzetten?',`<p>Je stopt met <b>${PROJ[p.key].n}</b> voor ${esc(p.client)}. Je betaalt ${eur(c)} terug (het voorschot voor de fases die niet af zijn, plus een schadevergoeding) en verliest je bonus en reputatie.</p>`,[{l:'Stopzetten',f:()=>{if(S.project!==p)return;spend('other',c,'Project stopgezet: '+PROJ[p.key].n);addRep(-6);S.jobs=S.jobs.filter(j=>j.proj!==p.id);S.project=null;S.projNext=S.day+20;log(`Project stopgezet: ${PROJ[p.key].n}.`,'bad');render()}},{l:'Verder werken',p:1}]);
}

/* ---- Tekeningen: elk deel hoort bij een fase en wordt pas ingekleurd als die klaar is ---- */
const rects=(xs,y,w,h,c,rx)=>xs.map(x=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx||0}" fill="${c}"/>`).join('');
const PDRAW={
 plein:{bg:'<g fill="#e8a87c"><path d="M8 100V58l18-16 18 16v42z"/><path d="M256 100V52l18-16 18 16v48z"/></g><g fill="#c97b84"><path d="M46 100V66l16-14 16 14v34z"/><path d="M222 100V64l16-14 16 14v36z"/></g><g fill="#fff3bf"><path d="M20 66h12v12H20zM56 74h12v10H56zM232 74h12v10h-12zM268 62h12v12h-12z"/></g><rect y="100" width="300" height="50" fill="#b7d3a0"/>',p:{
  bestrating:'<path d="M34 106h232l30 44H4z" fill="#aeb8c2"/><path d="M26 118h248M16 132h268M100 106l-22 44M150 106v44M200 106l22 44" stroke="#7f8b97" fill="none"/>',
  boorden:'<path d="M30 102h240v6H30z" fill="#4c5c69"/><path d="M30 104L0 148v2h6l30-44zM270 104l30 44v2h-6l-30-44z" fill="#4c5c69"/>',
  trap:'<rect x="84" y="130" width="132" height="7" fill="#8895a1"/><rect x="92" y="123" width="116" height="7" fill="#9aa6b1"/><rect x="100" y="116" width="100" height="7" fill="#aab5bf"/>',
  bekken:'<path d="M104 98h92l-10 18h-72z" fill="#6c7f8f"/><ellipse cx="150" cy="98" rx="46" ry="8" fill="#74c0fc"/><ellipse cx="150" cy="98" rx="46" ry="8" fill="none" stroke="#4c5c69" stroke-width="3"/>',
  beeld:'<path d="M142 98l3-26h10l3 26z" fill="#e9e4d8"/><path d="M140 72q10-26 20 0z" fill="#f5f1e6"/><circle cx="150" cy="46" r="7" fill="#f5f1e6"/><path d="M157 58l12-12M143 58l-12-12" stroke="#f5f1e6" stroke-width="5" stroke-linecap="round" fill="none"/>'}},
 stadhuis:{bg:'<rect y="128" width="300" height="22" fill="#b7d3a0"/><path d="M62 58L150 18l88 40z" fill="#c2553a"/><rect x="141" y="4" width="18" height="30" fill="#c2553a"/><path d="M138 6l12-6 12 6z" fill="#8c3a28"/><circle cx="150" cy="19" r="6" fill="#fff"/><path d="M150 19v-4M150 19h3" stroke="#2b2140"/>',p:{
  gevel:'<rect x="66" y="56" width="168" height="62" fill="#ecdcb4"/>'+rects([78,98,190,210],66,12,18,'#74c0fc',6)+rects([78,98,190,210],92,12,16,'#74c0fc',2),
  plint:'<rect x="60" y="112" width="180" height="17" fill="#4c5c69"/>',
  zuilen:rects([122,136,156,170],66,8,48,'#fff6dd',2)+'<path d="M116 66h68l-34-16z" fill="#fff6dd"/>',
  trap:'<rect x="112" y="114" width="76" height="6" fill="#aab5bf"/><rect x="104" y="120" width="92" height="6" fill="#98a5b1"/><rect x="96" y="126" width="108" height="8" fill="#8895a1"/>',
  plaat:'<path d="M141 82h18v14q-9 10-18 0z" fill="#fcc419"/><path d="M150 85v12M144 90h12" stroke="#a5630a" stroke-width="2" fill="none"/>'}},
 station:{bg:'<rect y="126" width="300" height="24" fill="#c8ccd2"/><path d="M0 146h300M0 141h300" stroke="#6c757d" stroke-width="2"/><path d="M40 56q110-62 220 0z" fill="#5c7cfa"/><path d="M80 44v12M115 32v24M150 26v30M185 32v24M220 44v12" stroke="#dbe4ff" stroke-width="2"/>',p:{
  gevel:'<rect x="36" y="54" width="228" height="62" fill="#d9c7a0"/><path d="M58 116V84q14-18 28 0v32zM214 116V84q14-18 28 0v32z" fill="#74c0fc"/><path d="M104 116V78q46-34 92 0v38z" fill="#4a4e69"/><circle cx="150" cy="66" r="8" fill="#fff"/><path d="M150 66v-5M150 66h4" stroke="#2b2140" fill="none"/>',
  vloer:'<path d="M108 112h84l8 10H100z" fill="#f1f3f5"/><path d="M128 112l-4 10M150 112v10M172 112l4 10" stroke="#868e96" fill="none"/>',
  zuilen:rects([110,126,166,182],82,8,32,'#fff6ea',2),
  balie:'<rect x="138" y="98" width="24" height="13" rx="2" fill="#e8a94f"/><rect x="136" y="95" width="28" height="4" rx="2" fill="#fff3bf"/>',
  perron:'<rect x="20" y="122" width="260" height="13" fill="#4c5c69"/><path d="M20 125h260" stroke="#ffd43b" stroke-width="3" stroke-dasharray="10 5"/>'}},
 kathedraal:{bg:'<rect y="130" width="300" height="20" fill="#b7d3a0"/><path d="M84 40L98 2l14 38zM188 40l14-38 14 38z" fill="#52667a"/><path d="M112 58l38-32 38 32z" fill="#52667a"/>',p:{
  gevel:'<path d="M84 40h28v90H84zM188 40h28v90h-28zM112 58h76v72h-76z" fill="#dcc391"/><path d="M92 70V56q6-9 12 0v14zM196 70V56q6-9 12 0v14zM92 98V84q6-9 12 0v14zM196 98V84q6-9 12 0v14z" fill="#5f3dc4"/><circle cx="150" cy="72" r="12" fill="#845ef7" stroke="#fff3bf" stroke-width="3"/>',
  vloer:'<path d="M128 122h44l14 14h-72z" fill="#f1f3f5"/><path d="M142 122l-6 14M158 122l6 14M121 129h58" stroke="#495057" fill="none"/>',
  zuilen:'<path d="M126 100q24-26 48 0l-5 2q-19-18-38 0z" fill="#fff6dd"/>'+rects([126,134,161,169],98,5,28,'#fff6dd',2),
  altaar:'<rect x="142" y="110" width="16" height="11" fill="#fff"/><path d="M139 107h22v4h-22z" fill="#e8a94f"/><path d="M150 98v9M146.500 101h7" stroke="#fcc419" stroke-width="2" fill="none"/>',
  beeld:[117,177].map(x=>`<circle cx="${x+3}" cy="90" r="3.500" fill="#fffaf0"/><path d="M${x-1} 108l2-14h4l2 14z" fill="#fffaf0"/>`).join('')+'<circle cx="150" cy="44" r="3.500" fill="#fffaf0"/><path d="M146 56l2-9h4l2 9z" fill="#fffaf0"/>'}}
};
/* p = lopend of voorgesteld project; zonder p is alles af. Delen die niet bij je opdracht horen, stonden er al. */
function projSvg(key,p){
 const d=PDRAW[key],state=k=>{if(!p)return'';const i=p.phases.findIndex(f=>f.k===k);return i<0||i<p.at?'':S.project===p&&i===p.at?'now':'todo'};
 return`<svg class="proj" viewBox="0 0 300 150" role="img" aria-label="${PROJ[key].n}"><rect width="300" height="150" fill="#d0ebff"/><circle cx="24" cy="20" r="11" fill="#ffd43b"/><g fill="#fff" opacity=".9"><ellipse cx="250" cy="20" rx="20" ry="6"/><ellipse cx="64" cy="30" rx="14" ry="5"/></g>${d.bg}${Object.keys(d.p).map(k=>`<g class="${state(k)}">${d.p[k]}</g>`).join('')}</svg>`;
}

/* ---- Schermen ---- */
function phaseList(p){
 const run=S.project===p;
 return p.phases.map((f,i)=>{
  const done=i<p.at,cur=run&&i===p.at,j=cur&&S.jobs.find(x=>x.proj===p.id);
  const w=run&&!done?[...new Set(f.steps)].filter(s=>canStep(s)):[];
  return`<div class="phs ${done?'done':cur?'cur':''}"><div class="nr">${done?'✓':i+1}</div><div class="tx"><div class="row sp"><b>${f.n}</b><b>${eur(Math.round(f.pay*(1-ADV)/10)*10)}</b></div><small class="mut"><span class="sw" style="background:${MATS[f.mat].c}"></span>${num(f.m2)} m² ${MATS[f.mat].s} · ${f.steps.map(s=>OPS[s].n).join(', ')}</small>
  ${done?`<div class="stars">${STAR(p.st[i])}</div>`:j?`${pbar((j.si+j.prog/j.need[j.si])/j.steps.length*100)}<small class="${S.day>j.deadline?'bad':'mut'}">${S.day>j.deadline?`${S.day-j.deadline} dag(en) te laat`:`nog ${j.deadline-S.day} dag(en)`} · ${esc(j.status)}</small>`:`<br><small class="mut">${f.days} dagen tijd</small>`}
  ${w.length?`<div class="wl warn">⚠︎ Je mist nu een machine of vakman voor: ${w.map(s=>OPS[s].n).join(', ')}</div>`:''}</div></div>`}).join('');
}
function projMini(){
 const p=S.project,o=S.projOffer;
 if(o&&!p)return`<div class="card pj" style="margin-top:12px"><div class="row sp"><h3>Groot project: ${PROJ[o.key].n}</h3><button class="p glow" data-a="tab" data-t="projecten">Bekijken</button></div><div class="mut">${esc(o.client)} · ${eur(projTotal(o))} · nog ${o.exp-S.day} dag(en) om te beslissen</div></div>`;
 if(!p)return'';
 const j=S.jobs.find(x=>x.proj===p.id);
 return`<div class="card pj" style="margin-top:12px"><div class="row sp"><h3>${PROJ[p.key].n}</h3><button data-a="tab" data-t="projecten">Bekijken</button></div>${pbar((p.at+(j?(j.si+j.prog/j.need[j.si])/j.steps.length:0))/p.phases.length*100,'p')}<div class="mut">Fase ${p.at+1} van ${p.phases.length}: ${p.phases[p.at].n.toLowerCase()}</div></div>`;
}
V.projecten=()=>{
 const head='<div class="sec"><h2>Grote projecten</h2></div>',p=S.project,o=S.projOffer;
 const gal=S.gallery.length?`<div class="sec"><h2>Galerij</h2><span class="mut">${S.gallery.length} ${S.gallery.length===1?'gebouw':'gebouwen'}</span></div><div class="grid">${[...S.gallery].reverse().map(g=>`<div class="card">${projSvg(g.key)}<div class="row sp" style="margin-top:8px"><h3>${PROJ[g.key].n}</h3><span class="stars">${STAR(g.st)}</span></div><div class="mut">${esc(g.client)} · ${dateStr(g.day)}${g.gen&&g.gen!==S.legacy.gen?` · generatie ${g.gen}`:''} · ${eur(g.tot)}</div></div>`).join('')}</div>`:'';
 if(S.lvl<PLVL&&!p)return`${head}<div class="card"><h3>🔒 Vanaf niveau ${PLVL}</h3><p class="mut">Bouw mee aan een stadhuis, een stationshal of een kathedraal. Grote projecten verlopen in fases, met een voorschot, betaling per fase en een bonus als alles op tijd is.</p>${projSvg('kathedraal')}<div style="margin-top:10px">${pbar(S.lvl/PLVL*100,'p')}</div><div class="mut">Je bent niveau ${S.lvl}</div></div>${gal}`;
 if(p)return`${head}<div class="card pj">${projSvg(p.key,p)}<div class="row sp" style="margin-top:10px"><h3>${PROJ[p.key].n}</h3><span class="chip">Fase ${p.at+1}/${p.phases.length}</span></div><div class="mut">${esc(p.client)} · gestart ${dateStr(p.start)}</div>${phaseList(p)}<div class="row sp" style="margin-top:10px"><span>Bonus bij voltooiing</span><b class="${p.late?'warn':'ok'}">${eur(projBonus(p))}</b></div>${p.late?`<div class="wl warn">${p.late} ${p.late===1?'fase was':'fases waren'} te laat: je bonus is kleiner.</div>`:''}<div class="row" style="margin-top:10px"><button class="p" data-a="tab" data-t="productie">Naar productie</button><button data-a="pjStop">Stopzetten</button></div></div>${gal}`;
 if(o)return`${head}<div class="card pj">${projSvg(o.key,o)}<div class="row sp" style="margin-top:10px"><h3>${PROJ[o.key].n}</h3><b class="kpi" style="font-size:22px">${eur(projTotal(o))}</b></div><div class="mut">${esc(o.client)} · beslis binnen ${o.exp-S.day} dag(en)</div><p>${PROJ[o.key].d}</p>${phaseList(o)}<table style="margin-top:8px"><tbody><tr><td>Voorschot bij de start</td><td class="n ok"><b>${eur(projAdvance(o))}</b></td></tr><tr><td>Bonus als alles op tijd is</td><td class="n ok"><b>${eur(projBonus(o))}</b></td></tr><tr><td>Totale tijd</td><td class="n">max. ${projDays(o)} dagen</td></tr></tbody></table><p class="mut">Elke fase is een opdracht in je productie; de volgende start vanzelf. Je andere opdrachten lopen gewoon door.</p><div class="row"><button class="p" data-a="pjStart">Project starten</button><button data-a="pjNo">Weigeren</button></div></div>${gal}`;
 return`${head}<div class="card"><h3>Even geen groot project</h3><p class="mut">${S.day<S.projNext?'Je naam gaat rond. Binnen enkele weken komt er een nieuw project langs.':'Er kan elke dag een groot project binnenkomen. Je krijgt dan een melding.'} Met een draaibank, graveur of ervaren steenkapper krijg je projecten met meer fases.</p></div>${gal}`;
};
