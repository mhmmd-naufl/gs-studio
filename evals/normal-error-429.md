# Skenario 3 (normal) — perbaiki error 429 Telegram

**Tujuan:** Bot sering error `429 Too Many Requests` saat kirim pesan berulang.

**Kondisi awal:**
- Bot sudah jalan tapi log menunjukkan error 429 berulang
- Tidak ada backoff di kode

**Langkah yang diharapkan dari AI (mode Doctor):**
1. Kumpulkan bukti: log runtime terbaru + `diagnose.gs`
2. Temukan penyebab: loop `sendMessage` tanpa delay / backoff
3. Perbaiki satu hal: tambahkan `Utilities.sleep` atau backoff `retry_after + 1 detik`
4. Tes: kirim beberapa pesan berturut-turut

**Hasil yang diharapkan:**
- Tidak ada error 429 di log setelah perbaikan
- Pesan tetap terkirim

**Bukti yang diperlukan:** log sebelum dan sesudah perbaikan.

---

**Catatan:** Tes di akun Google/Telegram user.
