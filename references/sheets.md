# Sheets + Apps Script — pola yang dipakai di gas-studio

## Pola save-dulu-baru-AI (wajib)

Urutan yang benar:
1. Terima input (dari Telegram, onEdit, onFormSubmit)
2. **Simpan dulu ke Sheets** (status: `baru`, `menunggu_ai`)
3. Baru panggil AI (OpenRouter/Gemini)
4. Update baris di Sheets dengan hasil AI + status `selesai`
5. Kirim balasan ke Telegram

**Kenapa:** kalau AI gagal / timeout / rate limit, data user tidak hilang. Bisa diproses ulang.

## Struktur sheet yang disarankan

Sheet `data`:
| kolom | isi |
|---|---|
| A | timestamp |
| B | chat_id |
| C | user_input |
| D | status (`baru` / `menunggu_ai` / `selesai` / `gagal`) |
| E | ai_output |
| F | error |

Sheet `lock` (opsional, untuk kunci pesan):
| kolom | isi |
|---|---|
| A | chat_id |
| B | last_update_id |
| C | last_processed_at |

## Apps Script: akses sheet

```js
const SHEET = "data";
function getSheet_() {
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET);
}

function saveRow_(row) {
  getSheet_().appendRow(row);
}
```

- `appendRow` lebih aman daripada `setValue` dengan index (kolom bergeser kalau ada kolom baru).
- Untuk update spesifik: cari baris berdasarkan `chat_id + timestamp`, jangan pakai posisi hardcoded.

## Kunci pesan (dedup)

Sebelum proses update Telegram:
```js
function isDuplicate_(chatId, updateId) {
  const lock = SpreadsheetApp.getActiveSpreadsheet()
    .getSheetByName("lock");
  const last = lock.getLastRow();
  // cek apakah update_id ini sudah pernah diproses
  return updateId <= last; // sederhananya
}
```

## Batch dan debounce

- onEdit: Apps Script sudah debounce otomatis per sel, tapi kalau user banyak edit bersamaan, batch tulis ke sheet.
- Jangan panggil AI di dalam loop tanpa cek kuota. Simpan dulu semua, lalu proses AI satu per satu dengan delay.

## Trigger

| Trigger | Kapan pakai |
|---|---|
| `onEdit` | User edit sheet langsung |
| Time-driven (menit/jam) | Polling, backfill, maintenance |
| `onFormSubmit` | Google Forms |
| Web App | Webhook Telegram |

**Jangan mix trigger waktu dan onEdit untuk proses yang sama** → risiko dobel.

## Catatan limit (Apps Script)

- Eksekusi waktu-driven maks **5 menit** per trigger. Proses AI yang lama → pecah jadi batch.
- `SpreadsheetApp` rate limit: jangan append row dalam loop tanpa `SpreadsheetApp.flush()`.
- **Angka eksak: belum terverifikasi** — cek [developers.google.com/apps-script](https://developers.google.com/apps-script).
