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

console.log(`\n${passed} test(s) geslaagd`);
