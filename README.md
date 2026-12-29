<p align="center">
  <img src="assets/logo.png" alt="GN Hospitality — Restaurant &amp; Catering" width="220" />
</p>

# GN Hospitality — Staff Attendance, Quick Roster & Admin System

**Beta `v1.1.1` (Testing ahead of January 2027 Launch)** — Server-hardened QR attendance, Quick Roster, payroll, Mid-Shift Roll Call, and Staff ID Card Studio for **Cloud 9** and **Navras** outlets.

- **Employees (QR-Based Browser):** Scan the printed outlet QR code at your outlet counter using your phone camera — **no app install required**.
- **Management / Counter Kiosk Devices (Universal Rule):** **Sandip Mukherjee's `Management` phone**, any active staff with `Management` role, or any counter tablet in `sharedKioskDevices` can punch **all active staff** (both `No Phone` and smartphone staff whose phone is unavailable) using their 4-digit PIN — skipping QR scan and allowing cross-device Check-Out across Counter/Management devices (GPS geofence and OFF-day lock remain strictly enforced).
- **Admin (`GN Admin` APK / `admin.html`):** Dedicated Android Admin APK (`1.1.1-beta`) and private web portal for Quick Roster, Mid-Shift Roll Call, Attendance Logs, Payroll/Payslips, Staff Directory, Bank Details, Security Rules, and Counter QR management.

---

## Live Links & Downloads

| Target | URL |
| :--- | :--- |
| **G.N Hospitality Main Website** | https://skol04061996.github.io/G.N-Hospitality/ |
| **Employee Attendance Kiosk (QR Base URL)** | https://skol04061996.github.io/G.N-Hospitality/attendance.html |
| **Admin Portal (Web / Desktop)** | https://skol04061996.github.io/G.N-Hospitality/admin.html |
| **Staff ID Card Studio** | https://skol04061996.github.io/G.N-Hospitality/id_cards.html |
| **GN Admin Android APK (`1.1.1-beta`)** | https://github.com/skol04061996/G.N-Hospitality/releases/latest/download/GN-Attendance.apk |
| **APK SHA-256 Checksum** | https://github.com/skol04061996/G.N-Hospitality/releases/download/apk-latest/GN-Attendance.apk.sha256 |

---

## Repository Structure

| File / Folder | Audience | Purpose |
| :--- | :--- | :--- |
| `index.html`, `styles.css`, `app.js`, `delivery.js`, `notices.js` | Customers & Visitors | Pure customer-facing **G.N Hospitality Services** website (**Cloud 9**, **Navras**, emerald-gold promo ticker, Notice Board for Events/Offers/Marketing Campaigns, icon-badged category rail, full digital menus with studio food imagery, direct delivery/pickup/prebook ordering with ₹50 delivery under ₹350 and packing waived when delivery fee applies, no extra packing charge for Roti/Naan, ₹7 Navras / ₹10 Cloud 9 packing on pickup & ₹350+ orders, `+5% GST`, and QR-only payment) with zero visible attendance links; `<head>` silently forwards legacy `?qr=` / `?outlet=` / `?admin=1` links to `attendance.html` |
| `attendance.html` | Employees (via Outlet QR) / Admin | PIN Check-In / Check-Out Kiosk & Admin Control Center (`EN` / `বাংলা` / `हिन्दी`, StaffPay light/dark UI) |
| `admin.html` | Admin Only | Private launcher redirecting to `attendance.html?admin=1` |
| `qr_generator.html` | Admin Only | Printable Outlet QR cards (requires `#c9=...&nv=...` secret tokens in URL `#` hash; responsive grid) |
| `id_cards.html` | Admin Only | Printable vertical portrait Staff ID Card Studio (`54 × 85.6 mm` CR80 PDF/print & `300 DPI` PNG export, automatic Dark Mode) |
| `qrcode.min.js` | Bundled Asset | Locally vendored `qrcodejs` 1.0.0 library (no external CDN dependency or URL-fragment exposure) |
| `manifest.json`, `attendance-manifest.json` & `sw.js` | PWA Shell | Website & Attendance PWA manifests plus Service Worker (`gn-hosp-pwa-v47`, precached shell, excludes `?qr=` URLs from cache) |
| `Code.gs` | Google Apps Script | Server-enforced backend controlling auth, IST timestamps, QR/GPS/Device checks, roster & audit log |
| `android/` | Android Studio / CI | Native Android WebView Admin wrapper (`versionCode 12`, `versionName "1.1.1-beta"`) |
| `.github/workflows/build-apk.yml` | GitHub Actions | SHA-pinned CI workflow building signed `GN-Attendance.apk` + `.sha256` to the `apk-latest` release |

