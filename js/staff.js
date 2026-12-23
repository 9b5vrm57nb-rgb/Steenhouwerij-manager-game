/* Steenhouwerij Manager – staff.js
 * Het scherm Personeel: compacte rijen die je opentikt voor de details.
 * Klassiek script: deelt de globale scope met de andere bestanden in js/ (zie index.html voor de volgorde).
 */
let openP='';/* welke rij staat open; enkel voor het scherm, dus niet in S */
/* Eén rij: k = sleutel, n = naam, s = regel eronder, r = wat rechts staat, body = details (functie). */
function pRow(k,n,s,r,body,col,pic){
 const on=openP===k;
 return`<div class="card pp"${col?` style="border-color:${col};box-shadow:0 4px 0 ${col}"`:''}><button class="ph" data-a="pOpen" data-k="${k}" aria-expanded="${on}">${pic||''}<span class="pn"><b>${n}</b>${s}</span>${r}<span class="chev" aria-hidden="true">▼</span></button>${on?`<div class="pb">${body()}</div>`:''}</div>`;
}
const skChips=w=>Object.entries(w.sk).filter(([k,v])=>v>0).map(([k,v])=>`<span class="chip">${SKN[k]} ${'●'.repeat(v)}${'○'.repeat(5-v)}</span>`).join(' ');
/* Wat moet je over deze vakman nu weten? */
function workerNote(w){
 if(w.off>0)return[`${esc(w.why)}, nog ${w.off} ${w.off===1?'dag':'dagen'}`,'warn'];
 if(proofState(w)==='klaar')return['Klaar voor de meesterproef!','ok'];
 if(w.health<60)return['Gezondheid laag: geef verlof','warn'];
 if(w.morale<30)return['Ongelukkig: opslag of verlof helpt','warn'];
 if(w.fat>60)return['Oververmoeid: geef verlof','warn'];
 const m=masterOf(w);if(m)return[`In de leer bij ${esc(m.name)}`,''];
 const top=Object.entries(w.sk).filter(([k,v])=>v>0).sort((a,b)=>b[1]-a[1]).slice(0,2);
 return[top.map(([k,v])=>`${SKN[k]} ${v}`).join(' · ')||'Nog geen vaardigheden',''];
}
function workerRow(w){
 const [t,c]=workerNote(w);
 return pRow('w'+w.id,`${esc(w.name)}${w.loyal?' <span style="color:#e64980" title="Trouw">♥︎</span>':''}`,`<small>${esc(w.role)}</small><small class="${c}">${t}</small>`,
  `<span class="mini3" role="img" aria-label="Moraal ${Math.round(w.morale)}, vermoeidheid ${Math.round(w.fat)}, gezondheid ${Math.round(w.health)}">${pbar(w.morale,condC(w.morale))}${pbar(w.fat,w.fat>60?'b':w.fat>35?'w':'g')}${pbar(w.health,condC(w.health))}</span>`,()=>`
  <div class="row" style="margin:8px 0 4px">${w.loyal?'<span class="chip" style="background:#e64980;color:#fff">♥︎ Trouw</span>':''}${trChip(w)}${skChips(w)||'<span class="mut">Nog geen vaardigheden</span>'}</div>${w.trait?`<div class="wl mut">${TRAITS[w.trait].d}</div>`:''}
  ${personInfo(w)}
  ${mentorBlock(w)}
  <div class="mut">Loon ${eur(w.wage)}/dag (marktconform ${eur(fair(w))})</div>
  <div class="mut">Moraal ${Math.round(w.morale)}</div>${pbar(w.morale,condC(w.morale))}
  <div class="mut">Vermoeidheid ${Math.round(w.fat)}</div>${pbar(w.fat,w.fat>60?'b':w.fat>35?'w':'g')}
  <div class="mut">Gezondheid ${Math.round(w.health)}</div>${pbar(w.health,condC(w.health))}
  <div class="row" style="margin-top:6px"><select id="tr${w.id}" aria-label="Opleiding kiezen">${Object.keys(SKN).filter(k=>w.sk[k]<5).map(k=>`<option value="${k}">${SKN[k]} → ${w.sk[k]+1} (${eur(600+w.sk[k]*400)})</option>`).join('')}</select><button data-a="trainSel" data-id="${w.id}">Opleiding</button></div>
  <div class="row" style="margin-top:6px"><button data-a="raise" data-id="${w.id}">Opslag +10%</button><button data-a="rest" data-id="${w.id}" ${w.off>0?'disabled':''}>2 dagen verlof</button><button data-a="fire" data-id="${w.id}">Ontslaan</button></div>`,'',`<span class="pf">${face(w,46)}</span>`);
}
function sellerRow(){
 const of=S.office;
 if(!of.hired)return pRow('o-verkoper','Verkoper','<small>Nog niet in dienst</small>',`<b>${eur(1500)}</b>`,()=>`<p class="mut">Een verkoper maakt elke werkdag offertes, neemt opdrachten aan die je kunt maken en bestelt de steen die nodig is. Je kiest zelf de prijsstrategie en hoeveel opdrachten tegelijk. Loon ${eur(260)}/werkdag.</p><button class="p" data-a="ofHire" ${S.cash<1500?'disabled':''}>Aannemen</button>${lack(1500)}`);
 return pRow('o-verkoper',esc(of.name),`<small>Verkoper · niveau ${of.lvl}</small>${of.on?'':'<small class="warn">Gepauzeerd</small>'}`,'',()=>`<p class="mut">Maakt offertes en neemt opdrachten aan, ${of.buy?'en bestelt de steen die nodig is':'zonder steen te bestellen'}. Loon ${eur(of.wage)}/werkdag.</p>
  <div class="mut">${of.st.won} deals gesloten · ${of.st.lost} klanten afgehaakt · ${eur(of.st.val)} binnengehaald</div>
  <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(min(100%,140px),1fr));margin-top:8px">
   <label class="f">Status<select id="ofOn"><option value="1" ${of.on?'selected':''}>Aan het werk</option><option value="0" ${of.on?'':'selected'}>Gepauzeerd</option></select></label>
   <label class="f">Prijsstrategie<select id="ofMk">${[[-0.1,'Korting −10%'],[0,'Vraagprijs'],[0.1,'+10%'],[0.2,'+20%'],[0.35,'+35%']].map(([v,l])=>`<option value="${v}" ${of.mk===v?'selected':''}>${l}</option>`).join('')}</select></label>
   <label class="f">Max. opdrachten tegelijk<select id="ofMax">${[2,3,4,5,6,8,10,12].map(v=>`<option ${of.max===v?'selected':''}>${v}</option>`).join('')}</select></label>
   <label class="f">Steen bestellen<select id="ofBuy"><option value="1" ${of.buy?'selected':''}>Ja, automatisch</option><option value="0" ${of.buy?'':'selected'}>Nee, doe ik zelf</option></select></label>
  </div>
  <button style="margin-top:8px" data-a="ofFire">Ontslaan</button>`,'#74c0fc');
}
function officeRow(k){
 const o=OFFICE[k],s=S.staff[k]||{};
 if(s.hired)return pRow('o-'+k,esc(s.name),`<small>${o.n} · niveau ${s.lvl}</small>`,'',()=>`<p class="mut">${o.d}</p><div class="mut">Loon ${eur(s.wage)}/werkdag${s.lvl>1?` · effect +${(s.lvl-1)*20}% door ervaring`:''}</div><div class="row" style="margin-top:8px">${o.opt?`<button data-a="stOpt" data-k="${k}">${o.opt}: ${s.auto!==false?'aan':'uit'}</button>`:''}<button data-a="stFire" data-k="${k}">Ontslaan</button></div>`,o.c);
 const lk=S.lvl<o.lvl,blocked=o.need&&!has(o.need);
 return pRow('o-'+k,o.n,`<small>${lk?`🔒 Vanaf niveau ${o.lvl}`:'Nog niet in dienst'}</small>`,`<b>${eur(o.hire)}</b>`,()=>`<p class="mut">${o.d}</p><div class="mut">Loon ${eur(o.wage)}/werkdag</div><button class="p" style="margin-top:8px" data-a="stHire" data-k="${k}" ${lk||blocked||S.cash<o.hire?'disabled':''}>Aannemen</button>${lk?`<div class="wl why">Vanaf niveau ${o.lvl}</div>`:blocked?'<div class="wl why">Eerst een verkoper nodig</div>':lack(o.hire)}`);
}
V.personeel=()=>{
 const ofCost=(S.office.hired?S.office.wage:0)+Object.keys(S.staff).filter(has).reduce((a,k)=>a+S.staff[k].wage,0);
 return`<div class="sec"><h2>Team</h2><span class="mut">Loonkost ${eur(S.workers.reduce((a,w)=>a+w.wage,0))}/werkdag</span></div>
 <p class="mut" style="margin:0 0 8px">Tik op een naam voor meer. De balkjes: moraal, vermoeidheid, gezondheid.</p>
 <div class="plist">${S.workers.map(workerRow).join('')||'<div class="card">Je hebt geen vakmensen. Neem hieronder iemand aan.</div>'}</div>
 <div class="sec"><h2>Kandidaten</h2><span class="mut">Nieuwe kandidaten elke maandag · rekrutering € 300</span></div>
 <div class="grid">${S.cands.map(c=>`<div class="card"><div class="row" style="gap:12px;flex-wrap:nowrap">${face(c,52)}<div style="flex:1"><h3 style="margin:0">${esc(c.name)}</h3><span class="mut">${esc(c.role)} · ${num(+c.age||30)} jaar</span></div></div><div class="row" style="margin:4px 0">${trChip(c)}${skChips(c)||'<span class="mut">Nog geen ervaring</span>'}</div>${isApp(c)?'<div class="wl">Kan bij jou in de leer bij een meester (vaardigheid 4+).</div>':''}<div class="row sp" style="margin-top:6px"><span class="mut">Vraagt ${eur(c.wage)} per werkdag</span><button class="p" data-a="hire" data-id="${c.id}">Aannemen</button></div></div>`).join('')||'<div class="card">Geen kandidaten deze week.</div>'}</div>
 <div class="sec"><h2>Kantoor</h2><span class="mut">${(S.office.hired?1:0)+Object.keys(OFFICE).filter(has).length}/${Object.keys(OFFICE).length+1} functies · ${eur(ofCost)}/werkdag</span></div>
 <div class="plist">${sellerRow()}${Object.keys(OFFICE).map(officeRow).join('')}</div>${wallCard()}`;
};
