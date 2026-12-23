/* Steenhouwerij Manager – family.js
 * De stamboom van je zaak (opvolgers met een talent) en de moeilijkheid.
 * Klassiek script: deelt de globale scope met de andere bestanden in js/ (zie index.html voor de volgorde).
 *
 * S.boss = {name, tal, s}   wie de zaak nu leidt (tal = talent of '', s = getal waaruit het portret getekend wordt)
 * S.tree = [{gen, name, tal, s, lvl, rev, days, diff}]   vorige generaties
 * S.heirs = drie kandidaten; ze blijven dezelfde tot je er een kiest
 */
const DIFF={
 rustig:{n:'Rustig',i:'☕︎',d:'€ 10.000 extra bij de start, klanten blijven soepel en je concurrent is mak. Een kwart minder erfgoedpunten.',cash:10000,sq:0,xp:1,leg:0.75,riv:0.5,res:1},
 gewoon:{n:'Gewoon',i:'⚒︎',d:'Zoals het spel bedoeld is.',cash:0,sq:1,xp:1,leg:1,riv:1,res:1},
 meester:{n:'Meester',i:'♛',d:'€ 5.000 minder bij de start, scherpe klanten, dubbele huurstijging, een felle concurrent en geen noodkrediet. Wel 10% meer XP en de helft meer erfgoedpunten.',cash:-5000,sq:2,xp:1.1,leg:1.5,riv:1.5,res:0}
};
const dif=()=>DIFF[Object.hasOwn(DIFF,S.diff)?S.diff:'gewoon'];
const TALENTS={
 zaken:{n:'Zakenkop',d:'Alle nieuwe opdrachten betalen 6% beter.',c:'#f59f00',i:'€'},
 vak:{n:'Gouden handen',d:'8% meer kwaliteit op al het werk.',c:'#7048e8',i:'★'},
 techniek:{n:'Knutselaar',d:'Machines en upgrades kosten 20% minder.',c:'#339af0',i:'⚙︎'},
 mensen:{n:'Mensenmens',d:'Je hele team heeft 10 punten meer moraal.',c:'#e64980',i:'♥︎'},
 neus:{n:'Fijne neus',d:'Alle steen kost 12% minder.',c:'#12b886',i:'◆'},
 leer:{n:'Snelle leerling',d:'Je krijgt 15% meer XP.',c:'#ff6b4a',i:'▲'}
};
const tal=k=>!!S.boss&&S.boss.tal===k;
const talOf=p=>p&&Object.hasOwn(TALENTS,p.tal)?TALENTS[p.tal]:null;
const newPerson=t=>({name:pick(FN),tal:t||'',s:RI(1,99999)});
const machPrice=k=>Math.round(MT[k].p*(tal('techniek')?0.8:1));

/* ---- Moeilijkheid ---- */
/* Kan enkel op de allereerste dag: daarna ligt het vast tot je volgende spel. */
function setDiff(k){
 if(!Object.hasOwn(DIFF,k)||S.day>0||S.hour>0)return;
 S.cash+=DIFF[k].cash-dif().cash;S.diff=k;S.diffSet=true;
}
function askDiff(f){
 const cur=S.diff;
 showModal('Hoe moeilijk wil je het?','<p class="mut" style="text-align:center">Dit blijft zo tot je een nieuw spel begint of de zaak doorgeeft.</p>',
  Object.entries(DIFF).map(([k,x])=>({l:`<span class="pt" style="background:#f3f0ff;color:#5f3dc4">${x.i}</span><span class="px"><b>${x.n}</b><small>${x.d}</small></span>`,p:k===cur,f:()=>f(k)})),'keuze');
}

