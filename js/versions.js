/* Steenhouwerij Manager – versions.js
 * Het scherm Versies: wat is er per versie veranderd?
 * Klassiek script: deelt de globale scope met de andere bestanden in js/ (zie index.html voor de volgorde).
 *
 * Nieuwe versie? Zet ze bovenaan en pas "version" in package.json aan (een test controleert dat).
 * v = nummer, d = datum, n = titel, l = wijzigingen: [soort, tekst] met soort 'n' (nieuw), 'b' (beter) of 'f' (fout opgelost).
 */
const VERSIONS=[
 {v:'2.9',d:'24 december 2026',n:'Mensen van vlees en bloed',l:[
  ['n','Iedereen in je team heeft nu een gezicht, een leeftijd en een verjaardag.'],
  ['n','Elke vakman heeft een droom. Help die uitkomen, en je krijgt er een trouwe medewerker bij.'],
  ['n','Vriendschappen en ruzies: vrienden werken vlotter samen, met ruzie gaat het trager.'],
  ['n','Kleine verhalen uit het leven: een geboorte, een goed idee, een voorschot of een familielid dat werk zoekt.'],
  ['n','Wie 65 wordt, gaat met pensioen, geeft de knepen van het vak door en komt op de erewand.']]},
 {v:'2.8',d:'24 december 2026',n:'Overzichtelijker',l:[
  ['b','Het menu groeit mee met je zaak: schermen verschijnen pas als je ze nodig hebt, en je ziet wat er binnenkort bij komt.'],
  ['n','Statistieken: zie welke steen, welk werk, welke klant en welke vakman het beste scoort.'],
  ['b','Korter Overzicht: geld en aandachtspunten eerst, kasverloop en logboek klap je open.']]},
 {v:'2.7',d:'23 december 2026',n:'De werkplaats leeft',l:[
  ['n','Je hoort de zaag, de beitel en de machines terwijl je team werkt.'],
  ['n','Rustige muziek, met voor elk seizoen een eigen klank.'],
  ['b','Nieuwe geluiden voor munten, feestjes en het minispel.'],
  ['n','Bij Meer → Geluid regel je effecten, werkplaats en muziek apart.']]},
 {v:'2.6',d:'23 december 2026',n:'De familie',l:[
  ['n','Stamboom: geef je zaak door aan een van drie opvolgers, elk met een eigen talent. Je ziet alle generaties met hun portret.'],
  ['n','Kies hoe moeilijk je het wilt: Rustig, Gewoon of Meester. Dat doe je bij een nieuw spel of een nieuwe generatie.'],
  ['n','Weekopdracht: elke maandag een nieuwe uitdaging, voor een bronzen, zilveren of gouden beker in je bekerkast.']]},
 {v:'2.5',d:'23 december 2026',n:'Magazijnier en ploegbaas',l:[
  ['n','De magazijnier, vanaf niveau 5: 60 m² extra opslag en 4% minder steenverlies.'],
  ['n','De ploegbaas, vanaf niveau 7: betere moraal, en helpers op grote opdrachten werken 10% sneller mee.']]},
 {v:'2.4',d:'22 december 2026',n:'De technieker',l:[
  ['n','Neem vanaf niveau 4 een technieker aan: die geeft machines onder 50% vanzelf onderhoud en herstelt ze als ze stuk zijn.'],
  ['n','Machines gaan nu tot niveau 5: niveau 4 komt vrij op niveau 12, niveau 5 op niveau 16.']]},
 {v:'2.3',d:'22 december 2026',n:'Klaar voor meer',l:[
  ['b','Je spel wordt nu op twee plaatsen in je toestel bewaard. Raakt de ene leeg, dan neemt het spel de andere.'],
  ['n','Je gsm trilt mee bij het minispel, op toestellen die dat kunnen. Je zet het uit in het menu.'],
  ['n','Privacyverklaring en contact, onderaan in het menu.'],
  ['b','Steden en bedrijven hebben verzonnen namen gekregen. Je band met je klanten blijft behouden.']]},
 {v:'2.2',d:'22 december 2026',n:'Versies',l:[
  ['n','Dit scherm: per versie lees je wat er veranderd is.'],
  ['n','Na een update zie je in het menu een bolletje bij Versies.']]},
 {v:'2.1',d:'22 december 2026',n:'Een echte uitdaging',l:[
  ['b','Vanaf niveau 4 onderhandelen klanten scherper: 1% per niveau, tot 6% vanaf niveau 9.'],
  ['b','De huur stijgt met € 50 per week per niveau. De eerste drie niveaus blijven rustig.']]},
 {v:'2.0',d:'22 december 2026',n:'De strijd met Van Rompaey',l:[
  ['n','Verhaal in vijf hoofdstukken: bied tegen Van Rompaey op bij aanbestedingen en neem hem over, of sluit vrede.'],
  ['n','Van Rompaey probeert je personeel weg te kapen. Wie jij hebt opgeleid, blijft je trouw.'],
  ['n','Speel als app op je startscherm, ook zonder internet.'],
  ['n','Noodkrediet: de bank redt je één keer van een faillissement.'],
  ['n','15 nieuwe gebeurtenissen, van een tv-ploeg tot een fossiel in je steen.'],
  ['n','Zelf polijsten, en vier moeilijkere motieven om te graveren.'],
  ['n','Seizoenen in de tekening van je werkplaats.'],
  ['b','Aanvragen sorteren, en alleen tonen wat je meteen kunt maken.'],
  ['f','Een volle opslag kon een opdracht voorgoed stilleggen. Er wordt nu enkel steen besteld waarmee een opdracht volledig rond is.']]},
 {v:'1.11',d:'22 december 2026',n:'Samen werken',l:[
  ['n','Twee of drie vakmensen werken samen aan een grote opdracht.'],
  ['b','In de tekening draaien nu precies de machines die in gebruik zijn.']]},
 {v:'1.10',d:'22 december 2026',n:'Meer steen uit je groeve',l:[
  ['n','Win meerdere steensoorten in je groeve, voor € 75.000 per extra steen.'],
  ['b','Personeel is compacter: tik op een naam voor de details.'],
  ['b','Onder een grijze knop staat waarom hij niet werkt.'],
  ['b','Korter welkomstvenster.'],
  ['f','Afgekapte machinenamen en een tekst die uit zijn vakje liep.']]},
 {v:'1.9',d:'22 december 2026',n:'Rustiger tempo',l:[
  ['b','Na niveau 10 heb je meer XP nodig per niveau, zodat je langer naar iets toe werkt.']]},
 {v:'1.8',d:'22 december 2026',n:'Leerling en meester',l:[
  ['n','Koppel een leerling aan een meester: die leert het vak 2,5 keer zo snel.'],
  ['n','De meesterproef: wie slaagt, wordt vakman en blijft je trouw.'],
  ['b','Leerlingen vragen minder loon.']]},
 {v:'1.7',d:'22 december 2026',n:'Zelf aan de slag',l:[
  ['n','Minispel: zelf frijnen en graveren, voor extra kwaliteit en XP.']]},
 {v:'1.6',d:'22 december 2026',n:'Grote projecten',l:[
  ['n','Bouw vanaf niveau 10 een stadsplein, stadhuis, stationshal of kathedraal in fases.'],
  ['n','Elk gebouw groeit mee in een tekening en komt in je galerij.']]},
 {v:'1.5',d:'22 december 2026',n:'Nieuwe steen en nieuw werk',l:[
  ['n','Travertijn, onyx en de draaibank.'],
  ['n','Schouwmantels, zuilen en verlichte onthaalbalies.'],
  ['n','Tweede vestiging en exportafdeling.'],
  ['n','Waarschuwing als je krap bij kas komt te zitten.'],
  ['b','Je reputatie stijgt trager boven 70.']]},
 {v:'1.4',d:'22 december 2026',n:'Reservekopie',l:[
  ['n','Bewaar je spel als bestand of code en zet het terug, ook op een andere gsm.']]},
 {v:'1.3',d:'22 december 2026',n:'Snel bestellen',l:[
  ['n','Bestel in één tik alle steen die je opdrachten te kort komen.'],
  ['f','Bedragen braken soms af over twee regels.']]},
 {v:'1.2',d:'22 december 2026',n:'Knoppenbalk',l:[
  ['n','Vaste knoppen onderaan op je gsm, met bolletjes als er iets te doen is.']]},
 {v:'1.1',d:'22 december 2026',n:'Fouten opgelost',l:[
  ['f','Na een faillissement komt de melding terug en behoud je je erfgoedpunten.'],
  ['f','De knop Bestellen werkt meteen nadat je het aantal aanpast.'],
  ['f','Je opbrengst terwijl je weg was krijg je ook zonder te herladen.'],
  ['b','De gezondheid van je team herstelt in het weekend en met verlof.'],
  ['b','De voorraadtabel past op een gsm.']]},
 {v:'1.0',d:'22 december 2026',n:'De eerste versie',l:[
  ['n','Run je eigen steenhouwerij: aanvragen, offertes, steen, machines, vakmensen en kantoor.'],
  ['n','Missies, doelen, dagbeloning, speciale weken, een eigen groeve en een volgende generatie.']]}
];
const VERSION=VERSIONS[0].v;
const VKIND={n:['Nieuw','#7048e8'],b:['Beter','#087f5b'],f:['Opgelost','#c2410c']};
V.versies=()=>{
 const list=x=>`<ul class="vl">${x.l.map(([k,t])=>`<li><span class="chip" style="background:${VKIND[k][1]};color:#fff">${VKIND[k][0]}</span><span>${t}</span></li>`).join('')}</ul>`;
 const [now,...old]=VERSIONS;
 return`<div class="sec"><h2>Versies</h2><span class="mut">Je speelt versie ${VERSION}</span></div>
 <div class="card" style="border-color:#b197fc;box-shadow:0 4px 0 #b197fc"><div class="row sp"><h3>${now.v} · ${now.n}</h3><span class="mut">${now.d}</span></div>${list(now)}</div>
 <div class="sec"><h2>Vorige versies</h2><span class="mut">Tik voor de details</span></div>
 <div class="plist">${old.map(x=>`<details class="card pp"><summary><span class="pn"><b>${x.v} · ${x.n}</b><small>${x.d} · ${x.l.length} ${x.l.length===1?'wijziging':'wijzigingen'}</small></span><span class="chev" aria-hidden="true">▼</span></summary><div class="pb">${list(x)}</div></details>`).join('')}</div>`;
};
