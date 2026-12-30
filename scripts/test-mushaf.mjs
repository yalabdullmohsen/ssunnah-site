// أرقام الفهرس متسلسلة وصحيحة المجاميع، وظاهرة في /quran/ وفي صفحة كل سورة، والورقة موجودة.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { FAQ, JUZ, SURAHS, buildMushaf, where, whereSection } from "./build-mushaf.mjs";
const root = new URL("..", import.meta.url), read = (f) => readFileSync(new URL(f, root), "utf8");
assert.equal(SURAHS.length, 114);
assert.equal(SURAHS.reduce((n, s) => n + s[1], 0), 6236);
assert.equal(JUZ.length, 30);
// الأرقام نفسها في جدول المراجعة المنقول من التطبيق
await import("../assets/khatma.js"); await import("../assets/khatma-group.js"); await import("../assets/hifz-review.js");
SURAHS.forEach((s, i) => assert.deepEqual(globalThis.HifzReview.SURAHS[i].slice(1, 3), [s[4], s[5]], s[0]));
JUZ.forEach((j, i) => assert.equal(globalThis.KhatmaGroup.juz(i + 1).first, j[2], `الجزء ${i + 1}`));
const juzAt = (page) => JUZ.filter(([, , p]) => p <= page).length;
SURAHS.forEach(([name, , a, b, from, to], i) => {
  const next = SURAHS[i + 1];
  assert.ok(from <= to && a <= b, name);
  if (next) assert.ok(next[4] === to || next[4] === to + 1, `${name}: الصفحات متصلة`); else assert.equal(to, 604);
  // الجزء من الصفحة وحدها قد يزيد واحدًا عند بداية جزء وسط صفحة، ولا يقل
  assert.ok(juzAt(from) - a <= 1 && juzAt(from) >= a && juzAt(to) >= b && juzAt(to) - b <= 1, `${name}: الجزء يوافق الصفحة`);
});
JUZ.forEach(([s, ayah, page], i) => {
  const [, ayat, a, b, from, to] = SURAHS[s - 1];
  assert.ok(ayah <= ayat && page >= from && page <= to && a <= i + 1 && b >= i + 1, `بداية الجزء ${i + 1}`);
});
assert.equal(where(36), "في الجزأين 22 و23، من صفحة 440 إلى 445");
assert.equal(where(114), "في الجزء 30، صفحة 604");
assert.ok(buildMushaf(true), "شغّل scripts/build-mushaf.mjs");
const page = read("quran/index.html");
// لا ترث بطاقة المشاركة الخاصة بقصص السور من قالبها.
assert.match(page, /<meta property="og:image" content="https:\/\/ssunnah\.com\/assets\/og\.png">/);
assert.match(page, /<meta property="og:image:alt" content="سُنّة: يومك مع القرآن والسنة">/);
assert.doesNotMatch(page, /og-stories\.jpg|og:image:alt" content="قصص السور"/);
assert.ok(existsSync(new URL("assets/og.png", root)));
for (const [q, a] of FAQ) assert.ok(page.includes(`<h3>${q}</h3><p>${a}</p>`), q);
SURAHS.forEach(([name], i) => {
  const html = read(`quran/surah-stories/${i + 1}/index.html`);
  assert.ok(html.includes(whereSection(i + 1)) && html.includes(`<h1>سورة ${name}</h1>`), name);
  assert.doesNotMatch(html.match(/<main[\s\S]*<\/main>/)[0].replace(/<[^>]+>/g, " "), /[—–]/, `${name}: بلا شرطات`);
});
assert.doesNotMatch(page.match(/<main[\s\S]*<\/main>/)[0].replace(/<[^>]+>/g, " "), /[—–]/);
assert.ok(existsSync(new URL("assets/quran-index.pdf", root)));
console.log("mushaf: ناجح");
