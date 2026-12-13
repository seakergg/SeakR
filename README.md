# SeakR – FoodSeak + Seakk

Ez a csomag a FoodSeak és a Seakk önálló webalkalmazásait egy GitHub Pages/PWA és Capacitor Android projektbe csomagolja. Az eredeti Seakk repositoryt nem módosítja.

## GitHub Pages
1. A csomag tartalmát töltsd fel egy saját repository `main` ágára.
2. GitHub → Settings → Pages → Source: **GitHub Actions**.
3. A workflow a `site/` könyvtárat publikálja. A FoodSeak a gyökéroldal, a Seakk a `/seakk/` útvonalon, a SeakR fiókközpont a `/connect/`, a közösségi chat a `/chat/`, a Social feed a `/social/`, A Communities a `/communities/`, a Recipe sharing a `/recipes/`, a Gaming pedig a `/gaming/` útvonalon érhető el. A Gaming a Supabase-alapú Seakk-partik eredményeit és játékosstatisztikáit kapcsolja a közös SeakR-profilhoz. A SeakR AI modul biztonságos szerveroldali integrációjának előkészítése folyamatban van.

## Automatizált build (GitHub Actions)
Minden push a `main` ágra elindítja a webes ellenőrzést és – ha a runner/build sikeres – az Android, Windows és macOS csomagolást is. A GitHub Actions futás **Artifacts** részéből tölthetők le az eredmények:
- Android: debug APK; aláíró kulcsok beállítása esetén Play Store AAB is.
- Windows: telepítő EXE (NSIS).
- macOS: DMG (univerzális Intel + Apple Silicon csomag).

Minden sikeres `main` build után a workflow egy `snapshot-<commit>` nevű előzetes GitHub Release-et hoz létre, és feltölti rá az Android APK-t, iOS Simulator csomagot, valamint az elérhető Windows és macOS telepítőket. A snapshot release indítása az Android, iOS és desktop buildek sikeres befejezésétől függ. Verziókiadásra továbbra is a `v*` tag használható; az ilyen címkékkel a meglévő, taghez kötött release lépések publikálják az Android és desktop fájlokat.

A Windows EXE és macOS DMG Electron-alapú asztali csomagolás; a webes alkalmazás helyi ablakban fut. Ezek a build artefaktumok, nem automatikusan Microsoft Store/App Store által aláírt vagy notarizált kiadások. macOS-en Gatekeeper figyelmeztetés jelenhet meg, amíg nincs Apple Developer ID aláírás és notarizálás beállítva.

## Android
A workflow minden `main` pushkor, kézi indításkor vagy `v*` címke pushakor debug APK-t készít. Play Store-ra szánt aláírt AAB csak akkor készül, ha a repository Actions secrets között beállítod: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`. A keystore-t soha ne tedd a repositoryba.

A debug APK nem tölthető fel Play Console-ba. A Play Console-hoz aláírt release AAB szükséges.

## Seakk és OAuth
A Seakk HTML/JS kódja és a Lichess PKCE-folyamata a `site/seakk/` alatt marad. Androidon a `hu.seakk.app://oauth` (a Seakk saját Lichess-visszatérése; a SeakR Android-csomagazonosító ettől különbözik) visszatérő URI-t a manifest deep link kezeli. A webes OAuth redirect a Seakk aloldal URL-jét használja.

A SeakR fiókközpont oldalon a jövőbeli szolgáltatók és az integrációs állapotok láthatók. A csomag jelenleg nem állítja, hogy Google/Microsoft/Discord/Meta/X/Viber/ChatGPT/Claude OAuth már működik: ezekhez külön szolgáltatói app-regisztráció, engedélyezett scope-ok, és ahol szükséges, biztonságos szerveroldali tokenkezelés kell. A Lichess a Seakk meglévő OAuth-integrációját használja.

## Google keresés FoodSeakben
A FoodSeak keresési panelje a Google iframe-módját próbálja használni (`igu=1`), ezért nem nyit szándékosan új böngészőlapot. A Google bármikor korlátozhatja a beágyazott megjelenítést; ha ez történik, a panelben hiba/üres tartalom jelenhet meg, de a FoodSeak nem navigál el. Stabil, saját találati listához Google Programmable Search Engine konfiguráció vagy más engedélyezett keresési API és szerveroldali köztes réteg szükséges.

## Ellenőrzés
`node scripts/check-inline-js.mjs` ellenőrzi a két fő HTML inline JavaScript szintaxisát. A tényleges Android buildet a GitHub Actions végzi; a csomag átadása önmagában még nem jelent sikeres Play Store buildet.

