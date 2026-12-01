// Makes WhatsApp see the client as a Mac app instead of "WEB" (reported fix for 405).
const fs = require("fs");
const path = require("path");

const PKGS = ["baileys-latest", "@whiskeysockets/baileys", "gifted-baileys"];
let patched = 0, seen = 0;

function walk(dir, out = []) {
  let list = [];
  try { list = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of list) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== "node_modules") walk(p, out); }
    else if (/validate-connection.*\.js$/.test(e.name)) out.push(p);
  }
  return out;
}

for (const pkg of PKGS) {
  const root = path.join(__dirname, "node_modules", pkg);
  if (!fs.existsSync(root)) continue;
  for (const file of walk(path.join(root, "lib"))) {
    seen++;
    try {
      const src = fs.readFileSync(file, "utf8");
      if (/Platform\.MACOS/.test(src) && !/Platform\.WEB\b/.test(src)) {
        console.log(`[patch] already ok: ${pkg}`);
        continue;
      }
      const out = src.replace(/(UserAgent\.Platform|Platform)\.WEB\b/g, "$1.MACOS");
      if (out !== src) {
        fs.writeFileSync(file, out);
        patched++;
        console.log(`[patch] ${pkg}: Platform.WEB -> Platform.MACOS (${path.relative(root, file)})`);
      } else {
        console.log(`[patch] ${pkg}: nothing to change in ${path.relative(root, file)}`);
      }
    } catch (e) {
      console.log(`[patch] ${pkg}: skipped (${e.message})`);
    }
  }
}
console.log(`[patch] done: ${patched} file(s) patched, ${seen} checked`);
