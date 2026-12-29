// سبب النزول يظهر في صفحات سوره وحدها، بنصه ومصدره، والرواية التي ليست في الصحيحين منسوبة إلى من ذكرها.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SURAHS } from "./build-mushaf.mjs";
import { ASBAB, asbabSection } from "./surah-asbab.mjs";
assert.equal(Object.keys(ASBAB).length, 10);
SURAHS.forEach(([name], i) => {
  const n = i + 1, html = readFileSync(new URL(`../quran/surah-stories/${n}/index.html`, import.meta.url), "utf8");
  assert.equal(html.includes("ما سبب نزول سورة"), Boolean(ASBAB[n]), name);
  if (!ASBAB[n]) return;
  const { text, src } = ASBAB[n];
  assert.ok(html.includes(asbabSection(n, name)), name);
  assert.doesNotMatch(text + src, /[—–<>]| - /, name);
  assert.match(src, /^رواه (البخاري|مسلم) \(\d+\)|للواحدي|للسيوطي/, name);
  if (!src.startsWith("رواه")) assert.match(text, /الواحدي|السيوطي/, name);
});
console.log("surah-asbab: ناجح");
