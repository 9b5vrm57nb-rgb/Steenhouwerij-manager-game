/* Steenhouwerij Manager – native.js
 * Enkel voor de echte app (map app/): bewaren op het toestel en in de cloud, trillen, meldingen en de terugknop van Android.
 * In de browser doet dit bestand niets.
 * Klassiek script: deelt de globale scope met de andere bestanden in js/ (zie index.html voor de volgorde).
 */
const CAP=globalThis.Capacitor;
const isNative=()=>!!(CAP&&CAP.isNativePlatform&&CAP.isNativePlatform());
const isAndroid=()=>isNative()&&CAP.getPlatform()==='android';
/* iPhone: iCloud. Android: de gewone reservekopie van het toestel, die vanzelf gaat. */
const cloudTxt=()=>isAndroid()?'in de reservekopie van je Google-account als die aanstaat':'in je iCloud als die aanstaat';
const PLUGS={};
const plug=n=>PLUGS[n]??=CAP.registerPlugin(n);
/* Roept een plugin aan; als dat niet lukt, speelt het spel gewoon verder. */
const nat=(n,m,o)=>{try{return Promise.resolve(plug(n)[m](o||{})).catch(()=>null)}catch(e){return Promise.resolve(null)}};

/* ---- Bewaren op het toestel en in iCloud ---- */
const CLOUD_EVERY=60000;
let cloudLast=null,cloudT=0,hideT=0,cloudAsk=false;
const parseSave=t=>{try{const d=JSON.parse(t);return isSave(d)?d:null}catch(e){return null}};
/* Een spel waarin nog niets gebeurd is, mag nooit voorgaan op een echt spel. */
const isFresh=d=>!d||((d.stats&&d.stats.done||0)===0&&(d.day||0)<5&&(d.lvl||1)<2&&((d.legacy&&d.legacy.pts)||0)===0);
/* Wat doen we met het spel uit iCloud? 'niets', 'neem' of 'vraag'. t = laatste moment waarop hier gespeeld werd. */
function cloudChoice(mine,cloud,t){
 if(!isSave(cloud)||isFresh(cloud))return'niets';
 if(!mine)return'neem';
 if(cloud.gid&&cloud.gid===mine.gid)return(cloud.lastSeen||0)>(t??mine.lastSeen??0)+5000?'neem':'niets';
 if((mine.cloudSkips||[]).includes(cloud.gid))return'niets';
 return isFresh(mine)?'neem':'vraag';
}
/* Enkel overschrijven als het hetzelfde spel is, of als de speler dat andere spel bewust heeft losgelaten. */
const cloudMayWrite=(mine,cloud)=>!isSave(cloud)||isFresh(cloud)||cloud.gid===mine.gid||(mine.cloudSkips||[]).includes(cloud.gid);
function saveNative(text){
 if(!isNative()||!S)return;
 const now=Date.now(),cloud=!isFresh(S)&&cloudMayWrite(S,cloudLast)&&(document.hidden||now-cloudT>=CLOUD_EVERY);
 if(cloud){cloudT=now;cloudLast=parseSave(text)}
 nat('CloudSave','save',{text,cloud});
}
function loadNative(){
 if(!isNative())return Promise.resolve({});
 return Promise.race([nat('CloudSave','load'),new Promise(ok=>setTimeout(()=>ok(null),2500))]).then(r=>({local:parseSave(r&&r.local),cloud:parseSave(r&&r.cloud)}));
}
/* Het spel uit iCloud overnemen terwijl het al loopt. */
function switchTo(cloud){
 const d=readBackup(JSON.stringify(cloud));if(!d)return;
 const last=d.lastSeen;modalQ.length=0;nextModal();S=d;S.paused=true;seenT=Date.now();
 render(true);if(S.over)showBankrupt();else{offlineCheck(last);if(dailyReady())showDaily()}
 save();toast('Je spel uit iCloud is geladen');
}
function askCloud(cloud){
 if(cloudAsk)return;cloudAsk=true;
 const line=s=>`niveau ${num(+s.lvl||1)} · ${eur(+s.cash||0)} · ${dateStr(Math.max(0,Math.floor(+s.day||0)))}`;
 showModal('Welk spel wil je spelen?',`<p>In je iCloud staat een ander spel dan op dit toestel.</p><p><b>In iCloud:</b><br>${line(cloud)}</p><p><b>Op dit toestel:</b><br>${line(S)}</p><p class="mut">Het spel dat je niet kiest, wordt vervangen.</p>`,[
  {l:'Spel uit iCloud',p:1,f:()=>{cloudAsk=false;const g=S.gid;setTimeout(()=>{switchTo(cloud);S.cloudSkips.push(g)},0)}},
  {l:'Spel op dit toestel',f:()=>{cloudAsk=false;S.cloudSkips.push(cloud.gid);cloudT=0;save()}}]);
}
function considerCloud(cloud,t){
 if(!isSave(cloud))return;
 cloudLast=cloud;
 if(mini)return;/* niet midden in een minispel */
 const c=cloudChoice(S,cloud,t);if(c==='neem')switchTo(cloud);else if(c==='vraag')askCloud(cloud);
}

