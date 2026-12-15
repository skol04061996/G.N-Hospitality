# G.N-Hospitality

Staff Attendance Kiosk & Quick Roster for **Cloud 9** and **Navras** outlets.

## Files
- `index.html` — Staff Kiosk, Quick Roster, Attendance Logs, Staff Directory, Monthly Payroll & CSV Export (with Est. Pay), Offline Sync Queue, and Full JSON Backup/Restore.
- `id_cards.html` — Vertical portrait (54 × 85.6 mm) Staff ID Card Studio with photo upload, outlet badge, emergency contact, print sheets, and 300-DPI PNG export.
- `qr_generator.html` — Printable outlet-specific QR code cards (`?outlet=Cloud%209` and `?outlet=Navras`).
- `Code.gs` — Google Apps Script backend template (`LockService` concurrency protection + `UpdatedAt` conflict checks).

## Updating Google Apps Script (Recommended)
1. Open your Google Sheet → **Extensions → Apps Script**.
2. Replace the script with the contents of `Code.gs` and save.
3. Click **Deploy → Manage deployments → Edit → New version → Deploy** (Execute as: **Me**, Who has access: **Anyone**).
