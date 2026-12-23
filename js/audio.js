/* Steenhouwerij Manager – audio.js
 * Al het geluid: effecten, het geluid van de werkplaats en rustige muziek. Alles wordt ter plekke gemaakt, zonder geluidsbestanden.
 * Klassiek script: deelt de globale scope met de andere bestanden in js/ (zie index.html voor de volgorde).
 *
 * S.sound = alles aan of uit, S.vol = {fx, work, mus} van 0 tot 100.
 */
const VOL0={fx:70,work:40,mus:30};
const vol=k=>clamp(Math.round(+(S.vol||{})[k]||0),0,100)/100;
/* Welk geluid hoort bij welke bewerking? */
const OPSOUND={zagen:'zaag',kanten:'slijp',polijsten:'slijp',zoeten:'slijp',frijnen:'beitel',boucharderen:'beitel',kappen:'beitel',beeldhouwen:'beitel',vlammen:'vuur',draaien:'motor',uitsparing:'motor',graveren:'motor'};

/* Maakt de geluidsmotor op een audiocontext (ook bruikbaar om geluid vooraf te berekenen). */
function makeAudio(ac){
 const G=(v,to)=>{const g=ac.createGain();g.gain.value=v;if(to)g.connect(to);return g};
 const comp=ac.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=5;comp.attack.value=0.004;comp.release.value=0.2;
 const out=G(2.4);comp.connect(out);
 /* laatste rem, zodat het nooit kraakt als alles samen klinkt */
 const lim=ac.createDynamicsCompressor();lim.threshold.value=-5;lim.knee.value=2;lim.ratio.value=20;lim.attack.value=0.002;lim.release.value=0.12;out.connect(lim);const end=G(0.8,ac.destination);lim.connect(end);
 const bus={fx:G(0.7,comp),work:G(0.4,comp),mus:G(0.3,G(2.6,comp))};
 /* ruis en galm */
 const noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);{const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 const hall=ac.createConvolver();{const n=Math.floor(ac.sampleRate*1.6),b=ac.createBuffer(2,n,ac.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n)**3}hall.buffer=b}
 const wet={fx:G(0.16,bus.fx),mus:G(0.35,bus.mus)};
 const hallFx=G(1),hallMus=G(1);const hall2=ac.createConvolver();hall2.buffer=hall.buffer;hallFx.connect(hall);hall.connect(wet.fx);hallMus.connect(hall2);hall2.connect(wet.mus);
 const env=(t,a,peak,d,to)=>{const g=G(0,to);g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(0.0002,peak),t+a);g.gain.exponentialRampToValueAtTime(0.0001,t+a+d);return g};
 const tone=(type,f,t,a,peak,d,to)=>{const o=ac.createOscillator();o.type=type;o.frequency.value=f;o.connect(env(t,a,peak,d,to));o.start(t);o.stop(t+a+d+0.05);return o};
 const burst=(t,f,q,peak,d,to,type)=>{const s=ac.createBufferSource();s.buffer=noise;const b=ac.createBiquadFilter();b.type=type||'bandpass';b.frequency.value=f;b.Q.value=q;s.connect(b);b.connect(env(t,0.002,peak,d,to));s.start(t,Math.random()*1.5);s.stop(t+d+0.1)};
 const both=(b,h)=>{const g=G(1,b);g.connect(h);return g};
 const fxOut=both(bus.fx,hallFx),musOut=both(bus.mus,hallMus);
 const bell=(f,t,peak,d,to)=>{[[1,1],[2.01,0.45],[3.02,0.2],[4.23,0.12]].forEach(([m,g])=>tone('sine',f*m,t,0.003,peak*g,d/m**0.6,to))};
 /* Beitel op steen: korte tik, een beetje metaal en een doffe steen eronder. */
 const chisel=(t,power,to,soft)=>{const p=0.92+Math.random()*0.16;burst(t,3800*p,1.1,0.5*power,0.035,to);burst(t,900*p,0.8,0.45*power,0.06,to);tone('sine',2350*p,t,0.001,(soft?0.05:0.13)*power,0.13,to);tone('sine',3610*p,t,0.001,(soft?0.03:0.07)*power,0.08,to);const o=tone('sine',210*p,t,0.002,0.4*power,0.09,to);o.frequency.exponentialRampToValueAtTime(95,t+0.08)};
 const FX={
  coin:t=>{bell(1318.5,t,0.16,0.35,fxOut);bell(1975.5,t+0.07,0.18,0.7,fxOut);burst(t,6500,2,0.05,0.05,fxOut)},
  tik:t=>chisel(t,0.8,fxOut),
  raak:t=>{chisel(t,1,fxOut);bell(1760,t+0.02,0.06,0.4,fxOut)},
  mis:t=>{burst(t,420,0.8,0.5,0.1,fxOut);tone('triangle',130,t,0.002,0.3,0.14,fxOut)},
  done:t=>{chisel(t,0.6,fxOut);chisel(t+0.13,0.75,fxOut);[523.25,659.25,783.99].forEach((f,i)=>bell(f,t+0.26+i*0.06,0.13,0.9,fxOut))},
  lvl:t=>{[392,523.25,659.25,783.99,1046.5].forEach((f,i)=>{bell(f,t+i*0.09,0.15,1.1,fxOut);tone('triangle',f/2,t+i*0.09,0.01,0.1,0.5,fxOut)});[523.25,659.25,783.99].forEach(f=>tone('triangle',f,t+0.5,0.05,0.07,1.6,fxOut))}
 };
 /* Doorlopende stemmen van de werkplaats: ze staan altijd klaar en worden zacht open- en dichtgedraaid. */
 let voices=null;
 function makeVoices(){
  const loop=()=>{const s=ac.createBufferSource();s.buffer=noise;s.loop=true;s.start(0,Math.random());return s};
  const filt=(type,f,q)=>{const b=ac.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;return b};
  const osc=(type,f)=>{const o=ac.createOscillator();o.type=type;o.frequency.value=f;o.start();return o};
  const wob=(f,depth,param)=>{const g=G(depth);osc('sine',f).connect(g);g.connect(param)};
  const v={};
  /* brugzaag: gierend blad, water en een motor eronder */
  {const g=v.zaag=G(0,bus.work),a=G(0.3,g),b=filt('bandpass',1900,2.2),b2=filt('lowpass',3600,0.5),c=filt('lowpass',900,0.5),m=G(0.11,g);loop().connect(b);b.connect(b2);b2.connect(a);wob(9,0.08,a.gain);wob(0.23,420,b.frequency);const s=osc('sawtooth',98);wob(0.4,2.5,s.frequency);s.connect(c);c.connect(m);const w=osc('triangle',1180),wg=G(0.03,g);wob(0.31,45,w.frequency);w.connect(wg)}
  /* slijpen en polijsten: zacht ruisend, traag heen en weer */
  {const g=v.slijp=G(0,bus.work),a=G(0.24,g),b=filt('bandpass',900,1.1),b2=filt('lowpass',2600,0.5),m=G(0.06,g);loop().connect(b);b.connect(b2);b2.connect(a);wob(0.7,0.13,a.gain);wob(0.7,260,b.frequency);osc('triangle',122).connect(m)}
  /* CNC, draaibank en graveerkast: gelijkmatig gezoem */
  {const g=v.motor=G(0,bus.work),m=G(0.16,g),b=filt('lowpass',1500,1.2),n=G(0.018,g),h=filt('highpass',3500,0.5);const o=osc('sawtooth',196);wob(0.17,9,o.frequency);o.connect(b);b.connect(m);wob(5.3,0.03,m.gain);loop().connect(h);h.connect(n)}
  /* vlambrander */
  {const g=v.vuur=G(0,bus.work),a=G(0.6,g),b=filt('lowpass',520,0.4);loop().connect(b);b.connect(a);wob(3.1,0.16,a.gain)}
  /* wrijven in het minispel */
  {const g=v.wrijf=G(0,bus.fx),b=v.wrijfF=filt('bandpass',1100,0.8);loop().connect(b);b.connect(g)}
  return v;
 }
 const V0=()=>voices??=makeVoices();
 let tapNext=0;const turn={};
 /* lv = {zaag:1, beitel:2, …}: hoeveel mensen er met elk soort werk bezig zijn. */
 function work(lv,t){
  if(!voices&&!Object.keys(lv).length)return;
  const v=V0();
  /* Machines werken in beurten van enkele seconden met een pauze ertussen: een geluid dat nooit stopt, gaat vervelen. */
  for(const k of ['zaag','slijp','motor','vuur']){
   if(!lv[k]){delete turn[k];v[k].gain.setTargetAtTime(0,t,0.25);continue}
   const b=turn[k]??={on:false,till:0};if(t>=b.till){b.on=!b.on;b.till=t+(b.on?3.5+Math.random()*3.5:(2.5+Math.random()*3)/Math.min(2,lv[k]))}
   v[k].gain.setTargetAtTime(b.on?Math.min(1,0.62+0.19*lv[k]):0,t,b.on?0.3:0.45);
  }
  if(lv.beitel){if(tapNext<t)tapNext=t+0.05;while(tapNext<t+0.8){chisel(tapNext,1+Math.random()*0.6,bus.work,true);if(Math.random()<0.14)tapNext+=0.9+Math.random();tapNext+=(0.34+Math.random()*0.3)/Math.min(3,lv.beitel)}}
 }
 /* Kort aanzwellend geluid zolang je vinger beweegt; sterkte 0–1. */
 function rubbing(kind,p,t){
  const v=V0();v.wrijfF.frequency.setTargetAtTime(kind==='graveren'?3600:950+500*p,t,0.03);v.wrijfF.Q.setTargetAtTime(kind==='graveren'?2.2:0.7,t,0.03);
  v.wrijf.gain.cancelScheduledValues(t);v.wrijf.gain.setTargetAtTime(0.12+0.4*p,t,0.02);v.wrijf.gain.setTargetAtTime(0,t+0.09,0.05);
 }
 /* ---- Muziek: elk seizoen een eigen toonaard; één maat tegelijk ---- */
 const KEYS={lente:{r:55,c:[[0,4,7],[9,12,16],[5,9,12],[7,11,14]],p:[0,2,4,7,9],b:80},zomer:{r:50,c:[[0,4,7],[5,9,12],[9,12,16],[7,11,14]],p:[0,2,4,7,9],b:86},herfst:{r:57,c:[[0,3,7],[8,12,15],[3,7,10],[10,14,17]],p:[0,3,5,7,10],b:70},winter:{r:52,c:[[0,3,7],[8,12,15],[3,7,10],[10,14,17]],p:[0,3,5,7,10],b:66}};
 const hz=m=>440*2**((m-69)/12);
 const rnd=s=>{let x=Math.imul(s^0x9e3779b9,0x85ebca6b);x^=x>>>13;x=Math.imul(x,0xc2b2ae35);return((x^x>>>16)>>>0)/4294967296};
 const pluck=(f,t,p,d)=>{const l=ac.createBiquadFilter();l.type='lowpass';l.frequency.setValueAtTime(4200,t);l.frequency.exponentialRampToValueAtTime(700,t+d);l.connect(musOut);tone('triangle',f,t,0.005,p,d,l);tone('sine',f*2,t,0.004,p*0.5,d*0.6,l);tone('sine',f*3,t,0.003,p*0.16,d*0.3,l)};
 function bar(n,season,t){
  const K=KEYS[season]||KEYS.lente,beat=60/K.b,ch=K.c[n%4],part=Math.floor(n/8)%4,long=beat*4;
  const pad=ac.createBiquadFilter();pad.type='lowpass';pad.frequency.value=900;pad.connect(musOut);
  ch.forEach((s,i)=>[-3,3].forEach(c=>{const o=tone('triangle',hz(K.r+s),t,beat*1.2,0.035,long*0.95,pad);o.detune.value=c+i}));
  tone('sine',hz(K.r+ch[0]-12),t,0.02,0.15,beat*1.8,musOut);tone('triangle',hz(K.r+ch[0]),t,0.01,0.06,beat*1.2,musOut);tone('sine',hz(K.r+ch[0]-12),t+beat*2,0.02,0.1,beat*1.6,musOut);
  if(part===3&&n%8>3)return long;/* af en toe ademruimte */
  [0,2,1,2].forEach((i,k)=>pluck(hz(K.r+ch[i]+(k===2?12:0)),t+beat*(k+0.5),0.07,beat*1.1));
  /* melodie: een motief van twee maten dat terugkomt (A A B A) */
  const phrase=Math.floor(n%8/2),seed=Math.floor(n/8)*31+(phrase===2?7:0)+(n%2)*3;
  if(phrase===3&&n%2)pluck(hz(K.r+12+ch[0]),t,0.16,beat*2.6);
  else{let at=Math.floor(rnd(seed)*3)+3;for(let s=0;s<8;s++){
   if(!(s===0||rnd(seed*17+s)<(s%2?0.3:0.55)))continue;
   at=clamp(at+Math.round((rnd(seed*29+s)-0.5)*4),1,9);let m=K.r+12*Math.floor(at/5)+K.p[at%5]+12;
   if(s%4===0){const c=ch.flatMap(x=>[x,x+12,x+24]).map(x=>K.r+x);m=c.reduce((a,b)=>Math.abs(b-m)<Math.abs(a-m)?b:a)}
   const x=t+beat*s/2;season==='winter'?bell(hz(m+12),x,0.055,beat*2,musOut):pluck(hz(m),x,s%4===0?0.17:0.12,beat*1.5)}}
  return long;
 }
 return{ac,bus,fx:(k,t)=>(FX[k]||FX.tik)(t),work,rubbing,bar};
}

