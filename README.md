# GN Hospitality — Staff Attendance, Quick Roster & Admin System

**Beta `v1.1.1` (Testing ahead of January 2027 Launch)** — Server-hardened QR attendance, Quick Roster, payroll, Mid-Shift Roll Call, and Staff ID Card Studio for **Cloud 9** and **Navras** outlets.

- **Employees (QR-Based Browser):** Scan the live rotating QR code at your outlet counter using your phone camera — **no app install required**.
- **No-Smartphone Staff:** Employees marked **`No Phone`** (`KioskOnly`) punch via **Sandip Mukherjee's `Management` phone** or an authorized **Shared Counter Kiosk** using their 4-digit PIN (GPS geofence, OFF-day lock, and same-device Check-Out lock still apply).
- **Admin (`GN Admin` APK / `admin.html`):** Dedicated Android Admin APK (`1.1.1-beta`) and private web portal for Quick Roster, Mid-Shift Roll Call, Attendance Logs, Payroll/Payslips, Staff Directory, Bank Details, Security Rules, and Counter QR management.

---

## Live Links & Downloads

| Target | URL |
| :--- | :--- |
| **Employee Kiosk (QR Base URL)** | https://skol04061996.github.io/G.N-Hospitality/ |
| **Admin Portal (Web / Desktop)** | https://skol04061996.github.io/G.N-Hospitality/admin.html |
| **Staff ID Card Studio** | https://skol04061996.github.io/G.N-Hospitality/id_cards.html |
| **GN Admin Android APK (`1.1.1-beta`)** | https://github.com/skol04061996/G.N-Hospitality/releases/latest/download/GN-Attendance.apk |
| **APK SHA-256 Checksum** | https://github.com/skol04061996/G.N-Hospitality/releases/download/apk-latest/GN-Attendance.apk.sha256 |

---

## Repository Structure

| File / Folder | Audience | Purpose |
| :--- | :--- | :--- |
| `index.html` | Employees (via Outlet QR) / Admin | PIN Check-In / Check-Out Kiosk & Admin Control Center (`EN` / `বাংলা` / `हिन्दी`, automatic Light & Dark themes) |
| `admin.html` | Admin Only | Private launcher redirecting to `index.html?admin=1` |
| `live_qr.html` | Counter Tablet / Display | Fullscreen 60s rotating counter QR display (opened via `#outlet=...&secret=...` URL hash; responsive down to `360px`; works offline) |
| `qr_generator.html` | Admin Only | Printable Outlet QR cards (requires `#c9=...&nv=...` secret tokens in URL `#` hash; responsive grid) |
| `id_cards.html` | Admin Only | Printable vertical portrait Staff ID Card Studio (`54 × 85.6 mm` CR80 PDF/print & `300 DPI` PNG export, automatic Dark Mode) |
| `qrcode.min.js` | Bundled Asset | Locally vendored `qrcodejs` 1.0.0 library (no external CDN dependency or URL-fragment exposure) |
| `manifest.json` & `sw.js` | PWA Shell | Web manifest (`start_url: "./"`) and Service Worker (`gn-hosp-pwa-v32`, precached shell, excludes `?qr=` URLs from cache) |
| `Code.gs` | Google Apps Script | Server-enforced backend controlling auth, IST timestamps, QR/GPS/Device checks, roster & audit log |
| `android/` | Android Studio / CI | Native Android WebView Admin wrapper (`versionCode 12`, `versionName "1.1.1-beta"`) |
| `.github/workflows/build-apk.yml` | GitHub Actions | SHA-pinned CI workflow building signed `GN-Attendance.apk` + `.sha256` to the `apk-latest` release |

---

## How Daily Operations Work

### 1. Daily Staff Check-In & Check-Out
1. Employee scans the counter's **Live 60s QR** screen with their phone camera (automatically selects & locks **Cloud 9** or **Navras**).
2. Searches/selects their name in the searchable staff picker, enters their 4-digit personal PIN, and taps **Check-In** or **Check-Out**.
3. If `No Phone` is enabled for that employee, they punch from Sandip Mukherjee's `Management` phone or a counter device listed in `sharedKioskDevices`.

### 2. Admin Workflow & Controls
- **Quick Roster:** Daily `Break` / `Afternoon` shift selection per date (`Past` / `Present` / `Half Day` / `Late` / `Leave` / `OFF`), optional per-staff weekly `Off` and monthly `Leave/Mo` allowance, and `OT` hours (`Sukhendu Naskar`, `Sandip Mukherjee`, and `Ashim Sarkar` are exempt from fixed roster, shifts, and weekly OFF).
- **Mid-Shift Roll Call:** Verify currently checked-in staff on the floor (`On Floor` / `Missing` → stamps `ROLLCALL_OK` or `ROLLCALL_MISSING`).
- **Logs & Audit Trail:** Filter by date, outlet, staff, or severe anomalies; edit logs cleanly (`SkipClockSkew = true`); review live server `AuditLog` entries with `#RefID`.
- **Payroll & Analytics:** Computes monthly paid days, overtime, bonuses, advances, **Incomplete** shift holdbacks (past shifts with Check-In but no Check-Out pay `0` days until Admin verifies out-time), printable payslips, and CSV exports.
- **Staff Directory & ID Cards:** Assign per-staff Device Codes (`DEV-...`), manage masked/synced bank details, toggle `No Phone`, remove departed staff safely (revokes device allowlist without deleting past logs), and generate CR80 PNG/print ID cards in `id_cards.html`.
- **Before January 2027 Go-Live:** Use **Admin → Settings → Reset Beta Test Logs** to wipe test attendance while keeping staff, bank details, rules, and Admin PIN intact.

