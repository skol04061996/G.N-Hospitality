# GN Hospitality — Staff Attendance, Payroll & ID Card System

Web-based attendance kiosk, quick roster, payroll calculator, outlet QR generator, and printable staff ID card studio for **Cloud 9** and **Navras** outlets. Designed to work offline-first in any browser and sync safely with Google Sheets.

---

## Live Pages & Repository Files

| File | Purpose | Live Link |
| :--- | :--- | :--- |
| `index.html` | Staff Check-In/Out Kiosk & Admin Control Center | https://skol04061996.github.io/G.N-Hospitality/ |
| `id_cards.html` | Vertical Portrait Staff ID Card Studio (`54 × 85.6 mm`) | https://skol04061996.github.io/G.N-Hospitality/id_cards.html |
| `qr_generator.html` | Printable QR Code Card Generator for Cloud 9 & Navras | https://skol04061996.github.io/G.N-Hospitality/qr_generator.html |
| `qr_cloud9.png` | Ready-to-print QR card image for **Cloud 9** | https://skol04061996.github.io/G.N-Hospitality/qr_cloud9.png |
| `qr_navras.png` | Ready-to-print QR card image for **Navras** | https://skol04061996.github.io/G.N-Hospitality/qr_navras.png |
| `Code.gs` | Google Apps Script backend (`doGet` / `doPost`) | — |

---

## How Each Feature Works

### 1. Staff Kiosk (`index.html`)
- **Outlet Selection:** Tap **Cloud 9** or **Navras**, or scan the outlet's QR card (`?outlet=Cloud+9` / `?outlet=Navras`) to auto-select it.
- **PIN Check-In / Check-Out:** Select your name, enter your 4-digit PIN (on-screen keypad or keyboard), and tap **CHECK IN** or **CHECK OUT**.
- **Optional Selfie & Ref Photo:** Tap **Start Camera** → **Capture Selfie** (or punch directly while camera is live; the camera stops automatically after capture). Admins/staff can also save a **Ref Photo** per staff member.
- **Built-In Punch Protections:**
  - Punches after `10:15` are automatically marked **Late**.
  - Prevents accidental double Check-In overwrites.
  - Asks for inline confirmation before Check-Out without a Check-In or updating an existing Check-Out.
  - Automatically closes an open shift from the previous day if a staff member works past midnight.
  - Calculates **Work Minutes** and **Overtime Hours** beyond a 9-hour (`540`-minute) shift.

### 2. Admin Control Center (`index.html` → Admin Portal)
- **Default Admin PIN:** `1234` (change it immediately under **Sync, Backup & PIN**). The portal stays locked on page reload.
- **Quick Roster:** Mark daily statuses (`P` Present, `L` Late, `HD` Half-Day, `A` Absent, `WO` Weekly Off), switch outlets, set overtime hours, or use **Mark Unmarked Present**.
- **Attendance Logs:** Filter by date, outlet, or staff; view punch photos; **Edit** Check-In/Out/Status/OT; or **Delete** with two-step confirmation.
- **Staff Directory:** Edit names, designations, monthly salaries, unique 4-digit PINs, and Active/Inactive status; add new staff (`+ Add Staff`); or jump directly to **Staff ID Cards**.
- **Monthly Payroll & CSV Export:**
  - Choose salary divisor (**30 Days / Month** or **Actual Days in Month**) and whether **Weekly Off (WO)** counts as a paid day.
  - Calculates **Paid Days**, **OT Hours**, and **Est. Pay (₹)** per staff member plus monthly totals.
  - **Download CSV (with Est. Pay)** exports an Excel-ready UTF-8 CSV including `Est. Pay (INR)` and a `TOTAL` row.

### 3. Data Safety & Offline Sync (`index.html`)
- **Zero-Data-Loss Local Storage:** Attendance and staff data are stored in `localStorage` (`gn_hosp_attendance_v8` + mirror backup), while photos are compressed and stored in **IndexedDB** (`gn_hosp_db_v1`) so browser storage does not overflow.
- **Offline Sync Queue:** Any punch, edit, or deletion made while offline is saved locally in a pending queue and automatically retried when internet returns (or when tapping **Sync Sheet**).
- **Conflict-Safe Merging:** Pulling from Google Sheets compares `UpdatedAt` timestamps, protects unsynced local edits, and prevents deleted records from reappearing.
- **Full JSON Backup & Restore:** Under **Admin → Sync, Backup & PIN**, export a complete `.json` backup (staff, attendance, settings, and photos) and restore via **Merge** or **Replace**.

### 4. Staff ID Card Studio (`id_cards.html`)
- Generates vertical portrait lanyard cards (`54 × 85.6 mm` CR80 size) with:
  - Staff photo (synced from IndexedDB `Ref Photo` or uploaded directly in the page)
  - Staff Name, Designation, Staff ID (`GNH-01`+), and Outlet badge (`Cloud 9`, `Navras`, or `Cloud 9 & Navras`)
  - Optional **Card Back** with **Emergency / Manager Contact**, return instructions, and Authorized Signatory line
- Supports **Print Selected Cards** (A4 layout with cut guides) and **300-DPI PNG export** (`648 × 1027 px`, Front & Back).

### 5. Outlet QR Codes (`qr_generator.html`)
- Generates printable QR cards for **Cloud 9** and **Navras** counters so scanning pre-selects the right outlet on the kiosk.
- Ready-to-print images are also included as `qr_cloud9.png` and `qr_navras.png`.

---

## Google Sheets Setup (`Code.gs`)

1. Open your Google Sheet → **Extensions → Apps Script**.
2. Paste the contents of `Code.gs` and save.
3. Click **Deploy → New deployment** (or **Manage deployments → Edit → New version**):
   - **Type:** Web app
   - **Execute as:** Me
   - **Who has access:** Anyone
4. Copy the Web App `/exec` URL. If you deploy a new URL later, update it under **Admin Portal → Sync, Backup & PIN → Apps Script Web App URL** and click **Save URL**.
