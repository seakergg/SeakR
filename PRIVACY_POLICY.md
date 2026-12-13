# SeakR – ADATVÉDELMI TÁJÉKOZTATÓ / PRIVACY NOTICE

**Verzió / Version:** 1.0  
**Hatályos / Effective:** 2026. december 13. / 13 December 2026

## MAGYAR

### 1. Adatkezelő és kapcsolat
A SeakR projekt kiadója és adatvédelmi kapcsolattartója: **Papp Andras**. E-mail: **seaker373@gmail.com**. Projekt: https://github.com/seakergg/SeakR. Az érintetti kérelmeket a fenti e-mail-címre lehet küldeni. Postacímet a kiadó nem adott meg, ezért azt nem tüntetjük fel. Nyilvános, üzletszerű terjesztés előtt ellenőrizni kell, hogy a megadott kapcsolattartási adatok megfelelnek-e a kiadóra és tevékenységére vonatkozó jogi követelményeknek.

A SeakR több különálló modult és külső szolgáltatást kapcsol össze. Az adatkezelés pontos köre attól függ, melyik modult, platformot és funkciót használod, milyen engedélyeket adsz, illetve mely külső szolgáltatókat kapcsolod össze.

### 2. Milyen adatokat kezelhet a SeakR?
A használt funkcióktól függően az alábbi adatkategóriák kezelése történhet:

- **Fiók és hitelesítés:** e-mail-cím, szolgáltatói azonosító, hitelesítési tokenek, fiók- és munkamenet-azonosítók, valamint a belépéshez és fiókösszekapcsoláshoz szükséges technikai adatok. A konfigurált OAuth-szolgáltatók közé tartozhat a Google, GitHub, Discord, Microsoft és Apple.
- **Profil és közösségi adatok:** felhasználónév, profilkép/avatar, profilbeállítások, közösségi tagságok, szerepkörök, meghívók, követések, reakciók, hozzászólások és értesítések.
- **Üzenetek és megosztások:** privát chatüzenetek, csatolt vagy megosztott receptadatok, sakkjátszma/PGN-adatok, közösségi üzenetek, munkaterületi megosztások és az ezekhez kapcsolódó metaadatok. Ezek a Supabase adatbázisában tárolódhatnak, a hozzáférést az alkalmazás adatbázis-szabályai korlátozzák.
- **Felhasználói tartalmak és fájlok:** feltöltött képek, avatarok, receptek, bejegyzések, projektek, kód, 3D-modellek, szkennelések és más, általad kiválasztott fájlok. A felhőbe feltöltött elemek a kapcsolódó tárhelyszolgáltatásban tárolódhatnak.
- **AI és API-adatok:** az AI-funkcióknál a prompt, a megadott kontextus, a feltöltött vagy feldolgozásra kiválasztott tartalom, valamint a szolgáltató válasza továbbításra kerülhet a kiválasztott AI-szolgáltatóhoz. Egyes SeakR AI és 3D-szkenner felhőfunkciókhoz saját OpenAI API-kulcs szükséges; a leírt architektúra szerint a kulcsot felhasználónként elkülönítve, szerveroldali Vault-tárolás kezeli, és hitelesített Edge Function használja.
- **Helyadatok:** a Pulse vagy más helyalapú funkció csak akkor kezelhet helyadatot, ha elindítod az adott funkciót és megadod a szükséges helyengedélyt. A helyadat megosztása más felhasználókkal vagy szolgáltatókkal az adott funkció beállításaitól függ.
- **Kamera, mikrofon és beszéd:** a kamerás szkenneléshez, hangparancsokhoz és beszédfelismeréshez a megfelelő engedély szükséges. A kamera képe, hang, átirat vagy ezekből származó adatok a kiválasztott funkciótól függően helyben vagy külső szolgáltatónál dolgozhatók fel.
- **Értesítések:** push-előfizetési végpontok, böngésző/eszköz technikai adatai és az értesítés kézbesítéséhez szükséges azonosítók. A push-funkció a Supabase és a böngésző push-szolgáltatása segítségével működhet.
- **Technikai és naplóadatok:** IP-cím, eszköz- és böngészőadatok, hozzáférési időpontok, hibák, napló- és biztonsági események a tárhely-, adatbázis-, CDN-, böngésző- vagy más szolgáltatók saját működésének részeként keletkezhetnek.

