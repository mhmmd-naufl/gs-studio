# Jebakan umum di Apps Script + Telegram

Cek daftar ini saat mode Doctor, sebelum nebak penyebab.

## 1. Pesan dobel

| Penyebab | Gejala |
|---|---|
| Dua trigger jalan bersamaan (time-driven + onEdit) | Baris dobel di sheet |
| Kunci pesan tak tersimpan setelah proses | Sama update diproses 2x |
| Webhook dipanggil 2x (Telegram retry) | Bot balas 2x |

**Perbaikan:** simpan `update_id` / kunci **sebelum** proses, bukan setelah.

## 2. Data hilang / kolom bergeser

| Penyebab | Gejala |
|---|---|
| Pakai `setValue(i, j)` dengan posisi hardcoded, ada kolom baru | Data masuk kolom salah |
| AI dipanggil **sebelum** simpan, AI gagal | Data user hilang |
| `appendRow` dengan array yang panjangnya tidak konsisten | Kolom bergeser |

**Perbaikan:** selalu `appendRow` dengan array lengkap, simpan dulu baru proses AI.

## 3. Rate limit 429

| Penyebab | Gejala |
|---|---|
| Loop `sendMessage` tanpa delay | Error 429 di tengah loop |
| Polling `getUpdates` lebih sering dari tiap 1–2 detik | Update terlewat / error |

**Perbaikan:** backoff `retry_after + 1 detik`, delay antar pesan.

## 4. Webhook tak respon

| Penyebab | Gejala |
|---|---|
| Web App di-set "Anyone with Google account" (bukan "Anyone") | Telegram dapat 401 |
| URL webhook salah / trigger web app belum di-deploy ulang | `webhookInfo` kosong / error |
| Web App hang (proses AI lama di dalam handler) | Timeout, Telegram retry |

**Perbaikan:** Web App harus "Anyone" (tanpa auth), proses cepat, AI dipanggil terpisah (lihat `sheets.md` save-dulu).

## 5. AI gagal tapi data sudah terkirim / tidak terkirim

| Skenario | Gejala |
|---|---|
| AI dipanggil sebelum save, gagal | Bot error, data hilang |
| Save sudah, AI gagal, bot tak beri tahu user | User nungguin |

**Perbaikan:** status di sheet (`menunggu_ai` / `selesai` / `gagal`), bot beri tahu user kalau AI gagal.

## 6. `SpreadsheetApp` rate limit / flush

| Gejala |
|---|
| `appendRow` cepat dalam loop → `Exception: Could not write to the sheet` |

**Perbaikan:** batch tulis, `SpreadsheetApp.flush()` antar batch, jangan lebih dari ~500 operasi cepat.

## 7. Trigger tak jalan

| Penyebab | Gejala |
|---|---|
| Trigger waktu dibuat tapi spreadsheet tidak pernah dibuka | Trigger tak aktif |
| Fungsi yang dipanggil di-`return` di awal karena property tak ada | Tidak ada log error (silent) |

**Perbaikan:** cek `ScriptApp` trigger list, pastikan property sudah diisi, log awal fungsi.

## 8. Format timestamp

| Gejala |
|---|
| Timestamp tersimpan sebagai string bukan date, sort sheet salah |

**Perbaikan:** simpan sebagai `new Date()` / `Utilities.formatDate`, bukan `String(date)`.

## 9. `getUpdates` offset salah

| Gejala |
|---|
| Update terlewat (offset terlalu tinggi) atau diproses ulang (offset terlalu rendah) |

**Perbaikan:** `offset = update_id terakhir + 1`. Simpan `LAST_UPDATE_ID` setelah sukses, bukan sebelum.

## 10. Script Properties vs Project Properties

| | Script | Project |
|---|---|---|
| Akses | satu script | semua script di project |
| Kebocoran ke user | lebih tersembunyi | lebih terlihat |

**Gunakan Script Properties** untuk secret di bot personal.
