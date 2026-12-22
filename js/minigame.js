/* Steenhouwerij Manager – minigame.js
 * Zelf aan het werk: frijnen (ritme) en graveren (lijn volgen). Levert enkel extra kwaliteit op, nooit een straf.
 * Klassiek script: deelt de globale scope met de andere bestanden in js/ (zie index.html voor de volgorde).
 */
const HAND_MAX=10,STROKES=10;
const HANDS={
 frijnen:{b:'Zelf frijnen',t:'Zelf frijnen',u:`Tik op <b>Slag!</b> als de beitel in het groene vlak zit. Je maakt ${STROKES} groeven, en het gaat steeds sneller.`},
 graveren:{b:'Zelf graveren',t:'Zelf graveren',u:'Volg de stippellijn met je vinger. Hoe nauwkeuriger, hoe mooier. Loslaten en verdergaan mag.'}
};
/* Per opdracht en per bewerking mag je één keer zelf aan de slag, zolang die stap nog niet klaar is. */
const handSteps=j=>[...new Set(j.steps.slice(j.si))].filter(s=>HANDS[s]&&(j.hand||{})[s]===undefined);
const handBonus=j=>Math.min(HAND_MAX,Object.values(j.hand||{}).reduce((a,s)=>a+Math.round(s/100*HAND_MAX),0));
const jobQuality=j=>clamp((j.qw?j.qa/j.qw:60)+handBonus(j),0,100);
/* 100 punten binnen 5% van het doel, daarna snel minder. */
const strokePts=err=>Math.round(clamp(100-(Math.abs(err)-0.05)*450,0,100));
/* Score voor het volgen van een lijn: hoeveel van de lijn is geraakt, en hoe dicht zat je erbij? (maten in beeldpunten, 320 breed) */
function traceScore(guide,drawn){
 if(!drawn.length)return{cover:0,score:0};
 const near=(p,list)=>list.reduce((m,q)=>Math.min(m,Math.hypot(p[0]-q[0],p[1]-q[1])),1e9);
 const cover=guide.filter(g=>near(g,drawn)<=13).length/guide.length;
 const avg=drawn.reduce((a,p)=>a+Math.min(40,near(p,guide)),0)/drawn.length;
 return{cover,score:Math.round(100*cover*clamp(1-(avg-4)/14,0,1))};
}
/* Motieven als lijst van punten op een tegel van 320 × 220. */
const line=(pts,n)=>{const o=[];for(let i=0;i<pts.length-1;i++)for(let k=0;k<n;k++)o.push([0,1].map(a=>pts[i][a]+(pts[i+1][a]-pts[i][a])*k/n));o.push(pts[pts.length-1]);return o};
const curve=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
const MOTIF={
 hart:()=>curve(110,t=>{const a=t*2*Math.PI;return[160+5.2*16*Math.sin(a)**3,100-5.2*(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))]}),
 ster:()=>line(Array.from({length:11},(_,i)=>{const a=-Math.PI/2+i*Math.PI/5,r=i%2?40:92;return[160+r*Math.cos(a),116+r*Math.sin(a)]}),11),
 golf:()=>curve(110,t=>[36+248*t,110-52*Math.sin(t*4*Math.PI)]),
 blad:()=>curve(110,t=>{const a=t*2*Math.PI;return[160+118*Math.cos(a),110-70*Math.sin(a)*Math.abs(Math.sin(a/2))]}),
 krul:()=>curve(110,t=>{const a=t*4.4*Math.PI,r=14+74*t;return[160+r*Math.cos(a)*1.2,110+r*Math.sin(a)]})
};
function finishHand(j,step,score){
 j.hand=Object.assign({},j.hand,{[step]:score});
 const q=Math.round(score/100*HAND_MAX),xp=Math.round(score/10);
 cnt('hand');if(score>=95)cnt('handtop');if(xp)gainXP(xp);
 log(`Jij deed zelf het ${OPS[step].n.toLowerCase().replace(' (hand)','')} voor ${j.client}: score ${score}, +${q} kwaliteit.`,'ok');
 return{q,xp};
}
let mini=null;
function openHand(jid,step){
 const j=S.jobs.find(x=>x.id===jid);if(!j||modalOpen||!handSteps(j).includes(step))return;
 modalOpen=true;/* zet de tijd stil; andere vensters wachten in de rij */
 mini={j,step,started:false,over:false,pts:[],dpr:Math.min(3,window.devicePixelRatio||1)};
 const h=HANDS[step];
 $('#modal').innerHTML=`<div class="modalbg"><div class="modal mini" role="dialog" aria-modal="true" aria-label="${h.t}"><h2>${h.t}</h2><p class="mut" id="mnTxt" style="text-align:center;margin:0 0 8px">${h.u}</p><canvas id="mnC"></canvas><div class="row" id="mnBtns" style="margin-top:12px"></div></div></div>`;
 const c=$('#mnC');c.width=320*mini.dpr;c.height=(step==='frijnen'?250:220)*mini.dpr;mini.c=c;mini.x=c.getContext('2d');mini.x.scale(mini.dpr,mini.dpr);
 step==='frijnen'?startFrijnen():startGraveren();
}
function miniButtons(list){
 const b=$('#mnBtns');b.innerHTML=list.map((x,i)=>`<button class="${x.p?'p':''}" data-n="${i}">${x.l}</button>`).join('');
 b.querySelectorAll('button').forEach(el=>{const x=list[+el.dataset.n];
  if(x.fast){el.addEventListener('pointerdown',e=>{e.preventDefault();x.f()});el.addEventListener('click',e=>{if(e.detail===0)x.f()})}
  else el.onclick=x.f});
}
function closeHand(){if(mini&&mini.over&&Date.now()-mini.end<600)return;/* geen snelle dubbele tik */mini=null;nextModal();render(true)}
/* Stoppen voor je begint kost niets; daarna telt wat je gedaan hebt. */
function stopHand(){if(!mini)return;if(!mini.started)return closeHand();endHand()}
function endHand(){
 if(!mini||mini.over)return;mini.over=true;mini.end=Date.now();
 const {j,step}=mini,score=step==='frijnen'?Math.round(mini.pts.reduce((a,p)=>a+p.v,0)/STROKES):traceScore(mini.guide,mini.pts).score;
 const r=finishHand(j,step,score),st=score>=85?3:score>=60?2:1;
 step==='frijnen'?drawFrijnen(0):drawGraveren();
 $('#mnTxt').innerHTML=`<span class="stars" style="font-size:30px">${STAR(st)}</span><br><b style="color:var(--ink);font-size:18px">Score ${score}: ${r.q?`+${r.q} kwaliteit`:'geen extra kwaliteit'}${r.xp?` en +${r.xp} XP`:''}</b><br>${score>=95?'Meesterwerk!':score>=85?'Prachtig werk!':score>=60?'Mooi gedaan.':'Oefening baart kunst. Je team maakt het netjes af.'}`;
 miniButtons([{l:'Klaar',p:1,f:closeHand}]);$('#mnBtns button').focus();
 sound(st===3?'lvl':'done');if(score>=95)confetti();
}
function slab(x,h,mat){
 x.clearRect(0,0,320,h);x.fillStyle=MATS[mat].c;x.beginPath();x.roundRect?x.roundRect(0,0,320,h,16):x.rect(0,0,320,h);x.fill();
 /* vaste spikkels, zodat de steen niet flikkert */
 for(let i=0;i<90;i++){x.fillStyle=i%2?'#ffffff1c':'#0000001c';x.fillRect((i*73.7)%316,(i*41.3)%(h-4),2.5,2.5)}
}
const lightStone=m=>['marmer','kalksteen','zandsteen','travertijn','onyx','kwartsiet'].includes(m);

