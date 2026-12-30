#!/usr/bin/env node
// فهرس السور والأجزاء بصفحات مصحف المدينة: صفحة /quran/ وقسم «في أي جزء وصفحة» في صفحات السور.
// الاستعمال: node scripts/build-mushaf.mjs، و--check للفحص، و--print يطبع ورقة A4 (تُحوَّل إلى assets/quran-index.pdf).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { stamp } from "./partner-link.mjs";
import { fileURLToPath } from "node:url";

const root = new URL("..", import.meta.url), FILE = "quran/index.html", PAGES = 604;
export const { surahs: SURAHS, juz: JUZ } = JSON.parse(readFileSync(new URL("mushaf-data.json", import.meta.url), "utf8"));
const at = (n) => SURAHS[n - 1];
const count = (n, one, two, few, many) => (n === 1 ? one : n === 2 ? two : `${n} ${n % 100 >= 3 && n % 100 <= 10 ? few : many}`);
const juzOf = ([, , a, b]) => (a === b ? `الجزء ${a}` : b === a + 1 ? `الجزأين ${a} و${b}` : `الأجزاء من ${a} إلى ${b}`);

/** «في الجزأين 22 و23، من صفحة 440 إلى 445» */
export const where = (n) => {
  const s = at(n), [, , , , from, to] = s;
  return `في ${juzOf(s)}، ${from === to ? `صفحة ${from}` : `من صفحة ${from} إلى ${to}`}`;
};
export const whereSection = (n) => {
  const [name, , , , from, to] = at(n), size = count(to - from + 1, "صفحة واحدة", "صفحتين", "صفحات", "صفحة");
  return `<section><h2>سورة ${name} في أي جزء وصفحة؟</h2><p>سورة ${name} ${where(n)} من مصحف المدينة${from === to ? "" : `، وتمتد على ${size}`}. وبقية السور في <a href="/quran/">فهرس السور والأجزاء</a>.</p></section>`;
};

const juzSize = (i) => (JUZ[i + 1]?.[2] ?? PAGES + 1) - JUZ[i][2];
const longest = SURAHS.reduce((m, s) => (s[5] - s[4] > m[5] - m[4] ? s : m));
export const FAQ = [
  ["كم عدد صفحات القرآن الكريم؟", `${PAGES} صفحات في مصحف المدينة، ويختلف العدد في الطبعات الأخرى.`],
  ["كم عدد سور القرآن وآياته؟", `${SURAHS.length} سورة، وآياته ${SURAHS.reduce((n, s) => n + s[1], 0)} آية بعدّ مصحف المدينة برواية حفص عن عاصم.`],
  ["كم صفحة في الجزء؟", `20 صفحة في أكثر الأجزاء. والجزء الأول ${juzSize(0)} صفحة، والجزء الثلاثون ${juzSize(29)} صفحة.`],
  ["أين يبدأ جزء عمّ وجزء تبارك؟", `جزء عمّ هو الجزء 30، ويبدأ بسورة ${at(JUZ[29][0])[0]} في صفحة ${JUZ[29][2]}. وجزء تبارك هو الجزء 29، ويبدأ بسورة ${at(JUZ[28][0])[0]} في صفحة ${JUZ[28][2]}.`],
  ["ما أطول سورة في القرآن؟", `سورة ${longest[0]}، وآياتها ${longest[1]}، من صفحة ${longest[4]} إلى ${longest[5]}.`],
];
const PDF = "/assets/quran-index.pdf";
const TITLE = "فهرس سور القرآن: الجزء والصفحة وعدد الآيات", H1 = "فهرس القرآن الكريم";
const DESC = `فهرس سور القرآن الكريم وأجزائه بمصحف المدينة: رقم الصفحة والجزء وعدد الآيات لكل سورة من ${SURAHS.length}، وبداية كل جزء، وورقة PDF للطباعة.`;
const LEAD = `صفحة كل سورة وجزؤها وعدد آياتها، وبداية كل جزء، من مصحف المدينة (${PAGES} صفحات).`;
const head = (...cols) => `<thead><tr>${cols.map((c) => `<th scope="col">${c}</th>`).join("")}</tr></thead>`;
const surahRows = SURAHS.map(([name, ayat, a, b, from], i) => `<tr><td>${i + 1}</td><th scope="row"><a href="/quran/surah-stories/${i + 1}/">${name}</a></th><td>${from}</td><td>${a === b ? a : b === a + 1 ? `${a} و${b}` : `${a} إلى ${b}`}</td><td>${ayat}</td></tr>`);
const juzRows = JUZ.map(([s, ayah, page], i) => `<tr><th scope="row">${i + 1}</th><td>${at(s)[0]}، الآية ${ayah}</td><td>${page}</td></tr>`);
const body = `<article class="w read">
<p><a class="btn" href="${PDF}" download>نزّل الفهرس PDF للطباعة</a></p>
<p>انتقل إلى <a href="#surahs">فهرس السور</a> أو <a href="#juz">فهرس الأجزاء</a>.</p>
<section aria-labelledby="surahs"><h2 id="surahs">فهرس السور</h2><div class="tw"><table class="plan"><caption>اضغط اسم السورة لتقرأ سبب تسميتها وموضوعاتها</caption>${head("الرقم", "السورة", "الصفحة", "الجزء", "الآيات")}
<tbody>${surahRows.join("\n")}</tbody></table></div></section>
<section aria-labelledby="juz"><h2 id="juz">فهرس الأجزاء</h2><div class="tw"><table class="plan"><caption>بداية كل جزء من الأجزاء الثلاثين</caption>${head("الجزء", "يبدأ من سورة", "الصفحة")}
<tbody>${juzRows.join("\n")}</tbody></table></div></section>
<section><h2>أسئلة عن فهرس القرآن</h2>${FAQ.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join("\n")}</section>
<section><h2>رتّب وردك</h2><ul class="links"><li><a href="/wird/">كم صفحة تقرأ يوميًا<small>جدول وحاسبة لأي مدة</small></a></li><li><a href="/ramadan/">ختمة رمضان<small>صفحات كل يوم على الصلوات الخمس</small></a></li><li><a href="/hifz-review/">جدول المراجعة<small>جدول يومي موزع على محفوظك</small></a></li><li><a href="/khatma/group/">ختمة جماعية<small>توزيع الأجزاء على مجموعة برابط</small></a></li><li><a href="/khatma/dua/">دعاء ختم القرآن<small>ماذا ورد فيه، وفي كم يُختم</small></a></li></ul></section>
<p class="src">أرقام الصفحات والأجزاء من مصحف المدينة برواية حفص عن عاصم، طبعة 1441هـ. وقد تنتقل آيات قليلة إلى صفحة مجاورة في الطبعات الأقدم.</p>
<aside class="cta"><p>المصحف كاملًا في تطبيق سُنّة للآيفون والآيباد، مجاني.</p><a class="btn" href="https://apps.apple.com/app/id6791255718">نزّل من App Store</a></aside>
</article>`;
const STYLE = "<style>.tw{overflow-x:auto;margin-bottom:16px}.plan{width:100%;border-collapse:collapse;text-align:center;font-variant-numeric:tabular-nums}.plan caption{text-align:start;color:var(--soft);padding-bottom:8px}.plan th,.plan td{border:1px solid var(--line);padding:4px;overflow-wrap:normal}.plan thead th{background:var(--surface);color:var(--green)}.plan tbody a{display:flex;min-height:44px;align-items:center;justify-content:center}@media(max-width:480px){.plan th,.plan td{font-size:.92rem}}</style>";

