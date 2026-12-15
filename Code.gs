/**
 * GN Hospitality — Google Apps Script Backend (Conflict-Safe, Concurrent-Safe & Drive Photo Sync)
 * Deploy as Web App: Execute as "Me", Who has access "Anyone".
 */

const STAFF_HEADERS = ["StaffID", "Name", "Role", "Salary", "PIN", "Active"];
const ATT_HEADERS = [
  "RecordID", "Date", "StaffID", "StaffName", "Role",
  "Outlet", "Status", "CheckIn", "CheckOut", "WorkMinutes",
  "OvertimeHours", "UpdatedAt", "CheckInPhotoUrl", "CheckOutPhotoUrl"
];
const PHOTO_FOLDER_NAME = "GN Hospitality Attendance Photos";

function getOrCreateSheet_(ss, name, headers) {
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(headers);
  } else if (sh.getLastRow() === 0) {
    sh.appendRow(headers);
  } else if (name === "Attendance" && sh.getLastColumn() < headers.length) {
    // Safely append new photo URL headers to existing 12-column sheets
    const existingHeaders = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
    headers.forEach((h, idx) => {
      if (!existingHeaders.includes(h)) {
        sh.getRange(1, sh.getLastColumn() + 1).setValue(h);
      }
    });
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

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const staffSh = getOrCreateSheet_(ss, "Staff", STAFF_HEADERS);
  const attSh = getOrCreateSheet_(ss, "Attendance", ATT_HEADERS);
  return jsonOut_({
    ok: true,
    staff: sheetToObjects_(staffSh),
    attendance: sheetToObjects_(attSh)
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

    if (payload.action === "uploadPhoto") {
      const sh = getOrCreateSheet_(ss, "Attendance", ATT_HEADERS);
      const photoUrl = saveAttendancePhotoToDrive_(
        sh,
        String(payload.recordId || ""),
        String(payload.kind || "in"),
        String(payload.dataUrl || "")
      );
      return jsonOut_({ ok: true, photoUrl: photoUrl });
    }

    return jsonOut_({ ok: false, error: "Unknown action" });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function getHeaderIndexMap_(sh) {
  const headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  const map = {};
  headers.forEach((h, i) => { map[h] = i; });
  return { headers: headers, map: map };
}

function upsertAttendanceRows_(sh, records) {
  if (!records.length) return;
  const hInfo = getHeaderIndexMap_(sh);
  const colCount = hInfo.headers.length;
  const updatedIdx = hInfo.map["UpdatedAt"] !== undefined ? hInfo.map["UpdatedAt"] : 11;
  const lastRow = sh.getLastRow();
  const existingMap = {};

  if (lastRow > 1) {
    const data = sh.getRange(2, 1, lastRow - 1, colCount).getValues();
    for (let i = 0; i < data.length; i++) {
      const id = String(data[i][0] || "");
      if (id) {
        existingMap[id] = {
          rowNum: i + 2,
          rowValues: data[i],
          updatedAtMs: Date.parse(data[i][updatedIdx] || "") || 0
        };
      }
    }
  }

  const toAppend = [];
  records.forEach(r => {
    if (!r || !r.RecordID) return;
    const match = existingMap[String(r.RecordID)];
    const rowValues = match ? match.rowValues.slice() : new Array(colCount).fill("");
    const setField = (name, val) => {
      if (hInfo.map[name] !== undefined) rowValues[hInfo.map[name]] = val;
    };

    setField("RecordID", String(r.RecordID));
    setField("Date", String(r.Date || ""));
    setField("StaffID", String(r.StaffID || ""));
    setField("StaffName", String(r.StaffName || ""));
    setField("Role", String(r.Role || ""));
    setField("Outlet", String(r.Outlet || ""));
    setField("Status", String(r.Status || ""));
    setField("CheckIn", String(r.CheckIn || ""));
    setField("CheckOut", String(r.CheckOut || ""));
    setField("WorkMinutes", Number(r.WorkMinutes) || 0);
    setField("OvertimeHours", Number(r.OvertimeHours) || 0);
    setField("UpdatedAt", String(r.UpdatedAt || new Date().toISOString()));
    if (r.CheckInPhotoUrl) setField("CheckInPhotoUrl", String(r.CheckInPhotoUrl));
    if (r.CheckOutPhotoUrl) setField("CheckOutPhotoUrl", String(r.CheckOutPhotoUrl));

    const incomingMs = Date.parse(rowValues[updatedIdx]) || 0;
    if (match) {
      if (incomingMs === 0 || incomingMs >= match.updatedAtMs) {
        sh.getRange(match.rowNum, 1, 1, colCount).setValues([rowValues]);
      }
    } else {
      toAppend.push(rowValues);
    }
  });

  if (toAppend.length > 0) {
    sh.getRange(sh.getLastRow() + 1, 1, toAppend.length, colCount).setValues(toAppend);
  }
}

function getOrCreatePhotoFolder_() {
  const folders = DriveApp.getFoldersByName(PHOTO_FOLDER_NAME);
  if (folders.hasNext()) return folders.next();
  return DriveApp.createFolder(PHOTO_FOLDER_NAME);
}

function saveAttendancePhotoToDrive_(sh, recordId, kind, dataUrl) {
  if (!recordId || !dataUrl) return "";
  const base64 = dataUrl.indexOf(",") >= 0 ? dataUrl.split(",")[1] : dataUrl;
  const bytes = Utilities.base64Decode(base64);
  const safeKind = kind === "out" ? "OUT" : "IN";
  const blob = Utilities.newBlob(bytes, "image/jpeg", recordId + "_" + safeKind + ".jpg");
  const folder = getOrCreatePhotoFolder_();
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  const thumbUrl = "https://drive.google.com/thumbnail?id=" + file.getId() + "&sz=w400";

  const hInfo = getHeaderIndexMap_(sh);
  const targetColName = safeKind === "OUT" ? "CheckOutPhotoUrl" : "CheckInPhotoUrl";
  const targetColIdx = hInfo.map[targetColName];
  if (targetColIdx !== undefined && sh.getLastRow() > 1) {
    const ids = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
    for (let i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === recordId) {
        sh.getRange(i + 2, targetColIdx + 1).setValue(thumbUrl);
        break;
      }
    }
  }
  return thumbUrl;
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
    s.active !== false
  ]);
  sh.getRange(2, 1, rows.length, STAFF_HEADERS.length).setValues(rows);
}
