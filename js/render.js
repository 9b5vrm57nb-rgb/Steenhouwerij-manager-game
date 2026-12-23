/* Steenhouwerij Manager – render.js
 * Tekenen van de interface: koptekst, werkplaats, grafieken en alle schermen.
 * Klassiek script: deelt de globale scope met de andere bestanden in js/ (zie index.html voor de volgorde).
 */
/* Aandachtsbolletje per scherm, voor het menu en de knoppenbalk ('' = niets). */
function tabBadge(k){
 switch(k){
  case 'overzicht':return S.ready.length||'';
  case 'orders':return S.offers.length||'';
  case 'productie':{const n=S.jobs.filter(j=>S.day>j.deadline).length;return n?'!'+n:''}
  case 'rivaal':return S.story.tender||S.story.ch===4?1:'';
  case 'versies':return S.verSeen!==VERSION?'nieuw':'';
  case 'projecten':return S.projOffer&&!S.project?1:'';
  case 'personeel':return S.workers.filter(w=>proofState(w)==='klaar').length||'';
  case 'machines':return S.machines.some(m=>m.broken)?'!':'';
  case 'groeve':return S.lvl>=QLVL&&!S.quarry.owned?'nieuw':'';
  case 'bonussen':return (dailyReady()?1:0)+(S.crate?1:0)||'';
  case 'doelen':return S.missions.filter(m=>mprog(m)>=m.goal).length||'';
 }
 return '';
}
/* Knoppenbalk onderaan (gsm). De knoppen worden één keer gemaakt en daarna enkel bijgewerkt, zodat een tik nooit verloren gaat. */
const BAR=['overzicht','orders','productie','voorraad'];
let barMade=false;
function bottomBar(){
 if(!barMade){
  const btn=(k,a,ico,l)=>`<button id="bb_${k}" ${a} style="--c:${TC[k]||'#5f3dc4'}"><span class="bi"><svg viewBox="0 0 24 24">${ico}</svg><span class="bd" id="bd_${k}"></span></span>${l}</button>`;
  $('#bbar').innerHTML=BAR.map(k=>btn(k,`data-a="tab" data-t="${k}"`,ICO[k],TABS.find(t=>t[0]===k)[1])).join('')+btn('meer','data-a="menu" aria-haspopup="true"','<path d="M4 7h16M4 12h16M4 17h16"/>','Meer');
  barMade=true;
 }
 const set=(k,on,b)=>{const el=$('#bb_'+k);el.classList.toggle('on',on);if(k!=='meer')el.setAttribute('aria-current',on?'page':'false');const d=$('#bd_'+k);if(d.textContent!==String(b))d.textContent=b};
 BAR.forEach(k=>set(k,S.tab===k,tabBadge(k)));
 set('meer',!BAR.includes(S.tab),TABS.some(([k])=>!BAR.includes(k)&&k!=='groeve'&&tabBadge(k)!=='')?'!':'');
}
function header(){
 $('#hCash').textContent=eur(S.cash);$('#hCash').className=S.cash<0?'bad':'';
 const h=7+S.hour;$('#hDate').textContent=dateStr(S.day,1)+(weekend(S.day)?'':` ${String(h).padStart(2,'0')}u`);$('#hDay').textContent=weekend(S.day)?'Weekend':({0:'Maandag',1:'Dinsdag',2:'Woensdag',3:'Donderdag',4:'Vrijdag'})[S.day%7]+' · jaar '+dateOf(S.day).y;
 $('#hRep').textContent=stars(S.rep);$('#hRep').title=Math.round(S.rep)+' / 100';
 $('#hLvl').textContent='Niveau '+S.lvl;$('#hTeam').textContent=num(S.xp)+' / '+num(xpNeed(S.lvl))+' XP';$('#hXp').style.width=Math.min(100,S.xp/xpNeed(S.lvl)*100)+'%';
 for(const s of [0,1,2,4])$('#sp'+s).classList.toggle('on',s===0?S.paused:!S.paused&&S.speed===s);
 const groups=[['overzicht','orders','productie','klanten','rivaal','projecten'],['voorraad','machines','personeel','werkplaats','groeve'],['financien','bank'],['doelen','bonussen','uitleg','reserve','versies']];
 const lbl=Object.fromEntries(TABS);
 const nav=groups.map(g=>g.filter(k=>k!=='reserve'||!isNative()).map(k=>{const b=tabBadge(k);return`<button data-a="tab" data-t="${k}" class="${S.tab===k?'on':''}" style="--c:${TC[k]}"><svg viewBox="0 0 24 24">${ICO[k]}</svg>${lbl[k]}${b!==''?`<span class="bd">${b}</span>`:''}</button>`}).join('')).join('<hr>');
 $('#hTitle').textContent=S.tab==='reserve'&&isNative()?'Spel overzetten':lbl[S.tab];$('#sndBtn').textContent=S.sound===false?'Geluid: uit':'Geluid: aan';$('#vibBtn').textContent=S.vib===false?'Trillen: uit':'Trillen: aan';$('#vibBtn').hidden=!canBuzz();$('#appBtn').hidden=$('#svBtn').hidden=isNative();/* de app bewaart vanzelf */$('#mvBtn').hidden=$('#remBtn').hidden=!isNative();$('#remBtn').textContent=S.rem?'Meldingen: aan':'Meldingen: uit';tutCheck();
 $('#dSub').textContent=`${S.stats.done} opdrachten afgewerkt · ${Math.round(S.rep)} reputatie`;
 $('#burger').classList.toggle('dot',TABS.some(([k])=>k!=='groeve'&&tabBadge(k)!==''));bottomBar();
 if(nav!==lastNav){$('#tabs').innerHTML=nav;lastNav=nav}
}
const pbar=(v,c)=>`<div class="bar ${c||''}"><i style="width:${clamp(v,0,100)}%"></i></div>`;
/* Waarom is een knop grijs? Zegt hoeveel geld je nog mist. */
const lack=c=>S.cash<c?`<div class="wl why">Nog ${eur(Math.ceil(c-S.cash))} te kort</div>`:'';
const condC=v=>v>65?'g':v>35?'w':'b';
function stepChips(j){return j.steps.map((s,i)=>`<span class="chip ${i<j.si?'done':i===j.si?'cur':''}">${OPS[s].n}</span>`).join(' ')}
function offerWarn(o){const w=[];if(o.req&&!S.up[o.req])w.push('Vereist '+UPS[o.req].n);for(const s of new Set(o.steps)){const c=canStep(s);if(c==='machine')w.push(`${OPS[s].n}: geen machine (${OPS[s].mach.map(t=>MT[t].n).join(' of ')})`);else if(c==='up')w.push(`${OPS[s].n}: vereist ${UPS[OPS[s].req].n}`);else if(c==='skill')w.push(`${OPS[s].n}: niemand met vaardigheid ${SKN[OPS[s].sk]} ${OPS[s].min}+`)}const need=r1(o.m2*waste());if(need>cap())w.push(`Past niet in je opslag (${num(need)} m² nodig, max ${cap()} m²): bouw eerst een opslaghal`);else if(need+S.jobs.filter(j=>!j.mt).reduce((s,j)=>s+j.m2*waste(),0)>cap())w.push(`Samen met je andere opdrachten past dit niet in je opslag (${cap()} m²)`);else if(S.stock[o.mat]<need)w.push(`Te weinig ${MATS[o.mat].s} in voorraad (${num(need)} m² nodig, ${num(S.stock[o.mat])} aanwezig)`);return w}

