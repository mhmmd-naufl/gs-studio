/**
 * gas-studio — template automasi Google Calendar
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

// Kunci per operasi (cegah dobel)
function isLocked_(key) {
  const lock = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("lock");
  if (!lock) return false;
  const values = lock.getDisplayValues();
  for (let i = 1; i < values.length; i++) {
    if (values[i][0] === key) {
      const ts = Number(values[i][2]);
      return Date.now() - ts < 5 * 60 * 1000; // 5 menit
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
// Calendar: buat event dari sheet
// ─────────────────────────────────────────

/**
 * Baca baris dari sheet "events" dan buat event di Calendar.
 * Struktur sheet "events":
 *   A: judul   B: start (ISO 8601)   C: end (ISO 8601)
 *   D: location   E: description   F: status (baru/selesai/gagal)
 *
 * Trigger: time-driven tiap 10 menit, fungsi processEvents_()
 */
function processEvents_() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("events");
  if (!sheet) {
    Logger.log("Sheet 'events' tidak ditemukan");
    return;
  }
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return;

  const calId = getProp_("CALENDAR_ID");
  const cal = calId ? CalendarApp.getCalendarById(calId) : CalendarApp.getCalendars()[0];
  if (!cal) {
    Logger.log("Calendar tidak ditemukan. Isi CALENDAR_ID di Script Properties.");
    return;
  }

  const values = sheet.getRange(2, 1, lastRow - 1, 6).getValues();
  let count = 0;

  values.forEach(function (row, i) {
    const status = String(row[5]).toLowerCase();
    if (status !== "baru") return; // hanya proses baris baru

    const key = "event_" + (i + 2);
    if (isLocked_(key)) return;
    setLock_(key);

    try {
      const title = String(row[0] || "Event tanpa judul");
      const start = parseDate_(row[1]);
      const end = parseDate_(row[2]);
      const location = String(row[3] || "");
      const desc = String(row[4] || "");

      const event = cal.createEvent(title, start, end, {
        location: location,
        description: desc
      });

      sheet.getRange(i + 2, 6).setValue("selesai");
      sheet.getRange(i + 2, 7).setValue(event.getId());
      count++;
      Logger.log("Event dibuat: " + title + " (" + event.getId() + ")");
    } catch (err) {
      sheet.getRange(i + 2, 6).setValue("gagal");
      sheet.getRange(i + 2, 8).setValue(String(err.message).slice(0, 300));
      Logger.log("Gagal buat event baris " + (i + 2) + ": " + err.message);
    } finally {
      clearLock_(key);
    }
  });

  if (count > 0) Logger.log("Proses selesai: " + count + " event dibuat");
}

function parseDate_(val) {
  if (val instanceof Date) return val;
  return new Date(String(val));
}

// ─────────────────────────────────────────
// Calendar: hapus event berdasarkan sheet
// ─────────────────────────────────────────

/**
 * Hapus event dari sheet "events" di kolom G (event_id).
 * Status harus "hapus" di kolom F.
 * PENTING: Konfirmasi ke user sebelum jalan (hapus data).
 */
function deleteEvents_() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("events");
  if (!sheet) return;

  const calId = getProp_("CALENDAR_ID");
  const cal = calId ? CalendarApp.getCalendarById(calId) : CalendarApp.getCalendars()[0];

  const lastRow = sheet.getLastRow();
  const values = sheet.getRange(2, 1, Math.max(lastRow - 1, 1), 8).getValues();

  values.forEach(function (row, i) {
    const status = String(row[5]).toLowerCase();
    const eventId = String(row[6] || "");
    if (status === "hapus" && eventId) {
      const event = cal.getEvent(eventId);
      if (event) {
        event.removeFromCalendar();
        sheet.getRange(i + 2, 6).setValue("dihapus");
        Logger.log("Event dihapus: " + eventId);
      }
    }
  });
}
