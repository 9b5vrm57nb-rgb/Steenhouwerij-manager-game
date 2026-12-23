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
  // want de bot kan door pech failliet gaan.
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
  for (const t of ['groeve', 'werkplaats', 'machines', 'rivaal']) assert.ok(g.run(`V.${t}()`).includes('te kort'), t);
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
  // off=0: een toevallig arbeidsongeval mag de telling niet verstoren
  const team = (jobs) => { g.run(`S.workers.forEach(w=>{w.off=0});S.jobs=[${jobs.join()}];workHour()`); return g.run('S.jobs.map(j=>j.team.length).join()'); };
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
  g.run('S.workers.forEach(w=>{w.sk.kappen=3;w.fat=0;w.health=100;w.xp={};w.off=0})');
  g.run(`S.jobs=[${job('frijnen', 20)}];workHour()`); const two = g.S.jobs[0].prog;
  g.run(`S.workers.forEach(w=>{w.off=0});S.jobs=[${job('frijnen', 15)}];workHour()`); const one = g.S.jobs[0].prog;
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
  // bijna volle opslag: een halve bestelling helpt niet, dus enkel wat een opdracht rondmaakt
  g.run('S.incoming=[];S.stock.arduin=0;S.stock.marmer=0;S.stock.graniet=cap()-3;act("quick",{})');
  assert.strictEqual(g.S.incoming.map((i) => i.mat + i.m2).join(), 'marmer3');
  // klein beetje arduin met weinig plaats: bij de groothandel, want de groeve levert minstens 5 m²
  g.run('S.incoming=[];S.stock.marmer=3;S.stock.arduin=9;S.stock.graniet=cap()-15;act("quick",{})');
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
  assert.strictEqual(g.run('Object.keys(MOTIF).join()'), g.run('Object.keys(MOTIF_INFO).join()'));
  for (const m of g.run('Object.keys(MOTIF)')) {
    assert.ok(g.run(`MOTIF.${m}().every(p=>p[0]>=8&&p[0]<=312&&p[1]>=8&&p[1]<=212)`), m + ' past op de tegel');
    assert.strictEqual(g.run(`traceScore(MOTIF.${m}(),MOTIF.${m}()).score`), 100, m);
    const half = g.run(`(q=>traceScore(q,q.slice(0,Math.floor(q.length/2))).score)(MOTIF.${m}())`);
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

test('polijsten: gelijkmatig wrijven loont, op één plek blijven niet', () => {
  const g = loadGame();
  g.run("var zig=(n)=>{const c=new Array(PX*PY).fill(0);for(let k=0;k<n;k++)for(let y=12;y<180;y+=30)rub(c,[0,y],[320,y]);return polishScore(c)}");
  assert.strictEqual(g.run('polishScore(new Array(144).fill(0))'), 0);
  assert.ok(g.run('zig(2)') >= 90, 'twee keer netjes: ' + g.run('zig(2)'));
  assert.ok(g.run('zig(1)') < g.run('zig(2)'));
  assert.ok(g.run('zig(8)') < 60, 'veel te lang: ' + g.run('zig(8)'));
  assert.ok(g.run("(()=>{const c=new Array(144).fill(0);for(let i=0;i<60;i++)rub(c,[140,90],[180,90]);return polishScore(c)})()") < 25, 'één plek');
  for (let i = 0; i < 40; i++) assert.ok(g.run('MOTIF_INFO[pickMotif(1)].l') === 1);
  assert.ok(g.run("Array.from({length:60},()=>pickMotif(16)).includes('vlinder')"));
});

test('aanvragen: sorteren en alleen wat meteen kan', () => {
  const g = loadGame();
  g.run("S.lvl=6;S.rep=60;for(let i=0;i<8;i++)genOffer()");
  const order = (k) => g.run(`S.osort='${k}';(h=>[...h.matchAll(/data-a="accept" data-id="(\\d+)"/g)].map(m=>S.offers.find(o=>o.id===+m[1])))(V.orders())`);
  const up = (a) => a.every((v, i) => !i || v >= a[i - 1]);
  assert.ok(up(order('prijs').map((o) => -o.pay)));
  assert.ok(up(order('klaar').map((o) => o.days)));
  assert.ok(up(order('verval').map((o) => o.exp)));
  assert.ok(up(order('uur').map((o) => -o.pay / Math.max(1, o.hours))));
  assert.strictEqual(order('bestaatniet').length, g.S.offers.length);
  const voor = g.run('S.offers.map(o=>o.id).join()');
  g.run("act('okan',{})");
  assert.strictEqual(order('nieuw').length, g.run('S.offers.filter(canNow).length'));
  assert.strictEqual(g.run('S.offers.map(o=>o.id).join()'), voor, 'sorteren verandert de lijst zelf niet');
});

test('moeilijkheid: rustig tot niveau 3, daarna scherpere prijzen en hogere huur', () => {
  const g = loadGame();
  const op = (l) => g.run(`(S.lvl=${l},[stdPay('part','arduin',5,20),rentCost()])`);
  assert.deepStrictEqual([...op(1)], [...op(3)]);
  assert.ok(op(6)[0] < op(3)[0] && op(6)[1] === op(3)[1] + 150);
  assert.ok(Math.abs(op(9)[0] / op(3)[0] - 0.94) < 1e-9);
  assert.strictEqual(op(20)[0], op(9)[0], 'nooit meer dan 6%');
  assert.ok(!/undefined|NaN/.test(g.run('V.uitleg()')));
});

test('noodkrediet: één keer, daarna failliet', () => {
  const g = loadGame();
  const klik = (t) => g.run(`(()=>{const m=LAST;const b=m.btns.find(b=>b.l.includes('${t}'));b.f&&b.f()})()`);
  g.run("var LAST=null;const _sm=showModal;showModal=(t,h,b)=>{LAST={t,h,btns:b}}");
  g.run('S.cash=-16000;bustCheck()');
  assert.strictEqual(g.run('LAST.t'), 'Laatste kans');
  assert.strictEqual(g.S.over, false);
  klik('nemen');
  assert.ok(g.S.cash >= 12000 && g.S.cash < 13001);
  assert.ok(!g.run('loanOffer(5000,52).ok'), 'geen andere leningen');
  g.run('V.bank();V.overzicht()');
  g.run('for(let i=0;i<52;i++)weekly()');
  assert.strictEqual(g.S.loans.length, 0, 'na een jaar afbetaald');
  g.run('S.cash=-16000;bustCheck()');
  assert.strictEqual(g.S.over, true);
  const h = loadGame();
  h.run("var LAST=null;showModal=(t,h,b)=>{LAST={t,h,btns:b}};S.cash=-16000;bustCheck();LAST.btns[1].f()");
  assert.strictEqual(h.S.over, true, 'weigeren is failliet');
});

test('volle opslag legt een opdracht nooit voorgoed stil', () => {
  const job = (mat, m2) => `S.jobs.push({id:id(),n:'x',client:'y',cl:'aann',tpl:'gevel',pay:900,mat:'${mat}',m2:${m2},steps:['zagen'],need:[1],si:0,prog:0,mt:0,extra:0,qa:0,qw:0,status:'',deadline:99});`;
  const vol = "S.jobs=[];S.offers=[];S.incoming=[];S.cash=30000;for(const k in S.stock)S.stock[k]=0;";
  // (zonder toevallige plaatbreuk, want dan is er opnieuw steen nodig)
  // 0,1 m² te kort en de rest van de opslag vol restjes, te klein om zelf te verkopen
  for (const kantoor of [false, true]) {
    const g = loadGame();
    g.run(vol + "MATS.zandsteen.brk=0;Object.assign(S.stock,{zandsteen:54,arduin:4.2,marmer:0.9,graniet:0.8});" + job('zandsteen', 47));
    assert.ok(g.run('roomPlan().length') > 0);
    assert.ok(g.run('quickCard()').includes('Maak plaats'));
    if (kantoor) g.run('S.office.hired=true;S.office.name="Test";officeBuy()'); else g.run("act('room',{})");
    assert.ok(g.S.incoming.some((i) => i.mat === 'zandsteen'), 'besteld');
    assert.ok(g.run('stockTot()<=cap()'));
    assert.strictEqual(g.run('roomPlan().length'), 0);
    g.run('S.offers=[];S.office.max=0;S.hour=0;for(let i=0;i<60;i++){modalQ.length=0;tick()}');
    assert.ok(g.S.stats.done >= 1, 'opdracht afgewerkt');
  }
  // twee halve voorraden: de eerste in de rij krijgt voorrang
  const g = loadGame();
  g.run(vol + 'S.stock.zandsteen=30;S.stock.graniet=30;' + job('zandsteen', 47) + job('graniet', 40) + 'makeRoom()');
  assert.ok(g.S.stock.graniet < 30 && g.S.stock.zandsteen === 30);
  // genoeg plaats: niets verkopen
  const h = loadGame();
  h.run(vol + 'S.stock.marmer=20;' + job('arduin', 10));
  assert.strictEqual(h.run('makeRoom()'), false);
});

test('gebeurtenissen: elke keuze werkt, zonder te diep in het rood te gaan', () => {
  const n = loadGame().run('DEC.length');
  assert.ok(n >= 20);
  for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) for (let r = 0; r < 4; r++) {
    const g = loadGame();
    g.run("S.lvl=16;S.rep=60;S.cash=60000;S.day=30;S.up.bestelwagen=1;S.workers.push(mkWorker('Steenkapper',{kappen:4}));for(const m in MATS)S.stock[m]=2;S.stock.arduin=22;while(S.jobs.length<2){const o=genOffer();if(o){o.days=20;accept(o)}}");
    if (!g.run(`!!DEC[${i}].c()`)) { g.run('for(const m in MATS)S.stock[m]=0;S.stock.arduin=4'); }
    if (!g.run(`!!DEC[${i}].c()`)) { g.run('S.up.bestelwagen=0;S.stock.arduin=0;S.up.opslag=3'); }
    assert.ok(g.run(`!!DEC[${i}].c()`), 'gebeurtenis ' + i + ' kan voorvallen');
    const txt = g.run(`(()=>{const e=DEC[${i}].mk?DEC[${i}].mk():DEC[${i}];const o=e.o[${k}];if(o&&o.f)o.f();return e.t+e.d+e.o.map(x=>x.l).join()})()`);
    assert.ok(!/undefined|NaN|null/.test(txt), txt);
    assert.ok(g.S.cash > 30000 && Number.isFinite(g.S.cash) && Object.values(g.S.stock).every((v) => v >= 0 && Number.isFinite(v)), txt);
    g.run("for(const [t] of TABS)V[t]();S.hour=0;tick();for(let d=0;d<30;d++)tick()");
  }
  const g = loadGame();
  g.run('S.cash=50000;S.rep=60;S.lvl=10');
  let vorige = [];
  for (let i = 0; i < 40; i++) { const t = g.run('(pickEvent(),S.evLast[S.evLast.length-1])'); assert.ok(!vorige.includes(t), 'te snel opnieuw: ' + t); vorige = [...vorige, t].slice(-3); }
});

