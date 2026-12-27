// جدول مراجعة الحفظ. الاستعمال: node scripts/test-hifz-review.mjs [مجلد app/ios/Data]
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
await import("../assets/khatma.js");
await import("../assets/khatma-group.js");
await import("../assets/hifz-review.js");
const H = globalThis.HifzReview;
const base = { ranges: [[1, 604]], mode: "c", n: 30, days: [0, 1, 2, 3, 4, 5, 6], start: "2026-12-25", fresh: 0, from: 0 };
const make = (x) => { const r = H.check({ ...base, ...x }); assert.ok(r.data, r.error); return r.data; };
const pages = (ranges) => ranges.flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => a + i));
const all = pages([[1, 604]]);

// السور والأجزاء تغطي 604 صفحات.
assert.equal(H.SURAHS.length, 114);
assert.deepEqual(H.fromSurahs(H.SURAHS.map((_, i) => i + 1)), [[1, 604]]);
assert.deepEqual(H.fromJuz(Array.from({ length: 30 }, (_, i) => i + 1)), [[1, 604]]);
assert.deepEqual(H.fromJuz([30, 1]), [[1, 21], [582, 604]]);

// التوزيع: كل صفحة محددة مرة واحدة بالترتيب، والفرق بين الأيام صفحة على الأكثر.
for (const ranges of [[[1, 604]], [[582, 604]], [[5, 5]], [[1, 21], [293, 304], [582, 604]]])
  for (const mode of ["c", "q"])
    for (let n = 1; n <= 604; n += n < 40 ? 1 : 47) {
      const days = H.plan(make({ ranges, mode, n }));
      assert.deepEqual(days.flatMap((d) => pages(d.ranges)), pages(ranges));
      const sizes = days.map((d) => d.pages);
      assert.ok(Math.min(...sizes) > 0 && Math.max(...sizes) - Math.min(...sizes) <= 1);
      if (mode === "q") assert.ok(Math.max(...sizes) <= n);
      else assert.equal(days.length, Math.min(n, pages(ranges).length));
    }
assert.equal(H.plan(make({})).at(-1).date, "2027-01-23");

// أيام الأسبوع: لا يقع يوم مراجعة خارج المختار، ولا يُتخطى يوم مختار.
const two = H.plan(make({ days: [4, 0], n: 5 }));
assert.deepEqual(two.map((d) => d.date), ["2026-12-27", "2026-12-31", "2027-01-03", "2027-01-07", "2027-01-10"]);

// الحفظ الجديد: يتخطى المحفوظ، ولا يتكرر، ويتوقف عند آخر المصحف.
const fresh = H.plan(make({ ranges: [[1, 21], [30, 31]], n: 10, fresh: 3, from: 20 }));
assert.deepEqual(fresh[0].fresh, [[22, 24]]);
assert.deepEqual(fresh[2].fresh, [[28, 29], [32, 32]]);
const tail = H.plan(make({ ranges: [[1, 21]], n: 3, fresh: 20, from: 590 }));
assert.deepEqual(tail.flatMap((d) => pages(d.fresh)), all.slice(589));
assert.ok(H.plan(make({ fresh: 2, from: 1 })).every((d) => !d.fresh.length));

// الإدخال.
assert.deepEqual(H.parseRanges("٥٨٢ - ٦٠٤، 1 إلى 21,22"), [[1, 22], [582, 604]]);
assert.deepEqual(H.parseRanges("  "), []);
for (const bad of ["0", "605", "5-3", "1-2-3", "أ", "1-", "1000", "-4", "1.5"]) assert.equal(H.parseRanges(bad), null, bad);
for (const x of [{ ranges: [] }, { mode: "x" }, { n: 0 }, { n: 605 }, { n: 2.5 }, { n: NaN }, { days: [] }, { days: [7] }, { start: "2027-02-30" }, { start: "" }, { start: "1999-01-01" }, { fresh: 21, from: 1 }, { fresh: 1 }, { fresh: 1, from: 605 }])
  assert.ok(H.check({ ...base, ...x }).error, JSON.stringify(x));

// أسماء السور.
assert.equal(H.surahsOn([[1, 1]]), "الفاتحة");
assert.equal(H.surahsOn([[50, 50]]), "آل عمران");
assert.equal(H.surahsOn([[106, 106]]), "النساء، المائدة");
assert.equal(H.surahsOn([[604, 604]]), "من الإخلاص إلى الناس");

