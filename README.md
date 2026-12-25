# Anatomy Album: User Manual

Medical student-der jonno Viscera Demonstration ar Cadaver Dissection video library.

## Suchipotro
1. Ki ki ache
2. Folder-er file gulo
3. Computer-e chaliye dekha (Demo mode)
4. Real database jog kora (Supabase)
5. Website online kora
6. Admin panel use kora
7. Student ra ja ja korte parbe
8. Poriborton ar maintenance
9. Somossha ar somadhan
10. Nirapotta, simaboddhota ar niyom

---

## 1. Ki ki ache

| Ongsho | Kaj |
|---|---|
| Public website | Home, category, Anatomy Library, search, video player, Saved |
| Admin panel | Video ar category jog, edit, delete; analytics; password bodlano |
| Backend | Supabase: database, login, thumbnail storage |

Kono build step ba installation lage na. Shudhu HTML, CSS ar JavaScript file.

## 2. Folder-er file gulo

| File | Ki ache |
|---|---|
| `index.html` | Site-er mul page |
| `css/styles.css` | Rong, layout, mobile design |
| `js/config.js` | **Shudhu ei file-ei apnar Supabase URL ar key boshben** |
| `js/data.js` | Database-er sathe jogajog, demo mode-er sample data, region list |
| `js/app.js` | Public page ar video player (nijossho controls: seek bar, 10s skip, speed, volume, theater, fullscreen; Space/K, J/L, M, T, F shortcut; bam/dan-e double-tap 10s skip; note-er jaygay seek bar-e marker) |
| `js/admin.js` | Admin panel |
| `js/atlas.js` | Home-er body atlas (control, region, backup 2D chobi) |
| `js/atlas3d.js` | 3D viewer |
| `models/` | Male ar female 3D model, structure list, license |
| `vendor/three/` | Three.js r170 (MIT license) |
| `js/study.js` | Notes, self-test, studied mark, quick search |
| `js/ui.js` | Card, icon, message-er moto common jinish |
| `supabase/schema.sql` | Database ar security toiri korar script |

## 3. Computer-e chaliye dekha (Demo mode)

`js/config.js`-e URL ar key khali thakle site demo mode-e chole.

1. `anatomy-vault.zip` unzip korun.
2. Python install na thakle python.org theke install korun.
3. `anatomy-vault` folder-er bhitore terminal (Windows-e Command Prompt) kholen.
4. Run korun:
   - Windows: `py serve.py`
   - Mac/Linux: `python3 serve.py`
5. Browser-e `http://localhost:8000` kholen.
6. Bondho korte terminal-e `Ctrl + C`.

`index.html` double-click korle 3D model load hobe na, YouTube video-o nao cholte pare. Upore-r niyom-e chalan.

**Demo mode-er bishoy**
- 9 ta sample entry thake, kono video chara.
- Admin panel-e password lage na.
- Apnar change shudhu oi browser-e thake, onno keu dekhe na.
- Admin > Settings > Reset demo data dile shob ager moto hoy.

## 4. Real database jog kora (Supabase)

Supabase-er menu-r naam majhe majhe bodlay, tai ektu onno rokom hote pare.

### Dhap 1: Project toiri
1. supabase.com-e account khulun.
2. **New project** din. Naam, database password ar kacher region (jemon Singapore) select korun.
3. Database password ta nirapod jaygay rakhun.

### Dhap 2: Database toiri
1. Ba pasher **SQL Editor** kholen.
2. `supabase/schema.sql`-er puro lekha copy kore paste korun.
3. **Run** din. "Success" dekhale hoyeche.

Ete table, security rule, `thumbnails` storage ar 2 ta category toiri hoy.

### Dhap 3: Public sign-up bondho
**Authentication > Sign In / Providers**-e giye "Allow new users to sign up" off korun.

### Dhap 4: Admin account
1. **Authentication > Users > Add user**-e email ar shokto password din. "Auto Confirm User" on rakhun.
2. SQL Editor-e nijer email boshiye run korun:

```sql
insert into public.admins (user_id)
select id from auth.users where email = 'you@example.com';
```

Arekjon admin lagle tar jonno-o ei duita kaj korun.

### Dhap 5: Website-er sathe jog
1. Project Settings theke **Project URL** ar **anon** (ba **publishable**) key copy korun.
2. `js/config.js` Notepad ba je kono text editor-e kholen:

```js
window.APP_CONFIG = {
  SUPABASE_URL: 'https://xxxx.supabase.co',
  SUPABASE_ANON_KEY: 'apnar-anon-ba-publishable-key'
};
```

