// صفحة «كم باقي على رمضان؟»: العدد يكتبه assets/hijri.js، والتواريخ والجداول محسوبة هنا بتقويم أم القرى نفسه.
// الاستعمال: node scripts/build-countdown.mjs [--check]
import { fileURLToPath } from "node:url";
import { NOTE, YEARS, countdown } from "./hijri-dates.mjs";
import { build } from "./shell.mjs";

const H = globalThis.Hijri, [Y, NEXT] = YEARS, first = H.toGregorian(Y, 9, 1), G = first.getUTCFullYear();
const date = (d) => H.gregText(d).replace(/ م$/, ""), day = (d) => `${H.weekday(d)} ${date(d)}`;
const days = H.monthDays(Y, 9), next = H.toGregorian(NEXT, 9, 1);
/** كم يبقى على أول رمضان من تواريخ مختارة قبله. */
export const LEFT = [[1, 1], [1, 10], [1, 15], [1, 20], [1, 25], [2, 1], [2, 5]].map(([m, d]) => { const at = H.utc(G, m, d); return [date(at), H.dayCount(Math.round((first - at) / 864e5))]; });
export const FAQ = [
  [`متى رمضان ${G}؟`, `أول رمضان ${Y} يوم ${day(first)} بتقويم أم القرى، وعدته فيه ${days.length} يومًا.`],
  [`متى عيد الفطر ${G}؟`, `أول شوال ${Y} يوم ${day(H.toGregorian(Y, 10, 1))} بتقويم أم القرى.`],
  [`متى رمضان ${next.getUTCFullYear()}؟`, `أول رمضان ${NEXT} يوم ${day(next)} بتقويم أم القرى.`],
  ["لماذا يتقدم رمضان كل سنة؟", "السنة الهجرية 354 أو 355 يومًا، فهي أقصر من الميلادية بنحو 11 يومًا، فيأتي رمضان أبكر بمثلها كل سنة."],
  ["هل هذه التواريخ نهائية؟", NOTE],
];
const table = (caption, heads, rows) => `<table class="plan"><caption>${caption}</caption><thead><tr>${heads.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows.map(([h, ...c]) => `<tr><th scope="row">${h}</th>${c.map((x) => `<td>${x}</td>`).join("")}</tr>`).join("\n")}</tbody></table>`;
const link = (href, name, small) => `<li><a href="${href}">${name}<small>${small}</small></a></li>`;
const body = `<section aria-labelledby="t-left">${countdown.replace('id="ramadan-left"', `id="ramadan-left" data-ramadan-year="${Y}"`)}
<p><a class="btn" href="webcal://ssunnah.com/assets/hijri.ics">أضف الموعد إلى تقويمك</a></p>
<p>الزر يفتح تقويم الآيفون أو الماك. ولغيرهما: <a href="/assets/hijri.ics" download>نزّل ملف التقويم</a>. فيه رمضان والعيدان وبداية كل شهر هجري.</p></section>
<section><h2>كم يوم باقي على رمضان ${G}؟</h2>
${table(`من التاريخ إلى أول رمضان ${Y}، يوم ${day(first)}`, ["من يوم", "الباقي"], LEFT)}</section>
<section><h2>تقويم رمضان ${Y} بالميلادي</h2>
${table("بتقويم أم القرى", ["رمضان", "اليوم", "الميلادي"], days.map((d, i) => [i + 1, H.weekday(d), date(d)]))}
<p>إذا أُعلن الشهر في بلدك 30 يومًا، فاليوم الثلاثون ${day(H.add(first, 29))}.</p></section>
<section><h2>استعد لرمضان من الآن</h2><ul class="links">${[
  link("/ramadan/", "جدول ختم القرآن في رمضان", "على الصلوات الخمس، وملف PDF للطباعة"),
  link("/khatma/group/", "ختمة جماعية", "وزّع الأجزاء على أهلك برابط واحد"),
  link("/hifz-review/", "جدول مراجعة الحفظ", "راجع محفوظك قبل دخول الشهر"),
  link("/adhkar/sabah-masa/", "أذكار الصباح والمساء", "من الصحيحين بالتشكيل"),
].join("")}</ul></section>
<section><h2>أسئلة عن موعد رمضان</h2>${FAQ.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join("\n")}</section>
<aside class="cta"><p>المصحف ومواقيت الصلاة وختمة رمضان في تطبيق سُنّة للآيفون والآيباد، مجانًا.</p><a class="btn" href="https://apps.apple.com/app/id6791255718">نزّل من App Store</a></aside>`;

if (process.argv[1] === fileURLToPath(import.meta.url)) build({
  path: "ramadan/countdown/", h1: `كم باقي على رمضان ${G}؟`, title: `كم باقي على رمضان ${G}؟ العدّاد والتقويم | سُنّة`,
  desc: `أول رمضان ${Y} يوم ${day(first)} بتقويم أم القرى. عدّاد الأيام الباقية يتجدد كل يوم، وتقويم الشهر بالميلادي، وموعد عيد الفطر.`,
  lead: `عدّاد الأيام الباقية على أول رمضان ${Y} هـ، وتقويم الشهر بالميلادي.`,
  parent: ["/ramadan/", "ختمة رمضان"], name: "كم باقي على رمضان؟", image: "og-hijri.jpg", arg: "daily-wird", body,
  ld: [{ "@type": "FAQPage", mainEntity: FAQ.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } })) }],
  head: "\n<style>.now{font-size:clamp(1.8rem,7vw,2.8rem);font-weight:700;line-height:1.5;color:var(--green)}.now:empty{display:none}.plan caption{text-align:start;color:var(--soft);padding-bottom:8px}</style>",
  scripts: '\n<script src="/assets/hijri.js"></script>',
}, "scripts/build-countdown.mjs");
