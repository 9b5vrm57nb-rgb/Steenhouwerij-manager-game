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
  const g = loadGame();
  const r = playBot(g, 300);
  assert.ok(r.offers > 50, 'genoeg aanvragen gezien: ' + r.offers);
  assert.strictEqual(r.infeasible, 0, 'aanvragen die je niet kunt maken');
  assert.ok(g.S.stats.done > 20, 'opdrachten afgewerkt: ' + g.S.stats.done);
  assert.ok(g.S.lvl >= 5, 'niveau na 300 dagen: ' + g.S.lvl);
});

test('XP-curve: snel tot niveau 10, daarna trager en zonder maximum', () => {
  const g = loadGame();
  const need = (l) => g.run(`xpNeed(${l})`);
  for (let l = 1; l < 60; l++) assert.ok(need(l + 1) > need(l), 'stijgend bij ' + l);
  assert.ok(need(11) / need(10) > need(9) / need(8), 'groeit sneller na niveau 10');
  assert.ok(Number.isFinite(need(100)), 'geen maximumniveau');
});

test('groeve pas vanaf niveau 15', () => {
  const g = loadGame();
  assert.strictEqual(g.run('QLVL'), 15);
  g.run("S.cash=500000;act('qBuy',{})");
  assert.strictEqual(g.S.quarry.owned, false, 'niet kopen op niveau 1');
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

console.log(`\n${passed} test(s) geslaagd`);
