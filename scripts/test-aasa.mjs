// يتحقق أن مسارات Universal Links حرفية، لها صفحة على الموقع، ويعرفها التطبيق.
// الاستعمال: node scripts/test-aasa.mjs [مجلد SunnahNative/Sources]  (مع المجلد يُبحث عن المسار في مصدر التطبيق)
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";

// صفحات يحوّلها WebLink في التطبيق إلى مسارها الداخلي (من 1.3.2). النسخ الأقدم قد تفتح لها صفحة أخرى (قرار يوسف 2026-12-26).
const MAPPED = ["/ramadan", "/game", "/lessons/add"];
// رابط تمرين المقطع، يقرؤه MushafRangeLink لا WebLink. 1.3.0 بلا associated-domains فلا يتأثر به.
const PRACTICE = ["/mushaf/repeat"];
const dirs = (p) => readdirSync(`.${p}`, { withFileTypes: true }).filter((e) => e.isDirectory() && existsSync(`.${p}/${e.name}/index.html`)).map((e) => `${p}/${e.name}`);
const DETAILS = [...dirs("/prophets"), ...dirs("/quran/surah-stories")];
// مسارات موجودة في التطبيق المنشور 1.3.0؛ لا يُضاف مسار قبل التحقق منه في RouteResolver.
const APP = ["/prayer-times", "/adhkar", "/mushaf", "/hadith", "/lessons", "/quiz", "/prophets", "/quran/surah-stories"];

const aasa = JSON.parse(readFileSync(".well-known/apple-app-site-association", "utf8"));
for (const { components } of aasa.applinks.details) {
  for (const c of components) {
    assert.deepEqual(Object.keys(c), ["/"], "المسار وحده، بلا استعلام ولا استثناءات");
    const p = c["/"];
    assert.ok(!/[*?]/.test(p), `نمط غير حرفي: ${p}`);
    const base = p.replace(/\/$/, "");
    assert.ok([...APP, ...MAPPED, ...PRACTICE, ...DETAILS].includes(base), `مسار لا يعرفه التطبيق: ${p}`);
    assert.ok(existsSync(`.${base}/index.html`), `لا صفحة للمسار: ${p}`);
  }
}
const listed = new Set(aasa.applinks.details.flatMap((d) => d.components.map((c) => c["/"].replace(/\/$/, ""))));
for (const p of DETAILS) assert.ok(listed.has(p), `صفحة منشورة لا تفتح في التطبيق: ${p}`);
const src = process.argv[2];
if (src) for (const p of [...APP, ...MAPPED, ...PRACTICE]) execFileSync("grep", ["-rqF", `"${p}"`, src]);
console.log("aasa: ok");
