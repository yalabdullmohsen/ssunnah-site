// جداول مكتوبة في صفحات ختمة رمضان وحاسبة الورد والتاريخ الهجري وجدول المراجعة والختمة الجماعية، محسوبة من منطق الأدوات نفسه (assets/khatma.js وhijri.js وhifz-review.js وkhatma-group.js) حتى لا يختلف الجدول عنها.
// ويكتب ملف المواعيد assets/hijri.ics.
// الاستعمال: node scripts/build-tables.mjs، و--check للفحص، و--print يطبع صفحة ورقة A4 (تُحوَّل إلى assets/khatma-ramadan-29.pdf).
import { LINKS } from "./build-ramadan.mjs";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { FAQ as HIFZ_FAQ, block as hifzBlock } from "./hifz-examples.mjs";
import { FAQ as GROUP_FAQ, block as groupBlock } from "./group-examples.mjs";
import { FAQ as HIJRI_FAQ, block as hijriBlock, ics, countdown, MORE } from "./hijri-dates.mjs";
await import("../assets/khatma.js");
const K = globalThis.Khatma, PRAYERS = ["الفجر", "الظهر", "العصر", "المغرب", "العشاء"];
const root = new URL("..", import.meta.url);

/** صفحة التوقف بعد كل صلاة لكل يوم. */
export const stops = (days) => K.schedule(days).map((d) => K.portions(d).map((p) => p.startIndex + p.count));
const table = (days, caption) => `<div class="tw"><table class="plan"><caption>${caption}</caption>
<thead><tr><th scope="col">اليوم</th>${PRAYERS.map((p) => `<th scope="col">${p}</th>`).join("")}</tr></thead>
<tbody>${stops(days).map((r, i) => `<tr><th scope="row">${i + 1}</th>${r.map((n) => `<td>${n}</td>`).join("")}</tr>`).join("\n")}</tbody></table></div>`;

export const SPANS = [[7, "أسبوع"], [10, "10 أيام"], [15, "15 يومًا"], [20, "20 يومًا"], [30, "شهر"], [60, "شهران"], [90, "3 أشهر"], [180, "6 أشهر"], [365, "سنة"]];
/** أقل عدد صفحات في اليوم وأكثره. */
export const perDay = (days) => {
  const n = K.schedule(days).map((d) => d.pages), lo = Math.min(...n), hi = Math.max(...n);
  return lo === hi ? `${lo}` : `${lo} أو ${hi}`;
};
const spans = `<div class="tw"><table class="plan"><caption>عدد الصفحات اليومية لختم القرآن بحسب المدة، من مصحف المدينة (604 صفحات)</caption>
<thead><tr><th scope="col">مدة الختمة</th><th scope="col">عدد الأيام</th><th scope="col">صفحات كل يوم</th></tr></thead>
<tbody>${SPANS.map(([d, n]) => `<tr><th scope="row">${n}</th><td>${d}</td><td>${perDay(d)}</td></tr>`).join("\n")}</tbody></table></div>`;

