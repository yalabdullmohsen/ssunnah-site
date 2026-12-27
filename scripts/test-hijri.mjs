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

// المواعيد المكتوبة وملف التقويم
const { FAQ, YEARS, dates, ics } = await import("./hijri-dates.mjs");
const { existsSync, readFileSync } = await import("node:fs");
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8"), page = read("hijri/index.html");
assert.deepEqual(dates().slice(0, 4).map((x) => x.at.toISOString().slice(0, 10)), ["2027-02-08", "2027-03-09", "2027-05-15", "2027-05-16"]);
for (const x of dates()) assert.ok(page.includes(`data-d="${x.at.toISOString().slice(0, 10)}"`), x.name);
for (const [q, a] of FAQ) assert.ok(page.includes(`<h3>${q}</h3><p>${a}</p>`), q);
assert.ok(existsSync(new URL("../assets/hijri.ics", import.meta.url)));
const lines = read("assets/hijri.ics").split("\r\n"), uids = lines.filter((l) => l.startsWith("UID:"));
assert.equal(lines.join("\r\n"), ics());
assert.ok(lines.every((l) => Buffer.byteLength(l) <= 75) && new Set(uids).size === uids.length);
// 24 شهرًا، ومع بدايات محرم ورمضان وشوال ثلاثة مواعيد أخرى كل سنة
assert.equal(uids.length, YEARS.length * 15);
assert.deepEqual([-1, 0, 1, 2, 3, 11, 43, 103].map(H.remaining), ["مضى", "اليوم", "غدًا", "بعد يومين", "بعد 3 أيام", "بعد 11 يومًا", "بعد 43 يومًا", "بعد 103 أيام"]);

// عدّاد رمضان: الصيغ العددية، واليوم السابق للشهر، وأيامه كلها، واليوم التالي له
assert.deepEqual([1, 2, 3, 10, 11, 42, 99, 100, 101, 103, 111, 354].map(H.dayCount), ["يوم واحد", "يومان", "3 أيام", "10 أيام", "11 يومًا", "42 يومًا", "99 يومًا", "100 يوم", "101 يوم", "103 أيام", "111 يومًا", "354 يومًا"]);
const left = (d) => H.ramadanText(H.nextRamadan(at(d)));
assert.equal(left("2026-12-28"), "بقي 42 يومًا على رمضان 1448 هـ");
assert.equal(left("2027-02-06"), "بقي يومان على رمضان 1448 هـ");
assert.equal(left("2027-02-07"), "بقي يوم واحد على رمضان 1448 هـ");
assert.equal(left("2027-02-08"), "اليوم 1 رمضان 1448 هـ");
assert.equal(left("2027-03-08"), "اليوم 29 رمضان 1448 هـ");
assert.match(left("2027-03-09"), /^بقي 3\d\d يومًا على رمضان 1449 هـ$/);
for (let d = at("2026-12-01"), was = null; d < at("2030-01-01"); d = H.add(d, 1)) {
  const r = H.nextRamadan(d);
  assert.ok(r.day ? r.left <= 0 : r.left > 0 && r.left < 356);
  if (was && !was.day && !r.day) assert.equal(r.left, was.left - 1);
  was = r;
}
for (const f of ["ramadan/index.html", "hijri/index.html"]) {
  const html = read(f);
  assert.ok(html.includes('id="ramadan-left"') && html.includes("أول رمضان 1448 هـ: الإثنين 8 فبراير 2027") && html.includes("رؤية الهلال") && html.includes('src="/assets/hijri.js"'), f);
}

console.log(`hijri: نجح (${days} يومًا ذهابًا وإيابًا)`);