3. Save kore page reload din.

> **Shabdhan:** `service_role` ba `secret` key kokhono ei file-e diben na. Oi key pele je keu puro database muche dite parbe.

### Dhap 6: Check korun
- [ ] Admin panel-e dhukte email-password chaiche
- [ ] Vul password-e dhukte dicche na
- [ ] Ekta video add kora gelo
- [ ] Custom thumbnail upload holo
- [ ] Video play holo
- [ ] Onno phone theke site-e video ta dekha jacche
- [ ] Draft video logout obosthay dekha jacche na

## 5. Website online kora

**Netlify (shobcheye shohoj)**
1. app.netlify.com/drop kholen ar account diye login korun.
2. `anatomy-vault` folder ta (zip na, unzip kora folder) drag kore charun.
3. Je link paben setai apnar website.

**Onno upay:** Vercel, Cloudflare Pages ba GitHub Pages. Build command khali rakhben.

Online korar age `js/config.js`-e value boshano hoyeche kina dekhun. Na hole sobai demo mode dekhbe.

## 6. Admin panel use kora

Website-e kono Admin Login button nei. Admin email-password diye normal login korun, tahole menu-te **Admin panel** dekhabe. (Ba address-e `#/admin` likhun.)

### Free mode (trial bondho)
**Admin panel > Free mode** switch on korle free trial, countdown, banner, Membership page sob hide hoye jabe ebong sobai full free pabe. Off korle ager moto trial/payment cholbe. Era age `supabase/schema.sql` run kore nin.

### Video jog kora
Age YouTube-e video upload korun. Visibility **Unlisted** ba **Public** rakhun, **Allow embedding** on rakhun. Tarpor **Add New Video**:

| Field | Ki diben |
|---|---|
| Video title | Obosshoi dite hobe |
| YouTube URL | `youtu.be/...`, `youtube.com/watch?v=...`, Shorts link ba 11 okkhor-er ID |
| Main category | Viscera, Cadaver ba apnar banano category |
| Anatomical region | 7 ta region-er ekta |
| Subcategory | Iccha moto, jemon "Mediastinum" |
| Duration | Link dile YouTube theke nijei boshe jay (preview load howar por kichu second lage). Boshle nijer hate bodlate paren. `12:34` ba `1:02:03` format |
| Display order | Chhoto number age ashe |
| Custom thumbnail | JPG, PNG, WebP; 16:9 bhalo. Na dile YouTube-er thumbnail ashbe |
| Description | Video-r niche dekhabe |
| Anatomical structures | Comma diye: `Phrenic nerve, Aorta`. Search-eo kaje lage |
| Clinical correlation | Iccha moto |
| Featured | Home-er Featured row-te ashbe |
| Published | Tick na thakle Draft, student ra dekhbe na |

Dan pashe **Live preview** dekhe **Save video** din.

Home-er boro banner-e Featured video-gulor moddhe jetar display order shobcheye kom seta ashe. Kono Featured na thakle shobcheye notun video.

### Manage Videos
- **Search box:** title ba region diye khuje ber kora.
- **Upor/niche teer:** kromo bodlano (search box khali thakte hobe).
- **Published/Draft:** ek click-e lukano ba dekhano.
- **Star:** Featured on/off.
- **Pencil:** edit.
- **Trash:** delete. Ferot ana jay na.

### Manage Categories
- Naam, description, icon (4 ta) ar rong diye notun category banan.
- Video ache emon category delete hoy na. Age video gulo onno category-te soran.

### Dashboard ar Analytics
Total video, total view, shobcheye beshi dekha video, category-wise view ar region-wise video.

View gona hoy video play shuru hole, ek browser session-e ek video-r jonno ekbar.

### Settings ar Logout
Password bodlan (kompokkhe 8 okkhor). Kaj sheshe, bishesh kore onner computer-e, **Logout** din.

## 7. Student ra ja ja korte parbe

- **Search:** title, structure, region, category diye.
- **Filter ar sort:** Recently Added, A–Z, Most Watched, Curated order.
- **Save for later:** video "Saved" page-e thake.
- **Continue Watching:** jekhane thamiyechilo sekhan theke.
- **Related, Previous, Next video.**

Student-der login lage na. Saved ar watch history shudhu tar nijer device-e thake.

