/* Steenhouwerij Manager – data.js
 * Speldata: steensoorten, bewerkingen, machines, investeringen, leveranciers, opdrachttypes, klanten, rollen en doelen.
 * Klassiek script: deelt de globale scope met de andere bestanden in js/ (zie index.html voor de volgorde).
 */
const MATS={
 arduin:{n:'Belgische blauwe steen (arduin)',s:'Arduin',p:65,h:1.0,brk:0.02,q:0.3,c:'#4c5c69'},
 marmer:{n:'Marmer (Carrara)',s:'Marmer',p:95,h:0.8,brk:0.05,q:0.1,c:'#e4e1da'},
 graniet:{n:'Graniet',s:'Graniet',p:120,h:1.5,brk:0.015,q:0.8,c:'#2a2a2e'},
 zandsteen:{n:'Zandsteen',s:'Zandsteen',p:55,h:0.7,brk:0.04,q:1.0,c:'#c8a26a'},
 kalksteen:{n:'Franse kalksteen',s:'Kalksteen',p:75,h:0.75,brk:0.03,q:0.15,c:'#e3d7b6'},
 kwartsiet:{n:'Kwartsiet',s:'Kwartsiet',p:160,h:1.8,brk:0.02,q:1.0,c:'#b9c3c6'},
 travertijn:{n:'Travertijn',s:'Travertijn',p:85,h:0.7,brk:0.04,q:0.1,c:'#d8bf94'},
 onyx:{n:'Onyx (doorschijnend)',s:'Onyx',p:260,h:0.75,brk:0.06,q:0.05,c:'#e8a94f'}
};
const OPS={
 zagen:{n:'Zagen',mach:['zaag','waterjet','cnc'],sk:'zagen',b:0.9,d:1},
 kanten:{n:'Randafwerking',mach:['kant','cnc'],sk:'polijsten',b:0.5,d:0.5},
 polijsten:{n:'Polijsten',mach:['polijst'],sk:'polijsten',b:1.0,d:0.6},
 zoeten:{n:'Zoeten (mat)',mach:['polijst'],sk:'polijsten',b:0.6,d:0.5},
 frijnen:{n:'Frijnen (hand)',mach:null,sk:'kappen',b:2.4,d:1.5,min:1},
 boucharderen:{n:'Boucharderen',mach:['boucharde'],sk:'kappen',b:1.0,d:1.2},
 vlammen:{n:'Vlammen',mach:['brander'],sk:'polijsten',b:0.5,d:0.3},
 draaien:{n:'Draaien',mach:['draaibank'],sk:'cnc',b:2.2,d:0.6,min:1},
 uitsparing:{n:'Uitsparing spoelbak',mach:['cnc','waterjet'],sk:'cnc',b:5,fx:1,d:0.4,min:1},
 graveren:{n:'Graveren',mach:['graveer','cnc'],sk:'graveren',b:6,fx:1,d:0.4,min:1},
 kappen:{n:'Profiel kappen (hand)',mach:null,sk:'kappen',b:4,d:2,min:2},
 beeldhouwen:{n:'Beeldhouwen',mach:null,sk:'kappen',b:30,fx:1,d:1.5,min:3},
 plaatsen:{n:'Plaatsen ter plaatse',mach:null,sk:'plaatsen',b:1.5,d:0,min:1,req:'bestelwagen',nh:1}
};
const SKN={zagen:'Zagen',polijsten:'Polijsten',kappen:'Kappen',cnc:'CNC',graveren:'Graveren',plaatsen:'Plaatsen'};
const MT={
 zaag:{n:'Brugzaag',k:'Brugzaag',p:18000,d:'Diamantzaag op een brug: zaagt platen op maat.'},
 kant:{n:'Kantenpolijstmachine',k:'Kanten',p:9000,d:'Werkt randen af: recht, gefaceteerd of afgerond.'},
 polijst:{n:'Vlakpolijstmachine',k:'Polijst',p:14000,d:'Schuurt en polijst vlakken, mat (gezoet) of glanzend.'},
 boucharde:{n:'Bouchardeermachine',k:'Boucharde',p:7500,d:'Hamert een ruw, antislip oppervlak met puntjes.'},
 brander:{n:'Vlambrander',k:'Brander',p:2500,d:'Gevlamd graniet: de hitte laat de toplaag afspringen.'},
 graveer:{n:'Zandstraal-graveerkast',k:'Graveerkast',p:6500,d:'Straalt letters en motieven in de steen.'},
 cnc:{n:'CNC-bewerkingscentrum',k:'CNC',p:48000,sp:1.2,d:'Computergestuurd frezen: uitsparingen, randen, graveren en zagen.'},
 waterjet:{n:'Waterstraalsnijder',k:'Waterstraal',p:65000,sp:1.6,d:'Snijdt met water en abrasief: vrije vormen, bijna geen breuk.'},
 draaibank:{n:'Draaibank (CNC)',k:'Draaibank',p:85000,d:'Draait zuilen, balusters en vazen uit één blok steen.'}
};
const UPS={
 afzuiging:{n:'Stofafzuiging',p:6000,d:'Zuigt fijn stof af aan de machines: 60% minder stofblootstelling.'},
 nat:{n:'Natbewerking & waterrecyclage',p:8000,d:'Zagen en polijsten met water: 30% minder stof, 15% minder slijtage.'},
 pbm:{n:'Beschermingsmiddelen (FFP3, gehoor)',p:1200,d:'Halveert stofschade en ongevallen, betere moraal.'},
 kraan:{n:'Bovenloopkraan',p:15000,d:'Zware platen veilig verplaatsen: 50% minder breuk, 10% sneller zagen.'},
 software:{n:'Zaagoptimalisatie-software',p:4000,d:'Slimmer stukken op de plaat plannen: zaagverlies 15% → 7%.'},
 opslag:{n:'Opslaghal',p:12000,max:2,d:'+100 m² opslagruimte per niveau.'},
 hal:{n:'Werkplaatsuitbreiding',p:25000,max:2,d:'+3 machineplaatsen per niveau.'},
 website:{n:'Website & sociale media',p:2500,d:'+20% aanvragen.'},
 showroom:{n:'Showroom',p:20000,d:'+30% aanvragen, particulieren betalen 10% meer.'},
 bestelwagen:{n:'Bestelwagen met kraan',p:35000,d:'Nodig voor opdrachten met plaatsing ter plaatse.'},
 certificaat:{n:'Erkenning restauratie',p:5000,d:'Toegang tot restauratie van monumenten (je hebt ook een steenkapper nodig).'},
 zonnepanelen:{n:'Zonnepanelen',p:18000,d:'Energiekosten van machines −50%.'},
 vestiging:{n:'Tweede vestiging',p:250000,d:'+6 machineplaatsen, +200 m² opslag en +20% aanvragen. Kost € 1.5 extra huur per week.'},
 export:{n:'Exportafdeling',p:90000,d:'Aannemers en instellingen uit het buitenland: hun opdrachten betalen 15% meer.'}
};
const SUP={
 groothandel:{n:'Natuursteengroothandel',m:1.15,days:2,min:1,mats:null},
 groeve:{n:'Groeve in Henegouwen',m:0.9,days:3,min:5,mats:['arduin']},
 import:{n:'Directe import (container)',m:0.8,days:12,min:20,mats:['marmer','graniet','zandsteen','kalksteen','kwartsiet','travertijn','onyx']}
};
const fin=(m,o)=>{o=o.filter(f=>f!=='vlammen'||m==='graniet'||m==='kwartsiet');const ok=S?o.filter(f=>!canStep(f)):o;return pick(ok.length?ok:o)};
const TPL=[
 {id:'vensterbank',n:'Vensterbanken',mats:['arduin','marmer','graniet','kalksteen','travertijn'],m2:[0.8,3],dl:[8,16],cl:'part',min:0,w:10,easy:1,st:m=>['zagen','kanten',fin(m,['polijsten','zoeten'])]},
 {id:'dorpel',n:'Dorpels',mats:['arduin','graniet'],m2:[0.5,2],dl:[7,14],cl:'part',min:0,w:9,easy:1,st:m=>['zagen','kanten',fin(m,['zoeten','frijnen','boucharderen','zoeten'])]},
 {id:'trap',n:'Traptreden',mats:['arduin','marmer','graniet'],m2:[2,6],dl:[12,24],cl:'part',min:5,w:7,st:m=>['zagen','kanten',fin(m,['zoeten','polijsten','vlammen'])].concat(!canStep('plaatsen')&&Math.random()<0.4?['plaatsen']:[])},
 {id:'werkblad',n:'Keukenwerkblad',mats:['graniet','marmer','kwartsiet','arduin'],m2:[2,5],dl:[12,24],cl:'part',min:8,w:8,st:m=>{const s=['zagen','kanten',fin(m,['polijsten','zoeten'])];if(!canStep('uitsparing')&&Math.random()<0.7)s.push('uitsparing');if(!canStep('plaatsen')&&Math.random()<0.5)s.push('plaatsen');return s}},
 {id:'badkamer',n:'Badkamermeubel & douchevloer',mats:['marmer','kwartsiet','graniet','travertijn','onyx'],m2:[1,3],dl:[10,20],cl:'part',min:15,w:5,st:m=>['zagen','kanten','polijsten','uitsparing']},
 {id:'vloer',n:'Vloertegels op maat',mats:['arduin','marmer','kalksteen','graniet','travertijn'],m2:[10,40],dl:[15,32],cl:'aann',min:10,w:6,st:m=>['zagen',fin(m,['zoeten','polijsten','boucharderen','zoeten'])]},
 {id:'terras',n:'Terrastegels',mats:['arduin','graniet','zandsteen'],m2:[15,50],dl:[15,35],cl:'aann',min:12,w:6,se:mo=>(mo>=2&&mo<=7)?1.7:(mo>=10||mo<=1)?0.3:1,st:m=>['zagen',fin(m,['vlammen','boucharderen','frijnen'])]},
 {id:'graf',n:'Grafmonument',mats:['graniet','arduin','marmer'],m2:[1.5,4],dl:[15,30],cl:'part',min:5,w:5,se:mo=>mo===9?3.5:mo===8?1.8:1,st:m=>['zagen','kanten','polijsten','graveren']},
 {id:'gedenk',n:'Gedenkplaat',mats:['arduin','marmer'],m2:[0.3,1],dl:[7,15],cl:'inst',min:5,w:4,st:m=>['zagen',fin(m,['zoeten','polijsten']),'graveren']},
 {id:'gevel',n:'Gevelbekleding',mats:['arduin','kalksteen','zandsteen'],m2:[20,60],dl:[25,45],cl:'aann',min:30,w:4,se:mo=>(mo>=11||mo<=1)?0.6:1,st:m=>['zagen','kanten',fin(m,['zoeten','boucharderen'])]},
 {id:'resto',n:'Restauratie monument',mats:['zandsteen','kalksteen','arduin'],m2:[3,12],dl:[30,60],cl:'inst',min:40,w:3,req:'certificaat',st:m=>['zagen','kappen','frijnen']},
 {id:'schouw',n:'Schouwmantel',mats:['marmer','arduin','kalksteen','travertijn'],m2:[1.5,4],dl:[18,32],cl:'part',min:45,w:4,se:mo=>(mo>=8||mo<=1)?1.6:0.8,st:m=>['zagen','kappen',fin(m,['polijsten','zoeten'])]},
 {id:'zuil',n:'Zuilen & balusters',mats:['marmer','arduin','kalksteen','travertijn'],m2:[4,14],dl:[22,42],cl:'inst',min:55,w:5,st:m=>['zagen','draaien',fin(m,['polijsten','zoeten'])]},
 {id:'balie',n:'Verlichte onthaalbalie',mats:['onyx'],m2:[3,8],dl:[22,40],cl:'aann',min:65,w:4,st:m=>['zagen','kanten','polijsten']},
 {id:'kerst',n:'Kerstcadeaus in steen',mats:['arduin','marmer'],m2:[0.3,1.2],dl:[5,10],cl:'part',min:0,w:0,st:m=>['zagen',fin(m,['zoeten','polijsten'])]},
 {id:'beeld',n:'Beeldhouwwerk / fontein',mats:['marmer','zandsteen','kalksteen'],m2:[0.5,2],dl:[30,50],cl:'part',min:55,w:2,st:m=>['zagen','beeldhouwen',m==='marmer'?'polijsten':'zoeten']}
];
const CL={
 part:{r:76,names:['Familie Peeters','Familie Janssens','Mevr. Maes','Dhr. Jacobs','Familie Willems','Mevr. Claes','Dhr. Goossens','Familie Wouters','Mevr. De Smet','Dhr. Dubois','Familie Mertens','Mevr. Vermeulen','Familie Aerts','Dhr. Smets']},
 aann:{r:63,names:['Bouwbedrijf De Truweel','Aannemer Metselbeek','Renovatie Het Nieuwe Dak','Architect Van der Lijn','Projectontwikkeling Steenwaard','Bouwgroep Heiderand','Interieur Binnenste']},
 inst:{r:84,names:['Stad Steenrode','Kerkfabriek Sint-Arduinus','Gemeente Marmerbeke','Abdij van Kappelrode','Stad Beitelgem','Provincie Schelderijk','Kerkfabriek Sint-Marmerius']}
};
/* Vroeger stonden hier bestaande steden en bedrijven. Oude spellen krijgen de nieuwe namen in migrateNames(). */
const RENAMED={'Bouwbedrijf Van Damme':'Bouwbedrijf De Truweel','Aannemer Hermans':'Aannemer Metselbeek','Renovatie Lambrecht':'Renovatie Het Nieuwe Dak','Architect Vandenberghe':'Architect Van der Lijn','Projectontwikkeling Schelde':'Projectontwikkeling Steenwaard','Bouwgroep Kempen':'Bouwgroep Heiderand','Interieur De Backer':'Interieur Binnenste','Stad Mechelen':'Stad Steenrode','Kerkfabriek Sint-Rombout':'Kerkfabriek Sint-Arduinus','Gemeente Lier':'Gemeente Marmerbeke','Abdij van Averbode':'Abdij van Kappelrode','Stad Leuven':'Stad Beitelgem','Provincie Antwerpen':'Provincie Schelderijk','Kerkfabriek O.-L.-Vrouw':'Kerkfabriek Sint-Marmerius'};
const FN=['Jan','Pieter','Lotte','Tom','Wim','Els','Koen','Bram','Lisa','Jef','Marie','Stijn','Ruben','Hanne','Dirk','Nora','Arne','Ines','Wout','Yusuf','Mehmet','Fatima','Lucas','Emma','Senne','Fien'];
const LN=['Peeters','Janssens','Jacobs','Mertens','Willems','Claes','Goossens','Wouters','De Smet','Dubois','Hermans','Aerts','Lambrecht','Van den Broeck','Verhoeven','Smets','Coppens','Martens','Bogaerts','Van Dyck'];
const ROLES={
 Zager:{zagen:[2,4],polijsten:[0,2]},
 Polijster:{polijsten:[2,4],zagen:[0,2]},
 Steenkapper:{kappen:[2,5],zagen:[0,1]},
 'CNC-operator':{cnc:[2,4],zagen:[1,3],graveren:[0,2]},
 Graveur:{graveren:[2,4],cnc:[0,2],kappen:[0,2]},
 Plaatser:{plaatsen:[2,4],zagen:[0,1]},
 Leerling:{zagen:[0,1],polijsten:[0,1],kappen:[0,1]}
};
const ACH=[
 {id:'first',n:'Eerste opdracht afgewerkt',c:()=>S.stats.done>=1,r:500},
 {id:'ten',n:'10 opdrachten afgewerkt',c:()=>S.stats.done>=10,r:2000},
 {id:'fifty',n:'50 opdrachten afgewerkt',c:()=>S.stats.done>=50,r:10000},
 {id:'rep50',n:'Reputatie 50: gevestigde waarde',c:()=>S.rep>=50,r:3000},
 {id:'rep75',n:'Reputatie 75: gerenommeerd atelier',c:()=>S.rep>=75,r:8000},
 {id:'team5',n:'Team van 5 vakmensen',c:()=>S.workers.length>=5,r:2500},
 {id:'cnc',n:'Eerste CNC-machine',c:()=>S.machines.some(m=>m.type==='cnc'),r:3000},
 {id:'resto',n:'Eerste restauratie van een monument',c:()=>S.stats.resto>=1,r:5000},
 {id:'omzet100',n:'€ 100.000 omzet',c:()=>S.stats.rev>=100000,r:5000},
 {id:'omzet500',n:'€ 500.000 omzet',c:()=>S.stats.rev>=500000,r:20000},
 {id:'veilig',n:'Veilige werkplaats (afzuiging, nat, PBM)',c:()=>S.up.afzuiging&&S.up.nat&&S.up.pbm,r:2000},
 {id:'kantoor',n:'Volledig kantoor: verkoper en alle kantoorfuncties',c:()=>S.office.hired&&Object.keys(OFFICE).every(has),r:5000},
 {id:'rival',n:'Concurrent ver voorbij: 20 punten meer reputatie',c:()=>S.rep>=S.rival.rep+20,r:4000},
 {id:'tender',n:'Eerste aanbesteding gewonnen',c:()=>(S.cnt.tender||0)>=1,r:3000},
 {id:'tender10',n:'10 aanbestedingen gewonnen',c:()=>(S.cnt.tender||0)>=10,r:25000},
 {id:'verhaal',n:'Het verhaal van Van Rompaey uitgespeeld',c:()=>!!S.story.end,r:15000},
 {id:'hand',n:'Meesterhand: score van 95 of meer bij zelf frijnen, graveren of polijsten',c:()=>(S.cnt.handtop||0)>=1,r:2500},
 {id:'gezel',n:'Eerste leerling geslaagd voor de meesterproef',c:()=>(S.cnt.gezel||0)>=1,r:3000},
 {id:'school',n:'Leerschool: 3 leerlingen geslaagd',c:()=>(S.cnt.gezel||0)>=3,r:10000},
 {id:'beker',n:'Eerste beker met de weekopdracht',c:()=>S.cups.length>=1,r:1500},
 {id:'goud',n:'Gouden beker met de weekopdracht',c:()=>S.cups.some(c=>c.t===3),r:5000},
 {id:'gen3',n:'Drie generaties in dezelfde zaak',c:()=>S.legacy.gen>=3,r:10000},
 {id:'droom',n:'De droom van een medewerker waargemaakt',c:()=>(S.cnt.droom||0)>=1,r:2000},
 {id:'droom5',n:'Vijf dromen waargemaakt',c:()=>(S.cnt.droom||0)>=5,r:12000},
 {id:'project',n:'Eerste groot project voltooid',c:()=>S.gallery.length>=1,r:10000},
 {id:'stad',n:'Alle vier de grote gebouwen gemaakt',c:()=>Object.keys(PROJ).every(k=>S.gallery.some(g=>g.key===k)),r:50000},
 {id:'meester',n:'Meester-steenhouwerij: reputatie 90 en € 250.000 in kas',c:()=>S.rep>=90&&S.cash>=250000,r:0}
];
const MONTHS=['januari','februari','maart','april','mei','juni','juli','augustus','september','oktober','november','december'];
const ML=[31,28,31,30,31,30,31,31,30,31,30,31];
const WD=['ma','di','wo','do','vr','za','zo'];
const ICO={stats:'<path d="M4 20h16M7 20v-7M12 20V5M17 20v-10"/>',stamboom:'<circle cx="12" cy="5" r="2.6"/><circle cx="6" cy="18" r="2.6"/><circle cx="18" cy="18" r="2.6"/><path d="M12 7.6V12M6 15.4V12h12v3.4"/>',versies:'<path d="M4 4v5h5"/><path d="M4.6 9a8 8 0 11-.6 4"/><path d="M12 8v4l3 2"/>',rivaal:'<path d="M5 21V4M5 4h13l-3 4.5 3 4.5H5"/>',projecten:'<path d="M3 21h18M5 21V10M19 21V10M9 21V10M15 21V10M3 10h18L12 3z"/>',reserve:'<path d="M12 3v11M8 10l4 4 4-4"/><path d="M4 15v5h16v-5"/>',groeve:'<path d="M2 20l6-10 4 5 3-4 7 9z"/><path d="M14 4l3 3M17 4l-3 3"/>',bonussen:'<rect x="3" y="9" width="18" height="12" rx="2"/><path d="M3 13h18M12 9v12M12 9c-2-5-7-4-6-1s6 1 6 1c2-5 7-4 6-1s-6 1-6 1"/>',klanten:'<path d="M12 20s-7-4.5-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.5-7 10-7 10z"/>',overzicht:'<path d="M3 11l9-7 9 7v9H3z"/><path d="M9 20v-6h6v6"/>',orders:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',productie:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',voorraad:'<path d="M3 8l9-5 9 5-9 5z"/><path d="M3 8v8l9 5 9-5V8"/>',machines:'<rect x="3" y="9" width="18" height="9" rx="2"/><circle cx="8" cy="13.5" r="2"/><path d="M14 12h4M6 9V6h12v3"/>',personeel:'<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3 3-5 6-5s6 2 6 5"/><circle cx="17" cy="9" r="2.5"/><path d="M16 15c3 0 5 2 5 4"/>',werkplaats:'<path d="M3 21V9l9-6 9 6v12"/><path d="M8 21v-7h8v7"/>',financien:'<path d="M4 19V5M4 19h16"/><path d="M7 15l4-4 3 3 5-6"/>',bank:'<path d="M3 9l9-5 9 5"/><path d="M5 10v8M10 10v8M14 10v8M19 10v8M3 20h18"/>',doelen:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".5"/>',uitleg:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 015 .5c0 1.5-2.5 2-2.5 3.5M12 17h.01"/>'};
const TC={stats:'#3b5bdb',stamboom:'#2b8a3e',versies:'#7048e8',rivaal:'#e03131',projecten:'#7048e8',groeve:'#b07d1c',bonussen:'#f76707',klanten:'#e64980',overzicht:'#4dabf7',orders:'#fcc419',productie:'#ff6b4a',voorraad:'#38d9a9',machines:'#5c7cfa',personeel:'#f06595',werkplaats:'#20c997',financien:'#845ef7',bank:'#339af0',doelen:'#fab005',uitleg:'#868e96',reserve:'#15aabf'};
const TABS=[['overzicht','Overzicht'],['orders','Aanvragen'],['klanten','Klanten'],['rivaal','Concurrent'],['projecten','Projecten'],['productie','Productie'],['voorraad','Voorraad'],['machines','Machines'],['personeel','Personeel'],['werkplaats','Werkplaats'],['groeve','Groeve'],['financien','Financiën'],['bank','Bank'],['stats','Statistieken'],['doelen','Missies & doelen'],['stamboom','Stamboom'],['bonussen','Bonussen'],['uitleg','Uitleg'],['reserve','Reservekopie'],['versies','Versies']];
