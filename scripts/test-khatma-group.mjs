// الختمة الجماعية. الاستعمال: node scripts/test-khatma-group.mjs [مجلد app/ios/Data]
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
await import("../assets/khatma.js");
await import("../assets/khatma-group.js");
const G = globalThis.KhatmaGroup;
const all = Array.from({ length: 30 }, (_, i) => i + 1);

// الأجزاء تغطي 604 صفحات بلا فجوة ولا تداخل.
let next = 1;
for (const n of all) {
  const j = G.juz(n);
  assert.equal(j.first, next, `فجوة قبل الجزء ${n}`);
  assert.ok(j.pages >= 19 && j.pages <= 23);
  next = j.last + 1;
}
assert.equal(next, 605);

// التوزيع: كل جزء مرة واحدة، متتابعًا، والفرق جزء على الأكثر.
for (let count = 1; count <= 30; count++) {
  const parts = G.assign(count);
  assert.equal(parts.length, count);
  assert.deepEqual(parts.flat(), all);
  const sizes = parts.map((p) => p.length);
  assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 1);
}
assert.equal(G.juzLabel([4]), "الجزء 4");
assert.equal(G.juzLabel([4, 5]), "الجزآن 4 و5");
assert.equal(G.pageLabel([1]), "الصفحات 1 إلى 21");
assert.equal(G.pageLabel([3]), "الصفحات 42 إلى 61، ويتمه في أول صفحة 62");
assert.equal(G.pageLabel(all), "الصفحات 1 إلى 604");

// الترميز ذهابًا وإيابًا، وأكبر رابط ممكن.
const data = G.fromForm("ختمة العائلة", "2027-03-01", "محمد\nفاطمة، علي,  سارة \n\n", "").data;
assert.deepEqual(data.names, ["محمد", "فاطمة", "علي", "سارة"]);
const link = G.encode(data);
assert.match(link, /^g=[A-Za-z0-9_-]+$/);
assert.deepEqual(G.decode("#" + link), data);
const big = G.check("ع".repeat(60), "2027-03-01", all.map((n) => "ﷺ".repeat(27) + n)).data;
assert.deepEqual(G.decode(G.encode(big)), big);
assert.equal(G.fromForm("خ", "2027-03-01", "  ", "3").data.names.join("|"), "المشارك 1|المشارك 2|المشارك 3");

// الحدود.
for (const [t, e, p, n] of [["", "2027-03-01", "أ", ""], ["خ", "2027-02-30", "أ", ""], ["خ", "", "أ", ""], ["خ", "2027-03-01", "", ""],
  ["خ", "2027-03-01", "", "0"], ["خ", "2027-03-01", "", "31"], ["خ", "2027-03-01", "", "2.5"], ["خ", "2027-03-01", all.join("\n") + "\n31", ""],
  ["خ", "2027-03-01", "أ".repeat(31), ""], ["خ", "2027-03-01", "أ\nأ", ""], ["خ".repeat(61), "2027-03-01", "أ", ""]])
  assert.ok(G.fromForm(t, e, p, n).error, `مقبول خطأً: ${t}|${e}|${p.slice(0, 20)}|${n}`);

// روابط تالفة.
const pack = (v) => "#g=" + Buffer.from(typeof v === "string" ? v : JSON.stringify(v)).toString("base64url");
for (const bad of ["", "#g", "#g=", "#main", "#g=!!", "#g=abc", "#" + link.slice(0, -5), "#g=" + "A".repeat(7000), "#g=_w", pack("{"), pack(null), pack({}),
  pack([2, "خ", "2027-03-01", ["أ"]]), pack([1, "خ", "2027-03-01", []]), pack([1, "خ", "2027-03-01", [1]]), pack([1, "خ", "2027-03-01", ["أ", " "]]),
  pack([1, "خ", "x", ["أ"]]), pack([1, 5, "2027-03-01", ["أ"]]), pack([1, "خ", "2027-03-01", "أ"]), pack([1, "خ", "2027-03-01", [...all, 31].map(String)]),
  pack([1, "خ", "2027-03-01", ["أ"], "زائد"])])
  assert.equal(G.decode(bad), null, `رابط تالف مقبول: ${bad.slice(0, 40)}`);

// الحقن: الوسوم تبقى نصًا حرفيًا، ولا طريق في الكود لتفسيرها.
const evil = '<img src=x onerror="alert(1)">';
assert.equal(G.decode(pack([1, "</script><b>", "2027-03-01", [evil]])).names[0], evil);
assert.equal(G.clean("أ\u202Eب\u0000\nج"), "أ ب ج");
const source = readFileSync(new URL("../assets/khatma-group.js", import.meta.url), "utf8");
assert.doesNotMatch(source, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\b|new Function|fetch\(|XMLHttpRequest|sendBeacon/);

// مطابقة حدود الأجزاء لبيانات التطبيق.
const dir = process.argv[2];
if (dir) {
  const index = JSON.parse(readFileSync(join(dir, "mushaf/index.json"), "utf8"));
  assert.deepEqual(all.map((n) => G.juz(n).first), index.juzStart);
  const ayahs = index.surahs.flatMap((s) => JSON.parse(readFileSync(join(dir, `quran/surah-${String(s.id).padStart(3, "0")}.json`), "utf8")).ayahs.map((a) => ({ ...a, surah: s.name })));
  for (const n of all) {
    const at = ayahs.findIndex((a) => a.juz === n), a = ayahs[at], j = G.juz(n);
    assert.equal(j.from, `${a.surah} ${a.numberInSurah}`);
    assert.equal(a.page, j.first);
    if (n > 1) assert.equal(G.juz(n - 1).tail, ayahs[at - 1].page === a.page ? a.page : 0);
  }
}
console.log(dir ? "khatma-group: ok (مع مطابقة البيانات)" : "khatma-group: ok (دون مطابقة البيانات)");
