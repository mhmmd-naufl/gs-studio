# OpenRouter — referensi untuk Apps Script

## Dasar

- Base URL: `https://openrouter.ai/api/v1/`
- Auth: `Authorization: Bearer <API_KEY>`
- API key: Script Property `OPENROUTER_API_KEY`
- **API key tidak boleh di log tanpa penyamaran** — lihat `security.md`

## Model yang bisa dipakai

Nama model harus **eksak** dari daftar di [openrouter.ai/models](https://openrouter.ai/models).
Yang belum dicek: tandai `belum terverifikasi`.

Contoh nama model yang sering dipakai (cek ulang di situs resmi):
- `openai/gpt-4o-mini` — murah, cepat, cukup untuk balasan sederhana
- `anthropic/claude-3-haiku` — cepat, murah
- `google/gemini-2.0-flash` — murah, cukup cepat

**Jangan asumsikan nama model tersedia.** Kalau ragu, tanya user / cek situs.

## Endpoint: chat completions

### Request

```js
const res = UrlFetchApp.fetch(
  "https://openrouter.ai/api/v1/chat/completions",
  {
    method: "POST",
    contentType: "application/json",
    headers: {
      "Authorization": "Bearer " + apiKey,
      "Content-Type": "application/json"
    },
    payload: JSON.stringify({
      model: "openai/gpt-4o-mini",
      messages: [
        { role: "system", content: "Kamu asisten bot Telegram yang ramah." },
        { role: "user", content: userText }
      ],
      // Opsional:
      // temperature: 0.7,
      // max_tokens: 500
    }),
    muteHttpExceptions: true
  }
);
const parsed = JSON.parse(res.getContentText());
```

### Response (sukses)

```json
{
  "id": "gen-xxx",
  "choices": [
    {
      "index": 0,
      "message": { "role": "assistant", "content": "..." },
      "finish_reason": "stop"
    }
  ],
  "usage": { "prompt_tokens": 10, "completion_tokens": 20, "total_tokens": 30 }
}
```

### Response (error)

```json
{
  "error": {
    "message": "Insufficient credits",
    "code": 402
  }
}
```

## Pola yang benar di Apps Script

### 1. Simpan data dulu, baru AI

```js
// 1. Simpan input ke sheet (status "menunggu_ai")
saveData_(chatId, text);

// 2. Baru panggil AI
try {
  const result = callAi_(text);
  updateStatus_(chatId, "selesai", result);
} catch (e) {
  updateStatus_(chatId, "gagal", String(e.message));
}
```

### 2. Jangan panggil AI di dalam handler webhook yang lambat

Handler webhook harus balas < 60 detik. Simpan data, balas `menunggu_ai`,
lalu proses AI di `backfillWaitingAi` (time-driven).

### 3. Rate limit & kuota

- OpenRouter pakai sistem kuota (bukan rate limit per detik yang ketat)
- Kalau `402 Payment Required` → kuota habis / credit tidak cukup
- Kalau `429 Too Many Requests` → backoff, retry setelah 5–10 detik
- **Angka kuota: belum terverifikasi** — cek akun OpenRouter user

### 4. Timeout

- `UrlFetchApp.fetch` default timeout Apps Script: ~60 detik
- Untuk AI yang lambat, pecah jadi langkah lebih kecil / pakai streaming (kalau didukung)
- Kalau timeout, simpan status `gagal`, user bisa retry

## Function `callAi_` standar (salin ke template)

```js
function callAi_(prompt) {
  const apiKey = getProp_("OPENROUTER_API_KEY");
  if (!apiKey) {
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
        messages: [
          { role: "system", content: "Kamu asisten bot Telegram yang ramah. Jawab singkat dalam bahasa Indonesia." },
          { role: "user", content: prompt }
        ],
        max_tokens: 500
      }),
      muteHttpExceptions: true
    }
  );
  const parsed = JSON.parse(res.getContentText());

  if (res.getResponseCode() !== 200) {
    // Jangan log API key
    const errMsg = JSON.stringify(parsed.error || parsed).slice(0, 200);
    throw new Error("AI error (status " + res.getResponseCode() + "): " + errMsg);
  }

  return parsed.choices[0].message.content;
}
```

## Catatan keamanan

- API key **jangan pernah** muncul di log, sheet, atau output bot
- Kalau error, log: `AI error (key: sk-or-…1234)` — pakai `mask_()`
- Jangan kirim API key ke Telegram / sheet / tempat lain

## Sumber

- [openrouter.ai/docs](https://openrouter.ai/docs) — dokumentasi resmi
- [openrouter.ai/models](https://openrouter.ai/models) — daftar model & harga
- Cek ulang sebelum pakai nama model baru