/* ---- Frijnen ---- */
function newTarget(){mini.target=R(0.2,0.8);mini.t0=performance.now()}
/* Plaats van de beitel (0–1): gaat heen en weer en versnelt per slag. */
const chiselAt=now=>0.5-0.5*Math.cos((now-mini.t0)/1000*(1.9+mini.pts.length*0.17)*(RM()?0.7:1));
function startFrijnen(){
 newTarget();miniButtons([{l:'Slag!',p:1,fast:1,f:strike},{l:'Stoppen',f:stopHand}]);$('#mnBtns button').focus();
 const step=now=>{if(!mini||mini.over||mini.step!=='frijnen')return;drawFrijnen(now);requestAnimationFrame(step)};requestAnimationFrame(step);
}
function strike(){
 if(!mini||mini.over)return;mini.started=true;
 const err=chiselAt(performance.now())-mini.target,v=strokePts(err);mini.pts.push({err,v});sound(v>=90?'coin':'tik');
 if(mini.pts.length>=STROKES)return endHand();
 newTarget();
}
function drawFrijnen(now){
 const x=mini.x,H=184;slab(x,H,mini.j.mat);
 const dark=lightStone(mini.j.mat),w=300/STROKES;
 mini.pts.forEach((p,i)=>{for(let k=0;k<4;k++){const gx=14+i*w+k*w/4,o=p.err*34*(k%2?1:-0.6);x.strokeStyle=dark?'#00000066':'#ffffff88';x.lineWidth=2;x.beginPath();x.moveTo(gx+o,12);x.lineTo(gx-o,H-12);x.stroke()}
  x.fillStyle=p.v>=90?'#12b886':p.v>=50?'#fcc419':'#ff6b4a';x.beginPath();x.arc(14+i*w+w*0.38,H-3,3,0,7);x.fill()});
 x.clearRect(0,H,320,70);
 const y=208,bx=v=>12+v*296;
 x.fillStyle='#f3e6c8';x.beginPath();x.rect(12,y,296,22);x.fill();
 if(mini.over)return;
 x.fillStyle='#ffd43b';x.fillRect(bx(mini.target-0.13),y,296*0.26,22);
 x.fillStyle='#12b886';x.fillRect(bx(mini.target-0.05),y,296*0.1,22);
 const cx=bx(chiselAt(now));
 x.fillStyle='#2b2140';x.fillRect(cx-3,y-8,6,38);x.beginPath();x.moveTo(cx-9,y-14);x.lineTo(cx+9,y-14);x.lineTo(cx,y);x.fill();
}

