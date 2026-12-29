/**
 * gas-studio — template automasi Gmail
 * Pola: save-dulu, dedup, Logger.log, Script Properties
 */

// ─────────────────────────────────────────
// Helper
// ─────────────────────────────────────────

function getProp_(key) {
  return PropertiesService.getScriptProperties().getProperty(key);
}

function mask_(secret, visible) {
  visible = visible || 4;
  if (!secret) return "[kosong]";
  const s = String(secret);
  if (s.length <= visible * 2) return "*".repeat(s.length);
  return s.slice(0, visible) + "…" + s.slice(-visible);
}

// Kunci per operasi
function isLocked_(key) {
  const lock = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("lock");
  if (!lock) return false;
  const values = lock.getDisplayValues();
  for (let i = 1; i < values.length; i++) {
    if (values[i][0] === key) {
      const ts = Number(values[i][2]);
      return Date.now() - ts < 5 * 60 * 1000;
    }
  }
  return false;
}

function setLock_(key) {
  let lock = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("lock");
  if (!lock) {
    lock = SpreadsheetApp.getActiveSpreadsheet().insertSheet("lock");
    lock.appendRow(["key", "value", "ts"]);
  }
  lock.appendRow([key, "", String(Date.now())]);
}

function clearLock_(key) {
  const lock = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("lock");
  if (!lock) return;
  const values = lock.getDisplayValues();
  for (let i = 1; i < values.length; i++) {
    if (values[i][0] === key) {
      lock.deleteRow(i + 1);
      return;
    }
  }
}

// ─────────────────────────────────────────
// Gmail: baca inbox ke sheet
// ─────────────────────────────────────────

/**
 * Baca N email terbaru dari inbox, simpan ke sheet "email".
 * Struktur sheet "email":
 *   A: timestamp   B: id_email   C: from   D: subject   E: status
 *
 * Trigger: time-driven, fungsi fetchInbox_()
 */
function fetchInbox_() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("email");
  if (!sheet) {
    sheet = SpreadsheetApp.getActiveSpreadsheet().insertSheet("email");
    sheet.appendRow(["timestamp", "id_email", "from", "subject", "status"]);
  }

  const count = Number(getProp_("GMAIL_FETCH_COUNT") || "10");
  const threadList = GmailApp.getInbox().getThreads(count);
  let newCount = 0;

  threadList.forEach(function (thread) {
    const msg = thread.getMessage(0);
    const emailId = msg.getId();
    const key = "mail_" + emailId;

    // Dedup: cek apakah email sudah pernah disimpan
    if (isLocked_(key)) return;

    // Simpan dulu
    sheet.appendRow([new Date(), emailId, msg.getFrom(), msg.getSubject(), "baru"]);
    setLock_(key);
    newCount++;
  });

  if (newCount > 0) {
    Logger.log("Fetch inbox: " + newCount + " email baru");
  }
}

// ─────────────────────────────────────────
// Gmail: kirim email dari sheet
// ─────────────────────────────────────────

/**
 * Kirim email dari sheet "email_out".
 * Struktur sheet "email_out":
 *   A: to   B: cc   C: subject   D: body   E: status   F: timestamp
 *
 * PENTING: Konfirmasi ke user sebelum kirim massal!
 * Kalau jumlah email > 10, minta konfirmasi dulu.
 */
function sendEmails_() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("email_out");
  if (!sheet) {
    Logger.log("Sheet 'email_out' tidak ditemukan");
    return;
  }

  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return;

  const values = sheet.getRange(2, 1, lastRow - 1, 6).getValues();
  const pending = values.filter(function (row) {
    return String(row[4]).toLowerCase() === "baru";
  });

  // Konfirmasi massal
  if (pending.length > 10) {
    Logger.log("Perlu kirim " + pending.length + " email. Hentikan — minta konfirmasi ke user.");
    return;
  }

  pending.forEach(function (row, i) {
    const rowNum = i + 2;
    const key = "send_" + row[0] + "_" + row[2];

    if (isLocked_(key)) return;
    setLock_(key);

    try {
      const to = String(row[0] || "");
      const cc = String(row[1] || "");
      const subject = String(row[2] || "");
      const body = String(row[3] || "");

      if (!to || !subject) {
        throw new Error("To/subject kosong di baris " + rowNum);
      }

      const options = {};
      if (cc) options.ccRecipient = cc;
      GmailApp.sendEmail(to, subject, body, options);

      sheet.getRange(rowNum, 5).setValue("kirim");
      sheet.getRange(rowNum, 6).setValue(new Date());
      Logger.log("Email dikirim ke: " + to);
    } catch (err) {
      sheet.getRange(rowNum, 5).setValue("gagal");
      Logger.log("Gagal kirim email: " + err.message);
    } finally {
      clearLock_(key);
    }
  });
}