/* ---- Opvolging ---- */
function heirs(){
 if(!Array.isArray(S.heirs)||S.heirs.length!==3){
  const t=Object.keys(TALENTS).filter(k=>k!==S.boss.tal).sort(()=>Math.random()-0.5).slice(0,3),used=new Set([S.boss.name]);
  S.heirs=t.map(k=>{let p;do p=newPerson(k);while(used.has(p.name));used.add(p.name);return p});
 }
 return S.heirs;
}
function askHeir(){
 const pts=legacyGain();if(S.lvl<10||pts<1)return;
 showModal('Wie neemt over?',`<p class="mut" style="text-align:center">Je begint opnieuw met een kleine werkplaats, met <b>${pts} erfgoedpunten</b> erbij en het talent van je opvolger.</p>`,
  heirs().map(p=>{const t=TALENTS[p.tal];return{l:`<span class="pt">${portrait(p,56)}</span><span class="px"><b>${esc(p.name)}</b> <span class="chip" style="background:${t.c};color:#fff">${t.i} ${t.n}</span><small>${t.d}</small></span>`,f:()=>askDiff(k=>handOver(p,k))}}).concat([{l:'<span class="px" style="text-align:center"><b>Nog niet</b></span>'}]),'keuze');
}
function handOver(p,diff){
 const pts=legacyGain();if(S.lvl<10||pts<1)return;
 const o=S,lg={pts:o.legacy.pts+pts,gen:o.legacy.gen+1};
 const keep={daily:o.daily,inv:o.inv,sound:o.sound,vol:o.vol,vib:o.vib,rem:o.rem,backupAt:o.backupAt,verSeen:o.verSeen,osort:o.osort,fam:o.fam,tabs:o.tabs,wall:o.wall,wk:o.wk,cups:o.cups,
  gallery:o.gallery.map(g=>({...g,gen:g.gen||o.legacy.gen})),
  tree:[...o.tree,{gen:o.legacy.gen,...o.boss,lvl:o.lvl,rev:Math.round(o.stats.rev),days:o.day,diff:o.diff}],boss:p,heirs:null};
 newGame(lg);Object.assign(S,keep);S.tut=99;S.intro=false;setDiff(diff);S.tab='overzicht';window.scrollTo(0,0);
 log(`${p.name} neemt de zaak over. Generatie ${lg.gen} begint!`,'ok');confetti();sound('lvl');
 showModal(`Generatie ${lg.gen}`,`<div style="text-align:center">${portrait(p,110)}</div><p style="text-align:center"><b>${esc(p.name)} ${esc(S.fam)}</b> neemt de zaak over.</p><p style="text-align:center">${TALENTS[p.tal].d}<br>Erfgoed: +${Math.min(50,lg.pts)}% op alle prijzen.</p>`,[{l:'Aan de slag',p:1}]);
 save();
}
/* Nieuw spel of na een faillissement: de familie en de bekers blijven, daarna kies je de moeilijkheid. */
function startOver(){restart();S.intro=false;askDiff(setDiff);render(true)}
/* Oude spellen: vorige generaties waarvan we niets meer weten, krijgen een lege plaats in de stamboom. */
function migrateFamily(){
 S.diff??='gewoon';S.diffSet??=true;S.fam??=pick(LN);S.boss??=newPerson('');S.heirs??=null;
 S.tree??=Array.from({length:Math.min(50,Math.max(0,(S.legacy.gen||1)-1))},(_,i)=>({gen:i+1,name:'',tal:'',s:i*977+5}));
}

/* ---- Portretten ---- */
/* Voornamen in het spel die we zonder baard tekenen. */
const NO_BEARD=['Lotte','Els','Lisa','Marie','Hanne','Nora','Ines','Fatima','Emma','Fien','Sofie','Lien'];
function portrait(p,size){
 const s=Math.abs(+p.s||0),at=(a,d)=>a[Math.floor(s/d)%a.length];
 const skin=at(['#ffd8a8','#f4c08e','#d99a66','#a86b3c','#ffe3c2'],1),hair=p.grey?'#adb5bd':at(['#5c3b1e','#2b2140','#c77d2e','#e8b04a','#8d8d97','#b5452c'],5),bg=(talOf(p)||{c:p.c||'#adb5bd'}).c,shirt=at(['#3b5bdb','#2b8a3e','#c92a2a','#495057','#e67700'],7);
 const style=Math.floor(s/11)%4,beard=Math.floor(s/13)%4===0&&!NO_BEARD.includes(String(p.name||'').split(' ')[0]),glas=Math.floor(s/17)%4===0,hat=Math.floor(s/19)%3===0;
 const H=['<path d="M27 46c-2-22 48-26 47 0-5-9-12-13-23-13s-19 4-24 13z"/>','<path d="M25 66c-5-44 56-46 51 0l-5 1c2-18-2-28-10-30-10 4-22 3-28 0-5 6-6 16-3 29z"/>','<path d="M27 45c0-9 5-15 10-17 3 3 4-3 8-3 3 4 5-2 9-1 3 3 6 0 9 3 6 4 10 11 10 18-6-7-13-9-23-9s-17 2-23 9z"/>','<path d="M27 48c-3-25 50-28 47 0-4-6-8-9-12-9-9 0-14-3-17-6-4 6-13 8-18 15z"/><circle cx="50" cy="20" r="8"/>'][style];
 return`<svg viewBox="0 0 100 100" width="${size}" height="${size}" style="border-radius:50%;border:3px solid #fff;box-shadow:0 2px 6px #0003;background:${bg}" aria-hidden="true"><path d="M14 104c0-22 16-30 36-30s36 8 36 30z" fill="${shirt}"/><path d="M42 66h16v12a8 6 0 01-16 0z" fill="${skin}" stroke="#0001"/><ellipse cx="50" cy="51" rx="22" ry="25" fill="${skin}"/><g fill="${hair}">${H}${beard?'<path d="M29 56c1 26 41 26 42 0-3 6-9 7-13 5-5-2-11-2-16 0-4 2-10 1-13-5z"/>':''}</g>${hat?'<path d="M22 38c2-28 54-28 56 0z" fill="#fcc419"/><path d="M18 38h64v5H18z" fill="#e67700"/>':''}<circle cx="42" cy="51" r="2.7" fill="#2b2140"/><circle cx="58" cy="51" r="2.7" fill="#2b2140"/>${glas?'<g fill="none" stroke="#2b2140" stroke-width="2"><circle cx="42" cy="51" r="7"/><circle cx="58" cy="51" r="7"/><path d="M49 51h2"/></g>':''}<path d="M43 ${beard?66:63}q7 6 14 0" fill="none" stroke="${beard?'#fff':'#a33'}" stroke-width="2.4" stroke-linecap="round"/></svg>`;
}