/** قالب الصفحة هو صفحة «قصص السور» المنشورة: الرأس والتذييل والعدّاد منها، والباقي من هنا. */
export function render(shell) {
  const url = "https://ssunnah.com/quran/", crumb = (position, name, item) => ({ "@type": "ListItem", position, name, item });
  const ld = { "@context": "https://schema.org", "@graph": [
    { "@type": "WebPage", "@id": url, url, name: TITLE, description: DESC, inLanguage: "ar", isPartOf: { "@type": "WebSite", "@id": "https://ssunnah.com/#website", name: "سُنّة", url: "https://ssunnah.com/" } },
    { "@type": "BreadcrumbList", itemListElement: [crumb(1, "سُنّة", "https://ssunnah.com/"), crumb(2, H1, url)] },
    { "@type": "FAQPage", mainEntity: FAQ.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } })) },
  ] };
  const swap = (html, re, to) => { if (!re.test(html)) throw new Error(`القالب تغيّر: ${re}`); return html.replace(re, () => to); };
  let h = shell;
  h = swap(h, /<title>.*?<\/title>/, `<title>${TITLE} | سُنّة</title>`);
  h = swap(h, /(<meta name="description" content=)".*?"/, `<meta name="description" content="${DESC}"`);
  h = swap(h, /<link rel="canonical" href=".*?">/, `<link rel="canonical" href="${url}">`);
  h = swap(h, /app-argument=[^"]*"/, 'app-argument=majlisilm://mushaf"');
  h = swap(h, /<meta property="og:url" content=".*?">/, `<meta property="og:url" content="${url}">`);
  h = swap(h, /<meta property="og:title" content=".*?">/, `<meta property="og:title" content="${TITLE}">`);
  h = swap(h, /<meta property="og:description" content=".*?">/, `<meta property="og:description" content="${DESC}">`);
  h = swap(h, /<meta property="og:image" content=".*?">/, `<meta property="og:image" content="https://ssunnah.com/assets/og.png">`);
  h = swap(h, /<meta property="og:image:alt" content=".*?">/, `<meta property="og:image:alt" content="سُنّة: يومك مع القرآن والسنة">`);
  h = swap(h, /<script type="application\/ld\+json">[\s\S]*?<\/script>/, `<script type="application/ld+json">${JSON.stringify(ld)}</script>\n${STYLE}`);
  h = swap(h, /<nav class="crumbs"[\s\S]*?<\/nav>\n<h1>.*?<\/h1>\n<p>.*?<\/p>/, `<nav class="crumbs" aria-label="مسار الصفحة"><a href="/">الرئيسية</a> <span aria-hidden="true">/</span> <span>${H1}</span></nav>\n<h1>${H1}</h1>\n<p>${LEAD}</p>`);
  h = swap(h, /<article class="w read wide">[\s\S]*?<\/article>/, body);
  return h.replace(' aria-current="page"', "");
}
// صفحة رابط «تدرّب على هذا المقطع» (/mushaf/repeat/): هبوط غير مفهرس، وقيم الرابط يعرضها assets/mushaf-repeat.js بعد التحقق.
const REPEAT = "mushaf/repeat/index.html";
const R_TITLE = "تدرّب على هذا المقطع", R_DESC = "رابط لتكرار مقطع من آيات سورة واحدة في تطبيق سُنّة للحفظ والمراجعة.";
const repeatBody = `<article class="w read">
<section id="err" role="alert" hidden><h2>تعذّر فتح المقطع</h2><p id="err-text"></p><p>اطلب الرابط من صاحبه مرة أخرى.</p></section>
<section id="seg" aria-labelledby="seg-title" hidden><h2 id="seg-title"></h2>
<ul><li>الآيات: <span id="seg-ayahs"></span></li><li>التكرار: <span id="seg-times"></span></li><li>صفحات السورة في مصحف المدينة: <span id="seg-pages"></span></li></ul>
<p style="margin-top:18px"><a class="btn" id="seg-open" href="majlisilm://mushaf">افتح في التطبيق</a></p>
<p>إن فتح التطبيق على المصحف ولم يبدأ التكرار، فانتقل إلى أول آية في المقطع، وافتح خيارات الآية، واختر «تكرار مقطع»، ثم آخر آية وعدد المرات.</p>
<p><a id="seg-page" href="/quran/surah-stories/">قصص السور</a></p></section>
<noscript><p>لا يمكن عرض تفاصيل المقطع لأن JavaScript متوقف في متصفحك.</p></noscript>
<section><h2>ما هذا الرابط؟</h2><p>رابط يحدد مقطعًا من سورة واحدة (أول آية وآخر آية) وعدد مرات تكراره، ليتدرّب عليه من يصله في تطبيق سُنّة.</p><p>تختار المقطع أيضًا من التطبيق نفسه: افتح خيارات الآية في المصحف، ثم «تكرار مقطع».</p></section>
<aside class="cta"><p>لم تنزّل سُنّة بعد؟ مجاني للآيفون والآيباد.</p><a class="btn" href="https://apps.apple.com/app/id6791255718">نزّل من App Store</a></aside>
<script type="application/json" id="surahs">${JSON.stringify(SURAHS.map(([name, ayat, , , from, to]) => [name, ayat, from, to]))}</script>
<script defer src="/assets/mushaf-repeat.js"></script>
</article>`;

