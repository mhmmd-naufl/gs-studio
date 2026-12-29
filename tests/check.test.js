/**
 * Tes untuk scripts/check.js
 * Jalan: node --test tests/
 */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { validate, checkSkillMd, checkGsTemplate, REQUIRED_FILES } =
  require("../scripts/check.js");

// ── Helper: bikin skill dummy di temp dir ──
function makeSkill(dir, overrides = {}) {
  REQUIRED_FILES.forEach(rel => {
    const full = path.join(dir, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    let content = "# dummy " + rel + "\n";
    if (rel === "SKILL.md") {
      content = [
        "---",
        "name: gas-studio-test",
        "description: dummy description",
        "---",
        "# gas-studio",
        "Aturan: simpan data dulu, proses AI belakangan.",
        "Minta konfirmasi sebelum hapus data atau kirim massal.",
        "Kumpulkan bukti, temukan penyebab, perbaiki satu hal, lalu tes."
      ].join("\n");
    }
    if (rel === "templates/bot.gs" || rel === "templates/trigger.gs" ||
        rel === "templates/webhook.gs" || rel === "templates/calendar.gs" ||
        rel === "templates/gmail.gs") {
      content = "function getProp_(k){return null;}\n// dummy template\n";
    }
    if (overrides[rel]) content = overrides[rel];
    fs.writeFileSync(full, content);
  });
}

test("skill lengkap dan valid → ok: true", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "gas-test-"));
  makeSkill(dir);
  const res = validate(dir);
  assert.strictEqual(res.ok, true, JSON.stringify(res, null, 2));
  assert.strictEqual(res.missingFiles.length, 0);
  assert.strictEqual(res.errors.length, 0);
  fs.rmSync(dir, { recursive: true, force: true });
});

test("file hilang → dilaporkan di missingFiles", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "gas-test-"));
  makeSkill(dir, { "references/telegram.md": undefined });
  // Hapus satu file
  fs.rmSync(path.join(dir, "references", "telegram.md"));
  const res = validate(dir);
  assert.strictEqual(res.ok, false);
  assert.ok(res.missingFiles.includes("references/telegram.md"));
  fs.rmSync(dir, { recursive: true, force: true });
});

test("SKILL.md tanpa frontmatter → error", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "gas-test-"));
  makeSkill(dir, { "SKILL.md": "# tanpa frontmatter" });
  const res = validate(dir);
  assert.strictEqual(res.ok, false);
  assert.ok(res.errors.some(e => e.file === "SKILL.md"));
  fs.rmSync(dir, { recursive: true, force: true });
});

test("SKILL.md tanpa aturan 'simpan data dulu' → error", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "gas-test-"));
  makeSkill(dir, { "SKILL.md": "---\nname: x\ndescription: y\n---\ntanpa aturan wajib" });
  const res = validate(dir);
  assert.ok(res.errors.some(e =>
    e.file === "SKILL.md" && e.error.includes("simpan data dulu")));
  fs.rmSync(dir, { recursive: true, force: true });
});

test("template .gs dengan token hardcoded → error", () => {
  const bad = checkGsTemplate(
    'const TOKEN = "5534123456:AAbbbcccddd-eeeefff4443332221100";',
    "templates/bot.gs");
  assert.ok(bad.some(e => e.includes("hardcoded")));
  fs.mkdtempSync(path.join(os.tmpdir(), "gas-test-x")); // noop, hanya untuk gaya
});

test("template .gs dengan API key hardcoded → error", () => {
  const bad = checkGsTemplate(
    'const KEY = "sk-or-v1-abcdef123456";',
    "templates/bot.gs");
  assert.ok(bad.some(e => e.includes("hardcoded")));
});

test("template .gs bersih → tidak ada error", () => {
  const clean = checkGsTemplate(
    'function f(){ const t = requireProp_("TELEGRAM_BOT_TOKEN"); Logger.log(t); }\n',
    "templates/bot.gs");
  assert.strictEqual(clean.length, 0);
});

test("template .gs dengan console.log → error", () => {
  const bad = checkGsTemplate(
    'function f(){ console.log("halo"); }\n',
    "templates/bot.gs");
  assert.ok(bad.some(e => e.includes("console")));
});

test("checkSkillMd: frontmatter valid → tidak ada error frontmatter", () => {
  const err = checkSkillMd("---\nname: a\ndescription: b\n---\nSimpan data dulu, proses AI belakalan. Minta konfirmasi sebelum hapus.");
  assert.strictEqual(err.length, 0);
});