/* ---- Live ---- */
let AU=null,barN=0,barT=0,lastFx={};
function audioOn(){
 if(S&&S.sound===false)return null;
 try{
  if(!AU){
   const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;
   /* op iPhone: samen met andere muziek kunnen spelen en de stille stand volgen */
   try{if(NAV.audioSession)NAV.audioSession.type='ambient'}catch(e){}
   AU=makeAudio(new C());applyVol();
  }
  return AU;
 }catch(e){return null}
}
function applyVol(){if(!AU||!S)return;const t=AU.ac.currentTime;for(const k of ['fx','work','mus'])AU.bus[k].gain.setTargetAtTime(S.sound===false?0:vol(k)**1.5,t,0.05)}
/* Browsers laten geluid pas toe na een aanraking. */
function wakeAudio(){const a=audioOn();if(a&&a.ac.state!=='running'&&!document.hidden)a.ac.resume().catch(()=>{})}
document.addEventListener('pointerdown',wakeAudio,true);document.addEventListener('keydown',wakeAudio,true);
document.addEventListener('visibilitychange',()=>{if(!AU)return;if(document.hidden)AU.ac.suspend().catch(()=>{});else if(S&&S.sound!==false)AU.ac.resume().catch(()=>{})});
const playing=()=>{const a=audioOn();return a&&a.ac.state==='running'?a:null};
/* Eén effect. Hetzelfde geluid niet twee keer binnen een tiende van een seconde. */
function sound(k){
 if(!S||S.sound===false||!vol('fx'))return;
 const a=audioOn();if(!a)return;const n=Date.now();if(n-(lastFx[k]||0)<100)return;lastFx[k]=n;
 try{a.fx(k,a.ac.currentTime+0.01)}catch(e){}
}
function soundRub(kind,p){const a=vol('fx')&&playing();if(a)try{a.rubbing(kind,clamp(p,0,1),a.ac.currentTime)}catch(e){}}
/* Wie is er nu waarmee bezig? */
function workLevels(){
 const l={};if(S.paused||S.over||modalOpen||weekend(S.day))return l;
 for(const j of S.jobs){const k=OPSOUND[j.steps[j.si]],n=(j.team||[]).length;if(k&&n)l[k]=(l[k]||0)+n}
 return l;
}
/* Wordt vanuit de spellus aangeroepen: werkplaats bijregelen en de volgende maat muziek klaarzetten. */
function audioTick(){
 const a=AU&&playing();if(!a)return;const t=a.ac.currentTime;
 try{
  a.work(vol('work')?workLevels():{},t);
  if(vol('mus')){if(barT<t)barT=t+0.1;while(barT<t+1.6)barT+=a.bar(barN++,seasonOf(dateOf(S.day).m),barT)}
 }catch(e){}
}

