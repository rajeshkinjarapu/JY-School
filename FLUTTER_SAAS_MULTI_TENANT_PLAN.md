# 📱 Flutter Mobile Multi-Tenant SaaS Implementation Plan (`flutter_mobile/`)

> **Status:** Planned & Approved for Reference (Waiting for user approval on **Patch vs New APK Release** before writing Flutter Dart code)
> **Created:** December 15, 2026
> **Applies To:** `flutter_mobile/` (Active Production Codebase — Universal, Student, Teacher, Admin, Security flavors) & `flutter_workspace/` sync check

---

## 1. ప్రస్తుత Flutter ఆర్కిటెక్చర్ & Flavors (`flutter_mobile/`)

`flutter_mobile/lib/config/app_config.dart` (`AppFlavor` enum) మరియు `flutter_mobile/android/app/build.gradle.kts` ప్రకారం యాప్ 5 flavors తో రన్ అవుతోంది:

| Flavor | Entry Point | Application ID | Gradle App Name | Allowed Roles |
| :--- | :--- | :--- | :--- | :--- |
| **Universal** | `flutter_mobile/lib/main.dart` | `com.jyschool.erp` | `JY School` | `STUDENT`, `PARENT`, `TEACHER`, `ADMIN`, `SUPER_ADMIN`, `ACCOUNTANT`, `GROUP_CHAIRMAN` *(గమనిక: `SECURITY` యాడ్ చేయాలి, అలాగే `login_screen.dart:190` universal లో role check skip చేస్తుంది)* |
| **Student** | `flutter_mobile/lib/main_student.dart` | `com.jyschool.erp.student` | `JY Student` | `STUDENT`, `PARENT` |
| **Teacher** | `flutter_mobile/lib/main_teacher.dart` | `com.jyschool.erp.teacher` | `JY Teacher` | `TEACHER` |
| **Admin** | `flutter_mobile/lib/main_admin.dart` | `com.jyschool.erp.admin` | `JY Admin` | `ADMIN`, `SUPER_ADMIN`, `ACCOUNTANT`, `GROUP_CHAIRMAN` |
| **Security** | `flutter_mobile/lib/main_security.dart` | `com.jyschool.erp.security` | `JY Security` | `SECURITY` |

- **Accountant & Transport:** వీటికి విడి APKs లేవు; `flutter_mobile/lib/screens/main_layout.dart` లో role ఆధారంగా రూట్ అవుతాయి (`ACCOUNTANT` → `AccountantDashboardScreen` L270; `TRANSPORT_MANAGER` L167–178).
- **`flutter_workspace/` (పాత Melos split):** `codemagic.yaml` (`working_directory: flutter_mobile`) దీన్ని ఉపయోగించదు; ప్రధాన కోడ్ మొత్తం `flutter_mobile/lib/` లోనే ఉంది.

---

## 2. ప్రస్తుత Flutter కోడ్‌లో గుర్తించిన SaaS లోపాలు (Audit Summary)

### A. Auth, Tenant Headers & Lockout Guard లేకపోవడం
1. **`ApiService.login()` (`flutter_mobile/lib/services/api_service.dart:101-111`):**
   - కేవలం `{ email, password, client: 'mobile' }` మాత్రమే పంపుతోంది; `schoolCode` పంపడం లేదు.
   - `ApiService._getHeaders()` (`api_service.dart:38-49`) లో `X-Tenant-Code` హెడర్ లేదు.
   - `FlutterSecureStorage` (`login_screen.dart:139-140, 199-200`) కేవలం `email`, `password` మాత్రమే సేవ్ చేస్తోంది — `schoolCode` సేవ్ కావడం లేదు.
2. **`403 TENANT_SUSPENDED` / `TENANT_EXPIRED` Lockout లేదు (`api_service.dart:1089, 1144-1150, 1199-1205`):**
   - Backend లో స్కూల్ suspend / expire అయితే `403` + `code: 'TENANT_SUSPENDED'` లేదా `'TENANT_EXPIRED'` వస్తుంది.
   - ప్రస్తుతం `ApiService._sendWithAuthRetry` `403` వద్ద logout చేయదు; యాప్ పాత క్యాష్‌తో తెరుచుకుని పనిచేస్తున్నట్లే కనిపిస్తుంది.

