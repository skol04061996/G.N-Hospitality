# GN Hospitality — Staff Attendance, Quick Roster & Admin System

Server-hardened attendance, quick roster, payroll, and ID card system for **Cloud 9** and **Navras** outlets.

- **Employees (QR-Based Browser):** Scan the live counter QR code at your outlet using your phone camera — **no app install required**.
- **No-Smartphone Staff:** Employees ticked as **`No Phone`** (`KioskOnly`) can punch via **Sandip Mukherjee's Management phone** or an authorized **Shared Counter Kiosk** device using their 4-digit PIN (GPS geofence, OFF-day lock, and same-device Check-Out lock remain strictly enforced).
- **Admin (`GN Admin` APK / `admin.html`):** Dedicated Android Admin APK and private web entry for attendance oversight, Quick Roster, Mid-Shift Roll Call, payroll, Staff Directory, and rotating QR displays.

---

## Live Pages

| File | Audience | Purpose |
| :--- | :--- | :--- |
| `index.html` | Employees (via Outlet QR) / Admin | PIN Check-In / Check-Out Kiosk & Admin Control Center |
| `admin.html` | Admin Only | Private launcher redirecting to `index.html?admin=1` |
| `live_qr.html` | Counter Tablet / Display | Fullscreen 60s rotating counter QR screen (opened/bookmarked via `#outlet=...&secret=...` hash from Admin; works offline via vendored `qrcode.min.js`) |
| `qr_generator.html` | Admin Only | Printable Outlet QR cards (requires `#c9=...&nv=...` secret tokens in URL `#` hash) |
| `id_cards.html` | Admin Only | Printable vertical portrait Staff ID Card Studio (`54 × 85.6 mm`) |
| `qrcode.min.js` | Bundled Asset | Locally vendored `qrcodejs` 1.0.0 library (no external CDN dependency or hash-token exposure) |
| `Code.gs` | Google Apps Script | Hardened backend enforcing all authentication & anti-spoof rules |

**Latest `GN Admin` Android APK:** https://github.com/skol04061996/G.N-Hospitality/releases/latest/download/GN-Attendance.apk

---

## Security & Anti-Cheat Architecture

No secrets, default PINs, recovery codes, salaries, bank details, or live outlet QR tokens/secrets are stored in this repository.

1. **Server-Hashed Admin Auth (`Code.gs`):**
   - Admin PIN, Recovery Code, and 12-hour session token are stored **only** as salted SHA-256 hashes in Apps Script `ScriptProperties`.
   - Fresh deployments require one-time `adminSetup` (no hardcoded default PIN).
   - Brute-force lockouts: Admin PIN (**5 tries → 5 min**), Recovery Code (**5 tries → 15 min**), Change PIN (**5 tries → 5 min**), Staff PIN (**3 tries → 60s**).
   - All Admin read/write actions (`adminGetState`, `upsertAttendance`, `deleteAttendance`, `syncAllStaff`, `saveConfig`, `getAuditLog`, `resetTestAttendance`, `randomizeStaffPins`, `rotateQrToken`, `adminChangePin`, `adminRegenerateRecovery`) reject unauthenticated requests.
2. **Secret-Free Public Reads & Offline-Safe Caching:**
   - Unauthenticated `doGet()` returns only active staff names/roles/IDs/non-excluded weekly offs (no `PIN`, `Salary`, `Bank`, `DeviceID`, `KioskOnly`, `LeaveAllowance`, or outlet secrets) and today/yesterday attendance rows.
   - Outlet `qrToken`, `liveQrSecret`, and `sharedKioskDevices` live only in Google Sheet `Config` and are never exposed by `doGet()` or committed to GitHub.
   - `sw.js` skips caching URLs containing `?qr=` tokens. `qrcode.min.js` is vendored locally so secret `#` URL fragments never meet third-party CDNs.