### 3. Célok, jogalapok és megőrzés
Az adatokat a megfelelő funkció biztosításához, fiók- és munkamenet-kezeléshez, üzenetek és tartalmak tárolásához/továbbításához, közösségek működtetéséhez, AI-kérések végrehajtásához, push értesítések kézbesítéséhez, biztonsághoz, hibakereséshez és jogi kötelezettségek teljesítéséhez lehet kezelni.

A lehetséges jogalap a konkrét adatfolyamtól függően:
- a felhasználó által kért szolgáltatás teljesítése vagy szerződéskötést megelőző lépések (GDPR 6. cikk (1) b));
- jogi kötelezettség teljesítése (6. cikk (1) c));
- jogos érdek, például a szolgáltatás biztonságának és visszaélések elleni védelmének biztosítása (6. cikk (1) f)), megfelelő érdekmérlegelés mellett;
- hozzájárulás, például opcionális engedélyhez vagy olyan adatkezeléshez, amelyhez a jogszabály hozzájárulást ír elő (6. cikk (1) a)).

A megőrzési idő funkciónként eltér. A fiókadatok és profilok a fiók fennállásáig, az üzenetek és közösségi tartalmak törlésig vagy a kapcsolódó szolgáltatás megszűnéséig, a fájlok a felhasználó vagy a szolgáltatás általi törlésig, a push-előfizetések leiratkozásig vagy törlésig maradhatnak meg. Biztonsági, visszaélés-megelőzési, biztonsági mentési vagy jogi okokból bizonyos adatok tovább is megőrizhetők. A pontos megőrzési és biztonsági mentési időtartamokat a használt Supabase-, tárhely-, CDN-, OAuth- és push-szolgáltatók beállításai és szabályzatai is befolyásolják; ezek nem minden esetben állnak a SeakR kiadójának kizárólagos ellenőrzése alatt.

### 4. Címzettek és nemzetközi adattovábbítás
A használt funkcióktól függően adatot kaphat:
- **Supabase:** hitelesítés, adatbázis, tárhely, szerveroldali Edge Functionök, Vault és push-integráció;
- **GitHub:** a Seakk/GitHub-integráció vagy a projekt repository-műveletei során;
- **OpenAI:** ha AI- vagy 3D-korrekciós felhőfunkció ezt a szolgáltatót használja;
- **OAuth-szolgáltatók:** ha Google, GitHub, Discord, Microsoft vagy Apple belépést/összekapcsolást választasz;
- **böngésző- és push-szolgáltatók:** webes push értesítések kézbesítéséhez;
- **beszéd-, térkép-, keresési, tárhely- és alkalmazásplatform-szolgáltatók:** ha az adott funkció használja őket.

E szolgáltatók önálló adatkezelőként vagy adatfeldolgozóként járhatnak el, a saját szerződéses és adatvédelmi szerepük szerint. A szolgáltatók adatokat az Európai Gazdasági Térségen kívülre is továbbíthatnak. Ilyen esetben az adattovábbítás jogalapja és garanciái – például megfelelőségi határozat vagy általános szerződési feltételek – az adott szolgáltató dokumentációjától és beállításaitól függenek.

### 5. Biztonság és hozzáférés
A SeakR a jelenlegi kialakítás szerint Supabase-hitelesítést, adatbázis-szintű hozzáférési szabályokat (RLS), szerveroldali funkciókat és titkos kulcsok Vaultban történő tárolását alkalmazhatja. A kliensoldali kódban csak nyilvános, kliens számára szánt kulcs szerepelhet; a privát service-role és szolgáltatói titkok szerveroldalon maradnak. Ennek ellenére internetes szolgáltatásnál teljes biztonság nem garantálható. Használj erős, egyedi jelszót, és ne oszd meg a belépési vagy API-kulcsaidat.

