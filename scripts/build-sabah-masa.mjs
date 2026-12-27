#!/usr/bin/env node
// صفحة أذكار الصباح والمساء من الصحيحين. النصوص منقولة من صحيح البخاري وصحيح مسلم بأرقامها، ولا يُضاف إليها إلا من المصدر نفسه.
// الاستعمال: node scripts/build-sabah-masa.mjs، و--check للفحص، و--print يطبع ورقة A4 (تُحوَّل إلى assets/adhkar-sabah-masa.pdf).
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = new URL("..", import.meta.url), FILE = "adhkar/sabah-masa/index.html", PDF = "/assets/adhkar-sabah-masa.pdf";
const NONE = "لم يُذكر عدد في الحديث";
/** id، الاسم، الوقت، العدد، الذكر، لفظ الحديث، المصدر */
export const ITEMS = [
  { id: "sayyid", name: "سيد الاستغفار", when: "صباحًا ومساءً", times: NONE,
    dhikr: "اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ لَكَ بِذَنْبِي، فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ",
    says: "قال ﷺ:", hadith: "وَمَنْ قَالَهَا مِنَ النَّهَارِ مُوقِنًا بِهَا، فَمَاتَ مِنْ يَوْمِهِ قَبْلَ أَنْ يُمْسِيَ، فَهُوَ مِنْ أَهْلِ الْجَنَّةِ، وَمَنْ قَالَهَا مِنَ اللَّيْلِ وَهُوَ مُوقِنٌ بِهَا، فَمَاتَ قَبْلَ أَنْ يُصْبِحَ، فَهُوَ مِنْ أَهْلِ الْجَنَّةِ", src: "صحيح البخاري (6306)" },
  { id: "amsayna", name: "أمسينا وأمسى الملك لله", when: "صباحًا ومساءً", times: NONE,
    dhikr: "أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذِهِ اللَّيْلَةِ وَخَيْرَ مَا بَعْدَهَا، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذِهِ اللَّيْلَةِ وَشَرِّ مَا بَعْدَهَا، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ",
    says: "كان ﷺ يقوله إذا أمسى. قال ابن مسعود رضي الله عنه:", hadith: "وَإِذَا أَصْبَحَ قَالَ ذَلِكَ أَيْضًا: أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ", src: "صحيح مسلم (2723)" },
  { id: "mia", name: "سبحان الله وبحمده", when: "صباحًا ومساءً", times: "مئة مرة",
    dhikr: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ",
    says: "قال ﷺ:", hadith: "مَنْ قَالَ حِينَ يُصْبِحُ وَحِينَ يُمْسِي سُبْحَانَ اللَّهِ وَبِحَمْدِهِ مِائَةَ مَرَّةٍ، لَمْ يَأْتِ أَحَدٌ يَوْمَ الْقِيَامَةِ بِأَفْضَلَ مِمَّا جَاءَ بِهِ، إِلَّا أَحَدٌ قَالَ مِثْلَ مَا قَالَ أَوْ زَادَ عَلَيْهِ", src: "صحيح مسلم (2692)" },
  { id: "tahlil", name: "لا إله إلا الله وحده لا شريك له", when: "في اليوم", times: "مئة مرة",
    dhikr: "لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ",
    says: "قال ﷺ فيمن قالها في يوم مئة مرة:", hadith: "كَانَتْ لَهُ عَدْلَ عَشْرِ رِقَابٍ، وَكُتِبَتْ لَهُ مِائَةُ حَسَنَةٍ، وَمُحِيَتْ عَنْهُ مِائَةُ سَيِّئَةٍ، وَكَانَتْ لَهُ حِرْزًا مِنَ الشَّيْطَانِ يَوْمَهُ ذَلِكَ حَتَّى يُمْسِيَ، وَلَمْ يَأْتِ أَحَدٌ بِأَفْضَلَ مِمَّا جَاءَ بِهِ، إِلَّا أَحَدٌ عَمِلَ أَكْثَرَ مِنْ ذَلِكَ", src: "صحيح البخاري (3293)" },
  { id: "adad", name: "سبحان الله وبحمده عدد خلقه", when: "صباحًا", times: "ثلاث مرات",
    dhikr: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، عَدَدَ خَلْقِهِ، وَرِضَا نَفْسِهِ، وَزِنَةَ عَرْشِهِ، وَمِدَادَ كَلِمَاتِهِ",
    says: "خرج ﷺ من عند جويرية رضي الله عنها حين صلى الصبح، ثم رجع وهي في مصلاها، فقال:", hadith: "لَقَدْ قُلْتُ بَعْدَكِ أَرْبَعَ كَلِمَاتٍ ثَلَاثَ مَرَّاتٍ، لَوْ وُزِنَتْ بِمَا قُلْتِ مُنْذُ الْيَوْمِ لَوَزَنَتْهُنَّ", src: "صحيح مسلم (2726)" },
  { id: "tammat", name: "أعوذ بكلمات الله التامات", when: "مساءً", times: NONE,
    dhikr: "أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ",
    says: "قال ﷺ لرجل لدغته عقرب:", hadith: "أَمَا لَوْ قُلْتَ حِينَ أَمْسَيْتَ أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ لَمْ تَضُرَّكَ", src: "صحيح مسلم (2709)" },
  { id: "ayatan", name: "آخر آيتين من سورة البقرة", when: "ليلًا", times: NONE,
    dhikr: "", note: "الآيتان 285 و286، من ﴿آمَنَ الرَّسُولُ﴾ إلى آخر السورة، في صفحة 49 من مصحف المدينة.",
    says: "قال ﷺ:", hadith: "مَنْ قَرَأَ بِالْآيَتَيْنِ مِنْ آخِرِ سُورَةِ الْبَقَرَةِ فِي لَيْلَةٍ كَفَتَاهُ", src: "صحيح البخاري (5009)" },
];

