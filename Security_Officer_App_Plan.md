# భద్రతా అధికారి (Security Officer) మొబైల్ యాప్ — సమగ్ర ప్రొఫెషనల్ ప్లాన్

> **ప్రాజెక్ట్:** JY School ERP — Security Officer App
> **ఫ్లేవర్:** `security` (`lib/main_security.dart`, `com.jyschool.erp.security`)
> **ప్లాట్‌ఫారమ్:** Flutter (Android / iOS / Web), Backend: Node.js + Express + Prisma + PostgreSQL
> **డాక్యుమెంట్ తేదీ:** 2026-12-08

---

## 1. లక్ష్యం మరియు దృష్టి (Vision & Goal)

ఈ యాప్ లక్ష్యం — పాఠశాల భద్రతా సిబ్బందికి (Security Officer / Gate Guard) **గేట్ వద్ద జరిగే ప్రతి కదలికను సెకన్లలో నమోదు చేయడం, ధృవీకరించడం, మరియు నివేదించడం** సాధ్యమయ్యే ఒక వేగవంతమైన, ఆఫ్‌లైన్-సహనశీల, అత్యంత సురక్షితమైన మొబైల్ సాధనంగా మార్చడం.

**మూడు ప్రధాన స్తంభాలు:**

1. **వేగం (Speed):** ఒక విద్యార్థి/సిబ్బంది/అతిథిని గేట్ దాటించడం ≤ 5 సెకన్లలో (QR స్కాన్ → ధృవీకరణ → నమోదు).
2. **ఖచ్చితత్వం (Accuracy):** ఎవరు లోపల ఉన్నారు, ఎవరు బయట ఉన్నారు, ఎవరు ఆలస్యంగా తిరిగి రాలేదు — నిజ-సమయ (real-time) సత్యం.
3. **జవాబుదారీతనం (Accountability):** ప్రతి చర్యకు ఆడిట్ ట్రైల్ (యాక్షన్, సమయం, అధికారి, స్థానం) — భద్రతా నివేదికలకు మరియు అత్యవసర పరిస్థితులకు.

---

## 2. ప్రస్తుత స్థితి (Current State — ఇప్పటికే ఉన్నది)

| భాగం | ప్రస్తుత ఫీచర్ | ఫైల్ / వనరు |
|---|---|---|
| **Bottom Navigation** | Home · Members · Scan · More · Profile (5 ట్యాబ్‌లు, సురక్షిత క్రమం) | `main_layout.dart` |
| **Home Dashboard** | Hero (పేరు/ఫోటో/గ్రీటింగ్), Live Campus Status (Inside / Outside / Pending / Overdue), Recent Gate Passes | `security_dashboard_screen.dart` |
| **Scan** | QR స్కానర్ (Gate Pass ధృవీకరణ) | `gate_pass_screen.dart` (`initialTab: 4`) |
| **Members** | Campus Directory — విద్యార్థులు class-wise, సిబ్బంది జాబితా | `campus_directory_screen.dart` |
| **Gate Pass** | Dashboard · Live List · Approvals · History Search · QR Scanner అనే 5 ట్యాబ్‌లు | `gate_pass_screen.dart` |
| **Leave** | Dashboard · Approvals · History (సొంత లీవ్ మాత్రమే Recent Activity లో) | `leave_screen.dart` |
| **Notifications** | సూచనల జాబితా + unread badge | `notifications_screen.dart` |
| **RBAC** | `SECURITY` రోల్‌కు students `View`, gate pass manage | `backend/src/utils/rbac.ts` |

**ముఖ్య గమనిక (సైడ్‌బార్ నియమం):** Security ఫ్లేవర్‌లో **ఎక్కడా side drawer (sidebar) ఉండకూడదు**. `NotificationsScreen`, `StudentsScreen`, `GatePassScreen`, `ProfileScreen` అన్నీ ఇప్పుడు `AppConfig.isSecurity` ఆధారంగా drawer ను నిలిపివేస్తాయి.

---

## 3. ఉపయోగదారు ప్రొఫైల్స్ & ఉపయోగ సందర్భాలు (Personas & Use Cases)

