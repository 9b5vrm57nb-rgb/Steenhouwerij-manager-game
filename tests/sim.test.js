// Speltests: draai met `npm test` (of `node tests/sim.test.js`).
// Een eenvoudige "bot" speelt honderden dagen en we controleren dat niets crasht
// en dat de belangrijkste spelregels kloppen.
const assert = require('assert');
const { loadGame } = require('./harness');

let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('✓', name); }
  catch (e) { console.error('✗', name, '\n ', e.stack); process.exitCode = 1; }
}

function playBot(g, days) {
  const { run } = g;
  run("act('ofHire',{})");
  let infeasible = 0, seen = new Set();
  for (let i = 0; i < days * 9; i++) {
    const S = g.S;
    for (const o of S.offers) {
      if (!seen.has(o.id)) { seen.add(o.id); if (!run(`feasible(S.offers.find(x=>x.id===${o.id}))`)) infeasible++; }
    }
    run("for(const m of S.machines){if(m.broken)act('repair',{id:String(m.id)});else if(m.cond<50)act('maint',{id:String(m.id)})}");
    run("for(const r of [...S.ready])act('collect',{id:String(r.id)})");
    run("for(const m of [...S.missions])if(mprog(m)>=m.goal)act('claim',{id:String(m.id)})");
    run("while(modalQ.length)modalQ.shift()");
    run('tick()');
  }
  return { infeasible, offers: seen.size };
}

test('nieuw spel start correct', () => {
  const g = loadGame();
  const S = g.S;
  assert.ok(S, 'spelstaat bestaat');
  assert.strictEqual(S.lvl, 1);
  assert.strictEqual(S.machines.length, 3);
  assert.strictEqual(S.workers.length, 2);
  assert.ok(S.offers.length >= 3, 'er zijn startaanvragen');
});

test('bot speelt 300 dagen zonder fouten, alle aanvragen zijn maakbaar', () => {
  // Drie spellen: de regels moeten altijd kloppen. De groei beoordelen we op het middelste spel,
  // want de bot kan door pech failliet gaan (in 1 à 2% van de spellen).
  const done = [], lvl = [];
  for (let i = 0; i < 3; i++) {
    const g = loadGame();
    const r = playBot(g, 300);
    assert.ok(r.offers > 50, 'genoeg aanvragen gezien: ' + r.offers);
    assert.strictEqual(r.infeasible, 0, 'aanvragen die je niet kunt maken');
    done.push(g.S.stats.done); lvl.push(g.S.lvl);
  }
  const mid = (a) => a.sort((x, y) => x - y)[1];
  assert.ok(mid(done) > 20, 'opdrachten afgewerkt: ' + done);
  assert.ok(mid(lvl) >= 5, 'niveau na 300 dagen: ' + lvl);
});

test('XP-curve: snel tot niveau 10, daarna trager en zonder maximum', () => {
  const g = loadGame();
  const need = (l) => g.run(`xpNeed(${l})`);
  for (let l = 1; l < 60; l++) assert.ok(need(l + 1) > need(l), 'stijgend bij ' + l);
  assert.ok(need(11) / need(10) > need(9) / need(8), 'groeit sneller na niveau 10');
  assert.ok(need(14) / need(13) > 1.5 && need(16) / need(15) < 1.3, 'steil tot 14, daarna gelijkmatig');
  assert.ok(Number.isFinite(need(100)), 'geen maximumniveau');
});

test('groeve pas vanaf niveau 15', () => {
  const g = loadGame();
  assert.strictEqual(g.run('QLVL'), 15);
  g.run("S.cash=500000;act('qBuy',{})");
  assert.strictEqual(g.S.quarry.owned, false, 'niet kopen op niveau 1');
});

