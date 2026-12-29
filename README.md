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
badges:
  - "version: 2.1.0"
  - "license: MIT"
  - "node: >=18"
  - "tests: passing"
---

# gas-studio

Skill AI untuk membangun dan memperbaiki **bot Telegram** serta **automasi Google Apps Script** (Sheets, Calendar, Gmail) dengan standar production-ready.

---

## 🎯 Apa Itu gas-studio?

**gas-studio** adalah skill domain yang dirancang untuk mengatasi masalah nyata saat membangun bot Telegram dan automasi Google Apps Script:

| Masalah Umum | Solusi gas-studio |
|---|---|
| Bot balas dobel / data dobel | Dedup berbasis `update_id` per chat (wajib di aturan) |
| Data hilang saat AI gagal | Pola **save-dulu-baru-AI** (data ke sheet → proses AI) |
| Token/API key bocor di log | Semua secret di **Script Properties**, output disamarkan |
| Rate limit 429 dari Telegram | Backoff otomatis baca `retry_after` + retry sekali |
| Nebak-nebak saat error | Mode **Doctor**: kumpulkan bukti → temukan penyebab → perbaiki 1 hal → tes |
| Klaim "beres" tanpa bukti | **REGRESSION.md** checklist wajib sebelum klaim selesai |
| Tidak bisa tes tanpa akun | **check.js** + **bot-flow-test.js** jalan di Node.js (mock) |

---

## ✨ Fitur Utama

### 🔧 Dua Mode Kerja Terpisah
| Mode | Kapan Digunakan | Output |
|---|---|---|
| **Doctor** | Error, perilaku aneh, bot/automasi lama yang rusak | Diagnosis berbasis bukti → 1 perbaikan → tes verifikasi |
| **Build** | Project baru, fitur baru, refactor | Template siap pakai → integrasi → checklist regresi |

### 📚 7 Referensi Terverifikasi
Semua referensi hanya berisi hal yang **dapat diverifikasi dari dokumentasi resmi** — yang belum, ditandai `belum terverifikasi`:

| File | Cakupan |
|---|---|
| `references/telegram.md` | Bot API endpoint, polling vs webhook, rate limit, dedup pattern |
| `references/sheets.md` | Pola save-dulu-baru-AI, struktur sheet, batch ops, trigger |
| `references/security.md` | Script Properties, penyamaran, Web App "Anyone" trade-off |
| `references/pitfalls.md` | 10 jebakan umum (dedup, 429, format, flush, offset, dll.) |
| `references/openrouter.md` | Endpoint, error 402/429, `callAi_` standar, aturan nama model |
| `references/calendar-gmail.md` | Calendar & Gmail API, struktur sheet, limit (resmi) |
| `references/performance.md` | Batch ops, kuota 6 menit, flush, limit 10M cell (docs Google) |

### 📦 6 Template Production-Ready
Semua template `.gs` sudah menerapkan: `Logger.log` (bukan `console`), Script Properties, dedup, save-dulu, backoff.

| Template | Use Case |
|---|---|
| `templates/bot.gs` | **Polling bot** — `handleUpdates_` + dedup `update_id` + backoff 429 |
| `templates/webhook.gs` | **Webhook bot** — `doPost`, `setupWebhook`, validasi `chat_id`, ack cepat |
| `templates/trigger.gs` | **Sheet automasi** — `onEdit` + `backfillWaitingAi` + lock per baris |
| `templates/calendar.gs` | **Calendar** — create/delete event dari sheet `events` |
| `templates/gmail.gs` | **Gmail** — fetch inbox ke sheet, kirim dari sheet (konfirmasi >10) |
| `templates/PROJECT.md` | Dokumentasi project user (fitur, properties, trigger, cara tes) |
| `templates/REGRESSION.md` | Checklist regresi wajib sebelum klaim "beres" |

### 🧪 Self-Validating (Tanpa Akun Google/Telegram)
| Skrip | Fungsi | Cara Jalan |
|---|---|---|
| `scripts/check.js` | Validasi 24 file, deteksi hardcode token, console.log, frontmatter | `node scripts/check.js` |
| `scripts/bot-flow-test.js` | 18 asersi: dedup, save→AI, AI gagal, token masking (mock) | `node scripts/bot-flow-test.js` |
| `tests/check.test.js` | 9 tes unit untuk `check.js` | `node --test tests/check.test.js` |

