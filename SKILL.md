---
name: gas-studio
version: 2.1.0
last_updated: "2026-12-30"
description: |
  Skill untuk bangun dan perbaiki bot Telegram & automasi Google Apps Script.
  Mode Doctor (diagnosis error) dan Build (bangun dari nol).
  Produk: Telegram Bot API, Sheets, Calendar, Gmail. AI (OpenRouter/Gemini) opsional.
tags:
  - telegram
  - apps-script
  - google-sheets
  - automation
  - bot
required_environment:
  - "Node.js (untuk tes check.js)"
  - "Akun Google (untuk tes manual di Apps Script)"
  - "Akun Telegram (untuk tes manual bot)"
compatibility:
  - "Claude Code"
  - "OpenCode"
  - "Semua harness yang mendukung SKILL.md"
---

# gas-studio

Skill untuk bangun dan perbaiki bot Telegram + automasi Google Apps Script.

## Aturan wajib (nanti, selalu)

1. **Jangan nebak.** Kumpulkan bukti dulu (log, output, data), temukan penyebab, perbaiki **satu hal**, lalu tes.
2. **Jangan bilang "beres"** tanpa langkah tes dan hasil yang diharapkan.
3. **Simpan data dulu, proses AI belakangan.** Jangan panggil AI sebelum data masuk Sheets.
4. **Cegah pesan dobel.** Kunci pesan per chat sebelum proses.
5. **Secret di Script Properties**, bukan di kode. Token disamarkan di output diagnosis.
6. **Jangan mengarang method, limit, atau nama model.** Cek dokumentasi resmi. Kalau belum bisa cek, tandai: `belum terverifikasi`.
7. **Minta konfirmasi** sebelum hapus data atau kirim pesan massal.
8. **Detail di file lain**, baca kalau perlu. Jangan salin seluruh referensi ke jawaban.

## Pemilih mode

Tentukan dulu situasinya:

| Situasi | Mode | Baca |
|---|---|---|
| Ada error, perilaku aneh, atau bot/automasi lama yang rusak | **Doctor** | `modes/doctor.md` |
| Bangun dari nol, atau fitur baru | **Build** | `modes/build.md` |

Kalau ambigu, tanya user dulu, jangan tebak.

## Referensi (baca saat relevan)

- `references/telegram.md` — endpoint Bot API, aturan limit, pola webhook vs polling
- `references/sheets.md` — pola save-dulu-baru-AI, kunci, format data
- `references/security.md` — Script Properties, penyamaran, aturan secret
- `references/pitfalls.md` — daftar jebakan umum (debounce, rate limit, dobel)
- `references/openrouter.md` — pola callAi_, limit, error handling, nama model
- `references/calendar-gmail.md` — akses Calendar/Gmail, struktur sheet, limit
- `references/performance.md` — batch operations, kuota 6 menit, limit sel (dari docs resmi)

## Template

- `templates/bot.gs` — kerangka bot Telegram (polling) + dedup + backoff 429
- `templates/webhook.gs` — kerangka bot Telegram (webhook via Web App)
- `templates/trigger.gs` — kerangka trigger Apps Script (onEdit + backfill)
- `templates/calendar.gs` — kerangka Calendar (buat/hapus event dari sheet)
- `templates/gmail.gs` — kerangka Gmail (baca inbox, kirim email dari sheet)
- `templates/PROJECT.md` — dokumentasi project (simpan di repo user)
- `templates/REGRESSION.md` — checklist regresi sebelum klaim "beres"

## Skrip & tes

- `scripts/diagnose.gs` — kumpulkan bukti runtime, token disamarkan
- `scripts/check.js` — validasi struktur skill
- `tests/check.test.js` — tes check.js (jalan pakai `node --test tests/`)

## Skenario evaluasi

- `evals/` — 3 skenario normal + 3 project yang sengaja dirusak. Tes manual di akun Google/Telegram user, bukan otomatis.
- `scripts/bot-flow-test.js` — **executable eval**: tes logika inti (dedup, save-dulu-baru-AI, penyamaran token) dengan mock, tanpa akun. Jalan: `node scripts/bot-flow-test.js`
