// الجداول المكتوبة تطابق منطق الأداة، والورقة موجودة، والأسئلة الظاهرة هي نفسها في البيانات المنظمة.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { FAQ, SPANS, perDay, render, stops } from "./build-tables.mjs";
const root = new URL("..", import.meta.url), read = (f) => readFileSync(new URL(f, root), "utf8");
for (const days of [29, 30]) {
  const rows = stops(days);
  assert.equal(rows.length, days);
  assert.equal(rows.at(-1).at(-1), 604);
  const flat = rows.flat();
  assert.equal(flat.length, days * 5);
  assert.ok(flat.every((n, i) => !i || n > flat[i - 1]), "صفحات التوقف متزايدة");
}
assert.deepEqual(SPANS.map(([d]) => perDay(d)), ["86 أو 87", "60 أو 61", "40 أو 41", "30 أو 31", "20 أو 21", "10 أو 11", "6 أو 7", "3 أو 4", "1 أو 2"]);
for (const f of ["ramadan/index.html", "wird/index.html"]) {
  const html = read(f);
  assert.equal(render(f, html), html, `${f}: شغّل scripts/build-tables.mjs`);
  assert.doesNotMatch(html.match(/<!--tables:start-->[\s\S]*<!--tables:end-->/)[0].replace(/<[^>]+>/g, " "), /[—–]| - /, "بلا شرطات");
}
assert.ok(existsSync(new URL("assets/khatma-ramadan-29.pdf", root)));
for (const [q, a] of FAQ) assert.ok(read("wird/index.html").includes(`<h3>${q}</h3><p>${a}</p>`));
console.log("tables: ناجح");
