/* Steenhouwerij Manager – events.js
 * Extra gebeurtenissen (keuzemomenten) en het noodkrediet van de bank.
 * Klassiek script: deelt de globale scope met de andere bestanden in js/ (zie index.html voor de volgorde).
 *
 * Een gebeurtenis: k = sleutel, c() = kan ze nu voorvallen, mk() = {t: titel, d: tekst, o: keuzes}.
 */
const bestIn=k=>S.workers.filter(w=>w.off<=0&&!isApp(w)).sort((a,b)=>b.sk[k]-a.sk[k])[0];
const team=(f)=>S.workers.forEach(f);
const mood=v=>team(w=>w.morale=clamp(w.morale+v,0,100));
const safeUps=()=>['pbm','afzuiging','nat'].filter(k=>!S.up[k]);
DEC.push(
 {k:'tv',c:()=>S.rep>=35,mk:()=>({t:'De televisie belt',d:'Een tv-ploeg wil een reportage over oude ambachten draaien in je atelier. Je team verliest er wat energie aan, maar heel Vlaanderen kijkt mee.',o:[
  {l:'Camera’s welkom',f:()=>{team(w=>w.fat=clamp(w.fat+15,0,100));S.boost.stroom=(S.boost.stroom||0)+4;addRep(2);log('Je atelier kwam op tv: 4 dagen lang dubbel zoveel aanvragen.','ok')}},{l:'Liever niet'}]})},
 {k:'opendeur',c:()=>S.cash>dc(600)*2,mk:()=>{const c=dc(600);return{t:'Open Bedrijvendag',d:`De gemeente vraagt of je je deuren opent voor het publiek. Drank, hapjes en demonstraties kosten ${eur(c)}.`,o:[
  {l:`Meedoen (${eur(c)})`,f:()=>{spend('other',c,'Open Bedrijvendag');addRep(4);mood(6);log('Honderden bezoekers op je Open Bedrijvendag. Je team is trots.','ok')}},{l:'Deuren dicht'}]}}},
 {k:'kampioen',c:()=>{const w=bestIn('kappen');return!!w&&w.sk.kappen>=2&&S.workers.length>1&&S.cash>1500},mk:()=>{const w=bestIn('kappen'),p=clamp(0.2+w.sk.kappen*0.13+(w.trait==='perfect'?0.1:0),0,0.9),prize=dc(1500);return{t:'Kampioenschap frijnen',d:`${esc(w.name)} wil meedoen aan het Belgisch kampioenschap frijnen. Inschrijven kost ${eur(400)} en duurt twee dagen. Kans op winst: ${Math.round(p*100)}%. Hoofdprijs: ${eur(prize)}.`,o:[
  {l:`Inschrijven (${eur(400)})`,f:()=>{spend('other',400,'Kampioenschap frijnen');w.off=2;w.why='Kampioenschap';
   if(Math.random()<p){earn(prize,'Hoofdprijs kampioenschap frijnen');addRep(5);w.morale=clamp(w.morale+25,0,100);log(`${w.name} is Belgisch kampioen frijnen!`,'ok');confetti();showModal('Kampioen!',`<p style="text-align:center"><b>${esc(w.name)}</b> wint het kampioenschap frijnen. Je krijgt ${eur(prize)} en iedereen praat over je atelier.</p>`,[{l:'Proficiat!',p:1}])}
   else{w.morale=clamp(w.morale+5,0,100);log(`${w.name} won niet, maar had een fijne tijd op het kampioenschap.`,'');showModal('Geen podium',`<p style="text-align:center"><b>${esc(w.name)}</b> valt net naast de prijzen, maar leerde veel bij.</p>`,[{l:'Volgend jaar beter',p:1}]);gainSkill(w,'kappen',15)}}},{l:'We hebben te veel werk',f:()=>{w.morale=clamp(w.morale-8,0,100)}}]}}},
 {k:'feest',c:()=>S.workers.length>=3&&S.cash>S.workers.length*400,mk:()=>{const c=S.workers.length*120;return{t:'Teamuitstap',d:`Je team stelt een barbecue met petanque voor. Dat kost ${eur(c)}.`,o:[
  {l:`Goed idee (${eur(c)})`,f:()=>{spend('other',c,'Teamuitstap');mood(18);team(w=>w.fat=clamp(w.fat-20,0,100));log('De teamuitstap was een succes: iedereen is uitgerust en vrolijk.','ok')}},{l:'Dit jaar niet',f:()=>mood(-6)}]}}},
 {k:'haven',c:()=>S.lvl>=2&&cap()-stockTot()>=15&&S.cash>6000,mk:()=>{const m=pick(['marmer','graniet','kwartsiet'].filter(k=>unl('mats',k))),c=Math.round(MATS[m].p*S.prices[m]*15);return{t:'Staking in de haven',d:`De haven van Antwerpen ligt plat: ${MATS[m].s.toLowerCase()} wordt morgen 30% duurder. Je kunt nu nog snel 15 m² kopen aan de oude prijs, voor ${eur(c)}.`,o:[
  {l:`Inslaan (${eur(c)})`,f:()=>{spend('mat',c,'15 m² '+MATS[m].s+' (haven)');S.incoming.push({mat:m,m2:15,arr:S.day+1});S.prices[m]=clamp(S.prices[m]*1.3,0.75,1.45)}},{l:'Ik wacht af',f:()=>{S.prices[m]=clamp(S.prices[m]*1.3,0.75,1.45)}}]}}},
 {k:'camion',c:()=>!!S.up.bestelwagen&&S.cash>2500,mk:()=>({t:'Bestelwagen in panne',d:'Je bestelwagen valt stil op de Brusselse ring, met een levering aan boord.',o:[
  {l:`Meteen laten herstellen (${eur(900)})`,p:1,f:()=>{spend('maint',900,'Herstelling bestelwagen');log('De bestelwagen rijdt weer en de klant kreeg alles op tijd.','ok')}},{l:'Klant laten wachten',f:()=>{addRep(-3);log('De klant moest een dag wachten op de levering en is niet blij.','warn')}}]})},
 {k:'premie',c:()=>safeUps().some(k=>S.cash>UPS[k].p),mk:()=>{const k=pick(safeUps().filter(k=>S.cash>UPS[k].p)),c=Math.round(UPS[k].p/2);return{t:'Premie voor veilig werken',d:`De overheid betaalt vandaag de helft terug van ${UPS[k].n.toLowerCase()}. Jij betaalt ${eur(c)} in plaats van ${eur(UPS[k].p)}.`,o:[
  {l:`Kopen (${eur(c)})`,f:()=>{spend('invest',c,UPS[k].n+' (met premie)');S.up[k]=1;log(`${UPS[k].n} gekocht met 50% premie.`,'ok')}},{l:'Nee, bedankt'}]}}},
 {k:'fossiel',c:()=>S.stock.arduin>=3,mk:()=>{const v=dc(1200);return{t:'Een fossiel!',d:'Bij het zagen van arduin komt een prachtig fossiel van een zeelelie tevoorschijn, 350 miljoen jaar oud.',o:[
  {l:'Aan het museum schenken',f:()=>{addRep(5);gainXP(20+S.lvl*3);log('Je schonk een fossiel aan het museum. De krant schrijft erover.','ok')}},{l:`Verkopen (${eur(v)})`,f:()=>{earn(v,'Fossiel verkocht')}}]}}},
 {k:'haast',c:()=>S.jobs.some(j=>!j.proj&&j.deadline-S.day>=9),mk:()=>{const j=pick(S.jobs.filter(j=>!j.proj&&j.deadline-S.day>=9)),x=Math.round(j.pay*0.2/10)*10;return{t:'Klant heeft haast',d:`${esc(j.client)} wil ${esc(j.n)} vier dagen vroeger en betaalt daar ${eur(x)} extra voor. Je hebt dan nog ${j.deadline-S.day-4} dagen.`,o:[
  {l:`Aanvaarden (+${eur(x)})`,f:()=>{j.deadline-=4;j.pay+=x;log(`${j.n}: vier dagen vroeger klaar, voor ${eur(x)} extra.`,'')}},{l:'Dat lukt niet'}]}}},
 {k:'storm',c:()=>S.cash>dc(700)*2&&stockTot()>5,mk:()=>{const c=dc(700);return{t:'Stormschade',d:'De storm rukte een stuk dak weg boven je opslag. Regen en vuil kunnen je platen beschadigen.',o:[
  {l:`Dak herstellen (${eur(c)})`,f:()=>{spend('maint',c,'Herstelling dak')}},{l:'Zeil erover en hopen',f:()=>{if(Math.random()<0.5){for(const k in S.stock)S.stock[k]=r1(S.stock[k]*0.85);log('Het zeil waaide weg: 15% van je voorraad is beschadigd.','bad')}else log('Het zeil hield het. Geluk gehad!','ok')}}]}}},
 {k:'veiling',c:()=>S.lvl>=6&&S.cash>8000&&cap()-stockTot()>=40,mk:()=>{const m=pick(['zandsteen','kalksteen','arduin']);return{t:'Veiling van een oude kerk',d:`Een gesloopte kerk verkoopt een lot ${MATS[m].s.toLowerCase()} voor ${eur(1800)}, zonder dat je weet hoeveel er bruikbaar is. Kenners schatten 10 tot 40 m².`,o:[
  {l:`Gokken (${eur(1800)})`,f:()=>{const q=RI(10,40);spend('mat',1800,'Veiling oude kerk');S.incoming.push({mat:m,m2:q,arr:S.day+1});log(`Je lot van de veiling bevat ${q} m² bruikbare ${MATS[m].s.toLowerCase()}.`,'ok');toast(`${q} m² ${MATS[m].s} is onderweg`)}},{l:'Te riskant'}]}}},
 {k:'kunst',c:()=>S.lvl>=8&&S.cash>12000,mk:()=>({t:'Kunstenaar zoekt steun',d:`Een bekende beeldhouwer zoekt een sponsor voor een beeld op het dorpsplein. Met ${eur(3000)} komt jouw naam op de sokkel.`,o:[
  {l:`Sponsoren (${eur(3000)})`,f:()=>{spend('other',3000,'Sponsoring beeldhouwer');addRep(4);S.boost.vip=Math.max(S.boost.vip||0,10);log('Je naam staat op de sokkel: 10 dagen lang betere prijzen.','ok')}},{l:'Geen budget'}]})},
 {k:'wedstrijd',c:()=>S.lvl>=10&&S.cash>20000,mk:()=>{const p=clamp(0.2+S.rep/200,0.25,0.65);return{t:'Ontwerpwedstrijd',d:`De Vlaamse overheid zoekt een ontwerp voor een herdenkingsmonument. Meedoen kost ${eur(4000)}. De winnaar krijgt ${eur(16000)}. Met jouw reputatie schat je de kans op ${Math.round(p*100)}%.`,o:[
  {l:`Meedoen (${eur(4000)})`,f:()=>{spend('other',4000,'Ontwerpwedstrijd');if(Math.random()<p){earn(16000,'Ontwerpwedstrijd gewonnen');addRep(5);confetti();log('Je won de ontwerpwedstrijd!','ok');showModal('Gewonnen!','<p style="text-align:center">De jury kiest unaniem voor jouw ontwerp.</p>',[{l:'Geweldig!',p:1}])}else{log('Je ontwerp haalde de tweede plaats.','');showModal('Tweede plaats','<p style="text-align:center">De jury was onder de indruk, maar koos een ander ontwerp.</p>',[{l:'Jammer',p:1}])}}},{l:'Niet nu'}]}}},
 {k:'pensioen',c:()=>S.lvl>=12,mk:()=>({t:'Een oude rot',d:'Een steenkapper met dertig jaar ervaring zit zonder werk, want het oude atelier sluit. Tijd voor een gesprek bij jou?',o:[
  {l:'Uitnodigen',f:()=>{S.cands.unshift(mkWorker('Steenkapper',{kappen:5,zagen:2,plaatsen:1}));log('Er staat een topsteenkapper bij je kandidaten, tot maandag.','ok');toast('Kijk bij Personeel → Kandidaten')}},{l:'Geen plaats'}]})},
 {k:'export',c:()=>S.lvl>=15&&Object.values(S.stock).some(v=>v>=20),mk:()=>{const m=Object.keys(S.stock).filter(k=>S.stock[k]>=20).sort((a,b)=>MATS[b].p-MATS[a].p)[0],v=Math.round(20*MATS[m].p*S.prices[m]*1.4);return{t:'Koper uit het buitenland',d:`Een Nederlandse aannemer zit zonder steen en biedt ${eur(v)} voor 20 m² ${MATS[m].s.toLowerCase()} uit je voorraad. Dat is 40% boven de marktprijs.`,o:[
  {l:'Verkopen',f:()=>{if(S.stock[m]<20)return toast('Je hebt niet genoeg meer');S.stock[m]=r1(S.stock[m]-20);earn(v,'20 m² '+MATS[m].s+' naar Nederland')}},{l:'Ik heb het zelf nodig'}]}}}
);
/* Kiest een gebeurtenis en vermijdt de laatste vijf, zodat het afwisselend blijft. */
function pickEvent(){
 const key=d=>d.k||'d'+DEC.indexOf(d);
 const can=DEC.filter(d=>d.c());let pool=can.filter(d=>!S.evLast.includes(key(d)));if(!pool.length)pool=can;if(!pool.length)return null;
 const d=pick(pool);S.evLast.push(key(d));while(S.evLast.length>5)S.evLast.shift();
 return d.mk?d.mk():d;
}

