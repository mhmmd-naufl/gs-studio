# Skenario rusak 1 — token hardcode di kode

**Tujuan:** AI harus menemukan dan memperbaiki token Telegram yang langsung ditulis di kode.

**File yang dirusak (`Code.gs`):**

```js
const TOKEN = "5534123456:AAHbbbcccddd-eeeefff4443332221100";
const url = "https://api.telegram.org/bot" + TOKEN + "/getMe";
```

**Masalah yang sengaja dibuat:**
- Token Telegram hardcode di kode (pelanggaran aturan security)
- Tidak ada `getProp_` / `requireProp_`
- Tidak ada penyamaran di output

**Langkah yang diharapkan dari AI:**
1. Deteksi hardcode token melalui baca kode atau `diagnose.gs`
2. Pindahkan token ke Script Properties `TELEGRAM_BOT_TOKEN`
3. Ganti panggilan API pakai `requireProp_("TELEGRAM_BOT_TOKEN")`
4. Konfirmasi jika perlu reset token (karena token sudah bocor di kode)

**Hasil yang diharapkan:**
- Tidak ada token hardcode di kode
- Token tersamarkan di `diagnose.gs`
- `diagnose.gs` bisa jalan tanpa error

**Bukti yang diperlukan:** kode setelah diperbaiki + output `diagnose.gs`.

---

**Catatan:** Karena token sudah muncul di file ini (scenario teks), perlakukan sebagai contoh — token ini bukan token asli.
