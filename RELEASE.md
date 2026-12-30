# Sky Duell – in die Stores

Preise und Regeln der Stores ändern sich. Im Zweifel gilt, was in der jeweiligen Konsole steht.

## 1. Konten (einmalig)
| Konto | Wofür | Kosten (bitte prüfen) |
|---|---|---|
| Netlify | Spiel + Server + Datenschutzseite | kostenloser Plan reicht zum Start |
| AdMob | Werbung | kostenlos |
| Google Play Console | Android | einmalig 25 $ |
| Apple Developer Program | iOS | 99 $ / Jahr |
| RevenueCat (optional) | „Werbefrei“ & Münzpaket | kostenlos bis zu einem Umsatzlimit |
| Codemagic (nur ohne Mac) | iOS-Build in der Cloud | kostenloses Kontingent |

Neue private Google-Play-Konten müssen vor der Veröffentlichung einen geschlossenen Test mit einer Mindestzahl an Testern über mehrere Tage durchführen. Die aktuellen Vorgaben stehen in der Play Console.

## 2. Online stellen
```
npm install
npm run setup
npm run deploy
```
Danach läuft das Spiel im Web, Ranglisten und Werbe-Auswertung funktionieren.

## 3. AdMob einrichten
1. In AdMob zwei Apps anlegen (Android, iOS) mit je einem **Rewarded**- und einem **Interstitial**-Block.
2. Unter *Datenschutz & Mitteilungen* die DSGVO-Einwilligung (und für iOS die IDFA-Erklärung) erstellen und veröffentlichen.
3. `npm run setup` erneut ausführen, die IDs eintragen. „Echte Werbung aktivieren?“ erst mit **j** beantworten, wenn du die Store-Version baust.
4. `npm run deploy`. Damit liegt `app-ads.txt` auf deiner Seite. Gib in den Stores als Entwickler-Website **genau diese Domain** an, sonst findet AdMob die Datei nicht. Am saubersten ist eine eigene Domain (z. B. `skyrush.itpaul.com`), die du in Netlify verbindest.
5. Optional für mehr Umsatz: Mediation mit Bidding (AppLovin, Unity, Meta, Liftoff) in AdMob aktivieren und die SKAdNetwork-IDs dieser Partner in `ios/App/App/Info.plist` ergänzen.

Wichtig: Tippe nie selbst auf echte eigene Anzeigen. Das kann zur Sperrung des AdMob-Kontos führen.

## 4. Käufe (optional)
Produkte anlegen (siehe `store/STORE.md`), in RevenueCat das Entitlement `no_ads` und das Offering „default“ einrichten, dann die Schlüssel per `npm run setup` eintragen.

## 5. Android bauen (Windows reicht)
1. Einmalig einen Upload-Schlüssel erzeugen und **sicher aufbewahren**:
   `keytool -genkey -v -keystore skyrush-upload.jks -keyalg RSA -keysize 2048 -validity 10000 -alias upload`
2. `android/keystore.properties.example` nach `android/keystore.properties` kopieren und ausfüllen.
3. `npm run android`. In Android Studio *Build → Generate Signed App Bundle* wählen, dann die `.aab` in der Play Console hochladen.

## 6. iOS bauen
- **Mit Mac:** `npm run ios`, dann in Xcode *Product → Archive*.
- **Ohne Mac:** Projekt zu GitHub pushen und in Codemagic verbinden. Dort den App-Store-Connect-API-Schlüssel als Integration `app_store_connect` hinterlegen und den Workflow `ios-release` starten. Der Build landet automatisch in TestFlight.

## 7. Store-Einträge
Texte, Screenshots, Datensicherheit und Altersfreigabe stehen fertig in `store/STORE.md`.

## 8. Microsoft Store
Das Spiel selbst kommt von myskyrush.com und aktualisiert sich mit jedem Web-Update. Name, Paket, Texte und Bilder nicht – die gehören zu **jedem** Release dazu.
- Partner Center → Produkt `9P9M93GWQ3GS`, Paketname `ITpaul.SkyRushJumpDuell` (bleibt so).
- Bilder: `node scripts/ms-screenshots.cjs <url> /tmp/ms` (PC, 1920×1080, 11 Sprachen), dann `python3 scripts/ms-import.py` → Import-Ordner mit `listingData.csv`.
- Import langsam: höchstens 2 Sprachen auf einmal, sonst sperrt Microsoft den Zugang für etwa 10 Minuten.
- „Update starten“ → Store-Einträge → Eintrag importieren → Paket nur bei neuem Namen/Icon → übermitteln.