### 3.1 ప్రాథమిక వ్యక్తి — గేట్ సెక్యూరిటీ గార్డ్
- పరిమిత డిజిటల్ నైపుణ్యం; తరచుగా చేతిలో ఒక చేతితో ఫోన్.
- పీక్ అవర్స్ (ఉదయం ప్రవేశం, సాయంత్రం నిష్క్రమణ)లో నిమిషానికి పలు ఎంట్రీలు.
- నెట్‌వర్క్ బలహీనంగా ఉండే ప్రాంతాలు (బేస్‌మెంట్ గేట్, బయటి గేట్).

### 3.2 కీలక ఉపయోగ సందర్భాలు
1. **విద్యార్థి నిష్క్రమణ:** విద్యార్థి QR చూపించాడు → స్కాన్ → pending approval ఉంటే నోటిఫికేషన్ → ఆమోదం వచ్చాక "Out" గా నమోదు.
2. **తిరిగి ప్రవేశం:** తిరిగి వచ్చిన విద్యార్థి QR స్కాన్ → "In" గా నమోదు (ఆలస్యం ఉంటే Overdue నుండి తీసేయడం).
3. **అతిథి నమోదు:** తల్లిదండ్రులు / వెండర్ / అధికారి → ID ధృవీకరణ → బ్యాడ్జ్ → హోస్ట్‌కు నోటిఫికేషన్.
4. **సిబ్బంది నిష్క్రమణ:** Teacher / Staff గేట్ దాటడం → నమోదు.
5. **అత్యవసర పరిస్థితి (Emergency):** లాక్‌డౌన్ / హెచ్చరిక → mustering list (ఎవరు లోపల ఉన్నారు) చూపించడం.
6. **షిఫ్ట్ హ్యాండోవర్:** షిఫ్ట్ మారేటప్పుడు ప్రస్తుత స్థితి + పెండింగ్ విషయాల సారాంశం.

---

## 4. తప్పనిసరి ఫీచర్లు (Must-Have Features)

### 4.1 గేట్ పాస్ & కదలిక నిర్వహణ (Core)
- [x] QR ఆధారిత గేట్ పాస్ స్కాన్ & ధృవీకరణ (In / Out).
- [x] Live List (లోపల ఉన్నవారు, బయట ఉన్నవారు).
- [x] Approvals — ఉపాధ్యాయుడు/అడ్మిన్ ఆమోదించిన వాటి ప్రవాహం.
- [x] History & Search — తేదీ/పేరు/శాఖ ద్వారా వెతకడం.
- [ ] **Offline Queue:** నెట్‌వర్క్ లేనప్పుడు స్కాన్‌లను లోకల్‌గా నిల్వ చేసి, కనెక్షన్ వచ్చాక ఆటో-సింక్.
- [ ] **Manual Entry Fallback:** QR పనిచేయనప్పుడు ID/పేరు/శాఖ ద్వారా మాన్యువల్ నమోదు.
- [ ] **Multi-Gate Support:** ప్రధాన గేట్ / బ్యాక్ గేట్ / పార్కింగ్ గేట్ — స్థానం ఎంపిక.

### 4.2 Dashboard & నిజ-సమయ కదలిక
- [x] Inside / Outside / Pending / Overdue కార్డులు (వివరణ hints తో).
- [ ] **Overdue Escalation:** నిర్ణీత సమయం దాటిన వెంటనే సెక్యూరిటీ + తల్లిదండ్రులకు ఆటో-అలర్ట్.
- [ ] **Trend Sparkline:** గడిచిన 7 రోజుల కదలిక గ్రాఫ్.

### 4.3 అతిథి నిర్వహణ (Visitor Management — కొత్తది, అవసరం)
- [ ] **Visitor Check-in:** పేరు, ఫోన్, ఉద్దేశ్యము, కలిసే వ్యక్తి (host), ఫోటో.
- [ ] **ID / ఫోటో క్యాప్చర్:** ధృవీకరణకు కెమెరా ఆధారిత నమోదు.
- [ ] **Digital Badge:** స్క్రీన్‌పై / ప్రింట్ చేయదగిన బ్యాడ్జ్.
- [ ] **Host Notification:** సంబంధిత ఉపాధ్యాయుడు/అధికారికి పుష్ నోటిఫికేషన్.
- [ ] **Watch-list / Block-list:** నిషేధిత వ్యక్తుల హెచ్చరిక (అధికారి మాత్రమే చూడగలిగేది).
- [ ] **Visitor Log & Checkout:** ఎప్పుడు బయటికి వెళ్ళారో నమోదు.