### B. Logout / School Switch Data & Cache Leak (అత్యంత కీలకం)
- `ApiService.clearSession()` (`api_service.dart:1608-1613`) కేవలం `accessToken`, `refreshToken`, `user` మాత్రమే remove చేస్తోంది.
- కింది కీలు `SharedPreferences` లో అలాగే మిగిలిపోతున్నాయి — ఒక స్కూల్ నుండి మరొక స్కూల్‌కు మారితే **క్రాస్-టెనంట్ డేటా లీక్** అవుతుంది:
  - API cache: `'cache_$endpoint'`, `'cache_time_$endpoint'` (`api_service.dart:1136-1137`, `cache_manager_service.dart:45-49`)
  - Offline sync queue: `'offline_sync_queue'` (`offline_sync_service.dart:10`)
  - Notifications: `'cached_notifications'`, `'last_shown_hero_notif_id'` (`notification_service.dart:18-19`)
  - Security offline keys (`security_ops_service.dart:335-345`): `security_visitors`, `security_incidents`, `security_sos_log`, `security_active_gate`, `security_watchlist`, `security_broadcasts`, `security_offline_queue`, `security_shifts`, `security_handover`, `security_besafe`, `security_cctv_status` (మొత్తం 11 కీలు)
  - `AppPermissionsService.instance.clear()` (`app_permissions_service.dart:77`) logout సమయంలో కాల్ కావడం లేదు.

### C. `photoUrl` & డైరెక్ట్ HTTP కాల్స్ బైపాస్
1. `ApiService.getImageUrl()` (`api_service.dart:13-29`) ఫోటో/అప్‌లోడ్ URL లకు `?schoolCode=...` జత చేయడం లేదు (క్లయింట్ టెనంట్ అప్‌లోడ్స్ లోడ్ కావడానికి అవసరం).
2. `getImageUrl()` ను బైపాస్ చేసే 6 స్క్రీన్లు/సర్వీసులు:
   - `flutter_mobile/lib/screens/class_details_screen.dart:278`
   - `flutter_mobile/lib/screens/hr_salary_screen.dart:435`
   - `flutter_mobile/lib/screens/question_papers_screen.dart:71-73`
   - `flutter_mobile/lib/screens/student_question_papers_screen.dart:56`
   - `flutter_mobile/lib/screens/teacher_talent_test_screen.dart:221-223`
   - `flutter_mobile/lib/services/admission_pdf_service.dart:96`
3. `ApiService` ని బైపాస్ చేసి నేరుగా `http` వాడే 4 స్క్రీన్లు (`401 refresh` / `403 lockout` / `X-Tenant-Code` మిస్ అవుతాయి):
   - `flutter_mobile/lib/screens/single_progress_card_screen.dart:67` (హార్డ్‌కోడెడ్ `http://66.116.252.191:19998/api`)
   - `flutter_mobile/lib/screens/omr_scanner_screen.dart:46, 48` (పాత కీ `prefs.getString('token')` రీడ్ చేస్తోంది!)
   - `flutter_mobile/lib/screens/add_subject_screen.dart:37`
   - `flutter_mobile/lib/screens/student_address_collection_screen.dart:91, 114, 138, 237`

### D. Hardcoded SVJY / JY SCHOOL బ్రాండింగ్
- `flutter_mobile/lib/config/branding.dart:10-18`: Compile-time `--dart-define` మాత్రమే (Runtime tenant settings కాదు).
- `flutter_mobile/lib/config/app_config.dart:75, 96, 117, 138`: హార్డ్‌కోడెడ్ `'JY - Student'`, `'JY - Teacher'`, `'JY - Admin'`, `'JY - Security'`.
- SVJY / Narasannapeta / UPI హార్డ్‌కోడ్ అయిన ముఖ్య స్క్రీన్లు & PDFs:
  - `dashboard_screen.dart:414, 422` (`'SRI VENKATESWARA'`, `'Narasannapeta'`)
  - `app_drawer.dart:159` (`'JY'` సర్కిల్ మోనోగ్రామ్)
  - `admit_card_screen.dart:568, 651`, `student_admit_card_screen.dart:137`
  - `single_progress_card_screen.dart:87-88, 123`, `progress_card_native.dart:128-129, 153`
  - `student_feedback_screen.dart:27`, `student_fee_details_screen.dart:186`, `fee_receipts_screen.dart:104-105`
  - `teacher_talent_test_screen.dart:215` (`'jyschool@upi'`)
  - `admission_pdf_service.dart:48, 125, 136, 164, 590` (`'SVJY SCHOOL'`, `'Narasannapeta'`)
  - ఇంకా `login_screen.dart`, `welcome_screen.dart`, `announcement_detail_screen.dart`, `campus_directory_screen.dart`, `daily_collection_teacher_screen.dart`, `fee_reminder_details_screen.dart`, `finance_reports_screen.dart`, `leave_screen.dart`, `security_badge_screen.dart`, `security_dashboard_screen.dart`, `student_dashboard_screen.dart`, `birthday_poster_dialog.dart` లలో static `Branding.*` ఉంది.

