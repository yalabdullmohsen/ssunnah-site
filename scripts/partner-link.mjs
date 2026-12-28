#!/usr/bin/env node
// رابط حملة App Store لكل جهة. الاستعمال: node scripts/partner-link.mjs --pt <رقم المزوّد> --ct <رمز الجهة>
// pt من App Store Connect (App Analytics، «Campaign Links»)؛ لا يُخمَّن. ct حتى 40 حرفًا لاتينيًا أو رقمًا.
// روابط الموقع نفسه: ضع المعرّف في PT ثم node scripts/partner-link.mjs --apply (و--check للفحص). رابط بلا كوكيز ولا تتبع.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** معرّف المزوّد لروابط الموقع. فارغ = الروابط العادية بلا أي وسم. */
export const PT = "";

export const PLAIN = "https://apps.apple.com/app/id6791255718";

export function partnerLink({ pt, ct } = {}) {
  if (pt !== undefined && !/^\d{1,20}$/.test(pt)) throw new Error("pt يجب أن يكون أرقامًا فقط");
  if (ct !== undefined && !/^[A-Za-z0-9_-]{1,40}$/.test(ct)) throw new Error("ct يقبل حروفًا لاتينية وأرقامًا و- و_ حتى 40");
  if (!pt || !ct) return { url: PLAIN, warning: "بلا pt وct معًا لا تُقاس الحملة: هذا الرابط العادي." };
  return { url: `${PLAIN}?pt=${pt}&ct=${ct}&mt=8` };
}

/** يسم روابط المتجر في صفحة برمز قسمها (web-mushaf، web-home…). بلا pt يعيدها عادية. */
export function stamp(html, file, pt = PT) {
  const section = file.includes("/") ? file.split("/")[0] : file.replace(/\.html$/, "");
  const ct = `web-${section === "index" ? "home" : section}`.slice(0, 40);
  const url = pt ? partnerLink({ pt, ct }).url.replaceAll("&", "&amp;") : PLAIN;
  return html.replace(/href="https:\/\/apps\.apple\.com\/app\/id6791255718(\?[^"]*)?"/g, () => `href="${url}"`);
}

function applyToSite(check) {
  const root = new URL("..", import.meta.url);
  const files = execFileSync("git", ["ls-files", "*.html"], { cwd: root, encoding: "utf8" }).trim().split("\n");
  const stale = [];
  for (const file of files) {
    const url = new URL(file, root), html = readFileSync(url, "utf8"), next = stamp(html, file);
    if (next === html) continue;
    stale.push(file);
    if (!check) writeFileSync(url, next);
  }
  if (check && stale.length) { console.error(`روابط المتجر لا توافق PT في ${stale.length}: ${stale.slice(0, 10).join("، ")}`); process.exit(1); }
  console.log(`روابط المتجر: ${check ? "مطابقة" : `عُدّلت ${stale.length} صفحة`} (PT ${PT ? "مضبوط" : "فارغ"})`);
}

export function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 2) {
    const name = argv[i].replace(/^--/, "");
    if ((argv[i] !== "--pt" && argv[i] !== "--ct") || argv[i + 1] === undefined) throw new Error(`وسيط غير معروف أو بلا قيمة: ${argv[i]}`);
    out[name] = argv[i + 1];
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (["--apply", "--check"].includes(process.argv[2])) applyToSite(process.argv[2] === "--check");
  else try {
    const { url, warning } = partnerLink(parseArgs(process.argv.slice(2)));
    if (warning) console.error(`تنبيه: ${warning}`);
    console.log(url);
  } catch (error) {
    console.error(error.message);
    process.exit(2);
  }
}
