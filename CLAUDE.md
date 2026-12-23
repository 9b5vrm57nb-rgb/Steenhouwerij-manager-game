# CLAUDE.md – afspraken voor Claude Code

## Project
Steenhouwerij Manager: een managementspel in de browser. Puur HTML/CSS/JavaScript, **geen build-stap en geen dependencies**. De eigenaar is Nederlandstalig (Vlaams).

## Taal
- Alle tekst in het spel (knoppen, meldingen, uitleg) is **Nederlands (Vlaams)**: "opdracht", "aanvraag", "werkdag", "arduin", "frijnen" …
- Bedragen altijd via `eur()`, datums via `dateStr()`.
- Commentaar in de code mag Nederlands of Engels zijn.

## Code-architectuur
- `js/*.js` zijn klassieke scripts die één globale scope delen. De laadvolgorde staat in `index.html` en in `tests/harness.js` (`ORDER`). Voeg je een bestand toe, zet het dan op **beide** plaatsen én in `FILES` van `sw.js` (voor spelen zonder internet); een test controleert dat.
- Alle spelstaat zit in het globale object `S`. Het wordt als JSON bewaard in localStorage (`steenhouwerij_v1`).
- **Nieuwe velden in `S`**: zet een standaardwaarde in `newGame()` (js/save.js) **én** een migratie voor oude saves in `migrate()` (js/main.js), bv. `S.nieuwVeld??=...`. Oude saves mogen nooit breken.
- Nieuw scherm? Zet het in `TABS`, `ICO` en `TC` (js/data.js) én in `MENU` (js/menu.js); met `TAB_OPEN` bepaal je vanaf wanneer het zichtbaar is.
- Interface: elk scherm is een functie `V.<tab>()` in js/render.js die een HTML-string teruggeeft. Knoppen gebruiken `data-a="actie"` en worden afgehandeld in `act()` (js/actions.js).
- Waarden van buitenaf (namen enz.) altijd door `esc()` voor ze in HTML komen.
- Effecten van personeel/bonussen: gebruik `has('rol')`, `sopt('rol')`, `S.boost.<naam>`.
- Ontgrendelingen per niveau: tabel `UNL` + `unl(kind,key)` / `needLvl(kind,key)`.

- `app/` is enkel de verpakking als app voor iPhone en Android (Capacitor, met eigen dependencies); het spel zelf blijft zonder dependencies. Wat enkel in de app geldt, staat in js/native.js achter `isNative()`. Zie docs/APPSTORE.md en docs/ANDROID.md.

## Balans
- XP-curve: `xpNeed()` – snel tot niveau 10, daarna +60% per niveau tot niveau 14, vanaf dan +22% per niveau, geen maximum.
- Na een balanswijziging: draai `npm test` en controleer met een bot (zie `tests/sim.test.js`) hoe snel geld en niveaus groeien. Richtwaarden: niveau 10 na ±4 speelmaanden, niveau 15 na ±1 speeljaar.
- Aanvragen moeten altijd maakbaar zijn met de huidige machines, investeringen en vakmensen (`feasible()`); de test controleert dit.

## Werkwijze
1. Lees de relevante bestanden voor je iets wijzigt.
2. Draai `npm test` na elke wijziging; alle tests moeten slagen.
3. Test visueel in een smal scherm (± 390 px breed): het spel wordt vooral op een gsm gespeeld.
4. Zet elke wijziging die de speler merkt bovenaan in `VERSIONS` (js/versions.js), in gewone taal, en pas `version` in package.json aan.
5. Houd het speels en kleurrijk (Fredoka/Nunito, felle kleuren, dikke knoppen, animaties met respect voor `prefers-reduced-motion`).
