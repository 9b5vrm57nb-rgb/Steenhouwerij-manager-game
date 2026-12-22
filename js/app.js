/* Steenhouwerij Manager – app.js
 * Het spel als app: op het startscherm zetten, zonder internet spelen en nieuwe versies melden.
 * Klassiek script: deelt de globale scope met de andere bestanden in js/ (zie index.html voor de volgorde).
 */
const NAV=globalThis.navigator||{};
const isWrapped=!!globalThis.Capacitor;/* de echte app heeft alles al aan boord */
let installEv=null,swCheck=0;
const inApp=()=>matchMedia('(display-mode: standalone)').matches||NAV.standalone===true;
const isIOS=()=>/iPhone|iPad|iPod/.test(NAV.userAgent||'')||(NAV.platform==='MacIntel'&&NAV.maxTouchPoints>1);
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEv=e});
addEventListener('appinstalled',()=>{installEv=null;toast('Het spel staat nu op je startscherm')});
function showInstall(){
 if(inApp())return showModal('Al een app','<p style="text-align:center">Je speelt al in de app. Ook zonder internet werkt alles.</p>',[{l:'Prima',p:1}]);
 if(installEv)return showModal('Op je startscherm',`<p style="text-align:center">Zet het spel als app op je startscherm: een eigen icoon, geen browserbalk, en je kunt ook zonder internet spelen. Je spel loopt gewoon verder.</p>`,[{l:'Installeren',p:1,f:()=>{const e=installEv;installEv=null;e.prompt()}},{l:'Later'}]);
 if(isIOS())return showModal('Op je startscherm',`<p><b>1.</b> Kopieer eerst je spel met de knop hieronder. Op een iPhone begint de app met een leeg spel.</p><p><b>2.</b> Open deze pagina in Safari, tik op <b>Deel</b> (vierkantje met pijl) en kies <b>Zet op beginscherm</b>.</p><p><b>3.</b> Open de app, ga naar Meer → Reservekopie en plak je code.</p>`,[{l:'Mijn spel kopiëren',p:1,f:copyBackup},{l:'Sluiten'}]);
 showModal('Op je startscherm','<p style="text-align:center">Open het menu van je browser (⋮) en kies <b>App installeren</b> of <b>Toevoegen aan startscherm</b>. Je spel loopt gewoon verder.</p>',[{l:'Begrepen',p:1}]);
}
/* Er is een nieuwe versie klaargezet: vernieuwen mag, maar moet niet meteen. */
function showUpdate(){const el=$('#upd');el.innerHTML='<button class="y" data-a="reload">Nieuwe versie klaar · Vernieuwen</button>'}
function checkUpdate(){
 if(!NAV.serviceWorker||Date.now()-swCheck<10*60000)return;swCheck=Date.now();
 NAV.serviceWorker.ready.then(r=>r.active&&r.active.postMessage('check')).catch(()=>{});
}
(function(){
 const l=globalThis.location;
 /* Niet tijdens het ontwikkelen op localhost, tenzij je ?app in het adres zet. */
 if(isWrapped||!l||!NAV.serviceWorker||!(l.protocol==='https:'&&!/^(localhost|127\.)/.test(l.hostname)||l.search==='?app'))return;
 NAV.serviceWorker.addEventListener('message',e=>{if(e.data==='nieuw')showUpdate()});
 addEventListener('load',()=>NAV.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(checkUpdate).catch(()=>{}));
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkUpdate()});
})();
