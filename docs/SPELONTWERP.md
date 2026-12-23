# Spelontwerp – Steenhouwerij Manager

## Kernlus
Aanvraag → offerte (prijs kiezen) → steen inkopen → bewerkingen op machines en met de hand → opdracht klaar → innen → investeren in machines, mensen en veiligheid → hoger niveau → nieuwe ontgrendelingen.

## Tijd
- 1 speldag = 8 werkuren (10 met overuren). Weekends: geen productie, deadlines lopen door.
- Lonen per werkdag; huur, verzekering en leningen op maandag.

## Steensoorten
| Steen | Prijs/m² | Hardheid | Breuk | Kwartsstof | Niveau |
|---|---|---|---|---|---|
| Arduin | 65 | 1,0 | 2% | laag | 1 |
| Marmer | 95 | 0,8 | 5% | zeer laag | 1 |
| Kalksteen | 75 | 0,75 | 3% | zeer laag | 1 |
| Graniet | 120 | 1,5 | 1,5% | hoog | 2 |
| Zandsteen | 55 | 0,7 | 4% | zeer hoog | 3 |
| Kwartsiet | 160 | 1,8 | 2% | zeer hoog | 4 |
| Travertijn | 85 | 0,7 | 4% | zeer laag | 12 |
| Onyx | 260 | 0,75 | 6% | zeer laag | 17 |

## Niveaus en ontgrendelingen
| Niveau | Ontgrendeld |
|---|---|
| 1 | Arduin, marmer, kalksteen; brugzaag, kantenpolijst, vlakpolijst, boucharde, vlambrander; vensterbanken, dorpels, trappen, vloeren; verkoper |
| 2 | Graniet, graveerkast, grafmonumenten, gedenkplaten, werkbladen; boekhouder |
| 3 | Zandsteen, terrassen, bestelwagen, zonnepanelen; marketeer |
| 4 | Kwartsiet, CNC, badkamers, showroom; aankoper |
| 5 | Gevelbekleding; werkvoorbereider, preventieadviseur |
| 6 | Restauraties; sales manager |
| 8 | Waterstraalsnijder, beeldhouwwerk |
| 10 | Volgende generatie mogelijk, grote projecten |
| 11 | Schouwmantels |
| 12 | Travertijn, draaibank, zuilen & balusters |
| 15 | Eigen groeve |
| 17 | Onyx, verlichte onthaalbalies |
| 18 | Tweede vestiging |
| 20 | Exportafdeling |

