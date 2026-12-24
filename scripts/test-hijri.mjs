// تقويم أم القرى في الموقع. بعض الحالات منقولة من اختبارات التطبيق (SunnahWidgetKit) ليبقى الاثنان متطابقين.
import assert from "node:assert/strict";
await import("../assets/hijri.js");
const H = globalThis.Hijri;
assert.ok(H.supported(), "Node بلا تقويم أم القرى");
const at = (text) => new Date(text + "T00:00:00Z");

// من CalendarCorrectnessTests
assert.deepEqual(H.toHijri(at("2026-10-14")), { y: 1448, m: 5, d: 3 });
assert.equal(H.weekday(at("2026-10-14")), "الأربعاء");
assert.equal(H.weekday(at("2026-10-01")), "الخميس");
// من HijriCalendarTests: أول ذي الحجة 1448 جمعة، ورمضان 1448 في 2027
assert.equal(H.toGregorian(1448, 12, 1).getUTCDay(), 5);
assert.equal(H.toGregorian(1448, 9, 1).getUTCFullYear(), 2027);

// ذهابًا وإيابًا لكل يوم من 1440 إلى 1455، والأيام متتالية بلا فجوة ولا تكرار
let days = 0, previous = null;
for (let y = 1440; y <= 1455; y++) {
  for (let m = 1; m <= 12; m++) {
    const list = H.monthDays(y, m);
    assert.ok(list.length === 29 || list.length === 30, `طول ${m}/${y}: ${list.length}`);
    list.forEach((date, i) => {
      assert.deepEqual(H.toHijri(date), { y, m, d: i + 1 });
      assert.equal(H.toGregorian(y, m, i + 1).getTime(), date.getTime());
      if (previous) assert.equal(date.getTime() - previous.getTime(), 864e5);
      previous = date;
      days++;
    });
    if (list.length === 29) assert.equal(H.toGregorian(y, m, 30), null);
  }
}

// حدود المدى كله، ومدخلات مرفوضة
for (const [y, m] of [[H.MIN, 1], [H.MAX, 12]]) assert.deepEqual(H.toHijri(H.toGregorian(y, m, 1)), { y, m, d: 1 });
for (const bad of [[H.MIN - 1, 1, 1], [H.MAX + 1, 1, 1], [1448, 0, 1], [1448, 13, 1], [1448, 1, 0], [1448, 1, 31], [1448.5, 1, 1], [NaN, 1, 1]]) assert.equal(H.toGregorian(...bad), null);
for (const bad of ["", "2026-02-30", "26-1-1", "2026-10-14x", "<b>", "0001-01-01", "9999-01-01", null]) assert.equal(H.parseISO(bad), null, String(bad));
assert.equal(H.parseISO("2026-10-14").getTime(), at("2026-10-14").getTime());
// «اليوم» هو يوم الجهاز المحلي لا يوم UTC
assert.equal(H.today(new Date(2026, 9, 14, 0, 5)).toISOString().slice(0, 10), "2026-10-14");
assert.equal(H.today(new Date(2026, 9, 14, 23, 55)).toISOString().slice(0, 10), "2026-10-14");

console.log(`hijri: نجح (${days} يومًا ذهابًا وإيابًا)`);
