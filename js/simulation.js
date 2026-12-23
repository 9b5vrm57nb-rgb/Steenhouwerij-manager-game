/* Steenhouwerij Manager – simulation.js
 * De simulatie: werkuren, afwerken van opdrachten, einde van de dag, week en maand, gebeurtenissen.
 * Klassiek script: deelt de globale scope met de andere bestanden in js/ (zie index.html voor de volgorde).
 */
/* Samen werken: vanaf een stap van 16 uur werk mag er iemand bij, vanaf 40 uur nog iemand. */
const CREW_PACE=[1,0.8,0.7],CREW_SK=2;
/* Tempo van de eerste (0), tweede (1) en derde (2) man; een ploegbaas laat de helpers vlotter meewerken. */
const crewPace=n=>CREW_PACE[n]+(n&&has('ploegbaas')?0.1*ef('ploegbaas'):0);
const crewMax=j=>j.need[j.si]>=40?3:j.need[j.si]>=16?2:1;
const nameList=a=>a.length>1?a.slice(0,-1).join(', ')+' en '+a[a.length-1]:a[0];
/* Beste vrije machine voor een bewerking. */
const freeMach=(o,used)=>S.machines.filter(x=>o.mach.includes(x.type)&&!x.broken&&!used.has(x.id)).sort((a,b)=>(b.lvl*(MT[b.type].sp||1))-(a.lvl*(MT[a.type].sp||1)))[0];
const freeWorker=(o,used,min)=>S.workers.filter(w=>!used.has(w.id)&&w.off<=0&&w.sk[o.sk]>=min).sort((a,b)=>b.sk[o.sk]-a.sk[o.sk])[0];
/* Eén vakman werkt één uur aan de huidige stap van een opdracht. */
function workOne(j,w,m,pace){
 const s=j.steps[j.si],o=OPS[s],sk=w.sk[o.sk];
 let rate=(0.6+0.15*sk)*(1-Math.max(0,w.fat-60)/100)*(0.8+w.morale/250)*(w.trait==='snel'?1.2:w.trait==='perfect'?0.85:1)*(has('planner')?1.05:1)*mentorSlow(w)*pace;
 if(S.boost.turbo)rate*=1.5;
 if(m){rate*=(1+0.25*(m.lvl-1))*(MT[m.type].sp||1)*(m.cond<30?0.8:1);if(s==='zagen'&&S.up.kraan)rate*=1.1}
 let q=45+(w.trait==='perfect'?10:w.trait==='snel'?-5:0)+sk*9+(m?m.lvl*4+(m.cond-60)*0.15:5)-Math.max(0,w.fat-60)*0.3+R(-8,8);
 q=clamp(q+(S.boost.kwaliteit?15:0)+(tal('vak')?8:0),5,100);
 j.prog+=rate;j.qa+=q*rate;j.qw+=rate;j.team.push(w.id);if(!(j.by??=[]).includes(w.id))j.by.push(w.id);if(m)j.mids.push(m.id);
 w.hrs++;statHour(w,q);
 learnHour(w,o.sk,rate);
 const dust=o.d*MATS[j.mat].q*(S.up.afzuiging?0.4:1)*(S.up.nat&&m?0.7:1);
 S.week.dust=(S.week.dust||0)+dust;
 w.health=clamp(w.health-dust*0.08*(S.up.pbm?0.5:1),0,100);
 if(Math.random()<0.0006*(1+w.fat/50)*(S.up.pbm?0.5:1)*(w.trait==='zorg'?0.5:1)*(has('preventie')?0.5:1)){w.off=RI(3,12);w.why='Arbeidsongeval';spend('other',800,'Arbeidsongeval '+w.name);addRep(-1);log(`Ongeval! ${w.name} is ${w.off} dagen afwezig.`,'bad')}
 if(m){m.used++;m.cond=clamp(m.cond-0.3*MATS[j.mat].h*(S.up.nat?0.85:1),0,100);
  spend('energy',4*m.lvl*(S.up.zonnepanelen?0.5:1));
  if(m.cond<50&&Math.random()<(50-m.cond)/1500){m.broken=true;log(`Storing: ${MT[m.type].n} is kapot. Laat hem herstellen.`,'bad')}}
 if(j.prog>=j.need[j.si]){
  if(s==='zagen'&&Math.random()<MATS[j.mat].brk*(S.up.kraan?0.5:1)*(1.3-sk*0.12)*(m&&m.type==='waterjet'?0.3:1)*(w.trait==='zorg'?0.5:1)){
   j.prog=j.need[j.si]*0.6;j.extra=r1(Math.max(0.3,j.m2*0.3));S.stats.broken++;log(`Plaat gebroken bij het zagen (${j.n}, ${MATS[j.mat].s}). Er is ${num(j.extra)} m² extra nodig.`,'bad');
  }else{j.si++;j.prog=0;if(j.si>=j.steps.length)finish(j)}
 }
}
function workHour(){
 const usedM=new Set(),usedW=new Set(),big=[];
 /* Eerst krijgt elke opdracht één vakman, in volgorde van voorrang. */
 for(const j of S.jobs){
  j.team=[];j.mids=[];
  if(j.extra>0){if(S.stock[j.mat]>=j.extra){S.stock[j.mat]=r1(S.stock[j.mat]-j.extra);j.extra=0}else{j.status='Wacht op materiaal (vervangplaat)';continue}}
  if(!j.mt){const need=r1(j.m2*waste());if(S.stock[j.mat]>=need){S.stock[j.mat]=r1(S.stock[j.mat]-need);j.mt=1;S.week.matUse=(S.week.matUse||0)+need}else{j.status=`Wacht op materiaal (${num(need)} m² ${MATS[j.mat].s})`;continue}}
  const s=j.steps[j.si],o=OPS[s];
  if(o.req&&!S.up[o.req]){j.status='Vereist: '+UPS[o.req].n;continue}
  if(s==='plaatsen'&&S.frost>0){j.status='Vorst: plaatsen niet mogelijk';continue}
  let m=null;
  if(o.mach){m=freeMach(o,usedM);if(!m){j.status=S.machines.some(x=>o.mach.includes(x.type))?'Wacht op vrije machine':'Geen machine: '+o.mach.map(t=>MT[t].n).join(' of ');continue}}
  const w=freeWorker(o,usedW,o.min||0);
  if(!w){j.status='Wacht op vakman ('+SKN[o.sk]+')';continue}
  j.status=`${o.n}: ${w.name.split(' ')[0]}${m?' op '+MT[m.type].n:''}`;
  usedW.add(w.id);if(m)usedM.add(m.id);
  const si=j.si,mx=crewMax(j);
  workOne(j,w,m,1);
  if(mx>1&&!j.fin&&j.si===si&&!j.extra)big.push([j,mx,m]);
 }
 /* Wie dan nog vrij is, springt bij op een grote opdracht (met een eigen machine als dat nodig is). */
 for(const [j,mx,first] of big){
  const si=j.si,o=OPS[j.steps[si]];
  for(let n=1;n<mx&&!j.fin&&j.si===si&&!j.extra;n++){
   const m=o.mach?freeMach(o,usedM):null,w=freeWorker(o,usedW,Math.max(CREW_SK,o.min||0));
   if(!w||(o.mach&&!m))break;
   usedW.add(w.id);if(m)usedM.add(m.id);
   workOne(j,w,m,crewPace(n)*bondPace(j,w));
  }
  if(j.team.length>1)j.status=`${o.n}: ${nameList(j.team.map(id=>S.workers.find(w=>w.id===id).name.split(' ')[0]))}${first?' op '+MT[first.type].n:''}`;
 }
 S.jobs=S.jobs.filter(j=>!j.fin);
}
function finish(j){
 j.fin=1;const q=jobQuality(j);const late=Math.max(0,S.day-j.deadline);
 let pay=j.pay*(1+(q-70)*0.005)*(1-Math.min(0.4,late*0.03));
 const st=q>=85?3:q>=65?2:1;
 if(late)S.streak=0;else{S.streak++;pay*=1+Math.min(0.1,S.streak*0.01)}
 let msg=`Afgewerkt: ${j.n} voor ${j.client}. ${STAR(st)} (kwaliteit ${Math.round(q)}%).`;
 if(q<45){pay*=0.8;addRep(-3);msg+=' De klant klaagt en krijgt 20% korting.'}
 addRep(1+(q-65)/12-(j.proj?Math.min(5,late*1.5):late*1.5)+(st===3?1:0));
 if(late){S.stats.late++;msg+=` ${late} dag(en) te laat, reeks verbroken.`}else if(S.streak>1)msg+=` Reeks op tijd: ${S.streak}!`;
 S.stats.done++;if(j.tpl==='resto')S.stats.resto++;
 {const c=client(j.client),before=TIER(c.rel);{let g=st*5-2;if(g>0&&has('sales'))g*=1.5;c.rel=clamp(c.rel+g-late*6-(q<45?10:0),0,100)}c.jobs++;c.rev+=Math.round(pay);const after=TIER(c.rel);
  if(after!==before&&c.rel>=25&&['Nieuw','Bekend','Vaste klant','Partner'].indexOf(after)>['Nieuw','Bekend','Vaste klant','Partner'].indexOf(before)){addRep(1);log(`${j.client} is nu ${after.toLowerCase()} van je steenhouwerij!`,'ok');setTimeout(()=>toast(`♥︎ ${j.client} is nu ${after.toLowerCase()}!`),1500)}}
 cnt('done');cnt('tpl_'+j.tpl);if(st===3)cnt('stars3');if(!late)cnt('ontime');
 pay=Math.round(pay);
 S.ready.push({id:j.id,n:j.n,client:j.client,pay,st,d:S.day,xp:Math.round(12+pay/60)});
 const auto=sopt('boekhouder');
 if(auto){collect(S.ready[S.ready.length-1],true);log(`${S.staff.boekhouder.name} (boekhouder) inde ${eur(pay)} van ${j.client}.`,'ok')}
 if(j.proj)phaseDone(j,st,late);
 weekJob(j,st,late);statJob(j,pay);
 peopleJob(j);
 log(msg,late||q<45?'warn':'ok');toast(`${STAR(st)} ${j.n} is klaar! ${auto?`${eur(pay)} is geïnd.`:'Tik op Innen.'}`);sound('done');
}
function endDay(){
 const we=weekend(S.day);
 if(!we)mentorDay();
 for(const w of S.workers){
  if(!we){spend('wage',w.wage+(S.overtime?w.wage*0.3125:0))}
  w.fat=clamp(w.fat+(we?-15:(w.hrs>8?(w.trait==='sterk'?3:6):-4)),0,100);w.hrs=0;
  w.health=clamp(w.health+(w.off>0?1.5:we?0.3:0),0,100);
  if(w.off>0){w.off--;if(w.off<=0){if(w.why==='Meesterproef')endProof(w);w.why=''}}
  else if(w.health<60&&Math.random()<0.04*(has('preventie')?0.5:1)){w.off=RI(2,5);w.why='Ziek (luchtwegen)';log(`${w.name} is ziek: stof eist zijn tol (gezondheid ${Math.round(w.health)}%).`,'warn')}
  const target=55+(w.loyal?10:0)+(has('preventie')?5:0)+(has('ploegbaas')?6*ef('ploegbaas'):0)+(tal('mensen')?10:0)+(S.workers.some(x=>x.trait==='gezellig'&&x!==w)?5:0)+(S.up.pbm?8:0)+(S.up.afzuiging?5:0)-w.fat/3+clamp((w.wage-fair(w))/8,-15,15)-(100-w.health)/5;
  w.morale=clamp(w.morale+(target-w.morale)*0.1,0,100);
 }
 if(!we&&S.office.hired)spend('wage',S.office.wage);
 if(!we)for(const k in S.staff)if(S.staff[k].hired)spend('wage',S.staff[k].wage);
 if(sopt('planner')&&S.jobs.length){S.jobs.sort((a,b)=>a.deadline-b.deadline);const left=Math.min(...S.jobs.map(j=>j.deadline-S.day));const need=loadDays(null)/1.4;const ot=need>left-1;if(ot!==S.overtime){S.overtime=ot;log(`${S.staff.planner.name} zet de overuren ${ot?'aan: er dreigt een deadline te sneuvelen':'uit: de planning zit goed'}.`,'')}}
 if(has('preventie')&&!weekend(S.day+1))for(const w of S.workers)if(w.off<=0&&w.fat>85){w.off=1;w.why='Rustdag (preventie)';w.fat=Math.max(0,w.fat-30)}
 for(const w of [...S.workers]){if(w.morale<(w.loyal?5:15)&&Math.random()<(w.loyal?0.03:0.1)){S.workers=S.workers.filter(x=>x!==w);log(`${w.name} heeft ontslag genomen (lage moraal).`,'bad')}}
 for(const r of S.ready.filter(r=>S.day-r.d>=2)){collect(r,true);log(`${r.n}: de klant heeft zelf betaald (${eur(r.pay)}).`,'')}
 if(!we){quarryDay();rivalDay();storyDay();peopleDay()}
 S.day++;S.hour=0;
 const arr=S.incoming.filter(i=>i.arr<=S.day);for(const i of arr){S.stock[i.mat]=r1(S.stock[i.mat]+i.m2);log(`Levering: ${num(i.m2)} m² ${MATS[i.mat].s} is binnen.`,'')}
 S.incoming=S.incoming.filter(i=>i.arr>S.day);
 for(const k in S.prices)S.prices[k]=clamp(S.prices[k]*(1+R(-0.015,0.015))+(1-S.prices[k])*0.02,0.75,1.45);
 S.offers=S.offers.filter(o=>o.exp>S.day);
 let rate=(1.2+S.rep/40+Object.values(S.clients).filter(c=>c.rel>=50).length*0.15)*(S.up.website?1.2:1)*(S.up.showroom?1.3:1)*(S.up.vestiging?1.2:1)*(S.story.end==='vrede'?1.15:1)*(S.boost.premie?1.3:1)*(S.boost.beurs?1.4:1)*(S.boost.stroom?2:1)*(has('marketing')?1+0.25*ef('marketing'):1)*(weekend(S.day)?0.3:1);
 if(!S.crate&&Math.random()<0.06){S.crate=true;log('Er staat een verrassingspakket voor je klaar!','ok')}
 while(rate>0&&S.offers.length<(S.boost.stroom?14:10)){if(Math.random()<Math.min(1,rate))genOffer();rate-=1}
 for(const j of S.jobs){if(S.day===j.deadline+1)log(`Deadline gemist: ${j.n} voor ${j.client}.`,'bad');if(S.day>j.deadline)addRep(-0.3)}
 const mo=dateOf(S.day).m;
 if(S.frost>0)S.frost--;else if((mo>=11||mo<=1)&&Math.random()<0.15){S.frost=RI(1,3);log('Vorst: de komende dagen kan er niet geplaatst worden.','warn')}
 for(const k in S.boost){S.boost[k]--;if(S.boost[k]<=0)delete S.boost[k]}
 syncEvent();projectDay();checkTabs();
 if(S.day%7===0)weekly();
 if(dateOf(S.day).d===1)monthly();
 if(!weekend(S.day)&&Math.random()<0.09)randomEvent();
 S.hist.push(Math.round(S.cash));if(S.hist.length>180)S.hist.shift();
 for(const a of ACH){if(!S.ach[a.id]&&a.c()){S.ach[a.id]=S.day;if(a.r)earn(a.r,'Bonus doel: '+a.n);log(`Doel behaald: ${a.n}${a.r?' (+'+eur(a.r)+')':''}`,'ok');showModal('Doel behaald!',`<p><b>${a.n}</b></p>${a.r?`<p>Je krijgt een bonus van ${eur(a.r)}.</p>`:'<p>Je bent een echte meester-steenhouwer. Speel gerust verder!</p>'}`,[{l:'Verder',p:1}])}}
 bustCheck();
}
function weekly(){
 spend('rent',rentCost(),'Huur werkplaats');
 spend('other',insurance(),'Verzekeringen');
 for(const l of S.loans){spend('loan',l.pay,'Aflossing lening');l.left--}
 S.loans=S.loans.filter(l=>l.left>0);
 const w=S.week;const cost=(w.wage||0)+(w.energy||0)+(w.mat||0)+(w.maint||0)+(w.rent||0)+(w.other||0)+(w.loan||0)+(w.invest||0);
 S.weeks.push({d:S.day,rev:w.rev||0,cost,wage:w.wage||0,mat:w.mat||0,energy:w.energy||0,maint:w.maint||0,rent:w.rent||0,other:w.other||0,loan:w.loan||0,invest:w.invest||0,dust:w.dust||0});
 if(S.weeks.length>26)S.weeks.shift();
 log(`Weekrapport: omzet ${eur(w.rev||0)}, kosten ${eur(cost)}.`,'');
 for(const k in S.staff){const s=S.staff[k];if(s.hired){s.wk=(s.wk||0)+1;if(s.lvl<3&&s.wk>=6*s.lvl){s.lvl++;log(`${s.name} (${OFFICE[k].n}) heeft meer ervaring: niveau ${s.lvl}.`,'ok')}}}
 S.week={};genCands();save();
}
function monthly(){
 if(Math.random()<0.3){
  const a=S.up.afzuiging,p=S.up.pbm;
  if(!a&&!p){spend('other',2500,'Boete arbeidsinspectie');addRep(-3);showModal('Arbeidsinspectie',`<p>De inspectie meet te veel kwartsstof in je werkplaats. Zonder afzuiging en beschermingsmiddelen krijg je een boete van ${eur(2500)}.</p><p class="mut">Fijn kwartsstof (silica) kan longziekte veroorzaken. Afzuiging, natbewerking en FFP3-maskers helpen.</p>`,[{l:'Begrepen',p:1}])}
  else if(!a||!p){spend('other',750,'Waarschuwing arbeidsinspectie');log('Arbeidsinspectie: waarschuwing en kleine boete (€ 750). Werk je veiligheid bij.','warn')}
  else{addRep(2);log('Arbeidsinspectie: alles in orde. Goed voor je reputatie.','ok')}
 }
}
const DEC=[
 {c:()=>S.cash>2500,t:'Natuursteenbeurs',d:'De organisatoren van de natuursteenbeurs bieden je een stand aan voor € 2.000. Meer zichtbaarheid betekent meer aanvragen.',o:[{l:'Stand huren (€ 2.000)',f:()=>{spend('other',2000,'Stand natuursteenbeurs');S.boost.beurs=21;addRep(4);log('Je stond op de beurs: meer aanvragen de komende 3 weken.','ok')}},{l:'Niet deze keer'}]},
 {c:()=>S.workers.length>0,mk:()=>{let w=pick(S.workers);if(w.loyal)w=pick(S.workers);/* wie hier is opgeleid, vraagt minder vaak opslag */return{t:'Loonsopslag gevraagd',d:`${w.name} (${w.role}) vraagt 10% opslag: van ${eur(w.wage)} naar ${eur(w.wage*1.1)} per dag.`,o:[{l:'Opslag geven',f:()=>{w.wage=Math.round(w.wage*1.1);w.morale=clamp(w.morale+25,0,100);log(`${w.name} is blij met de opslag.`,'ok')}},{l:'Weigeren',f:()=>{w.morale=clamp(w.morale-20,0,100);log(`${w.name} is teleurgesteld.`,'warn')}}]}}},
 {c:()=>cap()-stockTot()>=20,mk:()=>{const m=pick(['marmer','graniet','kalksteen'].filter(k=>unl('mats',k)));const pr=Math.round(MATS[m].p*0.7*20);return{t:'Partij in uitverkoop',d:`Een leverancier ruimt een partij op: 20 m² ${MATS[m].n} voor ${eur(pr)} (30% korting), morgen geleverd.`,o:[{l:'Kopen',f:()=>{if(S.cash<pr)return toast('Niet genoeg geld');spend('mat',pr,'Partij '+MATS[m].s);S.incoming.push({mat:m,m2:20,arr:S.day+1})}},{l:'Nee bedankt'}]}}},
 {c:()=>true,t:'Rondleiding voor een school',d:'Een technische school vraagt of hun leerlingen een dag mogen meekijken. Het kost wat tijd van je team, maar het is goed voor je naam en misschien vind je zo een leerling.',o:[{l:'Welkom!',f:()=>{addRep(3);S.workers.forEach(w=>w.fat=clamp(w.fat+10,0,100));const l=mkWorker('Leerling',{zagen:1,polijsten:1,kappen:0});S.cands.push(l);log('De leerlingen waren enthousiast. Er staat een leerling bij je kandidaten.','ok')}},{l:'Geen tijd'}]},
 {c:()=>!S.up.afzuiging,t:'Klachten uit de buurt',d:'Buurtbewoners klagen over stof en lawaai. De gemeente vraagt maatregelen.',o:[{l:'Afzuiging installeren (€ 6.000)',f:()=>{spend('invest',6000,'Stofafzuiging');S.up.afzuiging=1;addRep(2)}},{l:'Excuses en een bloemetje (€ 300)',f:()=>{spend('other',300,'Excuses aan buren');addRep(-3)}}]},
 {c:()=>S.machines.some(m=>m.type==='zaag'),mk:()=>{const m2=RI(4,8);const pay=Math.round(m2*MATS.arduin.p*1.35+estHours(['zagen','kanten','zoeten'],'arduin',m2)*CL.aann.r)*2;return{t:'Spoedopdracht',d:`Aannemer Metselbeek heeft dringend ${m2} m² arduin dorpels nodig binnen 5 dagen en betaalt het dubbele: ${eur(pay)}.`,o:[{l:'Aannemen',f:()=>{const o={id:id(),tpl:'dorpel',n:'Spoed: dorpels',client:'Aannemer Metselbeek',cl:'aann',mat:'arduin',m2,steps:['zagen','kanten','zoeten'],pay,days:5,hours:0,req:''};accept(o,true)}},{l:'Afslaan'}]}}},
 {c:()=>S.machines.length<slots()&&S.cash>3500,t:'Tweedehands machine',d:'Een collega gaat met pensioen en verkoopt zijn bouchardeermachine voor € 3.500 (conditie 70%).',o:[{l:'Kopen',f:()=>{spend('invest',3500,'Tweedehands bouchardeermachine');addMachine('boucharde',70)}},{l:'Nee'}]}
];
function randomEvent(){
 const r=Math.random();
 if(r<0.65){const e=pickEvent();if(e)showModal(e.t,`<p>${e.d}</p>`,e.o.map((o,i)=>({l:o.l,p:i===0,f:o.f})))}
 else if(r<0.77){const m=pick(Object.keys(MATS));S.prices[m]=clamp(S.prices[m]*1.2,0.75,1.45);log(`Prijsstijging: ${MATS[m].s} wordt duurder op de markt.`,'warn')}
 else if(r<0.885){S.boost.premie=30;log('De overheid verhoogt de renovatiepremie: de komende maand meer aanvragen.','ok')}
 else{S.boost.vip=10;log('Een bekende architect beveelt je aan: 10 dagen lang betere prijzen.','ok')}
}
function tick(){
 if(weekend(S.day)){endDay();return}
 const lim=S.overtime?10:8;
 if(S.hour===0||S.hour===3||S.hour===6)officeHour();
 if(S.hour<lim)workHour();
 S.hour++;
 if(S.hour>=lim)endDay();
}
