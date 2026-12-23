/* Steenhouwerij Manager – people.js
 * De verhalen van je personeel: verjaardagen, dromen, vriendschappen en ruzies, levensgebeurtenissen en pensioen.
 * Klassiek script: deelt de globale scope met de andere bestanden in js/ (zie index.html voor de volgorde).
 *
 * Werknemer: s = getal voor het portret, age, bd = verjaardag (dag 0–364, 0 = 1 maart), since = dag van indiensttreding,
 *   dream = sleutel in DREAMS, dn = tellertje voor de droom, dreams = vervulde dromen, diary = [{d,t}]
 * S.bond = [{a,b,v}]  twee werknemers (ids): v = 1 vrienden, -1 ruzie
 * S.ppl = {d: laatst nagekeken dag, next: dag van het volgende verhaal, last: laatste verhalen}
 * S.wall = [{name,s,role,age,years,d}]  wie met pensioen ging
 */
const first=w=>esc(w.name.split(' ')[0]);
const say=(w,t)=>{w.diary=[{d:S.day,t},...(w.diary||[])].slice(0,6)};
const cheer=(w,v)=>{w.morale=clamp(w.morale+v,0,100)};
const yearsIn=w=>Math.max(0,(S.day-(+w.since||0))/365);
const ROLEC={Zager:'#339af0',Polijster:'#12b886',Steenkapper:'#e8590c','CNC-operator':'#5c7cfa',Graveur:'#e64980',Plaatser:'#f59f00',Allround:'#7048e8',Leerling:'#adb5bd'};
const face=(w,size)=>portrait({s:w.s,name:w.name,c:Object.hasOwn(ROLEC,w.role)?ROLEC[w.role]:'#adb5bd',grey:+w.age>=56},size);

/* ---- Dromen ---- */
const DREAMS={
 meester:{t:'Een vak helemaal beheersen',s:'vaardigheid 5 in één vak',p:w=>Math.max(...Object.values(w.sk))/5,ok:w=>Math.max(...Object.values(w.sk))<5},
 jaar:{t:'Een vaste plek vinden',s:'een jaar bij jou werken',p:w=>yearsIn(w),ok:w=>yearsIn(w)<0.3},
 loon:{t:'Sparen voor een huis',s:'60 werkdagen met minstens 10% boven het marktloon',p:w=>(w.dn||0)/60,day:w=>w.wage>=fair(w)*1.1,ok:()=>true},
 sfeer:{t:'Elke dag met plezier gaan werken',s:'40 werkdagen met een moraal van 75 of meer',p:w=>(w.dn||0)/40,day:w=>w.morale>=75,ok:()=>true},
 leer:{t:'Het vak doorgeven',s:'een leerling naar de meesterproef begeleiden',p:w=>w.dn?1:0,ok:w=>Math.max(...Object.values(w.sk))>=3},
 kunst:{t:'Iets maken dat blijft',s:'meewerken aan een restauratie of beeldhouwwerk',p:w=>w.dn?1:0,ok:w=>S.lvl>=5&&w.sk.kappen+w.sk.zagen+w.sk.polijsten>0},
 groot:{t:'Aan iets groots bouwen',s:'meewerken aan een fase van een groot project',p:w=>w.dn?1:0,ok:()=>S.lvl>=8}
};
const dreamOf=w=>Object.hasOwn(DREAMS,w.dream)?DREAMS[w.dream]:null;
const dreamPct=w=>{const d=dreamOf(w);return d?clamp(d.p(w)||0,0,1):0};
function newDream(w){const l=Object.keys(DREAMS).filter(k=>!(w.dreams||[]).includes(k)&&DREAMS[k].ok(w));w.dream=l.length?pick(l):'';w.dn=0}
function dreamDone(w){
 const d=dreamOf(w);if(!d)return;
 const had=w.loyal;w.dreams=[...(w.dreams||[]),w.dream];w.dream='';w.loyal=1;cheer(w,25);addRep(1);cnt('droom');say(w,`Droom vervuld: ${d.t.toLowerCase()}`);
 log(`De droom van ${w.name} is uitgekomen: ${d.t.toLowerCase()}.`,'ok');confetti();sound('lvl');
 showModal('Een droom komt uit',`<div style="text-align:center">${face(w,100)}</div><p style="text-align:center"><b>${esc(w.name)}</b> droomde hiervan: <b>${d.t.toLowerCase()}</b>. En dankzij jou is het gelukt.</p><p style="text-align:center">${first(w)} straalt${had?'':' en blijft je voortaan trouw ♥︎'}. Je krijgt 60 XP.</p>`,[{l:'Wat mooi!',p:1}]);
 gainXP(60);
}
/* Droom die door één gebeurtenis vervuld wordt (meegewerkt, leerling geslaagd). */
function dreamHit(w,k){if(w&&w.dream===k)w.dn=1}
/* Aangeroepen als een opdracht klaar is: iedereen die eraan werkte, telt mee. */
function peopleJob(j){
 for(const id of j.by||[]){const w=S.workers.find(x=>x.id===id);if(!w)continue;
  if(j.proj)dreamHit(w,'groot');if(j.tpl==='resto'||j.tpl==='beeld')dreamHit(w,'kunst')}
}