export const FAQ = [
  ["كم صفحة أقرأ يوميًا لأختم القرآن في شهر؟", `${perDay(30)} صفحة كل يوم في 30 يومًا، أي نحو 4 صفحات بعد كل صلاة من الصلوات الخمس.`],
  ["كم صفحة أقرأ لأختم القرآن في 60 يومًا؟", `${perDay(60)} صفحة كل يوم، أي نحو صفحتين بعد كل صلاة.`],
  ["تأخرت في ختمتي، فكيف أكملها؟", "اختر «إكمال ما بقي من ختمتي» في الحاسبة، واكتب الصفحات الباقية والأيام التي تريدها، فيظهر لك المقدار الجديد لكل يوم."],
  ["هل يتغير العدد من مصحف إلى آخر؟", "نعم إذا اختلف عدد صفحات الطبعة. الحساب هنا على مصحف المدينة، وعدد صفحاته 604."],
];
const range = (n) => { const lo = Math.min(...n), hi = Math.max(...n); return lo === hi ? `${lo}` : `${lo} أو ${hi}`; };
/** صفحات ما بعد الصلاة الواحدة في الخطة: أقلها وأكثرها. */
const perPrayer = (khatmas, days) => range(K.plans(khatmas, days).flat().flatMap((d) => K.portions(d).map((p) => p.count)));
const RAMADAN = [[1, 29], [1, 30], [2, 29], [2, 30]];
const khatmas = `<h2>كم صفحة لختمة أو ختمتين في رمضان؟</h2>
<div class="tw"><table class="plan"><caption>عدد الصفحات من مصحف المدينة بحسب عدد الختمات وأيام الشهر</caption>
<thead><tr><th scope="col">الختمات</th><th scope="col">الأيام</th><th scope="col">صفحات اليوم</th><th scope="col">بعد كل صلاة</th></tr></thead>
<tbody>${RAMADAN.map(([k, d]) => `<tr><th scope="row">${k === 1 ? "ختمة" : "ختمتان"}</th><td>${d}</td><td>${K.perDay(k, d)}</td><td>${perPrayer(k, d)}</td></tr>`).join("\n")}</tbody></table></div>`;
const RAMADAN_FAQ = [
  ["كم صفحة أقرأ بعد كل صلاة لأختم في رمضان؟", `${perPrayer(1, 29)} صفحات بعد كل صلاة، أي ${K.perDay(1, 29)} صفحة في اليوم من مصحف المدينة.`],
  ["كيف أختم مرتين في رمضان؟", `اقرأ ${K.perDay(2, 30)} صفحة كل يوم إذا كان الشهر 30 يومًا، أي ${perPrayer(2, 30)} صفحات بعد كل صلاة. اختر «ختمتان» في أعلى الصفحة ليظهر لك ورد كل يوم.`],
  ["هل يصلح جدول 29 يومًا إذا كان الشهر 30؟", "نعم، تختم به في اليوم 29. وإذا أردت أن تمتد القراءة إلى آخر الشهر فاستعمل جدول 30 يومًا."],
  ["فاتني يوم، فكيف أكمل؟", "افتح حاسبة الورد اليومي واختر «إكمال ما بقي من ختمتي»، واكتب الصفحات الباقية والأيام الباقية، فيظهر لك المقدار الجديد."],
];
const qa = (faq) => faq.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join("\n");
const PDF = "/assets/khatma-ramadan-29.pdf";
const BLOCKS = {
  "ramadan/index.html": `<section class="w read" aria-labelledby="plan-29"><h2 id="plan-29">جدول ختمة رمضان 1448 (2027) على الصلوات الخمس</h2>
<p>يوافق أول رمضان 1448 يوم 8 فبراير 2027 بتقويم أم القرى، وعدته فيه 29 يومًا، وثبوت الشهر لجهة بلدك. لذلك اخترنا للورقة خطة 29 يومًا، فتختم بها سواء كان الشهر 29 يومًا أو 30.</p>
<p><a class="btn" href="${PDF}" download>نزّل الجدول PDF للطباعة</a></p>
<p>الرقم في الجدول هو الصفحة التي تقف عندها بعد كل صلاة، من مصحف المدينة. وردك في اليوم ${perDay(29)} صفحة، أي نحو 4 صفحات بعد كل صلاة.</p>
${table(29, "ختمة في 29 يومًا: صفحة التوقف بعد كل صلاة")}
<details><summary>جدول ختمة في 30 يومًا</summary>
<p>وردك في اليوم ${perDay(30)} صفحة.</p>
${table(30, "ختمة في 30 يومًا: صفحة التوقف بعد كل صلاة")}
</details>
<p class="src">آخر تحديث للجداول والمواعيد: <time datetime="2026-12-29">29 ديسمبر 2026</time></p>
<p>تريد ختمتين أو مدة أقصر؟ غيّر الاختيارات في أعلى الصفحة، أو احسب <a href="/wird/">كم صفحة تقرأ يوميًا</a> بأي مدة.</p>
${khatmas}
<h2>أسئلة عن ختمة رمضان</h2>
${qa(RAMADAN_FAQ)}
<p>للقراءة مع أهلك أو أصحابك: <a href="/khatma/group/">ختمة جماعية توزع الأجزاء برابط واحد</a>.</p>
<h2>صفحات رمضان</h2>
<ul class="links">${LINKS()}</ul></section>`,
  "wird/index.html": `<section class="w read" aria-labelledby="spans"><h2 id="spans">كم صفحة في اليوم لختم القرآن؟</h2>
${spans}
<p>لختمة رمضان <a href="/ramadan/">جدول جاهز على الصلوات الخمس</a> بملف PDF للطباعة.</p>
<h2>أسئلة عن الورد اليومي</h2>
${qa(FAQ)}</section>`,
  "hijri/index.html": hijriBlock,
  "hifz-review/index.html": hifzBlock,
  "khatma/group/index.html": groupBlock,
};
const ANCHOR = '<div class="w cards how">', ANCHORS = { "hijri/index.html": '<p>لعرض تاريخ اليوم في موقعك' };
const faqLd = (faq) => `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } })) })}</script>`;
// أنماط الجدول هنا لا في site.css لأن خمس صفحات فقط تستعملها.
const style = "<style>.tw{overflow-x:auto;margin-bottom:16px}.plan{width:100%;border-collapse:collapse;text-align:center;font-variant-numeric:tabular-nums}.plan caption{text-align:start;color:var(--soft);padding-bottom:8px}.plan th,.plan td{border:1px solid var(--line);padding:8px 4px;overflow-wrap:normal}.plan thead th{background:var(--surface);color:var(--green)}@media(max-width:480px){.plan th,.plan td{font-size:.92rem}}</style>";
const NOW = "<style>.now{font-size:clamp(1.5rem,5vw,2.2rem);font-weight:700;line-height:1.5}.now:empty{display:none}@media print{.left{display:none}}</style>";
const LEFT = `<section class="w read left" aria-labelledby="t-left">${countdown}
${MORE}</section>`;
const HEADS = { "ramadan/index.html": `${style}\n${NOW}\n${faqLd(RAMADAN_FAQ)}`, "wird/index.html": `${style}\n${faqLd(FAQ)}`, "hijri/index.html": `${style}\n${faqLd(HIJRI_FAQ)}`, "hifz-review/index.html": `${style}\n${faqLd(HIFZ_FAQ)}`, "khatma/group/index.html": `${style}\n<style>@media print{.examples{display:none!important}}</style>\n${faqLd(GROUP_FAQ)}` };