## SeakR fiókközpont – valódi OAuth beállítása
A `site/connect/` oldal Supabase Auth-ot használ PKCE folyamattal. Jelenleg a kliensoldali kezelő elkészült: szolgáltatói belépés, meglévő Seak-fiókhoz kapcsolás, kapcsolt azonosítók megjelenítése és leválasztása.

1. A Supabase projekt URL-je és publikus kulcsa már be van állítva a `site/connect/config.js` fájlban. Nyisd meg az Authentication beállításokat.
2. A `site/connect/config.js` fájlban már szerepel a SeakR Supabase projekt URL-je és a publikus publishable kulcs. A `redirectUrl` üresen hagyható; ilyenkor az aktuális SeakR fiókközpont URL-je lesz használva.
3. Az Authentication → URL Configuration résznél állítsd be a Site URL-t, és add hozzá az engedélyezett Redirect URLs listához a SeakR fiókközpont teljes URL-jét, például `https://SAJAT-OLDALAD/connect/`.
   A SeakR natív Android/iOS alkalmazás új, egyedi visszatérési címét is engedélyezd: `hu.seak.seakr://oauth/` (ezt a Supabase Authentication → URL Configuration → Redirect URLs listájába add hozzá). A régi `hu.seakk.app://oauth/` cím a Seakk Lichess-belépéséhez tartozik. Az alkalmazás ezt használja a szolgáltatói belépés után; a weboldal továbbra is a HTTPS címet használja.
4. A kívánt szolgáltatókhoz hozz létre OAuth alkalmazást a szolgáltató fejlesztői felületén. A szolgáltató által kért callback/redirect URI a Supabase projekt callback címe: `https://<project-ref>.supabase.co/auth/v1/callback` (a pontos értéket a Supabase Dashboard mutatja).
5. A szolgáltatói Client ID és Client Secret értékeket a Supabase Dashboard megfelelő provider beállításába másold, ne a weboldal kódjába.
6. Fiók-összekapcsoláshoz engedélyezd a Supabase Authentication identity linking funkcióját. A kézi összekapcsolás a Supabase dokumentációja szerint béta funkció lehet.

A SeakR fiókközpontban jelenleg pontosan öt OAuth-szolgáltató szerepel: Google (`google`), GitHub (`github`), Discord (`discord`), Microsoft (`azure`) és Apple (`apple`). A kliensoldali belépés és a bejelentkezett fiókhoz kapcsolás Supabase Auth PKCE-folyamatot használ. A Microsoft belépés `openid email` scope-ot kér. A kód és a gombok elő vannak készítve, de a szolgáltatói OAuth-alkalmazásokat és a Client ID / Client Secret értékeket külön létre kell hozni, majd a Supabase Dashboard megfelelő provider beállításában rögzíteni. A SeakR visszatérési URL-je: `https://seakergg.github.io/SeakR/connect/`; a szolgáltatók callback URL-je: `https://byjgizbdkatasysihsgv.supabase.co/auth/v1/callback`. A Supabase Authentication → URL Configuration alatt a SeakR visszatérési URL-jét engedélyezni kell. A kézi Identity Linking béta funkció; csak akkor használd, ha ténylegesen szükség van különböző e-mail-című fiókok összekapcsolására.

**Biztonság:** csak a Supabase publikus anon/publishable kulcsa kerülhet a `config.js` fájlba. A `service_role` kulcs, OAuth client secret és más privát kulcs soha nem kerülhet kliensoldali fájlba. A szolgáltatói belépés önmagában nem ad névjegy- vagy üzenet-hozzáférést.


## SeakR közösség és privát chat
A `/chat/` oldalon bejelentkezett felhasználók SeakR-profilt hozhatnak létre, más profilokra kereshetnek, és privát üzeneteket küldhetnek. Receptet a FoodSeak találati kártyájáról a „Megosztás SeakR chaten” gombbal lehet előkészíteni; sakkjátszmát a Seakk PGN-export ablakából lehet átadni. A megosztás a chatben küldés előtt ellenőrizhető.

**Adatbázis telepítése:** a `supabase/migrations/202612090001_seakr_profiles_chat.sql` teljes tartalmát futtasd le a Supabase Dashboard → SQL Editor felületén. Ez létrehozza a profil- és üzenettáblákat, az RLS-szabályokat és az új felhasználók profil-triggerét, valamint a már meglévő fiókok profiljait is feltölti. A profilok csak bejelentkezett felhasználók számára láthatók; az üzeneteket kizárólag a feladó és a címzett olvashatja.