/* ---- Vrienden en ruzies ---- */
const bondOf=(a,b)=>S.bond.find(x=>x.a===a&&x.b===b||x.a===b&&x.b===a);
const bondsOf=w=>S.bond.filter(x=>x.a===w.id||x.b===w.id).map(x=>({v:x.v,o:S.workers.find(y=>y.id===(x.a===w.id?x.b:x.a))})).filter(x=>x.o);
function setBond(a,b,v){S.bond=S.bond.filter(x=>x!==bondOf(a.id,b.id));if(v)S.bond.push({a:a.id,b:b.id,v})}
/* Vrienden werken samen 8% vlotter, met ruzie 12% trager. */
function bondPace(j,w){let f=1;for(const id of j.team||[]){const b=bondOf(id,w.id);if(b)f*=b.v>0?1.08:0.88}return f}
function crewBond(j){
 const t=j.team||[];for(let i=0;i<t.length;i++)for(let k=i+1;k<t.length;k++){const b=bondOf(t[i],t[k]);if(b){const [x,y]=[t[i],t[k]].map(id=>S.workers.find(w=>w.id===id));if(x&&y)return`<div class="wl ${b.v>0?'ok':'warn'}">${b.v>0?'♥︎':'⚡︎'} ${first(x)} en ${first(y)} ${b.v>0?'zijn vrienden en werken vlotter samen':'hebben ruzie en werken trager samen'}</div>`}}
 return'';
}
function bondDay(){
 S.bond=S.bond.filter(x=>S.workers.some(w=>w.id===x.a)&&S.workers.some(w=>w.id===x.b));
 for(const j of S.jobs){const t=j.team||[];if(t.length<2)continue;const [a,b]=t.map(id=>S.workers.find(w=>w.id===id));
  if(a&&b&&!bondOf(a.id,b.id)&&bondsOf(a).length<2&&bondsOf(b).length<2&&Math.random()<0.05){setBond(a,b,1);cheer(a,6);cheer(b,6);say(a,`Bevriend geraakt met ${b.name}`);say(b,`Bevriend geraakt met ${a.name}`);log(`${a.name} en ${b.name} zijn vrienden geworden. Samen werken ze vlotter.`,'ok');return}}
}