**3D body atlas:** Home-e body ta drag kore ghoran. Kono structure-e click korle tar naam, milti video ar region-er link ashe.
**Phone-e:** Page-e body ta preview, tai upor angul diye scroll korle page-i scroll hoy. Body-r upor tap korle ba cyan "Explore in 3D" button chaple body **full screen**-e khule jay. Okhane ek angul diye ghorano, dui angul diye upor-niche/dan-bam sorano (pan) ar pinch zoom, layer chips, Male/Female ar structure search kora jay, kono scroll conflict nei. Bondho korte upor-dane ✕ chapun. Tablet/desktop-e age-r moto page-e sorasori drag kora jay.

- **Layer:** Skeleton, Muscles, Organs, Vessels, Nerves.
- **Male / Female**, rotate, zoom, Reset, ar "Find a structure" list.
- Shob screen-e nijei load hoy (8 MB, female model alada 8 MB). Load na hole button-e karon dekhay.
- 3D load na hole ba WebGL na thakle 2D schematic chobi dekhay.
- Video-r title, subcategory ba structures-e organ-er naam likhle (jemon "Liver") 3D theke video ta khuje paoa jay.

**Model-er simaboddhota**
- Nerve bolte shudhu cranial nerve ar spinal cord ache. Brachial plexus, sciatic nerve egulo nei.
- Female model-er bhitorer onek ongsho male data theke mapiye boshano.
- Porar material hisebe chalanor age anatomy teacher diye dekhiye nin. Diagnosis-er jonno na.

**License (CC BY 4.0):** 3D atlas-er niche credit line ta muchben na. `models/ATTRIBUTION.md` folder-ei rakhben.

**Study map:** kon region-er koyta video pora hoyeche ta ring-e dekhay. Video 90% dekhle nijei "Studied" hoy, ba "Mark as studied" button dile.

**My notes:** video cholar somoy note likhle oi muhurto shoho save hoy. Somoy-te click korle video sekhane chole jay.

**Test myself:** Key structures lukiye rakhe, tap korle dekhay.

**Quick search:** `Ctrl + K` (Mac-e `Cmd + K`) ba `/` chapun.

**Surprise me:** na-pora video theke ekta khule. **Light/Dark:** upore-r surjo button.

Notes, studied mark ar theme shob student-er nijer device-e thake.

**Keyboard shortcut (computer)**

| Key | Kaj |
|---|---|
| Space / K | Play, pause |
| J / L | 10 second pichone, samne |
| ← / → | 5 second pichone, samne |
| M | Mute |
| T | Theater mode |
| F | Fullscreen |

YouTube video-r upore click korar por key gulo YouTube-er niyom-e kaj kore. Page-er khali jaygay click korle abar site-er shortcut chole.

## 8. Poriborton ar maintenance

**Notun video:** shudhu admin panel theke. Website abar upload korte hoy na.

**Code ba design bodlale:** puro folder abar upload korun. `config.js`-er value jeno thake.

**Rong bodlano:** `css/styles.css`-er uporer `:root` line-e `--bg`, `--cyan`, `--teal` (light theme-er jonno porer line).

**Site-er naam bodlano:** `js/app.js`-e "Anatomy Album", `index.html`-er title.

**Region bodlano:** `js/data.js`-er `REGIONS` list bodlan, `supabase/schema.sql`-er list-o bodlan, tarpor SQL Editor-e notun list diye run korun:

```sql
alter table public.videos drop constraint videos_region_check;
alter table public.videos add constraint videos_region_check check (region in
  ('Thorax','Abdomen','Pelvis and Perineum','Upper Limb','Lower Limb','Head and Neck','Neuroanatomy'));
```

Purono region-e video thakle age seta bodle nin.

**Password bhule gele:** site-e "forgot password" nei. Authentication > Users theke user delete kore abar toiri korun, tarpor Dhap 4-er SQL run korun. Video muche jabe na.

**Admin soriye dewa:** Authentication > Users theke user delete korun.

**Backup:** majhe majhe Table Editor theke `videos` ar `categories` CSV export kore rakhun.

**Free plan:** onekdin (praay ek shoptaho) use na hole Supabase project pause hote pare. Dashboard theke abar chalu kora jay.

## 9. Somossha ar somadhan