test('aanbesteding: getoonde kans klopt met de werkelijkheid', () => {
  const g = loadGame();
  g.run("S.lvl=8;S.rep=55;S.rival.rep=45;S.story.ch=1");
  const tel = {};
  for (let i = 0; i < 3000; i++) {
    const [s, r] = g.run("(()=>{const t=genTender();const mk=pick(BIDS)[0];return[bidChance(t,mk),bidWins(t,mk)?1:0]})()");
    const b = Math.min(4, Math.floor(s * 5)); (tel[b] ??= []).push([s, r]);
  }
  for (const b in tel) { const a = tel[b]; if (a.length < 150) continue; const m = (i) => a.reduce((x, y) => x + y[i], 0) / a.length; assert.ok(Math.abs(m(0) - m(1)) < 0.09, `kans ${m(0)} werkelijk ${m(1)}`); }
  assert.ok(g.run('feasible(S.story.tender.o)'));
  assert.ok(g.S.offers.length <= 10, 'aanbestedingen komen niet tussen de aanvragen');
});

test('aanbesteding: voorschot, en annuleren levert nooit winst op', () => {
  const g = loadGame();
  g.run("var LAST=null;showModal=(t,h,b)=>{LAST={t,h,btns:b}};S.lvl=6;S.rep=50;S.story.ch=5;S.cash=50000;genTender();S.story.tender.f=2;var P=S.story.tender.o.pay;placeBid(0.1)");
  const j = g.S.jobs[0];
  assert.ok(Math.abs(j.pay + j.adv - g.run('P') * 1.1) < 11);
  assert.strictEqual(g.S.cash, 50000 + j.adv);
  g.run("V.productie();act('cancel',{id:String(S.jobs[0].id)});LAST.btns[0].f()");
  assert.ok(g.S.cash < 50000 && g.S.jobs.length === 0);
});