const URL_ = "https://ssunnah.com/adhkar/sabah-masa/", H1 = "أذكار الصباح والمساء من الصحيحين";
const TITLE = "أذكار الصباح والمساء مكتوبة من صحيح البخاري ومسلم";
const DESC = "أذكار الصباح والمساء مكتوبة بالتشكيل من صحيح البخاري وصحيح مسلم، مع وقت كل ذكر وعدده وفضله ورقم الحديث، وورقة PDF للطباعة.";
const LEAD = "سبعة أذكار مكتوبة بالتشكيل، مع وقتها وعددها ورقم الحديث.";
const rows = ITEMS.map((x) => `<tr><th scope="row"><a href="#${x.id}">${x.name}</a></th><td>${x.when}</td><td>${x.times === NONE ? "لم يُذكر" : x.times}</td></tr>`).join("\n");
const body = `<article class="w read">
<p><a class="btn" href="${PDF}" download>نزّل الأذكار PDF للطباعة</a></p>
${ITEMS.map((x) => `<section class="qa" id="${x.id}"><h2>${x.name}</h2>${x.dhikr ? `<p class="dhikr">${x.dhikr}</p>` : `<p>${x.note}</p>`}<p><b>الوقت:</b> ${x.when}. <b>العدد:</b> ${x.times}.</p><p>${x.says} «${x.hadith}»</p><p class="src">${x.src}</p></section>`).join("\n")}
<section aria-labelledby="table"><h2 id="table">جدول الأذكار وعددها</h2><table class="plan"><thead><tr><th scope="col">الذكر</th><th scope="col">الوقت</th><th scope="col">العدد</th></tr></thead>
<tbody>${rows}</tbody></table></section>
<section><h2>اقرأ أيضًا</h2><ul class="links"><li><a href="/adhkar/fadl/">فضل الأذكار<small>أحاديث من الصحيحين برقمها</small></a></li><li><a href="/quran/surah-stories/2/">سورة البقرة<small>سبب التسمية والموضوعات والصفحات</small></a></li><li><a href="/adhkar/">الأذكار في تطبيق سُنّة<small>الصباح والمساء والنوم، مع عدّاد</small></a></li></ul></section>
<p class="src">هذه أذكار من الصحيحين، وفي كتب السنة غيرها. أرقام الأحاديث بترقيم محمد فؤاد عبد الباقي. <a href="/sources/">مصادر المحتوى</a></p>
<aside class="cta"><p>تطبيق سُنّة للآيفون والآيباد، مجاني.</p><a class="btn" href="https://apps.apple.com/app/id6791255718">نزّل من App Store</a></aside>
</article>`;
const STYLE = "<style>.dhikr{font-size:1.3rem;line-height:2.2;color:var(--ink)}.plan{width:100%;border-collapse:collapse;text-align:center;margin-bottom:16px}.plan th,.plan td{border:1px solid var(--line);padding:8px 6px}.plan thead th{background:var(--surface);color:var(--green)}.plan tbody a{display:flex;min-height:44px;align-items:center;justify-content:center}</style>";

