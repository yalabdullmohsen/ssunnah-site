#!/usr/bin/env node
// حالة الإصدار القادم في موضع واحد: scripts/upcoming-release.json.
// بعد صدوره في App Store: اجعل "released" هي true ثم شغّل: node scripts/build-upcoming.mjs
// يكتب ما بين <!--up:KEY--> و<!--/up--> في الصفحات. --check للفحص دون كتابة.
// بعد النشر يُنقل الإصدار إلى سجل ثابت، وتُوحّد أرقام الإصدار المتاح (test-press-locales).
import { readFileSync, writeFileSync } from "node:fs";

const ROOT = new URL("../", import.meta.url);
const { version: v, released } = JSON.parse(readFileSync(new URL("scripts/upcoming-release.json", ROOT), "utf8"));

const TEXT = released
  ? {
      title: `الجديد في الإصدار ${v}`,
      status: `متاح الآن في App Store.`,
      tag: `جديد ${v}`,
      "title-en": `New in version ${v}`,
      "status-en": `Available now on the App Store.`,
    }
  : {
      title: `قادم في الإصدار ${v}`,
      status: `قادم في الإصدار ${v}: لم يصدر بعد، وهو قيد مراجعة آبل.`,
      tag: `قادم في ${v}`,
      "title-en": `Coming in version ${v}`,
      "status-en": `Coming in version ${v}: not released yet, currently in Apple review.`,
    };

const FILES = ["index.html", "features/index.html", "features/quran-plans/index.html", "releases/index.html", "press/index.html", "press/en/index.html", "llms.txt"];
const MARK = /<!--up:([a-z-]+)-->[\s\S]*?<!--\/up-->/g;
const check = process.argv.includes("--check");
const stale = [];
for (const file of FILES) {
  const url = new URL(file, ROOT);
  const old = readFileSync(url, "utf8");
  if (!old.match(MARK)) {
    // بعد ترقية الإصدار إلى سجل تاريخي ثابت لا نغيّر حالته إذا أعددنا الإصدار القادم.
    if (file === "releases/index.html" && released && old.includes(`<section id="v${v.replaceAll(".", "-")}">`)) continue;
    stale.push(`${file}: لا علامة`); continue;
  }
  const next = old.replace(MARK, (all, key) => {
    if (!(key in TEXT)) throw new Error(`${file}: مفتاح غير معروف ${key}`);
    return `<!--up:${key}-->${TEXT[key]}<!--/up-->`;
  });
  if (next === old) continue;
  if (check) stale.push(`${file}: متأخرة عن scripts/upcoming-release.json`);
  else writeFileSync(url, next);
}
if (stale.length) { console.error(stale.join("\n")); process.exit(1); }
