# Mode Doctor: kumpulkan bukti, perbaiki satu hal, tes

Digunakan saat ada error atau perilaku aneh di bot/automasi yang sudah ada.

## Alur (ikuti urutannya)

### 1. Kumpulkan bukti

Jalankan `scripts/diagnose.gs` di project user (atau minta user jalankan, hasilnya paste ke sini).

Yang harus dikumpulkan:
- Log runtime terbaru (10 baris terakhir, token sudah disamarkan)
- Isi Script Properties (kunci saja, **jangan nilainya**)
- Status trigger / webhook (aktif, error, last run)
- Sampel data di sheet terkait (5 baris terakhir)
- Kalau bot Telegram: response terakhir dari `getUpdates` atau `webhookInfo`

**Jangan lanjut tanpa bukti.** Kalau data kurang, minta dulu, jangan nebak.

### 2. Temukan penyebab

Pola diagnosis per kategori (cari di `references/pitfalls.md`):

| Gejala | Kemungkinan penyebab umum |
|---|---|
| Bot tidak respon | webhook tak terpasang / polling tak jalan / token salah |
| Respon lambat | debounce sheet, AI tak disave dulu, rate limit |
| Pesan dobel | kunci tak disimpan, dua trigger jalan bersamaan |
| Data tak masuk sheet | format kolom bergeser, AI dipanggil sebelum save |
| Error 429 dari Telegram | rate limit, tidak ada backoff |
| Secret bocor di log | token tak disamarkan di diagnose |

### 3. Perbaiki satu hal saja

- Satu perbaikan per iterasi. Kalau perlu 3 perbaikan, kerjakan 1, tes, lalu 2, tes, lalu 3.
- Jangan "sekalian rapikan kode" saat doctoring.
- Kalau perbaikannya perlu hapus data atau kirim massal → **konfirmasi ke user dulu**.

### 4. Tes dengan hasil yang diharapkan

Setiap perbaikan harus punya:
- Langkah tes yang konkret (misal: "kirim /start ke bot, tunggu 10 detik")
- Hasil yang diharapkan (misal: "muncul balasannya dalam <5 detik, baris baru di sheet")
- Bukti yang harus terlihat (log, screenshot, baris di sheet)

Lalu jalankan tes, cocokkan hasilnya.

### 5. Laporan ke user

Format laporan:
```
Penyebab: [satu kalimat]
Perbaikan: [apa yang diubah, di file mana, baris berapa]
Tes: [langkah tes]
Hasil: [sesuai / tidak sesuai, bukti]
Status: belum klaim "beres" sampai hasil sesuai
```

## Template proyek rusak untuk latihan

Lihat `evals/broken-*` — project yang sengaja dirusak. Pakai untuk melatih alur doctor tanpa akun asli.
