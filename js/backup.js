/* Steenhouwerij Manager – backup.js
 * Reservekopie: het spel als bestand of code bewaren en terugzetten.
 * Klassiek script: deelt de globale scope met de andere bestanden in js/ (zie index.html voor de volgorde).
 */
const PREV_KEY='steenhouwerij_v1_vorige',CODE='SM1:';
function backupText(){S.backupAt=Date.now();save();return JSON.stringify({spel:'steenhouwerij',versie:1,datum:new Date().toISOString(),staat:S})}
function toCode(t){let b='';for(const c of new TextEncoder().encode(t))b+=String.fromCharCode(c);return CODE+btoa(b)}
function fromCode(t){return new TextDecoder().decode(Uint8Array.from(atob(t.slice(CODE.length).replace(/\s/g,'')),c=>c.charCodeAt(0)))}
/* Een kopie komt van buitenaf: haal tekens weg waarmee tekst HTML zou kunnen worden. */
function cleanData(v){
 if(typeof v==='string')return v.replace(/[<>]/g,'').replace(/"/g,'”').replace(/'/g,'’');
 if(Array.isArray(v))return v.map(cleanData);
 if(v&&typeof v==='object'){const o={};for(const k of Object.keys(v))if(k!=='__proto__')o[cleanData(k)]=cleanData(v[k]);return o}
 return v;
}
const kind=v=>Array.isArray(v)?'array':v===null?'null':typeof v;
/* Leest een kopie en probeert ze uit zonder het huidige spel te raken. Geeft de spelstaat terug, of null als ze niet klopt. */
function readBackup(text){
 const cur=S;
 try{
  text=String(text).trim();if(!text||text.length>8e6)return null;
  const raw=JSON.parse(text.startsWith(CODE)?fromCode(text):text);
  const d=cleanData(raw&&raw.staat?raw.staat:raw);
  if(!d||d.v!==1||!Array.isArray(d.workers))return null;
  newGame();const tpl=S;S=d;migrate();
  for(const k in tpl){
   if(tpl[k]===null)continue;
   d[k]??=tpl[k];
   if(kind(d[k])!==kind(tpl[k])||(typeof d[k]==='number'&&!Number.isFinite(d[k])))return null;
  }
  if(!TABS.some(t=>t[0]===d.tab))d.tab='overzicht';
  for(const [t] of TABS)V[t]();
  return d;
 }catch(e){return null}
 finally{S=cur}
}
function applyBackup(d){
 try{localStorage.setItem(PREV_KEY,JSON.stringify(S))}catch(e){}
 {const g=S.gid;S=d;S.cloudSkips.push(g)}S.paused=true;seenT=Date.now();save();act('tab',{t:'overzicht'});
 if(S.over)showBankrupt();else toast('Je spel is teruggezet');
}
function importText(text){
 const d=readBackup(text);
 if(!d)return showModal('Dat lukt niet','<p style="text-align:center">Dit is geen geldige reservekopie, of ze is beschadigd. Je huidige spel is niet gewijzigd.</p>',[{l:'Oké',p:1}]);
 const line=s=>`niveau ${s.lvl} · ${eur(s.cash)} · ${dateStr(s.day)}`;
 showModal('Spel terugzetten?',`<p><b>Reservekopie:</b><br>${line(d)}</p><p><b>Je huidige spel:</b><br>${line(S)}</p><p class="mut">De kopie vervangt je huidige spel. Je kunt dat daarna nog één keer ongedaan maken.</p>`,[{l:'Terugzetten',p:1,f:()=>applyBackup(d)},{l:'Annuleren'}]);
}
const prevGame=()=>{try{return localStorage.getItem(PREV_KEY)}catch(e){return null}};
function downloadBackup(){
 const d=new Date(),p=n=>String(n).padStart(2,'0');
 const url=URL.createObjectURL(new Blob([backupText()],{type:'application/json'})),a=document.createElement('a');
 a.href=url;a.download=`steenhouwerij-niveau${S.lvl}-${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}.json`;
 document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
 toast('Je reservekopie wordt gedownload');
}
function copyBackup(){
 const code=toCode(backupText());
 const manual=()=>{const t=$('#bkCode');if(t){t.value=code;t.focus();t.select()}toast('Kopiëren lukte niet vanzelf: kopieer de code uit het tekstvak')};
 try{navigator.clipboard.writeText(code).then(()=>toast('Code gekopieerd. Plak ze in een notitie of mail aan jezelf.'),manual)}catch(e){manual()}
}
function backupAge(){
 if(!S.backupAt)return'<b class="warn">Je hebt nog geen reservekopie gemaakt.</b>';
 const n=Math.floor((Date.now()-S.backupAt)/864e5);return`Laatste reservekopie: <b>${n<=0?'vandaag':n===1?'gisteren':n+' dagen geleden'}</b>`;
}
V.reserve=()=>`<div class="sec"><h2>${isNative()?'Spel overzetten':'Reservekopie'}</h2></div>
 ${isNative()?`<div class="card"><h3>Je spel wordt vanzelf bewaard</h3><p class="mut">Op dit toestel, en in je iCloud als die aanstaat. Een kopie maken hoeft dus niet. Wil je je spel naar een ander toestel of naar de browser brengen, gebruik dan deze code.</p><button class="p" data-a="bkCopy">Code kopiëren</button></div>`:`<div class="card"><h3>Kopie maken</h3><p class="mut">Je spel zit enkel in deze browser. Wis je de browsergegevens of neem je een andere gsm, dan ben je het kwijt. Met een kopie zet je het zo weer terug.</p><p>${backupAge()}</p>
 <div class="row"><button class="p" data-a="bkSave">Bestand bewaren</button><button data-a="bkCopy">Code kopiëren</button></div></div>`}
 <div class="card" style="margin-top:12px"><h3>Kopie terugzetten</h3><p class="mut">Kies je bestand, of plak je code hieronder. Je ziet eerst wat erin zit voor er iets verandert.</p>
 <button class="p" data-a="bkPick">Bestand kiezen</button>
 <label class="f" style="margin-top:12px">Of plak je code<textarea id="bkCode" rows="3" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="SM1:…"></textarea></label><button style="margin-top:8px" data-a="bkPaste">Code gebruiken</button></div>
 ${prevGame()?'<div class="card" style="margin-top:12px"><h3>Ongedaan maken</h3><p class="mut">Zet het spel terug dat je had voor je laatste kopie terugzette.</p><button data-a="bkUndo">Vorig spel terugzetten</button></div>':''}`;
