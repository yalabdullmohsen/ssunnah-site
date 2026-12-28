// سكربت الأداة التي تُظهر حاويةً مخفية يجب أن يأتي بعد الحاوية مباشرة وقبل المحتوى التالي،
// وإلا رُسم المحتوى ثم دفعته الأداة عند ظهورها (CLS بلغ 0.49 في /wird/ قبل الإصلاح).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const pages = [
  ["wird/index.html", 'id="wird-out"', "wird-calc.js"],
  ["hifz-review/index.html", 'id="hifz-view"', "hifz-review.js"],
  ["hijri/index.html", 'id="hijri-app"', "hijri.js"],
  ["ramadan/index.html", 'id="khatma-out"', "khatma.js"],
];
for (const [file, box, script] of pages) {
  const html = readFileSync(new URL("../" + file, import.meta.url), "utf8");
  const at = html.search(new RegExp(`<script src="[^"]*assets/${script.replace(".", "\\.")}"></script>`));
  assert.ok(html.indexOf(box) > 0 && at > html.indexOf(box), `${file}: ${script} يأتي بعد ${box}`);
  assert.ok(at < html.indexOf("<!--tables:start-->"), `${file}: ${script} قبل المحتوى التالي للأداة`);
}
// تحدي المسابقة مولَّد ومخفي، فسكربته متزامن بعده مباشرة (defer كان يدفع الأسئلة: CLS 0.28).
const quiz = readFileSync(new URL("../quiz/index.html", import.meta.url), "utf8");
const end = quiz.indexOf("<!--challenge:end-->");
assert.ok(end > 0, "quiz: علامة نهاية التحدي موجودة");
assert.match(quiz.slice(end), /^<!--challenge:end-->\s*<script src="\/assets\/quiz-challenge\.js"><\/script>/, "quiz: السكربت متزامن بعد التحدي مباشرة");
const hifz = readFileSync(new URL("../hifz-review/index.html", import.meta.url), "utf8");
assert.ok(hifz.indexOf("hifz-review.js") < hifz.indexOf('<aside class="cta">'), "hifz-review: السكربت قبل بطاقة التطبيق");
assert.match(readFileSync(new URL("../assets/site.css", import.meta.url), "utf8"), /max-width:899px\)\{html\{scroll-padding-bottom:/, "الشريط المثبت لا يغطي العنصر المركَّز");
console.log("layout-shift: ok");