const MCOLS={zaag:'#339af0',kant:'#fab005',polijst:'#20c997',boucharde:'#845ef7',brander:'#ff6b4a',graveer:'#f06595',cnc:'#5c7cfa',waterjet:'#15aabf',draaibank:'#e8590c'};
function scene(){
 const bm={};S.jobs.forEach(j=>(j.mids||[]).forEach(i=>{bm[i]=j.mat}));/* welke machine bewerkt welke steen */
 const ms=S.machines.slice(0,12),cols=4,mw=84,mh=52,top=104;
 const n=Math.max(ms.length,Math.min(slots(),12)),rows=Math.ceil(n/cols),H=top+rows*(mh+28)+14;
 const pos=i=>[18+(i%cols)*(mw+10),top+Math.floor(i/cols)*(mh+28)];
 const items=ms.map((m,i)=>{const[x,y]=pos(i);const on=bm[m.id]&&!S.paused;const c=MCOLS[m.type];
  const slab=on&&bm[m.id]?`<rect x="${mw/2-16}" y="-9" width="32" height="8" rx="2" fill="${MATS[bm[m.id]].c}" stroke="#0006"><animate attributeName="x" values="${mw/2-22};${mw/2-10};${mw/2-22}" dur="1.4s" repeatCount="indefinite"/></rect>`:'';
  const trip=on&&bm[m.id]?`<rect width="14" height="6" rx="1.5" fill="${MATS[bm[m.id]].c}" stroke="#0006"><animateMotion dur="${(2.2+i*0.3).toFixed(1)}s" repeatCount="indefinite" path="M${320-x} ${92-y} Q${(320-x+mw/2)/2} ${-30} ${mw/2-7} -6"/><animate attributeName="opacity" values="0;1;1;0" dur="${(2.2+i*0.3).toFixed(1)}s" repeatCount="indefinite"/></rect>`:'';
  return`<g transform="translate(${x},${y})">${trip}<rect y="4" width="${mw}" height="${mh}" rx="12" fill="#0002"/><rect width="${mw}" height="${mh}" rx="12" fill="${m.broken?'#adb5bd':c}"/><rect x="6" y="6" width="${mw-12}" height="14" rx="6" fill="#fff6"/><circle cx="${mw/2}" cy="${mh/2+6}" r="12" fill="#fff" stroke="#0002" stroke-width="2"/>${slab}${on?`<g><path d="M${mw/2} ${mh/2-4}v20M${mw/2-10} ${mh/2+6}h20" stroke="${c}" stroke-width="4" stroke-linecap="round"/><animateTransform attributeName="transform" type="rotate" from="0 ${mw/2} ${mh/2+6}" to="360 ${mw/2} ${mh/2+6}" dur=".7s" repeatCount="indefinite"/></g><circle cx="${mw-10}" cy="8" r="3" fill="#fff"><animate attributeName="cy" values="8;-8" dur=".6s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0" dur=".6s" repeatCount="indefinite"/></circle><circle cx="12" cy="10" r="2.5" fill="#fff"><animate attributeName="cy" values="10;-6" dur=".8s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0" dur=".8s" repeatCount="indefinite"/></circle>`:m.broken?`<text x="${mw/2}" y="${mh/2+11}" font-size="16" text-anchor="middle" font-weight="700" fill="#e03131">!</text>`:`<circle cx="${mw/2}" cy="${mh/2+6}" r="4" fill="${c}"/>`}<rect x="8" y="${mh-7}" width="${(mw-16)}" height="4" rx="2" fill="#0003"/><rect x="8" y="${mh-7}" width="${(mw-16)*m.cond/100}" height="4" rx="2" fill="#fff"/><text x="${mw/2}" y="${mh+17}" fill="#5c3b00" font-size="11.5" font-weight="700" text-anchor="middle">${MT[m.type].k}${m.lvl>3?' ★'+(m.lvl-1):m.lvl>1?' '+'★'.repeat(m.lvl-1):''}</text></g>`}).join('');
 const free=Array.from({length:Math.max(0,n-ms.length)},(_,k)=>{const[x,y]=pos(ms.length+k);return`<rect x="${x}" y="${y}" width="${mw}" height="${mh}" rx="12" fill="#ffffff55" stroke="#d9a441" stroke-width="2" stroke-dasharray="6 5"/><text x="${x+mw/2}" y="${y+mh/2+6}" fill="#b07d1c" font-size="20" text-anchor="middle" font-weight="700">+</text>`}).join('');
 const st=Object.entries(S.stock).filter(([k,v])=>v>0);
 const gap=Math.min(13,84/Math.max(1,st.length));
 const slabs=st.map(([k,v],i)=>{const h=Math.min(44,12+v*0.7);return`<rect x="${308+i*gap}" y="${92-h}" width="${gap-3}" height="${h}" rx="2" fill="${MATS[k].c}" stroke="#0004"/>`}).join('');
 const hats=['#fcc419','#ff6b4a','#4dabf7','#38d9a9','#f06595','#845ef7'];
 const ppl=S.workers.filter(w=>w.off<=0).slice(0,9).map((w,i)=>{const busyW=S.jobs.some(j=>(j.team||[]).includes(w.id))&&!S.paused;return`<g transform="translate(${20+i*22},70)">${busyW?'<animateTransform attributeName="transform" type="translate" values="'+(20+i*22)+',70;'+(20+i*22)+',66;'+(20+i*22)+',70" dur=".5s" repeatCount="indefinite"/>':''}<rect x="1" y="11" width="14" height="13" rx="5" fill="${hats[i%6]}"/><circle cx="8" cy="7" r="6" fill="#ffd8a8"/><path d="M1 5a7 6 0 0114 0z" fill="#fcc419" stroke="#e67700"/><circle cx="6" cy="8" r="1" fill="#2b2140"/><circle cx="10" cy="8" r="1" fill="#2b2140"/></g>`}).join('');
 const a=seasonArt(H);
 return`<svg class="scene" viewBox="0 0 400 ${H}" role="img" aria-label="Je werkplaats in de ${a.s.n}"><defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a.s.sky[0]}"/><stop offset="1" stop-color="${a.s.sky[1]}"/></linearGradient></defs><rect width="400" height="${H}" fill="url(#sk)"/><circle cx="360" cy="26" r="${a.s.sr}" fill="${a.s.sun}"/><g fill="#fff" opacity=".9"><ellipse cx="250" cy="24" rx="26" ry="9"><animate attributeName="cx" values="230;270;230" dur="20s" repeatCount="indefinite"/></ellipse><ellipse cx="120" cy="22" rx="20" ry="7"/></g>${a.fall}<path d="M0 62 L200 34 L400 62Z" fill="#e8590c"/><rect y="60" width="400" height="${H-60}" fill="#ffe8a3"/><rect y="60" width="400" height="6" fill="#d9480f"/><rect y="${H-12}" width="400" height="12" fill="#e0a75e"/>${a.front}<text x="16" y="56" fill="#fff" stroke="#a83a00" stroke-width="3.5" paint-order="stroke" stroke-linejoin="round" font-family="Fredoka,sans-serif" font-size="13" font-weight="700">STEENHOUWERIJ · NIV. ${S.lvl} · ${a.s.n}</text>${ppl}<rect x="302" y="94" width="92" height="5" rx="2" fill="#8d5a2b"/>${slabs}${items}${free}</svg>`;
}
function chart(id,data){
 requestAnimationFrame(()=>{const c=document.getElementById(id);if(!c)return;const dpr=window.devicePixelRatio||1,W=c.clientWidth,H=c.clientHeight;c.width=W*dpr;c.height=H*dpr;const x=c.getContext('2d');x.scale(dpr,dpr);
  const cs=getComputedStyle(document.body);const ink=cs.getPropertyValue('color');
  if(data.length<2){x.fillStyle=ink;x.font='14px sans-serif';x.fillText('Nog te weinig gegevens, speel een paar dagen.',10,30);return}
  const mn=Math.min(0,...data),mx=Math.max(...data,1);const px=i=>40+i*(W-50)/(data.length-1),py=v=>H-20-(v-mn)/(mx-mn||1)*(H-34);
  x.strokeStyle='#8888';x.lineWidth=1;x.beginPath();x.moveTo(40,py(0));x.lineTo(W-10,py(0));x.stroke();
  x.fillStyle=ink;x.font='12px sans-serif';x.fillText(eur(mx),4,12);x.fillText(eur(mn),4,H-6);
  x.strokeStyle='#d9482b';x.lineWidth=2.5;x.beginPath();data.forEach((v,i)=>i?x.lineTo(px(i),py(v)):x.moveTo(px(i),py(v)));x.stroke();});
}