test('verhaal Van Rompaey: van kennismaking tot overname of vrede', () => {
  for (const einde of ['over', 'vrede']) {
    const g = loadGame();
    g.run("var LAST=null;showModal=(t,h,b)=>{LAST={t,h,btns:b}};S.lvl=2;S.day=8;storyDay()");
    assert.strictEqual(g.S.story.ch, 0);
    g.run('S.lvl=12;S.rep=65;S.cash=400000;storyDay()');
    assert.strictEqual(g.S.story.ch, 1);
    const win = () => { g.run("S.day=Math.max(S.day,S.story.next);if(!S.story.tender)storyDay();S.story.tender.f=1.5;placeBid(0);S.jobs=[]"); };
    win(); assert.strictEqual(g.S.story.ch, 2);
    win(); win(); assert.strictEqual(g.S.story.ch, 3);
    // opgeleide vakmensen blijven, anderen kunnen vertrekken
    g.run("var W=mkWorker('Zager',{zagen:5},'Tom Aerts');S.workers.push(W);W.loyal=1;poach(W)");
    assert.strictEqual(g.run('LAST.t'), 'Trouw is trouw');
    g.run('W.loyal=0;poach(W);LAST.btns[2].f()');
    assert.ok(!g.run('S.workers.includes(W)'));
    g.run('S.workers=S.workers.slice(0,2)');
    assert.strictEqual(g.run('poachTarget()'), null, 'een klein team laat hij met rust');
    win(); win(); g.run('S.rival.rep=20'); win();
    assert.strictEqual(g.S.story.ch, 4);
    const [sl, cp, geld] = g.run('[slots(),cap(),S.cash]');
    g.run(`V.rivaal();endStory('${einde}');LAST.btns[0].f();V.rivaal();V.overzicht();V.klanten()`);
    assert.strictEqual(g.S.story.end, einde);
    if (einde === 'over') { assert.strictEqual(g.S.cash, geld - 150000); assert.deepStrictEqual([g.run('slots()'), g.run('cap()')], [sl + 3, cp + 100]); assert.ok(g.S.workers.some((w) => w.name === 'Lien Van Rompaey' && w.loyal)); }
    const st = g.S.rival.stolen;
    g.run("S.rep=30;S.rival.rep=95;for(let i=0;i<300;i++){rivalDay();if(S.offers.length<3)genOffer()}");
    assert.strictEqual(g.S.rival.stolen, st, 'geen gekaapte aanvragen meer');
    win(); assert.strictEqual(g.S.story.ch, 5, 'aanbestedingen gaan door');
    g.run('migrate()');
    assert.ok(g.run(`readBackup(${JSON.stringify(g.run('backupText()'))})`));
  }
});

test('seizoenen: elke maand een tekening', () => {
  const g = loadGame();
  const seen = new Set();
  for (let d = 0; d < 365; d += 15) { g.run(`S.day=${d};S.frost=${d % 2}`); const h = g.run('scene()'); assert.ok(!/undefined|NaN/.test(h)); seen.add(g.run('seasonOf(dateOf(S.day).m)')); }
  assert.strictEqual(seen.size, 4);
});

