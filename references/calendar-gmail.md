# Google Calendar + Gmail — referensi Apps Script

## Google Calendar

### Akses

- `CalendarApp.getCalendars()` — list semua kalender
- `CalendarApp.getCalendarById(id)` — ambil satu kalender
- `CalendarApp.createCalendar()` — bikin kalender baru

**Catatan:** butuh izin akses Calendar saat install. Kalau izin belum ada, script error.

### Struktur sheet yang disarankan

Sheet `events`:
| Kolom | Isi |
|---|---|
| A | judul |
| B | start (ISO 8601 atau date) |
| C | end |
| D | location |
| E | description |
| F | status (`baru` / `selesai` / `gagal` / `hapus` / `dihapus`) |
| G | event_id (diisi setelah event dibuat) |
| H | error |

### Buat event

```js
function createEventFromSheet_() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("events");
  const cal = CalendarApp.getCalendars()[0]; // atau CalendarApp.getCalendarById(id)
  const lastRow = sheet.getLastRow();
  const values = sheet.getRange(2, 1, Math.max(lastRow - 1, 1), 8).getValues();

  values.forEach(function (row, i) {
    if (row[5] !== "baru") return;
    const key = "event_" + (i + 2);
    if (isLocked_(key)) return;
    setLock_(key);
    try {
      const event = cal.createEvent(
        row[0], parseDate_(row[1]), parseDate_(row[2]),
        { location: row[3], description: row[4] }
      );
      sheet.getRange(i + 2, 6).setValue("selesai");
      sheet.getRange(i + 2, 7).setValue(event.getId());
    } catch (err) {
      sheet.getRange(i + 2, 6).setValue("gagal");
      sheet.getRange(i + 2, 8).setValue(String(err.message).slice(0, 300));
    } finally {
      clearLock_(key);
    }
  });
}
```

### Hapus event

```js
function deleteEventById_(eventId) {
  const cal = CalendarApp.getCalendars()[0];
  const event = cal.getEvent(eventId);
  if (event) event.removeFromCalendar();
}
```

**PENTING:** Hapus event = hapus data. Minta konfirmasi ke user.

### Limit (belum terverifikasi)

- Jumlah event per hari / per kalender: cek [developers.google.com/calendar](https://developers.google.com/calendar)
- Waktu trigger time-driven: maks 5 menit

## Gmail

### Akses

- `GmailApp.getInbox()` — inbox
- `GmailApp.getThreads()` — semua thread
- `GmailApp.sendEmail(to, subject, body, options)` — kirim email
- `GmailApp.searchQuery(query)` — cari email

**Catatan:** butuh izin akses Gmail saat install.

### Struktur sheet yang disarankan

Sheet `email`:
| Kolom | Isi |
|---|---|
| A | timestamp |
| B | id_email |
| C | from |
| D | subject |
| E | status (`baru` / `diproses` / `gagal`) |

Sheet `email_out`:
| Kolom | Isi |
|---|---|
| A | to |
| B | cc |
| C | subject |
| D | body |
| E | status (`baru` / `kirim` / `gagal`) |
| F | timestamp (jika sudah dikirim) |

### Baca inbox

```js
function fetchInbox_() {
  const threads = GmailApp.getInbox().getThreads(10); // 10 thread terbaru
  threads.forEach(function (thread) {
    const msg = thread.getMessage(0);
    // Simpan dulu, baru proses
    saveEmail_(msg.getId(), msg.getFrom(), msg.getSubject());
  });
}
```

### Kirim email

```js
function sendEmail_() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("email_out");
  const lastRow = sheet.getLastRow();
  const values = sheet.getRange(2, 1, Math.max(lastRow - 1, 1), 6).getValues();

  values.forEach(function (row, i) {
    if (row[4] !== "baru") return;
    const key = "send_" + row[0] + "_" + row[2];
    if (isLocked_(key)) return;
    setLock_(key);
    try {
      const options = {};
      if (row[1]) options.ccRecipient = row[1];
      GmailApp.sendEmail(row[0], row[2], row[3], options);
      sheet.getRange(i + 2, 5).setValue("kirim");
    } catch (err) {
      sheet.getRange(i + 2, 5).setValue("gagal");
    } finally {
      clearLock_(key);
    }
  });
}
```

**PENTING:** Kirim email massal (> 10 email) = minta konfirmasi ke user dulu.

### Limit (belum terverifikasi)

- Jumlah email yang bisa dibaca / dikirim per hari: cek [developers.google.com/gmail](https://developers.google.com/gmail)
- `GmailApp.getInbox().getThreads(n)` — n = jumlah thread, bukan jumlah email