/* ---- Graveren ---- */
function startGraveren(){
 mini.guide=MOTIF[pick(Object.keys(MOTIF))]();mini.lines=[];
 miniButtons([{l:'Stoppen',f:stopHand}]);drawGraveren();
 const c=mini.c,at=e=>{const b=c.getBoundingClientRect();return[(e.clientX-b.left)/b.width*320,(e.clientY-b.top)/b.height*220]};
 let on=false;
 const add=p=>{
  const l=mini.lines[mini.lines.length-1],q=l[l.length-1];
  /* tussenpunten, zodat een snelle beweging geen gaten geeft */
  const n=q?Math.ceil(Math.hypot(p[0]-q[0],p[1]-q[1])/5):1;if(q&&n<1)return;
  for(let i=1;i<=n;i++){const m=q?[q[0]+(p[0]-q[0])*i/n,q[1]+(p[1]-q[1])*i/n]:p;l.push(m);mini.pts.push(m)}
 };
 c.addEventListener('pointerdown',e=>{if(!mini||mini.over)return;e.preventDefault();c.setPointerCapture?.(e.pointerId);on=true;if(!mini.started){mini.started=true;miniButtons([{l:'Klaar',p:1,f:stopHand}])}mini.lines.push([]);add(at(e));drawGraveren()});
 c.addEventListener('pointermove',e=>{if(!on||!mini||mini.over)return;for(const v of(e.getCoalescedEvents?.()||[]).concat(e))add(at(v));drawGraveren()});
 const up=()=>{if(!on)return;on=false;if(mini&&!mini.over&&traceScore(mini.guide,mini.pts).cover>=0.98)endHand()};
 c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);
}
function drawGraveren(){
 const x=mini.x,dark=lightStone(mini.j.mat);slab(x,220,mini.j.mat);x.lineCap=x.lineJoin='round';
 const path=l=>{x.beginPath();l.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));if(l.length===1)x.lineTo(l[0][0]+0.1,l[0][1]);x.stroke()};
 x.strokeStyle=dark?'#00000040':'#ffffff55';x.lineWidth=18;path(mini.guide);
 x.strokeStyle=dark?'#2b2140':'#ffffff';x.lineWidth=2;x.setLineDash([2,8]);path(mini.guide);x.setLineDash([]);
 mini.lines.forEach(l=>{x.strokeStyle='#00000066';x.lineWidth=8;path(l);x.strokeStyle='#fcc419';x.lineWidth=4;path(l)});
}
