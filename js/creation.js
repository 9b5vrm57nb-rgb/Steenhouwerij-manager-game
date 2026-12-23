/* Steenhouwerij Manager – creation.js
 * Aanmaken van werknemers, machines en aanvragen; verkoper, aankoper, groeve, concurrent, rondleiding en offline opbrengst.
 * Klassiek script: deelt de globale scope met de andere bestanden in js/ (zie index.html voor de volgorde).
 */
function mkWorker(role,sk,name){
 const w={id:id(),name:name||pick(FN)+' '+pick(LN),role,sk:Object.assign({zagen:0,polijsten:0,kappen:0,cnc:0,graveren:0,plaatsen:0},sk),xp:{},morale:70,fat:0,health:100,off:0,why:'',hrs:0};
 w.trait=Math.random()<0.65?pick(Object.keys(TRAITS)):'';
 w.wage=Math.round(fair(w)*R(0.92,1.08));return initPerson(w);
}
function genCands(){
 S.cands=[];const n=RI(3,5);
 for(let i=0;i<n;i++){const role=pick(Object.keys(ROLES));const sk={};for(const k in ROLES[role])sk[k]=RI(ROLES[role][k][0],ROLES[role][k][1]);S.cands.push(mkWorker(role,sk))}
}
function addMachine(type,cond){S.machines.push({id:id(),type,lvl:1,cond:cond||100,broken:false,used:0})}
function estHours(steps,mat,m2){return steps.reduce((a,s)=>{const o=OPS[s];return a+o.b*(o.fx?1:m2)*(o.nh?1:MATS[mat].h)},0)}
function tplOk(x){for(let i=0;i<10;i++){const ms=x.mats.filter(m=>unl('mats',m));if(!ms.length)return false;if(x.st(pick(ms)).every(s=>!canStep(s)))return true}return false}
const feasible=o=>(!o.req||S.up[o.req])&&o.steps.every(s=>!canStep(s))&&o.m2*waste()<=cap();
function officeDeal(o){
 const of=S.office,c=client(o.client);of.st.offers++;
 const p=Math.min(1,chance(o,of.mk)+0.04*of.lvl+(has('sales')?0.1*ef('sales'):0));
 if(Math.random()<p){o.pay=Math.round(o.pay*(1+of.mk)/10)*10;accept(o);of.st.won++;of.st.val+=o.pay;log(`${of.name} (verkoper) sloot een deal: ${o.n} voor ${o.client}, ${eur(o.pay)}.`,'ok');if(of.mk<0)c.rel=clamp(c.rel+4,0,100)}
 else{S.offers=S.offers.filter(x=>x!==o);of.st.lost++;c.rel=clamp(c.rel-1,0,100)}
 of.xp++;if(of.lvl<5&&of.xp>=12*of.lvl){of.xp=0;of.lvl++;log(`${of.name} is een betere verkoper geworden (niveau ${of.lvl}).`,'ok')}
}
/* Steen die de aangenomen opdrachten nog moeten gebruiken, per steensoort (incl. zaagverlies en vervangplaten). */
function stoneNeeds(){
 const n={};S.jobs.forEach(j=>{const q=(j.mt?0:r1(j.m2*waste()))+(j.extra||0);if(q>0)n[j.mat]=r1((n[j.mat]||0)+q)});return n;
}
const jobStone=j=>r1((j.mt?0:r1(j.m2*waste()))+(j.extra||0));
const onWay=mat=>S.incoming.filter(i=>i.mat===mat).reduce((a,b)=>a+b.m2,0);
/* Besteladvies: wat is er te kort (na voorraad en leveringen onderweg), bij wie en voor hoeveel?
 * We bestellen enkel als een opdracht daarmee volledig rond is: halve voorraden zouden de opslag vullen en alles stilleggen.
 * q=0 betekent: geen plaats in de opslag. */