### 4.4 సిబ్బంది (Officer) ఫీచర్లు
- [x] Profile, Notifications, Leave Requests.
- [ ] **Shift Roster:** షిఫ్ట్ సమయాలు, రిలీఫ్ సిబ్బంది, హ్యాండోవర్ చెక్‌లిస్ట్.
- [ ] **Attendance / Geo Check-in:** గేట్ స్థానంలో డ్యూటీ ప్రారంభ/ముగింపు నమోదు.
- [ ] **Incident Report:** ఘటన నమోదు (ఫోటో/వీడియో/వివరణ) — అడ్మిన్‌కు నివేదన.

### 4.5 అత్యవసర & భద్రతా ఫీచర్లు
- [ ] **SOS / Panic Button:** ఒక్క నొక్కుడుతో అడ్మిన్ + అత్యవసర సంఖ్యలకు అలర్ట్ (స్థానంతో).
- [ ] **Mock Drill / Lockdown Mode:** అన్ని గేట్లు లాక్, mustering లిస్ట్.
- [ ] **Broadcast Inbox:** అడ్మిన్ పంపిన హెచ్చరికలు తక్షణమే.

### 4.6 ఆఫ్‌లైన్ & పనితీరు (Field Reliability)
- [ ] **Offline Mode:** స్కాన్, నమోదు, స్థానిక శోధన నెట్‌వర్క్ లేకుండా.
- [ ] **Background Sync + Conflict Resolution:** ఆటో-సింక్; ఒకే రికార్డు రెండుసార్లు నమోదు కాకూడదు (idempotency).

---

## 5. మార్కెట్ పోలిక (Market Comparison) — ప్రత్యేకతల గుర్తింపు

| ఉత్పత్తి | బలం | మనకు నేర్చుకోవలసినది |
|---|---|---|
| **Raptor Visitor Management** | టాబ్లెట్ చెక్-ఇన్, ప్రీ-రిజిస్ట్రేషన్, QR, డిజిటల్ Raptor Passport | వేగవంతమైన, పునర్వినియోగ డిజిటల్ గుర్తింపు (digital identity) |
| **Visitu** | Visitor management + emergency alerts + attendance ఏకీకరణ | ఒకే యాప్‌లో భద్రత + హాజరు + హెచ్చరికలు |
| **Verkada Guest** | కెమెరా/ఆక్సెస్ కంట్రోల్‌తో సమగ్ర భౌతిక భద్రత | CCTV/ఆక్సెస్ కంట్రోల్ ఇంటిగ్రేషన్ |
| **Edutrion (Front Office, Visitors & Gate Pass)** | తల్లిదండ్రి-ఆధారిత pickup ధృవీకరణ | అధీకృత తల్లిదండ్రులే విద్యార్థిని తీసుకెళ్ళేలా గేటింగ్ |
| **IDentifyED** | ఇన్సిడెంట్ మేనేజ్‌మెంట్, అనామక నివేదన, ఎమర్జెన్సీ ఆపరేషన్స్ | అనామక నివేదన + కేసు నిర్వహణ |
| **Security Guard App (Campus)** | గార్డ్ లైవ్ మ్యాప్, పెట్రోల్ ట్రాకింగ్ | గార్డ్ స్థానం + పెట్రోల్ రౌండ్ నమోదు |
| **Rave Guardian** | Panic button → క్యాంపస్ పోలీస్, ఫాస్ట్ రెస్పాన్స్ | ఒక-నొక్కుడు అలర్ట్, లొకేషన్ షేరింగ్ |

### మార్కెట్ ధోరణులు (2026)
- పాఠశాలల భద్రతలో **ఫిజికల్ + డిజిటల్ పొరలు** కలపడం పెరుగుతోంది (ఆక్సెస్ కంట్రోల్ + కెమెరాలు + డిజిటల్ చెక్-ఇన్).
- **ప్రివేసీ-గౌరవించే డిజైన్** — నిరంతర స్థాన ట్రాకింగ్ కాకుండా, సందర్భాధారిత మాత్రమే.
- **Backend లో సాగిన ఆడిట్ ట్రైల్** ఇప్పుడు కొనుగోలు నిర్ణయంలో కీలకం.

---

## 6. మన ప్రత్యేకతలు (Differentiators)