/** القالب هو صفحة «فضل الأذكار» المنشورة: الرأس والتذييل والعدّاد منها، والباقي من هنا. */
export function render(shell) {
  const crumb = (position, name, item) => ({ "@type": "ListItem", position, name, item });
  const ld = { "@context": "https://schema.org", "@graph": [
    { "@type": "Article", headline: H1, description: DESC, inLanguage: "ar", mainEntityOfPage: URL_, image: "https://ssunnah.com/assets/og.png", publisher: { "@type": "Organization", name: "سُنّة", url: "https://ssunnah.com/" } },
    { "@type": "BreadcrumbList", itemListElement: [crumb(1, "سُنّة", "https://ssunnah.com/"), crumb(2, "الأذكار", "https://ssunnah.com/adhkar/"), crumb(3, H1, URL_)] },
  ] };
  const swap = (html, re, to) => { if (!re.test(html)) throw new Error(`القالب تغيّر: ${re}`); return html.replace(re, () => to); };
  let h = shell;
  h = swap(h, /<title>.*?<\/title>/, `<title>${TITLE} | سُنّة</title>`);
  h = swap(h, /<meta name="description" content=".*?">/, `<meta name="description" content="${DESC}">`);
  h = swap(h, /<link rel="canonical" href=".*?">/, `<link rel="canonical" href="${URL_}">`);
  h = swap(h, /<meta property="og:url" content=".*?">/, `<meta property="og:url" content="${URL_}">`);
  h = swap(h, /<meta property="og:title" content=".*?">/, `<meta property="og:title" content="${TITLE}">`);
  h = swap(h, /<meta property="og:description" content=".*?">/, `<meta property="og:description" content="${DESC}">`);
  h = swap(h, /<script type="application\/ld\+json">[\s\S]*?<\/script>/, `<script type="application/ld+json">${JSON.stringify(ld)}</script>\n${STYLE}`);
  h = swap(h, /<span>فضل الأذكار<\/span><\/nav>\n<h1>.*?<\/h1>\n<p>.*?<\/p>/, `<span>${H1}</span></nav>\n<h1>${H1}</h1>\n<p>${LEAD}</p>`);
  h = swap(h, /<article class="w read">[\s\S]*?<\/article>/, body);
  h = swap(h, / aria-current="page"/, "");
  return swap(h, /<a href="\/adhkar\/sabah-masa\/">/, '<a href="/adhkar/sabah-masa/" aria-current="page">');
}
export function buildSabahMasa(check = false) {
  const out = new URL(FILE, root), next = render(readFileSync(new URL("adhkar/fadl/index.html", root), "utf8"));
  let old = "";
  try { old = readFileSync(out, "utf8"); } catch { /* أول بناء */ }
  if (old !== next && !check) writeFileSync(out, next);
  return old === next;
}

const sheet = () => `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>${H1}</title>
<style>@font-face{font-family:Cairo;src:url(${new URL("assets/cairo-Regular.woff2", root)})}@font-face{font-family:Cairo;font-weight:700;src:url(${new URL("assets/cairo-Bold.woff2", root)})}
@page{size:A4;margin:11mm 14mm}body{font-family:Cairo;color:#17241E;font-size:10pt;margin:0}h1{font-size:18pt;margin:0;color:#1F5C46}p{margin:0}.in{color:#444F49}
section{border-top:.5pt solid #D6CEBB;padding:2.4mm 0}h2{font-size:11pt;margin:0;color:#1F5C46}.d{font-size:13.5pt;line-height:1.95}.s{color:#444F49;font-size:9pt}
footer{border-top:.5pt solid #D6CEBB;padding-top:2.5mm;color:#444F49;display:flex;justify-content:space-between;align-items:center}footer img{width:15mm;height:15mm}</style>
<h1>${H1}</h1><p class="in">${LEAD}</p>
${ITEMS.map((x) => `<section><h2>${x.name}</h2><p class="${x.dhikr ? "d" : "in"}">${x.dhikr || x.note}</p><p class="s"><b>الوقت:</b> ${x.when}. <b>العدد:</b> ${x.times}. ${x.src}.</p></section>`).join("")}
<footer><span>من سُنّة، مجاني للطباعة والتوزيع<br><span dir="ltr">ssunnah.com/adhkar/sabah-masa</span></span><span style="display:flex;align-items:center;gap:3mm;white-space:nowrap">تطبيق سُنّة للآيفون والآيباد<img src="${new URL("assets/qr.svg", root)}" alt=""></span></footer></html>`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes("--print")) process.stdout.write(sheet());
  else if (!buildSabahMasa(process.argv.includes("--check")) && process.argv.includes("--check")) { console.error(`${FILE}: قديمة، شغّل scripts/build-sabah-masa.mjs`); process.exitCode = 1; }
}