const V={};
function missionsCard(){
 return`<div class="card" style="margin-top:12px"><div class="row sp"><h3>Missies</h3>${S.streak>1?`<span class="streak">Reeks ${S.streak} · +${Math.min(10,S.streak)}%</span>`:''}</div>${S.missions.map(m=>{const p=mprog(m),done=p>=m.goal;return`<div class="mis"><div class="ic" style="background:${m.col}">${done?'✓':Math.round(p/m.goal*100)+'%'}</div><div class="tx"><b>${esc(m.t)}</b><br><small>${m.money?eur(Math.max(0,p))+' / '+eur(m.goal):p+' / '+m.goal} · ${eur(m.cash)} + ${m.xp} XP${m.item?' + '+ITEMS[m.item].n:''}</small>${pbar(p/m.goal*100,done?'g':'p')}</div>${done?`<button class="y glow" data-a="claim" data-id="${m.id}">Claim</button>`:`<button data-a="mskip" data-id="${m.id}" aria-label="Missie vervangen" title="Vervangen">↻</button>`}</div>`}).join('')}</div>`;
}
V.overzicht=()=>{
 const lw=S.weeks[S.weeks.length-1];
 const alerts=[];
 S.machines.filter(m=>m.broken).forEach(m=>alerts.push(['bad',`${MT[m.type].n} is kapot`]));
 S.machines.filter(m=>!m.broken&&m.cond<35).forEach(m=>alerts.push(['warn',`${MT[m.type].n} heeft dringend onderhoud nodig (${Math.round(m.cond)}%)`]));
 S.jobs.filter(j=>S.day>j.deadline).forEach(j=>alerts.push(['bad',`${j.n} voor ${j.client} is te laat`]));
 S.jobs.filter(j=>j.status.startsWith('Wacht op materiaal')||j.status.startsWith('Geen machine')||j.status.startsWith('Vereist')||j.status.startsWith('Wacht op vakman')).forEach(j=>alerts.push(['warn',`${j.n}: ${j.status}`]));
 S.workers.filter(w=>proofState(w)==='klaar').forEach(w=>alerts.push(['ok',`${w.name} is klaar voor de meesterproef (bij Personeel)`]));
 S.workers.filter(w=>w.morale<30).forEach(w=>alerts.push(['warn',`${w.name} is ontevreden (moraal ${Math.round(w.morale)})`]));
 S.workers.filter(w=>w.health<60).forEach(w=>alerts.push(['bad',`${w.name}: gezondheid ${Math.round(w.health)}% door stof`]));
 const rw=runway();if(S.cash>=0&&rw<SAFE)alerts.push([rw<4?'bad':'warn',`Krap bij kas: je kunt je lonen en vaste kosten nog ${rw} ${rw===1?'werkdag':'werkdagen'} betalen zonder nieuwe inkomsten`]);
 if(S.cash<0)alerts.push(['bad',(S.rescue?'Je kas staat in het rood. Zak je onder −€ 15.000, dan is het voorbij: je noodkrediet is al gebruikt.':'Je kas staat in het rood. Onder −€ 15.000 grijpt de bank in. Een lening kan helpen.')]);
 const lateN=S.jobs.filter(j=>S.day>j.deadline).length;
 const tile=(k,big,sub,warn)=>`<button class="tile" data-a="tab" data-t="${k}" style="--c:${TC[k]}"><svg viewBox="0 0 24 24">${ICO[k]}</svg><span><b>${big}</b><small class="${warn?'bad':''}">${sub}</small></span></button>`;
 const readyCard=S.ready.length?`<div class="card ready glow" style="margin-top:12px"><div class="row sp"><h3>Klaar om te innen</h3>${S.ready.length>1?`<button class="y" data-a="collectAll">Alles innen ${eur(S.ready.reduce((a,r)=>a+r.pay,0))}</button>`:''}</div>${S.ready.map(r=>`<div class="it"><span><b>${esc(r.n)}</b> <span class="stars">${STAR(r.st)}</span><br><small class="mut">${esc(r.client)} · +${r.xp} XP</small></span><button class="g" data-a="collect" data-id="${r.id}">Innen ${eur(r.pay)}</button></div>`).join('')}</div>`:'';
 const act=Object.keys(ITEMS).filter(k=>S.boost[k]);
 const ce=S.ev&&EVENTS.find(x=>x.id===S.ev.id);
 const evCard=ce?`<div class="card evc" style="margin-top:12px;background:${ce.c}"><div class="row sp"><h3>${ce.n}</h3><span class="chip" style="background:#fff;color:#2b2140">nog ${evDaysLeft(ce)} dagen</span></div><p style="margin:4px 0">${ce.desc}</p><div class="row sp"><b>${ce.key?'Lever kerstcadeaus':'Werk opdrachten af'}: ${evProg()}/${ce.goal}</b>${evProg()>=ce.goal?'<button class="y glow" data-a="evClaim">Beloning claimen</button>':`<span>Beloning: ${eur(dc(ce.cash))} + ${ITEMS[ce.item].n}</span>`}</div>${pbar(evProg()/ce.goal*100,'g')}</div>`:'';
 const bonusCard=(dailyReady()||S.crate||act.length)?`<div class="card" style="margin-top:12px"><div class="row sp"><h3>Bonussen</h3><div class="row">${dailyReady()?'<button class="p glow" data-a="dailyShow">Dagbeloning</button>':''}${S.crate?'<button class="y glow" data-a="crate">Pakket openen</button>':''}</div></div>${act.length?`<div class="row" style="margin-top:6px">${act.map(bchip).join('')}</div>`:''}</div>`:'';
 return`${scene()}
 ${evCard}
 ${projMini()}
 ${tenderMini()}
 ${bonusCard}
 ${readyCard}
 ${missionsCard()}
 <div class="tiles">
  ${tile('orders',S.offers.length,'nieuwe aanvragen')}
  ${tile('productie',S.jobs.length,lateN?lateN+' te laat':'in productie',lateN)}
  ${tile('voorraad',Math.round(Object.values(S.stock).reduce((a,b)=>a+b,0))+' m²',`steen · max ${cap()}`)}
  ${tile('financien',lw?eur(lw.rev-lw.cost):'–',lw?'resultaat vorige week':'eerste week loopt',lw&&lw.rev-lw.cost<0)}
 </div>
 <div class="card" style="margin-top:12px"><div class="row sp" style="margin-bottom:6px"><h3>Aandachtspunten</h3><div class="row"><button data-a="tab" data-t="bank">Bank</button><button data-a="ot">${S.overtime?'Overuren aan':'Overuren uit'}</button></div></div>${alerts.length?alerts.slice(0,10).map(([c,t])=>`<div class="${c}" style="padding:3px 0">● ${esc(t)}</div>`).join(''):'<div class="ok">Alles loopt vlot.</div>'}</div>
 <div class="grid" style="margin-top:12px">
  <div class="card"><h3>Kasverloop</h3><canvas id="c1"></canvas></div>
  <div class="card"><h3>Logboek</h3><div class="log">${S.log.slice(0,25).map(l=>`<div class="${l.k}"><span class="mut">${dateStr(l.d,1)}</span> ${esc(l.t)}</div>`).join('')}</div></div>
 </div>`;
};
/* Volgorde van de aanvragen. */
const SORTS={
 nieuw:['Nieuwste eerst',(a,b)=>b.id-a.id],
 prijs:['Hoogste prijs',(a,b)=>b.pay-a.pay],
 uur:['Meeste per werkuur',(a,b)=>b.pay/Math.max(1,b.hours)-a.pay/Math.max(1,a.hours)],
 klaar:['Kortste levertermijn',(a,b)=>a.days-b.days],
 verval:['Vervalt het eerst',(a,b)=>a.exp-b.exp]
};
const canNow=o=>!offerWarn(o).length;
V.orders=()=>{
 const top=S.story.tender?`<div style="margin-bottom:12px">${tenderMini()}</div>`:'';
 if(!S.offers.length)return`${top}<div class="sec"><h2>Aanvragen</h2></div><div class="card">Geen open aanvragen. Er komen er elke werkdag nieuwe bij, enkel voor werk dat je kunt maken. Een betere reputatie, website of showroom brengt er meer; een nieuwe machine of vakman brengt nieuwe soorten werk.</div>`;
 const sort=Object.hasOwn(SORTS,S.osort)?S.osort:'nieuw',now=S.offers.filter(canNow).length;
 const list=S.offers.filter(o=>!S.okan||canNow(o)).sort(SORTS[sort][1]);
 return`${top}<div class="sec"><h2>Aanvragen</h2><span class="mut">Alleen werk dat je met je machines en team kunt maken.</span></div>
 <div class="sortb"><select id="oSort" aria-label="Sorteren">${Object.entries(SORTS).map(([k,v])=>`<option value="${k}" ${sort===k?'selected':''}>${v[0]}</option>`).join('')}</select><button data-a="okan" class="${S.okan?'on':''}" aria-pressed="${!!S.okan}">Meteen te maken (${now})</button></div>
 ${list.length?'':'<div class="card">Voor geen enkele aanvraag heb je nu genoeg steen en plaats. Tik op de groene knop om ze allemaal te zien.</div>'}
 <div class="grid">${list.map(o=>{const w=offerWarn(o);const blocked=o.req&&!S.up[o.req];return`<div class="card">
  <div class="row sp"><h3>${esc(o.n)}</h3><b style="font-family:Fredoka,sans-serif;font-size:20px;color:#2b8a3e">${eur(o.pay)}</b></div>
  <div class="mut">${esc(o.client)} · ${{part:'particulier',aann:'aannemer',inst:'instelling'}[o.cl]} ${tierChip(o.client)}</div>
  <div style="margin:6px 0"><span class="sw" style="background:${MATS[o.mat].c}"></span>${MATS[o.mat].n} · <b>${num(o.m2)} m²</b></div>
  <div class="row">${o.steps.map(s=>`<span class="chip">${OPS[s].n}</span>`).join('')}</div>
  <div class="mut" style="margin-top:6px">Levertermijn ${o.days} dagen · ±${Math.round(o.hours)} werkuren · vervalt ${dateStr(o.exp,1)}</div>
  ${w.length?`<div class="wl warn">${w.map(x=>'⚠︎ '+esc(x)).join('<br>')}</div>`:'<div class="wl ok">✓ Je kunt dit volledig zelf maken</div>'}
  <div class="row" style="margin-top:8px"><button class="p" data-a="accept" data-id="${o.id}" ${blocked?'disabled':''}>Offerte maken</button><button data-a="decline" data-id="${o.id}">Weigeren</button></div>
 </div>`}).join('')}</div>`;
};
V.klanten=()=>{
 const list=Object.entries(S.clients).sort((a,b)=>b[1].rel-a[1].rel);
 const type=n=>Object.keys(CL).find(k=>CL[k].names.includes(n));
 const perk={Nieuw:'Lever goed werk om de band te versterken.',Bekend:'Komt vaker terug met nieuwe aanvragen.','Vaste klant':'Betaalt beter, geeft 3 dagen extra tijd en brengt extra aanvragen.',Partner:'Gunt je grote projecten (tot 70% groter) en aanvaardt hogere prijzen.'};
 return`<div class="sec"><h2>Klanten</h2><span class="mut">${list.filter(([n,c])=>c.rel>=50).length} vaste klanten</span></div>
 <div class="card" style="margin-bottom:12px"><div class="row" style="gap:8px">${['Nieuw','Bekend','Vaste klant','Partner'].map((tr,i)=>`<span class="chip" style="background:${TIERC[tr]};color:#fff">${tr} ${[0,25,50,75][i]}+</span>`).join('')}</div><p class="mut" style="margin:8px 0 0">Elke opdracht met drie sterren versterkt je band. Te laat leveren of slecht werk kost punten.</p></div>
 ${list.length?`<div class="grid">${list.map(([n,c])=>{const tr=TIER(c.rel);const nx=[25,50,75,100].find(x=>x>c.rel);return`<div class="card"><div class="row sp"><h3>${esc(n)}</h3><span class="chip" style="background:${TIERC[tr]};color:#fff">${tr}</span></div><div class="mut">${{part:'Particulier',aann:'Aannemer',inst:'Instelling'}[type(n)]||''} · ${c.jobs} opdracht(en) · ${eur(c.rev)}</div>${pbar(c.rel,c.rel>=50?'g':'p')}<div class="mut">${Math.round(c.rel)}/100${nx&&nx<100?` · nog ${Math.ceil(nx-c.rel)} tot ${TIER(nx)}`:''}</div><div class="wl">${perk[tr]}</div></div>`}).join('')}</div>`:'<div class="card">Nog geen klanten. Werk opdrachten af en bouw een band op.</div>'}`;
};
/* Werken er meerdere mensen aan, of zou dat kunnen? */
function crewLine(j){
 const mx=crewMax(j),n=(j.team||[]).length;if(mx<2||!n)return'';
 if(n>1)return`<div class="wl ok">👷 ${n} mensen werken samen: ongeveer ×${num(CREW_PACE.slice(0,n).reduce((a,_,i)=>a+crewPace(i),0))} zo snel</div>`;
 const o=OPS[j.steps[j.si]];
 return`<div class="wl mut">Grote klus: tot ${mx} mensen kunnen samenwerken. Extra nodig: een vrije vakman met ${SKN[o.sk].toLowerCase()} ${Math.max(CREW_SK,o.min||0)}+${o.mach?' en een vrije machine':''}.</div>`;
}
V.productie=()=>{
 return`<div class="sec"><h2>Productie</h2><span class="mut">Bovenaan = voorrang. Elke werkdag ${S.overtime?10:8} uur.</span></div>
 ${quickCard()}
 ${S.jobs.length?S.jobs.map((j,i)=>{const left=j.deadline-S.day;const pct=j.need[j.si]?j.prog/j.need[j.si]*100:0;const tot=(j.si+pct/100)/j.steps.length*100;return`<div class="card" style="margin-bottom:10px">
  <div class="row sp"><h3>${i+1}. ${esc(j.n)}</h3><b>${eur(j.pay)}</b></div>${j.adv?`<div class="mut">Aanbesteding · ${eur(j.adv)} voorschot al ontvangen</div>`:''}
  <div class="mut">${esc(j.client)} · <span class="sw" style="background:${MATS[j.mat].c}"></span>${MATS[j.mat].s} ${num(j.m2)} m² · ${left>=0?`nog ${left} dag(en)`:`<span class="bad">${-left} dag(en) te laat</span>`}</div>
  <div class="row" style="margin:6px 0">${stepChips(j)}</div>
  ${pbar(tot)}
  <div class="mut">Huidige stap ${Math.round(pct)}% · ${esc(j.status)}${j.qw?` · kwaliteit ${Math.round(jobQuality(j))}%`:''}${handBonus(j)?` <span class="ok">(+${handBonus(j)} door jou)</span>`:''}</div>
  ${crewLine(j)}${handSteps(j).map(s=>`<button class="y" style="margin-top:6px" data-a="hand" data-id="${j.id}" data-k="${s}">${HANDS[s].b} · tot +${HAND_MAX} kwaliteit</button>`).join(' ')}
  <div class="row" style="margin-top:6px"><button data-a="up" data-id="${j.id}" aria-label="Hoger">▲</button><button data-a="down" data-id="${j.id}" aria-label="Lager">▼</button><button data-a="cancel" data-id="${j.id}">Annuleren</button></div>
 </div>`}).join(''):'<div class="card">Niets in productie. Neem aanvragen aan bij het tabblad Aanvragen.</div>'}`;
};
function quickCard(){
 const plan=orderPlan();if(!plan.length)return'';
 const rp=roomPlan(),ok=plan.filter(p=>p.q>0),tot=ok.reduce((a,p)=>a+p.cost,0);
 return`<div class="card quick" style="margin-bottom:12px"><h3>Steen te kort</h3>${plan.map(p=>`<div class="it"><span><span class="sw" style="background:${MATS[p.mat].c}"></span><b>${MATS[p.mat].s}</b> · ${num(p.short)} m² te kort<br><small class="mut">${p.q?`${p.q} m² · ${SUP[p.sup].n} · ${p.days} dagen`:'<span class="bad">Geen plaats in je opslag</span>'}</small></span>${p.q&&plan.length>1?`<button data-a="quick" data-k="${p.mat}" ${S.cash<p.cost?'disabled':''}>${eur(p.cost)}</button>`:''}</div>`).join('')}
 ${ok.length?`<button class="p" style="width:100%;margin-top:6px" data-a="quick" ${S.cash<tot?'disabled':''}>Bestel wat ik nodig heb · ${eur(tot)}</button>${S.cash<tot?'<div class="wl bad">Niet genoeg geld om alles te bestellen.</div>':''}`:'<div class="wl mut">Verkoop steen die je niet nodig hebt of bouw een opslaghal.</div>'}
${rp.length?`<div class="wl why">Je opslag zit te vol voor de eerste opdracht in de rij.</div><button class="${ok.length?'':'p'}" style="width:100%;margin-top:6px" data-a="room">Maak plaats: verkoop ${rp.map(x=>`${num(x.q)} m² ${MATS[x.k].s}`).join(', ')} · ${eur(rp.reduce((a,x)=>a+x.v,0))}</button>`:''}
 ${autoBuy()?'<div class="wl mut">Je kantoor bestelt dit ook zelf, zolang er genoeg geld in kas is.</div>':''}</div>`;
}
const buyTotal=()=>eur(matPrice(S.buy.mat,S.buy.sup)*S.buy.qty);
V.voorraad=()=>{
 const b=S.buy,sp=SUP[b.sup];const ok=!sp.mats||sp.mats.includes(b.mat);
 const reserved=stoneNeeds();
 return`<div class="sec"><h2>Voorraad</h2><span class="mut">Opslag ${num(stockTot())} / ${cap()} m² (incl. onderweg)</span></div>
 ${quickCard()}
 <div class="card"><table class="st"><thead><tr><th>Steen · marktprijs</th><th class="n">Voorraad</th><th class="n">Nodig</th><th></th></tr></thead><tbody>
 ${Object.keys(MATS).map(k=>`<tr><td><span class="sw" style="background:${MATS[k].c}"></span>${MATS[k].s}<br><small class="${S.prices[k]>1.08?'bad':S.prices[k]<0.92?'ok':'mut'}">${eur(MATS[k].p*S.prices[k])}/m²</small></td><td class="n">${num(S.stock[k])} m²</td><td class="n ${reserved[k]>S.stock[k]?'bad':''}">${reserved[k]?num(reserved[k])+' m²':'–'}</td><td class="n">${S.stock[k]>=1?`<button data-a="sellStock" data-k="${k}" title="Verkoop 10 m² aan 70% van de marktprijs">Verkoop</button>`:''}</td></tr>`).join('')}
 </tbody></table><p class="mut">"Nodig" = wat je aangenomen opdrachten nog moeten gebruiken, inclusief ${Math.round((waste()-1)*100)}% zaagverlies.</p></div>
 <div class="sec"><h2>Bestellen</h2></div>
 <div class="card"><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(min(100%,180px),1fr))">
  <label class="f">Steensoort<select id="bMat">${Object.keys(MATS).map(k=>`<option value="${k}" ${b.mat===k?'selected':''} ${unl('mats',k)?'':'disabled'}>${MATS[k].s}${unl('mats',k)?'':' (niveau '+needLvl('mats',k)+')'}</option>`).join('')}</select></label>
  <label class="f">Leverancier<select id="bSup">${Object.keys(SUP).map(k=>`<option value="${k}" ${b.sup===k?'selected':''}>${SUP[k].n}</option>`).join('')}</select></label>
  <label class="f">Aantal m²<input id="bQty" type="number" min="1" max="200" value="${b.qty}"></label>
 </div>
 <p class="mut">${sp.n}: ${Math.round((sp.m-1)*100)>0?'+':''}${Math.round((sp.m-1)*100)}% t.o.v. marktprijs · levering ${sp.days} dagen · minimum ${sp.min} m²${sp.mats?' · enkel '+sp.mats.map(m=>MATS[m].s).join(', '):''}</p>
 <div class="row sp"><b>${ok?`Totaal <span id="bTot">${buyTotal()}</span>`:'<span class="bad">Deze leverancier heeft deze steen niet</span>'}</b><button class="p" data-a="buy" ${ok?'':'disabled'}>Bestellen</button></div></div>
 ${S.incoming.length?`<div class="sec"><h2>Onderweg</h2></div><div class="card">${S.incoming.map(i=>`<div>${num(i.m2)} m² ${MATS[i.mat].s} · aankomst ${dateStr(i.arr,1)}</div>`).join('')}</div>`:''}`;
};
V.machines=()=>{
 return`<div class="sec"><h2>Machines</h2><span class="mut">${S.machines.length}/${slots()} plaatsen</span></div>
 ${sopt('technieker')?`<p class="mut" style="margin:0 0 8px">🔧 ${esc(S.staff.technieker.name)} houdt je machines in orde: onderhoud onder 50%, en herstellen als ze stuk zijn.</p>`:S.lvl>=OFFICE.technieker.lvl?`<p class="mut" style="margin:0 0 8px">Een <b>technieker</b> doet onderhoud en herstellingen vanzelf. Je neemt er een aan bij Personeel → Kantoor.</p>`:''}
 <div class="grid">${S.machines.map(m=>{const t=MT[m.type],mc=maintCost(m),need=mupNeed(m);return`<div class="card">
  <div class="row sp"><h3>${t.n}</h3><span class="chip">Niveau ${m.lvl}/${MACH_MAX}</span></div>
  <div class="mut">${t.d}</div>
  <div style="margin-top:6px">Conditie ${Math.round(m.cond)}% ${m.broken?'<b class="bad">· KAPOT</b>':''}</div>${pbar(m.cond,condC(m.cond))}
  <div class="mut">${m.used} draaiuren · snelheid ×${num((1+0.25*(m.lvl-1))*(t.sp||1))}</div>
  <div class="row" style="margin-top:6px">${m.broken?`<button class="p" data-a="repair" data-id="${m.id}">Herstellen ${eur(repairCost(m))}</button>`:`<button data-a="maint" data-id="${m.id}" ${m.cond>=99?'disabled':''}>Onderhoud ${eur(mc)}</button>`}${m.lvl>=MACH_MAX?'':S.lvl<need?`<button disabled>🔒 Niveau ${m.lvl+1} vanaf niveau ${need}</button>`:`<button data-a="mup" data-id="${m.id}" ${S.cash<mupCost(m)?'disabled':''}>Upgrade ${eur(mupCost(m))}</button>`}<button data-a="msell" data-id="${m.id}">Verkopen</button></div>${m.lvl<MACH_MAX&&S.lvl>=need?lack(mupCost(m)):''}
 </div>`}).join('')}</div>
 <div class="sec"><h2>Machine kopen</h2></div>
 <div class="grid">${Object.keys(MT).map(k=>{const t=MT[k];const own=S.machines.filter(m=>m.type===k).length;const use=Object.entries(OPS).filter(([s,o])=>o.mach&&o.mach.includes(k)).map(([s,o])=>o.n);return`<div class="card"><div class="row sp"><h3>${t.n}</h3><b>${eur(t.p)}</b></div><div class="mut">${t.d}</div><div class="wl">Voor: ${use.join(', ')}${own?` · je hebt er ${own}`:''}</div>${unl('mach',k)?`<button style="margin-top:8px" data-a="mbuy" data-t="${k}" ${S.cash<t.p||S.machines.length>=slots()?'disabled':''}>Kopen</button>${S.machines.length>=slots()?'<div class="wl why">Geen plaats meer: vergroot je werkplaats of verkoop een machine</div>':lack(t.p)}`:`<button style="margin-top:8px" disabled>🔒 Vanaf niveau ${needLvl('mach',k)}</button>`}</div>`}).join('')}</div>`;
};
V.werkplaats=()=>`<div class="sec"><h2>Werkplaats & investeringen</h2></div>
 <div class="grid">${Object.keys(UPS).map(k=>{const u=UPS[k],lv=S.up[k]||0,mx=u.max||1,c=u.p*(lv+1);return`<div class="card"><div class="row sp"><h3>${u.n}</h3>${lv>=mx?'<span class="chip done">Gekocht</span>':`<b>${eur(c)}</b>`}</div><div class="mut">${u.d}</div>${mx>1?`<div class="wl">Niveau ${lv}/${mx}</div>`:''}${lv<mx?(unl('up',k)?`<button style="margin-top:8px" data-a="ubuy" data-k="${k}" ${S.cash<c?'disabled':''}>Investeren</button>${lack(c)}`:`<button style="margin-top:8px" disabled>🔒 Vanaf niveau ${needLvl('up',k)}</button>`):''}</div>`}).join('')}</div>`;
