// تحدي 3 أسئلة. الاستعمال: node scripts/test-quiz-challenge.mjs [مجلد app/ios/Data]
import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
await import("../assets/quiz-challenge.js"); const Q = globalThis.QuizChallenge;
let s = Q.answer([], 0, 2, 3); s = Q.answer(s, 0, 1, 3); assert.deepEqual(s, [2], "النقر المتكرر لا يغيّر الإجابة");
assert.deepEqual(Q.answer(s, 2, 1, 3), [2], "لا قفز فوق سؤال"); s = Q.answer(Q.answer(s, 1, 0, 3), 2, 3, 3); assert.deepEqual(Q.answer(s, 3, 0, 3), s);
assert.equal(Q.score(s, [2, 1, 3]), 2); assert.deepEqual(Q.restore("[2,0]", [4, 4, 4]), [2, 0]);
for (const bad of ["", "x", "{}", "[9]", "[0,0,0,0]", '["1"]', "[1.5]"]) assert.deepEqual(Q.restore(bad, [4, 4, 4]), [], bad);
const html = readFileSync(new URL("../quiz/index.html", import.meta.url), "utf8"), head = html.slice(0, html.indexOf("</head>"));
assert.match(html, /data-set="quiz-ayah-\d+-\d+(,quiz-ayah-\d+-\d+){2}"/, "معرّفات التحدي كما في البيانات");
const box = html.slice(html.indexOf('id="challenge"'), html.indexOf("<!--challenge:end-->"));
const items = [...box.matchAll(/data-q="(\d)"([\s\S]*?)data-fb/g)]; assert.equal(items.length, 3);
for (const [, c, body] of items) {
  const o = [...body.matchAll(/data-o[^>]*>([^<]+)</g)].map((m) => m[1].trim()); assert.equal(o.length, 4); assert.equal(new Set(o).size, 4);
  assert.ok(!head.includes(o[c]), "المعاينة بلا جواب"); assert.ok(!body.includes("صحيحة"), "لا يُكشف الجواب قبل الاختيار");
}
assert.equal(new Set(items.map((m) => m[1])).size > 1, true, "موضع الجواب يتغير"); console.log("quiz-challenge: ناجح");
