// حالات مطابقة لـRamadanWirdTests.swift في التطبيق.
import assert from "node:assert/strict";
await import("../assets/khatma.js");
const K = globalThis.Khatma;
const sum = a => a.reduce((s, x) => s + x, 0);

assert.equal(Math.ceil(604 / 30), 21);
assert.equal(Math.ceil(1208 / 30), 41);
assert.deepEqual(K.plans(2, 3).map(p => p.length), [2, 1]);
assert.ok(K.fits(1, 1) && !K.fits(2, 1) && !K.fits(3, 30) && !K.fits(1, 31));
for (let days = 1; days <= 30; days++) {
  for (const k of [1, 2]) {
    if (!K.fits(k, days)) continue;
    const plans = K.plans(k, days);
    assert.equal(sum(plans.map(p => p.length)), days);
    for (const plan of plans) {
      assert.equal(sum(plan.map(d => d.pages)), 604);
      for (const day of plan) {
        assert.ok(day.pages > 0);
        const counts = K.portions(day).map(p => p.count);
        assert.equal(sum(counts), day.pages);
        assert.ok(Math.max(...counts) - Math.min(...counts) <= 1);
        assert.deepEqual(counts, [...counts].sort((a, b) => b - a));
      }
    }
  }
}
assert.deepEqual(K.portions({ startIndex: 0, pages: 3 }).map(p => [p.prayer, p.count]), [["الفجر", 1], ["الظهر", 1], ["العصر", 1]]);
assert.equal(K.label(20, 4), "الصفحات 21 إلى 24");
assert.equal(K.label(4, 1), "صفحة 5");
assert.equal(K.label(3, 4, 600), "الصفحات 603 إلى 604، ثم الصفحات 1 إلى 2");
// 30 يومًا: أول يوم 20 صفحة (تقريب 604/30) والأخير ينتهي عند 604.
assert.equal(K.schedule(30)[0].pages, 20);
assert.equal(K.label(K.schedule(30)[29].startIndex, K.schedule(30)[29].pages), "الصفحات 585 إلى 604");
console.log("khatma: ok");
assert.equal(K.perDay(1, 30), "20 أو 21");
assert.equal(K.perDay(1, 4), "151");
assert.equal(K.perDay(2, 3), "302 إلى 604");
const cal = K.ics(1, 30, "2027-02-08", "20261225T000000Z");
assert.equal(cal.match(/BEGIN:VEVENT/g).length, 30);
assert.ok(cal.includes("DTSTART;VALUE=DATE:20270208\r\nDTEND;VALUE=DATE:20270209"));
assert.ok(cal.includes("DTSTART;VALUE=DATE:20270309"));
assert.ok(cal.split("\r\n").every((l) => Buffer.byteLength(l) <= 75));
assert.ok(cal.replace(/\r\n /g, "").includes("SUMMARY:ورد اليوم 1: الصفحات 1 إلى 20"));
assert.ok(!cal.includes("\uFFFD"));
assert.equal(K.ics(1, 30, "2027-02-30", "x"), "");
assert.equal(K.ics(1, 30, "", "x"), "");
