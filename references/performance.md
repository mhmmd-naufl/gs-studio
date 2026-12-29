# Optimasi performa di Apps Script (dari dokumentasi resmi Google)

Semua poin ini diambil dari [Google's Apps Script best practices](https://developers.google.com/apps-script/guides/support/best-practices) dan [quotas](https://developers.google.com/apps-script/guides/services/quotas).

## 1. Batch operations — pola paling penting

Apps Script punya "write cache" dan "look-ahead". Alternating read/write
terjangan dari sekali menjadi puluhan kali lebih lambat.

**Jangan:**
```js
for (let i = 0; i < 100; i++) {
  sheet.getRange(2, i + 1).setValue(x); // 100 write terpisah
}
```

**Lakukan:**
```js
// Baca semua dulu (1 command)
const values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
// Proses di memory
// Tulis semua sekaligus (1 command)
sheet.getRange(1, 1, values.length, values[0].length).setValues(values);
```

Dokumentasi resmi: kode 10.000 cell yang ditulis satu per satu butuh ~70 detik,
yang dibungkus ~1 detik.

**Aturan:**
- Baca ke array dulu, proses, tulis sekali (atau batch kecil).
- Untuk loop update baris → gunakan batch (misal `getRange(...).setValues([...])`).
- Jangan `SpreadsheetApp.flush()` per baris; flush di akhir atau setiap N batch.

## 2. Batas kuota (per user, 24 jam) — angka eksplisit

Dari [quotas Apps Script](https://developers.google.com/apps-script/guides/services/quotas):

| Feature | Limit |
|---|---|
| Script runtime (exec manual) | 6 menit / eksekusi |
| Triggers total runtime | 6 jam / hari (Workspace) atau 90 min (consumer) |
| Spreadsheet cells | ~10 juta (Drive limit) |
| Properties value | 9 KB / nilai |
| Email recipients (MailApp) | 1.500/hari (Workspace) |
| Calendar events | 10.000/hari (Workspace) |
| URL Fetch calls | 100.000/hari (Workspace) |
| Properties read/write | 50.000/hari (consumer) |

**Konsekuensi:**
- Proses besar → pecah jadi batch kecil yang masing-masing < 6 menit
- Loop keduanya Calendar/Gmail → wajib `Utilities.sleep(1000)` antar satu
  (error message resmi: "Service invoked too many times in a short time")
- Properties: nilai > 9 KB akan error → simpan di sheet, bukan di Properties

## 3. Timeout & batas eksekusi

- Runtime manual: ~6 menit (sesuai akun)
- Trigger (time-driven): juga ~6 menit per eksekusi
- **Solusi:** batch processing dengan menyimpan offset/state di Properties
  (mis. `BACKFILL_OFFSET`) lalu trigger berlanjut di batch berikutnya

## 4. Cache service

`CacheService.getScriptCache()` bisa meng-cache hasil fetch (mis. data
RSS/JSON) agar tidak di-fetch ulang tiap eksekusi. Maks 5 min default,
bisa di-set 1500 detik. Gunakan bila data berubah jarang.

## 5. Jangan pakai library di script berat

Library menambah startup time; untuk script batch besar, inline kode sendiri.

## 6. Kapan berhenti — batas Sheets

Jika spreadsheet mendekati limit 10 juta cell, pindah ke:
- Google Cloud SQL (JDBC)
- BigQuery (Connected Sheets)

## 7. Pitfalls yang berulang

- `setValue` per baris → ganti dengan batch `setValues`
- `getRange` dengan rentang kecil per baris → baca `getValues()` sekali
- `flush()` per baris → flush sekali di akhir batch
- Loop keduanya Calendar/Gmail tanpa sleep → error kuota
