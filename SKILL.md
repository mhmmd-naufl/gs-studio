---
name: gas-studio
version: 2.1.0
last_updated: "2026-12-30"
description: |
  Production-grade skill untuk membangun dan memperbaiki bot Telegram serta automasi Google Apps Script (Sheets, Calendar, Gmail).
  Dua mode kerja: Doctor (diagnosis error berbasis bukti) dan Build (pembangunan dari nol dengan checklist regresi).
  Menerapkan pola safety-critical: save-dulu-baru-AI, dedup via update_id, secret di Script Properties, backoff rate-limit,
  dan validasi otomatis sebelum klaim selesai. Termasuk template siap pakai, referensi terverifikasi, eval executable,
  dan tes self-validating.
tags:
  - telegram-bot
  - google-apps-script
  - google-sheets
  - google-calendar
  - gmail-automation
  - automation
  - production-ready
  - self-validating
category: automation
required_environment:
  - "Node.js >= 18 (untuk tes check.js & bot-flow-test.js)"
  - "Akun Google + akses Google Apps Script (untuk deploy manual)"
  - "Akun Telegram + BotFather token (untuk bot)"
  - "OpenRouter API key (opsional, untuk fitur AI)"
compatibility:
  - "Claude Code"
  - "OpenCode"
  - "VS Code + Continue"
  - "Semua harness yang mendukung format SKILL.md dengan frontmatter YAML"
author: mhmmd-naufl
license: MIT
repository: https://github.com/mhmmd-naufl/gs-studio
homepage: https://github.com/mhmmd-naufl/gs-studio#readme
keywords:
  - "telegram"
  - "apps-script"
  - "sheets"
  - "calendar"
  - "gmail"
  - "automation"
  - "bot"
  - "webhook"
  - "polling"
  - "ai-integration"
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
