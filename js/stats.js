/* Steenhouwerij Manager – stats.js
 * Statistieken: wat brengt je het meeste op, per steen, soort werk, klant en vakman?
 * Klassiek script: deelt de globale scope met de andere bestanden in js/ (zie index.html voor de volgorde).
 *
 * S.st = {since: dag waarop het tellen begon, mat: {steen: {n, rev, net, h}}, tpl: {soort: {...}}}
 *   n = aantal, rev = ontvangen, net = ontvangen min de steen, h = werkuren volgens de planning
 * Werknemer: th = gewerkte uren, tq = som van kwaliteit × uren.
 */
const newStats=d=>({since:d||0,mat:{},tpl:{}});
const ST_MIN=3;/* zo vaak moet iets voorkomen voor we het "het beste" noemen */
const tplLabel=k=>{const t=TPL.find(x=>x.id===k);return t?t.n:k==='project'?'Grote projecten':'Ander werk'};
/* Aangeroepen bij het afwerken van een opdracht. */
function statJob(j,pay){
 const gross=Math.round((pay+(j.adv||0))/(j.proj?1-ADV:1)),stone=j.m2*waste()*MATS[j.mat].p*S.prices[j.mat],h=(j.need||[]).reduce((a,b)=>a+(+b||0),0);
 for(const [g,k] of [['mat',j.mat],['tpl',j.tpl||'']]){const s=S.st[g][k]??={n:0,rev:0,net:0,h:0};s.n++;s.rev+=gross;s.net+=Math.round(gross-stone);s.h=r1(s.h+h)}
}
function statHour(w,q){w.th=(w.th||0)+1;w.tq=Math.round((w.tq||0)+q)}
const perHour=s=>s.h>0?s.net/s.h:0;
/* Rijen voor een lijst, beste bovenaan. */
const statRows=(o,name,sort)=>Object.entries(o).map(([k,s])=>({k,name:name(k),n:+s.n||0,rev:+s.rev||0,ph:perHour(s)})).filter(r=>r.n>0).sort((a,b)=>b[sort]-a[sort]);
const bestOf=l=>l.find(r=>r.n>=ST_MIN);