const between = (html, name, block, anchor) => {
  const wrapped = `<!--${name}:start-->\n${block}\n<!--${name}:end-->\n`, re = new RegExp(`<!--${name}:start-->[\\s\\S]*?<!--${name}:end-->\n`);
  if (re.test(html)) return html.replace(re, () => wrapped);
  if (!html.includes(anchor)) throw new Error(`لا يوجد موضع الإدراج: ${anchor}`);
  return html.replace(anchor, () => wrapped + anchor);
};
export const render = (file, html) => {
  html = between(html, "tables", BLOCKS[file], ANCHORS[file] ?? ANCHOR);
  if (file === "ramadan/index.html") html = between(html, "left", LEFT, '<div class="w">\n<noscript>');
  return between(html, "tables-head", HEADS[file], "</head>");
};

const ICS = "assets/hijri.ics";
const sheet = () => `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>جدول ختمة رمضان على الصلوات الخمس</title>
<style>@font-face{font-family:Cairo;src:url(${new URL("assets/cairo-Regular.woff2", root)})}@font-face{font-family:Cairo;font-weight:700;src:url(${new URL("assets/cairo-Bold.woff2", root)})}
@page{size:A4;margin:12mm 14mm}body{font-family:Cairo;color:#17241E;font-size:10pt;margin:0}h1{font-size:19pt;margin:0;color:#1F5C46}p{margin:1mm 0 3mm;color:#444F49}
table{width:100%;table-layout:fixed;border-collapse:collapse;text-align:center}th,td{border:.6pt solid #D6CEBB;height:7.15mm;padding:0;line-height:1.2}thead th{background:#1F5C46;color:#F7F4EC}tbody th{background:#F5F2EA}
footer{display:flex;justify-content:space-between;align-items:center;margin-top:3mm;color:#444F49;font-size:9pt}footer img{width:17mm;height:17mm}</style>
<h1>جدول ختمة رمضان على الصلوات الخمس</h1><p>الرقم هو الصفحة التي تقف عندها بعد كل صلاة، من مصحف المدينة (604 صفحات). ضع علامة على اليوم إذا أتممته. الخطة 29 يومًا، فتختم بها سواء كان الشهر 29 يومًا أو 30.</p>
<table><thead><tr><th>اليوم</th>${PRAYERS.map((p) => `<th>${p}</th>`).join("")}<th>تم</th></tr></thead><tbody>${stops(29).map((r, i) => `<tr><th>${i + 1}</th>${r.map((n) => `<td>${n}</td>`).join("")}<td></td></tr>`).join("")}</tbody></table>
<footer><span>من سُنّة، مجاني للطباعة والتوزيع<br><span dir="ltr">ssunnah.com/ramadan</span></span><span style="display:flex;align-items:center;gap:3mm;white-space:nowrap">تطبيق سُنّة للآيفون والآيباد<img src="${new URL("assets/qr.svg", root)}" alt=""></span></footer></html>`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes("--print")) process.stdout.write(sheet());
  else for (const file of [...Object.keys(BLOCKS), ICS]) {
    const url = new URL(file, root), html = existsSync(url) ? readFileSync(url, "utf8") : "", next = file === ICS ? ics() : render(file, html);
    if (next === html) continue;
    if (process.argv.includes("--check")) { console.error(`${file}: الجدول قديم، شغّل scripts/build-tables.mjs`); process.exitCode = 1; }
    else writeFileSync(url, next);
  }
}
