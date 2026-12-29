/**
 * gas-studio — kerangka bot Telegram (polling)
 * 
 * Cara pakai:
 * 1. Salin ke Code.gs di Apps Script
 * 2. Isi Script Properties: TELEGRAM_BOT_TOKEN, SHEET_ID (opsional),
 *    OPENROUTER_API_KEY + AI_MODEL (opsional)
 * 3. Buat trigger time-driven: tiap 1 menit, fungsi handleUpdates_
 * 4. Sheet "data" dan "lock" dibuat otomatis saat setup
 */

// ─────────────────────────────────────────
// Setup
// ─────────────────────────────────────────

function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss.getSheetByName("data")) {
    ss.insertSheet("data")
      .appendRow(["timestamp", "chat_id", "user_input", "status", "ai_output", "error"]);
  }
  if (!ss.getSheetByName("lock")) {
    ss.insertSheet("lock").appendRow(["chat_id", "last_update_id", "last_processed_at"]);
  }
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty("LAST_UPDATE_ID")) {
    props.setProperty("LAST_UPDATE_ID", "0");
  }
  Logger.log("Setup selesai. Cek Script Properties sudah diisi.");
}

// ─────────────────────────────────────────
// Helper secret (selalu disamarkan)
// ─────────────────────────────────────────

function getProp_(key) {
  return PropertiesService.getScriptProperties().getProperty(key);
}

function requireProp_(key) {
  const val = getProp_(key);
  if (!val) throw new Error("Script Property '" + key + "' belum diisi");
  return val;
}

function mask_(secret, visible) {
  visible = visible || 4;
  if (!secret) return "[kosong]";
  if (secret.length <= visible * 2) return "*".repeat(secret.length);
  return secret.slice(0, visible) + "…" + secret.slice(-visible);
}

// ─────────────────────────────────────────
// Telegram API
// ─────────────────────────────────────────

function tg_(method, body) {
  const token = requireProp_("TELEGRAM_BOT_TOKEN");
  const url = "https://api.telegram.org/bot" + token + "/" + method;
  const options = {
    method: "POST",
    contentType: "application/json",
    payload: JSON.stringify(body || {}),
    muteHttpExceptions: true
  };
  const res = UrlFetchApp.fetch(url, options);
  const parsed = JSON.parse(res.getContentText());

  // Backoff otomatis untuk error 429 (rate limit)
  if (parsed.ok === false && res.getResponseCode() === 429) {
    const retryAfter = parsed.error_parameters && parsed.error_parameters.retry_after
      ? parsed.error_parameters.retry_after : 5;
    Logger.log("429 rate limit, backoff " + retryAfter + " detik");
    Utilities.sleep(retryAfter * 1000 + 1000); // retry_after + 1 detik
    // Retry sekali
    const retryRes = UrlFetchApp.fetch(url, options);
    const retryParsed = JSON.parse(retryRes.getContentText());
    if (!retryParsed.ok) {
      throw new Error("Telegram 429 (retry gagal): " +
        mask_(JSON.stringify(retryParsed.description || "")));
    }
    return retryParsed.result;
  }

  if (!parsed.ok) {
    const errMsg = JSON.stringify(parsed.description || "").replace(token, mask_(token));
    throw new Error("Telegram API error: " + errMsg +
      " | status=" + res.getResponseCode());
  }
  return parsed.result;
}

// ─────────────────────────────────────────
// Dedup: kunci pesan per chat
// ─────────────────────────────────────────

function getLockRow_(chatId) {
  const lock = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("lock");
  const values = lock.getDisplayValues(); // string
  for (let i = 1; i < values.length; i++) {
    if (values[i][0] === String(chatId)) return i;
  }
  return 0;
}

function isProcessedUpdate_(chatId, updateId) {
  const row = getLockRow_(chatId);
  if (row === 0) return false; // belum pernah
  const lastId = Number(SpreadsheetApp.getActiveSpreadsheet()
    .getSheetByName("lock").getRange(row, 2).getValue());
  return updateId <= lastId;
}

function markProcessed_(chatId, updateId) {
  const lock = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("lock");
  const row = getLockRow_(chatId);
  if (row === 0) {
    lock.appendRow([chatId, updateId, new Date()]);
  } else {
    lock.getRange(row, 2, 1, 2).setValues([[updateId, new Date()]]);
  }
}

// ─────────────────────────────────────────
// Simpan data dulu, AI belakangan
// ─────────────────────────────────────────

function saveData_(chatId, userText) {
  const data = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("data");
  data.appendRow([new Date(), chatId, userText, "baru", "", ""]);
}

function updateAiResult_(chatId, timestamp, output, status) {
  const data = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("data");
  const rows = data.getLastRow();
  // Cari baris berdasarkan chat_id + timestamp
  const values = data.getRange(2, 1, rows - 1, data.getLastColumn()).getValues();
  for (let i = values.length - 1; i >= 0; i--) {
    if (String(values[i][1]) === String(chatId) &&
        values[i][0].getTime() === timestamp.getTime()) {
      data.getRange(i + 2, 4).setValue(status);
      data.getRange(i + 2, 5).setValue(output);
      return;
    }
  }
  Logger.log("Baris data tak ditemukan untuk update (chat=" + chatId + ")");
}

// ─────────────────────────────────────────
// AI (opsional)
// ─────────────────────────────────────────

function callAi_(prompt) {
  const apiKey = getProp_("OPENROUTER_API_KEY");
  if (!apiKey) {
    // Kalau tak ada API key, kembalikan pola default
    return "[AI tak diaktifkan] " + prompt;
  }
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
    throw new Error("AI error: " + mask_(JSON.stringify(parsed.error || parsed)));
  }
  return parsed.choices[0].message.content;
}

// ─────────────────────────────────────────
// Handler utama
// ─────────────────────────────────────────

function handleUpdates_() {
  const lastId = Number(getProp_("LAST_UPDATE_ID") || "0");
  const updates = tg_("getUpdates", {
    offset: lastId + 1,
    limit: 50,
    timeout: 0 // short polling
  });

  if (!updates || !updates.length) return;

  updates.forEach(function (u) {
    const msg = u.message;
    if (!msg) return; // hanya proses message
    const chatId = msg.chat.id;
    const text = msg.text || "";
    const updateId = u.update_id;

    // Dedup: kunci SEBELUM proses
    if (isProcessedUpdate_(chatId, updateId)) return;
    markProcessed_(chatId, updateId);

    // Simpan dulu
    const ts = new Date();
    saveData_(chatId, text);

    let aiOutput;
    try {
      aiOutput = callAi_(text);
      updateAiResult_(chatId, ts, aiOutput, "selesai");
    } catch (e) {
      updateAiResult_(chatId, ts, "", "gagal");
      aiOutput = "Maaf, terjadi error saat memproses. Coba lagi nanti.";
    }

    // Kirim balasan
    try {
      tg_("sendMessage", { chat_id: chatId, text: aiOutput });
    } catch (e) {
      Logger.log("Gagal kirim: " + e.message);
    }
  });

  // Simpan LAST_UPDATE_ID setelah semua sukses
  const newLast = updates[updates.length - 1].update_id;
  PropertiesService.getScriptProperties().setProperty("LAST_UPDATE_ID", String(newLast));
}

// Trigger: bikin time-driven tiap 1 menit, fungsi handleUpdates_
// (atau Web App untuk webhook — lihat references/telegram.md)
