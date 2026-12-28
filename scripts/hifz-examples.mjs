// أمثلة مكتوبة في صفحة جدول المراجعة، محسوبة من assets/hifz-review.js نفسه. يستدعيه build-tables.mjs.
await import("../assets/khatma.js"); await import("../assets/khatma-group.js"); await import("../assets/hifz-review.js");
const H = globalThis.HifzReview, WEEK = [0, 1, 2, 3, 4, 5, 6];
const last = (n) => H.fromJuz(Array.from({ length: n }, (_, i) => 30 - i));
/** أيام الدورة بصفحاتها، من أداة الصفحة. */
export const cycle = (juz, days) => H.plan({ ranges: last(juz), mode: "c", n: days, days: WEEK, start: "2026-12-27", fresh: 0, from: 0 });
const perDay = (juz, days) => {
  const n = cycle(juz, days).map((d) => d.pages), lo = Math.min(...n), hi = Math.max(...n);
  return lo === hi ? `${lo}` : `${lo} أو ${hi}`;
};
export const KEPT = [[1, "جزء عمّ"], [3, "آخر 3 أجزاء"], [5, "آخر 5 أجزاء"], [10, "آخر 10 أجزاء"], [15, "آخر 15 جزءًا"], [30, "القرآن كاملًا"]];
export const CYCLES = [7, 10, 30];
const table = (juz, days, caption) => `<div class="tw"><table class="plan"><caption>${caption}</caption>
<thead><tr><th scope="col">اليوم</th><th scope="col">الصفحات</th><th scope="col">السور</th></tr></thead>
<tbody>${cycle(juz, days).map((d, i) => `<tr><th scope="row">${i + 1}</th><td>${H.rangeLabel(d.ranges).replace(/^الصفحات |^الصفحة /, "")}</td><td>${H.surahsOn(d.ranges)}</td></tr>`).join("\n")}</tbody></table></div>`;
export const FAQ = [
  ["كم صفحة أراجع يوميًا لأراجع القرآن كاملًا في شهر؟", `${perDay(30, 30)} صفحة كل يوم في 30 يومًا، من مصحف المدينة.`],
  ["كم صفحة أراجع يوميًا إذا كنت أحفظ 5 أجزاء؟", `آخر 5 أجزاء تُراجع في 7 أيام بـ${perDay(5, 7)} صفحة كل يوم، وفي 10 أيام بـ${perDay(5, 10)} صفحة.`],
  ["فاتني يوم، فماذا أفعل؟", "أنشئ جدولًا جديدًا بتاريخ اليوم للصفحات الباقية من بند «بمدى الصفحات»، فتتوزع على أيامك من جديد."],
  ["كيف أجمع المراجعة مع حفظ جديد؟", "في بند «حفظ جديد» اختر عدد الصفحات وصفحة البداية، فيظهر في الجدول عمود للمراجعة وعمود للحفظ الجديد."],
  ["كيف أحفظ الجدول ملف PDF؟", "اضغط «اطبع أو احفظ PDF»، ثم اختر الحفظ ملفًا من نافذة الطباعة. ويمكنك إضافة الجدول إلى تقويم جوالك."],
];
export const block = `<section class="w read examples" aria-labelledby="examples"><h2 id="examples">كم صفحة تراجع كل يوم؟</h2>
<div class="tw"><table class="plan"><caption>صفحات المراجعة اليومية بحسب محفوظك ومدة الدورة، من مصحف المدينة</caption>
<thead><tr><th scope="col">محفوظك</th>${CYCLES.map((d) => `<th scope="col">في ${d} ${d > 10 ? "يومًا" : "أيام"}</th>`).join("")}</tr></thead>
<tbody>${KEPT.map(([n, name]) => `<tr><th scope="row">${name}</th>${CYCLES.map((d) => `<td>${perDay(n, d)}</td>`).join("")}</tr>`).join("\n")}</tbody></table></div>
<h2>جدول مراجعة 5 أجزاء في 10 أيام</h2>
${table(5, 10, "مثال على آخر 5 أجزاء، من الجزء 26 إلى 30")}
<details><summary>جدول مراجعة القرآن كاملًا في 30 يومًا</summary>
${table(30, 30, "القرآن كاملًا، 30 جزءًا في 30 يومًا")}
</details>
<h2>أسئلة عن المراجعة</h2>
${FAQ.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join("\n")}
<p>لمعرفة صفحة سورة أو جزء، افتح <a href="/quran/">فهرس القرآن الكريم</a>.</p></section>`;