| Somossha | Karon ar somadhan |
|---|---|
| Sample video dekhacche | `config.js` khali, ba purono file upload hoyeche |
| "Could not load" | URL/key vul, internet nei, project pause, ba `schema.sql` run hoy nai |
| "Invalid login credentials" | Email ba password vul |
| "This account is not an admin" | Dhap 4-er SQL run hoy nai ba email mile nai |
| "Check your admin permission" | Account ta `admins` table-e nei |
| Video embed hocche na | Private, deleted, embedding off, ba age-restricted |
| Thumbnail upload hoy na | `schema.sql` abar run korun; JPG/PNG/WebP din |
| Student video dekhte pacche na | Video "Draft" ache; Published korun |
| Change dekha jacche na | `Ctrl + F5` diye reload |

Onno kichu hole browser-e `F12` > **Console**-er lal lekha ta dekhun.

## 10. Nirapotta, simaboddhota ar niyom

**Nirapotta**
- Ke ki korte parbe ta database nijei thik kore (Row Level Security). Shudhu admin likhte pare.
- `anon`/`publishable` key public thakle shomossha nei. `secret` key gopon rakhun.

**Simaboddhota**
- Unlisted video-r link pele je keu dekhte pare.
- Student login nei.
- View count approximate; keu chaile barate pare.
- Video delete korle ba thumbnail bodlale purono chobi Storage-e theke jay. Majhe majhe Storage > thumbnails theke muchte paren.
- Video player-er controls website-er nijossho design (video-r bhitore). Tai YouTube-er quality ar captions menu ba Picture-in-Picture ei player-e nei; dorkar hole player-er "Watch on YouTube" icon-e click korun.

**Cadaver content-er niyom**
- Protisthaner likhito onumoti nin.
- Donor-er mukh, tattoo, naam ba porichoy bojha jay emon kichu rakhben na.
- YouTube-er graphic content niti mene cholun.
- Onner video ba chobi onumoti chara use korben na.

## 3D model load na hole
Button-e ja lekha ashbe sheta dekhun:
- **server file type problem:** Windows-e `http.server` .js file ke vul type-e dey. `serve.py` diye chalan, ba Netlify/Vercel-e upload korun.
- **models folder missing:** `models/` ar `vendor/` folder upload hoy nai. Puro folder upload korun.
- **WebGL is off:** browser-er hardware acceleration chalu korun. Tokhon 2D chobi dekhabe.


## Photo cards (video-r niche)

Prottek video-te joto iccha photo card rakha jay. Card-gula video player-er niche grid-e thake. Prottek card-e ekta chobi, chobi-r niche description, ar tap korle card flip hoy (pichon-e boro kore description dekhay; lekha kokhono ulta hoy na).

- **Admin:** Add/Edit Video form-er "Photo cards" part-e "Add pictures" chepe ekbare onek chobi select korun (prottek chobi-r jonno ekta card toiri hoy). Tarpor prottek card-e description (ar chaile title) likhun. "Hide the description until the card is flipped" tick korle description shudhu flip korle dekhabe. Up/down diye order bodlano jay. Chobi auto resize hoy.
- **Student:** grid-e card dekhe, tap korle flip, abar tap korle ferot. "Flip all" button-e shob card ekshathe flip hoy. Keyboard-e Tab diye card-e giye Enter/Space chaple flip hoy.
- **Supabase-e ekbar SQL chalate hobe:** `supabase/schema.sql`-er sheshe `videos.cards` column add kora ache. SQL Editor-e shei ongshota (alter table ... add column cards) run korun. Na korle card save hobe na, kintu baki shob thik cholbe.

## Manuals (VisceraX) - Supabase-e rakha

VisceraX-er page, cover ar PDF ekhon GitHub-e nei. Shob file Supabase-er **private** `manuals` bucket-e thake, ar details (title, description, topics, author) `manuals` table-e. Shudhu free trial ba paid access thaka member-ra file khulte pare; je login kora nei ba trial shesh, se pabe na (server-ei lock). Student-ra "Read online" diye site-er bhitore page by page pore ar "Download PDF" diye PDF nite pare.

Ekbar setup:
1. Supabase SQL Editor-e `supabase/schema.sql` run korun (manuals table, private bucket ar VisceraX-er details toiri hoy).
2. Admin panel > **Manuals** > VisceraX-er **Edit** chapun. "Page images" e `p01` theke `p11` ek sathe select korun, cover (optional) ar PDF select kore **Save manual** chapun. Image webp na hole nijei webp kore upload hoy.

**Free demo ar premium:** free trial-e thaka member demo version dekhe (GitHub-er `demo/visceraX-part-1/` folder-er cover, 3 ta page ar "Unlock the full guide" page, ar `guide-demo.pdf`). Payment kore access nile Supabase-er pura (premium) version dekhe ar pura PDF nite pare. Server-ei lock: trial member private bucket-er file khulte pare na. Demo-te kon manual-er koyta page thakbe ta `demo/demo.json`-e likha (`{"visceraX-part-1":{"pages":4}}`). Je manual-er demo nei, trial member-er kache oi manual "Premium" lock hoye thake.

