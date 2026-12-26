// حاسبة /wird/: الحالات المشتركة مع محرك التطبيق (expected من scripts/wird-parity.swift)، ولا شبكة ولا تخزين.
// node scripts/test-wird.mjs [ملف حالات آخر بالصيغة نفسها]
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

await import("../assets/wird-calc.js");
const W = globalThis.WirdCalc;
const file = process.argv[2] ?? new URL("./wird-cases.json", import.meta.url);
const cases = JSON.parse(readFileSync(file, "utf8"));

const page = (start, i) => ((start - 1 + i) % 604) + 1;
function ranges(start, d) {
  if (!d) return [];
  const a = page(start, d.startIndex), b = a + d.pages - 1;
  return b <= 604 ? [[a, b]] : [[a, 604], [1, b - 604]];
}

for (const c of cases) {
  const days = W.schedule(c), readers = days.filter((d) => !d.isRest);
  assert.deepEqual({
    pages: days.map((d) => (d.isRest ? -1 : d.pages)),
    first: ranges(c.startPage, readers[0]), last: ranges(c.startPage, readers.at(-1)),
    firstDay: days[0]?.dayKey ?? "", endDay: readers.at(-1)?.dayKey ?? "",
  }, c.expected, c.name);
}

// 604 على 30: ستة وعشرون يومًا بـ20 وأربعة بـ21، لا «21 كل يوم».
const thirty = W.schedule({ startDay: "2027-01-01", totalPages: 604, kind: "span", value: 30 });
assert.equal(thirty.filter((d) => d.pages === 20).length, 26);
assert.equal(thirty.filter((d) => d.pages === 21).length, 4);
assert.equal(W.distribution(thirty), "20 صفحة في 26 يومًا، و21 صفحة في 4 أيام");

// أطول خطة ممكنة (صفحة يوميًا ويوم قراءة واحد في الأسبوع) تتم كاملة كما في محرك التطبيق.
const longest = W.schedule({ startDay: "2027-01-01", totalPages: 604, kind: "daily", value: 1, restWeekdays: [1, 2, 3, 4, 5, 7] });
assert.equal(longest.filter((d) => !d.isRest).length, 604);
assert.equal(longest.at(-1).startIndex + longest.at(-1).pages, 604);
assert.ok(longest.length > 4000 && longest.length <= 604 * 7 + 7, String(longest.length));

assert.deepEqual(["604", "٦٠٤", "۶۰۴", " ٣٠ "].map(W.number), [604, 604, 604, 30]);
for (const bad of ["", "-1", "1.5", "1e3", "ثلاثون"]) assert.ok(Number.isNaN(W.number(bad)), bad);
assert.equal(W.totalPages("full", 302), 604);
assert.equal(W.totalPages("end", 302), 303);
assert.equal(W.totalPages("left", 560, 45), 45);
for (const bad of [["full", 0], ["full", 605], ["end", NaN], ["left", 5], ["left", 5, 605]]) assert.ok(Number.isNaN(W.totalPages(...bad)), String(bad));
assert.deepEqual(W.schedule({ startDay: "2027-02-29", totalPages: 604, kind: "span", value: 30 }), []);

const js = readFileSync(new URL("../assets/wird-calc.js", import.meta.url), "utf8");
assert.doesNotMatch(js, /\b(fetch|XMLHttpRequest|sendBeacon|WebSocket|localStorage|sessionStorage|indexedDB|cookie|history|location)\b/);
const html = readFileSync(new URL("../wird/index.html", import.meta.url), "utf8");
for (const [input] of html.matchAll(/<(input|select)\b[^>]*>/g)) assert.doesNotMatch(input, /\bname=/); // لا مدخلات في الرابط

console.log(`ok: ${cases.length} حالة مشتركة`);