test('groeve: meerdere steensoorten, elk € 75.000', () => {
  const g = loadGame();
  g.run("S.lvl=15;S.cash=2000000;S.quarry.mat='marmer';V.groeve();act('qBuy',{})");
  assert.strictEqual(g.S.cash, 2000000 - 120000);
  g.run("S.quarry.mat='arduin';act('qBuy',{})");
  assert.strictEqual(g.S.cash, 2000000 - 195000);
  g.run("act('qUp',{i:'1'})");
  assert.strictEqual(g.run("S.quarry.veins.map(v=>v.mat+v.lvl).join()"), 'marmer1,arduin2');
  assert.ok(!g.run('freeMats()').includes('marmer'), 'geen steen twee keer');
  // twee wachtende opdrachten met een verschillende steen blokkeren elkaar niet
  g.run("S.jobs=[{mat:'marmer',m2:4,mt:0},{mat:'arduin',m2:4,mt:0}];for(const k in S.stock)S.stock[k]=0;S.incoming=[];quarryDay()");
  assert.ok(g.S.stock.marmer > 4 && g.S.stock.arduin > 4);
  // de voorraad van de groeve laat plaats voor bestellingen
  g.run("S.jobs=[];for(let i=0;i<60;i++)quarryDay()");
  assert.ok(g.run('stockTot()<=cap()*0.6+0.5'));
  assert.ok(g.S.quarry.veins[0].sold > 0);
  g.run("while(freeMats().length)act('qBuy',{sure:1});act('qBuy',{});V.groeve()");
  assert.strictEqual(g.S.quarry.veins.length, g.run("Object.keys(MATS).filter(k=>unl('mats',k)).length"));
  // oude save met één steensoort
  g.run("S.quarry={owned:true,mat:'graniet',lvl:3,sell:true,tot:120,sold:5000};migrate();migrate()");
  assert.strictEqual(g.run('JSON.stringify(S.quarry.veins)'), '[{"mat":"graniet","lvl":3,"tot":120,"sold":5000}]');
});

test('grijze knop zegt hoeveel je te kort komt; personeel klapt open', () => {
  const g = loadGame();
  g.run('S.lvl=15;S.cash=1000');
  for (const t of ['groeve', 'werkplaats', 'machines', 'klanten']) assert.ok(g.run(`V.${t}()`).includes('te kort'), t);
  const id = g.run('S.workers[0].id');
  assert.ok(!g.run('V.personeel()').includes('data-a="fire"'));
  g.run(`act('pOpen',{k:'w${id}'})`);
  assert.strictEqual(g.run('V.personeel()').split('data-a="fire"').length, 2, 'één kaart open');
  g.run("for(const k in OFFICE){openP='o-'+k;V.personeel()}openP='o-verkoper'");
  assert.ok(g.run('V.personeel()').includes('te kort'));
});

test('samen werken: helpers op grote opdrachten, maar elke opdracht eerst één man', () => {
  const g = loadGame();
  const job = (step, need) => `({id:id(),n:'x',client:'Stad Lier',cl:'inst',tpl:'terras',mat:'arduin',m2:9,pay:1000,steps:['${step}','kanten'],need:[${need},5],si:0,prog:0,mt:1,extra:0,qa:0,qw:0,status:'',deadline:99})`;
  g.run("for(const k in MT)MT[k].sp=1;S.workers=[1,2,3,4].map(()=>{const w=mkWorker('Zager',{zagen:3,kappen:3},'Jan Test');w.trait='';w.morale=70;return w});S.machines=S.machines.filter(m=>m.type==='zaag')");
  const team = (jobs) => { g.run(`S.jobs=[${jobs.join()}];workHour()`); return g.run('S.jobs.map(j=>j.team.length).join()'); };
  assert.strictEqual(team([job('frijnen', 15)]), '1', 'kleine klus: één man');
  assert.strictEqual(team([job('frijnen', 20)]), '2');
  assert.strictEqual(team([job('frijnen', 80)]), '3');
  assert.strictEqual(team([job('frijnen', 80), job('frijnen', 80)]), '3,1', 'iedereen eerst één man');
  assert.strictEqual(team([job('frijnen', 80), job('frijnen', 80), job('frijnen', 80), job('frijnen', 80)]), '1,1,1,1');
  assert.strictEqual(team([job('zagen', 80)]), '1', 'één zaag: geen helper');
  g.run("addMachine('zaag')");
  assert.strictEqual(team([job('zagen', 80)]), '2', 'tweede zaag: wel een helper');
  assert.ok(g.run('S.jobs[0].mids[0]!==S.jobs[0].mids[1]'));
  g.run('S.workers.forEach((w,i)=>{if(i)w.sk.kappen=1})');
  assert.strictEqual(team([job('frijnen', 80)]), '1', 'helper moet het vak kennen');
  // tempo: twee man is 1,8 keer zo snel
  g.run('S.workers.forEach(w=>{w.sk.kappen=3;w.fat=0;w.health=100;w.xp={}})');
  g.run(`S.jobs=[${job('frijnen', 20)}];workHour()`); const two = g.S.jobs[0].prog;
  g.run(`S.jobs=[${job('frijnen', 15)}];workHour()`); const one = g.S.jobs[0].prog;
  assert.ok(Math.abs(two / one - 1.8) < 0.01, 'tempo ' + two / one);
  g.run("V.productie();V.overzicht()");
});

