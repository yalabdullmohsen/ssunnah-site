// يتحقق أن مسارات Universal Links حرفية، لها صفحة على الموقع، ويعرفها التطبيق.
// الاستعمال: node scripts/test-aasa.mjs [مجلد SunnahNative/Sources]  (مع المجلد يُبحث عن المسار في مصدر التطبيق)
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

// مسارات موجودة في التطبيق المنشور 1.3.0؛ لا يُضاف مسار قبل التحقق منه في RouteResolver.
const APP = ["/prayer-times", "/adhkar", "/mushaf", "/hadith", "/lessons", "/quiz", "/prophets", "/quran/surah-stories"];

const aasa = JSON.parse(readFileSync(".well-known/apple-app-site-association", "utf8"));
for (const { components } of aasa.applinks.details) {
  for (const c of components) {
    assert.deepEqual(Object.keys(c), ["/"], "المسار وحده، بلا استعلام ولا استثناءات");
    const p = c["/"];
    assert.ok(!/[*?]/.test(p), `نمط غير حرفي: ${p}`);
    const base = p.replace(/\/$/, "");
    assert.ok(APP.includes(base), `مسار لا يعرفه التطبيق: ${p}`);
    assert.ok(existsSync(`.${base}/index.html`), `لا صفحة للمسار: ${p}`);
  }
}
const src = process.argv[2];
if (src) for (const p of APP) execFileSync("grep", ["-rqF", `"${p}"`, src]);
console.log("aasa: ok");