test('app: alle bestanden staan in index.html, de harness en sw.js', () => {
  const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
  const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
  const files = eval(read('sw.js').match(/const FILES=(\[[\s\S]*?\]);/)[1]);
  for (const f of files) assert.ok(f === './' || fs.existsSync(path.join(root, f)), f + ' bestaat');
  const scripts = [...read('index.html').matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
  assert.deepStrictEqual(files.filter((f) => f.startsWith('js/')), scripts, 'zelfde scripts en volgorde');
  assert.deepStrictEqual(fs.readdirSync(path.join(root, 'js')).sort(), scripts.map((s) => s.slice(3)).sort(), 'geen vergeten bestand');
  const css = [...read('css/style.css').matchAll(/url\(\.\.\/([^)]+)\)/g)].map((m) => m[1]);
  const man = JSON.parse(read('manifest.webmanifest')).icons.map((i) => i.src);
  for (const f of [...css, ...man]) assert.ok(files.includes(f), f + ' staat in sw.js');
  assert.ok(!/https?:\/\//.test(read('index.html').replace(/<meta[^>]*>/g, '')), 'geen externe bestanden');
});

test('versies: lijst klopt, en het bolletje verdwijnt na het lezen', () => {
  const g = loadGame();
  const v = g.run('VERSIONS.map(x=>x.v)');
  assert.strictEqual(require('../package.json').version, g.run('VERSION') + '.0');
  const nr = (s) => s.split('.').reduce((a, x) => a * 1000 + +x, 0);
  assert.ok(v.every((x, i) => !i || nr(x) < nr(v[i - 1])), 'nieuwste eerst, geen dubbele');
  assert.ok(g.run('VERSIONS.every(x=>x.n&&x.d&&x.l.length&&x.l.every(([k,t])=>VKIND[k]&&t))'));
  assert.strictEqual(g.run("tabBadge('versies')"), '', 'nieuw spel: geen bolletje');
  g.run('delete S.verSeen;migrate()');
  assert.strictEqual(g.run("tabBadge('versies')"), 'nieuw');
  g.run("act('tab',{t:'versies'})");
  assert.strictEqual(g.run("tabBadge('versies')"), '');
  assert.ok(v.every((x) => g.run('V.versies()').includes(x + ' · ')));
});

test('verzonnen namen: oude spellen behouden hun klanten', () => {
  const g = loadGame();
  const names = g.run('Object.values(CL).flatMap(c=>c.names)');
  assert.strictEqual(new Set(names).size, names.length);
  for (const [a, b] of Object.entries(g.run('RENAMED'))) assert.ok(names.includes(b) && !names.includes(a), a);
  g.run("S.clients={'Stad Leuven':{rel:60,jobs:4,rev:900},'Stad Mechelen':{rel:20,jobs:1,rev:100},'Stad Steenrode':{rel:30,jobs:2,rev:50},'Mevr. Maes':{rel:5,jobs:1,rev:9}};S.offers[0].client='Stad Leuven';S.story.tender={o:{client:'Gemeente Lier'}};migrateNames();migrateNames()");
  assert.deepStrictEqual(JSON.parse(g.run('JSON.stringify(S.clients)')), { 'Stad Beitelgem': { rel: 60, jobs: 4, rev: 900 }, 'Stad Steenrode': { rel: 30, jobs: 3, rev: 150 }, 'Mevr. Maes': { rel: 5, jobs: 1, rev: 9 } });
  assert.strictEqual(g.S.offers[0].client, 'Stad Beitelgem');
  assert.strictEqual(g.S.story.tender.o.client, 'Gemeente Marmerbeke');
});

test('bewaren op twee plaatsen: de recentste geldige kopie wint', () => {
  const g = loadGame();
  const n = (a, b) => g.run(`(x=>x&&x.k)(newestSave(${a},${b}))`);
  const s = (k, t) => `{v:1,workers:[],k:'${k}',lastSeen:${t}}`;
  assert.strictEqual(n(s('ls', 5), s('db', 9)), 'db');
  assert.strictEqual(n(s('ls', 9), s('db', 5)), 'ls');
  assert.strictEqual(n(s('ls', 5), s('db', 5)), 'ls');
  assert.strictEqual(n('null', s('db', 1)), 'db');
  assert.strictEqual(n('{v:1}', s('db', 1)), 'db', 'beschadigd telt niet');
  assert.strictEqual(n('null', 'null'), null);
});

test('iCloud: een leeg of ander spel overschrijft nooit je echte spel', () => {
  const g = loadGame();
  g.run("var mk=(gid,o)=>Object.assign({v:1,workers:[],gid,day:80,lvl:7,lastSeen:1000,stats:{done:20},legacy:{pts:0},cloudSkips:[]},o);var leeg=(gid)=>mk(gid,{day:0,lvl:1,stats:{done:0},lastSeen:99999999})");
  const k = (a, b, t) => g.run(`cloudChoice(${a},${b}${t !== undefined ? ',' + t : ''})`), w = (a, b) => g.run(`cloudMayWrite(${a},${b})`);
  assert.strictEqual(k('null', "mk('a')"), 'neem', 'nieuw toestel');
  assert.strictEqual(k("leeg('b')", "mk('a')"), 'neem', 'app opnieuw geïnstalleerd');
  assert.strictEqual(w("leeg('b')", "mk('a')"), false, 'leeg spel overschrijft niets');
  assert.strictEqual(k("mk('a')", "mk('a',{lastSeen:9000})"), 'neem', 'verder gespeeld op een ander toestel');
  assert.strictEqual(k("mk('a')", "mk('a',{lastSeen:900})"), 'niets');
  assert.strictEqual(k("mk('a',{lastSeen:99000})", "mk('a',{lastSeen:9000})", 1000), 'neem', 'telt vanaf het wegleggen');
  assert.strictEqual(k("mk('b')", "mk('a')"), 'vraag');
  assert.strictEqual(w("mk('b')", "mk('a')"), false, 'eerst vragen');
  assert.strictEqual(k("mk('b',{cloudSkips:['a']})", "mk('a')"), 'niets');
  assert.strictEqual(w("mk('b',{cloudSkips:['a']})", "mk('a')"), true, 'zelf losgelaten');
  assert.strictEqual(k("mk('a')", "leeg('c')"), 'niets');
  assert.strictEqual(k("mk('a')", '{kapot:1}'), 'niets');
  // opnieuw beginnen: het oude spel is bewust losgelaten
  const oud = g.S.gid;
  g.run('restart();restart()');
  assert.ok(g.S.gid !== oud && g.S.cloudSkips.includes(oud));
  assert.ok(!g.run('isNative()'));
});

test('herinnering: om 18 uur, en nooit voor vandaag als je beloning al binnen is', () => {
  const g = loadGame();
  const t = (d, c) => g.run(`remindTimes(new Date(2026,11,22,${d}),${c}).map(x=>x.getDate()+'/'+x.getHours()).join()`);
  assert.strictEqual(t('9,0', false), '22/18,25/18');
  assert.strictEqual(t('9,0', true), '23/18,26/18');
  assert.strictEqual(t('17,30', false), '23/18,26/18');
});

test('technieker: onderhoud onder 50%, herstellen als het stuk is', () => {
  const g = loadGame();
  g.run("S.lvl=4;S.cash=50000;S.machines[0].cond=49;S.machines[1].cond=50;S.machines[2].broken=true;S.machines[2].cond=20;techRound()");
  assert.strictEqual(g.S.machines[0].cond, 49, 'zonder technieker gebeurt er niets');
  const duur = g.run('maintCost(S.machines[0])');
  g.run("act('stHire',{k:'technieker'});techRound()");
  assert.deepStrictEqual(g.S.machines.map((m) => [m.cond, m.broken]).join('|'), '100,false|50,false|60,false');
  assert.ok(g.run('maintCost(Object.assign({},S.machines[0],{cond:49}))') < duur, 'goedkoper');
  assert.ok(g.S.machines.every((m) => m.lvl === 1), 'upgraden doet hij nooit');
  g.run("S.staff.technieker.auto=false;S.machines[0].cond=10;techRound()");
  assert.strictEqual(g.S.machines[0].cond, 10, 'uitgezet');
  g.run("S.staff.technieker.auto=true;S.cash=1000;techRound()");
  assert.strictEqual(g.S.machines[0].cond, 10, 'niet als de kas te krap is');
  g.run('V.machines();V.personeel()');
});

test('magazijnier: meer opslag en minder verlies, en ontslag laat niets vastlopen', () => {
  const g = loadGame();
  g.run("var LAST=null;showModal=(t,h,b)=>{LAST={t,h,btns:b}};S.lvl=5;S.cash=60000");
  const [c, w] = g.run('[cap(),waste()]');
  g.run("act('stHire',{k:'magazijnier',sure:1})");
  assert.strictEqual(g.run('cap()'), c + 60);
  assert.ok(Math.abs(w - g.run('waste()') - 0.04) < 1e-9);
  g.run('S.staff.magazijnier.lvl=3;S.up.software=1');
  assert.ok(g.run('waste()') > 1.01);
  g.run("S.up.software=0;S.jobs=[{n:'Gevel',client:'x',mat:'arduin',m2:75,mt:0,extra:0,steps:['zagen'],need:[1],si:0,prog:0,pay:1,status:'',deadline:99}];act('stFire',{k:'magazijnier'})");
  assert.strictEqual(g.run('LAST.t'), 'Nu even niet');
  assert.ok(g.run("has('magazijnier')"));
  g.run("S.jobs[0].mt=1;act('stFire',{k:'magazijnier'});LAST.btns[0].f()");
  assert.strictEqual(g.run('cap()'), c);
});

test('ploegbaas: betere moraal en vlottere helpers', () => {
  const g = loadGame();
  assert.deepStrictEqual([...g.run('[0,1,2].map(crewPace)')], [1, 0.8, 0.7]);
  g.run("S.staff.ploegbaas={hired:true,name:'An',lvl:1,wk:0,wage:310,auto:true}");
  assert.deepStrictEqual([...g.run('[0,1,2].map(crewPace)')].map((x) => Math.round(x * 100)), [100, 90, 80]);
  const moraal = (baas) => { const h = loadGame(); h.run(`S.workers=S.workers.slice(0,1);S.workers[0].trait='';S.workers[0].wage=fair(S.workers[0]);S.workers[0].morale=55;S.staff.ploegbaas={hired:${baas},name:'An',lvl:1,wk:0,wage:310};S.day=1;endDay()`); return h.S.workers[0].morale; };
  assert.ok(Math.abs(moraal(true) - moraal(false) - 0.6) < 1e-6);
  g.run('V.personeel();V.productie()');
});

test('machines: upgraden tot niveau 5, met een niveau als voorwaarde', () => {
  const g = loadGame();
  const up = () => g.run("act('mup',{id:String(S.machines[0].id),sure:1});S.machines[0].lvl");
  g.run('S.cash=1e6;S.lvl=11');
  assert.strictEqual((up(), up()), 3);
  assert.strictEqual(up(), 3, 'niveau 4 is nog op slot');
  assert.ok(g.run('V.machines()').includes('vanaf niveau 12'));
  g.run('S.lvl=12'); assert.strictEqual(up(), 4); assert.strictEqual(up(), 4);
  g.run('S.lvl=16'); const c = g.S.cash; assert.strictEqual(up(), 5);
  assert.strictEqual(c - g.S.cash, 18000 * 0.4 * 4);
  assert.strictEqual(up(), 5, 'niet verder dan 5');
  assert.ok(!/undefined|NaN/.test(g.run('V.machines()+V.doelen()+scene()')));
});

test('moeilijkheid kiezen: enkel bij de start, met eerlijk startgeld', () => {
  const g = loadGame();
  g.run("setDiff('meester')"); assert.strictEqual(g.S.cash, 25000);
  g.run("setDiff('rustig')"); assert.strictEqual(g.S.cash, 40000);
  g.run("setDiff('gewoon')"); assert.strictEqual(g.S.cash, 30000, 'wisselen levert niets op');
  g.run("setDiff('bestaatniet')"); assert.strictEqual(g.S.diff, 'gewoon');
  g.run("S.day=3;setDiff('rustig')"); assert.strictEqual(g.S.diff, 'gewoon', 'ligt vast');
  const op = (d) => g.run(`(S.diff='${d}',S.lvl=9,[squeeze(),rentCost()])`);
  assert.deepStrictEqual([...op('rustig')], [0, 650]);
  assert.deepStrictEqual([...op('gewoon')], [0.06, 950]);
  assert.deepStrictEqual([...op('meester')], [0.12, 1250]);
  g.run("showModal=()=>{};S.cash=-16000;bustCheck()");
  assert.strictEqual(g.S.over, true, 'geen noodkrediet op Meester');
});

test('stamboom: opvolger kiezen, talent werkt, alles blijft bewaard', () => {
  const g = loadGame();
  g.run("var LAST=null;showModal=(t,h,b,c)=>{LAST={t,h,btns:b,c}};S.fam='Beitel';S.lvl=9;act('gen',{})");
  assert.strictEqual(g.run('LAST'), null, 'pas vanaf niveau 10');
  g.run("S.lvl=14;S.stats.rev=600000;S.day=400;S.cups=[{w:'2026-12-21',k:'marmer',t:2}];S.gallery=[{key:'plein',client:'x',day:3,st:3,tot:1}];act('gen',{})");
  assert.strictEqual(g.run('LAST.t'), 'Wie neemt over?');
  const namen = g.run('S.heirs.map(h=>h.name+h.tal).join()');
  g.run("act('gen',{})"); assert.strictEqual(g.run('S.heirs.map(h=>h.name+h.tal).join()'), namen, 'niet opnieuw loten');
  assert.strictEqual(g.run('new Set(S.heirs.map(h=>h.tal)).size'), 3);
  const oud = g.S.boss.name, nieuw = g.S.heirs[0];
  g.run("LAST.btns[0].f()"); assert.strictEqual(g.run('LAST.t'), 'Hoe moeilijk wil je het?');
  g.run("LAST.btns[2].f()");
  assert.strictEqual(g.S.legacy.gen, 2); assert.strictEqual(g.S.legacy.pts, 17);
  assert.strictEqual(g.S.diff, 'meester'); assert.strictEqual(g.S.cash, 30000 + 17000 - 5000);
  assert.strictEqual(g.S.boss.name, nieuw.name); assert.strictEqual(g.S.tree[0].name, oud); assert.strictEqual(g.S.tree[0].lvl, 14);
  assert.ok(g.S.cups.length === 1 && g.S.gallery.length === 1 && g.S.fam === 'Beitel' && g.S.heirs === null);
  assert.ok(!/undefined|NaN/.test(g.run('V.stamboom()+V.doelen()+V.overzicht()')));
  g.run('restart()');
  assert.strictEqual(g.S.tree.length, 1); assert.strictEqual(g.S.boss.name, nieuw.name); assert.strictEqual(g.S.legacy.gen, 2);
  assert.ok(g.run(`readBackup(${JSON.stringify(g.run('backupText()'))})`));
  // elk talent doet iets
  const w = (k, e) => { const h = loadGame(); h.run("S.boss.tal=''"); const a = h.run(e); h.run(`S.boss.tal='${k}'`); return [a, h.run(e)]; };
  let x = w('zaken', "stdPay('part','arduin',5,20)"); assert.ok(Math.abs(x[1] / x[0] - 1.06) < 1e-9);
  x = w('neus', "matPrice('arduin','groeve')"); assert.ok(Math.abs(x[1] / x[0] - 0.88) < 1e-9);
  x = w('techniek', "machPrice('zaag')+mupCost(S.machines[0])"); assert.ok(Math.abs(x[1] / x[0] - 0.8) < 1e-9);
  x = w('leer', '(S.xp=0,gainXP(20),S.xp)'); assert.deepStrictEqual([...x], [20, 23]);
  // oud spel in generatie 4: lege plaatsen, geen fout
  g.run("for(const k of ['diff','diffSet','fam','boss','tree','heirs','wk','cups'])delete S[k];S.legacy.gen=4;migrate();V.stamboom()");
  assert.strictEqual(g.S.tree.length, 3); assert.strictEqual(g.S.diff, 'gewoon');
});

test('weekopdracht: elke week een andere, met eerlijke bekers', () => {
  const g = loadGame();
  g.run('showModal=()=>{}');
  const soort = [];
  for (let i = 0; i < 9; i++) soort.push(g.run(`weekGoal(new Date(2026,11,21+${i * 7})).k`));
  assert.strictEqual(new Set(soort).size, 9, 'negen weken, negen uitdagingen');
  assert.strictEqual(g.run('weekKey(new Date(2026,11,27,23,59))'), g.run('weekKey(new Date(2026,11,21,0,1))'), 'zondag hoort bij maandag');
  assert.notStrictEqual(g.run('weekKey(new Date(2026,11,28))'), g.run('weekKey(new Date(2026,11,27))'));
  assert.deepStrictEqual([...g.run('[weekLeft(new Date(2026,11,21)),weekLeft(new Date(2026,11,27))]')], [7, 1]);
  const dag = (k) => `new Date(2026,11,${21 + 7 * soort.indexOf(k)})`;
  const lever = (k, n, o = '') => g.run(`for(let i=0;i<${n};i++)weekJob(Object.assign({mat:'graniet',cl:'inst',client:'k'+i,deadline:S.day},{${o}}),1,0,${dag(k)})`);
  lever('marmer', 5); assert.strictEqual(g.S.wk.n, 0, 'graniet telt niet');
  lever('marmer', 7, "mat:'marmer'"); assert.strictEqual(g.S.wk.got, 2); assert.strictEqual(g.S.cups.length, 1); assert.strictEqual(g.S.cups[0].t, 2);
  lever('stipt', 6); g.run(`weekJob({mat:'arduin',cl:'inst',client:'z',deadline:0},1,2,${dag('stipt')})`);
  assert.deepStrictEqual([g.S.wk.n, g.S.wk.b, g.S.wk.got], [0, 6, 1], 'te laat: opnieuw tellen, beker blijft');
  lever('klanten', 4); lever('klanten', 4); assert.strictEqual(g.S.wk.n, 4, 'zelfde klant telt één keer');
  g.run(`weekHand(84,${dag('zelf')});weekHand(85,${dag('zelf')})`); assert.strictEqual(g.S.wk.n, 1);
  const cash = g.S.cash; lever('part', 14, "cl:'part'"); assert.strictEqual(g.S.wk.got, 3); assert.ok(g.S.cash > cash);
  const c = g.S.cash; lever('part', 5, "cl:'part'"); assert.strictEqual(g.S.cash, c, 'goud maar één keer');
  assert.ok(!/undefined|NaN/.test(g.run('cupShelf()+weekCard()')));
});

test('geluid: werkplaats volgt het echte werk, en alles kan uit', () => {
  const g = loadGame();
  for (const s of g.run('Object.keys(OPS)')) if (s !== 'plaatsen') assert.ok(g.run(`OPSOUND['${s}']`), s + ' heeft een geluid');
  g.run("modalQ.length=0;nextModal();S.paused=false;S.day=1;S.jobs=[{steps:['zagen','frijnen'],si:0,team:[1,2]},{steps:['frijnen'],si:0,team:[3]},{steps:['polijsten'],si:0,team:[]}]");
  assert.strictEqual(g.run('JSON.stringify(workLevels())'), '{"zaag":2,"beitel":1}');
  g.run('S.day=5'); assert.strictEqual(g.run('JSON.stringify(workLevels())'), '{}', 'stil in het weekend');
  g.run('S.day=1;S.paused=true'); assert.strictEqual(g.run('JSON.stringify(workLevels())'), '{}');
  g.run("setVol('fx',250);setVol('mus','x');setVol('__proto__',5)");
  assert.strictEqual(g.run('JSON.stringify(S.vol)'), '{"fx":100,"work":40,"mus":0}');
  g.run('S.jobs=[];restart()'); assert.strictEqual(g.S.vol.fx, 100, 'instelling blijft bij een nieuw spel');
  g.run('delete S.vol;migrate();sound("coin");audioTick();act("snd",{});act("sndAll",{})');
  assert.strictEqual(g.S.sound, false);
});

test('menu: groeit mee, en verliest nooit een scherm', () => {
  const g = loadGame();
  const all = g.run('TABS.map(t=>t[0])');
  assert.deepStrictEqual([...g.run('MENU.flat()')].sort(), [...all].sort(), 'elk scherm staat één keer in het menu');
  for (const k of all) assert.ok(g.run(`!!ICO['${k}']&&!!TC['${k}']&&typeof V['${k}']==='function'`), k);
  assert.strictEqual(g.S.tabs.length, 10, 'rustige start: ' + g.S.tabs);
  assert.strictEqual(g.S.tabNew.length, 0);
  assert.ok(g.run('menuHTML()').includes('Binnenkort'));
  g.run('S.lvl=2;checkTabs()');
  assert.ok(g.S.tabs.includes('bank') && g.run("tabBadge('bank')") === 'nieuw' && !g.S.tabs.includes('groeve'));
  g.run("act('tab',{t:'bank'})"); assert.strictEqual(g.run("tabBadge('bank')"), '');
  g.run('S.lvl=15;S.stats.done=9;S.story.ch=1;checkTabs()');
  assert.strictEqual(g.S.tabs.length, all.length); assert.ok(!g.run('menuHTML()').includes('Binnenkort'));
  g.run('restart()'); assert.strictEqual(g.S.tabs.length, all.length, 'wie het spel kent, houdt alles');
  // oud spel op niveau 6
  g.run("newGame();S.lvl=6;S.stats.done=40;S.story.ch=2;delete S.tabs;delete S.tabNew;delete S.st;migrate()");
  assert.ok(g.S.tabs.includes('rivaal') && g.S.tabs.includes('stats') && !g.S.tabs.includes('projecten') && g.S.tabNew.length === 0);
});

test('statistieken: juiste cijfers per steen, werk en vakman', () => {
  const g = loadGame();
  g.run("S.st=newStats();S.prices.arduin=1;for(let i=0;i<3;i++)statJob({mat:'arduin',m2:2,tpl:'dorpel',need:[4,6]},1000);statJob({mat:'marmer',m2:1,tpl:'trap',need:[50]},700)");
  const s = g.S.st.mat.arduin, steen = g.run("2*waste()*MATS.arduin.p");
  assert.strictEqual(s.n, 3); assert.strictEqual(s.rev, 3000); assert.strictEqual(s.h, 30);
  assert.ok(Math.abs(s.net - 3 * (1000 - steen)) <= 2);
  g.run("statJob({mat:'arduin',m2:0,tpl:'dorpel',need:[1],adv:300},700);statJob({mat:'arduin',m2:0,tpl:'project',need:[1],proj:1},800)");
  assert.strictEqual(g.S.st.tpl.dorpel.rev, 4000, 'voorschot telt mee'); assert.strictEqual(g.S.st.tpl.project.rev, 1000, 'voorschot van een project ook');
  g.run("statHour(S.workers[0],80);statHour(S.workers[0],60)"); assert.strictEqual(g.S.workers[0].tq / g.S.workers[0].th, 70);
  g.run('S.weeks=[{d:7,rev:900,cost:400},{d:14,rev:100,cost:800}];S.stats.done=5');
  for (const k of ['ph', 'rev']) { g.run(`act('stSort',{k:'${k}'})`); const h = g.run('V.stats()'); assert.ok(!/undefined|NaN|Infinity/.test(h)); assert.ok(h.includes('Dorpels')); }
  assert.ok(g.run('V.stats()').includes('Verlies'));
  g.run("act('stWeek',{i:'0'})"); assert.ok(g.run('V.stats()').includes('Winst'));
  const h = loadGame(); assert.ok(!/undefined|NaN/.test(h.run('V.stats()')), 'leeg begin');
  h.run("S.lvl=5;S.rep=50;act('ofHire',{});for(let i=0;i<900;i++){modalQ.length=0;tick();S.ready.slice().forEach(r=>collect(r,true))}");
  const som = Object.values(h.S.st.mat).reduce((a, x) => a + x.n, 0); assert.strictEqual(som, h.S.stats.done); assert.ok(!/undefined|NaN/.test(h.run('V.stats()')));
});

test('mensen: dromen, verjaardag en pensioen', () => {
  const g = loadGame();
  g.run("var LAST=null;showModal=(t,h,b)=>{LAST={t,h,btns:b}};S.cash=50000;S.lvl=9;var W=S.workers[0],X=S.workers[1]");
  // elke droom kan uitkomen, en maakt trouw
  const doel = { meester: 'W.sk.zagen=5', jaar: 'W.since=S.day-366', loon: 'W.dn=60', sfeer: 'W.dn=40', leer: "dreamHit(W,'leer')", kunst: "peopleJob({by:[W.id],tpl:'resto'})", groot: 'peopleJob({by:[W.id],proj:1})' };
  assert.deepStrictEqual(Object.keys(doel).sort(), [...g.run('Object.keys(DREAMS)')].sort());
  for (const k in doel) {
    g.run(`W.sk.zagen=2;W.sk.polijsten=2;W.since=S.day;W.bd=364;X.bd=364;X.dream='';W.dreams=[];W.loyal=0;W.dream='${k}';W.dn=0;LAST=null;S.ppl.next=9999;S.ppl.d=S.day`);
    assert.ok(g.run('dreamPct(W)') < 1, k + ' nog niet');
    g.run(doel[k] + ';peopleDay()');
    assert.strictEqual(g.run('LAST&&LAST.t'), 'Een droom komt uit', k);
    assert.ok(g.run('W.loyal===1&&W.dreams.length===1&&!W.dream'));
  }
  // verjaardag in het weekend wordt maandag gevierd
  g.run("S.day=70;W.since=0;W.bd=69;W.age=40;S.ppl.d=67;LAST=null;peopleDay()");
  assert.strictEqual(g.run('LAST.t'), 'Hiep hiep hoera!'); assert.strictEqual(g.run('W.age'), 41);
  g.run('LAST=null;peopleDay()'); assert.strictEqual(g.run('W.age'), 41, 'maar één keer');
  g.run("S.staff.ploegbaas={hired:true,name:'An',lvl:1,wk:0,wage:230};S.day=69+365;S.ppl.d=S.day-1;S.ppl.next=9999;W.dream='';X.dream='';LAST=null;peopleDay()");
  assert.ok(g.run('W.age===42&&LAST===null'), 'ploegbaas regelt de taart');
  // pensioen
  g.run("S.day=W.bd+730;S.ppl.d=S.day-1;W.age=64;W.sk.kappen=5;W.sk.zagen=1;X.sk.kappen=2;peopleDay()");
  assert.strictEqual(g.run('LAST.t'), 'Een leven lang steen');
  g.run('var N=S.workers.length;LAST.btns[0].f()');
  assert.ok(g.run('S.workers.length===N-1&&S.wall.length===1&&X.sk.kappen===3'));
  assert.ok(!/undefined|NaN/.test(g.run('V.personeel()+V.overzicht()'))); assert.ok(g.run('V.personeel()').includes('Erewand'));
  g.run('restart()'); assert.strictEqual(g.S.wall.length, 1, 'erewand blijft');
});

test('mensen: elk verhaal en elke keuze werkt', () => {
  const n = loadGame().run('TALES.length');
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) for (let r = 0; r < 3; r++) {
    const g = loadGame();
    g.run("var LAST=null;showModal=(t,h,b)=>{LAST={t,h,btns:b}};S.day=100;S.cash=30000;S.workers.push(mkWorker('Zager',{zagen:3}));S.workers.forEach(w=>{w.since=0;w.age=30;w.off=0})");
    g.run(`setBond(S.workers[0],S.workers[1],${i % 2 ? 1 : -1});S.ppl.last=TALES.map(x=>x.k).filter((x,j)=>j!==${i});tell()`);
    if (!g.run('LAST')) { g.run('S.bond=[];tell()'); }
    if (!g.run('LAST')) { g.run('setBond(S.workers[0],S.workers[1],-1);tell()'); }
    assert.ok(g.run('LAST'), 'verhaal ' + i);
    assert.ok(!/undefined|NaN|null/.test(g.run('LAST.t+LAST.h+LAST.btns.map(b=>b.l).join()')), g.run('LAST.h'));
    g.run(`(b=>b&&b.f&&b.f())(LAST.btns[${k}])`);
    assert.ok(g.S.cash > 28000);
    g.run('S.day=130;for(const w of S.workers)w.off=0;peopleDay();openP="w"+S.workers[0].id;V.personeel()');
    if (g.run('TALES[' + i + "].k") === 'voorschot') assert.ok(g.S.cash > 29900, 'voorschot komt terug');
  }
});