let stSort='ph',stWeek=-1;
/* Liggende staven: één kleur, want de lengte zegt het. Waarde en naam staan er altijd bij. */
function hbars(rows,val,txt,sub){
 const mx=Math.max(1,...rows.map(val));
 return`<div class="hb">${rows.map(r=>`<div><div class="row sp"><b>${r.sw?`<span class="sw" style="background:${r.sw}"></span>`:''}${r.name}</b><b>${txt(r)}</b></div><div class="ht"><i style="width:${clamp(val(r)/mx*100,1,100).toFixed(1)}%"></i></div><small class="mut">${sub(r)}</small></div>`).join('')}</div>`;
}
/* Resultaat per week: boven de lijn winst, eronder verlies. Tik op een week voor het bedrag. */
function weekChart(){
 const ws=S.weeks.slice(-12);if(ws.length<2)return'<p class="mut" style="margin:0">Na twee weken zie je hier hoe je zaak evolueert.</p>';
 const v=ws.map(w=>Math.round(w.rev-w.cost)),hi=Math.max(0,...v),lo=Math.min(0,...v),W=340,H=130,sp=hi-lo||1,y=x=>8+(hi-x)/sp*(H-16),bw=W/ws.length,cur=stWeek>=0&&stWeek<ws.length?stWeek:ws.length-1,x=ws[cur];
 return`<svg viewBox="0 0 ${W} ${H}" class="wc" role="img" aria-label="Resultaat van de laatste ${ws.length} weken">${v.map((n,i)=>{const a=y(Math.max(0,n)),h=Math.max(2,Math.abs(y(n)-y(0))),b=Math.min(24,bw-4),l=i*bw+(bw-b)/2,r=Math.min(4,h);
  const d=n>=0?`M${l} ${y(0)}V${a+r}q0-${r} ${r}-${r}h${b-2*r}q${r} 0 ${r} ${r}V${y(0)}z`:`M${l} ${y(0)}v${h-r}q0 ${r} ${r} ${r}h${b-2*r}q${r} 0 ${r}-${r}v-${h-r}z`;
  return`<g data-a="stWeek" data-i="${i}" style="cursor:pointer"><title>Week tot ${dateStr(ws[i].d-1,1)}: ${eur(n)}</title><rect x="${i*bw}" width="${bw}" height="${H}" fill="${i===cur?'#f3f0ff':'transparent'}" rx="6"/><path d="${d}" fill="${n>=0?'#3b5bdb':'#d9480f'}"/></g>`}).join('')}<path d="M0 ${y(0)}H${W}" stroke="#8d8499" stroke-width="1"/></svg>
 <div class="row sp"><span class="mut">Week tot ${dateStr(x.d-1,1)}</span><b class="${v[cur]>=0?'':'bad'}">${v[cur]>=0?'▲ Winst':'▼ Verlies'} ${eur(Math.abs(v[cur]))}</b></div><div class="mut">Omzet ${eur(x.rev)} · kosten ${eur(x.cost)}</div>`;
}
/* Eén nuttige raad op basis van de cijfers, of niets als er te weinig gegevens zijn. */
function statTip(mats,tpls){
 const m=mats.filter(r=>r.n>=ST_MIN).sort((a,b)=>b.ph-a.ph),t=tpls.filter(r=>r.n>=ST_MIN).sort((a,b)=>b.ph-a.ph);
 if(t.length>1&&t[0].ph>t[t.length-1].ph*1.25)return`<b>${t[0].name}</b> brengt je per werkuur het meeste op, <b>${t[t.length-1].name.toLowerCase()}</b> het minste. Neem die laatste dus aan een hogere prijs aan.`;
 if(m.length>1&&m[0].ph>m[m.length-1].ph*1.15)return`Werk in <b>${m[0].name.toLowerCase()}</b> brengt je per werkuur het meeste op.`;
 return'';
}
V.stats=()=>{
 const mats=statRows(S.st.mat,k=>MATS[k]?MATS[k].s:'?',stSort).map(r=>({...r,sw:MATS[r.k]&&MATS[r.k].c})),tpls=statRows(S.st.tpl,tplLabel,stSort);
 const cl=Object.entries(S.clients).filter(([,c])=>c.jobs>0).map(([n,c])=>({name:esc(n),n:+c.jobs,rev:+c.rev||0})).sort((a,b)=>b.rev-a.rev);
 const wk=S.workers.filter(w=>w.th>0).map(w=>({name:esc(w.name),role:esc(w.role),h:+w.th,q:(+w.tq||0)/w.th})).sort((a,b)=>b.q-a.q);
 const total=S.stats.done,early=total<ST_MIN?'<div class="card" style="margin-bottom:12px">Werk nog wat opdrachten af. Dan zie je hier waar je het meeste aan verdient.</div>':'';
 const tile=(l,r,s)=>`<div class="stt"><small>${l}</small><b>${r?r.name:'–'}</b><small>${r?s(r):'nog te weinig gegevens'}</small></div>`;
 const byPh=l=>[...l].sort((a,b)=>b.ph-a.ph),tip=statTip(mats,tpls);
 const val=r=>Math.max(0,r[stSort]),txt=r=>stSort==='ph'?`${eur(r.ph)}/uur`:eur(r.rev),sub=r=>`${r.n} ${r.n===1?'opdracht':'opdrachten'} · ${stSort==='ph'?`${eur(r.rev)} omzet`:`${eur(r.ph)} per werkuur`}`;
 const none='<p class="mut" style="margin:0">Nog geen gegevens.</p>';
 return`<div class="sec"><h2>Statistieken</h2><span class="mut">${S.st.since>0?`Geteld sinds ${dateStr(S.st.since,1)}, jaar ${dateOf(S.st.since).y}`:'Sinds de start'}</span></div>
 ${early}<div class="stg">${tile('Beste steen',bestOf(byPh(mats)),r=>`${eur(r.ph)} per werkuur`)}${tile('Beste werk',bestOf(byPh(tpls)),r=>`${eur(r.ph)} per werkuur`)}${tile('Beste klant',cl[0],r=>`${eur(r.rev)} omzet`)}${tile('Beste vakman',wk.find(w=>w.h>=20),r=>`${Math.round(r.q)}% kwaliteit`)}</div>
 ${tip?`<div class="card tipc"><b>Tip</b><br>${tip}</div>`:''}
 <div class="card" style="margin-top:12px"><h3>Resultaat per week</h3>${weekChart()}</div>
 <div class="sec"><h2>Wat brengt op?</h2><div class="seg" role="group" aria-label="Meten in">${[['ph','Per werkuur'],['rev','Omzet']].map(([k,l])=>`<button data-a="stSort" data-k="${k}" class="${stSort===k?'on':''}" aria-pressed="${stSort===k}">${l}</button>`).join('')}</div></div>
 <p class="mut" style="margin:0 0 8px">Per werkuur telt de steen al mee als kost, lonen nog niet.</p>
 <div class="grid"><div class="card"><h3>Per soort werk</h3>${tpls.length?hbars(tpls,val,txt,sub):none}</div><div class="card"><h3>Per steensoort</h3>${mats.length?hbars(mats,val,txt,sub):none}</div>
 <div class="card"><h3>Beste klanten</h3>${cl.length?hbars(cl.slice(0,8),r=>r.rev,r=>eur(r.rev),r=>`${r.n} ${r.n===1?'opdracht':'opdrachten'}`):none}</div>
 <div class="card"><h3>Je team</h3>${wk.length?hbars(wk,r=>r.q,r=>`${Math.round(r.q)}%`,r=>`${r.role} · ${num(r.h)} uur gewerkt`):none}${wk.length?'<p class="mut" style="margin:8px 0 0">Gemiddelde kwaliteit van het geleverde werk.</p>':''}</div></div>
 <div class="sec"><h2>In totaal</h2></div>
 <div class="card"><table><tbody>${[['Opdrachten afgewerkt',num(total)],['Totale omzet',eur(S.stats.rev)],['Te laat geleverd',num(S.stats.late)],['Gebroken platen',num(S.stats.broken)],['Restauraties',num(S.stats.resto)],['Dagen gespeeld',num(S.day)]].map(([a,b])=>`<tr><td>${a}</td><td class="n">${b}</td></tr>`).join('')}</tbody></table></div>`;
};