## Jedes Release geht an alle
- [ ] Web (Netlify)
- [ ] Google Play
- [ ] App Store
- [ ] Microsoft Store
- [ ] CrazyGames und Poki

## Checkliste vor der Veröffentlichung
- [ ] `npm run setup` mit echten AdMob-IDs und „Echte Werbung“ = j, danach `npm run deploy`
- [ ] Einwilligungsabfrage erscheint beim ersten Start (in der EU testen), iOS fragt nach Tracking
- [ ] „Werbefrei“ und „Käufe wiederherstellen“ im Sandbox-Modus getestet
- [ ] Rangliste zeigt Einträge, `/admin.html` zeigt Zahlen
- [ ] `…/privacy.html` und `…/impressum.html` stimmen
- [ ] Versionsnummer erhöht (`versionName` in `android/app/build.gradle`, Version in Xcode, `version` in `www/config.js`)

## Werbe-Taktung
Eingestellt in `www/config.js → ads.interstitial`:
- Die ersten 3 Läufe sind werbefrei.
- Danach kommt höchstens nach jedem 3. Lauf eine Werbepause, mit mindestens 150 s Abstand und maximal 12 pro Tag.

Den Großteil verdienen die freiwilligen Videos (Zweite Chance, Münzen verdoppeln, Turnier-Extra-Versuch). Justiere anhand von `/admin.html` und der Bindungszahlen in den Store-Konsolen nach.

### Tablet-Bilder für Google Play

Google verlangt für 7 und 10 Zoll 9:16, die iPad-Bilder (3:4) passen nicht, und Handybilder gehören dort nicht hin.
Neue Store-Bilder: `www` auf Port 8793 bereitstellen, dann in `marketing/store` je Format `node capture.cjs phone|ipad|play alle /home/claude/raw/<format>` und danach `node render.cjs`.
Ergebnis: `store/screenshots/play-tablet/de-DE/`. In der Play Console in beide Tablet-Bereiche einsetzen, in der Bibliothek in der Reihenfolge 01 bis 08 anhaken.

### Game Center und App-Store-Events (iPhone/iPad, ab App 1.8.0)

- **Erfolge:** 36 Stück, zusammen genau 1.000 Punkte (Apple-Grenze). Liste und Punkte in `www/gamecenter.js`, Texte `store/appstore/gamecenter.json` (`node scripts/gamecenter-texte.mjs`), Bilder `store/appstore/gamecenter/`. Kennungen (`sky.…`) nie ändern.
- **In der App:** `ios/App/App/SkyNative.swift` + `App.entitlements`. Die App-ID braucht bei Apple die Fähigkeit „Game Center“; danach das Signatur-Profil in Codemagic neu holen.
- **App Store Connect:** Game Center für die Version einschalten, Erfolge anlegen und an die Version hängen, zusammen mit ihr einreichen.
- **Events:** Termine im Spiel in `EVENTS` (`www/meta.js`), Texte `store/appstore/events.json`, Bilder `store/appstore/events/`. `npm run test:gc` prüft, dass Store und Spiel zusammenpassen.
- **Reihenfolge:** erst Web/Server veröffentlichen (sonst zahlt der Server keine doppelten Preise), dann die App-Version, erst wenn sie im Store ist die Events einreichen (die Links brauchen 1.8.0).
- **Links:** `skyrush://event/duell`, `cup`, `saison`, `tagesrun`, `erfolge`.


### Game-Center-Erfolge einreichen (Stand 29.12.2026)
Neue Erfolge gehen als eigene Einträge in dieselbe Einreichung wie die App-Version
(`reviewSubmissionItems` mit `gameCenterAchievementVersion`). Vorher dürfen keine
`gameCenterAchievementReleases` mit `live:false` existieren, sonst lehnt Apple den Eintrag ab.