### E. FCM Notifications
- Logout సమయంలో `NotificationService.syncDeviceToken()` (`notification_service.dart:137-152`, `POST /api/users/device-token`) అన్‌రిజిస్టర్ కావడం లేదు.
- Notification channel ID `'jyschool_alerts_v3'` (`notification_service.dart:56, 301`, `AndroidManifest.xml:32`) లో ఉంది.

---

## 3. ఆర్కిటెక్చర్ విధానం (2 Approaches)

### ⭐ విధానం 1 (Recommended — Cloud Multi-Tenant App)
- మన దగ్గర ఉన్న 5 ఫ్లేవర్లు (`Universal`, `Student`, `Teacher`, `Admin`, `Security`) అన్ని క్లయింట్ స్కూల్స్‌కూ ఒకే సారి పనిచేస్తాయి.
- Login స్క్రీన్‌లో **"School Code (Optional / Switch School)"** (`SVJY`, `RK0305` మొదలైనవి):
  - కోడ్ ఎంటర్ చేస్తే `GET /api/saas/tenant-info/:code` ద్వారా ఆ స్కూల్ Logo + Name + City తో Login స్క్రీన్ తక్షణమే బ్రాండ్ అవుతుంది మరియు `SharedPreferences` లో సేవ్ అవుతుంది.
  - కోడ్ ఇవ్వకుండా Email/Phone + Password ఎంటర్ చేసినా, backend లోగిన్ రెస్పాన్స్ లోని `user.tenant` ప్రకారం ఆటోమేటిక్‌గా ఆ స్కూల్ లోగో/పేరుకు మారిపోతుంది!

### విధానం 2 (Special Enterprise Client Orders — White-Label APK)
- ఒకవేళ ఏదైనా స్కూల్ Play Store లో పూర్తిగా తమ స్వంత App Name + App Icon + `applicationId` తో విడి APK కోరితే, విధానం 1 కోడ్ పై కేవలం Gradle `applicationId`, `app_name`, Icon మార్చి build ఇస్తే సరిపోతుంది.

---

## 4. 4-Phase Flutter SaaS Implementation Plan

### 🔹 Phase F1: Tenant Auth, Lockout Guard & Unified API Layer (Dart-only / Shorebird Patch Eligible)
- [ ] `flutter_mobile/lib/services/api_service.dart`:
  - `activeSchoolCode` getter/setter (`SharedPreferences` కీ `'tenant_school_code'`) యాడ్ చేయడం.
  - `login(email, password, {String? schoolCode})` లో `schoolCode` పంపి, రెస్పాన్స్ లోని `user.tenant` నుండి `schoolCode` సేవ్ చేయడం.
  - `_getHeaders()` లో `X-Tenant-Code` హెడర్ ఆటో-సెట్ చేయడం.
  - `_sendWithAuthRetry` / `_performGet` / `_performMutation` లలో `403` + `code == 'TENANT_SUSPENDED'` లేదా `'TENANT_EXPIRED'` చెక్ చేసి తక్షణమే `clearSession()` + `TenantLockoutScreen` కు నావిగేట్ చేయడం (Web `TenantSubscriptionGuard` లాగా).
  - `ApiService.getImageUrl()` లో active `schoolCode` ఉంటే `?schoolCode=...` జత చేయడం.
  - `GET /api/saas/tenant-info/:code` కోసం `ApiService.fetchTenantPublicInfo(String code)` యాడ్ చేయడం.
- [ ] Direct `http` బైపాస్ తొలగింపు & Image Helper మార్పు:
  - `single_progress_card_screen.dart`, `omr_scanner_screen.dart`, `add_subject_screen.dart`, `student_address_collection_screen.dart` లను `ApiService` కు మార్చడం.
  - `class_details_screen.dart`, `hr_salary_screen.dart`, `question_papers_screen.dart`, `student_question_papers_screen.dart`, `teacher_talent_test_screen.dart`, `admission_pdf_service.dart` లలో `ApiService.getImageUrl()` ఉపయోగించడం.
- [ ] `flutter_mobile/lib/screens/login_screen.dart` & `welcome_screen.dart`:
  - `School Code` ఇన్‌పుట్ + Verify/Auto-load UI, మరియు `FlutterSecureStorage` లో `schoolCode` ను కూడా స్టోర్ చేయడం.
  - Trial / Expired / Suspended వార్నింగ్ బ్యాడ్జ్ చూపించడం.

### 🔹 Phase F2: Local Cache, Offline Queue & FCM Token Isolation (Dart-only / Shorebird Patch Eligible)
- [ ] Tenant-Scoped Cache Keys (`cache_manager_service.dart`, `api_service.dart`, `offline_sync_service.dart`, `notification_service.dart`, `security_ops_service.dart`):
  - అన్ని cache/offline కీలకు active `schoolCode` ప్రిఫిక్స్ (`${schoolCode}_cache_...` మొదలైనవి) యాడ్ చేయడం.
