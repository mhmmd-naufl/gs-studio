# Mode Build: bangun bot / automasi dari nol atau tambah fitur

Digunakan saat bikin project baru atau menambah fitur ke project yang sudah jalan.

## Alur

### 1. Cek apa yang sudah ada

- Baca `PROJECT.md` user (jika ada). Kalau tidak ada, bikin dari `templates/PROJECT.md`.
- Cek script properties yang sudah ada (kunci saja).
- Cek trigger yang aktif.

Jangan asumsikan project kosong — lihat dulu.

### 2. Tentukan scope

Buat daftar fitur yang akan dibuat. Tandai:
- Fitur inti (wajib ada di v1)
- Fitur opsional (bisa nant
i)

Kalau user minta banyak hal sekaligus, prioritaskan dan konfirmasi ulang.

### 3. Pilih kerangka

| Kebutuhan | Template |
|---|---|
| Bot Telegram (polling) | `templates/bot.gs` |
| Bot Telegram (webhook via Web App) | `templates/webhook.gs` |
| Trigger waktu / onEdit / onFormSubmit | `templates/trigger.gs` |
| Automasi Google Calendar | `templates/calendar.gs` |
| Automasi Gmail | `templates/gmail.gs` |
| Simpan dulu, AI belakangan | `templates/trigger.gs` + `references/openrouter.md` |

### 4. Bangun satu modul, tes satu modul

Urutan standar:
1. Simpan data ke Sheets → tes
2. Koneksi ke AI (opsional) → tes
3. Kirim pesan Telegram → tes
4. Gabungkan alur → tes

Jangan bangun semua baru tes sekali. Setiap modul punya tes sendiri.

### 5. Checklist regresi

Sebelum klaim selesai, jalankan `templates/REGRESSION.md`:
- [ ] Semua fitur inti jalan
- [ ] Error di satu modul tidak merusak modul lain
- [ ] Data di Sheets utuh (tidak ada baris dobel, kolom bergeser)
- [ ] Tidak ada secret di log
- [ ] Token tersamar di output diagnose

### 6. Dokumentasi

Perbarui `PROJECT.md` user:
- Fitur baru yang ditambahkan
- Script properties yang dibutuhkan
- Trigger yang aktif
- Cara tes

## Aturan build

- **Simpan data dulu, proses AI belakangan** — selalu. AI boleh gagal, data tidak boleh hilang.
- **Cegah pesan dobel** — kunci pesan per chat_id sebelum proses. Lihat `references/sheets.md`.
- **Jangan mengarang nama model atau limit** — cek `references/telegram.md`. Yang belum terverifikasi, tandai `belum terverifikasi`.
- **Secret hanya di Script Properties** — tidak boleh hardcode.
