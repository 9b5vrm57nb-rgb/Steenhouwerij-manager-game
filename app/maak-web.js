/* Zet de bestanden van het spel klaar in www/ voor de app. De lijst komt uit sw.js, zodat er maar één lijst is. */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = path.join(__dirname, 'www');
const files = eval(fs.readFileSync(path.join(root, 'sw.js'), 'utf8').match(/const FILES=(\[[\s\S]*?\]);/)[1])
  .map((f) => (f === './' ? 'index.html' : f)).filter((f) => f !== 'manifest.webmanifest');
fs.rmSync(out, { recursive: true, force: true });
for (const f of files) {
  fs.mkdirSync(path.dirname(path.join(out, f)), { recursive: true });
  fs.copyFileSync(path.join(root, f), path.join(out, f));
}
fs.copyFileSync(path.join(path.dirname(require.resolve('@capacitor/core/package.json')), 'dist', 'capacitor.js'), path.join(out, 'capacitor.js'));
const idx = path.join(out, 'index.html'), first = '<script src="js/data.js"></script>';
let html = fs.readFileSync(idx, 'utf8');
if (!html.includes(first)) throw new Error('index.html is veranderd: eerste script niet gevonden');
html = html.replace(first, '<script src="capacitor.js"></script>\n' + first).replace(/<link rel="manifest"[^>]*>\n/, '');
fs.writeFileSync(idx, html);
console.log(files.length + ' bestanden klaar in www/');