// الرابط ذهابًا وإيابًا، وأطول رابط ممكن، والتالف.
for (const s of [make({}), make({ ranges: [[1, 21], [50, 50]], mode: "q", n: 7, days: [0, 4], fresh: 2, from: 30 }), make({ ranges: all.filter((p) => p % 2).map((p) => [p, p]) })])
  assert.deepEqual(H.decode("#" + H.encode(s)), s);
const ok = "#" + H.encode(make({}));
assert.equal(ok, "#r=1&p=1-604&c=30&w=0123456&s=2026-12-25");
for (const bad of ["", "#", "#r=1", "#main", ok.slice(0, -1), ok + "&x=1", ok.replace("1-604", "1-605"), ok.replace("1-604", ""), ok.replace("1-604", "9-2"), ok.replace("1-604", "1,,2"),
  ok.replace("c=30", "c=0"), ok.replace("c=30", "c=-3"), ok.replace("w=0123456", "w=7"), ok.replace("12-25", "13-25"), ok + "&h=50&f=1", ok + "&h=1", ok.replace("r=1", "r=2"),
  "#r=1&p=" + "1,".repeat(3000) + "1&c=1&w=0&s=2026-12-25", "#r=1&p=<img>&c=1&w=0&s=2026-12-25", null])
  assert.equal(H.decode(bad), null, `رابط تالف مقبول: ${String(bad).slice(0, 50)}`);

// التقويم: حدث لكل يوم مراجعة، وأسطر لا تتجاوز 75 بايتًا، ومحارف مهرّبة.
const s = make({ ranges: [[1, 21]], n: 4, days: [0], fresh: 1, from: 22 });
const cal = H.ics(s, "20261225T000000Z");
assert.equal((cal.match(/BEGIN:VEVENT/g) || []).length, 4);
assert.ok(cal.includes("DTSTART;VALUE=DATE:20261227") && cal.includes("DTEND;VALUE=DATE:20261228"));
assert.ok(cal.split("\r\n").every((l) => Buffer.byteLength(l) <= 75));
assert.ok(cal.replace(/\r\n /g, "").includes("حفظ جديد: صفحة 22 (البقرة)"));
assert.equal(new Set(cal.replace(/\r\n /g, "").match(/^UID:.*$/gm)).size, 4);
assert.ok(globalThis.Khatma.calendar("x", [{ uid: "u", date: "2026-12-25", summary: "a,b;c\\d", description: "1\n2" }], "s").includes("SUMMARY:a\\,b\\;c\\\\d\r\nDESCRIPTION:1\\n2"));

const source = readFileSync(new URL("../assets/hifz-review.js", import.meta.url), "utf8");
assert.doesNotMatch(source, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\b|new Function|fetch\(|XMLHttpRequest|sendBeacon/);

// مطابقة حدود السور لصفحات الآيات في بيانات التطبيق.
const dir = process.argv[2];
if (dir) {
  const index = JSON.parse(readFileSync(join(dir, "mushaf/index.json"), "utf8"));
  // الفهرس يتبع صفحات العرض في التطبيق (طبعة QPC V2)، لا حقل page في quran/surah-*.json (الطبعة الأقدم).
  const wasl = { 82: "الانفطار", 84: "الانشقاق" };
  assert.deepEqual(H.SURAHS, index.surahs.map((x) => [wasl[x.id] || x.name, x.firstPage, x.lastPage]));
  assert.deepEqual(index.surahs.map((x) => [index.ayahPage[`${x.id}:1`], index.ayahPage[`${x.id}:${x.ayahs}`]]), index.surahs.map((x) => [x.firstPage, x.lastPage]));
}
// آخر آيتين من عبس في صفحة 586.
assert.match(H.surahsOn([[586, 586]]), /عبس/);
// الأمثلة المكتوبة في الصفحة
const X = await import("./hifz-examples.mjs");
const html = readFileSync(new URL("../hifz-review/index.html", import.meta.url), "utf8");
assert.ok(html.includes(X.block), "شغّل scripts/build-tables.mjs");
assert.equal(X.cycle(30, 30).length, 30);
assert.deepEqual(X.cycle(5, 10).flatMap((d) => pages(d.ranges)), pages([[502, 604]]));
assert.match(html, /@media print\{[^}]*\}[^{]*\.examples/, "الأمثلة لا تُطبع مع جدول القارئ");
console.log(dir ? "hifz-review: ok (مع مطابقة البيانات)" : "hifz-review: ok (دون مطابقة البيانات)");
