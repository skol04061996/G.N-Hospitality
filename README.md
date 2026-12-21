# GN Hospitality — Staff Attendance, Quick Roster & Admin System

Server-hardened attendance, quick roster, payroll, and ID card system for **Cloud 9** and **Navras** outlets.

- **Employees (QR-Based Browser):** Scan the live counter QR code at your outlet using your phone camera — **no app install required**.
- **Admin (`GN Admin` APK / `admin.html`):** Dedicated Android Admin APK and private web entry for attendance oversight, payroll, Staff Directory, and rotating QR cards.

---

## Live Pages

| File | Audience | Purpose |
| :--- | :--- | :--- |
| `index.html` | Employees (via Outlet QR) | PIN Check-In / Check-Out with server-verified security |
| `admin.html` | Admin Only | Private launcher redirecting to `index.html?admin=1` |
| `qr_generator.html` | Admin Only | Printable Outlet QR cards (opened from Admin Settings with secret tokens in URL `#` hash) |
| `id_cards.html` | Admin Only | Printable vertical portrait Staff ID Card Studio (`54 × 85.6 mm`) |
| `Code.gs` | Google Apps Script | Hardened backend enforcing all authentication & anti-spoof rules |

**Latest `GN Admin` Android APK:** https://github.com/skol04061996/G.N-Hospitality/releases/latest/download/GN-Attendance.apk

---

## Security Architecture

No secrets, default PINs, recovery codes, salaries, bank details, or live outlet QR tokens are stored in this repository.

1. **Server-Hashed Admin Auth (`Code.gs`):**
   - Admin PIN, Recovery Code, and 12-hour session token are stored **only** as salted SHA-256 hashes in Apps Script `ScriptProperties`.
   - Fresh deployments require one-time `adminSetup` (no hardcoded default PIN).
   - Brute-force lockouts: Admin PIN (**5 tries → 5 min**), Recovery Code (**5 tries → 15 min**), Staff PIN (**3 tries → 60s**).
   - All Admin read/write actions (`adminGetState`, `upsertAttendance`, `deleteAttendance`, `syncAllStaff`, `saveConfig`, `getAuditLog`, `resetTestAttendance`, `randomizeStaffPins`, `rotateQrToken`, `adminChangePin`, `adminRegenerateRecovery`) reject unauthenticated requests.
2. **Secret-Free Public Reads:**
   - Unauthenticated `doGet()` returns only active staff names/roles/IDs (no `PIN`, `Salary`, `Bank`, or `DeviceID`) and today/yesterday attendance rows.
   - Outlet `qrToken` values live only in Google Sheet `Config` and are never exposed by `doGet()` or committed to GitHub.
3. **Employee Anti-Spoof & Anti-Buddy-Punching (`kioskPunch`):**
   - Uses Google IST server time (`Asia/Kolkata`) — changing phone date/time has no effect.
   - Blocks Check-In/Out on marked `OFF`/`Absent` and scheduled weekly `Off` days (overnight close from yesterday allowed; non-fixed-shift staff exempt).
   - Per-outlet rotating **QR Code** token verification, optional **GPS Geofencing**, and **Device Code** binding.
   - **Check-Out lock:** same phone as Check-In required, 1 phone = 1 employee per shift day, reverse device ownership check, no Check-Out without Check-In, and no overwriting an existing Check-Out from Kiosk.
   - Every punch, blocked attempt, and Admin action is recorded in an immutable `AuditLog` sheet with a `#RefID`.
4. **Input & Sheet Safety:**
   - Formula-injection sanitization (`= + - @`) on untrusted audit/device fields, Device ID format validation, and GPS coordinate bounds checks.
   - `noindex,nofollow` meta tags across HTML pages.

---

## Printing Outlet QR Cards

Do **not** use static tokenless QR images. After deploying `Code.gs`:

1. Open **GN Admin** APK or `admin.html` and log in.
2. Go to **Settings → Attendance Security & Anti-Spoof → 2. Outlet QR Code Punching**.
3. Enable **Require scanning outlet QR code to punch**, click **Save Security Rules**, then tap **Open Printable QR Cards** (or download PNGs for **Cloud 9** and **Navras**).
4. If a QR card photo is ever shared outside the outlet, tap **Rotate** to invalidate the old card immediately.

---

## Google Apps Script Deployment (`Code.gs`)

1. Open your Google Sheet → **Extensions → Apps Script**.
2. Paste `Code.gs` and save.
3. Deploy as **Web app** (**Execute as:** Me, **Who has access:** Anyone).
4. When updating `Code.gs`, use **Deploy → Manage deployments → Edit → New version → Deploy** to keep the same URL.
