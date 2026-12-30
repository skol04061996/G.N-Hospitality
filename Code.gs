/**
 * GN Hospitality — Hardened Google Apps Script Backend (Server-Enforced Security)
 * Deploy as Web App: Execute as "Me", Who has access "Anyone".
 *
 * Security guarantees:
 * - Admin PIN, Recovery Code, and session token are stored ONLY as salted SHA-256
 *   hashes in ScriptProperties (never returned by doGet() or stored in plain text).
 * - Unauthenticated doGet() returns only public active staff (no PIN/Salary/Bank)
 *   and recent (today + yesterday) attendance for live Kiosk display.
 * - All Admin writes (adminGetState, upsertAttendance, deleteAttendance,
 *   syncAllStaff, saveConfig, getAuditLog, resetTestAttendance, randomizeStaffPins)
 *   require a valid server-issued adminToken.
 * - Employee punches MUST go through action: "kioskPunch", which uses Google server
 *   time (Asia/Kolkata), verifies Staff PIN (with 3-try/60s lockout), Device Lock,
 *   Outlet QR Token, GPS Geofence, and HARD-BLOCKS OFF/Absent & WeekOff punches.
 * - Every punch, blocked attempt, and Admin action is appended to an immutable
 *   AuditLog sheet with a unique #RefID.
 */

const TZ = "Asia/Kolkata";
const WEEK_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const ROSTER_EXCLUDED_NAMES = [
  "sukhendu naskar",
  "sandip mukherjee",
  "ashim sarkar"
];
const MANAGEMENT_NAMES = [
  "sandip mukherjee"
];

const STAFF_HEADERS = [
  "StaffID", "Name", "Role", "Salary", "PIN", "Active",
  "BankHolder", "BankName", "AccountNo", "IFSC", "Branch", "UPI", "WeekOff", "DeviceID", "KioskOnly", "Shift", "LeaveAllowance"
];
const ATT_HEADERS = [
  "RecordID", "Date", "StaffID", "StaffName", "Role",
  "Outlet", "Status", "CheckIn", "CheckOut", "WorkMinutes",
  "OvertimeHours", "UpdatedAt", "DeviceID", "ServerTimestamp",
  "ClockSkewMins", "AuditFlag", "GeoNote", "Shift",
  "BreakOut", "BreakIn", "BreakMinutes"
];
const CONFIG_HEADERS = ["Key", "Value", "UpdatedAt"];
const AUDIT_HEADERS = [
  "RefID", "ServerTimestamp", "ServerDate", "ServerTime",
  "Action", "StaffID", "StaffName", "Outlet",
  "Result", "Details", "DeviceID", "GeoNote"
];

const PROP_SALT = "GN_ADMIN_SALT";
const PROP_ADMIN_PIN_HASH = "GN_ADMIN_PIN_HASH";
const PROP_RECOVERY_HASH = "GN_RECOVERY_HASH";
const PROP_RECOVERY_PENDING = "GN_RECOVERY_PENDING";
const PROP_TOKEN_HASH = "GN_ADMIN_TOKEN_HASH";
const PROP_TOKEN_EXP = "GN_ADMIN_TOKEN_EXP";
const PROP_ADMIN_FAILS = "GN_ADMIN_FAILS";
const PROP_ADMIN_LOCK_UNTIL = "GN_ADMIN_LOCK_UNTIL";
const PROP_RECOVERY_FAILS = "GN_RECOVERY_FAILS";
const PROP_RECOVERY_LOCK_UNTIL = "GN_RECOVERY_LOCK_UNTIL";
const PROP_KIOSK_TOK_PREFIX = "GN_KIOSK_TOK_";
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const ADMIN_MAX_FAILS = 5;
const ADMIN_LOCK_MS = 5 * 60 * 1000; // 5 minutes
const RECOVERY_MAX_FAILS = 5;
const RECOVERY_LOCK_MS = 15 * 60 * 1000; // 15 minutes
const STAFF_MAX_FAILS = 3;
const STAFF_LOCK_MS = 60 * 1000; // 60 seconds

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

function serverClock_() {
  const now = new Date();
  const dateStr = Utilities.formatDate(now, TZ, "yyyy-MM-dd");
  const timeStr = Utilities.formatDate(now, TZ, "HH:mm");
  const dayNum = Number(Utilities.formatDate(now, TZ, "u")); // 1=Mon .. 7=Sun
  const weekday = WEEK_DAYS[dayNum % 7];
  const yDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const yesterdayStr = Utilities.formatDate(yDate, TZ, "yyyy-MM-dd");
  return {
    now,
    iso: now.toISOString(),
    dateStr,
    yesterdayStr,
    timeStr,
    weekday
  };
}

function isExcludedFromRoster_(name) {
  const norm = String(name || "").trim().toLowerCase();
  return ROSTER_EXCLUDED_NAMES.indexOf(norm) !== -1;
}

function isManagementStaff_(staffRow) {
  if (!staffRow) return false;
  const normName = String(staffRow.Name || staffRow.name || "").trim().toLowerCase();
  const role = String(staffRow.Role || staffRow.role || "");
  return MANAGEMENT_NAMES.indexOf(normName) !== -1 || /management/i.test(role);
}

function isKioskOnlyStaff_(staffRow) {
  if (!staffRow) return false;
  return staffRow.KioskOnly === true || staffRow.kioskOnly === true || String(staffRow.KioskOnly || staffRow.kioskOnly || "").toLowerCase() === "true";
}

function isOffStatus_(status) {
  const s = String(status || "").trim().toUpperCase();
  return s === "OFF" || s === "WO";
}

function normalizeDateCell_(val) {
  if (!val) return "";
  if (Object.prototype.toString.call(val) === "[object Date]" && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, TZ, "yyyy-MM-dd");
  }
  const s = String(val).trim();
  const m = s.match(/^(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : s;
}

function normalizeTimeCell_(val) {
  if (!val) return "";
  if (Object.prototype.toString.call(val) === "[object Date]" && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, TZ, "HH:mm");
  }
  const s = String(val).trim();
  const m = s.match(/(\d{1,2}):(\d{2})/);
  if (!m) return s;
  return String(Number(m[1])).padStart(2, "0") + ":" + m[2];
}

