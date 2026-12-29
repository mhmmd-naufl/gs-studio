/**
 * gas-studio — skrip diagnosis
 * Jalankan di Apps Script, salin output-nya ke chat untuk mode Doctor.
 *
 * Output: JSON berisi log runtime terakhir, kunci properties (nilainya
 * disamarkan), status trigger, dan sampel data. Token tidak pernah
 * tampil penuh.
 */

function diagnose() {
  const out = {
    timestamp: new Date().toISOString(),
    scriptProperties: {},
    triggers: [],
    sheets: {},
    logTail: []
  };

  // ── Script Properties: hanya kunci + nilai tersamarkan ──
  const props = PropertiesService.getScriptProperties().getProperties();
  const SECRET_KEYS = [
    "TELEGRAM_BOT_TOKEN",
    "OPENROUTER_API_KEY",
    "GEMINI_API_KEY",
    "TELEGRAM_BOT_TOKEN_BACKUP"
  ];
  Object.keys(props).forEach(function (k) {
    const val = props[k];
    if (SECRET_KEYS.indexOf(k) !== -1) {
      out.scriptProperties[k] = mask_(val, 4);
    } else {
      // Kunci non-secret (misal AI_MODEL, SHEET_ID) boleh tampil,
      // tapi truncate untuk jaga-jaga
      out.scriptProperties[k] = String(val).slice(0, 80);
    }
  });

  // ── Trigger aktif ──
  const triggers = ScriptApp.getProjectTriggers();
  out.triggers = triggers.map(function (t) {
    return {
      function: t.getHandlerFunction(),
      type: triggerType_(t),
      lastRun: t.getLastRunTime ? new Date(t.getLastRunTime()).toISOString() : "n/a"
    };
  });

  // ── Sampel data sheet ──
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (ss) {
    ["data", "lock"].forEach(function (name) {
      const sh = ss.getSheetByName(name);
      if (!sh) {
        out.sheets[name] = "tidak ditemukan";
        return;
      }
      const lastRow = sh.getLastRow();
      const cols = Math.min(sh.getLastColumn(), 6);
      const sampleRows = Math.min(lastRow, 5);
      out.sheets[name] = {
        lastRow: lastRow,
        lastRows: lastRow > 0
          ? sh.getRange(Math.max(1, lastRow - sampleRows + 1), 1,
              Math.min(sampleRows, lastRow) || 1, Math.max(cols, 1)).getValues()
          : []
      };
    });
  }

  // ── Log runtime terakhir (via StackDriver tidak tersedia di Apps Script,
  //    jadi ambil dari console yang disimpan di sheet log, kalau ada) ──
  const logSheet = ss ? ss.getSheetByName("log") : null;
  if (logSheet) {
    const lastRow = logSheet.getLastRow();
    if (lastRow > 0) {
      out.logTail = logSheet.getRange(1, 1, Math.min(lastRow, 10), 3).getValues();
    }
  } else {
    out.logTail = "sheet 'log' tidak ada — tambahkan untuk capture console";
  }

  // ── Output: log + kembalikan JSON string ──
  const json = JSON.stringify(out, null, 2);
  console.log(json);
  return json;
}

function triggerType_(t) {
  try {
    // getEventType tersedia pada semua trigger
    return t.getEventType();
  } catch (e) {
    return "time_based";
  }
}

function mask_(secret, visible) {
  visible = visible || 4;
  if (!secret) return "[kosong]";
  const s = String(secret);
  if (s.length <= visible * 2) return "*".repeat(s.length);
  return s.slice(0, visible) + "…" + s.slice(-visible);
}

/**
 * Opsional: capture log ke sheet untuk dipakai diagnose.
 * Tambah sheet "log" dengan kolom: timestamp | level | message
 */
function logToSheet_(level, message) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName("log");
  if (!sh) {
    sh = ss.insertSheet("log");
    sh.appendRow(["timestamp", "level", "message"]);
  }
  sh.appendRow([new Date(), level, String(message).slice(0, 500)]);
}