---

## How Daily Operations Work

### 1. Daily Staff Check-In & Check-Out
1. Employee scans the counter QR card at their outlet with their phone camera (automatically selects & locks **Cloud 9** or **Navras**).
2. Searches/selects their name in the searchable staff picker, enters their 4-digit personal PIN, and taps **Check-In** or **Check-Out**.
3. Employees without a smartphone (`No Phone`), or any smartphone employee whose phone is unavailable, can punch using their 4-digit PIN on Sandip Mukherjee's `Management` phone, any `Management`-role phone, or a counter device listed in `sharedKioskDevices` (QR skipped; GPS & OFF-day lock still enforced; Check-Out allowed across Counter/Management devices).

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
   - `sw.js` (`gn-hosp-pwa-v40`) skips caching URLs containing `?qr=` tokens, and `qrcode.min.js` is vendored locally.
   - **Indoor GPS Geofence Fallback:** High-accuracy satellite GPS automatically falls back to Wi-Fi / Network location (`enableHighAccuracy: false`) indoors if satellite lock times out, and Admin Settings supports pasting `Lat, Lng` pairs or Google Maps pin URLs.
3. **Anti-Spoof & Anti-Buddy-Punching (`kioskPunch`):**
   - Enforces Google IST server time (`Asia/Kolkata`) — changing phone clock does not bypass late/time rules.
   - Blocks Check-In/Out on marked `OFF`/`Absent` and scheduled weekly `Off` days (overnight Check-Out from yesterday allowed up to **16 hours**).
   - **Outlet QR Verification & On-Demand Change:** Counter QR tokens stay valid for normal daily printing/scanning until Admin taps **Change QR** (`rotateQrToken`) if a QR is compromised, immediately invalidating old printed cards.
   - **GPS Geofence & Anomaly Flags:** Server-side radius check (`20..2000m`), `REPEAT_GPS` (exact 5-decimal coordinate repeat flag), `CLOCK_MISMATCH`, `LONG_SHIFT` (>12h), `SHORT_SHIFT` (<5h), and immutable `AuditLog` tracking.
   - **Device Binding & Check-Out Lock:** Fail-closed allowlist when `requireAuthorizedDevice` is ON; per-staff `DeviceID` binding always enforced when set; reverse ownership check; 1 phone = 1 employee per shift day; same phone required for Check-Out; no Check-Out without Check-In; no overwriting Check-Out from Kiosk.
   - **Management / Shared Counter Kiosk Mode (Universal):** Any registered `Management` device or `sharedKioskDevices` counter tablet can punch all active staff (`SHARED_KIOSK` flag) using their 4-digit PIN without QR scan, and can complete Check-Out across Counter/Management devices (`GPS` geofence and `OFF`-day locks remain strictly enforced).
4. **Input, UI & Android Safety:**
   - Formula-injection sanitization (`= + - @`) applied across `AuditLog`, `Staff` (cols 16–17 `Shift` & `LeaveAllowance`), `Attendance` (col 18 `Shift`), and non-JSON `Config` writes.
   - Dynamic tables in `attendance.html` and cards in `id_cards.html` use `data-action` event delegation rather than interpolating IDs into inline JS handler strings, and `id_cards.html` validates `sheetUrl` + raster image `data:image/(png|jpeg|webp);base64,` payloads.
   - Accessible `<button>` outlet controls in `attendance.html` and responsive `360px`+ mobile CSS across website, kiosk, and QR pages.
   - Android APK enforces `android:allowBackup="false"`, strict `Uri.parse(origin)` host matching, 20 MB download cap + file allowlists, and `IS_PENDING` MediaStore writes.

---

## Outlet Counter QR Setup

1. Open **GN Admin** APK or `admin.html` and log in.
2. Go to **Settings → Attendance Security & Anti-Spoof → 2. Outlet QR Code Punching**.
3. Enable **Require scanning outlet QR code to punch**, then click **Save Security Settings**.
4. Download each outlet's QR PNG or click **Open Printable QR Cards** to print/display the static counter cards for **Cloud 9** and **Navras**.
5. Whenever you suspect an outlet QR card or link was compromised, tap **Change QR** next to that outlet (`Cloud 9` or `Navras`) — old printed cards stop working immediately so you can print/share the new one.

---

## Google Apps Script Deployment (`Code.gs`)

1. Open your Google Sheet → **Extensions → Apps Script**.
2. Paste `Code.gs` and save.
3. Deploy as **Web app** (**Execute as:** `Me`, **Who has access:** `Anyone`).
4. Whenever updating `Code.gs`, go to **Deploy → Manage deployments → Edit → Version: New version → Deploy** so the existing Web App URL stays unchanged.
