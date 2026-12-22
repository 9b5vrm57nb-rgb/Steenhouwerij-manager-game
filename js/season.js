/* Steenhouwerij Manager – season.js
 * Seizoenen in de tekening van je werkplaats: sneeuw, bloesems, vlaggetjes, bladeren en kerstlichtjes.
 * Klassiek script: deelt de globale scope met de andere bestanden in js/ (zie index.html voor de volgorde).
 */
const SEASONS={
 winter:{n:'winter',sky:['#a5d8ff','#e7f5ff'],sun:'#fff3bf',sr:13},
 lente:{n:'lente',sky:['#91d5ff','#e6fcf5'],sun:'#ffe066',sr:15},
 zomer:{n:'zomer',sky:['#4dabf7','#d0ebff'],sun:'#ffd43b',sr:19},
 herfst:{n:'herfst',sky:['#ffc078','#fff3bf'],sun:'#ff922b',sr:15}
};
/* Maand 0 = januari. */
const seasonOf=m=>m===11||m<2?'winter':m<5?'lente':m<8?'zomer':'herfst';
/* Dingen die uit de lucht vallen (stil als de gebruiker weinig beweging wil). */
function falling(n,H,shape){
 const still=RM();
 return Array.from({length:n},(_,i)=>{const x=(i*61+17)%392+4,y=(i*37)%56+2,d=(4+i%4*0.9).toFixed(1);
  return`<g transform="translate(${x},${still?y:0})">${still?'':`<animateTransform attributeName="transform" type="translate" values="${x},-8;${x+(i%2?12:-12)},${H-14}" dur="${d}s" begin="-${(i*0.7).toFixed(1)}s" repeatCount="indefinite"/>`}${shape(i)}</g>`}).join('');
}
/* Achter het dak: lucht en zon. Voor het dak: versiering. */
function seasonArt(H){
 const m=dateOf(S.day).m,k=seasonOf(m),s=SEASONS[k];
 let front='',fall='';
 if(k==='winter'){
  front='<path d="M0 62 L200 34 L400 62 L400 58 L200 28 L0 58Z" fill="#fff"/><path d="M0 60q12 9 24 0t24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 16 0v-3H0z" fill="#fff"/>';
  fall=falling(16,H,i=>`<circle r="${2+i%3*0.6}" fill="#fff" stroke="#74c0fc55" stroke-width=".6"/>`);
  if(m===11){const c=['#e03131','#fcc419','#12b886','#4dabf7','#f06595'];
   front+=`<path d="M0 67${Array.from({length:20},(_,i)=>`q10 8 20 0`).join('')}" fill="none" stroke="#2b8a3e" stroke-width="1.5"/>`+Array.from({length:20},(_,i)=>`<circle cx="${10+i*20}" cy="72" r="3" fill="${c[i%5]}">${RM()?'':`<animate attributeName="opacity" values="1;.35;1" dur="${1+i%3*0.4}s" repeatCount="indefinite"/>`}</circle>`).join('');
   front+='<g transform="translate(272,64)"><path d="M10 0l9 13h-5l7 10H-1l7-10H1z" fill="#2b8a3e"/><rect x="8" y="23" width="4" height="4" fill="#8d5a2b"/><circle cx="10" cy="0" r="2.6" fill="#ffd43b"/><circle cx="7" cy="12" r="1.6" fill="#e03131"/><circle cx="13" cy="18" r="1.6" fill="#fcc419"/></g>'}
  if(S.frost>0)front+=Array.from({length:18},(_,i)=>`<path d="M${8+i*22} 65l3 ${8+i%3*4} 3-${8+i%3*4}z" fill="#d0ebff" stroke="#74c0fc" stroke-width=".6"/>`).join('');
 }else if(k==='lente'){
  front='<path d="M0 14q34 2 62 16" fill="none" stroke="#8d5a2b" stroke-width="3" stroke-linecap="round"/>'+[[8,14],[22,17],[34,18],[46,24],[58,29],[28,10]].map(([x,y])=>`<g transform="translate(${x},${y})" fill="#faa2c1"><circle cy="-3" r="2.6"/><circle cx="3" r="2.6"/><circle cy="3" r="2.6"/><circle cx="-3" r="2.6"/><circle r="1.7" fill="#ffd43b"/></g>`).join('');
  fall=falling(6,H,()=>'<ellipse rx="3" ry="1.8" fill="#fcc2d7"/>');
 }else if(k==='zomer'){
  const c=['#ff6b4a','#fcc419','#38d9a9','#845ef7'];
  front='<path d="M0 67q200 16 400 0" fill="none" stroke="#5c3b00" stroke-width="1"/>'+Array.from({length:16},(_,i)=>{const x=6+i*25,y=67+7.5*(1-((x+6-200)/200)**2);return`<path d="M${x} ${y.toFixed(1)}h13l-6.5 10z" fill="${c[i%4]}"/>`}).join('');
 }else{
  fall=falling(12,H,i=>`<path d="M0-4q5 4 0 8q-5-4 0-8" fill="${['#e8590c','#f08c00','#c92a2a','#fab005'][i%4]}"/>`);
  front='<g fill="#e8590c"><ellipse cx="288" cy="88" rx="7" ry="6"/><ellipse cx="281" cy="89" rx="6" ry="5" fill="#f76707"/><path d="M286 82l1-4h2v4z" fill="#2b8a3e"/></g>';
 }
 return{k,s,front,fall};
}
