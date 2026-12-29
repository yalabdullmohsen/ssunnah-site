// زر التنزيل في الترويسة وشريط التنزيل: نص واحد لكل الصفحات. والتبديل بحسب الجهاز (أندرويد والحاسوب) في assets/pwa.js.
// الاستعمال: node scripts/app-cta.mjs يضيفهما حيث ينقصان، و--check يفحص فقط. يستعمله build-content.mjs.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PLAIN, stamp } from "./partner-link.mjs";

const bar = (label, text, get, close) => `<div class="bar" id="bar" role="region" aria-label="${label}"><span>${text}</span><a class="btn sm" href="${PLAIN}">${get}</a><button type="button" class="x" aria-label="${close}">&#215;</button></div>`;
export const BAR = bar("تنزيل التطبيق", "<b>سُنّة</b> مجاني بلا إعلانات", "حمّل التطبيق", "إغلاق الشريط");
const BAR_EN = bar("Download the app", "<b>Sunnah</b> Free, no ads", "Download", "Close");
export const HEADER_BUTTON = `<a class="btn sm" href="${PLAIN}">حمّل التطبيق</a>`;
const HEADER_BUTTON_EN = `<a class="btn sm" href="${PLAIN}">Download</a>`;

// بلا زر ولا شريط: ما يُعرض في مواقع الآخرين، وصفحة أندرويد (لا تطبيق له)، والتحويلات.
const EXCLUDED = /^(embed\/.+|android)\/index\.html$/;
// بلا شريط: صفحتا الخطأ والانقطاع، ودليل الودجت وله شريطه الخاص.
const NO_BAR = /^(404|offline|prayer-times\/widget\/index)\.html$/;

export function place(html, file) {
  if (EXCLUDED.test(file) || html.includes('http-equiv="refresh"')) return html;
  const en = html.includes('<html lang="en"');
  let out = html.replace(/<header class="top">[\s\S]*?<\/header>/, (h) => (h.includes('class="btn sm"') ? h : h.replace("</div></header>", () => `${en ? HEADER_BUTTON_EN : HEADER_BUTTON}</div></header>`)));
  const mine = en ? BAR_EN : BAR, found = /<div class="bar" id="bar"[\s\S]*?<\/div>/;
  if (!NO_BAR.test(file)) out = found.test(out) ? out.replace(found, () => mine) : out.replace("</footer>", () => `</footer>\n${mine}`);
  return stamp(out, file);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = new URL("..", import.meta.url), check = process.argv.includes("--check"), stale = [];
  for (const file of execFileSync("git", ["ls-files", "*.html"], { cwd: root, encoding: "utf8" }).trim().split("\n")) {
    const url = new URL(file, root), html = readFileSync(url, "utf8"), next = place(html, file);
    if (next === html) continue;
    stale.push(file);
    if (!check) writeFileSync(url, next);
  }
  if (check && stale.length) { console.error(`زر التنزيل أو شريطه ناقص في ${stale.length}: ${stale.slice(0, 10).join("، ")}`); process.exit(1); }
  console.log(`زر التنزيل وشريطه: ${check ? "مطابقان" : `عُدّلت ${stale.length} صفحة`}`);
}
