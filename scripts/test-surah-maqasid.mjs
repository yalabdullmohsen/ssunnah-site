// كل سورة لها موضوع يخصها: لا قائمة مكررة بين سورتين، والمقصود ظاهر بنصه ومصدره، والوصف لا يتكرر.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SURAHS } from "./build-mushaf.mjs";
import { LESSONS_HELD } from "./build-content.mjs";
import { MAQASID, TEMPLATED_THEMES, maqsudDesc, maqsudSection, patchPage } from "./surah-maqasid.mjs";
const read = (n) => readFileSync(new URL(`../quran/surah-stories/${n}/index.html`, import.meta.url), "utf8");
assert.equal(Object.keys(MAQASID).length, 101);
assert.equal(new Set(Object.values(MAQASID).map((x) => x.text)).size, 101);
// ما حُذف من الدروس لا يعود إلى الصفحة.
for (const [n, held] of Object.entries(LESSONS_HELD)) for (const l of held) assert.ok(!read(n).includes(l), `درس محذوف عاد إلى سورة ${n}: ${l}`);
const themes = new Map(), descs = new Map();
SURAHS.forEach(([name], i) => {
  const n = i + 1, html = read(n), desc = html.match(/<meta name="description" content="(.*?)">/)[1];
  assert.ok(!descs.has(desc) && [...desc].length <= 155, `وصف ${name}`);
  descs.set(desc, n);
  const list = html.match(/<h2>موضوعاتها<\/h2><ul>(.*?)<\/ul>/)?.[1].replace(/<\/li><li>/g, "، ").replace(/<[^>]+>/g, "");
  if (!MAQASID[n]) {
    assert.ok(list && !TEMPLATED_THEMES.includes(list) && !themes.has(list), `موضوعات ${name} مكررة أو قالبية`);
    themes.set(list, n);
    return;
  }
  assert.ok(!list && html.includes(maqsudSection(n)) && desc === maqsudDesc(n), name);
  assert.equal(patchPage(n, html), html, name);
  assert.doesNotMatch(MAQASID[n].text, /[—–{}()]| - |\s،|،،/, name);
  for (const [, json] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(json);
});
console.log("surah-maqasid: ناجح");
