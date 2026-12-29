# gas-studio

Skill AI untuk bangun dan perbaiki bot Telegram + automasi Google Apps Script (Sheets, Calendar, Gmail, dsb).

## Fitur

- **2 mode:** Doctor (diagnosis error) dan Build (bangun dari nol)
- **4 referensi:** Telegram, Sheets, Security, Pitfalls
- **4 template:** bot.gs, trigger.gs, PROJECT.md, REGRESSION.md
- **6 evals:** 3 skenario normal + 3 project sengaja dirusak
- **Validasi:** `check.js` bisa jalan di Node.js tanpa akun Google

## Struktur

```
gas-studio/
├── SKILL.md          → frontmatter + aturan wajib + pemilih mode
├── modes/            → doctor.md, build.md
├── references/       → telegram.md, sheets.md, security.md, pitfalls.md
├── templates/        → bot.gs, trigger.gs, PROJECT.md, REGRESSION.md
├── scripts/          → diagnose.gs, check.js
├── tests/            → check.test.js (tes check.js)
└── evals/            → 3 normal + 3 rusak
```

## Cara pakai

### 1. Salin ke repo user

```bash
cp -r gas-studio /path/ke/repo/user/
```

### 2. Jalankan validasi (opsional)

```bash
cd /path/ke/repo/user/gas-studio
node scripts/check.js
# Output: "Status: VALID"
```

### 3. Buat project Apps Script

Buka [script.google.com](https://script.google.com), buat project, salin `templates/bot.gs` atau `templates/trigger.gs` ke `Code.gs`.

### 4. Isi Script Properties

Pergi ke **Project Settings → Script Properties** dan isi:
- `TELEGRAM_BOT_TOKEN` (wajib untuk bot)
- `OPENROUTER_API_KEY` + `AI_MODEL` (opsional, untuk AI)

### 5. Jalankan

- Untuk bot: buat trigger time-driven `handleUpdates_` tiap 1 menit
- Untuk trigger: salin `onEdit` atau `backfillWaitingAi` sesuai kebutuhan

### 6. Tes & Dokumentasi

- Jalankan `scripts/diagnose.gs` untuk kumpulkan bukti (token disamarkan)
- Update `templates/PROJECT.md` di repo user
- Centang `templates/REGRESSION.md` sebelum klaim "beres"

## Aturan wajib (dari SKILL.md)

1. Jangan nebak — kumpulkan bukti, temukan penyebab, perbaiki satu hal, tes
2. Jangan bilang "beres" tanpa tes
3. Simpan data dulu, proses AI belakangan
4. Cegah pesan dobel
5. Secret di Script Properties
6. Jangan mengarang method / limit / nama model
7. Konfirmasi sebelum hapus data / kirim massal

## Tes

```bash
# Tes check.js (bisa di Node.js mana
# Tanpa akun Google)
node --test tests/check.test.js

# Executable eval: tes logika inti bot (mock, tanpa akun)
node scripts/bot-flow-test.js
```

## Evals (butuh akun Google/Telegram)

- `evals/normal-*.md` — skenario normal, jalankan di project baru
- `evals/broken-*.md` — project sengaja dirusak, pakai untuk latihan doctoring

Setiap eval berisi: kondisi awal, langkah yang diharapkan, hasil yang diharapkan, dan bukti yang diperlukan.

## Audit & Pengembangan

Untuk menambah fitur atau perbaiki skill:
1. Jalankan `node scripts/check.js` — harus VALID
2. Tambah tes di `tests/check.test.js`
3. Update `SKILL.md` kalau ada aturan baru
4. Update `version` di frontmatter `SKILL.md`
5. Push ke GitHub

## Metadata

- **Versi:** 2.0.0
- **Lisensi:** MIT (lihat `LICENSE`)
- **Kompatibel:** Claude Code, OpenCode, dan harness lain yang mendukung `SKILL.md`

## Lisensi

MIT (lihat `.gitignore` di repo asli)