**Telegram line:** cover page chara prottek page-er top right corner-e plain text-e `Join telegram channel: https://t.me/medinote_139` chapa ache. Website-e oi text-er opor link bosano ache, PDF-eo clickable.

**Membership link:** `https://ahmed-istiaq.github.io/Anatomy-album/membership/` shorto link-e shorashori Membership (payment) page-e niye jay, login thakle direct, na thakle login-er por. Demo PDF-er last page-er "Unlock the full guide" button ei link-e jay. Website-e Membership khuje pawar jonno: header-e "Unlock" button, home page-er banner, menu-te "Membership" ar demo-r last page-e unlock card.

Notun manual: Admin > Manuals > **New manual**, ID (jemon `visceraX-part-2`), title, page image ar PDF dilei hobe. "Published" tick tulle member-ra dekhbe na. Home page slider-e page dekhate "Home page slider pages" e `3: Spleen and liver` moto line likhun.

## Detailed 3D model (Human Atlas)

Basic model default thake (open-anatomy-3d). 3D box-er upore "Basic model | Detailed model (heavy)" toggle ache. **Detailed** chaple tokhon-i Human Atlas-er data (2,234-ta structure, proay 33 MB) download hoy ar **site-er nijer 3D viewer-er moddhei** (iframe chara) dekhay, tai layer dock, search, structure card ar full screen Basic-er moto-i kaj kore. Page khulle ei file gulo **download hoy na**.

- **Build:** deploy-er shomoy GitHub Actions `scripts/build-human-atlas.sh` chalay. Eta shudhu Human Atlas-er model data `human-atlas/` folder-e copy kore (Node/npm lage na). Folder repo-te commit hoy na (`.gitignore`-e ache). Fail korle baki site thik thake, Detailed-e error state dekhay.
- **Local-e chalate chaile:** `./scripts/build-human-atlas.sh && python3 serve.py`
- **Version:** `HUMAN_ATLAS_COMMIT` pin kora ache (`scripts/build-human-atlas.sh`). Notun version nite oi commit id bodlan.
- **Phone:** phone ba kom memory-r device-e Detailed chaple age warning dekhay (Load anyway / Cancel).
- **License:** Human Atlas MIT license `licenses/human-atlas-LICENSE` ar build-er `human-atlas/LICENSE`-e thake. Credit 3D box-er niche dekhay.

## Model cache (device-e save thake)

Prothom bar 3D model download hole browser/phone-e `sw.js` (service worker) seta device-e rekhe dey. Porer bar theke Basic ar Detailed duto-i druto load hoy, abar download hoy na. Model theke jabe na jotokkhon browser cache clear na kore.

- Model file (`models/*.glb`) ba Human Atlas version bodlale `sw.js`-er prothom line-e `CACHE = 'av-assets-v1'` ke `v2`, `v3`... koro. Tahole sobar device-e notun file ekbar download hobe.
- iPhone/iPad-er Safari kichu din (~7 din) site na khulle cache nije theke muche dite pare; tokhon abar ekbar download hobe.
- Basic model prothom user touch korar age dhire ghure, touch korle ghora thame.


## Sign in with Google (login gate) setup

Site e dhukar agei ekta sign in / sign up screen ashe. Kaj korar jonno ei 4 ta step korte hobe (ekbar matro):

1. **SQL chalao:** Supabase > SQL Editor e `supabase/schema.sql` er shesh er "Accounts: member profiles" part (ba pura file, safe) paste kore Run koro. Eta `profiles` table banay.
2. **Google Cloud:** console.cloud.google.com > APIs and Services > Credentials > Create credentials > OAuth client ID > Application type **Web application**. "Authorized redirect URIs" e dao: `https://ekmozifrilosaavckjbs.supabase.co/auth/v1/callback`. Create korle **Client ID** ar **Client secret** pabe. (Prothombar "OAuth consent screen" o set korte bolbe: App name, tomar email.)
3. **Supabase:** Authentication > Providers > Google > Enable, Client ID ar Client secret paste kore Save. Secret kokhono website er code e dio na.
4. **Supabase URL Configuration:** Authentication > URL Configuration e Site URL = `https://ahmed-istiaq.github.io/Anatomy-album/` ar Redirect URLs e eita add koro (ar local test korle `http://localhost:8000/`).

