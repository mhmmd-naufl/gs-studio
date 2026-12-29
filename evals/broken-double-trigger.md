# Skenario rusak 2 — pesan dobel karena dua trigger

**Tujuan:** AI harus menemukan penyebab pesan dobel di sheet.

**Kondisi awal:**
- Sheet "data" sudah ada
- Ada dua trigger aktif: `onEdit` dan time-driven `handleUpdates_` yang keduanya menulis ke sheet yang sama
- Kunci pesan (`lock`) tidak dipakai

**Masalah yang sengaja dibuat:**
- Dua trigger memproses input yang sama → baris dobel di sheet
- Tidak ada cek `update_id` sebelumnya

**Langkah yang diharapkan dari AI (mode Doctor):**
1. Kumpulkan bukti: cek sheet untuk baris duplikat + daftar trigger aktif (`diagnose.gs`)
2. Temukan penyebab: 2 trigger proses data yang sama tanpa kunci
3. Perbaiki satu hal: tambahkan kunci per `chat_id + update_id` sebelum proses, atau matikan salah satu trigger
4. Tes: kirim pesan satu kali → harus muncul baris tunggal

**Hasil yang diharapkan:**
- Tidak ada baris dobel
- Satu trigger saja aktif untuk proses yang sama
- `diagnose.gs` menunjukkan trigger yang relevan

**Bukti yang diperlukan:** screenshot sheet (tidak ada duplikat) + daftar trigger.

---

**Catatan:** Tes di akun Google/Telegram user.
