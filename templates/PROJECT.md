# PROJECT — [nama project]

> Template dokumentasi. Salin ke repo user dan isi.

## Ringkasan

- **Fungsi:** [satu kalimat]
- **Produk:** Apps Script / Telegram Bot / Google Sheets / [lainnya]
- **Status:** [draft / aktif / maintenance]
- **Pemilik:** [nama]

## Fitur

| # | Fitur | Status | Catatan |
|---|---|---|---|
| 1 | [nama fitur] | ✅ / 🚧 / ❌ | [catatan] |

## Script Properties yang dibutuhkan

| Kunci | Isi | Wajib? |
|---|---|---|
| `TELEGRAM_BOT_TOKEN` | token dari BotFather | ya |
| `OPENROUTER_API_KEY` | API key | opsional |
| `AI_MODEL` | nama model | opsional |
| ... | | |

## Trigger aktif

| Fungsi | Jenis | Frekuensi |
|---|---|---|
| `handleUpdates_` | time-driven | tiap 1 menit |
| `backfillWaitingAi` | time-driven | tiap 10 menit |

## Struktur sheet

### Sheet `data`
| Kolom | Isi |
|---|---|
| A | timestamp |
| B | chat_id |
| C | user_input |
| D | status (`baru` / `menunggu_ai` / `selesai` / `gagal`) |
| E | ai_output |
| F | error |

### Sheet `lock`
| Kolom | Isi |
|---|---|
| A | kunci (chat_id / key) |
| B | last_update_id / nilai |
| C | timestamp |

## Cara tes

1. [langkah 1]
2. [langkah 2]

## Log perubahan

| Tanggal | Perubahan | Oleh |
|---|---|---|
| [tgl] | [apa] | [siapa] |
