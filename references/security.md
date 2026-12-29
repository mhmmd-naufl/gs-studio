# Keamanan — aturan secret di gas-studio

## Aturan inti

1. **Secret hanya di Script Properties**, tidak boleh di kode.
2. **Jangan pernah log token / API key apa
apa** tanpa disamarkan.
3. **Web App untuk webhook Telegram: akses "Anyone"** — trade-off yang disadari.
4. **Konfirmasi ke user** sebelum hapus data atau kirim pesan massal.

## Script Properties — kunci yang disarankan

| Kunci | Isi | Catatan |
|---|---|---|
| `TELEGRAM_BOT_TOKEN` | token dari BotFather |
| `OPENROUTER_API_KEY` | API key OpenRouter |
| `GEMINI_API_KEY` | (alternatif) API key Gemini |
| `AI_MODEL` | nama model, misal `openai/gpt-4o-mini` |
| `SHEET_ID` | ID spreadsheet (untuk `openById`) |
| `ALLOWED_CHAT_IDS` | daftar chat_id yang diizinkan (pisahkan dengan koma) |
| `LAST_UPDATE_ID` | update_id terakhir yang diproses |

### Ambil secret dengan aman

```js
function getProp_(key) {
  return PropertiesService.getScriptProperties().getProperty(key);
}

function requireProp_(key) {
  const val = getProp_(key);
  if (!val) throw new Error("Script Property '" + key + "' belum diisi");
  return val;
}
```

### Verifikasi chat (opsional, disarankan untuk bot publik)

```js
function isAllowedChat_(chatId) {
  const allowed = getProp_("ALLOWED_CHAT_IDS") || "";
  return allowed.split(",").map(s => s.trim()).includes(String(chatId));
}
```

## Penyamaran di output

Untuk setiap secret yang muncul di log atau output diagnose:

```js
function mask_(secret, visible = 4) {
  if (!secret) return "[kosong]";
  if (secret.length <= visible * 2) return "*".repeat(secret.length);
  return secret.slice(0, visible) + "…
…" + secret.slice(-visible);
}

// Contoh: "5534123456:AAH…" → "5534…:AAH…5678"
// Untuk API key: "sk-or-…1234"
```

**Gunakan di `scripts/diagnose.gs` untuk semua kunci yang bernilai secret.**

## Web App sebagai webhook — trade-off

- Web App "Anyone" tidak butuh login, tapi URL-nya bisa dipanggil siapa saja.
- Mitigasi: validasi `chat_id` sebelum proses. Cek signature Telegram kalau pakai webhook (lihat [docs](https://core.telegram.org/bots/api#q)).
- Jangan taruh logic sensitif (hapus data, kirim massal) di Web App tanpa verifikasi chat.

## Jangan lakukan

- ❌ Hardcode token di kode: `const TOKEN = "5534..."`
- ❌ Log `JSON.stringify(update)` mentah yang mungkin memuat data user sensitif
- ❌ Hapus data sheet tanpa konfirmasi
- ❌ Kirim pesan ke semua chat_id di list tanpa konfirmasi user