/* ---- Verhalen ---- */
const free=()=>S.workers.filter(w=>w.off<=0);
const skTop=w=>Object.keys(w.sk).sort((a,b)=>w.sk[b]-w.sk[a])[0];
/* k = sleutel, c(w) = past dit bij deze persoon, mk(w) = {t, d, o: keuzes} */
const TALES=[
 {k:'baby',c:w=>+w.age<45&&+w.age>=21&&!(w.diary||[]).some(x=>x.t.startsWith('Ouder')),mk:w=>({t:'Geboortekaartje',d:`${first(w)} is ouder geworden! Een gezonde baby van drieënhalve kilo.`,o:[
  {l:'Vijf dagen vrij',f:()=>{w.off=5;w.why='Geboorteverlof';cheer(w,22);say(w,'Ouder geworden')}},{l:`Cadeau (${eur(150)})`,f:()=>{spend('other',150,'Geboortegeschenk '+w.name);cheer(w,10);say(w,'Ouder geworden')}}]})},
 {k:'zorg',c:()=>true,mk:w=>({t:'Zorgen thuis',d:`De moeder van ${first(w)} ligt in het ziekenhuis. ${first(w)} vraagt wat tijd om te helpen.`,o:[
  {l:'Neem een week',f:()=>{w.off=5;w.why='Zorgverlof';cheer(w,20);say(w,'Kreeg een week om voor familie te zorgen')}},{l:'Twee dagen',f:()=>{w.off=2;w.why='Zorgverlof';cheer(w,6)}},{l:'Dat lukt nu niet',f:()=>{cheer(w,-20);say(w,'Mocht geen verlof nemen voor familie')}}]})},
 {k:'cursus',c:w=>S.cash>4000&&!isApp(w)&&w.sk[skTop(w)]<5,mk:w=>{const k=skTop(w);return{t:'Leergierig',d:`${first(w)} zag een avondcursus ${SKN[k].toLowerCase()} van twee weken en wil zich graag bijscholen.`,o:[
  {l:`Betalen (${eur(500)})`,f:()=>{spend('other',500,'Avondcursus '+w.name);cheer(w,8);say(w,`Volgde een avondcursus ${SKN[k].toLowerCase()}`);gainSkill(w,k,40)}},{l:'Dit jaar niet',f:()=>cheer(w,-6)}]}}},
 {k:'idee',c:w=>yearsIn(w)>0.15,mk:w=>({t:'Een goed idee',d:`${first(w)} heeft op een kladje getekend hoe de werkplaats beter ingedeeld kan worden. Het kost een halve dag en wat hout.`,o:[
  {l:`Doen (${eur(200)})`,f:()=>{spend('invest',200,'Werkplaats herschikt');cheer(w,14);S.machines.forEach(m=>{m.cond=clamp(m.cond+10,0,100)});say(w,'Bedacht een betere indeling voor de werkplaats');gainXP(25);log(`Het idee van ${w.name} werkt: de machines draaien soepeler.`,'ok')}},{l:'Laat maar zo',f:()=>cheer(w,-5)}]})},
 {k:'voorschot',c:w=>S.cash>6000&&!w.owe,mk:w=>({t:'Een voorschot',d:`De auto van ${first(w)} is stuk. Kun je ${eur(1200)} voorschieten? Over vier weken krijg je het terug.`,o:[
  {l:`Voorschieten (${eur(1200)})`,f:()=>{spend('other',1200,'Voorschot '+w.name);w.owe={d:S.day+28,a:1200};cheer(w,14)}},{l:'Dat doe ik niet',f:()=>cheer(w,-8)}]})},
 {k:'neef',c:()=>S.cands.length<8,mk:w=>({t:'Iemand uit de familie',d:`${first(w)} heeft een familielid dat ook in het vak zit en werk zoekt. “Echt een harde werker, ik sta ervoor in.”`,o:[
  {l:'Laat maar komen',f:()=>{const n=mkWorker(pick(['Zager','Polijster','Steenkapper']),{zagen:RI(1,3),polijsten:RI(1,3),kappen:RI(1,4)},pick(FN)+' '+w.name.split(' ').slice(1).join(' '));n.trait=n.trait||'sterk';S.cands.unshift(n);cheer(w,6);toast('Kijk bij Personeel → Kandidaten')}},{l:'Geen plaats'}]})},
 {k:'hobby',c:()=>S.workers.length>=3,mk:w=>{const h=pick(['de lokale quiz','het petanquetornooi','de stoempwedstrijd','de zeepkistenrace']);return{t:'Trots op het team',d:`${first(w)} heeft het team ingeschreven voor ${h}. Of je truien met het logo van de zaak wilt betalen?`,o:[
  {l:`Tuurlijk (${eur(S.workers.length*35)})`,f:()=>{spend('other',S.workers.length*35,'Truien voor het team');S.workers.forEach(x=>cheer(x,7));addRep(1);say(w,`Deed met het team mee aan ${h}`)}},{l:'Zonder truien',f:()=>cheer(w,-2)}]}}},
 {k:'ruzie',c:w=>free().some(o=>o!==w&&!bondOf(o.id,w.id)),mk:w=>{const o=pick(free().filter(o=>o!==w&&!bondOf(o.id,w.id))),kans=clamp(0.5+(has('ploegbaas')?0.2:0)+(tal('mensen')?0.15:0)+(w.trait==='gezellig'||o.trait==='gezellig'?0.1:0),0,0.95);return{t:'Ruzie in de werkplaats',w2:o,d:`${first(w)} en ${first(o)} staan te roepen. Het gaat over ${pick(['de radio','wie de zaag niet proper maakte','een geleende beitel die kwijt is','de laatste koffiekoek'])}.`,o:[
  {l:`Samen aan tafel (${Math.round(kans*100)}%)`,f:()=>{if(Math.random()<kans){setBond(w,o,1);cheer(w,6);cheer(o,6);log(`${w.name} en ${o.name} praatten het uit en zijn nu vrienden.`,'ok');toast(`${first(w)} en ${first(o)} hebben het uitgepraat`)}else{setBond(w,o,-1);log(`Het gesprek liep fout: ${w.name} en ${o.name} hebben ruzie.`,'warn');toast(`${first(w)} en ${first(o)} hebben ruzie`)}}},
  {l:'Laat ze maar',f:()=>{setBond(w,o,-1);cheer(w,-6);cheer(o,-6);log(`${w.name} en ${o.name} hebben ruzie en werken trager samen.`,'warn')}}]}}},
 {k:'vrede',c:w=>bondsOf(w).some(x=>x.v<0),mk:w=>{const o=bondsOf(w).find(x=>x.v<0).o;return{t:'Zand erover?',w2:o,d:`${first(w)} is de ruzie met ${first(o)} beu en vraagt of jij wilt bemiddelen.`,o:[
  {l:`Pintje na het werk (${eur(30)})`,f:()=>{spend('other',30,'Pintjes voor de vrede');setBond(w,o,1);cheer(w,8);cheer(o,8);log(`${w.name} en ${o.name} hebben hun ruzie begraven.`,'ok')}},{l:'Ze zijn groot genoeg',f:()=>{if(Math.random()<0.4)setBond(w,o,0)}}]}}}
];
function tell(){
 const ws=free();if(!ws.length)return;
 const pool=TALES.filter(x=>!S.ppl.last.includes(x.k)).map(x=>[x,ws.filter(w=>x.c(w))]).filter(([,l])=>l.length);if(!pool.length)return;
 const [x,l]=pick(pool),w=pick(l),e=x.mk(w);S.ppl.last=[...S.ppl.last,x.k].slice(-4);
 showModal(e.t,`<div class="faces">${face(w,84)}${e.w2?face(e.w2,84):''}</div><p style="text-align:center"><b>${esc(w.name)}</b>${e.w2?` en <b>${esc(e.w2.name)}</b>`:` · ${esc(w.role)}, ${num(+w.age||30)} jaar`}</p><p style="text-align:center">${e.d}</p>`,e.o.map((o,i)=>({l:o.l,p:i===0,f:o.f})));
}