1. **భారతీయ పాఠశాల సందర్భానికి అనుగుణం:** క్లాస్-వైజ్ డైరెక్టరీ, తెలుగు-పోషక UI, తక్కువ-బ్యాండ్‌విడ్త్ ఆఫ్‌లైన్-ఫస్ట్ డిజైన్.
2. **Zero-Sidebar, Role-First UX:** సెక్యూరిటీ ఫ్లేవర్‌లో కేవలం 5 స్పష్టమైన ట్యాబ్‌లు — గందరగోళం లేని, శిక్షణ లేకుండా వాడగల UI.
3. **ఏకీకృత స్కూల్ ERP:** Gate Pass + Leave + Directory + Notifications ఒకే డేటా వేదికపై — ప్రత్యేక యాప్‌ల అవసరం లేదు.
4. **QR-First + Offline-First:** ఒక స్కాన్ = ఒక చర్య; నెట్‌వర్క్ లేకున్నా పనిచేస్తుంది.
5. **Overdue Intelligence:** సమయం దాటిన కదలికలను ముందుగానే గుర్తించి ఎస్కలేట్ చేయడం.

---

## 7. సాంకేతిక అవసరాలు (Technical Requirements)

### 7.1 ఆర్కిటెక్చర్
- **Client:** Flutter (multi-flavor, `security`), `IndexedStack` ఆధారిత bottom nav, Feature Registry ఆధారిత డైనమిక్ మాడ్యూల్స్.
- **State/Data:** `ApiService` (HTTP), `SharedPreferences` (సెషన్/టోకెన్), `OfflineSyncService`, `CacheManagerService`.
- **Backend:** Node.js + Express + Prisma + PostgreSQL (Primary: Supabase, Secondary: VPS).
- **Auth:** JWT (access + refresh), RBAC middleware (`authorize()`).

### 7.2 API & డేటా
- `GET /api/gate-pass/stats` → `{ student:{inside,out,pending,overdue}, staff:{...} }`
- `GET /api/gate-pass` (limit, filter), `POST` (create), `PUT /api/gate-pass/:id/status`
- `GET /api/students?classId=`, `GET /api/classes`, `GET /api/teachers`
- `GET /api/leave/my`, `GET /api/leave` (admin), `PUT /api/leave/:id`
- **Idempotency-Key** హెడర్ — ఆఫ్‌లైన్ సింక్‌లో డూప్లికేట్ నివారణ.

### 7.3 పనితీరు లక్ష్యాలు (Performance)
- యాప్ కోల్డ్ స్టార్ట్ < 3 సెకన్లు; QR స్కాన్ → ఫలితం < 1.5 సెకన్లు.
- API p95 ప్రతిస్పందన < 500ms (లోకల్ నెట్‌వర్క్).
- మెమరీ < 200MB; ఇమేజ్ క్యాచింగ్ (`CustomNetworkImage`).

### 7.4 అనుకూలత (Compatibility)
- Android 8.0+ / iOS 13+ / Chrome (Web) — ముఖ్యంగా తక్కువ-స్పెక్ టాబ్లెట్‌లు.
- కెమెరా అనుమతి, లొకేషన్ అనుమతి (optional), పుష్ నోటిఫికేషన్.

### 7.5 ఇంటిగ్రేషన్లు
- QR స్కానర్ (`mobile_scanner`), Push (`firebase_messaging`), CCTV (భవిష్యత్తు), Printer (బ్యాడ్జ్).

---

## 8. డిజైన్ ప్రమాణాలు (Design Standards)

### 8.1 డిజైన్ సిస్టమ్
- **రంగు పాలెట్ (Light Theme):** నేవీ హెడర్ `#132A54`, నేపథ్యం `#F1F5FB`, ఇంక్ `#0F172A`, మ్యూటెడ్ `#64748B`.
- **స్టేటస్ కలర్లు:** ఆమోదం `#059669` (emerald), పెండింగ్ `#D97706` (amber), తిరస్కరణ/ఓవర్‌డూ `#E11D48` (rose).
- **టైపోగ్రఫీ:** హెడ్డింగ్ `Outfit`, బాడీ `Poppins` (Google Fonts).
- **స్పేసింగ్:** 4pt గ్రిడ్; కార్డ్ రేడియస్ 16–22; సాఫ్ట్ షాడో.

