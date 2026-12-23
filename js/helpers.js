/* Steenhouwerij Manager – helpers.js
 * Hulpfuncties en spelsystemen: datum, geld, ontgrendelingen, klanten, onderhandelen, bonussen, dagbeloning, missies, niveaus, events, effecten.
 * Klassiek script: deelt de globale scope met de andere bestanden in js/ (zie index.html voor de volgorde).
 */
let S=null,interacting=false,tickN=0,lastHTML='',lastNav='';
const $=s=>document.querySelector(s);
const R=(a,b)=>a+Math.random()*(b-a);
const RI=(a,b)=>Math.floor(R(a,b+1));
function pick(a){return a[Math.floor(Math.random()*a.length)]}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const r1=v=>Math.round(v*10)/10;
const num=v=>r1(v).toLocaleString('nl-BE');
const eur=v=>(v<0?'−':'')+'€\u00a0'+Math.abs(Math.round(v)).toLocaleString('nl-BE');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function dateOf(day){let y=1,m=2,d=day;while(d>=ML[m]){d-=ML[m];m++;if(m>11){m=0;y++}}return{y,m,d:d+1,wd:day%7}}
function dateStr(day,short){const t=dateOf(day);return short?`${t.d} ${MONTHS[t.m].slice(0,3)}`:`${WD[t.wd]} ${t.d} ${MONTHS[t.m]}, jaar ${t.y}`}
const weekend=d=>d%7>=5;
function wpick(a,w){const t=w.reduce((x,y)=>x+y,0);let r=Math.random()*t;for(let i=0;i<a.length;i++){r-=w[i];if(r<=0)return a[i]}return a[a.length-1]}
const id=()=>S.uid++;
function log(t,k){S.log.unshift({d:S.day,t,k:k||''});if(S.log.length>120)S.log.pop()}
function toast(t){const el=$('#toast');el.innerHTML=`<div class="toast">${t}</div>`;clearTimeout(toast.h);toast.h=setTimeout(()=>el.innerHTML='',3200)}
function spend(cat,a,desc){S.cash-=a;S.week[cat]=(S.week[cat]||0)+a;if(desc)S.led.unshift({d:S.day,t:desc,a:-a});if(S.led.length>80)S.led.pop()}
function earn(a,desc){S.cash+=a;S.week.rev=(S.week.rev||0)+a;S.stats.rev+=a;S.led.unshift({d:S.day,t:desc,a});if(S.led.length>80)S.led.pop()}
/* Vanaf 70 stijgt je reputatie veel trager (en steeds trager richting 100); verliezen tellen altijd volledig. */
const REP_SOFT=70;
function addRep(v){
 if(v>0){const vol=Math.min(v,Math.max(0,REP_SOFT-S.rep));S.rep+=vol;v-=vol;if(v>0)v*=0.15*((100-S.rep)/(100-REP_SOFT))**2}
 S.rep=clamp(S.rep+v,0,100);
}
/* Vaste kosten: per week (huur, verzekering, leningen) en gemiddeld per werkdag (met lonen). */
/* Moeilijkheid: tot niveau 3 rustig, daarna onderhandelen klanten scherper en stijgt de huur met je zaak mee. */
const HARD_LVL=3,RENT_STEP=50;
const squeeze=()=>clamp((S.lvl-HARD_LVL)*0.01,0,0.06)*dif().sq;
const rentCost=()=>650+RENT_STEP*dif().sq*Math.max(0,S.lvl-HARD_LVL)+500*(S.up.hal||0)+250*(S.up.opslag||0)+(S.up.showroom?300:0)+(S.up.vestiging?1500:0)+(S.story.end==='over'?500:0);
const insurance=()=>Math.round((120+S.machines.reduce((a,m)=>a+MT[m.type].p,0)*0.002+S.workers.length*25)*(has('boekhouder')?0.85:1));
const wageDay=()=>S.workers.reduce((a,w)=>a+w.wage,0)*(S.overtime?1.3125:1)+(S.office.hired?S.office.wage:0)+Object.keys(S.staff).filter(has).reduce((a,k)=>a+S.staff[k].wage,0);
const fixedDay=()=>wageDay()+(rentCost()+insurance()+S.loans.reduce((a,l)=>a+l.pay,0))/5;
const SAFE=8;
/* Hoeveel werkdagen kun je je vaste kosten nog betalen zonder nieuwe inkomsten? */
const runway=(cost,wage)=>Math.floor(Math.max(0,S.cash+S.ready.reduce((a,r)=>a+r.pay,0)-(cost||0))/Math.max(1,fixedDay()+(wage||0)));
const STORE_CAP=60;/* extra m² opslag met een magazijnier */
const cap=()=>60+100*(S.up.opslag||0)+(S.up.vestiging?200:0)+(S.story.end==='over'?100:0)+(has('magazijnier')?STORE_CAP:0);
const slots=()=>4+3*(S.up.hal||0)+(S.up.vestiging?6:0)+(S.story.end==='over'?3:0);
const stockTot=()=>Object.values(S.stock).reduce((a,b)=>a+b,0)+S.incoming.reduce((a,b)=>a+b.m2,0);
const waste=()=>(S.up.software?1.07:1.15)-(has('magazijnier')?0.04*ef('magazijnier'):0);
const matPrice=(m,sup)=>MATS[m].p*S.prices[m]*SUP[sup].m*(tal('neus')?0.88:1)*(has('aankoper')?1-0.1*ef('aankoper'):1);
const OFFICE={
 boekhouder:{n:'Boekhouder',lvl:2,hire:1500,wage:240,c:'#339af0',d:'Stuurt facturen meteen uit, zodat klanten dezelfde dag betalen. Verzekeringen 15% goedkoper.',opt:'Automatisch innen'},
 marketing:{n:'Marketeer',lvl:3,hire:2500,wage:280,c:'#f06595',d:'Meer aanvragen (+25%), de concurrent kaapt half zo vaak iets weg en kan zelf reclamecampagnes lanceren.',opt:'Automatische campagnes'},
 aankoper:{n:'Aankoper',lvl:4,hire:2000,wage:250,c:'#12b886',d:'Onderhandelt met leveranciers: alle steen 10% goedkoper. Bestelt zelf de steen die je opdrachten nodig hebben.'},
 planner:{n:'Werkvoorbereider',lvl:5,hire:2500,wage:270,c:'#f59f00',d:'Plant de productie op deadline, zet overuren aan als een opdracht te laat dreigt te komen en maakt het team 5% efficiënter.',opt:'Automatisch plannen'},
 technieker:{n:'Technieker',lvl:4,hire:2500,wage:250,c:'#5c7cfa',d:'Geeft machines onderhoud zodra hun conditie onder 50% zakt en herstelt ze als ze stuk zijn. Doet dat 20% goedkoper dan een externe firma. Upgraden doe je zelf.',opt:'Automatisch onderhoud'},
 magazijnier:{n:'Magazijnier',lvl:5,hire:1500,wage:170,c:'#20c997',d:'Stapelt slimmer en bewaart bruikbare reststukken: 60 m² extra opslag en 4% minder steenverlies bij het zagen.'},
 ploegbaas:{n:'Ploegbaas',lvl:7,hire:2000,wage:230,c:'#e8590c',d:'Houdt de sfeer goed en verdeelt het werk: 6 punten meer moraal voor iedereen, en helpers op een grote opdracht werken 10% sneller mee.'},
 preventie:{n:'Preventieadviseur',lvl:5,hire:2000,wage:250,c:'#e03131',d:'Halveert ongevallen en ziekte, geeft oververmoeide vakmensen een rustdag en +5 moraal voor iedereen.'},
 sales:{n:'Sales manager',lvl:6,hire:4000,wage:340,c:'#7048e8',d:'Coacht je verkoper: +10% kans op een getekende offerte, 3 offertes per ronde en vaste klanten groeien 50% sneller.',need:'verkoper'}
};
function has(k){return k==='verkoper'?S.office.hired:!!(S.staff&&S.staff[k]&&S.staff[k].hired)}
const ef=k=>1+0.2*((S.staff[k]&&S.staff[k].lvl||1)-1);
const sopt=k=>has(k)&&S.staff[k].auto!==false;
/* Onderhoud en herstelling: een eigen technieker is goedkoper (20%, tot 28% met ervaring). */
const techPrice=()=>has('technieker')?1-0.2*ef('technieker'):1;
const maintCost=m=>Math.round(MT[m.type].p*0.02*(1+(100-m.cond)/50)*techPrice());
const repairCost=m=>Math.round(MT[m.type].p*0.08*techPrice());
/* Machines gaan tot niveau 5; de laatste twee upgrades komen later vrij. */
const MACH_MAX=5,MACH_LVL={4:12,5:16};
const mupCost=m=>Math.round(machPrice(m.type)*0.4*m.lvl);
const mupNeed=m=>MACH_LVL[m.lvl+1]||1;
const fair=w=>(w.role==='Leerling'?130:180)+25*Object.values(w.sk).reduce((a,b)=>a+b,0);
const pct=r=>(r*100).toFixed(1).replace('.',',')+'%';
const debt=()=>S.loans.reduce((a,l)=>a+l.pay*l.left,0);
const assets=()=>S.machines.reduce((a,m)=>a+MT[m.type].p*0.4*(1+0.3*(m.lvl-1)),0)+Object.keys(S.up).reduce((a,k)=>a+UPS[k].p*0.3*S.up[k],0);
const creditLimit=()=>Math.round((15000+S.rep*900+assets()*0.5)/1000)*1000;
const payoffCost=l=>Math.round(l.amt*l.left/(l.wk||52)*1.01);
function loanOffer(amt,wk){
 const lim=creditLimit(),d=debt();
 let rate=0.045+(wk>52?0.01:wk<52?-0.005:0)+0.04*(d/Math.max(lim,1))-S.rep/2500;
 rate=clamp(rate,0.025,0.12);
 const pay=Math.round(amt*(1+rate*wk/52)/wk);
 let ok=true,why='';
 if(S.loans.some(l=>l.nood)){ok=false;why='Eerst moet je noodkrediet helemaal afbetaald zijn'}
 else if(S.loans.length>=3){ok=false;why='De bank geeft maximaal 3 leningen tegelijk'}
 else if(d+amt>lim){ok=false;why=`Boven je kredietlimiet: nog ${eur(Math.max(0,lim-d))} beschikbaar`}
 else if(S.cash<-10000){ok=false;why='De bank leent niet bij een kas onder −€ 10.000'}
 return{rate,pay,ok,why,lim,d};
}
const UNL=[
 {l:1,mats:['arduin','marmer','kalksteen'],mach:['zaag','kant','polijst','boucharde','brander'],tpl:['vensterbank','dorpel','trap','vloer'],up:['afzuiging','nat','pbm','kraan','software','opslag','website']},
 {l:2,mats:['graniet'],mach:['graveer'],tpl:['graf','gedenk','werkblad'],up:['hal']},
 {l:3,mats:['zandsteen'],tpl:['terras'],up:['bestelwagen','zonnepanelen']},
 {l:4,mats:['kwartsiet'],mach:['cnc'],tpl:['badkamer'],up:['showroom']},
 {l:5,tpl:['gevel']},
 {l:6,tpl:['resto'],up:['certificaat']},
 {l:8,mach:['waterjet'],tpl:['beeld']},
 {l:10,feat:['project']},
 {l:11,tpl:['schouw']},
 {l:12,mats:['travertijn'],mach:['draaibank'],tpl:['zuil'],feat:['mach4']},
 {l:15,feat:['groeve']},
 {l:16,feat:['mach5']},
 {l:17,mats:['onyx'],tpl:['balie']},
 {l:18,up:['vestiging']},
 {l:20,up:['export']}
];
function needLvl(kind,k){for(const u of UNL)if((u[kind]||[]).includes(k))return u.l;return 1}
const unl=(kind,k)=>S.lvl>=needLvl(kind,k);
const tplName=k=>TPL.find(x=>x.id===k).n;
function unlockList(u){return[...(u.mats||[]).map(k=>'Steen: '+MATS[k].n),...(u.mach||[]).map(k=>'Machine: '+MT[k].n),...(u.tpl||[]).map(k=>'Opdracht: '+tplName(k)),...(u.up||[]).map(k=>'Investering: '+UPS[k].n),...(u.feat||[]).map(k=>'Nieuw: '+{project:'grote projecten',groeve:'je eigen groeve',mach4:'machines tot niveau 4',mach5:'machines tot niveau 5'}[k])]}
function client(n){S.clients[n]??={rel:0,jobs:0,rev:0};return S.clients[n]}
const TIER=r=>r>=75?'Partner':r>=50?'Vaste klant':r>=25?'Bekend':'Nieuw';
const TIERC={Nieuw:'#868e96',Bekend:'#339af0','Vaste klant':'#12b886',Partner:'#f08c00'};
const campCost=()=>Math.round(2500*(1+S.lvl*0.25)/100)*100;
const legacyGain=()=>Math.floor((Math.floor(S.stats.rev/50000)+Math.max(0,S.lvl-9))*dif().leg);
const tierChip=n=>{const c=S.clients[n];if(!c||c.rel<25)return'';const tr=TIER(c.rel);return`<span class="chip" style="background:${TIERC[tr]};color:#fff">♥︎ ${tr}</span>`};
function chance(o,mk){
 if(mk<=0)return 1;
 const c=client(o.client);
 const k={part:2.2,aann:3.0,inst:1.8}[o.cl]*(1-S.rep/250)*(S.boost.vip?0.7:1)*(1-c.rel/170);
 return clamp(1-k*mk,0.03,1);
}
function negotiate(o){
 const opts=[[-0.1,'Korting −10%'],[0,'Vraagprijs'],[0.1,'+10%'],[0.2,'+20%'],[0.35,'+35%']];
 const c=client(o.client);
 showModal('Offerte maken',`<p style="text-align:center"><b>${esc(o.n)}</b> voor ${esc(o.client)} ${tierChip(o.client)}<br><span class="mut">${num(o.m2)} m² ${MATS[o.mat].s} · ${o.days} dagen · klant verwacht ${eur(o.pay)}</span></p><p class="mut" style="text-align:center">Hoe hoger je prijs, hoe kleiner de kans dat de klant tekent. Een goede band met de klant en een hoge reputatie helpen. Korting geven verbetert je band.</p>`,
  opts.map(([mk,l])=>({l:`<span class="ol">${l}</span><b>${eur(Math.round(o.pay*(1+mk)/10)*10)}</b><span class="oc" style="color:${chance(o,mk)>0.7?'#12b886':chance(o,mk)>0.4?'#f08c00':'#e03131'}">${Math.round(chance(o,mk)*100)}% kans</span>`,p:mk===0,f:()=>tryOffer(o,mk)})).concat([{l:'Annuleren'}]),'offer');
}
function tryOffer(o,mk){
 if(!S.offers.includes(o))return;
 const c=client(o.client);
 if(Math.random()<chance(o,mk)){
  o.pay=Math.round(o.pay*(1+mk)/10)*10;accept(o);offerStone(o.mat);
  if(mk<0){c.rel=clamp(c.rel+4,0,100);toast(`${o.client} is blij met je korting ♥︎`)}
  else if(mk>=0.2){toast(`Getekend aan een topprijs: ${eur(o.pay)}!`);fxText('Topprijs!','#7048e8');sound('coin')}
  else toast('Offerte getekend!');
 }else if(mk>=0.1&&Math.random()<0.55){
  const cp=Math.round(o.pay*(1+mk/2)/10)*10;
  showModal('Tegenbod',`<p style="text-align:center">${esc(o.client)} vindt ${eur(o.pay*(1+mk))} te duur, maar wil wel tekenen voor <b>${eur(cp)}</b>.</p>`,[{l:'Akkoord '+eur(cp),p:1,f:()=>{o.pay=cp;accept(o);toast('Offerte getekend!');offerStone(o.mat)}},{l:'Nee, laat maar',f:()=>{S.offers=S.offers.filter(x=>x!==o);c.rel=clamp(c.rel-2,0,100)}}]);
 }else{S.offers=S.offers.filter(x=>x!==o);c.rel=clamp(c.rel-2,0,100);toast(`${o.client} gaat naar een andere steenhouwer.`)}
}
const ITEMS={
 turbo:{n:'Turbo',d:'Alle productie 50% sneller.',days:3,c:'#ff6b4a',i:'»'},
 gouden:{n:'Gouden deal',d:'Nieuwe aanvragen betalen 20% meer.',days:5,c:'#f59f00',i:'€'},
 stroom:{n:'Klantenstroom',d:'Dubbel zoveel nieuwe aanvragen.',days:3,c:'#339af0',i:'✉︎'},
 kwaliteit:{n:'Meestershand',d:'+15% kwaliteit op al het werk.',days:3,c:'#845ef7',i:'★'},
 energie:{n:'Koffie & koeken',d:'Team meteen uitgerust en +20 moraal.',c:'#12b886',i:'♨︎'},
 monteur:{n:'Monteur',d:'Alle machines hersteld en op 100%.',c:'#5c7cfa',i:'⚙︎'}
};
function addItem(k,n){S.inv[k]=(S.inv[k]||0)+(n||1)}
const randItem=()=>pick(Object.keys(ITEMS));
function useItem(k){
 if(!S.inv[k])return;S.inv[k]--;const it=ITEMS[k];
 if(it.days){S.boost[k]=(S.boost[k]||0)+it.days;log(`Bonus actief: ${it.n} (${S.boost[k]} speeldagen).`,'ok')}
 else if(k==='energie'){S.workers.forEach(w=>{w.fat=0;w.morale=clamp(w.morale+20,0,100)});log('Koffie & koeken: je team is weer fris!','ok')}
 else if(k==='monteur'){S.machines.forEach(m=>{m.broken=false;m.cond=100});log('De monteur heeft alle machines in topvorm gebracht.','ok')}
 fxText(it.n+'!',it.c);sound('lvl');
}
const bchip=k=>`<span class="chip" style="background:${ITEMS[k].c};color:#fff">${ITEMS[k].i} ${ITEMS[k].n} · ${S.boost[k]}d</span>`;
const itemIcon=(k,sz)=>`<span class="iic" style="background:${ITEMS[k].c};width:${sz||40}px;height:${sz||40}px">${ITEMS[k].i}</span>`;
/* daily login */
const ymd=d=>d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
const today=()=>ymd(new Date());
const yesterday=()=>{const d=new Date();d.setDate(d.getDate()-1);return ymd(d)};
const dc=x=>Math.round(x*(1+(S.lvl-1)*0.2)/50)*50;
const DAILY=[
 {t:'Dag 1',d:()=>eur(dc(1000)),f:()=>earn(dc(1000),'Dagbeloning')},
 {t:'Dag 2',d:()=>'20 m² arduin',f:()=>{S.stock.arduin=r1(S.stock.arduin+20)}},
 {t:'Dag 3',d:()=>'Turbo',f:()=>addItem('turbo'),it:'turbo'},
 {t:'Dag 4',d:()=>eur(dc(2500))+' + 60 XP',f:()=>{earn(dc(2500),'Dagbeloning');gainXP(60)}},
 {t:'Dag 5',d:()=>'Monteur + Koffie',f:()=>{addItem('monteur');addItem('energie')},it:'monteur'},
 {t:'Dag 6',d:()=>'Gouden deal + klanten',f:()=>{addItem('gouden');addItem('stroom')},it:'gouden'},
 {t:'Dag 7',d:()=>'Schatkist: '+eur(dc(7500))+', 150 XP en 2 bonussen',f:()=>{earn(dc(7500),'Schatkist dag 7');gainXP(150);addItem(randItem());addItem(randItem());confetti()},chest:1}
];
const dailyReady=()=>S.daily.last!==today();
const dailyNext=()=>S.daily.last===yesterday()||S.daily.last===today()?(S.daily.last===today()?S.daily.streak:S.daily.streak%7+1):1;
function dailyHTML(){
 const nx=dailyNext(),rd=dailyReady(),lost=rd&&S.daily.last&&S.daily.last!==yesterday()&&S.daily.streak>0;
 return`<div class="cal">${DAILY.map((r,i)=>{const n=i+1,done=rd?n<nx:n<=nx,cur=rd&&n===nx;return`<div class="cd ${done?'done':''} ${cur?'cur':''} ${r.chest?'chest':''}"><small>${r.t}</small><div class="ci">${done?'✓':r.chest?'<svg viewBox="0 0 24 24" width="30" height="30"><rect x="3" y="9" width="18" height="11" rx="2" fill="#f59f00"/><path d="M3 9a9 5 0 0118 0z" fill="#e67700"/><rect x="10" y="11" width="4" height="4" rx="1" fill="#fff3bf"/></svg>':r.it?itemIcon(r.it,30):'<span class="iic" style="background:#12b886;width:30px;height:30px">€</span>'}</div><span>${r.d()}</span></div>`}).join('')}</div>
 ${lost?'<p class="bad" style="text-align:center">Je hebt een dag gemist: je reeks begint opnieuw bij dag 1.</p>':''}
 ${rd?'':`<p class="mut" style="text-align:center">Al opgehaald vandaag. Kom morgen terug voor ${DAILY[nx%7].t.toLowerCase()}!</p>`}`;
}
function claimDaily(){
 if(!dailyReady())return;const nx=dailyNext();
 S.daily.streak=nx;S.daily.last=today();S.daily.total=(S.daily.total||0)+1;
 DAILY[nx-1].f();coins();fxText(DAILY[nx-1].t+'!','#e67700');sound('coin');
 log(`Dagbeloning ${DAILY[nx-1].t.toLowerCase()} opgehaald: ${DAILY[nx-1].d()}.`,'ok');save();
}
function showDaily(){showModal('Dagelijkse beloning',`<p style="text-align:center" class="mut">Kom elke dag terug. Dag 7 is een schatkist!</p>${dailyHTML()}`,dailyReady()?[{l:'Ophalen',p:1,f:claimDaily}]:[{l:'Sluiten'}])}
function openCrate(){
 if(!S.crate)return;S.crate=false;
 const r=Math.random();let txt;
 if(r<0.6){const k=randItem();addItem(k);txt=`Bonus: ${ITEMS[k].n}`}
 else if(r<0.85){const a=dc(R(800,2000));earn(a,'Verrassingspakket');txt=eur(a)}
 else{const k=randItem(),k2=randItem();addItem(k);addItem(k2);txt=`2 bonussen: ${ITEMS[k].n} en ${ITEMS[k2].n}`}
 coins();fxText(txt,'#7048e8');sound('lvl');toast('Pakket geopend: '+txt);log('Verrassingspakket: '+txt,'ok');
}
const TRAITS={snel:{n:'Snel',d:'+20% tempo, iets minder kwaliteit',c:'#ff6b4a'},perfect:{n:'Perfectionist',d:'+10 kwaliteit, maar 15% trager',c:'#845ef7'},leer:{n:'Leergierig',d:'Leert dubbel zo snel bij',c:'#12b886'},sterk:{n:'IJzersterk',d:'Wordt half zo snel moe',c:'#495057'},zorg:{n:'Zorgvuldig',d:'Minder breuk en ongevallen',c:'#339af0'},gezellig:{n:'Gezellig',d:'+5 moraal voor het hele team',c:'#f06595'}};
const trChip=w=>w.trait?`<span class="chip" style="background:${TRAITS[w.trait].c};color:#fff" title="${TRAITS[w.trait].d}">${TRAITS[w.trait].n}</span>`:'';
const EVENTS=[
 {id:'lente',n:'Lentebeurs',m:3,d1:1,d2:14,desc:'Iedereen wil een nieuw terras: meer terras- en dorpelaanvragen.',tpl:{terras:3,dorpel:2},goal:3,cash:4000,item:'stroom',c:'linear-gradient(135deg,#8ce99a,#38d9a9)'},
 {id:'zomer',n:'Bouwverlof-drukte',m:6,d1:1,d2:20,desc:'Aannemers willen alles klaar voor het bouwverlof: meer vloer- en gevelwerk.',tpl:{vloer:2.5,gevel:2.5,trap:1.5},goal:3,cash:5000,item:'turbo',c:'linear-gradient(135deg,#ffd43b,#ff922b)'},
 {id:'allerheiligen',n:'Allerheiligen-rush',m:9,d1:10,d2:31,desc:'Families willen een grafmonument of gedenkplaat voor 1 november.',tpl:{graf:4,gedenk:3},goal:3,cash:6000,item:'kwaliteit',c:'linear-gradient(135deg,#b197fc,#7048e8)'},
 {id:'kerst',n:'Kerstmarkt',m:11,d1:1,d2:24,desc:'Kleine cadeaus in steen: snijplanken, kaarsenhouders en onderzetters.',tpl:{kerst:6},goal:4,key:'tpl_kerst',cash:5000,item:'gouden',c:'linear-gradient(135deg,#ff8787,#e03131)'}
];
function curEvent(){const d=dateOf(S.day);return EVENTS.find(e=>e.m===d.m&&d.d>=e.d1&&d.d<=e.d2)||null}
function evDaysLeft(e){return e.d2-dateOf(S.day).d+1}
function syncEvent(){
 const e=curEvent(),y=dateOf(S.day).y;
 if(e&&(!S.ev||S.ev.id!==e.id||S.ev.y!==y)&&!S.evDone[e.id+y]){S.ev={id:e.id,y,key:e.key||'done',base:S.cnt[e.key||'done']||0};log(`Speciale week: ${e.n}! ${e.desc}`,'ok');toast(`Speciale week: ${e.n}!`)}
 if(!e&&S.ev){S.ev=null}
}
const evProg=()=>{if(!S.ev)return 0;const e=EVENTS.find(x=>x.id===S.ev.id);return Math.min(e.goal,(S.cnt[S.ev.key]||0)-S.ev.base)};
const xpNeed=l=>l<10?Math.round(50*l**1.35):Math.round(1120*1.6**Math.min(5,l-9)*1.22**Math.max(0,l-14));
const QLVL=15;
function cnt(k,v){S.cnt[k]=(S.cnt[k]||0)+(v||1)}
const mprog=m=>Math.min(m.goal,(S.cnt[m.key]||0)-m.base);
const STAR=n=>'★'.repeat(n)+'☆'.repeat(3-n);
const MCOL=['#ff6b4a','#845ef7','#12b886','#fab005','#339af0','#f06595'];
const MTYPES=[
 lv=>{const n=RI(2,4);return{t:`Werk ${n} opdrachten af`,key:'done',goal:n}},
 lv=>{const pool=TPL.filter(x=>x.w>0&&x.min<=S.rep&&!x.req&&unl('tpl',x.id)&&tplOk(x));if(!pool.length)return{t:'Werk 2 opdrachten af',key:'done',goal:2};const x=pick(pool);const n=x.m2[0]>8?1:RI(1,2);return{t:`Maak ${n}× ${x.n.toLowerCase()}`,key:'tpl_'+x.id,goal:n}},
 lv=>{const n=RI(1,2);return{t:`Lever ${n}× met drie sterren`,key:'stars3',goal:n}},
 lv=>{const a=Math.round(1500*lv**1.1/500)*500;return{t:`Verdien ${eur(a)} met opdrachten`,key:'earn',goal:a,money:1}},
 lv=>{const n=RI(2,4);return{t:`Lever ${n} opdrachten op tijd`,key:'ontime',goal:n}},
 lv=>{const m=pick(['arduin','marmer','graniet','kalksteen'].filter(k=>unl('mats',k)));const n=pick([10,15,20]);return{t:`Koop ${n} m² ${MATS[m].s.toLowerCase()}`,key:'buy_'+m,goal:n}},
 lv=>({t:'Doe 2 keer onderhoud aan een machine',key:'maint',goal:2}),
 lv=>({t:'Neem een opdracht van een aannemer aan',key:'acc_aann',goal:1}),
 lv=>({t:'Neem 2 opdrachten van particulieren aan',key:'acc_part',goal:2})
];
function newMission(){
 for(let i=0;i<20;i++){const m=pick(MTYPES)(S.lvl);if(S.missions.some(x=>x.key===m.key))continue;
  return Object.assign(m,{id:id(),base:S.cnt[m.key]||0,cash:Math.round((300+R(0,400))*S.lvl**0.6/50)*50,xp:RI(25,45)+S.lvl*6,col:pick(MCOL),item:Math.random()<0.35?randItem():''})}
 return{id:id(),t:'Werk 1 opdracht af',key:'done',goal:1,base:S.cnt.done||0,cash:300,xp:20,col:MCOL[0]};
}
function fillMissions(){while(S.missions.length<3)S.missions.push(newMission())}
function gainXP(x){
 S.xp+=Math.round(x*dif().xp*(tal('leer')?1.15:1));
 while(S.xp>=xpNeed(S.lvl)){S.xp-=xpNeed(S.lvl);S.lvl++;const r=300*S.lvl;earn(r,'Bonus niveau '+S.lvl);const li=randItem();addItem(li);addRep(2);log(`Niveau ${S.lvl} bereikt! Bonus ${eur(r)}.`,'ok');
  confetti();sound('lvl');showModal(`Niveau ${S.lvl}!`,`<div class="big">${S.lvl}</div><p style="text-align:center">Je steenhouwerij groeit! Je krijgt <b>${eur(r)}</b>, <b>+2 reputatie</b> en de bonus <b>${ITEMS[li].n}</b>.</p>${(()=>{const u=UNL.find(x=>x.l===S.lvl);return u?`<div class="card" style="margin-top:10px;background:#f3f0ff;border-color:#d0bfff;box-shadow:0 4px 0 #d0bfff"><b>Nieuw vrijgespeeld:</b>${unlockList(u).map(x=>`<div>✦ ${x}</div>`).join('')}</div>`:'<p class="mut" style="text-align:center">Missies worden groter en leveren meer op.</p>'})()}`,[{l:'Joepie!',p:1}])}
}
function collect(r,silent){
 earn(r.pay,`${r.n} – ${r.client}`);cnt('earn',r.pay);gainXP(r.xp);S.ready=S.ready.filter(x=>x!==r);
 if(!silent){coins();fxText('+'+eur(r.pay),'#e67700');sound('coin')}
}
let lastPt={x:innerWidth/2,y:innerHeight/2},AC=null;
const RM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function sound(k){if(S&&S.sound===false)return;try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();const n=AC.currentTime;const notes=k==='coin'?[988,1319]:k==='lvl'?[523,659,784,1047]:[660,880];notes.forEach((f,i)=>{const o=AC.createOscillator(),g=AC.createGain();o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(0.0001,n+i*0.08);g.gain.exponentialRampToValueAtTime(0.15,n+i*0.08+0.01);g.gain.exponentialRampToValueAtTime(0.0001,n+i*0.08+0.18);o.connect(g).connect(AC.destination);o.start(n+i*0.08);o.stop(n+i*0.08+0.2)})}catch(e){}}
/* Trillen (Android; een iPhone laat dit in de browser niet toe). */
const canBuzz=()=>isNative()||typeof NAV.vibrate==='function';
function buzz(p){if(!S||S.vib===false||!canBuzz())return;if(isNative())return buzzNative(p);try{NAV.vibrate(p)}catch(e){}}
let buzzT=0;
/* Zelfde, maar niet vaker dan om de 150 ms: voor als je vinger blijft bewegen. */
function buzzSlow(p){const n=Date.now();if(n-buzzT<150)return;buzzT=n;buzz(p)}
function fxText(txt,col){if(RM())return;const s=document.createElement('span');s.textContent=txt;s.style.cssText=`left:${lastPt.x-40}px;top:${lastPt.y-30}px;color:${col}`;$('#fx').appendChild(s);s.animate([{transform:'translateY(0) scale(.6)',opacity:0},{transform:'translateY(-20px) scale(1.15)',opacity:1,offset:.25},{transform:'translateY(-90px) scale(1)',opacity:0}],{duration:1300,easing:'ease-out'}).onfinish=()=>s.remove()}
function coins(){if(RM())return;const tg=$('#cashPill').getBoundingClientRect();for(let i=0;i<10;i++){const c=document.createElement('div');c.className='coin';c.style.left=lastPt.x+'px';c.style.top=lastPt.y+'px';$('#fx').appendChild(c);const dx=tg.left+20-lastPt.x,dy=tg.top+15-lastPt.y,sx=R(-60,60),sy=R(-80,-20);c.animate([{transform:'translate(0,0)'},{transform:`translate(${sx}px,${sy}px)`,offset:.3},{transform:`translate(${dx}px,${dy}px) scale(.5)`,opacity:.8}],{duration:800+i*45,easing:'cubic-bezier(.5,0,.6,1)'}).onfinish=()=>{c.remove();if(i===9){const p=$('#cashPill');p.animate([{transform:'scale(1)'},{transform:'scale(1.15)'},{transform:'scale(1)'}],{duration:300})}}}}
function confetti(){if(RM())return;const cs=['#ff6b4a','#fcc419','#38d9a9','#845ef7','#4dabf7','#f06595'];for(let i=0;i<70;i++){const c=document.createElement('div');c.className='conf';c.style.background=pick(cs);c.style.left=R(0,innerWidth)+'px';c.style.top='-20px';$('#fx').appendChild(c);c.animate([{transform:`translate(0,0) rotate(0)`},{transform:`translate(${R(-80,80)}px,${innerHeight+40}px) rotate(${R(300,900)}deg)`}],{duration:R(1600,2800),delay:R(0,500),easing:'cubic-bezier(.3,.5,.6,1)'}).onfinish=()=>c.remove()}}
const stars=v=>{const n=Math.round(v/20);return '★'.repeat(n)+'☆'.repeat(5-n)};
