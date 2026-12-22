/* Steenhouwerij Manager – modal.js
 * Pop-upvensters.
 * Klassiek script: deelt de globale scope met de andere bestanden in js/ (zie index.html voor de volgorde).
 */
let modalOpen=false,modalQ=[];
function showModal(t,html,btns,cls){modalQ.push({t,html,btns,cls});if(!modalOpen)nextModal()}
function nextModal(){
 const m=modalQ.shift();if(!m){modalOpen=false;$('#modal').innerHTML='';return}
 modalOpen=true;
 $('#modal').innerHTML=`<div class="modalbg"><div class="modal" role="dialog" aria-modal="true"><h2>${m.t}</h2>${m.html}<div class="row ${m.cls==='offer'?'offer':''}" style="margin-top:14px">${m.btns.map((b,i)=>`<button class="${b.p?'p':''}" data-mi="${i}">${b.l}</button>`).join('')}</div></div></div>`;
 $('#modal').querySelectorAll('[data-mi]').forEach(el=>el.onclick=()=>{const b=m.btns[+el.dataset.mi];if(b.f)b.f();nextModal();render(true)});
}
