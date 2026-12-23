/* Steenhouwerij Manager – menu.js
 * Welke schermen staan in het menu? Ze verschijnen pas als je ze nodig hebt, zodat een nieuwe speler niet verdwaalt.
 * Klassiek script: deelt de globale scope met de andere bestanden in js/ (zie index.html voor de volgorde).
 *
 * S.tabs = schermen die al ontdekt zijn (blijven altijd zichtbaar), S.tabNew = daarvan nog niet bekeken.
 */
const MENU=[['overzicht','orders','productie','klanten','rivaal','projecten'],['voorraad','machines','personeel','werkplaats','groeve'],['financien','bank','stats'],['doelen','stamboom','bonussen','uitleg','reserve','versies']];
/* Wanneer verschijnt een scherm? Wat hier niet staat, is er altijd. c = voorwaarde, w = hoe je er komt, l = niveau (voor "binnenkort"), d = waarvoor het dient. */
const TAB_OPEN={
 klanten:{c:()=>S.stats.done>=1,w:'na je eerste opdracht',l:1,d:'Bouw een band op met je klanten.'},
 werkplaats:{c:()=>S.lvl>=2,w:'vanaf niveau 2',l:2,d:'Investeer in veiligheid, opslag en gereedschap.'},
 bonussen:{c:()=>S.lvl>=2,w:'vanaf niveau 2',l:2,d:'Zet bonussen in op het juiste moment.'},
 bank:{c:()=>S.lvl>=2,w:'vanaf niveau 2',l:2,d:'Leen geld om sneller te groeien.'},
 versies:{c:()=>S.lvl>=2,w:'vanaf niveau 2',l:2,d:'Lees wat er nieuw is in het spel.'},
 rivaal:{c:()=>S.story.ch>=1,w:'vanaf niveau 3',l:3,d:'Bied op tegen Van Rompaey.'},
 stats:{c:()=>S.stats.done>=5,w:'na vijf opdrachten',l:3,d:'Zie wat je het meeste opbrengt.'},
 projecten:{c:()=>S.lvl>=PLVL,w:'vanaf niveau 10',l:10,d:'Bouw mee aan een plein, stadhuis of kathedraal.'},
 stamboom:{c:()=>S.lvl>=10||S.legacy.gen>1,w:'vanaf niveau 10',l:10,d:'Geef de zaak door aan een opvolger.'},
 groeve:{c:()=>S.lvl>=QLVL||S.quarry.owned,w:'vanaf niveau 15',l:15,d:'Win je eigen steen.'}
};
const tabOpen=k=>S.tabs.includes(k);
const tabReady=k=>!TAB_OPEN[k]||!!TAB_OPEN[k].c();
const shownTabs=()=>MENU.map(g=>g.filter(k=>tabOpen(k)&&(k!=='reserve'||!isNative())));
/* Volgende schermen die nog verborgen zijn, het dichtste eerst. */
const comingTabs=()=>MENU.flat().filter(k=>!tabOpen(k)).sort((a,b)=>TAB_OPEN[a].l-TAB_OPEN[b].l);
/* Kijkt of er iets ontdekt is. Bij de start (stil=true) zonder melding. */
function checkTabs(quiet){
 const fresh=MENU.flat().filter(k=>!tabOpen(k)&&tabReady(k));if(!fresh.length)return;
 S.tabs.push(...fresh);if(quiet)return;
 S.tabNew.push(...fresh);const lbl=Object.fromEntries(TABS);
 toast(`Nieuw in het menu: ${fresh.map(k=>lbl[k]).join(', ')}`);
 fresh.forEach(k=>log(`Nieuw scherm: ${lbl[k]}. ${TAB_OPEN[k]?TAB_OPEN[k].d:''}`,'ok'));
}
function seeTab(k){if(!S.tabs.includes(k))S.tabs.push(k);S.tabNew=S.tabNew.filter(x=>x!==k)}
/* Oude spellen: wat je al kon gebruiken, blijft gewoon staan. */
function migrateTabs(){
 const all=MENU.flat();
 S.tabs=Array.isArray(S.tabs)?[...new Set(S.tabs.filter(k=>all.includes(k)))]:[];
 S.tabNew=Array.isArray(S.tabNew)?S.tabNew.filter(k=>all.includes(k)):[];
 checkTabs(true);
}
function menuHTML(){
 const lbl=Object.fromEntries(TABS),next=comingTabs();
 return shownTabs().filter(g=>g.length).map(g=>g.map(k=>{const b=tabBadge(k);return`<button data-a="tab" data-t="${k}" class="${S.tab===k?'on':''}" style="--c:${TC[k]}"><svg viewBox="0 0 24 24">${ICO[k]}</svg>${lbl[k]}${b!==''?`<span class="bd">${b}</span>`:''}</button>`}).join('')).join('<hr>')
  +(next.length?`<hr><div class="soon"><small>Binnenkort</small>${next.slice(0,2).map(k=>`<div><svg viewBox="0 0 24 24">${ICO[k]}</svg><span><b>${lbl[k]}</b><small>${TAB_OPEN[k].w}</small></span></div>`).join('')}${next.length>2?`<small>en nog ${next.length-2} ${next.length===3?'verrassing':'verrassingen'}</small>`:''}</div>`:'');
}