test('bewaren en laden geeft dezelfde staat', () => {
  const g = loadGame();
  for (let i = 0; i < 200; i++) g.run('tick()');
  const json = g.run('JSON.stringify(S)');
  const back = JSON.parse(json);
  assert.strictEqual(back.day, g.S.day);
  assert.strictEqual(Math.round(back.cash), Math.round(g.S.cash));
});

test('faillissement: melding blijft na herladen, erfgoedpunten blijven behouden', () => {
  const g = loadGame();
  g.run("modalQ.length=0;modalOpen=false;S.legacy={pts:12,gen:2};S.cash=-90000;S.day=1;endDay()");
  assert.strictEqual(g.S.over, true);
  const oud = g.run('JSON.stringify(S)');
  const h = loadGame({ steenhouwerij_v1: oud });
  assert.ok(h.run("modalOpen&&$('#modal').innerHTML.includes('Failliet')"), 'melding na herladen');
  h.run('restart()');
  assert.strictEqual(h.S.over, false);
  assert.strictEqual(h.S.legacy.pts, 12);
  assert.strictEqual(h.S.legacy.gen, 2);
});

test('opbrengst na lang weg te zijn, ook zonder herladen', () => {
  const g = loadGame();
  g.run("var weg=0;offlineCheck=()=>{weg++}");
  g.run('seenT=Date.now()-5*60000;checkAway()');
  assert.strictEqual(g.run('weg'), 0, 'niet na 5 minuten');
  g.run('seenT=Date.now()-3*3600000;document.hidden=true;checkAway();save()');
  assert.strictEqual(g.run('weg'), 0, 'niet terwijl het spel verborgen is');
  assert.ok(g.run('Date.now()-S.lastSeen') > 2 * 3600000, 'bewaren wist de tijd weg niet');
  g.run('document.hidden=false;checkAway();checkAway()');
  assert.strictEqual(g.run('weg'), 1, 'precies één keer');
});

test('gezondheid herstelt in het weekend en sneller met verlof', () => {
  const g = loadGame();
  g.run('S.day=5;for(const w of S.workers)w.health=70;S.workers[0].off=2;endDay()');
  const [a, b] = g.S.workers;
  assert.ok(b.health > 70 && a.health > b.health, `${a.health} / ${b.health}`);
});

test('boekhouder: melding vraagt niet om te innen', () => {
  const g = loadGame();
  g.run("var laatste='';toast=t=>{laatste=t};S.staff.boekhouder={hired:true,name:'An',lvl:1,wage:240,auto:true};accept(S.offers[0]);finish(S.jobs[0])");
  assert.ok(!g.run('laatste').includes('Tik op Innen'));
  assert.strictEqual(g.S.ready.length, 0);
});

