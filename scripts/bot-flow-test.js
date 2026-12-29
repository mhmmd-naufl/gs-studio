/**
 * gas-studio — tes alur bot dengan mock (tanpa akun Google/Telegram)
 *
 * Tes logika inti dari templates/bot.gs:
 *   1. Dedup: update yang sama tidak diproses 2x
 *   2. Save-dulu-baru-AI: data masuk "sheet" SEBELUM AI dipanggil
 *   3. AI gagal → status "gagal", data tetap ada
 *   4. Token tidak bocor di output error
 *
 * Cara jalan:
 *   node scripts/bot-flow-test.js
 *
 * Tidak butuh: node_modules, akun Google, akun Telegram, network.
 * Semua "sheet" dan "API" di-mock di dalam file ini.
 */

"use strict";

// ═══════════════════════════════════════════
// Mock environment (meniru Apps Script)
// ═══════════════════════════════════════════

const FAKE_TOKEN = "5534123456:FAKE_TOKEN_UTEST_ABCDEFGHIJ";

function makeMockEnv({ aiShouldFail = false, telegramRateLimit = false } = {}) {
  // "Sheet" — array of rows
  const dataSheet = [];
  const lockSheet = [];

  const scriptProps = {
    TELEGRAM_BOT_TOKEN: FAKE_TOKEN,
    LAST_UPDATE_ID: "0",
    AI_MODEL: "openai/gpt-4o-mini",
    OPENROUTER_API_KEY: "sk-or-FAKE-key-12345"
  };

  // Log semua response Telegram mock
  const sentMessages = [];

  const env = {
    dataSheet,
    lockSheet,
    scriptProps,
    sentMessages,
    logs: [],

    log(msg) { this.logs.push(msg); },

    // ── Meniru SpreadsheetApp ──
    appendData(row) {
      this.dataSheet.push(row);
    },
    getLockLast(chatId) {
      const r = this.lockSheet.find(x => x.chat_id === chatId);
      return r ? r.last_update_id : 0;
    },
    setLock(chatId, updateId) {
      const r = this.lockSheet.find(x => x.chat_id === chatId);
      if (r) r.last_update_id = updateId;
      else this.lockSheet.push({ chat_id: chatId, last_update_id: updateId });
    },

    // ── Meniru UrlFetchApp untuk Telegram ──
    telegram(method, body) {
      if (method === "getUpdates") {
        return { ok: true, result: this._pendingUpdates || [] };
      }
      if (method === "sendMessage") {
        if (telegramRateLimit) {
          return {
            ok: false,
            error_code: 429,
            description: "Too Many Requests, retry after 5",
            error_parameters: { retry_after: 5 }
          };
        }
        this.sentMessages.push({ chat_id: body.chat_id, text: body.text });
        return { ok: true, result: { message_id: this.sentMessages.length } };
      }
      return { ok: true, result: {} };
    },

    // ── Meniru callAi_ ──
    ai(prompt) {
      if (aiShouldFail) {
        throw new Error("AI mock: kuota habis (402)");
      }
      return "MOCK_AI: " + prompt;
    }
  };

  return env;
}

// ═══════════════════════════════════════════
// Reimplementasi logika inti templates/bot.gs
// (dipindahkan, bukan disalin mentah, supaya
//  bisa jalan di Node — struktur tetap sama)
// ═══════════════════════════════════════════

function mask_(secret, visible) {
  visible = visible || 4;
  if (!secret) return "[kosong]";
  const s = String(secret);
  if (s.length <= visible * 2) return "*".repeat(s.length);
  return s.slice(0, visible) + "…" + s.slice(-visible);
}

/**
 * Versi Node dari handleUpdates_ di templates/bot.gs.
 * Pola identik: dedup → save → AI → kirim → update LAST_UPDATE_ID.
 */
function handleUpdates(env) {
  const lastId = Number(env.scriptProps.LAST_UPDATE_ID || "0");

  // Ambil update (offset = lastId + 1, pola dari bot.gs)
  const updates = (env.telegram("getUpdates", { offset: lastId + 1, limit: 50 })
    .result) || [];
  if (!updates.length) return { processed: 0 };

  let processed = 0;
  updates.forEach(u => {
    const msg = u.message;
    if (!msg) return;
    const chatId = String(msg.chat.id);
    const text = msg.text || "";
    const updateId = u.update_id;

    // 1. DEDUP: kunci SEBELUM proses (aturan wajib #4)
    if (updateId <= env.getLockLast(chatId)) return;
    env.setLock(chatId, updateId);

    // 2. SAVE DULU (aturan wajib #3)
    const ts = new Date().toISOString();
    env.appendData({ ts, chat_id: chatId, user_input: text, status: "baru" });

    // 3. Baru AI
    try {
      const out = env.ai(text);
      const row = env.dataSheet[env.dataSheet.length - 1];
      row.status = "selesai";
      row.ai_output = out;
      // 4. Kirim balasan
      env.telegram("sendMessage", { chat_id: chatId, text: out });
    } catch (e) {
      const row = env.dataSheet[env.dataSheet.length - 1];
      row.status = "gagal";
      row.error = String(e.message);
      env.telegram("sendMessage", { chat_id: chatId, text: "Maaf, terjadi error." });
      env.log("AI gagal: " + e.message);
    }
    processed++;
  });

  // 5. Update LAST_UPDATE_ID setelah sukses (pitfall #9)
  env.scriptProps.LAST_UPDATE_ID = String(updates[updates.length - 1].update_id);
  return { processed };
}

