/**
 * gas-studio — template webhook (Apps Script Web App)
 * 
 * Cara pakai:
 * 1. Salin ke Code.gs di Apps Script
 * 2. Deploy sebagai Web App:
 *    - Access: "Anyone" (tanpa auth) — WAJIB untuk webhook
 *    - Execute as: "Me"
 * 3. Salin URL Web App ke Script Properties: WEBHOOK_URL
 * 4. Set webhook dari bot:
 *    setWebhook({ url: WEBHOOK_URL })
 * 5. Cek status: webhookInfo()
 *
 * Keamanan:
 * - Validasi chat_id sebelum proses (lihat isAllowedChat_)
 * - Proses cepat di handler, AI dipanggil terpisah (lihat trigger.gs backfill)
 */

// ─────────────────────────────────────────
// Helper (sama dengan bot.gs)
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
  const s = String(secret);
  if (s.length <= visible * 2) return "*".repeat(s.length);
  return s.slice(0, visible) + "…" + s.slice(-visible);
}

// ─────────────────────────────────────────
// Handler Web App
// ─────────────────────────────────────────

/**
 * Dipanggil otomatis oleh Web App saat menerima POST dari Telegram.
 * Balas JSON cepat, proses AI terpisah (lihat trigger.gs).
 */
function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    const msg = body.message;
    const chatId = msg && msg.chat ? msg.chat.id : null;
    const text = msg && msg.text ? msg.text : null;

    // Validasi chat
    if (!chatId) {
      return json_({ ok: false, error: "no chat_id" });
    }
    if (getProp_("ALLOWED_CHAT_IDS") && !isAllowedChat_(chatId)) {
      return json_({ ok: false, error: "chat_id tidak diizinkan" });
    }

    // Kunci pesan
    if (isProcessedUpdate_(chatId, updateId)) {
      return json_({ ok: true, dedup: true });
    }
    markProcessed_(chatId, updateId);

    // Simpan dulu, AI belakangan
    const ts = new Date();
    saveData_(chatId, text, updateId, ts);

    // Kirim ack cepat (Telegram tunggu respons < 60 detik)
    // Proses AI di backfillWaitingAi (lihat trigger.gs)
    return json_({ ok: true, saved: true, status: "menunggu_ai" });
  } catch (err) {
    Logger.error("Webhook error: " + err.message);
    return json_({ ok: false, error: String(err.message).slice(0, 200) });
  }
}

function json_(obj) {
  return ContentService.createTextOutput(
    JSON.stringify(obj),
    ContentService.MimeType.APPLICATION_JSON
  );
}

// ─────────────────────────────────────────
// Validasi chat
// ─────────────────────────────────────────

function isAllowedChat_(chatId) {
  const allowed = getProp_("ALLOWED_CHAT_IDS") || "";
  if (!allowed) return true; // kosong = semua diizinkan
  return allowed.split(",").map(s => s.trim()).includes(String(chatId));
}

// ─────────────────────────────────────────
// Dedup (kunci pesan per chat)
// ─────────────────────────────────────────

function isProcessedUpdate_(chatId, updateId) {
  const lock = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("lock");
  if (!lock) return false;
  const values = lock.getDisplayValues();
  for (let i = 1; i < values.length; i++) {
    if (values[i][0] === String(chatId)) {
      const lastId = Number(values[i][1]);
      if (!isNaN(lastId)) return updateId <= lastId;
    }
  }
  return false;
}

function markProcessed_(chatId, updateId) {
  const lock = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("lock");
  if (!lock) {
    SpreadsheetApp.getActiveSpreadsheet()
      .insertSheet("lock")
      .appendRow(["chat_id", "last_update_id", "ts"]);
  }
  const values = lock.getDisplayValues();
  for (let i = 1; i < values.length; i++) {
    if (values[i][0] === String(chatId)) {
      lock.getRange(i, 2, 1, 2).setValues([[updateId, new Date()]]);
      return;
    }
  }
  lock.appendRow([chatId, updateId, new Date()]);
}

// ─────────────────────────────────────────
// Simpan data
// ─────────────────────────────────────────

function saveData_(chatId, userText, updateId, ts) {
  let sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("data");
  if (!sheet) {
    sheet = SpreadsheetApp.getActiveSpreadsheet().insertSheet("data");
    sheet.appendRow(["timestamp", "chat_id", "user_input", "status", "ai_output", "error", "update_id"]);
  }
  sheet.appendRow([ts, chatId, userText, "menunggu_ai", "", "", updateId]);
}

// ─────────────────────────────────────────
// Setup webhook (salin URL Web App ke Script Properties dulu)
// ─────────────────────────────────────────

function setupWebhook() {
  const url = requireProp_("WEBHOOK_URL");
  const token = requireProp_("TELEGRAM_BOT_TOKEN");
  
  const res = UrlFetchApp.fetch(
    "https://api.telegram.org/bot" + token + "/setWebhook",
    {
      method: "POST",
      contentType: "application/json",
      payload: JSON.stringify({ url: url })
    }
  );
  const parsed = JSON.parse(res.getContentText());
  if (!parsed.ok) {
    throw new Error("Gagal set webhook: " + parsed.description);
  }
  Logger.log("Webhook terpasang di: " + url);
  
  // Cek status
  const info = UrlFetchApp.fetch(
    "https://api.telegram.org/bot" + token + "/webhookInfo"
  );
  Logger.log("webhookInfo: " + info.getContentText());
}

function checkWebhook() {
  const token = requireProp_("TELEGRAM_BOT_TOKEN");
  const res = UrlFetchApp.fetch(
    "https://api.telegram.org/bot" + token + "/webhookInfo"
  );
  const parsed = JSON.parse(res.getContentText());
  Logger.log(JSON.stringify(parsed, null, 2));
  return parsed;
}

function removeWebhook() {
  const token = requireProp_("TELEGRAM_BOT_TOKEN");
  UrlFetchApp.fetch(
    "https://api.telegram.org/bot" + token + "/deleteWebhook",
    { method: "POST" }
  );
  Logger.log("Webhook dihapus");
}
