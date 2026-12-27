// كل ذكر ظاهر بنصه ومصدره، والصفحات مطابقة للمولّد، وبلا شرطات، والأوراق موجودة.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { PAGES, buildAdhkar } from "./build-adhkar.mjs";
const root = new URL("..", import.meta.url), read = (f) => readFileSync(new URL(f, root), "utf8");
assert.deepEqual(buildAdhkar(true), [], "شغّل scripts/build-adhkar.mjs");
assert.deepEqual(PAGES.map((p) => p.items.length), [7, 9, 5]);
for (const { slug, items } of PAGES) {
  const main = read(`adhkar/${slug}/index.html`).match(/<main[\s\S]*<\/main>/)[0];
  assert.equal(new Set(items.map((x) => x.id)).size, items.length, slug);
  assert.equal(main.match(/aria-current="page"/g).length, 1, slug);
  for (const x of items) {
    assert.match(x.src, /^صحيح (البخاري|مسلم) \(\d+\)$/, x.id);
    assert.ok(main.includes(`«${x.hadith}»</p><p class="src">${x.src}</p>`) && (x.quran ? x.quran.every(([, t]) => main.includes(`<p class="ayah">${t}</p>`)) : main.includes(x.dhikr)), x.id);
    if (x.morning) assert.ok(main.includes(`<p class="dhikr">${x.morning.dhikr}</p>`) && main.includes(x.morning.src) && main.includes(`«${x.morning.origin}»</p><p class="src">${x.morning.originSrc}</p>`), `${x.id}: صيغة الصباح`);
    // العدد لا يُكتب إلا إن ورد في لفظ الحديث أو في سياقه المنقول
    if (!x.times.startsWith("لم يُذكر")) assert.match(x.hadith + x.says, /مِائَةَ مَرَّةٍ|مئة مرة|ثَلَاثَ مَرَّاتٍ|ثَلَاثًا|وَثَلَاثُونَ/, x.id);
  }
  assert.doesNotMatch(main.replace(/<[^>]+>/g, " "), /[—–]/, slug);
  assert.ok(existsSync(new URL(`assets/adhkar-${slug}.pdf`, root)), slug);
  for (const f of ["adhkar/index.html", "adhkar/fadl/index.html", "sitemap.xml", "llms.txt"]) assert.ok(read(f).includes(`/adhkar/${slug}/`), `${f}: ${slug}`);
}
// نص الآيات مقفل: أي تغيير في حرف أو حركة يوقف الاختبار
const ayat = JSON.parse(read("scripts/ayat.json"));
assert.equal(createHash("sha256").update(Object.entries(ayat).filter(([k]) => k !== "_").map((x) => x.join("=")).join("\n")).digest("hex"), "46a6f2bbacba504774cabaaf1b02e588086173018f51228e0813643d15459146");
assert.ok(read("adhkar/nawm/index.html").includes("tanzil.net") && existsSync(new URL("assets/OFL-Amiri.txt", root)));
console.log("adhkar: ناجح");
