/**
 * GN Hospitality — Google Apps Script Backend (Conflict-Safe & Concurrent-Safe)
 * Deploy as Web App: Execute as "Me", Who has access "Anyone".
 */

const STAFF_HEADERS = [
  "StaffID", "Name", "Role", "Salary", "PIN", "Active",
  "BankHolder", "BankName", "AccountNo", "IFSC", "Branch", "UPI", "WeekOff"
];
const ATT_HEADERS = [
  "RecordID", "Date", "StaffID", "StaffName", "Role",
  "Outlet", "Status", "CheckIn", "CheckOut", "WorkMinutes",
  "OvertimeHours", "UpdatedAt", "DeviceID", "ServerTimestamp",
  "ClockSkewMins", "AuditFlag", "GeoNote"
];
const CONFIG_HEADERS = ["Key", "Value", "UpdatedAt"];

function getOrCreateSheet_(ss, name, headers) {
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(headers);
  } else if (sh.getLastRow() === 0) {
    sh.appendRow(headers);
  }
  return sh;
}

function sheetToObjects_(sh) {
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values[0].map(String);
  const rows = [];
  for (let i = 1; i < values.length; i++) {
    const obj = {};
    for (let c = 0; c < headers.length; c++) {
      obj[headers[c]] = values[i][c];
    }
    rows.push(obj);
  }
  return rows;
}

function configSheetToMap_(sh) {
  const rows = sheetToObjects_(sh);
  const map = {};
  rows.forEach(r => {
    const k = String(r.Key || "");
    if (k) {
      map[k] = {
        value: String(r.Value || ""),
        updatedAt: String(r.UpdatedAt || "")
      };
    }
  });
  return map;
}

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const staffSh = getOrCreateSheet_(ss, "Staff", STAFF_HEADERS);
  const attSh = getOrCreateSheet_(ss, "Attendance", ATT_HEADERS);
  const cfgSh = getOrCreateSheet_(ss, "Config", CONFIG_HEADERS);
  return jsonOut_({
    ok: true,
    staff: sheetToObjects_(staffSh),
    attendance: sheetToObjects_(attSh),
    config: configSheetToMap_(cfgSh)
  });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const payload = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    if (payload.action === "upsertAttendance") {
      const sh = getOrCreateSheet_(ss, "Attendance", ATT_HEADERS);
      const records = Array.isArray(payload.records) ? payload.records : [];
      upsertAttendanceRows_(sh, records);
      return jsonOut_({ ok: true, count: records.length });
    }

    if (payload.action === "deleteAttendance") {
      const sh = getOrCreateSheet_(ss, "Attendance", ATT_HEADERS);
      const deleted = deleteAttendanceRow_(sh, String(payload.recordId || ""));
      return jsonOut_({ ok: true, deleted: deleted });
    }

    if (payload.action === "syncAllStaff") {
      const sh = getOrCreateSheet_(ss, "Staff", STAFF_HEADERS);
      const staff = Array.isArray(payload.staff) ? payload.staff : [];
      replaceStaffRows_(sh, staff);
      return jsonOut_({ ok: true, count: staff.length });
    }

    if (payload.action === "saveConfig") {
      const sh = getOrCreateSheet_(ss, "Config", CONFIG_HEADERS);
      saveConfigValue_(sh, String(payload.key || ""), String(payload.value || ""), String(payload.updatedAt || new Date().toISOString()));
      return jsonOut_({ ok: true });
    }

    return jsonOut_({ ok: false, error: "Unknown action" });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function saveConfigValue_(sh, key, value, updatedAt) {
  if (!key) return;
  const lastRow = sh.getLastRow();
  const incomingMs = Date.parse(updatedAt) || 0;
  if (lastRow > 1) {
    const data = sh.getRange(2, 1, lastRow - 1, CONFIG_HEADERS.length).getValues();
    for (let i = 0; i < data.length; i++) {
      if (String(data[i][0]) === key) {
        const curMs = Date.parse(data[i][2] || "") || 0;
        if (incomingMs === 0 || incomingMs >= curMs) {
          sh.getRange(i + 2, 1, 1, CONFIG_HEADERS.length).setValues([[key, value, updatedAt]]);
        }
        return;
      }
    }
  }
  sh.appendRow([key, value, updatedAt]);
}