test('mensen: vrienden vlotter, ruzie trager, en wie weg is laat niets achter', () => {
  const g = loadGame();
  g.run('var [A,B]=S.workers;setBond(A,B,1)');
  assert.ok(Math.abs(g.run('bondPace({team:[A.id]},B)') - 1.08) < 1e-9);
  g.run('setBond(B,A,-1)'); assert.strictEqual(g.S.bond.length, 1);
  assert.ok(Math.abs(g.run('bondPace({team:[A.id]},B)') - 0.88) < 1e-9);
  assert.ok(g.run('crewBond({team:[A.id,B.id]})').includes('ruzie'));
  g.run('S.workers=[A];bondDay()'); assert.strictEqual(g.S.bond.length, 0);
  // oud spel zonder gezichten
  g.run("for(const w of [...S.workers,...S.cands])for(const k of ['s','age','bd','since','dream','dn','diary','dreams'])delete w[k];for(const k of ['ppl','bond','wall'])delete S[k];S.day=50;migrate();openP='w'+S.workers[0].id");
  assert.ok(g.run('V.personeel()').includes('al een hele tijd bij jou'));
  assert.ok(!/undefined|NaN/.test(g.run('V.personeel()')));
});

test('oude save zonder de nieuwe velden blijft werken', () => {
  const g = loadGame();
  g.run("for(const k of ['story','rescue','evLast','osort','okan'])delete S[k];migrate();for(const [t] of TABS)V[t]();for(let i=0;i<200;i++){modalQ.length=0;tick()}");
  assert.ok(g.S.story);
});

console.log(`\n${passed} test(s) geslaagd`);