### 6. Érintetti jogok
A GDPR és az alkalmazandó jog alapján kérheted a személyes adataidhoz való hozzáférést, azok helyesbítését, törlését, kezelésük korlátozását, tiltakozhatsz az adatkezelés ellen, és kérheted az adathordozhatóságot, ha annak feltételei fennállnak. Hozzájárulás esetén azt bármikor visszavonhatod; ez nem érinti a visszavonás előtti adatkezelés jogszerűségét. Kérelmedet a **seaker373@gmail.com** címre küldd. Egyes adatokat közvetlenül a fiókbeállításokban vagy az érintett külső szolgáltatónál is törölnöd kell. A kérelmekre a GDPR szerinti határidőben válaszolunk.

### 7. Kiskorúak
A SeakR nem kifejezetten gyermekeknek készült. Kiskorú felhasználók csak a rájuk és az adott külső szolgáltatásra vonatkozó korhatár- és szülői hozzájárulási szabályok betartásával használhatják az érintett funkciókat. Ne tölts fel más személyről érzékeny adatot megfelelő jogalap vagy engedély nélkül.

### 8. Panasz és felügyeleti hatóság
Magyarország felügyeleti hatósága a Nemzeti Adatvédelmi és Információszabadság Hatóság (NAIH). Székhely: 1055 Budapest, Falk Miksa utca 9–11. Postacím: 1363 Budapest, Pf.: 9. Telefon: +36 (1) 391 1400. Web: https://naih.hu/ . E-mail: ugyfelszolgalat@naih.hu (e-mailben hatósági eljárás nem kezdeményezhető; hivatalos ügyindításhoz a NAIH online ügyintézési felületét használd). Panaszt tehetsz a szokásos tartózkodási helyed vagy a feltételezett jogsértés helye szerinti felügyeleti hatóságnál is.

### 9. Módosítások
A tájékoztató új funkció, adatkezelési cél, adatfeldolgozó vagy szolgáltató megjelenésekor frissülhet. Lényeges változás esetén új tájékoztatást és – ha szükséges – új hozzájárulást vagy elfogadást kérhetünk.

## ENGLISH

### 1. Controller and contact
SeakR project publisher and privacy contact: **Papp Andras**. Email: **seaker373@gmail.com**. Project: https://github.com/seakergg/SeakR. Data-subject requests may be sent to the email above. No postal address is stated because the publisher has not provided one. Before public commercial distribution, verify that the published contact details meet the legal requirements applicable to the publisher and its activities.

SeakR connects multiple modules and third-party services. The exact processing depends on the modules, platform, and features you use, the permissions you grant, and the external providers you connect.

### 2. Categories of data that SeakR may process
Depending on the features used, the following categories may be processed:

- **Account and authentication:** email address, provider identifier, authentication tokens, account and session identifiers, and technical data needed for sign-in and account linking. Configured OAuth providers may include Google, GitHub, Discord, Microsoft, and Apple.
- **Profile and community data:** username, profile image/avatar, profile settings, community memberships, roles, invitations, follows, reactions, comments, and notifications.
- **Messages and shares:** private chat messages, shared recipe data, chess game/PGN data, community messages, workspace shares, and related metadata. These may be stored in the Supabase database, with access restricted by the database's access-control policies.
- **User content and files:** uploaded images, avatars, recipes, posts, projects, code, 3D models, scans, and other files you select. Items uploaded to cloud storage may be stored by the relevant storage provider.
- **AI and API data:** AI prompts, supplied context, content selected for upload or processing, and provider responses may be sent to the selected AI provider. Some SeakR AI and 3D-scanner cloud features require your own OpenAI API key; the documented architecture uses per-user separation and server-side Vault storage, accessed by authenticated Edge Functions.
- **Location data:** Pulse or another location-based feature may process location only when you start the feature and grant the required location permission. Sharing with other users or providers depends on the feature settings.
- **Camera, microphone, and speech:** camera scanning, voice commands, and speech recognition require the relevant permission. Camera images, audio, transcripts, or derived data may be processed locally or by an external provider, depending on the feature.
- **Notifications:** push subscription endpoints, browser/device technical information, and identifiers needed to deliver notifications. Push may use Supabase and the browser's push service.
- **Technical and log data:** IP address, device and browser information, access timestamps, errors, and security events may be generated by hosting, database, CDN, browser, or other providers as part of their normal operation.

