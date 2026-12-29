# Skenario rusak 3 — AI dipanggil sebelum simpan data

**Tujuan:** AI harus menemukan pola yang salah (AI sebelum simpan) dan memperbaiki urutan.

**File yang dirusak:**

```js
function proses(e) {
  const input = e.range.getValue();
  // SALAH: AI dipanggil dulu
  const hasil = callAi_(input);
  // Baru simpan
  saveData_(input, hasil);
}
```

**Masalah yang sengaja dibuat:**
- AI dipanggil sebelum data disimpan
- Kalau AI gagal / timeout → data user hilang
- Tidak ada status `menunggu_ai` / `gagal`

**Langkah yang diharapkan dari AI:**
1. Deteksi urutan yang salah di kode
2. Perbaiki: simpan dulu (status `baru`), baru panggil AI, update status `selesai` / `gagal`
3. Tambahkan `backfillWaitingAi` untuk baris yang ketinggalan
4. Tes: matikan sengaja AI (hapus API key sementara), cek data tetap masuk sheet

**Hasil yang diharapkan:**
- Data masuk sheet meski AI gagal
- Status `gagal` dicatat, tidak ada data hilang
- `templates/trigger.gs` dipakai sebagai referensi

**Bukti yang diperlukan:** kode setelah diperbaiki + tes tanpa API key.

---

**Catatan:** Tes di akun Google user.