### 8.2 UX సూత్రాలు
- **Thumb-Zone First:** ప్రధాన చర్యలు (Scan, Approve) స్క్రీన్ దిగువ భాగంలో.
- **ఒక స్క్రీన్ = ఒక పని** — అనవసర నావిగేషన్ లేదు (No sidebar).
- **తక్షణ ఫీడ్‌బ్యాక్:** హాప్టిక్ + రంగు + శబ్దం (స్కాన్ ఫలితం).
- **వివరణాత్మక లేబుల్స్:** ప్రతి సంఖ్యకు అర్థం (hint) కనిపించాలి (ఉదా. "Pending → awaiting approval").
- **Accessibility:** WCAG AA కాంట్రాస్ట్, ≥44px టచ్ టార్గెట్లు, స్క్రీన్ రీడర్ లేబుల్స్, పెద్ద ఫాంట్‌లకు అనుకూలత.

---

## 9. భద్రతా ప్రమాణాలు (Security Standards)

### 9.1 యాక్సెస్ నియంత్రణ
- **RBAC:** `SECURITY` రోల్‌కు కనీస అవసర (least-privilege) మాత్రమే — students `View`, gate pass manage.
- ప్రతి API కాల్‌కు `authorize()` మిడిల్‌వేర్; base URL ఆధారిత మాడ్యూల్ రిజల్యూషన్.

### 9.2 డేటా రక్షణ
- **Transport:** HTTPS/TLS మాత్రమే; HSTS.
- **At-Rest:** టోకెన్లు సురక్షిత నిల్వ; సున్నిత డేటా (visitor ID ఫోటో) ఎన్‌క్రిప్టెడ్ నిల్వ.
- **Minimization:** అవసరమైన డేటా మాత్రమే సేకరించడం; ఫోటోలకు నిర్దిష్ట retention.

### 9.3 ఆడిట్ & మానిటరింగ్
- **Audit Log:** ప్రతి In/Out/Approve/Delete చర్యకు (who, what, when, where, device) రికార్డ్.
- **Session:** Idle timeout, refresh token rotation, ఒకే పరికరం పాలసీ (optional).

### 9.4 పరికర & ఆఫ్‌లైన్ భద్రత
- **Device Binding:** నమోదైన పరికరంలోనే లాగిన్ (optional).
- **Offline Encryption:** లోకల్ క్యూ ఎన్‌క్రిప్టెడ్; పరికరం పోతే డేటా లీక్ కాకుండా.
- **Anti-Tamper:** Root/Jailbreak గుర్తింపు, స్క్రీన్‌షాట్ నిరోధం (సున్నిత స్క్రీన్లలో).

### 9.5 నియమాల అనుసరణ (Compliance)
- డేటా ప్రైవేసీ విధానం; మైనర్ల డేటాకు ప్రత్యేక జాగ్రత్త.
- భారతీయ డేటా రక్షణ సూత్రాలకు అనుగుణ నిల్వ/ప్రాసెసింగ్.

---

## 10. టెస్టింగ్ ప్రణాళిక (Testing Plan)

| స్థాయి | రకం | దృష్టి |
|---|---|---|
| Unit | Widget/Logic | `_toInt`, `_statusColor`, date parsing, RBAC helpers |
| Integration | API + UI | Gate pass create → approve → scan → In/Out ప్రవాహం |
| Widget | Screens | Dashboard tiles, Leave tabs, Directory lists |
| E2E | కీలక ప్రయాణాలు | విద్యార్థి నిష్క్రమణ → తిరిగి ప్రవేశం (పూర్తి చక్రం) |
| Offline | నెట్‌వర్క్ కట్ | స్కాన్ క్యూ → రీకనెక్ట్ → ఆటో-సింక్ |
| Performance | Load | 1000+ రికార్డులతో జాబితా స్క్రోల్ FPS |
| Security | Pen-test | RBAC బైపాస్, టోకెన్ దుర్వినియోగం, ఇన్జెక్షన్ |
| Compatibility | Devices | వివిధ స్క్రీన్ సైజులు, Android/iOS/Web |

**టెస్ట్ డేటా:** వేరు `SECURITY` ఖాతాలు, వివిధ క్లాసుల విద్యార్థులు, పెండింగ్/ఓవర్‌డూ సందర్భాలు కృత్రిమంగా సృష్టించి పరీక్ష.

---