## Systemen
- **Samen werken**: elke opdracht krijgt eerst één vakman. Vrije vakmensen (vaardigheid 2+) helpen daarna mee aan een stap van minstens 16 uur (2 mensen, ×1,8) of 40 uur (3 mensen, ×2,5). Bij machinewerk heeft elke helper een eigen vrije machine nodig.
- **Offertes**: −10% tot +35%; kans hangt af van klanttype, reputatie, band met de klant en bonussen. Tegenbod mogelijk.
- **Snel bestellen**: vult aan wat aangenomen opdrachten te kort komen (arduin bij de groeve, de rest bij de groothandel), op Voorraad, Productie en na een getekende offerte.
- **Volle opslag**: er wordt enkel besteld wat een opdracht volledig rondmaakt. Zit toch alles vast (niets onderweg, voor geen enkele opdracht plaats), dan verkoopt je kantoor (of jij, met één knop) eerst restjes en dan steen voor latere opdrachten, aan 70% van de marktprijs.
- **Reputatie**: tot 70 vol tempo, daarboven winst × 0,15 × ((100 − reputatie)/30)². Verlies telt altijd volledig.
- **Kasbuffer**: aantal werkdagen dat je vaste kosten betaald zijn; onder 8 dagen waarschuwing, ook vóór een grote uitgave.
- **Grote projecten** (js/projects.js): vanaf niveau 10, één tegelijk, 3–5 haalbare fases. Voorschot 20%, 80% per fase, bonus 25% (evenredig minder per late fase), +6 reputatie en XP = totaal/100. Stadsplein en stadhuis (10), stationshal (13), kathedraal (16). Stoppen kost het voorschot van de resterende fases + 15% van de lopende fase.
- **Zelf aan de slag** (js/minigame.js): frijnen (10 slagen op het juiste moment), graveren (lijn volgen, 9 motieven tot niveau 16) en polijsten (16 seconden gelijkmatig wrijven). Eén keer per bewerking per opdracht; score 0–100 geeft tot +10 kwaliteit (max. +10 per opdracht) en tot 10 XP. Nooit een straf. De tijd staat stil.
- **Leerling-meester** (js/apprentice.js): meester = vaardigheid 4+, één leerling per meester. Leerling leert 2,5× zo snel in dat vak en leert ook bij door toe te kijken (0,8× het werk van de meester, plus een vaste oefening per begeleide werkdag); de meester werkt 10% trager. Meesterproef vanaf vaardigheid 3 en 10 begeleide werkdagen (€ 300, 2 dagen, kans 35–95%). Geslaagd: vakman, +3 reputatie, 80 XP en trouw (+10 moraaldoel, minder opslagvragen, zelden ontslag). Leerlingloon: 130 + 25 per vaardigheidspunt.
- **Klanten**: Nieuw → Bekend (25) → Vaste klant (50) → Partner (75).
- **Machines**: niveau 1–5, elk niveau +25% snelheid en +4 kwaliteit; upgrade kost 40% van de prijs × huidig niveau. Niveau 4 vanaf spelerniveau 12, niveau 5 vanaf 16.
- **Technieker** (vanaf niveau 4): 3 rondes per werkdag, onderhoud onder 50% conditie (als er € 2.000 overblijft) en herstellen, 20% goedkoper (tot 28% met ervaring).
- **Magazijnier** (vanaf niveau 5): +60 m² opslag en 4 procentpunt minder zaagverlies (tot 5,6 met ervaring). Kan niet ontslagen worden zolang een wachtende opdracht zijn opslag nodig heeft.
- **Ploegbaas** (vanaf niveau 7): moraaldoel +6 (tot +8,4) en tempo van helpers +0,1 (tot +0,14).
- **Kantoor**: verkoper, boekhouder, marketeer, aankoper, technieker, magazijnier, ploegbaas, werkvoorbereider, preventieadviseur, sales manager. Ervaring: +1 niveau per 6 weken (max 3, +20% effect per niveau).
- **Vakmensen**: vaardigheden 0–5, karakter (Snel, Perfectionist, Leergierig, IJzersterk, Zorgvuldig, Gezellig), moraal, vermoeidheid, gezondheid.
- **Veiligheid**: kwartsstof schaadt de gezondheid; afzuiging, natbewerking en PBM beschermen; maandelijkse inspectie. Herstel: +0,3 per weekenddag, +1,5 per dag afwezig (verlof, ziekte, opleiding).
- **Missies**: 3 tegelijk, 1 per dag vervangen.
- **Dagbeloning**: 7-dagenkalender, dag 7 = schatkist.
- **Bonussen**: Turbo, Gouden deal, Klantenstroom, Meestershand, Koffie & koeken, Monteur.
- **Speciale weken**: Lentebeurs (april), Bouwverlof-drukte (juli), Allerheiligen-rush (oktober), Kerstmarkt (december).
- **Concurrent**: Van Rompaey kaapt aanvragen weg en start prijsoorlogen; reclamecampagnes helpen.
- **Verhaal** (js/rival.js): vanaf niveau 3, vijf hoofdstukken. Aanbestedingen om de 14–22 dagen: normale maat (vanaf niveau 10 40% groter, max. 60% van de opslag), 5 mogelijke biedingen (−20% tot +20%), laagste prijs wint na een voordeel voor reputatie (−6% tot +10%). Bij winst meteen 30% voorschot (terug te betalen bij annuleren). Het gerucht over het bod van de tegenstander klopt in 80% van de gevallen; de getoonde kans houdt daar rekening mee. Na 3 gewonnen aanbestedingen probeert hij personeel weg te kapen (opgeleide vakmensen weigeren). Na 6, niveau 12 en 10 reputatie voorsprong: overnemen (€ 150.000: +3 plaatsen, +100 m², zaag, topsteenkapper) of vrede (+15% aanvragen). Daarna is Marbrerie Lacroix de tegenstander.
- **Gebeurtenissen** (js/events.js): 22 keuzemomenten, de laatste vijf komen niet meteen terug.
- **Moeilijkheid kiezen** (js/family.js): bij een nieuw spel of generatie. Rustig: +€ 10.000 start, geen prijsdruk of huurstijging, concurrent half zo actief, erfgoed ×0,75. Gewoon: de getallen hieronder. Meester: −€ 5.000 start, prijsdruk en huurstijging dubbel, concurrent ×1,5, geen noodkrediet, XP ×1,1, erfgoed ×1,5.
- **Stamboom** (js/family.js): bij overdracht kies je uit drie opvolgers met een talent (prijzen +6%, kwaliteit +8, machines −20%, moraal +10, steen −12% of XP +15%). Kandidaten blijven dezelfde tot je kiest. Galerij, bekers en stamboom blijven, ook na een faillissement (behalve de galerij).
- **Weekopdracht** (js/weekly.js): negen uitdagingen, elke echte week één, voor iedereen dezelfde. Brons, zilver en goud geven geld (dc 1.500/3.000/6.000), 30/60/120 XP en bij brons en goud een bonus.
- **Moeilijkheid (gewoon)**: vanaf niveau 4 betalen klanten 1% minder per niveau (max. 6% vanaf niveau 9) en stijgt de huur met € 50 per week per niveau.
- **Noodkrediet**: onder −€ 15.000 één keer per spel een krediet tot +€ 12.000 in kas, 12% rente, 52 weken, −8 reputatie, geen andere leningen. Onder −€ 40.000 of bij een tweede keer: failliet.
- **Menu** (js/menu.js): schermen verschijnen pas bij hun voorwaarde (`TAB_OPEN`) en blijven dan staan, ook na een nieuw spel of een nieuwe generatie. Onderaan staan de volgende twee.
- **Statistieken** (js/stats.js): per steen en soort werk het aantal, de omzet en de opbrengst per werkuur (na aftrek van de steen, vóór lonen); per vakman de gemiddelde kwaliteit. “Beste” vanaf 3 opdrachten of 20 uur.
- **Mensen** (js/people.js): elke 16–30 dagen een klein verhaal (9 soorten, de laatste vier niet opnieuw), verjaardagen (met een ploegbaas zonder venster), en één droom per vakman (7 soorten). Vervulde droom: +25 moraal, trouw, +1 reputatie, 60 XP. Vrienden (ontstaan door samen te werken) 8% vlotter samen, ruzie 12% trager. Pensioen op 65: een collega krijgt +1 in het beste vak (feest: +3 reputatie, +8 moraal), kans om een jaar te blijven. Waarschuwing vanaf 60 dagen vooraf.
- **Geluid** (js/audio.js): alles ter plekke gemaakt met Web Audio, zonder bestanden. Drie volumes: effecten 70, werkplaats 40, muziek 30. De werkplaats volgt de bewerkingen die echt bezig zijn; stil bij pauze, in het weekend en als er een venster openstaat. Muziek per seizoen in een eigen toonaard.
- **Seizoenen** (js/season.js): sneeuw, bloesems, vlaggetjes, bladeren en kerstlichtjes in de tekening van de werkplaats.
- **Bewaren** (js/save.js): in localStorage én in IndexedDB; bij het opstarten wint de recentste. Namen van steden, instellingen en bedrijven zijn verzonnen.
- **App** (js/app.js, sw.js): installeerbaar en speelbaar zonder internet. Een nieuwe versie wordt in één keer klaargezet en dan gemeld.
- **Groeve** (js/quarry.js): vanaf niveau 15. Eerste steensoort € 120.000, elke volgende € 75.000. Per steensoort 6/12/20 m² per werkdag aan € 15/m² (uitbreiden € 60.000 en € 100.000), andere steen winnen € 5.000. Levert eerst wat opdrachten nodig hebben, dan een voorraad (samen max. 60% van de opslag); het overschot wordt verkocht aan 80% van de marktprijs.
- **Faillissement / nieuw spel**: erfgoedpunten en generatie blijven behouden.
- **Offline opbrengst**: vanaf 10 minuten weg (ook als het spel op de achtergrond open bleef), max. 8 uur, op basis van recente winst.
- **Volgende generatie**: vanaf niveau 10; erfgoedpunten = (omzet/€ 50.000 + niveaus boven 9) × factor van de moeilijkheid. Elk punt +1% prijzen (max 50%) en € 1.000 startkapitaal.