test('knoppenbalk: bolletjes volgen de spelstaat', () => {
  const g = loadGame();
  g.run("S.ready=[];S.offers=[S.offers[0]];header()");
  assert.strictEqual(g.run("$('#bd_orders').textContent"), 1);
  assert.strictEqual(g.run("$('#bd_overzicht').textContent"), '');
  g.run("accept(S.offers[0]);S.jobs[0].deadline=-1;S.machines[0].broken=true;header()");
  assert.strictEqual(g.run("$('#bd_orders').textContent"), '');
  assert.strictEqual(g.run("$('#bd_productie').textContent"), '!1');
  assert.strictEqual(g.run("$('#bd_meer').textContent"), '!');
});

test('snel bestellen: precies genoeg, geen dubbele bestelling, binnen de opslag', () => {
  const g = loadGame();
  const job = (mat, m2) => `S.jobs.push({id:id(),n:'x',client:'y',mat:'${mat}',m2:${m2},steps:['zagen'],need:[1],si:0,prog:0,mt:0,extra:0,status:'',deadline:99});`;
  g.run('S.jobs=[];S.incoming=[];S.stock.arduin=1;S.cash=30000;' + job('arduin', 10) + job('marmer', 2));
  const cash = g.S.cash;
  g.run("act('quick',{})");
  // 15% zaagverlies: 11,5 - 1 = 10,5 -> 11 m² arduin en 2,3 -> 3 m² marmer
  assert.strictEqual(g.S.incoming.map((i) => i.mat + i.m2).join(), 'arduin11,marmer3');
  assert.ok(g.S.cash < cash);
  assert.strictEqual(g.run('orderPlan().length'), 0, 'niets meer te kort');
  g.run("act('quick',{})");
  assert.strictEqual(g.S.incoming.length, 2, 'niet dubbel besteld');
  // bijna volle opslag: nooit over de limiet, klein restje bij de groothandel
  g.run('S.incoming=[];S.stock.arduin=0;S.stock.graniet=cap()-3;act("quick",{k:"arduin"})');
  assert.strictEqual(g.S.incoming.map((i) => i.mat + i.m2).join(), 'arduin3');
  assert.ok(g.run('stockTot()<=cap()'));
  // te weinig geld: er gebeurt niets
  g.run('S.incoming=[];S.stock.graniet=0;S.cash=10;act("quick",{})');
  assert.strictEqual(g.S.incoming.length, 0);
  assert.strictEqual(g.S.cash, 10);
});

test('reservekopie: bestand en code geven hetzelfde spel terug', () => {
  const g = loadGame();
  for (let i = 0; i < 400; i++) g.run('modalQ.length=0;tick()');
  g.run('S.legacy={pts:7,gen:3}');
  const json = g.run('backupText()'), code = g.run('toCode(backupText())');
  for (const t of [json, code]) {
    const h = loadGame({ kopie: t });
    h.run("applyBackup(readBackup(localStorage.getItem('kopie')))");
    for (const k of ['day', 'cash', 'lvl', 'xp', 'uid']) assert.strictEqual(h.S[k], g.S[k], k);
    assert.strictEqual(h.S.legacy.pts, 7);
    assert.strictEqual(h.S.workers.length, g.S.workers.length);
    for (let i = 0; i < 200; i++) h.run('modalQ.length=0;tick()');
    assert.ok(h.run('prevGame()'), 'vorig spel bewaard om ongedaan te maken');
  }
});