/* ---- Verjaardag en pensioen ---- */
const PENSION=65;
function birthday(w){
 w.age=(+w.age||30)+1;
 if(w.age>=PENSION)return pension(w);
 if(w.age===PENSION-1){say(w,'Laatste jaar voor het pensioen');log(`${w.name} wordt ${w.age} en gaat volgend jaar met pensioen. Zoek op tijd een opvolger.`,'warn')}
 /* een ploegbaas regelt de taart zelf */
 if(has('ploegbaas')&&w.age<PENSION-1){spend('other',45,'Verjaardagstaart '+w.name);cheer(w,12);S.workers.forEach(x=>cheer(x,2));say(w,`Vierde ${w.age} jaar met taart op het werk`);log(`${w.name} werd ${w.age}. ${S.staff.ploegbaas.name} zorgde voor taart.`,'ok');toast(`${esc(w.name)} is jarig: taart!`);return}
 showModal('Hiep hiep hoera!',`<div class="faces">${face(w,96)}</div><p style="text-align:center"><b>${esc(w.name)}</b> wordt vandaag <b>${w.age}</b>.${w.age===PENSION-1?' Volgend jaar gaat '+first(w)+' met pensioen.':''}</p>`,[
  {l:`Taart voor iedereen (${eur(45)})`,p:1,f:()=>{spend('other',45,'Verjaardagstaart '+w.name);cheer(w,12);S.workers.forEach(x=>cheer(x,2));say(w,`Vierde ${w.age} jaar met taart op het werk`)}},{l:'Een dikke proficiat',f:()=>cheer(w,3)}]);
}
function pension(w){
 const stay=clamp(0.15+w.morale/160+(w.loyal?0.1:0),0.1,0.85),k=skTop(w);
 const go=party=>{
  S.workers=S.workers.filter(x=>x!==w);S.wall.unshift({name:w.name,s:w.s,role:w.role,age:w.age,years:Math.round(yearsIn(w)*10)/10,d:S.day});S.wall=S.wall.slice(0,40);
  const l=S.workers.filter(x=>x.sk[k]<5&&x.sk[k]>0).sort((a,b)=>b.sk[k]-a.sk[k])[0];
  if(party){spend('other',500,'Afscheidsfeest '+w.name);S.workers.forEach(x=>cheer(x,8));addRep(3)}
  if(l&&w.sk[k]>l.sk[k]){l.sk[k]++;say(l,`Leerde de knepen van ${w.name}`);log(`${w.name} gaf de knepen van het vak door aan ${l.name} (${SKN[k]} ${l.sk[k]}).`,'ok')}
  log(`${w.name} is met pensioen. Bedankt voor alles!`,'ok');toast(`${esc(w.name)} staat voortaan op de erewand`);
 };
 showModal('Een leven lang steen',`<div class="faces">${face(w,100)}</div><p style="text-align:center"><b>${esc(w.name)}</b> is ${w.age} en legt de beitel neer${yearsIn(w)>=0.5?`, na ${num(yearsIn(w))} jaar bij jou`:''}.</p><p class="mut" style="text-align:center">${first(w)} geeft de knepen van het vak door aan een collega en krijgt een plaats op de erewand.</p>`,[
  {l:`Groot feest (${eur(500)})`,p:1,f:()=>go(true)},{l:'Een warme handdruk',f:()=>go(false)},
  {l:`Vraag nog één jaar (${Math.round(stay*100)}%)`,f:()=>{if(Math.random()<stay){cheer(w,5);say(w,'Bleef een jaar langer');log(`${w.name} blijft nog een jaar.`,'ok');toast(`${first(w)} blijft nog een jaar!`)}else go(false)}}]);
}