/* ---- Instellingen ---- */
const VOLS=[['fx','Effecten','Munten, beitel en feestjes'],['work','Werkplaats','Zaag, beitel en machines terwijl je team werkt'],['mus','Muziek','Rustig, elk seizoen anders']];
function showSound(){
 menu(false);wakeAudio();
 showModal('Geluid',`<button class="${S.sound===false?'':'g'}" style="width:100%" data-a="sndAll">${S.sound===false?'Geluid staat uit':'Geluid staat aan'}</button>${VOLS.map(([k,n,d])=>`<label class="vl2" style="opacity:${S.sound===false?0.45:1}"><span><b>${n}</b> <small class="mut">${d}</small></span><input type="range" min="0" max="100" step="5" value="${Math.round(vol(k)*100)}" data-vol="${k}" aria-label="${n}" ${S.sound===false?'disabled':''}></label>`).join('')}`,[{l:'Klaar',p:1,f:save}]);
}
function toggleSound(){S.sound=S.sound===false;applyVol();if(S.sound)wakeAudio();modalQ.length=0;nextModal();showSound();if(S.sound)sound('coin')}
function setVol(k,v){if(!VOLS.some(x=>x[0]===k))return;S.vol[k]=clamp(Math.round(+v||0),0,100);applyVol()}
/* Laat horen wat je net instelde. */
function tryVol(k){
 const a=playing();if(!a||!vol(k))return;const t=a.ac.currentTime;
 if(k==='fx')sound('done');
 if(k==='work'){a.work({zaag:1,beitel:1},t);setTimeout(()=>{try{a.work({},a.ac.currentTime)}catch(e){}},1600)}
}