test('reservekopie: ongeldige of kwaadwillige kopie raakt je spel niet', () => {
  const g = loadGame();
  g.run('S.cash=4242');
  const good = JSON.parse(g.run('backupText()'));
  const variant = (fn) => { const c = JSON.parse(JSON.stringify(good)); fn(c.staat); return JSON.stringify(c); };
  const bad = ['', 'hallo', '{}', 'null', 'SM1:@@@', '{"v":1,"workers":[]}'.slice(0, -1),
    variant((s) => { s.cash = 'veel'; }), variant((s) => { s.jobs = {}; }), variant((s) => { s.v = 9; }),
    variant((s) => { s.workers = [{}]; }), variant((s) => { s.machines[0].type = 'raket'; })];
  for (const t of bad) assert.strictEqual(g.run(`readBackup(${JSON.stringify(t)})`), null, t.slice(0, 40));
  assert.strictEqual(g.S.cash, 4242);
  const evil = variant((s) => { s.workers[0].name = '<img src=x onerror="alert(1)">'; s.missions[0].col = '"><script>'; });
  assert.ok(!/[<>"']/.test(g.run(`(d=>d.workers[0].name+d.missions[0].col)(readBackup(${JSON.stringify(evil)}))`)));
  // oude save zonder nieuwere velden blijft werken
  const oud = variant((s) => { for (const k of ['staff', 'quarry', 'backupAt', 'legacy', 'clients', 'office']) delete s[k]; });
  assert.ok(g.run(`readBackup(${JSON.stringify(oud)})`));
});

test('reputatie: tot 70 vlot, daarboven traag, verlies telt volledig', () => {
  const g = loadGame();
  g.run('S.rep=50;addRep(4)');
  assert.strictEqual(g.S.rep, 54);
  g.run('S.rep=68;addRep(4)');
  assert.ok(g.S.rep > 70 && g.S.rep < 71);
  g.run('S.rep=90;addRep(4)');
  assert.ok(g.S.rep > 90 && g.S.rep < 90.5);
  g.run('S.rep=90;addRep(-4)');
  assert.strictEqual(g.S.rep, 86);
});

test('kaswaarschuwing: vraagt bevestiging, en daarna lukt het', () => {
  const g = loadGame();
  g.run("modalQ.length=0;modalOpen=false;S.cash=7600;act('ubuy',{k:'afzuiging'})");
  assert.ok(!g.S.up.afzuiging, 'eerst een vraag');
  assert.ok(g.run("$('#modal').innerHTML.includes('Krap bij kas')"));
  g.run("act('ubuy',{k:'afzuiging',sure:1})");
  assert.strictEqual(g.S.up.afzuiging, 1);
  g.run("S.cash=90000;act('ubuy',{k:'nat'})");
  assert.strictEqual(g.S.up.nat, 1, 'geen vraag met genoeg buffer');
});

test('nieuwe inhoud: zuilen na niveau 12 met draaibank, oude saves krijgen de nieuwe steen', () => {
  const g = loadGame();
  g.run("S.rep=80;S.lvl=20;S.up.hal=2;S.offers=[]");
  assert.strictEqual(g.run("genOffer(false,'zuil')"), null, 'niet zonder draaibank');
  g.run("addMachine('draaibank');S.workers[0].sk.cnc=3;S.workers[0].sk.kappen=3");
  for (const t of ['zuil', 'schouw', 'balie']) assert.ok(g.run(`feasible(genOffer(false,'${t}'))`), t);
  g.run("S.stock.onyx=99;S.jobs=[];accept(S.offers.find(o=>o.tpl==='balie'));for(let i=0;i<600&&!S.stats.done;i++){modalQ.length=0;tick()}");
  assert.ok(g.S.stats.done >= 1, 'balie raakt klaar');
  g.run('delete S.stock.onyx;delete S.prices.onyx;migrate()');
  assert.strictEqual(g.S.stock.onyx, 0);
  assert.strictEqual(g.S.prices.onyx, 1);
});

test('groot project: haalbaar, voorschot, fases na elkaar, bonus en galerij', () => {
  const g = loadGame();
  assert.strictEqual(g.run('genProject()'), null, 'niet voor niveau 10');
  g.run('S.lvl=16;S.cash=500000');
  for (const k of ['plein', 'stadhuis', 'station', 'kathedraal']) for (let i = 0; i < 40; i++) {
    const p = g.run(`genProject('${k}')`);
    assert.ok(p.phases.length >= 3 && p.phases.length <= 5, k);
    for (const f of p.phases) assert.ok(g.run(`feasible(${JSON.stringify({ steps: f.steps, m2: f.m2 })})`), k + ' ' + f.n);
  }
  for (const k of g.run('Object.keys(PROJ)')) assert.strictEqual(g.run(`PROJ.${k}.ph.every(f=>PDRAW.${k}.p[f.k])`), true, 'tekening ' + k);
  g.run("S.jobs=[];S.offers=[];S.projOffer=genProject('stadhuis')");
  const total = g.run('projTotal(S.projOffer)'), cash = g.S.cash;
  g.run("act('pjStart',{})");
  assert.strictEqual(g.S.cash - cash, g.S.project.adv);
  assert.strictEqual(g.S.jobs.length, 1);
  const n = g.S.project.phases.length;
  g.run('V.projecten();V.overzicht()');
  g.run("S.jobs[0].deadline=S.day-1;finish(S.jobs[0]);S.jobs=S.jobs.filter(j=>!j.fin)");
  assert.strictEqual(g.S.project.at, 1);
  assert.strictEqual(g.S.jobs.length, 1, 'volgende fase start vanzelf');
  const bonus = g.run('projBonus(S.project)');
  assert.ok(Math.abs(bonus - total * 0.25 * (1 - 1 / n)) < 10, 'late fase verkleint bonus');
  g.run('while(S.project){finish(S.jobs[0]);S.jobs=S.jobs.filter(j=>!j.fin)}');
  assert.strictEqual(g.S.jobs.length, 0);
  assert.strictEqual(g.S.gallery.length, 1);
  assert.ok(g.S.led.some((l) => l.a === bonus && l.t.startsWith('Projectbonus')));
  g.run('V.projecten()');
});

test('groot project stopzetten levert nooit winst op, en overleeft een reservekopie', () => {
  const g = loadGame();
  g.run("S.lvl=16;S.cash=100000;S.jobs=[];S.projOffer=genProject('plein');startProject()");
  assert.ok(g.run(`(d=>d&&d.project.key)(readBackup(${JSON.stringify(g.run('backupText()'))}))`) === 'plein');
  g.run("modalQ.length=0;modalOpen=false;act('cancel',{id:String(S.jobs[0].id)})");
  assert.ok(g.S.project, 'eerst een vraag');
  assert.ok(g.run('stopCost()>S.project.adv'));
  g.run('delete S.project;delete S.projOffer;delete S.projNext;delete S.gallery;migrate();V.projecten();projectDay()');
});

test('minispel: scores kloppen', () => {
  const g = loadGame();
  assert.strictEqual(g.run('strokePts(0.03)'), 100);
  assert.ok(g.run('strokePts(0.1)') < 90 && g.run('strokePts(-0.1)') > 60);
  assert.strictEqual(g.run('strokePts(0.5)'), 0);
  for (const m of g.run('Object.keys(MOTIF)')) {
    assert.ok(g.run(`MOTIF.${m}().every(p=>p[0]>=8&&p[0]<=312&&p[1]>=8&&p[1]<=212)`), m + ' past op de tegel');
    assert.strictEqual(g.run(`traceScore(MOTIF.${m}(),MOTIF.${m}()).score`), 100, m);
    const half = g.run(`(q=>traceScore(q,q.slice(0,55)).score)(MOTIF.${m}())`);
    assert.ok(half > 30 && half < 80, m + ' half: ' + half);
    // alles volkrassen mag geen goede score geven
    const kras = g.run(`(q=>{const d=[];for(let x=10;x<310;x+=8)for(let y=10;y<210;y+=8)d.push([x,y]);return traceScore(q,d).score})(MOTIF.${m}())`);
    assert.ok(kras < 25, m + ' krassen: ' + kras);
  }
});

test('minispel: één keer per bewerking, extra kwaliteit en nooit een straf', () => {
  const g = loadGame();
  const job = "({id:id(),n:'x',client:'Stad Lier',cl:'inst',tpl:'dorpel',mat:'arduin',m2:1,pay:1000,steps:['zagen','frijnen','graveren'],need:[1,1,1],si:0,prog:0,mt:1,extra:0,qa:70,qw:1,status:'',deadline:99})";
  g.run(`S.jobs=[${job},${job}];S.streak=0`);
  assert.strictEqual(g.run('handSteps(S.jobs[0]).join()'), 'frijnen,graveren');
  g.run("finishHand(S.jobs[0],'frijnen',80)");
  assert.strictEqual(g.run('handSteps(S.jobs[0]).join()'), 'graveren');
  assert.strictEqual(g.run('jobQuality(S.jobs[0])'), 78);
  g.run("finishHand(S.jobs[0],'graveren',100);finishHand(S.jobs[1],'frijnen',0)");
  assert.strictEqual(g.run('jobQuality(S.jobs[0])'), 80, 'nooit meer dan +10');
  assert.strictEqual(g.run('jobQuality(S.jobs[1])'), 70, 'mislukken kost niets');
  g.run('S.jobs[1].si=2');
  assert.strictEqual(g.run('handSteps(S.jobs[1]).join()'), 'graveren', 'niet meer als de stap voorbij is');
  g.run("S.tab='productie';V.productie();finish(S.jobs[0]);finish(S.jobs[1])");
  assert.ok(g.S.ready[0].pay > g.S.ready[1].pay);
});

test('leerling-meester: koppelen, sneller leren, proef en trouw', () => {
  const g = loadGame();
  g.run("var A=mkWorker('Leerling',{zagen:0},'Fien Smets'),B=mkWorker('Leerling',{zagen:0},'Lucas Claes');A.trait=B.trait='';S.workers.push(A,B);var M=S.workers[0];M.trait='';");
  assert.strictEqual(g.run('mentorOptions(A).length'), 0, 'nog geen meester');
  g.run("M.sk.zagen=4;act('mentor',{id:String(A.id),m:String(M.id),k:'zagen'});act('mentor',{id:String(B.id),m:String(M.id),k:'zagen'})");
  assert.strictEqual(g.run('A.master===M.id'), true);
  assert.ok(!g.run('B.master'), 'één leerling per meester');
  g.run("learnHour(A,'zagen',1);learnHour(B,'zagen',1)");
  assert.strictEqual(g.run('A.xp.zagen/B.xp.zagen'), 2.5);
  g.run("learnHour(M,'zagen',1)");
  assert.ok(Math.abs(g.run('A.xp.zagen') - 3.3) < 1e-9, 'leert door toe te kijken');
  assert.strictEqual(g.run('mentorSlow(M)'), 0.9);
  g.run("M.off=2;learnHour(A,'zagen',1)");
  assert.ok(Math.abs(g.run('A.xp.zagen') - 4.3) < 1e-9, 'geen versnelling zonder meester');
  assert.strictEqual(g.run('proofState(A)'), 'leren');
  g.run("M.off=0;A.sk.zagen=3;A.mdays=10;S.tab='personeel';V.personeel()");
  assert.strictEqual(g.run('proofState(A)'), 'klaar');
  // niet geslaagd: wachten, en daarna meer kans
  g.run("A.off=1;A.why='Meesterproef';A.pch=0;S.day=0;endDay()");
  assert.strictEqual(g.run('proofState(A)'), 'wachten');
  assert.ok(g.run('isApp(A)'));
  // geslaagd
  g.run("S.day=20;S.hour=0;modalQ.length=0;A.off=1;A.why='Meesterproef';A.pch=1;endDay()");
  assert.strictEqual(g.run('A.role'), 'Zager');
  assert.strictEqual(g.run('A.loyal'), 1);
  assert.strictEqual(g.run('A.why'), '');
  assert.strictEqual(g.run('mentorSlow(M)'), 1, 'meester is weer vrij');
  g.run('V.personeel();V.overzicht()');
});

test('leerling-meester: ontslagen meester breekt niets, reservekopie werkt', () => {
  const g = loadGame();
  g.run("var A=mkWorker('Leerling',{zagen:1},'Fien Smets');S.workers.push(A);S.workers[0].sk.zagen=5;startMentor(A.id,S.workers[0].id,'zagen');S.workers.shift()");
  g.run("S.day=1;V.personeel();endDay();V.personeel()");
  assert.strictEqual(g.run('A.master'), 0);
  assert.ok(g.run(`readBackup(${JSON.stringify(g.run('backupText()'))})`));
});

console.log(`\n${passed} test(s) geslaagd`);