function orderPlan(){
 const by={};let room=Math.floor(r1(cap()-stockTot()));
 for(const j of S.jobs){
  const n=jobStone(j);if(n<=0)continue;
  const p=by[j.mat]??={mat:j.mat,have:S.stock[j.mat]+onWay(j.mat),raw:0,q:0,short:0},d=r1(n-p.have);
  if(d<=0){p.have-=n;continue}
  p.short=r1(p.short+d);
  const q=Math.ceil(r1(p.raw+d));
  if(q-p.q<=room){room-=q-p.q;p.q=q;p.raw=r1(p.raw+d);p.have=0}
 }
 return Object.values(by).filter(p=>p.short>0).map(({mat,short,q})=>{
  let sup='groothandel';
  if(mat==='arduin'&&q>0){const min=SUP.groeve.min;if(q>=min)sup='groeve';else if(min-q<=room){room-=min-q;q=min;sup='groeve'}}
  return{mat,short,sup,q,cost:matPrice(mat,sup)*q,days:SUP[sup].days};
 });
}
function placeOrder(mat,sup,q,desc){
 spend('mat',matPrice(mat,sup)*q,desc||`${q} m² ${MATS[mat].s} (${SUP[sup].n})`);S.incoming.push({mat,m2:q,arr:S.day+SUP[sup].days});cnt('buy_'+mat,q);
}
/* Zit alles vast? Dat is zo als er niets onderweg is, geen enkele wachtende opdracht genoeg steen heeft en er voor geen enkele plaats is.
 * Geeft wat er dan weg mag voor de eerste in de rij: eerst restjes die niemand nodig heeft, daarna steen voor latere opdrachten. */