---

## Security & Hardening Architecture

No secrets, PINs, recovery codes, salaries, bank details, or outlet QR tokens/secrets are stored in this repository.

1. **Server-Hashed Admin Authentication (`Code.gs`):**
   - Admin PIN, Recovery Code, and 12-hour session token are stored **only** as salted SHA-256 hashes in Apps Script `ScriptProperties` (`doGet()` never exposes them).
   - Fresh setups require one-time `adminSetup` on first run.
   - Brute-force lockouts: Admin PIN (**5 tries → 5 min**), Recovery Code (**5 tries → 15 min**), Change PIN (**5 tries → 5 min**), Staff PIN (**3 tries → 60s**).
   - All Admin read/write actions (`adminGetState`, `upsertAttendance`, `deleteAttendance`, `syncAllStaff`, `saveConfig`, `getAuditLog`, `resetTestAttendance`, `randomizeStaffPins`, `rotateQrToken`, `adminChangePin`, `adminRegenerateRecovery`) require a valid server-issued `adminToken`.
2. **Verified Requests & Privacy:**
   - `postPayloadToSheet()` disables opaque `mode: "no-cors"` fallback whenever `serverSecureMode` is active or when running auth/punch requests (`kioskPunch`, `adminLogin`, `adminSetup`, `adminResetPinWithRecovery`, `adminChangePin`, `rotateQrToken`, etc.), preventing unverified requests from reporting false success.
   - `<meta name="referrer" content="no-referrer" />` and `<meta name="robots" content="noindex,nofollow" />` are set across all HTML pages so `?qr=` tokens are stripped (`history.replaceState`) and never sent in `Referer` headers.
   - `sw.js` (`gn-hosp-pwa-v32`) skips caching URLs containing `?qr=` tokens, and `qrcode.min.js` is vendored locally.
3. **Anti-Spoof & Anti-Buddy-Punching (`kioskPunch`):**
   - Enforces Google IST server time (`Asia/Kolkata`) — changing phone clock does not bypass late/time rules.
   - Blocks Check-In/Out on marked `OFF`/`Absent` and scheduled weekly `Off` days (overnight Check-Out from yesterday allowed up to **16 hours**).
   - **Live 60s Rotating Counter QR (`requireLiveQr`):** `LQ<bucket>X<sig>` tokens rotate every 60s and expire after ~2 min, rejecting photographed static QR codes.
   - **GPS Geofence & Anomaly Flags:** Server-side radius check (`20..2000m`), `REPEAT_GPS` (exact 5-decimal coordinate repeat flag), `CLOCK_MISMATCH`, `LONG_SHIFT` (>12h), `SHORT_SHIFT` (<5h), and immutable `AuditLog` tracking.
   - **Device Binding & Check-Out Lock:** Fail-closed allowlist when `requireAuthorizedDevice` is ON; per-staff `DeviceID` binding always enforced when set; reverse ownership check; 1 phone = 1 employee per shift day; same phone required for Check-Out; no Check-Out without Check-In; no overwriting Check-Out from Kiosk.
   - **Shared Counter Kiosk Mode:** Strictly limited to `No Phone` (`KioskOnly`) staff punching on a `Management` device or registered `sharedKioskDevices` counter tablet (`SHARED_KIOSK`).
4. **Input, UI & Android Safety:**
   - Formula-injection sanitization (`= + - @`) applied across `AuditLog`, `Staff` (cols 16–17 `Shift` & `LeaveAllowance`), `Attendance` (col 18 `Shift`), and non-JSON `Config` writes.
   - Dynamic tables in `index.html` and cards in `id_cards.html` use `data-action` event delegation rather than interpolating IDs into inline JS handler strings, and `id_cards.html` validates `sheetUrl` + raster image `data:image/(png|jpeg|webp);base64,` payloads.
   - Accessible `<button>` outlet controls in `index.html` and responsive `360px`+ mobile CSS across kiosk and QR pages.
   - Android APK enforces `android:allowBackup="false"`, strict `Uri.parse(origin)` host matching, 20 MB download cap + file allowlists, and `IS_PENDING` MediaStore writes.

---

## Live 60s Counter QR Setup

1. Open **GN Admin** APK or `admin.html` and log in.
2. Go to **Settings → Attendance Security & Anti-Spoof → 2. Outlet QR Code Punching**.
3. Enable **Require scanning outlet QR code to punch** (and **Require 60s Live QR screen** to block static QR photos), then click **Save Security Settings**.
4. Tap **Copy Link** or **Share** next to **Live 60s** for **Cloud 9** and **Navras**, and open/bookmark that private link once on each counter phone/tablet (no Admin login required on counter screens).
5. If a QR link or printed card is ever leaked, tap **Rotate** to invalidate both static and live tokens immediately.

---

## Google Apps Script Deployment (`Code.gs`)

1. Open your Google Sheet → **Extensions → Apps Script**.
2. Paste `Code.gs` and save.
3. Deploy as **Web app** (**Execute as:** `Me`, **Who has access:** `Anyone`).
4. Whenever updating `Code.gs`, go to **Deploy → Manage deployments → Edit → Version: New version → Deploy** so the existing Web App URL stays unchanged.
