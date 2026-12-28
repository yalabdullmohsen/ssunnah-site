// سكربت الأداة التي تُظهر حاويةً مخفية يجب أن يأتي بعد الحاوية مباشرة وقبل المحتوى التالي،
// وإلا رُسم المحتوى ثم دفعته الأداة عند ظهورها (CLS بلغ 0.49 في /wird/ قبل الإصلاح).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const pages = [
  ["wird/index.html", 'id="wird-out"', "wird-calc.js"],
  ["hifz-review/index.html", 'id="hifz-view"', "hifz-review.js"],
  ["hijri/index.html", 'id="hijri-app"', "hijri.js"],
];
for (const [file, box, script] of pages) {
  const html = readFileSync(new URL("../" + file, import.meta.url), "utf8");
  const at = html.search(new RegExp(`<script src="[^"]*assets/${script.replace(".", "\\.")}"></script>`));
  assert.ok(html.indexOf(box) > 0 && at > html.indexOf(box), `${file}: ${script} يأتي بعد ${box}`);
  assert.ok(at < html.indexOf("<!--tables:start-->"), `${file}: ${script} قبل المحتوى التالي للأداة`);
}
console.log("layout-shift: ok");