### 🎮 6 Skenario Evaluasi (Butuh Akun Asli)
| Kategori | File | Deskripsi |
|---|---|---|
| **Normal** | `evals/normal-bot-baru.md` | Bot baru dari nol → deploy → tes |
|  | `evals/normal-sheets-ai.md` | onEdit → simpan → AI → update sheet |
|  | `evals/normal-error-429.md` | Diagnosis & perbaiki rate limit 429 |
| **Rusak** | `evals/broken-token-hardcode.md` | Token hardcode → pindah ke Script Properties |
|  | `evals/broken-double-trigger.md` | 2 trigger tanpa dedup → data dobel |
|  | `evals/broken-ai-before-save.md` | AI sebelum save → data hilang saat gagal |

---

## 🚀 Quick Start

### 1. Install ke Project User
```bash
# Clone atau copy folder gas-studio ke repo Anda
git clone https://github.com/mhmmd-naufl/gs-studio.git gas-studio
# atau
cp -r path/to/gas-studio /your/project/
```

### 2. Validasi Struktur (Opsional tapi Direkomendasikan)
```bash
cd gas-studio
node scripts/check.js
# Status: VALID (24/24 file)
```

### 3. Deploy ke Google Apps Script
1. Buka [script.google.com](https://script.google.com) → New Project
2. Salin template yang dibutuhkan ke `Code.gs`:
   - Bot polling: `templates/bot.gs`
   - Bot webhook: `templates/webhook.gs`
   - Sheet automasi: `templates/trigger.gs`
   - Calendar: `templates/calendar.gs`
   - Gmail: `templates/gmail.gs`
3. **Deploy → Manage Deployments → Web App** (untuk webhook):
   - Execute as: **Me**
   - Who has access: **Anyone** (wajib untuk Telegram webhook)

### 4. Konfigurasi Script Properties
| Property | Wajib? | Contoh | Keterangan |
|---|---|---|---|
| `TELEGRAM_BOT_TOKEN` | ✅ | `5534123456:AAH...` | Dari BotFather |
| `OPENROUTER_API_KEY` | ❌ | `sk-or-v1-...` | Untuk fitur AI |
| `AI_MODEL` | ❌ | `openai/gpt-4o-mini` | Cek di openrouter.ai/models |
| `SHEET_ID` | ❌ | `1AbC...` | Spreadsheet ID (jika pakai `openById`) |
| `CALENDAR_ID` | ❌ | `user@gmail.com` | Calendar target |
| `ALLOWED_CHAT_IDS` | ❌ | `123456,789012` | Whitelist chat (pisah koma) |
| `WEBHOOK_URL` | ❌ | `https://script.google.com/...` | URL Web App untuk webhook |

### 5. Buat Trigger (Time-driven)
| Fungsi | Frekuensi | Keterangan |
|---|---|---|
| `handleUpdates_` | 1 menit | Polling bot (bot.gs) |
| `backfillWaitingAi` | 10 menit | Proses antrian AI yang gagal |
| `processEvents_` | 10 menit | Calendar: buat event dari sheet |
| `fetchInbox_` | 15 menit | Gmail: baca inbox ke sheet |
| `sendEmails_` | Manual / trigger | Gmail: kirim dari sheet (konfirmasi >10) |

### 6. Tes & Dokumentasikan
```bash
# Jalankan di Apps Script Editor
diagnose()  # Kumpulkan bukti runtime (token disamarkan)

# Update dokumentasi project user
# Edit templates/PROJECT.md di repo user

# Centang checklist regresi sebelum klaim "beres"
# Lihat templates/REGRESSION.md
```

---

## 📖 Dokumentasi Lengkap

| File | Deskripsi |
|---|---|
| [`SKILL.md`](SKILL.md) | Frontmatter lengkap, aturan wajib, pemilih mode, daftar referensi & template |
| [`modes/doctor.md`](modes/doctor.md) | Alur diagnosis: bukti → penyebab → 1 perbaikan → tes → laporan |
| [`modes/build.md`](modes/build.md) | Alur build: cek existing → scope → pilih template → build 1 modul → tes → regresi |
| [`references/`](references/) | 7 file referensi teknis (semua rujukan ke docs resmi) |
| [`templates/`](templates/) | 7 template siap pakai (6 .gs + 2 .md) |
| [`scripts/`](scripts/) | `diagnose.gs`, `check.js`, `bot-flow-test.js` |
| [`evals/`](evals/) | 6 skenario evaluasi manual |
| [`CHANGELOG.md`](CHANGELOG.md) | Riwayat perubahan per versi |
| [`LICENSE`](LICENSE) | MIT License |

---

## 🧪 Testing

```bash
# 1. Validasi struktur skill (wajib lolos sebelum commit)
node scripts/check.js
# → Status: VALID (24/24 file)

# 2. Tes unit check.js
node --test tests/check.test.js
# → 9 passed

# 3. Executable eval: logika inti bot dengan mock (tanpa akun)
node scripts/bot-flow-test.js
# → 18 assertions passed
```

**Coverage tes:**
- ✅ Dedup `update_id` per chat
- ✅ Save-dulu-baru-AI (urutan wajib)
- ✅ AI gagal → status `gagal`, data tetap tersimpan
- ✅ Token masking di output error
- ✅ Deteksi hardcode token/API key di template
- ✅ Deteksi `console.log` di file `.gs` (harus `Logger.log`)
- ✅ Frontmatter validasi (name, description, version)
- ✅ Aturan wajib terdeteksi di SKILL.md

---

## 🔒 Keamanan & Best Practices

| Prinsip | Implementasi |
|---|---|
| **Zero secret in code** | Semua token/key di Script Properties, bukan hardcode |
| **Token masking** | `mask_()` di semua output error & `diagnose.gs` |
| **Web App security** | Validasi `chat_id` via `ALLOWED_CHAT_IDS` sebelum proses |
| **Rate limit compliance** | Backoff 429 otomatis (baca `retry_after` + 1s), sleep antar loop |
| **Data integrity** | Save ke sheet SEBELUM panggil AI; AI gagal → data aman |
| **Confirmation required** | Hapus data / kirim massal → minta konfirmasi eksplisit ke user |

---

## 📊 Metadata

| Field | Value |
|---|---|
| **Version** | 2.1.0 |
| **License** | MIT |
| **Author** | mhmmd-naufl |
| **Repository** | https://github.com/mhmmd-naufl/gs-studio |
| **Node Requirement** | >= 18 |
| **Tests** | 9 unit + 1 executable eval (18 assertions) |
| **Files Validated** | 24/24 |
| **Compatibility** | Claude Code, OpenCode, VS Code Continue, semua harness SKILL.md |

---

## 🛠 Audit & Pengembangan

```bash
# Sebelum commit / PR:
node scripts/check.js              # Harus VALID
node --test tests/check.test.js    # 9 passed
node scripts/bot-flow-test.js      # 18 passed

# Setelah perubahan:
# 1. Update version di SKILL.md frontmatter
# 2. Update CHANGELOG.md
# 3. Jalankan full test suite
# 4. Push ke GitHub
```

---

## 📄 Lisensi

**MIT License** — lihat [`LICENSE`](LICENSE) untuk detail.

Copyright (c) 2026 mhmmd-naufl

---

## 🤝 Kontribusi

Issue & PR welcome. Sebelum PR:
1. `node scripts/check.js` harus `VALID`
2. Tes harus lolos (`node --test tests/`)
3. Update `CHANGELOG.md` & `version` di `SKILL.md`

---

## 🔗 Link Terkait

- [Google Apps Script Best Practices](https://developers.google.com/apps-script/guides/support/best-practices)
- [Telegram Bot API](https://core.telegram.org/bots/api)
- [OpenRouter API Docs](https://openrouter.ai/docs)
- [Apps Script Quotas](https://developers.google.com/apps-script/guides/services/quotas)
- [Vibe-Skills (meta-framework)](https://github.com/foryourhealth111-pixel/Vibe-Skills)

---

> **Catatan:** Template `.gs` ini ditulis mengikuti best practices Google Apps Script dan Telegram Bot API. Sebelum production, **wajib tes di akun Google/Telegram Anda sendiri** menggunakan skenario di `evals/`. Skill ini menyediakan struktur & validasi — eksekusi nyata tetap tanggung jawab developer.