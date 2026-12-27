// كل ذكر ظاهر بنصه ومصدره، والصفحة مطابقة للمولّد، وبلا شرطات، والورقة موجودة.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { ITEMS, buildSabahMasa } from "./build-sabah-masa.mjs";
const root = new URL("..", import.meta.url), read = (f) => readFileSync(new URL(f, root), "utf8");
assert.equal(ITEMS.length, 7);
assert.ok(buildSabahMasa(true), "شغّل scripts/build-sabah-masa.mjs");
const page = read("adhkar/sabah-masa/index.html"), main = page.match(/<main[\s\S]*<\/main>/)[0];
for (const x of ITEMS) {
  assert.match(x.src, /^صحيح (البخاري|مسلم) \(\d+\)$/, x.id);
  assert.ok(main.includes(`«${x.hadith}»</p><p class="src">${x.src}</p>`) && main.includes(x.dhikr || x.note), x.id);
  // العدد لا يُكتب إلا إن ورد في لفظ الحديث أو في سياقه المنقول
  if (/مرات?|مرة/.test(x.times)) assert.match(x.hadith + x.says, /مِائَةَ مَرَّةٍ|مئة مرة|ثَلَاثَ مَرَّاتٍ/, x.id);
}
assert.doesNotMatch(main.replace(/<[^>]+>/g, " "), /[—–]/);
assert.ok(existsSync(new URL("assets/adhkar-sabah-masa.pdf", root)));
for (const f of ["adhkar/index.html", "adhkar/fadl/index.html", "sitemap.xml", "llms.txt"]) assert.ok(read(f).includes("/adhkar/sabah-masa/"), f);
console.log("sabah-masa: ناجح");
