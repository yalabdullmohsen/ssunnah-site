#!/usr/bin/env node
// مقصود السورة لسبع وتسعين سورة كانت قائمة موضوعاتها قالبًا واحدًا مكررًا لا يخص السورة.
// النص في surah-maqasid.json منقول من بصائر ذوي التمييز ونظم الدرر، ولا يُلخَّص ولا تُبدَّل كلمة. يستعمله build-content.mjs.
// الاستعمال: node scripts/surah-maqasid.mjs يحدّث الصفحات المنشورة دون بيانات التطبيق، و--check للفحص.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { SURAHS, where } from "./build-mushaf.mjs";

const root = new URL("..", import.meta.url);
export const MAQASID = JSON.parse(readFileSync(new URL("surah-maqasid.json", import.meta.url), "utf8"));
/** قوائم القالب التي استُبدلت. */
export const TEMPLATED_THEMES = ["التوحيد، البعث، الدعوة والصبر", "التشريع، بناء المجتمع المسلم، التوجيه التربوي", "التوحيد، العبرة من قصص الأنبياء، البعث والجزاء", "التشريع والأحكام، العبرة من القصص، بناء المجتمع"];
const ORDINAL = { 1: "الأول", 11: "الحادي عشر", 22: "الثاني والعشرون" };
const BOOKS = { fayruz: ["الفيروزآبادي", "بصائر ذوي التمييز"], biqai: ["البقاعي", "نظم الدرر"] };

export function maqsudSection(n) {
  const { text, book, part, cut } = MAQASID[n], [author, title] = BOOKS[book];
  return `<section><h2>مقصود السورة</h2><p>«${text}»</p><p class="src">من كلام ${author} في «${title}»، الجزء ${ORDINAL[part]}${cut ? "، مختصرًا من أوله" : ""}</p></section>`;
}
/** وصف الصفحة: أول العبارات الكاملة التي يتسع لها. */
export function maqsudDesc(n, max = 155) {
  const [name, ayat] = SURAHS[n - 1], head = `سورة ${name} ${where(n)}، وعدد آياتها ${ayat}. سبب تسميتها ومقصودها: `;
  const parts = MAQASID[n].text.split("، ");
  let out = head + parts[0];
  for (const p of parts.slice(1)) { if ([...out, ..."، ", ...p, "."].length > max) break; out += `، ${p}`; }
  return [...out].length < max ? `${out}.` : `سورة ${name} ${where(n)}، وعدد آياتها ${ayat}. سبب تسميتها ومقصودها ومصدرها.`;
}

export function patchPage(n, html) {
  const old = html.match(/<meta name="description" content="(.*?)">/)[1];
  return html.replaceAll(old, () => maqsudDesc(n))
    .replace(/<section><h2>(?:موضوعاتها|مقصود السورة)<\/h2>[\s\S]*?<\/section>/, () => maqsudSection(n));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes("--check");
  const stale = Object.keys(MAQASID).filter((n) => {
    const file = new URL(`quran/surah-stories/${n}/index.html`, root), html = readFileSync(file, "utf8"), next = patchPage(Number(n), html);
    if (html !== next && !check) writeFileSync(file, next);
    return html !== next;
  });
  if (check && stale.length) { console.error(`صفحات قديمة: ${stale.join("، ")}`); process.exitCode = 1; } else console.log(check ? "مطابقة" : `حُدّثت ${stale.length} صفحة`);
}
