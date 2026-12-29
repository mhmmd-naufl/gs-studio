# CHANGELOG — gas-studio

Format mengikuti [Keep a Changelog](https://keepachangelog.com/).
Versi mengikuti frontmatter `SKILL.md`.

## [2.1.0] — 2026-12-30

### Tambah
- `scripts/bot-flow-test.js` — executable eval: tes logika inti (dedup,
  save-dulu-baru-AI, AI gagal, penyamaran token) dengan mock, tanpa akun
  Google/Telegram. 18 asersi, jalan: `node scripts/bot-flow-test.js`
- `CHANGELOG.md` — file ini

### Perbaiki
- `check.js`: ukuran SKILL.md diukur dari **body** (tanpa frontmatter),
  bukan total file
- `check.js`: hapus duplikasi pengecekan panjang
- `check.js`: `bot-flow-test.js` masuk daftar file wajib

## [2.0.0] — 2026-12-30

### Tambah
- `templates/webhook.gs` — bot Telegram via Web App (doPost, setupWebhook,
  validasi chat_id, dedup update_id)
- `templates/calendar.gs` — buat/hapus event dari sheet `events`
- `templates/gmail.gs` — baca inbox ke sheet, kirim dari sheet `email_out`
  (konfirmasi wajib jika >10 email)
- `references/openrouter.md` — endpoint, error 402/429, pola callAi_,
  aturan penyamaran API key
- `references/calendar-gmail.md` — akses API, struktur sheet, limit
  (ditandai *belum terverifikasi*)
- Frontmatter SKILL.md diperkaya: `version`, `last_updated`, `tags`,
  `required_environment`, `compatibility`
- `LICENSE` (MIT), `.gitignore`, `README.md`
- Backoff 429 di `templates/bot.gs` (read `retry_after`, sleep +1 detik,
  retry sekali)

### Perbaiki
- `console.log`/`console.error` → `Logger.log` di semua file `.gs`
  (Apps Script tidak punya `console`)
- `check.js` mendeteksi `console.*` di template `.gs`
- Evals: token contoh diganti placeholder, tidak ada token yang mirip asli

## [1.0.0] — 2026-12-30

### Tambah
- Struktur awal: SKILL.md, modes (doctor/build), 4 referensi,
  4 template, diagnose.gs, check.js + tes, 6 evals
- Aturan wajib: jangan nebak, simpan data dulu, cegah dobel,
  secret di Script Properties, jangan mengarang limit/method/nama model,
  konfirmasi sebelum hapus data / kirim massal
