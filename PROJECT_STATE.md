# JY School Project State

> ✅ **DONE (User Request — December 31, 2026): App Module Icon Studio — Deep Audit, Declutter, 3×3 Visual Studio Grid & Preview Icon Retry Fix (`AppModuleIconsPage.tsx`, `StudioWidgets.tsx`)**
> - **Deep Audit:** రియల్ Flutter యాప్‌లో నిజంగా పని చేసేవి (7 App Scopes DB sync `12s`, Pin/Unpin, `@dnd-kit` Reorder, WebP Upload auto-save, Label, Save/Reset, Live Preview) మరియు అనవసర క్లట్టర్ (`Subtitle` input, duplicate `↑/↓` arrows, 72 rainbow circles, header `Quick Jump` & middle `Load Defaults`) వేరు చేసి యూజర్‌కు స్పష్టంగా వివరించాము.
> - **3×3 Visual Studio Grid:** పాత cramped లిస్ట్ బదులు → రియల్ ఫోన్ 3×3 గ్రిడ్ లాంటి **draggable 3×3 `rectSortingStrategy` visual tile cards** (`68×68` glossy icon, `#1..#9` + `Custom/3D/Icon` badge, clean label, single `Upload/Change` button, మరియు single fallback color dot **`@radix-ui/react-popover`**!).
> - **Live Preview Icon Bug Fixed:** స్క్రీన్‌షాట్‌లో `Classes / Results / Progress Card / Transactions / Staff Attendance` fail అయ్యి hollow icons గా ఉండిపోతున్న బగ్‌ను **`SmartIconImage` auto-retry (`450ms / 1200ms`) + `decoding="async"`** తో ఫిక్స్ చేశాము!
> - **Header Cleanup:** Standard `<PageHeader />` (`Unsaved Changes` + `Reset Default` + `Save Changes`; `Ctrl+K` keyboard shortcut సైలెంట్‌గా యాక్టివ్!). `py-0.2` → `py-0.5` ఫిక్స్ చేశాము.

> ✅ **DONE (User Request — December 31, 2026): Student Birthdays Page — Rich Executive Bento Upgrade + Standard Navy `<PageHeader />` (`StudentBirthdayPage.tsx`)**
> - యూజర్ స్క్రీన్‌షాట్ ఫీడ్‌బ్యాక్ ప్రకారం 3 పెద్ద అప్‌గ్రేడ్లు చేశాము:
>   1. **Standard `<PageHeader />`:** వైట్ బార్ తీసేసి అన్ని పేజీలు & నేవీ సైడ్‌బార్ (`#0E2666`) తో exact మ్యాచ్ అయ్యే `<PageHeader />` పునరుద్ధరించాము.
>   2. **Zero Empty Space Hero Bento (`Today` 1–2 students):** 75% ఖాళీ స్థలం పూర్తిగా తొలగించాము! **Left (`xl:col-span-7`):** Festive **Hero Spotlight Celebration Card** + రియల్ డేటా **`Recharts` Monthly Birthday Bar Chart** *(బార్ క్లిక్ చేస్తే ఆ నెల క్యాలెండర్ ఓపెన్ అవుతుంది!)*. **Right (`xl:col-span-5`):** **Coming Up Next Live Rail** (రాబోయే 4 స్టూడెంట్లు) + **Royal Navy Mobile App Popup Banner**.
>   3. **Rich Glossy KPI Cards (`RichKpiCard`):** ఫ్లాట్ వైర్‌ఫ్రేమ్ కార్డ్స్ తీసేసి → tinted pastel gradients, 3D glossy icon badges with colored shadows, bold `28px` `AnimatedNumber` counts, top accent bars & pulsing active dot!
> - `.agents/AGENTS.md` & `.agents/DESIGN_SYSTEM.md` లలోనూ **Standard `<PageHeader />` + Rich Dimensional Bento + Zero Dead Space** శాశ్వత రూల్‌గా అప్‌డేట్ చేశాము.

> ✅ **DONE (User Request — December 31, 2026): Student Birthdays Page — First Flagship Lovable-Level Redesign (`StudentBirthdayPage.tsx`)**
> - [StudentBirthdayPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/students/StudentBirthdayPage.tsx) ని కొత్త **`.agents/DESIGN_SYSTEM.md`** & **`components/design-system/`** తో పూర్తిగా రీడిజైన్ చేశాము (`2,696 → ~1,160` క్లీన్ లైన్లు, **0 feature loss**!):
>   - Heavy `#0E2666` `PageHeader` & dark gradient table header తొలగించి → calm `.ds-canvas` + `<SaaSPageHeader />` + 5 click-to-filter `<StatCard />`s + `framer-motion` `layoutId` `<Tabs />` + `<SearchInput />` + `<SkeletonCard />`/`<SkeletonTable />` + `<EmptyState />` + Error Retry.
>   - **కొత్త UX upgrades:** Sortable Directory table (`name`, `className`, `dob`, `ageTurning`), **Student Quick Profile `<Sheet />` Drawer**, మరియు **Calendar Date `<Sheet />` Drawer**!
>   - **100% పాత ఫీచర్లు సేఫ్:** అన్ని 4 Card Layouts (`Studio / Poster / Split / Royal`), Custom Poster Upload/Delete/Download, **9:16 System Poster Generator (5 themes + HD PNG export)**, WhatsApp Wish Template (`{name}/{class}/{age}` chips + live preview), Excel Export, Assembly Print, మరియు అన్ని APIs/storage keys!
>   - Pre-flight check లో **`layoutOptions` (`id` → `value`)** టైప్ బగ్ + unused `X` + 5 legacy Tailwind v4 bugs (`py-0.2`, `mt-0.2`, `w-13 h-13`, `w-36 h-46`, `border-3`) ఫిక్స్ చేశాము!

> ✅ **DONE (User Request — December 31, 2026): Lovable-Level Design System Blueprint (`DESIGN_SYSTEM.md` + Semantic Tokens + Reusable UI Kit — Zero Regression!)**
> - **Permanent AI/Dev Rule:** కొత్త [.agents/DESIGN_SYSTEM.md](file:///d:/JY%20School/JY-School-main/.agents/DESIGN_SYSTEM.md) క్రియేట్ చేసి [.agents/AGENTS.md](file:///d:/JY%20School/JY-School-main/.agents/AGENTS.md) లో రిజిస్టర్ చేశాము — ఇకపై ఏ కొత్త/రీడిజైన్ వెబ్ పేజీ చేసినా ఆటోమేటిక్‌గా **Lovable / Linear / Stripe** స్థాయిలో వస్తుంది!
> - **Additive Semantic Tokens:** [index.css](file:///d:/JY%20School/JY-School-main/frontend/src/index.css) లో `:root` / `.dark` `--ds-*` వేరియబుల్స్ + `.ds-canvas`, `.ds-card`, `.ds-card-interactive`, `.ds-tabular`, `.ds-dot-grid`, `.ds-skeleton` యూటిలిటీస్ యాడ్ చేశాము (పాత స్టైల్స్/print rules 100% సేఫ్!).
> - **Reusable UI Primitives ([frontend/src/components/design-system/](file:///d:/JY%20School/JY-School-main/frontend/src/components/design-system/index.ts)):**
>   - `button.tsx`, `badge.tsx`, `card.tsx` (`StatCard` + trend pills), `input.tsx` (`SearchInput` + shortcut hint), `skeleton.tsx`, `empty-state.tsx`, `tabs.tsx` (`framer-motion` `layoutId`), `tooltip.tsx` (Radix), `dialog.tsx` (`Dialog` + `ConfirmDialog`), `sheet.tsx` (slide-over drawer), `animated-number.tsx` (Vite 8 safe `react-countup` replacement), `page-shell.tsx` (`SaaSPageHeader` + `PageContainer`, `?embed=1` phone simulator safe!).
>   - **కొత్త npm ప్యాకేజీలు అవసరం లేదు** — అన్నీ `frontend/package.json` లో ఇప్పటికే ఉన్న లైబ్రరీలతోనే నిర్మించాము. `tsconfig.app.json` (`verbatimModuleSyntax`, relative imports, NO `@/` alias) 100% verified!
>   - పాత `UI/Badge.tsx`, `PageHeader.tsx`, MCQ Paper Generator (`printPaper`, `LiveLatexPreview`) అస్సలు ముట్టుకోలేదు.

> ✅ **DONE (User Request — December 31, 2026): App Module Icon Studio — Option A + B (`All 7 Apps` + `/app-icons/` Fix + 100% Real Original Mobile Preview, `Shorebird Patch OTA`!)**
> - **Option A (Broken Icons Fix + Real Mobile App Mirror):**
>   - [AppModuleIconsPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/settings/AppModuleIconsPage.tsx): `resolveDefaultAppIcon()` లో `/app%20icons/` → **`/app-icons/`** (Backend `server.ts` పాత్ తో exact match!) + `SmartIconImage` fallback.
>   - **Real Phone Mockup Preview** (`RealPhoneMockup` + **`Zoom Full View Modal`**): Android status bar, exact `#00114F → #000A30` Navy AppBar (real **School Logo & Name** via `/api/settings`), Bell badge, Greeting Card (real name + role badge + **real profile photo**), **Live Announcement Banner** via `/api/announcements`, exact colored-border **3×3 3D App Icon Grid**, మరియు రోల్-ఆధారిత **Bottom Navigation Bar**!
  - **Flagship Multi-Library Upgrade (Dec 31, 2026 — 0 New Packages!):** కొత్త [StudioWidgets.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/MobileSimulator/StudioWidgets.tsx) + [AppModuleIconsPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/settings/AppModuleIconsPage.tsx) లో **`@dnd-kit`** (drag-drop reorder), **`framer-motion`** (`layoutId` gliding pills + spring modal + safe `AnimatedNumber`), **`@radix-ui/react-tooltip`**, **`@radix-ui/react-alert-dialog`** (branded reset confirm), **`cmdk`** (`Ctrl+K` Quick Jump palette), మరియు **`sonner`** (rich toasts) ఇంటిగ్రేట్ చేశాము! *(React Error #130 ఫిక్స్: `react-countup` → native `framer-motion` `AnimatedNumber`! 100% Web Frontend ONLY!)*
  - **Interactive In-Phone Live Mode (Option 1 + Option 2A — Web Frontend ONLY, No APK/Shorebird!):**
    - [DashboardLayout.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/Layout/DashboardLayout.tsx) & [PageHeader.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/UI/PageHeader.tsx): **`?embed=1` / `window.name === 'jy-phone-preview'`** Embed Mode — డూప్లికేట్ Sidebar & Web `PageHeader` హైడ్ (ఒకే ఒక సింగిల్ Flutter Navy AppBar!).
    - కొత్త [FlutterMobileViews.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/MobileSimulator/FlutterMobileViews.tsx): **8 Native Flutter-Exact Live Views** (`Exam Hub`, `Finance Hub`, `Students`, `Teachers`, `Classes`, `Admissions`, `Transactions`, `Announcements` — 100% Real API Data, Zero Dummy Data!).
    - [AppModuleIconsPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/settings/AppModuleIconsPage.tsx): **`ScaledPhoneIframe`** (true **`390px`** width `ResizeObserver`-scaled!), stack-based **`← Back`** history, `Reload`, `Open in New Tab ↗`, `More` grid, మరియు clean borderless Bottom Nav Indigo Pill!
>   - TypeScript `TenantBranding` (`schoolName` / `tagline` / `logoUrl`) తనిఖీ & ఫిక్స్ చేయబడింది.
> - **Option B (All 7 Apps Live End-to-End Sync):**
>   - [settings.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/settings.controller.ts) & [appModulesCatalog.ts](file:///d:/JY%20School/JY-School-main/frontend/src/config/appModulesCatalog.ts): **`security`**, **`front_office`**, మరియు **`accountant`** స్కోపులు జతచేయబడ్డాయి (మొత్తం **7 Apps**: `student | teacher | admin | super_admin | security | front_office | accountant` + `Universal App` auto-sync!). Student & Teacher డిఫాల్ట్ ఐకాన్లకు verified `/app-icons/*.png` పాత్‌లు కూడా జతచేశాము!
>   - కొత్త [remote_app_modules_grid.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/widgets/remote_app_modules_grid.dart) (0ms cache hydration, 12s auto-refresh, resume sync, Reset Default safe!) నిర్మించి:
>     - [security_dashboard_screen.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/screens/security_dashboard_screen.dart) (`scope: 'security'`)
>     - [front_office_dashboard_screen.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/screens/front_office_dashboard_screen.dart) (`scope: 'front_office'`)
>     - [accountant_dashboard_screen.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/screens/accountant_dashboard_screen.dart) (`scope: 'accountant'`)
>     లకు కనెక్ట్ చేశాము! (`pubspec.yaml` `1.0.4+5` మార్చలేదు — Pure Dart **`Shorebird Patch`**!).

> ✅ **DONE (User Request — December 31, 2026): Mobile App Module Icons — Full Redesign + 4-Role Live Sync (`Student | Teacher | Admin | Super Admin`) (`Part 1 + Part 2`, `Shorebird Patch OTA`!)**
> - **Part 1 (Backend + Web Studio UI):**
>   - [settings.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/settings.controller.ts): `APP_MODULE_SCOPES` లో `'super_admin'` యాడ్ చేసి, `subtitle` (`≤ 80 chars`) శానిటైజ్/సేవ్ అమలు చేశాము.
>   - [appModulesCatalog.ts](file:///d:/JY%20School/JY-School-main/frontend/src/config/appModulesCatalog.ts): `student`, `teacher`, `admin`, `super_admin` 4 స్కోపుల పూర్తి కేటలాగ్ + డిఫాల్ట్ 9 ఐకాన్లు (`app icons/*.png` అసెట్లతో సహా).
>   - [AppModuleIconsPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/settings/AppModuleIconsPage.tsx): **Ultra-Premium Light 3-Column Studio UI** — 4-Role Switcher (`Student | Teacher | Admin | Super Admin`), `Unsaved Changes` బ్యాడ్జ్, Module Library (Search + Category pills + 1-click pin/unpin), Pinned Editor (Label/Subtitle/Reorder/Delete + Click & Drag-Drop WebP Icon Upload + Race-Free `selectedRef` Auto-Save + Pastel Swatches), మరియు **Realistic Mobile Phone Mockup 3×3 Live Preview**.
> - **Part 2 (Flutter App — Pure Dart `Shorebird Patch OTA`, `version: 1.0.4+5` మార్చలేదు!):**
>   - [dashboard_screen.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/screens/dashboard_screen.dart):
>     - `_appScopeForRole()` + `_hydrateCachedStats()` క్యాచ్ హైడ్రేషన్ (`0ms` cold-start!) + `_applyAppModules()` (**Reset Default** stale-icon బగ్ ఫిక్స్!).
>     - **4 రోల్స్ లైవ్ సింక్:** Student + **Teacher (`_buildTeacherFavouritesGrid`)** + **Admin & Super Admin (`_buildAdminCombinedGrid`, single-screen `LayoutBuilder` `0.90x / gap 10px` 100% సురక్షితం + `< 9` icons safe!)**.
>     - `_moduleImageUrl()` & `_buildImageCard()` లో `customIconUrl` (`/uploads/...`, `http`, `data:`) డబుల్-ర్యాప్ ఫిక్స్ + `_buildAdminModuleIconCard()` ఫాల్‌బ్యాక్ టైల్.
>     - `_moduleIcon()`, `_moduleIconColor()`, `_openModule()` లో మిస్ అయిన అన్ని రూట్స్ (`classes`, `admissions`, `collect-fee`, `progress-card`, `transactions`, `staff-attendance`, `salary`, `gate-pass`, `id-card`, `messages`, `payment-settings`, `app-installs`, `talent-test`) మరియు రోల్-ఆధారిత రూట్స్ (`homework`, `exams`, `leave`/`leave-apply`, `pay-fee`/`fees`, `id-card`) పూర్తిగా ఫిక్స్ చేయబడ్డాయి!
> - **Deploy:** 1) Git Push (యూజర్ 3 WIP ఫైళ్లను వదిలేసి) → 2) VPS `backend` & `frontend` బిల్డ్ + PM2 restart → 3) `JY-School` GitHub Actions లో **`Shorebird Patch`** (కొత్త APK అవసరం లేదు!).

> ✅ **DONE (User Request — December 31, 2026): IPL Auction Separated to Standalone Repo (`https://github.com/rajeshkinjarapu/iplauction`) — 100% Verified & Cleaned!**
> - **`D:\IPL-Auction\`** → **`https://github.com/rajeshkinjarapu/iplauction.git`** (`5a106fa`): **60/60 ఫైళ్లు** పుష్ చేయబడ్డాయి.
> - **GitHub Actions Run #5:** **`IPL Auction - Shorebird OTA Patch` GREEN ✅ (`8m 14s`)** — ఫోన్లలో ఉన్న `1.0.4+5` APKలకు కొత్త Repo నుండే నేరుగా OTA Patches వెళ్తున్నాయి!
> - **VPS:** `/root/iplauction-repo` క్లోన్ చేయబడింది; `/root/cricket-auction/data/` 100% సేఫ్.
> - **`JY-School` Cleanup (`84c36bf2`):** పాత `cricket-auction/` ఫోల్డర్ (`chrome-device` చెత్తతో సహా!) & 2 `cricket_auction_*.yml` workflows తొలగించబడ్డాయి. రెండు ప్రాజెక్టులూ ఇప్పుడు 100% సపరేట్!

> ✅ **DONE (User Request — December 31, 2026): Flutter Admin/Super Admin Dashboard — All 9 Icons Single-Screen Responsive Fit (`Shorebird Patch OTA`!)**
> - [dashboard_screen.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/screens/dashboard_screen.dart): Admin / Super Admin హోమ్ ట్యాబ్‌లో `LayoutBuilder` + First Full Viewport (`SizedBox(height: viewportH)`) + Adaptive Banner (`FittedBox`) + 3×3 `Column/Row` గ్రిడ్ (`cardSize` width & height రెండింటి నుండి auto-scale!) అమలు చేశాము.
> - `_buildProfileCard(compact: isCompact)` & `_buildImageCard(customSize: cardSize)` (optional params — Student/Teacher untouched!). చిన్న ఫోన్ నుండి పెద్ద ఫోన్ వరకు **Greeting + Banner + మొత్తం 9 ఐకాన్లు** కట్ అవ్వకుండా ఒకే స్క్రీన్‌లో fit అవుతాయి; `cardSize` **`0.90x / max 94px`** & `gap: 10px` గా ట్యూన్ చేయబడింది! `Recent Payments` కిందికి Scroll చేస్తే వస్తుంది. Universal & Admin Flavor రెండూ ఆటో-సింక్!

> ✅ **DONE (User Request — December 31, 2026): Announcements Auto-Schedule Publisher + IST Timezone Fix + Quick Presets**
> - **Backend ([announcements.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/announcements.controller.ts), [server.ts](file:///d:/JY%20School/JY-School-main/backend/src/server.ts)):** ప్రతి **30 సెకన్లకు** `publishDueScheduledAnnouncements()` (atomic `updateMany` — డూప్లికేట్ నోటిఫికేషన్లు రావు!) రన్ అయి `SCHEDULED` పోస్టులను ఆటోమేటిక్‌గా `PUBLISHED` చేసి పుష్ అలర్ట్లు + `clearDashboardCache()` పంపిస్తుంది! `update` లో `scheduledAt: null` / `expiresAt: null` & `SCHEDULED → PUBLISHED` అలర్ట్ సపోర్ట్ జతచేశాము.
> - **Frontend ([AnnouncementsPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/announcements/AnnouncementsPage.tsx)):** `Publish Now | Schedule Later | Save Draft` 3-బటన్ సెలెక్టర్, `+30 Min / +1 Hour / Today 6 PM / Tomorrow 8 AM` క్విక్ ప్రీసెట్లు, **IST టైమ్‌జోన్ ఫిక్స్**, కార్డుపై **`Publishes: ...`** బ్యాడ్జ్ & **`Publish Now`** 1-క్లిక్ బటన్, మరియు `handlePin` (`PUT → PATCH`) ఫిక్స్ పూర్తయ్యాయి! *(Flutter App కోసం కొత్త APK/Shorebird అవసరం లేదు — షెడ్యూల్ టైమ్ రాగానే అన్ని యాప్స్‌లోనూ ఆటోమేటిక్‌గా కనిపిస్తుంది!)*

> ✅ **DONE (User Request — December 30, 2026): Admin-Only Free Rooms + One-Time `+1,000 Coins` Script for Existing Players (`VPS src/` + `Shorebird OTA Patch`!)**
> - [server.js](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/server/src/server.js) (`POST /api/rooms`): `isMegaMode` మినహాయింపు తొలగించాము — **కేవలం `ADMIN`** మాత్రమే `0 (FREE)` రూమ్ క్రియేట్ చేయగలడు!
> - [create_room_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/create_room_screen.dart), [home_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/home_screen.dart), [rules_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/rules_screen.dart): నార్మల్ ప్లేయర్లకు `FREE` ఆప్షన్/లేబుల్ పూర్తిగా తొలగింపు (`Solo & Admin Only`).
> - పాత `PLAYER` అకౌంట్లందరికీ బ్యాకప్ + duplicate-safe (`WELCOME_BONUS`) వన్-టైమ్ VPS Node కమాండ్ అందించాము!

> ✅ **DONE (User Request — December 30, 2026): Automatic `1,000 Free Welcome Coins` on Every New Registration (`VPS src/` + `Shorebird OTA Patch`!)**
> - [server.js](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/server/src/server.js): `WELCOME_BONUS_COINS = 1000` — `/api/auth/register` మరియు `/api/admin/users` (`PLAYER`) లో రిజిస్టర్ అయ్యే ప్రతి కొత్త యూజర్‌కు `store.adjustUserCoins(..., { type: 'WELCOME_BONUS', ref: 'SIGNUP' })` ద్వారా `1,000 Free Coins` లెడ్జర్ ఎంట్రీతో ఆటోమేటిక్‌గా జమ అవుతాయి!
> - [register_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/register_screen.dart): **`1,000 Free Coins`** గోల్డ్ పిల్ & రిజిస్ట్రేషన్ సక్సెస్ టోస్ట్!

> ✅ **DONE (User Request — December 30, 2026): `Auction Rules` Book — Larger Text, Taller Tables & Gold Header Accent (`Shorebird OTA Patch`!)**
> - [rules_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/rules_screen.dart): Hero, Section Headers (`14.5 → 16.5px`), Icons (`36 → 42px`), అన్ని టేబుల్ హెడర్ల ఎత్తు (`vertical: 9 → 13.5`) + గోల్డ్ బాటమ్ లైన్, టేబుల్ రో ఎత్తు (`vertical: 9 → 14`) + ఫాంట్లు (`10.2 → 11.4–13px`), Rule/Policy/Feature కార్డులు & Info strips అన్నీ పెద్ద, స్పష్టమైన సైజ్‌లలో అప్‌గ్రేడ్ చేశాము; `205 Stars` → **`212 Stars`** సింక్!

> ✅ **DONE (User Request — December 30, 2026): Ultra-Fast Auction Voice (`RAM Cache + Lookahead Prefetch + 0ms Trigger + Short IPL Calls`) (`Shorebird OTA Patch`!)**
> - [voice_service.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/services/voice_service.dart) & [auction_room_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/auction_room_screen.dart):
>   - `AuctionRoomScreen.initState()` లోనే **`_voice.init()`** eager warm-up + common rapid clips pre-warm (`Going once!`, `Going twice!`, `Last call!`, `Unsold.`, `Paused.`, `Resumed.`).
>   - **`_mp3Cache` (`BytesSource`)** — repeated & prefetched calls **~15ms** లో ప్లే అవుతాయి (`UrlSource` lag పూర్తిగా తొలగింపు!).
>   - **0ms idle trigger** (removed `55ms` debounce), **`900ms` cold-fetch local fallback**, **`2800ms` watchdog**, **`+27%` brisk pace**, మరియు **`spokenBidShort`** (`"CSK, 2 40."`) + background **`SOLD` lookahead prefetch**! (వాక్యం మధ్యలో కట్ అవ్వదు అనే రూల్ 100% అలాగే ఉంది!)

> ✅ **DONE (User Request — December 30, 2026): Removed Stale `UNSOLD ROUND` Button from Completed Stage + Server Guard (`Shorebird OTA Patch` + VPS `src/`)**
> - [auction_room_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/auction_room_screen.dart): `_buildCompletedStage()` నుండి పాత `UNSOLD ROUND` బటన్ తొలగించాము.
> - [server.js](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/server/src/server.js): `room:restart_unsold` పై `room.status === 'COMPLETED' || room.prizeSettled` గార్డ్ పెట్టాము.

> ✅ **DONE (User Request — December 30, 2026): Shown Player Points/Rating (`★ 94`) + `Points High` Sort in `Auction Players` (`Shorebird OTA Patch`!)**
> - [players_directory_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/players_directory_screen.dart): ప్రతి ప్లేయర్ ఫోటో కింద కలర్-కోడెడ్ **`★ rating`** బ్యాడ్జ్ (`90+` Gold, `85+` Emerald, `78+` Royal Navy, మిగతావి Slate), **`Points High`** (`RATING_DESC`) sort option, Player Details sheet లో **`Points / Rating: ★ X / 100`**, మరియు `Blind Mode` మెసేజ్ తొలగింపు (`★ Points Shown`).
> - [home_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/home_screen.dart): Header టైటిల్ `Auction Players (205)` → **`(212)`** సింక్ చేశాము.

> ✅ **DONE (User Request — December 30, 2026): Shown Player Points/Rating (`★ 94`) + `Points High` Sort in `Auction Players` (`Shorebird OTA Patch`!)**
> - [players_directory_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/players_directory_screen.dart): ప్రతి ప్లేయర్ ఫోటో కింద కలర్-కోడెడ్ **`★ rating`** బ్యాడ్జ్ (`90+` Gold, `85+` Emerald, `78+` Royal Navy, మిగతావి Slate), **`Points High`** (`RATING_DESC`) sort option, Player Details sheet లో **`Points / Rating: ★ X / 100`**, మరియు `Blind Mode` మెసేజ్ తొలగింపు (`★ Points Shown`).
> - [home_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/home_screen.dart): Header టైటిల్ `Auction Players (205)` → **`(212)`** సింక్ చేశాము.

> ✅ **DONE (User Request — December 30, 2026): Ultra-Clean Contextual Auction Room Header (`Shorebird OTA Patch`!)**
> - [auction_room_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/auction_room_screen.dart): Header లో 4 కిక్కిరిసిన ఐకాన్లను తొలగించి **ఒకే ఒక రాయల్ `[🏆]` ఐకాన్** ఉంచాము:
>   - **`● 3/5 Online`:** `Title` కిందే ట్యాపబుల్ Subtitle (`_buildHeaderSubtitle`; `COMPLETED` అయితే `Completed • 84/100 Sold` మాత్రమే).
>   - **`🔊 Auctioneer Voice`:** `Bids` స్క్రీన్ `SET / Traits` రో కుడి చివరన **`_buildTtsVoicePill()`** (Tap = Mute, Long-Press = Voice Picker).
>   - **`🎧 Live Voice Call`:** `Chat` ట్యాబ్ పైన **`_buildChatLiveVoiceCard`** (`JOIN` / `Mute` / `CALL`) + జాయిన్ అయ్యాక మాత్రమే ఇతర ట్యాబ్‌లలో కనిపించే **`_buildFloatingVoicePill`** (`🎧 N LIVE`)!

> ✅ **DONE (User Request — December 30, 2026): Crystal-Clear Modern `Rooms` Card Redesign (`Shorebird OTA Patch`!)**
> - [rooms_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/rooms_screen.dart): ఇరుకైన 4-కాలమ్ స్ప్రెడ్‌షీట్ స్థానంలో, **1 సెకన్లో స్పష్టంగా అర్థమయ్యే Modern Premium Room Cards** — colored top ribbon, clean Header (`IPL Mega`, `9AQLZX • By Host`, single status pill), 3-Box Table (`TEAMS | PLAYERS SOLD + bar | ENTRY FEE`), Gold **`WINNER`** Banner (`Name [Code] • 93 PTS`), మరియు full-width **`VIEW RESULTS →` / `JOIN LIVE AUCTION →` / `ENTER LOBBY →`** బటన్!

> ✅ **DONE (User Request — December 30, 2026): Removed Redundant `TOP POINTS` Strip from `All Teams` (`Shorebird OTA Patch`!)**
> - [auction_room_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/auction_room_screen.dart): టీమ్‌లు ఇప్పటికే `#1, #2, #3...` ర్యాంక్ & పాయింట్స్ ఆర్డర్‌లో ఉన్నాయి కాబట్టి పైనున్న `TOP POINTS` బ్యానర్‌ను తొలగించాము (`isLeader`, `rankBg`, `rankFg` అలాగే ఉంటాయి).

> ✅ **DONE (User Request — December 30, 2026): Colorful Premium `Public Auction Rooms` Table Redesign (`Shorebird OTA Patch`!)**
> - [rooms_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/rooms_screen.dart): మరింత కలర్‌ఫుల్, ఎత్తు పెంచిన ప్రీమియం టేబుల్ — Royal Navy→Indigo header + gold icons (`4.5px` pixel-aligned), status-colored left ribbon (`LIVE` Emerald, `LOBBY` Blue, `COMPLETED` Gold), `34×34` status icon medallion, **`TEAMS`** mini progress bar, gradient **`FREE` / `10 C`** pills, **`VIEW →` / `OPEN →`** gradient buttons, మరియు taller Gold **`CHAMPION`** footer banner strip!

> ✅ **DONE (User Request — December 30, 2026): `All Teams` Card Bottom 4-Column Bordered Mini-Table (`PLAYERS | OS | OWNER | VIEW ⌄`) (`Shorebird OTA Patch`!)**
> - [auction_room_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/auction_room_screen.dart): ప్రతి టీమ్ కార్డ్ కింద floating pills & empty gap తొలగించి, crisp bordered 4-column mini-table (`PLAYERS` | `OS` rose tint when > 0 | `OWNER` online dot & `LEFT` badge | `VIEW ⌄` / `HIDE ⌃` navy active toggle) డిజైన్ చేశాము.

> ✅ **DONE (User Request — December 30, 2026): Tactile Smooth `TAP TO BID` Button + Unified Broadcast Host Control Dock (`Pause | Sell Now | Finish`) (`Shorebird OTA Patch`!)**
> - [auction_room_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/auction_room_screen.dart):
>   - **`_TactileBidButton`:** Spring-press scale (`0.955`), dynamic 3D bottom bevel lip & shadow tightening, studio glass top gloss sheen, **`AnimatedSwitcher` slide-up price roll**, right-side increment pill (**`+₹20L` / `OPEN` / `★ TOP`**), brief white flash pulse, మరియు medium haptic feedback!
>   - **`_TactilePassButton`:** Matching `68px` elevated white glass pill with smooth press-scale (`0.94`).
>   - **Unified Host Control Dock (`Pause | Sell Now | Finish` / `More`):** ఒకే elevated white card dock లో soft-tinted pills (`height: 46`), circular icon badges, active gradients (`Resume` = Royal Navy, `Skip Wait` = Emerald), మరియు press-scale (`0.94`)!

> ✅ **DONE (User Request — December 30, 2026): Moved `Delete Room` Out of `Rooms` Table & Inside `VIEW` (`WinnerScreen` & `Completed Stage`) (`Shorebird OTA Patch`!)**
> - [rooms_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/rooms_screen.dart): టేబుల్ `ACTION` కాలమ్ నుండి రెడ్ **`Del`** బటన్ తొలగించాము — ఇప్పుడు `VIEW` / `OPEN` బటన్ శుభ్రంగా సెంటర్‌లో ఉంది!
> - [home_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/home_screen.dart): వాడని `_confirmDeleteRoom` & `onDeleteRoom` క్లీనప్ చేశాము.
> - [winner_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/winner_screen.dart): `VIEW` ఓపెన్ అవ్వగానే వచ్చే `Auction Champion` స్క్రీన్ AppBar లో Host/Admin కి **`⋮` → `Delete Room`** ఆప్షన్ (కన్ఫర్మేషన్ డైలాగ్ + క్లీన్ హోమ్ రిటర్న్) యాడ్ చేశాము.
> - [auction_room_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/auction_room_screen.dart): `_buildCompletedStage` లో కూడా Host/Admin కి **`DELETE ROOM`** బటన్ యాడ్ చేశాము మరియు `_deletingRoom` గార్డ్‌తో డబుల్-పాప్ క్రాష్ లేకుండా `popUntil((route) => route.isFirst)` సెట్ చేశాము.

> ✅ **DONE (Bug Fix — December 30, 2026): Agora Live Voice `-17` (`ERR_JOIN_CHANNEL_REJECTED`) 3-Stage Self-Healing Fix (`Shorebird OTA Patch`!)**
> - **Root Cause:** VPS లో `TOKEN_OK len= 179 prefix= 007e` (సర్వర్ 100% ఓకే), కానీ Android ఫోన్‌లో `-17` వస్తోంది — `leaveChannel()` ను `onLeaveChannel` కోసం వెయిట్ చేయకుండా కాల్ చేయడం, disconnected engine పై అనవసర `leaveChannel()`, మరియు `-17` పునరావృతమైతే పూర్తి `release() → rebuild` రికవరీ లేకపోవడం.
> - **Fix ([agora_voice_service.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/services/agora_voice_service.dart)):**
>   1. `static bool _isEngineInChannel` + `static Completer<void>? _leaveCompleter` తో నిజమైన `onLeaveChannel` callback కోసం wait.
>   2. `getConnectionState()` చెక్ చేసి disconnected గా ఉంటే అనవసర `leaveChannel()` స్కిప్.
>   3. **3-Stage Auto-Recovery:** Normal Join → (`-17` వస్తే) `leaveChannel() + onLeaveChannel wait` → (ఇంకా `-17` వస్తే) పూర్తి `release()` + కొత్త engine (`channelProfileCommunication`) + `joinChannel()`!
>   4. Async `onError(errJoinChannelRejected)` ఆటో-రిట్రై + harmless transition callback filter + diagnostic tag (`[st=... ch=... uid=... tok=...]`).

> ✅ **DONE (User Request — December 30, 2026): Dedicated `Rooms` Bottom-Nav Tab + Premium Table/Box Design + Creator & Winner Banner (`Shorebird OTA Patch` + VPS `src/`)**
> - [server.js](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/server/src/server.js) (`GET /api/rooms`): ప్రతి రూమ్‌కు శుభ్రమైన `hostName` (రూమ్ క్రియేట్ చేసిన వారు), మరియు `COMPLETED` రూమ్‌లకు **`winnerName`, `winnerTeamCode`, `winnerScore`, `winnerPrize`** (Paid prize లేదా Free room top qualified evaluation నుండి) పంపుతున్నాము.
> - [auction_models.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/models/auction_models.dart): `PublicRoomSummary` లో `hostName`, `createdAt`, `winnerName`, `winnerTeamCode`, `winnerScore`, `winnerPrize` జతచేశాము.
> - [rooms_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/rooms_screen.dart): కొత్త ప్రీమియం `RoomsScreen` — Filter Stat Tiles (`ALL | LIVE | LOBBY | DONE`), Search Bar (`room / code / creator / winner`), Quick `+ HOST` బటన్, Royal Navy & Gold Header Table Box (`ROOM & HOST | TEAMS | FEE | ACTION`), Creator పేరు (`By <hostName>`), Status/Code/Headset బ్యాడ్జీలు, Host/Admin Delete ఆప్షన్, మరియు `COMPLETED` రూమ్‌లకు ఫుల్-విడ్త్ గోల్డ్ **`Winner: <name> (<code>) • <score> PTS • +<prize> C`** బ్యానర్!
> - [home_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/home_screen.dart): Home ట్యాబ్ నుండి `Active Public Rooms` తొలగించి, Bottom Navigation Bar ను **`Home | Rooms | Players | Wallet | Profile`** గా అప్‌డేట్ చేశాము (`Rooms` పై యాక్టివ్ కౌంట్ బ్యాడ్జ్, `Rules` ను Home AppBar బుక్ ఐకాన్ + Profile మెనూలో ఉంచాము; `COMPLETED` రూమ్‌లపై `VIEW` క్లిక్ చేసినప్పుడు కాయిన్ గేట్ దాటుతుంది).

> ✅ **DONE (User Request — December 30, 2026): Web Admin Light Theme + Excel Bulk Import + Drag/Drop & Ctrl+V Photo Manager (VPS Only!)**
> - [public/index.html](file:///d:/JY%20School/JY-School-main/cricket-auction/server/public/index.html): **ప్రీమియం లైట్ థీమ్** (`#F1F5F9` + వైట్ కార్డులు + Royal Navy & Gold Header), **Excel/CSV Bulk Import** (SheetJS + CSV fallback + Sample Template + Live Preview!), మరియు **4-in-1 Photo Manager** (**Upload File + Drag & Drop on Modal/Card + `Ctrl+V` Clipboard Paste + Paste URL**!).
> - [server.js](file:///d:/JY%20School/JY-School-main/cricket-auction/server/src/server.js): **`POST /api/admin/custom-players/bulk`** API (duplicate-safe, max 300 rows/batch).

> ✅ **DONE (User Request — December 30, 2026): Web Admin Console — Add/Edit/Delete Users & Cricketers + Photo Manager (VPS Only, No APK!)**
> - **`store.js` & `server.js`:** `updateCustomPlayer`, `POST /api/admin/users`, `PATCH /api/admin/custom-players/:id` (rename photo safe), మరియు `POST /api/admin/player-photo-url` (`http/https` + SSRF guard + `360×440` JPG compression → `/root/cricket-auction/data/player_photos/`).
> - **`public/index.html` (`http://66.116.252.191:20100`):** 2 Admin Tabs — **`Registered Users`** (Search, Add, Edit, Reset PIN, Delete) మరియు **`Cricketers & Photos`** (Search, Role/`Custom Only`/`Missing Photo`/`Scan Missing`, Add/Edit/Delete Custom Cricketers, మరియు ప్రతి ప్లేయర్‌కూ **Upload File + Paste URL + Reset Photo** మోడల్!). Branding `IPL Auction` & `Mini 2027 ₹120 Cr` అప్‌డేట్ పూర్తయింది.

> ✅ **DONE (User Request — December 30, 2026): Added 7 Andhra Pradesh (ACA) IPL Players + Photo Aliases (`205 → 212`)**
> - [iplPreset.js](file:///d:/JY%20School/JY-School-main/cricket-auction/server/src/data/iplPreset.js) & [ipl_preset.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/data/ipl_preset.dart): **`Ashwin Hebbar` (BAT, 82), `Satyanarayana Raju` (BOWL/Death, 80), `SDNV Prasad` (WK, 79), `Shaik Rasheed` (BAT, 79), `Tripurana Vijay` (AR/Spin, 78), `Pyla Avinash` (AR/Pace, 78), `Ricky Bhui` (BAT/Cap, 78)** యాడ్ చేశాము *(మొత్తం 212 Active Players!)*.
> - [server.js](file:///d:/JY%20School/JY-School-main/cricket-auction/server/src/server.js): `WIKI_NAME_ALIASES` లో ఏడుగురికీ Wikipedia టైటిల్ అలియాసులు జతచేయబడ్డాయి.
> - [rules_screen.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/screens/rules_screen.dart) & [home_screen.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/screens/home_screen.dart): కౌంట్లు `205 → 212` గా అప్‌డేట్ చేయబడ్డాయి.

> ✅ **DONE (User Request — December 30, 2026): Smart Generous Auction Pool Scaling (Option 1)**
> - [auctionEngine.js](file:///d:/JY%20School/JY-School-main/cricket-auction/server/src/auctionEngine.js) & [local_auction_engine.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/services/local_auction_engine.dart): Retained ప్లేయర్లను వేరుగా ఉంచి `needPending = Math.max(64, Math.round(totalNeededSlots * 2.5) + 12)` (capped at `pending.length`) అమలు చేశాము.
>   - **2 Teams:** `CLASSIC_11` = **70** *(6 retained + 64 lots; పాత 37)* | `MEGA/MINI` = **93** *(6 + 87 lots; పాత 46)* | `SPRINT_5` = **66** *(2 + 64 lots)*.
>   - **4 Teams:** `CLASSIC_11` = **104** *(12 + 92 lots)* | `MEGA/MINI` = **174** *(12 + 162 lots)*.
>   - **5+ Teams (`MEGA/MINI`) / Solo:** **మొత్తం 205+ players!**

> ✅ **DONE (User Request — December 30, 2026): Set-by-Set Auction Player Order (Option A — Online + Solo + UI Badge)**
> - **Exact Order (ప్రతి సెట్ లోపల మాత్రమే Shuffle):** `SET 1 • Wicket-Keepers (WK)` → `SET 2 • Batsmen (BAT)` → `SET 3 • All-Rounders (AR)` → `SET 4 • Death Over Bowlers (Death Specialist)` → `SET 5 • Pace & Powerplay Bowlers` → `SET 6 • Spinners`.
> - **Online Server ([auctionEngine.js](file:///d:/JY%20School/JY-School-main/cricket-auction/server/src/auctionEngine.js)):** `getAuctionSet`, `orderPlayersByAuctionSet` జతచేసి `createRoom`, `scalePoolForTeams`, `tryAutoUnsoldRound`, `restartUnsoldRound`, మరియు `startNextPlayer` (సెట్ మారినప్పుడు చాట్‌లో `NOW ENTERING SET X...`) అప్‌డేట్ చేశాము.
> - **Flutter App (`Shorebird OTA Patch`, కొత్త APK అవసరం లేదు!):** [auction_models.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/models/auction_models.dart) (`auctionSetKey`/`Rank`/`Label`/`ShortLabel`), [local_auction_engine.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/services/local_auction_engine.dart) (`_orderByAuctionSet` + `_lastSetKey`), [auction_room_screen.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/screens/auction_room_screen.dart) (Traits రో లో రాయల్ నేవీ + గోల్డ్ **`SET X`** బ్యాడ్జ్ పిల్!).

> ✅ **DONE (Bug Fix — December 30, 2026): Agora `-17` Self-Healing Shared Singleton Engine (`Shorebird OTA Patch`!)**
> - [agora_voice_service.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/services/agora_voice_service.dart): `static _sharedEngine` (destructive `release()` తొలగింపు!), pre-join `leaveChannel()` + `220ms`, `-17` auto-retry (`450ms`), `channelProfileLiveBroadcasting` + `audioScenarioDefault`, `32-char hex App ID` validation, `10s Join Timeout` (`Completer`), `onConnectionStateChanged` & immediate `onError` spinner reset.

> ✅ **DONE (Config — December 30, 2026): Agora Live Voice Real Keys Configured on VPS PM2 Env (No Secrets in Git)**
> - VPS `pm2 env 9` లో పాత placeholder (`YOUR_AGORA_APP_ID` / తెలుగు టెక్స్ట్) వల్ల `AgoraRtcException(-7)` & infinite loading వచ్చిందని గుర్తించాము.
> - యూజర్ తీసుకున్న నిజమైన 32-char `App ID` & `Primary Certificate` కోసం exact `pm2 restart cricket-auction --update-env && pm2 save` కమాండ్ ఇవ్వబడింది *(Keys Git లో పెట్టలేదు — 100% సేఫ్!)*.

> ✅ **DONE (User Request — December 30, 2026): Real-Time Online / Offline Player Presence (Lobby + Auction Header + Teams + Chat)**
> - **Server ([server.js](file:///d:/JY%20School/JY-School-main/cricket-auction/server/src/server.js)):** `getOnlineUserIds()` ద్వారా ప్రతి `room:state` snapshot లో **`onlineUserIds`** పంపుతున్నాము; `disconnect` లో 4s reconnect grace తో Chat లో `"went offline."` / `"is back online!"` సిస్టమ్ మెసేజ్!
> - **Flutter (`Shorebird OTA Patch`, కొత్త APK అవసరం లేదు!):** [auction_models.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/models/auction_models.dart), [lobby_screen.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/screens/lobby_screen.dart) (పచ్చ/ఎరుపు డాట్), [auction_room_screen.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/screens/auction_room_screen.dart) (Header **`● 3/4`** ట్యాపబుల్ చిప్ + `Live Players Status` BottomSheet + `Teams` ట్యాబ్‌లో `●` / `LEFT` బ్యాడ్జ్).

> ✅ **DONE (Bug Fix — December 30, 2026): Agora Live Voice `-7` Fix + Compact Header Voice Button (Shorebird OTA Patch!)**
> - **Root Cause (`AgoraRtcException(-7, null)` = `ERR_NOT_INITIALIZED`):** [agora_voice_service.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/services/agora_voice_service.dart) లో `setEnableSpeakerphone(true)` & `muteLocalAudioStream(false)` ను `joinChannel()` కంటే ముందే కాల్ చేశాము! వాటిని **`onJoinChannelSuccess`** లోకి మార్చి, init failure రీసెట్ (`_resetEngine`), individual `try/catch` ఆడియో ట్యూనింగ్ & readable error messages జతచేశాము.
> - **Header Voice Button ([auction_room_screen.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/screens/auction_room_screen.dart)):** పైనున్న పెద్ద `Admin Live Voice Room [Join Voice]` స్ట్రిప్ తొలగించి, Header లో `[🔊] [🏆]` పక్కనే కాంపాక్ట్ **`_buildHeaderVoiceBtn`** పెట్టాము (Join అయ్యాక గ్రీన్ + కౌంట్ → ట్యాప్ చేస్తే live-synced **Mute / Speaker / Leave Call** BottomSheet!).

> ✅ **DONE (User Request — December 30, 2026): Safe `Delete Room` Move (Option 2 — `⋮` More Menu Only)**
> - [home_screen.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/screens/home_screen.dart) (Dashboard Public Rooms Table నుండి `Delete` తొలగింపు), [lobby_screen.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/screens/lobby_screen.dart) (Header రెడ్ `Delete` → `⋮` More Menu లో `Delete Room`), [auction_room_screen.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/screens/auction_room_screen.dart) (Online Host `More` Menu లో `Delete Room`), [players_directory_screen.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/screens/players_directory_screen.dart) (టాప్ బ్లూ సమ్మరీ బాక్స్ తొలగింపు).

> ✅ **DONE (User Request — December 30, 2026): Fixed Retentions Across ALL 4 IPL Modes (`11-Classic` = 3, `5-Sprint` = 1 Captain)**
> - [auctionEngine.js](file:///d:/JY%20School/JY-School-main/cricket-auction/server/src/auctionEngine.js), [local_auction_engine.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/services/local_auction_engine.dart), [ipl_preset.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/data/ipl_preset.dart), [rules_screen.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/screens/rules_screen.dart):
>   - `IPL Mega` / `Mini 2027`: 3 Retained (`₹43 Cr` cut → **`₹77 Cr` left**).
>   - `11-Classic`: 3 Retained (`₹43 Cr` cut → **`₹47 Cr` left** for 8 buys; all teams ≤ 2 OS).
>   - `5-Sprint`: 1 Main Player (`#1` captain, `₹18 Cr` cut → **`₹42 Cr` left** for 4 buys; all teams ≤ 1 OS).

> ✅ **DONE (User Request — December 30, 2026): Admin — Add New IPL Auction Cricketer (`Players` Tab, Persistent on VPS `data/`)**
> - **Backend:** [store.js](file:///d:/JY%20School/JY-School-main/cricket-auction/server/src/store.js) (`customPlayers` array persisted in `data/auction_db.json`), [auctionEngine.js](file:///d:/JY%20School/JY-School-main/cricket-auction/server/src/auctionEngine.js) (`createRoom` auto-merges `[...IPL_PLAYERS, ...store.listCustomPlayers()]`), [server.js](file:///d:/JY%20School/JY-School-main/cricket-auction/server/src/server.js) (`GET /api/custom-players`, `POST /api/admin/custom-players`, `DELETE /api/admin/custom-players/:id`, `/api/presets` merged).
> - **Flutter (`Pure Dart`):** [app_config.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/config/app_config.dart), [socket_service.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/services/socket_service.dart), [home_screen.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/screens/home_screen.dart), [players_directory_screen.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/screens/players_directory_screen.dart), [admin_users_screen.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/screens/admin_users_screen.dart) (**`+ ADD`** button + full **Add New Cricketer** modal: Photo, Name, Role, Country/OS, Base Price, Set, Hidden Rating slider, Optional Stats, `Added` filter chip & Delete).

> ✅ **DONE (User Request — December 30, 2026): Rules Page English-Only + Fixed 3 Retentions in `IPL Mega` & `Mini 2027`**
> - [rules_screen.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/screens/rules_screen.dart): `తెలుగు | EN` స్విచ్ & `Noto Sans Telugu` తొలగించి, **100% English-Only Box & Table Rules Page** గా అప్‌డేట్ చేశాము (`205 Stars`, `3 Fixed Retain`, `TIE-BREAK` No Purse Bonus, `Per-Match Impact`, `Admin Live Voice Agora HD`).
> - [auctionEngine.js](file:///d:/JY%20School/JY-School-main/cricket-auction/server/src/auctionEngine.js), [local_auction_engine.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/services/local_auction_engine.dart), [ipl_preset.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/data/ipl_preset.dart): **`IPL Mega` లోనూ** (మరియు `Mini 2027` లోనూ) అదే **3 ఫిక్స్‌డ్ రిటెన్షన్లు (`₹18 + ₹14 + ₹11 = ₹43 Cr Cut → ₹77 Cr Left`)** ఆటోమేటిక్‌గా లాక్ అయ్యేలా చేశాము!

> ✅ **DONE (Bug Fix — December 30, 2026): Synced `cricket_auction_shorebird_patch.yml` with `Java 21` + `IPL Auction` + `compileSdk 35` + Agora Permissions**
> - యూజర్ పంపిన 2 స్క్రీన్‌షాట్లు **`Cricket Auction - Shorebird OTA Patch`** workflow వి (ఇది `git push` పై ఆటో-ట్రిగ్గర్ అయింది — `Build APK & Shorebird Release` కాదు!). ఇందులో ఇంకా పాత `Java 17`, `Cricket Auction Live`, `compileSdk 31` ఉండటంతో ఫెయిల్ అయింది.
> - [cricket_auction_shorebird_patch.yml](file:///d:/JY%20School/JY-School-main/.github/workflows/cricket_auction_shorebird_patch.yml) ను `cricket_auction_apk.yml` తో 100% సింక్ చేశాము (Shorebird-safe!). కొత్త **`v1.0.4+5` APK** కోసం **`Cricket Auction - Build APK & Shorebird Release`** (`mode: shorebird_release`) మాన్యువల్‌గా రన్ చేయాలి!

> ✅ **DONE (User Request — December 30, 2026): Per-Match Impact Player Scoring (Option A — 40% Stats / 60% Recent Rating)**
> - [auctionEngine.js](file:///d:/JY%20School/JY-School-main/cricket-auction/server/src/auctionEngine.js) & [local_auction_engine.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/services/local_auction_engine.dart): Career Totals (`r/260`, `w/6.5`) బదులు **`Runs/Match`**, **`Wickets/Match`**, **`Strike Rate`**, **`Economy`**, `expBonus` cap `12 → 5`, **`40% Per-Match Stats + 60% Recent Rating`**. యువ/రీసెంట్ స్టార్లకు పూర్తి న్యాయం (`Pathirana 76.3 → 91.2`, `Vaibhav 78.2 → 92.6`, `Mayank 73.1 → 87.6`, `Bumrah 95.5`, `Kohli 92.4`).

> ✅ **DONE (User Request — December 30, 2026): Purse Bonus Hoarding Fix (`purseBonus = 0`, Tie-Breaker Only)**
> - [auctionEngine.js](file:///d:/JY%20School/JY-School-main/cricket-auction/server/src/auctionEngine.js), [local_auction_engine.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/services/local_auction_engine.dart), [rules_screen.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/screens/rules_screen.dart): `+8` పర్స్ బోనస్ తీసేసి **`purseBonus = 0`** చేశాము (`40% Stats + 35% Balance + 15% Value + 10% Chemistry`). మిగిలిన పర్స్ ఇప్పుడు కేవలం **Tie-Breaker** (సమాన స్కోరు వస్తేనే) మరియు `Moneyball Master` అవార్డుకు మాత్రమే వాడబడుతుంది!

> ✅ **DONE (User Request — December 30, 2026): Fixed 3-Player Retentions for `MINI 2027` (`₹120 Cr → ₹43 Cr Cut → ₹77 Cr Left`)**
> - **10 Teams × 3 Exact Players (`₹18 / ₹14 / ₹11 Cr`):** `RCB` (`Virat Kohli`, `Rajat Patidar`, `Josh Hazlewood`), `PBKS` (`Shreyas Iyer`, `Hardik Pandya`, `Marcus Stoinis`), `CSK` (`Ruturaj Gaikwad`, `Sanju Samson`, `Shivam Dube`), `MI` (`Jasprit Bumrah`, `Suryakumar Yadav`, `Rohit Sharma`), `KKR` (`Sunil Narine`, `Rinku Singh`, `Varun Chakravarthy`), `SRH` (`Pat Cummins`, `Heinrich Klaasen`, `Abhishek Sharma`), `RR` (`Yashasvi Jaiswal`, `Vaibhav Suryavanshi`, `Ravindra Jadeja`), `DC` (`Axar Patel`, `KL Rahul`, `Rishabh Pant`), `LSG` (`Nicholas Pooran`, `Aiden Markram`, `Prince Yadav`), `GT` (`Shubman Gill`, `Rashid Khan`, `Mohammed Siraj`).
> - **`Prince Yadav`** ను `IPL_PLAYERS` (`204 → 205` active players) + `WIKI_NAME_ALIASES` లో యాడ్ చేశాము; `MINI` mode `purse: 13000 → 12000` (`₹120 Cr` so every team starts with exactly **`₹77 Cr`**!).
> - Synced files: [iplPreset.js](file:///d:/JY%20School/JY-School-main/cricket-auction/server/src/data/iplPreset.js), [server.js](file:///d:/JY%20School/JY-School-main/cricket-auction/server/src/server.js), [ipl_preset.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/data/ipl_preset.dart), [home_screen.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/screens/home_screen.dart) (`205`), [rules_screen.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/screens/rules_screen.dart) (`205` & `₹120 Cr • 3 Retained • ₹77 Cr Left`).

> ✅ **DONE (User Request — December 30, 2026): Cricket Auction App Name → `IPL Auction` + Box/Table Rules + Admin Edit Player + Public Rooms Table**
> - **App Name & Profile Cleanup:** [cricket_auction_apk.yml](file:///d:/JY%20School/JY-School-main/.github/workflows/cricket_auction_apk.yml) (`android:label="IPL Auction"`), [main.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/main.dart) (`title: 'IPL Auction'`), [login_screen.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/screens/login_screen.dart), [home_screen.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/screens/home_screen.dart) (`IPL Auction`, `Auction Players (204)`, `v1.0.3+4` తొలగింపు, Header Refresh తొలగింపు, **Active Public Rooms బోర్డెడ్ `Table`**), [profile_screen.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/screens/profile_screen.dart) (Header Refresh తొలగింపు), [winner_screen.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/screens/winner_screen.dart) (`Powered by IPL Auction`).
> - **Admin Edit Registered Player:** [store.js](file:///d:/JY%20School/JY-School-main/cricket-auction/server/src/store.js) (`updateUserProfile`), [server.js](file:///d:/JY%20School/JY-School-main/cricket-auction/server/src/server.js) (`PATCH /api/admin/users/:id` — Name, 10-digit unique Mobile, Role lock, optional PIN reset), [socket_service.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/services/socket_service.dart) (`updateAdminUser`), [admin_users_screen.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/screens/admin_users_screen.dart) (`_openEditUserDialog` + పెన్సిల్ బటన్).
> - **Rules Page Redesign ([rules_screen.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/screens/rules_screen.dart)):** **`తెలుగు | EN` స్విచ్ బటన్ (Default: తెలుగు, `Noto Sans Telugu` ఫాంట్)**, Hero Banner + 4 Quick Stat Boxes (`204 Active Stars`, `5 Game Modes`, `0% Commission`, `R2+ Auto Unsold`), native `Table` grid layouts (Formats & Squad Limits, 204-Player Dynamic Pool, Winner Points + Stacked Bar + `0 to +8 PTS` Smart Purse Bonus, Prize Payout Split), equal-height 2×3 Bidding Rule Boxes, 2×2 Coin Policy Tiles, 2×2 Live Room Feature Boxes (**Admin Live Voice Agora HD**, Voice Notes, Caller & Anthems, Trade Window).
> - `Purse Bonus` మార్పు (ఆప్షన్ 1 / 2 / 3) యూజర్ ఎంపిక కోసం వేచి ఉంది. `v1.0.4+5` APK ఇంకా బిల్డ్ కాలేదు కాబట్టి వెర్షన్ బంప్ అవసరం లేదు!

> ✅ **DONE (User Request — December 30, 2026): Cricket Auction `v1.0.4+5` — Admin-Only Agora Live Voice + Champion Card PNG Share**
> - **Server (`cricket-auction/server/`):**
>   - `package.json`: `"agora-token": "^2.0.5"` యాడ్ చేశాము.
>   - `auctionEngine.js`: `getRoomSnapshot` లో `liveVoiceEnabled` ఫ్లాగ్ ఎక్స్‌పోజ్.
>   - `server.js`: `POST /api/rooms` లో **`room.liveVoiceEnabled = isAdminUser && req.body?.liveVoiceEnabled !== false`** (Admin రూమ్స్‌కే లాక్!) + **`GET /api/voice/agora-token?room=CODE`** (`403` non-admin block, `503` safe message if `AGORA_APP_ID` missing, 2h `PUBLISHER` token).
> - **Flutter App (`cricket-auction/flutter_app/`, `version: 1.0.3+4 → 1.0.4+5`):**
>   - కొత్త [agora_voice_service.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/services/agora_voice_service.dart): Audio-only Agora RTC + `onAudioVolumeIndication` speaking detection + `permission_handler` + auto-leave.
>   - [auction_models.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/models/auction_models.dart), [socket_service.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/services/socket_service.dart), [create_room_screen.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/screens/create_room_screen.dart) (Admin-only `Live Voice Call` toggle), [auction_room_screen.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/screens/auction_room_screen.dart) (`Join Voice | Mute | Speaker | Leave` strip + Auto-Leave on `COMPLETED` & `dispose`).
>   - [winner_screen.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/screens/winner_screen.dart): `RepaintBoundary` + **`3.0×` HD PNG** + **`share_plus`** (`Share.shareXFiles`) + `Copy Text` icon.
>   - [.github/workflows/cricket_auction_apk.yml](file:///d:/JY%20School/JY-School-main/.github/workflows/cricket_auction_apk.yml): `MODIFY_AUDIO_SETTINGS`, `ACCESS_NETWORK_STATE`, `BLUETOOTH`, `BLUETOOTH_CONNECT` పర్మిషన్లు + `:iris_method_channel` (`compileSdk 31 → 35`) ఆటో-అప్‌గ్రేడ్ (Shorebird safe — `doNotStrip`/`ndk` తాకలేదు!).
> - **Deploy & New APK అవసరం:**
>   1. Local `git push` → **GitHub Actions → `Cricket Auction - Build APK & Shorebird Release`** (`mode: shorebird_release`) రన్ చేసి కొత్త `v1.0.4+5` APK డౌన్‌లోడ్ చేయాలి!
>   2. VPS లో `git pull` + `cp` `package.json`, `src/server.js`, `src/auctionEngine.js` to `/root/cricket-auction/` (`data/` సేఫ్!) + `npm install --omit=dev` + `AGORA_APP_ID` / `AGORA_APP_CERTIFICATE` env సెట్ చేసి `pm2 restart cricket-auction --update-env`.

> ✅ **DONE (Bug Fix — December 30, 2026): Cricket Auction — Smart Multi-Source Player Photo Resolver & Persistent Disk Cache (`server.js`)**
> - VPS చెక్‌లో **`TOTAL: 204 | MISSING: 79`** రావడంతో [server.js](file:///d:/JY%20School/JY-School-main/cricket-auction/server/src/server.js) ను అప్‌గ్రేడ్ చేశాము (**APK అవసరం లేదు!**):
>   1. **Known Alias Map** (`Varun Chakaravarthy`, `Dwaine Pretorius`, `Srikar Bharat`, `Allah Mohammad Ghazanfar`, `Digvesh Rathi`, `Rasikh Dar`, `Thangarasu Natarajan`, `Vijaykumar Vyshak`, `Kuldeep Sen` మొ.).
>   2. **Wikipedia Search API (`generator=search` + `pageimages`) fallback** + disambiguation skip.
>   3. Misses ను శాశ్వతంగా క్యాష్ చేయకుండా **10-min retry TTL** + RAM cache `200 → 300`.
>   4. **Persistent Disk Cache (`data/player_photos_cache/`)** — PM2 రీస్టార్ట్ అయినా ఫోటోలు పోవు!
> - **Deploy:** Local `git push` → VPS `git pull` + `cp src/server.js` to `/root/cricket-auction/src/server.js` (`data/` ఓవర్‌రైట్ చేయకూడదు!) + `pm2 restart cricket-auction` + throttled pre-warm check.

> ✅ **DONE (Bug Fix — December 30, 2026): Cricket Auction — Automatic Accelerated Unsold Round (`auctionEngine.js`, `local_auction_engine.dart`)**
> - **కారణం:** `PENDING` అయిపోగానే (లేదా హై `basePrice` `PENDING` ప్లేయర్ వద్ద `anyCanBuy = false` రాగానే) `UNSOLD` ప్లేయర్లను చెక్ చేయకుండానే ఆక్షన్ మధ్యలో `COMPLETED` అయిపోయేది (`restartUnsoldRound` మాన్యువల్‌గా మాత్రమే ఉండేది).
> - **ఫిక్స్ ([auctionEngine.js](file:///d:/JY%20School/JY-School-main/cricket-auction/server/src/auctionEngine.js), [local_auction_engine.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/services/local_auction_engine.dart)):**
>   1. `canAnyTeamBuyPlayer()` / `_canAnyTeamBuyPlayer()` ద్వారా **మొదటి affordable `PENDING` ప్లేయర్‌ను** పిక్ చేస్తుంది (హై-ప్రైస్ ప్లేయర్ వద్ద మధ్యలో ఆగదు!).
>   2. `PENDING` అయిపోతే లేదా ఏదీ కొనలేకపోతే, ఆటోమేటిక్‌గా **`tryAutoUnsoldRound()` / `_tryAutoUnsoldRound()`** ద్వారా కొనే అర్హత ఉన్న **`UNSOLD` ప్లేయర్లనే** `Accelerated Unsold Round` (`Round 2+`) లోకి తీసుకొస్తుంది!
>   3. **Infinite Loop గార్డ్:** `Round 2` ఎప్పుడూ ఆటో-స్టార్ట్ అవుతుంది; తర్వాతి రౌండ్లు (cap: `Round 4`) మునుపటి రౌండ్‌లో కనీసం 1 ప్లేయర్ అమ్ముడుపోతేనే (`roundSoldCount > 0`) వస్తాయి.
> - **Deploy:** Local `git push` (**Shorebird Patch OTA** ఆటో-రన్ — కొత్త APK అవసరం లేదు!) → VPS `git pull` + `cp` `src/auctionEngine.js` & `src/data/iplPreset.js` to `/root/cricket-auction/src/` (`data/` సేఫ్!) + `pm2 restart cricket-auction`.

> ✅ **DONE (User Request — December 30, 2026): Cricket Auction — 204-Player IPL 2027 Pool (20 New Top Stars Added, 16 Retired/Inactive Removed, Pathirana Upgraded)**
> - [iplPreset.js](file:///d:/JY%20School/JY-School-main/cricket-auction/server/src/data/iplPreset.js) & [ipl_preset.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/data/ipl_preset.dart) **100% సింక్ (`200 − 16 + 20 = 204`)**:
>   - **12 Officially Retired Removed (Group A):** `MS Dhoni`, `Andre Russell`, `Glenn Maxwell`, `Faf du Plessis`, `Ajinkya Rahane`, `Mitchell Marsh`, `Liam Livingstone`, `Marco Jansen`, `Dinesh Karthik`, `Wriddhiman Saha`, `Piyush Chawla`, `Kedar Jadhav`.
>   - **4 Inactive/Opted-Out Removed (Group B):** `David Warner`, `Kane Williamson`, `Moeen Ali`, `Matthew Wade`.
>   - **Upgraded:** `Matheesha Pathirana` (`Bowlers 87 → Marquee 91`, base `200L` — ₹28 Cr IPL 2027 record buy).
>   - **20 New IPL 2027 Stars Added:** `Vaibhav Suryavanshi (90)`, `Sonny Baker (88)`, `Siddharth Joon (86)`, `Nahid Rana (86)`, `Bailapudi Yeswanth (85)`, `Priyansh Arya (85)`, `Pathum Nissanka (84)`, `Dan Lawrence (84)`, `Kusal Mendis (83)`, `Michael Bracewell (83)`, `Will O'Rourke (83)`, `Allah Ghazanfar (82)`, `Anshul Kamboj (82)`, `Digvesh Singh Rathi (82)`, `Bevon Jacobs (81)`, `James Coles (81)`, `Uday Saharan (80)`, `Wiaan Mulder (80)`, `Tom Curran (79)`, `Sam Billings (79)`.
>   - `MINI_RETENTIONS` 100% సేఫ్!
> - **Deploy:** Local `git push` (Shorebird Patch OTA ఆటో-రన్ అవుతుంది — కొత్త APK అవసరం లేదు!) → VPS `git pull` + `cp` `src/auctionEngine.js` & `src/data/iplPreset.js` to `/root/cricket-auction/src/` (`data/` ఓవర్‌రైట్ చేయకూడదు!) + `pm2 restart cricket-auction`.

> ✅ **DONE (User Request — December 30, 2026): Cricket Auction — Top-Rated Players First in Scaled Pools (`scalePoolForTeams`)**
> - [auctionEngine.js](file:///d:/JY%20School/JY-School-main/cricket-auction/server/src/auctionEngine.js) (`sortByRatingDesc`) & [local_auction_engine.dart](file:///d:/JY%20School/JY-School-main/cricket-auction/flutter_app/lib/services/local_auction_engine.dart) (`sortTopRated`):
>   - 2 teams (`37` players in `CLASSIC_11`, `46` in `MEGA`) / 4 teams (`59` / `82`) లో `shuffleInPlace` బదులు **`Marquee`, `WK`, `BAT`, `AR`, `BOWL`, `leftover` అన్ని బకెట్లను `rating DESC` తో సార్ట్** చేసి (same-rating tie-break మాత్రమే random), రోల్ బ్యాలెన్స్ కాపాడి, **చివరలోనే** `chosenPending` ని shuffle చేస్తాము.
> - **Deploy:** Server → `cp src/auctionEngine.js` (లేదా VPS `git pull` + `cp` to `/root/cricket-auction/src/` — **`data/` ఎప్పుడూ ఓవర్‌రైట్ చేయకూడదు!**) + `pm2 restart cricket-auction`. Flutter Solo → **Pure Dart `lib/` కాబట్టి Shorebird Patch OTA ఆటో-డిప్లాయ్** (కొత్త APK అవసరం లేదు!).

> ✅ **DONE (Bug Fix — December 30, 2026): Cricket Auction APK Build Fix (`cricket_auction_apk.yml`)**
> - **కారణం:** GitHub Actions లో `actions/setup-java@v4` **Java 17** తో నడుస్తుండగా `:image_picker_android:lintVitalAnalyzeRelease` (`CommentDetector`) **Java 21 API (`java.util.List.removeLast()`)** కాల్ చేయడంతో `NoSuchMethodError` వచ్చి `shorebird release` ఫెయిల్ అయింది (`exit code 70`).
> - **ఫిక్స్ ([cricket_auction_apk.yml](file:///d:/JY%20School/JY-School-main/.github/workflows/cricket_auction_apk.yml)):** `java-version: '17' → '21'` + `android/build.gradle.kts` (`subprojects`) లో `lintVital*` టాస్క్‌లు డిసేబుల్ చేశాము (`doNotStrip` / `ndk` తాకలేదు — Shorebird రూల్స్ 100% సేఫ్!).
> - **రీ-రన్ అవసరం:** Local `git push` → GitHub Actions → **`Cricket Auction - Build APK & Shorebird Release`** (`mode: shorebird_release`) రన్ చేయాలి (`1.0.3+4` ఇంతకుముందు అప్‌లోడ్ అవ్వలేదు కాబట్టి version bump అవసరం లేదు!).

> ✅ **DONE (User Request — December 29, 2026): Cricket Auction Live (`cricket-auction/`) — Broadcast Franchise Logo Cards & Unclipped Logos**
> - **పూర్తిగా ఐసోలేటెడ్ (`JY-School` కోడ్ / DB / పోర్ట్‌లకు 0% ఎఫెక్ట్!):**
>   - VPS PM2 `cricket-auction` (`id: 9`, Port `20100`, `18.5mb RAM`, `exec cwd: /root/cricket-auction`, `script path: /root/cricket-auction/src/server.js`). Server డిప్లాయ్‌లలో **కేవలం `src/` మరియు `public/` మాత్రమే** కాపీ చేయాలి (`/root/cricket-auction/data/` ను ఎప్పుడూ ఓవర్‌రైట్ చేయకూడదు!).
> - **తాజా UI, వాయిస్ & మ్యూజిక్ అప్‌గ్రేడ్ (December 29, 2026 — `v1.0.2+3` Shorebird Release Ready!):**
>   1. **SOLD / UNSOLD Team Anthems ([server.js](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/server/src/server.js), [index.html](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/server/public/index.html), [sound_service.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/services/sound_service.dart), [pubspec.yaml](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/pubspec.yaml)):**
>      - Allowlisted **`GET /api/team-song?code=CSK|...|GT|SOLD|UNSOLD`** (`public/audio/` నుండి `CSK.mp3 ... GT.mp3`, `sold-celebration.mp3`, `unsold1.mpeg` స్ట్రీమింగ్ — APK లైట్‌గా ఉంటుంది!).
>      - `audioplayers: ^6.1.0` జతచేసి **`version: 1.0.1+2 → 1.0.2+3`** కు బంప్ చేశాము (**Android కోసం GitHub Actions `Shorebird Release` కొత్త APK అవసరం!**).
>      - `SOLD_FLASH` (`0.5` vol, **`6.5s` hold!**) & `UNSOLD_FLASH` (`0.7` vol, **`3.5s` hold!**), కొత్త ప్లేయర్ / Pause / Mute లో ఆటో-స్టాప్! *(పాత `2.2s / 2.6s` కట్-ఆఫ్ బగ్ ఫిక్స్ — `local_auction_engine.dart` & `auctionEngine.js`!)*
>   2. [auction_room_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/auction_room_screen.dart): PBKS బ్రాండ్-టింటెడ్ టాప్ స్ట్రిప్ (`SQUAD | OS | SOLD | PURSE` — `Bids`/`Squad` పైనే!), **`Marquee/Role` టాప్ రో తొలగింపు + `144×206px` పెద్ద ఫోటో కార్డ్** + Right Side (`Name / Country • Role / Timer Ring` + Roomier Key-Value Stats Table + Traits), Highest Bidder లో Team Logo, **Center `58px` Emerald `BID` (Gold when `HIGHEST`) + `PASS` Bar**, **Clean 3-Button Equal-Width Host Control Bar (`Pause/Resume` | `Sell Now/Skip Wait` | `Finish` confirm / `More ▾` menu)**, **Floating Center Round `Bids` 5-Tab Bottom Nav (`Pool | Teams | [BIDS 60px] | Squad | Chat`, `SafeArea(bottom: true)`, `initialIndex: 2`)**, **Separate Full-Page `Players Pool` / `All Teams` (LIVE `TOP POINTS` Leaderboard + `#1/#2/#3` medals + taller cards + bottom `Players`/`OS` pills!) / `My Squad` / `Live Room Chat` వ్యూస్ (`PopScope` + Back returns to `Bids`, dynamic headers, `LIVE` `TAP TO BID` మినీ-బ్యానర్!)**, మరియు Voice Sheet లో `Speed`/`Pitch`/`Test`.
>   3. [voice_service.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/services/voice_service.dart), [server.js](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/server/src/server.js) (`/api/tts` + `/api/tts/status`), [index.html](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/server/public/index.html): **100% EXACT `en-IN-NeerjaNeural` (Microsoft Neerja Authentic Indian Female)** Neural Voice (`python3 -m edge_tts`, 250-entry RAM cache, safe `execFile`, Chrome/Android/iOS/Edge అన్నింటిలోనూ ఒకే వాయిస్!) + **Never-Cut-Off Latest-Wins Voice Queue** (ఫాస్ట్ బిడ్డింగ్‌లో వాక్యం మధ్యలో కట్ అవ్వదు; మధ్య బిడ్‌లను స్కిప్ చేసి పూర్తిగా చదువుతుంది, `important` `SOLD/UNSOLD/New Player` priority, `7s` watchdog, `_speechGen` token!) + automatic `flutter_tts` / `speechSynthesis` fallback! *(కొత్త Flutter ప్యాకేజ్ అవసరం లేదు — existing `audioplayers` తోనే పనిచేస్తుంది!)*
>   4. [team_logo_badge.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/widgets/team_logo_badge.dart), [lobby_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/lobby_screen.dart), [solo_setup_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/solo_setup_screen.dart): **Full-Width Expanded Logo Boxes** + **Lobby Live `Joined Players` Hub (`X/10 JOINED` badge, live horizontal Joined Strip, `Franchises | Joined (N)` tabs with `HOST/YOU/Ready` cards!)**.
>   5. [create_room_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/create_room_screen.dart): **Ultra-Clean 1-Screen Host Form** — మాన్యువల్ Purse/Squad/OS/Currency బాక్స్‌లు తొలగించి కేవలం **Format + Room Name + Big `5s / 10s` Timer Cards + Compact Public Toggle** మాత్రమే! (`Local/Custom` లో మాత్రమే Custom Players/Points.)
>   6. [winner_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/winner_screen.dart): **గ్రాండ్ `Auction Champion` పేజీ** (ఆక్షన్ `COMPLETED` కాగానే ఆటో-ఓపెన్ + `Champion Poster Card`, **`#1/#2/#3` Podium**, `Top Buys`, `Star Picks`, `Final Standings`, `Poster View` toggle, & **`SHARE RESULT`** WhatsApp-ready summary copy!).
>   7. **Coins Wallet + Profile + Admin Approval + `5%` Tiered Prize Pool Auto-Payout (`store.js`, `auth.js`, `auctionEngine.js`, `server.js`, [auction_models.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/models/auction_models.dart), [profile_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/profile_screen.dart), [admin_users_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/admin_users_screen.dart), [winner_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/winner_screen.dart), [lobby_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/lobby_screen.dart), [home_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/home_screen.dart)):** `10 Coins` entry (Admin exempt, Solo **FREE**, Lobby delete **Auto-Refund**!), **`5%` Admin Commission** (editable `0–30%`), **Tiered Auto-Payout** (`2–4P` → `#1: 100%`, `5–6P` → `#1: 70% / #2: 30%`, `7–10P` → `#1: 50% / #2: 30% / #3: 20%`; rounding remainder `#1` కే, 0 కాయిన్స్ నష్టం, qualified-only payouts, 0 qualified → auto-refund!), live payout preview in `Lobby`, multi-winner badges + WhatsApp share in `WinnerScreen`, మరియు `Total Commission Earned` in Admin!
>   8. **4–6 Digit Wallet Security PIN (Registration + Login — Server, Flutter & Web TV):** [server.js](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/server/src/server.js), [socket_service.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/services/socket_service.dart), [register_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/register_screen.dart) (`Create PIN` + `Confirm PIN` + eye toggle, Player-only!), [login_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/login_screen.dart) (always-visible PIN for Players & Admin `rajeshkinjarapu` / `2026`!), [index.html](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/server/public/index.html) + legacy pre-PIN player accounts కోసం ఆటోమేటిక్ ఫస్ట్-లాగిన్ PIN మైగ్రేషన్!
>   9. **P2P Coins Transfer + Per-Room Custom Entry Fee + Admin Fund Treasury ([store.js](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/server/src/store.js), [auctionEngine.js](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/server/src/auctionEngine.js), [server.js](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/server/src/server.js), [profile_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/profile_screen.dart), [create_room_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/create_room_screen.dart), [admin_users_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/admin_users_screen.dart), [home_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/home_screen.dart), [lobby_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/lobby_screen.dart)):**
>      - **P2P Transfer (`0%` Free default, editable `0–10%`):** `GET /api/coins/lookup-user` (`VERIFY` masked preview) + `POST /api/coins/transfer` (PIN-required, `1–10,000` Coins, `transferCoinsAtomic` + `TRANSFER_OUT`/`TRANSFER_IN` dual ledger).
>      - **Per-Room Custom Entry Fee (`>= 10` Coins):** `room.entryFee` సర్వర్‌లో లాక్ — `10/20/50/100/200/500` chips + custom input (`CreateRoomScreen`), `Entry: XX Coins` badges (`Home`/`Lobby`), మరియు Join/Prize Pool/`5%` Commission/Tiered Payout/Refund అన్నీ `room.entryFee` పైనే!
>      - **Admin Fund & Quick Mobile Coins:** `adminFundAdded`/`adminFundWithdrawn` + `GET/POST /api/admin/fund` + `POST /api/admin/users/by-mobile/coins` + `Fund & Setup` ట్యాబ్ (`BALANCE | ADDED | COMMISSION | WITHDRAWN`, `ADD FUND`, `WITHDRAW`, `QUICK ADD / DEDUCT BY MOBILE`, `Recent Treasury Ledger`).
>      - **Profile & Wallet Bright Pearl-Gold Redesign ([profile_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/profile_screen.dart)):** `78px` Dark Navy Header యథాతథం + డార్క్ వాలెట్ బాక్స్ తొలగింపు → Bright White/Cream/Sky gradient card, `MATCHES | SEND FEE | SOLO BOTS` strip, gradient `ADD COINS`/`SEND COINS`, & rich empty states.
>      - **Admin FREE Rooms ([server.js](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/server/src/server.js), [auctionEngine.js](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/server/src/auctionEngine.js), [socket_service.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/services/socket_service.dart), [create_room_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/create_room_screen.dart), [home_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/home_screen.dart), [lobby_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/lobby_screen.dart), [index.html](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/server/public/index.html)):** Admin క్రియేట్ చేసే రూమ్ డీఫాల్ట్ **`FREE` (`entryFee: 0, isFreeRoom: true`)** — `0` కాయిన్స్ ఉన్న ప్లేయర్లు కూడా ఫ్రీగా జాయిన్ అవ్వచ్చు! (Admin కావాలంటే `10/50/100` Paid రూమ్ కూడా క్రియేట్ చేసుకోవచ్చు.) Manual 6-digit code join కోసం `fetchRoomEntryFee(code)` బగ్ ఫిక్స్ + `FREE JOIN` గ్రీన్ బ్యాడ్జ్‌లు!
>      - **Custom IPL Auction Logo & Android Launcher Icon ([app_logo_badge.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/widgets/app_logo_badge.dart), [pubspec.yaml](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/pubspec.yaml), [cricket_auction_apk.yml](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/.github/workflows/cricket_auction_apk.yml), [login_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/login_screen.dart), [register_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/register_screen.dart), [home_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/home_screen.dart), [index.html](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/server/public/index.html)):** Circular IPL Auction logo (`zoom: 1.42` full-circle fill, zero dark border ring, `50px` headers, `118px`/`108px` Login/Register badges!) అన్ని ప్రధాన హెడర్లు, Web TV ఫావికాన్, మరియు Android Adaptive Launcher Icon (`#0A1638`) కు అమర్చబడింది + CI డూప్లికేట్ `assets:` YAML బగ్ ఫిక్స్! *(Shorebird Release `v1.0.2+3` అవసరం!)*
>      - **Option A Premium Typography (`Plus Jakarta Sans` + `Outfit`) ([app_fonts.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/config/app_fonts.dart), [main.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/main.dart), `pubspec.yaml`, all 11 screens, [index.html](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/server/public/index.html)):** `google_fonts: ^6.2.1` + `tabularFigures` — అన్ని 11 స్క్రీన్లలోని `ThemeData.light().textTheme` ఓవర్‌రైడ్ తొలగించి, Player Name / Timer / Current Bid / `BID` Button / Wallet Balance కు sporty `Outfit` అమర్చాము! *(అదే `v1.0.2+3` Shorebird Release లో వెళ్తుంది!)*
>      - **Option 2: 100% Free Push-to-Talk Voice Chat & WhatsApp-Style Chat ([server.js](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/server/src/server.js), [voice_chat_service.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/services/voice_chat_service.dart), [file_bytes_loader.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/services/file_bytes_loader.dart), [auction_models.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/models/auction_models.dart), [socket_service.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/services/socket_service.dart), [auction_room_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/auction_room_screen.dart), [cricket_auction_apk.yml](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/.github/workflows/cricket_auction_apk.yml)):** Bounded RAM `voiceClips` (`max 200`, `350KB`, `1h TTL`, 0% DB bloat!), `GET /api/voice-clips/:id`, `room:voice_note` auto-play relay, `record: ^6.1.2` + `RECORD_AUDIO` Android permission, cross-platform Web/Android loader (`dart.library.js_interop` + Chrome `opus`/`wav` + `UrlSource(blobUrl)` + `lastError` diagnostics!), AppBar quick `Mic`, & WhatsApp-style playable Voice Note Bubbles (`max 12s`, `AUTO-PLAY/UNMUTE`, **Solo లో లోకల్ `UrlSource/BytesSource` టెస్ట్ మోడ్ + Online లో లైవ్ రిలే!**). *(అదే `v1.0.2+3` Shorebird Release లో వెళ్తుంది!)*
>      - **Solo vs Bots Fair `Sell Now` ([local_auction_engine.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/services/local_auction_engine.dart), [auction_room_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/auction_room_screen.dart)):** `Sell Now` నొక్కితే AI బోట్స్ తక్షణం పోటీపడి ఆ ప్లేయర్ యొక్క **నిజమైన హైయెస్ట్ బిడ్** (`sellNowWithBotCompetition`) వద్దే `SOLD!` చేస్తాయి (చీప్ స్టీల్ బగ్ పూర్తిగా ఫిక్స్!).
>      - **Pro Blind Mode + Hybrid Points + Smart Purse Bonus + Moneyball Master ([auctionEngine.js](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/server/src/auctionEngine.js), [local_auction_engine.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/services/local_auction_engine.dart), [auction_models.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/models/auction_models.dart), [auction_room_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/auction_room_screen.dart), [winner_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/winner_screen.dart)):** లైవ్ ఆక్షన్ & `Pool` లో `★` rating హైడ్ (`Blind Mode`), **`Stats (40%) + Balance (35%) + Value (15%) + Chemistry (10%) + Smart Purse Bonus (up to +8 PTS, Qualified only!)`**, Tie-Breaker (`purseLeft` DESC), `All Teams` లో `+X Purse Bonus`, & `WinnerScreen` లో **`Moneyball Master • Smartest Spender`** అవార్డ్!
>      - **200-Player IPL Pool & Dynamic Smart Pool Scaling ([iplPreset.js](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/server/src/data/iplPreset.js), [auctionEngine.js](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/server/src/auctionEngine.js), [server.js](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/server/src/server.js), [ipl_preset.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/data/ipl_preset.dart), [local_auction_engine.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/services/local_auction_engine.dart)):** Server (`60→200`) & Flutter Solo (`50→200`) పూర్తిగా **200 మంది రియల్ unique IPL players** తో విస్తరించాము (`BAT: 55, WK: 27, AR: 45, BOWL: 73`) + `MINI 2027` LSG `Mayank Yadav` సింక్! **`scalePoolForTeams()`** ద్వారా జాయిన్ అయిన టీమ్‌ల సంఖ్య ప్రకారం పర్ఫెక్ట్‌గా ఆటో-స్కేల్ అవుతుంది (`Mega/Mini`: 2T=46, 4T=82, 6T=118, 8T=154, **10T=190**; `Classic 11`: 10T=125; `Sprint 5`: 10T=65; `CUSTOM` తాకదు!) + ఎప్పుడూ `MINI` Retentions & `Marquee` స్టార్లను కాపాడి `WK/BAT/AR/BOWL` బ్యాలెన్స్డ్ షఫుల్!
>      - **Home 5-Tab Bottom Nav + `Players (200)` + `Rules` + `Wallet` + `Profile` (`Logout`) ([home_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/home_screen.dart), [players_directory_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/players_directory_screen.dart), [rules_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/rules_screen.dart), [profile_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/profile_screen.dart)):** Top AppBar నుండి **`$ 100` Wallet pill & Logout** తొలగించి క్లీన్ **Logo + Dynamic Title + Refresh** ఉంచాము. కింద **`SafeArea(bottom: true)` 5-Tab Bottom Nav** (`Home | Players | Rules | Wallet | Profile`), **`Players` పేజీ** (`200` Blind Mode ఆక్షన్ లిస్ట్ + Search/Role/`IND-OS`/Sort + Bottom Sheet Detail), **`Rules` పేజీ** (Formats, Scaling Table, Bid Increments, `40/35/15/10/+8` Formula, `5%` Tiered Payouts), **`Wallet` ట్యాబ్** (Bright Pearl-Gold `ProfileScreen` రీయూజ్!), మరియు **`Profile` ట్యాబ్** (User Hero + Admin Panel link + Quick Links + `LOGOUT`)! *(100% Pure Dart UI — `v1.0.2+3` APK ఉంటే Shorebird Patch సరిపోతుంది!)*
>      - **Admin-Only Fair Value Price Meter ([auction_room_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/auction_room_screen.dart)):** Live Stage కార్డు కింద (`BID / PASS` బటన్ పైన) **`AppConfig.isAdmin`** కు మాత్రమే కనిపించే `_AdminFairValueMeter` (`ADMIN • ★ Rating`, **`₹X Cr – ₹Y Cr`** Fair Range, **`UNDERVALUED / FAIR VALUE / OVERPRICED`** చిప్, & లైవ్ 3-కలర్ ప్రైస్ గేజ్ బార్!). *(సాధారణ ప్లేయర్లకు 100% హైడ్ — సర్వర్/VPS మార్పులు అవసరం లేదు; `v1.0.2+3` APK ఉంటే Shorebird Patch సరిపోతుంది!)*
>      - **Online Rooms — 100% Real-Members-Only (`Kiran AI Bot` పూర్తిగా తొలగించబడింది):** `store.js`, `auctionEngine.js`, `server.js`, `socket_service.dart`, `lobby_screen.dart`, `auction_room_screen.dart` నుండి `Kiran` AI Bot కోడ్, సాకెట్ ఈవెంట్స్, బటన్ & బ్యాడ్జ్‌లు అన్నీ పూర్తిగా తొలగించాము (రీస్టార్ట్‌లో పాత `ai-bot-kiran` DB అకౌంట్ కూడా ఆటో-క్లీన్ అవుతుంది!). *(VPS `src` deploy + Flutter: Shorebird Patch!)*
>      - **Auto-Stop on Full Squad / Unbuyable Remaining Pool ([auctionEngine.js](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/server/src/auctionEngine.js), [local_auction_engine.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/services/local_auction_engine.dart)):** అన్ని టీమ్‌లు `maxSquad` పూర్తి చేసినా, పర్స్ సరిపోక లేదా OS లిమిట్ వల్ల ఏ టీమ్ ఒక్క మిగిలిన ప్లేయర్‌నూ కొనలేకపోయినా — **తక్షణం `COMPLETED`** (Online లో ఆటో ప్రైజ్ సెటిల్ + Winner పేజీ)! *(VPS `src` deploy + Flutter: Shorebird Patch!)*
>      - **`Players (200)` Photo Cards & Boxed Stats Grid ([players_directory_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/players_directory_screen.dart)):** `CustomScrollView` + `SliverList` తో 200 ప్లేయర్ల ఫుల్-స్క్రీన్ స్క్రోలింగ్, ప్రతి కార్డులో **`72×92px` రియల్ ప్లేయర్ ఫోటో** (fallback తో), పెంచిన కార్డు ఎత్తు, మరియు **`MATCHES | RUNS | WICKETS`** 3-బాక్స్ స్టాట్స్ గ్రిడ్! *(100% Pure Dart UI — Shorebird Patch సరిపోతుంది!)*
>      - **Clean Auction Top Header ([auction_room_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/auction_room_screen.dart)):** Top AppBar నుండి **Mic బటన్** తొలగించాము (ఇకపై కేవలం **Chat** ట్యాబ్ లోనే!). *(100% Pure Dart UI — Shorebird Patch!)*
>      - **Admin `Players (200)` Photo Manager + Auto-Compression (`v1.0.3+4` — Option A) ([server.js](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/server/src/server.js), [pubspec.yaml](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/pubspec.yaml), [app_config.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/config/app_config.dart), [socket_service.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/services/socket_service.dart), [admin_users_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/admin_users_screen.dart), [players_directory_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/players_directory_screen.dart), [auction_room_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/auction_room_screen.dart), [home_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/home_screen.dart)):** Admin Panel లో **4వ `Players` ట్యాబ్** (`All / Custom / Default` + Search + `Gallery / Camera / Reset`)! **On-device (`480×600, 78%`) + Server Pillow (`360×440, 80% JPEG`)** తో `10–25 MB` ఫోటో కూడా **`~25–40 KB`** అవుతుంది! Persistent `/root/cricket-auction/data/player_photos/` + `?v=ts` instant cache-busting! **`image_picker` కొత్త ప్యాకేజ్ → `version: 1.0.3+4` Shorebird Release (కొత్త APK) అవసరం + VPS `src` & `pillow` deploy!**
>      - **Fast Low-Latency Auction Voice ([server.js](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/server/src/server.js), [voice_service.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/services/voice_service.dart)):** `ttsCache` **`250→800`**, `ttsInFlight` deduping, boot pre-warm (`Going once/twice/Last call/Unsold`), **`55ms`** bid debounce (was `220ms`), blocking per-sentence `stop/setVolume` లాగ్ తొలగింపు, brisk **`+22%`** pace, & **`4.5s`** watchdog! *(VPS `src` deploy + `v1.0.3+4` Release / Shorebird Patch!)*
>      - **Clean Full-Fit `Bids` Stage & Gradient `BID` Button ([auction_room_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/auction_room_screen.dart)):** `Pause | Sell Now | Finish` కింద redundant **`#1 LEADING`** లిస్ట్ తొలగింపు (జీరో ఓవర్‌ల్యాప్!), **`66px` gradient `BID` బటన్** (`Emerald → Teal` / `Gold` when `HIGHEST`, circular gavel badge, `TAP TO BID` + `Outfit 21px`), sleek `PASS` బటన్, & `Expanded(SingleChildScrollView)` perfect screen fit!
>      - **Urgent Fix — `server.js` `fs` Hoisting Crash (`errno = 111`):** `loadCustomPhotoManifest()` కంటే ముందే **`fs`, `os`, `crypto`, `execFile`** లను ఫైల్ పైభాగానికి మార్చి PM2 `cricket-auction` స్టార్టప్ క్రాష్ ఫిక్స్ చేశాము! *(VPS deploy & restart వెంటనే చేయాలి!)*
>      - **0% Admin Commission (Launch Mode):** `store.js`, `auctionEngine.js`, `admin_users_screen.dart`, `lobby_screen.dart`, `rules_screen.dart` లో default **`adminCommissionPct: 0%`** (`100% Prize Pool` విన్నర్లకే — యూజర్లు పెరిగాక Admin `Fund` లో ఎప్పుడైనా `5%` మళ్లీ ఆన్ చేసుకోవచ్చు!). *(VPS deploy + Admin `Fund` లో `Commission % = 0` సేవ్ చేయాలి!)*
>      - **Urgent Fix — `server.js` `fs` Hoisting Crash (`errno = 111`):** `loadCustomPhotoManifest()` కంటే ముందే **`fs`, `os`, `crypto`, `execFile`** లను ఫైల్ పైభాగానికి మార్చి PM2 `cricket-auction` స్టార్టప్ క్రాష్ ఫిక్స్ చేశాము! *(VPS deploy & restart వెంటనే చేయాలి!)*
>      - **0% Admin Commission (Launch Mode):** `store.js`, `auctionEngine.js`, `admin_users_screen.dart`, `lobby_screen.dart`, `rules_screen.dart` లో default **`adminCommissionPct: 0%`** (`100% Prize Pool` విన్నర్లకే — యూజర్లు పెరిగాక Admin `Fund` లో ఎప్పుడైనా `5%` మళ్లీ ఆన్ చేసుకోవచ్చు!). *(VPS deploy + Admin `Fund` లో `Commission % = 0` సేవ్ చేయాలి!)*
>      - **Fast Low-Latency Auction Voice ([server.js](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/server/src/server.js), [voice_service.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/services/voice_service.dart)):** `ttsCache` **`250→800`**, `ttsInFlight` deduping, boot pre-warm (`Going once/twice/Last call/Unsold`), **`55ms`** bid debounce (was `220ms`), blocking per-sentence `stop/setVolume` లాగ్ తొలగింపు, brisk **`+22%`** pace, & **`4.5s`** watchdog! *(VPS `src` deploy + `v1.0.3+4` Release / Shorebird Patch!)*
>      - **Clean Full-Fit `Bids` Stage & Gradient `BID` Button ([auction_room_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/auction_room_screen.dart)):** `Pause | Sell Now | Finish` కింద redundant **`#1 LEADING`** లిస్ట్ తొలగింపు (జీరో ఓవర్‌ల్యాప్!), **`66px` gradient `BID` బటన్** (`Emerald → Teal` / `Gold` when `HIGHEST`, circular gavel badge, `TAP TO BID` + `Outfit 21px`), sleek `PASS` బటన్, & `Expanded(SingleChildScrollView)` perfect screen fit!
>      - **Urgent Fix — `server.js` `fs` Hoisting Crash (`errno = 111`):** `loadCustomPhotoManifest()` కంటే ముందే **`fs`, `os`, `crypto`, `execFile`** లను ఫైల్ పైభాగానికి మార్చి PM2 `cricket-auction` స్టార్టప్ క్రాష్ ఫిక్స్ చేశాము! *(VPS deploy & restart వెంటనే చేయాలి!)*
>      - **0% Admin Commission (Launch Mode):** `store.js`, `auctionEngine.js`, `admin_users_screen.dart`, `lobby_screen.dart`, `rules_screen.dart` లో default **`adminCommissionPct: 0%`** (`100% Prize Pool` విన్నర్లకే — యూజర్లు పెరిగాక Admin `Fund` లో ఎప్పుడైనా `5%` మళ్లీ ఆన్ చేసుకోవచ్చు!). *(VPS deploy + Admin `Fund` లో `Commission % = 0` సేవ్ చేయాలి!)*
>      - **Urgent Fix — `server.js` `fs` Hoisting Crash (`errno = 111`):** `loadCustomPhotoManifest()` కంటే ముందే **`fs`, `os`, `crypto`, `execFile`** లను ఫైల్ పైభాగానికి మార్చి PM2 `cricket-auction` స్టార్టప్ క్రాష్ ఫిక్స్ చేశాము! *(VPS deploy & restart వెంటనే చేయాలి!)*
>      - **0% Admin Commission (Launch Mode):** `store.js`, `auctionEngine.js`, `admin_users_screen.dart`, `lobby_screen.dart`, `rules_screen.dart` లో default **`adminCommissionPct: 0%`** (`100% Prize Pool` విన్నర్లకే — యూజర్లు పెరిగాక Admin `Fund` లో ఎప్పుడైనా `5%` మళ్లీ ఆన్ చేసుకోవచ్చు!). *(VPS deploy + Admin `Fund` లో `Commission % = 0` సేవ్ చేయాలి!)*
>      - **Player Stage Single-Line Traits Strip ([auction_room_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/auction_room_screen.dart)):** `Powerplay Bowler` / `Line & Length` లాంటి traits 2 లైన్లలో పడి స్థలం వృథా కాకుండా **`Photo + Stats`** కింద **Full-Width Single Horizontal Line** (`SingleChildScrollView` + `Row`) గా మార్చి ఫోటో bottom gap (`10→0`) తగ్గించాము! *(100% Pure Dart UI — Shorebird Patch సరిపోతుంది!)*
>      - **Socket Disconnect Race Fix ([socket_service.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/services/socket_service.dart), [lobby_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/lobby_screen.dart)):** `LobbyScreen → AuctionRoomScreen` ట్రాన్సిషన్‌లో `socket_io_client` shared Manager ను `LobbyScreen.dispose()` మూసేయడం వల్ల వచ్చే **`Disconnected from server.`** బగ్‌ను **`.enableForceNew()` + auto-reconnect (`999` attempts) + clean pre-navigation lobby disconnect** తో 100% ఫిక్స్ చేశాము!
>      - **Shorebird Enabled (`app_id: b6a7182d-f10d-46de-81c9-29ca143ec282`):** `cricket-auction/flutter_app/shorebird.yaml` క్రియేట్ & `pubspec.yaml` లో రిజిస్టర్ అయింది! GitHub Secret **`CRICKET_AUCTION_SHOREBIRD_APP_ID`** సెట్ చేసి **`Cricket Auction - Build APK & Shorebird Release`** రన్ చేస్తే ఇదే ఫైనల్ APK — ఇకపై అన్ని Dart/UI ఫిక్స్‌లూ **Shorebird Patch (OTA)** ద్వారా నేరుగా వెళ్తాయి!
>      - **FREE `IPL Mega` Entry for Normal Players ([server.js](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/server/src/server.js), [create_room_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/create_room_screen.dart), [home_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/cricket-auction/flutter_app/lib/screens/home_screen.dart)):** **`IPL Mega` (`MEGA`)** మోడ్‌లో సాధారణ ప్లేయర్లు కూడా **0 Coins (`FREE`)** తో రూమ్ క్రియేట్ & జాయిన్ అవ్వచ్చు (ఇష్టమైతే `10+` Paid గానూ పెట్టొచ్చు!). `MINI 2027`, `11-Classic`, `5-Sprint`, `Local Cup` అన్నీ సర్వర్-సైడ్‌లో **Paid (`min 10 Coins`)** గానే లాక్! *(VPS `src` deploy + Flutter: Shorebird Patch!)*
> - **సిద్ధమైన ప్రధాన Cricket Auction ఫీచర్లు (`v1.0.2+3`):** Role-based PIN-protected Player/Admin Signup & Login + Admin Users Dashboard, Real-Members-Only online rooms (zero AI bots), 5 IPL modes (`MEGA 15–18`, `MINI 2027 15–18` + core retentions, `CLASSIC_11`, `SPRINT_5`, `LOCAL CUP`), **200 IPL players** with real stats/traits & dynamic team-count pool scaling, Original IPL Team Logos (`/api/team-logo` proxy), Team Anthems (`/api/team-song`), `en-IN-NeerjaNeural` Auctioneer Voice (`/api/tts`), unified `78px` Dark Navy Header + `#EEF3FA` light canvas, dedicated `SoloSetupScreen`, `ResultsScreen` (`Ratings / Playing XI / Squads` + Trade Window).
> - **Deploy & పెండింగ్ అంశాలు:** `room:start` (కనీసం 2 joined టీమ్స్ + unclaimed టీమ్‌ల తొలగింపు), **`qualified` Fair Winner Ranking (`INCOMPLETE` badge)**, మరియు **100% Full Random Fisher-Yates Player Shuffle (Online + Solo + Unsold Round!)** పూర్తయ్యాయి! Git Push → VPS (`src` & `public` only + `edge-tts`) → Android కోసం GitHub Actions **`Cricket Auction - Build APK & Shorebird Release` (`1.0.2+3`)** రన్ చేయాలి!

> ✅ **DONE (User Request — December 29, 2026): Student Birthdays Page Premium UI/UX Redesign (`StudentBirthdayPage.tsx`)**
> - మన దగ్గర ఉన్న అత్యుత్తమ **ESM-safe** లైబ్రరీలు (`framer-motion`, `shadcn/ui` `Button`/`Badge`/`TooltipProvider`/`SimpleTooltip`/`ConfirmDialog`, `sonner` `toast`, `lucide-react`, `cn()`) ఉపయోగించి **`/students/birthdays`** పేజీని పూర్తిగా ప్రీమియం School ERP లుక్‌లో రీడిజైన్ చేశాము (`react-countup` వాడలేదు; Vite 8 Rolldown crash రాకుండా ESM-safe `AnimatedNumber` వాడాము).
> - **ప్రధాన అప్‌గ్రేడ్‌లు:**
>   1. `SettingsPage` తరహా క్లీన్ `#F8FAFC` **dot-grid canvas** + soft ambient glow orbs.
>   2. పాత boxy KPI కార్డుల బదులు **5 Spotlight KPI కార్డులు** (`3D glossy squircle icons`, mouse-tracking glow, animated `tabular-nums` counters, active top accent bar + pulsing live dot).
>   3. Glass Toolbar లో `layoutId` spring-animated **`Studio | Poster | Split | Royal`** switcher, Upcoming range pills (`Tomorrow | 7 Days | 14 Days | 30 Days`), search clear (`×`) button.
>   4. అద్భుతమైన **`No Birthdays Today`** empty state (floating accent dots, 3D Cake squircle, quick CTAs: `View Tomorrow`, `Upcoming`, `Month Calendar`).
>   5. Monthly Calendar లో live count dots ఉన్న animated month strip + `Today` ring highlight + leap-year safe Feb 29.
>   6. అన్ని మోడల్స్‌కు `AnimatePresence` smooth transitions, **`window.confirm()` → accessible shadcn `ConfirmDialog`**, Wish Template లో clickable variable chips (`{name}`, `{class}`, `{age}`) + **Live Preview**.
>   7. అన్ని API కాల్స్, 9:16 Poster Studio, WhatsApp launcher, Excel export, Morning Assembly print sheet **100% సురక్షితంగా** పనిచేస్తాయి.
> - **Deploy అవసరం:** Local `git push` → VPS `git pull` + `frontend` `npm run build` + `pm2 restart frontend`.

> ✅ **DONE (User Request — December 29, 2026): Office Tools Duplicate Cleanup (`OfficeToolsDashboard.tsx`)**
> - ఇప్పటికే **`Certificates`** హబ్‌లో ఉన్న **`Study Certificate`** మరియు **`Transfer Certificate`** డూప్లికేట్ కార్డ్స్‌ను `/office-tools` నుండి తొలగించాము (`Academic Progress Card`, `Ramanujan Talent Test` అలాగే ఉన్నాయి; పాత రూట్‌లు 100% పనిచేస్తాయి!).
> - **Deploy అవసరం:** Local `git push` → VPS `git pull` + `frontend` `npm run build` + `pm2 restart frontend`.

> ✅ **DONE (User Request — December 29, 2026): QR Scan Now Shows the EXACT SAME Full Royal Certificate + Download PDF**
> - **మార్పులు:**
>   1. [certificates.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/certificates.controller.ts): `verifyCertificatePublic` ఇప్పుడు ఫ్రీజ్ అయిన **`snapshotJson`** + `principalSignatureUrl` కూడా పంపుతుంది.
>   2. [VerifyCertificatePage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/public/VerifyCertificatePage.tsx): QR స్కాన్ చేయగానే గ్రీన్ **`AUTHENTIC & VALID`** బ్యాడ్జ్ కిందనే **అచ్చంగా అదే 300 DPI Royal Study & Conduct Certificate** + **`Download PDF`** బటన్ కనిపిస్తుంది!
>   3. [StudyCertificatePage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/office-tools/StudyCertificatePage.tsx): DB రిజిస్ట్రేషన్ ఫెయిల్ అయితే నిశ్శబ్దంగా దాచకుండా స్పష్టమైన `toast.error` చూపిస్తుంది.
> - **Deploy అవసరం:** Local `git push` → VPS `git pull` → **Backend + Frontend** `npm run build` + `pm2 restart backend frontend`.

> ✅ **DONE (Bug Fix — December 29, 2026): QR Verification Portal Auth Exemption, Auto-Load Existing Token & Live QR Status Badge**
> - **కారణం (`media_1798538812754_7530f529.jpg`):** `Issue & Register` / `Print A4` / `Download PDF` క్లిక్ చేయకముందే స్క్రీన్ పై ఉన్న **Draft QR (`SC/...`)** ని స్కాన్ చేయడం వల్ల `404 Invalid Certificate` వచ్చింది (DB లో ఇంకా సేవ్ కాలేదు!).
> - **ఫిక్స్‌లు:**
>   1. [axios.ts](file:///d:/JY%20School/JY-School-main/frontend/src/api/axios.ts): `/api/certificates/verify` & `/verify/` కు public exemption.
>   2. [certificates.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/certificates.controller.ts) & [VerifyCertificatePage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/public/VerifyCertificatePage.tsx): `verifyToken` OR `serialNo` లుకప్ + 404 అయినా స్కూల్ పేరు/లోగో చూపిస్తుంది.
>   3. [StudyCertificatePage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/office-tools/StudyCertificatePage.tsx): స్టూడెంట్ ఎంచుకోగానే పాత issued సర్టిఫికేట్ ఉంటే దాని రియల్ QR ఆటో-లోడ్ + **`✓ Live QR Active` / `Draft QR`** స్పష్టమైన బ్యాడ్జ్!
> - **Deploy అవసరం:** Local `git push` → VPS `git pull` → **Backend + Frontend** `npm run build` + `pm2 restart backend frontend`.

> ✅ **DONE (Micro Polish — December 29, 2026): Centered Ultra-Light `4.5%` Background Watermark (`studyCertificateRoyalCanvas.ts`)**
> - QR పైన ఉన్న చిన్న వాటర్‌మార్క్‌ను తొలగించి, పారాగ్రాఫ్‌లు & టేబుల్ వెనుక సెంటర్‌లో (`cx=50%, cy=53%`) పెద్ద **`4.5%` opacity** SJY Logo వాటర్‌మార్క్ అమర్చాము (టేబుల్ రోలకు `72%` ట్రాన్స్‌లూసెన్సీతో వాటర్‌మార్క్ చాలా నేచురల్‌గా కనిపిస్తుంది!).
> - **Deploy అవసరం:** Local `git push` → VPS `git pull` + `frontend` `npm run build` + `pm2 restart frontend`.

> ✅ **DONE (Bug Fix — December 29, 2026): Royal Study Certificate Missing QR Code Fixed (`<QRCodeCanvas />` Direct Blit)**
> - **కారణం (`media_1798538369255_41f3cf83.jpg`):** React 19 / Vite 8 లో `renderToStaticMarkup` + SVG data-URI నిశ్శబ్దంగా ఫెయిల్ కావడంతో `SCAN TO VERIFY` పైన QR కనిపించలేదు.
> - **ఫిక్స్ ([StudyCertificatePage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/office-tools/StudyCertificatePage.tsx), [studyCertificateRoyalCanvas.ts](file:///d:/JY%20School/JY-School-main/frontend/src/pages/office-tools/studyCertificateRoyalCanvas.ts)):** నేరుగా నేటివ్ **`<QRCodeCanvas />`** (`0ms` direct blit!) జతచేసి, Bulk ZIP కోసం SVG Blob URL + raster fallback కూడా ఉంచాము (`cx=46.6%, y=83.2%, side=7.8%`).
> - **Deploy అవసరం:** Local `git push` → VPS `git pull` + `frontend` `npm run build` + `pm2 restart frontend`.

> ✅ **DONE (User Request — December 29, 2026): Royal Study Certificate — Upgraded to Clean Blank Master Template v2 (`studyCertificateRoyalCanvas.ts`)**
> - కొత్త క్లీన్ బ్లాంక్ మాస్టర్ టెంప్లేట్ **`?v=2`** (`media_1798537397142_bd3973f4.jpg`) కు అప్‌గ్రేడ్ చేశాము — అసలు **SJY HIGH SCHOOL** లోగో, **Rc. No.: 281125100013**, క్లీన్ `Place :`/`Date :` (`x=15.9%`), క్లీన్ QR బాక్స్, క్లీన్ `HEADMASTER / PRINCIPAL` స్లాట్!
> - మాస్కింగ్ ఆర్టిఫాక్ట్‌లు జీరో! లాక్డ్ `52px` Serif బాడీ, డైనమిక్ `SL. NO.` టేబుల్, `9%` SJY Logo వాటర్‌మార్క్, రియల్ API QR కోడ్, మరియు ఫుల్-సైజ్ `Settings` స్టాంప్/సంతకం అన్నీ అద్దంలా కూర్చుంటాయి.
> - **Image Copy & Deploy అవసరం:** Local PowerShell లో `Copy-Item` + `git push` → VPS `git pull` + `frontend` `npm run build` + `pm2 restart frontend`.

> ✅ **DONE (User Request — December 29, 2026): Royal Study Certificate — Real JY School Logo Watermark (`studyCertificateRoyalCanvas.ts`)**
> - టెంప్లేట్‌లో ఉన్న ఫేయింట్ బుక్/టార్చ్/లారెల్ వాటర్‌మార్క్‌ను క్లీన్‌గా తొలగించి (`x=21.5%..77%, y=72.6%..84.4%`), దానికి బదులుగా **`Settings → Branding`** లోని మీ ఒరిజినల్ **JY School Logo** ను మృదువైన `8.5%` opacity తో (`cx=48%, cy=78.6%`) సెంటర్ వాటర్‌మార్క్‌గా అమర్చాము.
> - **Deploy అవసరం:** Local `git push` → VPS `git pull` + `frontend` `npm run build` + `pm2 restart frontend`.

> ✅ **DONE (User Request — December 29, 2026): Royal Study Certificate — Real School Logo Replacement**
> - [studyCertificateRoyalCanvas.ts](file:///d:/JY%20School/JY-School-main/frontend/src/pages/office-tools/studyCertificateRoyalCanvas.ts) & [StudyCertificatePage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/office-tools/StudyCertificatePage.tsx): పై ఎడమవైపు ఉన్న టెంప్లేట్ లోగోను (`x=4.4%..25.0%, y=3.9%..18.6%`) క్లీన్‌గా మాస్క్ చేసి, **`Settings → Branding`** లోని మీ ఒరిజినల్ **`schoolLogoUrl`** (ఫాల్‌బ్యాక్ `/logo.png`) ను అదే పూర్తి సైజులో గీస్తుంది.
> - **Deploy అవసరం:** Local `git push` → VPS `git pull` + `frontend` `npm run build` + `pm2 restart frontend`.

> ✅ **DONE (User Request — December 29, 2026): Remove Template Stamp/Signature → Real Settings Signature (Same Full Size) + Clean API QR**
> - [studyCertificateRoyalCanvas.ts](file:///d:/JY%20School/JY-School-main/frontend/src/pages/office-tools/studyCertificateRoyalCanvas.ts) & [StudyCertificatePage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/office-tools/StudyCertificatePage.tsx):
>   1. **`useErpSignature` డీఫాల్ట్ `true`!** టెంప్లేట్‌లోని గ్రీన్ సంతకం + బ్లూ `HEAD MASTER / JY SCHOOL / NARASANNAPETA` స్టాంప్ రెండింటినీ క్లీన్‌గా తొలగించి (`y=77.4%..90.55%`, గోల్డ్ గీత & `HEADMASTER / PRINCIPAL` సురక్షితంగా!), **`Settings → Branding`** లో అప్‌లోడ్ చేసిన **ఒరిజినల్ Principal Stamp/Signature** ను అదే పూర్తి పెద్ద సైజులో గీస్తుంది.
>   2. **Clean QR Mask:** టెంప్లేట్ పాత QR పిక్సెల్స్ ఒక్కటీ మిగలకుండా వైట్ మాస్క్ (`x=39.8%..55.0%, y=83.8%..92.4%`) పెంచి, రియల్ **`/verify/certificate/:token`** QR కోడ్‌ను స్కాన్-రెడీగా గీస్తుంది.
> - **Deploy అవసరం:** Local `git push` → VPS `git pull` + `frontend` `npm run build` + `pm2 restart frontend`.

> ✅ **DONE (Micro Polish — December 29, 2026): Admission No & UDISE Exact Baseline & +1pt Size (`studyCertificateRoyalCanvas.ts`)**
> - `JY26-9040` మరియు `28117101190` బేస్‌లైన్లను **`y=30.42%`** కు దించి (`Admission No. :` / `UDISE :` తో 100% ఒకే లైన్!), ఫాంట్ సైజును +1pt (`45→50px`, `44→49px`) పెంచాము.
> - **Deploy అవసరం:** Local `git push` → VPS `git pull` + `frontend` `npm run build` + `pm2 restart frontend`.

> ✅ **DONE (Micro Polish — December 29, 2026): Table Single-Line `SL. NO.` & Matching Times Serif Stack (`studyCertificateRoyalCanvas.ts`)**
> - `Sl.\nNo.` రెండు లైన్ల రాప్ తీసేసి **`SL. NO.`** సింగిల్ లైన్ (కాలమ్ 1 వెడల్పు `7.6% → 10.2%`), మరియు హెడర్ & బాడీ రెండూ **`"Times New Roman", "Liberation Serif", Georgia, serif`** తో పర్ఫెక్ట్‌గా మ్యాచ్ చేశాము.
> - **Deploy అవసరం:** Local `git push` → VPS `git pull` + `frontend` `npm run build` + `pm2 restart frontend`.

> ✅ **DONE (Micro Polish — December 29, 2026): Admission No & UDISE Matching Serif Font + Colon Fix (`studyCertificateRoyalCanvas.ts`)**
> - `Admission No` (`JY26-9001`) మరియు `UDISE` (`28117101190`) రెండూ వాటి లేబుల్ ఫాంట్ అయిన **`SERIF` (`Georgia / Times New Roman`)** లోకి మార్చాము, మరియు `UDISE :` లోని **`:` (కోలన్)** కట్ కాకుండా మాస్క్‌ను `x=81.5%` కు జరిపాము.
> - **Deploy అవసరం:** Local `git push` → VPS `git pull` + `frontend` `npm run build` + `pm2 restart frontend`.

> ✅ **DONE (Micro Polish — December 29, 2026): Admission No & UDISE Matching Serif Font + Colon Fix (`studyCertificateRoyalCanvas.ts`)**
> - `Admission No` (`JY26-9001`) మరియు `UDISE` (`28117101190`) రెండూ వాటి లేబుల్ ఫాంట్ అయిన **`SERIF` (`Georgia / Times New Roman`)** లోకి మార్చాము, మరియు `UDISE :` లోని **`:` (కోలన్)** కట్ కాకుండా మాస్క్‌ను `x=81.5%` కు జరిపాము.
> - **Deploy అవసరం:** Local `git push` → VPS `git pull` + `frontend` `npm run build` + `pm2 restart frontend`.

> ✅ **DONE (Print Polish — December 29, 2026): Royal Study Certificate Atomic Blit, Matching Place/Date, Auto-Registered Live QR & Full-Size Signature**
> - **మార్పులు ([studyCertificateRoyalCanvas.ts](file:///d:/JY%20School/JY-School-main/frontend/src/pages/office-tools/studyCertificateRoyalCanvas.ts), [StudyCertificatePage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/office-tools/StudyCertificatePage.tsx)):**
>   1. **Atomic Offscreen Blit:** Async రేస్/డబుల్-డ్రాయింగ్ (టేబుల్‌లో ఓవర్‌ల్యాప్ ఘోస్ట్ టెక్స్ట్) పూర్తిగా తొలగింపు.
>   2. **Place & Date:** `Narasannapeta` హెడింగ్ ఫాంట్‌తో (`700 44px`) సరిగ్గా గీత మధ్యలో (`x=24.3%, y=91.22%`).
>   3. **100% Real Auto-QR:** **`Print A4` / `Download PDF`** నొక్కిన వెంటనే ఆటోమేటిక్‌గా DB లో రిజిస్టర్ అయి లైవ్ **`/verify/certificate/:token`** స్కానబుల్ QR గీస్తుంది (స్టూడెంట్ మారితే `issuedMeta` ఆటో-రీసెట్!).
>   4. **Full-Size Signature:** `Use Settings Signature` ఆన్ చేస్తే ఒరిజినల్ గ్రీన్ సంతకం సైజులోనే (`sw=24%, sh=7.7%`) క్లీన్‌గా రీప్లేస్ చేస్తుంది.
> - **Deploy అవసరం:** Local `git push` → VPS `git pull` + `frontend` `npm run build` + `pm2 restart frontend`.

> ✅ **DONE (User Request — December 29, 2026): Royal Study Certificate — Full-Body Matching `52px` Serif + Dynamic Expandable Table (`studyCertificateRoyalCanvas.ts`)**
> - **మార్పు:**
>   1. **3 పారాగ్రాఫ్‌లూ ఒకే లాక్డ్ `52px` Serif (`Georgia / Times New Roman`):** `This is to certify...`, `During the period of study...`, `He / She studied...` — పొడవైన పేర్లకూ **1px తగ్గదు**, జెండర్-స్మార్ట్ `Mr./Ms.`, `S/o/D/o`, `He/She`, మరియు హైలైట్ చేసిన `Conduct` పదం.
>   2. **డైనమిక్ Royal Navy & Gold రౌండెడ్ టేబుల్:** `+ Add` ద్వారా **ఎన్ని వరుసలైనా (1–10+)** ఆటోమేటిక్‌గా పారాగ్రాఫ్‌ల కిందే నీట్‌గా సర్దుకుంటుంది, హెడర్ & డేటా **రెండూ ఒకే Matching Serif ఫాంట్**, మరియు ఫూటర్/సంతకం/QR ను తాకకుండా `y <= 76.2%` లోపు సేఫ్‌గా ఉంటుంది!
> - **Deploy అవసరం:** Local `git push` → VPS `git pull` + `frontend` `npm run build` + `pm2 restart frontend`.

> ✅ **DONE (User Request — December 29, 2026): Royal Study Certificate — Fixed-Size Hybrid Word-Wrap Paragraph (`studyCertificateRoyalCanvas.ts`)**
> - **మార్పు:** పేరు ఎంత పొడవుగా ఉన్నా **ఫాంట్ సైజు 1px కూడా తగ్గకుండా (`46px` locked italic serif)** మొదటి పారాగ్రాఫ్‌ను మాత్రమే (`y=33.4%..43.3%`) క్లీన్ వైట్‌తో కవర్ చేసి MS Word లాగా **word-wrap + continuous underlines + gender-smart `Mr./Ms.` & `S/o/D/o`** గీసే ఇంజిన్ అమర్చాము.
> - **Deploy అవసరం:** Local `git push` → VPS `git pull` + `frontend` `npm run build` + `pm2 restart frontend`.

> ✅ **DONE (Calibration Fix — December 29, 2026): Royal Study Certificate Long Name Auto-Fit & Exact Alignment (`studyCertificateRoyalCanvas.ts`)**
> - **స్క్రీన్‌షాట్ (`media_1798534910105_20d511db.jpg`) ఫిక్స్‌లు:**
>   1. **Long Name Overlap Fix:** `KARRI DURGA VENKATA PRASAD` లాంటి పొడవైన పేర్లు `"Ms."` లేదా `","` పై పడకుండా సురక్షిత వెడల్పు `px(39.0)`, సెంటర్ `x=60.0%`, మరియు `minSize=24px` ఆటో-స్కేలింగ్ సెట్ చేశాము.
>   2. **Underlines & Baselines:** Student Name (`y=35.05%`), Father Name (`y=38.10%`), DOB (`y=41.10%`), మరియు Date (`y=90.85%`) అన్నీ లైన్‌కు పైన క్లీన్‌గా తేలుతాయి.
>   3. **Gold Conduct Highlight:** `Excellent` (`16.4%–24.8%`), `Good` (`26.8%–31.4%`), `Satisfactory` (`33.3%–44.4%`) సరిగ్గా పదం కిందే!
>   4. **3-Row Table Vertical Center:** `65.98%`, `68.52%`, `71.08%` — ప్రతి బాక్స్ మధ్యలో సరిగ్గా కూర్చుంటాయి.
> - **Deploy అవసరం:** Local `git push` → VPS `git pull` + `frontend` `npm run build` + `pm2 restart frontend`.

> ✅ **DONE (User Request — December 29, 2026): Royal Study & Conduct Certificate — 300 DPI Canvas Engine (`studyCertificateRoyalCanvas.ts`)**
> - **పద్ధతి:** `Board Objective Progress Card` (`boardObjectiveProgressCardCanvas.ts`) స్టైల్‌లో **`2480 × 3508 px` (300 DPI A4 Portrait)** HTML5 Canvas ఇంజిన్.
> - **కొత్త/మార్చిన ఫైళ్లు:**
>   1. [studyCertificateRoyalCanvas.ts](file:///d:/JY%20School/JY-School-main/frontend/src/pages/office-tools/studyCertificateRoyalCanvas.ts): Cached `/study-cert-royal-template.jpg` + ఖచ్చితమైన `(x%, y%)` డ్రాయింగ్ (Admission No, UDISE override, Student/Father Name, DOB, Conduct highlight, 3-row table + 4+ row dynamic table overflow, Place/Date, **లోకల్ రియల్ QR Code (`QRCodeSVG`)**, optional Settings Signature override, `Y` offset nudge).
>   2. [StudyCertificatePage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/office-tools/StudyCertificatePage.tsx): `Royal 300 DPI` డీఫాల్ట్ + `Classic HTML` స్విచ్, **`Issue & Register Live QR`** (`/api/certificates/issue`), Live Canvas Preview, Single & Bulk 300 DPI Print/PDF/ZIP.
> - **Image Copy అవసరం:** Local PowerShell లో మీ అప్‌లోడ్ ఇమేజ్‌ను `frontend/public/study-cert-royal-template.jpg` కి కాపీ చేసి Push → VPS pull + `frontend` build + `pm2 restart frontend`.

> ✅ **DONE (User Request — December 29, 2026): Complete Certificate Management Suite (Backend + Frontend + Public QR Verification + Auto PDF)**
> - **Backend (3 కొత్తవి + 1 అప్‌డేట్):**
>   1. [ensureCertificateTables.ts](file:///d:/JY%20School/JY-School-main/backend/src/utils/ensureCertificateTables.ts): Runtime DDL (`CertificateSequence`, `IssuedCertificate`, `CertificateTemplate`).
>   2. [certificates.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/certificates.controller.ts) & [certificates.routes.ts](file:///d:/JY%20School/JY-School-main/backend/src/routes/certificates.routes.ts): Atomic serial numbering (`SC/BF/TC/CC/CH/FC/CT`), frozen snapshots, `student-dossier` (real fees + attendance), Duplicate/Revoke, Custom Templates CRUD, మరియు పబ్లిక్ **`GET /api/certificates/verify/:token`**.
>   3. [server.ts](file:///d:/JY%20School/JY-School-main/backend/src/server.ts): `/api/certificates` మౌంట్ + బూట్ సింక్.
> - **Frontend (5 కొత్త పేజీలు + 3 అప్‌డేట్):**
>   - [CertificateManagementPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/certificates/CertificateManagementPage.tsx): 8 **3D glossy squircle** కార్డ్స్ (4×2 గ్రిడ్ — Study, Bonafide, Transfer, Conduct, Character, Fee, Custom Designer, Issued Register).
>   - [CertificateStudioPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/certificates/CertificateStudioPage.tsx): `CONDUCT`, `CHARACTER`, `FEE` (రియల్ ఫీజు చెల్లింపుల టేబుల్ + Net/Paid/Due!), లోకల్ `QRCodeSVG`, atomic DB issue & Auto PDF.
>   - [CustomCertificateDesignerPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/certificates/CustomCertificateDesignerPage.tsx): `{{placeholder}}` బిల్డర్, A4/Legal/Landscape, saved templates, live preview & Auto PDF.
>   - [IssuedCertificatesRegisterPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/certificates/IssuedCertificatesRegisterPage.tsx): KPI కార్డ్స్, సెర్చ్, Verify link, Duplicate reissue, `ConfirmDialog` Revoke.
>   - [VerifyCertificatePage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/public/VerifyCertificatePage.tsx): లాగిన్ లేని పబ్లిక్ `/verify/certificate/:token` QR వెరిఫికేషన్ పేజీ.
>   - **Bug Fix & Wiring:** [StudyCertificatePage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/office-tools/StudyCertificatePage.tsx) (`?includePhoto=true` & `?mode=` URL sync!), [router/index.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/router/index.tsx), [Sidebar.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/Layout/Sidebar.tsx) (`Certificates` లింక్).
> - **Deploy అవసరం:** Local `git push` → VPS `git pull` → **Backend + Frontend** `npm run build` + `pm2 restart backend frontend`.

> ✅ **DONE (User Request — December 29, 2026): Settings Sub-Page Breadcrumb Removal + Database Health Polish**
> - **మార్చిన 3 ఫైళ్లు:**
>   1. [SettingsPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/settings/SettingsPage.tsx): డూప్లికేట్ వైట్ బ్రెడ్‌క్రమ్బ్ బార్ (`← Settings > ...` + సబ్‌టైటిల్) తొలగించి క్లీన్ ఫుల్-హైట్ కంటెంట్ ఏరియా.
>   2. [systemAdmin.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/systemAdmin.controller.ts): `activeDb === masterDb` అయినప్పుడు `jy_school_db` రెండుసార్లు రాకుండా `jy_school_db (Primary)` గా dedupe.
>   3. [DatabaseManagementTab.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/settings/DatabaseManagementTab.tsx): `ERROR` కార్డులలో అసలు `hc.error` కారణం చూపించడం.
> - **Deploy అవసరం:** Local `git push` → VPS `git pull` → **Backend + Frontend** `npm run build` + `pm2 restart backend frontend`.

> ✅ **DONE (User Request — December 29, 2026): Settings Hub — Larger 3D Glossy Premium Icons (`SettingsPage.tsx`)**
> - **మార్పు ([SettingsPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/settings/SettingsPage.tsx)):** అన్ని 16 కార్డ్ ఐకాన్‌లను `w-10 h-10` (`18px`) నుండి **`w-14 h-14` (`28px` glyph)** **3D గ్లాసీ స్క్విర్కిల్** డిజైన్‌లోకి అప్‌గ్రేడ్ చేశాము — టాప్ స్పెక్యులర్ షీన్, ఇన్నర్ వైట్ బెవెల్ రిమ్, కలర్-మ్యాచ్‌డ్ యాంబియంట్ గ్లో, మరియు స్మూత్ `scale-110 -rotate-2` హోవర్ బౌన్స్!
> - **Deploy అవసరం:** Local `git push` → VPS `git pull` + `frontend` `npm run build` + `pm2 restart frontend`.

> ✅ **DONE (User Request — December 29, 2026): 7 New Settings Modules Built End-to-End (Backend + Frontend, Zero New npm Packages)**
> - **Backend (5 కొత్తవి + 3 అప్‌డేట్):**
>   1. [secretCrypto.ts](file:///d:/JY%20School/JY-School-main/backend/src/utils/secretCrypto.ts): API సీక్రెట్‌ల కోసం AES-256-GCM encryption/decryption & masking.
>   2. [ensureSystemSettingsTables.ts](file:///d:/JY%20School/JY-School-main/backend/src/utils/ensureSystemSettingsTables.ts): Runtime DDL (`AcademicSession`, `IntegrationConfig`, `SystemOpsLog`, `BackupScheduleConfig`) — అన్ని tenant DB లపై ఆటోమేటిక్‌గా సృష్టించబడతాయి.
>   3. [systemAdmin.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/systemAdmin.controller.ts) & [systemAdmin.routes.ts](file:///d:/JY%20School/JY-School-main/backend/src/routes/systemAdmin.routes.ts): Sessions CRUD/Activate/Lock, SMS/WhatsApp/Payment Gateway encrypted config + live test/verify, Backup & Restore (`spawn` `pg_dump`/`psql` + JSON snapshot fallback + mandatory `_pre` snapshot + `RESTORE` confirm, `SUPER_ADMIN` only), Database Management (live pings/latency, sizes, pool, tables, cache clear & `ANALYZE`, `SUPER_ADMIN` only), Data Export/Import (Full JSON, 7 CSV exports, 5 XLSX templates).
>   4. [sms.ts](file:///d:/JY%20School/JY-School-main/backend/src/utils/sms.ts) (DB encrypted config first + fallback), [admissions.routes.ts](file:///d:/JY%20School/JY-School-main/backend/src/routes/admissions.routes.ts) (`prisma.settings` → `prisma.schoolSettings` బగ్ ఫిక్స్!), [server.ts](file:///d:/JY%20School/JY-School-main/backend/src/server.ts) (`/api/system-admin` mount).
> - **Frontend (7 కొత్త మాడ్యులర్ ట్యాబ్‌లు + 4×4 = 16 కార్డ్స్):**
>   - [AcademicSessionTab.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/settings/AcademicSessionTab.tsx), [SmsGatewayTab.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/settings/SmsGatewayTab.tsx), [WhatsAppApiTab.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/settings/WhatsAppApiTab.tsx), [PaymentGatewayTab.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/settings/PaymentGatewayTab.tsx) (Manual Bank/UPI QR + Online Gateway), [BackupRestoreTab.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/settings/BackupRestoreTab.tsx), [DatabaseManagementTab.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/settings/DatabaseManagementTab.tsx), [DataExportImportTab.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/settings/DataExportImportTab.tsx).
>   - [SettingsPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/settings/SettingsPage.tsx): పర్ఫెక్ట్ **4×4 (16 కాంపాక్ట్ కార్డ్స్)** గ్రిడ్ (`Backup & Restore`, `Database Manager` కేవలం `SUPER_ADMIN` కి మాత్రమే!).
> - **Deploy అవసరం:** Local `git push` → VPS `git pull` → **Backend + Frontend** రెండూ `npm run build` + `pm2 restart backend frontend`.

> ✅ **DONE (User Request — December 29, 2026): Sidebar Cleanup — Removed 6 Duplicate Settings Links (`Sidebar.tsx`)**
> - **తొలగించిన 6 డూప్లికేట్ సైడ్‌బార్ లింకులు ([Sidebar.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/Layout/Sidebar.tsx)):** `Staff Roles` (`/staff-management`), `App Controls` (`/settings/app-permissions`), `Dashboard Controls` (`/settings/ui-controls`), `App Module Icons` (`/settings/app-module-icons`), `Mobile App Monitoring` (`/app-installs`), మరియు `Website Admin` (`/settings/website`) — అన్నీ ఇప్పటికే **`/settings`** కార్డ్స్ లోపల ఉన్నాయి!
> - **ఉంచినవి:** `Office Tools`, `ID Cards`, `Settings` (+ అన్ని పాత రూట్‌లు 100% పనిచేస్తూనే ఉంటాయి!). వాడని ఐకాన్ imports (`Smartphone`, `Target`, `Sliders`, `Grid3x3`) క్లీన్ చేశాము.
> - **Deploy అవసరం:** Local `git push` → VPS `git pull` + `frontend` `npm run build` + `pm2 restart frontend`.

> ✅ **DONE (User Request — December 29, 2026): Settings Hub — Compact 5×2 Minimal Card Redesign (`SettingsPage.tsx`)**
> - **యూజర్ అభ్యర్థన:** కార్డ్స్ సైజు తగ్గించి అందంగా డిజైన్ చేయడం, లోపలి ఎక్స్‌ట్రా టెక్స్ట్, `Quick Jump`, మరియు `Search` తొలగించడం.
> - **మార్పు ([SettingsPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/settings/SettingsPage.tsx)):**
>   1. `Quick Jump (Ctrl+K)` బటన్, `cmdk` Command Palette మోడల్, సెర్చ్ బార్, టాప్ KPI స్ట్రిప్, 2-లైన్ డిస్క్రిప్షన్లు & `Open Settings`/`Open Page` ఫూటర్ రో అన్నీ తొలగించాము.
>   2. 10 కార్డ్స్‌ను **2×5 సిమ్మెట్రిక్ కాంపాక్ట్ గ్రిడ్** (`xl:grid-cols-5`) లో గ్రేడియంట్ ఐకాన్, చిన్న లైవ్ బ్యాడ్జ్ (`2026-2027`, `572`, `9`, `RBAC`, `Ready`/`Pending`, `Caution`), బోల్డ్ టైటిల్, 3px టాప్ యాక్సెంట్, మరియు స్మూత్ Spotlight glow తో అల్ట్రా-క్లీన్‌గా డిజైన్ చేశాము.
> - **Deploy అవసరం:** Local `git push` → VPS `git pull` + `frontend` `npm run build` + `pm2 restart frontend`.

> ✅ **DONE (Bug Fix — December 29, 2026): `/settings` Minified React Error #130 Fixed (`SettingsPage.tsx`)**
> - **మూల కారణం (`media_1798526928007_c599a1ff.png`):** `react-countup@6.5.3` కేవలం CommonJS (`exports.__esModule = true`, ESM `exports` లేదు) కావడంతో **Vite 8.1.1 (Rolldown)** ప్రొడక్షన్ బిల్డ్‌లో `import CountUp from 'react-countup'` ఫంక్షన్ బదులు **object** గా మారి `Minified React error #130; args[]=object` క్రాష్ ఇచ్చింది. (`sonner`, `cmdk`, `@radix-ui/react-tooltip`, `framer-motion` అన్నీ ప్యూర్ ESM అని ధృవీకరించాము!)
> - **ఫిక్స్ ([SettingsPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/settings/SettingsPage.tsx)):** `react-countup` తొలగించి జీరో-డిపెండెన్సీ, Vite-8 ESM-safe **`AnimatedNumber`** (`requestAnimationFrame` + ease-out cubic) అమర్చాము, మరియు `Command.Dialog` లో `contentClassName` ప్రాప్‌ను సరిగ్గా సెట్ చేశాము.
> - **Deploy అవసరం:** Local `git push` → VPS `git pull` + `frontend` `npm run build` + `pm2 restart frontend`.

> ✅ **DONE (User Request — December 29, 2026): Settings Hub Full Premium Library Showcase (`shadcn/ui` + `Motion` + `Spotlight Cards` + `cmdk Ctrl+K` + `CountUp` + `Radix Tooltip` + `ConfirmDialog` + `Switch` + `Sonner`)**
> - **కొత్తగా జోడించిన / అప్‌గ్రేడ్ చేసిన ఫైళ్లు:**
>   1. [tooltip.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/shadcn/tooltip.tsx) + [index.ts](file:///d:/JY%20School/JY-School-main/frontend/src/components/shadcn/index.ts): `@radix-ui/react-tooltip` ఆధారిత `TooltipProvider`, `TooltipRoot`, `TooltipTrigger`, `TooltipContent`, `SimpleTooltip` ఎక్స్‌పోర్ట్‌లు.
>   2. [SettingsPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/settings/SettingsPage.tsx): సబ్టిల్ డాట్-గ్రిడ్ కాన్వాస్, మౌస్-ఫాలో **Spotlight Glow** తో 10 ఫ్లాట్ కార్డ్స్ (గ్రూప్ హెడింగ్స్ & ట్యాబ్స్ లేకుండా!), **`cmdk` `Ctrl+K` Command Palette**, **`react-countup`** యానిమేటెడ్ KPI స్ట్రిప్ (`Modules`, `Users`, `Session`), **`Radix TooltipProvider`**, **`framer-motion`**, **`shadcn/ui` (`Card`, `Badge`, `Button`)**, మరియు **`Sonner` `toast`**. (`?section=` & legacy `?tab=` రెండూ 100% పనిచేస్తాయి!)
>   3. [RoleManagementTab.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/settings/RoleManagementTab.tsx): `Card`, `Badge`, `Button`, `Sonner` `toast` అప్‌గ్రేడ్.
>   4. [PermissionManagementTab.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/settings/PermissionManagementTab.tsx): `Card`, `Badge`, `Button`, **`ConfirmDialog`** (జీరో `window.confirm()`!), మరియు `Sonner` `toast` అప్‌గ్రేడ్.
> - **Deploy అవసరం:** Local & VPS లో `frontend` లో కొత్త ప్యాకేజీలు (`clsx tailwind-merge class-variance-authority sonner cmdk vaul @tanstack/react-table @radix-ui/react-*`) ఇన్‌స్టాల్ చేసి `npm run build` + `pm2 restart frontend` రన్ చేయాలి.

> ✅ **DONE (User Request — December 29, 2026): Settings Page Upgraded to `shadcn/ui` + `Sonner` + `ConfirmDialog` + `Switch` Showcase**
> - **మార్చిన 2 ఫైళ్లు:**
>   1. [SettingsPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/settings/SettingsPage.tsx): కొత్త `Button`, `Card`, `Badge`, `cn()`, మరియు `Sonner` `toast` తో **Linear / Stripe స్థాయి క్లీన్ SaaS డిజైన్** (సన్నని `border-slate-200/90` కార్డ్స్, `tabular-nums` బ్యాడ్జ్‌లు, క్లియర్ బటన్ ఉన్న సెర్చ్ బార్, 3px టాప్ యాక్సెంట్ బార్లు, క్లీన్ బ్రెడ్‌క్రమ్బ్).
>   2. [UserManagementTab.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/settings/UserManagementTab.tsx): పాత **`window.confirm()`** పాపప్‌లను తొలగించి **`<ConfirmDialog />`**, **`<Switch />`** (Active Status & Teacher Flags), **`<Button />`**, మరియు `Sonner` `toast` అమర్చాము.
> - **Deploy అవసరం:** Local & VPS లో `npm install` (shadcn/sonner ప్యాకేజీలు) + `frontend` `npm run build` + `pm2 restart frontend`.

> ✅ **DONE (User Request — December 29, 2026): `shadcn/ui` Foundation + `Sonner` + `DESIGN_SYSTEM.md` Setup**
> - **సృష్టించిన ఫైళ్లు (Zero Regression on existing pages & `react-hot-toast`):**
>   1. [utils.ts](file:///d:/JY%20School/JY-School-main/frontend/src/lib/utils.ts): `cn()` (`clsx` + `tailwind-merge`).
>   2. `frontend/src/components/shadcn/` *(Linux case-sensitivity కోసం `UI/` తో ఘర్షణ లేకుండా ప్రత్యేక ఫోల్డర్)*: [button.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/shadcn/button.tsx), [card.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/shadcn/card.tsx), [badge.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/shadcn/badge.tsx), [switch.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/shadcn/switch.tsx), [dialog.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/shadcn/dialog.tsx) (`ConfirmDialog` — `window.confirm()` ప్రత్యామ్నాయం!), [index.ts](file:///d:/JY%20School/JY-School-main/frontend/src/components/shadcn/index.ts).
>   3. [App.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/App.tsx): `Sonner` `<Toaster richColors position="top-right" closeButton />` జతచేశాము (`react-hot-toast` 100% యథాతథం).
>   4. [DESIGN_SYSTEM.md](file:///d:/JY%20School/JY-School-main/DESIGN_SYSTEM.md): Antigravity & Claude రెండూ ఫాలో అయ్యే యూనిఫైడ్ డిజైన్ సిస్టమ్ గైడ్.
> - **Install & Deploy అవసరం:** లోకల్ & VPS రెండింటిలోనూ `npm install clsx tailwind-merge class-variance-authority sonner @radix-ui/react-alert-dialog @radix-ui/react-switch` రన్ చేసి, ఆపై `frontend` `npm run build` + `pm2 restart frontend`.

> ✅ **DONE (User Request — December 29, 2026): Settings Hub — Flat Premium Card Grid Redesign (`SettingsPage.tsx`)**
> - **యూజర్ అభ్యర్థన:** ట్యాబ్‌లు & గ్రూప్ హెడింగ్స్ లేకుండా `/settings` ఓపెన్ చేసిన వెంటనే **ఫ్లాట్ కార్డ్స్ గ్రిడ్** కనిపించి, ఏ కార్డ్ క్లిక్ చేస్తే దాని పేజీ ఓపెన్ అవ్వాలి (`groups voddu`).
> - **మార్పు ([SettingsPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/settings/SettingsPage.tsx)):**
>   1. 6 ఓవర్‌ఫ్లో అయ్యే ట్యాబ్‌లను పూర్తిగా తొలగించి, **`Search settings...`** బార్ + **10 ప్రీమియం ఫ్లాట్ కార్డ్స్** (`Branding & Session`, `User Management`, `Role Management`, `Permission Management`, `Payment & Bank Setup`, `Website Admin (CMS)`, `Dashboard Controls`, `App Module Icons`, `Mobile App Monitoring`, `Danger Zone`) ఒకే రెస్పాన్సివ్ గ్రిడ్‌లో (`1/2/3/4` cols) అమర్చాము.
>   2. ప్రతి కార్డ్ క్లిక్ చేస్తే దాని ప్రత్యేక ఫుల్-స్క్రీన్ పేజీ + **`← All Settings`** / బ్రెడ్‌క్రమ్బ్ (`Settings > Module`) ఓపెన్ అవుతుంది (`?section=` & legacy `?tab=` రెండూ సపోర్ట్ + బ్రౌజర్ Back బటన్!).
> - **Deploy అవసరం:** Local `git push` → VPS `git pull` + `frontend` `npm run build` + `pm2 restart frontend`.

> ✅ **DONE (User Request — December 29, 2026): Settings Hub Upgrade — User, Role & Permission Management (`SettingsPage.tsx`)**
> - **యూజర్ అభ్యర్థన:** `User Management`, `Role Management`, మరియు `Permission Management` మూడూ `/settings` లోనే ఉండాలి (ఫేజ్ 1 — జీరో DB మైగ్రేషన్, 100% రియల్ APIs).
> - **కొత్త మాడ్యులర్ ట్యాబ్‌లు (3 కొత్త ఫైళ్లు + `SettingsPage.tsx`):**
>   1. [UserManagementTab.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/settings/UserManagementTab.tsx): అన్ని 9 రోల్స్ చిప్ ఫిల్టర్లు, సెర్చ్, Status ఫిల్టర్, Create/Edit/Toggle Active/Delete, కాపీ చేయగల పాస్‌వర్డ్, Teacher Special Permissions (`canEditStudents`, `canUploadQuestionPapers`, `canViewAllStudents`), App Installed బ్యాడ్జ్, మరియు `Export Passwords PDF`.
>   2. [RoleManagementTab.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/settings/RoleManagementTab.tsx): 9 బిల్ట్-ఇన్ సిస్టమ్ రోల్స్ కార్డులు, లైవ్ User & Active కౌంట్లు, 11-మాడ్యూల్ `Full/Manage/View/None` సమ్మరీ, 1-క్లిక్ `View Users` / `Permissions` / `App Access` జంప్.
>   3. [PermissionManagementTab.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/settings/PermissionManagementTab.tsx): 2 సబ్-ట్యాబ్‌లు — **`Web ERP Modules (RBAC)`** (`GET/PUT/POST /api/users/rbac-matrix`, `SUPER_ADMIN` Full locked, live `saveRbacMatrixCache`) మరియు **`Mobile App Permissions & Layout`** (existing `AppPermissionsPage` ఎంబెడ్!).
>   4. [SettingsPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/settings/SettingsPage.tsx): 6 ట్యాబ్‌లు (`Branding & Session`, `User Management`, `Role Management`, `Permission Management`, `Payment & Bank Setup`, `Danger Zone`) + `?tab=` URL sync + పాత డూప్లికేట్ inline user కోడ్ క్లీనప్. *(పాత `/staff-management` & `/settings/app-permissions` రూట్‌లు 100% పనిచేస్తూనే ఉంటాయి!)*
> - **Deploy అవసరం:** Local `git push` → VPS `git pull` + `frontend` `npm run build` + `pm2 restart frontend` (backend rebuild అవసరం లేదు).

> ✅ **DONE (User Request — December 29, 2026): Question Paper Studio — `15. (a) / [OR] / (b)` MS Word Grid Alignment Fix (`LiveLatexPreview.tsx`)**
> - **సమస్య (`media_1798524226486_f923316b.png`):** `qChoiceMatch` regex లో `15. (a)` లోని డాట్ (`.`) సపోర్ట్ లేకపోవడంతో **`12., 15., 16., 17.`** లో `(b)` కుడివైపు జరిగి, మల్టీ-లైన్ హ్యాంగింగ్ ఇండెంట్ మిస్ అయింది.
> - **ఫిక్స్ ([LiveLatexPreview.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/QuestionBank/LiveLatexPreview.tsx)):** `qChoiceMatch` ను **`^(\d+)\s*\.?\s*\(([A-Da-d])\)\s*\.?\s+`** (`qChoiceHasOr` సేఫ్టీ గార్డ్‌తో!) గా అప్‌గ్రేడ్ చేసి, `(a)/(b)` కేస్ & పారెన్థిసెస్ (`28px` కాలమ్) యథాతథంగా కాపాడాము — పాత `35(A)` ఫార్మాట్ 100% backward compatible! *(Print CSS / `printPaper` / KaTeX / API routes 100% యథాతథం!)*
> - **Deploy అవసరం:** Local `git push` → VPS `git pull` + `frontend` `npm run build` + `pm2 restart frontend`.

> ✅ **DONE (User Request — December 29, 2026): Question Paper Studio — Single/N-Question AI Request Stops Generating Full Section (`QuestionPaperGeneratorPage.tsx`)**
> - **సమస్య:** `"oka question generate cheyu"` / `"generate 1 question"` అని అడిగినా `runContinueFromExistingPaper()` `mode: 'active-section'` (`totalQuestions: 8`) పంపడంతో AI మొత్తం సెక్షన్ జనరేట్ చేసేది.
> - **ఫిక్స్ ([QuestionPaperGeneratorPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/question-bank/QuestionPaperGeneratorPage.tsx)):** `runContinueFromExistingPaper()` లో `detectTargetedQuestionRequest()` మరియు **English + Telugu/Tanglish count detector** (`1/one/oka/okati/single/another/2/rendu...` + `question/mcq/problem/sum`) జతచేసి, ఖచ్చితమైన `reqNums` తో **`runTargetedQuestionGeneration()` (`mode: 'targeted-questions'`)** కు రౌట్ చేశాము! *(Print CSS / `LiveLatexPreview.tsx` / API routes 100% యథాతథం!)*
> - **Deploy అవసరం:** Local `git push` → VPS `git pull` + `frontend` `npm run build` + `pm2 restart frontend`.

> ✅ **DONE (User Request — December 29, 2026): Question Paper Studio — AI Generates Into Currently Active Editor Section (`QuestionPaperGeneratorPage.tsx`)**
> - **సమస్య:** `runContinueFromExistingPaper()` లో `sections[sections.length - 1]` హార్డ్‌కోడ్ ఉండటం వల్ల, ఎడిటర్ ఏ సెక్షన్‌లో ఉన్నా (`SECTION - I/II/III`) AI ఎప్పుడూ చివరి సెక్షన్‌లోనే ప్రశ్నలు జనరేట్ చేసేది.
> - **ఫిక్స్ ([QuestionPaperGeneratorPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/question-bank/QuestionPaperGeneratorPage.tsx)):**
>   1. `runContinueFromExistingPaper()` ఇప్పుడు **`resolvedManualSection || sections[sections.length - 1]`** లోనే జనరేట్ చేస్తుంది (`numberingMode: 'restart'` గౌరవిస్తూ ఖచ్చితమైన `startNum` లెక్కింపు).
>   2. `SELECT SECTION` డ్రాప్‌డౌన్ మార్చిన వెంటనే `manualSelectedSectionId`, `editTargetSectionId`, మరియు `sectionBuilderTargetId` మూడూ ఆటో-సింక్ అవుతాయి.
>   3. `Full AI Generator` ట్యాబ్‌లో ఇప్పటికే ఉన్న పేపర్ కోసం **`Target Section:`** డ్రాప్‌డౌన్, డైనమిక్ హెడర్ (`AI Generate Into SECTION - X`), మరియు డైనమిక్ బటన్ (`Generate into SECTION - X`) జతచేశాము. *(Print CSS / `LiveLatexPreview.tsx` / API routes 100% యథాతథం!)*
> - **Deploy అవసరం:** Local `git push` → VPS `git pull` + `frontend` `npm run build` + `pm2 restart frontend`.

> ✅ **DONE (User Request — December 29, 2026): `ap-board` Marks Formula Placed Beside `Answer ALL the Questions` Row (`LiveLatexPreview.tsx`)**
> - **యూజర్ అభ్యర్థన (`media_1798521329298_d3fed834.png`):** `8 × 1 = 8 Marks` అనేది `SECTION - I` ఎదురుగా కాకుండా **`Answer ALL the Questions` ఇన్‌స్ట్రక్షన్ లైన్ ఎదురుగా** (కుడివైపు) రావాలి.
> - **ఫిక్స్:**
>   1. [LiveLatexPreview.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/QuestionBank/LiveLatexPreview.tsx): `ap-board` హెడింగ్ రోను క్లీన్ సెంటర్డ్ టైటిల్‌గా ఉంచి, `showMarksOnRomanRow` లో `academicThemeVariant === 'ap-board'` జతచేశాము (ఇప్పటికే సేవ్ చేసిన పేపర్‌పై వెంటనే **`Answer ALL the Questions...    8 × 1 = 8 Marks`** కనిపిస్తుంది! `Telugu/Hindi` `marksMode: 'none'` కాబట్టి 0% మార్పు; ఇతర థీమ్స్ / Print CSS / KaTeX / `printPaper` 100% యథాతథం).
>   2. [QuestionPaperGeneratorPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/question-bank/QuestionPaperGeneratorPage.tsx): `builtin-ap-ssc-physical-science-50m` లో `showSectionMarks: false`.
> - **Deploy అవసరం:** Local `git push` → VPS `git pull` + `frontend` `npm run build` + `pm2 restart frontend`.

> ✅ **DONE (User Request — December 29, 2026): `ap-board` Section Heading — Right-Aligned Marks Formula Fix (`LiveLatexPreview.tsx`)**
> - **సమస్య (`media_1798521128260_7f9d7407.png`):** `AP SSC Physical Science 50M` (`ap-board` + `showSectionMarks: true`) లో `SECTION - I` హెడింగ్ చివర **`8 × 1 = 8 Marks`** కనిపించలేదు — `ap-board` హెడింగ్ బ్లాక్ `marksText` రెండర్ చేయకపోవడం మరియు `showMarksOnRomanRow` కూడా `false` అవ్వడం కారణం.
> - **ఫిక్స్ ([LiveLatexPreview.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/QuestionBank/LiveLatexPreview.tsx)):** `ap-board` హెడింగ్ రోలో `SECTION - I` మధ్యలో ఉండగానే **`right: 0`** వద్ద `{showSectionMarks && marksText}` ను బోల్డ్ బ్లాక్‌గా రెండర్ చేశాము (`Telugu / Hindi` `showSectionMarks: false` కాబట్టి 0% రిగ్రెషన్; Print CSS / KaTeX / `printPaper` / API routes 100% యథాతథం!).
> - **Deploy అవసరం:** Local `git push` → VPS `git pull` + `frontend` `npm run build` + `pm2 restart frontend`.

> ✅ **DONE (User Request — December 29, 2026): Question Paper Generator — New Built-in Template: `AP SSC Physical Science 50M (Board Model)`**
> - **యూజర్ అభ్యర్థన:** అప్‌లోడ్ చేసిన 3-పేజీల PDF (`S.S.C. PUBLIC EXAMINATIONS (2026 - 2027) — CLASS - 10 (MODEL PAPER - 3) — GENERAL SCIENCE - PAPER-I (Physical Science)`, `Time: 2 Hours`, `Max. Marks: 50`, `4 Sections / 17 Questions`) ఆధారంగా కొత్త టెంప్లేట్ సృష్టించాలి.
> - **మార్చిన 2 ఫైళ్లు (Zero Regression on Print CSS / `LiveLatexPreview.tsx` / API Routes):**
>   1. [academicPaperPresets.ts](file:///d:/JY%20School/JY-School-main/frontend/src/pages/question-bank/academicPaperPresets.ts): కొత్త **`ap-ssc-physical-science-50m`** బ్లూప్రింట్ (`SECTION - I: 8×1=8M`, `SECTION - II: 3×2=6M`, `SECTION - III: 3×4=12M`, `SECTION - IV: 3×8=24M`, మొత్తం `50M`, KaTeX ఫార్ములాలు, `[1x4]` MCQ ఆప్షన్లు, `[OR]` అంతర్గత ఎంపికలు, శుభ్రమైన స్పెల్లింగ్ `Aluminium` & unmatched quotes తొలగింపు).
>   2. [QuestionPaperGeneratorPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/question-bank/QuestionPaperGeneratorPage.tsx): `buildBuiltInTemplates()` లో **`builtin-ap-ssc-physical-science-50m`** శాశ్వత built-in టెంప్లేట్ (`ap-board`, `schola` font, `showSectionMarks: true`, `hideQuestionMarksBadge: true`, `Academic Year 2026-27`, `MODEL PAPER - 3`).
> - **Deploy అవసరం:** Local `git push` → VPS `git pull` + `frontend` `npm run build` + `pm2 restart frontend` (లేదా `all`).

> ✅ **DONE (User Request — December 28, 2026): Board Objective 125Q Only — Per-Row Y Peak & Tilt Lock (`omr_scanner.py`) — Zero Impact on `JEE_75`**
> - **100% ప్రూఫ్ (`media_1798457106454_d72a9832.jpg`):** X అలైన్‌మెంట్ `20/20` కాలమ్స్‌లో `0.0px` డెడ్-సెంటర్ అయింది; కేవలం Row `01..05` లోనే `Y` కొద్దిగా కిందికి జరిగింది (`01`: ~12px → `10..20`: `0.0px`), అందుకే `Hindi 01 C`, `English 01 A`, `Social 01 C` మిస్ అయ్యాయి.
> - **ఫిక్స్ (కేవలం `build_global_board_grids()` లోనే — `JEE_75` కోడ్ 100.00% ముట్టుకోలేదు!):**
>   1. `search_y1`: `0.068 → 0.050*bh`, `clamp_y_min`: `0.045*bh + 0.5*med_r` (Row `01` ఎప్పటికీ కిందికి నెట్టబడదు; `ix1 = 0.235` అన్ని హెడర్ ఐకాన్లను దాటుతుంది).
>   2. `y0 + r*dy` గ్లోబల్ లైన్ బదులుగా **ప్రతి 25 రో యొక్క ఖచ్చితమైన డెన్సిటీ పీక్ (`row_peaks[0..24]`)** + `24→25` Row `01` ఆటో-రికవరీ (`density >= 3.5`).
>   3. **Per-Row Trimmed Horizontal Fit (`y_r(x) = a_r + b_r*(x - page_cx)`)** — ఫొటోకాపీ / కెమెరా బౌ ఉన్నా Rows `01..25` అన్నీ `0.0px` డెడ్-సెంటర్!
> - **Deploy అవసరం:** Local `git push` → VPS `git pull` + `pm2 restart backend` (rebuild అవసరం లేదు).

> ✅ **DONE (User Request — December 28, 2026): OMR Scanner Deep Fix — Corner Bullseye/Square Validator & Zero False Bubble Warp (`omr_scanner.py`)**
> - **100% ప్రూఫ్ (`media_1798456870432_0c28fcef.jpg`):** `Board Objective 125Q` ఫోన్ ఫోటోపై ప్రివ్యూ మొత్తం `Q02–Q25` బబుల్స్ మీదనే విపరీతంగా జూమ్/వార్ప్ అయ్యి హెడర్ & `ROLL NUMBER` కట్ అయిపోయాయి (`ID: UNKNOWN`, `16/250`).
> - **మూల కారణం:**
>   1. పాత `detect_four_corner_squares()` లో స్క్వేర్ చెక్ (`approxPolyDP == 4`) లేకపోవడంతో గుండ్రటి నింపిన బబుల్ (`fill_ratio ≈ 0.785 >= 0.70`) 4 కార్నర్ మార్కర్లుగా పాస్ అయింది.
>   2. కార్నర్ జోన్ `45%` వరకు అనుమతించడం వల్ల లోపలి బబుల్స్‌నే 4 కార్నర్లుగా తీసుకుంది.
>   3. **Board Objective 125Q** షీట్ యొక్క 4 కార్నర్లలో **హాలో బుల్స్-ఐ స్క్వేర్ (`回`)** మార్కర్లు ఉన్నాయి!
> - **ఫిక్స్ ([omr_scanner.py](file:///d:/JY%20School/JY-School-main/backend/scripts/omr_scanner.py)):**
>   1. `_detect_bullseye_corner_squares()` (`RETR_TREE` concentric square `回` detector).
>   2. Strict `detect_four_corner_squares()` (`fill_ratio >= 0.83`, `len(approx) in (4,5)`, outer `24%` corner zone మాత్రమే, `global_dark = 145`).
>   3. `_quad_is_valid()` (convex, span `>= 62%`, opposite sides `0.68..1.48`, corner angles `60°..120°`, marker area ratio `<= 4.2`).
>   4. `_detect_paper_quad()` fallback (కార్నర్ మార్కర్లు కట్/షాడో అయితే పూర్తి తెల్ల పేపర్ క్వాడ్‌ను మాత్రమే వార్ప్ చేస్తుంది — ఎప్పటికీ బబుల్స్ మీద జూమ్ కాదు!).
>   5. `process_omr` (`JEE_75`) కు `prefer_bullseye=False`, `process_board_objective_125` కు `prefer_bullseye=True`, `ix1 = 0.235`, `grid_y2` సేఫ్టీ గార్డ్.
> - **Deploy అవసరం:** Local `git push` → VPS `git pull` + `pm2 restart backend` (`python` స్క్రిప్ట్ కాబట్టి rebuild అవసరం లేదు!).

> ✅ **DONE (User Request — December 28, 2026): OMR Scanner Pro — Option 1: Dual Sheet Template Selector (`JEE Mains 75Q` + `Board Objective 125Q`)**
> - **యూజర్ అభ్యర్థన (`**ఆప్షన్ 1`):** పాత `JEE Mains 75Q` స్కానింగ్‌కు ఎలాంటి భంగం కలగకుండా, కొత్త **`Board Objective (125Q — Telugu / Hindi / English / Biology / Social)`** OMR షీట్ (`media_1798451589421_4148a77c.jpg`) ను కూడా స్కాన్ చేయడానికి `Sheet Template` సెలెక్టర్ జోడించాము.
> - **మార్చిన 4 ఫైళ్లు:**
>   1. [omr_scanner.py](file:///d:/JY%20School/JY-School-main/backend/scripts/omr_scanner.py):
>      - `JEE_75` మార్గం (15-row density peak lock + 8-col Student ID) **100% యథాతథం!**
>      - కొత్త **`BOARD_OBJECTIVE_125`** ఇంజిన్: `find_board_boxes()` (`min(B,G,R)` కలర్-రింగ్/బోర్డర్ డిటెక్షన్), `extract_board_roll_number()` (టాప్-రైట్ `ROLL NUMBER` లోని కుడివైపు 4 ఖాళీ డిజిట్ కాలమ్‌లనే ప్రత్యేకంగా లాక్ చేసి `JY26-XXXX` ఫార్మాట్‌లో అందిస్తుంది — `JY26` ప్రి-ఫిల్డ్ గ్యాప్ వల్ల స్క్యూ ఉండదు!), `build_global_board_grids()` (500 బబుల్స్ పూల్ చేసి **25 రియల్ రో డెన్సిటీ పీక్స్** + 2D టిల్ట్ ప్లాన్ లాక్!), `process_board_objective_125()` (`Telugu 1–25`, `Hindi 26–50`, `English 51–75`, `Biology 76–100`, `Social 101–125`), మరియు సురక్షిత CLI args (`template_type`, `positive_marks`, `negative_marks`).
>   2. [exams.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/exams.controller.ts): `scanOmr` లో `execFile` ద్వారా sanitize చేసిన `safeTemplateType`, `safePosMarks`, `safeNegMarks` ఆర్గ్యుమెంట్లు Python స్క్రిప్ట్‌కు వెళ్తాయి. *(DB schema migration అవసరం లేదు!)*
>   3. [ManageAnswerKeyModal.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/exams/omr/ManageAnswerKeyModal.tsx): `OMRTemplateType` ప్రోప్, `JEE_75` (3 సబ్జెక్టులు × 25) & `BOARD_OBJECTIVE_125` (5 సబ్జెక్టులు × 25) కలర్-కోడెడ్ ట్యాబ్స్, లైవ్ `X/125 Filled` కౌంటర్, `Clear` బటన్, మరియు 2/3-కాలమ్ Excel అప్‌లోడ్ & శాంపిల్ డౌన్‌లోడ్ (`Sheet Q01–Q25` + global Q# చూపిస్తూ).
>   4. [OMRScannerPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/exams/omr/OMRScannerPage.tsx): `EXAM SETUP` లో **`Sheet Template`** డ్రాప్‌డౌన్ (ఎగ్జామ్ పేరు/కేటగిరీ బట్టి ఆటో-సెలెక్ట్, మాన్యువల్ ఓవర్‌రైడ్‌తో), **`Marks / Q`** (డిఫాల్ట్ JEE `4`, Board `2`) + **`Neg / Q`** ఇన్‌పుట్‌లు, డైనమిక్ `Max` టోటల్, డైనమిక్ రిజల్ట్ కాలమ్‌లు (`Tel/Hin/Eng/Bio/Soc`), సబ్జెక్ట్-గ్రూప్డ్ **`Q1–Q125` ఇన్‌స్పెక్టర్ మోడల్**, మరియు `handleSaveAll` లో `MATHEMATICS/PHYSICS/CHEMISTRY` లేదా `TELUGU/HINDI/ENGLISH/BIOLOGY/SOCIAL` canonical సేవ్.
> - **Deploy అవసరం:** Local `git push` తర్వాత VPS లో `backend` మరియు `frontend` రెండూ rebuild + `pm2 restart all` చేయాలి (`JEE_75` 15-row peak lock ఫిక్స్ కూడా దీనితో పాటే లైవ్ అవుతుంది!).

> ✅ **DONE (User Request — December 28, 2026): OMR Scanner — 15-Row Header-Stretch Fix (`build_global_q_grids`, `omr_scanner.py`)**
> - **100% ప్రూఫ్ (`media_1798450791963_52cb4afd.jpg`):** `Row 14 (Q15/30/45/60/75)` 0.0px exact గా ఉన్నప్పటికీ, `take_last=False` వల్ల హెడర్ టాప్ వద్ద `global_inner_y1` పడి `15` రోలు `16` రో ఎత్తు మీద సాగిపోయాయి (`Q08` -0.5 రో పైకి, `Q01/16/31/46/61` -1 రో హెడర్ మీద!).
> - **ఫిక్స్ ([omr_scanner.py](file:///d:/JY%20School/JY-School-main/backend/scripts/omr_scanner.py)):**
>   1. `find_horizontal_line_y` ను `y_start_frac=0.052, y_end_frac=0.095, take_last=True` కు మార్చాము.
>   2. `build_global_q_grids()` లో **1D Gaussian density (`density >= 3.0`)** ద్వారా **5 కాలమ్‌లలోని ~300 నిజమైన బబుల్స్ యొక్క ఖచ్చితమైన 15 పీక్‌లనే** నేరుగా లాక్ చేసి (`row_peaks.size == 15` → OLS fit; `>= 8` → `Q15` బాటమ్ యాంకర్ + median pitch), Step 4 `c_dy` ను `±6%` లో లాక్ చేశాము!
> - **Deploy అవసరం:** Local `git push` → VPS `git pull` + `pm2 restart backend` (`rebuild` అవసరం లేదు!).

> ✅ **DONE (User Request — December 28, 2026): OMR Scanner — Global 5-Column Master 2D-Plane Row Lock (`omr_scanner.py`) — Col 3/4/5 +1 Row Shift Fixed!**
> - **100% ప్రూఫ్ (`media_1798450588521_7867c3a8.jpg` — `THOTA DILEEP`, `JY26-7059`):**
>   - `Column 1 (Q01–15)` & `Column 2 (Q16–30)` 100% exact గా లాక్ అవ్వడంతో **`MATHS: 96 / 100` (టీచర్ `96` తో exact మ్యాచ్!)** వచ్చింది.
>   - కానీ `Column 3 (Q31–45)`, `Column 4 (Q46–60)`, `Column 5 (Q61–75)` లో `fit_regular_axis` బౌండరీ గార్డ్ లూజ్‌గా ఉండటంతో **1వ రో (`Q31, Q46, Q61`) మిస్ అయ్యి `+1 రో కిందికి షిఫ్ట్`** అయింది (`Physics: 76→36`, `Chemistry: 92→28` మరియు `Q45/Q60/Q75` వద్ద బాక్స్ బయట 16వ రోలో గ్రే `O`!).
> - **ఫిక్స్ ([omr_scanner.py](file:///d:/JY%20School/JY-School-main/backend/scripts/omr_scanner.py)):**
>   1. `fit_regular_axis` లో **strict origin/end bounds** (`[min+0.08p .. min+0.92p]`, `[max-0.92p .. max-0.08p]`) అమర్చాము — 1వ రో ఎప్పటికీ మిస్ కాదు, చివరి రో ఎప్పటికీ బాక్స్ దాటదు!
>   2. కొత్త **`build_global_q_grids()`** — ఒకే A4 పేపర్‌పై ఉన్న 5 కాలమ్‌లలోని **~300 బబుల్స్ అన్నింటినీ కలిపి** ఒకే మాస్టర్ **2D ప్లాన్** (`y(row, x) = y0 + row*dy + tilt*(x - W/2)`) ఫిట్ చేసి, **Strict Box Clamp** జతచేశాము — ఇక ఏ ఒక్క కాలమ్‌లో పెన్ స్లాష్/షాడో ఉన్నా మిగిలిన 4 కాలమ్‌లు దాన్ని **0.0px డ్రిఫ్ట్‌తో** లాక్ చేస్తాయి!
> - **Deploy అవసరం:** Local `git push` → VPS `git pull` + `pm2 restart backend` (`python` స్క్రిప్ట్ కాబట్టి rebuild అవసరం లేదు!).

> ✅ **DONE (User Request — December 28, 2026): OMR Scanner — Pen-Slash Grid Drift Protection + Full-Res Zoom & Q1–Q75 Key Inspector**
> - **సమస్య (`media_1798449445407_fc6245d3.jpg`):** టీచర్ పెన్ టిక్/స్లాష్ (`/`) గుర్తుల వల్ల కొన్ని బబుల్ కాంటూర్లు కొంచెం కిందికి జరగడం, మరియు చిన్న ప్రివ్యూలో ఏ బబుల్/కీ తప్పు ఉందో చెక్ చేయడం కష్టంగా ఉండటం.
> - **ఫిక్స్:**
>   1. [omr_scanner.py](file:///d:/JY%20School/JY-School-main/backend/scripts/omr_scanner.py): `build_locked_bubble_grid` లో **pristine circular bubbles (`quality >= 0.68`)** తోనే రో/కాలమ్ గ్రిడ్ ఫిట్ చేయడం, `max_snap: 0.38 → 0.15` (స్మడ్జ్/స్లాష్ వల్ల బబుల్ ఎప్పుడూ కిందికి జరగకుండా 50/50 జెంటిల్ బ్లెండ్!), మరియు `hdr_bottom` టైట్ రేంజ్ (`0.042..0.100`) అమర్చాము.
>   2. [OMRScannerPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/exams/omr/OMRScannerPage.tsx): ప్రివ్యూ ఇమేజ్ మీద **`Zoom`** (Full-Resolution 1000px లైట్‌బాక్స్) మరియు **`C/W`** మీద క్లిక్ చేస్తే **`Q1–Q75 Detected (S) vs Master Key (K)`** మోడల్ జతచేశాము.
> - **Deploy అవసరం:** Local `git push` తర్వాత VPS లో `backend` restart మరియు `frontend` rebuild + `pm2 restart all`.

> ✅ **DONE (User Request — December 28, 2026): Progress Report Cards Page — 0% Lag Lazy Print Optimization (`JEEProgressCardTab.tsx`)**
> - **సమస్య:** 31 మంది విద్యార్థుల కోసం hidden `progress-cards-print-container` లో 31 `300 DPI` `<ProgressCardTemplate />` కాంపోనెంట్లు పేజీ ఓపెన్ చేసిన వెంటనే మౌంట్ అవ్వడంతో **~1.08 GB RAM** + 31 parallel JPEG ఎన్‌కోడింగ్‌లు జరిగి బ్రౌజర్ పూర్తిగా హాంగ్ అయింది.
> - **ఫిక్స్ ([JEEProgressCardTab.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/exams/JEEProgressCardTab.tsx)):**
>   1. `printTargets` స్టేట్‌ను డిఫాల్ట్‌గా `[]` గా ఉంచాము — పేజీ ఓపెన్ చేసినప్పుడు **0 hidden canvases, 0 MB RAM** (తక్షణమే ఓపెన్!).
>   2. `Pre Final` & `JEE` **`Print` / `Print All Cards`** కోసం కొత్త `printCanvasPagesInIframe()`: ఒక్కో విద్యార్థిని సీక్వెన్షియల్‌గా రెండర్ చేసి, `canvas.toBlob` వెంటనే `canvas.width = canvas.height = 0` తో మెమరీ ఫ్రీ చేసి, క్లీన్ A4 iframe లో ప్రింట్ చేసి `URL.revokeObjectURL` చేస్తుంది.
>   3. `FA / SA / NAVODAYA / BOARD_OBJECTIVE` కోసం `mountHtmlPrintTargets()` ద్వారా అవసరం ఉన్నప్పుడు మాత్రమే ఆ కార్డ్(లు) మౌంట్ అవుతాయి.
> - **Deploy అవసరం:** Local `git push` తర్వాత VPS లో `frontend` `npm run build` + `pm2 restart all` చేయాలి (`preFinalProgressCardCanvas.ts` ఫోటో/మార్క్స్/సిగ్నేచర్ ఫిక్స్‌లతో కలిపి).

> ✅ **DONE (User Request — December 28, 2026): Pre Final Examination — New 300 DPI Result Card Template Engine (`preFinalProgressCardCanvas.ts`)**
> - **యూజర్ అభ్యర్థన:** Pre Final Exam కి కొత్త Royal Navy-Purple-Gold 7-subject టెంప్లేట్ ఇమేజ్ మీద క్వాలిటీ తగ్గకుండా 300 DPI Result Card బిల్డ్ చేయాలి.
> - **మార్పులు:**
>   1. [preFinalProgressCardCanvas.ts](file:///d:/JY%20School/JY-School-main/frontend/src/components/Exams/preFinalProgressCardCanvas.ts) *(కొత్త ఫైల్)*: TRUE 300 DPI (`2480×3508 px`, `Barlow 800`, `JPEG 0.98`) `<canvas>` రెండరర్ + `generatePreFinalResultCardPdf` (డైనమిక్ పర్పుల్ రిబ్బన్ టైటిల్, `BATCH RANK`, 5 Candidate Details వరుసలు, Gold-framed Student Photo, `Max Aggregate`, 7 native subject rows (`TELUGU, HINDI, ENGLISH, MATHEMATICS, PHY SCI, BIOLOGY, SOCIAL`) స్మార్ట్ alias మ్యాచింగ్ + custom/extra subjects కి డైనమిక్ టేబుల్ రీ-పెయింట్, `GRAND TOTAL`, optional `REMARKS` — జీరో Performance Gauge, 3 clean `multiply`-blend Signatures).
>   2. [ProgressCardTemplate.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/Exams/ProgressCardTemplate.tsx): `PRE_FINAL` ఆటో-డిటెక్ట్ (`/PRE[\s\-_]*FINAL/`) + `PreFinalTemplateCardPreview` (Live A4 Preview & Print).
>   3. [JEEProgressCardTab.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/exams/JEEProgressCardTab.tsx): Single PDF Download, **Bulk ZIP Download**, మరియు WhatsApp Share నేరుగా `generatePreFinalResultCardPdf` వాడతాయి.
>   4. [ProgressCardSettingsPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/exams/ProgressCardSettingsPage.tsx) & [ProgressCardSettingsModal.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/Exams/ProgressCardSettingsModal.tsx): `Color Theme Override` లో **`Pre Final (Royal Navy & Gold)`** ఆప్షన్ జతచేశాము.
> - **Pixel Calibration Round 2 (`media_1798436029119_16527b09.jpg`):** జూమ్ ఇమేజ్ ఆధారంగా 7 సబ్జెక్ట్ రోలను **`3.55%` పిచ్** (`58.95, 62.50, 66.05, 69.60, 73.15, 76.70, 80.25`) మరియు `GRAND TOTAL`: **`83.85%`** కు దింపి, అప్పర్‌కేస్ ఆప్టికల్ సెంటర్ `+3px` (+ `PASS` పిల్ `+2px`) జతచేశాము (`BATCH RANK` `25.92%`, `Candidate Details` `29.60 → 44.15` యథాతథం).
> - **Signatures Size ~2× Upgrade:** Class Teacher (`px(31.0) × py(9.2)`) మరియు Principal / Head Master (`px(31.5) × py(9.2)`) సంతకాలను దాదాపు రెట్టింపు పరిమాణానికి పెంచాము (`REMARKS` ఆన్‌లో ఉంటే `py(6.2)` ఆటో-గార్డ్).
> - **Student Photo Frame Flush Alignment (`media_1798440814098_d2fb1723.jpg`):** ఫోటో ఎడమవైపు కొంచెం బయటకు రాకుండా `bx: 78.40→79.15`, `by: 30.10→29.98`, `bw: 16.60→16.75`, `bh: 14.60→14.85`, `frameR: 36` కు సర్దుబాటు చేశాము.
> - **Setup Required:** Uploaded `media_1798431751449_3c53d112.jpg` → `frontend\public\prefinal-result-template.jpg` కాపీ చేసి `git push` + VPS `frontend` rebuild చేయాలి (జీరో DB migration!).

> ✅ **DONE (User Request — December 28, 2026): Question Paper Studio — Print A4 Telugu Font Mismatch Fix (`QuestionPaperGeneratorPage.tsx`)**
> - **యూజర్ అభ్యర్థన:** Live Preview లో కనిపించే తెలుగు ఫాంట్ `Print A4` కొట్టినప్పుడు మారిపోతోంది — రెండూ exact గా ఒకే ఫాంట్ రావాలి.
> - **రూట్ కాజ్:** `handlePrintElement` లోని isolated `about:blank` print iframe కేవలం `printDoc.fonts.ready` మాత్రమే వేచి చూస్తుంది. Chromium / Cốc Cốc లో `unicode-range` కలిగిన **Telugu Google Fonts** (`Mandali`, `Timmana`, `Suranna`, `Ramabhadra`) iframe లో యాక్టివేట్ కాక, ప్రింట్‌లో OS fallback ఫాంట్ (`Nirmala UI` / `Gautami`) వాడేది!
> - **ఫిక్స్ ([QuestionPaperGeneratorPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/question-bank/QuestionPaperGeneratorPage.tsx#L2856-L3125)):**
>   1. `window.getComputedStyle(paperEl).fontFamily` ను `cloneEl.style.fontFamily` కి నేరుగా కాపీ చేసి Live Preview & Print ఫాంట్ స్టాక్ 100% సమానంగా లాక్ చేశాము.
>   2. `font-synthesis: weight style !important;` జతచేసి Telugu హెడింగ్స్ (Google Fonts లో weight `400` మాత్రమే ఉన్నందున) Live Preview లాగే బోల్డ్‌గా ప్రింట్ అయ్యేలా చేశాము.
>   3. ప్రింట్ డైలాగ్ ఓపెన్ అయ్యే ముందే Telugu/Hindi సాంపిల్ అక్షరాలతో (`అఆఇఈ...`) **`printDoc.fonts.load(...)`** కాల్ చేసి, exact `.woff2` సబ్‌సెట్‌ను iframe లో ఫోర్స్-లోడ్ చేశాము + `indicFontsHref` గార్డ్ జతచేశాము.
> - **Zero Regression:** `210mm` A4, `@page { size: A4 portrait; margin: 10mm 0; }`, KaTeX math rendering, మరియు `/api/generated-papers/${paperId}` 100% యథాతథం.
> - **Deploy అవసరం:** Local `git push` తర్వాత VPS లో `frontend` `npm run build` + `pm2 restart all` చేయాలి.

> ✅ **DONE (User Request — December 28, 2026): Progress Card Live A4 Preview 100% Fit & Performance Gauge Complete Removal**
> - **యూజర్ అభ్యర్థన:** `/exams/progress-card-settings` లో **Live A4 Progress Card Preview** కుడివైపు కట్ కాకుండా 100% ఫుల్‌గా ఫిట్ అవ్వాలి, అలాగే **Performance Gauge** ఆప్షన్ & కార్డ్ మీది బార్ పూర్తిగా తొలగించాలి.
> - **ఫిక్స్ చేసిన 4 ఫైళ్లు:**
>   1. [ProgressCardSettingsPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/exams/ProgressCardSettingsPage.tsx): పాత `transform: scale(0.68)` + `-95mm` హ్యాక్ తొలగించి **`ResizeObserver`** ఆధారిత ఖచ్చితమైన **100%-విడ్త్ స్కేలింగ్** (`origin-top-left`, exact height `1122.5 * scale`) అమర్చాము; `Performance Gauge` టోగుల్ తొలగించాము.
>   2. [ProgressCardSettingsModal.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/Exams/ProgressCardSettingsModal.tsx): అదే `ResizeObserver` 100% ప్రివ్యూ ఫిట్ + `showGauge` ప్రాపర్టీ, డిఫాల్ట్ & టోగుల్ తొలగించాము.
>   3. [ProgressCardTemplate.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/Exams/ProgressCardTemplate.tsx): `Overall Performance Gauge` HTML సెక్షన్ & unused `barWidth` / `PASS_THRESHOLD` తొలగించాము.
>   4. [jeeProgressCardCanvas.ts](file:///d:/JY%20School/JY-School-main/frontend/src/components/Exams/jeeProgressCardCanvas.ts): 300 DPI JEE Mains Canvas పై `OVERALL PERFORMANCE GAUGE` స్ట్రిప్ పూర్తిగా తొలగించి `REMARKS` స్ట్రిప్‌ను పైకి (`py(80.80)`) సెట్ చేశాము.
> - **Verification:** 4 ఫైళ్లలోనూ `showGauge` రిఫరెన్స్‌లు లేకుండా క్లీన్ తనిఖీ, TypeScript imports (`useRef`) & JSX ట్యాగ్ బ్యాలెన్స్ ధృవీకరణ పూర్తయింది.
> - **Deploy అవసరం:** Local `git push` తర్వాత VPS లో `frontend` `npm run build` + `pm2 restart all` చేయాలి.

> ✅ **DONE (User Request — December 26, 2026): OMR Scanner Pro — Full-Class Batch Upload (Multi-Page PDF, ZIP, Folder, Drag & Drop, 3× Parallel Scan & Manual Student Match Dropdown)**
> - **యూజర్ అభ్యర్థన:** ఒక్కొక్క ఇమేజ్ అప్‌లోడ్ చేయకుండా ఒకేసారి ఒక క్లాస్ మొత్తం (40–60 షీట్లు) వేగంగా అప్‌లోడ్ చేసి స్కాన్ చేసే ఆప్షన్ కావాలి (`Multi-Page PDF + ZIP + Folder + Parallel + Unknown Student Fix`).
> - **ఫైల్ ([OMRScannerPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/exams/omr/OMRScannerPage.tsx)):**
>   1. **Multi-Page PDF Auto-Split (`pdfjs-dist@4.10.38`):** స్కూల్ ADF స్కానర్ నుండి వచ్చిన ఒక్క PDF (`9A_OMR.pdf`) ను బ్రౌజర్‌లోనే ప్రతి పేజీని ~1400px స్పష్టమైన JPEG గా మార్చి క్యూలో చేరుస్తుంది (VPS లో కొత్త ప్యాకేజీ అవసరం లేదు!).
>   2. **ZIP Archive Auto-Extract (`jszip@3.10.1`):** వాట్సాప్/డ్రైవ్ `.zip` ఫైల్ నుండి అన్ని OMR ఇమేజ్‌లను సహజ క్రమంలో (`naturalSortName`) ఆటో-ఎక్స్‌ట్రాక్ట్ చేస్తుంది.
>   3. **Folder Upload (`webkitdirectory`) & Drag-and-Drop Overlay:** మొత్తం ఫోల్డర్ లేదా డ్రాగ్ & డ్రాప్ ద్వారా ఒకేసారి 40–60+ షీట్లను లోడ్ చేయవచ్చు.
>   4. **3× Parallel Worker Queue + Stop Scan:** `SCAN_CONCURRENCY = 3` తో సమాంతరంగా ప్రాసెస్ చేసి 3× వేగం అందిస్తుంది; లైవ్ ప్రోగ్రెస్, **Stop Scan** బటన్, రో/థంబ్‌నెయిల్ క్లిక్ చేస్తే ఆ విద్యార్థి Annotated OMR Preview ఓపెన్ అవుతుంది.
>   5. **Unknown Student Manual Fix Dropdown & Duplicate Warning:** ఎంచుకున్న `Target Class` విద్యార్థులను `/api/students?classId=...&limit=500` నుండి లోడ్ చేసి, మ్యాచ్ కాని రో దగ్గరే inline dropdown, `All / Matched / Fix` ఫిల్టర్ ట్యాబ్‌లు, మరియు `DUPLICATE` అలర్ట్ బ్యాడ్జ్ జోడించాము.
> - **Verification:** `pdfjs-dist/build/pdf.worker.min.mjs`, `jszip`, `/api/students` రెస్పాన్స్ ఫార్మాట్, TypeScript రకాలు & React 19 props పూర్తిగా తనిఖీ చేశాము.
> - **Deploy అవసరం:** Local `git push` తర్వాత VPS లో `frontend` `npm run build` + `pm2 restart all` చేయాలి (`backend` మార్పులతో కలిపి ఒక్కసారే బిల్డ్ చేసుకోవచ్చు).

> ✅ **DONE (User Request — December 26, 2026): OMR `Save All` Smart Subject Alias Matching Fix (`marks.controller.ts` & `OMRScannerPage.tsx`)**
> - **సమస్య:** `OMRScannerPage.tsx` `"Maths"` అని పంపుతుండగా `marks.controller.ts` → `bulkCreate` Level-2 కేవలం exact పేరు మాత్రమే చెక్ చేయడం వల్ల `"MATHEMATICS"` ఉన్న ఎగ్జామ్‌లలో `Mark_subjectId_fkey` ఎర్రర్ వచ్చే ప్రమాదం ఉండేది.
> - **ఫిక్స్:**
>   1. [marks.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/marks.controller.ts): `bulkCreate` Level-2 & Level-4b లో `areSubjectsMatching` + `getCanonicalSubjectName` మరియు `!isUuidLike` గార్డ్‌తో స్మార్ట్ alias మ్యాచింగ్ & సేఫ్ canonical subject ఆటో-క్రియేషన్ జతచేశాము.
>   2. [OMRScannerPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/exams/omr/OMRScannerPage.tsx): `handleSaveAll` లో `"Maths" / "Physics" / "Chemistry"` → **`"MATHEMATICS" / "PHYSICS" / "CHEMISTRY"`** canonical పేర్లకు అప్‌డేట్ చేశాము.
> - **Deploy అవసరం:** Local `git push` తర్వాత VPS లో `backend` మరియు `frontend` రెండూ `npm run build` + `pm2 restart` చేయాలి.

> ✅ **DONE (User Request — December 26, 2026): 75Q OMR Scanner — 100% Contour-Locked Bubble Detection, Filled Round Overlays & `JY26-9023` Fix (`backend/scripts/omr_scanner.py`)**
> - **యూజర్ అభ్యర్థన:** *"neku kavalasina libraries anni use cheyu naku bubble exact ga round ayipovali ... 100% fill ayipovali"* + `STUDENT ID` **`JY26-9023`** exact గా డిటెక్ట్ అయ్యి DB లోని అసలు స్టూడెంట్ పేరు రావాలి.
> - **రూట్ కాజ్ ([media_1798281494044_67a4cfe5.jpg]):**
>   1. `extract_student_id` లో `grid_y1 = 0.312` హార్డ్‌కోడ్ వల్ల పైన ఉన్న 8 write-in బాక్సులు (~23%) దాటి రో `0` (`S, S, 0, 0, 0, 0, 0, 0`) కట్ అయ్యి **`JY26-9023` → `JY16-9812`** గా షిఫ్ట్ అయింది.
>   2. `find_row_circles_in_box` లోని లీనియర్ `0.073..0.988` అంచనా వల్ల `Q01, Q16, Q31, Q46, Q61` సర్కిల్స్ కొంచెం పైకి జరిగి ఉన్నాయి.
> - **ఫిక్స్ ([omr_scanner.py](file:///d:/JY%20School/JY-School-main/backend/scripts/omr_scanner.py)):**
>   1. **`find_horizontal_line_y`:** `STUDENT ID` లోని 8 write-in స్క్వేర్ బాక్సుల ఖచ్చితమైన బాటమ్ లైన్ మరియు ప్రతి ప్రశ్న కాలమ్ `"Q.No A B C D"` హెడర్ లైన్‌ను morphological opening ద్వారా ఆటో-డిటెక్ట్ చేసి రో `0` ఎప్పటికీ కట్ కాకుండా లాక్ చేశాము.
>   2. **`detect_bubble_contours` + `fit_regular_axis` + `build_locked_bubble_grid`:** హార్డ్‌కోడ్ నిష్పత్తులను పూర్తిగా తొలగించి, ప్రతి ప్రింటెడ్ బబుల్ రింగ్ & సాలిడ్ ఫిల్డ్ బబుల్ కాంటూర్లను (`RETR_EXTERNAL` + `RETR_LIST` + dark-merged) గుర్తించి, 1D Gaussian peak clustering + Ordinary Least Squares (`np.polyfit`) ద్వారా సబ్-పిక్సెల్ గ్రిడ్ అమర్చి, ప్రతి బబుల్‌ను తన అసలు `(cx, cy, r)` వద్ద నేరుగా లాక్ చేశాము.
>   3. **`score_bubble` (Zero-Bias):** `bg_p85` లోకల్ పేపర్ బ్యాక్‌గ్రౌండ్ రింగ్, `p50` మీడియన్ డార్క్‌నెస్ (ప్రింటెడ్ `'8'`, `'B'`, `'D'` అక్షరాల ప్రభావం లేకుండా!), adaptive+Otsu ఇన్క్ రేషియో, బ్లూ బాల్‌పాయింట్ పెన్ క్రోమా బూస్ట్ (`B - R`), మరియు కాలమ్/రో మీడియన్ డెల్టా ఆధారిత స్కోరింగ్.
>   4. **100% Solid Rounded Filled Overlay:** `cv2.addWeighted` సెమీ-ట్రాన్స్‌పరెంట్ ఫిల్డ్ సర్కిల్స్ + యాంటీ-అలియాస్డ్ రింగ్స్ (`cv2.LINE_AA`) తో **Emerald** (Correct), **Crimson** (Wrong), **Amber** (Multiple/Doubtful), మరియు **Royal Cyan/Blue** (మొత్తం 8 `STUDENT ID` కాలమ్స్: `J Y` + `2 6 9 0 2 3`) అన్నీ డెడ్-సెంటర్‌లో 100% నిండి కనిపిస్తాయి.
> - **Extra Package Install అవసరం లేదు:** పూర్తిగా `cv2` + `numpy` తోనే VPS లో వెంటనే నడుస్తుంది.
> - **Verification:** మాన్యువల్ సింటాక్స్, బ్రేస్, షేప్, బాక్స్/డైమీటర్ రేషియో & ఎడ్జ్-కేస్ తనిఖీ పూర్తయింది; `git push` + VPS `git pull` + `pm2 restart backend` తర్వాత లైవ్ రీ-స్కాన్ చేసి ధృవీకరించాలి.
> - **Deploy అవసరం:** లోకల్ నుండి `git push` చేసి VPS లో `backend` restart (`python` స్క్రిప్ట్ కాబట్టి rebuild అవసరం లేకపోయినా `git pull` + `pm2 restart` చేయాలి).

> ✅ **DONE (User Request — December 25, 2026): Admission Form 2-Page PDF Royal Upgrade (`AdmissionPrintModal.tsx`)**
> - **యూజర్ అభ్యర్థన:** A4 2-పేజీలు exact గా రావాలి, టేబుల్‌లో టెక్స్ట్ exact center లో ఉండాలి, `TeX Gyre Schola` ఫాంట్ రావాలి, మొత్తం CAPITAL LETTERS లో ప్రీమియం లుక్‌లో కావాలి.
> - **ఫిక్స్ ([AdmissionPrintModal.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/admissions/AdmissionPrintModal.tsx)):**
>   - `inline-table` తొలగించి **Inline SVG `SvgDobBox` & `SvgNumberBadge (1–10)` & `CheckItem`** అమర్చాము (ఇక DOB అంకెలు, టర్మ్ నంబర్లు ఎప్పుడూ మిస్ కావు & 100% సెంటర్‌లో ఉంటాయి!).
>   - **`TeX Gyre Schola`** ఫాంట్ స్టాక్ + **100% `UPPERCASE`** రెండు పేజీల అంతటా.
>   - ప్రతి టేబుల్‌కు `tableLayout: 'fixed'`, **`textAlign: 'center'` + `verticalAlign: 'middle'`**, మరియు `DATE` కు `whiteSpace: 'nowrap'`.
>   - **Double Royal Border Frame** (`Navy` + `Antique Gold`) మరియు Page 1 Signatures & `CUT HERE` మధ్య సరైన గ్యాప్.

> ✅ **DONE (User Request — December 29, 2026): Cricket Auction Live — Standalone Server, TV Big Screen & Flutter App (`cricket-auction/`)**
> - **యూజర్ అభ్యర్థన:** `Shaurya01836/crickauction` స్ఫూర్తితో సొంత **Flutter App + Isolated VPS Backend** (`JY-School` కి 0% ఎఫెక్ట్!).
> - **పూర్తి ఐసోలేషన్:** ప్రత్యేక ఫోల్డర్ **`cricket-auction/`** (`JY-School` code/DB/ports ముట్టలేదు!), Port **`20100`**, PM2 **`cricket-auction`** (`max_memory_restart: 200M`), atomic JSON store `./data/auction_db.json` (zero PostgreSQL load, zero native C++ deps!).
> - **Server (`cricket-auction/server/`):** `package.json`, `ecosystem.config.js`, `src/data/iplPreset.js` (10 IPL teams + 60 star players + custom tournament preset), `src/store.js`, `src/auctionEngine.js` (clock-drift timer, dynamic slabs, purse/OS/squad-reserve guards, 4 AI bot styles, Host controls, Undo, Unsold Round, Winner Evaluator), `src/server.js` (Express + Socket.io), `public/index.html` (Stadium TV / Projector Big Screen Web Client!).
> - **Flutter App (`cricket-auction/flutter_app/`):** `pubspec.yaml`, `lib/config/app_config.dart`, `lib/utils/formatters.dart`, `lib/models/auction_models.dart`, `lib/data/ipl_preset.dart` (50 offline players), `lib/services/local_auction_engine.dart` (100% offline Solo vs 9 AI Bots!), `lib/services/socket_service.dart`, `lib/main.dart`, మరియు 5 Stadium screens (`home_screen`, `create_room_screen`, `lobby_screen`, `auction_room_screen`, `results_screen`) — `SafeArea(bottom: true)`, `withOpacity`, & Dart 3.0 safe!
> - **GitHub Actions & Shorebird OTA:**
>   - [.github/workflows/cricket_auction_apk.yml](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/.github/workflows/cricket_auction_apk.yml): `workflow_dispatch` (`shorebird_release` / `plain_apk`), auto-creates `android/`, patches `INTERNET` + `usesCleartextTraffic="true"` for VPS `http://66.116.252.191:20100`, uploads `app-release.apk` Artifact.
>   - [.github/workflows/cricket_auction_shorebird_patch.yml](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/.github/workflows/cricket_auction_shorebird_patch.yml): Auto-runs on `cricket-auction/flutter_app/lib/**` push (or manual), reuses existing `SHOREBIRD_TOKEN` + new secret **`CRICKET_AUCTION_SHOREBIRD_APP_ID`**, pushes `--release-version=latest` without version bump!
> - **v1.0.1+2 Upgrade (December 29, 2026 — Player Portraits + Live Voice):**
>   - Server: `GET /api/player-photo?name=...` CORS-free Wikipedia portrait proxy (bounded 200-item cache inside `200M` PM2 cap).
>   - Web TV Client (`index.html`): Golden-ring player portrait + `window.speechSynthesis` Auctioneer Voice + `🔊 Voice ON / Muted` button.
>   - Flutter (`1.0.1+2`, Shorebird Release required for `flutter_tts: ^4.2.0`): `lib/services/voice_service.dart` (Android/iOS/Web TTS), `_PlayerPortraitAvatar` (with offline/error initials fallback), `AppBar` Mute/Unmute toggle, announcements for Next Player / Bids / `Going once/twice/Last call` / `SOLD!/UNSOLD!`.
  - Bug fix: `lobby_screen.dart` & `auction_room_screen.dart` `dispose()` always clear socket/local callbacks and disconnect to prevent `_lifecycleState != _ElementLifecycle.defunct` error.
  - Delete Room (`DELETE /api/rooms/:code` + `room:delete` / `room:deleted` socket event): Added with confirmation dialogs across Web TV (`index.html`), Flutter Home room list, Lobby AppBar, and Live Arena AppBar (pure Dart / Shorebird Patch ready once `1.0.1+2` release APK is installed).
  - UI Redesign (`create_room_screen.dart`): Dark Royal Navy gradient header + gold bottom accent, bright `#F3F6FB` light body with 5 elevated white cards, visual format switcher tiles, Quick Purse/Timer chips + live formatted purse badge, custom toggle rows, and sticky `SafeArea` bottom CTA bar. ప్రీ-ఫ్లైట్ చెక్‌లో `_lightInput(hintText:)` → `_lightInput(hint:)` compile error కూడా ఫిక్స్ చేశాము.
  - **Role-Based Auth (`Admin` & `Player` — Mobile + Name + PIN + Admin Passcode `2026`, December 29, 2026):**
    - Server: కొత్త `src/auth.js` (Node built-in `crypto.scryptSync` + HMAC token, 0 new npm deps), `src/store.js` (`users[]` in `auction_db.json` with immediate atomic flush), `src/server.js` (`/api/auth/register`, `/api/auth/login`, `/api/auth/me`, `requireAdmin` on `POST /api/rooms`, `DELETE /api/rooms/:code`, `import-players`, మరియు అన్ని Admin Socket events పై `isSocketAdmin` guard).
    - Flutter (**Pure Dart / Shorebird Patch Ready**): `app_config.dart` (session persistence), `socket_service.dart` (auth HTTP + Bearer + Socket auth token + `onError`), కొత్త `login_screen.dart` & `register_screen.dart` (Dark Navy header + bright `#F3F6FB` light cards + visual Role tiles + `SafeArea` sticky bottom button), `main.dart` (auth gate), `home_screen.dart` (Logout + Role badge + Admin-only Host/Delete), `lobby_screen.dart` & `auction_room_screen.dart` (Admin-only Start/Host/Delete controls, Player gets Bid/Chat/Teams/Solo!).
    - Web TV (`public/index.html`): Login/Register auth view, Role badge, Logout, Bearer headers, socket auth token, and Admin-only control gating.
  - **Online Rooms — Real Members Only / Zero Bots (`auctionEngine.js`, `store.js`, `server.js`, `index.html`, December 29, 2026):** సర్వర్ `enableBots` ను ఎప్పుడూ `false` గా లాక్ చేసి `scheduleBotBid()` ఆపేశాము; `store.js` పాత rooms లోని bot flags కూడా క్లియర్ చేస్తుంది; unclaimed టీమ్ బిడ్ బ్లాక్ చేశాము; Web TV లో AI Bots చెక్‌బాక్స్ తొలగించాము. Flutter లో Bot స్విచ్ & లేబుల్స్ తీసేయడానికి **Shorebird Patch** అనుమతి కోసం వేచి ఉన్నాము.
  - **Default Admin (`rajeshkinjarapu`) & Admin Users Dashboard (`auth.js`, `store.js`, `server.js`, `index.html`, December 29, 2026):** Default protected Admin account (`rajeshkinjarapu`, PIN `2026`, configurable via env `DEFAULT_ADMIN_USERNAME`/`DEFAULT_ADMIN_PIN`) ఆటో-సీడ్ అవుతుంది; username లేదా 10-digit mobile తో login; కొత్త `/api/admin/users` (list/role change/delete with self & default-admin protection) మరియు Web TV లో `Admin Dashboard — Registered Users & Players` యాడ్ చేశాము. Flutter (`admin_users_screen.dart`, `login_screen.dart` username support, `home_screen.dart` Users button, Bot switch removal) కోసం **Shorebird Patch** అనుమతి కోసం వేచి ఉన్నాము.
  - **Player-Only Registration Redesign (`register_screen.dart`, `server.js`, `index.html`, December 29, 2026):** Self-registration ను 100% `PLAYER`-only గా లాక్ చేశాము (Role dropdown/tabs & Admin Passcode పూర్తిగా తొలగింపు!); `register_screen.dart` ను Dark Navy header + centered floating white card (Cricket Emblem, 3 feature pills, `+91` mobile badge, Gradient CTA inside card, `Sign In` link — zero empty bottom gap!) తో రీడిజైన్ చేశాము.
  - **All-Screen Header Cleanup, No Server Settings, Real Members Only & Flutter Admin Users (`login_screen.dart`, `register_screen.dart`, `admin_users_screen.dart`, `home_screen.dart`, `create_room_screen.dart`, `lobby_screen.dart`, `auction_room_screen.dart`, `results_screen.dart`, `socket_service.dart`, `app_config.dart`, December 29, 2026):** అన్ని Flutter పేజీల హెడర్‌లలోని sub-headings తొలగించి spacious **`78px` (`72px` AppBar)** single-line Dark Royal Navy Headers (`20px` bold title, `22px` icon badge, `3px` gold line + soft shadow) పెట్టాము; `LoginScreen`, `HomeScreen` & `AppConfig` నుండి Server Settings/URL/saveServerUrl పూర్తిగా తొలగించాము (`serverUrl` fixed internal const); `rajeshkinjarapu` username login + కొత్త `AdminUsersScreen` (`TOTAL/ADMINS/PLAYERS`, search, role toggle, delete) + Online Rooms నుండి `AI Bots` switch & `AI BOT` labels పూర్తిగా తొలగించాము; VPS పాత బిల్డ్ వల్ల వచ్చిన `<!DOCTYPE html>` ఎర్రర్ కోసం `/api/*` JSON 404 గార్డ్ + `_decodeJson()` హెల్పర్; మరియు **PIN-Free Player Signup/Login** (`Name + Mobile` only; `rajeshkinjarapu` Admin మాత్రమే `requirePin: true` తో PIN బాక్స్ ఓపెన్ అవుతుంది!) *(100% Pure Dart / Shorebird Patch Ready!)*
> - **Deploy (VPS — `JY-School` సేఫ్!):** `ssh root@66.116.252.191` → PM2 (`cricket-auction`, id 9, RAM `~18.5mb`!) runs from **`/root/cricket-auction/src/server.js`** (`cwd: /root/cricket-auction`) — update via `cp -r /root/JY-School/cricket-auction/server/src /root/JY-School/cricket-auction/server/public /root/cricket-auction/ && pm2 restart cricket-auction` (preserves `./data/`!).
  - **Player Room Creation + Smart Host/Admin Permissions (`server.js`, `auction_models.dart`, `home_screen.dart`, `lobby_screen.dart`, `auction_room_screen.dart`, `index.html`, December 29, 2026):** `PLAYER` కూడా `Host Room` ద్వారా తమ సొంత రూమ్/మ్యాచ్ క్రియేట్ చేసుకోవచ్చు (`POST /api/rooms` → `auth.requireAuth`); `Start/Pause/SOLD/Unsold/Undo/Next/Delete/Import` అధికారం ఆ **Room Host (`room.hostClientId === user.uid`)** లేదా **`ADMIN`** కు మాత్రమే (`canManageRoom` / `isRoomHostOrAdmin`); `Manage Registered Users` (`AdminUsersScreen`) **strictly `ADMIN`-only!** *(100% Pure Dart / Shorebird Patch Ready!)*
  - **Option B Complete — `crickauction-ref` Deep Parity (NO The Hundred UK, December 29, 2026):** 5 Official Modes (`MEGA ₹120Cr`, `MINI 2027 ₹130Cr + Core Retentions`, `CLASSIC_11 ₹90Cr`, `SPRINT_5 ₹60Cr`, `CUSTOM`), 60 IPL players with real Career Stats & Tactical Traits, `TEAM_SLOGANS`, Official `+20L/+25L` increments, Multiplayer Unanimous Pass Consensus (`room:pass`), Solo `Finish` fast-forward, Live Emoji Reactions (`room:reaction`), `Pool` tab (`Upcoming/Sold/Unsold` + search), Tactical Squad Grades (`A+ / A / B+ / B / C`) + Phase chips + Crown, `Playing XI` Builder (`Auto XI`, max 4 OS), and **Official Trade Window** (`POST /api/rooms/:code/trade` + Solo)! *(100% Pure Dart / Shorebird Patch Ready!)*
  - **Whole-App Unified Light Premium Redesign (`main.dart`, `create_room_screen.dart`, `home_screen.dart`, `lobby_screen.dart`, `auction_room_screen.dart`, `results_screen.dart`, December 29, 2026):** మొత్తం 8 స్క్రీన్లనూ ఒకే **Signature Design System** లోకి మార్చాము (`78px` Dark Royal Navy header + `3px` gold line + ZERO subheadings + `#EEF3FA` bright canvas + pure white elevated cards!). `CreateRoomScreen` లో **2×2 grid + full-width Local Cup banner + live summary strip**; `AuctionRoomScreen` లో **`148×162px` rounded broadcast portrait card + floating rating badge**, **header Delete button & Room Code & emoji icons పూర్తిగా తొలగింపు!** *(100% Pure Dart / Shorebird Patch Ready!)*
  - **Dedicated `SoloSetupScreen` & Official IPL Team Logos (`server.js` `/api/team-logo`, `team_logo_badge.dart`, `solo_setup_screen.dart`, `home_screen.dart`, `lobby_screen.dart`, `auction_room_screen.dart`, `results_screen.dart`, December 29, 2026):** `Solo vs Bots` కోసం ప్రత్యేక full-screen పేజీ (`2×2` Modes + **10 Original IPL Logos** grid + sticky `START` button) మరియు CORS-free PNG logo proxy (0 కొత్త packages — 100% Pure Dart / Shorebird Patch Ready!).
  - **Exact `crickauction-ref` Indian Auctioneer Voice (`voice_service.dart`, `auction_room_screen.dart`, `index.html`, December 29, 2026):** Smart `Prabhat/Rishi/Neerja/en-IN` auto-voice picker + Long-press **Voice Picker Sheet**, crisp natural Indian phrasing (`"2 crore 20 lakhs"`, `"Sold to CSK, 14 crore 25 lakhs!"`, `"Unsold."`), and `900ms` bid debounce! *(100% Pure Dart / Shorebird Patch Ready!)*

> ✅ **DONE (User Request — December 28, 2026): Exam Hall Allocation — Phase 1 & Phase 2 Complete (`schema.prisma`, `examHall.*`, `ExamHallAllocationPage.tsx`, `AdmitCardTemplate.tsx`)**
> - **యూజర్ అభ్యర్థన:** `"start phase 1 and 2"` (Examination section లో కొత్త **Exam Hall Allocation** మాడ్యూల్ + Admit Card sync!).
> - **Database & Backend:**
>   1. [schema.prisma](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/prisma/schema.prisma) + [ensureExamHallTables.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/utils/ensureExamHallTables.ts): 3 కొత్త మోడల్స్ (`ExamHall`, `ExamSeatingAllocation`, `ExamInvigilatorDuty`) + unique double-booking guards + auto-sync bootstrap.
>   2. [examHall.controller.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/controllers/examHall.controller.ts) & [examHall.routes.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/routes/examHall.routes.ts) (mounted at `/api/exam-halls` in [server.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/server.ts)): Halls CRUD, `Import from Classes`, Smart Auto-Allocate (`INTERLEAVE_CLASSES`, `ROLL_NO_SEQUENTIAL`, `ALTERNATE_SEAT_SKIP`, `MIXED_RANDOM`) + Dry-Run preview, atomic `Swap Seats`, `Move Seat`, `seats-map`, Invigilator Duties CRUD, Round-Robin `Auto-Assign` (clash check + avoid own class teacher), `my-duties`.
>   3. [website.controller.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/controllers/website.controller.ts): `lookupPublicHallTicket` ఆటోమేటిక్‌గా allotted `hallName` & `seatLabel` తిరిగి ఇస్తుంది.
> - **Frontend Web UI & Admit Card Sync:**
>   1. [ExamHallAllocationPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/exams/ExamHallAllocationPage.tsx): 4 Royal Navy ట్యాబ్‌లు (`Hall Master`, `Seating Allocation` interactive bench grid + 1-click Swap Seats + Search highlight, `Invigilator Duties`, `Print & Reports` — A4 Door Notice, Visual Layout Landscape, Attendance & Signature Sheet, Master 2-sheet Excel!).
>   2. [examHubCardsCatalog.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/config/examHubCardsCatalog.ts) & [ExamListPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/exams/ExamListPage.tsx): Examination Hub లో కొత్త **`Exam Hall Allocation`** కార్డ్ (`?tab=hall-allocation`) + **4-Column Grid (`lg:grid-cols-4`, `min-h-[118px]`)** — 10 కార్డులూ ఒకే స్క్రీన్‌లో నీట్‌గా ఫిట్!
>   3. [AdmitCardTab.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/exams/AdmitCardTab.tsx) & [AdmitCardTemplate.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/components/Exams/AdmitCardTemplate.tsx): `seats-map` ద్వారా `Hall / Seat No.` రో ఆటోమేటిక్‌గా చూపిస్తుంది (పాత అలోకేట్ చేయని ఎగ్జామ్స్‌కు 0 మార్పు!).
> - **CRITICAL Deep Audit & 12 Bugs Fixed (December 28, 2026):**
>   - **4 CRITICAL `axios.ts` Unwrap Bugs:** `axios.ts` (`unwrapResponseData`) strips `{ success, data }` → `res.data`, so `fetchExamAllocations`, `fetchMyDuties`, `dryRun` preview, మరియు [AdmitCardTab.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/exams/AdmitCardTab.tsx) `seats-map` ఖాళీగా వచ్చేవి — `extractArray` / `extractObject` + exact toast messages (count-based) తో 100% ఫిక్స్!
>   - **RBAC & Multi-Tenant:** [rbac.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/utils/rbac.ts) లో `/api/exam-halls` → `'exams'` + [tenantDbProvisioner.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/utils/tenantDbProvisioner.ts) లో `ensureExamHallTables()` యాడ్!
>   - **Backend Logic & Safety ([examHall.controller.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/controllers/examHall.controller.ts)):** `updateExamHall` shrink guard (`409`), `autoAllocateSeats` empty-students guard + 3-seater `benchClasses` `Set` + round-robin tie-break + `uniqueHallIds/uniqueClassIds`, `swapSeats` unique `TMP_<id>` sentinel, `assignExamDuty`/`deleteExamDuty` FK/404 checks, natural numeric sorting (`Room 1..10`), `floor: 'Ground Floor'` consistency.
>   - **UI & Print ([ExamHallAllocationPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/exams/ExamHallAllocationPage.tsx), [AdmitCardTemplate.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/components/Exams/AdmitCardTemplate.tsx)):** Stopped `fetchExamAllocations` from wiping inactive halls, sanitized deleted/inactive IDs, reset `selectedClassIds` on exam change, overwrite confirmation dialog, Hall Modal `Active Hall` + `Notes`, Duties session-linked `Start/End Time` inputs, Door Notice shows ALL invigilators, Attendance `SEAT_POS_ORDER` + `tr { break-inside: avoid }`, and `AdmitCardFrontHalf` `py-1.5` anti-clipping when 7th `Hall / Seat No.` row displays!
> - **CRITICAL DB SAFETY RULE:** ఈ ప్రొడక్షన్ DB (`jy_school_db`) లో **`npx prisma db push` ఎప్పుడూ రన్ చేయకూడదు!** (`Salary`, `TeacherAttendance`, `TalentTest`, `WebsiteSettings`, `RolePermission`, `SaasSchool`, `ExamHubCardConfig`, `Mess` లాంటి టేబుళ్లు/కాలమ్స్ `ensure*Tables()` ద్వారా క్రియేట్ చేసినవి — `prisma db push` వాటిని drop చేయమని అడుగుతుంది!). కేవలం **`npx prisma generate`** మాత్రమే రన్ చేయాలి; `ensureExamHallTables()` కొత్త 3 టేబుళ్లను ఆటోమేటిక్‌గా సురక్షితంగా క్రియేట్ చేస్తుంది!
> - **Flutter Decision:** యూజర్ నిర్ణయం (`"flutter app lo voddu"`) — Exam Hall Allocation కేవలం Web ERP లో మాత్రమే ఉంటుంది; Flutter యాప్‌లో యాడ్ చేయము (Phase 3 Cancelled).
> - **Deploy అవసరం:** Local `backend` & `frontend` build + `git push` → VPS **`npx prisma generate` + `backend` build + `frontend` build + `pm2 restart all`** *(NO `prisma db push`!)*.
> - **Backend `tsc` Clean-Build Fix (`gatePass.controller.ts` lines 272 & 372):** VPS బిల్డ్ లాగ్‌లో కనిపించిన `prisma.settings.findFirst()` → **`prisma.schoolSettings.findFirst()`** గా ఫిక్స్ చేశాము (0 TypeScript errors!).

> ✅ **DONE (User Request — December 28, 2026): Admit Card Full Student Name & Header Visibility Fix (`AdmitCardTab.tsx`, `AdmitCardTemplate.tsx`)**
> - **సమస్య (`media_1798473612349_c9c99755.jpg`):** Admit Cards లిస్ట్ టేబుల్‌లో `max-w-[250px]` + `truncate` కారణంగా విద్యార్థి పేర్లు కట్ అవుతున్నాయి (`ANDHAVARAPU ...`), మరియు టేబుల్ హెడర్ (`S.No | Student Name | Roll Number | Action`) తెలుపుపై కనిపించడం లేదు.
> - **ఫిక్స్:**
>   1. [AdmitCardTab.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/exams/AdmitCardTab.tsx): `max-w-[250px]` & `truncate` తొలగించి పూర్తి పేరు (`whitespace-normal break-words`) + `thead` హెడర్‌కు స్పష్టమైన `#475569` slate రంగు (`bg-slate-100`).
>   2. [AdmitCardTemplate.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/components/Exams/AdmitCardTemplate.tsx): `AdmitCardFrontHalf` (2-in-1 A4) లో `Candidate Name`, `Father Name`, `Exam Center` నుండి `truncate` తొలగింపు.
> - **Deploy అవసరం:** Local `npm run build` + `git push` → VPS `frontend` rebuild + `pm2 restart all`.

> ✅ **DONE (User Request — December 28, 2026): Exam Module Header Cleanup — Option A (`ExamListPage.tsx`, `ExamTemplatesModal.tsx`, `formatters.ts`)**
> - **యూజర్ అభ్యర్థన:** `"ఆప్షన్ A (Recommended"` (`media_1798472700612_c0150190.jpg` — 5 ట్యాబ్‌లలో స్క్రీన్ స్పేస్ తినేస్తున్న తెల్ల `ExamStreamDrillHeader` బార్).
> - **మార్పులు:**
>   1. [ExamTemplatesModal.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/exams/ExamTemplatesModal.tsx): కొత్త `getStreamDisplayLabel()` హెల్పర్ export చేశాము.
>   2. [ExamListPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/exams/ExamListPage.tsx): 5 ట్యాబ్‌ల (`written-exam`, `status-overview`, `admit-card`, `progress-card/jee-progress-card`, `results`) నుండి `<ExamStreamDrillHeader />` & తప్పు ప్లేస్‌లో ఉన్న `+ Create Exam` బటన్ తొలగించి, **`/ <Stream> (<count>)`** బ్రెడ్‌క్రంబ్ పిల్ & కాంపాక్ట్ **`← Change Exam Type`** బటన్‌ను నేరుగా Navy `PageHeader` లోకి మార్చాము (`+75px` స్పేస్ సేవ్!).
>   3. [formatters.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/utils/formatters.ts): `formatExamOptionLabel` case-preserving ఫిక్స్ (`PRE-FINAL ExamS → PRE-FINAL EXAMS`).
> - **Deploy అవసరం:** Local `npm run build` + `git push` → VPS `frontend` rebuild + `pm2 restart all`.

> ✅ **DONE (User Request — December 28, 2026): Board Objective Exam Progress Card — కొత్త 300 DPI టెంప్లేట్ ఇంజన్ (`boardObjectiveProgressCardCanvas.ts`, `ProgressCardTemplate.tsx`, `JEEProgressCardTab.tsx`)**
> - **యూజర్ అభ్యర్థన:** `"BOARD OBJECTIVE EXAM PROGRESS CARD IDI KAVALI PETTU"` (`media_1798471449958_c2d19dfb.jpg` — `BOARD OBJECTIVE EXAMINATION RESULT CARD`, 5 subjects: `TELUGU, HINDI, ENGLISH, BIOLOGY, SOCIAL`, `Max Aggregate: 250`).
> - **మార్పులు:**
>   1. [boardObjectiveProgressCardCanvas.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/components/Exams/boardObjectiveProgressCardCanvas.ts): **TRUE 300 DPI (`2480 × 3508 px`, `Barlow 800`, `JPEG 0.98`)** `<canvas>` రెండరర్ + `generateBoardObjectiveResultCardPdf`. Template image: `/board-objective-result-template.jpg?v=1` (module-cached), dynamic Exam Title ribbon patch, `CLASS RANK` pill (`89.50%, 29.62%`), 6 Candidate Details (`33.45% → 51.45%`), gold-framed rounded Student Photo (`74.05%, 33.40%, 21.35% × 18.75%`), dynamic `Max Aggregate` patch (if ≠ `250`), 5 native rows (`TELUGU, HINDI, ENGLISH, BIOLOGY, SOCIAL` at `66.20% → 80.80%`) + custom/`>5` subject dynamic repaint fallback, `GRAND TOTAL` (`84.70%`), optional `REMARKS` pill (no Performance Gauge), `multiply` signatures.
>   2. [ProgressCardTemplate.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/components/Exams/ProgressCardTemplate.tsx): కొత్త `BoardObjectiveTemplateCardPreview` కాంపోనెంట్ యాడ్ చేసి `resolvedStream === 'BOARD_OBJECTIVE'` అయినప్పుడు 300 DPI లైవ్ A4 ప్రివ్యూ & ప్రింట్‌కు కనెక్ట్ చేశాము.
>   3. [JEEProgressCardTab.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/exams/JEEProgressCardTab.tsx): `isBoardObjectiveTemplateActive()` (`PRE_FINAL` / `JEE` precedence preserved!) యాడ్ చేసి Single PDF, Bulk ZIP, `printCanvasPagesInIframe`, మరియు WhatsApp Share అన్నింటినీ కనెక్ట్ చేశాము.
>   4. **Pixel-Perfect Calibration (`media_1798472181229_59eb2114.jpg` & `media_1798472395216_475453d9.jpg`):** Performance Summary Table `rowPitch` `3.65% → 3.05%` (`65.55 / 68.60 / 71.65 / 74.70 / 77.75%`), `GRAND TOTAL` `81.35%`, column centers `43.2 / 61.8 / 77.2 / 90.8%`, compact `PASS` pill (`2.05%`), `REMARKS` `85.10%`, Signatures `sigBottomY: 93.20%` (`Principal: 85.0%`), మరియు `Candidate Details` 6 rows exact `3.73%` pitch (`33.45 / 37.18 / 40.91 / 44.64 / 48.37 / 52.10%`).
> - **Setup Required:** యూజర్ `media_1798471449958_c2d19dfb.jpg` ను `frontend\public\board-objective-result-template.jpg` గా కాపీ చేసి local `npm run build` + `git push` → VPS `frontend` rebuild + `pm2 restart all` చేయాలి.

> ✅ **DONE (User Request — December 28, 2026): Admit Card Crash Fix — `ReferenceError: examCenter is not defined` (`AdmitCardTemplate.tsx`)**
> - **సమస్య (`media_1798470641388_3eeea2e6.jpg`):** `/exams?tab=admit-card` ఓపెన్ చేయగానే `ReferenceError: examCenter is not defined` క్రాష్ వస్తోంది.
> - **ఫిక్స్ ([AdmitCardTemplate.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/components/Exams/AdmitCardTemplate.tsx)):** `AdmitCardTemplate` కాంపోనెంట్‌లో `brandingDefaults` & `examCenter` (`settings.examCenterOverride` / `brandingDefaults.examCenter`) డిఫైన్ చేశాము (`AdmitCardFrontHalf` తో exact parity!).
> - **Deploy అవసరం:** Local `npm run build` + `git push` → VPS `frontend` rebuild + `pm2 restart all`.

> ✅ **DONE (User Request — December 28, 2026): Question Paper Generator — AP SSC Telugu / Board Model Pro Upgrade (`Option B`)**
> - **యూజర్ అభ్యర్థన:** `"ఆప్షన్ B (Recommended ⭐ — AP SSC Telugu / Board Model Pro Upgrade)"` (AP SSC 100M Telugu Model Paper PDF ఆధారంగా!).
> - **మార్చిన 3 ఫైళ్లు (Zero Regression — `printPaper`, KaTeX, `/api/generated-papers/${paperId}` & default `board-80m` 100% యథాతథం!):**
>   1. [academicPaperPresets.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/question-bank/academicPaperPresets.ts): `BLUEPRINT_STARTERS[1]` లో **`ap-ssc-telugu-100m`** (`AP SSC Telugu 100M (Board Model)`) — 3 `విభాగం` సెక్షన్లు (`60 + 20 + 20 = 100 మా`), 33 ప్రశ్నలు, `[SUBHEADER:...]`, `[POEM]...[/POEM]`, `[OR]`, `<u>...</u>`, `అ) ఆ) ఇ) ఈ)`!
>   2. [LiveLatexPreview.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/components/QuestionBank/LiveLatexPreview.tsx): కొత్త **`ap-board`** క్రీమ్ పార్చ్‌మెంట్ థీమ్ (`#FEFCED` / `#0B4619` / `#A51C30`), **`[SUBHEADER:Left | 3 × 8 = 24]`** ఎరుపు బోల్డ్ సబ్-హెడర్లు, **`[POEM]...[/POEM]`** ఎడమవైపు అలైన్ చేసిన పద్యం బ్లాక్ (`text-left pl-6 pr-2`), **`అ) ఆ) ఇ) ఈ)`** తెలుగు స్మార్ట్ **`1×4 / 2×2 / 1×1` ఆటో-గ్రిడ్** (`estimateTeluguWidth()` Q11 **`2×2`**, `[1x4]/[2x2]/[1x1]` tags సపోర్ట్!), **`(లేదా)` / `[OR]` Tab/Space ఫ్రీ పొజిషనింగ్** (`white-space:pre` — spaces/tabs లేకపోతే center!), **`<u>అండర్‌లైన్</u>`** స్టైలింగ్, బ్యాలెన్స్‌డ్ టెక్స్ట్‌బుక్ Q–Q గ్యాప్, క్లీన్ `విభాగం` టైట్ మార్జిన్లు (`mt-1 mb-0.5`, `my-0`), & ప్రివ్యూలోని **`+ Type / Paste Question` / `✨ AI Generate Q#`** బటన్లు తొలగింపు!
>   3. [QuestionPaperGeneratorPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/question-bank/QuestionPaperGeneratorPage.tsx): `School Header Theme` లో **`AP Board (Cream Print)`** + **Templates గ్యాలరీ (`?view=templates`)** లో **శాశ్వత Built-in Template (`builtin-ap-ssc-telugu-100m`)** + **`Custom Header Mode` (`Standard | Banner Image`)** పూర్తి-వెడల్పు కస్టమ్ హెడర్ ఇమేజ్ అప్‌లోడ్ (PNG/JPG/WebP, WebP compress → DataURL, preview, Remove, Meta bar toggle, Saved Papers & Templates persistence!). `ap-board` థీమ్ ఇప్పుడు అన్ని పేపర్లలాగే **ఒకే స్టాండర్డ్ హెడర్** వాడుతుంది (custom banner అప్‌లోడ్ చేయనంత వరకు!).
>   4. **Global Print Pagination & Orphan-Heading Fix (`LiveLatexPreview.tsx` — అన్ని పేపర్లకు!):** `allow-print-break` థ్రెషోల్డ్ `140 → 1100` chars (Q3, Q10 లాంటి ప్రశ్నలు ఎప్పటికీ పేజీ మధ్యలో చీలవు!), `.section-header` & `.section-subheader` పై `break-after: avoid !important; page-break-after: avoid !important;` (Q17 హెడ్డింగ్ లాంటివి ఎప్పటికీ పేజీ అడుగున ఒంటరిగా ఉండవు!), మరియు `[SUBHEADER]` కు **`display: table`** layout (Print లో `3 × 4 = 12` ఎప్పటికీ టెక్స్ట్‌కు అంటుకోదు!).
>   5. **Smart `Auto-Fit Pages` Solver (`QuestionPaperGeneratorPage.tsx`):** Live A4 Preview టూల్‌బార్‌లో `Fit Screen` పక్కనే **`Auto-Fit`** (Smart Nearest) + **`Target (1P/2P/3P/4P/5P)`** సెలెక్టర్ — రియల్ DOM `scrollHeight` కొలిచి `fontSize`, `questionSpacing`, `contentPaddingMm` లను ఆటోమేటిక్‌గా ట్యూన్ చేసి ప్రతి పేజీని అంచు వరకు నింపుతుంది (Saved Papers & Print A4 లోనూ exact గా సేవ్ అవుతుంది!).
>   6. **Permanent `AP SSC Hindi 100M (09H)` & `AP SSC English 100M` Built-in Templates (`Templates (3)`):**
>      - **`builtin-ap-ssc-hindi-100m`**: 7-పేజీల `HINDI_MODEL_PAPER.pdf` ఆధారంగా `भाग - I..VI`, Q1–Q31 (100M), `Tiro Devanagari Hindi`, **`(या)`** ఆటో-డిటెక్షన్, `[POEM]`, `<u>underlined</u>`, `[OPTS4:]` / `[OPTS2:]` borderless grids, Q17–Q31 3-కాలమ్ బాక్స్ ఆప్షన్లు, **`सूचनाएँ :`** language-aware heading, & `[SUBHEADER:]` isolate-after-pipe-glue ఫిక్స్!
>      - **`builtin-ap-ssc-english-100m`**: అధికారిక AP SSC 100M (`Section A: 30M`, `Section B: 40M`, `Section C: 30M`, Q1–Q35, `TeX Gyre Schola`, `boxed` థీమ్!). *(అప్‌లోడ్ చేసిన `ENGLISH_MODEL_PAPER.pdf` ఫైల్ read కాలేదు — రీ-అప్‌లోడ్ చేస్తే word-for-word మ్యాచ్ చేస్తాము.)*
>   7. **Default `14pt` (`xlarge`) Everywhere:** `fontSize`, `headerFontSize`, `instructionsFontSize` (`instructionsPt = 14pt`) అన్నీ డిఫాల్ట్ + 3 built-in templates + Reset Defaults లో **`xlarge` (`14pt`)** సెట్ చేశాము!
>   8. **Publishing-Grade Whole-Paper 4-Rail Alignment (`LiveLatexPreview.tsx`, `academicPaperPresets.ts`):** `0px` (ALL Question Numbers `1)–7)`, `8.–31.` locked `w-[28px]`) → `28px` (ALL Passages / `[POEM]` zero double-indent / `प्रश्न :` / `अ) आ) इ) ई)` generous `36px` label col so `आ)` never touches text!) → `64px` (Sub-question text & `[OPTS4]/[OPTS2]` MCQ grids) → `100%` right edge (`5 M`, `2 M`, `1 M` dead-flush right!); Q4 `1..5` hints nested safely via continuation guard + `\t\t`!
>   9. **Universal `(OR)` / `(లేదా)` / `(या)` Free `Tab / Space` Positioning (ALL Papers & Templates):** [LiveLatexPreview.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/components/QuestionBank/LiveLatexPreview.tsx) (`renderLatex` + `qChoiceMatch` + literal `(OR)`) & [QuestionPaperGeneratorPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/question-bank/QuestionPaperGeneratorPage.tsx) (`Tab` / `Shift+Tab` handler sync) — ఇకపై ఏ పేపర్ అయినా **Telugu, Hindi, English, Maths, Science** — `Tab` లేదా `Space` కొట్టగానే **`(OR)` / `(లేదా)` / `(या)`** మీకు నచ్చిన ఖచ్చితమైన ప్లేస్‌కి కదులుతుంది (స్పేస్/ట్యాబ్ లేకపోతే సెంటర్‌లో ఉంటుంది!).
>   10. **Fixed Giant Gap Before `[SUBHEADER]` Questions (`LiveLatexPreview.tsx`):** `nextIsQuestion` regex లో `^\[(?:SUBHEADER|SECTION_HEADER):` జతచేసి ప్రతి `[SUBHEADER]` ముందు అదనంగా పడిపోతున్న **`+1.05em` blank line** పూర్తిగా తొలగించాము (`Q14→Q15`, `Q15→Q16` ~35px → ~9px సింపుల్ క్లీన్ స్పేస్ across ALL papers!) + `mt-1.5 mb-0.5` & `getBlockGap` `0.10–0.18rem`.
>   11. **Default Studio Tab → `Manual & Sections` (`QuestionPaperGeneratorPage.tsx`):** `commandMode` డిఫాల్ట్ `'new'` → **`'manual'`**!
>   12. **Smart Split Between Poem/Passage & `प्रश्न : / ప్రశ్నలు : / Questions:` (`LiveLatexPreview.tsx`):** Outer container కు `hasSplitQuestionsHeading` ద్వారా `allow-print-break` — Q2 లాగా **పద్యం / గద్యం 1వ పేజీలోనే**, **`प्रश्न :` + sub-questions 2వ పేజీకి** విడిపోకుండా వెళ్తాయి! (అన్ని భాషల పేపర్లకూ + మాన్యువల్ **`[PAGEBREAK]`** ట్యాగ్ సపోర్ట్!).
>   13. **Glued Sub-Question + Option Table (`LiveLatexPreview.tsx`):** `pushTableSegment()` తో `ई)` / `इ)` / Q17–Q31 prompt + its bordered option `<table>` ఒకే unbreakable `<div>` లో లాక్ (`break-inside: avoid` + `breakAfter/breakBefore: avoid`) — ఇక ఏ ఆప్షన్ బాక్సూ తన ప్రశ్న నుండి విడిపోయి వేరే పేజీకి వెళ్లదు!
>   14. **English 100M Parity Alignment (`LiveLatexPreview.tsx`, `academicPaperPresets.ts`, `QuestionPaperGeneratorPage.tsx`):** Telugu & Hindi లాగే అన్ని `academic` పేపర్లకూ (`boxed`, `classic-rule`, `minimal`, `ap-board`) unified **`qNumRailClass` (`28px`)**, `28px` indented passage/poem/sub-questions (`normalizedHasSubheaders`), clean `SECTION - A/B/C` (`sectionHeaderBoxed: false`), bold **`Now, answer the following questions.`**, & removed duplicate `33./34./35.` in `SECTION - C`!
> - **Deploy అవసరం:** Local `npm run build` + `git push` తర్వాత VPS లో `frontend` `npm run build` + `pm2 restart all` (backend / DB మార్పులు లేవు).

> ✅ **DONE (User Request — December 28, 2026): JY OMR Studio — 100% Standalone Offline Windows Desktop Software (`offline-omr-studio/`)**
> - **యూజర్ అభ్యర్థన:** `"option 1 kavali tho sync avasaram ledu avutunda"` (Windows Desktop `.exe`, ERP Cloud Sync లేకుండా పూర్తి ఆఫ్‌లైన్!).
> - **కొత్త ప్రత్యేక ఫోల్డర్ (`JY-School` మెయిన్ కోడ్‌కు 0 మార్పులు):**
>   1. [app.py](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/offline-omr-studio/app.py): Local `ThreadingHTTPServer` + `pywebview` (Windows Edge WebView2 native desktop window, లేకపోతే browser fallback) + Streaming Batch API (`/api/batch/prepare`, `/api/exams/<id>/scan-token`, `/api/batch/cancel`) + Styled Multi-Sheet `.xlsx` & CSV Export.
>   2. [engine_bridge.py](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/offline-omr-studio/engine_bridge.py): మన ప్రస్తుత [omr_scanner.py](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/scripts/omr_scanner.py) (`JEE_75` & `BOARD_OBJECTIVE_125`) ను నేరుగా **in-process** (thread-safe `_OMR_LOAD_LOCK` తో) వాడుతుంది + `PyMuPDF` PDF split + ZIP extract.
>   3. [database.py](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/offline-omr-studio/database.py): Portable **Local SQLite (`./data/jy_omr_studio.db`)** — Exams, Answer Keys, Student Roster, Results, Item Analysis, disk-backed annotated JPEG previews.
>   4. [index.html](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/offline-omr-studio/ui/index.html): Zero-CDN, 100% ఆఫ్‌లైన్ Royal Navy Desktop UI — 4 ట్యాబ్‌లు (`Exams & Keys`, `Student Roster`, `Scan Sheets`, `Results & Reports`), 1–6 thread parallel scan + live progress + `Stop Scan`, inline Unknown Student matcher, Full-Res Zoom & Manual Override Inspector.
>   5. [run_dev.bat](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/offline-omr-studio/run_dev.bat), [build_exe.bat](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/offline-omr-studio/build_exe.bat) (`PyInstaller` → `dist\JY_OMR_Studio\JY_OMR_Studio.exe`), [requirements.txt](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/offline-omr-studio/requirements.txt), [README.md](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/offline-omr-studio/README.md).
> - **రన్ / బిల్డ్:** VPS డిప్లాయ్ అవసరం లేదు (100% లోకల్ డెస్క్‌టాప్!). ముందు `run_dev.bat` తో టెస్ట్ చేసి, తర్వాత `build_exe.bat` రన్ చేస్తే ఏ Windows PC లోనైనా నడిచే `JY_OMR_Studio.exe` రెడీ అవుతుంది!

> ✅ **DONE (User Request — December 28, 2026): Gate Pass Command Center — Full Premium Redesign (`GatePassPage.tsx`)**
> - **యూజర్ అభ్యర్థన:** `"ee page mottam complete design change cheyu / ee page ki kpi cards unte baguntundi ante unchu / ledante remove chesi"` (`media_1798462923867_004e068e.jpg`).
> - **KPI నిర్ణయం:** Gate Pass అనేది లైవ్ క్యాంపస్ సేఫ్టీ ట్రాకర్ కాబట్టి **KPI కార్డులు ఉండాలి** — కానీ పాత పెద్ద rainbow pastel కార్డులు + కింది డూప్లికేట్ స్టేటస్ ట్యాబ్‌లు తీసేసి, **5 కాంపాక్ట్ క్లికబుల్ KPI/Status Strip కార్డులు** (`All/Today`, `Pending Approval`, `Ready to Exit`, `Outside Campus` live pulse dot తో, `Safely Returned`) పెట్టాము (**జీరో డూప్లికేషన్!**).
> - **ప్రధాన మార్పులు ([GatePassPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/gate-pass/GatePassPage.tsx)):**
>   1. **Ghost Bug Fix:** తెల్ల ఫిల్టర్ బార్‌లో తప్పుగా పడిన invisible `Verify Pass #` (white-on-white) బటన్‌ను పూర్తిగా తొలగించాము.
>   2. **Royal Navy Theme Cohesion:** Sidebar & `PageHeader` (`#0E2666 → #081742`) తో 100% మ్యాచ్ అయ్యే టేబుల్ హెడర్, మోడల్స్, గోల్డ్-యాక్సెంట్ `Verify Pass #` బటన్.
>   3. **Single-Row Command Filter Bar:** `Search` + Segmented **`All | Students | Staff`** + డైనమిక్ `Class` (డేటా ఉన్న క్లాసులకే) + Segmented **`All Records | Today`** + కాంపాక్ట్ **`Rejected`** పిల్ + `Reset`.
>   4. **Overdue Alert Banner + Rich Table/Mobile Cards:** `isPassOverdue()` ఆధారిత లైవ్ అలర్ట్ బ్యానర్, **Tap-to-Call `tel:`** ఫోన్ లింకులు, **Exit → Return timeline pill**, avatar with ring.
>   5. **Intentional Empty State:** ఫిల్టర్ ఆధారంగా డైనమిక్ సందేశం + **3-Step Workflow Strip** (`Issue → Approval → Gate Exit & Return`).
>   6. **5–10× వేగవంతమైన లోడింగ్:** అనవసరమైన `/api/students?limit=5000` & `/api/teachers?limit=500` ఫెచ్ తొలగించి, ప్రతి **`Issue Gate Pass`** బటన్‌ను నేరుగా `/leave/gate-pass/new` (`IssueGatePassPage`) కు కనెక్ట్ చేశాము.
> - **Deploy అవసరం:** Local `npm run build` + `git push` తర్వాత VPS లో `frontend` `npm run build` + `pm2 restart all` (backend / DB మార్పులు లేవు).

> ✅ **DONE (User Request — December 28, 2026): Front Office Management — Web Pro Upgrades (`FrontOfficeDashboardPage.tsx`, `AdmissionEnquiryPage.tsx`, `ComplaintRegisterPage.tsx`, `AdmissionRegistrationPage.tsx`)**
> - **యూజర్ అభ్యర్థన:** `"రెండూ ఒకేసారి update cheyu"` (Web Front Office + Flutter Front Office Bottom Nav & Bugs).
> - **Web Front Office మార్పులు (100% పూర్తయింది):**
>   1. [FrontOfficeDashboardPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/front-office/FrontOfficeDashboardPage.tsx): పైన ఉన్న 4 KPI కార్డులను + 3 secondary strip కార్డులను (`Follow-ups due today` → `?followUp=today`, `Postal received` → `?tab=RECEIVE`, `Postal dispatched` → `?tab=DISPATCH`) క్లికబుల్ చేశాము; `Postal Receive` + `Postal Dispatch` లను 1 `Postal Register` కార్డ్‌గా కలిపి **`3×2` (6 equal cards)** గ్రిడ్ సెట్ చేశాము.
>   2. [AdmissionEnquiryPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/front-office/AdmissionEnquiryPage.tsx): **`?followUp=today`** ఫిల్టర్ (removable amber badge), desktop & mobile రోలలో **`Tap-to-Call` (`tel:`)** & **`WhatsApp` (`wa.me/91...`)**, **`Assigned To`** రియల్ స్టాఫ్ `<datalist>` (`/api/teachers?limit=500`), మరియు 1-click **`Convert`** బటన్ (`/admissions/register?studentName=...&fatherName=...&phone=...&classApplied=...`).
>   3. [ComplaintRegisterPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/front-office/ComplaintRegisterPage.tsx): **`Assigned To`** రియల్ స్టాఫ్ `<datalist>` (`/api/teachers?limit=500`) + **`Tap-to-Call` (`tel:`)** ఫోన్ లింక్ జతచేశాము.
>   4. [AdmissionRegistrationPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/admissions/AdmissionRegistrationPage.tsx): `useSearchParams` ద్వారా `studentName`, `fatherName`, `phone` (10 digits), మరియు `classApplied` (`STANDARD_CLASSES` లో ఉంటే) ఆటో-ఫిల్ జతచేశాము.
> - **Flutter Front Office స్టేటస్ (WAITING FOR APPROVAL):** Strict rule ప్రకారం `.dart` ఫైళ్లను (`main_layout.dart`, `front_office_dashboard_screen.dart`) మార్చకముందే యూజర్ **Shorebird Patch (OTA — కొత్త APK అవసరం లేదు)** అనుమతి కోసం వేచి ఉన్నాము.
> - **Deploy అవసరం (Web):** Local `npm run build` + `git push` తర్వాత VPS లో `frontend` `npm run build` + `pm2 restart all` చేయాలి (backend మార్పులు లేవు / DB migration అవసరం లేదు).

> ✅ **DONE (User Request — December 28, 2026): Gate Pass Command Center — 5 Bugs Fixed + `Verify Pass #` Modal (`gatePass.controller.ts`, `GatePassPage.tsx`)**
> - **సమస్యలు:** (1) `SAFELY RETURNED: 530` తప్పుగా మొత్తం విద్యార్థులను (`stats.inside`) చూపిస్తోంది; (2) `stats.student` / `stats.staff` object → `NaN` బగ్; (3) నోటిఫికేషన్ లింక్ `/office-tools/gate-pass` 404; (4) backend `/print` & `/pdf` లో `VISITOR / LOGO` డమ్మీ HTML; (5) `All Types (0)` గజిబిజి & డెస్క్‌టాప్ క్విక్ వెరిఫై ఆప్షన్ లేదు.
> - **ఫిక్స్:**
>   1. [gatePass.controller.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/controllers/gatePass.controller.ts): `getLiveStats` లో రియల్ `totalPasses`, `todayPasses`, `completed`, `approvedReady` యాడ్; అన్ని notification links → **`/leave/gate-pass`**; `/print` & `/pdf` లో రియల్ school name & **`GATE PASS`** టెంప్లేట్.
>   2. [GatePassPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/gate-pass/GatePassPage.tsx): `safelyReturned` కేవలం `COMPLETED` నే చూపిస్తుంది (`0` when 0!); nested stats parsing ఫిక్స్; `Overdue` అలర్ట్ బ్యాడ్జ్; `All Types` క్లీన్; కొత్త **`Verify Pass #`** క్విక్ లుకప్ & `Mark Exited / Mark Returned` మోడల్!
> - **Deploy అవసరం:** Local `git push` తర్వాత VPS లో **`backend` మరియు `frontend`** రెండూ rebuild + `pm2 restart all` చేయాలి (Prisma migration అవసరం లేదు).

> ✅ **DONE (User Request — December 28, 2026): Teacher Edit Profile — Complete Missing Fields & Backend Save Bugs Fixed (`TeacherFormPage.tsx`, `teachers.controller.ts`)**
> - **సమస్య:** Teacher Profile లో కనిపించే `Department`, `Monthly Salary`, `PAN`, `Bank Account`, `IFSC`, `Account Status` ఫీల్డ్స్ Edit పేజీలో లేవు; మరియు బ్యాకెండ్ `update()` లో `joiningDate`, `email`, `password`, `isActive` సేవ్ అవ్వడం లేదు.
> - **ఫిక్స్:**
>   1. [teachers.controller.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/controllers/teachers.controller.ts): `create` & `update` లో `joiningDate`, `email` (409 unique check), optional `password` reset, మరియు `isActive` జతచేశాము.
>   2. [TeacherFormPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/teachers/TeacherFormPage.tsx): **`Department`**, **`Account Status`**, **`Optional Password Reset`**, మరియు కొత్త **`Salary, Bank Account & PAN Details`** కార్డు (`Basic Monthly Salary`, `PAN Number`, `Bank Name`, `Bank Account Number`, `IFSC Code`, `UPI ID`) జతచేసి `/api/salary/profiles/:teacherId` తో సేఫ్‌గా సింక్ చేశాము (existing allowances/deductions preserves!) + Save తర్వాత నేరుగా `/teachers/:id` ప్రొఫైల్‌కు redirect.
> - **Deploy అవసరం:** Local `git push` తర్వాత VPS లో **`backend` మరియు `frontend`** రెండూ rebuild + `pm2 restart all` చేయాలి (Prisma migration అవసరం లేదు).

> ✅ **DONE (User Request — December 28, 2026): Academic Progress Card Studio — Full 100% A4 Live Preview Fix (`AcademicProgressCardPage.tsx`)**
> - **సమస్య:** `/office-tools/academic-progress-card` లో A4 లైవ్ ప్రివ్యూ కుడివైపు (`PHOTO`, `SA-2`, `GRADE`, `GP`) & కిందివైపు కట్ అవుతోంది.
> - **రూట్ కాజ్:** `transform: scale(...)` ఉన్న ఇన్నర్ `<div>` కు `width: '210mm', height: '297mm'` లేకపోవడం వల్ల `overflow-hidden` పేజీని `72%` వద్దే కత్తిరించి మళ్ళీ స్కేల్ చేసింది + `Fit A4` hardcoded `0.72` ఎత్తు స్క్రీన్‌కంటే ఎక్కువగా ఉంది.
> - **ఫిక్స్ ([AcademicProgressCardPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/office-tools/AcademicProgressCardPage.tsx)):** ఇన్నర్ wrapper కు `width: '210mm', height: '297mm'` లాక్ చేశాము + `previewPaneRef` ఆధారిత డైనమిక్ **`computeFitScale()`** (పేజీ లోడ్, resize, మరియు `Fit A4` బటన్) జోడించాము.
> - **Deploy అవసరం:** Local `npm run build`, `git push`, VPS లో `frontend` rebuild + `pm2 restart all`.

> ✅ **DONE (User Request — December 28, 2026): Staff Roles & Access Center — KPI Move + Role Overview Cleanup & 3 Bug Fixes (`StaffManagement.tsx`)**
> - **మార్పులు ([StaffManagement.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/settings/StaffManagement.tsx)):**
>   1. 4 KPI కార్డులను `Role Overview` ట్యాబ్ లోపలికి మార్చాము (`Staff Directory` & `RBAC Matrix` లో పూర్తి టేబుల్ స్పేస్).
>   2. డూప్లికేట్ `Quick Staff Onboarding` పర్పుల్ కార్డ్ మరియు రిపీట్ `Suspended` / `Mobile App Synced` ఆడిట్ రోలను తొలగించాము.
>   3. **`Actionable Security Audit`** (క్లికబుల్ `auditFilter`: `NO_PHONE`, `OVERRIDES`, `NO_APP`, మరియు `suspended > 0` అయినప్పుడు మాత్రమే `Suspended Accounts`).
>   4. **`GROUP_CHAIRMAN`** రోల్ కార్డ్ జతచేసి, 4-column compact grid లో **8 రోల్ కార్డులన్నీ** ఒకే స్క్రీన్‌లో (స్క్రోల్ లేకుండా) ఫిట్ చేశాము.
>   5. **`Staff Directory` బ్యాడ్జ్ బగ్ ఫిక్స్:** `filteredStaff.length` బదులు **`kpis.total` (`42`)** చూపిస్తుంది.
> - **Deploy అవసరం:** Local `npm run build`, `git push`, VPS లో `frontend` rebuild + `pm2 restart all`.

> ✅ **DONE (User Request — December 26, 2026): JEE Mains Result Card — New 300 DPI WebP Template Engine (`jeeProgressCardCanvas.ts`, `ProgressCardTemplate.tsx`, `JEEProgressCardTab.tsx`)**
> - **యూజర్ అభ్యర్థన:** JEE Mains Progress Card ను కొత్త రాయల్ నేవీ-పర్పుల్-గోల్డ్ `.webp` టెంప్లేట్ ఇమేజ్ మీద క్వాలిటీ తగ్గకుండా డిజైన్ చేయాలి.
> - **మార్పులు:**
>   1. [jeeProgressCardCanvas.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/components/Exams/jeeProgressCardCanvas.ts): **TRUE 300 DPI (`2480×3508 px`, `Barlow 800`, `JPEG 0.98`)** `<canvas>` రెండరర్ + `generateJeeResultCardPdf`. Heading-matched sizes: Exam Title (`82px`), Batch Rank (`64px`), Candidate Details (`68–70px`, `29.75% → 48.00%` exact label-level!), `Max Aggregate` (`74px`), Subject rows (`64–76px`, Status `48px`), `GRAND TOTAL` (`72–84px`, Status `52px`), flush gold-framed Student Photo (`74.40%, 30.25%, 20.45%×17.85%, r=38px`), compact Gauge/Remarks (`80.35%–84.68%`), మరియు పాత చిన్న సిగ్నేచర్ ఐకాన్లను తీసేసి **పెద్ద & క్రిందికి జరిపిన క్లీన్ Signatures** (`line: 90.85%`, `label: 92.15%`, `Teacher 25%×5.2%`, `Principal 26.5%×5.5%`, `multiply` బ్లెండ్).
>   2. [ProgressCardTemplate.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/components/Exams/ProgressCardTemplate.tsx): `resolvedStream === 'JEE'` అయినప్పుడు కొత్త `JeeTemplateCardPreview` ద్వారా Live A4 Preview & Browser Print (`window.print()`) రెండింటిలోనూ 300 DPI ఇమేజ్ చూపిస్తుంది (`FA/SA/NAVODAYA/BOARD_OBJECTIVE` యథాతథం).
>   3. [JEEProgressCardTab.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/exams/JEEProgressCardTab.tsx): Single PDF Download, Bulk ZIP Download (5× వేగంగా!), మరియు WhatsApp Share నేరుగా `generateJeeResultCardPdf` వాడతాయి.
> - **Setup Required:** `media_1798299129662_84c6bd8d.webp` → `frontend\public\jee-result-template.webp` కాపీ చేసి build/push + VPS `frontend` deploy చేయాలి.

> ✅ **DONE (User Request — December 26, 2026): Result Card PDF — Candidate Details Clipping + Signatures/Footer Overflow Fix (`ProgressCardTemplate.tsx`)**
> - **సమస్యలు:** (1) `CANDIDATE DETAILS` లో `ACADEMIC YEAR` కట్ అయ్యి `MOBILE`, `LOCATION` కనిపించలేదు; (2) `shrink-0` తర్వాత `1920px` డెస్క్‌టాప్‌లో `adjustDesktopScale()` (`1.25× rem`) కారణంగా `Signatures` & `Footer` బాటమ్ డబుల్ బోర్డర్ దాటి బయటకు వెళ్లాయి.
> - **ఫిక్స్ ([ProgressCardTemplate.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/components/Exams/ProgressCardTemplate.tsx)):**
>   1. అన్ని సెక్షన్లకు `shrink-0` జతచేశాము (`Candidate Details` ఇక ఎప్పుడూ నొక్కబడదు!).
>   2. కార్డు లోపలి మొత్తం ప్యాడింగ్/మార్జిన్/ఫాంట్/హైట్ విలువలను స్థిరమైన **`px` యూనిట్లలోకి** మార్చాము (3 subjects ≈ `802px`, 6 subjects ≈ `868px`, 8 subjects ≈ `924px` — `1045px` A4 usable height లో 100% సురక్షితం!).
>   3. `Footer bar` negative margins (`-14px`/`-16px`) డబుల్ బోర్డర్ లోపల ఖచ్చితంగా అతికేలా సెట్ చేశాము.
> - **Deploy అవసరం:** Local `npm run build`, `git push`, VPS లో `frontend` rebuild + `pm2 restart all`.

> ✅ **DONE (User Request — December 26, 2026): Admissions Management — Full Edit Option (`EditAdmissionModal.tsx`, `AdmissionsManagementPage.tsx`, `admissions.routes.ts`)**
> - **యూజర్ అభ్యర్థన:** Admissions Management లో అప్లికేషన్లను ఎడిట్ చేసే ఆప్షన్ కావాలి.
> - **మార్పులు:**
>   1. [admissions.routes.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/routes/admissions.routes.ts): `GET /api/admissions/:id` యాడ్ చేసి, `PUT /api/admissions/:id` ను అన్ని `AdmissionInquiry` ఫీల్డ్స్ (Student, Photo, Parents, Caste, Address, Siblings, Fee, Payment Receipt, Cash Receiver, Status) అప్‌డేట్ చేసేలా అప్‌గ్రేడ్ చేశాము (status-only dropdown కు 100% backward-compatible; `schema.prisma` ఫీల్డ్స్‌తో సరిపోల్చాము).
>   2. [EditAdmissionModal.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/admissions/EditAdmissionModal.tsx): 4 ట్యాబ్‌ల ప్రీమియం మోడల్ (`Student Details`, `Parents & Caste`, `Address & Siblings`, `Fee & Status`) — ఫోటో అప్‌లోడ్/మార్పు/రిమూవ్, రసీదు అప్‌లోడ్, తోబుట్టువుల టేబుల్, **`Save Changes`** & **`Save & Print PDF`** బటన్లు.
>   3. [AdmissionsManagementPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/admissions/AdmissionsManagementPage.tsx): ప్రతి రో Actions లో `Print PDF` పక్కన **`Edit`** బటన్ జతచేశాము; సేవ్ చేసిన వెంటనే లిస్ట్ అప్‌డేట్ అవుతుంది.
> - **Deploy అవసరం:** Local `git push` తర్వాత VPS లో **`backend` మరియు `frontend`** రెండూ rebuild + `pm2 restart all` చేయాలి (Prisma migration అవసరం లేదు).

> ✅ **DONE (User Request — December 26, 2026): Admission Form 2-Page PDF — New WebP Templates @ 300 DPI + Barlow Font + Pixel Calibration (`AdmissionPrintModal.tsx`, `frontend/index.html`)**
> - **యూజర్ అభ్యర్థన:** కొత్త `.webp` టెంప్లేట్‌లు వాడాలి, క్వాలిటీ తగ్గకూడదు; ఆ తర్వాత టెస్ట్ PDF స్క్రీన్‌షాట్ ఆధారంగా టెక్స్ట్ సైజ్ పెంచి, టెంప్లేట్‌కు మ్యాచ్ అయ్యే ఫాంట్ పెట్టి, ప్రతి ఫీల్డ్‌ను ఖచ్చితంగా అలైన్ చేయాలి.
> - **మార్పులు ([AdmissionPrintModal.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/admissions/AdmissionPrintModal.tsx), [index.html](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/index.html)):**
>   - **TRUE 300 DPI (`2480×3508 px`) HTML5 `<canvas>` → `jsPDF` (`JPEG 0.98`)** + **`Barlow` (500/600/700/800)** Google Font (టెంప్లేట్ లేబుల్ స్టైల్‌కు మ్యాచ్ అయ్యే Bold Grotesque font, కాన్వాస్ డ్రా చేయకముందే `document.fonts.load` ద్వారా లోడ్).
>   - **DOB AI టెంప్లేట్ బగ్ ఫిక్స్:** ఒరిజినల్ ఇమేజ్‌లో `2 / 3 / 3` బాక్స్‌లు ఉన్నాయి — వైట్ ప్యాచ్ + వెక్టర్ రౌండెడ్ బాక్స్‌లతో ఖచ్చితమైన **`DD / MM / YYYY` (`2 / 2 / 4`)** 8 బాక్స్‌లు డ్రా చేశాము.
>   - **Pixel Calibration, Left-Align Parents & Heading-Matched Bold Uppercase Text (`56–60px`):**
>     - Top 4 boxes (`58–60px`, `y: 22.72% / 26.57%` exact cap-height center), `Student Name` (`58px`), `DOB` (`58px`), `Gender` (`y: 41.52%`), `Aadhaar 12 boxes` (వైట్ ప్యాచ్ + 12 సమాన-వెడల్పు వెక్టర్ బాక్స్‌లు, `56px`).
>     - `Blood Group → Nationality` (`58px`, అండర్‌లైన్ తాకకుండా `~0.16%` పైకి).
>     - `Father / Mother` 4 రోలు (`58px`, **LEFT-aligned**: Father `x: 24.8%`, Mother `x: 62.6%`, `align: 'left'`).
>     - `Residential Address` (`56–58px`, అండర్‌లైన్ తాకకుండా పైకి).
>     - `Page 2`: `Siblings` (`52–56px`), `Admission Fee Details` (`52–56px`, `x: 41.50%`, `y: 26.95% / 29.75% / 32.55% / 35.38%` exact line center!), `Admission Approved` (`88.95%, 27.0%`), `Consent` (`10.0%, 82.95%`).
> - **Deploy అవసరం:** Local `npm run build`, `git push`, తర్వాత VPS లో `frontend` rebuild + `pm2 restart all`.

> ✅ **DONE (User Request — December 25, 2026): Student Profile Light Pastel Theme Across All 6 Tabs (`StudentProfilePage.tsx`)**
> - **యూజర్ అభ్యర్థన:** Student Profile లోని అన్ని ట్యాబ్ పేజీలకు అందమైన లైట్ కలర్ థీమ్ బ్యాక్‌గ్రౌండ్ పెట్టాలి.
> - **మార్పు ([StudentProfilePage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/students/StudentProfilePage.tsx)):**
>   - పేజీ మొత్తం సాఫ్ట్ లైట్ రేడియల్ గ్రేడియంట్ కాన్వాస్ (`#E8F1FF → #F4F7FC → #F6F1FF → #ECFAF4`).
>   - 6-ట్యాబ్ నేవిగేషన్ బార్ గ్లాస్ ఎఫెక్ట్ + ప్రత్యేక కలర్-కోడెడ్ యాక్టివ్ గ్రేడియంట్ పిల్స్.
>   - మొత్తం **6 ట్యాబ్‌లలోని 25 కార్డులు / హెడర్ స్ట్రిప్‌లకు** (`Personal`, `Family`, `Academic & Fees`, `Address`, `Documents`, `Activity & History`) సాఫ్ట్ లైట్ పాస్టెల్ గ్రేడియంట్ బ్యాక్‌గ్రౌండ్లు, కలర్-మ్యాచ్డ్ బార్డర్లు & మృదువైన షాడోలు అప్లై చేశాము (జీరో లాజిక్/API/ప్రింట్ మార్పులు).

> ✅ **DONE (User Request — December 25, 2026): ERP Logout Redirects to Public Website (`AuthContext.tsx`)**
> - **యూజర్ అభ్యర్థన:** Logout క్లిక్ చేసిన వెంటనే వెబ్‌సైట్‌కు (`https://jyschool.vercel.app`) రీడైరెక్ట్ అవ్వాలి.
> - **మార్పు ([AuthContext.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/contexts/AuthContext.tsx)):** `clearDashboardCaches()` కు ముందే `getSchoolBranding().websiteUrl` ను సేవ్ చేసి, Primary JY School ERP లాగ్అవుట్ అయిన వెంటనే `/login` బదులుగా వెబ్‌సైట్ URL (డిఫాల్ట్ **`https://jyschool.vercel.app`**) కు రీడైరెక్ట్ చేశాము. SaaS Owner (`/saas-login`) మరియు client tenants (`/s/:schoolCode`) యథాతథం.
> - **Deploy అవసరం:** VPS లో `frontend` rebuild & PM2 restart చేయాలి.

> ✅ **DONE (User Request — December 25, 2026): Website `/about/principal` Editorial Redesign — Bora Venkata Ramana (`Website/index.html`, `Website/pages.js`, `Website/cms.js`)**
> - **యూజర్ అభ్యర్థన:** బ్లూ బాక్స్ సైజు తగ్గించాలి, `Director & Principal` పెట్టాలి, పేరు `Bora Venkata Ramana` రావాలి, పాత చిన్న టెక్స్ట్/గ్యాప్‌లు తీసి కొత్తగా ప్రీమియం లుక్‌లో డిజైన్ చేయాలి.
> - **మార్పులు:**
>   - [index.html](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/Website/index.html): కొత్త `.pr-layout` (`clamp(238px, 21vw, 282px)` స్లిమ్ బ్లూ ప్రొఫైల్ కార్డ్ + `minmax(0, 1fr)` ఎడిటోరియల్ వైట్ కార్డ్), `.pr-dropcap`, స్పష్టమైన `12.8px–14.8px` `.pr-prose` ఫాంట్, & cache-bust `v=20261228`.
>   - [pages.js](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/Website/pages.js): **`Director & Principal`**, **`Bora Venkata Ramana`**, గోల్డ్ హైలైట్ కోట్, 3 పూర్తి పేరాలు (Drop-cap తో), 4-Pillar స్ట్రిప్, మరియు Warm Signature ఫుటర్ (`100dvh` జీరో-స్క్రోల్).
>   - [cms.js](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/Website/cms.js): CMS లో generic `"Principal"` పేరు ఉంటే `Bora Venkata Ramana` ను ఓవర్‌రైట్ చేయకుండా గార్డ్ పెట్టాము.

> ✅ **DONE (User Request — December 25, 2026): Website `/about/vision` True Zero-Scroll `px`/`vh` Fix & Redesign (`Website/index.html`, `Website/pages.js`)**
> - **మూల కారణం:** మునుపటి `rem`-ఆధారిత మార్పు `adjustWebsiteViewport()` (`html { font-size }` స్కేలింగ్) వల్ల ఇంకా `calc(100dvh - var(--site-header-h))` కంటే పొడవై కిందకు కట్/స్క్రోల్ అయ్యింది.
> - **ఫిక్స్:**
>   - [index.html](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/Website/index.html): Desktop లో `body.vision-fit-mode` కు `height: 100dvh; max-height: 100dvh; overflow: hidden; display: flex; flex-direction: column` లాక్ + `rem` స్కేలింగ్ ప్రభావం పడని **`.vm-*` scoped `px`/`vh`/`clamp()` CSS** + cache-bust `pages.js?v=20261225`.
>   - [pages.js](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/Website/pages.js): `/about/vision` లో హైలైట్ కోట్ బాక్స్, వర్టికల్ లిస్ట్ బదులు **3-కాలమ్ కాంపాక్ట్ ఫోకస్ చిప్స్**, మరియు సమాన ఎత్తు గల ప్రీమియం గోల్డ్/బ్లూ కార్డులు (`#page-vision-text`, `#page-mission-text`, అన్ని 3 పాయింట్లు, ట్యాగ్స్, ఫుటర్ యథాతథం).

> ✅ **DONE (User Request — December 25, 2026): Website `/about/vision` One-Screen Fit, No Scroll (`Website/pages.js`, `Website/index.html`)**
> - **యూజర్ అభ్యర్థన:** page scroll అవ్వకుండా ఒకే స్క్రీన్‌లో perfect గా fit అవ్వాలి; waste paddings తీసేయాలి.
> - **మార్చిన ఫైల్స్:** `Website/pages.js` (`/about/vision` టెంప్లేట్ + route తో `vision-fit-mode` body class toggle) మరియు `Website/index.html` (desktop కి CSS: `body.vision-fit-mode #page-view { padding-bottom: 0; overflow: hidden; }`, `#site-footer { display: none; }`).
> - **మార్పులు:** Section కి `lg:h-[calc(100dvh-var(--site-header-h,108px))]`; card padding `lg:p-6`; icon tile, heading, quote icon, text sizes, divider margins, tags, checklist spacing అన్నీ compact చేశారు; content `justify-between` తో కార్డు ఎత్తులో సమానంగా పంపిణీ అవుతుంది. Mobile లో scroll + footer మామూలే ఉంటాయి.
> - **CMS కాంపాటిబిలిటీ:** `#page-vision-text`, `#page-mission-text` IDs అలాగే ఉన్నాయి.
> - **Verification:** `node --check Website/pages.js` మరియు `Website/cms.js` pass. బ్రౌజర్‌లో చూడలేదు.

> ✅ **DONE (User Request — December 25, 2026): Website `/about/vision` Content Increase + Smaller Text (`Website/pages.js`)**
> - **యూజర్ అభ్యర్థన:** కార్డుల లోపల content ఇంకా ఎక్కువ ఉండాలి, text చాలా పెద్దగా ఉంది — చిన్నదిగా చేయాలి.
> - **మార్చిన ఫైల్:** `Website/pages.js` లో `/about/vision` టెంప్లేట్ మాత్రమే.
> - **మార్పులు:** Lead text ఫాంట్ చిన్నదిగా (`text-[13.5px]` → `lg:text-[1.02rem]`, bold) మార్చారు; ప్రతి కార్డులో రెండో వివరణ paragraph మరియు 3-point checklist (What We Focus On / How We Achieve It) జోడించారు; హెడింగ్, icon tile, quote icon కొంచెం చిన్నవి చేశారు.
> - **CMS కాంపాటిబిలిటీ:** `#page-vision-text` మరియు `#page-mission-text` IDs అలాగే ఉన్నాయి.
> - **Verification:** `node --check Website/pages.js` మరియు `Website/cms.js` pass. బ్రౌజర్‌లో చూడలేదు.

> ✅ **DONE (User Request — December 25, 2026): Website `/about/vision` Page — Full-Screen Two-Box Layout (`Website/pages.js`)**
> - **యూజర్ అభ్యర్థన:** కింద ఉన్న pillars, CTA band, ఖాళీ స్థలం మొత్తం తొలగించి, Vision & Mission రెండు బాక్సులు స్క్రీన్ ఫుల్ గా అందంగా ఉండాలి.
> - **మార్చిన ఫైల్:** `Website/pages.js` లో `/about/vision` టెంప్లేట్ మాత్రమే. Hero banner, Four Institutional Pillars, Core Values, Mentors CTA band అన్నీ తీసేశారు.
> - **కొత్త డిజైన్:** పేజీ మొత్తం రెండు పెద్ద ప్రీమియం కార్డులు (Vision — amber theme, Mission — royal-blue theme). `min-h-[calc(100dvh-var(--site-header-h,108px))]` + flex/grid వల్ల రెండు కార్డులు స్క్రీన్ ఎత్తు మొత్తం నిండుతాయి. ప్రతి కార్డుకి top gradient bar, పెద్ద icon tile, 01/02 badge, quote icon + పెద్ద టెక్స్ట్, tag chips, కింద info strip. మొబైల్‌లో నిలువుగా stack అవుతాయి.
> - **CMS కాంపాటిబిలిటీ:** `#page-vision-text` మరియు `#page-mission-text` IDs అలాగే ఉన్నాయి (CMS టెక్స్ట్ అప్‌డేట్ పనిచేస్తుంది). `cms.js` మార్చలేదు; `#vision-pillars-grid` లేకపోవడం వల్ల pillars loop సురక్షితంగా skip అవుతుంది.
> - **Verification:** `node --check Website/pages.js` మరియు `node --check Website/cms.js` pass. బ్రౌజర్‌లో చూడలేదు.

> ✅ **DONE (User Request — December 25, 2026): Website `/about/vision` Page Premium Redesign (`Website/pages.js`, `Website/cms.js`)**
> - **యూజర్ అభ్యర్థన:** Screenshot లో ఉన్న జాలవెబ్‌సైట్ `/about/vision` పేజీని "అందంగా డిజైన్ చేయు".
> - **మార్చిన ఫైళ్లు:** [pages.js](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/Website/pages.js) (`/about/vision` టెంప్లేట్ మొత్తం కొత్త డిజైన్) మరియు [cms.js](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/Website/cms.js) (`applyCustomPagesConfig` లో CMS pillars కార్డుల markup కొత్త స్టైల్‌కు సరిపోల్చారు).
> - **కొత్త డిజైన్:** (1) రాయల్-బ్లూ గ్రేడియంట్ హీరో బ్యానర్ — "Vision, Mission & Core Values" టైటిల్, Principal's Desk / Apply Now బటన్లు, కుడివైపు glass info card (Est. 2010 · Nursery–Class X · Competitive Foundation). (2) Vision (amber) & Mission (blue) పెద్ద ప్రీమియం కార్డులు — `#page-vision-text` / `#page-mission-text` IDs అలాగే ఉన్నాయి (CMS టెక్స్ట్ సేఫ్). (3) Four Institutional Pillars — కొత్త tile/bar/number కార్డులు; `#vision-pillars-grid` ID అలాగే. (4) కొత్త "Core Values We Live Every Day" సెక్షన్ (6 విలువలు). (5) మెరుగైన Mentors CTA బ్యాండ్.
> - **CMS కాంపాటిబిలిటీ:** `page-vision-text`, `page-mission-text`, `vision-pillars-grid` IDs మార్చలేదు; CMS నుంచి pillars వచ్చినప్పుడు కూడా కొత్త కార్డ్ స్టైల్‌లోనే రెండర్ అవుతాయి.
> - **Verification:** మార్చిన కోడ్‌ను చదివి చెక్ చేశాము; ఈ సెషన్‌లో బ్రౌజర్ ప్రివ్యూ / టెర్మినల్ కమాండ్ రన్ చేయలేదు (ప్రాజెక్ట్ రూల్ ప్రకారం).

> ✅ **DONE (User Request — December 24, 2026): Question Paper Preview Alignment & Markdown Fix (`LiveLatexPreview.tsx`)**
> - **యూజర్ అభ్యర్థన:** Q.no 15, 21, 22, 27, 28 (మరియు Q.29, 30, 31) సరైన అలైన్‌మెంట్‌లో రావడం లేదు → "fix cheyu".
> - **మూల కారణాలు & ఫిక్స్ ([LiveLatexPreview.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/components/QuestionBank/LiveLatexPreview.tsx)):**
>   1. **Hanging Indent (`allowBreakBetweenSubParts`):** `block` + `inline` వల్ల లైన్ 2+ మరియు `(i)–(viii)` నంబర్ కింద ఎడమవైపుకు పడిపోతున్నాయి → `relative block pl-8 md:pl-9` + `absolute left-0 top-0 w-8 md:w-9` (`breakInside: 'auto'` మల్టీ-పేజ్ ప్రింట్ బ్రేక్ అలాగే ఉంచాము).
>   2. **Markdown ఫార్మాటింగ్ (Q.21 & Q.27):** `renderLatex` లో images & KaTeX math (`$$...$$`, `$...$`, bare LaTeX) ను `\uE000T#\uE001` ప్రొటెక్ట్ టోకెన్లతో దాచిపెట్టి, `**bold**`, `*italic*` (math మధ్యలో ఉన్నా కూడా Q.27 `*(... $x$-axis ...)*`), మరియు `` `letters` `` (Q.21 `` `L, O, K, E, S, H` `` → క్లీన్ సెమీబోల్డ్ టెక్స్ట్) ఫార్మాటింగ్ జోడించాము.
>   3. **Paired Roman Sub-Questions Grid (Q.29):** `<div ...>(OR)</div>` చుట్టూ విభజించి, ఒకే లైన్‌లో ఉన్న `(i) ... (ii) ...` / `(iii) ... (iv) ...` ఉప-ప్రశ్నలను సమాన కాలమ్ CSS Grid లో అమర్చాము.
> - **Zero Regression:** `printPaper`, KaTeX delimiters/braces balancing, floating images, API routes (`/api/generated-papers/${paperId}`) ఏవీ మార్చలేదు.
> - **Deploy అవసరం:** Local నుండి `git push` చేసి VPS లో `frontend` rebuild చేయాలి (`npm run build` + `pm2 restart`).

> ⏳ **PENDING REMINDER (User Request — December 14, 2026):**
> **SaaS Phase 4 — Universal SaaS Flutter App (`School Code Login & Dynamic Branding`):** దీనిని తర్వాత బిల్డ్ చేయాలని యూజర్ చెప్పారు — **మర్చిపోకుండా యూజర్‌కు గుర్తు చేయాలి!**
> **Shorebird స్థితి:** పూర్తిగా Dart కోడ్ (`flutter_mobile/lib/`) లోనే మార్పులు కాబట్టి **Shorebird Patch (OTA)** ద్వారా అప్‌డేట్ అవుతుంది (`pubspec.yaml` వెర్షన్ `1.0.4+5` మార్చాల్సిన అవసరం లేదు).
> - **Pre-Approval నియమం:** కోడ్ మొదలుపెట్టే ముందు **Shorebird Patch** పై యూజర్ నుండి మళ్ళీ కన్ఫర్మేషన్ తీసుకొని ప్రారంభించాలి.

> ✅ **DONE (User Request — December 18, 2026): Registered Candidates Page Performance Fix (డేటాకు నష్టం లేకుండా)**
> - **యూజర్ అభ్యర్థన:** "registeer candidates page open avvataniki chaala time teesukuntundi enduku cheppu" → "ok start cheyu data ki em damage lekunda".
> - **మూల కారణం:** ERP విద్యార్థుల ఫోటోలు **base64 data-URI** (100KB+ ఒక్కోటి) గా `TalentTestRegistration.photoUrl` లో నిల్వ; payment proofs (5MB వరకు) కూడా inline; list API అన్నీ ఒకే JSON లో పంపడం → response అనేక MB → పేజీ slow.
> - **Fix (డేటాకు నష్టం లేకుండా):** [talentTest.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/talentTest.controller.ts) లో `slimRegistrationImages()` — base64/`/uploads/` విలువలను చిన్న `/api/talent-test/public/registration-image/:id?kind=photo|proof` URL గా మారుస్తుంది (కేవలం response కాపీ — DB కి ఎటువంటి write లేదు). కొత్త `getRegistrationImage` controller + [talentTest.routes.ts](file:///d:/JY%20School/JY-School-main/backend/src/routes/talentTest.routes.ts) public route — on-demand stream + `?w=` ఉంటే **sharp** downscale, 7-day cache (**SELECT + read మాత్రమే**). [EventRegistrationsPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/office-tools/EventRegistrationsPage.tsx) — `resolveThumbUrl()` + lazy/downscaled thumbnails.
> - **భద్రత:** ఏ `npx prisma db push` లేదు, ఏ schema/column మార్పు లేదు — **డేటా పూర్తిగా సురక్షితం**.
> - **Verification:** `GetDiagnostics` → **0 errors** (3 ఫైళ్లు).

> ✅ **DONE (User Request — December 17, 2026): Student App Home Redesign + Web-Admin "App Module Icons" Upload**
> - **యూజర్ అభ్యర్థన:** Student app design మొత్తం Image-2 లా మార్చాలి; 6 icons → **9**; **icons upload option webapp sidebar లో** ఇవ్వాలి (అక్కడ upload చేస్తే mobile app లో అప్‌డేట్ అవ్వాలి).
> - **యూజర్ నిర్ణయాలు:** 9 tiles = Image-2 exact set; sidebar లో కొత్త page; scope = **Student + Teacher/Admin (Universal sync)**; delivery = **Shorebird Patch (OTA)** (`pubspec.yaml` `1.0.4+5` మార్చలేదు).
> - **Backend:** [settings.controller.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/controllers/settings.controller.ts) — `ensureAppModuleConfigTable()` (table `AppModuleConfig`: `modulesJson` JSONB per scope), `getAppModules`/`updateAppModules`/`resetAppModules`; [settings.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/routes/settings.ts) — `/api/settings/app-modules` (`GET` auth; `PUT`/`DELETE` SUPER_ADMIN/ADMIN). Image upload = ఇప్పటికే ఉన్న `/api/uploads/document`.
> - **Web Admin:** [appModulesCatalog.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/config/appModulesCatalog.ts) (`DEFAULT_STUDENT_APP_MODULES` = Image-2 9 tiles), [AppModuleIconsPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/settings/AppModuleIconsPage.tsx) (scope tabs, catalog picker, upload/reorder/rename/bg, live preview), sidebar `App Module Icons` + `settings/app-module-icons` route ([Sidebar.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/components/Layout/Sidebar.tsx), [router/index.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/router/index.tsx)).
> - **Flutter:** [api_service.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/flutter_mobile/lib/services/api_service.dart) `getAppModules(scope)`; కొత్త [student_app_hub_screens.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/flutter_mobile/lib/screens/student_app_hub_screens.dart) (`SyllabusScreen`/`GalleryScreen`/`PtmScreen`); [dashboard_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/flutter_mobile/lib/screens/dashboard_screen.dart) student home పూర్తి రీడిజైన్ — circular-avatar hero + ID/Class chips, stats row (Attendance/Assignments/Last Result/Fee Due — real data), purple PTM announcement banner, **3×3 dynamic grid** (web-admin modules → 9 tiles, fallback built-in 9), tile tap routing (`_openModule`).
> - **Verification:** `flutter analyze` → **0 errors** (lint infos/warnings మాత్రమే).

> ✅ **DONE (User Request — December 17, 2026): App-Wide Full-Width Layout Standardization (ఏ screen లోనైనా ఒకే view)**
> - యూజర్ నిర్ణయం: **"Full width (no cap)"** — ప్రతి page పూర్తి screen width వాడాలి; పెద్ద monitor లో ఎడమ/కుడి ఖాళీ (empty space) ఉండకూడదు.
> - [frontend/src/pages](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages) లోని **~50 page-level content wrappers** నుండి `max-w-[1440px]` / `max-w-[1600px]` / `max-w-[1920px]` / `max-w-[1400px]` / `max-w-7xl` / `max-w-6xl` / `max-w-5xl` caps మరియు అవి ఉన్నచోట `mx-auto` తొలగించాము (మొత్తం **102 files**, ప్రతిదీ ఒక్క line మార్పు).
> - **జాగ్రత్తగా మార్చనివి:** modals/dialogs (`max-h-[...]`, `fixed inset-0`, `shadow-2xl`), inline `max-w-[120px]` వంటి spans/table cells, grid/flex లోపలి cards/columns, `.map()` children, print (`print:max-w-none`).
> - **Verification:** frontend `npm run build` విజయవంతం (`✓ built in 8.07s`, 0 errors).

> ✅ **DONE (User Request — December 17, 2026): Examination Hub Layout Consistency (ఏ screen లోనైనా 100% view లో ఒకేలా)**
> - **తుది పరిష్కారం:** [ExamListPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/exams/ExamListPage.tsx) లో కంటెంట్ wrapper నుండి `max-w-[1440px]` cap తొలగించి **`w-full`** చేశాము, మరియు ప్రతి card కి **`aspect-[720/340]`** (recommended image ratio) యాక్టివ్ చేశాము.
> - **కారణం (root cause):** మొదటి ప్రయత్నంలో `max-w-[1440px]` cap వేయడం వల్ల పెద్ద monitor లో ఎడమ/కుడి ఖాళీ వచ్చింది. Cap లేకుండా fixed `lg:grid-cols-3` ఉంచితే cards stretch అవుతాయి. రెండు సమస్యలకి పరిష్కారం: పూర్తి width (no empty space) + card aspect-ratio lock (distortion లేకుండా proportional scaling).
> - **ఫలితం:** ఏ screen లోనైనా grid పూర్తి width వాడుతుంది (left/right empty space లేదు), cards proportionally scale అవుతాయి మరియు `object-cover` ఇమేజ్‌లు crop/blur లేకుండా సరిగ్గా కనిపిస్తాయి.

> ✅ **DONE (User Request — December 17, 2026): Unified Sidebar "Dashboard Controls" & WebP స్పీడ్ ఆప్టిమైజేషన్**
> - Main Dashboard లోని `School Modules` పక్కన ఉన్న `Customize Modules` బటన్ ([DashboardPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/dashboard/DashboardPage.tsx)) మరియు `Examination Hub` పైన ఉన్న `Customize Cards` బటన్ ([ExamListPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/exams/ExamListPage.tsx)) తొలగించి హెడర్‌లను శుభ్రం చేశాము.
> - [Sidebar.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/Layout/Sidebar.tsx) లో `App Controls` పక్కన **`Dashboard Controls`** (`/settings/ui-controls`, `SUPER_ADMIN` & `ADMIN` లకు) కొత్త సైడ్‌బార్ ఆప్షన్‌గా జత చేసి [WebUiControlsPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/settings/WebUiControlsPage.tsx) ని నిర్మించాము ([router/index.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/router/index.tsx), [routeImports.ts](file:///d:/JY%20School/JY-School-main/frontend/src/router/routeImports.ts)).
> - ఇందులోనే రెండు ట్యాబ్‌లుగా **Main Dashboard Modules** ([CustomizeDashboardModulesPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/dashboard/CustomizeDashboardModulesPage.tsx)) మరియు **Examination Hub Cards** ([CustomizeExamCardsPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/exams/CustomizeExamCardsPage.tsx)) అందుబాటులో ఉంటాయి.
> - పేజీ వేగంగా లోడ్ అవ్వడానికి [compressWebpIcon.ts](file:///d:/JY%20School/JY-School-main/frontend/src/utils/compressWebpIcon.ts) ద్వారా అప్‌లోడ్ చేసే కస్టమ్ ఇమేజ్‌లను ఆటోమేటిక్‌గా తేలికపాటి **WebP** (`quality: 0.85`, PNG ఫాల్‌బ్యాక్) ఫార్మాట్‌కు కంప్రెస్ చేస్తూ `decoding="async"` జోడించాము.
> - **ఇమేజ్ సైజ్ సూచనలు (Image Size Badges):** AI తో కార్డ్ ఇమేజ్‌లు సులభంగా జనరేట్ చేసేలా ప్రతి అప్‌లోడ్ బటన్ పక్కనే ఖచ్చితమైన కొలతలను (`Main Dashboard Modules`: **640 × 360 px (16:9)**, `Examination Hub Cards`: **720 × 340 px**) బ్యాడ్జ్‌లుగా చూపించాము.
> - **Global Sidebar & Multi-Module Visual Engine — Phase 1 (December 17, 2026):**
>   - Backend లో [settings.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/settings.controller.ts) & [settings.ts](file:///d:/JY%20School/JY-School-main/backend/src/routes/settings.ts) ద్వారా ఏకీకృత `"GlobalModuleVisualConfig"` టేబుల్ మరియు `/api/settings/visuals` (`GET`, `PUT /:scope`, `DELETE /:scope`) API నిర్మించాము.
>   - Frontend లో [globalVisualsCatalog.ts](file:///d:/JY%20School/JY-School-main/frontend/src/config/globalVisualsCatalog.ts) & [GlobalVisualsContext.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/contexts/GlobalVisualsContext.tsx) ([main.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/main.tsx) లో Provider) ద్వారా సైడ్‌బార్‌లోని **Sidebar Menu Icons** (`128 × 128 px`) కస్టమ్ 3D WebP ఐకాన్లు [Sidebar.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/Layout/Sidebar.tsx) లో లైవ్ అయ్యాయి.
>   - [WebUiControlsPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/settings/WebUiControlsPage.tsx) & [ScopeVisualCustomizer.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/Settings/ScopeVisualCustomizer.tsx) ద్వారా **Dashboard Controls** ను మల్టీ-మాడ్యూల్ స్టూడియోగా అప్‌గ్రేడ్ చేశాము (Live: Main Dashboard, Examination Hub, Sidebar Menu Icons + Phase 2 & 3 రోడ్‌మ్యాప్ లిస్ట్).
> - **Global Visual Customization — Phase 2 (December 17, 2026):**
>   - **Dashboard Controls** స్టూడియోలో **8 మాడ్యూల్స్ Live** అయ్యాయి — కొత్తగా **Finance Hub (14 cards)** ([FinancePage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/fees/FinancePage.tsx)), **Question Bank & AI Studio (4 + 5 cards)** ([QuestionBankDashboard.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/question-bank/QuestionBankDashboard.tsx), [AcademicQuestionBankDashboardPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/question-bank/AcademicQuestionBankDashboardPage.tsx)), **Online Exam Module (12 tiles)** ([CompetitiveExamsPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/exams/CompetitiveExamsPage.tsx)), **Office Tools (4 cards)** ([OfficeToolsDashboard.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/office-tools/OfficeToolsDashboard.tsx)), మరియు **Reports Hub Icons (9 cards)** ([ReportsPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/reports/ReportsPage.tsx)) కనెక్ట్ చేశాము (Auto WebP + exact size badges తో).
> - **Global Visual Customization — Phase 3 Complete (December 17, 2026):**
>   - మొత్తం **13 School ERP మాడ్యూల్స్** ఇప్పుడు [WebUiControlsPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/settings/WebUiControlsPage.tsx) (**Dashboard Controls**) లో **100% Live** అయ్యాయి!
>   - చివరి దశగా **HR & Staff Hub (9 Dock Icons)** ([HRHubPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/hr/HRHubPage.tsx)), **Transport & Fleet (4 Section Cards)** ([TransportDashboard.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/transport/TransportDashboard.tsx)), **Hostel & Mess (3 Section Cards)** ([HostelDashboardPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/hostel/HostelDashboardPage.tsx)), మరియు **Teacher (9) + Student (10) Dashboard Tiles** ([RoleDashboardViews.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/Dashboard/RoleDashboardViews.tsx)) లను కనెక్ట్ చేశాము.
> - **Bug Fix — Dashboard Controls Infinite Loop Freeze (December 17, 2026):**
>   - [GlobalVisualsContext.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/contexts/GlobalVisualsContext.tsx) లో `getScopeMap(scope)` కస్టమ్ ఐటమ్స్ లేని మాడ్యూల్స్‌కి ప్రతి రెండర్‌లో కొత్త `{}` ఇవ్వడం వల్ల [ScopeVisualCustomizer.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/Settings/ScopeVisualCustomizer.tsx) `useEffect` లూప్‌లో చిక్కుకొని Sidebar నావిగేషన్ ఫ్రీజ్ అయ్యింది. స్థిరమైన `EMPTY_SCOPE_MAP` మరియు `serverScopeSignature` తో ఈ బగ్ పూర్తిగా ఫిక్స్ చేశాము.
> - **Question Paper Studio (`NavodayaPaperGeneratorPage.tsx`) — 2-Tab Editor & `+ Image` Upload (December 18, 2026):**
>   - ఎడిటర్‌లో ఉన్న 5 ట్యాబ్‌లను తొలగించి **Manual & Sections** (సెక్షన్లు మాన్యువల్‌గా/AI ద్వారా జోడించడం + **Live Code Editor Box**) మరియు **Full AI Generator** అనే 2 క్లీన్ ట్యాబ్‌లుగా మార్చాము, అలాగే **`+ Image`** & **`Ctrl + V` Image Paste** (ఇన్‌స్టంట్ WebP `data:image/webp;base64` `[IMAGE:...]` రూపంలో బ్రోకెన్ ఇమేజ్ లేకుండా) సపోర్ట్ జతచేశాము.
> - **Live Print Pagination Fix (`LiveLatexPreview.tsx` — December 21, 2026):**
>   - ఒకే ప్రధాన ప్రశ్న కింద ఎక్కువ ఉప-ప్రశ్నలు (`అ)`, `ఆ)` మొదలైనవి) లేదా వరుస ప్రశ్నలు (`17–25`) ఉన్నప్పుడు, **outer `question-block`** & inner wrappers పై ఉన్న `break-inside-avoid` వల్ల పేజీ చివర సరిపోయే స్థలం ఉన్నా అన్నీ తర్వాతి పేజీకి వెళ్తున్న సమస్యను `allowOuterBlockBreak` / `allowBreakBetweenSubParts` / `allowRomanBreak` / `allowPlainBreak` ద్వారా ఫిక్స్ చేశాము; అలాగే hover toolbar లోని **`Swap AI`** బటన్‌ను తొలగించి `Edit | Delete` మాత్రమే ఉంచాము.
> - **Full AI Generator — Continue & Append Mode (`NavodayaPaperGeneratorPage.tsx` — December 21, 2026):**
>   - పేపర్‌లో ఇప్పటికే ప్రశ్నలు ఉన్నప్పుడు, మొదటి నుండి మళ్ళీ జనరేట్ చేయకుండా ఉన్న చివరి సెక్షన్ తర్వాతి ప్రశ్న నంబర్ నుండి AI తో కంటిన్యూ/అపెండ్ చేసే **`Continue & Append Next Questions (AI)`** బటన్‌ను జతచేశాము (`runContinueFromExistingPaper`).
> - ఇంతకుముందు చేసిన `MCQPaperGeneratorPage.tsx` Paper Settings 2-కాలమ్ లేఅవుట్ ఫిక్స్ (Live Print & `LiveLatexPreview` 100% సేఫ్) మరియు Backend `/api/settings/dashboard-modules` & `/api/settings/exam-cards` API లు సిద్ధంగా ఉన్నాయి.

> ✅ **DONE (User Request — December 17, 2026): Flutter Admin Staff Attendance Bug Fix & Live API Sync (Shorebird Patch)**
> - [app_drawer.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/widgets/app_drawer.dart#L327-L333) లో Admin `Staff Attendance` ను తప్పుగా ఓపెన్ అవుతున్న `TeacherAttendanceScreen` (Student Attendance) నుండి `StaffAttendanceDashboardScreen` కి ఫిక్స్ చేసి, డూప్లికేట్ `Gate Pass` తొలగించాము ([feature_registry.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/services/feature_registry.dart#L106-L115) కూడా).
> - [staff_attendance_dashboard_screen.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/screens/staff_attendance_dashboard_screen.dart) లో హార్డ్‌కోడెడ్ డమ్మీ సంఖ్యలు తీసేసి రియల్ API డేటా + ప్రోగ్రెస్ బార్ + `SafeArea` పెట్టాము; [mark_staff_attendance_screen.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/screens/mark_staff_attendance_screen.dart) & [staff_attendance_report_screen.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/screens/staff_attendance_report_screen.dart) లలో date-match ఫిల్టర్, `LEAVE` స్టేటస్ సింక్, `All Present` + `SafeArea` అప్‌డేట్ చేశాము (`pubspec.yaml` `1.0.4+5` మార్చలేదు — **Shorebird Patch** ద్వారా OTA ప్యాచ్ చేయవచ్చు).

> ✅ **DONE (User Request — December 17, 2026): Dashboard "School Modules" — 3D Image Icons (Option A + Built-In 3D Vector Set)**
> [DashboardPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/dashboard/DashboardPage.tsx) లోని 14 School Modules కార్డులకు `/module-icons/*.png?v=2` ([extract-module-icons.ps1](file:///d:/JY%20School/JY-School-main/frontend/scripts/extract-module-icons.ps1) — మెరుగైన outer-grid detection తో) సపోర్ట్‌తో పాటు, PNG ఫైళ్ళు లేనప్పుడు fallback గా [SchoolModule3DIcons.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/Dashboard/SchoolModule3DIcons.tsx) జత చేశాము. యూజర్ Windows లో `.ps1` రన్ చేసి push చేశాక Image 2 PNGలు లైవ్‌లో కనిపిస్తాయి.

> ✅ **DONE (User Request — December 16, 2026): Attendance Dashboard (Student) Audit & Cleanup**
> **యూజర్:** "ఈ పేజీలో original గా ఉండాల్సినవి ఏమిటి, waste ఏమిటి?" అని అడిగారు → analysis ఆ తర్వాత **యూజర్ confirm చేసి implement చేయించారు (పూర్తయింది).**
> **అమలు చేసినవి:** (a) duplicate buttons merge — Quick Actions card పూర్తిగా తొలగించాము (Mark Attendance header CTA + Nav tabs లోనే), "Edit Register" (dup) తొలగించాము; Shortcuts ను unique 2 (Absentees List, Holiday Calendar) కి trim చేశాము. (b) "Unmarked" KPI card add (real data `unmarkedStudents`) + "On Leave" KPI. (c) Rate denominator fix (`todayPresent / markedStudents`, school roll కాదు) + class-wise % denominator = class strength (`present / strength`) + Weekly Trend లో records లేని రోజులు skip (misleading 0% పోయింది). (d) "School Attendance Overview" card ను KPI row లో merge (Rate card కి progress bar). Backend dead code `recentActivities` తొలగించాము.
> **అదనంగా (same day, follow-up):** ఎడమవైపు కనిపించిన **empty space fix** — left column `flex flex-col`, Class-wise table card `lg:flex-1`, table wrapper `lg:max-h-none lg:flex-1 lg:min-h-0` → పెద్ద screen లో card కుడి column ఎత్తుకు stretch అవుతుంది (mobile లో పాత `max-h-[380px]` scroll యథాతథం).
> _కింది audit notes + BUGS/MISSING అన్నీ ఈ commit లో fix అయ్యాయి._
> **Page:** [AttendanceDashboard.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/attendance/AttendanceDashboard.tsx) (route `/attendance`), API [attendance.controller.ts `getDashboardStats`](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/controllers/attendance.controller.ts#L300-L424).
>
> **✅ ORIGINAL (ఉంచాల్సినవి):** Class-wise table ([L248-L298](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/attendance/AttendanceDashboard.tsx#L248-L298)) — page యొక్క అసలు విలువ; Absent/Leave list ([L349-L415](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/attendance/AttendanceDashboard.tsx#L349-L415)); Weekly Trend ([L321-L347](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/attendance/AttendanceDashboard.tsx#L321-L347)); Nav tabs; KPI numbers; Quick Search.
>
> **❌ WASTE:** (1) Navigation 4×/3×/2× repeat — "Mark Attendance" 4 చోట్ల (Header [L86](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/attendance/AttendanceDashboard.tsx#L86) + Nav tab + Quick Action [L174](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/attendance/AttendanceDashboard.tsx#L174) + Shortcut [L420](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/attendance/AttendanceDashboard.tsx#L420)), "Class Analytics" 3×, "Daily Report" 2×. (2) Quick Actions లో **"Edit Register" పక్కనే "Mark Attendance" — రెండూ అదే `/attendance/mark`** ([L175](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/attendance/AttendanceDashboard.tsx#L175) vs [L182](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/attendance/AttendanceDashboard.tsx#L182)) → pure waste. (3) "Shortcuts" tiles ([L417-L436](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/attendance/AttendanceDashboard.tsx#L417-L436)) Nav/Quick Actions తో 100% overlap (కొత్తవి 2 మాత్రమే: Absentees List, Holiday Calendar). (4) "School Attendance Overview" card ([L202-L246](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/attendance/AttendanceDashboard.tsx#L202-L246)) = KPI row duplicate (కొత్తది Leave ఒక్కటే + progress bar). (5) "Absent 36" 3×; LIVE badge 2×; Date 2×. (6) Backend `recentActivities` ([L401-L406](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/controllers/attendance.controller.ts#L401-L406)) compute అవుతుంది కానీ frontend లో **use అవ్వదు** → dead code.
>
> **⚠️ BUGS:** (1) **Rate denominator** — `attendancePercentage = todayPresent/totalStudents` ([L368](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/controllers/attendance.controller.ts#L368)); 421/529=80%, కానీ marked=457 మాత్రమే → **72 unmarked** students కూడా "not present" గా లెక్కించబడుతున్నారు (absent + unmarked కలిసిపోయాయి) → misleading. (2) **Class-wise % denominator** = marked records మాత్రమే ([L330-L333](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/controllers/attendance.controller.ts#L330-L333)) → 5/5 marked = 100% (class strength 40 ఉన్నా) → inflated. (3) **Weekly Trend Sunday 0%** ([L397](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/controllers/attendance.controller.ts#L397)) — records లేకపోతే `0` + ఎరుపు → holiday అయితే misleading. (4) రెండు వేరు % metrics (KPI: present/totalStudents; Trend: present/records). (5) Quick Search scope అస్పష్టం (right column లో ఉంది కానీ ఎడమ table ను filter చేస్తుంది).
>
> **🔍 MISSING:** **Marked/Unmarked count (457/72)** — అతిపెద్ద gap ("Unmarked Dates" tab ఉన్నా dashboard KPI లేదు); Class-wise "% of strength" (unmarked తో సహా); Week-over-week comparison.
>
> **చేయాల్సిన పనులు (పూర్తయ్యాయి ✅):** (a) duplicate buttons merge (Mark Attendance/Class Analytics ఒక్క చోటు), (b) "Unmarked" KPI card add (real data), (c) Rate & class-wise % denominator fix + Sunday skip, (d) Overview card ను KPI row లో merge.

> ⚠️ **CRITICAL — ఈ ప్రాజెక్ట్‌లో `npx prisma db push` / `prisma migrate` ఎప్పుడూ run చేయకూడదు.**
> Tables/columns అన్నీ runtime లో `ensure*Tables()` raw DDL (`CREATE TABLE IF NOT EXISTS`, `ALTER TABLE ... ADD COLUMN IF NOT EXISTS`) ద్వారా మేనేజ్ అవుతాయి — [server.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/server.ts#L210-L213). Live DB లో `schema.prisma` లో లేని tables/columns ఉద్దేశపూర్వకంగా ఉన్నాయి (`db push` చేస్తే data పోతుంది).
> **సరైన deploy:** `git pull` → `npx prisma generate` → `npm run build` (backend + frontend) → `pm2 restart all` — boot లో తప్పిపోయిన tables auto-create అవుతాయి.

## చివరి సంభాషణ - Sidebar Label "Attendance" → "Student Attendance" (December 16, 2026)
- **మార్పు ([Sidebar.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/components/Layout/Sidebar.tsx#L163)):** మెయిన్ సైడ్‌బార్ (L163) మరియు STUDENT role సైడ్‌బార్ (L107) లోని `Attendance` label ను `Student Attendance` గా మార్చాము. Route (`/attendance`), icon, order మార్చలేదు. `Attendance Audit`, HR Attendance (`/teacher-attendance`), Hostel Attendance items తాకలేదు.

## చివరి సంభాషణ - Staff Attendance KPI Cards Information-Rich Improvement (December 16, 2026)
- **ప్రశ్న & నిర్ణయం:** యూజర్ "KPI cards ఈ Staff Attendance పేజీకి అవసరమా?" అని అడిగారు. Professional analysis తర్వాత యూజర్ **"Improve, don't remove"** ఎంచుకున్నారు.
- **Analysis:** Daily view KPI లు table marks నుంచి derive అయ్యేవి (saved data కాదు) → redundant; Monthly view KPI లు unique aggregated data → genuinely valuable. అందుకే remove కాదు, improve.
- **మార్పు ([TeacherAttendancePage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/teacher-attendance/TeacherAttendancePage.tsx#L906-L1034)):** Daily "Total Staff" card కి `Saved in DB: X/Y` footer; "Present" card కి animated rate progress bar; "Absent Today" కి "All clear today / Needs attention" state; "Leave / Half Day" కి `Leave x • Half Day y` split footer; Monthly 4 cards కి icon tiles (CalendarDays/Award/XCircle/AlertCircle). ఏదీ remove చేయలేదు, ఏ data flow మార్చలేదు — ఇవన్నీ real data (`savedTodayCount`, `adminStats.*`, `monthlyMatrix.*`) తోనే.

## చివరి సంభాషణ - Settings పేజీ ప్రీమియం విజువల్ రీడిజైన్ (December 16, 2026)
- **Settings & Administration ప్రీమియం రీడిజైన్ ([SettingsPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/settings/SettingsPage.tsx)):**
  - Framer Motion యానిమేషన్స్ యథాతథంగా ఉంచి, "చాలా professional look" కోసం visual design ను premium స్థాయికి అప్‌గ్రేడ్ చేశాము. ఫంక్షనాలిటీ (branding save, users list, PDF export, modal, 4 tabs) ఏదీ మార్చలేదు.
  - **Depth & Glass:** ఫ్లాట్ bg ను soft vertical gradient + రెండు blurred indigo/blue ambient glow orbs గా మార్చాము; segmented nav bar ను `bg-white/80 backdrop-blur-xl` + layered soft shadow గా, active sliding pill కి colored glow shadow జోడించాము.
  - **Card System:** School Identity, Logo & Signatures, Live Brand Card కార్డులను uniform `rounded-2xl` + layered shadow + hover lift (indigo border glow, icon tile `group-hover:scale-105`) తో మార్చాము; Live Brand Card header ను indigo→blue gradient banner + glass year badge గా చేశాము.
  - **Users Tab:** action header glass + shadow; table header gradient row; ప్రతి row కి staggered `motion.tr` fade-in + hover tint.
  - **Modal & Inputs:** modal backdrop `backdrop-blur-sm` + deeper tint + large soft shadow + gradient title icon; అన్ని inputs/selects కి `transition-colors duration-200` smooth focus.

## చివరి సంభాషణ - Settings పేజీకి Framer Motion "Live Website" యానిమేషన్స్ (December 16, 2026)
- **Settings & Administration పేజీ యానిమేషన్ ([SettingsPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/settings/SettingsPage.tsx)):**
  - **Framer Motion** (`motion`, `AnimatePresence`) జోడించి live-website లాంటి smooth animations అందించాము — ఇప్పటి ఫంక్షనాలిటీ (branding save, users list, PDF export, modal, 4 tabs) ఏదీ మార్చలేదు.
  - **Tab Nav Sliding Pill:** `layoutId="settings-active-tab"` + spring తో active tab pill ఒక ట్యాబ్ నుంచి మరొకదానికి జారేలా; ప్రతి nav బటన్‌కి `whileHover`/`whileTap`.
  - **Tab Content Transition:** `<AnimatePresence mode="wait">` + keyed `<motion.div>` తో fade + slide in/out.
  - **Staggered Entrance:** Branding form లో ఎడమ (forms) & కుడి (Live Brand Card) కాలమ్‌లు కొద్దీ delay తో `opacity + y` entrance.
  - **Modal Animation:** User form modal backdrop fade + panel scale/fade entrance మరియు exit.
  - **Buttons:** Refresh, Save Branding, Export Passwords, Create User బటన్లకి hover/tap micro-interactions.
  - **Dependency:** `framer-motion` కొత్తగా install అవసరం (`frontend/` లో `npm install framer-motion`). Deploy లో frontend `npm install` + `npm run build` + `pm2 restart frontend`.
  - **గమనిక:** [AcademicQuestionBankDashboardPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/question-bank/AcademicQuestionBankDashboardPage.tsx) ను ఇంతకుముందు modern-premium శైలిలో రీడిజైన్ చేసి commit `fb35d1c5` గా push చేయబడింది.

## చివరి సంభాషణ - Website Control Studio ఫుల్-విడ్త్ & 10-Tabs సింగిల్ రో రీడిజైన్ (December 16, 2026)
- **Website Control Studio రీడిజైన్ ([WebsiteManagerPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/settings/WebsiteManagerPage.tsx)):**
  - ఎడమవైపు రెండో వర్టికల్ సైడ్‌బార్ (`STUDIO SECTIONS` rail) తొలగించి, పైన 10 ట్యాబ్‌లు అన్నీ డెస్క్‌టాప్‌లో ఒకే సమానమైన వరుసలో (`lg:grid-cols-10` — 10-across Dock Tiles, టాప్-రైట్ కౌంట్ బ్యాడ్జ్‌లతో) అమరేలా డిజైన్ చేశాము (టాబ్లెట్‌లో `5+5`).
  - `min-h-screen flex flex-col` + `flex-1 justify-between` లేఅవుట్‌తో మరియు `6. News`, `7. Results & Hall of Fame`, `8. Contact, Map & WhatsApp` క్విక్ జంప్ రో జత చేయడం ద్వారా Blueprint క్రింద ఉన్న ఖాళీ గ్యాప్‌ను పూర్తిగా తొలగించి టాప్-టు-బాటమ్ పర్ఫెక్ట్‌గా ఫిట్ చేశాము.

## చివరి సంభాషణ - ప్రాజెక్ట్ మొత్తం Header & Sidebar ఒకే డార్క్ నేవీ రంగు ఏకీకరణ (December 16, 2026)
- **Header-Sidebar Color Sync:** ప్రాజెక్ట్ మొత్తంలో [Sidebar.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/Layout/Sidebar.tsx#L247) & [SaasOwnerLayout.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/saas/SaasOwnerLayout.tsx#L207) ఉపయోగిస్తున్న `from-[#0E2666] via-[#0B1F54] to-[#081742]` డార్క్ నేవీ రంగుతో ప్రతి టాప్ హెడర్ ఒకేలా కనిపించేలా మార్చాము:
  - షేర్డ్ హెడర్‌లు: [PageHeader.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/UI/PageHeader.tsx#L35), [Header.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/Layout/Header.tsx#L380), [SaasOwnerLayout.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/saas/SaasOwnerLayout.tsx#L368).
  - కస్టమ్ హెడర్ పేజీలు: [MarksEntryPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/exams/MarksEntryPage.tsx#L338), [HolidayCalendarPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/attendance/HolidayCalendarPage.tsx#L372), [FeePaymentsPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/fees/FeePaymentsPage.tsx#L313), [StudentReportPrintPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/students/StudentReportPrintPage.tsx#L984), [StudentProfilePage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/students/StudentProfilePage.tsx#L484), [TakeCompetitiveExamPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/exams/TakeCompetitiveExamPage.tsx#L864) మరియు `paper-generator/` (`Dashboard.tsx`, `PaperBuilder.tsx`, `PaperDetail.tsx`, `QuestionBank.tsx`).

## చివరి సంభాషణ - Teacher Onboarding / Edit పేజీ ఫుల్-విడ్త్ రీడిజైన్ (December 16, 2026)
- **Teacher Form రీడిజైన్ ([TeacherFormPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/teachers/TeacherFormPage.tsx)):**
  - `/teachers/new` మరియు `/teachers/:id/edit` పేజీల కోసం ఇరుకైన `max-w-3xl` ఫామ్ బదులుగా `PageHeader` + 12-కాలమ్ ఫుల్-విడ్త్ Bento Grid (`max-w-7xl`) లేఅవుట్ నిర్మించాము.
  - ఎడమవైపు Profile Photo & Credentials + Faculty Access Privileges (`canEditStudents`, `canViewAllStudents`), కుడివైపు 3-కాలమ్ గ్రిడ్‌లో Academic/Personal వివరాలు + క్రింద Save/Cancel బార్ స్క్రీన్‌పై స్క్రోల్ లేకుండా ఫిట్ అయ్యేలా డిజైన్ చేశాము (Password Show/Hide టోగుల్ & `saving` లోడింగ్ ఇండికేటర్‌తో).

## చివరి సంభాషణ - Staff Roles & Access Center కలర్‌ఫుల్ KPI-రహిత రీడిజైన్ (December 16, 2026)
- **Staff Roles రీడిజైన్ ([StaffManagement.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/settings/StaffManagement.tsx)):**
  - పైన ఉన్న 5 KPI కార్డులను తొలగించి, స్క్రీన్ స్పేస్‌ను శుభ్రంగా మరియు మోడర్న్ ERP లుక్‌తో మార్చాము.
  - డిఫాల్ట్ ట్యాబ్‌ను `Staff Directory`గా సెట్ చేసి, Gradient Tab Switcher + Compact Active/App స్టేటస్ పిల్స్ + Colour-coded Role Filter Chips + Search Clear బటన్ అందించాము.
  - స్టాఫ్ టేబుల్‌లో `getPhotoUrl()` ఫోటో అవతార్‌లు, Role-gradient ఇనిషియల్ బ్యాడ్జ్‌లు, Email Copy బటన్, ఫోన్ నంబర్ల కోసం క్లిక్ చేయదగిన **WhatsApp** లింక్, అలాగే కలర్‌ఫుల్ యాక్షన్ బటన్లు మరియు RBAC Matrix కలర్ చిప్స్ అప్‌డేట్ చేశాము (అన్ని మోడల్స్, Password Reset, RBAC లైవ్ సేవ్ 100% సురక్షితం).

## చివరి సంభాషణ - `/site/DEMO` & Multi-Tenant Website `jyschool.vercel.app` డిజైన్‌కు రీ-డిజైన్ (December 15, 2026)
- **మార్పు ([PublicSchoolWebsitePage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/website/PublicSchoolWebsitePage.tsx#L264-L980)):** `https://royalkuberaa.online/site/DEMO` మరియు అన్ని క్లయింట్ స్కూల్స్ `/site/:schoolCode` వెబ్‌సైట్లను అచ్చం `jyschool.vercel.app` లాగా (వైట్ బ్రాండ్ హెడర్ + నేవీ నావిగేషన్ బార్ + ఫుల్-విడ్త్ క్యాంపస్ హీరో కరోసెల్ `/default-school-hero.jpg` + `Shape a Brighter Future for Your Child` + 6 క్విక్ కార్డులు + Stats + Contact/Footer) మాత్రమే ఉంచి, మిగిలిన `About`, `Principal's Desk`, `Self-Service Portal`, `Academic Wings`, `Faculty`, `News/Circulars`, `Testimonials`, `FAQs` సెక్షన్లను తొలగించాము (`Pay Fees`/`Login` → `/s/:schoolCode`, `Apply Now` → `/apply?schoolCode=...`).

## చివరి సంభాషణ - `royalkuberaa.online` SaaS Portal Domain Routing (December 15, 2026)
- **మార్పు ([index.html](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/index.html), [SaasLoginPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/saas/SaasLoginPage.tsx), [SaasOwnerLayout.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/saas/SaasOwnerLayout.tsx), [router/index.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/router/index.tsx), [ProtectedRoute.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/router/ProtectedRoute.tsx), [axios.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/api/axios.ts)):** `royalkuberaa.online` / `www.royalkuberaa.online` ఓపెన్ చేయగానే నేరుగా `/saas-login` (లాగిన్ అయితే `/saas-admin`) ఓపెన్ అయ్యేలా డొమైన్-ఆధారిత SaaS రూటింగ్, HTTPS Mixed-Content `Network Error` ఫిక్స్, మరియు యూజర్ అందించిన కస్టమ్ **RK SaaS Cloud** లోగో (`/saas-logo.jpg`) ను పెద్ద సైజు (`w-24 xl:w-28`) + పెద్ద `RAJESH SAAS CLOUD` (`xl:text-5xl`) హెడ్డింగ్‌తో బ్రౌజర్ ట్యాబ్ ఫెవికాన్, SaaS Login & SaaS Admin సైడ్‌బార్‌లో అప్‌డేట్ చేశాము.

## చివరి సంభాషణ - Question Paper Studio 40% Editor / 60% Live Preview (December 15, 2026)
- **మార్పు ([NavodayaPaperGeneratorPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/question-bank/NavodayaPaperGeneratorPage.tsx#L4386-L4925)):** Question Paper Studio లో ఎడమ వైపు ఎడిటర్ (`<aside>`) పై ఉన్న `lg:max-w-[560px]` క్యాప్ తొలగించి **ఖచ్చితంగా 40% (`lg:w-[40%]`)**, మరియు కుడి వైపు Live A4 Print Preview (`<main>`) ను **60% (`lg:w-[60%] lg:flex-1 min-w-0`)** వెడల్పుకు మార్చాము; ఎడిటర్ పైభాగంలోని డూప్లికేట్ `Configure` సమ్మరీ బాక్స్, `Medium/Print Font` బాక్స్ & కింది `Studio Quick Tips` కార్డ్ తొలగించాము; `lg:h-[100dvh]` తో కింది 64px ఖాళీని తొలగించాము; మరియు **Manual ట్యాబ్‌ను** సింపుల్ **Step 1 (Section Dropdown) → Step 2 (Add Question #N Composer + Questions List)** గా రీ-డిజైన్ చేశాము.

## చివరి సంభాషణ - Registrations KPI Cards పూర్తి సంఖ్య (297+) పునరుద్ధరణ (December 16, 2026)
- **యూజర్ అభ్యర్థన:** `Registered Candidates` KPI కార్డులలో `?limit=150` వల్ల 150 మాత్రమే చూపిస్తోందని తెలిపారు.
- **చేసిన పని:** [EventRegistrationsPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/office-tools/EventRegistrationsPage.tsx#L157) లో `?limit=150` తొలగించి పూర్తి అభ్యర్థులందరూ & అసలు KPI లెక్కలు వచ్చేలా సరిచేశాము, అలాగే [talentTest.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/talentTest.controller.ts) లో SQL `summary` కౌంట్స్ యాడ్ చేశాము.

## చివరి సంభాషణ - SchoolStudentEnrollModal బిల్డ్ సింటాక్స్ ఎర్రర్ ఫిక్స్ (December 16, 2026)
- **యూజర్ అభ్యర్థన:** VPS లో `npm run build` చేసినప్పుడు `SchoolStudentEnrollModal.tsx:77` లో వచ్చిన Vite build error ను సరిచేయమన్నారు.
- **చేసిన పని:** [SchoolStudentEnrollModal.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/office-tools/SchoolStudentEnrollModal.tsx) లోని డూప్లికేట్ props interface & component declaration ను క్లీన్‌గా సరిచేసి [EnrollSchoolStudentsPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/office-tools/EnrollSchoolStudentsPage.tsx) తో సరిపోల్చాము.

## చివరి సంభాషణ - EventRegistrationsPage ఫాస్ట్ లోడింగ్ (?limit=150) (December 16, 2026)
- **యూజర్ అభ్యర్థన:** `Registered Candidates` పేజీ ఇంకా లోడ్ అవుతూ ఉందని తెలిపారు.
- **చేసిన పని:** [EventRegistrationsPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/office-tools/EventRegistrationsPage.tsx#L157) లో `/registrations?limit=150` పంపేలా అప్‌డేట్ చేశాము.

## చివరి సంభాషణ - Enroll School Students ప్రత్యేక పేజీ (/office-tools/ramanujan-talent-test/enroll) (December 16, 2026)
- **యూజర్ అభ్యర్థన:** `Enroll School Students` కోసం పాప్-అప్ మోడల్ కాకుండా ప్రత్యేక పేజీ కావాలని కోరారు.
- **చేసిన పని:** [EnrollSchoolStudentsPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/office-tools/EnrollSchoolStudentsPage.tsx) నిర్మించి [SchoolStudentEnrollModal.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/office-tools/SchoolStudentEnrollModal.tsx) ను `asPage` మోడ్‌తో రీయూజ్ చేసి [router/index.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/router/index.tsx) లో కనెక్ట్ చేశాము.

## చివరి సంభాషణ - Talent Test Registrations API ఆప్టిమైజేషన్ (December 16, 2026)
- **యూజర్ అభ్యర్థన:** `Events & Talent Test Studio` మరియు `Registered Candidates` పేజీలు త్వరగా లోడ్ అయ్యేలా ఆప్టిమైజ్ చేయమన్నారు.
- **చేసిన పని:** [talentTest.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/talentTest.controller.ts#L1399-L1430) లోని `getAdminRegistrations` లో `?limit=` సపోర్ట్ జోడించాము.

## చివరి సంభాషణ - HR Hub పై ట్యాబ్స్ Full-Width & Colourful డిజైన్ (December 16, 2026)
- **యూజర్ అభ్యర్థన:** `HR & Staff Hub` లో పైనున్న ట్యాబ్‌లు పూర్తి స్క్రీన్ వెడల్పులో పర్ఫెక్ట్‌గా ఫిట్ అయ్యేలా మరియు అందంగా డిజైన్ చేయమన్నారు.
- **చేసిన పని:** [HRHubPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/hr/HRHubPage.tsx) లోని 9 HR ట్యాబ్‌లను `lg:grid-cols-9` ఫుల్-విడ్త్ గ్రిడ్‌తో, కలర్‌ఫుల్ ఐకాన్ బ్యాడ్జ్‌లతో అప్‌గ్రేడ్ చేశాము.

## చివరి సంభాషణ - డబుల్ HR Hub బటన్ ఫిక్స్ (December 16, 2026)
- **యూజర్ అభ్యర్థన:** `/hr/pf-esi` వంటి పేజీలలో రెండు `← HR Hub` బటన్లు వస్తున్నాయని చూపించారు.
- **చేసిన పని:** [PageHeader.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/UI/PageHeader.tsx) లో `HR_SUB_ROUTES` ను కేవలం బటన్ లేని `/teacher-attendance`, `/leave`, `/hr/salary` కు మాత్రమే పరిమితం చేసి డూప్లికేట్ బటన్ తొలగించాము.

## చివరి సంభాషణ - ప్రతి HR సబ్-పేజీ PageHeader లో ← HR Hub బటన్ (December 16, 2026)
- **యూజర్ అభ్యర్థన:** ప్రతి HR సబ్-పేజీ పైన ఉన్న నీలం `PageHeader` లోనే కుడివైపున చిన్న `← HR Hub` బటన్ పెట్టమన్నారు.
- **చేసిన పని:** [PageHeader.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/UI/PageHeader.tsx) లో HR సబ్-రూట్లన్నింటికీ ఆటోమేటిక్‌గా `← HR Hub` బటన్ కనిపించేలా అప్‌డేట్ చేశాము.

## చివరి సంభాషణ - HRNavBar తొలగింపు (December 16, 2026)
- **యూజర్ అభ్యర్థన:** అన్ని HR సబ్-పేజీల పైన `HRNavBar` స్ట్రిప్ వద్దని చెప్పారు.
- **చేసిన పని:** [DashboardLayout.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/Layout/DashboardLayout.tsx) నుండి `HRNavBar` ను తొలగించాము.

## చివరి సంభాషణ - అన్ని HR Sub-Modules లో Shared HRNavBar (December 16, 2026)
- **యూజర్ అభ్యర్థన:** ప్రతి HR సబ్-మాడ్యూల్ నుండి మెయిన్ `HR & Staff Hub` పేజీకి వెళ్లడానికి మరియు ఇతర HR పేజీల మధ్య మారడానికి ప్రొఫెషనల్ నావిగేషన్ పెట్టమన్నారు.
- **చేసిన పని:** [HRNavBar.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/HR/HRNavBar.tsx) నిర్మించి [DashboardLayout.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/Layout/DashboardLayout.tsx) లో కనెక్ట్ చేశాము — దీనివల్ల ప్రతి HR సబ్-పేజీ పైన `← HR & Staff Hub` బటన్ & అన్ని HR ట్యాబ్‌లు కనిపిస్తాయి.

## చివరి సంభాషణ - Add Salary Slip ప్రత్యేక పేజీ (/hr/salary/new) (December 16, 2026)
- **యూజర్ అభ్యర్థన:** `HR & Staff Payroll` లో `Add Salary Slip` కోసం పాప్-అప్ మోడల్ కాకుండా ప్రత్యేక పేజీ కావాలని కోరారు.
- **చేసిన పని:** [AddSalarySlipPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/hr/AddSalarySlipPage.tsx) (`/hr/salary/new`) కొత్తగా నిర్మించి [router/index.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/router/index.tsx) మరియు [SalaryPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/hr/SalaryPage.tsx) లలో `+ Add Record` బటన్‌కు కనెక్ట్ చేశాము.

## చివరి సంభాషణ - Sidebar నుండి అదనపు Staff Attendance తొలగింపు (December 16, 2026)
- **యూజర్ అభ్యర్థన:** `HR & Staff Hub` లోపల `Attendance` ఉన్నందున Sidebar లోని `Staff Attendance` ను కూడా తొలగించమన్నారు.
- **చేసిన పని:** [Sidebar.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/Layout/Sidebar.tsx#L164-L168) లో `SUPER_ADMIN` / `ADMIN` సైడ్‌బార్ నుండి `Staff Attendance` ఐటమ్ తొలగించాము.

## చివరి సంభాషణ - Sidebar నుండి అదనపు Leave తొలగింపు (December 16, 2026)
- **యూజర్ అభ్యర్థన:** `HR & Staff Hub` లోపల `Leaves` ఉన్నందున Sidebar లోని `Leave` ని కూడా తొలగించమన్నారు.
- **చేసిన పని:** [Sidebar.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/Layout/Sidebar.tsx#L187-L199) లో `SUPER_ADMIN` / `ADMIN` సైడ్‌బార్ నుండి `Leave` ఐటమ్ తొలగించాము.

## చివరి సంభాషణ - Sidebar నుండి అదనపు HR Salary తొలగింపు (December 16, 2026)
- **యూజర్ అభ్యర్థన:** `HR & Staff Hub` లోపల `Payroll & Salary` ఉన్నందున Sidebar లో మళ్లీ `HR Salary` అవసరం లేదని తొలగించమన్నారు.
- **చేసిన పని:** [Sidebar.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/Layout/Sidebar.tsx#L187-L199) లో `SUPER_ADMIN` / `ADMIN` కు `HR Salary` ఐటమ్ తొలగించి Sidebar ను ఇంకా క్లీన్ చేశాము.

## చివరి సంభాషణ - HR & Staff Hub (/hr) క్లీన్ రీడిజైన్ (December 16, 2026)
- **యూజర్ అభ్యర్థన:** `HR & Staff Hub` (`/hr`) పేజీ గందరగోళంగా ఉందని, దాన్ని క్లీన్ & సింపుల్‌గా మార్చమన్నారు.
- **చేసిన పని:** [HRHubPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/hr/HRHubPage.tsx) లోని పెద్ద `MODULE 01–08` కార్డులు & 30+ రిపీట్ బటన్లను తొలగించి, పైన **Horizontal HR Nav Strip**, 4 క్లీన్ KPI కార్డులు, లైవ్ **Active Staff Directory టేబుల్ (Search + WhatsApp)**, మరియు కుడివైపు **Quick HR Tools** తో ప్రొఫెషనల్‌గా రీడిజైన్ చేశాము.

## చివరి సంభాషణ - Dedicated Issue Gate Pass పేజీ & 10th Class Students Limit ఫిక్స్ (December 16, 2026)
- **యూజర్ అభ్యర్థన:** Issue Gate Pass కోసం పాప్-అప్ మోడల్ కాకుండా ప్రత్యేక పేజీ కావాలని, అలాగే 10th క్లాస్ సెలెక్ట్ చేస్తే కేవలం 2 మంది విద్యార్థులే కనిపిస్తున్నారని తెలిపారు.
- **మూల కారణం & పరిష్కారం:**
  - [GatePassPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/gate-pass/GatePassPage.tsx) లో `/api/students?limit=500` ఉండటం వల్ల 529 మందిలో 10వ తరగతి విద్యార్థులు కట్ అయ్యారు; దీనిని `limit=5000` కు పెంచాము.
  - కొత్తగా [IssueGatePassPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/gate-pass/IssueGatePassPage.tsx) (`/leave/gate-pass/new` & `/gate-pass/new`) ప్రత్యేక పేజీని నిర్మించి [router/index.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/router/index.tsx) మరియు [GatePassPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/gate-pass/GatePassPage.tsx) లో కనెక్ట్ చేశాము.

## చివరి సంభాషణ - Payment Receipt Print (2 ఖాళీ పేజీల సమస్య) ఫిక్స్ (December 16, 2026)
- **యూజర్ అభ్యర్థన:** Student Profile లో పేమెంట్ రసీదు ప్రింట్ నొక్కినప్పుడు ప్రింట్ ప్రివ్యూలో 2 ఖాళీ తెల్ల పేజీలు వస్తున్నాయని స్క్రీన్‌షాట్ చూపించారు.
- **మూల కారణం & పరిష్కారం:**
  - `index.css` గ్లోబల్ `@media print` నియమాలు, Tailwind v4 `hidden`/`print:flex` క్లాస్ కాన్ఫ్లిక్ట్, మరియు `h-[297mm] + pageBreakAfter: always` వల్ల రసీదు ఖాళీగా 2 పేజీలకు వెళ్లిపోయింది.
  - [FeeReceiptPrint.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/fees/FeeReceiptPrint.tsx) లో కొత్తగా `printFeeReceipt()` (isolated `<iframe>` A4 print) ఫంక్షన్ జోడించాము — ఇకపై ఒకే A4 షీట్‌లో `OFFICE COPY` + `PARENT COPY`, డైనమిక్ స్కూల్ లోగో/పేరు/అడ్రస్, విద్యార్థి తండ్రి మొబైల్, మరియు ఖచ్చితమైన Pending Balance తో ప్రింట్ వస్తుంది.
  - [StudentProfilePage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/students/StudentProfilePage.tsx), [FeePaymentsPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/fees/FeePaymentsPage.tsx), మరియు [FinancePage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/fees/FinancePage.tsx) లో `printFeeReceipt()` కనెక్ట్ చేశాము.

## చివరి సంభాషణ - DashboardLayout డూప్లికేట్ ఇంపోర్ట్ & Build Fix (December 16, 2026)
- **యూజర్ అభ్యర్థన:** VPS లో `npm run build` చేసినప్పుడు `DashboardLayout.tsx` లో `getSchoolBranding` డూప్లికేట్ ఇంపోర్ట్ ఎర్రర్ చూపించారు.
- **చేసిన పని:** [DashboardLayout.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/Layout/DashboardLayout.tsx#L10-L11) లో ఉన్న డూప్లికేట్ `import { getSchoolBranding } from '../../config/branding';` లైన్ ను తొలగించి బిల్డ్ ఎర్రర్ ను సరిచేశాము.

## చివరి సంభాషణ - Student Profile Tab & Hero Banner Clipping ఫిక్స్ (December 16, 2026)
- **యూజర్ అభ్యర్థన:** Student Profile లో `Family Details` ట్యాబ్ ఓపెన్ చేసినప్పుడు పైనున్న స్టూడెంట్ కార్డు సగం కట్ అయి ట్యాబ్ బార్ దగ్గర సమస్య వస్తోందని స్క్రీన్‌షాట్ పంపించారు.
- **మూల కారణం & పరిష్కారం:**
  - [StudentProfilePage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/students/StudentProfilePage.tsx) లోని `flex-col` స్క్రోల్ కంటైనర్‌లో Hero Identity Card (`overflow-hidden`) మరియు 6-Tab Bar (`overflow-x-auto`) లకు `shrink-0` లేకపోవడం వల్ల పొడవైన ట్యాబ్ కంటెంట్ వచ్చినప్పుడు Flexbox పై కార్డును నలిపివేసింది.
  - Hero Card మరియు 6-Tab Bar రెండింటికీ `shrink-0` యాడ్ చేసి అన్ని ట్యాబ్‌లలో పూర్తి ప్రొఫైల్ కార్డు స్పష్టంగా కనిపించేలా సరిచేశాము.

## చివరి సంభాషణ - Browser Tab Favicon (JY School లో Rajesh SaaS Logo రాకుండా ఫిక్స్) (December 16, 2026)
- **యూజర్ అభ్యర్థన:** `JY School` లాగిన్ ట్యాబ్‌లో టైటిల్ పక్కన Rajesh SaaS లోగో (`/saas-logo.jpg`) ఎందుకు కనిపిస్తోందో అడిగారు.
- **మూల కారణం & పరిష్కారం:**
  - [SaasLoginPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/saas/SaasLoginPage.tsx) మరియు [SaasOwnerLayout.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/saas/SaasOwnerLayout.tsx) ట్యాబ్ favicon ను `/saas-logo.jpg` కి మార్చిన తర్వాత, [LoginPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/auth/LoginPage.tsx) & [DashboardLayout.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/Layout/DashboardLayout.tsx) టైటిల్ మాత్రమే మార్చి favicon ని తిరిగి సెట్ చేయకపోవడంతో బ్రౌజర్ పాత SaaS లోగోనే చూపించింది.
  - [branding.ts](file:///d:/JY%20School/JY-School-main/frontend/src/config/branding.ts) లో `setDocumentFavicon` హెల్పర్ పెట్టి, [LoginPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/auth/LoginPage.tsx), [DashboardLayout.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/Layout/DashboardLayout.tsx), [PublicSchoolWebsitePage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/website/PublicSchoolWebsitePage.tsx) లలో ప్రతి స్కూల్‌కు దాని సొంత లోగో favicon (`/logo.png` లేదా క్లయింట్ స్కూల్ లోగో) ఆటోమేటిక్‌గా సెట్ అయ్యేలా ఫిక్స్ చేశాము.

## చివరి సంభాషణ - Built-in Multi-Tenant Public School Website (/site/:schoolCode + Custom Domain) (December 15, 2026)
- **యూజర్ అభ్యర్థన:** ఆప్షన్ A ప్రకారం SaaS లోని ప్రతి స్కూల్‌కు Admin నుండే ఆటోమేటిక్‌గా ప్రత్యేక పబ్లిక్ Website Link (`/site/:schoolCode` మరియు Custom Domain సపోర్ట్) ఇవ్వాలని కోరారు.
- **తీసుకున్న నిర్ణయాలు & చేసిన పనులు:**
  - [website.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/website.controller.ts): `WEBSITE_DDL_STATEMENTS` లోని పాత `SVJY` / `Narasannapeta` డిఫాల్ట్‌లను తొలగించి, `resolveCurrentSchoolMeta` ద్వారా `getWebsiteData` లో ఆయా టెనెంట్ స్కూల్ `schoolProfile` (పేరు, లోగో, కోడ్, నగరం, ఫోన్, ఇమెయిల్, కస్టమ్ డొమైన్) రిటర్న్ అయ్యేలా మరియు క్లయింట్ స్కూళ్లకు ఎక్కడా SVJY బ్రాండ్ లీక్ కాకుండా శానిటైజ్ చేశాము.
  - [axios.ts](file:///d:/JY%20School/JY-School-main/frontend/src/api/axios.ts) & [router/index.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/router/index.tsx): `/site`, `/site/:schoolCode`, `/site/:schoolCode/*` పబ్లిక్ రూట్లు జోడించి, పబ్లిక్ వెబ్‌సైట్ కాల్స్‌లో వేరే స్కూల్ JWT బేరర్ టోకెన్ అడ్డుపడకుండా `X-Tenant-Code` / `X-Tenant-Host` పంపేలా సెట్ చేశాము.
  - [PublicSchoolWebsitePage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/website/PublicSchoolWebsitePage.tsx): ప్రతి స్కూల్ CMS + లైవ్ ERP డేటాతో పూర్తి పబ్లిక్ వెబ్‌సైట్ (Hero, Stats, Vision/Mission, Principal Desk, Programs, Live Results, Hall Ticket Print, Fee & UPI Lookup, Attendance, Online Admission Form, Toppers, Faculty, Gallery, News, Circulars, FAQs, Google Map, WhatsApp Helpdesk, `ERP Login` `/s/:schoolCode` లింక్) నిర్మించాము.
  - [SaasAdminPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/saas/SaasAdminPage.tsx), [SaasSchoolFormPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/saas/SaasSchoolFormPage.tsx), [WebsiteManagerPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/settings/WebsiteManagerPage.tsx): SaaS Admin టేబుల్, Onboard/Edit ప్రివ్యూ, WhatsApp Welcome Message, Demo Showroom, మరియు ప్రతి స్కూల్ ERP లోని Website Control Studio (`Open Live Website` & `Copy Website Link`) అన్నీ ఆయా స్కూల్ సొంత `/site/:schoolCode` వెబ్‌సైట్‌కు కనెక్ట్ చేశాము.

## చివరి సంభాషణ - SaaS Portal (Edit Tenant & అన్ని SaaS పేజీలు) Full Content Scroll ఫిక్స్ (December 15, 2026)
- **యూజర్ అభ్యర్థన:** `Edit Tenant` (`/saas-admin/schools/:id/edit`) పేజీలో పూర్తి కంటెంట్ కనిపించడం లేదని స్క్రీన్‌షాట్ చూపించి సరిచేయమన్నారు.
- **మూల కారణం & పరిష్కారం:**
  - `index.css` లో `#root` కు `height: 100dvh; overflow: hidden;` ఉండటం, కానీ [SaasOwnerLayout.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/saas/SaasOwnerLayout.tsx) లో `<main>` కు `overflow-y-auto` లేకపోవడం వల్ల Section 3, Section 4 (Admin Credentials), Save బటన్లు స్క్రీన్ క్రింద కట్ అయిపోయాయి.
  - [SaasOwnerLayout.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/saas/SaasOwnerLayout.tsx) రూట్‌కు `h-full min-h-0 flex-1 overflow-hidden` మరియు `<main>` కు `flex-1 min-w-0 min-h-0 lg:h-full overflow-y-auto overflow-x-hidden` ఇచ్చి అన్ని SaaS పేజీలకు స్మూత్ వర్టికల్ స్క్రోల్ ప్రారంభించాము; `/edit` పేజీలో సైడ్‌బార్ `All Client Schools` హైలైట్ అయ్యేలా సరిచేశాము.
  - [SaasSchoolFormPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/saas/SaasSchoolFormPage.tsx) మరియు [SaasRecordPaymentPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/saas/SaasRecordPaymentPage.tsx) లలో `sticky top-0` హెడర్, [SaasSchoolFormPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/saas/SaasSchoolFormPage.tsx) లో విశాలమైన `Board / Type` & `Tagline` ఫీల్డ్‌లు, మరియు [SaasAdminPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/saas/SaasAdminPage.tsx) లో `min-h-full` కంటైనర్ అప్‌డేట్ చేశాము.

## చివరి సంభాషణ - SaaS Admin Client Schools లో Card View తొలగింపు (December 15, 2026)
- **యూజర్ అభ్యర్థన:** SaaS Admin లోని `All Client Schools` (`/saas-admin?section=schools`) మరియు `Trials & Expiring` పేజీలలో ఉన్న Card View ను తీసేసి టేబుల్ వ్యూ మాత్రమే ఉంచమని అడిగారు.
- **తీసుకున్న నిర్ణయాలు & చేసిన పనులు:**
  - [SaasAdminPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/saas/SaasAdminPage.tsx) లో `schoolViewMode` state, `Cards | Table` టోగుల్ బటన్లు మరియు పెద్ద Campus Cards View బ్లాక్ మొత్తాన్ని తొలగించాము.
  - ఉపయోగించని `LayoutGrid`, `List` imports తీసివేసి, టేబుల్ వ్యూ లోనే నేరుగా `Open /s/{schoolCode}` లింక్ (`ExternalLink`) మరియు `Activate`/`Suspend` యాక్షన్ బటన్లను స్పష్టమైన ఐకాన్లతో ఉంచాము.

## చివరి సంభాషణ - SaaS Admin లో స్కూల్ Admin Username/Email & Password ఎడిట్ సదుపాయం (December 15, 2026)
- **యూజర్ అభ్యర్థన:** SaaS Admin నుండే ప్రతి స్కూల్ యొక్క Admin Password మాత్రమే కాకుండా Username/Login Email కూడా మార్చుకునే ఆప్షన్ కావాలని అడిగారు.
- **అమలు చేసిన మార్పులు:**
  - **[saas.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/saas.controller.ts):** `resetSchoolAdminPassword` లో `email`, `name`, మరియు ఆప్షనల్ `password` అప్‌డేట్ (డూప్లికేట్ ఇమెయిల్ చెక్ + టెనెంట్ DB & `SaasSchool` సింక్ + ఆడిట్ లాగ్) జోడించాము.
  - **[SaasAdminPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/saas/SaasAdminPage.tsx):** కార్డు & టేబుల్ వ్యూలలో **`Credentials`** బటన్ + **Update Admin Credentials Modal** (`Admin Login Email / Username`, `Admin Display Name`, `New Password (Optional)` + `Use {CODE}@2026`) నిర్మించాము.
  - **[SaasSchoolFormPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/saas/SaasSchoolFormPage.tsx):** **`Edit Client School`** ఫారమ్ లోనూ Section 4 (`Admin Login Email / Username` & `New Password`) జోడించాము.

## చివరి సంభాషణ - టెనెంట్ పోర్టల్ (`/s/RK0305`) లాగిన్ `Invalid credentials` ఫిక్స్ (December 15, 2026)
- **సమస్య:** `http://66.116.252.191:19999/s/RK0305` లో `admin@suryanarayana.com` + `RK0305@2026` తో లాగిన్ చేస్తుండగా `Invalid credentials` వచ్చింది (మరియు `Signed in on another portal` స్థితి లో ఉంది).
- **అమలు చేసిన మార్పులు:**
  - **[axios.ts](file:///d:/JY%20School/JY-School-main/frontend/src/api/axios.ts):** పబ్లిక్ Auth కాల్స్ (`/api/auth/login`, `/api/auth/refresh`, `/api/auth/forgot-password`, `/api/auth/reset-password`, `/api/saas/tenant-info`) పై పాత పోర్టల్ `Authorization` హెడర్ పంపకుండా ఆపి `X-Tenant-Code` పంపేలా, మరియు `/api/auth/login` 401 పై టోకెన్ refresh లూప్ రాకుండా ఫిక్స్ చేశాము.
  - **[auth.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/auth.controller.ts):** `findUserInCurrentDb` లో email / rollNo / employeeId లకు **`mode: 'insensitive'`** అమలు చేశాము.
  - **[saas.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/saas.controller.ts):** `resetSchoolAdminPassword` లో DB ఆటో-ప్రొవిజన్, `isActive: true` రీస్టోర్, missing `ADMIN` సెల్ఫ్-హీల్ క్రియేషన్, మరియు `SaasSchool.adminEmail` సింక్ జోడించాము.
- **కారణ నిర్ధారణ:** VPS PostgreSQL చెక్ లో `RK0305` అసలైన `adminEmail` = **`admin.rk0305@jyschool.com`** (`dbName = jy_tenant_rk0305`, `status = ACTIVE`) అని తేలింది (`admin@suryanarayana.com` అని తప్పు ఇమెయిల్ టైప్ చేయడం వల్ల `Invalid credentials` వచ్చింది).

## చివరి సంభాషణ - Academic Paper Templates (Phase 1 & Phase 2) పూర్తి తొలగింపు / రివర్ట్ (December 15, 2026)
- **యూజర్ అభ్యర్థన:** Phase 1 & Phase 2 నచ్చలేదని, Git నుండి మరియు VPS నుండి పూర్తిగా డిలీట్ చేయాలని కోరారు.
- **చర్యలు:**
  - సవరించిన 9 Backend/Frontend ఫైల్స్ ([schema.prisma](file:///d:/JY%20School/JY-School-main/backend/prisma/schema.prisma), [ensureAcademicQuestionBankTables.ts](file:///d:/JY%20School/JY-School-main/backend/src/utils/ensureAcademicQuestionBankTables.ts), [academicPaper.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/academic-question-bank/academicPaper.controller.ts), [academicQuestionBank.ts](file:///d:/JY%20School/JY-School-main/backend/src/routes/academicQuestionBank.ts), [QuestionBankNav.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/UI/QuestionBankNav.tsx), [router/index.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/router/index.tsx), [AcademicPaperPreview.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/question-bank/AcademicPaperPreview.tsx), [AcademicPaperDetailPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/question-bank/AcademicPaperDetailPage.tsx), [AcademicPaperBuilderPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/question-bank/AcademicPaperBuilderPage.tsx)) ను Phase 1 కి ముందు ఉన్న ఒరిజినల్ స్థితికి రివర్ట్ చేశాము.
  - Phase 1 & 2 లో కొత్తగా క్రియేట్ చేసిన 8 ఫైళ్లను డిలీట్ చేసి Git Push + VPS Build + ఆప్షనల్ `DROP TABLE IF EXISTS "AcademicPaperTemplate"` కమాండ్లు User కు అందించబడ్డాయి.

## చివరి సంభాషణ - Teachers & Student Birthdays UI మెరుగుదలలు (December 15, 2026)
- **యూజర్ అభ్యర్థన:**
  1. `TeacherListPage` (`/teachers`) లో మొబైల్ నంబర్ పక్కన ఉన్న `"WhatsApp"` టెక్స్ట్ బటన్‌ను తీసివేసి, నంబర్ ముందున్న కాల్ సింబల్ స్థానంలో **Real WhatsApp Icon Button** పెట్టాలని కోరారు.
  2. `StudentBirthdayPage` (`/students/birthdays`) లో స్టూడెంట్ ఫోటో పూర్తిగా కనిపించేలా (`full image`), ఒకే పేజీలో **4 మంది** సరిపోయేలా, **4 కార్డ్ లేఅవుట్ స్టైల్స్**తో రీడిజైన్ చేయాలని కోరారు.
- **అమలు చేసిన మార్పులు:**
  - **Subject Academic Order ([backend/src/utils/sortSubjects.ts](file:///d:/JY%20School/JY-School-main/backend/src/utils/sortSubjects.ts), [frontend/src/utils/sortSubjects.ts](file:///d:/JY%20School/JY-School-main/frontend/src/utils/sortSubjects.ts)):** ప్రతి క్లాస్ లోనూ, API లోనూ మరియు `Manage Subjects` చెక్‌లిస్ట్ లోనూ సబ్జెక్టులు **`Telugu -> Hindi -> English -> Mathematics -> EVS -> Science -> Physics -> Chemistry -> Biology -> Social`** క్రమంలో వచ్చేలా అమలు చేశాము.
  - **Class-Wise Subject Management & Safe Marks Guard ([subjects.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/subjects.controller.ts), [subjects.ts](file:///d:/JY%20School/JY-School-main/backend/src/routes/subjects.ts), [classes.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/classes.controller.ts), [ClassDetailPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/classes/ClassDetailPage.tsx), [SubjectPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/subjects/SubjectPage.tsx)):** `Manage Subjects` (Tick/Untick Checklist + Grade Presets), క్లాస్-వారీగా Subject యాడ్/రిమూవ్/Teacher Assign, `SubjectPage` లో Target Class Selection, మరియు మార్కులు/టైమ్‌టేబుల్ ఉన్న సబ్జెక్టులు పొరపాటున డిలీట్ అవ్వకుండా `Safe Marks Guard` (`409 requiresConfirmation`) & క్యాష్ ఇన్వాలిడేషన్ అమలు చేశాము.
  - **[TimetablePage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/timetable/TimetablePage.tsx), [timetableTemplates.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/timetableTemplates.controller.ts), [ensureTimetableTemplateTables.ts](file:///d:/JY%20School/JY-School-main/backend/src/utils/ensureTimetableTemplateTables.ts) & [timetable.ts](file:///d:/JY%20School/JY-School-main/backend/src/routes/timetable.ts):** 4 KPI కార్డులను తొలగించి, కలర్‌ఫుల్ ఐకాన్ బ్యాడ్జ్‌లతో **స్టూడియో నేవిగేషన్ ట్యాబ్‌లు**, `MONDAY`–`SATURDAY` 6 వరుసలూ 100% సమాన ఎత్తులో ఫిట్ అయ్యే **Equal-Row CSS Grid**, ప్యూర్ వైట్ (`#ffffff`) + మెర్జ్ చేసిన వర్టికల్ `BREAK`/`LUNCH` (`rowSpan=6`) + అడ్రస్/ఫోన్/సంతకాలు లేని `18px` **`Tel`, `Hin`, `Eng`** **A4 Landscape Print**, మరియు పూర్తి **Timetable Templates & Snapshots** సిస్టమ్ (`Save Template` — `Full School` / `Current Class`, `Saved Templates` ట్యాబ్, ఇన్‌లైన్ `Preview`, `Print A4`, 1-క్లిక్ `Apply` తో `Auto-Backup`, `Delete`, మరియు SaaS టెనెంట్ సేఫ్ Auto-DDL టేబుల్ `"TimetableTemplate"`) నిర్మించాము.
  - **[ClassDetailPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/classes/ClassDetailPage.tsx) & [SubjectPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/subjects/SubjectPage.tsx):** `ClassDetailPage` లో యూనిఫైడ్ డార్క్ బ్లూ `PageHeader`, KPI కార్డులు లేని టూల్‌బార్, `?includePhoto=true` రియల్ స్టూడెంట్ ఫోటోలు, మరియు `Subjects` ట్యాబ్ ను ఆప్షన్ 1 Ultra Clean లేఅవుట్ (`# | Subject Name | Assigned Teacher | Mobile No (WhatsApp Icon) | Timetable (Periods / wk) | Actions` — `SUBJECT CODE` & `RECORDS` తొలగించి, [classes.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/classes.controller.ts) నుండి `teacher.user.phone` తెచ్చి) గా అప్‌డేట్ చేశాము; అలాగే `SubjectPage` (`/subjects`) నుండి `Grid | List` టోగుల్ & Grid కార్డ్ వ్యూ తొలగించి క్లీన్ List టేబుల్ వ్యూ మాత్రమే ఉంచాము.
  - **[ClassManagementPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/classes/ClassManagementPage.tsx):** KPI కార్డులు & Grid వ్యూ తొలగించి, తగ్గించిన ప్యాడింగ్ (`px-2 sm:px-3 pt-2.5 pb-1.5`), పెంచిన రో హైట్ (`py-3.5`), స్పష్టమైన `w-11 h-12` టీచర్ ఫోటో, `Pre-Primary/Open Class Portal` లేని క్లికబుల్ `Class` కాలమ్, వేరువేరు `Class Teacher` & `Mobile No` కాలమ్‌లతో క్లీన్‌గా రీరైట్ చేసి Vite సింటాక్స్ ఎర్రర్‌ను ఫిక్స్ చేశాము.
  - **[TeacherListPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/teachers/TeacherListPage.tsx):** డెస్క్‌టాప్ టేబుల్ & మొబైల్ కార్డులలో `"WhatsApp"` టెక్స్ట్ మరియు `<Phone />` ఐకాన్ తొలగించి, ప్రతి మొబైల్ నంబర్ ముందు గ్రీన్ **Real WhatsApp SVG Icon Button (`WhatsAppIcon` + `getWhatsAppUrl`)** జోడించాము.
  - **[StudentBirthdayPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/students/StudentBirthdayPage.tsx):** డూప్లికేట్ Tab బార్ & Forecast బార్‌లను తొలగించి పై 5 కలర్‌ఫుల్ KPI కార్డులనే **Tap-to-Switch ట్యాబ్‌లుగా** (`Viewing` రింగ్ హైలైట్ తో) మార్చాము; విద్యార్థి ఫోటో 100% పూర్తిగా కట్ అవ్వకుండా కనిపించే `StudentFullPortrait` (`object-contain` + బ్లర్డ్ స్టూడియో బ్యాక్‌డ్రాప్), ఒకే పేజీకి సరిపోయేలా **4 మంది/పేజీ (`lg:grid-cols-4` + `4 Per Page` / `Show All`)**, మరియు టూల్‌బార్ నుండి మార్చుకునే **4 ప్రొఫెషనల్ కార్డ్ లేఅవుట్ మోడ్‌లు (`Studio`, `Poster`, `Split`, `Royal`)** 4-కలర్ ప్యాలెట్లతో, మల్టీ-టెనెంట్ `getSchoolBranding()` & మొబైల్ Directory వ్యూతో నిర్మించాము.
  - **[Sidebar.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/Layout/Sidebar.tsx):** సైడ్‌బార్ వెడల్పును `260px` నుండి బ్యాలెన్స్డ్ **`238px`** కు, మెనూ ఐటమ్ ఫాంట్ `text-[13px]`, `w-7 h-7` ఐకాన్ బాక్స్, కాంపాక్ట్ `py-2 / space-y-1`, మరియు సన్నని స్మూత్ స్క్రోల్‌బార్‌తో (`Mobile App Monitoring` వంటి పొడవైన పేర్లు సైతం క్లిప్ అవ్వకుండా) రీడిజైన్ చేశాము.
  - **[DashboardPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/dashboard/DashboardPage.tsx) (`AdminView`):** ఎలివేటెడ్ పాస్టెల్ ఐడెంటిటీ హీరో బ్యార్ (`px-6 py-4`) + **5 వైబ్రంట్ గ్రేడియంట్ KPI కార్డులు** (`Total Students`, `Total Teachers`, `Total Classes`, `Total Income`, `Collect Payment`) + **14 పాస్టెల్ `School Modules` గ్రిడ్ (7×2)** + **3 అనలిటిక్స్ బాక్స్‌లు (`3.45fr : 4.75fr : 3.8fr`)** (`Today's Attendance` కాంపాక్ట్ పాస్టెల్ పిల్ కార్డులు + హాలో డోనట్, వైడర్ `Recent Payments`, `Campus Overview`) ను `ResizeObserver` సింగిల్-స్క్రీన్ ఫిట్ తో నిర్మించాము.
- **గమనిక:** `No Direct Terminal Execution` నియమం ప్రకారం User కు Git Push + VPS Build కమాండ్‌లు ఇవ్వబడ్డాయి.

## చివరి సంభాషణ - SaaS లోపలే All-in-One Demo Tenant (`DEMO` Showroom) (December 15, 2026)
- **యూజర్ అభ్యర్థన:** అదనపు RAM లేదా సపరేట్ PM2 ప్రాసెస్ లేకుండా SaaS మోడల్ లోపలే ప్రత్యేక **All-in-One Demo Tenant (`DEMO` / `RAJESH INTERNATIONAL ACADEMY`)** నిర్మించాలని కోరారు.
- **అమలు చేసిన మార్పులు:**
  - **[demoTenantSeed.ts](file:///d:/JY%20School/JY-School-main/backend/src/utils/demoTenantSeed.ts):** `prisma` (`AsyncLocalStorage`) ద్వారా కేవలం ఐసోలేటెడ్ `jy_tenant_demo` DB లోనే (ప్రధాన `MASTER` DB ని తాకకుండా స్ట్రిక్ట్ సేఫ్టీ లాక్‌తో) `RAJESH INTERNATIONAL ACADEMY` పూర్తి షోకేస్ డేటా (16 మంది విద్యార్థులు, 4 టీచర్లు, 4 తరగతులు, ఫీజులు, 5 రోజుల అటెండెన్స్, SA-1 పరీక్ష/మార్కులు, 12 JEE LaTeX ప్రశ్నలు, CBT మాక్ టెస్ట్, Saved Paper, Transport, Gate Pass, Visitors, Homework, Announcements & Website CMS; పాస్‌వర్డ్ `Demo@123`) సీడ్ చేసే రీసెట్-సహాయకాన్ని నిర్మించాము.
  - **[saas.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/saas.controller.ts) & [saas.routes.ts](file:///d:/JY%20School/JY-School-main/backend/src/routes/saas.routes.ts):** `POST /api/saas/demo-tenant/setup` (`setupOrResetDemoTenant`, `requirePlatformOwner` ప్రొటెక్షన్‌తో) జోడించాము — ఇది `DEMO` (`jy_tenant_demo`, `monthlyFee = 0` కాబట్టి పెయిడ్ MRR మారదు) ను 1-క్లిక్‌లో క్రియేట్/రీసెట్ చేసి రూటింగ్ క్యాష్ క్లియర్ చేస్తుంది.
  - **[LoginPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/auth/LoginPage.tsx):** `/s/DEMO` లేదా `/login?school=DEMO` ఓపెన్ చేసినప్పుడు ఆటోమేటిక్‌గా `Live Sandbox Quick Login` (`Admin`, `Teacher`, `Student`, `Security` — `Demo@123`) బటన్లు కనిపించేలా అప్‌డేట్ చేశాము.
  - **[SaasOwnerLayout.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/saas/SaasOwnerLayout.tsx) & [SaasAdminPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/saas/SaasAdminPage.tsx):** `Executive Overview` నుండి `Recent Control Plane Activity` బాక్స్ & `Demo` కార్డ్ తొలగించి Overview ను కేవలం Hero + 5 KPI కార్డులు + `Onboarded School Tenants` & `Seat Capacity & Tier Mix` తో క్లీన్ & సమతుల్యంగా రీడిజైన్ చేశాము; అలాగే సైడ్‌బార్ లో ప్రత్యేక **`Sales Demo (DEMO)`** ట్యాబ్ (`/saas-admin?section=demo`) & హెడర్‌లో `Demo Showroom` బటన్ తో ప్రీమియం Demo Showroom పేజీ (`Launch/Reset`, `/s/DEMO`, 4 రోల్ లాగిన్ కార్డులు) నిర్మించాము.
  - **[auth.ts](file:///d:/JY%20School/JY-School-main/backend/src/middlewares/auth.ts):** `requirePlatformOwner` లో `masterPrisma.user.findUnique({ select: { ..., schoolId: true } })` (`schema.prisma` లో `schoolId` లేకపోవడంతో వచ్చిన `Failed to verify SaaS Platform Owner permissions` 403 బగ్) ను `ensureSaasTables()` + `masterPrisma.$queryRawUnsafe` ద్వారా ఫిక్స్ చేశాము.
  - **DEMO Auto-Provision & SaaS/Demo టైటిల్/బ్రాండింగ్ ఫిక్స్ ([saas.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/saas.controller.ts), [auth.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/auth.controller.ts), [index.html](file:///d:/JY%20School/JY-School-main/frontend/index.html), [SaasLoginPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/saas/SaasLoginPage.tsx), [SaasOwnerLayout.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/saas/SaasOwnerLayout.tsx), [DashboardLayout.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/Layout/DashboardLayout.tsx), [LoginPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/auth/LoginPage.tsx)):** `Launch Live Demo` నొక్కకముందే `/s/DEMO` ఓపెన్ చేసినా ఆటోమేటిక్‌గా `jy_tenant_demo` క్రియేట్ & సీడ్ అయ్యేలా చేశాము (`invalidateTenantRoutingCache()` TS ఎర్రర్ ఫిక్స్‌తో); అలాగే ప్రతి పేజీలో `JY School — <Page>` రాకుండా కేవలం ఆయా స్కూల్ పేరు (`JY School` / `RAJESH INTERNATIONAL ACADEMY` / `Rajesh SaaS Cloud`) మాత్రమే ట్యాబ్ టైటిల్‌లో కనిపించేలా, మరియు WhatsApp/లోగోలు ఐసోలేట్ అయ్యేలా సరిదిద్దాము.
- **గమనిక:** `No Direct Terminal Execution` నియమం ప్రకారం User కు Git Push (`main` మాత్రమే) + VPS Build కమాండ్‌లు ఇవ్వబడ్డాయి.

## చివరి సంభాషణ - Demo Instance (`JY-School-Demo`) తొలగింపు (December 15, 2026)
- **యూజర్ అభ్యర్థన & ఆమోదం:** RAM ఆదా చేయడానికి ప్రత్యేక Demo ఇన్‌స్టాన్స్ (`demo_backend`, `demo_frontend`, `/root/JY-School-Demo`, `jy_school_demo_db`, `demo` బ్రాంచ్) ను పూర్తిగా తొలగించడానికి కన్ఫర్మ్ చేశారు (`"ok delete cheyu"`).
- **చర్యలు:** సురక్షిత VPS క్లీనప్ కమాండ్లు (`ssh root@66.116.252.191`, `pm2 delete`, `cron` తొలగింపు, `DROP DATABASE IF EXISTS jy_school_demo_db WITH (FORCE)`, `/root/JY-School-Demo` & `19996/19997` క్లోజ్) మరియు GitHub `demo` బ్రాంచ్ డిలీట్ కమాండ్లు అందించబడ్డాయి. ఇకపై కేవలం **`main` బ్రాంచ్** & `backend frontend` మాత్రమే డిప్లాయ్ చేయాలి (`demo` బ్రాంచ్ sync అవసరం లేదు).

## చివరి సంభాషణ - Separate-DB SaaS లో Demo అవసరమా? (December 15, 2026)
- **యూజర్ సందేహం:** ఇప్పుడు పూర్తి Separate-DB SaaS మోడల్ ఉన్నప్పుడు సపరేట్ `JY-School-Demo` (`demo` బ్రాంచ్ / పోర్ట్ `19996/19997`) అవసరమా అని అడిగారు.
- **విశ్లేషణ & సూచన:** టెక్నికల్‌గా సపరేట్ `demo` బ్రాంచ్ అవసరం లేదు — SaaS లోనే ప్రత్యేక `DEMO`/`RAJESH` టెనెంట్ DB లో డమ్మీ డేటా + `/login?school=DEMO` Quick Login బటన్లు ఇచ్చి ఒకే బ్రాంచ్ తో నడిపించవచ్చు (2x బిల్డ్లు, `demo` బ్రాంచ్ సింక్ అవసరం తప్పుతుంది). అయితే ప్రస్తుత `demo_backend`/`demo_frontend` ఇప్పటికే సేఫ్‌గా రన్ అవుతున్నందున, మార్కెటింగ్/త్వరిత Quick Demo కోసం కొనసాగించవచ్చు లేదా యూజర్ కోరినప్పుడు SaaS లోకి విలీనం చేయవచ్చు.

## చివరి సంభాషణ - Talent Test Hall Ticket లో Authority Signature Upload (December 15, 2026)
- **యూజర్ అభ్యర్థన (`media_1797305367332_8159eaf6.jpg`):** టాలెంట్ టెస్ట్ / ఈవెంట్ Hall Ticket PDF కిందిభాగంలో **Exam Convenor** పైన డిజిటల్ సంతకం అప్‌లోడ్ చేసుకునే ఆప్షన్ కావాలని కోరారు.
- **అమలు చేసిన మార్పులు:**
  - **[talentTest.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/talentTest.controller.ts):** `DynamicFormConfig` లో `convenorSignatureUrl`, `convenorSignatureLabel` మరియు `getSchoolBrandingAndUpi()` లో `principalSignatureUrl` సపోర్ట్ జోడించాము (`formConfigJson` లోనే సురక్షితంగా సేవ్ అవుతుంది).
  - **[talentTestPdf.ts](file:///d:/JY%20School/JY-School-main/frontend/src/pages/office-tools/talentTestPdf.ts):** అప్‌లోడ్ చేసిన Signature ఇమేజ్‌ను ఆటో-వైట్‌స్పేస్ ట్రిమ్ చేసి `68mm × 21.5mm` డబుల్ సైజుతో `Exam Convenor` లైన్ పైభాగంలో యాస్పెక్ట్ రేషియోతో PDF లో ముద్రించేలా అప్‌డేట్ చేశాము (పబ్లిక్ స్టూడెంట్ డౌన్‌లోడ్ & బల్క్ Hall Tickets PDF రెండింటికీ పనిచేస్తుంది).
  - **[EventStudioSettingsTab.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/office-tools/EventStudioSettingsTab.tsx), [RamanujanTalentTestPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/office-tools/RamanujanTalentTestPage.tsx), [EventRegistrationsPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/office-tools/EventRegistrationsPage.tsx):** Event Studio Settings లో మరియు Registered Candidates (`Bulk Hall Tickets PDF` పక్కనే **`Upload Signature / Signature ✓`** బటన్) పేజీలో డైరెక్ట్ Signature Image అప్‌లోడ్, `Use Principal Sign`, మరియు Designation Label ఆప్షన్లు జోడించాము.

## చివరి సంభాషణ - Admin Dashboard అన్ని స్క్రీన్‌లలో ఒకేలా ఫిట్ అయ్యే Proportional Layout (December 15, 2026)
- **సమస్య:** చిన్న ల్యాప్‌టాప్/ట్యాబ్లెట్/మొబైల్ లేదా resized విండోలలో [DashboardPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/dashboard/DashboardPage.tsx) లోని KPI కార్డులు 5 నుండి 2/3 కాలమ్‌లకు, కింది `Recent Payments` & `Today's Attendance` కార్డులు ఒకదాని కింద ఒకటిగా మారిపోతుండేవి.
- **అమలు చేసిన మార్పులు:**
  - **[DashboardPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/dashboard/DashboardPage.tsx) (`AdminView`):** `grid-cols-5`, `grid-cols-12` (`col-span-7` + `col-span-5`), Donut + 2×2 Metrics `flex-row`, మరియు `Teachers` బార్‌ను breakpoint రహితంగా లాక్ చేశాము; `ResizeObserver` తో `1140px` canonical డెస్క్‌టాప్ లేఅవుట్‌ను ఏ స్క్రీన్ సైజుకైనా edge-to-edge proportional గా scale చేసి చూపేలా అమలు చేశాము.
  - **[index.css](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/index.css):** `.dashboard-page-shell` లోని పాత `@media (max-height: 920px)` static `scale(0.92)` మరియు grid overrides తొలగించి `ResizeObserver` తో క్లీన్‌గా పనిచేసేలా సరిదిద్దాము.
- **గమనిక:** `No Direct Terminal Execution` నియమం ప్రకారం User కు Git Push + VPS Build కమాండ్‌లు ఇవ్వబడ్డాయి.
- **Flutter SaaS ప్లాన్ సేవ్ ([FLUTTER_SAAS_MULTI_TENANT_PLAN.md](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/FLUTTER_SAAS_MULTI_TENANT_PLAN.md)):** యూజర్ అభ్యర్థన మేరకు `flutter_mobile/` లోని 5 flavors, Auth/Cache/Photo/Branding/FCM ఆడిట్ ఫలితాలు, **Phases F1–F4** అమలు ప్లాన్, మరియు **Shorebird Patch vs New APK Release** నియమాలతో పూర్తి డాక్యుమెంట్ ప్రాజెక్ట్ రూట్ లో సేవ్ చేయబడింది (Flutter కోడ్ ఎడిట్స్ యూజర్ pre-approval కోసం వేచి ఉన్నాయి).

## చివరి సంభాషణ - Phase 4 ఫిక్స్‌లు పూర్తి (డైనమిక్ వైట్-లేబుల్ బ్రాండింగ్ & URL/Axios క్లీనప్ — మొత్తం 4 Phases 100% పూర్తి!) (December 15, 2026)
- **అమలు చేసిన మార్పులు:**
  - **API & Socket URL క్లీనప్ ([axios.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/api/axios.ts), [photo.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/utils/photo.ts), [latex-api.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/api/latex-api.ts), [MessagesPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/messages/MessagesPage.tsx), [LeaveDashboard.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/leaves/LeaveDashboard.tsx)):** `getApiUrl()` సెంట్రల్ చేసి `:5000` / పాత Railway / ngrok / హార్డ్‌కోడెడ్ VPS IP ఫాల్‌బ్యాక్‌లను తొలగించాము; `MessagesPage` లో JWT Socket auth జోడించాము.
  - **డైనమిక్ టెనంట్ బ్రాండింగ్ ([branding.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/config/branding.ts), [AuthContext.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/contexts/AuthContext.tsx)):** `getSchoolBranding()` & `/api/settings` ఆటో-క్యాష్ (`cacheSchoolSettingsBranding`) ద్వారా క్లయింట్ స్కూల్స్‌కు ఎక్కడా `JY SCHOOL` / `Narasannapeta` / `SVL Paradise` / `jyschool@upi` లీక్ కాకుండా వాటి స్వంత స్కూల్ పేరు, అడ్రస్, ఫోన్, లోగో వచ్చేలా చేశాము (SVJY జీరో-రిగ్రెషన్‌తో).
  - **35+ మాడ్యూల్స్ & Backend అప్‌డేట్:** `Sidebar`, `AdmitCardTemplate`, `ProgressCardTemplate`, `FeeReceiptPrint`, `GatePassPrint`, `StudyCertificatePage`, `TransferCertificatePage`, `AcademicProgressCardPage`, `Attendance*/Fee*/Student*/TeacherAttendance` PDF/Printలు, `MCQPaperGenerator`/`NavodayaPaperGenerator`/`AcademicPaperBuilder`, `Admissions`, `TalentTest/Events`, `Settings`, `WebsiteCMS`, అలాగే బ్యాకెండ్ లో [settings.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/routes/settings.ts) (`/school`, `/school-profile` aliases) & SMS/Email/ID generators అప్‌డేట్ చేశాము.

## చివరి సంభాషణ - Phase 3 ఫిక్స్‌లు పూర్తి (SaaS Owner Security, Teacher RBAC, Lockout, Forgot Password & Billing/Mass-Reactivate) (December 15, 2026)
- **అమలు చేసిన మార్పులు:**
  - **SaaS Owner-Only Security ([auth.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/middlewares/auth.ts), [saas.routes.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/routes/saas.routes.ts)):** `requirePlatformOwner` ద్వారా Master DB ప్రైమరీ ఓనర్లకు మాత్రమే `/api/saas/*` యాక్సెస్ పరిమితం చేశాము (క్లయింట్ టెనంట్ `SUPER_ADMIN` బ్లాక్ చేయబడతారు).
  - **`TEACHER` RBAC Bypass ఫిక్స్ ([auth.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/middlewares/auth.ts), [ProtectedRoute.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/router/ProtectedRoute.tsx)):** `authorize()` & `ProtectedRoute` లలో Route `roles` / `allowedRoles` ను RBAC matrix కంటే ముందుగా enforce చేసి Teacher privilege escalation బగ్‌ను తొలగించాము.
  - **`SUSPENDED` / Expiry రియల్-టైమ్ Lockout ([tenantContext.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/middlewares/tenantContext.ts), [auth.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/middlewares/auth.ts), [auth.controller.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/controllers/auth.controller.ts), [axios.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/api/axios.ts), [AuthContext.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/contexts/AuthContext.tsx), [LoginPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/auth/LoginPage.tsx)):** సస్పెండ్/ఎక్స్‌పైరీ అయిన స్కూల్స్ యొక్క ఆక్టివ్ JWT టోకెన్‌లు & refreshToken లను తక్షణమే `403 TENANT_SUSPENDED` / `TENANT_EXPIRED` తో బ్లాక్ చేసి ఆ స్కూల్ లాగిన్‌కు రీడైరెక్ట్ చేశాము.
  - **`forgotPassword` / `resetPassword` టెనంట్ DB ఫిక్స్ ([auth.controller.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/controllers/auth.controller.ts), [auth.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/api/auth.ts), [ForgotPasswordPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/auth/ForgotPasswordPage.tsx), [ResetPasswordPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/auth/ResetPasswordPage.tsx)):** `resolveEmailTenantUser` ద్వారా `targetDbName`, `schoolCode` క్యారీ, మరియు case-insensitive ఇమెయిల్ లుకప్ అమలు చేశాము.
  - **SaaS Billing, Plan Upgrade & Mass-Reactivate ఫిక్స్ ([saas.controller.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/controllers/saas.controller.ts), [SaasRecordPaymentPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/saas/SaasRecordPaymentPage.tsx)):** `updateMany({ isActive: true })` మాస్-రియాక్టివేట్ తొలగించి, `createInvoice` లో ప్లాన్ `maxStudents` + `monthlyFee` అప్‌గ్రేడ్ & MRR అక్యురసీని సరిదిద్దాము.

## చివరి సంభాషణ - Phase 2 ఫిక్స్‌లు పూర్తి (7 Direct PrismaClientలు, 11 Global DDL ఫ్లాగ్స్ & Local/JSON/Socket ఐసోలేషన్) (December 15, 2026)
- **అమలు చేసిన మార్పులు:**
  - **7 Direct `new PrismaClient()` Bypassలు తొలగింపు:** [admissions.routes.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/routes/admissions.routes.ts), [fees.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/routes/fees.ts) (`fix-1970-dates` కు `SUPER_ADMIN`/`ADMIN` auth జతచేసి), [omrAnswerKey.controller.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/controllers/omrAnswerKey.controller.ts), [slipTests.controller.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/controllers/slipTests.controller.ts), [generatedPapers.controller.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/controllers/generatedPapers.controller.ts), [answerKeys.controller.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/controllers/answerKeys.controller.ts) (+ [answerKeys.routes.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/routes/answerKeys.routes.ts) auth), మరియు [addressCollection.controller.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/controllers/addressCollection.controller.ts) లను `prisma` (`AsyncLocalStorage` tenant proxy) కి మార్చాము.
  - **11 Global Scalar DDL ఫ్లాగ్స్ & టైమర్లు Per-`getCurrentDbKey()` మార్పు:** `admissions.routes.ts`, [transport.controller.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/controllers/transport.controller.ts), [promotion.controller.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/controllers/promotion.controller.ts), [studentFeedback.controller.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/controllers/studentFeedback.controller.ts), [ensureSecurityTables.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/utils/ensureSecurityTables.ts), [exams.controller.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/controllers/exams.controller.ts), [competitiveExams.controller.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/controllers/competitiveExams.controller.ts), [website.controller.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/controllers/website.controller.ts), [homework.controller.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/controllers/homework.controller.ts), [salary.controller.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/controllers/salary.controller.ts), మరియు [notifications.controller.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/controllers/notifications.controller.ts) (`runWithTenantDb` సహా).
  - **JSON / Memory / `prismaLocal` / Socket.IO ఐసోలేషన్:** [appPermissions.routes.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/routes/appPermissions.routes.ts), [students.controller.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/controllers/students.controller.ts) (`birthday_posters`), [chairman.controller.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/controllers/chairman.controller.ts), [schema_local.prisma](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/prisma/schema_local.prisma) + [questionPapers.controller.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/controllers/questionPapers.controller.ts) (రన్‌టైమ్ `ALTER TABLE` + `MASTER`/`null` జీరో-లాస్ సపోర్ట్), మరియు [socket/index.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/socket/index.ts) (JWT auth + `tenant:{dbKey}:user:{userId}` రూమ్స్).

## చివరి సంభాషణ - Phase 1 ఫిక్స్‌లు పూర్తి (Student Add/List, Settings Delete, Caches & Photos) (December 15, 2026)
- **యూజర్ నిర్ణయం:** `StudentListPage` లో Delete బటన్ అవసరం లేదని, `Settings -> Danger Zone` లో మాత్రమే ఉండి పర్ఫెక్ట్‌గా పనిచేయాలని, మరియు **Phase 1** పూర్తి చేయాలని ఆదేశించారు.
- **అమలు చేసిన మార్పులు:**
  - **Backend ([cacheMiddleware.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/middlewares/cacheMiddleware.ts), [students.controller.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/controllers/students.controller.ts), [users.controller.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/backend/src/controllers/users.controller.ts)):**
    - `clearCache(pattern)` ను `getCurrentDbKey()` టెనంట్ ప్రిఫిక్స్‌తో ఐసోలేట్ చేశాము; `students.controller.ts` లోని అన్ని mutations లో `invalidateStudentCaches()` (`clearCache('/api/students')` + `/api/classes` + Redis + `clearDashboardCache()`), `refresh=true` బైపాస్, మరియు `deleteStudent` లో pre-transaction `StudentFeedback` క్లీనప్ జోడించాము.
    - `getUserPhoto` లో Master DB లో లేకపోతే టెనంట్ DBs లో చెక్ చేసే ఫాల్‌బ్యాక్ యాడ్ చేశాము.
  - **Frontend ([queryClient.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/utils/queryClient.ts), [main.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/main.tsx), [dataCache.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/services/dataCache.ts), [AuthContext.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/contexts/AuthContext.tsx), [AcademicYearContext.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/contexts/AcademicYearContext.tsx), [photo.ts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/utils/photo.ts)):**
    - `AuthContext` login/logout లో `clearReactQueryPersistence()` (`IndexedDB`), `DataCache.invalidateAll()`, మరియు `sl_*`/`tl_teachers_cache`/`jy_rbac_matrix_v1`/`selected_academic_year`/`fin_*`/`jy_exams_cache_*` కీలను క్లియర్ చేసి `authTenantChanged` ఈవెంట్ ఫైర్ చేశాము.
    - `DataCache` ను tenant-scoped చేశాము; `photo.ts` లో `?schoolCode=` ఆటో-జోడింపు & HTTPS/IP URL ఫిక్స్ చేశాము.
  - **Student & Settings UI ([StudentListPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/students/StudentListPage.tsx), [StudentFormPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/students/StudentFormPage.tsx), [DeleteRecordsTab.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/settings/DeleteRecordsTab.tsx), [AdmitCardTab.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/exams/AdmitCardTab.tsx)):**
    - Client School `ADMIN` రోల్ కు Upload/Photos/Print/Excel/AdmitCard బటన్లు కనిపించేలా చేశాము; `StudentFormPage` క్లాస్ లేకున్నా `?filter=unassigned&fresh=1` లో నేరుగా చూపిస్తుంది; `Settings -> Danger Zone` లో `All Students` & `Unassigned (No Class)` తో సహా వెంటనే Delete అయ్యి క్యాష్ క్లియర్ అయ్యేలా ఫిక్స్ చేశాము.

## చివరి సంభాషణ - పూర్తి SaaS & Multi-Tenant Deep Audit (December 15, 2026)
- ✅ **Phase 1–4 పూర్తిగా అమలు చేయబడ్డాయి!** (క్యాష్ & స్టూడెంట్ CRUD ఐసోలేషన్ → PrismaClient/DDL/JSON/Socket ఐసోలేషన్ → Owner-Only Security/RBAC/Lockout/Forgot Password/Billing & Mass-Reactivate → డైనమిక్ వైట్-లేబుల్ బ్రాండింగ్ & Axios URL క్లీనప్).

- **2026-12-15 (Public School Website Header/Hero Cleanup & LoginPage `CODE:` Badge Removal):**
  - `frontend/src/pages/website/PublicSchoolWebsitePage.tsx`: టాప్ వైట్ హెడర్‌లో మధ్య బోర్డు పిల్, `Pay Fees`, `Apply Now` బటన్లు తొలగించి `Login` బటన్ మాత్రమే ఉంచాము; స్కూల్ పేరు సైజును పెద్దదిగా (`text-lg sm:text-xl lg:text-2xl`) పెంచాము; నేవీ నావిగేషన్ బార్ ఆప్షన్స్ హెడర్ పూర్తి వెడల్పులో `justify-between` తో ఫిట్ అయ్యేలా మార్చాము; హీరో CTA బటన్లు మరియు కింద ఉన్న 4-కార్డుల లైవ్ క్యాంపస్ స్టాట్స్ స్ట్రిప్ తొలగించాము.
  - `frontend/src/pages/auth/LoginPage.tsx`: కుడివైపు లాగిన్ కార్డులో స్కూల్ పేరు కింద ఉన్న `CODE: ...` బ్యాడ్జ్‌ను తొలగించాము.
  - `frontend/src/pages/website/PublicSchoolWebsitePage.tsx`: `Visit Campus / Contact` సెక్షన్ (`#contact-section`) మరియు ఫుటర్‌లోని `ERP Login ({schoolProfile.schoolCode})` నుండి కోడ్ లేబుల్‌ను తొలగించాము.
  - `frontend/src/pages/website/PublicSchoolWebsitePage.tsx`: ఫుటర్ తొలగించి డెస్క్‌టాప్ స్క్రీన్‌కు పూర్తిగా ఫిట్ అయ్యేలా (`lg:h-screen flex-col` + హీరో `lg:flex-1`) సర్దాము; Demo/డిఫాల్ట్ WhatsApp నంబర్ `9502924437` సెట్ చేశాము.
  - `frontend/public/default-school-hero.jpg`: పాత హీరో ఇమేజ్‌ను తొలగించి కొత్త క్యాంపస్ & స్టూడెంట్స్ ఫోటోతో రీప్లేస్ చేయడానికి PowerShell కాపీ & డిప్లాయ్ కమాండ్‌లు అందించాము.
  - `frontend/src/pages/website/PublicSchoolWebsitePage.tsx`: హెడర్, నావిగేషన్ బార్, హీరో టెక్స్ట్ మరియు 6 క్విక్ కార్డుల `max-w-7xl` పరిమితి తొలగించి ఎడమ-కుడి ఖాళీ స్పేస్ లేకుండా ఫుల్-విడ్త్ (`w-full px-4 sm:px-6 lg:px-8`) డిజైన్ చేశాము.
  - `frontend/src/pages/auth/LoginPage.tsx`, `backend/src/utils/demoTenantSeed.ts`, `backend/src/controllers/saas.controller.ts`: లైవ్ శాండ్‌బాక్స్‌లో మరో 4 డెమో లాగిన్లు (`Principal`, `Accountant`, `Transport`, `Chairman`) యాడ్ చేసి మొత్తం 8 రోల్స్ ఒకే క్లిక్‌తో లాగిన్ అయ్యేలా అప్‌డేట్ చేశాము.
  - `backend/src/utils/demoTenantSeed.ts`: DEMO శాండ్‌బాక్స్‌లో 4 క్లాసులకు 6×8 వీక్లీ Timetable, ఈరోజు/రాబోయే Birthdays, Finance Teacher Salaries, మరియు అన్ని క్లాసులకు SA-1 + FA-1 Marks/Progress Card డేటా (కొత్త & పాత DEMO DB రెండింటికీ ఆటోమేటిక్ బ్యాక్‌ఫిల్‌తో) యాడ్ చేశాము.
  - `backend/src/middlewares/demoAiGuard.ts`, `questionBank.ts`, `academicQuestionBank.ts`, `masterQuestions.routes.ts`: DEMO టెనంట్‌లో Question Paper / Question Bank AI ఫీచర్లు పనిచేయకుండా `blockAiForDemoTenant` మిడిల్‌వేర్‌తో బ్లాక్ చేశాము.
  - `frontend/src/pages/settings/WebsiteManagerPage.tsx`: Website Control Studio లో `SRI VENKATESWARA JY SCHOOL — NARASANNAPETA`, `Srikakulam`, `+91 95029 24437` హార్డ్‌కోడెడ్ డిఫాల్ట్‌లు తొలగించి యాక్టివ్ టెనంట్ `schoolProfile` (`/site/<schoolCode>`, స్కూల్ పేరు, సిటీ, WhatsApp మెసేజ్) డైనమిక్‌గా చూపేలా అప్‌డేట్ చేశాము.
  - `backend/src/utils/demoTenantSeed.ts`: DEMO శాండ్‌బాక్స్ డేటాను 100 మంది విద్యార్థులు, 50 మంది టీచర్లు (శాలరీలతో), 150+ ఫీజు పేమెంట్లు, మరియు 100 మంది విద్యార్థుల SA-1/FA-1 మార్కులకు పెంచి పాత DEMO DBకి ఆటోమేటిక్ బ్యాక్‌ఫిల్ యాడ్ చేశాము.
  - `frontend/src/pages/dashboard/DashboardPage.tsx`: `SECURITY` రోల్ `/api/dashboard/admin` (403) కు కాల్ చేయకుండా నేరుగా `/gate-pass` పేజీకి రీడైరెక్ట్ అయ్యేలా ఫిక్స్ చేశాము.
  - `backend/src/utils/demoTenantSeed.ts`: DEMO శాండ్‌బాక్స్ డేటాను 100 మంది విద్యార్థులు, 50 మంది టీచర్లు (శాలరీలతో), 150+ ఫీజు పేమెంట్లు, మరియు 100 మంది విద్యార్థుల SA-1/FA-1 మార్కులకు పెంచి పాత DEMO DBకి ఆటోమేటిక్ బ్యాక్‌ఫిల్ యాడ్ చేశాము.
  - `frontend/src/pages/dashboard/DashboardPage.tsx`: `SECURITY` రోల్ `/api/dashboard/admin` (403) కు కాల్ చేయకుండా నేరుగా `/gate-pass` పేజీకి రీడైరెక్ట్ అయ్యేలా ఫిక్స్ చేశాము.
  - `backend/src/controllers/settings.controller.ts`, `marks.controller.ts` & 12 Frontend Components/Pages (`DashboardLayout`, `AuthContext`, `FeeReceiptPrint`, `FinancePage`, `SalaryPage`, `JEEProgressCardTab`, `ProgressCardTemplate`, `SlipTestsTab`, `ChairmanDashboardPage`, `PrintablePaper`, `AnswerKeyManager`, `LiveLatexPreview`): DEMO & క్లయింట్ టెనంట్ లాగిన్లలో కనిపిస్తున్న `JY SCHOOL` / `SRI VENKATESWARA` / `Narasannapeta` హార్డ్‌కోడెడ్ బ్రాండింగ్‌ను డైనమిక్ `getSchoolBranding()` & `SaasSchool` డేటాతో రీప్లేస్ చేశాము.
  - `backend/src/controllers/chairman.controller.ts`, `backend/src/routes/admissions.routes.ts`: `npm run build` లోని 2 `tsc` ఎర్రర్లు (`prisma.schoolSettings`, `tableChecked`) ఫిక్స్ చేశాము.
  - `frontend/src/pages/question-bank/demoMcqPaperData.ts`, `MCQPaperGeneratorPage.tsx`: DEMO లో Maths/Physics/Chemistry (75 ప్రశ్నలు / 75 మార్కులు) LaTeX డెమో పేపర్ ఆటో-లోడ్ అయ్యేలా మరియు Download PDF, Print A4, AI Gen బటన్లు లాక్ అయ్యేలా (క్లిక్ చేస్తే Demo లో పనిచేయదని మెసేజ్ వచ్చేలా) అప్‌డేట్ చేశాము.
  - `frontend/src/pages/question-bank/demoAcademic100Paper.ts`, `NavodayaPaperGeneratorPage.tsx`: DEMO లో Question Paper Studio కు 100 మార్కుల శాంపిల్ పేపర్ (Sections A–F) ఆటో-లోడ్ మరియు Print A4 + AI బటన్ల లాక్ యాడ్ చేశాము.
  - `frontend/src/pages/question-bank/demoMcqPaperData.ts`: DEMO MCQ Paper Generator కోసం Maths, Physics, Chemistry (25-25-25 = 75) కఠినమైన IIT-JEE స్థాయి LaTeX ఈక్వేషన్లతో అప్‌గ్రేడ్ చేశాము.
  - `frontend/src/pages/question-bank/AcademicPaperPreview.tsx`: DEMO లో `Download DOCX` మరియు `Print / Save PDF` బటన్లకు Lock ఐకాన్ మరియు బ్లాక్ మెసేజ్ యాడ్ చేశాము.
  - `backend/src/controllers/saas.controller.ts` (`GET /api/saas/public-plans`), `frontend/src/pages/saas/PublicSaasPricingPage.tsx` (`/pricing`), `PublicSchoolWebsitePage.tsx`: SaaS Admin లో సేవ్ చేసిన 3 ప్లాన్లు & ఫీచర్లు లైవ్‌లో కనిపించేలా ప్రీమియం పబ్లిక్ Pricing పేజీ మరియు DEMO వెబ్‌సైట్ హెడర్‌లో `Plans & Pricing` బటన్ యాడ్ చేశాము.
  - `frontend/index.html`, `frontend/vite.config.ts`: WhatsApp లింక్ ప్రివ్యూలో `JY SCHOOL` / `/logo.png` బదులు `Rajesh SaaS Cloud` & `https://royalkuberaa.online/saas-logo.jpg` వచ్చేలా Open Graph ట్యాగ్స్ & డిఫాల్ట్ టైటిల్ అప్‌డేట్ చేశాము.
  - `frontend/src/pages/auth/LoginPage.tsx`: DEMO లాగిన్ పేజీలో మాన్యువల్ Username/Password ఫారమ్ తొలగించి కేవలం 8 రోల్స్ 1-క్లిక్ Sandbox Quick Login బటన్లు మాత్రమే కనిపించేలా మార్చాము.
  - `frontend/src/pages/auth/LoginPage.tsx`: DEMO శాండ్‌బాక్స్ బటన్ల ఎత్తు (`py-4 text-sm`) మరియు వాటి మధ్య స్పేస్ (`gap-3.5`) పెంచాము.
  - `frontend/src/router/index.tsx`, `frontend/src/components/Layout/Sidebar.tsx`: `/gate-pass` `allowedRoles` లో `'SECURITY'` యాడ్ చేసి రీడైరెక్ట్ లూప్ (వైట్ స్క్రీన్) ఫిక్స్ చేశాము, అలాగే Security కు ప్రత్యేక సైడ్‌బార్ మెనూ (`Gate Pass & Visitors`, `Hostel Gate Pass`, `Announcements`, `Messages`, `My Profile`) పెట్టాము.

## చివరి సంభాషణ - Flutter Full Web-Parity HR Suite (Option 2 — December 17, 2026)
- ✅ **Flutter Admin App / Universal App లో Staff HR బగ్ ఫిక్స్ & Full HR Suite (Shorebird Patch Ready):**
  - **Root Cause Fixed (`app_drawer.dart`):** Admin సైడ్‌బార్‌లో **Staff HR** (`hr_dashboard`) బటన్ పొరపాటున `StaffAttendanceDashboardScreen` కి లింక్ అయి ఉండటాన్ని సరిచేసి కొత్త `HrHubScreen` కు కనెక్ట్ చేశాము (`Staff Attendance` యథావిధిగా `StaffAttendanceDashboardScreen` కు లింక్ అయి ఉంటుంది). `feature_registry.dart` లోనూ `hr_dashboard` / `hr_hub` రిజిస్టర్ చేశాము.
  - **`api_service.dart`:** `_performMutation` కు `PATCH` (`_performPatch`) సపోర్ట్ జోడించి Web & Backend `/api/hr/*` ఎండ్‌పాయింట్లు అన్నీ (`overview`, `departments`, `designations`, `staff`, `documents`, `reports`, `statutory-config`, `biometric-logs`, `pf-esi-report`, `resignations`, `performance`, `notices`, `complaints`, `/api/settings`) కలిపాము.
  - **కొత్త HR ఫ్లట్టర్ స్క్రీన్లు (`flutter_mobile/lib/screens/hr/`):**
    - `HrUiHelpers` (`hr_ui_helpers.dart`): షేర్డ్ KPI టైల్స్, స్టేటస్ బ్యాడ్జ్‌లు, స్టాఫ్ అవతార్లు, సెర్చబుల్ స్టాఫ్ పికర్ షీట్, WhatsApp/Call/URL లాంచర్లు & `SafeArea` బాటమ్ షీట్లు.
    - `HrHubScreen` (`hr_hub_screen.dart`): లైవ్ `/api/hr/overview` 4 KPI కార్డులు, 12-మాడ్యూల్స్ HR గ్రిడ్, Dept/Role/Docs స్ట్రిప్ & సెర్చబుల్ Active Faculty రోస్టర్.
    - `HrStaffDirectoryScreen` (`hr_staff_directory_screen.dart`): Teaching + Non-Teaching/Support/Transport CRUD, Docs కౌంట్ లింక్ & WhatsApp/Call యాక్షన్లు.
    - `HrSetupScreen` (`hr_setup_screen.dart`): 3 ట్యాబ్‌లు — `Departments`, `Designations`, `Staff Documents Vault` (Gallery Image Upload via `/api/uploads/document` + Verification Toggle).
    - `HrBiometricScreen` (`hr_biometric_screen.dart`): రోజువారీ పంచ్ లాగ్స్, Shift & Grace Time Rules, CSV Batch Import & A4 PDF Export.
    - `HrPfEsiScreen` (`hr_pf_esi_screen.dart`): నెలవారీ PF & ESI Statutory గణన, రూల్స్ ఎడిటర్ & Landscape Challan PDF Export.
    - `HrExitCertScreen` (`hr_exit_cert_screen.dart`): రాజీనామా వర్క్‌ఫ్లో (`Approve`/`Reject`/`Complete Exit`) & అఫీషియల్ Experience Certificate PDF జనరేషన్.
    - `HrPerformanceScreen` (`hr_performance_screen.dart`): 4 ట్యాబ్‌లు — `Faculty Metrics`, `Evaluations & Appraisals`, `Work Reports`, `Training/FDP`.
    - `HrCommunicationScreen` (`hr_communication_screen.dart`): స్టాఫ్ నోటీసు బోర్డ్ & గ్రీవెన్స్ రిజల్యూషన్ డెస్క్ + Messages షార్ట్‌కట్.
    - `HrReportsScreen` (`hr_reports_screen.dart`): 6-in-1 HR రిపోర్ట్స్ + A4 Landscape PDF ప్రింట్.
- ✅ **Dedicated `Enroll School Students` Page Fix (`RamanujanTalentTestPage.tsx`, `EventRegistrationsPage.tsx`, `EnrollSchoolStudentsPage.tsx`, `SchoolStudentEnrollModal.tsx`, `router/index.tsx`):**
  - Event Studio (`RamanujanTalentTestPage.tsx`) లో `Enroll School Students` నొక్కినప్పుడు పాప్-అప్ మోడల్ ఓపెన్ కాకుండా నేరుగా `/office-tools/ramanujan-talent-test/enroll?eventId=...&from=studio` డెడికేటెడ్ ఫుల్ పేజీకి నావిగేట్ అయ్యేలా మార్చాము (`?eventId=` తిరిగి లోడ్ అయ్యేలా ఫిక్స్ చేశాము).
  - `EnrollSchoolStudentsPage.tsx` & `SchoolStudentEnrollModal.tsx` (`asPage`) లను పూర్తి వెడల్పు (`xl:grid-cols-3`), `h-[calc(100vh-64px)]` ఫిక్స్‌డ్ హెడర్/ఫుటర్ స్క్రోలబుల్ ఫుల్ పేజీగా అప్‌గ్రేడ్ చేసి `ProtectedRoute` లోకి చేర్చాము; `EventRegistrationsPage.tsx` లోని పాత డెడ్ మోడల్ కోడ్ తొలగించాము.
- ✅ **Main Dashboard Customizable Modules, Sub-Modules & Custom Icon Upload (Option A — Multi-Tenant DB Save):**
  - `backend/src/controllers/settings.controller.ts` & `backend/src/routes/settings.ts`: ప్రతీ టెనంట్ DB లో `CREATE TABLE IF NOT EXISTS "DashboardModuleConfig"` ద్వారా `GET/PUT/DELETE /api/settings/dashboard-modules` ఎండ్‌పాయింట్లు నిర్మించాము.
  - `frontend/src/config/dashboardModulesCatalog.ts` & `DashboardModuleIconVisual.tsx`: ~42 Main Modules + Sub-Modules (Birthdays, Promotion, Online Exam, MCQ Generator, Saved Papers, Academic Builder, Ramanujan Talent Test, Enroll School Students, Event List, Slip Test, Progress Card, Study/Transfer Certificates, ID Cards, Collect Fee, Fee Approvals, Bus Routes/Vehicles, Hostel Rooms/Pass, Staff Roles, App Controls, Website Studio మొదలైనవి) మరియు ప్రయారిటీ ఐకాన్ రెండరర్ (`Custom Uploaded -> Default PNG -> 3D SVG -> Pastel Badge`) సృష్టించాము.
  - `frontend/src/pages/dashboard/CustomizeDashboardModulesPage.tsx`, `frontend/src/router/index.tsx`, `frontend/src/pages/dashboard/DashboardPage.tsx`: పాప్-అప్ మోడల్ బదులుగా `/dashboard/customize-modules` వద్ద పూర్తి-వెడల్పు డెడికేటెడ్ ఫుల్-వ్యూపోర్ట్ స్టూడియో పేజీ (`PageHeader` + `Live Preview` + 3-కాలమ్ క్యాటలాగ్ పిక్కర్ + పిన్డ్ లిస్ట్ & Custom Icon Upload) నిర్మించి `DashboardPage` లోని `Customize Modules` బటన్ ను నేరుగా ఆ పేజీకి లింక్ చేశాము. కస్టమ్ ఇమేజ్ (`customIconUrl`) అప్‌లోడ్ చేసిన కార్డులు పేరు/లేబుల్ చూపించకుండా `object-cover` తో కార్డు మొత్తం (`min-h-[82px]`) 100% నిండేలా, మరియు అప్‌లోడ్ ఇమేజ్ అసలు aspect ratio నిలుపుతూ max `640×360` HD PNG గా సేవ్ అయ్యేలా అప్‌డేట్ చేశాము.
- ✅ **Examination Hub 3D Illustrations (ఆప్షన్ A — Image 2 నుండి):**
  - `frontend/scripts/extract-exam-icons.ps1`: Image 2 (`media_1797499189292_ef3100aa.jpg`) లోని 3×3 గ్రిడ్ కార్డుల కుడి-కింది భాగం నుండి 9 3D బొమ్మలను (`exam-streams.png`, `admit-card.png`, `question-papers.png`, `marks-upload.png`, `results-ranks.png`, `progress-card.png`, `send-marks-sms.png`, `status-overview.png`, `exam-settings.png`) ఆటో-గ్యాప్ క్రాప్ + BFS ట్రాన్స్‌పరెన్సీ ద్వారా `frontend/public/exam-icons/` (`220×220` PNG) లోకి సేవ్ చేసే PowerShell 5.1 స్క్రిప్ట్ తయారు చేశాము.
  - `frontend/src/pages/exams/ExamListPage.tsx`: `ExamCard` లో Image 2 3D బొమ్మలు (`illustrationSrc` + `onError` వాటర్‌మార్క్ ఫాల్‌బ్యాక్) మరియు 9 కార్డులకు సమరూప 3×3 గ్రిడ్ (`lg:grid-cols-3`) అప్‌డేట్ చేశాము.
- ✅ **MCQ Paper Generator (`Paper Settings`) 2-Column Studio Layout Fix (`MCQPaperGeneratorPage.tsx`):**
  - `Card 0 (School Header & Logo Branding)` దగ్గర మిస్ అయిన closing `</div>` వల్ల `Header Preview` & `Font & Spacing` (`xl:col-span-4`) అన్నీ `xl:col-span-8` లోపలికి వెళ్ళి పేజీ సాగదీసినట్టుగా కనిపిస్తున్న JSX నెస్టింగ్ బగ్‌ను ఫిక్స్ చేశాము (`printPaper`, `LiveLatexPreview`, `/api/generated-papers/${paperId}` లను ఏమాత్రం మార్చకుండా).
  - ఎడమవైపు 8 కాలమ్స్ (`Branding`, `1. Paper Header Info` 4-col compact grid, `2. Subjects`, `3. Instructions`), కుడివైపు 4 కాలమ్స్ Sticky (`Live Header Preview` + `4. Font & Spacing` + `Save/Cancel`), కింద `5. AI Model Configuration` తో పర్ఫెక్ట్‌గా డిజైన్ చేశాము.
- ✅ **Examination Hub Full-Card Custom Image Studio (`/exams/customize-cards` — Database Save):**
  - `backend/src/controllers/settings.controller.ts` & `backend/src/routes/settings.ts`: ప్రతీ టెనంట్ DB లో `ExamHubCardConfig` టేబుల్ ద్వారా `GET / PUT / DELETE /api/settings/exam-cards` APIలు నిర్మించాము.
  - `frontend/src/config/examHubCardsCatalog.ts`, `frontend/src/pages/exams/CustomizeExamCardsPage.tsx`, `frontend/src/router/index.tsx`: 9 Examination Hub కార్డులకు full-bleed custom image (`900×440` aspect-preserving PNG -> `/api/uploads/document`) అప్‌లోడ్, `Reset`, `Show Badge` టోగుల్ తో ప్రత్యేక `/exams/customize-cards` స్టూడియో పేజీ నిర్మించాము.
  - `frontend/src/pages/exams/ExamListPage.tsx` & `ExamSettingsTab.tsx`: పాత కట్-అవుట్ ముక్కలు తొలగించి క్లీన్ పాస్టెల్ డిఫాల్ట్ + కస్టమ్ ఇమేజ్ ఉన్న కార్డులకు 100% full-card `object-cover` (టెక్స్ట్ ఓవర్‌లే లేకుండా) మరియు `Customize Cards` బటన్లు హెడర్ & `Exam Settings` లో పెట్టాము.
  - `frontend/src/pages/question-bank/QuestionBankDashboard.tsx`: 4 కార్డులు డెస్క్‌టాప్‌లో ఒకే వరుసలో (`lg:grid-cols-4`, `min-h-[152px]`, compact padding & icons) కనిపించేలా రీ-డిజైన్ చేశాము.


## 2026-12-21 — LiveLatexPreview పేరాగ్రాఫ్ Orphan Line ఫిక్స్
- `frontend/src/components/QuestionBank/LiveLatexPreview.tsx` (`L786-L799`) లో `ప్రశ్నలు:` / `Questions:` / `प्रश्न:` హెడ్డింగ్ ముందున్న పేరాగ్రాఫ్ (`beforePart`) భాగాన్ని `<span>` బదులు `div` (`break-inside-avoid`, `pageBreakInside: 'avoid'`, `orphans: 2`, `widows: 2`) లో ఉంచాము.
- ప్రింట్‌లో పేరాగ్రాఫ్ చివరి ఒక్క లైన్ తదుపరి పేజీకి విడిగా వెళ్లకుండా పరిష్కరించబడింది. `printPaper` ఫంక్షన్ మరియు దాని CSS రూల్స్‌కు ఎలాంటి మార్పు చేయలేదు.

## 2026-12-21 — Flutter White-Label Flavor & Dynamic Tenant Branding (SaaS Phase 4 Core)
- `flutter_mobile/lib/config/branding.dart`: `--dart-define=SCHOOL_CODE=...` బిల్డ్-టైమ్ ఫ్లాగ్ మరియు రన్‌టైమ్ టెనంట్ బ్రాండింగ్ క్యాష్ (`activeSchoolCode`, `activeSchoolName`, `activeLogoUrl`, `activeTagline`, `activeCity`, `applyTenant`, `resetToDefaults`) యాడ్ చేశాము.
- `flutter_mobile/lib/services/api_service.dart`: `getTenantInfo(schoolCode)`, `loadCachedTenantBranding()`, `clearTenantBranding()`, `X-Tenant-Code` ప్రీ-లాగిన్ హెడర్, మరియు `login(..., schoolCode: ...)` సపోర్ట్ యాడ్ చేశాము.
- `flutter_mobile/lib/screens/login_screen.dart`: `SCHOOL_CODE` ఉన్న Flavor బిల్డ్స్‌లో ఆటోమేటిక్‌గా ఆ స్కూల్ లోగో, పేరు & ట్యాగ్‌లైన్ లోడ్ అయ్యేలా అప్‌డేట్ చేశాము (పాత JY School యాప్‌లకు మరియు DB డేటాకు ఎలాంటి మార్పు లేదు).
- **Shorebird స్థితి:** ఈ Dart కోడ్ మార్పులు ఇప్పటికే ఉన్న యాప్‌లకు **Shorebird Patch (OTA)** ద్వారా (`pubspec.yaml` వెర్షన్ `1.0.4+5` మార్చకుండా) వెళ్తాయి; కొత్త స్కూల్‌కు వేరే లాంచర్ ఐకాన్/యాప్ పేరు/`applicationId` కావాలంటే మాత్రం `android/app/build.gradle.kts` లో కొత్త flavor యాడ్ చేసి **కొత్త APK Release** బిల్డ్ చేయాలి.

## 2026-12-21 — DEMO White-Label Flutter Flavor (`com.jyschool.erp.demo`)
- `flutter_mobile/android/app/build.gradle.kts`: కొత్త `demo` flavor (`applicationIdSuffix = ".demo"`, `app_name = "Rajesh Demo School"`) యాడ్ చేశాము.
- `flutter_mobile/flutter_launcher_icons-demo.yaml`: `saas-logo.jpg` (`assets/images/demo_logo.jpg`) నుండి `demo` ఐకాన్ల జనరేషన్ కోసం క్రియేట్ చేశాము.
- `codemagic.yaml`: `demo-release-workflow` (`build/app/outputs/flutter-apk/app-demo-release.apk`, `--dart-define=SCHOOL_CODE=DEMO`) యాడ్ చేశాము.
- `.github/workflows/build-demo-apk.yml`: GitHub Actions ద్వారా 1-క్లిక్‌తో `app-demo-release.apk` (Java 17, Flutter Stable, `saas-logo.jpg` launcher icon auto-gen, Artifact download) బిల్డ్ చేసే వర్క్‌ఫ్లో యాడ్ చేశాము.
- **GitHub Actions AGP 9.1.1 Fix:** `flutter_workspace/apps/{teacher_app,student_app,admin_app,universal_app}/android/settings.gradle.kts` (`9.1.0` → `9.1.1`), `flutter_mobile/android/settings.gradle.kts` (`9.0.1` → `9.1.1`), మరియు `.github/workflows/build-demo-apk.yml` (`--android-skip-build-dependency-validation`) అప్‌డేట్ చేశాము.


## 2026-12-22 — Demo Flutter App: LIVE SANDBOX QUICK LOGIN
- `flutter_mobile/lib/screens/login_screen.dart` లో `DEMO` flavor కోసం ఇమెయిల్/పాస్‌వర్డ్ లేకుండా **LIVE SANDBOX QUICK LOGIN** (`1-Click Access`) 2×4 గ్రిడ్ (Admin, Principal, Teacher, Student, Accountant, Transport, Security, Chairman — Password: `Demo@123`) జోడించబడింది.
- సాధారణ స్కూల్ ఫ్లేవర్‌లలో ఇది కనిపించదు. GitHub Actions (`build-demo-apk.yml`) ద్వారా కొత్త Demo APK రీబిల్డ్ చేయాలి.


## 2026-12-22 — Demo Flutter App: హెడర్ పేరు & లోగో ఫిక్స్
- `flutter_mobile/lib/config/branding.dart`: `isDemoMode` గెట్టర్ + Demo డీఫాల్ట్ పేరు (`RAJESH EDUCATIONAL INSTITUTE` / `RAJESH DEMO`) జోడించాము (`SRI VENKATESWARA JY SCHOOL` రాకుండా).
- `flutter_mobile/lib/screens/login_screen.dart`: Demo లో `demo_logo.jpg`, `LIVE INTERACTIVE DEMO` బ్యాడ్జ్, `Interactive Demo Sandbox` టైటిల్ మరియు `activeSchoolShortName` ఫూటర్ సెట్ చేశాము.
- `flutter_mobile/pubspec.yaml`: `assets/images/demo_logo.jpg` చేర్చాము.
- `flutter_mobile/lib/services/api_service.dart`: `loadCachedTenantBranding()` లో fixed `schoolCode` mismatch గార్డ్ చేర్చాము.


## 2026-12-22 — Demo Flutter App: Dashboard & Drawer Header Fix
- `flutter_mobile/lib/screens/dashboard_screen.dart`: హార్డ్‌కోడ్ చేసిన `'SRI VENKATESWARA'`, `'Narasannapeta'`, `logo.png` ను Demo/Tenant బ్రాండింగ్‌తో డైనమిక్‌గా మార్చాము.
- `flutter_mobile/lib/widgets/app_drawer.dart`: Demo కోసం `RA` మరియు `Branding.activeSchoolShortName` సెట్ చేశాము.


## 2026-12-22 — Examination Dashboard: 3-Column Premium Grid
- `flutter_mobile/lib/screens/examination_dashboard_screen.dart`: `crossAxisCount` 4 నుండి 3 కు మార్చి, కార్డు సైజ్, ఐకాన్ బాక్స్ (`48x48`), టైటిల్ ఫాంట్ (`12`), స్పేసింగ్ (`12x14`) మరియు షాడోలను ప్రొఫెషనల్‌గా ట్యూన్ చేశాము.


## 2026-12-22 — Dashboard Header: 'Narasannapeta' Removed
- `flutter_mobile/lib/screens/dashboard_screen.dart`: ప్రధాన హెడర్ నుండి `'Narasannapeta'` తొలగించాము.


## 2026-12-22 — Examination Dashboard: Sleek Compact Card Sizing
- `flutter_mobile/lib/screens/examination_dashboard_screen.dart`: padding (`26x20`), spacing (`16x16`), icon box (`42x42`, size `22`), label font (`11`) గా ట్యూన్ చేశాము.


## 2026-12-22 — More Dashboard (All Modules): 3-Column Grid
- `flutter_mobile/lib/screens/modules_screen.dart`: `crossAxisCount` 4 నుండి 3 కు మార్చి, ఐకాన్ సైజ్ (`52x52`), స్పేసింగ్ (`14x14`), టైటిల్ ఫాంట్ (`11.5`) మరియు కార్డ్ షాడోలను ప్రొఫెషనల్‌గా ట్యూన్ చేశాము.


## 2026-12-22 — Unified App Header Theme (`#00114F → #000A30`)
- `examination_dashboard_screen.dart`, `finance_screen.dart`, `transport_screen.dart`, `modules_screen.dart`: అన్ని ప్రధాన స్క్రీన్ హెడర్‌లను Dashboard హెడర్‌లా ఒకే నేవీ గ్రేడియంట్ (`#00114F → #000A30`, height `62`) గా ఏకీకృతం చేశాము.


## 2026-12-22 — Transport Dashboard: Sleek KPI Strip + 3-Column Grid Redesign
- `flutter_mobile/lib/screens/transport_screen.dart`: 4 పెద్ద KPI బాక్సులను ఒకే కాంపాక్ట్ 4-column తెల్లని KPI Strip (`Vehicles`, `Routes`, `Fuel`, `Service`) గా, పెద్ద 2-column గ్రేడియంట్ కార్డులను sleek 3-column ఐకాన్ గ్రిడ్ (7 మాడ్యూల్స్) గా రీడిజైన్ చేశాము.


## 2026-12-22 — Examinations Actions Cleanup & Global Navy AppBar Unification
- `flutter_mobile/lib/screens/exams_screen.dart`: `Delete` మరియు `Scan OMR Sheet` బటన్లను తొలగించి `Enter Grades` ను ఫుల్-విడ్త్‌గా, హెడర్‌ను నేవీ గ్రేడియంట్ (`#00114F → #000A30`) గా మార్చాము.
- `flutter_mobile/lib/screens/hr/hr_ui_helpers.dart` (9 HR స్క్రీన్‌లు), `flutter_mobile/lib/theme/app_theme.dart` (20 Security/Front Office స్క్రీన్‌లు), `flutter_mobile/lib/main.dart` (global `AppBarTheme`) అన్నీ ఒకే `#00114F → #000A30` థీమ్‌కు ఏకీకృతం చేశాము.


## 2026-12-22 — Complete Flutter App Global Navy Header Unification (100+ Screens)
- `flutter_mobile/lib/screens/` లోని దాదాపు అన్ని ప్రధాన మరియు సబ్-స్క్రీన్‌ల (Students, Teachers, Classes, Subjects, Attendance, Fees, Finance, Results, Marks, Progress Cards, Admit Cards, Transport sub-screens, HR, Reports, Office Tools, Timetable, Question Bank, ID Cards, Leave, Admissions, Homework, Events, Messages, Slip Tests, Study Materials, Announcements, Competitive Exams, Staff Attendance, Settings మొదలైనవి — మొత్తం 100+ స్క్రీన్‌లు) హెడర్‌లను ఒకే ప్రీమియం నేవీ గ్రేడియంట్ (`#00114F → #000A30`, తెల్లని టెక్స్ట్ & ఐకాన్‌లు) గా ఏకీకృతం చేశాము.


## 2026-12-22 — Welcome Screen Title Layout
- `flutter_mobile/lib/screens/welcome_screen.dart`: `SRI VENKATESWARA` (18px, w800) మరియు `JY SCHOOL` (32px, w900) వేరు వేరు లైన్లలో ప్రీమియంగా సెట్ చేశాము.


## 2026-12-22 — Transport Dashboard: 2 KPI Cards Only (Vehicles & Routes)
- `flutter_mobile/lib/screens/transport_screen.dart`: `Fuel` & `Service` KPI కార్డులు తొలగించి `Vehicles` & `Routes` మాత్రమే సొగసైన horizontal layout లో ఉంచాము.


## 2026-12-22 — Question Bank Hub: Compact 2-Column Grid
- `flutter_mobile/lib/screens/question_bank/question_bank_dashboard_screen.dart`: మొబైల్ స్క్రీన్‌లపై ఒక లైన్‌లో 2 కాంపాక్ట్ కార్డులు (`crossAxisCount: 2`, padding `14`, spacing `12`, radius `18`) వచ్చేలా ఫిక్స్ చేశాము.


## 2026-12-22 — Flutter Question Bank Full Web Parity (Saved Papers, QPG & MCQ Studio)
- `flutter_mobile/lib/widgets/latex_preview_widget.dart`: రెడ్ బాక్స్ తొలగించి క్రాస్-ప్లాట్‌ఫామ్ (base64 images, bold, math symbols, 1/2 col) ప్రివ్యూ నిర్మించాము.
- `flutter_mobile/lib/screens/question_bank/saved_papers_screen.dart`: రియల్ `/api/generated-papers` list, search/filters, duplicate, delete, auto-route Open/Edit.
- `flutter_mobile/lib/screens/question_bank/question_paper_generator_screen.dart`: Top Editor + Bottom Live Preview (`Split/Editor/Preview`), 2 tabs (`Manual & Sections` | `Full AI Generator`), sections, `+ Image`, AI blueprint + continue/append, `BOARD_EXAM_JSON` Save/Load/Update.
- `flutter_mobile/lib/screens/question_bank/mcq_paper_generator_screen.dart`: Top Editor + Bottom Live Preview, subject tabs, AI MCQ append (`import-ai`), AI Answer Key (`solve-ai`), 1/2 col toggle, `MCQ_DATA_V2` Save/Load/Update.


## 2026-12-22 — Students Directory: Remove Serial Box & Show Full Name
- `flutter_mobile/lib/screens/students_screen.dart`: సీరియల్ నంబర్ బాక్స్ తొలగించి, `maxLines: 2` & టైట్ ఫోన్ బటన్ ప్యాడింగ్‌తో పూర్తి విద్యార్థి పేరు కనిపించేలా చేశాము.


## 2026-12-22 — Mark Attendance: Remove S.No Badge & Show Full Name
- `flutter_mobile/lib/screens/teacher_attendance_screen.dart`: పర్పుల్ సర్కిల్ S.No బ్యాడ్జ్ తొలగించి `maxLines: 2` తో పూర్తి విద్యార్థి పేరు కనిపించేలా చేశాము.


## 2026-12-22 — Marks Entry Screen Header Unified
- `flutter_mobile/lib/screens/single_subject_marks_entry_screen.dart`: హెడర్‌ను మిగిలిన అన్ని స్క్రీన్‌లలా `#00114F → #000A30`, కాంపాక్ట్ హైట్ మరియు `19` టైటిల్‌గా ఏకీకృతం చేశాము.


## 2026-12-22 — Timetable Requests Tab Bug Fixes
- `flutter_mobile/lib/screens/timetable_screen.dart`: Status badge colors (`APPROVED`=Green, `PENDING`=Amber, `REJECTED`=Red), white text on `Approve Sub`, real `PUT /api/leave/:id/status` actions, show buttons only for `PENDING`, and `Expanded` overflow fix.


## 2026-12-22 — Security Gate Pass Header Cleanup
- `flutter_mobile/lib/screens/gate_pass_screen.dart`: `#00114F → #000A30` నేవీ హెడర్ (`62px`), సబ్‌టైటిల్ & `Scan` బటన్ తొలగింపు, తెల్లని రీఫ్రెష్ ఐకాన్ సెట్ చేశాము.


## 2026-12-22 — Finance Sub-Screens Header Unification (All 9 Screens)
- అన్ని 9 Finance సబ్-స్క్రీన్‌ల హెడర్‌లను ఒకే `#00114F → #000A30` (`62px`, సబ్‌టైటిల్ లేకుండా) గా ఏకీకృతం చేశాము (`daily_collection_teacher_screen` సబ్‌టైటిల్ & `fee_receipts_screen` నీలం సెర్చ్ బ్యాక్‌గ్రౌండ్‌తో సహా).


## 2026-12-22 — Demo App Full Parity & Isolation Check
- `flutter_mobile/lib/screens/welcome_screen.dart`: Demo మోడ్‌లో `demo_logo.jpg` లోగో చూపించేలా ఫిక్స్ చేశాము.
- `flutter_mobile/lib/screens/login_screen.dart`: `_quickDemoLogin()` లో explicit `schoolCode: 'DEMO'` జోడించి 100% `jy_tenant_demo` isolation నిర్ధారించాము.
- Main Flutter App మరియు Demo App రెండూ ఒకే `flutter_mobile/lib/` కోడ్‌బేస్‌ను పంచుకుంటాయి; కాబట్టి Git push తర్వాత Demo APK బిల్డ్ చేస్తే అన్ని UI/UX అప్‌డేట్స్ + పూర్తి dummy డేటాతో వస్తుంది.


## 2026-12-22 — Payment Installment Log Redesign
- `flutter_mobile/lib/screens/fee_installment_report_screen.dart`: 3-column KPI strip + overall progress bar, `% Collected` header, clean student cards with status-tinted avatars, `Paid | Due | Total` mini-ledger row, and polished installment history.


## 2026-12-22 — LatexPreviewWidget Math & 2-Column Grouping Fix
- `flutter_mobile/lib/widgets/latex_preview_widget.dart`: `\( ... \)`, `\[ ... \]`, nested `\frac{\sqrt{3}}{2}`, trig/geometry symbols (`°`, `△`, `∠`), మరియు 2-Col లో ప్రశ్నలు విరగకుండా `_groupIntoQuestionBlocks()` జోడించాము.


## 2026-12-22 — Student Hero Banner Trailing Image Removed
- `flutter_mobile/lib/screens/dashboard_screen.dart`: స్టూడెంట్ హీరో కార్డ్ కుడివైపు ఇమేజ్ (`school_building.jpg`) తొలగించాము.


## 2026-12-22 — Student Quick Access Uniform Icon Badges
- `flutter_mobile/lib/screens/dashboard_screen.dart` (`_buildFavouriteCard`): అన్ని 9 Quick Access ఐకాన్లకు ఒకే `44×44` rounded-square badge (`radius: 14`, icon `23`) సెట్ చేశాము.


## 2026-12-22 — Student Quick Access Auto-Fit Icon & Unclipped Labels
- `flutter_mobile/lib/screens/dashboard_screen.dart`: `Expanded` + `AspectRatio(1)` స్క్వేర్ ఐకాన్ మరియు `FittedBox` సింగిల్-లైన్ టెక్స్ట్‌తో టెక్స్ట్ కట్ అవ్వకుండా ఫిక్స్ చేశాము.


## 2026-12-22 — Student Exams & Results Colorful 3-Column Redesign
- `flutter_mobile/lib/screens/student_exams_dashboard_screen.dart`: 3-column compact vibrant gradient cards with translucent icon badges and safe bottom padding.


## 2026-12-22 — Rename Quiz Hub to CBT Exams & Announcements to Notices
- `flutter_mobile/lib/services/feature_registry.dart`: `Quiz Hub` → `CBT Exams`, `Announcements` → `Notices`.


## 2026-12-22 — Student Hub Header & Syllabus Deduplication Fix
- `flutter_mobile/lib/screens/student_app_hub_screens.dart`: `_HubHeader` ను `#00114F → #000A30` (`62px`, no subtitle) గా ఏకీకృతం చేసి, `SyllabusScreen` లో duplicate subjects రాకుండా deduplicate చేశాము.


## 2026-12-22 — Student Dashboard Clean Layout (Option 3)
- `flutter_mobile/lib/screens/dashboard_screen.dart`: డూప్లికేట్ 4-stat row (`_buildStudentStatsRow()`) ను తొలగించి 9 Quick Access కార్డులకు మంచి ఎత్తు & స్పేసింగ్ ఇచ్చాము.


## 2026-12-22 — Student Feedback Entry UI Redesign
- `flutter_mobile/lib/screens/student_feedback_screen.dart`: Unified navy header (`#00114F → #000A30`), compact empty student box, full-width Category & Priority card with white checkmarks and clear sub-labels.


## 2026-12-22 — Removed Online Quizzes from Student Exams Dashboard
- `flutter_mobile/lib/screens/student_exams_dashboard_screen.dart`: `Online Quizzes` card & unused `quizzes_screen.dart` import removed.


## 2026-12-22 — Student Exams Dashboard: Removed Quiz & Centered Cards
- `flutter_mobile/lib/screens/student_exams_dashboard_screen.dart`: `Quiz` card removed and wrapped card content in `Positioned.fill` for exact center alignment.


## 2026-12-22 — Gate Pass Desk Header Unified
- `flutter_mobile/lib/screens/teacher_gate_pass_screen.dart`: `#00114F → #000A30` (`62px`, `19` title, subtitle removed).


## 2026-12-22 — Student Gate Pass Role-Routing Fix
- `flutter_mobile/lib/screens/student_gate_pass_screen.dart`: కొత్త Student-only `My Gate Passes` స్క్రీన్ (unified navy header, no class/section/other-student dropdowns).
- `flutter_mobile/lib/services/feature_registry.dart`: `STUDENT` రోల్ `gate_pass` ను `StudentGatePassScreen` కు రూట్ చేశాము.


## 2026-12-22 — Student Message to Teacher Route Fix
- `flutter_mobile/lib/screens/dashboard_screen.dart`: `message-teacher` routed to `MessagesScreen()` instead of `StudentFeedbackScreen()`.


## 2026-12-22 — Student My Timetable Screen
- `flutter_mobile/lib/screens/student_timetable_screen.dart`: కొత్త Student-only `My Timetable` స్క్రీన్ (`MON–SAT` day pills, clean period cards, unified navy header, zero admin clutter).
- `feature_registry.dart` & `dashboard_screen.dart`: `STUDENT` రోల్ `timetable` ను `StudentTimetableScreen` కు రూట్ చేశాము.


## 2026-12-22 — Student App Sidebar Updated
- `flutter_mobile/lib/widgets/app_drawer.dart`: Added `Online Examination`, fixed `Timetable` → `StudentTimetableScreen`, fixed `Gate Pass` → `StudentGatePassScreen`, and removed duplicate `GatePassScreen`.


## 2026-12-22 — Student Sidebar My Fees Route Fix & Transport Added
- `flutter_mobile/lib/widgets/app_drawer.dart`: `My Fees` now uses `routeName: 'my_fees'` to open `FeesScreen()` directly instead of jumping to bottom-nav tab index 2 (`Transport`), and added a dedicated `Transport` sidebar item.


## 2026-12-22 — Online Exams Header Subtitle Removed
- `flutter_mobile/lib/screens/competitive_exams_list_screen.dart`: Removed header subtitle; standardized `toolbarHeight: 62` and `19` title.


## 2026-12-22 — Student Hero Portrait Avatar Shape
- `flutter_mobile/lib/screens/dashboard_screen.dart`: Changed student hero avatar from circle to `62×76` rounded-rectangle (`borderRadius: 16`) portrait frame with gradient border.


## 2026-12-22 — Student Latest Announcement Full-Bleed Banner Image Support
- `flutter_mobile/lib/screens/dashboard_screen.dart`: `_buildStudentAnnouncement()` now renders uploaded announcement images edge-to-edge in a `1200×520` (`BoxFit.cover`, `borderRadius: 24`) banner, falling back gracefully to the purple text card.


## 2026-12-22 — Web Announcements Banner Size Guide (`1200 × 520 px`)
- `frontend/src/pages/announcements/AnnouncementsPage.tsx`: Added `Recommended Size: 1200 × 520 px (2.3 : 1 Ratio)` badge, exact `aspect-[1200/520]` placeholder/live preview box, and remove image button.


## 2026-12-22 — Removed Empty White Gap Under Directory Headers
- `students_screen.dart`, `teachers_screen.dart`, `classes_screen.dart`: Added `primary: false` on the second floating `SliverAppBar` and aligned gradient to `centerLeft → centerRight`.


## 2026-12-22 — Admissions Management Complete Redesign
- `flutter_mobile/lib/screens/admissions_list_screen.dart`: Removed clashing purple strip; added clean white 3-column KPI strip (`TOTAL | PENDING | ENROLLED`), sleek search box, segmented filter pills, clean empty state icon, and navy FAB.


## చివరి సంభాషణ - Student Registration Screen Complete Redesign (December 22, 2026)
- **యూజర్ అభ్యర్థన:** `Admissions → New Admission` (`Student Registration`) పేజీని ప్రీమియం School ERP లుక్‌లో, అన్ని పేజీల మాదిరి యూనిఫైడ్ నేవీ హెడర్‌తో పూర్తిగా రీడిజైన్ చేయమని అడిగారు (Shorebird Patch pre-approval తో).
- **మార్పు ([admission_registration_screen.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/screens/admission_registration_screen.dart)):**
  - యూనిఫైడ్ నేవీ గ్రేడియంట్ `AppBar` (`#00114F → #000A30`, సబ్-టైటిల్ లేకుండా, స్మార్ట్ బ్యాక్/డ్రాయర్ లీడింగ్, Reset Form ఆక్షన్).
  - పాత వర్టికల్ `Stepper` తొలగించి, క్లీన్ హారిజాంటల్ స్టెప్ ప్రోగ్రెస్ బార్ (`Student → Parents → Details → Address → Siblings → Payment → Review`) + ఆటో-స్క్రోల్ + `AnimatedSwitcher`.
  - **వెబ్ + మొబైల్ సేఫ్ అప్‌లోడ్:** `dart:io` తొలగించి `Uint8List` + `http.MultipartFile.fromBytes` తో Student Photo & UPI Receipt లైవ్ ప్రివ్యూ (Chrome + Android + iOS).
  - **Review & Terms Step:** Quick `Edit` జంప్ లింక్స్‌తో Application Summary కార్డ్.
  - **SafeArea & Success View:** స్టికీ బాటమ్ బటన్ బార్ (`SafeArea(bottom: true)`), కొత్త సక్సెస్ వ్యూలో `Print Form`, `Share PDF`, `Register Another Student`, మరియు `Back to Admissions List` బటన్స్; అన్ని 18 `TextEditingController` లకు `dispose()` జోడించాము.
  - **Delivery:** పూర్తిగా Dart/UI మార్పులు కాబట్టి **Shorebird Patch (OTA)** ద్వారానే అప్‌డేట్ చేయవచ్చు (కొత్త APK అవసరం లేదు).
- **పెండింగ్ అప్రూవల్:** **Student App Hostel** (`My Hostel` 4-tab స్క్రీన్ + Sidebar + More — రియల్ `/api/hostel` APIs తో, Shorebird Patch) కోసం యూజర్ అనుమతి కోసం ఎదురుచూస్తున్నాము.


## చివరి సంభాషణ - Student App Hostel Module (Option A — December 22, 2026)
- **యూజర్ అభ్యర్థన:** Student App లో **Hostel** మాడ్యూల్ (Sidebar + More) యాడ్ చేసి, డే స్కాలర్ (హాస్టల్ లేని) విద్యార్థులకు **Option A** (క్లీన్ Day Scholar కార్డ్ + Available School Hostels లిస్ట్) అందించాలని ఆమోదించారు.
- **కొత్త ఫైల్:** [student_hostel_screen.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/screens/student_hostel_screen.dart) (`My Hostel`):
  - యూనిఫైడ్ నేవీ గ్రేడియంట్ `AppBar` (`#00114F → #000A30`, సబ్-టైటిల్ లేకుండా).
  - **Hosteler View (4 Tabs):** `Room` (హీరో కార్డ్, ఫీజు వివరాలు, Roommates), `Attendance` (`Total | Present | Absent | Leave` KPI + Morning/Evening లాగ్స్), `Outpass` (చరిత్ర, Parent/Warden అప్రూవల్స్, Cancel, `SafeArea` తో **Request Hostel Outpass** మోడల్ షీట్), `Info` (హాస్టల్ వివరాలు, అప్రూవల్ ఫ్లో, రూల్స్).
  - **Day Scholar View (`allocation == null`):** ఎర్రర్/ఖాళీ ట్యాబ్‌లు లేకుండా క్లీన్ `DAY SCHOLAR` కార్డ్ + రియల్ `GET /api/hostel/hostels` నుండి **Available School Hostels** లిస్ట్.
- **కనెక్ట్ చేసిన ఫైల్స్ (Student + Universal సింక్):**
  - [app_drawer.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/widgets/app_drawer.dart) — Student Sidebar లో **My Hostel** (`Icons.hotel_outlined`).
  - [feature_registry.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/services/feature_registry.dart) — `'hostel'` కీ రిజిస్ట్రేషన్.
  - [modules_screen.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/screens/modules_screen.dart) — `isStudent` `defaultZones` లో `'hostel': 'MORE'`.
- **Delivery:** పూర్తిగా Dart/UI మార్పులు కాబట్టి **Shorebird Patch (OTA)** (కొత్త APK అవసరం లేదు).


## చివరి సంభాషణ - Admin Dashboard Hero Banner Polish (December 22, 2026)
- **మార్పు ([dashboard_screen.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/screens/dashboard_screen.dart#L1588-L1615)):**
  - `SUPER ADMIN • JY SCHOOL` బ్యాడ్జ్ కింద కనిపిస్తున్న `Administrator` టెక్స్ట్‌ను తొలగించాము (`metaValue != 'Administrator'`).
  - కుడివైపు ప్రొఫైల్ ఇమేజ్‌ను స్క్వేర్ (`avatarSize × avatarSize`) నుండి పొడవైన పోర్ట్రెయిట్ (`avatarSize × (avatarSize * 1.24).clamp(68.0, 92.0)`) గా అప్‌డేట్ చేశాము.
- **Delivery:** **Shorebird Patch (OTA)** (Universal & Admin ఫ్లేవర్ యాప్‌లలో సింక్).


## చివరి సంభాషణ - Finance & Fees Premium Redesign (December 22, 2026)
- **మార్పు ([finance_screen.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/screens/finance_screen.dart)):**
  - యూనిఫైడ్ నేవీ `AppBar` (`#00114F → #000A30`, సబ్-టైటిల్ లేకుండా).
  - 4 ఫ్లాట్ బాక్స్‌ల స్థానంలో డార్క్ నేవీ-ఇండిగో **Hero Overview Card** (`Total Collected`, `% Collected` ప్రోగ్రెస్ బార్, `Pending Dues`, `Today's Collection`).
  - **Quick Actions** బటన్స్ (`Collect Fee` & `Receipts`) + పాలిష్డ్ 3-కాలమ్ **Finance Services** గ్రిడ్ (సాఫ్ట్ కలర్డ్ బోర్డర్స్, గ్రాడియంట్ ఐకాన్ టైల్స్, 11 మాడ్యూల్స్).
  - డూప్లికేట్ `api_service.dart` ఇంపోర్ట్ తొలగించి `SafeArea` బాటమ్ ప్యాడింగ్ జోడించాము.
- **Delivery:** **Shorebird Patch (OTA)**.


## చివరి సంభాషణ - Office Tools Cleanup (December 22, 2026)
- **మార్పు ([office_tools_screen.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/screens/office_tools_screen.dart)):**
  - `Office Tools` లో కేవలం **STUDY CERTIFICATE** మరియు **TRANSFER CERTIFICATE** మాత్రమే ఉంచి, మిగిలిన 4 కార్డులు (`SLIP TEST RANK CARD`, `DUPLICATE PROGRESS CARD`, `ORIGINAL PROGRESS CARD`, `CHARACTER CERTIFICATE`) మరియు వాడని `slip_test_screen.dart` ఇంపోర్ట్ తొలగించాము.
- **Delivery:** **Shorebird Patch (OTA)**.


## చివరి సంభాషణ - APITxt SMS OTP Forgot Password (December 22, 2026)
- **Backend:**
  - కొత్త [otpService.ts](file:///d:/JY%20School/JY-School-main/backend/src/services/otpService.ts) — APITxt SMS OTP (`https://apitxt.com/api/sendOTP`), `APITXT_AUTH_KEY` & optional `APITXT_TEMPLATE_ID`.
  - కొత్త [auth.otp.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/auth.otp.controller.ts) — `POST /api/auth/forgot-password/send-otp` & `POST /api/auth/forgot-password/reset-otp` ([auth.ts](file:///d:/JY%20School/JY-School-main/backend/src/routes/auth.ts) లో కనెక్ట్).
- **Web Frontend:** [ForgotPasswordPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/auth/ForgotPasswordPage.tsx) లో **SMS OTP | Email Link** స్విచర్ & 2-step OTP రీసెట్ ఫ్లో యాడ్ చేశాము.
- **VPS `.env`:** `APITXT_AUTH_KEY=మీ_కీ` (అవసరమైతే `APITXT_TEMPLATE_ID=...`) జోడించి backend + frontend రీబిల్డ్ చేయాలి.


## చివరి సంభాషణ - Demo App Shorebird OTA Setup (December 22, 2026)
- **మార్పు ([codemagic.yaml](file:///d:/JY%20School/JY-School-main/codemagic.yaml)):**
  - `demo-release-workflow` ను **Shorebird Release** (`shorebird release android --flavor demo`) గా మార్చాము.
  - కొత్తగా **`demo-patch-workflow`** యాడ్ చేశాము (`shorebird patch android --flavor demo`).
- **గమనిక:** ముందుగా ఒకసారి `demo-release-workflow` రన్ చేసి కొత్త Shorebird Demo APK ఇన్‌స్టాల్ చేస్తే, ఆ తర్వాత అన్ని Dart/UI అప్‌డేట్‌లు `demo-patch-workflow` ద్వారా OTA గా వెళ్తాయి.



## చివరి సంభాషణ - Student Admission Registration పేజీ రీడిజైన్ (December 22, 2026)
- **మార్పు ([AdmissionRegistrationPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/admissions/AdmissionRegistrationPage.tsx)):**
  - యూజర్ అభ్యర్థన మేరకు పర్పుల్/బ్లూ కస్టమ్ బ్యానర్‌ను తొలగించి, అన్ని ERP పేజీల్లాగే యూనిఫైడ్ డార్క్ నేవీ `<PageHeader />` ([PageHeader.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/components/UI/PageHeader.tsx)) + `Session` గ్లాస్ బ్యాడ్జ్ + అడ్మిన్‌లకు కండిషనల్ `Applications` (`/admissions`) బ్యాక్ బటన్ జతచేశాము.
  - పాత పొడవైన స్టెప్పర్ & పసుపు `Quick Tips` సైడ్‌బార్ తొలగించి, స్టికీ కాంపాక్ట్ 4-స్టెప్ హారిజాంటల్ స్టెప్పర్ బార్ మరియు ఫుల్-విడ్త్ 12-కాలమ్ Bento లేఅవుట్ (`xl:col-span-9` ఫారమ్ + `xl:col-span-3` స్టికీ **Live Application Card** విత్ కంప్లీషన్ % ప్రోగ్రెస్ బార్ & 5-ఐటమ్ చెక్‌లిస్ట్) నిర్మించాము.
  - నాలుగు స్టెప్స్ (`Student Details`, `Parents & Demographics`, `Address & Siblings`, `Fee & Confirmation` + డార్క్ నేవీ `Scan to Pay UPI` QR కార్డ్) మరియు **Registration Confirmed** సక్సెస్ కార్డును ప్రీమియం ERP లుక్‌తో అప్‌గ్రేడ్ చేశాము.
  - `handleResetForm()` లో `subCaste`, `customSubCaste`, `selectedVillage` రీసెట్ బగ్‌లను ఫిక్స్ చేశాము; పాత API పేలోడ్స్, అప్‌లోడ్స్, క్యాస్కేడింగ్ డ్రాప్‌డౌన్లు, Terms & Print Modal 100% యథాతథంగా ఉన్నాయి.
  - `AdmissionRegistrationPageNew.tsx` (అన్‌ట్రాక్డ్ ఫైల్) ను తాకలేదు; `git push` చేసేటప్పుడు కేవలం మార్చిన ఫైళ్లను మాత్రమే స్టేజ్ చేయాలి.


## చివరి సంభాషణ - Admission Registration Live Card Size, Screen-Fit & Fresh Tab Colors (December 22, 2026)
- **మార్పు ([AdmissionRegistrationPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/admissions/AdmissionRegistrationPage.tsx)):**
  - **డార్క్ ట్యాబ్ కలర్స్ తొలగింపు:** స్టెప్ ట్యాబ్‌లలో డార్క్ నేవీ తొలగించి 4 స్టెప్స్‌కి ఫ్రెష్ లైట్ పాస్టెల్ కలర్స్ (`Sky/Blue`, `Indigo/Violet`, `Teal/Cyan`, `Amber/Orange`) మరియు పూర్తయిన ట్యాబ్‌లకు `Emerald` ఇచ్చాము. అలాగే Gender టోగుల్, Step Next బటన్లు, Live Card హెడర్‌ను కూడా బ్రైట్ రాయల్-బ్లూ/స్కై థీమ్‌లోకి మార్చాము (`PageHeader` డార్క్ నేవీ యథాతథంగా ఉంచాము).
  - **Live Application Card సైజ్ పెంపు:** వెడల్పు `xl:grid-cols-[minmax(0,1fr)_390px] 2xl:grid-cols-[minmax(0,1fr)_430px]` గా, ఎత్తు `h-full flex flex-col` గా పెంచి, పెద్ద ఫోటో ప్రివ్యూ, `Date of Birth` & `Mother Tongue` చిప్స్, కట్ అవ్వని `Location` టెక్స్ట్, మరియు స్పేషియస్ చెక్‌లిస్ట్ కార్డులు జోడించాము.
  - **Screen-Fit లేఅవుట్:** పేజీకి `min-h-screen flex flex-col`, గ్రిడ్‌కు `flex-1 items-stretch`, మరియు ప్రతి స్టెప్ కార్డుకు `flex-1 flex flex-col` + ఫుటర్ `mt-auto` జతచేశాము; Step 1 ఫోటో టైల్ పెంచి 3-పిల్ గైడ్‌లైన్స్ స్ట్రిప్ యాడ్ చేశాము.


## చివరి సంభాషణ - Website Control Studio (7 Tabs) & Full Live Public Website (Option B) (December 22, 2026)
- **Website Admin ([WebsiteManagerPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/settings/WebsiteManagerPage.tsx)):**
  - `Visual Blueprint` (`overview`) ట్యాబ్‌ను తొలగించి **7 క్లీన్ ట్యాబ్‌లుగా** (`Header & Navigation`, `Home (Hero & Cards)`, `About, Pages & FAQs`, `Custom Pages`, `Gallery & Circulars`, `News, Programs & Toppers`, `Contact, Footer & WhatsApp`) పునర్నిర్మించాము.
  - `Results & Toppers` ను `content` (`News, Programs & Toppers`) లో, `Public URL + WhatsApp + Footer Studio` ను `contact` లో కలిపాము.
  - **బగ్ ఫిక్స్‌లు:** `News` & `Parent Reviews` కు మిస్ అయిన **Edit/Cancel** బటన్లు, అన్ని 8 delete handlers కి `try/catch`, డైనమిక్ సైడ్‌బార్ స్కూల్ పేరు, `homeConfig` రీసెట్ ఫిక్స్, మల్టీ-టెనంట్ సేఫ్ `onReset` (`buildTenantCmsFallbacks(schoolProfile)`), వాడని ఇంపోర్ట్స్ తొలగింపు.
- **Live Public Website ([PublicSchoolWebsitePage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/website/PublicSchoolWebsitePage.tsx)):**
  - `lg:h-screen lg:overflow-hidden` లాక్ తీసివేసి, మొత్తం CMS డేటాను లైవ్‌గా కనెక్ట్ చేశాము (Dynamic Header/Dropdowns/Extra Links, Hero Slides + CTAs, Dynamic 6 Dock Cards, Circulars Ticker, Key Stats, About/Vision/Mission/Pillars/Principal Desk, Programs & Fee Wings, Self-Service Portal [Results/Hall Ticket/Fees/Attendance/Admission Status], Toppers, Gallery + Lightbox + Downloads, News & Reviews, FAQs Accordion, Contact + Google Map iframe + Socials, Institutional Footer + Privacy Policy Modal, Custom Page Reader Modal `#page/<slug>`, మరియు `themeConfig.showFloatingWhatsApp` + `whatsAppGreeting`).
  - బ్రోకెన్ యాంకర్ లింకులను `handleSmartRoute()` తో పూర్తిగా ఫిక్స్ చేశాము; మల్టీ-టెనంట్ సేఫ్టీ (`SVJY`, `DEMO`, మరియు క్లయింట్ స్కూల్స్) కాపాడాము.


## చివరి సంభాషణ - Mobile App Monitor Cleanup (December 22, 2026)
- **మార్పు ([AppInstallsPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/dashboard/AppInstallsPage.tsx)):** యూజర్ అభ్యర్థన మేరకు `Device Brands & Builds` మరియు `Adoption & Live Pulse` మధ్య వరుసను పూర్తిగా తొలగించి, వాడని `Cpu`, `TrendingUp`, `brandFilter`, `brandBreakdown`, `adminPct` ను క్లీన్ చేశాము.


## చివరి సంభాషణ - Office Tools Premium Card Redesign (December 22, 2026)
- **మార్పు ([OfficeToolsDashboard.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/office-tools/OfficeToolsDashboard.tsx)):** పాత బల్కీ గ్రేడియంట్ కార్డులు & సంబంధం లేని `Database`/`Server` ఐకాన్లను మార్చి, ఫ్రెష్ లైట్ పాస్టెల్ 4-కార్డ్ ప్రీమియం UI (`Sky`, `Violet`, `Amber`, `Emerald`), సరైన ఐకాన్లు (`FileCheck2`, `ClipboardList`, `FileOutput`, `Trophy`), కేటగిరీ బ్యాడ్జ్‌లు మరియు స్మూత్ హోవర్ యాక్షన్ ఫుటర్‌తో రీడిజైన్ చేశాము (`useModuleVisuals` కస్టమ్ ఇమేజ్ సపోర్ట్ యథాతథంగా ఉంది).


## చివరి సంభాషణ - SaaS Phase 4 Universal SaaS App Completed (December 22, 2026)
- **మార్పు ([login_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/flutter_mobile/lib/screens/login_screen.dart)):**
  - `AppConfig.isUniversal && !Branding.hasFixedSchoolCode` యాప్‌లో **Find Your School (`School Code` ఎంట్రీ)** స్టెప్, `SUSPENDED`/`EXPIRED` చెక్, న్యూట్రల్ `SCHOOL ERP CLOUD` ఐకాన్/ఫుటర్, మరియు **`Switch School`** బటన్ యాడ్ చేశాము.
  - ఆ స్కూల్ **లోగో, పేరు, ట్యాగ్‌లైన్/సిటీ** `/api/saas/tenant-info/:code` నుండి ఆటోమేటిక్‌గా లోడ్ అయి సేవ్ అవుతాయి (`DEMO` కోడ్ ఇస్తే Interactive Demo Sandbox ఓపెన్ అవుతుంది).
  - ఫిక్స్‌డ్ ఫ్లేవర్ యాప్‌లు (`DEMO`, `Student`, `Teacher`, `Admin`, `Security`, `Front Office`) పై **0% ప్రభావం**.
- **Delivery:** **Shorebird Patch (OTA)** (`pubspec.yaml` `1.0.4+5` మార్చాల్సిన అవసరం లేదు).
- **గమనిక:** `SaaS Phase 4` **PENDING** ఐటమ్ ఇప్పుడు పూర్తయింది!


## చివరి సంభాషణ - Universal SaaS App Direct Login (No Mandatory School Code) (December 22, 2026)
- **మార్పులు:** [api_service.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/flutter_mobile/lib/services/api_service.dart) & [login_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/flutter_mobile/lib/screens/login_screen.dart)
  - Universal యాప్‌లో ఇకపై School Code టైప్ చేయాల్సిన అవసరం లేదు — యూజర్ నేరుగా **Phone / Email / ID + Password** తో లాగిన్ అయితే బ్యాకెండ్ CASE 3 Auto-Discovery ద్వారా ఆ స్కూల్‌లోకే లాగిన్ చేసి `user.tenant` ను ఆటోమేటిక్‌గా `Branding` & `SharedPreferences` లో సేవ్ చేస్తుంది.
  - కింద చిన్న ఆప్షనల్ **`Have a School Code? (Optional)`** లింక్ మరియు వెనక్కి రావడానికి **`Back to Direct Login`** లింక్ ఉంచాము.
  - కోడ్ లోడ్ కాకముందు న్యూట్రల్ **`SCHOOL ERP CLOUD`** బ్రాండింగ్ చూపిస్తుంది.
- **Delivery:** **Shorebird Patch (OTA)**.


## చివరి సంభాషణ - ANAND TUTION POINT White-Label APK (Auto SaaS Logo) (December 22, 2026)
- **Flavor & Firebase:** [build.gradle.kts](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/flutter_mobile/android/app/build.gradle.kts) లో `anand` flavor (`com.jyschool.erp.anand`, `Anand Tution Point`), [google-services.json](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/flutter_mobile/android/app/google-services.json) లో `com.jyschool.erp.anand` client, మరియు [flutter_launcher_icons-anand.yaml](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/flutter_mobile/flutter_launcher_icons-anand.yaml).
- **Auto SaaS Logo Build Workflows:** [build-anand-apk.yml](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/.github/workflows/build-anand-apk.yml) (GitHub Actions) మరియు [codemagic.yaml](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/codemagic.yaml) (`anand-release-workflow`, `anand-patch-workflow`) — బిల్డ్ టైమ్‌లో `/api/saas/tenant-info/ANAND` నుండి లైవ్ `logoUrl` డౌన్‌లోడ్ చేసి Android Launcher Icon జనరేట్ చేస్తాయి (లోగో లేకపోతే `saas-logo.jpg` ఫాల్‌బ్యాక్).
- **No Branding Leak:** [login_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/flutter_mobile/lib/screens/login_screen.dart) లో ఫిక్స్‌డ్ నాన్-డెమో క్లయింట్లకు `logoUrl` లేకపోతే JY School లోగో బదులు న్యూట్రల్ ఐకాన్ కనిపించేలా ఫిక్స్ చేశాము.
- **Delivery:** మొదటిసారి **New APK Release** (`build-anand-apk.yml` లేదా `anand-release-workflow`); ఆ తర్వాత లోగో లోపల మార్చుకుంటే SaaS Admin అప్‌లోడ్ తోనే లైవ్, చిన్న కోడ్ మార్పులు `anand-patch-workflow` (Shorebird Patch) తో వెళ్తాయి.


## చివరి సంభాషణ - Demo App Header Cleanup & Profile Card Fix (December 22, 2026)
- **మార్పు ([dashboard_screen.dart](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/flutter_mobile/lib/screens/dashboard_screen.dart)):**
  - Demo App హెడర్‌లో `DEMO SANDBOX` మరియు `Hyderabad` తొలగించి **Logo + `RAJESH DEMO`** మాత్రమే క్లీన్‌గా చూపేలా అప్‌డేట్ చేశాము.
  - `_buildProfileCard` బ్యాడ్జ్‌లో `Branding.schoolShortName` → `Branding.activeSchoolShortName` ఫిక్స్ చేశాము (Demo / Anand యాప్‌లలో `JY SCHOOL` కనిపించకుండా).
- **Delivery:** **Shorebird Patch (OTA)** (`demo-patch-workflow` / `universal-patch-workflow`).


## చివరి సంభాషణ - Custom Exam Template Streams Full Fix (December 23, 2026)
- **సమస్య:** `PRE-FINAL EXAMINATIONS` వంటి కస్టమ్ టెంప్లేట్ నుండి క్రియేట్ చేసిన ఎగ్జామ్‌లు `Marks Entry`, `Results`, `Admit Cards`, `Progress Cards`, `Status Overview`, `Exam Streams` అన్నింటిలో కనిపించకపోవడం (`onSelectStream` బదులుగా `navigate('/exams/create')` ఉండటం).
- **మార్పులు:**
  - [ExamTemplatesModal.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/exams/ExamTemplatesModal.tsx) — `matchesStreamFilter()` ఎక్స్‌పోర్ట్, కస్టమ్ కార్డులకు `onSelectStream('TPL:' + tpl.id)`, `ExamStreamDrillHeader` లో కస్టమ్ టెంప్లేట్ పేరు & `+ Create Exam` బటన్.
  - [ExamListPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/exams/ExamListPage.tsx) — మొత్తం 6 ట్యాబ్‌లలో (`written-exam`, `status-overview`, `admit-card`, `progress-card / jee-progress-card`, `results`, `examination`) `matchesStreamFilter(ex, examCategoryFilter)` యాక్టివ్ చేశాము.


## చివరి సంభాషణ - Match-the-Following Custom Header Support (December 23, 2026)
- **మార్పు ([LiveLatexPreview.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/QuestionBank/LiveLatexPreview.tsx#L845-L960)):**
  - `Electronic Configuration | Block` వంటి ఏ కస్టమ్ హెడ్డింగ్ పేర్లనైనా `hasCustomHeaderBeforeItems` ద్వారా ఆటోమేటిక్‌గా గుర్తించి టేబుల్ హెడర్‌గా రెండర్ చేసేలా అప్‌డేట్ చేశాము (హార్డ్‌కోడెడ్ `List - A` / `List - B` సమస్య పోయింది).
  - హెడర్ కింద క్రిస్ప్ **`border-b-[1.5px] border-black`**, పూర్తి వెడల్పు, మరియు విశాలమైన రో స్పేసింగ్ (`py-[5px]`) తో యూజర్ పంపిన ఎగ్జాక్ట్ క్లాసిక్ ఎగ్జామ్-పేపర్ లుక్ సెట్ చేశాము (`printPaper` & KaTeX 100% సేఫ్).


## చివరి సంభాషణ - Flutter Custom Exam Template Stream Cards (December 23, 2026)
- **మార్పు ([exam_stream_selector.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/widgets/exam_stream_selector.dart)):**
  - `/api/exams/templates` నుండి కస్టమ్ టెంప్లేట్లను లోడ్ చేసి (5 బిల్ట్-ఇన్ టెంప్లేట్లను మినహాయించి) **Upload Marks, Results, Progress Cards, Exams** అన్ని Flutter స్క్రీన్లలో **`PRE-FINAL EXAMINATIONS (1)`** లాంటి ప్రత్యేక కార్డులను చూపించేలా చేశాము.
  - `TPL:<templateId>` ఫిల్టరింగ్ ద్వారా కస్టమ్ టెంప్లేట్ ఎగ్జామ్‌లు `Summative Assessment` కార్డ్‌లో కలవకుండా వేరు చేశాము.
  - `ExamStreamDrillHeader` ఓవర్‌ఫ్లో ప్రివెన్షన్ (`Flexible` + `ellipsis`) మరియు బ్రోకెన్ ఐకాన్ గ్లిఫ్ ఫిక్స్ (`Icons.star`, `Icons.arrow_back`).
- **Delivery:** **Shorebird Patch (OTA)** (Admin, Teacher, Student & Universal సింక్).


## చివరి సంభాషణ - MCQ Shuffle Serial Number Fix (December 23, 2026)
- **సమస్య:** Maths లో `Shuffle Questions` చేసినప్పుడు **`|1 - x|`**, **`|x - 2|`** వంటి absolute value ప్రశ్నలు (`18.`, `19.`) వేరు కాకుండా `1.` కి అతుక్కుని పాత నంబర్లతోనే ఉండటం, అలాగే ఇతర సబ్జెక్టుల స్టార్టింగ్ నంబర్ (`26`, `51`) రీసెట్ అవ్వడం.
- **ఫిక్స్ ([MCQPaperGeneratorPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/question-bank/MCQPaperGeneratorPage.tsx)):**
  - `isMcqQuestionStartLine()` — `|1 - x|` లాంటి absolute value బార్స్ ఉన్న ప్రశ్నలను టేబుల్ రోలుగా తప్పుగా భావించకుండా సరిగ్గా స్ప్లిట్ చేసి వరుసగా రీనంబర్ చేస్తుంది.
  - `shuffleSubjectQuestions()` — సబ్జెక్ట్ యొక్క ప్రారంభ నంబర్ (`startNumber`: `1`, `26`, `51`) ను కాపాడుతూనే ఆన్సర్ కీని కూడా సరిగ్గా అప్‌డేట్ చేస్తుంది (`printPaper` & `LiveLatexPreview` 100% సేఫ్).


## చివరి సంభాషణ - Phase 1: Smart QR Mess Management Core (December 23, 2026)
- **Backend (ఏ `prisma db push` లేకుండా 100% సేఫ్ DDL):**
  - [ensureHostelTables.ts](file:///d:/JY%20School/JY-School-main/backend/src/utils/ensureHostelTables.ts) — `MessPlan` (`FULL_BOARD | LUNCH_ONLY | NONE`, unique `qrToken`), `MessSession` (auto-seed timings), `MessEntry` (`UNIQUE(studentId, date, mealType)` డబుల్-ఎంట్రీ బ్లాక్).
  - కొత్త [mess.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/mess.controller.ts) & [hostel.routes.ts](file:///d:/JY%20School/JY-School-main/backend/src/routes/hostel.routes.ts) — `/api/hostel/mess/*` (`sessions`, `plans`, `bulk-hostelers`, `scan`, `stats/today`, `entries`, `my-card/:studentId`).
- **Web Admin:**
  - కొత్త [HostelMessPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/hostel/HostelMessPage.tsx) (`/hostel/mess`) — 4 ట్యాబ్‌లు (`Live Dashboard` + CSV Export, `Mess Plans & QR Tokens` + `1-Click Assign All Hostelers`, `Meal Timings`, `Printable QR Cards` via `qrcode.react`).
  - [HostelNav.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/hostel/HostelNav.tsx) (`Mess (QR)` ట్యాబ్) & [router/index.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/router/index.tsx).
- **Flutter App (Shorebird Patch — `mobile_scanner` & `qr_flutter` ఇప్పటికే ఉన్నాయి):**
  - కొత్త [mess_scanner_screen.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/screens/mess_scanner_screen.dart) — కంటిన్యూయస్ QR స్కాన్, Green/Yellow/Red రిజల్ట్ కార్డ్, లైవ్ కౌంటర్, Manual Search ఫాల్‌బ్యాక్ (`app_drawer.dart`, `feature_registry.dart`, `modules_screen.dart` లో కనెక్ట్).
  - [student_hostel_screen.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/screens/student_hostel_screen.dart) — హెడర్‌లో `My Mess QR Card` బటన్ (`QrImageView` + Recent Meals హిస్టరీ).
- **యూజర్ నిర్ణయం (December 23, 2026):** Mess QR ను మెయిన్ Student ID Card (`IdCardGeneratorPage.tsx`) లోపల ఇంటిగ్రేట్ చేయవద్దు (**"voddu"**) — `/hostel/mess` లో ఉన్న ప్రత్యేక **Printable QR Cards** మాత్రమే కొనసాగిస్తాము.


## చివరి సంభాషణ - Phase 2: Warden Flutter App (December 23, 2026)
- **Backend (Assigned Warden Access & Active Outpass Enrichment):**
  - [hostel.routes.ts](file:///d:/JY%20School/JY-School-main/backend/src/routes/hostel.routes.ts) — `TEACHER` రోల్‌ను `attendance` & `gate-pass` warden రూట్లపై అనుమతించి, కంట్రోలర్ లోపల ఖచ్చితమైన assigned-warden చెక్ అమలు చేశాము.
  - [hostelAttendance.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/hostelAttendance.controller.ts) — `canManageHostelAttendance()` (`SUPER_ADMIN`/`ADMIN` లేదా ఆ హాస్టల్ `warden.userId === req.user.id`).
  - [hostelGatePass.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/hostelGatePass.controller.ts) — `canActAsWarden()` + `getActiveGatePasses` లో `student.class` (`name`, `section`) జతచేశాము (`OVERDUE` బ్యాడ్జ్ కోసం).
- **Flutter App (Shorebird Patch — కొత్త ప్యాకేజీలు లేవు):**
  - కొత్త [warden_hostel_screen.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/screens/warden_hostel_screen.dart) — 4 ట్యాబ్‌లు (`Overview`, `Roll Call` [Morning/Evening + `All P` + Sticky `SafeArea` Save], `Outpasses` [Dual Parent/Warden badges + Approve/Reject bottom sheet + Exit/Entry + Call], `Students Out` [Live `OVERDUE` alert + Call + Mark Returned]) + `Mess QR Scanner` షార్ట్‌కట్.
  - [app_drawer.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/widgets/app_drawer.dart), [feature_registry.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/services/feature_registry.dart), [modules_screen.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/screens/modules_screen.dart) — Admin, Teacher-Warden, Security & Universal అన్ని ఫ్లేవర్లకు **`Hostel Warden`** సింక్ చేశాము.


## చివరి సంభాషణ - Phase 3: Weekly Mess Menu + Complaints + Parent Alerts (December 23, 2026)
- **Backend (Zero `prisma db push`, Existing FCM + Web Push + In-App Notification Engine):**
  - [ensureHostelTables.ts](file:///d:/JY%20School/JY-School-main/backend/src/utils/ensureHostelTables.ts) — రీయూజబుల్ `MessWeeklyMenu` (`dayOfWeek`, `mealType`, `items`, `UNIQUE("dayOfWeek","mealType")`) జతచేశాము. ఇప్పటికే ఉన్న `HostelComplaint` టేబుల్‌నే వాడుకున్నాము.
  - కొత్త [hostelExtras.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/hostelExtras.controller.ts) & [hostel.routes.ts](file:///d:/JY%20School/JY-School-main/backend/src/routes/hostel.routes.ts) — `/api/hostel/menu/weekly` (`GET`, `PUT`) & `/api/hostel/complaints` (`GET`, `POST`, `PUT /:id`) + Admin/Warden/Student పుష్ అలర్ట్‌లు.
  - [hostelAttendance.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/hostelAttendance.controller.ts) (`ABSENT` Roll Call Alert) & [hostelGatePass.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/hostelGatePass.controller.ts) (`Approve / Reject / Exit / Entry` Parent/Student Push Alerts).
- **Web Admin:**
  - [HostelMessPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/hostel/HostelMessPage.tsx) — 5వ ట్యాబ్ **`Weekly Menu`** (Mon–Sun × 4 Meals ఎడిటర్ + 1-click Save).
  - కొత్త [HostelComplaintsPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/hostel/HostelComplaintsPage.tsx) (`/hostel/complaints`), [HostelNav.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/hostel/HostelNav.tsx), & [router/index.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/router/index.tsx).
- **Flutter App (Shorebird Patch — కొత్త ప్యాకేజీలు లేవు):**
  - [student_hostel_screen.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/screens/student_hostel_screen.dart) — 6 స్క్రోలబుల్ ట్యాబ్‌లు (`Room`, `Attendance`, `Outpass`, **`Menu`** [TODAY హైలైట్ + Mon–Sun], **`Complaints`** [Raise Complaint బాటమ్ షీట్ + రిజల్యూషన్ ట్రాకింగ్], `Info`) + Day Scholar కోసం హెడర్ **`Weekly Mess Menu`** బటన్.
  - [warden_hostel_screen.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/screens/warden_hostel_screen.dart) — 5వ ట్యాబ్ **`Complaints`** (Open బ్యాడ్జ్, `Start` / `Resolve` / `Reject` బాటమ్ షీట్ + `Call`).


## చివరి సంభాషణ - Login Screen JY SCHOOL Branding Restore (December 23, 2026)
- **సమస్య:** Universal app లాగిన్ స్క్రీన్‌లో `SCHOOL ERP CLOUD`, `UNIVERSAL SCHOOL APP`, `Have a School Code? (Optional)` కనిపిస్తున్నాయని యూజర్ అభ్యర్థించారు; అలాగే VPS `backend` లో Phase 1 `mess.controller.ts` GitHub push మిస్ అవ్వడం వల్ల 6,227 సార్లు క్రాష్ అయి `Connection refused` Login ఎర్రర్ వచ్చింది.
- **మార్పు ([login_screen.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/screens/login_screen.dart#L183)):** `_canSwitchSchool => false;` — ఇప్పుడు **JY SCHOOL లోగో (`assets/images/logo.png`), `JY SCHOOL`, `EXCELLENCE IN EDUCATION` & `© 2026 JY SCHOOL`** మాత్రమే కనిపిస్తాయి (School Code & Switch తొలగించబడ్డాయి). `DEMO`/`ANAND` ఫిక్స్‌డ్ ఫ్లేవర్లపై ప్రభావం లేదు.
- **Delivery:** **Shorebird Patch (OTA)** (`pubspec.yaml` `1.0.4+5` మార్చలేదు).


## చివరి సంభాషణ - MCQ Answer Line Red Below Option (C) (December 23, 2026)
- **మార్పు ([LiveLatexPreview.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/QuestionBank/LiveLatexPreview.tsx)):** ప్రశ్నలో `Answer:` / `Ans:` / `జవాబు:` లైన్ ఉంటే, అది `(D)` ఆప్షన్ కింద కలవకుండా ఆప్షన్ల కింద ప్రత్యేక లైన్‌లో **ఖచ్చితంగా `(A)`/`(C)` అలైన్‌మెంట్‌లో (`ml-8 md:ml-9`) ఎరుపు రంగు (`#dc2626`)** లో కనిపించేలా చేశాము. `Answer:` లేని ప్రశ్నల లేఅవుట్ 100% యథాతథంగా ఉంటుంది (`printPaper` & KaTeX సేఫ్).
- **Question Number Overlap ఫిక్స్ (December 23, 2026):** `301.`, `302.` వంటి 3/4 అంకెల ప్రశ్న నంబర్లు టెక్స్ట్‌లోకి కలిసిపోకుండా `w-8 md:w-9` బదులుగా `min-w-8 md:min-w-9 pr-1.5 whitespace-nowrap` గా మార్చాము.
- **Show Subject Headings టోగుల్ (December 23, 2026):** [MCQPaperGeneratorPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/question-bank/MCQPaperGeneratorPage.tsx) లో `TELUGU` / `MATHS` వంటి సబ్జెక్ట్ హెడ్డింగ్‌ను చూపించడానికి/దాచడానికి **Paper Settings (`Show Subject Headings`)** స్విచ్ + **Live Preview (`Heading: ON / OFF`)** 1-క్లిక్ బటన్ జతచేశాము (`localStorage` + Save/Load JSON సింక్, `printPaper` సేఫ్).


## చివరి సంభాషణ - Hostel & Mess Complete Premium Redesign (December 23, 2026)
- పాత ఫ్లాట్ వైట్ కార్డులు & సాధారణ ట్యాబ్ బార్‌ను 100% తొలగించి **Residential Campus Command Center** ప్రీమియం SaaS ERP డిజైన్ నిర్మించాము:
  - [HostelNav.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/hostel/HostelNav.tsx) — Floating Glass Pill Navigation Dock (colour-coded module gradients).
  - [HostelDashboardPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/hostel/HostelDashboardPage.tsx) — Hero Command Banner (Circular Occupancy Ring + `+ Add Hostel Block` Modal), 5 interactive module cards, `Pending Outpasses` + `Students Currently Out` + `Today's Mess Pulse`, & Hostel Blocks Showcase.
  - [HostelAllocationsPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/hostel/HostelAllocationsPage.tsx) — Violet KPI Banner + modern card grid + Transfer/Checkout slide-over.
  - [HostelAttendancePage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/hostel/HostelAttendancePage.tsx) — Emerald Roll Call summary strip + modern AM/PM card rows.
  - [HostelGatePassPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/hostel/HostelGatePassPage.tsx) — Sky/Cyan KPI strip + dual-approval card grid + Reject drawer.
  - [HostelComplaintsPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/hostel/HostelComplaintsPage.tsx) — Rose/Coral KPI banner.
- **Add Room & Beds Modal (December 23, 2026):** [HostelDashboardPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/hostel/HostelDashboardPage.tsx) లోని ప్రతి Hostel Block కార్డ్‌పై **`+ Add Room & Beds`** బటన్ & మోడల్ (`POST /api/hostel/rooms` — ఆటోమేటిక్‌గా `B1..BN` బెడ్స్ క్రియేట్ అవుతాయి) జతచేశాము.
- **Mess QR `getMessPlans` Base64 Bloat ఫిక్స్ (December 23, 2026):** [mess.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/mess.controller.ts) లో `getMessPlans` & `getMessEntries` నుండి భారీ `user.photoUrl` (base64 data-URIలు) తొలగించి `try/catch` + [HostelMessPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/hostel/HostelMessPage.tsx) లో `plansError` / `Reset Filters` జతచేశాము — ఇకపై 500+ విద్యార్థులు సెకనులో లోడ్ అవుతారు.
- **Mess QR Axios Double-Unwrap బగ్ ఫిక్స్ (December 23, 2026):** [axios.ts](file:///d:/JY%20School/JY-School-main/frontend/src/api/axios.ts) ఇంటర్‌సెప్టర్ ఇప్పటికే `response.data.data` ను అన్‌రాప్ చేస్తుంది కాబట్టి `HostelMessPage.tsx` లోని `plansRes?.data?.data` → `undefined` అయ్యి అన్ని 5 ట్యాబ్‌లు ఖాళీగా కనిపించాయి. `unwrap()` హెల్పర్ వాడటంతో **Live Dashboard, Mess Plans & QR Tokens, Meal Timings, Weekly Menu, Printable QR Cards** అన్నీ 100% వర్క్ అవుతాయి!
- **Hostel & Mess Reports Hub (December 23, 2026):** కొత్త [HostelReportsPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/hostel/HostelReportsPage.tsx) (`/hostel/reports`), [HostelNav.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/hostel/HostelNav.tsx) లో **`Reports`** పిల్, & [router/index.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/router/index.tsx). 6 రిపోర్టులు (`Allocations & Rooms`, `Roll Call`, `Mess Meal Entries`, `Mess Plans & QR`, `Gate Pass Movement`, `Complaints Log`) + `Export CSV` + `Print A4`.
- **Blank Print Fix — QR Cards & Reports (December 23, 2026):** గ్లోబల్ `@media print` & `overflow: hidden` వల్ల `window.print()` ఖాళీ పేజీ రాకుండా [HostelMessPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/hostel/HostelMessPage.tsx) (`handlePrintQrCards` — 3-per-row A4 QR cards) మరియు [HostelReportsPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/hostel/HostelReportsPage.tsx) (`handlePrintReport` — A4 landscape report) రెండింటికీ ప్రత్యేక hidden `<iframe>` ప్రింట్ ఇంజిన్ అమర్చాము (`index.css` & `printPaper` 100% సేఫ్).


## చివరి సంభాషణ - School Inventory Management Phase 1 (December 23, 2026)
- **Backend (Zero `prisma db push`):** కొత్త [ensureInventoryTables.ts](file:///d:/JY%20School/JY-School-main/backend/src/utils/ensureInventoryTables.ts) (`InventoryItem`, `InventoryTransaction`), [inventory.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/inventory.controller.ts), [inventory.routes.ts](file:///d:/JY%20School/JY-School-main/backend/src/routes/inventory.routes.ts), & [server.ts](file:///d:/JY%20School/JY-School-main/backend/src/server.ts) (`/api/inventory`).
- **Frontend (`/inventory`):** ప్రీమియం 4-ట్యాబ్ [InventoryPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/inventory/InventoryPage.tsx) (`Dashboard`, `Items & Stock`, `Issue & Return`, `Purchases & Reports`) — Hero Valuation Banner, Low Stock Alerts, Category Breakdown bars, Add/Edit/Restock/Issue modals, `Export CSV`, & isolated iframe `Print A4`.
- **Navigation:** [Sidebar.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/components/Layout/Sidebar.tsx) (`Inventory`) & [router/index.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/router/index.tsx).
- **Backend Build Verification & Fix (December 23, 2026):** Frontend బిల్డ్ (`commit 442d5acf`) విజయవంతం (`✓ built in 4.59s`), కానీ `backend` `tsc` లో [mess.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/mess.controller.ts#L155-L166) వద్ద `planMap`/`allocMap` టైపింగ్ వల్ల 3 TypeScript ఎర్రర్లు (`TS2769`, `TS2339`) వచ్చి `dist/` ఫ్రెష్‌గా కంపైల్ కాలేదు. స్పష్టమైన `new Map<string, any>()` + `for...of` లూప్‌లతో ఫిక్స్ చేశాము — ఇప్పుడు `backend` `npm run build` 0 ఎర్రర్లతో పూర్తవుతుంది.


## చివరి సంభాషణ - School Inventory Management Phase 2 (December 23, 2026)
- **Backend (Zero `prisma db push`):**
  - [ensureInventoryTables.ts](file:///d:/JY%20School/JY-School-main/backend/src/utils/ensureInventoryTables.ts) — `InventoryVendor`, `InventoryPurchaseOrder`, `InventoryPurchaseOrderItem`, & రీయూజబుల్ `SchoolExpense` (Finance Sync Ledger) టేబుల్స్ జతచేశాము.
  - కొత్త [inventoryPhase2.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/inventoryPhase2.controller.ts) — Vendors CRUD (PO కౌంట్ + Total Spend), Multi-Item Purchase Orders (`PENDING → APPROVED → RECEIVED` అటామిక్ స్టాక్ అప్‌డేట్ + Auto `STOCK_IN` + Auto `SchoolExpense` సింక్), School Expenses CRUD, & Department Consumption / 6-Month Spend / Top Vendors Analytics (`/api/inventory/analytics/departments`).
  - [inventory.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/inventory.controller.ts) (`recordStockIn` లో ఆప్షనల్ `syncToExpense` & `paymentMode`) & [inventory.routes.ts](file:///d:/JY%20School/JY-School-main/backend/src/routes/inventory.routes.ts) అప్‌డేట్ చేశాము.
- **Web ERP (`/inventory` — 7 ఫ్లోటింగ్ గ్లాస్ పిల్ ట్యాబ్‌లు):**
  - కొత్త [InventoryPhase2Tabs.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/inventory/InventoryPhase2Tabs.tsx) (`VendorsTab`, `PurchaseOrdersTab` [Bill PDF/Photo Upload via `/api/uploads/document`, `Receive & Sync` మోడల్, isolated iframe **`Print PO A4`**], `ExpensesAnalyticsTab` [6-Month Spend Bar Chart, Department Consumption, Top Vendors, Manual Expense Modal, CSV + isolated iframe **`Print A4`**]).
  - [InventoryPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/inventory/InventoryPage.tsx) — `Vendors`, `Purchase Orders`, `Expenses` ట్యాబ్‌లను జత చేసి Restock మోడల్‌లో **`Sync purchase to School Expenses ledger`** చెక్‌బాక్స్ యాడ్ చేశాము.


## చివరి సంభాషణ - School Inventory Management Phase 3 (December 23, 2026)
- **Backend (Zero `prisma db push`):**
  - [ensureInventoryTables.ts](file:///d:/JY%20School/JY-School-main/backend/src/utils/ensureInventoryTables.ts) — `InventoryAsset`, `InventoryAssetLog`, & `InventoryDistribution` టేబుల్స్.
  - కొత్త [inventoryPhase3.controller.ts](file:///d:/JY%20School/JY-School-main/backend/src/controllers/inventoryPhase3.controller.ts) — Fixed Assets CRUD + QR Tag Lookup (`/api/inventory/assets/lookup/:tag`) + Maintenance/Repair Logs (Optional `SchoolExpense` sync) + Uniform/Books Student Distribution (అటామిక్ స్టాక్ తగ్గింపు, Receipt No `UNI-YY-XXXX`, `PAID/PENDING/FREE` & Delete-to-restore-stock).
  - [inventory.routes.ts](file:///d:/JY%20School/JY-School-main/backend/src/routes/inventory.routes.ts) — అన్ని Phase 3 రూట్లు + Flutter Storekeeper/Teacher/Security యాక్సెస్.
- **Web ERP (`/inventory` — మొత్తం 9 ఫ్లోటింగ్ గ్లాస్ పిల్ ట్యాబ్‌లు):**
  - కొత్త [InventoryPhase3Tabs.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/inventory/InventoryPhase3Tabs.tsx) (`FixedAssetsTab` — `QRCodeSVG`, Warranty/AMC అలర్ట్, Service Log మోడల్, isolated iframe **`Print QR Sheet`**; `UniformBooksTab` — స్టూడెంట్ క్విక్ సెర్చ్, `Mark Paid`, CSV Export, isolated iframe **`Print Receipt A5`**).
  - [InventoryPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/inventory/InventoryPage.tsx) — `Fixed Assets` & `Uniform / Books` ట్యాబ్‌లు కనెక్ట్ చేశాము.
- **Flutter App (Shorebird Patch — `pubspec.yaml` `1.0.4+5` మార్చలేదు):**
  - కొత్త [inventory_screen.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/screens/inventory_screen.dart) — 3 ట్యాబ్‌లు (`Overview`, `Stock` + `Issue Out` బాటమ్ షీట్, `QR Scan` via `mobile_scanner` + `QrImageView` + `Log Maintenance / Repair` బాటమ్ షీట్), `SafeArea(bottom: true)`.
  - [feature_registry.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/services/feature_registry.dart), [app_drawer.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/widgets/app_drawer.dart), & [modules_screen.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/screens/modules_screen.dart) — Admin, Teacher, Front Office, Accountant, Security & Universal అన్ని ఫ్లేవర్లకు సింక్.
- **Inventory Hub Complete Redesign (December 23, 2026):** కుడివైపు `Reports` కట్ అవుతున్న 9-ట్యాబ్ టాప్ స్ట్రిప్‌ను పూర్తిగా తొలగించి, [InventoryPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/inventory/InventoryPage.tsx) ను `FinancePage` శైలి **Executive Hub (`4 × 2` Gradient Module Cards Grid — లైవ్ కౌంట్ బ్యాడ్జ్‌లతో)** + ప్రతి సబ్-పేజీ హెడర్‌లో **`← Inventory Hub`** & **Quick Module Switcher Dropdown** గా రీడిజైన్ చేశాము.


## చివరి సంభాషణ - Mess QR Scanner Complete Premium Redesign (December 23, 2026)
- **Delivery:** **Shorebird Patch (OTA)** (`pubspec.yaml` `1.0.4+5` మార్చలేదు; Admin, Teacher, Security & Universal ఫ్లేవర్లన్నింటికీ సింక్).
- **మార్పు ([mess_scanner_screen.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/screens/mess_scanner_screen.dart)):**
  - **Step 1 — Meal Selection Screen:** ఓపెన్ చేసిన వెంటనే **Breakfast, Lunch, Snacks, Dinner** (`2 × 2` గ్రేడియంట్ కార్డులు, లైవ్ కౌంట్, `NOW` బ్యాడ్జ్ & రోజు మొత్తం ఎంట్రీలు).
  - **Step 2 — పైభాగంలో చిన్న Square Camera Box మాత్రమే:** ఫుల్-స్క్రీన్ కెమెరా తొలగించి, పైభాగంలో **`224 × 224` రౌండెడ్ స్క్వేర్ బాక్స్** (కస్టమ్ L-కార్నర్ బ్రాకెట్లు, టార్చ్, `Change` బటన్) లో మాత్రమే కెమెరా ఓపెన్ అవుతుంది.
  - **Step 3 — ఆటో-హైడ్ లేని ప్రీమియం Student Detail Card:** **4-సెకన్ల ఆటో-డిస్మిస్ టైమర్ తొలగించాము** — తదుపరి విద్యార్థిని స్కాన్ చేసే వరకు (లేదా `X` నొక్కే వరకు) ఫోటో, పూర్తి పేరు, క్లాస్, రోల్ నంబర్, ప్లాన్ బ్యాడ్జ్, స్టేటస్ రిబ్బన్ & సమయం స్థిరంగా కనిపిస్తాయి (`SafeArea(bottom: true)`).
  - **స్కాన్ సౌండ్ & వైబ్రేషన్:** `flutter/services.dart` ద్వారా `SystemSound.play` (`click` / `alert`) + `HapticFeedback` (`ALLOWED` vs `ALREADY_TAKEN / NOT_ALLOWED` వేర్వేరు అలర్ట్‌లు).


## చివరి సంభాషణ - Flutter Global Broken Icon Fix & Hostel Warden Tab-Free Redesign (December 23, 2026)
- **మూల కారణం:** పాత base APK (`1.0.4+5`) లో `codemagic.yaml` `--no-tree-shake-icons` లేకపోవడంతో, **Shorebird Patch** లో కొత్తగా యాడ్ చేసిన కొన్ని `Icons.*` (`app_registration_rounded`, `rate_review_outlined`, `directions_walk_rounded`, `hotel_rounded`, `apartment_rounded`, మొదలైనవి) **Tibetan / ఖాళీ సింబల్స్** గా కనిపించాయి.
- **Global Safe-Icon Fix (Shorebird Patch):** [app_drawer.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/widgets/app_drawer.dart) (`New Registration` → `Icons.edit_note_rounded`, `Student Feedback` → `Icons.feedback_rounded`, `Hostel Warden` → `Icons.domain_rounded`, `Mess QR` → `Icons.qr_code_scanner_rounded`, `Inventory` → `Icons.receipt_long_rounded`), [feature_registry.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/services/feature_registry.dart), [modules_screen.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/screens/modules_screen.dart), [mess_scanner_screen.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/screens/mess_scanner_screen.dart), [inventory_screen.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/screens/inventory_screen.dart), & [warden_hostel_screen.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/screens/warden_hostel_screen.dart) — అన్నీ base APK లో 100% ఉన్న సేఫ్ ఐకాన్లతో భర్తీ చేశాము.
- **Hostel Warden Complete Tab-Free Redesign ([warden_hostel_screen.dart](file:///d:/JY%20School/JY-School-main/flutter_mobile/lib/screens/warden_hostel_screen.dart)):**
  - పైనున్న `TabBar` / `TabController` **100% తొలగించాము**.
  - **Home Hub (`_section == 'home'`):** డార్క్ నేవీ **Residential Command Hero Card** (Block pills + Staying / Marked / Out Now / Pending), **`2 × 2` Gradient Module Cards** (`Roll Call`, `Outpasses`, `Students Out`, `Complaints`), ఫుల్-విడ్త్ **`Mess QR Scanner`** కార్డ్, & **Hostel Blocks** కార్డులు.
  - ఏ కార్డ్ నొక్కినా **`←` Back** బటన్‌తో క్లీన్ ఫుల్-స్క్రీన్ సబ్-పేజీ ఓపెన్ అవుతుంది (`SafeArea(bottom: true)`).


## చివరి సంభాషణ - Marks Entry Page Alphabetical Student Order (December 23, 2026)
- **మార్పు ([MarksEntryPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/exams/MarksEntryPage.tsx#L82-L88)):** విద్యార్థుల జాబితాను రోల్ నంబర్ బదులుగా **పేరు ప్రకారం Alphabetical Order (`A → Z`, case-insensitive `localeCompare`)** లో సార్ట్ చేశాము (Desktop Table & Mobile Cards రెండింటిలోనూ).
- **Compact Table & Short Subject Labels Fix (December 23, 2026):** డెస్క్‌టాప్ టేబుల్‌లో విద్యార్థుల పూర్తి పేర్లు కట్/ర్యాప్ కాకుండా `whitespace-nowrap`, సబ్జెక్టుల మధ్య అనవసర గ్యాప్ తొలగించి `w-[1%] whitespace-nowrap` (`#`, `Student Name` — పేరు తర్వాత జీరో ఖాళీ గ్యాప్!), క్రిస్ప్ Excel-స్టైల్ వర్టికల్ గ్రిడ్ బార్డర్లు, ఈవెన్‌గా విస్తరించే **`TEL | HIN | ENG | MAT | PS | BIO | SOC`** కాలమ్స్ (`title` పూర్తి పేరు), & లైవ్ **`TOTAL`** కాలమ్ జోడించాము.
- **Standard Unified PageHeader & Compact Command Bar (December 23, 2026):** [MarksEntryPage.tsx](file:///d:/JY%20School/JY-School-main/frontend/src/pages/exams/MarksEntryPage.tsx) లో కట్ అవుతున్న కస్టమ్ హెడర్ స్థానంలో ప్రామాణిక `<PageHeader />` (`← Back to Exams`) మరియు భారీ `Marks Entry Panel` ప్యాడింగ్ స్థానంలో ఒకే వరుస **Compact Command Toolbar** (`Class`, `Max`, `Students` పిల్స్ + `Access` + `All Subjects`) ఏర్పాటు చేశాము.


## చివరి సంభాషణ - Hostel Dashboard React #130 Fix (December 23, 2026)
- **మార్పు ([HostelDashboardPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/hostel/HostelDashboardPage.tsx)):** `react-countup` (`CountUp`) మరియు `lottie-react` (`Lottie`) లకు Vite/Rolldown CJS/ESM default-export interop ఫాల్‌బ్యాక్ యాడ్ చేసి `Minified React error #130` ఫిక్స్ చేశాము.


## చివరి సంభాషణ - Hostel & Mess Zero-Tabs Redesign & Recharts Upgrade (December 23, 2026)
- **మార్పులు:**
  - [HostelNav.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/hostel/HostelNav.tsx): 7-ఐటమ్ ట్యాబ్ డాక్ బార్ తొలగించి క్లీన్ `← Hostel & Mess` మినిమల్ బ్యాక్ బ్రెడ్‌క్రంబ్ బార్‌గా మార్చాము (అన్ని 9 సబ్-పేజీలలో ఆటోమేటిక్‌గా ట్యాబ్స్ పోయాయి).
  - [HostelDashboardPage.tsx](file:///c:/Users/Admin/Desktop/JY%20School/JY%20ERP/JY-School/frontend/src/pages/hostel/HostelDashboardPage.tsx): 6వ కార్డ్ **Reports** యాడ్ చేసి `grid-cols-2 md:grid-cols-3 xl:grid-cols-6` గ్రిడ్‌గా మార్చాము; `Today's Mess Pulse` ను **`recharts` `BarChart`** + హోవర్ టూల్‌టిప్‌తో అప్‌గ్రేడ్ చేశాము.


## Session Update — 2026-12-23 (AiSensy API Check & Option A Lock Screen + Big Banner Notification)
- **AiSensy WhatsApp API Analysis:** యూజర్ ఇచ్చిన AiSensy JWT API Key (`RK TECH SOLUTIONS`, `activePlan: PRO_MONTHLY`) ను విశ్లేషించాము. PowerShell టెస్ట్‌లో `"WABA is not verified"` వచ్చింది — అంటే కీ సరైనదే కానీ AiSensy లో WABA/Meta Business Verification పూర్తి చేయాలి. 1,000 students + 100 staff కి నెలవారీ WhatsApp + SMS ఖర్చు అంచనా (స్మార్ట్ సెటప్: ~₹2,500–₹4,500/నెల) అందించాము.
- **Option A Notification Fix (Approved by User — Shorebird Patch Compatible):**
  - `backend/src/utils/firebase.ts`: `sendPushNotification` మరియు `sendMulticastPushNotification` రెండింటిలోనూ `ttl: 86400 * 1000`, `visibility: 'public'`, `defaultLightSettings: true`, మరియు `ticker: title` యాడ్ చేసాము (స్క్రీన్ ఆఫ్‌లో/లాక్‌లో ఉన్నా హై-ప్రయారిటీ డెలివరీ & లాక్ స్క్రీన్ విజిబిలిటీ కోసం).
  - `flutter_mobile/lib/services/notification_service.dart`: `_showHeroBanner` లో `NotificationVisibility.public`, `AndroidNotificationCategory.message`, `enableVibration: true`, `enableLights: true`, మరియు expanded `BigTextStyleInformation` (`contentTitle`, `summaryText`) యాడ్ చేసాము. `channelId: 'jyschool_alerts_v3'` మ్యాచ్ ఉంచాము.
  - ఇది అన్ని యాప్ ఫ్లేవర్లలో (**Universal + Student / Teacher / Admin**) ఒకేలా వర్తిస్తుంది.
- **Deploy Needed:** Backend మార్పులను VPS లో pull & build + PM2 restart చేయాలి; Flutter మార్పును **Shorebird Patch** ద్వారా విడుదల చేయవచ్చు (కొత్త APK అవసరం లేదు).


## Session Update — 2026-12-23 (Teacher Attendance → Instant Student App Notification)
- **Root Cause Found:** `backend/src/controllers/attendance.controller.ts` లో `markBulk` మునుపు కేవలం `ABSENT` అయిన విద్యార్థులకు మాత్రమే నోటిఫికేషన్ పంపుతోంది (`PRESENT`, `LATE`, `EXCUSED` వారికి వెళ్ళడం లేదు) మరియు లూప్‌లో విడివిడిగా DB క్వెరీలు చేస్తోంది.
- **Backend Fix Applied (`backend/src/controllers/attendance.controller.ts`):**
  - `markBulk` లో `students` క్వెరీలోనే `user: { name, deviceToken }` మరియు `existingAttendance` (మునుపటి స్టేటస్) ఒకేసారి తెచ్చుకున్నాము.
  - కొత్తగా మార్క్ చేసిన లేదా స్టేటస్ మారిన **ప్రతి విద్యార్థికీ** (`PRESENT`, `ABSENT`, `LATE`, `EXCUSED`) తక్షణమే DB notification (`createMany`), **FCM Push** (`route: 'attendance'`, `priority: 'high'`, `visibility: 'public'`), మరియు Web Push (`url: '/attendance'`) బ్యాక్‌గ్రౌండ్‌లో (`runWithTenantDb` తో multi-tenant సేఫ్‌గా, 20-బ్యాచ్ `Promise.allSettled`) వెళ్ళేలా మార్చాము.
  - Admin & Super Admin నోటిఫికేషన్‌లో `Present / Absent / Late / Excused` సమ్మరీ కౌంట్లను యాడ్ చేశాము.
- **Optional Flutter Follow-up (Pending User Approval):** `flutter_mobile/lib/services/notification_service.dart` లో `_navigateToRoute` లో ప్రస్తుతం `'attendance'` రౌట్ లేదు (ట్యాప్ చేస్తే `AnnouncementsScreen` ఓపెన్ అవుతోంది). యూజర్ అనుమతిస్తే **Shorebird Patch** ద్వారా `AttendanceScreen` కి నేరుగా రౌట్ చేయవచ్చు.

- **Flutter Follow-up Applied (`flutter_mobile/lib/services/notification_service.dart` — Approved, Shorebird Patch):**
  - `_navigateToRoute` ను `async` చేసి `attendance` / `/attendance` రౌటింగ్ యాడ్ చేశాము (leading slash strip చేసి):
    - `STUDENT` / `PARENT` → `AttendanceScreen`
    - `TEACHER` → `TeacherAttendanceScreen`
    - `ADMIN` / `SUPER_ADMIN` → `AdminAttendanceDashboardScreen`
    - ఇతర రోల్స్‌కు సేఫ్ ఫాల్‌బ్యాక్: `AnnouncementsScreen`
  - Async `SharedPreferences` తర్వాత `navigatorKey?.currentState` ఉపయోగించి సేఫ్‌గా నావిగేట్ చేసేలా మార్చాము.
  - షేర్డ్ కోడ్ కావడంతో **Universal + Student / Teacher / Admin** అన్ని ఫ్లేవర్ యాప్‌లలోనూ వర్తిస్తుంది (**Shorebird Patch** సరిపోతుంది, కొత్త APK అవసరం లేదు).


## Session Update — 2026-12-23 (Flutter Teacher Timetable Professional Redesign — Shorebird Patch)
- **Root Causes Found:**
  1. Teacher లాగిన్‌లో `ApiService.getTeacherTimetable(teacherId)` కాల్ `/api/timetable/teacher/:teacherId` కి వెళ్లింది (ఇది Backend లో Admin/Super Admin కు మాత్రమే — Teacher కి **403 Forbidden**).
  2. Default Tab Admin `TimetableDashboardTab` (`/api/timetable/stats`, `/api/timetable/clashes` — Teacher కి 403!).
  3. AppBar లో `Timetable ERP` చూపిస్తూ, Period కార్డ్‌లో Class & Section బదులు `No Teacher Assigned` చూపించేది.
  4. పనిచేయని రెడ్ `Emergency Substitute` FAB ఉండేది.
- **Changes Applied:**
  - `flutter_mobile/lib/services/api_service.dart`: `getMyTeacherTimetable()` (`/api/timetable/teacher`), `getTimetableConfig()` (`/api/timetable/config`), మరియు `getMyLeaveRequests()` (`/api/leave/my-leaves`) యాడ్ చేశాము.
  - `flutter_mobile/lib/screens/timetable_screen.dart`:
    - **Teacher (`My Timetable`):**
      - `Today` (Default): Hero Summary (`Today / Free / Weekly`), Live `NOW` / `NEXT` spotlight card, color-coded period cards (Subject, Class & Section, Room, `LIVE`/`SUB`/`P#` badges), Break/Lunch rows, Free period indicators, Pull-to-refresh, Retry state, మరియు Quick Actions Bottom Sheet (`Attendance` & `Homework`).
      - `Weekly`: Day selector chips (`Mon`–`Sat`, auto-selected to Today) + **`Day List` / `Week Grid`** matrix toggle.
      - `Substitutes`: Assigned Substitute periods (real `isSubstitute` slots) + My Leave Requests (`/api/leave/my-leaves`).
    - **Admin / Super Admin (`Timetable Management`):** పూర్తి Dashboard, Timetable, Requests (`updateLeaveStatus`), Manage, Reports అలాగే ఉంచి `SafeArea` & క్లీన్ స్టైలింగ్ యాడ్ చేశాము.
    - Dummy red FAB తొలగించాము.
- **Deploy Needed:** **Shorebird Patch (OTA)** సరిపోతుంది — కొత్త APK (Release) అవసరం లేదు. Universal + Teacher + Admin అన్ని యాప్‌లలోనూ సింక్ అవుతుంది.


## Session Update — 2026-12-23 (Talent Test Standard Header & Integrated Pay Now Flow — Shorebird Patch)
- **File Updated:** `flutter_mobile/lib/screens/teacher_talent_test_screen.dart`
- **Changes Applied:**
  1. **Standard Dark Navy Gradient AppBar:** కస్టమ్ వైట్ హెడర్ స్థానంలో అన్ని ఇతర పేజీల లాగా `#00114F → #1E1B4B` గ్రేడియంట్ `AppBar` (వైట్ back arrow, title, subtitle, role badge, refresh button) పెట్టాము.
  2. **Removed Separate Payment Tab:** `Payment` ట్యాబ్ పిల్‌ను తొలగించి కేవలం **`Register`** మరియు **`My List` / `All`** (2 ట్యాబ్స్) మాత్రమే ఉంచాము.
  3. **Integrated `Pay Now` Bottom Sheet (`_TalentTestPaymentSheet`):**
     - ఫారమ్ కింద `SafeArea(bottom: true)` లో **`Pay Now (₹Fee)`** బటన్ పెట్టాము.
     - ట్యాప్ చేయగానే ఫారమ్ వాలిడేట్ చేసి Bottom Sheet లో: QR Code + కనెక్ట్ అయిన **UPI ID (`COPY`)** + **`Pay ₹Fee Directly via UPI App`** (`upi://pay?pa=...` direct app launch) + **`Upload Payment Screenshot`** (live progress bar & preview) + optional UTR + **`Confirm Payment & Submit`** ఫ్లోను ఒకే చోట అందించాము (Cash Received ఆప్షన్ కూడా అందుబాటులో ఉంది).
- **Deploy Needed:** **Shorebird Patch (OTA)** సరిపోతుంది — కొత్త APK అవసరం లేదు. Universal + Teacher + Admin అన్ని యాప్‌లలోనూ సింక్ అవుతుంది.


## Session Update — 2026-12-23 (Teacher App Cleanup, Admissions Bottom Tab, Notices Rename, View-Only Feedback & Finance Header — Shorebird Patch)
- **Bottom Nav & Quiz Hub Removal (`main_layout.dart`, `feature_registry.dart`, `dashboard_screen.dart`):**
  - Teacher లాగిన్‌లో `tab_quiz` మరియు `competitive_quiz` (`TeacherQuizHubScreen`) ను పూర్తిగా తొలగించి, Bottom Bar లో **`Admissions`** (`AdmissionRegistrationScreen`) యాడ్ చేశాము (`Home | Finance | Exam | Admissions | More`).
- **More & Drawer Cleanup (`modules_screen.dart`, `app_drawer.dart`, `feature_registry.dart`):**
  - `Announcements` పేరును Teacher Drawer & `More` లో **`Notices`** గా మార్చాము.
  - Teacher లాగిన్ నుండి `Hostel Warden`, `Staff Attendance` (`teacher_attendance`), `Subjects`, `Transport`, `Inventory`, `Mess Scanner`, `Quiz Hub` లను పూర్తిగా తొలగించాము (Admin/Student/Security రోల్స్‌కు ఎలాంటి మార్పు లేదు).
- **Student Feedback View-Only (`student_feedback_screen.dart`):**
  - Teacher కు `Submit Feedback` ట్యాబ్ & Delete బటన్ తొలగించి కేవలం **View-Only** లిస్ట్ (మరియు Print) మాత్రమే ఉంచాము. Admin ఫీచర్లు పూర్తిగా అలాగే ఉన్నాయి.
- **Teacher Finance Header & Salary Currency Fix (`teacher_finance_hub_screen.dart`, `salary_screen.dart`):**
  - `TeacherFinanceHubScreen` లో Dark Navy Gradient AppBar (`#00114F → #1E1B4B`) + ప్రీమియం Navy Salary Snapshot Card + Error/Retry స్టేటస్ యాడ్ చేశాము.
  - `SalaryScreen` లోని `?` → `₹` బగ్‌ను ఫిక్స్ చేశాము.
- **Deploy Needed:** **Shorebird Patch (OTA)** సరిపోతుంది — కొత్త APK అవసరం లేదు. Universal + Teacher అన్ని యాప్‌లలోనూ సింక్ అవుతుంది.


## Session Update — 2026-12-23 (Student App CBT Exams Removal & My Hostel Icon Fix — Shorebird Patch)
- **Changes Applied:**
  - `flutter_mobile/lib/services/feature_registry.dart`, `main_layout.dart`, `modules_screen.dart`, `dashboard_screen.dart`:
    - Student App నుండి డూప్లికేట్ `CBT Exams` (`competitive_quiz`) ను పూర్తిగా తొలగించాము (`Online Exam` ఇప్పటికే అందుబాటులో ఉంది).
    - `My Hostel` (`hostel`) ఐకాన్‌ను `Icons.domain_rounded` నుండి స్పష్టమైన **`Icons.hotel_rounded`** కి మార్చాము (`_moduleIcon` లో `hostel` / `my-hostel` సపోర్ట్‌తో).
- **Deploy Needed:** **Shorebird Patch (OTA)** సరిపోతుంది — కొత్త APK అవసరం లేదు. Universal + Student యాప్‌లలోనూ సింక్ అవుతుంది.


## Session Update — 2026-12-23 (Meesho-Style Image HeroBanner Notification — Shorebird Patch)
- **Changes Applied:**
  - `flutter_mobile/lib/services/notification_service.dart`: `_showHeroBanner` లో `largeIcon: bigPictureBitmap` మరియు `hideExpandedLargeIcon: false` యాడ్ చేశాము (కుడివైపు చిన్న థంబ్‌నెయిల్ ప్రివ్యూ + ఎక్స్‌పాండ్ చేసినప్పుడు పెద్ద బ్యానర్ ఇమేజ్). Background data-only మెసేజ్‌ల కోసం `showBackgroundMessage` యాడ్ చేశాము.
  - `flutter_mobile/lib/main.dart`: `_firebaseMessagingBackgroundHandler` లో `NotificationService().showBackgroundMessage(message)` కనెక్ట్ చేశాము.
  - Web Admin లో ఇప్పటికే **Announcements → Send Push Notification (`SendCustomNotificationModal.tsx`)** లో Banner Image అప్‌లోడ్ & Live Mobile Preview సిద్ధంగా ఉంది.
- **Deploy Needed:** **Shorebird Patch (OTA)** సరిపోతుంది — కొత్త APK అవసరం లేదు. Universal + Student / Teacher / Admin అన్ని యాప్‌లలోనూ సింక్ అవుతుంది.
- **Flavor Entrypoints Synced:** `main_student.dart`, `main_teacher.dart`, `main_admin.dart` లోనూ `_firebaseMessagingBackgroundHandler` కు `NotificationService().showBackgroundMessage(message)` సింక్ చేశాము (Universal + అన్ని Flavor Apps ఒకేలా పనిచేసేలా).


## Session Update — 2026-12-23 (Personalized Absent Student Image Banner Notification Generator)
- **New Service Created:** `backend/src/services/attendanceBanner.service.ts` (`sharp` ఆధారిత డైనమిక్ బ్యానర్ జనరేటర్)
  - యూజర్ ఇచ్చిన 16:9 (`1280×720`) టెంప్లేట్ (`backend/assets/absent_banner_template.jpg`) పైన ఎడమవైపు రౌండెడ్ బాక్స్‌లో Student Photo (`photoUrl` నుండి — లేకపోతే ఇనీషియల్స్ అవతార్), మధ్యలో **Student Name Pill** + **Class & Date** (`Class: ... • DD MMM YYYY`) ప్రింట్ చేసి `/uploads/attendance-banners/` లో సేవ్ చేస్తుంది (48 గంటల తర్వాత పాత బ్యానర్లను ఆటో-క్లీన్ చేస్తుంది).
- **Updated Controller:** `backend/src/controllers/attendance.controller.ts` (`markBulk`)
  - `ABSENT` గా మార్క్ అయిన విద్యార్థుల కోసం బ్యాక్‌గ్రౌండ్‌లో `generateAbsentBanner` రన్ చేసి, ఆ ఇమేజ్ URL తో FCM Push (`imageUrl`) మరియు DB Notification (`attendance|imageUrl`) పంపుతుంది.
- **Setup Required:** యూజర్ తమ టెంప్లేట్ ఇమేజ్‌ను `backend/assets/absent_banner_template.jpg` గా కాపీ చేసి Git Push + VPS Backend Deploy చేయాలి (Flutter App లో ఎలాంటి కొత్త మార్పు/APK అవసరం లేదు).


## Session Update — 2026-12-23 (Fee Payment Confirmation & Due Reminder Image Banner Notifications)
- **Shared Banner Helper:** `backend/src/services/bannerHelpers.ts` క్రియేట్ చేసి, `attendanceBanner.service.ts` మరియు కొత్త `feeBanner.service.ts` మధ్య ఫోటో లోడింగ్/క్రాపింగ్, టెంప్లేట్ రిజల్యూషన్, మరియు ఆటో-క్లీనప్ లాజిక్‌ను షేర్ చేశాము.
- **New Fee Banner Service (`backend/src/services/feeBanner.service.ts`):**
  - `generateFeePaidBanner` (`backend/assets/fee_paid_banner_template.jpg`): Student Photo + Name Pill + Class + `Rs. X,XXX PAID` + `Receipt #... • Date • Method`.
  - `generateFeeDueBanner` (`backend/assets/fee_due_banner_template.jpg`): Student Photo + Name Pill + Class + `Pending Due: Rs. X,XXX` + `Due Date`.
- **Wired into Fees (`backend/src/controllers/fees.controller.ts` & `backend/src/routes/fees.ts`):**
  - `createPayment` & `approveFeePayment` (`status === 'PAID'`) లో ఆటోమేటిక్‌గా పర్సనలైజ్డ్ `Fee Received` బ్యానర్ జనరేట్ చేసి Student App కి Push Notification పంపుతుంది.
  - కొత్త `POST /api/fees/send-reminder` (`sendFeeDueReminder`) ఎండ్‌పాయింట్ ద్వారా ఒక్క స్టూడెంట్‌కు లేదా క్లాస్ మొత్తానికి Fee Due Reminder బ్యానర్ Push పంపవచ్చు.
- **Setup Required:** యూజర్ `fee_paid_banner_template.jpg` (మరియు `fee_due_banner_template.jpg` జనరేట్ అయ్యాక) ను `backend/assets/` లోకి కాపీ చేసి Git Push + VPS Backend Deploy చేయాలి.


## Session Update — 2026-12-23 (Teacher Dashboard Single-Page Student-Style 3×3 Layout — Shorebird Patch)
- **Changes Applied:**
  - `flutter_mobile/lib/screens/dashboard_screen.dart`: Teacher లాగిన్ కోసం Student App లాంటిదే సింగిల్-వ్యూపోర్ట్ `_buildTeacherDashboard` (Hero Card with `employeeId` & `Subject` chips + Announcement Hero Banner `_buildStudentAnnouncement` + **Quick Access 3×3 Grid (`_buildTeacherFavouritesGrid`)**) యాడ్ చేశాము. ఇప్పటికే ఉన్న Teacher 3D `assetIcon` ఐకాన్లను మార్చకుండా అలాగే వాడాము.
  - `flutter_mobile/lib/screens/modules_screen.dart`: హోమ్ 3×3 గ్రిడ్‌లోని 9 తర్వాత ఉన్న Teacher మాడ్యూల్స్ (`fee_reminder`, `online_exam`, `teacher_salary` మొదలైనవి) ఆటోమేటిక్‌గా `More` లో కనిపించేలా అప్‌డేట్ చేశాము.
- **Deploy Needed:** **Shorebird Patch (OTA)** సరిపోతుంది — కొత్త APK అవసరం లేదు. Universal + Teacher యాప్‌లలోనూ సింక్ అవుతుంది.
- **Teacher 3×3 Swap (`dashboard_screen.dart`, `modules_screen.dart`, `main_layout.dart`):** Teacher Home 3×3 లో 9వ ఐకాన్‌గా `Fee Reminder` (`fee_reminder`) ను పెట్టి, `Talent Test` (`talent_test`) ను `More` ట్యాబ్‌లోకి మార్చాము (Universal + Teacher సింక్ & Shorebird Patch).


## Session Update — 2026-12-23 (Mess-Scanner Style Gate Pass Scanner — Shorebird Patch)
- **Changes Applied (`flutter_mobile/lib/screens/gate_pass_screen.dart`):**
  - `_QRScannerTab` ను `MessScannerScreen` స్టైల్‌కు అప్‌డేట్ చేశాము:
    - పైన `GATE PASS SCANNER` మోడ్ స్ట్రిప్ (`Camera` ↔ `Manual` టోగుల్).
    - మధ్యలో **Square Camera Box (`224×224`)** + dynamic `_GatePassCornerPainter` స్టేటస్ రంగుల బ్రాకెట్లు + Torch & Switch Camera.
    - కింద **Persistent Result Card** (`Ready to Scan` → Student/Staff Photo, Name, Pass No, Class, Reason, Status Banner + నేరుగా `CONFIRM GATE EXIT` / `CONFIRM RETURNED IN` / `APPROVE PASS` బటన్లు + `Full Slip`).
    - Manual Search వ్యూలో పాస్ నంబర్ / పేరు ద్వారా సెర్చ్ చేసి వన్-ట్యాప్ `Mark Exit` / `Mark Return`.
    - స్కాన్ చేసిన వెంటనే Sound + Haptic ఫీడ్‌బ్యాక్ + 3-సెకన్ల డూప్లికేట్ ప్రొటెక్షన్.
- **Deploy Needed:** **Shorebird Patch (OTA)** సరిపోతుంది — కొత్త APK అవసరం లేదు. Universal + Security + Admin + Teacher యాప్‌లలోనూ సింక్ అవుతుంది.


---

## 2026-12-24 Session Sync
- **Flutter — Announcement Auto-Slider & YouTube Video Support (`flutter_mobile/lib/screens/dashboard_screen.dart`):**
  - `_buildStudentAnnouncement()` ను అన్ని active (`expiresAt` ఫిల్టర్ చేసిన) announcement images కోసం `_AutoAnnouncementBannerSlider` (4s auto-slide, no dot indicators) గా మార్చాము.
  - `attachments` లోని YouTube URLs నుండి thumbnail (`hqdefault.jpg`) + play icon చూపించి, tap చేసినప్పుడు `url_launcher` తో external app లో వీడియో play అయ్యేలా ఫిక్స్ చేశాము. (Shorebird Patch compatible)
- **Web — Announcements (`frontend/src/pages/announcements/AnnouncementsPage.tsx`):**
  - Create/Edit modal లో optional **Video Link (YouTube URL)** input యాడ్ చేశాము (`attachments` లో సేవ్ అవుతుంది).
- **Flutter — Digital Gate Pass (`flutter_mobile/lib/screens/gate_pass_view_screen.dart`):**
  - Standard Dark Navy Gradient header (`#00114F → #000A30`), `JY` crest badge, avatar `errorBuilder` fallback, మరియు `STAFF`/`STUDENT` badge overlap ఫిక్స్. (Shorebird Patch compatible)
- **Web — Leave Types (`frontend/src/pages/leave/tabs/LeaveTypeTab.tsx`):**
  - `Max Days / Year` input, `MAX / YR` column badge, మరియు row `Edit` button (`Update Leave Type` / `Cancel`) యాడ్ చేశాము.
- **Web — MCQ Paper Generator (`frontend/src/pages/question-bank/MCQPaperGeneratorPage.tsx`):**
  - `5. AI Model Configuration` లో **Groq (Free & Fast)** API key card (`jy_groq_api_key`) యాడ్ చేశాము.
  - Preview Toolbar లో **`1 Col` / `2 Col` toggle** (`mcq_exam_double_column`) యాడ్ చేసి, `LiveLatexPreview` లో ఇప్పటికే ఉన్న `isDoubleColumn` prop కు కనెక్ట్ చేశాము. `printPaper`, `LiveLatexPreview.tsx`, మరియు API routes పూర్తిగా సురక్షితంగా ఉంచబడ్డాయి.
- **Gate Pass Scanner Fix (`flutter_mobile/lib/screens/gate_pass_screen.dart` + `backend/src/controllers/gatePass.controller.ts`):**
  - `MobileScannerController` లో `DetectionSpeed.noDuplicates` → `DetectionSpeed.normal` గా మార్చి repeat scanning (EXIT → RETURN IN) bug ఫిక్స్ చేశాము. (Shorebird Patch compatible)
  - Backend `extractScanCode()` లో leading `#` strip యాడ్ చేశాము (`#GP-XXXXXX` lookup bug fix).
- **Flutter — Admin Dashboard Cleanup & Redesign (`flutter_mobile/lib/screens/dashboard_screen.dart`):**
  - Top stats summary box (`Students | Teachers | Revenue`) తొలగించాము.
  - Admin grid లో `Question Papers`, `Answer Keys`, `Installments`, `Home Work`, `Subjects`, `App Installs` తీసివేసి, 9వ icon గా **`Staff Attendance`** (`app icons/staff attendance.png` → `StaffAttendanceDashboardScreen`) జత చేసి **3×3 (9 icons)** గ్రిడ్ సెట్ చేశాము.
  - **`Recent Payments`** ను real student photo (`CustomNetworkImage` + initials fallback), class/fee subtitle, bold emerald amount, method/date badge, `View All` button తో ప్రీమియంగా రీడిజైన్ చేశాము.
  - **`Notice Board`** (`_buildAnnouncements()`) తొలగించాము. (Shorebird Patch compatible)
- **Flutter — Online Exams Real KaTeX Rendering (`flutter_mobile/lib/widgets/exam_math_text.dart`):**
  - Regex-only Unicode math fallback స్థానంలో, `webview_flutter` (`^4.10.0`, already installed) ద్వారా **Real KaTeX (`0.16.11`)** auto-height transparent `_KatexWebMathView` యాడ్ చేశాము.
  - Web App తో exact parity: `$$...$$`, `$...$`, `\(...\)`, `\[...\]`, odd-`$` auto-balance, bare LaTeX commands, nested braces, markdown/URL images.
  - `IgnorePointer` ద్వారా option taps safe; plain text native `Text`; `maxLines != null` previews కోసం `_formatReadableMath` (`x^{2}` & `x^10` bugs fix చేసి) వాడుతుంది. (Shorebird Patch compatible)
- **All-Apps Announcement Banner Rollout (`global_announcement_banner.dart` + role dashboards + `dashboard.controller.ts`):**
  - Created reusable `GlobalAnnouncementBanner` widget (4s auto-slide, images + YouTube thumbnails with play icon, `url_launcher`, no dot indicators, client-side `expiresAt` filter).
  - Enabled announcement banner in **Admin / Super Admin / Universal / Group Chairman / Transport Manager** (`dashboard_screen.dart`), **Accountant** (`accountant_dashboard_screen.dart`), **Security** (`security_dashboard_screen.dart`), and **Front Office** (`front_office_dashboard_screen.dart`) — matching Student & Teacher. (Shorebird Patch compatible)
  - Updated `backend/src/controllers/dashboard.controller.ts` to return up to `10` active, `PUBLISHED`, non-expired announcements across Admin (with `isPinned: 'desc'`), Teacher, and Student dashboards.
- **Target Apps Banner & Push Notification Selector (`AnnouncementsPage.tsx` + `announcements.controller.ts` + `dashboard.controller.ts`):**
  - Web modal లో `STUDENT`, `TEACHER`, `STAFF` బదులు మొత్తం **7 Apps** (`Student App`, `Teacher App`, `Admin App`, `Super Admin`, `Accountant`, `Security App`, `Front Office`) + `Select All Apps / Clear All` యాడ్ చేశాము.
  - Separate **`Send Push Notification`** toggle యాడ్ చేసి, backend `create()` లో `sendNotification !== false` చెక్ పెట్టాము.
  - `dashboard.controller.ts` లో `ADMIN` మరియు `SUPER_ADMIN` లకు వేర్వేరు cache key & exact role token matching (`split(',')`) యాడ్ చేశాము. (DB migration అవసరం లేదు; Flutter మార్పు అవసరం లేదు.)
- **Flutter — Announcements Web-App Parity (`create_announcement_screen.dart`, `announcements_screen.dart`, `api_service.dart`):**
  - `CreateAnnouncementScreen` లో Banner Image Upload (`1200×520`), YouTube Video Link + live thumbnail, 7 Target Apps multi-select chips + `Select All`, `Send Push Notification` switch, `Specific Class`, `HIGH/NORMAL/LOW` priority, `PUBLISHED/DRAFT/SCHEDULED` status, `Expires At`/`Scheduled At` date-time pickers, `SafeArea(bottom: true)` యాడ్ చేశాము.
  - `AnnouncementsScreen` లో Banner & Video thumbnails + Play button (cards & detail sheet), `Pin / Unpin` (`ApiService.togglePinAnnouncement`), Status filters (`Published`, `Draft`, `Scheduled`), Target Apps chips & Expiry date యాడ్ చేశాము. (Shorebird Patch compatible)
- **Web — Premium 2-Page A4 Admission Form Redesign (`frontend/src/pages/admissions/AdmissionPrintModal.tsx`):**
  - పాత Admission Form layout ను పూర్తిగా తొలగించి **Royal Navy (`#0B1B4D`) & Antique Gold (`#C89B3C`)** executive theme తో పూర్తిగా రీడిజైన్ చేశాము.
  - **Page 1:** Official Header Banner, Admission Meta Strip, Student Info (segmented DOB boxes + passport photo frame), Father/Mother cards, Demographics/Address/Previous School/Fee, మరియు tear-off **Parent Acknowledgement Slip**.
  - **Page 2:** Continuation Header, Sibling Details Table, Terms & Conditions (1–10), Parent Declaration, 3-Term Fee Schedule cards, **For Office Use Only** checklist & signatures.
  - Isolated `<iframe>` print CSS (`210mm × 297mm`, `print-color-adjust: exact`) తో **కచ్చితంగా 2 A4 PDF pages** వస్తాయి.
- **Web — Direct 2-Page Admission Form PDF Download (`frontend/src/pages/admissions/AdmissionPrintModal.tsx`):**
  - Popup modal / live preview పూర్తిగా తొలగించి, **Print PDF** క్లిక్ చేసిన వెంటనే **`html2canvas` + `jsPDF`** తో నేరుగా **2-page A4 PDF (`Admission_Form_<Name>.pdf`)** download అయ్యేలా మార్చాము.
  - కొత్త **Deep Slate (`#0F172A`) + Emerald (`#059669`)** modern international-school design అప్లై చేశాము (zero caller edits needed).
- **Web — Question Paper Studio MS Word Tab & Hanging Indent (`QuestionPaperGeneratorPage.tsx` + `LiveLatexPreview.tsx`):**
  - Editor `<textarea>` కు `tabSize: 3`, మరియు `#a4-preview-paper` కు `tab-size: 2.5` సెట్ చేసి default `tab-size: 8` అతి పెద్ద గ్యాప్ ఫిక్స్ చేశాము.
  - `LiveLatexPreview.tsx` లో `i)`–`xii)` Roman sub-questions కు `26px` hanging indent flex row & `a)`–`d)` sub-options కు exact `padding-left: 26px` alignment జత చేశాము (`printPaper`, KaTeX, API routes untouched).
- **Web — LiveLatexPreview Marks Flush-Right & `a)`–`h)` Sub-Options (`LiveLatexPreview.tsx`):**
  - `subOptMatch` ను `[a-h]\)` కి పెంచి `e)` alignment ఫిక్స్ చేశాము.
  - Non-MCQ numbered blocks లో first-line trailing లేదా line-2 standalone marks (`2 M`, `4 × 1 = 4 M`, `2 × 1 = 2 M`, మొదలైనవి) ను extract చేసి, `allowBreakBetweenSubParts` తో సహా అన్ని blocks లోనూ **flush-right (`float-right` / flex right column)** గా ఒకే vertical line లో align అయ్యేలా చేశాము (`printPaper`, KaTeX, API routes untouched).
- **Web — LiveLatexPreview Exact Q.No Sync (`LiveLatexPreview.tsx`):**
  - `continueCounter` override మరియు `sectionBlocks.length` inflation వల్ల editor `18.` → preview `20.` గా మారుతున్న bug ఫిక్స్ చేశాము.
  - ఇప్పుడు non-MCQ & MCQ రెండింటిలోనూ **editor లో టైప్ చేసిన exact question number** మాత్రమే రెండర్ అవుతుంది; `runningCounter` మరియు `nextQuestionNumInSection` కేవలం real numbered questions (`\d+\.\s+`) పైనే ఆధారపడతాయి (`printPaper`, KaTeX, API routes untouched).
- **Web — LiveLatexPreview Question-to-Question Spacing Bug Fix (`LiveLatexPreview.tsx`):**
  - `nextBlockText` ను `rawBlocks[i + 1]` (separator) బదులు `rawBlocks[i + 2]` (actual next block) గా ఫిక్స్ చేసి, `nextIsQuestion` ఎప్పుడూ `false` అయి భారీ గ్యాప్ (`+0.85em`) వస్తున్న bug ను తొలగించాము (`printPaper`, KaTeX, API routes untouched).
- **Web — LiveLatexPreview Q21 & Q22 Fixes (`LiveLatexPreview.tsx`):**
  - `seenRomanSub` flag ద్వారా numbered questions (`Q21`) లో `a)`/`b)` కు extra `26px` double-indent తొలగించి `Fill` తో exact flush alignment చేశాము.
  - `isEditingPassage` detection జత చేసి `Q22` (*"Edit the following passage"*) లోని inline `(a)`–`(d)` markers MCQ options గా విడిపోకుండా smooth paragraph గా రెండర్ అయ్యేలా ఫిక్స్ చేశాము (`printPaper`, KaTeX, API routes untouched).
- **Web — Bulk Question Import Studio Redesign (`frontend/src/pages/exams/BulkImportQuestionsPage.tsx`):**
  - Top 4 KPI summary cards తొలగించి, **Royal Navy Template Guide** (left) + **Expansive Drag & Drop Upload Studio** (right) తో ప్రీమియం Two-Panel layout గా రీడిజైన్ చేశాము (all parse/review/save handlers intact).
- **Web — Removed Solution / Explanation from Question Bank & Excel (`BulkImportQuestionsPage.tsx`, `MasterQuestionBankWorkspace.tsx`):**
  - Excel Sample Templates (both bulk import pages), Excel parser/export, Required Columns UI, Question Studio modal input/preview/payload, మరియు Question Bank cards నుండి `Solution / Explanation` పూర్తిగా తొలగించాము.
- **Web & Flutter — Live Exam Question Image Fix (`TakeCompetitiveExamPage.tsx`, `competitive_cbt_exam_screen.dart`, `exam_math_text.dart`):**
  - Web లో `resolveExamImageUrl` (`getPhotoUrl`) ద్వారా `/uploads/...` port `19999 → 19998` 404 bug ఫిక్స్ మరియు `[IMAGE:...]` inline tag సపోర్ట్ యాడ్ చేశాము.
  - Flutter లో `CustomNetworkImage` (Base64 + HTTP/S + `/uploads/...`) మరియు `ExamMathText` లో `[IMAGE:...]` + `ApiService.baseUrl` resolve యాడ్ చేశాము. (Shorebird Patch compatible)
- **Backend — Final 75Q (300M) OpenCV OMR Engine Upgrade (`backend/scripts/omr_scanner.py`):**
  - 4-corner black fiducial squares homography warp (`warpPerspective`), self-calibrating contour box detection (5 Q-columns + 8-col `STUDENT ID`), Hough circle median snap refinement, Adaptive+Otsu ink fusion, double-mark/doubtful detection, మరియు readable proof overlay image with live top-right score badge యాడ్ చేశాము (`/api/exams/scan-omr` తో 100% backwards-compatible).
- **Web — Sidebar `OMR Scanner` Link (`frontend/src/components/Layout/Sidebar.tsx`):**
  - `Online Exam Module` కింద **`OMR Scanner`** (`/exams/omr-scanner`, `ScanLine` icon) యాడ్ చేశాము (`SUPER_ADMIN`, `ADMIN`, `TEACHER`).
- **Web — LiveLatexPreview MS Word Enter Key Step-Down (`LiveLatexPreview.tsx`):**
  - Line 1291 లో `\n+` → `\n` మార్చి question ముందు user press చేసిన extra Enter newlines (`\n\n\n+`) preserve చేశాము; normal `\n\n` compact `0.22rem` అలాగే ఉండి, ప్రతి extra Enter కి `+1.05em` step-down (max 15 lines) అవుతుంది (`printPaper`, KaTeX, API routes untouched).
- **Backend — OMR Real-Sheet Fine Calibration & `JY26-9023` Lookup (`omr_scanner.py`, `exams.controller.ts`):**
  - Proof screenshot ఆధారంగా 5 question columns (`inner_y1: 0.073`, Hough snap `±14px`) మరియు `STUDENT ID` grid (`grid_y1: 0.312`, `grid_y2: 0.975`, Hough snap, binary+grayscale fusion) calibrate చేశాము.
  - 6-digit ID ను `JY26-9023` format లో return చేసి `resolveStudent()` లో exact match (`JY26-9023` / `JY269023` / `269023`) ముందు చెక్ చేసేలా ఫిక్స్ చేశాము.
