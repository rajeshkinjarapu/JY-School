# Cricket Auction Live — Standalone Server & Flutter App

**100% Isolated from `JY-School` ERP** (separate folder, separate port `20100`, separate JSON persistent store, separate PM2 process `cricket-auction` with `200M` memory cap).

## Structure
- `server/` — Real-time Node.js + Express + Socket.io backend + **Live TV / Projector Web Client**
  - Port: `20100`
  - Storage: `./data/auction_db.json` (zero PostgreSQL load, zero native C++ build deps)
  - PM2 name: `cricket-auction` (`max_memory_restart: 200M`)
- `flutter_app/` — Standalone Flutter mobile app (Android / iOS)
  - Offline **Solo vs 9 AI Bots** mode (works without internet)
  - Live **Online Multiplayer** rooms (IPL Preset or Custom Local / Village Tournament)
  - Universal server clock-drift timer synchronization

## Safe VPS Deploy (`JY-School` unaffected!)
```bash
ssh root@66.116.252.191
mkdir -p /root/cricket-auction
# Upload or copy cricket-auction/server contents to /root/cricket-auction
cd /root/cricket-auction && npm install --omit=dev && pm2 start ecosystem.config.js && pm2 save
```

Open TV / Web Client: `http://66.116.252.191:20100`

## GitHub Actions APK Build & Shorebird OTA Patch
Two isolated workflows are ready (zero overlap with `JY-School` `flutter_mobile/` workflows):
- **`.github/workflows/cricket_auction_apk.yml`** — Manual `workflow_dispatch` (`shorebird_release` or `plain_apk`). Auto-generates `android/`, adds `INTERNET` + `usesCleartextTraffic="true"` for VPS HTTP, and uploads `app-release.apk` as an Artifact.
- **`.github/workflows/cricket_auction_shorebird_patch.yml`** — Auto-runs on `push` to `main` under `cricket-auction/flutter_app/lib/**` (or manual dispatch). Pushes OTA patch (`--release-version=latest`) **without bumping version**.

### One-Time Shorebird Setup for Cricket Auction
1. Your GitHub repo already has `SHOREBIRD_TOKEN`.
2. Create a new app in Shorebird console (or run `shorebird init` inside `cricket-auction/flutter_app`).
3. Add its UUID as GitHub Secret **`CRICKET_AUCTION_SHOREBIRD_APP_ID`** (*Settings → Secrets and variables → Actions*).
4. Run **Actions → `Cricket Auction - Build APK & Shorebird Release`** (`mode: shorebird_release`) and download the APK.
   - *Rule:* For every future **Shorebird Release** (new APK), bump `version:` in `cricket-auction/flutter_app/pubspec.yaml` first.
   - *Rule:* For **Shorebird Patch** (Dart UI/logic updates), do **NOT** bump `version:` — just push changes under `cricket-auction/flutter_app/lib/**`!

## Flutter App Build (Windows PowerShell)
```powershell
cd "c:\Users\Admin\Desktop\JY School\JY ERP\JY-School\cricket-auction\flutter_app"
flutter pub get
flutter build apk --release
```
APK output: `build\app\outputs\flutter-apk\app-release.apk`
