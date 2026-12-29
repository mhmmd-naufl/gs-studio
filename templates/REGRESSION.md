# REGRESSION — checklist sebelum klaim "beres"

> Jalankan semua item yang relevan. Jangan lewati.
> Setelah semua centang, bar
u boleh bilang ke user: "selesai, sudah dites."

## 1. Fitur inti

- [ ] Semua fitur inti di `PROJECT.md` jalan
- [ ] Tidak ada error di log runtime 24 jam terakhir

## 2. Data

- [ ] Tidak ada baris dobel di sheet `data` (cek duplikat chat_id + timestamp)
- [ ] Kolom tidak bergeser (baris terakhir sesuai format)
- [ ] Timestamp tersimpan sebagai date, bukan string

## 2b. Data (Calendar/Gmail, kalau dipakai)

- [ ] Sheet `events`: kolom G (event_id) terisi setelah proses
- [ ] Sheet `email_out`: status `kirim` ter-update setelah kirim
- [ ] Tidak ada event / email dobel (kunci berfungsi)

## 3. Dedup

- [ ] Kirim pesan dua kali → bot hanya proses sekali
- [ ] Kunci di sheet `lock` ter-update setelah proses
- [ ] `LAST_UPDATE_ID` di Script Properties ter-update

## 4. AI

- [ ] Simpan data **sebelum** panggil AI (urutan di kode benar)
- [ ] Kalau AI gagal → status di sheet `gagal`, bot beri tahu user
- [ ] Tidak ada data hilang saat AI timeout

## 5. Keamanan

- [ ] Tidak ada token / API key di log runtime
- [ ] Output `diagnose.gs` token tersamarkan
- [ ] Web App (jika ada) = "Anyone" (tanpa auth)
- [ ] Tidak ada hardcode secret di kode

## 6. Rate limit

- [ ] Tidak ada error 429 di log
- [ ] Backoff jalan (jika pakai loop kirim pesan)
- [ ] Polling `getUpdates` tidak lebih cepat dari 1–2 detik

## 7. Trigger

- [ ] Semua trigger aktif (cek Apps Script → Triggers)
- [ ] Tidak ada 2 trigger yang proses hal yang sama (risiko dobel)
- [ ] `backfillWaitingAi` tidak jalan bersamaan dengan proses onEdit

## 8. Dokumentasi

- [ ] `PROJECT.md` ter-update (fitur, properties, trigger, cara tes)
- [ ] Log perubahan tercatat
- [ ] S
krip `diagnose.gs` bisa jalan tanpa error

## Format laporan

```
Checklist: X/Y item centang
Gagal: [item mana, alasannya]
Status: [siap / belum, apa yang perlu ditangani]
```

**Jangan klaim "beres" kalau ada item gagal.**