/* ---- Elke werkdag ---- */
function peopleDay(){
 bondDay();
 for(const w of S.workers){
  const d=dreamOf(w);if(d&&d.day&&d.day(w))w.dn=(w.dn||0)+1;
  if(w.owe&&S.day>=w.owe.d){earn(+w.owe.a||0,'Voorschot terug van '+w.name);S.week.rev-=+w.owe.a||0;S.stats.rev-=+w.owe.a||0;log(`${w.name} betaalde het voorschot netjes terug.`,'ok');say(w,'Betaalde een voorschot terug');delete w.owe}
 }
 /* verjaardagen, ook die in het voorbije weekend */
 const from=Math.max(S.ppl.d+1,S.day-6),bdays=[];for(let d=from;d<=S.day;d++)for(const w of S.workers)if(w.bd===d%365&&S.day-w.since>0)bdays.push(w);
 S.ppl.d=S.day;
 if(bdays.length){bdays.forEach(birthday);return}
 const done=S.workers.find(w=>!isApp(w)&&dreamOf(w)&&dreamPct(w)>=1);if(done){dreamDone(done);return}
 for(const w of S.workers)if(!isApp(w)&&!dreamOf(w)&&(w.dreams||[]).length<3&&Math.random()<0.02)newDream(w);
 if(S.day>=S.ppl.next){S.ppl.next=S.day+RI(16,30);tell()}
}