/* ---- Scherm ---- */
function personCard(p,gen,now){
 const t=talOf(p);
 return`<div class="tr ${now?'now':''}"><div class="tp">${p.name?portrait(p,72):'<span class="tq">?</span>'}</div><div class="tx"><small class="mut">Generatie ${num(gen)}${now?' · nu':''}</small><br><b>${p.name?`${esc(p.name)} ${esc(S.fam)}`:'Vergeten in de tijd'}</b>${t?`<br><span class="chip" style="background:${t.c};color:#fff">${t.i} ${t.n}</span>`:''}
  <div class="mut">${now?`Niveau ${S.lvl} · ${eur(S.stats.rev)} omzet · ${dif().n}`:p.lvl?`Niveau ${num(+p.lvl||1)} · ${eur(+p.rev||0)} omzet · ${num(Math.floor((+p.days||0)/365*10)/10)} jaar${Object.hasOwn(DIFF,p.diff)?` · ${DIFF[p.diff].n}`:''}`:'Van voor er een stamboom was.'}</div>${now&&t?`<div class="wl ok">${t.d}</div>`:''}</div></div>`;
}
V.stamboom=()=>{
 const pts=legacyGain();
 return`<div class="sec"><h2>Familie ${esc(S.fam)}</h2><span class="mut">Generatie ${num(S.legacy.gen)} · ${num(S.legacy.pts)} erfgoedpunten</span></div>
 <div class="card tree">${S.tree.map(p=>personCard(p,+p.gen||1)).join('')}${personCard(S.boss,S.legacy.gen,true)}</div>
 <div class="sec"><h2>De zaak doorgeven</h2></div>
 <div class="card"><p class="mut" style="margin-top:0">Kies een opvolger met een eigen talent en begin opnieuw, met een blijvend voordeel: elk erfgoedpunt geeft +1% op alle prijzen (tot 50%) en ${eur(1000)} extra startkapitaal.</p>
  ${S.legacy.pts?`<div class="ok">Nu actief: +${Math.min(50,S.legacy.pts)}% op alle prijzen.</div>`:''}<div style="margin:6px 0">Bij overdracht nu: <b>${num(pts)} punten</b> <span class="mut">(${dif().n.toLowerCase()} spel)</span></div>
  ${S.lvl>=10?`<button class="p" data-a="gen" ${pts<1?'disabled':''}>Opvolger kiezen</button>${pts<1?'<div class="wl why">Je hebt nog geen erfgoedpunt verdiend</div>':'<div class="wl mut">Je kiest zelf wanneer. Hoe langer je doorspeelt, hoe meer punten. Je galerij en bekers blijven.</div>'}`:'<button disabled>🔒 Vanaf niveau 10</button>'}
  <p class="mut" style="margin-bottom:0">1 punt per ${eur(50000)} omzet en 1 punt per niveau boven 9.</p></div>
 <div class="card" style="margin-top:12px"><label class="f">Familienaam<input id="famN" type="text" maxlength="24" autocomplete="off" value="${esc(S.fam)}"></label></div>`;
};
