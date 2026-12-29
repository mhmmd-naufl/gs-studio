/**
 * gas-studio — kerangka trigger Apps Script (onEdit / time-driven)
 * Pola: simpan data dulu, proses AI belakangan, cegah dobel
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
  if (secret.length <= visible * 2) return "*".repeat(secret.length);
  return secret.slice(0, visible) + "…" + secret.slice(-visible);
}

// Kunci per sumber (mencegah proses dobel)
function isLocked_(key) {
  const lock = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("lock");
  if (!lock) return false;
  const values = lock.getDisplayValues();
  for (let i = 1; i < values.length; i++) {
    if (values[i][0] === key) {
      const ts = Number(values[i][2]);
      // Lock kadaluarsa setelah 5 menit (tune sesuai kebutuhan)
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
  const values = lock.getDisplayValues();
  for (let i = 1; i < values.length; i++) {
    if (values[i][0] === key) {
      lock.getRange(i, 2, 1, 2).setValues([[String(Date.now()), String(Date.now())]]);
      return;
    }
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
// onEdit: proses sel tertentu
// ─────────────────────────────────────────

/**
 * Dipanggil otomatis saat user edit sheet.
 * Struktur sheet "data":
 *   A: timestamp  B: chat_id/sumber  C: input  D: status  E: ai_output  F: error
 */
function onEdit(e) {
  const range = e.range;
  const sheet = range.getSheet();
  if (sheet.getName() !== "data") return;

  // Hanya proses kolom C (input) dan baris yang baru diisi
  const col = range.getColumn();
  const row = range.getRow();
  if (col !== 3 || row < 2) return;

  const key = "edit_" + row;
  if (isLocked_(key)) return;
  setLock_(key);

  try {
    const input = range.getValue();
    if (!input) { clearLock_(key); return; }

    // 1. Simpan (kolom D = status "menunggu_ai")
    sheet.getRange(row, 4).setValue("menunggu_ai");

    // 2. Proses AI (bisa lambat)
    const result = callAi_(input);

    // 3. Update hasil
    sheet.getRange(row, 4).setValue("selesai");
    sheet.getRange(row, 5).setValue(result);

  } catch (err) {
    sheet.getRange(row, 4).setValue("gagal");
    sheet.getRange(row, 6).setValue(String(err.message).slice(0, 300));
  } finally {
    clearLock_(key);
  }
}

// ─────────────────────────────────────────
// Time-driven: backfill baris "menunggu_ai" yang belum diproses
// ─────────────────────────────────────────

/**
 * Jalankan tiap 5–10 menit. Proses semua baris status "menunggu_ai"
 * yang belum diproses (misal karena onEdit-nya error).
 */
function backfillWaitingAi() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("data");
  if (!sheet) return;

  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return;

  const statusCol = sheet.getRange(2, 4, lastRow - 1, 1).getValues();
  let processed = 0;

  for (let i = 0; i < statusCol.length; i++) {
    if (statusCol[i][0] === "menunggu_ai") {
      const rowNum = i + 2;
      const key = "backfill_" + rowNum;
      if (isLocked_(key)) continue;
      setLock_(key);

      try {
        const input = sheet.getRange(rowNum, 3).getValue();
        const result = callAi_(input);
        sheet.getRange(rowNum, 4).setValue("selesai");
        sheet.getRange(rowNum, 5).setValue(result);
        processed++;
      } catch (err) {
        sheet.getRange(rowNum, 4).setValue("gagal");
        sheet.getRange(rowNum, 6).setValue(String(err.message).slice(0, 300));
      } finally {
        clearLock_(key);
      }

      // Batasi 20 baris per run (5 menit limit Apps Script)
      if (processed >= 20) break;
    }
  }

  if (processed > 0) console.log("Backfill: " + processed + " baris diproses");
}

// ─────────────────────────────────────────
// AI (opsional) — salin dari bot.gs, sesuaikan
// ─────────────────────────────────────────

function callAi_(prompt) {
  const apiKey = getProp_("OPENROUTER_API_KEY");
  if (!apiKey) return "[AI tak diaktifkan] " + prompt;

  const model = getProp_("AI_MODEL") || "openai/gpt-4o-mini";
  const res = UrlFetchApp.fetch(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      method: "POST",
      contentType: "application/json",
      headers: { "Authorization": "Bearer " + apiKey },
      payload: JSON.stringify({
        model: model,
        messages: [{ role: "user", content: prompt }]
      }),
      muteHttpExceptions: true
    }
  );
  const parsed = JSON.parse(res.getContentText());
  if (res.getResponseCode() !== 200) {
    throw new Error("AI error (token tersamarkan: " + mask_(apiKey) + ")");
  }
  return parsed.choices[0].message.content;
}