/* ---- Beginwaarden en oude spellen ---- */
function initPerson(w){
 w.s=RI(1,99999);w.bd=RI(0,364);w.since=S.day;w.diary=[];w.dreams=[];
 w.age=w.role==='Leerling'?RI(17,21):Math.random()<0.1?RI(60,63):RI(22,57);
 if(w.role==='Leerling'){w.dream='';w.dn=0}else newDream(w);
 return w;
}
function migratePeople(){
 S.bond=Array.isArray(S.bond)?S.bond.filter(b=>b&&(b.v===1||b.v===-1)):[];S.wall??=[];S.ppl??={d:S.day,next:S.day+4,last:[]};
 /* van wie er al was, weten we niet sinds wanneer */
 for(const w of [...S.workers,...S.cands])if(w.age===undefined){initPerson(w);if(S.day>0&&S.workers.includes(w))w.old=1}
}

/* ---- Op de kaart bij Personeel ---- */
function personInfo(w){
 const d=dreamOf(w),b=bondsOf(w),y=yearsIn(w);
 return`<div class="mut" style="margin-top:8px">${num(+w.age||30)} jaar · jarig op ${dateStr(clamp(+w.bd||0,0,364),1)} · ${w.old?'al een hele tijd bij jou':y<0.1?'pas in dienst':`${num(y)} jaar bij jou`}</div>
  ${b.length?`<div class="row" style="margin-top:6px">${b.map(x=>`<span class="chip" style="background:${x.v>0?'#ffe3ec;color:#c2255c':'#fff4e6;color:#c2410c'}">${x.v>0?'♥︎ Bevriend met':'⚡︎ Ruzie met'} ${first(x.o)}</span>`).join('')}</div>`:''}
  ${isApp(w)?'':d?`<div class="dream"><b>Droom: ${d.t}</b><div class="mut">${d.s}</div>${pbar(dreamPct(w)*100,'p')}</div>`:(w.dreams||[]).length?`<div class="dream"><b>${w.dreams.length===1?'Eén droom is uitgekomen':`${num(w.dreams.length)} dromen zijn uitgekomen`} ♥︎</b></div>`:''}
  ${(w.diary||[]).length?`<div class="mut" style="margin:6px 0">${w.diary.slice(0,3).map(x=>`${dateStr(+x.d||0,1)}: ${esc(x.t)}`).join('<br>')}</div>`:''}`;
}
const wallCard=()=>S.wall.length?`<div class="sec"><h2>Erewand</h2><span class="mut">Met pensioen, nooit vergeten</span></div><div class="card"><div class="shelf">${S.wall.map(w=>`<div>${face({...w,age:65},58)}<small>${esc(w.name)}</small><small class="mut">${esc(w.role)}${+w.years>=0.5?` · ${num(+w.years)} jaar`:''}</small></div>`).join('')}</div></div>`:'';