- [ ] Complete Session Purge (`ApiService.clearSession()`):
  - Logout / School Switch / Lockout సమయాల్లో `cache_*`, `offline_sync_queue`, `cached_notifications`, `last_shown_hero_notif_id`, 11 `security_*` కీలు, మరియు `AppPermissionsService.instance.clear()` అన్నీ పూర్తిగా remove అయ్యేలా చేయడం.
- [ ] FCM Logout Hygiene (`notification_service.dart`):
  - Logout అప్పుడు device token ను క్లియర్/డీ-రిజిస్టర్ చేయడం (క్రాస్-టెనంట్ నోటిఫికేషన్లు రాకుండా).

### 🔹 Phase F3: Runtime Dynamic White-Label Branding — Screens & PDFs (Dart-only / Shorebird Patch Eligible)
- [ ] కొత్త `TenantBrandingService` (`flutter_mobile/lib/services/tenant_branding_service.dart` లేదా `branding.dart` లో runtime extension):
  - `user.tenant` + `/api/settings` నుండి `schoolName`, `shortName`, `logoUrl`, `address`, `phone`, `city`, `state`, `upiId`, `qrCodeUrl`, `isPrimary` లోడ్ చేసి caches లో ఉంచడం (`SVJY` ప్రైమరీ స్కూల్‌కు పాత డీఫాల్ట్స్ జీరో-రిగ్రెషన్ తో అలాగే ఉంటాయి; క్లయింట్ టెనంట్‌కు ఎప్పుడూ `JY SCHOOL`/`Narasannapeta`/`jyschool@upi` రాదు).
- [ ] అన్ని హార్డ్‌కోడెడ్ స్క్రీన్లు & PDFs అప్‌డేట్:
  - `app_drawer.dart`, `dashboard_screen.dart`, `admit_card_screen.dart`, `student_admit_card_screen.dart`, `single_progress_card_screen.dart`, `progress_card_native.dart`, `student_feedback_screen.dart`, `student_fee_details_screen.dart`, `fee_receipts_screen.dart`, `teacher_talent_test_screen.dart`, `admission_pdf_service.dart`, `security_badge_screen.dart`, `birthday_poster_dialog.dart`, `app_config.dart` (`SECURITY` role + dynamic titles).
- [ ] `flutter_workspace/` Universal & Flavor App Sync check.

### 🔹 Phase F4: Flavor Packaging & Shorebird Config Cleanup (Requires New Release APK)
- [ ] `flutter_mobile/shorebird.yaml` లో మిస్ అయిన `security` ఫ్లేవర్ ID యాడ్ చేయడం (`codemagic.yaml` తో సింక్).
- [ ] క్లయింట్ స్కూల్స్ కూడా యాప్ వాడేలా Android Launcher App Name (ఉదా: `Campus ERP`, `Campus Student` మొదలైనవి — అవసరమైతే) & `pubspec.yaml` వర్షన్ బంప్ (`1.0.4+5` → `1.0.5+6`).

---

## 5. 🚀 Shorebird Patch (OTA) vs New APK Release నియమం

| మార్పు రకం | ఏ Phases? | Update విధానం | గమనిక |
| :--- | :--- | :--- | :--- |
| **100% Dart కోడ్ మార్పులు మాత్రమే** (Assets / `pubspec.yaml` / `AndroidManifest.xml` / `build.gradle.kts` టచ్ చేయకుండా) | **Phase F1, F2, F3** | **Shorebird PATCH (OTA)** (`1.0.4+5` పైనే) | `admin`, `student`, `teacher`, `universal` ఫ్లేవర్లకు Patch వెళుతుంది. `security` ఫ్లేవర్‌కు `shorebird.yaml` ఎంట్రీ లేనందున `security` కు మాత్రం కొత్త Release APK అవసరం. |
| **Native / Asset / `shorebird.yaml` / App Name / Icon మార్పులు** | **Phase F4** | **New Release APK** (`pubspec.yaml` వర్షన్ పెంచి) | `1.0.4+5` → `1.0.5+6` పెంచి `codemagic.yaml` లో `*-release-workflow` రన్ చేయాలి. |

---

## 6. ఎప్పుడు ప్రారంభించాలి?
ఈ ప్లాన్ ప్రాజెక్ట్‌లో సేవ్ చేయబడింది. మీరు **"Flutter SaaS Phase F1 (Shorebird Patch) ప్రారంభించు"** లేదా **"Release APK తో పూర్తి Phases F1–F4 చెయ్యి"** అని అనుమతి ఇచ్చిన వెంటనే (మన *Flutter App Update Pre-approval* నియమం ప్రకారం) అమలు ప్రారంభించబడుతుంది.