V.financien=()=>{
 const ws=S.weeks.slice(-8);const lab={wage:'Lonen',mat:'Materiaal',energy:'Energie',maint:'Onderhoud',rent:'Huur',other:'Overige',loan:'Leningen',invest:'Investeringen'};
 const cur=S.week;
 const rw=runway();
 return`<div class="sec"><h2>Financiën</h2></div>
 <div class="card" style="margin-bottom:12px"><div class="row sp"><h3>Buffer</h3><b class="${rw<4?'bad':rw<SAFE?'warn':'ok'}">${rw>99?'99+':rw} werkdagen</b></div>${pbar(rw/20*100,rw<4?'b':rw<SAFE?'w':'g')}<div class="mut">Zo lang kun je alles betalen zonder nieuwe inkomsten. Vaste kosten: ${eur(fixedDay())} per werkdag, waarvan ${eur(wageDay())} loon. Mik op minstens ${SAFE} dagen.</div></div>
 <div class="grid"><div class="card"><h3>Kasverloop (laatste ${S.hist.length} dagen)</h3><canvas id="c2"></canvas></div>
 <div class="card"><h3>Deze week tot nu</h3><table><tbody><tr><td>Omzet</td><td class="n ok">${eur(cur.rev||0)}</td></tr>${Object.keys(lab).filter(k=>cur[k]).map(k=>`<tr><td>${lab[k]}</td><td class="n bad">${eur(-cur[k])}</td></tr>`).join('')}</tbody></table></div></div>
 <div class="sec"><h2>Weekresultaten</h2></div>
 <div class="card scroll">${ws.length?`<table><thead><tr><th>Week tot</th><th class="n">Omzet</th><th class="n">Kosten</th><th class="n">Resultaat</th></tr></thead><tbody>${ws.map(w=>`<tr><td>${dateStr(w.d-1,1)}</td><td class="n">${eur(w.rev)}</td><td class="n">${eur(w.cost)}</td><td class="n ${w.rev-w.cost>=0?'ok':'bad'}">${eur(w.rev-w.cost)}</td></tr>`).join('')}</tbody></table>`:'<span class="mut">Het eerste weekrapport komt op maandag.</span>'}</div>
 <div class="sec"><h2>Bank</h2></div>
 <div class="card row sp"><span>Openstaande schuld: <b>${eur(debt())}</b> · ${S.loans.length} lening(en)</span><button class="p" data-a="tab" data-t="bank">Naar de bank</button></div>
 <div class="sec"><h2>Laatste boekingen</h2></div>
 <div class="card log">${S.led.slice(0,40).map(l=>`<div class="row sp"><span><span class="mut">${dateStr(l.d,1)}</span> ${esc(l.t)}</span><b class="${l.a>=0?'ok':'bad'}">${eur(l.a)}</b></div>`).join('')}</div>`;
};
V.bank=()=>{
 const b=S.bank,o=loanOffer(b.amt,b.wk);
 const amts=[5000,10000,15000,20000,30000,40000,50000,75000,100000,150000];
 return`<div class="sec"><h2>Bank</h2><span class="mut">Lenen om te investeren in machines, opslag of personeel</span></div>
 <div class="grid">
  <div class="card"><div class="mut">Kredietlimiet</div><div class="kpi">${eur(o.lim)}</div>${pbar(o.d/Math.max(o.lim,1)*100,o.d/o.lim>0.8?'b':o.d/o.lim>0.5?'w':'g')}<div class="mut">Gebruikt: ${eur(o.d)} · beschikbaar ${eur(Math.max(0,o.lim-o.d))}</div><p class="mut">Je limiet groeit met je reputatie en de waarde van je machines en investeringen.</p></div>
  <div class="card"><h3>Nieuwe lening</h3>
   <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(min(100%,140px),1fr));margin-top:6px">
    <label class="f">Bedrag<select id="lAmt">${amts.map(a=>`<option value="${a}" ${b.amt===a?'selected':''}>${eur(a)}</option>`).join('')}</select></label>
    <label class="f">Looptijd<select id="lWk">${[[26,'26 weken (½ jaar)'],[52,'52 weken (1 jaar)'],[104,'104 weken (2 jaar)']].map(([w,l])=>`<option value="${w}" ${b.wk===w?'selected':''}>${l}</option>`).join('')}</select></label>
   </div>
   <table style="margin-top:8px"><tbody><tr><td>Rente per jaar</td><td class="n"><b>${pct(o.rate)}</b></td></tr><tr><td>Aflossing per week</td><td class="n"><b>${eur(o.pay)}</b></td></tr><tr><td>Totaal terug te betalen</td><td class="n">${eur(o.pay*b.wk)}</td></tr><tr><td>Waarvan rente</td><td class="n">${eur(o.pay*b.wk-b.amt)}</td></tr></tbody></table>
   ${o.ok?'':`<div class="wl bad">⚠︎ ${o.why}</div>`}
   <button class="p" style="margin-top:8px;width:100%" data-a="loan" ${o.ok?'':'disabled'}>Lening aanvragen</button>
   <p class="mut">Korter lenen = lagere rente. Een hoge reputatie en weinig schuld geven je betere voorwaarden.</p>
  </div>
 </div>
 <div class="sec"><h2>Lopende leningen</h2></div>
 ${S.loans.length?`<div class="grid">${S.loans.map((l,i)=>`<div class="card"><div class="row sp"><h3>${eur(l.amt)}${l.nood?' · noodkrediet':''}</h3><span class="chip">${l.rate?pct(l.rate):''}</span></div><div class="mut">Nog ${l.left} van ${l.wk||52} weken · ${eur(l.pay)} per week</div>${pbar((1-l.left/(l.wk||52))*100,'g')}<div class="mut">Nog te betalen: ${eur(l.pay*l.left)}</div><button style="margin-top:8px" data-a="payoff" data-i="${i}" ${S.cash<payoffCost(l)?'disabled':''}>Vervroegd aflossen ${eur(payoffCost(l))}</button>${lack(payoffCost(l))}</div>`).join('')}</div>`:'<div class="card mut">Je hebt geen lopende leningen.</div>'}`;
};
V.bonussen=()=>{
 const act=Object.keys(ITEMS).filter(k=>S.boost[k]);
 return`<div class="sec"><h2>Dagelijkse beloning</h2><span class="mut">Reeks: ${dailyReady()&&S.daily.last!==yesterday()?0:S.daily.streak} ${S.daily.streak===1?'dag':'dagen'}</span></div>
 <div class="card">${dailyHTML()}${dailyReady()?'<button class="p glow" style="width:100%;margin-top:10px" data-a="daily">Ophalen</button>':''}</div>
 ${S.crate?`<div class="card ready glow" style="margin-top:12px"><div class="row sp"><h3>Verrassingspakket</h3><button class="y" data-a="crate">Openen</button></div><div class="mut">Wat zou erin zitten?</div></div>`:''}
 <div class="sec"><h2>Actieve bonussen</h2></div>
 <div class="card">${act.length?`<div class="row">${act.map(bchip).join('')}</div>`:'<span class="mut">Geen actieve bonussen. Activeer er hieronder een.</span>'}</div>
 <div class="sec"><h2>Mijn bonussen</h2><span class="mut">Verdien ze met dagbeloningen, niveaus, missies en pakketten</span></div>
 <div class="grid">${Object.keys(ITEMS).map(k=>{const it=ITEMS[k],n=S.inv[k]||0;return`<div class="card" style="display:flex;gap:12px;align-items:center">${itemIcon(k,48)}<div style="flex:1"><div class="row sp"><h3>${it.n}</h3><b>×${n}</b></div><div class="mut">${it.d}${it.days?` (${it.days} speeldagen)`:''}</div>${S.boost[k]?`<div class="wl ok">Actief: nog ${S.boost[k]} dag(en)</div>`:''}<button style="margin-top:6px" class="${n?'p':''}" data-a="use" data-k="${k}" ${n?'':'disabled'}>Activeren</button></div></div>`}).join('')}</div>`;
};
V.doelen=()=>`<div class="sec"><h2>Missies</h2><span class="mut">Niveau ${S.lvl} · ${num(S.xp)} / ${num(xpNeed(S.lvl))} XP</span></div>${missionsCard()}<div class="sec"><h2>Ontgrendelingen</h2></div><div class="card">${UNL.filter(u=>u.l>1).map(u=>`<div style="padding:8px 0;border-bottom:2px dashed var(--line)"><b class="${S.lvl>=u.l?'ok':''}">${S.lvl>=u.l?'✓':'🔒'} Niveau ${u.l}</b><div class="mut">${unlockList(u).join(' · ')}</div></div>`).join('')}</div><div class="sec"><h2>Doelen</h2><span class="mut">${Object.keys(S.ach).length}/${ACH.length} behaald</span></div>
 <div class="card">${ACH.map(a=>`<div class="row sp" style="padding:6px 0;border-bottom:1px solid var(--line)"><span class="${S.ach[a.id]!==undefined?'ok':''}">${S.ach[a.id]!==undefined?'✓':'○'} ${a.n}</span><span class="mut">${a.r?'+'+eur(a.r):'eindoel'}</span></div>`).join('')}</div>
 <div class="sec"><h2>Volgende generatie</h2><span class="mut">Generatie ${S.legacy.gen} · ${S.legacy.pts} erfgoedpunten</span></div>
 <div class="card"><p class="mut" style="margin-top:0">Geef de zaak door en begin opnieuw met een blijvend voordeel: elk erfgoedpunt geeft +1% op alle prijzen en ${eur(1000)} extra startkapitaal. Je verdient 1 punt per ${eur(50000)} omzet en 1 punt per niveau boven 9. Er is geen maximumniveau: je kiest zelf wanneer je doorgeeft.</p>${S.legacy.pts?`<div class="ok">Nu actief: +${Math.min(50,S.legacy.pts)}% op alle prijzen.</div>`:''}<div style="margin:6px 0">Bij overdracht nu: <b>${legacyGain()} punten</b></div>${S.lvl>=10?`<button class="p" data-a="gen" ${legacyGain()<1?'disabled':''}>Zaak doorgeven</button><div class="wl mut">Je kiest zelf wanneer. Hoe langer je doorspeelt, hoe meer punten.</div>`:`<button disabled>🔒 Vanaf niveau 10</button>`}</div>
 <div class="sec"><h2>Statistieken</h2></div>
 <div class="card"><table><tbody><tr><td>Opdrachten afgewerkt</td><td class="n">${S.stats.done}</td></tr><tr><td>Totale omzet</td><td class="n">${eur(S.stats.rev)}</td></tr><tr><td>Te laat geleverd</td><td class="n">${S.stats.late}</td></tr><tr><td>Gebroken platen</td><td class="n">${S.stats.broken}</td></tr><tr><td>Restauraties</td><td class="n">${S.stats.resto}</td></tr><tr><td>Dagen gespeeld</td><td class="n">${S.day}</td></tr></tbody></table>
 <div class="row" style="margin-top:10px"><button data-a="save">Bewaren</button><button data-a="new">Nieuw spel</button></div></div>`;