### 3. Purposes, legal bases, and retention
Data may be processed to provide the requested features, manage accounts and sessions, store and deliver messages and content, operate communities, fulfil AI requests, deliver push notifications, maintain security, troubleshoot errors, and comply with legal obligations.

Depending on the specific data flow, possible legal bases include:
- providing a service requested by you or taking steps before entering a contract (GDPR Article 6(1)(b));
- compliance with a legal obligation (Article 6(1)(c));
- legitimate interests, such as service security and abuse prevention (Article 6(1)(f)), subject to an appropriate balancing assessment;
- consent, for example for optional permissions or processing for which consent is legally required (Article 6(1)(a)).

Retention varies by feature. Account and profile data may remain while the account exists; messages and community content until deleted or the relevant service ends; files until deleted by you or the service; and push subscriptions until unsubscribed or deleted. Some data may be retained longer for security, abuse prevention, backups, or legal reasons. Exact retention and backup periods are also affected by the settings and policies of Supabase, hosting, CDN, OAuth, and push providers and may not be under the SeakR publisher's exclusive control.

### 4. Recipients and international transfers
Depending on the features used, data may be received by:
- **Supabase:** authentication, database, storage, server-side Edge Functions, Vault, and push integration;
- **GitHub:** when using Seakk/GitHub integration or project repository operations;
- **OpenAI:** when an AI or 3D-correction cloud feature uses that provider;
- **OAuth providers:** when you choose Google, GitHub, Discord, Microsoft, or Apple sign-in/linking;
- **browser and push providers:** to deliver web push notifications;
- **speech, maps, search, hosting, and app-platform providers:** where the relevant feature uses them.

These providers may act as independent controllers or processors according to their respective contractual and privacy roles. Providers may transfer data outside the European Economic Area. The transfer mechanism and safeguards, such as an adequacy decision or Standard Contractual Clauses, depend on the relevant provider's documentation and configuration.

### 5. Security and access
The current SeakR design may use Supabase authentication, database-level access controls (RLS), server-side functions, and Vault storage for secret keys. Only public client-side keys intended for browser use should be included in client code; private service-role and provider secrets must remain server-side. However, complete security cannot be guaranteed for an internet service. Use a strong, unique password and do not share sign-in credentials or API keys.

### 6. Your rights
Under the GDPR and applicable law, you may request access to your personal data, rectification, erasure, restriction of processing, object to processing, and request data portability where the conditions apply. You may withdraw consent at any time without affecting the lawfulness of processing before withdrawal. Send requests to **seaker373@gmail.com**. Some data may also need to be deleted through account settings or directly with the relevant external provider. Requests will be handled within GDPR time limits.

### 7. Minors
SeakR is not specifically designed for children. Minor users may use relevant features only in compliance with age limits and parental-consent rules applicable to them and to each external service. Do not upload sensitive information about another person without an appropriate legal basis or permission.

### 8. Complaints and supervisory authority
Hungary’s supervisory authority is the National Authority for Data Protection and Freedom of Information (NAIH). Registered office: 1055 Budapest, Falk Miksa utca 9–11, Hungary. Postal address: 1363 Budapest, P.O. Box 9. Phone: +36 (1) 391 1400. Website: https://naih.hu/ . Email: ugyfelszolgalat@naih.hu (formal proceedings cannot be initiated by email; use NAIH’s official online procedure for formal submissions). You may also complain to the supervisory authority in your habitual residence or where the alleged infringement occurred.

### 9. Changes
This Notice may be updated when features, processing purposes, processors, or providers change. Material changes may require renewed notice and, where legally required, renewed consent or acknowledgement.

**Reference information:**  
- GDPR Article 13: https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/  
- NAIH: https://naih.hu/

**Megjegyzés / Note:** Ez a tájékoztató a SeakR repository jelenleg elérhető leírása és technikai kialakítása alapján készült tervezet, nem jogi szakvélemény vagy teljes körű adatvédelmi audit. A tényleges adatfolyamokat, szolgáltatói beállításokat, adatmegőrzési időket és adatkezelői szerepeket nyilvános terjesztés előtt ellenőrizni kell. / This Notice is a draft based on the currently available SeakR repository documentation and technical design, not a legal opinion or a complete privacy audit. Actual data flows, provider settings, retention periods, and controller roles must be verified before public distribution.