3. **Employee Anti-Spoof & Anti-Buddy-Punching (`kioskPunch`):**
   - Uses Google IST server time (`Asia/Kolkata`) — changing phone date/time has no effect.
   - Blocks Check-In/Out on marked `OFF`/`Absent` and scheduled weekly `Off` days (overnight close from yesterday allowed up to **16 hours**; non-fixed-shift staff `Sukhendu Naskar`, `Sandip Mukherjee`, `Ashim Sarkar` exempt).
   - **Live 60s Rotating Counter QR (`requireLiveQr`):** `LQ<bucket>X<sig>` HMAC/SHA-256-style tokens rotate every 60s and expire after ~2 min, rejecting static QR photos.
   - **GPS Geofencing & Anomaly Flags:** Radius check (`20..2000m`), `REPEAT_GPS` (exact 5-decimal coordinate repeat detector), `CLOCK_MISMATCH`, `LONG_SHIFT` (>12h), `SHORT_SHIFT` (<5h), and **`Incomplete`** payroll holdback (past Check-In with no Check-Out pays `0` days until Admin verifies).
   - **Mid-Shift Roll Call:** One-tap `On Floor` / `Missing` verification (`ROLLCALL_OK` / `ROLLCALL_MISSING`) from Quick Roster.
   - **Device Binding & Check-Out Lock:** Fail-closed allowlist when `requireAuthorizedDevice` is ON; per-staff `DeviceID` binding always enforced when set; reverse ownership check; 1 phone = 1 employee per shift day; same phone required for Check-Out; no Check-Out without Check-In; no overwriting Check-Out from Kiosk.
   - **Shared Counter Kiosk Mode:** Strictly limited to **`No Phone` (`KioskOnly`)** employees punching on a `Management` device (`Sandip Mukherjee`) or registered `sharedKioskDevices` tablet; tagged `SHARED_KIOSK`.
   - Every punch, blocked attempt, and Admin action is recorded in an immutable `AuditLog` sheet with a `#RefID`.
4. **Input, Sheet & Android Safety:**
   - Formula-injection sanitization (`= + - @`) applied across `AuditLog`, `Staff`, `Attendance`, and non-JSON `Config` writes.
   - Strict `DEV-[A-Z0-9]{3,20}` format checks on `authorizedDevices`/`sharedKioskDevices`, GPS `[-90,90]`/`[-180,180]` validation, non-empty `syncAllStaff` guard, and CSPRNG-seeded token/PIN generation.
   - `GN Admin` Android APK uses `android:allowBackup="false"`, strict `origin` host equality checks, 20 MB download size & file-type allowlists, and `IS_PENDING` MediaStore writes.
   - `Shift` and `LeaveAllowance` sync with Google Sheets (`Code.gs` cols 16–17 in `Staff` and col 18 in `Attendance`).
   - `noindex,nofollow` meta tags across HTML pages.

---

## Live 60s Counter QR Setup

1. Open **GN Admin** APK or `admin.html` and log in.
2. Go to **Settings → Attendance Security & Anti-Spoof → 2. Outlet QR Code Punching**.
3. Enable **Require scanning outlet QR code to punch** (and **Require 60s Live QR screen** to reject static QR photos), then click **Save Security Settings**.
4. Tap **Copy Link** or **Share** next to **Live 60s** for **Cloud 9** / **Navras**, and bookmark that private link once on each counter phone/tablet (no Admin login needed on the counter display).
5. If a link or printed card is ever exposed, tap **Rotate** to invalidate both static and live secrets immediately.

---

## Google Apps Script Deployment (`Code.gs`)

1. Open your Google Sheet → **Extensions → Apps Script**.
2. Paste `Code.gs` and save.
3. Deploy as **Web app** (**Execute as:** Me, **Who has access:** Anyone).
4. When updating `Code.gs`, use **Deploy → Manage deployments → Edit → Version: New version → Deploy** to keep the same URL.