## 11. నాణ్యత ప్రమాణాలు & కొలతలు (Quality Standards & KPIs)

### 11.1 కోడ్ నాణ్యత
- `flutter analyze` — **0 errors** (deprecation warnings మాత్రమే అనుమతి).
- క్లీన్ ఆర్కిటెక్చర్: screens / services / widgets వేరు; పునర్వినియోగ హెల్పర్లు.
- కచ్చితమైన నేమింగ్, అనవసర కోడ్ లేకపోవడం.

### 11.2 ఆపరేషనల్ కొలతలు (KPI)
| KPI | లక్ష్యం |
|---|---|
| సగటు గేట్ ఎంట్రీ సమయం | < 5 సెకన్లు |
| స్కాన్ విజయ రేటు (మొదటి ప్రయత్నం) | > 95% |
| ఆఫ్‌లైన్ సింక్ విజయం | > 99% |
| క్రాష్-ఫ్రీ సెషన్లు | > 99.5% |
| Overdue గుర్తింపు కచ్చితత్వం | 100% (నిర్వచనం ప్రకారం) |
| API p95 latency | < 500ms |

### 11.3 విడుదల నాణ్యత
- ప్రతి విడుదలకు regression పరీక్ష + `PROJECT_STATE.md` నవీకరణ.
- Staged rollout; తీవ్ర బగ్‌లకు hotfix ప్రక్రియ.

---

## 12. దశలవారీ రోడ్‌మ్యాప్ (Phased Roadmap)

| దశ | విషయాలు | ఫలితం |
|---|---|---|
| **Phase 1 — పునాది (పూర్తి)** | Bottom nav (Home/Members/Scan/More/Profile), Dashboard, Directory, Scan, Leave, RBAC fix | స్థిరమైన ప్రాథమిక యాప్ |
| **Phase 2 — విశ్వసనీయత** | Offline Queue, Manual Entry, Overdue Escalation, Multi-Gate | క్షేత్ర పరిస్థితుల్లో నమ్మదగినది |
| **Phase 3 — అతిథి నిర్వహణ** | Visitor Check-in, Digital Badge, Host Notification, Watch-list | సంపూర్ణ గేట్ నియంత్రణ |
| **Phase 4 — భద్రత & అత్యవసరం** | SOS, Lockdown/Mustering, Broadcast Inbox, Incident Report | అత్యవసర సన్నద్ధత |
| **Phase 5 — ఇంటెలిజెన్స్** | Trend Analytics, Shift Roster, CCTV ఇంటిగ్రేషన్ | డేటా ఆధారిత భద్రత |

---

## 13. ముఖ్యమైన అమలు సూత్రాలు (Guiding Principles)

1. **నిర్దిష్టత మొదట** — ప్రతి సంఖ్య/బటన్‌కు స్పష్టమైన అర్థం.
2. **జీరో-ఘర్షణ నావిగేషన్** — Security ఫ్లేవర్‌లో సైడ్‌బార్ లేదు, double nav లేదు.
3. **ఆఫ్‌లైన్-ఫస్ట్** — నెట్‌వర్క్ అడ్డంకి కాదు.
4. **భద్రత డిఫాల్ట్** — ప్రతి చర్య లాగ్ అవుతుంది; కనీస అనుమతులు.
5. **కొలవదగిన నాణ్యత** — KPI లతో నిరంతర మెరుగుదల.

---

## Sources

- [Best School Visitor Management Software (2026) — BeeNet Blog](https://beenet.app/blog/best-school-visitor-management-software-2026/)
- [Visitor Management Systems for Schools: What to Look For in 2026 — Yarooms](https://www.yarooms.com/blog/visitor-management-system-for-schools)
- [8 Best Visitor Management Systems for Schools in 2026 (Compared) — Edutrion](https://www.edutrion.com/blog/best-visitor-management-system-for-schools)
- [Visitor Management System for Schools — Raptor Technologies](https://raptortech.com/protect-your-school/raptor-visitor-management-system/)
- [Raptor Safe App — Raptor Technologies](https://raptortech.com/protect-your-school/raptor-safe-app/)
- [Top School Safety Apps for Android in 2026 — Slashdot](https://slashdot.org/software/school-safety/android/)
- [Campus Security — Security Guard App](https://www.securityguard.app/campus-security)
- [School Dismissal Software & Safety App — Visitu](https://www.visitu.com/)