A chathez a felhasználóknak ugyanabba a Supabase Auth projektbe kell belépniük. A chat 5 másodpercenként frissíti a megnyitott beszélgetést; a Supabase Realtime külön engedélyezése nem szükséges. A megosztott PGN és receptleírás az üzenet JSON-adatában tárolódik.


## SeakR AI
A `/ai/` oldalon érhető el a privát AI-beszélgetési felület. A szerveres SeakR AI és a 3D szkenner felhős AI-korrekciója minden felhasználó saját OpenAI API-kulcsát használja; nincs közös, fejlesztői API-keret. A kulcsot első használat előtt az AI-beállításoknál kell megadni. A SeakR a kulcsot felhasználónként elkülönítve, titkosítva tárolja a Supabase Vaultban, és csak hitelesített szerveroldali Edge Function fér hozzá. A kulcs soha nem kerül a nyilvános klienskódba. A helyi WebGPU/Ollama módok nem használnak OpenAI API-keretet.

A Communities modulban a közösségi adminisztrátorok és moderátorok felhasználónév alapján küldhetnek privát meghívót. A meghívott a Communities oldali Meghívásaim listában fogadhatja el vagy utasíthatja el; elfogadáskor a tagság szerveroldali triggerrel jön létre.


### Communities invitation security
Pending private invitations are visible to their recipient so the invitation inbox can display the community name and slug. The recipient can update only the `status` column (`accepted` or `declined`); invitation identity, target community, and timestamps are not writable by the recipient. Invitation creation is restricted to the required identity columns, with IDs and timestamps generated by the database.


### Community role administration
Community owners can assign or revoke admin and moderator roles. Admins can manage moderators and members but cannot grant admin, edit another admin, or modify the owner. Membership role changes are performed through an authenticated RPC; direct membership-table updates are disabled. Owner records cannot be removed by other members, and admin removal is limited to moderators and members.


### Unified community notifications
Community invitations, invitation responses, and membership role changes now create entries in the shared Social notification feed. The notifications table carries an optional community reference and is included in Supabase Realtime; Social refreshes the signed-in user's notification list when a notification row changes. Existing follow, reaction, and comment notifications remain supported.


### Recipe sharing and realtime chat
Recipes can be prepared as a share in the Recipe Sharing module and sent to a selected SeakR profile through Chat. The recipient receives the recipe title, description, ingredients, and preparation steps in the conversation. Direct-message changes are delivered through Supabase Realtime, with row-level access remaining limited to the sender and recipient. The `seakr_messages` table is included in the `supabase_realtime` publication.\n\n
### SeakR Web Push értesítések
A SeakR fiókközpont Push értesítések panelje eszközönként kezeli a böngésző push-előfizetéseit. A feliratkozások a `seakr_push_subscriptions` táblában, RLS-sel védve tárolódnak; a böngésző csak a saját előfizetését kezelheti. A `seakr-push` Edge Function kezeli a feliratkozást, leiratkozást, tesztértesítést és a push-küldést. A privát VAPID-kulcs soha nem kerül a kliensbe vagy a repositoryba.

**Szerveroldali működés:** a VAPID-kulcsokat a Supabase Vault tárolja; a privát kulcs nem kerül a kliensbe, a repositoryba vagy a böngészőbe. A `seakr-push` Edge Function a korlátozott, service-role RPC-n keresztül olvassa ki őket. Az értesítések automatikus továbbítását a `20261211213000_dispatch_push_notifications.sql` migráció hozza létre: az új `seakr_notifications` rekordok aszinkron módon eljutnak a push Edge Functionhöz. A webhook-hitelesítő érték szintén Vaultban van, és nem szerepel a migrációban vagy a klienskódban.

A felhasználó a SeakR fiókközpontban jelentkezzen be, nyissa meg a Push értesítések részt, és nyomja meg a „Push bekapcsolása” gombot. A böngésző engedélykérése csak erre a felhasználói műveletre jelenik meg. A „Tesztértesítés” gombbal ellenőrizhető a kézbesítés.

A push kézbesítés HTTPS-t és támogatott böngészőt igényel. iOS-en a webalkalmazást a kezdőképernyőre kell telepíteni, és az értesítéseket onnan kell engedélyezni. A felhasználó minden eszközön külön kapcsolhatja be vagy ki az értesítéseket. A jelenlegi integráció a SeakR Social értesítéseit továbbítja; további modulok eseményei fokozatosan kapcsolhatók hozzá.
