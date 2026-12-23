# Steenhouwerij Manager

Een managementspel in de browser waarin je je eigen steenhouwerij runt. Neem aanvragen aan, maak offertes, koop natuursteen in, plan zagen, polijsten en frijnen op je machines, neem vakmensen en kantoorpersoneel aan en groei uit tot een meester-steenhouwerij.

## Spelen

Open `index.html` in je browser, of start een lokale server:

```bash
npm start            # of: python3 -m http.server 8000
```

en ga naar <http://localhost:8000>.

Het spel bewaart automatisch in de browser (localStorage). Via Meer → Reservekopie bewaar je je spel als bestand of code en zet je het terug.

## Wat zit erin

- **Opdrachten**: 16 soorten (vensterbanken, dorpels, werkbladen, grafmonumenten, gevels, restauraties, beeldhouwwerk, kerstcadeaus …) op 8 steensoorten.
- **Productie**: echte bewerkingen (zagen, randafwerking, zoeten, polijsten, frijnen, boucharderen, vlammen, graveren, uitsparingen, plaatsen) op 9 soorten machines.
- **Offertes**: je kiest zelf je prijs; hoe hoger, hoe kleiner de kans dat de klant tekent.
- **Personeel**: vakmensen met vaardigheden, karakter, moraal, vermoeidheid en gezondheid (kwartsstof!), plus een kantoor met verkoper, boekhouder, marketeer, aankoper, technieker, magazijnier, ploegbaas, werkvoorbereider, preventieadviseur en sales manager.
- **Progressie**: niveaus (snel tot 10, daarna trager, zonder maximum), ontgrendelingen, missies, doelen, vaste klanten, dagelijkse beloning, bonussen, speciale weken, een concurrent, een eigen groeve (niveau 15) en een volgende generatie met erfgoedpunten.

## Projectstructuur

```
index.html          De pagina (HTML-skelet)
css/style.css       Alle stijlen
js/data.js          Speldata (steen, machines, opdrachttypes, klanten …)
js/helpers.js       Hulpfuncties en spelsystemen
js/creation.js      Aanmaken van werknemers/aanvragen, kantoor, concurrent
js/save.js          Nieuw spel, bewaren, laden
js/simulation.js    De simulatie (uren, dagen, weken)
js/actions.js       Acties van de speler
js/modal.js         Pop-ups
js/render.js        Tekenen van de interface
js/projects.js      Grote projecten in fases, tekeningen en galerij
js/minigame.js      Minispel: zelf frijnen, graveren en polijsten
js/apprentice.js    Leerling-meestertraject en meesterproef
js/quarry.js        Eigen groeve met meerdere steensoorten
js/staff.js         Scherm Personeel
js/season.js        Seizoenen in de tekening van de werkplaats
js/rival.js         Verhaal rond Van Rompaey en aanbestedingen
js/events.js        Gebeurtenissen en noodkrediet
js/app.js           Installeren als app en nieuwe versies
privacy.html        Privacyverklaring en contact
sw.js               Service worker: spelen zonder internet
manifest.webmanifest, icons/, fonts/  Voor de app
js/family.js        Stamboom, opvolgers en moeilijkheid
js/weekly.js        Weekopdracht en bekerkast
js/audio.js         Geluid: effecten, werkplaats en muziek
js/menu.js          Menu dat meegroeit met je zaak
js/stats.js         Scherm Statistieken
js/people.js        Verhalen van je personeel: dromen, vrienden, pensioen
js/versions.js      Scherm Versies: wijzigingen per versie
js/backup.js        Reservekopie maken en terugzetten
js/native.js        Enkel voor de echte app: cloud, trillen, meldingen, terugknop
js/main.js          Invoer, spellus, opstarten
tests/              Speltests die in Node draaien
app/                Verpakking als app voor iPhone en Android (zie docs/APPSTORE.md en docs/ANDROID.md)
docs/SPELONTWERP.md Overzicht van alle systemen en getallen
```

De scripts zijn gewone (klassieke) scripts zonder build-stap. Ze delen één globale scope en worden in de volgorde van `index.html` geladen.

## Testen

```bash
npm test
```

Een bot speelt honderden speldagen en controleert onder andere dat het spel niet crasht, dat je alleen aanvragen krijgt die je kunt maken en dat de XP-curve klopt.

## Online zetten

De workflow `.github/workflows/pages.yml` publiceert het spel op GitHub Pages bij elke push naar `main`. Zet daarvoor in je repository onder *Settings → Pages* de bron op **GitHub Actions**.

## Verder bouwen met Claude Code

Open de map in Claude Code en vraag gewoon wat je wilt, bijvoorbeeld: *"Voeg een nieuwe machine toe: een CNC-draaibank voor zuilen"*. In `CLAUDE.md` staan de afspraken die Claude Code volgt.