export function renderRepeat(shell) {
  const url = "https://ssunnah.com/mushaf/repeat/";
  const swap = (html, re, to) => { if (!re.test(html)) throw new Error(`القالب تغيّر: ${re}`); return html.replace(re, () => to); };
  let h = shell;
  h = swap(h, /<title>.*?<\/title>/, `<title>${R_TITLE} | سُنّة</title>\n<meta name="robots" content="noindex">\n<meta name="referrer" content="origin">`);
  h = swap(h, /(<meta name="description" content=)".*?"/, `<meta name="description" content="${R_DESC}"`);
  h = swap(h, /<link rel="canonical" href=".*?">/, `<link rel="canonical" href="${url}">`);
  h = swap(h, /app-argument=[^"]*"/, 'app-argument=majlisilm://mushaf"');
  h = swap(h, /<meta property="og:url" content=".*?">/, `<meta property="og:url" content="${url}">`);
  h = swap(h, /<meta property="og:title" content=".*?">/, `<meta property="og:title" content="${R_TITLE}">`);
  h = swap(h, /<meta property="og:description" content=".*?">/, `<meta property="og:description" content="${R_DESC}">`);
  h = swap(h, /<script type="application\/ld\+json">[\s\S]*?<\/script>\n/, "");
  h = swap(h, /<nav class="crumbs"[\s\S]*?<\/nav>\n<h1>.*?<\/h1>\n<p>.*?<\/p>/, `<nav class="crumbs" aria-label="مسار الصفحة"><a href="/">الرئيسية</a> <span aria-hidden="true">/</span> <a href="/mushaf/">المصحف والحفظ</a></nav>\n<h1>${R_TITLE}</h1>\n<p>مقطع من القرآن تكرره للحفظ والمراجعة.</p>`);
  h = swap(h, /<article class="w read wide">[\s\S]*?<\/article>/, repeatBody);
  // بلا عدّاد: العنوان يحمل قيم المقطع، فلا يُرسل.
  h = swap(h, /<script defer src="https:\/\/static\.cloudflareinsights\.com[^\n]*\n/, "");
  return h.replace(' aria-current="page"', "");
}
export function buildMushaf(check = false) {
  const shell = readFileSync(new URL("quran/surah-stories/index.html", root), "utf8");
  let same = true;
  for (const [file, make] of [[FILE, render], [REPEAT, renderRepeat]]) {
    const out = new URL(file, root), next = stamp(make(shell), file);
    let old = "";
    try { old = readFileSync(out, "utf8"); } catch { /* أول بناء */ }
    if (old === next) continue;
    same = false;
    if (!check) { mkdirSync(new URL(".", out), { recursive: true }); writeFileSync(out, next); }
  }
  return same;
}

const sheet = () => {
  const row = (cells) => `<tr>${cells.map((c, i) => (i === 1 ? `<th>${c}</th>` : `<td>${c}</td>`)).join("")}</tr>`;
  const col = (from) => `<table><thead><tr><td>م</td><th>السورة</th><td>الصفحة</td><td>الجزء</td><td>الآيات</td></tr></thead><tbody>${SURAHS.slice(from, from + 38).map(([n, ayat, a, , p], i) => row([from + i + 1, n, p, a, ayat])).join("")}</tbody></table>`;
  const strip = (from) => `<table class="juz"><tbody><tr><th>الجزء</th>${JUZ.slice(from, from + 15).map((_, i) => `<td>${from + i + 1}</td>`).join("")}</tr><tr><th>الصفحة</th>${JUZ.slice(from, from + 15).map((j) => `<td>${j[2]}</td>`).join("")}</tr></tbody></table>`;
  return `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>فهرس سور القرآن الكريم</title>
<style>@font-face{font-family:Cairo;src:url(${new URL("assets/cairo-Regular.woff2", root)})}@font-face{font-family:Cairo;font-weight:700;src:url(${new URL("assets/cairo-Bold.woff2", root)})}
@page{size:A4;margin:10mm 12mm}body{font-family:Cairo;color:#17241E;font-size:9pt;margin:0}h1{font-size:18pt;margin:0;color:#1F5C46}p{margin:1mm 0 2.5mm;color:#444F49}
.cols{display:table;table-layout:fixed;width:100%}.cols>div{display:table-cell;padding-inline-end:3mm}.cols>div:last-child{padding:0}.cols table{table-layout:fixed}.cols table :is(td,th):nth-child(1){width:7mm}.cols table :is(td,th):nth-child(3){width:11mm}.cols table :is(td,th):nth-child(4){width:9mm}.cols table :is(td,th):nth-child(5){width:10mm}table{border-collapse:collapse;text-align:center;width:100%}th,td{border:.5pt solid #D6CEBB;height:5.15mm;padding:0 .6mm;line-height:1.15}thead td,thead th{background:#1F5C46;color:#F7F4EC;font-size:7.5pt;font-weight:700}.cols tbody tr:nth-child(even){background:#F5F2EA}
.juz{margin-top:2mm;table-layout:fixed}.juz th{background:#F5F2EA;width:16mm}
footer{display:flex;justify-content:space-between;align-items:center;margin-top:2.5mm;color:#444F49}footer img{width:15mm;height:15mm}</style>
<h1>فهرس سور القرآن الكريم</h1><p>رقم الصفحة وأول جزء وعدد الآيات لكل سورة، من مصحف المدينة برواية حفص عن عاصم (${PAGES} صفحات).</p>
<div class="cols">${[0, 38, 76].map((n) => `<div>${col(n)}</div>`).join("")}</div>${strip(0)}${strip(15)}
<footer><span>من سُنّة، مجاني للطباعة والتوزيع<br><span dir="ltr">ssunnah.com/quran</span></span><span style="display:flex;align-items:center;gap:3mm;white-space:nowrap">تطبيق سُنّة للآيفون والآيباد<img src="${new URL("assets/qr.svg", root)}" alt=""></span></footer></html>`;
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes("--print")) process.stdout.write(sheet());
  else if (!buildMushaf(process.argv.includes("--check")) && process.argv.includes("--check")) { console.error(`${FILE} أو ${REPEAT}: قديمة، شغّل scripts/build-mushaf.mjs`); process.exitCode = 1; }
}