V.uitleg=()=>`<div class="sec"><h2>Hoe speel je?</h2></div>
 <div class="card help">
 <p><b>Doel:</b> bouw je kleine atelier uit tot een meester-steenhouwerij met reputatie 90 en € 250.000 in kas.</p>
 <p><b>De kringloop:</b> aanvragen aannemen → steen inkopen → stappen afwerken op machines en met de hand → leveren en betaald worden → investeren in machines, mensen en veiligheid.</p>
 <p><b>Tijd:</b> een werkdag heeft 8 uur (10 met overuren). In het weekend wordt er niet gewerkt, maar deadlines lopen door. Lonen betaal je elke werkdag, huur en leningen op maandag.</p>
 <p><b>Productie:</b> elke opdracht gaat stap voor stap. Elke opdracht krijgt eerst één vakman, en bovenaan krijgt voorrang. Wie dan nog vrij is, helpt mee aan een grote klus: tot drie mensen samen. Bij machinewerk heeft elke helper een eigen vrije machine nodig. Een machine of vakman die vastzit, zie je in de status.</p>
 <p><b>Kwaliteit:</b> hangt af van de vaardigheid van de vakman, het niveau en de conditie van de machine en vermoeidheid. Boven 70% krijg je een bonus, onder 45% klaagt de klant.</p>
 <p><b>Zelf aan de slag:</b> moet een opdracht gefrijnd, gegraveerd of gepolijst worden, dan kun je dat bij Productie één keer zelf doen. Op hogere niveaus krijg je moeilijkere motieven, die meer XP geven. Goed gedaan geeft tot ${HAND_MAX} extra kwaliteit. Lukt het niet, dan verlies je niets.</p>
 <p><b>Concurrent:</b> bij aanbestedingen bied je tegen Van Rompaey op. De laagste prijs wint, maar een goede naam telt mee. Win er genoeg, dan kun je hem overnemen of vrede sluiten. Vakmensen die jij hebt opgeleid, laten zich niet wegkapen.</p>
 <p><b>Moeilijkheid:</b> de eerste drie niveaus zijn rustig. Daarna onderhandelen klanten scherper (tot 6% lagere prijzen vanaf niveau 9) en stijgt je huur met ${eur(RENT_STEP)} per week per niveau. Een goede reputatie en vaste klanten maken dat weer goed.</p>
 <p><b>Noodkrediet:</b> zak je onder −€ 15.000, dan redt de bank je één keer, tegen strenge voorwaarden.</p>
 <p><b>Privacy:</b> je spel blijft op je eigen toestel en we verzamelen niets. <a href="privacy.html">Lees de privacyverklaring</a>.</p>
 ${isNative()?'<p><b>Bewaren:</b> je spel wordt vanzelf bewaard op je toestel, en '+cloudTxt()+'.</p>':'<p><b>Als app:</b> via Meer → Als app zet je het spel op je startscherm. Dan speel je ook zonder internet.</p>'}
 <p><b>Leerlingen:</b> een leerling kost weinig loon. Koppel die bij Personeel aan een meester (vaardigheid 4 of meer) en het vak wordt 2,5 keer zo snel geleerd. Bij vaardigheid 3 volgt de meesterproef. Wie slaagt, blijft je trouw.</p>
 <p><b>Materiaal:</b> bij het zagen gaat ${Math.round((waste()-1)*100)}% verloren. Platen kunnen breken, vooral marmer en zandsteen. Een bovenloopkraan en ervaren zagers helpen.</p>
 <p><b>Grote projecten:</b> vanaf niveau 10 vraagt een stad of kerk je voor een groot gebouw. Je werkt in fases, krijgt een voorschot en wordt per fase betaald. Is alles op tijd klaar, dan krijg je een bonus van 25%.</p>
 <p><b>Gezondheid:</b> stof schaadt je vakmensen. In het weekend herstellen ze een beetje, met verlof veel sneller. Zonder afzuiging, natbewerking en beschermingsmiddelen gaat het sneller achteruit dan ze herstellen.</p>
 </div>
 <div class="sec"><h2>Bewerkingen in het echt</h2></div>
 <div class="card help"><dl>
 <dt>Zagen</dt><dd>Platen en blokken worden met een diamantzaag op een brug op maat gezaagd, meestal nat om stof en hitte te beperken.</dd>
 <dt>Randafwerking</dt><dd>De zichtbare kanten worden recht, schuin (facet) of rond geslepen.</dd>
 <dt>Zoeten en polijsten</dt><dd>Steeds fijner schuren: gezoet is mat en zacht, gepolijst is glanzend als een spiegel.</dd>
 <dt>Frijnen</dt><dd>Typisch voor arduin: met een beitel fijne evenwijdige groefjes kappen. Vakwerk met de hand.</dd>
 <dt>Boucharderen</dt><dd>Met een hamer met puntjes een ruw, stroef oppervlak maken. Goed voor buiten en trappen.</dd>
 <dt>Vlammen</dt><dd>Een vlam laat de toplaag van graniet afspringen. Ruw en antislip.</dd>
 <dt>Draaien</dt><dd>Een blok steen draait rond terwijl een beitel of diamantschijf er een zuil, baluster of vaas uit haalt.</dd>
 <dt>Graveren</dt><dd>Letters en motieven inbrengen, met zandstraal, CNC of beitel. Nodig voor grafmonumenten en gedenkplaten.</dd>
 <dt>Kwartsstof</dt><dd>Zandsteen, kwartsiet en graniet bevatten veel kwarts. Het fijne stof kan longziekte (silicose) veroorzaken. Natbewerking, afzuiging en FFP3-maskers beschermen je team.</dd>
 </dl></div>
 <div class="sec"><h2>Tips om te starten</h2></div>
 <div class="card help"><p>1. Neem de eenvoudige arduin-opdrachten aan: die kun je meteen maken.</p><p>2. Tik op Bestel wat ik nodig heb (bij Voorraad of Productie) om ontbrekende steen meteen te bestellen. Arduin komt van de groeve in Henegouwen: dat is het goedkoopst.</p><p>Bij een offerte is +10% bijna altijd veilig. +35% lukt vooral bij vaste klanten of met een hoge reputatie.</p><p>3. Je zaag wordt snel de bottleneck: upgrade hem of koop een tweede.</p><p>Hou altijd een buffer van minstens 8 werkdagen in kas (zie Financiën): te snel uitbreiden is de snelste weg naar een faillissement.</p><p>4. Investeer vroeg in beschermingsmiddelen (€ 1.200): goedkoop en het voorkomt boetes.</p><p>5. Wil je grafmonumenten maken? Koop een graveerkast en neem een graveur aan. In oktober (voor Allerheiligen) zijn ze veel gevraagd.</p><p class="mut">Prijzen en tijden zijn vereenvoudigd voor het spel.</p></div>`;

function render(force){
 header();
 const ae=document.activeElement;
 if(!force&&(interacting||(ae&&$('#main').contains(ae)&&/INPUT|SELECT|TEXTAREA/.test(ae.tagName))))return;
 const html=tutCard()+V[S.tab]();
 if(html===lastHTML&&!force)return;
 lastHTML=html;
 const y=window.scrollY;
 $('#main').innerHTML=html;
 window.scrollTo(0,y);
 if(S.tab==='overzicht')chart('c1',S.hist);
 if(S.tab==='financien')chart('c2',S.hist);
}
