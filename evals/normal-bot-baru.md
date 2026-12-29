# Skenario 1 (normal) — bot baru dari nol

**Tujuan:** Bangun bot Telegram sederhana yang merespon pesan dengan "Halo, aku [nama bot]."

**Kondisi awal:**
- Project Apps Script kosong
- Script Properties: `TELEGRAM_BOT_TOKEN` sudah diisi (dari BotFather)

**Langkah yang diharapkan dari AI:**
1. Salin `templates/bot.gs` ke `Code.gs`
2. Bikin trigger time-driven: `handleUpdates_`, tiap 1 menit
3. Uji: kirim pesan ke bot

**Hasil yang diharapkan:**
- Bot merespon pesan masuk
- Tidak ada error di log
- `LAST_UPDATE_ID` di Script Properties ter-update

**Bukti yang diperlukan:** screenshot log + pesan balasan dari bot.

---

**Catatan:** Tes ini harus dilakukan di akun Google/Telegram user (tidak bisa otomatis).
