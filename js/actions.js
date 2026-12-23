/* Steenhouwerij Manager – actions.js
 * Alle acties van de speler (knoppen).
 * Klassiek script: deelt de globale scope met de andere bestanden in js/ (zie index.html voor de volgorde).
 */
function accept(o,direct){
 if(o.req&&!S.up[o.req])return toast('Vereist eerst: '+UPS[o.req].n);
 const j=Object.assign({},o,{acc:S.day,deadline:S.day+o.days,si:0,prog:0,need:o.steps.map(s=>{const p=OPS[s];return p.b*(p.fx?1:o.m2)*(p.nh?1:MATS[o.mat].h)}),mt:0,qa:0,qw:0,extra:0,status:'In de wachtrij'});
 S.jobs.push(j);cnt('acc_'+o.cl);if(!direct)S.offers=S.offers.filter(x=>x.id!==o.id);
 log(`Opdracht aangenomen: ${o.n} voor ${o.client} (${eur(o.pay)}).`,'');
}
/* Wat kost een grote uitgave nu, en hoeveel loon komt er per dag bij? */
function bigSpend(a,ds){
 const n=+ds.id;
 switch(a){
  case 'hire':{const c=S.cands.find(x=>x.id===n);return c&&[300,c.wage]}
  case 'ofHire':return[1500,260];
  case 'stHire':{const o=OFFICE[ds.k];return[o.hire,o.wage]}
  case 'mbuy':return S.machines.length<slots()&&unl('mach',ds.t)?[MT[ds.t].p,0]:null;
  case 'mup':{const m=S.machines.find(x=>x.id===n);return m&&m.lvl<MACH_MAX&&S.lvl>=mupNeed(m)?[mupCost(m),0]:null}
  case 'ubuy':return unl('up',ds.k)?[UPS[ds.k].p*((S.up[ds.k]||0)+1),0]:null;
  case 'qBuy':return[quarryCost(),0];
  case 'qUp':{const v=S.quarry.veins[+ds.i];return v&&v.lvl<3?[QUP[v.lvl-1],0]:null}
 }
 return null;
}
/* Waarschuw één keer voor een uitgave die je kas te krap maakt. Geeft true als er eerst een vraag verschijnt. */
function warnTight(a,ds){
 const b=!ds.sure&&bigSpend(a,ds);if(!b||S.cash<b[0])return false;
 const d=runway(b[0],b[1]);if(d>=SAFE)return false;
 showModal('Krap bij kas',`<p>Dit kost <b>${eur(b[0])}</b>${b[1]?` en daarna ${eur(b[1])} loon per werkdag`:''}. Daarna kun je je lonen en vaste kosten nog maar <b>${d} ${d===1?'werkdag':'werkdagen'}</b> betalen zonder nieuwe inkomsten.</p><p class="mut">Onder ${eur(-15000)} ga je failliet. Een buffer van minstens ${SAFE} werkdagen is veilig.</p>`,[{l:'Toch doen',f:()=>act(a,{...ds,sure:1})},{l:'Nog even wachten',p:1}]);
 return true;
}
function act(a,ds){
 const n=+ds.id;
 if(warnTight(a,ds))return;
 switch(a){
  case 'tab':S.tab=ds.t;if(ds.t==='productie')S.seenProd=1;if(ds.t==='versies')S.verSeen=VERSION;menu(false);window.scrollTo(0,0);break;
  case 'menu':menu(true);return;
  case 'accept':{const o=S.offers.find(x=>x.id===n);if(o)negotiate(o);break}
  case 'decline':{const o=S.offers.find(x=>x.id===n);if(o&&S.clients[o.client])S.clients[o.client].rel=clamp(S.clients[o.client].rel-1,0,100);S.offers=S.offers.filter(x=>x.id!==n);break}
  case 'up':{const i=S.jobs.findIndex(j=>j.id===n);if(i>0)[S.jobs[i-1],S.jobs[i]]=[S.jobs[i],S.jobs[i-1]];break}
  case 'down':{const i=S.jobs.findIndex(j=>j.id===n);if(i>=0&&i<S.jobs.length-1)[S.jobs[i+1],S.jobs[i]]=[S.jobs[i],S.jobs[i+1]];break}
  case 'cancel':{const j=S.jobs.find(x=>x.id===n);if(!j)break;if(j.proj&&S.project){askStopProject();break}showModal('Opdracht annuleren?',`<p>Je annuleert <b>${esc(j.n)}</b> voor ${esc(j.client)}. Dat kost een schadevergoeding van ${eur((j.pay+(j.adv||0))*0.15)}${j.adv?`, je voorschot van ${eur(j.adv)}`:''} en reputatie.</p>`,[{l:'Annuleren',p:1,f:()=>{spend('other',(j.pay+(j.adv||0))*0.15+(j.adv||0),(j.adv?'Voorschot en schadevergoeding ':'Schadevergoeding ')+j.client);addRep(-4);S.jobs=S.jobs.filter(x=>x!==j);log(`Opdracht geannuleerd: ${j.n}.`,'bad');render()}},{l:'Toch niet'}]);break}
  case 'buy':{const b=S.buy,sp=SUP[b.sup],q=+b.qty;if(!unl('mats',b.mat))return toast('Vanaf niveau '+needLvl('mats',b.mat));if(sp.mats&&!sp.mats.includes(b.mat))return toast('Deze leverancier heeft geen '+MATS[b.mat].s);if(q<sp.min)return toast(`Minimum ${sp.min} m² bij deze leverancier`);if(stockTot()+q>cap())return toast('Niet genoeg opslagruimte');const c=matPrice(b.mat,b.sup)*q;if(S.cash<c)return toast('Niet genoeg geld');placeOrder(b.mat,b.sup,q);toast(`Besteld: ${q} m² ${MATS[b.mat].s}, levering over ${sp.days} dagen`);break}
  case 'pjStart':startProject();break;
  case 'pjNo':S.projOffer=null;S.projNext=S.day+15;break;
  case 'pjStop':askStopProject();break;
  case 'hand':openHand(n,ds.k);return;
  case 'mentor':startMentor(n,+ds.m,ds.k);break;
  case 'mentorStop':stopMentor(n);break;
  case 'proof':startProof(n);break;
  case 'okan':S.okan=!S.okan;break;
  case 'bid':askBid();return;
  case 'stOver':endStory('over');return;
  case 'stVrede':endStory('vrede');return;
  case 'app':menu(false);showInstall();return;
  case 'reload':save();location.reload();return;
  case 'room':if(makeRoom()){toast('Er is weer plaats in je opslag');quickOrder()}break;
  case 'quick':quickOrder(ds.k);break;
  case 'maint':{const m=S.machines.find(x=>x.id===n);const c=maintCost(m);if(S.cash<c)return toast('Niet genoeg geld');spend('maint',c,'Onderhoud '+MT[m.type].n);m.cond=100;cnt('maint');toast('Onderhoud uitgevoerd');break}
  case 'repair':{const m=S.machines.find(x=>x.id===n);const c=repairCost(m);if(S.cash<c)return toast('Niet genoeg geld');spend('maint',c,'Herstelling '+MT[m.type].n);m.broken=false;cnt('maint');m.cond=Math.max(m.cond,60);toast('Machine hersteld');break}
  case 'mup':{const m=S.machines.find(x=>x.id===n);const c=mupCost(m);if(m.lvl>=MACH_MAX||S.lvl<mupNeed(m))break;if(S.cash<c)return toast('Niet genoeg geld');spend('invest',c,`Upgrade ${MT[m.type].n} naar niveau ${m.lvl+1}`);m.lvl++;m.cond=100;break}
  case 'msell':{const m=S.machines.find(x=>x.id===n);const v=Math.round(MT[m.type].p*0.4*m.cond/100*(1+0.3*(m.lvl-1)));showModal('Machine verkopen?',`<p>${MT[m.type].n} verkopen voor ${eur(v)}?</p>`,[{l:'Verkopen',p:1,f:()=>{S.machines=S.machines.filter(x=>x!==m);earn(v,'Verkoop '+MT[m.type].n);S.week.rev-=v;S.stats.rev-=v;render()}},{l:'Nee'}]);break}
  case 'mbuy':{const t=ds.t;if(!unl('mach',t))return toast('Vanaf niveau '+needLvl('mach',t));if(S.machines.length>=slots())return toast('Geen plaats meer: breid je werkplaats uit');if(S.cash<MT[t].p)return toast('Niet genoeg geld');spend('invest',MT[t].p,'Aankoop '+MT[t].n);addMachine(t);gainXP(25);freshOffers(2);log(`Nieuwe machine: ${MT[t].n}.`,'ok');break}
  case 'hire':{const c=S.cands.find(x=>x.id===n);if(S.cash<300)return toast('Niet genoeg geld');spend('other',300,'Rekrutering '+c.name);S.workers.push(c);S.cands=S.cands.filter(x=>x!==c);freshOffers(1);log(`${c.name} komt je team versterken als ${c.role}.`,'ok');break}
  case 'fire':{const w=S.workers.find(x=>x.id===n);const c=w.wage*10;showModal('Ontslaan?',`<p>${esc(w.name)} ontslaan kost een opzegvergoeding van ${eur(c)} en verlaagt de moraal van de rest van het team.</p>`,[{l:'Ontslaan',p:1,f:()=>{spend('wage',c,'Opzegvergoeding '+w.name);S.workers=S.workers.filter(x=>x!==w);S.workers.forEach(x=>x.morale=clamp(x.morale-8,0,100));render()}},{l:'Nee'}]);break}
  case 'train':{const w=S.workers.find(x=>x.id===n);const k=ds.k;if(w.off>0)return toast(w.name+' is niet beschikbaar');if(w.sk[k]>=5)return;const c=600+w.sk[k]*400;if(S.cash<c)return toast('Niet genoeg geld');spend('other',c,`Opleiding ${SKN[k]} voor ${w.name}`);w.sk[k]++;w.off=3;w.why='Op opleiding';w.morale=clamp(w.morale+10,0,100);log(`${w.name} volgt een opleiding ${SKN[k]} (3 dagen).`,'');break}
  case 'raise':{const w=S.workers.find(x=>x.id===n);w.wage=Math.round(w.wage*1.1);w.morale=clamp(w.morale+15,0,100);log(`${w.name} krijgt opslag: ${eur(w.wage)} per dag.`,'ok');break}
  case 'collect':{const r=S.ready.find(x=>x.id===n);if(r)collect(r);break}
  case 'collectAll':{const all=[...S.ready];const tot=all.reduce((a,r)=>a+r.pay,0);all.forEach(r=>collect(r,true));if(all.length){coins();fxText('+'+eur(tot),'#e67700');sound('coin')}break}
  case 'claim':{const m=S.missions.find(x=>x.id===n);if(!m||mprog(m)<m.goal)break;earn(m.cash,'Missie: '+m.t);cnt('claimed');S.missions=S.missions.filter(x=>x!==m);coins();fxText('+'+eur(m.cash),'#e67700');sound('lvl');if(m.item){addItem(m.item);toast('Extra: bonus '+ITEMS[m.item].n)}log(`Missie voltooid: ${m.t} (+${eur(m.cash)}, +${m.xp} XP)`,'ok');gainXP(m.xp);fillMissions();break}
  case 'mskip':{if(S.skipDay===S.day)return toast('Je kunt maar 1 missie per dag vervangen');S.skipDay=S.day;S.missions=S.missions.filter(x=>x.id!==n);fillMissions();break}
  case 'use':useItem(ds.k);break;
  case 'daily':claimDaily();break;
  case 'dailyShow':showDaily();break;
  case 'crate':openCrate();break;
  case 'ofHire':{if(S.cash<1500)return toast('Niet genoeg geld');spend('other',1500,'Rekrutering verkoper');Object.assign(S.office,{hired:true,name:pick(FN)+' '+pick(LN),lvl:1,xp:0});log(`${S.office.name} begint als verkoper.`,'ok');freshOffers(2);break}
  case 'ofFire':showModal('Verkoper ontslaan?',`<p>${esc(S.office.name)} ontslaan kost ${eur(S.office.wage*10)}.</p>`,[{l:'Ontslaan',p:1,f:()=>{spend('wage',S.office.wage*10,'Opzegvergoeding verkoper');S.office.hired=false;render()}},{l:'Nee'}]);break;
  case 'qBuy':buyVein();break;
  case 'qUp':upVein(+ds.i);break;
  case 'qSwap':askSwap(+ds.i);return;
  case 'pOpen':openP=openP===ds.k?'':ds.k;break;
  case 'campaign':{const c=campCost();if(S.rival.cd>0||S.cash<c||S.story.end)break;spend('other',c,'Reclamecampagne');S.rival.rep=clamp(S.rival.rep-8,5,95);S.rival.cd=14;addRep(2);fxText('Campagne!','#e03131');log(`Reclamecampagne gelanceerd: ${S.rival.name} verliest terrein.`,'ok');break}
  case 'evClaim':{const e=S.ev&&EVENTS.find(x=>x.id===S.ev.id);if(!e||evProg()<e.goal)break;const c=dc(e.cash);earn(c,'Beloning '+e.n);addItem(e.item);S.evDone[e.id+S.ev.y]=1;S.ev=null;confetti();sound('lvl');coins();log(`${e.n} voltooid: ${eur(c)} en de bonus ${ITEMS[e.item].n}!`,'ok');break}
  case 'rem':toggleReminder();return;
  case 'vib':S.vib=S.vib===false;toast(S.vib?'Trillen aan':'Trillen uit');buzz(40);break;
  case 'snd':S.sound=!S.sound;toast(S.sound?'Geluid aan':'Geluid uit');break;
  case 'tutSkip':S.tut=99;break;
  case 'gen':{const pts=legacyGain();showModal('Volgende generatie',`<p style="text-align:center">Je geeft de zaak door aan de volgende generatie. Je begint opnieuw met een kleine werkplaats, maar je krijgt <b>${pts} erfgoedpunten</b> extra.</p><p class="mut" style="text-align:center">Elk punt: +1% op alle prijzen (max. 50%) en ${eur(1000)} extra startkapitaal. Totaal na de overdracht: ${S.legacy.pts+pts} punten.</p>`,[{l:'Zaak doorgeven',p:1,f:()=>{const lg={pts:S.legacy.pts+pts,gen:S.legacy.gen+1};const keep={daily:S.daily,inv:S.inv,sound:S.sound,backupAt:S.backupAt,gallery:S.gallery.map(g=>({...g,gen:g.gen||S.legacy.gen}))};newGame(lg);Object.assign(S,keep);S.tut=99;confetti();render()}},{l:'Nog niet'}]);break}
  case 'sellStock':{const k=ds.k,q=Math.min(10,S.stock[k]);if(q<=0)break;const v=Math.round(q*MATS[k].p*S.prices[k]*0.7);S.stock[k]=r1(S.stock[k]-q);earn(v,`${num(q)} m² ${MATS[k].s} verkocht`);toast(`${num(q)} m² ${MATS[k].s} verkocht voor ${eur(v)}`);break}
  case 'stHire':{const k=ds.k,o=OFFICE[k];if(S.lvl<o.lvl||(o.need&&!has(o.need)))break;if(S.cash<o.hire)return toast('Niet genoeg geld');spend('other',o.hire,'Rekrutering '+o.n.toLowerCase());S.staff[k]={hired:true,name:pick(FN)+' '+pick(LN),lvl:1,wk:0,wage:o.wage,auto:true};log(`${S.staff[k].name} begint als ${o.n.toLowerCase()}.`,'ok');fxText(o.n+'!',o.c);break}
  case 'stFire':{const k=ds.k,s=S.staff[k];
   /* zonder zijn extra opslag zou een aangenomen opdracht nooit genoeg steen kunnen krijgen */
   if(k==='magazijnier'){const j=S.jobs.find(j=>jobStone(j)*1.05>cap()-STORE_CAP);if(j)return showModal('Nu even niet',`<p>Je hebt de extra opslag van ${esc(s.name)} nog nodig voor <b>${esc(j.n)}</b> (${esc(j.client)}). Werk die opdracht eerst af.</p>`,[{l:'Begrepen',p:1}])}
   showModal(OFFICE[k].n+' ontslaan?',`<p>${esc(s.name)} ontslaan kost ${eur(s.wage*10)}.</p>`,[{l:'Ontslaan',p:1,f:()=>{spend('wage',s.wage*10,'Opzegvergoeding '+OFFICE[k].n.toLowerCase());s.hired=false;render()}},{l:'Nee'}]);break}
  case 'stOpt':{const s=S.staff[ds.k];s.auto=s.auto===false;break}
  case 'rest':{const w=S.workers.find(x=>x.id===n);w.off=2;w.why='Verlof';w.fat=0;w.morale=clamp(w.morale+8,0,100);break}
  case 'ot':S.overtime=!S.overtime;log(S.overtime?'Overuren aan: 10 uur per dag, 25% toeslag.':'Overuren uit.','');break;
  case 'ubuy':{if(!unl('up',ds.k))return toast('Vanaf niveau '+needLvl('up',ds.k));const k=ds.k,u=UPS[k],lv=S.up[k]||0,c=u.p*(lv+1);if(lv>=(u.max||1))break;if(S.cash<c)return toast('Niet genoeg geld');spend('invest',c,u.n);S.up[k]=lv+1;freshOffers(1);log(`Geïnvesteerd: ${u.n}.`,'ok');break}
  case 'loan':{const amt=S.bank.amt,wk=S.bank.wk,o=loanOffer(amt,wk);if(!o.ok)return toast(o.why);showModal('Lening aangaan?',`<p>Je leent <b>${eur(amt)}</b> over <b>${wk} weken</b> aan <b>${pct(o.rate)}</b> rente per jaar.</p><p>Je betaalt elke maandag ${eur(o.pay)} terug, in totaal ${eur(o.pay*wk)} (waarvan ${eur(o.pay*wk-amt)} rente).</p>`,[{l:'Lening tekenen',p:1,f:()=>{S.loans.push({amt,pay:o.pay,left:wk,wk,rate:o.rate});S.cash+=amt;S.led.unshift({d:S.day,t:'Lening ontvangen',a:amt});log(`Lening van ${eur(amt)} ontvangen. Aflossing ${eur(o.pay)} per week gedurende ${wk} weken.`,'ok')}},{l:'Annuleren'}]);break}
  case 'payoff':{const i=+ds.i,l=S.loans[i];if(!l)break;const c=payoffCost(l);if(S.cash<c)return toast('Niet genoeg geld om af te lossen');spend('loan',c,'Lening vervroegd afgelost');S.loans.splice(i,1);log(`Lening vervroegd afgelost voor ${eur(c)}.`,'ok');break}
  case 'new':menu(false);showModal('Nieuw spel?',`<p>Je huidige steenhouwerij gaat verloren.</p>${legacyNote()}`,[{l:'Opnieuw beginnen',p:1,f:()=>{restart();render()}},{l:'Annuleren'}]);break;
  case 'save':{const ok=save();menu(false);toast(ok?'Spel bewaard in deze browser':'Bewaren lukt niet in deze browser. Maak een reservekopie!');break}
  case 'bkSave':downloadBackup();break;
  case 'bkCopy':copyBackup();return;
  case 'bkPick':$('#bkFile').click();return;
  case 'bkPaste':{const t=$('#bkCode').value;if(!t.trim())return toast('Plak eerst je code in het vak');importText(t);return}
  case 'bkUndo':importText(prevGame()||'');return;
 }
 render(true);
}
