// أمثلة مكتوبة في صفحة الختمة الجماعية، محسوبة من assets/khatma-group.js نفسه. يستدعيه build-tables.mjs.
await import("../assets/khatma.js"); await import("../assets/khatma-group.js");
const G = globalThis.KhatmaGroup;
const SIZES = [5, 7, 10, 12, 15, 20, 30];
const juzCount = (n) => (n === 1 ? "جزء واحد" : n === 2 ? "جزآن" : `${n} أجزاء`);
/** نصيب المشارك: أقله وأكثره. */
export const share = (people) => {
  const n = G.assign(people).map((l) => l.length), lo = Math.min(...n), hi = Math.max(...n);
  if (lo !== hi && lo > 2) return `${lo} أو ${juzCount(hi)}`;
  return lo === hi ? juzCount(lo) : `${juzCount(lo)} أو ${juzCount(hi)}`;
};
export const ALL = Array.from({ length: 30 }, (_, i) => G.juz(i + 1));
export const FAQ = [
  ["كم مشاركًا يلزم لختمة جماعية؟", `تعمل الصفحة لأي عدد من 1 إلى 30. إذا كانوا 30 فلكل واحد ${share(30)}، وإذا كانوا 15 فلكل واحد ${share(15)}، وإذا كانوا 10 فلكل واحد ${share(10)}.`],
  ["هل يحتاج المشاركون إلى تطبيق أو حساب؟", "لا. يفتح كل واحد الرابط في المتصفح ويختار اسمه، فيرى جزأه وصفحاته."],
  ["كيف أعرف من أتم جزأه؟", "علامة «أتممته» تبقى على جهاز صاحبها، فاطلب من كل مشارك أن يكتب في المجموعة إذا أتم."],
  ["اعتذر أحد المشاركين، فماذا أفعل؟", "كلّف غيره بجزئه، ليبقى الرابط نفسه صالحًا للجميع. وإذا أردت توزيعًا جديدًا فأنشئ ختمة أخرى بالأسماء الباقية."],
];
export const block = `<section class="w read examples" aria-labelledby="examples"><h2 id="examples">كم جزءًا لكل مشارك؟</h2>
<div class="tw"><table class="plan"><caption>توزيع الأجزاء الثلاثين بحسب عدد المشاركين، وفي الجزء نحو 20 صفحة</caption>
<thead><tr><th scope="col">عدد المشاركين</th><th scope="col">نصيب كل واحد</th></tr></thead>
<tbody>${SIZES.map((n) => `<tr><th scope="row">${n}</th><td>${share(n)}</td></tr>`).join("\n")}</tbody></table></div>
<details><summary>صفحات الأجزاء الثلاثين وبداياتها</summary>
<div class="tw"><table class="plan"><caption>من مصحف المدينة (604 صفحات). بعض الأجزاء يبدأ في أثناء الصفحة</caption>
<thead><tr><th scope="col">الجزء</th><th scope="col">الصفحات</th><th scope="col">يبدأ من</th></tr></thead>
<tbody>${ALL.map((j) => `<tr><th scope="row">${j.n}</th><td>${j.first} إلى ${j.tail || j.last}</td><td>${j.from}</td></tr>`).join("\n")}</tbody></table></div>
</details>
<h2>رسالة جاهزة لمجموعتك</h2>
<p>السلام عليكم. هذه ختمتنا الجماعية. افتح الرابط واختر اسمك ليظهر لك جزؤك وصفحاته، وإذا أتممت فاكتب هنا: تم.</p>
<h2>أسئلة عن الختمة الجماعية</h2>
${FAQ.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join("\n")}
<p>للقراءة من جوالك: <a href="/mushaf/">المصحف في تطبيق سُنّة</a>. ولمعرفة أجزاء السور: <a href="/quran/">فهرس القرآن الكريم</a>.</p></section>`;
