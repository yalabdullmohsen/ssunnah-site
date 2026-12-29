// بدايات الأشهر الهجرية ومواعيد السنة بتقويم أم القرى، محسوبة من assets/hijri.js نفسه. يستدعيه build-tables.mjs.
await import("../assets/hijri.js");
const H = globalThis.Hijri;
if (!H.supported()) throw new Error("Node بلا تقويم أم القرى");
export const YEARS = [1448, 1449];
export const NOTE = "تاريخ حسابي بتقويم أم القرى، وثبوت دخول الشهر لجهة بلدك، وقد يختلف عنه بيوم.";
const day = (d) => `${H.weekday(d)} ${H.gregText(d).replace(/ م$/, "")}`;
const iso = (d) => d.toISOString().slice(0, 10);
export const OCCASIONS = [["أول رمضان", 9, 1], ["عيد الفطر", 10, 1], ["يوم عرفة", 12, 9], ["عيد الأضحى", 12, 10], ["أول السنة الهجرية", 1, 1], ["يوم عاشوراء", 1, 10]];
/** المواعيد بترتيبها من رمضان السنة الأولى إلى عيد الأضحى من الثانية. */
export const dates = () => YEARS.flatMap((y) => OCCASIONS.map(([name, m, d]) => ({ name, y, m, d, at: H.toGregorian(y, m, d) })))
  .sort((a, b) => a.at - b.at).filter((x) => x.at >= H.toGregorian(YEARS[0], 9, 1));
const months = (y) => `<div class="tw"><table class="plan"><caption>أشهر سنة ${y} هـ</caption>
<thead><tr><th scope="col">الشهر</th><th scope="col">أول يوم فيه</th><th scope="col">أيامه</th></tr></thead>
<tbody>${H.MONTHS.map((n, i) => `<tr><th scope="row">${n}</th><td>${day(H.toGregorian(y, i + 1, 1))}</td><td>${H.monthDays(y, i + 1).length}</td></tr>`).join("\n")}</tbody></table></div>`;
const on = (y, m, d) => day(H.toGregorian(y, m, d));
const first = H.toGregorian(YEARS[0], 9, 1);
/** كم بقي على رمضان: يكتب المتصفح العدد، والتاريخ مكتوب هنا لمن لا يعمل عنده JavaScript. */
export const countdown = `<h2 id="t-left">كم باقي على رمضان؟</h2>
<p class="now" id="ramadan-left"></p>
<p id="ramadan-date">أول رمضان ${YEARS[0]} هـ: ${H.weekday(first)} ${H.gregText(first)}</p>
<p class="src">العدد محسوب بتقويم أم القرى من تاريخ جهازك. وبداية رمضان حسب رؤية الهلال وإعلان الجهة المختصة في بلدك، وقد تختلف بيوم.</p>`;
/** رابط الصفحة المفصّلة، يوضع بعد العدّاد في الصفحات الأخرى. */
export const MORE = '<p><a href="/ramadan/countdown/">كم يوم باقي على رمضان، وتقويمه بالميلادي</a></p>';
export const FAQ = [
  ["متى رمضان 2027؟", `أول رمضان 1448 يوم ${on(1448, 9, 1)} بتقويم أم القرى، وعدته فيه ${H.monthDays(1448, 9).length} يومًا.`],
  ["متى عيد الفطر 2027؟", `أول شوال 1448 يوم ${on(1448, 10, 1)} بتقويم أم القرى.`],
  ["متى يوم عرفة وعيد الأضحى 2027؟", `يوم عرفة ${on(1448, 12, 9)}، وعيد الأضحى ${on(1448, 12, 10)}، بتقويم أم القرى.`],
  ["متى تبدأ السنة الهجرية 1449؟", `أول محرم 1449 يوم ${on(1449, 1, 1)} بتقويم أم القرى.`],
  ["هل هذه التواريخ نهائية؟", NOTE],
];
export const block = `<section aria-labelledby="t-left">${countdown}
${MORE}</section>
<section aria-labelledby="t-dates"><h2 id="t-dates">مواعيد رمضان والعيدين 2027 و2028</h2>
<div class="tw"><table class="plan" id="dates"><caption>بتقويم أم القرى</caption>
<thead><tr><th scope="col">الموعد</th><th scope="col">الهجري</th><th scope="col">الميلادي</th></tr></thead>
<tbody>${dates().map((x) => `<tr data-d="${iso(x.at)}"><th scope="row">${x.name}</th><td>${x.d} ${H.MONTHS[x.m - 1]} ${x.y}</td><td>${day(x.at)}</td></tr>`).join("\n")}</tbody></table></div>
<p><a class="btn" href="webcal://ssunnah.com/assets/hijri.ics">أضف المواعيد إلى تقويمك</a></p>
<p>الزر يفتح تقويم الآيفون أو الماك. ولغيرهما: <a href="/assets/hijri.ics" download>نزّل ملف التقويم</a>. فيه بداية كل شهر والمواعيد أعلاه.</p></section>
<section aria-labelledby="t-months"><h2 id="t-months">بدايات الأشهر الهجرية</h2>
${YEARS.map(months).join("\n")}
<p class="src">${NOTE}</p></section>
<section aria-labelledby="t-faq"><h2 id="t-faq">أسئلة عن المواعيد</h2>${FAQ.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join("\n")}</section>`;

// سطر التقويم لا يزيد على 75 بايتًا، والتكملة تبدأ بمسافة (RFC 5545).
const fold = (line) => { const out = [""]; for (const c of line) { if (Buffer.byteLength(out.at(-1) + c) > 74) out.push(" "); out[out.length - 1] += c; } return out.join("\r\n"); };
export const ics = () => {
  const list = [...YEARS.flatMap((y) => H.MONTHS.map((n, i) => ({ name: `أول ${n} ${y}`, y, m: i + 1, d: 1, at: H.toGregorian(y, i + 1, 1) }))).filter((x) => ![1, 9, 10].includes(x.m)),
    ...YEARS.flatMap((y) => OCCASIONS.map(([name, m, d]) => ({ name: `${name} ${y}`, y, m, d, at: H.toGregorian(y, m, d) })))].sort((a, b) => a.at - b.at);
  const flat = (d) => iso(d).replaceAll("-", "");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ssunnah.com//hijri//AR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:المواعيد الهجرية", "REFRESH-INTERVAL;VALUE=DURATION:P7D", "X-PUBLISHED-TTL:P7D",
    ...list.flatMap((x) => ["BEGIN:VEVENT", `UID:${x.y}-${x.m}-${x.d}@ssunnah.com`, "DTSTAMP:20261227T000000Z", `DTSTART;VALUE=DATE:${flat(x.at)}`, `DTEND;VALUE=DATE:${flat(H.add(x.at, 1))}`, `SUMMARY:${x.name}`, `DESCRIPTION:${NOTE}`, "URL:https://ssunnah.com/hijri/", "TRANSP:TRANSPARENT", "END:VEVENT"]),
    "END:VCALENDAR", ""].map(fold).join("\r\n");
};