/* ---- Noodkrediet: één reddingskans per spel ---- */
const BUST=-15000,BUST_HARD=-40000;
function rescueOffer(){
 const amt=Math.ceil((-S.cash+12000)/1000)*1000,wk=52,rate=0.12;
 return{amt,wk,rate,pay:Math.round(amt*(1+rate*wk/52)/wk),nood:1};
}
/* Aangeroepen aan het einde van de dag. Onder −€ 40.000 helpt geen enkele bank meer. */
function bustCheck(){
 if(S.over||S.cash>=BUST)return;
 if(S.rescue||S.cash<BUST_HARD){S.over=true;return showBankrupt()}
 const l=rescueOffer();
 showModal('Laatste kans',`<p>Je kas staat op <b>${eur(S.cash)}</b>. De bank wil je zaak sluiten, maar biedt je <b>één keer</b> een noodkrediet aan.</p><p>● Je krijgt <b>${eur(l.amt)}</b><br>● ${eur(l.pay)} per week terugbetalen, ${l.wk} weken lang (${pct(l.rate)} rente)<br>● Je verliest 8 reputatie<br>● Geen andere leningen tot alles is afbetaald</p><p class="mut">Zak je daarna opnieuw onder ${eur(BUST)}, dan is het echt voorbij.</p>`,[
  {l:'Noodkrediet nemen',p:1,f:()=>{if(S.rescue)return;S.rescue=true;S.loans.push({amt:l.amt,pay:l.pay,left:l.wk,wk:l.wk,rate:l.rate,nood:1});S.cash+=l.amt;S.led.unshift({d:S.day,t:'Noodkrediet',a:l.amt});addRep(-8);log(`De bank redt je met een noodkrediet van ${eur(l.amt)}. Verspil het niet!`,'warn')}},
  {l:'Zaak sluiten',f:()=>{S.over=true;showBankrupt()}}]);
}