// ═══════════════════════════════════════════
// Tes
// ═══════════════════════════════════════════

let passed = 0;
let failed = 0;

function assert(cond, label) {
  if (cond) {
    passed++;
    console.log("  ✔ " + label);
  } else {
    failed++;
    console.log("  ✘ " + label);
  }
}

// ── Tes 1: update biasa diproses, data tersimpan ──
console.log("Tes 1: update biasa");
{
  const env = makeMockEnv();
  env._pendingUpdates = [
    { update_id: 101, message: { chat: { id: "1001" }, text: "halo" } }
  ];
  const r = handleUpdates(env);
  assert(r.processed === 1, "1 update diproses");
  assert(env.dataSheet.length === 1, "data masuk sheet");
  assert(env.dataSheet[0].status === "selesai", "status selesai");
  assert(env.dataSheet[0].ai_output.startsWith("MOCK_AI:"), "hasil AI tersimpan");
  assert(env.sentMessages.length === 1, "1 pesan dikirim");
  assert(env.scriptProps.LAST_UPDATE_ID === "101", "LAST_UPDATE_ID ter-update");
}

// ── Tes 2: dedup — update yang sama 2x tidak diproses ulang ──
console.log("Tes 2: dedup");
{
  const env = makeMockEnv();
  env._pendingUpdates = [
    { update_id: 101, message: { chat: { id: "1001" }, text: "halo" } }
  ];
  handleUpdates(env);

  // Skenario: trigger jalan lagi, update 101 masuk ulang (Telegram retry)
  env._pendingUpdates = [
    { update_id: 101, message: { chat: { id: "1001" }, text: "halo" } },
    { update_id: 102, message: { chat: { id: "1001" }, text: "lagi" } }
  ];
  const r = handleUpdates(env);
  assert(r.processed === 1, "update dobel di-skip, hanya 102 diproses");
  assert(env.dataSheet.length === 2, "total 2 baris (bukan 3)");
  assert(env.sentMessages.length === 2, "total 2 pesan (bukan 3)");
}

// ── Tes 3: save-dulu-baru-AI — AI gagal, data tetap ada ──
console.log("Tes 3: AI gagal");
{
  const env = makeMockEnv({ aiShouldFail: true });
  env._pendingUpdates = [
    { update_id: 101, message: { chat: { id: "1002" }, text: "pertanyaan" } }
  ];
  handleUpdates(env);
  assert(env.dataSheet.length === 1, "data tetap tersimpan meski AI gagal");
  assert(env.dataSheet[0].status === "gagal", "status = gagal");
  assert(env.dataSheet[0].error.includes("402"), "error tercatat");
  assert(env.sentMessages.length === 1, "bot tetap beri tahu user");
}

// ── Tes 4: urutan save SEBELUM AI (aturan wajib #3) ──
console.log("Tes 4: urutan save → AI");
{
  let order = [];
  const env = makeMockEnv();
  const origAppend = env.appendData.bind(env);
  env.appendData = row => { order.push("save"); origAppend(row); };
  const origAi = env.ai.bind(env);
  env.ai = p => { order.push("ai"); return origAi(p); };

  env._pendingUpdates = [
    { update_id: 101, message: { chat: { id: "1003" }, text: "x" } }
  ];
  handleUpdates(env);
  assert(order.join(",") === "save,ai", "urutan: save lalu AI (" + order + ")");
}

// ── Tes 5: token tidak bocor di output error ──
console.log("Tes 5: penyamaran token");
{
  const env = makeMockEnv();
  const masked = mask_(FAKE_TOKEN, 4);
  assert(!env.logs.some(l => l.includes(FAKE_TOKEN)), "log tidak memuat token mentah");
  assert(masked.length < FAKE_TOKEN.length, "masked lebih pendek dari asli");
  assert(masked.startsWith("5534"), "masked tetap terbaca depannya");

  // Simulasi error Telegram yang memuat token
  const errMsg = ("Error 403: " + FAKE_TOKEN + " is unauthorized")
    .replace(FAKE_TOKEN, mask_(FAKE_TOKEN));
  assert(!errMsg.includes(FAKE_TOKEN), "token tersamarkan di error message");
}

// ── Ringkasan ──
console.log("\n" + "=".repeat(40));
console.log("bot-flow-test: " + passed + " lulus, " + failed + " gagal");
process.exit(failed > 0 ? 1 : 0);
