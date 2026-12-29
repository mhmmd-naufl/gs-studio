/**
 * gas-studio — validasi struktur skill
 *
 * Jalan: node scripts/check.js [path-ke-skill]
 * Return: 0 kalau valid, 1 kalau ada masalah.
 *
 * Dipakai juga sebagai tes: tes di tests/ import module ini.
 */

const fs = require("fs");
const path = require("path");

// ── Struktur yang wajib ada ──
const REQUIRED_FILES = [
  "SKILL.md",
  "README.md",
  "LICENSE",
  "modes/doctor.md",
  "modes/build.md",
  "references/telegram.md",
  "references/sheets.md",
  "references/security.md",
  "references/pitfalls.md",
  "references/openrouter.md",
  "references/calendar-gmail.md",
  "templates/bot.gs",
  "templates/trigger.gs",
  "templates/webhook.gs",
  "templates/calendar.gs",
  "templates/gmail.gs",
  "templates/PROJECT.md",
  "templates/REGRESSION.md",
  "scripts/diagnose.gs",
  "scripts/check.js",
  "tests/check.test.js"
];

// ── Aturan isi SKILL.md ──
function checkSkillMd(content) {
  const errors = [];
  // Frontmatter wajib: name + description (boleh multi-line YAML block)
  const fmMatch = content.match(/^---\n([\s\S]*?)\n---/);
  if (!fmMatch) {
    errors.push("SKILL.md: frontmatter tidak ditemukan");
  } else {
    const fm = fmMatch[1];
    if (!/\bname:\s*.+/m.test(fm)) {
      errors.push("SKILL.md: field 'name' tidak ada");
    }
    // description boleh berupa YAML block (|, >) atau string biasa
    if (!/\bdescription:\s*(\S|\||>)/m.test(fm)) {
      errors.push("SKILL.md: field 'description' kosong");
    }
  }
  if (content.length > 4000) {
    errors.push("SKILL.md: terlalu panjang (" + content.length + " char) — pindahkan detail ke file lain");
  }
  // Aturan wajib harus disebut (case-insensitive)
  if (!/simpan data dulu/i.test(content)) {
    errors.push("SKILL.md: aturan 'simpan data dulu' tidak ditemukan");
  }
  if (!/konfirmasi/i.test(content)) {
    errors.push("SKILL.md: aturan konfirmasi sebelum hapus/kirim massal tidak ditemukan");
  }
  // SKILL.md harus pendek (detail di file lain)
  if (content.length > 4000) {
    errors.push("SKILL.md: terlalu panjang (" + content.length + " char) — pindahkan detail ke file lain");
  }
  // version: opsional tapi kalau ada, harus terisi
  const verLine = content.match(/^version:\s*(\S+)$/m);
  if (verLine && verLine[1] === "undefined") {
    errors.push("SKILL.md: version terisi 'undefined'");
  }
  // SKILL.md harus pendek (detail di file lain)
  if (content.length > 4000) {
    errors.push("SKILL.md: terlalu panjang (" + content.length + " char) — pindahkan detail ke file lain");
  }
  return errors;
}

// ── Aturan untuk template .gs ──
function checkGsTemplate(content, label) {
  const errors = [];
  // Apps Script tidak punya console.log — harus Logger.log
  if (/\bconsole\.(log|error|warn|info)\s*\(/.test(content)) {
    errors.push(label + ": ketemu console.* — di Apps Script pakai Logger.log");
  }
  if (!content.includes("requireProp_") && !content.includes("getProp_")) {
    errors.push(label + ": tidak ada akses Script Properties (getProp_/requireProp_)");
  }
  // Hardcode token: pola "5534123456:AA..." di dalam string literal
  if (/\b\d{6,}:[A-Za-z0-9_-]{30,}\b/.test(content)) {
    errors.push(label + ": terdeteksi token Telegram hardcoded");
  }
  // Hardcode API key OpenRouter / Gemini (boleh ada "-" di tengah)
  if (/sk-or-[A-Za-z0-9_-]{10,}/.test(content)) {
    errors.push(label + ": terdeteksi API key OpenRouter hardcoded");
  }
  return errors;
}

// ── Validasi utama ──
function validate(skillDir) {
  const results = [];
  const missing = [];

  for (const rel of REQUIRED_FILES) {
    const full = path.join(skillDir, rel);
    if (!fs.existsSync(full)) {
      missing.push(rel);
      continue;
    }
    const content = fs.readFileSync(full, "utf8");

    if (rel === "SKILL.md") {
      results.push(...checkSkillMd(content).map(e => ({ file: rel, error: e })));
    } else if (rel === "templates/bot.gs" || rel === "templates/trigger.gs" ||
        rel === "templates/webhook.gs" || rel === "templates/calendar.gs" ||
        rel === "templates/gmail.gs") {
      const gsErrors = checkGsTemplate(content, rel);
      // getProp_ / requireProp_ tidak wajib untuk calendar.gs dan gmail.gs
      if ((rel === "templates/calendar.gs" || rel === "templates/gmail.gs") &&
          !gsErrors.some(e => e.includes("Script Properties"))) {
        // OK — biarkan tanpa cek Script Properties
      }
      results.push(...gsErrors.map(e => ({ file: rel, error: e })));
    }
  }

  const allErrors = results.filter(r => r.error);
  return {
    ok: missing.length === 0 && allErrors.length === 0,
    missingFiles: missing,
    errors: allErrors,
    checkedFiles: REQUIRED_FILES.length - missing.length
  };
}

// ── CLI ──
if (require.main === module) {
  const dir = process.argv[2] || path.join(__dirname, "..");
  const res = validate(dir);
  console.log("check.js — hasil validasi");
  console.log("File diperiksa: " + res.checkedFiles + "/" + REQUIRED_FILES.length);
  if (res.missingFiles.length) {
    console.log("File hilang:");
    res.missingFiles.forEach(f => console.log("  - " + f));
  }
  if (res.errors.length) {
    console.log("Error:");
    res.errors.forEach(e => console.log("  [" + e.file + "] " + e.error));
  }
  if (res.ok) {
    console.log("Status: VALID");
    process.exit(0);
  } else {
    console.log("Status: GAGAL (" + res.missingFiles.length + " hilang, " + res.errors.length + " error)");
    process.exit(1);
  }
}

module.exports = { validate, REQUIRED_FILES, checkSkillMd, checkGsTemplate };
