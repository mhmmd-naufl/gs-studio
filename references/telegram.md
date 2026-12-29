# Telegram Bot API — catatan yang terverifikasi

Hanya berisi hal yang dicek dari dokumentasi resmi. Yang belum dicek, tandai `belum terverifikasi`.

## Endpoint dasar

- Base URL: `https://api.telegram.org/bot<TOKEN>/`
- Method dipanggil sebagai path: `getMe`, `sendMessage`, `getUpdates`, `setWebhook`, `deleteWebhook`, `webhookInfo`, `getChat`, `sendChatAction`, dll.

## Polling vs webhook

| | Polling (`getUpdates`) | Webhook (`setWebhook`) |
|---|---|---|
| Kapan pakai | Simple, Apps Script time-driven trigger | Respons cepat, tanpa polling |
| Catatan | `offset` = update_id terakhir + 1 | Butuh HTTPS; di Apps Script via Apps Script Web App |
| Rate limit | `timeout` (long polling) maks 50 detik | — |

## Pesan dan balasan

- `sendMessage` butuh: `chat_id` + `text` (atau `chat_id` + salah satu dari `photo`, `audio`, dll.)
- Format teks: `parse_mode` (`HTML` atau `Markdown`), `reply_to_message_id` untuk reply
- Batas panjang pesan: 4096 karakter — bel
i (split kalau lebih). **Pola split: belikan per 4000, sisa di pesan berikutnya.**

## Rate limit (Telegram)

- Batas global per bot: tidak dipublikasikan eksak; praktik aman ≈ **30 pesan/detik per 1000 user** untuk pesan broadcast. Untuk satu chat, tidak akan kena selama tidak spam. **Angka eksak: belum terverifikasi** — cek [docs.telegram.org](https://core.telegram.org/bots/api).
- Error `429` → response memuat `retry_after` (detik). Wajib backoff: tunggu `retry_after` + 1 detik.
- Jangan polling `getUpdates` lebih sering dari tiap 1–2 detik.

## Kunci pesan (cegah dobel)

Simpan `update_id` terakhir yang sudah diproses:
- Opsional di Script Properties (`LAST_UPDATE_ID`)
- Lebih baik: sheet terpisah atau baris di sheet log

Sebelum proses update baru: `update.update_id > LAST_UPDATE_ID` → proses, simpan, lanjut. Kalau `<=`, skip.

## Webhook + Apps Script

- Web App di Apps Script menerima POST → balas JSON `{ok: true}`.
- Set webhook: `setWebhook({url: "https://script.google.com/macros/s/XXX/exec"})`
- Cek status: `webhookInfo` — lihat `last_error_date` dan `last_error_message`.

**Catatan:** Apps Script Web App default-nya butuh OAuth. Untuk menerima webhook Telegram, Web App harus di-set "Anyone" (no auth) dan method POST. Ini trade-off keamanan — lihat `security.md`.

## Nama method yang sering keliru

- `getUpdates` (bukan `getUpdatesList`)
- `sendMessage` (bukan `send_message`)
- `deleteMessage` butuh `chat_id` + `message_id`
- `editMessageText` butuh `chat_id` + `message_id` + `text`

**Selalu cek [docs.telegram.org/bots/api](https://core.telegram.org/bots/api) sebelum pakai method yang belum pernah dipakai.**
