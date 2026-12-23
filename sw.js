/* Steenhouwerij Manager – sw.js (service worker)
 * Bewaart het hele spel in de browser, zodat het ook zonder internet werkt.
 *
 * Alle bestanden worden samen opgehaald en pas gewisseld als ze er allemaal zijn: zo speel je nooit
 * met een mengeling van een oude en een nieuwe versie. Een versienummer ophogen hoeft niet, want de inhoud wordt vergeleken.
 * Voeg je een bestand toe aan index.html, zet het dan ook hier (een test controleert dat).
 */
const FILES=['./','privacy.html','manifest.webmanifest','css/style.css',
 'js/data.js','js/helpers.js','js/creation.js','js/save.js','js/simulation.js','js/actions.js','js/modal.js','js/render.js','js/staff.js','js/projects.js','js/minigame.js','js/apprentice.js','js/quarry.js','js/season.js','js/rival.js','js/events.js','js/family.js','js/weekly.js','js/audio.js','js/menu.js','js/stats.js','js/people.js','js/versions.js','js/backup.js','js/app.js','js/native.js','js/main.js',
 'fonts/fredoka-500.woff2','fonts/fredoka-600.woff2','fonts/fredoka-700.woff2','fonts/nunito-500.woff2','fonts/nunito-700.woff2','fonts/nunito-800.woff2',
 'icons/icon-192.png','icons/icon-512.png','icons/icon-maskable.png','icons/apple-touch-icon.png'];
const PRE='steenhouwerij-',META=PRE+'meta',PTR=new URL('__versie',self.registration.scope).href;
const abs=f=>new URL(f,self.registration.scope).href;
async function current(){
 const r=await(await caches.open(META)).match(PTR);if(!r)return null;
 const n=await r.text();return await caches.has(n)?n:null;
}
const same=(a,b)=>{if(a.byteLength!==b.byteLength)return false;const x=new Uint8Array(a),y=new Uint8Array(b);for(let i=0;i<x.length;i++)if(x[i]!==y[i])return false;return true};
let busy=null;
/* Haalt alles op en wisselt in één keer. Geeft true als er iets veranderd is. */
function refresh(){return busy??=doRefresh().finally(()=>busy=null)}
async function doRefresh(){
 const cur=await current(),old=cur&&await caches.open(cur);
 /* de inhoud meteen lezen: ongelezen antwoorden houden de verbindingen bezet en dan blijft alles hangen */
 const res=await Promise.all(FILES.map(async f=>{const r=await fetch(abs(f),{cache:'no-cache'});if(!r.ok)throw new Error(f);return{body:await r.arrayBuffer(),type:r.headers.get('content-type')||'application/octet-stream'}}));
 let changed=!old;
 if(old)for(let i=0;i<FILES.length&&!changed;i++){const o=await old.match(abs(FILES[i]));changed=!o||!same(await o.arrayBuffer(),res[i].body)}
 if(!changed)return false;
 const name=PRE+Date.now(),c=await caches.open(name);
 await Promise.all(FILES.map((f,i)=>c.put(abs(f),new Response(res[i].body,{headers:{'content-type':res[i].type}}))));
 await(await caches.open(META)).put(PTR,new Response(name));
 for(const k of await caches.keys())if(k.startsWith(PRE)&&k!==META&&k!==name)await caches.delete(k);
 return true;
}
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(refresh())});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('message',e=>{if(e.data==='check')e.waitUntil(refresh().then(n=>{if(n&&e.source)e.source.postMessage('nieuw')}).catch(()=>{}))});
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url),root=new URL(self.registration.scope);
 if(e.request.method!=='GET'||u.origin!==root.origin||!u.pathname.startsWith(root.pathname))return;
 let key=u.origin+u.pathname;if(key===root.href+'index.html')key=root.href;
 if(!FILES.some(f=>abs(f)===key))return;
 e.respondWith((async()=>{const n=await current(),r=n&&await(await caches.open(n)).match(key);return r||fetch(e.request)})());
});