/* ---- Trillen ---- */
function buzzNative(p){
 if(Array.isArray(p))return p.length>3?nat('Haptics','notification',{type:'SUCCESS'}):nat('Haptics','impact',{style:'HEAVY'});
 nat('Haptics','impact',{style:p>=20?'MEDIUM':'LIGHT'});
}

/* ---- Herinnering aan de dagbeloning (enkel als de speler dat aanzet) ---- */
function remindTimes(now,claimed){
 const at=n=>{const d=new Date(now);d.setDate(d.getDate()+n);d.setHours(18,0,0,0);return d};
 const first=!claimed&&at(0)-now>3600e3?0:1;return[at(first),at(first+3)];
}
function planReminder(){
 if(!isNative()||!S||!S.rem)return;
 const [a,b]=remindTimes(new Date(),!dailyReady());
 nat('LocalNotifications','schedule',{notifications:[
  {id:1,title:'Je dagbeloning ligt klaar',body:'Haal ze op en kijk hoe je steenhouwerij het doet.',schedule:{at:a},isExactNotification:false},
  {id:2,title:'Je team mist je',body:'Er wachten nieuwe aanvragen en een dagbeloning.',schedule:{at:b},isExactNotification:false}]});
}
const dropReminder=()=>isNative()&&nat('LocalNotifications','cancel',{notifications:[{id:1},{id:2}]});
function toggleReminder(){
 if(S.rem){S.rem=false;dropReminder();toast('Meldingen uit');render(true);return}
 nat('LocalNotifications','requestPermissions').then(r=>{
  if(r&&r.display==='granted'){S.rem=true;toast('Je krijgt een seintje als je dagbeloning klaarligt')}
  else toast('Sta eerst meldingen toe in de instellingen van je toestel');
  render(true);save();
 });
}

/* ---- Aansluiten ---- */
if(isNative()){
 document.addEventListener('visibilitychange',()=>{
  if(!S)return;
  if(document.hidden){hideT=S.lastSeen;planReminder();return}
  dropReminder();loadNative().then(n=>considerCloud(n.cloud,hideT));
 });
 /* iCloud levert soms pas na het opstarten, bv. op een nieuw toestel */
 try{plug('CloudSave').addListener('cloudChanged',r=>{const d=parseSave(r&&r.cloud);if(S&&d)considerCloud(d)})}catch(e){}
}
/* Terugknop van Android: eerst sluiten wat openstaat, dan naar het Overzicht, en pas dan de app naar de achtergrond. */
function goBack(){
 if(document.body.classList.contains('menu'))return menu(false);
 if(modalOpen)return mini?stopHand():undefined;/* een venster vraagt een keuze */
 if(S&&S.tab!=='overzicht')return act('tab',{t:'overzicht'});
 save();nat('App','minimizeApp');
}
if(isAndroid()){
 try{plug('App').addListener('backButton',goBack)}catch(e){}
 /* paarse kop: lichte tekens bovenaan; witte knoppenbalk: donkere tekens onderaan */
 nat('SystemBars','setStyle',{style:'DARK',bar:'StatusBar'});nat('SystemBars','setStyle',{style:'LIGHT',bar:'NavigationBar'});
}
/* Controle bij het testen in de simulator (alleen in een testversie). */
async function nativeSelfTest(){
 if(!isNative()||!CAP.DEBUG)return;
 const t=JSON.stringify(S);await nat('CloudSave','save',{text:t,cloud:false});
 const r=await nat('CloudSave','load'),h=await nat('Haptics','impact',{style:'LIGHT'}),p=await nat('LocalNotifications','checkPermissions');
 console.log('ZELFTEST '+JSON.stringify({versie:VERSION,toestel:CAP.getPlatform(),onder:getComputedStyle($('#bbar')).paddingBottom,gid:S.gid,dag:S.day,kas:S.cash,bewaard:!!r&&r.local===t,trillen:h!==null,meldingen:p&&p.display,breedte:innerWidth,hoogte:innerHeight,kop:Math.round($('header').getBoundingClientRect().height),lettertype:document.fonts.check('600 16px Fredoka'),app:$('#appBtn').hidden}));
}