function upsertAttendanceRows_(sh, records) {
  if (!records.length) return;
  sh.getRange(1, 1, 1, ATT_HEADERS.length).setValues([ATT_HEADERS]);
  const lastRow = sh.getLastRow();
  const existingMap = {};
  if (lastRow > 1) {
    const data = sh.getRange(2, 1, lastRow - 1, ATT_HEADERS.length).getValues();
    for (let i = 0; i < data.length; i++) {
      const id = String(data[i][0] || "");
      if (id) {
        existingMap[id] = {
          rowNum: i + 2,
          updatedAtMs: Date.parse(data[i][11] || "") || 0
        };
      }
    }
  }

  const serverIso = new Date().toISOString();
  const serverMs = Date.parse(serverIso) || 0;
  const toAppend = [];
  records.forEach(r => {
    if (!r || !r.RecordID) return;
    const clientIso = String(r.ClientTimeISO || r.UpdatedAt || serverIso);
    const clientMs = Date.parse(clientIso) || serverMs;
    const skewMins = Math.round((serverMs - clientMs) / 60000);
    const autoFlag = Math.abs(skewMins) > 5 ? "CLOCK_MISMATCH" : "";
    const existingFlag = String(r.AuditFlag || "");
    const auditFlag = autoFlag
      ? (existingFlag && existingFlag.indexOf(autoFlag) === -1 ? existingFlag + "," + autoFlag : autoFlag)
      : existingFlag;
    const rowValues = [
      String(r.RecordID),
      String(r.Date || ""),
      String(r.StaffID || ""),
      String(r.StaffName || ""),
      String(r.Role || ""),
      String(r.Outlet || ""),
      String(r.Status || ""),
      String(r.CheckIn || ""),
      String(r.CheckOut || ""),
      Number(r.WorkMinutes) || 0,
      Number(r.OvertimeHours) || 0,
      String(r.UpdatedAt || serverIso),
      String(r.DeviceID || ""),
      serverIso,
      skewMins,
      auditFlag,
      String(r.GeoNote || "")
    ];
    const incomingMs = Date.parse(rowValues[11]) || 0;
    const match = existingMap[String(r.RecordID)];
    if (match) {
      if (incomingMs === 0 || incomingMs >= match.updatedAtMs) {
        sh.getRange(match.rowNum, 1, 1, ATT_HEADERS.length).setValues([rowValues]);
      }
    } else {
      toAppend.push(rowValues);
    }
  });

  if (toAppend.length > 0) {
    sh.getRange(sh.getLastRow() + 1, 1, toAppend.length, ATT_HEADERS.length).setValues(toAppend);
  }
}

function deleteAttendanceRow_(sh, recordId) {
  if (!recordId || sh.getLastRow() < 2) return false;
  const ids = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
  for (let i = ids.length - 1; i >= 0; i--) {
    if (String(ids[i][0]) === recordId) {
      sh.deleteRow(i + 2);
      return true;
    }
  }
  return false;
}

function replaceStaffRows_(sh, staff) {
  sh.getRange(1, 1, 1, STAFF_HEADERS.length).setValues([STAFF_HEADERS]);
  if (sh.getLastRow() > 1) {
    sh.getRange(2, 1, sh.getLastRow() - 1, STAFF_HEADERS.length).clearContent();
  }
  if (!staff.length) return;
  const rows = staff.map(s => [
    String(s.id || ""),
    String(s.name || ""),
    String(s.role || ""),
    s.salary !== undefined && s.salary !== null ? String(s.salary) : "",
    String(s.pin || ""),
    s.active !== false,
    String(s.bankHolder || (s.bank && s.bank.holderName) || ""),
    String(s.bankName || (s.bank && s.bank.bankName) || ""),
    String(s.accountNo || (s.bank && s.bank.accountNo) || ""),
    String(s.ifsc || (s.bank && s.bank.ifsc) || ""),
    String(s.branch || (s.bank && s.bank.branch) || ""),
    String(s.upiId || (s.bank && s.bank.upiId) || ""),
    String(s.weekOff || "")
  ]);
  sh.getRange(2, 9, rows.length, 1).setNumberFormat("@");
  sh.getRange(2, 1, rows.length, STAFF_HEADERS.length).setValues(rows);
}