function timeToMinutes_(hhmm) {
  const m = String(hhmm || "").match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

function computeBreakMinutes_(breakOut, breakIn) {
  const boMin = timeToMinutes_(breakOut);
  const biMin = timeToMinutes_(breakIn);
  if (boMin === null || biMin === null) return 0;
  let diff = biMin - boMin;
  if (diff < 0) diff += 24 * 60;
  return Math.max(0, diff);
}

function computeWorkMetrics_(checkIn, checkOut, standardHours, breakMinutes) {
  const inMin = timeToMinutes_(checkIn);
  const outMin = timeToMinutes_(checkOut);
  if (inMin === null || outMin === null) return { workMinutes: 0, overtimeHours: 0 };
  let diff = outMin - inMin;
  if (diff < 0) diff += 24 * 60; // overnight shift
  const net = Math.max(0, diff - (Number(breakMinutes) || 0));
  const stdMins = (Number(standardHours) || 9) * 60;
  const otHours = net > stdMins ? Math.round(((net - stdMins) / 60) * 100) / 100 : 0;
  return { workMinutes: net, overtimeHours: otHours };
}

function calcDistanceMeters_(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = x => (x * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function sanitizeFormula_(val) {
  const s = String(val === null || val === undefined ? "" : val);
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

function randomCode_(len) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  let pool = "";
  while (out.length < len) {
    if (!pool) {
      pool = sha256Hex_(Utilities.getUuid() + ":" + Date.now() + ":" + Math.random());
    }
    const byteVal = parseInt(pool.slice(0, 2), 16);
    pool = pool.slice(2);
    out += chars.charAt(byteVal % chars.length);
  }
  return out;
}

function randomPin4_() {
  const pool = sha256Hex_(Utilities.getUuid() + ":" + Date.now() + ":" + randomCode_(8));
  const num = parseInt(pool.slice(0, 8), 16) % 9000;
  return String(1000 + num);
}

function cleanCoord_(val, min, max) {
  const s = String(val === null || val === undefined ? "" : val).trim();
  if (!s) return "";
  const n = Number(s);
  if (!isFinite(n) || n < min || n > max) return "";
  return String(n);
}

function sanitizeConfigCell_(val) {
  const s = String(val === null || val === undefined ? "" : val);
  if (/^[\{\[\"]/.test(s)) return s; // Preserve JSON payloads
  return sanitizeFormula_(s);
}

function generateRecoveryCode_() {
  return "GNH-" + randomCode_(4) + "-" + randomCode_(4);
}

function generateToken_() {
  return Utilities.getUuid().replace(/-/g, "") + randomCode_(16);
}

function generateRefId_(prefix) {
  return (prefix || "REF") + "-" + Utilities.formatDate(new Date(), TZ, "yyMMddHHmmss") + "-" + randomCode_(4);
}

function sha256Hex_(text) {
  const digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    String(text || ""),
    Utilities.Charset.UTF_8
  );
  return digest.map(b => ("0" + ((b + 256) % 256).toString(16)).slice(-2)).join("");
}

function safeEqual_(a, b) {
  const sa = String(a || "");
  const sb = String(b || "");
  if (sa.length !== sb.length || sa.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < sa.length; i++) {
    diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
  }
  return diff === 0;
}

function getSalt_() {
  const props = PropertiesService.getScriptProperties();
  let salt = props.getProperty(PROP_SALT);
  if (!salt) {
    salt = Utilities.getUuid() + randomCode_(12);
    props.setProperty(PROP_SALT, salt);
  }
  return salt;
}

function hashSecret_(val) {
  return sha256Hex_(getSalt_() + "::" + String(val || "").trim());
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

function appendAudit_(ss, entry) {
  try {
    const sh = getOrCreateSheet_(ss, "AuditLog", AUDIT_HEADERS);
    const clk = serverClock_();
    const refId = entry.refId || generateRefId_("AUD");
    sh.appendRow([
      refId,
      clk.iso,
      clk.dateStr,
      clk.timeStr,
      String(entry.action || ""),
      String(entry.staffId || ""),
      String(entry.staffName || ""),
      String(entry.outlet || ""),
      String(entry.result || ""),
      sanitizeFormula_(String(entry.details || "").slice(0, 300)),
      sanitizeFormula_(String(entry.deviceId || "").slice(0, 40)),
      sanitizeFormula_(String(entry.geoNote || "").slice(0, 40))
    ]);
    return refId;
  } catch (_) {
    return "";
  }
}

function getRecentAudit_(ss, limit) {
  const sh = getOrCreateSheet_(ss, "AuditLog", AUDIT_HEADERS);
  const rows = sheetToObjects_(sh);
  const max = Math.min(Math.max(Number(limit) || 150, 1), 500);
  return rows.slice(-max).reverse();
}

/**
 * One-time safe migration: if an older Config sheet has a plain-text adminPin,
 * hash it into ScriptProperties and immediately scrub it from the sheet.
 */
function ensureAdminMigrated_(ss) {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty(PROP_ADMIN_PIN_HASH)) return false;

  const cfgSh = getOrCreateSheet_(ss, "Config", CONFIG_HEADERS);
  const lastRow = cfgSh.getLastRow();
  if (lastRow > 1) {
    const data = cfgSh.getRange(2, 1, lastRow - 1, CONFIG_HEADERS.length).getValues();
    for (let i = 0; i < data.length; i++) {
      if (String(data[i][0]) === "adminPin") {
        const raw = String(data[i][1] || "").trim();
        if (/^\d{4,}$/.test(raw)) {
          props.setProperty(PROP_ADMIN_PIN_HASH, hashSecret_(raw));
          props.setProperty(PROP_RECOVERY_PENDING, "true");
          cfgSh.getRange(i + 2, 1, 1, CONFIG_HEADERS.length).setValues([
            ["adminPin", "[SECURED_IN_SCRIPT_PROPS]", new Date().toISOString()]
          ]);
          appendAudit_(ss, {
            action: "SECURITY_MIGRATION",
            result: "OK",
            details: "Migrated plain-text adminPin from Config sheet to hashed ScriptProperties."
          });
          return false;
        }
      }
    }
  }
  return true; // adminSetupRequired
}

function isAdminSetupRequired_(ss) {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty(PROP_ADMIN_PIN_HASH)) return false;
  return ensureAdminMigrated_(ss);
}

function verifyAdminToken_(token) {
  const t = String(token || "").trim();
  if (!t) return false;
  const props = PropertiesService.getScriptProperties();
  const storedHash = props.getProperty(PROP_TOKEN_HASH);
  const exp = Number(props.getProperty(PROP_TOKEN_EXP) || "0");
  if (!storedHash || Date.now() > exp) return false;
  return safeEqual_(hashSecret_(t), storedHash);
}

function issueAdminToken_() {
  const props = PropertiesService.getScriptProperties();
  const token = generateToken_();
  props.setProperty(PROP_TOKEN_HASH, hashSecret_(token));
  props.setProperty(PROP_TOKEN_EXP, String(Date.now() + TOKEN_TTL_MS));
  return token;
}

function issueSharedKioskToken_(props, deviceId) {
  const dev = String(deviceId || "").trim().toUpperCase();
  const token = generateToken_();
  props.setProperty(PROP_KIOSK_TOK_PREFIX + dev, hashSecret_(token));
  return token;
}

function verifySharedKioskToken_(props, deviceId, token) {
  const dev = String(deviceId || "").trim().toUpperCase();
  const tok = String(token || "").trim();
  if (!dev || !tok) return false;
  const storedHash = props.getProperty(PROP_KIOSK_TOK_PREFIX + dev);
  if (!storedHash) return false;
  return safeEqual_(hashSecret_(tok), storedHash);
}

function ensureQrTokens_(sec) {
  let changed = false;
  ["Cloud 9", "Navras"].forEach(name => {
    if (!sec.outlets[name]) sec.outlets[name] = { lat: "", lng: "", qrToken: "" };
    if (!sec.outlets[name].qrToken) {
      sec.outlets[name].qrToken = randomCode_(10);
      changed = true;
    }
    if ("liveQrSecret" in sec.outlets[name]) {
      delete sec.outlets[name].liveQrSecret;
      changed = true;
    }
  });
  return changed;
}

function mergeAuditFlags_(existing, additions) {
  const set = {};
  String(existing || "").split(",").concat(additions || []).forEach(f => {
    const clean = String(f || "").trim().toUpperCase();
    if (clean) set[clean] = true;
  });
  return Object.keys(set).join(",");
}

function getSecurityConfig_(ss) {
  const cfgSh = getOrCreateSheet_(ss, "Config", CONFIG_HEADERS);
  const map = configSheetToMap_(cfgSh);
  let raw = {};
  if (map.securityConfig && map.securityConfig.value) {
    try {
      raw = JSON.parse(map.securityConfig.value) || {};
    } catch (_) {
      raw = {};
    }
  }
  const outletsSrc = raw.outlets && typeof raw.outlets === "object" ? raw.outlets : {};
  const c9 = outletsSrc["Cloud 9"] || {};
  const nv = outletsSrc["Navras"] || {};
  const sec = {
    requireAuthorizedDevice: raw.requireAuthorizedDevice === true,
    authorizedDevices: Array.isArray(raw.authorizedDevices)
      ? raw.authorizedDevices.map(x => String(x || "").trim().toUpperCase()).filter(Boolean)
      : [],
    sharedKioskDevices: Array.isArray(raw.sharedKioskDevices)
      ? raw.sharedKioskDevices.map(x => String(x || "").trim().toUpperCase()).filter(Boolean)
      : [],
    requireQrScan: raw.requireQrScan === true,
    requireGeofence: raw.requireGeofence === true,
    geofenceRadiusM: Math.max(20, Math.min(2000, Number(raw.geofenceRadiusM) || 100)),
    outlets: {
      "Cloud 9": {
        lat: String(c9.lat || "").trim(),
        lng: String(c9.lng || "").trim(),
        qrToken: String(c9.qrToken || "").trim().toUpperCase()
      },
      "Navras": {
        lat: String(nv.lat || "").trim(),
        lng: String(nv.lng || "").trim(),
        qrToken: String(nv.qrToken || "").trim().toUpperCase()
      }
    },
    lateCutoff: String(raw.lateCutoff || "10:15").trim(),
    standardShiftHours: Number(raw.standardShiftHours) || 9,
    updatedAt: String(raw.updatedAt || (map.securityConfig && map.securityConfig.updatedAt) || "")
  };
  if (ensureQrTokens_(sec)) {
    sec.updatedAt = new Date().toISOString();
    saveConfigValue_(cfgSh, "securityConfig", JSON.stringify(sec), sec.updatedAt);
  }
  return sec;
}

function getPublicSecurity_(sec) {
  return {
    requireAuthorizedDevice: sec.requireAuthorizedDevice === true,
    requireQrScan: sec.requireQrScan === true,
    requireGeofence: sec.requireGeofence === true,
    geofenceRadiusM: sec.geofenceRadiusM
  };
}

function sanitizePublicStaff_(rows) {
  return rows
    .filter(r => r.Active !== false && String(r.Active).toLowerCase() !== "false")
    .map((r, idx) => {
      const name = String(r.Name || r.name || "");
      return {
        id: String(r.StaffID || r.id || ("GNH-" + String(idx + 1).padStart(2, "0"))),
        name: name,
        role: String(r.Role || r.role || ""),
        active: true,
        weekOff: isExcludedFromRoster_(name) ? "" : String(r.WeekOff || r.weekOff || "").trim()
      };
    });
}

function sanitizePublicAttendance_(rows, todayStr, yesterdayStr) {
  const out = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const d = normalizeDateCell_(r.Date);
    if (d !== todayStr && d !== yesterdayStr) continue;
    out.push({
      RecordID: String(r.RecordID || ""),
      Date: d,
      StaffID: String(r.StaffID || ""),
      StaffName: String(r.StaffName || ""),
      Role: String(r.Role || ""),
      Outlet: String(r.Outlet || ""),
      Status: String(r.Status || ""),
      CheckIn: normalizeTimeCell_(r.CheckIn),
      CheckOut: normalizeTimeCell_(r.CheckOut),
      WorkMinutes: Number(r.WorkMinutes) || 0,
      OvertimeHours: Number(r.OvertimeHours) || 0,
      UpdatedAt: String(r.UpdatedAt || ""),
      Shift: String(r.Shift || ""),
      BreakOut: normalizeTimeCell_(r.BreakOut),
      BreakIn: normalizeTimeCell_(r.BreakIn),
      BreakMinutes: Number(r.BreakMinutes) || 0
    });
  }
  return out;
}

function sanitizeConfigForAdmin_(map) {
  const out = {};
  Object.keys(map).forEach(k => {
    if (k === "adminPin" || k === "recoveryCode") return;
    out[k] = map[k];
  });
  return out;
}

function doGet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const clk = serverClock_();
  const setupRequired = isAdminSetupRequired_(ss);
  const staffSh = getOrCreateSheet_(ss, "Staff", STAFF_HEADERS);
  const attSh = getOrCreateSheet_(ss, "Attendance", ATT_HEADERS);
  const sec = getSecurityConfig_(ss);

  return jsonOut_({
    ok: true,
    secureBackend: true,
    serverDate: clk.dateStr,
    serverTime: clk.timeStr,
    serverWeekday: clk.weekday,
    adminSetupRequired: setupRequired,
    publicSecurity: getPublicSecurity_(sec),
    staff: sanitizePublicStaff_(sheetToObjects_(staffSh)),
    attendance: sanitizePublicAttendance_(sheetToObjects_(attSh), clk.dateStr, clk.yesterdayStr)
  });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const payload = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    const action = String(payload.action || "");
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const props = PropertiesService.getScriptProperties();
    const clk = serverClock_();
    const setupRequired = isAdminSetupRequired_(ss);

    // 1. One-time initial Admin PIN setup (ONLY allowed if no PIN exists anywhere yet)
    if (action === "adminSetup") {
      if (!setupRequired) {
        return jsonOut_({ ok: false, error: "Admin PIN is already configured. Please log in." });
      }
      const newPin = String(payload.pin || "").trim();
      if (!/^\d{4,}$/.test(newPin)) {
        return jsonOut_({ ok: false, error: "Admin PIN must be at least 4 numeric digits." });
      }
      const recCode = generateRecoveryCode_();
      props.setProperty(PROP_ADMIN_PIN_HASH, hashSecret_(newPin));
      props.setProperty(PROP_RECOVERY_HASH, hashSecret_(recCode));
      props.deleteProperty(PROP_RECOVERY_PENDING);
      props.deleteProperty(PROP_ADMIN_FAILS);
      props.deleteProperty(PROP_ADMIN_LOCK_UNTIL);
      const token = issueAdminToken_();
      appendAudit_(ss, {
        action: "ADMIN_SETUP",
        result: "OK",
        details: "Initial Admin PIN configured on server.",
        deviceId: payload.deviceId || ""
      });
      return jsonOut_({
        ok: true,
        adminToken: token,
        recoveryCode: recCode,
        serverDate: clk.dateStr,
        serverTime: clk.timeStr,
        serverWeekday: clk.weekday
      });
    }

    // 2. Server-verified Admin login (with 5-try / 5-min server lockout)
    if (action === "adminLogin") {
      if (setupRequired) {
        return jsonOut_({ ok: false, error: "Admin setup required.", adminSetupRequired: true });
      }
      const lockUntil = Number(props.getProperty(PROP_ADMIN_LOCK_UNTIL) || "0");
      if (Date.now() < lockUntil) {
        const secs = Math.ceil((lockUntil - Date.now()) / 1000);
        return jsonOut_({ ok: false, error: "Too many wrong attempts. Locked for " + secs + "s." });
      }
      const pin = String(payload.pin || "").trim();
      const storedHash = props.getProperty(PROP_ADMIN_PIN_HASH) || "";
      if (!pin || !safeEqual_(hashSecret_(pin), storedHash)) {
        const fails = Number(props.getProperty(PROP_ADMIN_FAILS) || "0") + 1;
        if (fails >= ADMIN_MAX_FAILS) {
          props.setProperty(PROP_ADMIN_LOCK_UNTIL, String(Date.now() + ADMIN_LOCK_MS));
          props.setProperty(PROP_ADMIN_FAILS, "0");
          appendAudit_(ss, {
            action: "ADMIN_LOGIN_LOCKED",
            result: "BLOCKED",
            details: "5 wrong Admin PIN attempts; locked for 5 minutes.",
            deviceId: payload.deviceId || ""
          });
          return jsonOut_({ ok: false, error: "Too many wrong Admin PIN attempts. Locked for 5 minutes." });
        }
        props.setProperty(PROP_ADMIN_FAILS, String(fails));
        appendAudit_(ss, {
          action: "ADMIN_LOGIN_FAIL",
          result: "BLOCKED",
          details: "Wrong Admin PIN (" + (ADMIN_MAX_FAILS - fails) + " attempts left).",
          deviceId: payload.deviceId || ""
        });
        return jsonOut_({ ok: false, error: "Incorrect Admin PIN (" + (ADMIN_MAX_FAILS - fails) + " attempts left)." });
      }
      props.deleteProperty(PROP_ADMIN_FAILS);
      props.deleteProperty(PROP_ADMIN_LOCK_UNTIL);
      const token = issueAdminToken_();
      appendAudit_(ss, {
        action: "ADMIN_LOGIN_OK",
        result: "OK",
        details: "Admin session started (12h).",
        deviceId: payload.deviceId || ""
      });
      return jsonOut_({
        ok: true,
        adminToken: token,
        recoveryPending: props.getProperty(PROP_RECOVERY_PENDING) === "true",
        serverDate: clk.dateStr,
        serverTime: clk.timeStr,
        serverWeekday: clk.weekday
      });
    }

    // 3. Reset Admin PIN with server-verified Recovery Code (with 5-try / 15-min lockout)
    if (action === "adminResetPinWithRecovery") {
      const recLockUntil = Number(props.getProperty(PROP_RECOVERY_LOCK_UNTIL) || "0");
      if (Date.now() < recLockUntil) {
        const secs = Math.ceil((recLockUntil - Date.now()) / 1000);
        return jsonOut_({ ok: false, error: "Too many wrong Recovery Code attempts. Locked for " + secs + "s." });
      }
      const recHash = props.getProperty(PROP_RECOVERY_HASH) || "";
      if (!recHash) {
        return jsonOut_({ ok: false, error: "No Recovery Code is set on server yet." });
      }
      const code = String(payload.recoveryCode || "").trim().toUpperCase();
      const newPin = String(payload.newPin || "").trim();
      if (!code || !safeEqual_(hashSecret_(code), recHash)) {
        const fails = Number(props.getProperty(PROP_RECOVERY_FAILS) || "0") + 1;
        if (fails >= RECOVERY_MAX_FAILS) {
          props.setProperty(PROP_RECOVERY_LOCK_UNTIL, String(Date.now() + RECOVERY_LOCK_MS));
          props.setProperty(PROP_RECOVERY_FAILS, "0");
          appendAudit_(ss, {
            action: "ADMIN_RECOVERY_LOCKED",
            result: "BLOCKED",
            details: "5 wrong Recovery Code attempts; locked for 15 minutes.",
            deviceId: payload.deviceId || ""
          });
          return jsonOut_({ ok: false, error: "Too many wrong Recovery Code attempts. Locked for 15 minutes." });
        }
        props.setProperty(PROP_RECOVERY_FAILS, String(fails));
        appendAudit_(ss, {
          action: "ADMIN_RECOVERY_FAIL",
          result: "BLOCKED",
          details: "Invalid Recovery Code submitted (" + (RECOVERY_MAX_FAILS - fails) + " left).",
          deviceId: payload.deviceId || ""
        });
        return jsonOut_({ ok: false, error: "Invalid Recovery Code (" + (RECOVERY_MAX_FAILS - fails) + " attempts left)." });
      }
      if (!/^\d{4,}$/.test(newPin)) {
        return jsonOut_({ ok: false, error: "New Admin PIN must be at least 4 numeric digits." });
      }
      const nextRecCode = generateRecoveryCode_();
      props.setProperty(PROP_ADMIN_PIN_HASH, hashSecret_(newPin));
      props.setProperty(PROP_RECOVERY_HASH, hashSecret_(nextRecCode));
      props.deleteProperty(PROP_RECOVERY_PENDING);
      props.deleteProperty(PROP_RECOVERY_FAILS);
      props.deleteProperty(PROP_RECOVERY_LOCK_UNTIL);
      props.deleteProperty(PROP_ADMIN_FAILS);
      props.deleteProperty(PROP_ADMIN_LOCK_UNTIL);
      const token = issueAdminToken_();
      appendAudit_(ss, {
        action: "ADMIN_PIN_RESET_RECOVERY",
        result: "OK",
        details: "Admin PIN reset via Recovery Code; new Recovery Code issued.",
        deviceId: payload.deviceId || ""
      });
      return jsonOut_({ ok: true, adminToken: token, recoveryCode: nextRecCode });
    }

    // 4. Logout clears server session token
    if (action === "adminLogout") {
      if (verifyAdminToken_(payload.adminToken)) {
        props.deleteProperty(PROP_TOKEN_HASH);
        props.deleteProperty(PROP_TOKEN_EXP);
      }
      return jsonOut_({ ok: true });
    }

    // 5. SERVER-ENFORCED EMPLOYEE KIOSK PUNCH
    if (action === "kioskPunch") {
      return handleKioskPunch_(ss, props, payload, clk);
    }

    // ---- ALL ACTIONS BELOW REQUIRE A VALID ADMIN SESSION TOKEN ----
    if (!verifyAdminToken_(payload.adminToken)) {
      return jsonOut_({ ok: false, error: "Unauthorized: valid Admin login required." });
    }

    if (action === "adminGetState") {
      const staffSh = getOrCreateSheet_(ss, "Staff", STAFF_HEADERS);
      const attSh = getOrCreateSheet_(ss, "Attendance", ATT_HEADERS);
      const cfgSh = getOrCreateSheet_(ss, "Config", CONFIG_HEADERS);
      const sec = getSecurityConfig_(ss);
      return jsonOut_({
        ok: true,
        secureBackend: true,
        serverDate: clk.dateStr,
        serverTime: clk.timeStr,
        serverWeekday: clk.weekday,
        recoveryPending: props.getProperty(PROP_RECOVERY_PENDING) === "true",
        staff: sheetToObjects_(staffSh),
        attendance: sheetToObjects_(attSh),
        config: sanitizeConfigForAdmin_(configSheetToMap_(cfgSh)),
        securityConfig: sec,
        auditLog: getRecentAudit_(ss, 150)
      });
    }

    if (action === "adminChangePin") {
      const lockUntil = Number(props.getProperty(PROP_ADMIN_LOCK_UNTIL) || "0");
      if (Date.now() < lockUntil) {
        const secs = Math.ceil((lockUntil - Date.now()) / 1000);
        return jsonOut_({ ok: false, error: "Too many wrong attempts. Locked for " + secs + "s." });
      }
      const cur = String(payload.currentPin || "").trim();
      const nw = String(payload.newPin || "").trim();
      const storedHash = props.getProperty(PROP_ADMIN_PIN_HASH) || "";
      if (!cur || !safeEqual_(hashSecret_(cur), storedHash)) {
        const fails = Number(props.getProperty(PROP_ADMIN_FAILS) || "0") + 1;
        if (fails >= ADMIN_MAX_FAILS) {
          props.setProperty(PROP_ADMIN_LOCK_UNTIL, String(Date.now() + ADMIN_LOCK_MS));
          props.setProperty(PROP_ADMIN_FAILS, "0");
          appendAudit_(ss, {
            action: "ADMIN_PIN_CHANGE_LOCKED",
            result: "BLOCKED",
            details: "5 wrong current Admin PIN attempts; locked 5 minutes.",
            deviceId: payload.deviceId || ""
          });
          return jsonOut_({ ok: false, error: "Too many wrong Admin PIN attempts. Locked for 5 minutes." });
        }
        props.setProperty(PROP_ADMIN_FAILS, String(fails));
        appendAudit_(ss, {
          action: "ADMIN_PIN_CHANGE_FAIL",
          result: "BLOCKED",
          details: "Wrong current Admin PIN (" + (ADMIN_MAX_FAILS - fails) + " left).",
          deviceId: payload.deviceId || ""
        });
        return jsonOut_({ ok: false, error: "Current Admin PIN is wrong (" + (ADMIN_MAX_FAILS - fails) + " attempts left)." });
      }
      if (!/^\d{4,}$/.test(nw)) {
        return jsonOut_({ ok: false, error: "New PIN must be at least 4 numeric digits." });
      }
      props.deleteProperty(PROP_ADMIN_FAILS);
      props.deleteProperty(PROP_ADMIN_LOCK_UNTIL);
      props.setProperty(PROP_ADMIN_PIN_HASH, hashSecret_(nw));
      const newToken = issueAdminToken_();
      appendAudit_(ss, {
        action: "ADMIN_PIN_CHANGED",
        result: "OK",
        details: "Admin PIN updated and session rotated.",
        deviceId: payload.deviceId || ""
      });
      return jsonOut_({ ok: true, adminToken: newToken });
    }

    if (action === "adminRegenerateRecovery") {
      const recCode = generateRecoveryCode_();
      props.setProperty(PROP_RECOVERY_HASH, hashSecret_(recCode));
      props.deleteProperty(PROP_RECOVERY_PENDING);
      appendAudit_(ss, {
        action: "ADMIN_RECOVERY_REGEN",
        result: "OK",
        details: "Generated new Admin Recovery Code.",
        deviceId: payload.deviceId || ""
      });
      return jsonOut_({ ok: true, recoveryCode: recCode });
    }

    if (action === "getAuditLog") {
      return jsonOut_({ ok: true, auditLog: getRecentAudit_(ss, payload.limit || 150) });
    }

    if (action === "upsertAttendance") {
      const sh = getOrCreateSheet_(ss, "Attendance", ATT_HEADERS);
      const records = Array.isArray(payload.records) ? payload.records : [];
      upsertAttendanceRows_(sh, records, true);
      appendAudit_(ss, {
        action: "ADMIN_ATT_UPDATE",
        result: "OK",
        details: "Updated " + records.length + " record(s): " + records.slice(0, 5).map(r => (r.StaffName || r.StaffID) + "=" + (r.Status || "")).join(", "),
        deviceId: payload.deviceId || ""
      });
      return jsonOut_({ ok: true, count: records.length });
    }

    if (action === "deleteAttendance") {
      const sh = getOrCreateSheet_(ss, "Attendance", ATT_HEADERS);
      const recId = String(payload.recordId || "");
      const deleted = deleteAttendanceRow_(sh, recId);
      if (deleted) {
        appendAudit_(ss, {
          action: "ADMIN_ATT_DELETE",
          result: "OK",
          details: "Deleted attendance record " + recId,
          deviceId: payload.deviceId || ""
        });
      }
      return jsonOut_({ ok: true, deleted: deleted });
    }

    if (action === "syncAllStaff") {
      const sh = getOrCreateSheet_(ss, "Staff", STAFF_HEADERS);
      const staff = Array.isArray(payload.staff) ? payload.staff : [];
      if (!staff.length) {
        return jsonOut_({ ok: false, error: "Refusing to overwrite Staff sheet with an empty list." });
      }
      replaceStaffRows_(sh, staff);
      appendAudit_(ss, {
        action: "ADMIN_STAFF_SYNC",
        result: "OK",
        details: "Synced " + staff.length + " staff records.",
        deviceId: payload.deviceId || ""
      });
      return jsonOut_({ ok: true, count: staff.length });
    }

    if (action === "adminResetStaffDevice") {
      const targetId = String(payload.staffId || "").trim();
      if (!targetId) return jsonOut_({ ok: false, error: "Missing staffId." });
      const sh = getOrCreateSheet_(ss, "Staff", STAFF_HEADERS);
      sh.getRange(1, 1, 1, STAFF_HEADERS.length).setValues([STAFF_HEADERS]);
      const rows = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, STAFF_HEADERS.length).getValues() : [];
      const devCol = STAFF_HEADERS.indexOf("DeviceID") + 1;
      for (let i = 0; i < rows.length; i++) {
        if (String(rows[i][0] || "").trim() === targetId) {
          const prevDev = String(rows[i][devCol - 1] || "").trim().toUpperCase();
          sh.getRange(i + 2, devCol, 1, 1).setValues([[""]]);
          const attSh = getOrCreateSheet_(ss, "Attendance", ATT_HEADERS);
          const attRows = attSh.getLastRow() > 1 ? attSh.getRange(2, 1, attSh.getLastRow() - 1, ATT_HEADERS.length).getValues() : [];
          let markedOpenRows = 0;
          for (let aIdx = 0; aIdx < attRows.length; aIdx++) {
            const rowStaffId = String(attRows[aIdx][2] || "").trim();
            const rowCheckOut = String(attRows[aIdx][8] || "").trim();
            const rowDev = String(attRows[aIdx][12] || "").trim().toUpperCase();
            if (rowStaffId === targetId && !rowCheckOut && prevDev && rowDev === prevDev) {
              const curFlag = String(attRows[aIdx][15] || "").trim();
              if (curFlag.indexOf("PHONE_RESET") === -1) {
                const nextFlag = curFlag ? (curFlag + ", PHONE_RESET") : "PHONE_RESET";
                attSh.getRange(aIdx + 2, 16, 1, 1).setValues([[sanitizeFormula_(nextFlag)]]);
                markedOpenRows++;
              }
            }
          }
          const callerDev = String(payload.deviceId || "").trim().toUpperCase();
          if (prevDev && prevDev !== callerDev) {
            const sec = getSecurityConfig_(ss);
            const stillUsed = rows.some((r, rIdx) => rIdx !== i && String(r[devCol - 1] || "").trim().toUpperCase() === prevDev);
            if (!stillUsed && sec.authorizedDevices.indexOf(prevDev) !== -1) {
              sec.authorizedDevices = sec.authorizedDevices.filter(x => x !== prevDev);
              const cfgSh = getOrCreateSheet_(ss, "Config", CONFIG_HEADERS);
              saveConfigValue_(cfgSh, "securityConfig", JSON.stringify(sec), clk.iso);
            }
          }
          appendAudit_(ss, {
            action: "ADMIN_RESET_DEVICE",
            staffId: targetId,
            staffName: String(rows[i][1] || ""),
            result: "OK",
            details: "Cleared bound phone " + (prevDev || "(none)") + (markedOpenRows ? " (allowed mid-shift Check-Out on " + markedOpenRows + " open row)" : "") + " — next valid punch will auto-bind.",
            deviceId: payload.deviceId || ""
          });
          return jsonOut_({ ok: true, staffId: targetId, clearedDeviceId: prevDev });
        }
      }
      return jsonOut_({ ok: false, error: "Staff member not found." });
    }

    if (action === "randomizeStaffPins") {
      const sh = getOrCreateSheet_(ss, "Staff", STAFF_HEADERS);
      const updated = randomizeStaffPins_(sh);
      appendAudit_(ss, {
        action: "ADMIN_RANDOMIZE_PINS",
        result: "OK",
        details: "Assigned random unique 4-digit PINs to " + updated.length + " staff.",
        deviceId: payload.deviceId || ""
      });
      return jsonOut_({ ok: true, staff: updated });
    }

    if (action === "rotateQrToken") {
      const targetOutlet = String(payload.outlet || "ALL");
      const sec = getSecurityConfig_(ss);
      const list = (targetOutlet === "Cloud 9" || targetOutlet === "Navras") ? [targetOutlet] : ["Cloud 9", "Navras"];
      list.forEach(name => {
        if (!sec.outlets[name]) sec.outlets[name] = { lat: "", lng: "", qrToken: "" };
        sec.outlets[name].qrToken = randomCode_(10);
      });
      sec.updatedAt = new Date(Math.max(Date.now(), Date.parse(sec.updatedAt) || 0) + 1).toISOString();
      const cfgSh = getOrCreateSheet_(ss, "Config", CONFIG_HEADERS);
      saveConfigValue_(cfgSh, "securityConfig", JSON.stringify(sec), sec.updatedAt);
      appendAudit_(ss, {
        action: "ADMIN_QR_ROTATED",
        outlet: list.join(", "),
        result: "OK",
        details: "Changed outlet QR code(s) for " + list.join(", ") + " (previous QR invalidated)",
        deviceId: payload.deviceId || ""
      });
      return jsonOut_({ ok: true, securityConfig: sec });
    }

    if (action === "adminPairSharedKiosk") {
      const targetDev = String(payload.deviceId || "").trim().toUpperCase();
      if (!targetDev || !/^DEV-[A-Z0-9]{3,20}$/.test(targetDev)) {
        return jsonOut_({ ok: false, error: "Invalid device ID format." });
      }
      const sec = getSecurityConfig_(ss);
      if (payload.registerCounter !== false) {
        let changed = false;
        if (sec.sharedKioskDevices.indexOf(targetDev) === -1) {
          sec.sharedKioskDevices.push(targetDev);
          changed = true;
        }
        if (sec.authorizedDevices.indexOf(targetDev) === -1) {
          sec.authorizedDevices.push(targetDev);
          changed = true;
        }
        if (changed) {
          sec.updatedAt = new Date(Math.max(Date.now(), Date.parse(sec.updatedAt) || 0) + 1).toISOString();
          const cfgSh = getOrCreateSheet_(ss, "Config", CONFIG_HEADERS);
          saveConfigValue_(cfgSh, "securityConfig", JSON.stringify(sec), sec.updatedAt);
        }
      }
      const kioskToken = issueSharedKioskToken_(props, targetDev);
      appendAudit_(ss, {
        action: "ADMIN_PAIR_SHARED_KIOSK",
        result: "OK",
        details: "Issued secret pairing token for Counter/Management device " + targetDev + ".",
        deviceId: targetDev
      });
      return jsonOut_({ ok: true, deviceId: targetDev, kioskToken: kioskToken, securityConfig: sec });
    }

    if (action === "adminRevokeSharedKioskToken") {
      const targetDev = String(payload.deviceId || "").trim().toUpperCase();
      if (!targetDev || !/^DEV-[A-Z0-9]{3,20}$/.test(targetDev)) {
        return jsonOut_({ ok: false, error: "Invalid device ID format." });
      }
      props.deleteProperty(PROP_KIOSK_TOK_PREFIX + targetDev);
      appendAudit_(ss, {
        action: "ADMIN_REVOKE_SHARED_KIOSK",
        result: "OK",
        details: "Revoked secret pairing token for " + targetDev + ".",
        deviceId: payload.callerDeviceId || targetDev
      });
      return jsonOut_({ ok: true, deviceId: targetDev });
    }

    if (action === "saveConfig") {
      const key = String(payload.key || "");
      if (key === "adminPin" || key === "recoveryCode") {
        return jsonOut_({ ok: false, error: "Use adminChangePin for Admin PIN changes." });
      }
      let saveVal = String(payload.value || "");
      let saveTs = String(payload.updatedAt || clk.iso);
      if (key === "securityConfig") {
        try {
          const prevSec = getSecurityConfig_(ss);
          const incoming = JSON.parse(saveVal) || {};
          const incOutlets = incoming.outlets && typeof incoming.outlets === "object" ? incoming.outlets : {};
          incoming.authorizedDevices = Array.isArray(incoming.authorizedDevices)
            ? incoming.authorizedDevices.map(x => String(x || "").trim().toUpperCase()).filter(x => /^DEV-[A-Z0-9]{3,20}$/.test(x))
            : prevSec.authorizedDevices;
          incoming.sharedKioskDevices = Array.isArray(incoming.sharedKioskDevices)
            ? incoming.sharedKioskDevices.map(x => String(x || "").trim().toUpperCase()).filter(x => /^DEV-[A-Z0-9]{3,20}$/.test(x))
            : prevSec.sharedKioskDevices;
          delete incoming.requireLiveQr;
          incoming.geofenceRadiusM = Math.max(20, Math.min(2000, Number(incoming.geofenceRadiusM) || 100));
          incoming.standardShiftHours = Math.max(1, Math.min(24, Number(incoming.standardShiftHours) || 9));
          incoming.lateCutoff = /^\d{2}:\d{2}$/.test(String(incoming.lateCutoff || "").trim())
            ? String(incoming.lateCutoff).trim()
            : (prevSec.lateCutoff || "10:15");
          incoming.outlets = {
            "Cloud 9": {
              lat: cleanCoord_(incOutlets["Cloud 9"] && incOutlets["Cloud 9"].lat, -90, 90),
              lng: cleanCoord_(incOutlets["Cloud 9"] && incOutlets["Cloud 9"].lng, -180, 180),
              qrToken: String((incOutlets["Cloud 9"] && incOutlets["Cloud 9"].qrToken) || (prevSec.outlets["Cloud 9"] && prevSec.outlets["Cloud 9"].qrToken) || "").trim().toUpperCase()
            },
            "Navras": {
              lat: cleanCoord_(incOutlets["Navras"] && incOutlets["Navras"].lat, -90, 90),
              lng: cleanCoord_(incOutlets["Navras"] && incOutlets["Navras"].lng, -180, 180),
              qrToken: String((incOutlets["Navras"] && incOutlets["Navras"].qrToken) || (prevSec.outlets["Navras"] && prevSec.outlets["Navras"].qrToken) || "").trim().toUpperCase()
            }
          };
          ensureQrTokens_(incoming);
          // Revoke pairing tokens for any removed Counter Kiosk device IDs
          prevSec.sharedKioskDevices.forEach(oldDev => {
            if (incoming.sharedKioskDevices.indexOf(oldDev) === -1) {
              props.deleteProperty(PROP_KIOSK_TOK_PREFIX + oldDev);
            }
          });
          saveTs = new Date(Math.max(Date.now(), Date.parse(prevSec.updatedAt) || 0) + 1).toISOString();
          incoming.updatedAt = saveTs;
          saveVal = JSON.stringify(incoming);
        } catch (_) {
          return jsonOut_({ ok: false, error: "Invalid securityConfig JSON." });
        }
      }
      const sh = getOrCreateSheet_(ss, "Config", CONFIG_HEADERS);
      saveConfigValue_(sh, key, saveVal, saveTs);
      appendAudit_(ss, {
        action: "ADMIN_CONFIG_SAVE",
        result: "OK",
        details: "Updated config key: " + key,
        deviceId: payload.deviceId || ""
      });
      return jsonOut_({ ok: true });
    }

    if (action === "resetTestAttendance") {
      const sh = getOrCreateSheet_(ss, "Attendance", ATT_HEADERS);
      const count = sh.getLastRow() > 1 ? sh.getLastRow() - 1 : 0;
      if (count > 0) {
        sh.getRange(2, 1, count, ATT_HEADERS.length).clearContent();
      }
      appendAudit_(ss, {
        action: "ADMIN_RESET_TEST_LOGS",
        result: "OK",
        details: "Cleared " + count + " test attendance log(s) for go-live.",
        deviceId: payload.deviceId || ""
      });
      return jsonOut_({ ok: true, cleared: count });
    }

    return jsonOut_({ ok: false, error: "Unknown action" });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function handleKioskPunch_(ss, props, payload, clk) {
  const staffId = String(payload.staffId || "").trim();
  const pin = String(payload.pin || "").trim();
  const rawType = String(payload.type || "").trim().toUpperCase();
  const type = (rawType === "OUT" || rawType === "BREAK_OUT" || rawType === "BREAK_IN") ? rawType : "IN";
  const outlet = String(payload.outlet || "").trim() === "Navras" ? "Navras" : "Cloud 9";
  const deviceId = String(payload.deviceId || "").trim().toUpperCase();
  const qrToken = String(payload.qrToken || "").trim().toUpperCase();
  const sec = getSecurityConfig_(ss);

  // Guard 0: Require non-empty valid Device Code (blocks empty bypass & formula/garbage injection)
  if (!deviceId || !/^DEV-[A-Z0-9]{3,20}$/.test(deviceId)) {
    const refId = appendAudit_(ss, {
      action: "PUNCH_" + type,
      staffId,
      outlet,
      result: "BLOCKED_BAD_DEVICE_ID",
      details: "Missing or malformed device ID rejected.",
      deviceId: deviceId.slice(0, 24)
    });
    return jsonOut_({ ok: false, refId, error: "Valid device ID is required to punch. Open Attendance in Chrome/Safari and refresh." });
  }

  // Load active staff list early to identify Management & Shared Counter Kiosk devices
  const staffSh = getOrCreateSheet_(ss, "Staff", STAFF_HEADERS);
  const staffRows = sheetToObjects_(staffSh);
  const staffRow = staffRows.find(r => String(r.StaffID || "").trim() === staffId && r.Active !== false && String(r.Active).toLowerCase() !== "false");
  const normDevEarly = deviceId.toUpperCase();
  const isMgmtOwnerDevice = Boolean(normDevEarly && staffRows.some(r =>
    r.Active !== false && String(r.Active).toLowerCase() !== "false" &&
    isManagementStaff_(r) &&
    String(r.DeviceID || "").trim().toUpperCase() === normDevEarly
  ));
  const isListedSharedOrMgmt = Boolean(normDevEarly && (sec.sharedKioskDevices.indexOf(normDevEarly) !== -1 || isMgmtOwnerDevice));
  const hasValidKioskToken = Boolean(isListedSharedOrMgmt && verifySharedKioskToken_(props, normDevEarly, payload.kioskToken));
  if (isListedSharedOrMgmt && !hasValidKioskToken) {
    const refId = appendAudit_(ss, {
      action: "PUNCH_" + type,
      staffId,
      outlet,
      result: "BLOCKED_KIOSK_TOKEN",
      details: "Missing or invalid pairing token for Counter/Management device " + normDevEarly + ".",
      deviceId
    });
    return jsonOut_({
      ok: false,
      refId,
      error: "Counter/Management device (" + normDevEarly + ") is not paired or token is invalid. Log in to Admin once on this device to pair it."
    });
  }
  const isSharedKioskDevice = Boolean(isListedSharedOrMgmt && hasValidKioskToken);

  // Guard 1: Authorized Kiosk Device Lock (fail-closed even if allowlist is empty; Management/Shared Kiosk devices always allowed)
  if (sec.requireAuthorizedDevice && !isSharedKioskDevice) {
    if (!deviceId || sec.authorizedDevices.indexOf(deviceId) === -1) {
      const refId = appendAudit_(ss, {
        action: "PUNCH_" + type,
        staffId,
        outlet,
        result: "BLOCKED_DEVICE",
        details: "Unauthorized device tried to punch.",
        deviceId
      });
      return jsonOut_({ ok: false, refId, error: "This device (" + (deviceId || "unknown") + ") is not authorized for Kiosk punch." });
    }
  }

  // Guard 2: Verify active staff member
  if (!staffRow) {
    return jsonOut_({ ok: false, error: "Please select an active staff member." });
  }
  const staffName = String(staffRow.Name || "");
  const staffRole = String(staffRow.Role || "");
  const weekOff = isExcludedFromRoster_(staffName) ? "" : String(staffRow.WeekOff || "").trim();
  const assignedDeviceId = String(staffRow.DeviceID || "").trim().toUpperCase();
  // Universal Rule: any Management / Counter Kiosk device can punch ANY active staff
  // using their 4-digit PIN (without QR scan, and cross-device Check-Out is allowed).
  // Note: GPS Geofence, 4-digit PIN, and OFF-day / Absent locks remain strictly enforced.
  const isSharedKioskPunch = Boolean(isSharedKioskDevice && normDevEarly !== assignedDeviceId);

  // Guard 1a: Enforce Kiosk-Only staff strictly on Counter/Management devices
  if (isKioskOnlyStaff_(staffRow) && !isSharedKioskDevice) {
    const refId = appendAudit_(ss, {
      action: "PUNCH_" + type,
      staffId,
      staffName,
      outlet,
      result: "BLOCKED_KIOSK_ONLY",
      details: "Kiosk-only employee tried punching from personal device " + deviceId + ".",
      deviceId
    });
    return jsonOut_({
      ok: false,
      refId,
      error: staffName + " is set to Counter/Management Kiosk only. Please punch on an authorized Counter or Management device."
    });
  }

  // Guard 1b: Per-staff phone binding (bypassed when punching on a Management / Counter Kiosk device)
  if (assignedDeviceId && !isSharedKioskDevice && normDevEarly !== assignedDeviceId) {
    const refId = appendAudit_(ss, {
      action: "PUNCH_" + type,
      staffId,
      staffName,
      outlet,
      result: "BLOCKED_WRONG_DEVICE",
      details: "Device " + (deviceId || "unknown") + " does not match assigned device for " + staffName + ".",
      deviceId
    });
    return jsonOut_({
      ok: false,
      refId,
      error: "This device (" + (deviceId || "unknown") + ") is not the registered phone for " + staffName + "."
    });
  }

  // Guard 1c: Reverse device ownership — a phone registered to Staff A cannot punch IN/OUT for Staff B
  // (Universal exception: any Management / Counter Kiosk device can punch all active staff)
  if (deviceId && !isSharedKioskDevice) {
    const normDev = normDevEarly;
    const otherOwner = staffRows.find(r =>
      String(r.StaffID || "").trim() !== staffId &&
      r.Active !== false && String(r.Active).toLowerCase() !== "false" &&
      String(r.DeviceID || "").trim().toUpperCase() === normDev
    );
    if (otherOwner) {
      const ownerName = String(otherOwner.Name || otherOwner.StaffID || "another employee");
      const refId = appendAudit_(ss, {
        action: "PUNCH_" + type,
        staffId,
        staffName,
        outlet,
        result: "BLOCKED_OTHER_STAFF_DEVICE",
        details: "Device " + normDev + " belongs to " + ownerName + "; blocked " + type + " for " + staffName + ".",
        deviceId
      });
      return jsonOut_({
        ok: false,
        refId,
        error: "This phone (" + normDev + ") is registered to " + ownerName + ". It cannot mark " + (type === "OUT" ? "Check-Out" : "Check-In") + " for " + staffName + "."
      });
    }
  }

  // Guard 3: Per-staff PIN lockout & server-side PIN verification
  const failKey = "GN_SFAIL_" + staffId;
  const lockKey = "GN_SLOCK_" + staffId;
  const lockUntil = Number(props.getProperty(lockKey) || "0");
  if (Date.now() < lockUntil) {
    const secs = Math.ceil((lockUntil - Date.now()) / 1000);
    return jsonOut_({ ok: false, error: "Too many wrong PIN attempts for " + staffName + ". Wait " + secs + "s." });
  }
  const expectedPin = String(staffRow.PIN || "").trim();
  if (!pin || !expectedPin || !safeEqual_(pin, expectedPin)) {
    const fails = Number(props.getProperty(failKey) || "0") + 1;
    if (fails >= STAFF_MAX_FAILS) {
      props.setProperty(lockKey, String(Date.now() + STAFF_LOCK_MS));
      props.setProperty(failKey, "0");
      const refId = appendAudit_(ss, {
        action: "PUNCH_" + type,
        staffId,
        staffName,
        outlet,
        result: "BLOCKED_PIN_LOCKED",
        details: "3 wrong PIN attempts; locked 60s.",
        deviceId
      });
      return jsonOut_({ ok: false, refId, error: "3 wrong PIN attempts for " + staffName + ". Locked for 60 seconds." });
    }
    props.setProperty(failKey, String(fails));
    const refId = appendAudit_(ss, {
      action: "PUNCH_" + type,
      staffId,
      staffName,
      outlet,
      result: "BLOCKED_BAD_PIN",
      details: "Wrong PIN (" + (STAFF_MAX_FAILS - fails) + " left).",
      deviceId
    });
    return jsonOut_({ ok: false, refId, error: "Invalid PIN for " + staffName + " (" + (STAFF_MAX_FAILS - fails) + " attempts left)." });
  }
  props.deleteProperty(failKey);
  props.deleteProperty(lockKey);

  // Guard 4: Outlet QR Code verification (bypassed for Management / Counter Kiosk devices)
  if (sec.requireQrScan && !isSharedKioskDevice) {
    const outObj = (sec.outlets && sec.outlets[outlet]) || {};
    const expectedStatic = String(outObj.qrToken || "").trim().toUpperCase();
    if (!qrToken) {
      const refId = appendAudit_(ss, {
        action: "PUNCH_" + type,
        staffId,
        staffName,
        outlet,
        result: "BLOCKED_NO_QR",
        details: "Punch attempted without scanning outlet QR code.",
        deviceId
      });
      return jsonOut_({
        ok: false,
        refId,
        error: "Please scan the " + outlet + " QR code at the counter to punch."
      });
    }
    const isStaticValid = Boolean(expectedStatic && safeEqual_(qrToken, expectedStatic));
    if (!isStaticValid) {
      const refId = appendAudit_(ss, {
        action: "PUNCH_" + type,
        staffId,
        staffName,
        outlet,
        result: "BLOCKED_BAD_QR",
        details: "Invalid or replaced QR token for " + outlet + ".",
        deviceId
      });
      return jsonOut_({ ok: false, refId, error: "Invalid or outdated QR code for " + outlet + ". Scan the latest counter QR card." });
    }
  }

  // Guard 5: GPS Geofence (server-enforced, fail-closed if coordinates missing + repeat-decimal Fake GPS detector)
  let geoNote = "";
  let repeatGpsFlag = false;
  const outletGeo = sec.outlets && sec.outlets[outlet];
  if (sec.requireGeofence) {
    if (!outletGeo || outletGeo.lat === "" || outletGeo.lng === "") {
      const refId = appendAudit_(ss, {
        action: "PUNCH_" + type,
        staffId,
        staffName,
        outlet,
        result: "BLOCKED_GEOFENCE_UNCONFIGURED",
        details: "Geofence enabled but " + outlet + " coordinates are blank.",
        deviceId
      });
      return jsonOut_({
        ok: false,
        refId,
        error: "GPS geofence is enabled, but " + outlet + " coordinates are not set. Ask Admin to configure Lat/Lng in Settings."
      });
    }
    const lat = Number(payload.lat);
    const lng = Number(payload.lng);
    if (!isFinite(lat) || !isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180 || payload.lat === null || payload.lat === undefined || payload.lat === "") {
      const refId = appendAudit_(ss, {
        action: "PUNCH_" + type,
        staffId,
        staffName,
        outlet,
        result: "BLOCKED_NO_GPS",
        details: "GPS coordinates required but missing.",
        deviceId
      });
      return jsonOut_({ ok: false, refId, error: "GPS location is required to punch at " + outlet + "." });
    }
    const distM = calcDistanceMeters_(lat, lng, Number(outletGeo.lat), Number(outletGeo.lng));
    geoNote = distM + "m";
    if (distM > sec.geofenceRadiusM) {
      const refId = appendAudit_(ss, {
        action: "PUNCH_" + type,
        staffId,
        staffName,
        outlet,
        result: "BLOCKED_GEOFENCE",
        details: "Too far from " + outlet + ": " + distM + "m (limit " + sec.geofenceRadiusM + "m).",
        deviceId,
        geoNote
      });
      return jsonOut_({ ok: false, refId, error: "Too far from " + outlet + ": " + distM + "m away (allowed: " + sec.geofenceRadiusM + "m)." });
    }
    // Real GPS drifts slightly between reads; pinned exact 5-decimal repeats suggest a Mock/Fake GPS app
    const gpsKey = "GN_LAST_GPS_" + staffId;
    const gpsSig = lat.toFixed(5) + "," + lng.toFixed(5);
    const prevGps = props.getProperty(gpsKey) || "";
    if (prevGps && prevGps === gpsSig) {
      repeatGpsFlag = true;
    }
    props.setProperty(gpsKey, gpsSig);
  }

  // Guard 6: Read today & yesterday attendance records from the sheet
  const attSh = getOrCreateSheet_(ss, "Attendance", ATT_HEADERS);
  attSh.getRange(1, 1, 1, ATT_HEADERS.length).setValues([ATT_HEADERS]);
  const lastRow = attSh.getLastRow();
  const todayRecId = clk.dateStr + "_" + staffId;
  const yesterdayRecId = clk.yesterdayStr + "_" + staffId;
  let todayMatch = null;
  let yesterdayMatch = null;
  let otherStaffSameDevice = null;
  const normDeviceId = deviceId.toUpperCase();

  if (lastRow > 1) {
    const data = attSh.getRange(2, 1, lastRow - 1, ATT_HEADERS.length).getValues();
    for (let i = 0; i < data.length; i++) {
      const id = String(data[i][0] || "");
      const rowDate = normalizeDateCell_(data[i][1]);
      const rowStaffId = String(data[i][2] || "").trim();
      const rowDev = String(data[i][12] || "").trim().toUpperCase();
      if (id === todayRecId) todayMatch = { rowNum: i + 2, vals: data[i] };
      if (id === yesterdayRecId) yesterdayMatch = { rowNum: i + 2, vals: data[i] };
      // Guard 6b: 1 phone = 1 employee per shift day (blocks marking another staff's IN/OUT)
      // Exception: Management / Counter Kiosk devices can punch multiple active employees
      const skipForMgmtShared = isSharedKioskDevice;
      if (!skipForMgmtShared && normDeviceId && rowDev === normDeviceId && rowStaffId && rowStaffId !== staffId) {
        const isTodayRow = rowDate === clk.dateStr && (normalizeTimeCell_(data[i][7]) || normalizeTimeCell_(data[i][8]));
        const isOpenYestRow = rowDate === clk.yesterdayStr && normalizeTimeCell_(data[i][7]) && !normalizeTimeCell_(data[i][8]);
        if (isTodayRow || isOpenYestRow) {
          otherStaffSameDevice = String(data[i][3] || rowStaffId);
        }
      }
    }
  }

  if (otherStaffSameDevice) {
    const refId = appendAudit_(ss, {
      action: "PUNCH_" + type,
      staffId,
      staffName,
      outlet,
      result: "BLOCKED_DEVICE_USED_OTHER",
      details: "Device " + normDeviceId + " already used for " + otherStaffSameDevice + "; blocked " + type + " for " + staffName + ".",
      deviceId,
      geoNote
    });
    return jsonOut_({
      ok: false,
      refId,
      error: "This phone was already used for " + otherStaffSameDevice + " today. You cannot mark " + (type === "OUT" ? "Check-Out" : "Check-In") + " for " + staffName + "."
    });
  }

  const todayStatus = todayMatch ? String(todayMatch.vals[6] || "").trim() : "";
  const todayCheckIn = todayMatch ? normalizeTimeCell_(todayMatch.vals[7]) : "";
  const todayCheckOut = todayMatch ? normalizeTimeCell_(todayMatch.vals[8]) : "";
  const isYesterdayOpen = Boolean(
    yesterdayMatch &&
    normalizeTimeCell_(yesterdayMatch.vals[7]) &&
    !normalizeTimeCell_(yesterdayMatch.vals[8])
  );

  // HARD OFF-DAY / ABSENT BLOCK (server time IST — phone date changes do NOTHING)
  if (type === "IN") {
    if (isOffStatus_(todayStatus) || todayStatus === "Absent") {
      const lbl = isOffStatus_(todayStatus) ? "OFF" : "Absent";
      const refId = appendAudit_(ss, {
        action: "PUNCH_IN",
        staffId,
        staffName,
        outlet,
        result: "BLOCKED_OFF_DAY",
        details: "Blocked CHECK IN on marked " + lbl + " day (" + clk.dateStr + ").",
        deviceId,
        geoNote
      });
      return jsonOut_({ ok: false, refId, error: staffName + " is marked " + lbl + " today (" + clk.dateStr + "). Contact Admin to override." });
    }
    if (weekOff && weekOff === clk.weekday && (!todayStatus || isOffStatus_(todayStatus) || todayStatus === "Absent")) {
      const refId = appendAudit_(ss, {
        action: "PUNCH_IN",
        staffId,
        staffName,
        outlet,
        result: "BLOCKED_WEEK_OFF",
        details: "Blocked CHECK IN on scheduled " + weekOff + " OFF day (" + clk.dateStr + ").",
        deviceId,
        geoNote
      });
      return jsonOut_({ ok: false, refId, error: "Today (" + clk.weekday + ", " + clk.dateStr + ") is " + staffName + "'s scheduled OFF day. Contact Admin to override." });
    }
    if (todayCheckIn) {
      return jsonOut_({
        ok: false,
        error: staffName + " already checked IN today at " + todayCheckIn + " (" + String(todayMatch.vals[5] || outlet) + "). Tap CHECK OUT when leaving."
      });
    }
  } else {
    const isBreakAction = type === "BREAK_OUT" || type === "BREAK_IN";
    const actionLabel = type === "BREAK_OUT" ? "BREAK OUT" : (type === "BREAK_IN" ? "BREAK IN" : "CHECK OUT");
    // CHECK OUT / BREAK punches on marked OFF/WeekOff day are only allowed if closing yesterday's overnight shift
    if (!todayCheckIn && !isYesterdayOpen) {
      if (isOffStatus_(todayStatus) || todayStatus === "Absent") {
        const lbl = isOffStatus_(todayStatus) ? "OFF" : "Absent";
        const refId = appendAudit_(ss, {
          action: "PUNCH_" + type,
          staffId,
          staffName,
          outlet,
          result: "BLOCKED_OFF_DAY",
          details: "Blocked " + actionLabel + " on marked " + lbl + " day (" + clk.dateStr + ").",
          deviceId,
          geoNote
        });
        return jsonOut_({ ok: false, refId, error: staffName + " is marked " + lbl + " today (" + clk.dateStr + "). Contact Admin." });
      }
      if (weekOff && weekOff === clk.weekday && (!todayStatus || isOffStatus_(todayStatus) || todayStatus === "Absent")) {
        const refId = appendAudit_(ss, {
          action: "PUNCH_" + type,
          staffId,
          staffName,
          outlet,
          result: "BLOCKED_WEEK_OFF",
          details: "Blocked " + actionLabel + " on scheduled " + weekOff + " OFF day (" + clk.dateStr + ").",
          deviceId,
          geoNote
        });
        return jsonOut_({ ok: false, refId, error: "Today (" + clk.weekday + ", " + clk.dateStr + ") is " + staffName + "'s scheduled OFF day. Contact Admin." });
      }
      const refId = appendAudit_(ss, {
        action: "PUNCH_" + type,
        staffId,
        staffName,
        outlet,
        result: "BLOCKED_NO_CHECK_IN",
        details: "Blocked " + actionLabel + " without Check-In (" + clk.dateStr + ").",
        deviceId,
        geoNote
      });
      return jsonOut_({
        ok: false,
        refId,
        error: actionLabel + " blocked: no Check-In found for " + staffName + ". Tap CHECK IN first or ask Admin to fix."
      });
    }
    const activeTargetMatch = (!todayCheckIn && isYesterdayOpen) ? yesterdayMatch : todayMatch;
    const inDeviceId = activeTargetMatch ? String(activeTargetMatch.vals[12] || "").trim().toUpperCase() : "";
    const activeFlag = activeTargetMatch ? String(activeTargetMatch.vals[15] || "") : "";
    const wasPhoneReset = activeFlag.indexOf("PHONE_RESET") !== -1;
    // Guard 6c: CHECK OUT / BREAK punches must come from the exact same phone that checked IN
    // (Exceptions: Management / Counter Kiosk devices, or an Admin-approved Reset Phone)
    if (inDeviceId && normDeviceId !== inDeviceId && !isSharedKioskDevice && !wasPhoneReset) {
      const refId = appendAudit_(ss, {
        action: "PUNCH_" + type,
        staffId,
        staffName,
        outlet,
        result: isBreakAction ? "BLOCKED_BREAK_DEVICE" : "BLOCKED_CHECKOUT_DEVICE",
        details: actionLabel + " from " + (normDeviceId || "unknown") + " blocked; Check-In phone was " + inDeviceId + ".",
        deviceId,
        geoNote
      });
      return jsonOut_({
        ok: false,
        refId,
        error: actionLabel + " blocked: " + staffName + " checked IN from a different phone (" + inDeviceId + "). Use the same phone or a Counter/Management device."
      });
    }
    const targetCheckOut = (!todayCheckIn && isYesterdayOpen) ? "" : todayCheckOut;
    // Guard 6d: Existing Check-Out cannot be overwritten from employee Kiosk
    if (targetCheckOut) {
      const refId = appendAudit_(ss, {
        action: "PUNCH_" + type,
        staffId,
        staffName,
        outlet,
        result: "BLOCKED_ALREADY_OUT",
        details: "Blocked " + actionLabel + " after Check-Out " + targetCheckOut + " from Kiosk.",
        deviceId,
        geoNote
      });
      return jsonOut_({
        ok: false,
        refId,
        error: staffName + " already checked OUT at " + targetCheckOut + ". Only Admin can change out time."
      });
    }
    const curBreakOut = activeTargetMatch ? normalizeTimeCell_(activeTargetMatch.vals[18]) : "";
    const curBreakIn = activeTargetMatch ? normalizeTimeCell_(activeTargetMatch.vals[19]) : "";
    // Guard 6e: Break-Out cannot be repeated
    if (type === "BREAK_OUT" && curBreakOut) {
      const refId = appendAudit_(ss, {
        action: "PUNCH_BREAK_OUT",
        staffId,
        staffName,
        outlet,
        result: "BLOCKED_ALREADY_BREAK_OUT",
        details: "Break-Out already recorded at " + curBreakOut + ".",
        deviceId,
        geoNote
      });
      return jsonOut_({
        ok: false,
        refId,
        error: staffName + " already started break at " + curBreakOut + ". Tap BREAK IN when back on duty."
      });
    }
    // Guard 6f: Break-In requires Break-Out first and cannot be repeated
    if (type === "BREAK_IN") {
      if (!curBreakOut) {
        const refId = appendAudit_(ss, {
          action: "PUNCH_BREAK_IN",
          staffId,
          staffName,
          outlet,
          result: "BLOCKED_NO_BREAK_OUT",
          details: "Blocked BREAK IN without prior BREAK OUT.",
          deviceId,
          geoNote
        });
        return jsonOut_({
          ok: false,
          refId,
          error: "BREAK IN blocked: no Break-Out found for " + staffName + ". Tap BREAK OUT first."
        });
      }
      if (curBreakIn) {
        const refId = appendAudit_(ss, {
          action: "PUNCH_BREAK_IN",
          staffId,
          staffName,
          outlet,
          result: "BLOCKED_ALREADY_BREAK_IN",
          details: "Break-In already recorded at " + curBreakIn + ".",
          deviceId,
          geoNote
        });
        return jsonOut_({
          ok: false,
          refId,
          error: staffName + " already returned from break at " + curBreakIn + ". Tap CHECK OUT at end of shift."
        });
      }
    }
  }

  // Write the punch using SERVER IST DATE & TIME
  const isOvernight = type !== "IN" && !todayCheckIn && isYesterdayOpen;
  if (isOvernight) {
    const prevInMin = timeToMinutes_(normalizeTimeCell_(yesterdayMatch.vals[7]));
    const nowMin = timeToMinutes_(clk.timeStr);
    const elapsedMins = (prevInMin !== null && nowMin !== null) ? ((24 * 60 - prevInMin) + nowMin) : 0;
    if (elapsedMins > 16 * 60) {
      const refId = appendAudit_(ss, {
        action: "PUNCH_" + type,
        staffId,
        staffName,
        outlet: String(yesterdayMatch.vals[5] || outlet),
        result: "BLOCKED_OVERNIGHT_EXPIRED",
        details: "Open shift from " + clk.yesterdayStr + " (" + normalizeTimeCell_(yesterdayMatch.vals[7]) + " -> " + clk.timeStr + ", " + Math.round(elapsedMins / 60) + "h) exceeded 16h cap.",
        deviceId,
        geoNote
      });
      return jsonOut_({
        ok: false,
        refId,
        error: "Yesterday's open shift is over 16 hours old (" + clk.yesterdayStr + "). Ask Admin to verify and set your Check-Out time."
      });
    }
  }
  const targetMatch = isOvernight ? yesterdayMatch : todayMatch;
  const targetRecId = isOvernight ? yesterdayRecId : todayRecId;
  const targetDate = isOvernight ? clk.yesterdayStr : clk.dateStr;
  const lateCutoff = sec.lateCutoff || "10:15";
  const stdHours = sec.standardShiftHours || 9;
  const preservedDeviceId = (type !== "IN" && targetMatch && String(targetMatch.vals[12] || "").trim())
    ? String(targetMatch.vals[12] || "").trim().toUpperCase()
    : deviceId;

  let outOutlet = isOvernight ? String(targetMatch.vals[5] || outlet) : outlet;
  let outStatus = targetMatch ? String(targetMatch.vals[6] || "") : "";
  let outCheckIn = targetMatch ? normalizeTimeCell_(targetMatch.vals[7]) : "";
  let outCheckOut = targetMatch ? normalizeTimeCell_(targetMatch.vals[8]) : "";
  let outBreakOut = targetMatch ? normalizeTimeCell_(targetMatch.vals[18]) : "";
  let outBreakIn = targetMatch ? normalizeTimeCell_(targetMatch.vals[19]) : "";
  let outBreakMinutes = targetMatch ? (Number(targetMatch.vals[20]) || 0) : 0;

  if (type === "IN") {
    outCheckIn = clk.timeStr;
    if (!outStatus || outStatus === "Absent" || isOffStatus_(outStatus)) {
      outStatus = clk.timeStr > lateCutoff ? "Late" : "Present";
    }
  } else if (type === "BREAK_OUT") {
    outBreakOut = clk.timeStr;
  } else if (type === "BREAK_IN") {
    outBreakIn = clk.timeStr;
    outBreakMinutes = computeBreakMinutes_(outBreakOut, outBreakIn);
  } else {
    outCheckOut = clk.timeStr;
    if (!outStatus || outStatus === "Absent" || isOffStatus_(outStatus)) {
      outStatus = "Present";
    }
  }

  const metrics = (outCheckIn && outCheckOut)
    ? computeWorkMetrics_(outCheckIn, outCheckOut, stdHours, outBreakMinutes)
    : { workMinutes: Number(targetMatch && targetMatch.vals[9]) || 0, overtimeHours: Number(targetMatch && targetMatch.vals[10]) || 0 };

  const clientIso = String(payload.clientTimeISO || clk.iso);
  const skewMins = Math.round((clk.now.getTime() - (Date.parse(clientIso) || clk.now.getTime())) / 60000);
  const newFlags = [];
  const isCrossDeviceKioskOut = Boolean(type !== "IN" && isSharedKioskDevice && preservedDeviceId && preservedDeviceId !== normDeviceId);
  if (isSharedKioskPunch || isCrossDeviceKioskOut) newFlags.push("SHARED_KIOSK");
  if (Math.abs(skewMins) > 5) newFlags.push("CLOCK_MISMATCH");
  if (repeatGpsFlag) newFlags.push("REPEAT_GPS");
  if (type === "BREAK_IN" && outBreakMinutes < 30) newFlags.push("SHORT_BREAK");
  if (type === "BREAK_IN" && outBreakMinutes > 300) newFlags.push("LONG_BREAK");
  if (type === "OUT" && outBreakOut && !outBreakIn) newFlags.push("BREAK_OPEN");
  const scheduledShiftVal = String((targetMatch && targetMatch.vals[17]) || "").trim().toLowerCase();
  if (type === "OUT" && scheduledShiftVal === "break" && !outBreakOut) newFlags.push("NO_BREAK_PUNCH");
  if (outCheckIn && outCheckOut && metrics.workMinutes > 720) newFlags.push("LONG_SHIFT");
  if (outCheckIn && outCheckOut && metrics.workMinutes >= 0 && metrics.workMinutes < 300) newFlags.push("SHORT_SHIFT");
  const auditFlag = mergeAuditFlags_(targetMatch && targetMatch.vals[15], newFlags);

  const rowValues = [
    targetRecId,
    targetDate,
    staffId,
    sanitizeFormula_(staffName),
    sanitizeFormula_(staffRole),
    outOutlet,
    outStatus,
    outCheckIn,
    outCheckOut,
    metrics.workMinutes,
    metrics.overtimeHours,
    clk.iso,
    sanitizeFormula_(preservedDeviceId),
    clk.iso,
    skewMins,
    sanitizeFormula_(auditFlag),
    sanitizeFormula_(geoNote || String((targetMatch && targetMatch.vals[16]) || "")),
    sanitizeFormula_(String((targetMatch && targetMatch.vals[17]) || "")),
    outBreakOut,
    outBreakIn,
    outBreakMinutes
  ];

  if (targetMatch) {
    attSh.getRange(targetMatch.rowNum, 1, 1, ATT_HEADERS.length).setValues([rowValues]);
  } else {
    attSh.appendRow(rowValues);
  }

  const auditVerb = type === "IN"
    ? "Checked IN "
    : (type === "BREAK_OUT" ? "Break OUT " : (type === "BREAK_IN" ? "Break IN " : "Checked OUT "));
  const breakSuffix = type === "BREAK_IN" ? " (" + outBreakMinutes + "m break)" : "";
  const refId = appendAudit_(ss, {
    action: "PUNCH_" + type,
    staffId,
    staffName,
    outlet: outOutlet,
    result: "OK",
    details: auditVerb + clk.timeStr + breakSuffix + (isOvernight ? " (closed " + targetDate + ")" : "") + (auditFlag ? " [" + auditFlag + "]" : ""),
    deviceId,
    geoNote
  });

  const record = {
    RecordID: targetRecId,
    Date: targetDate,
    StaffID: staffId,
    StaffName: staffName,
    Role: staffRole,
    Outlet: outOutlet,
    Status: outStatus,
    CheckIn: outCheckIn,
    CheckOut: outCheckOut,
    WorkMinutes: metrics.workMinutes,
    OvertimeHours: metrics.overtimeHours,
    UpdatedAt: clk.iso,
    DeviceID: preservedDeviceId,
    ServerTimestamp: clk.iso,
    ClockSkewMins: skewMins,
    AuditFlag: auditFlag,
    GeoNote: rowValues[16],
    Shift: rowValues[17],
    BreakOut: outBreakOut,
    BreakIn: outBreakIn,
    BreakMinutes: outBreakMinutes
  };

  // HR Strict First-Punch Auto-Bind: if employee has no bound phone yet and passed
  // every guard (active staff, PIN, Outlet QR, GPS, OFF-day) on a personal device, bind it now.
  let autoBoundDevice = "";
  if (!assignedDeviceId && !isSharedKioskDevice && normDeviceId && /^DEV-[A-Z0-9]{3,20}$/.test(normDeviceId)) {
    staffSh.getRange(1, 1, 1, STAFF_HEADERS.length).setValues([STAFF_HEADERS]);
    const devColIdx = STAFF_HEADERS.indexOf("DeviceID") + 1;
    const allStaffVals = staffSh.getLastRow() > 1 ? staffSh.getRange(2, 1, staffSh.getLastRow() - 1, STAFF_HEADERS.length).getValues() : [];
    for (let sIdx = 0; sIdx < allStaffVals.length; sIdx++) {
      if (String(allStaffVals[sIdx][0] || "").trim() === staffId) {
        staffSh.getRange(sIdx + 2, devColIdx, 1, 1).setValues([[sanitizeFormula_(normDeviceId)]]);
        autoBoundDevice = normDeviceId;
        appendAudit_(ss, {
          action: "DEVICE_AUTO_BOUND",
          staffId,
          staffName,
          outlet: outOutlet,
          result: "OK",
          details: "Auto-bound phone " + normDeviceId + " on first valid " + type + " punch.",
          deviceId: normDeviceId,
          geoNote
        });
        break;
      }
    }
  }

  return jsonOut_({
    ok: true,
    refId,
    record,
    autoBoundDevice,
    isOvernight,
    serverDate: clk.dateStr,
    serverTime: clk.timeStr,
    serverWeekday: clk.weekday
  });
}

function saveConfigValue_(sh, key, value, updatedAt) {
  if (!key) return;
  const safeKey = sanitizeFormula_(key);
  const safeVal = sanitizeConfigCell_(value);
  const lastRow = sh.getLastRow();
  const incomingMs = Date.parse(updatedAt) || 0;
  if (lastRow > 1) {
    const data = sh.getRange(2, 1, lastRow - 1, CONFIG_HEADERS.length).getValues();
    for (let i = 0; i < data.length; i++) {
      if (String(data[i][0]) === key) {
        const curMs = Date.parse(data[i][2] || "") || 0;
        if (incomingMs === 0 || incomingMs >= curMs) {
          sh.getRange(i + 2, 1, 1, CONFIG_HEADERS.length).setValues([[safeKey, safeVal, updatedAt]]);
        }
        return;
      }
    }
  }
  sh.appendRow([safeKey, safeVal, updatedAt]);
}

function upsertAttendanceRows_(sh, records, isAdminEdit) {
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
          updatedAtMs: Date.parse(data[i][11] || "") || 0,
          skewMins: Number(data[i][14]) || 0,
          auditFlag: String(data[i][15] || ""),
          shift: String(data[i][17] || ""),
          breakOut: normalizeTimeCell_(data[i][18]),
          breakIn: normalizeTimeCell_(data[i][19]),
          breakMinutes: Number(data[i][20]) || 0
        };
      }
    }
  }

  const serverIso = new Date().toISOString();
  const serverMs = Date.parse(serverIso) || 0;
  const toAppend = [];
  records.forEach(r => {
    if (!r || !r.RecordID) return;
    const match = existingMap[String(r.RecordID)];
    const skipSkew = isAdminEdit === true || r.SkipClockSkew === true;
    let skewMins = match ? match.skewMins : (Number(r.ClockSkewMins) || 0);
    let autoFlag = "";
    if (!skipSkew && r.ClientTimeISO) {
      const clientMs = Date.parse(String(r.ClientTimeISO)) || serverMs;
      skewMins = Math.round((serverMs - clientMs) / 60000);
      if (Math.abs(skewMins) > 5) autoFlag = "CLOCK_MISMATCH";
    }
    const existingFlag = r.AuditFlag !== undefined ? String(r.AuditFlag || "") : (match ? match.auditFlag : "");
    const auditFlag = mergeAuditFlags_(existingFlag, autoFlag ? [autoFlag] : []);
    const shiftVal = r.Shift !== undefined ? String(r.Shift || "") : (match ? match.shift : "");
    const breakOutVal = r.BreakOut !== undefined ? normalizeTimeCell_(r.BreakOut) : (match ? match.breakOut : "");
    const breakInVal = r.BreakIn !== undefined ? normalizeTimeCell_(r.BreakIn) : (match ? match.breakIn : "");
    const breakMinsVal = (breakOutVal && breakInVal)
      ? computeBreakMinutes_(breakOutVal, breakInVal)
      : (r.BreakMinutes !== undefined ? (Number(r.BreakMinutes) || 0) : (match ? match.breakMinutes : 0));
    const rowValues = [
      sanitizeFormula_(String(r.RecordID)),
      sanitizeFormula_(String(r.Date || "")),
      sanitizeFormula_(String(r.StaffID || "")),
      sanitizeFormula_(String(r.StaffName || "")),
      sanitizeFormula_(String(r.Role || "")),
      sanitizeFormula_(String(r.Outlet || "")),
      sanitizeFormula_(String(r.Status || "")),
      sanitizeFormula_(String(r.CheckIn || "")),
      sanitizeFormula_(String(r.CheckOut || "")),
      Number(r.WorkMinutes) || 0,
      Number(r.OvertimeHours) || 0,
      String(r.UpdatedAt || serverIso),
      sanitizeFormula_(String(r.DeviceID || "")),
      serverIso,
      skewMins,
      sanitizeFormula_(auditFlag),
      sanitizeFormula_(String(r.GeoNote || "")),
      sanitizeFormula_(shiftVal),
      sanitizeFormula_(breakOutVal),
      sanitizeFormula_(breakInVal),
      breakMinsVal
    ];
    const incomingMs = Date.parse(rowValues[11]) || 0;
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

function randomizeStaffPins_(sh) {
  const rows = sheetToObjects_(sh);
  if (!rows.length) return [];
  const used = {};
  const genUnique = () => {
    for (let tries = 0; tries < 500; tries++) {
      const p = randomPin4_();
      if (!used[p]) {
        used[p] = true;
        return p;
      }
    }
    return randomPin4_();
  };
  const outValues = rows.map(r => {
    const newPin = genUnique();
    return [
      sanitizeFormula_(String(r.StaffID || "")),
      sanitizeFormula_(String(r.Name || "")),
      sanitizeFormula_(String(r.Role || "")),
      r.Salary !== undefined && r.Salary !== null ? sanitizeFormula_(String(r.Salary)) : "",
      newPin,
      r.Active !== false && String(r.Active).toLowerCase() !== "false",
      sanitizeFormula_(String(r.BankHolder || "")),
      sanitizeFormula_(String(r.BankName || "")),
      sanitizeFormula_(String(r.AccountNo || "")),
      sanitizeFormula_(String(r.IFSC || "")),
      sanitizeFormula_(String(r.Branch || "")),
      sanitizeFormula_(String(r.UPI || "")),
      isExcludedFromRoster_(r.Name) ? "" : sanitizeFormula_(String(r.WeekOff || "")),
      sanitizeFormula_(String(r.DeviceID || "").trim().toUpperCase()),
      isKioskOnlyStaff_(r),
      isExcludedFromRoster_(r.Name) ? "" : sanitizeFormula_(String(r.Shift || "")),
      isExcludedFromRoster_(r.Name) ? 0 : Math.max(0, Math.min(31, Number(r.LeaveAllowance) || 0))
    ];
  });
  sh.getRange(1, 1, 1, STAFF_HEADERS.length).setValues([STAFF_HEADERS]);
  sh.getRange(2, 5, outValues.length, 1).setNumberFormat("@");
  sh.getRange(2, 9, outValues.length, 1).setNumberFormat("@");
  sh.getRange(2, 1, outValues.length, STAFF_HEADERS.length).setValues(outValues);
  return sheetToObjects_(sh);
}

function replaceStaffRows_(sh, staff) {
  if (!Array.isArray(staff) || !staff.length) return;
  const rows = staff.map(s => [
    sanitizeFormula_(String(s.id || "")),
    sanitizeFormula_(String(s.name || "")),
    sanitizeFormula_(String(s.role || "")),
    s.salary !== undefined && s.salary !== null ? sanitizeFormula_(String(s.salary)) : "",
    sanitizeFormula_(String(s.pin || "")),
    s.active !== false,
    sanitizeFormula_(String(s.bankHolder || (s.bank && s.bank.holderName) || "")),
    sanitizeFormula_(String(s.bankName || (s.bank && s.bank.bankName) || "")),
    sanitizeFormula_(String(s.accountNo || (s.bank && s.bank.accountNo) || "")),
    sanitizeFormula_(String(s.ifsc || (s.bank && s.bank.ifsc) || "")),
    sanitizeFormula_(String(s.branch || (s.bank && s.bank.branch) || "")),
    sanitizeFormula_(String(s.upiId || (s.bank && s.bank.upiId) || "")),
    isExcludedFromRoster_(s.name) ? "" : sanitizeFormula_(String(s.weekOff || "")),
    sanitizeFormula_(String(s.deviceId || s.DeviceID || "").trim().toUpperCase()),
    isKioskOnlyStaff_(s),
    isExcludedFromRoster_(s.name) ? "" : sanitizeFormula_(String(s.shift || "")),
    isExcludedFromRoster_(s.name) ? 0 : Math.max(0, Math.min(31, Number(s.leaveAllowance) || 0))
  ]);
  sh.getRange(1, 1, 1, STAFF_HEADERS.length).setValues([STAFF_HEADERS]);
  if (sh.getLastRow() > 1) {
    sh.getRange(2, 1, sh.getLastRow() - 1, STAFF_HEADERS.length).clearContent();
  }
  sh.getRange(2, 5, rows.length, 1).setNumberFormat("@");
  sh.getRange(2, 9, rows.length, 1).setNumberFormat("@");
  sh.getRange(2, 1, rows.length, STAFF_HEADERS.length).setValues(rows);
}
