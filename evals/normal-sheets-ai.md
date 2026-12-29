# Skenario 2 (normal) — automasi Sheets + AI (opsional)

**Tujuan:** Saat user mengetik pertanyaan di kolom C sheet "data", bot simpan status dan jawab di kolom E.

**Kondisi awal:**
- Sheet "data" sudah ada dengan header: timestamp, chat_id, user_input, status, ai_output, error
- Script Properties: `TELEGRAM_BOT_TOKEN`, `OPENROUTER_API_KEY`, `AI_MODEL` (opsional)
- Trigger `onEdit` belum dipasang

**Langkah yang diharapkan dari AI:**
1. Salin `templates/trigger.gs` (bagian `onEdit`)
2. Pasang trigger `onEdit` di Apps Script
3. Uji: tulis teks di kolom C baris baru

**Hasil yang diharapkan:**
- Kolom D berubah menjadi `selesai` / `gagal`
- Kolom E diisi hasil AI (atau "[AI tak diaktifkan]" kalau tidak ada API key)
- Tidak ada baris dobel

**Bukti yang diperlukan:** screenshot sheet sebelum dan sesudah edit.

---

**Catatan:** Tes di akun Google user.