function roomPlan(){
 const wait=S.jobs.filter(j=>jobStone(j)>0);
 if(!wait.length||S.incoming.length||wait.some(j=>S.stock[j.mat]>=jobStone(j))||orderPlan().some(p=>p.q>0))return[];
 const j=wait[0],need=stoneNeeds();
 let want=r1(Math.ceil(r1(jobStone(j)-S.stock[j.mat]))-(cap()-stockTot()));if(want<=0)return[];
 const out={},take=(k,max)=>{const q=r1(Math.min(max,want));if(q>0){out[k]=r1((out[k]||0)+q);want=r1(want-q)}};
 const other=Object.keys(S.stock).filter(k=>k!==j.mat&&S.stock[k]>0);
 for(const k of other)take(k,S.stock[k]-(need[k]||0));
 for(const k of other)take(k,S.stock[k]-(out[k]||0));
 return want>0?[]:Object.entries(out).map(([k,q])=>({k,q,v:Math.round(q*MATS[k].p*S.prices[k]*0.7)}));
}
function makeRoom(who){
 const p=roomPlan();if(!p.length)return false;
 const v=p.reduce((a,x)=>a+x.v,0),txt=p.map(x=>`${num(x.q)} m² ${MATS[x.k].s}`).join(', ');
 p.forEach(x=>{S.stock[x.k]=r1(S.stock[x.k]-x.q)});earn(v,'Plaats gemaakt: '+txt);
 log(`${who||'Je'} verkocht ${txt} om plaats te maken in de opslag.`,'');return true;
}
const autoBuy=()=>has('aankoper')||(S.office.hired&&S.office.on&&S.office.buy);
function officeBuy(){
 makeRoom(has('aankoper')?S.staff.aankoper.name:S.office.name);
 for(const p of orderPlan()){
  if(!p.q||S.cash-p.cost<2000)continue;
  const who=has('aankoper')?S.staff.aankoper.name:S.office.name;placeOrder(p.mat,p.sup,p.q,`${p.q} m² ${MATS[p.mat].s} (besteld door ${who})`);log(`${who} bestelde ${p.q} m² ${MATS[p.mat].s}.`,'');
 }
}
/* Snel bestellen: alles wat te kort is, of enkel één steensoort. */
function quickOrder(mat){
 const plan=orderPlan().filter(p=>p.q>0&&(!mat||p.mat===mat));if(!plan.length)return;
 if(S.cash<plan.reduce((a,p)=>a+p.cost,0))return toast('Niet genoeg geld');
 plan.forEach(p=>placeOrder(p.mat,p.sup,p.q));
 toast('Besteld: '+plan.map(p=>`${p.q} m² ${MATS[p.mat].s}`).join(', '));
}
/* Na een getekende offerte: meteen de ontbrekende steen aanbieden (niet als je kantoor dat zelf doet). */
function offerStone(mat){
 if(autoBuy())return;
 const p=orderPlan().find(x=>x.mat===mat);if(!p||!p.q||S.cash<p.cost)return;
 showModal('Steen bestellen?',`<p style="text-align:center">Getekend! Je komt nog <b>${num(p.short)} m² ${MATS[mat].s}</b> te kort voor je opdrachten.</p><p class="mut" style="text-align:center">${p.q} m² bij ${SUP[p.sup].n} · levering over ${p.days} dagen</p>`,[{l:'Bestellen '+eur(p.cost),p:1,f:()=>quickOrder(mat)},{l:'Later'}]);
}
function loadDays(o){
 const h={};const add=(s,v)=>h[s]=(h[s]||0)+Math.max(0,v);
 S.jobs.forEach(j=>{for(let i=j.si;i<j.steps.length;i++)add(j.steps[i],j.need[i]-(i===j.si?j.prog:0))});
 if(o)o.steps.forEach(s=>{const p=OPS[s];add(s,p.b*(p.fx?1:o.m2)*(p.nh?1:MATS[o.mat].h))});
 const ws=S.workers.filter(w=>w.off<=0);if(!ws.length)return 99;
 let tot=0,mx=0;
 for(const s in h){const p=OPS[s];const el=ws.filter(w=>w.sk[p.sk]>=(p.min||0));if(!el.length)return 99;
  const sp=el.reduce((a,w)=>a+0.6+0.15*w.sk[p.sk],0);let d=h[s]/(sp*7);
  if(p.mach){const nm=S.machines.filter(m=>p.mach.includes(m.type)&&!m.broken).length;if(!nm)return 99;d=Math.max(d,h[s]/(nm*7*0.9))}
  mx=Math.max(mx,d);tot+=h[s]}
 return Math.max(mx,tot/(ws.length*7*0.9))*1.4;
}
/* De technieker kijkt drie keer per werkdag alle machines na. Er blijft altijd wat geld in kas voor onderhoud. */
function techRound(){
 if(!sopt('technieker'))return;
 const who=S.staff.technieker.name;
 for(const m of S.machines){
  if(m.broken){const c=repairCost(m);if(S.cash<c)continue;spend('maint',c,'Herstelling '+MT[m.type].n);m.broken=false;m.cond=Math.max(m.cond,60);cnt('maint');log(`${who} herstelde de ${MT[m.type].n.toLowerCase()} voor ${eur(c)}.`,'ok')}
  else if(m.cond<50){const c=maintCost(m);if(S.cash<c+2000)continue;spend('maint',c,'Onderhoud '+MT[m.type].n);m.cond=100;cnt('maint');log(`${who} gaf de ${MT[m.type].n.toLowerCase()} onderhoud voor ${eur(c)}.`,'')}
 }
}
function officeHour(){
 techRound();
 const of=S.office;
 if(autoBuy())officeBuy();
 if(!of.hired||!of.on)return;
 let n=0;
 for(const o of [...S.offers].sort((a,b)=>b.pay-a.pay)){
  if(S.jobs.length>=of.max||n>=(has('sales')?3:2))break;
  if(!feasible(o))continue;
  const need=o.m2*waste()+S.jobs.filter(j=>!j.mt).reduce((s,j)=>s+j.m2*waste(),0)+(stockTot()-S.stock[o.mat]);if(need>cap())continue;
  if(loadDays(o)+2>o.days)continue;
  const short=Math.max(0,o.m2*waste()-S.stock[o.mat]);if(short*matPrice(o.mat,o.mat==='arduin'?'groeve':'groothandel')>S.cash-3000)continue;
  officeDeal(o);n++;
 }
}
function rivalDay(){
 if(S.story.end)return;/* overgenomen of vrede: geen last meer */
 const r=S.rival;r.rep=clamp(r.rep+R(-0.3,0.6)+(r.rep<25+S.lvl*5?0.2:-0.3),5,95);
 if(r.cd>0)r.cd--;
 if(sopt('marketing')&&r.cd<=0&&r.rep>S.rep-15&&S.cash>campCost()*3){spend('other',campCost(),'Reclamecampagne (marketeer)');r.rep=clamp(r.rep-8,5,95);r.cd=14;addRep(2);log(`${S.staff.marketing.name} lanceerde een reclamecampagne tegen ${r.name}.`,'ok')}
 if(S.offers.length&&Math.random()<Math.min(0.25,0.06*r.rep/Math.max(S.rep,10))*dif().riv*(has('marketing')?0.5:1)){const o=pick(S.offers);S.offers=S.offers.filter(x=>x!==o);r.stolen++;log(`${r.name} kaapte de aanvraag "${o.n}" van ${o.client} weg!`,'warn');toast(`${r.name} kaapte een aanvraag weg!`)}
 if(!S.boost.prijsoorlog&&r.rep>S.rep-10&&Math.random()<0.012*dif().riv){S.boost.prijsoorlog=7;log(`Prijsoorlog! ${r.name} verlaagt zijn prijzen: nieuwe aanvragen betalen 7 dagen 15% minder.`,'bad')}
}
const TUT=[
 ['Ga naar Aanvragen (in de balk onderaan of het menu ☰) en tik op Offerte maken.',()=>S.jobs.length>0||S.stats.done>0],
 ['Druk bovenaan op ▶ om de tijd te laten lopen.',()=>!S.paused||S.day>0],
 ['Kijk in Productie hoe je opdracht stap voor stap vordert.',()=>S.seenProd],
 ['Wacht tot een opdracht klaar is en tik op het Overzicht op Innen.',()=>(S.cnt.earn||0)>0],
 ['Bestel steen bij Voorraad, zodat je nooit zonder valt.',()=>Object.keys(S.cnt).some(k=>k.startsWith('buy_'))],
 ['Claim je eerste missie op het Overzicht.',()=>(S.cnt.claimed||0)>0]
];
function tutCheck(){if(S.tut>=TUT.length)return;while(S.tut<TUT.length&&TUT[S.tut][1]())S.tut++;if(S.tut>=TUT.length&&!S.tutDone){S.tutDone=1;earn(500,'Rondleiding voltooid');toast('Rondleiding klaar! +€ 500');confetti()}}
const tutCard=()=>S.tut<TUT.length?`<div class="card tut"><div class="row sp"><b>Rondleiding ${S.tut+1}/${TUT.length}</b><button data-a="tutSkip">Overslaan</button></div><p style="margin:6px 0 0">${TUT[S.tut][0]}</p>${pbar(S.tut/TUT.length*100,'p')}</div>`:'';
function offlineCheck(last=S.lastSeen){
 S.lastSeen=Date.now();if(!last||S.over)return;
 const mins=(Date.now()-last)/60000;if(mins<10)return;
 const hrs=Math.min(8,mins/60);
 const ws=S.weeks.slice(-4);const daily=ws.length?ws.reduce((a,w)=>a+(w.rev-w.cost),0)/ws.length/7:0;
 const amt=Math.round(hrs*Math.max(daily*0.6,120*S.lvl)*(S.office.hired?1.25:1)/10)*10;
 const xp=Math.round(hrs*8*Math.sqrt(S.lvl));
 const h=Math.floor(mins/60),m=Math.round(mins%60);
 showModal('Terwijl je weg was',`<div class="big" style="color:#e67700">${eur(amt)}</div><p style="text-align:center">Je was ${h?h+' u ':''}${m} min weg. Je team werkte gewoon door${S.office.hired?` en ${esc(S.office.name)} hield de klanten tevreden`:''}.</p><p class="mut" style="text-align:center">+${xp} XP · maximaal 8 uur telt mee</p>`,[{l:'Innen',p:1,f:()=>{earn(amt,'Opbrengst terwijl je weg was');gainXP(xp);coins();sound('coin')}}]);
}
function freshOffers(n){for(let i=0;i<n&&S.offers.length<10;i++)genOffer()}
function canStep(s){const o=OPS[s];if(o.mach&&!S.machines.some(m=>o.mach.includes(m.type)))return 'machine';if(o.req&&!S.up[o.req])return 'up';if(!S.workers.some(w=>w.sk[o.sk]>=(o.min||0)))return 'skill';return ''}
/* Richtprijs voor een opdracht: steen, werkuren, investeringen, reputatie en erfgoed. */
function stdPay(cl,mat,m2,hours){
 let pay=m2*MATS[mat].p*1.25+hours*CL[cl].r;
 if(cl==='part'&&S.up.showroom)pay*=1.1;
 if(cl!=='part'&&S.up.export)pay*=1.15;
 return pay*(tal('zaken')?1.06:1)*(1-squeeze())*(0.9+S.rep/600)*(1+Math.min(0.5,S.legacy.pts*0.01));
}
function genOffer(easy,force){
 const mo=dateOf(S.day).m;
 let pool=easy?TPL.filter(t=>t.easy):TPL.filter(t=>t.min<=S.rep+5&&unl('tpl',t.id)&&(!t.req||S.up[t.req]));
 if(force)pool=TPL.filter(t=>t.id===force);
 if(!pool.length)return null;
 const ev=curEvent();const wt=x=>(x.w?x.w*(x.se?x.se(mo):1):0)*(ev&&ev.tpl[x.id]?ev.tpl[x.id]:1)+(!x.w&&ev&&ev.tpl[x.id]?ev.tpl[x.id]*2:0);
 if(!pool.some(x=>wt(x)>0))return null;
 let t,mat,steps,ok=false;
 for(let tries=0;tries<30&&!ok;tries++){
  t=wpick(pool,pool.map(wt));
  const mats=t.mats.filter(m=>unl('mats',m));if(!mats.length)continue;
  mat=easy&&mats.includes('arduin')&&Math.random()<0.75?'arduin':pick(mats);
  steps=t.st(mat);
  ok=steps.every(s=>!canStep(s));
 }
 if(!ok)return null;
 let cn=pick(CL[t.cl].names);
 const known=CL[t.cl].names.filter(n=>S.clients[n]&&S.clients[n].rel>=25);
 if(known.length&&Math.random()<0.5)cn=wpick(known,known.map(n=>S.clients[n].rel));
 const cr=S.clients[cn]?S.clients[cn].rel:0;
 let m2=r1(R(t.m2[0],t.m2[1]));let big=false;
 if(cr>=75&&Math.random()<0.35){m2=r1(m2*1.7);big=true}
 m2=Math.max(0.3,Math.min(m2,r1(cap()*0.9/waste())));
 const hours=estHours(steps,mat,m2);
 let pay=stdPay(t.cl,mat,m2,hours)*R(0.9,1.2)*(S.boost.vip?1.25:1)*(S.boost.gouden?1.2:1)*(S.boost.prijsoorlog?0.85:1)*(1+cr/1000);
 pay=Math.round(pay/10)*10;
 const days=Math.max(RI(t.dl[0],t.dl[1]),Math.ceil(hours/6)+3)+(cr>=50?3:0);
 const o={id:id(),tpl:t.id,n:(big?'Groot project: ':'')+t.n,client:cn,cl:t.cl,mat,m2,steps,pay,days,hours,exp:S.day+RI(3,6),req:t.req||''};
 S.offers.push(o);return o;
}
