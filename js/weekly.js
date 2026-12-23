/* Steenhouwerij Manager – weekly.js
 * De weekopdracht: elke echte week één uitdaging, met een bronzen, zilveren of gouden beker.
 * Klassiek script: deelt de globale scope met de andere bestanden in js/ (zie index.html voor de volgorde).
 *
 * S.wk = {w: maandag van de week, n: stand nu, b: beste stand, set: al getelde klanten, got: behaalde beker 0–3}
 * S.cups = [{w, k, t}]   bekerkast (t = 1 brons, 2 zilver, 3 goud)
 */
const WEEKS=[
 {k:'marmer',n:'Marmerweek',d:'Lever opdrachten in marmer.',g:[3,7,12]},
 {k:'stipt',n:'Stipt op tijd',d:'Lever opdrachten na elkaar op tijd. Eén keer te laat, en je telt opnieuw vanaf nul.',g:[5,10,18]},
 {k:'zelf',n:'Eigen handen',d:'Haal een score van 85 of meer bij zelf frijnen, graveren of polijsten.',g:[3,6,10]},
 {k:'part',n:'Bij de mensen thuis',d:'Lever opdrachten voor particulieren.',g:[4,8,14]},
 {k:'sterren',n:'Drie sterren',d:'Lever opdrachten met drie sterren.',g:[3,8,14]},
 {k:'arduin',n:'Week van de arduin',d:'Lever opdrachten in arduin.',g:[4,9,15]},
 {k:'snel',n:'Vroege vogel',d:'Lever opdrachten minstens vijf dagen voor de deadline.',g:[4,9,15]},
 {k:'klanten',n:'Nieuwe gezichten',d:'Lever aan zoveel mogelijk verschillende klanten.',g:[4,8,13]},
 {k:'aann',n:'Op de werf',d:'Lever opdrachten voor aannemers.',g:[3,7,12]}
];
const CUPS=[null,{n:'Brons',c:'#cd7f32',l:'#e8b07a'},{n:'Zilver',c:'#8e9aa6',l:'#dfe6ec'},{n:'Goud',c:'#f59f00',l:'#ffe066'}];
/* Maandag van deze week, als datum. Zo krijgt iedereen in dezelfde week dezelfde uitdaging. */
function monday(d){const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()-(x.getDay()+6)%7);return x}
const weekKey=d=>ymd(monday(d));
const weekNo=d=>{const m=monday(d);return Math.round(Date.UTC(m.getFullYear(),m.getMonth(),m.getDate())/6048e5)};
const weekGoal=d=>WEEKS[weekNo(d)*4%WEEKS.length];
const weekLeft=d=>7-(d.getDay()+6)%7;
/* De stand van deze week; begint vanzelf opnieuw op maandag. */
function wk(now){
 const w=weekKey(now||new Date());
 if(!S.wk||S.wk.w!==w||!Array.isArray(S.wk.set))S.wk={w,n:0,b:0,set:[],got:0};
 return S.wk;
}
function weekAdd(n,now){
 const s=wk(now),g=weekGoal(now||new Date());s.n=n;s.b=Math.max(s.b,n);
 while(s.got<3&&s.b>=g.g[s.got])giveCup(s,g,++s.got);
}
function weekJob(j,st,late,now){
 const s=wk(now),k=weekGoal(now||new Date()).k;
 if(k==='stipt')return weekAdd(late?0:s.n+1,now);
 if(k==='klanten'){if(!s.set.includes(j.client)){s.set.push(j.client);weekAdd(s.set.length,now)}return}
 if(k==='marmer'||k==='arduin'?j.mat===k:k==='sterren'?st===3:k==='snel'?j.deadline-S.day>=5:k===j.cl)weekAdd(s.n+1,now);
}
function weekHand(score,now){if(weekGoal(now||new Date()).k==='zelf'&&score>=85)weekAdd(wk(now).n+1,now)}
function giveCup(s,g,t){
 const old=S.cups.find(c=>c.w===s.w);if(old)old.t=t;else S.cups.unshift({w:s.w,k:g.k,t});
 const cash=dc([0,1500,3000,6000][t]),xp=[0,30,60,120][t],it=t!==2?randItem():'';
 earn(cash,`Weekopdracht: ${CUPS[t].n.toLowerCase()}`);if(it)addItem(it);cnt('beker');if(t===3)cnt('goud');
 log(`Weekopdracht “${g.n}”: ${CUPS[t].n.toLowerCase()} behaald!`,'ok');
 confetti();sound('lvl');showModal(`${CUPS[t].n}!`,`<div style="text-align:center">${cup(t,110)}</div><p style="text-align:center"><b>${g.n}</b></p><p style="text-align:center">Je krijgt ${eur(cash)}, ${xp} XP${it?` en de bonus <b>${ITEMS[it].n}</b>`:''}.</p><p class="mut" style="text-align:center">${t<3?`Nog ${g.g[t]-s.b} voor ${CUPS[t+1].n.toLowerCase()}.`:'Hoger kan niet. De beker staat in je bekerkast.'}</p>`,[{l:'Joepie!',p:1}]);
 gainXP(xp);
}
function cup(t,size){
 const c=CUPS[t]||{c:'#ced4da',l:'#f1f3f5'};
 return`<svg viewBox="0 0 60 64" width="${size}" height="${Math.round(size*64/60)}" aria-hidden="true"><path d="M14 12H4c0 14 5 20 13 21M46 12h10c0 14-5 20-13 21" fill="none" stroke="${c.c}" stroke-width="4.5" stroke-linecap="round"/><path d="M12 6h36c0 20-3 34-18 36C15 40 12 26 12 6z" fill="${c.c}"/><path d="M18 9h7c0 14 1 22 4 28-8-4-11-13-11-28z" fill="${c.l}"/><rect x="27" y="41" width="6" height="9" fill="${c.c}"/><path d="M18 50h24l3 9H15z" fill="#5c3b1e"/><rect x="21" y="53" width="18" height="3" rx="1.5" fill="${c.l}"/></svg>`;
}
function weekCard(full){
 const now=new Date(),s=wk(now),g=weekGoal(now),next=g.g[Math.min(s.got,2)],left=weekLeft(now);
 return`<div class="card wkc" style="margin-top:12px"><div class="row sp"><h3 style="margin:0">Weekopdracht: ${g.n}</h3><span class="mut">nog ${left} ${left===1?'dag':'dagen'}</span></div>
  <p class="mut" style="margin:4px 0">${g.d}</p>
  <div class="row" style="flex-wrap:nowrap;gap:10px"><div style="flex:1">${pbar(s.n/next*100,s.got===3?'g':'p')}<b>${s.got===3?num(s.b):`${s.n} / ${next}`}</b> <span class="mut">${s.got===3?'· goud behaald!':`· voor ${CUPS[s.got+1].n.toLowerCase()}`}</span></div><div class="cu">${[1,2,3].map(t=>`<span style="opacity:${s.got>=t?1:0.28}" title="${CUPS[t].n}: ${g.g[t-1]}">${cup(t,full?34:26)}</span>`).join('')}</div></div></div>`;
}
function cupShelf(){
 const l=S.cups.filter(c=>CUPS[c.t]),n=t=>l.filter(c=>c.t===t).length;
 return`<div class="sec"><h2>Bekerkast</h2><span class="mut">${n(3)} goud · ${n(2)} zilver · ${n(1)} brons</span></div>
 <div class="card">${l.length?`<div class="shelf">${l.slice(0,60).map(c=>{const g=WEEKS.find(x=>x.k===c.k),[y,m,d]=String(c.w).split('-').map(Number);return`<div>${cup(c.t,44)}<small>${g?g.n:''}</small><small class="mut">${num(d||1)} ${(MONTHS[(m||1)-1]||'').slice(0,3)}</small></div>`}).join('')}</div>`:'<p class="mut" style="margin:0">Nog leeg. Haal je eerste beker met de weekopdracht van deze week.</p>'}</div>`;
}