Email sign up chalate chaile Authentication > Providers > Email on rakho. Email confirm na chaile "Confirm email" off koro.
Admin account (email/password) o ei gate diye dhuke, tai tar profile form ashe na. Members der info dekhte Supabase > Table Editor > `profiles`.

## Free trial, bKash payment ar admin access (Banglish)

**Kivabe kaj kore**
- Notun member account banale **3 din free trial**. Existing member der trial shuru hoy jeidin SQL run kora hoy.
- Trial sesh hole ekta screen ashe: bKash e **৳39** (Send Money) `01919716394` e pathate hoy, reference e `Anatomy Album service` likhte hoy, tarpor **Transaction ID (TrxID)** submit korte hoy.
- Admin panel > **Payments** e pending list ashe. bKash app e TrxID mil dekhe **Approve +30 days** chaplei 30 din access. Mile na gele **Reject** (karon likhe dite hoy, member dekhbe).
- Admin panel > **Members** e je kauke **+7 days / +1 month / +1 year / Unlimited** dite paro, ba **Revoke** kore access shesh kore dite paro.
- Member nijer access dekhe: header e "Free trial: 2 days left" chip, click korle Membership page (age-i taka dewa jai).

**Setup (ekbar)**
1. Supabase > SQL Editor e notun `supabase/schema.sql` pura paste kore Run koro (aager sob ache, notun ongsho jog hobe, bar bar run kora safe).
2. Run korar din theke shob existing member er 3 din trial shuru hobe.
3. Number ba dam bodlate chaile `js/access.js` er upore `BKASH` ar `PRICE`, ar SQL e `amount` default.

**Ki lock hoy ar ki hoy na (shotti kotha)**
- **Video list/link server e lock**: database nijei trial/paid chhara video dei na. Browser er code bodlalew khola jabe na.
- **3D model file ar site er code lock hoy na** (VisceraX ekhon private storage-e, tai locked): eigulo GitHub Pages e public file, shudhu website e dhukte hole payment lage. Je file er direct link jane se khulte pare.


## YouTube likes (optional)
Video page-er **Like** button sobar jonno kaj kore: like ei website-e gona hoy (prottek member ekta kore like dite pare). Etar jonno `supabase/schema.sql` run kore nin.

Like jeno **asol YouTube video-te-o** jay, tar jonno Google-er ekta Client ID lagbe (eta public, secret na):
1. Google Cloud Console-e project khulun > **APIs & Services > Library > YouTube Data API v3 > Enable**.
2. **OAuth consent screen** banan. Scope-e `https://www.googleapis.com/auth/youtube.force-ssl` joge korun.
3. **Credentials > Create credentials > OAuth client ID > Web application**. **Authorized JavaScript origins**-e `https://ahmed-istiaq.github.io` din.
4. Client ID ta `js/config.js`-er `GOOGLE_CLIENT_ID`-e boshan. (Client secret kothao boshaben na.)

Mone rakhben: Google verify na kora porjonto app-ta "Testing" mode-e thake, tokhon shudhu apnar deya test user-ra (max 100) YouTube like pathate parbe. Sobar jonno chalu korte Google-er verification lagbe. Je member Google permission dibe na, tar like shudhu website-e thakbe.

## New video alerts (Web Push) setup (Banglish)

Notun video publish korle member der phone/PC te thumbnail + title soho alert jabe.

1. Supabase > SQL Editor e latest `supabase/schema.sql` run koro (push table, `notified_at`).
2. Nijer PC te `npx web-push generate-vapid-keys` chalao. **Private key kauke dio na, GitHub e rakho na.**
3. **Public key** ta `js/config.js` er `VAPID_PUBLIC_KEY` e boshao.
4. Supabase > Edge Functions > New function, name `notify-new-video`, `supabase/functions/notify-new-video/index.ts` er code paste kore Deploy koro.
5. Edge Functions > Secrets e dao: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (`mailto:tomar-email`), `SITE_URL` (`https://ahmed-istiaq.github.io/Anatomy-album/`).
6. Admin panel e video save korar somoy "Send alert" tick thakle published video r alert jabe. Ekbar gele aar jabe na (tick kore abar pathano jay).

Note: iPhone/iPad e site Home Screen e add kore (iOS 16.4+) app theke alert on korte hobe. Image Android/PC te dekhabe, iOS e na-o dekhate pare. Member ke nijer device e alert on korte hobe.
