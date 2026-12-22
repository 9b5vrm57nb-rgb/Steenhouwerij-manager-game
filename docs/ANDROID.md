# De Android-app

De verpakking zit in `app/`, samen met de iPhone-versie. GitHub bouwt en test ze zelf (`android.yml`), zonder wachttijd voor een Mac.

## Op je gsm zetten, zonder winkel
1. Meld je aan op GitHub → **Actions** → **Android-app** → de bovenste geslaagde bouw.
2. Download onderaan **Steenhouwerij-Android** en open het zip-bestand.
3. Tik op het `.apk`-bestand. Android vraagt één keer of je apps uit deze bron wilt toestaan.

Zonder eigen sleutel (zie hieronder) is dit een **testversie**: een nieuwere kun je er niet zomaar overheen zetten. Je moet de oude dan eerst verwijderen. Kopieer dus eerst je spel via Meer → Spel overzetten.

## Bewaren
Het spel staat op het toestel zelf. Android neemt het mee in de gewone reservekopie van je Google-account, meestal een keer per dag, als het toestel oplaadt en wifi heeft. Na een herinstallatie of op een nieuw toestel zet Android het terug. Dat kan dus de stand van een dag eerder zijn.

## Google Play
1. Maak een **Google Play Console-account** (eenmalig betalend) op play.google.com/console.
2. Maak een eigen **sleutel** (nodig om updates te kunnen uitbrengen). Op een computer met Java:
   `keytool -genkeypair -keystore sleutel.jks -alias steenhouwerij -keyalg RSA -keysize 4096 -validity 10000`
   Bewaar dit bestand en het wachtwoord goed, en zet ze nooit in de code of een chat.
3. Zet twee **geheimen** in GitHub (Settings → Secrets and variables → Actions):

| Naam | Inhoud |
|---|---|
| `ANDROID_SLEUTEL` | de sleutel als tekst: `base64 -w0 sleutel.jks` |
| `ANDROID_WACHTWOORD` | het wachtwoord van de sleutel |

4. Start **Android-app** opnieuw. In de download zit nu ook een `.aab`-bestand voor Google Play.
5. Maak de app aan in de Play Console en laad het `.aab`-bestand op bij **Gesloten test**. Voor nieuwe persoonlijke accounts vraagt Google eerst een test met een aantal mensen gedurende twee weken; de Play Console toont de actuele voorwaarden.

**Gegevensveiligheid:** geen gegevens verzameld of gedeeld. **Privacybeleid:** https://9b5vrm57nb-rgb.github.io/Steenhouwerij-manager-game/privacy.html
De teksten voor de winkel staan in APPSTORE.md.
