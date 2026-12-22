# De iPhone-app uitbrengen

Het spel zelf staat in de hoofdmap. In `app/` zit enkel de verpakking (Capacitor) die er een iPhone- en iPad-app van maakt (voor Android: zie ANDROID.md). Je hebt geen Mac nodig: GitHub bouwt de app.

## Wat vanzelf gebeurt
- **iPhone-app testen** (`ios-test.yml`): bij elke wijziging op een werkbranch bouwt een Mac van GitHub de app, start ze in een iPhone-simulator en controleert of ze werkt. Geen Apple-account nodig.
- **iPhone-app naar TestFlight** (`ios-testflight.yml`): start je zelf, via GitHub → Actions. Hiervoor zijn de stappen hieronder nodig.

## Eenmalig instellen
1. Maak een **Apple Developer-account** op developer.apple.com (betalend, per jaar).
2. Zoek je **Team ID** op: developer.apple.com → Account → Membership details.
3. Maak de app aan in **App Store Connect** → Apps → **+**.
   - Naam: `Steenhouwerij Manager` (moet nog vrij zijn), taal: Nederlands, SKU: `steenhouwerij`.
   - Bundle ID: `be.steenhouwerijmanager.app`. Staat die er niet bij, maak ze dan eerst aan op developer.apple.com → Identifiers, en vink **iCloud** aan. Na de eerste publicatie kan deze ID niet meer veranderen.
4. Maak een **sleutel**: App Store Connect → Users and Access → Integrations → App Store Connect API → **+**, met rol **Admin**. Je kunt het `.p8`-bestand maar één keer downloaden.
5. Zet vier **geheimen** in GitHub: Settings → Secrets and variables → Actions → New repository secret.

| Naam | Inhoud |
|---|---|
| `APPLE_TEAM_ID` | je Team ID |
| `ASC_KEY_ID` | de Key ID naast je sleutel |
| `ASC_ISSUER_ID` | de Issuer ID boven de lijst met sleutels |
| `ASC_KEY_P8` | de volledige tekst van het `.p8`-bestand |

Zet deze gegevens nooit in de code, een bericht of een chat.

## Een nieuwe versie testen
1. GitHub → Actions → **iPhone-app naar TestFlight** → Run workflow.
2. Na de bouw duurt het nog even voor de versie in App Store Connect → TestFlight staat.
3. Installeer de app **TestFlight** op je iPhone, en nodig jezelf en eventueel vrienden uit.

### Controleer op een echte iPhone
- [ ] Spel sluiten en opnieuw openen: alles staat er nog.
- [ ] App verwijderen en opnieuw installeren: je spel komt terug uit iCloud (kan even duren).
- [ ] Trillen bij het minispel.
- [ ] Meldingen aanzetten in het menu, en de volgende dag om 18 uur een seintje krijgen.
- [ ] Spelen in vliegtuigstand.
- [ ] Je spel uit de browser overzetten met de code.

## Teksten voor de App Store
**Ondertitel:** Run je eigen steenatelier

**Beschrijving:**
> Je erft een kleine steenhouwerij met twee vakmensen en drie machines. Maak er het beste atelier van het land van!
>
> Neem opdrachten aan, koop arduin, marmer en graniet, en laat je team zagen, polijsten en frijnen. Leid leerlingen op tot meester, versla je concurrent bij aanbestedingen en bouw mee aan een stadhuis of kathedraal.
>
> - Bepaal zelf je prijs, maar vraag niet te veel
> - Ga zelf aan de slag: frijnen, graveren en polijsten
> - Ontdek nieuwe steensoorten, machines en je eigen groeve
> - Elk seizoen ziet je werkplaats er anders uit
>
> Gratis, zonder reclame, zonder aankopen en ook zonder internet.

**Trefwoorden:** steen,marmer,atelier,manager,tycoon,bouw,ambacht,simulatie,bedrijf,machines

**Privacybeleid:** https://9b5vrm57nb-rgb.github.io/Steenhouwerij-manager-game/privacy.html
**Ondersteuning:** dezelfde pagina

**App Privacy:** kies *Data Not Collected*. Het spel staat enkel op het toestel en in de iCloud van de speler zelf.
**Prijs:** gratis. **Categorie:** Games → Simulation.
**Handelaar (EU):** Apple vraagt of je een handelaar bent. Lees hun uitleg en verklaar dit zelf.

**Opmerking voor de beoordelaar:**
> The game runs fully offline; all content is bundled. It uses native haptics, optional local notifications (daily reward) and iCloud key-value storage to restore the player's progress. No account, no ads, no purchases.

## Goed om te weten
- Apple keurt apps af die enkel een website tonen (richtlijn 4.2). Offline spelen, iCloud, trillen en meldingen maken het verschil, maar zekerheid is er niet.
- Een nieuwe versie van het spel komt pas in de app als je opnieuw bouwt en indient. De webversie blijft meteen bijgewerkt.
