// Laadt het spel zonder browser, met nep-DOM, zodat de simulatie in Node kan draaien.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ORDER = ['data', 'helpers', 'creation', 'save', 'simulation', 'actions', 'modal', 'render', 'staff', 'projects', 'minigame', 'apprentice', 'quarry', 'season', 'rival', 'events', 'family', 'weekly', 'audio', 'menu', 'stats', 'people', 'versions', 'backup', 'app', 'native', 'main'];

function fakeEl() {
  return {
    innerHTML: '', textContent: '', className: '', value: '', style: {}, dataset: {},
    classList: { toggle() {}, contains() { return false; } },
    contains() { return false; }, querySelectorAll() { return []; }, setAttribute() {},
    addEventListener() {}, appendChild() {}, remove() {}, focus() {},
    getBoundingClientRect() { return { left: 0, top: 0 }; },
    animate() { return {}; },
  };
}

function loadGame(store = {}) {
  const els = {};
  const ctx = {
    console, Math, JSON, Date, Object, Array, Set, Map, Number, String, Promise,
    TextEncoder, TextDecoder, Uint8Array, btoa, atob,
    setTimeout() {}, setInterval() {}, clearTimeout() {},
    requestAnimationFrame() {},
    addEventListener() {},
    matchMedia: () => ({ matches: true }),
    getComputedStyle: () => ({ getPropertyValue: () => '#000' }),
    innerWidth: 400, innerHeight: 800,
    localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } },
    document: {
      querySelector: (s) => (els[s] ??= fakeEl()), getElementById: () => null, addEventListener() {},
      activeElement: null, hidden: false, createElement: fakeEl,
      body: { classList: { toggle() {}, contains() { return false; } } },
    },
  };
  ctx.window = { scrollY: 0, scrollTo() {}, claude: null, devicePixelRatio: 1 };
  vm.createContext(ctx);
  for (const f of ORDER) {
    const code = fs.readFileSync(path.join(__dirname, '..', 'js', f + '.js'), 'utf8');
    vm.runInContext(code, ctx, { filename: f + '.js' });
  }
  const run = (expr) => vm.runInContext(expr, ctx);
  return { run, get S() { return run('S'); } };
}

module.exports = { loadGame };
