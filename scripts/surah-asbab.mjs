// «ما سبب نزول سورة كذا؟» للسور التي يُسأل عنها في البحث. النص في surah-asbab.json منسوب إلى كتابه وصفحته،
// واعتمده يوسف في 29 ديسمبر 2026، فلا تُضاف سورة ولا تُبدَّل كلمة قبل أن يراها. يستعمله build-content.mjs.
import { readFileSync } from "node:fs";

export const ASBAB = JSON.parse(readFileSync(new URL("surah-asbab.json", import.meta.url), "utf8"));
export const surahTitle = (n, name) => `سبب تسمية سورة ${name}${ASBAB[n] ? " وسبب نزولها" : "، والجزء والصفحة"}`;
export const asbabSection = (n, name) => ASBAB[n]
  ? `<section><h2>ما سبب نزول سورة ${name}؟</h2><p>${ASBAB[n].text}</p><p class="src">المصدر: ${ASBAB[n].src}</p></section>\n` : "";
