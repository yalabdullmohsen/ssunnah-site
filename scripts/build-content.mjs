#!/usr/bin/env node
// مولّد صفحات المحتوى الثابتة. الاستعمال: node scripts/build-content.mjs <مجلد app/ios/Data>
// المدخل هو تصدير التطبيق المحجوبة عناصرُه سلفًا. الناتج حتمي: لا تواريخ ولا عشوائية.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const BASE = "https://ssunnah.com";
const APP = "https://apps.apple.com/app/id6791255718";

// أسطر قالبية آلية في «الدروس» لا تصح نسبتها إلى التفسير المذكور مصدرًا: تُحذف كاملة ولا يُعدَّل نص.
const TEMPLATED = [
  /^العمل بمحور «.+» كما تقصده سورة .+$/,
  /^تدبّر موضوع «.+» في سياقه القرآني$/,
  /^استحضار مقصد «.+» في السلوك والدعوة$/,
  /^تدبّر أحكام .+ في سياقها$/,
  /^العمل بما يظهر من الأوامر والنواهي$/,
  /^استحضار مقاصد التشريع لا مجرد الصور$/,
];
export const lessonsOf = (s) => s.lessons.filter((l) => !TEMPLATED.some((r) => r.test(l.trim())));
export const QUIZ_FILE = "quiz/منقول_من_الأسئلة-edu.json";
const QUIZ_SECTIONS = ["العقيدة", "القرآن", "التفسير", "علوم القرآن", "السيرة", "الأنبياء", "الصحابة", "الحديث", "الآداب", "الأخلاق", "الأذكار", "التاريخ"];
const QUIZ_COUNT = 24;

export function load(dir) {
  const j = (f) => JSON.parse(readFileSync(join(dir, f), "utf8"));
  const surahs = j("quran/surah-stories.json").filter((s) => s.source && s.namingReason);
  const people = j("quran/people.json").filter((p) => p.definition && p.occurrences?.length);
  const prophets = j("sirah/prophets-knowledge.json").filter((p) => p.review_status === "verified" && p.sources?.length);
  // سؤال موثق: معتمد تحريريًا ومرجعه برقم. تُترك أبواب الفقه، ويُوزَّع بالتناوب على الأبواب.
  const pool = j(QUIZ_FILE)
    .filter((q) => q.status === "approved" && q.documentation_status === "sourced" && q.editorial_review_status === "approved")
    .filter((q) => /[0-9٠-٩]/.test(q.reference || "") && q.source_class !== "fiqh")
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const bySection = new Map();
  for (const q of pool) (bySection.get(q.section) || bySection.set(q.section, []).get(q.section)).push(q);
  const order = [...bySection.keys()].sort((a, b) => ((QUIZ_SECTIONS.indexOf(a) + 1 || 99) - (QUIZ_SECTIONS.indexOf(b) + 1 || 99)) || (a < b ? -1 : 1));
  const quiz = [];
  for (let i = 0; quiz.length < QUIZ_COUNT && i < pool.length; i++)
    for (const s of order) if (quiz.length < QUIZ_COUNT && bySection.get(s)[i]) quiz.push(bySection.get(s)[i]);
  quiz.sort((a, b) => order.indexOf(a.section) - order.indexOf(b.section));
  return { surahs, people, prophets, quiz };
}

export const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const fit = (max, ...options) => options.find((o) => [...o].length <= max) ?? options.at(-1);
const titled = (t) => fit(60, `${t} | سُنّة`, t);

const template = () => {
  const t = readFileSync(join(ROOT, "hadith/index.html"), "utf8");
  return { symbol: t.match(/<svg width="0"[\s\S]*?<\/symbol><\/svg>/)[0], footer: t.match(/<footer>[\s\S]*?<\/footer>/)[0] };
};
let T;

const SECTIONS = [["/quran/surah-stories/", "قصص السور"], ["/quran/people/", "شخصيات القرآن"], ["/prophets/", "قصص الأنبياء"], ["/quiz/", "اختبر معلوماتك"]];
const sectionNav = (current) =>
  `<nav class="w more" aria-labelledby="content-sections"><h2 id="content-sections">اقرأ في الموقع</h2><ul>${SECTIONS.map(([h, n]) => `<li><a href="${h}"${h === current ? ' aria-current="page"' : ""}>${n}</a></li>`).join("")}</ul></nav>`;

const pager = (prev, next) =>
  prev || next
    ? `<nav class="pager" aria-label="التنقل">${prev ? `<a rel="prev" href="${prev[0]}"><small>السابق</small>${esc(prev[1])}</a>` : "<span></span>"}${next ? `<a rel="next" href="${next[0]}"><small>التالي</small>${esc(next[1])}</a>` : ""}</nav>`
    : "";

function page({ path, title, desc, h1, lead, crumbs, body, section, deep, wide }) {
  const url = BASE + path;
  const trail = [["/", "سُنّة"], ...crumbs, [path, h1]];
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Article", headline: h1, description: desc, inLanguage: "ar", mainEntityOfPage: url, image: `${BASE}/assets/og.png`, publisher: { "@type": "Organization", name: "سُنّة", url: `${BASE}/` } },
      { "@type": "BreadcrumbList", itemListElement: trail.map(([h, n], i) => ({ "@type": "ListItem", position: i + 1, name: n, item: BASE + h })) },
    ],
  };
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta name="apple-itunes-app" content="app-id=6791255718, app-argument=majlisilm://${deep}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="سُنّة">
<meta property="og:locale" content="ar_KW">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${BASE}/assets/og.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#1F5C46">
<link rel="icon" href="/assets/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<link rel="preload" href="/assets/cairo-Regular.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/site.css?v=14">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>
</head>
<body class="sub">
${T.symbol}
<a class="skip" href="#main">تخطَّ إلى المحتوى</a>
<header class="top"><div class="w"><a class="brand" href="/"><svg viewBox="0 0 1024 1024" aria-hidden="true"><use href="#star"/></svg>سُنّة</a></div></header>
<main id="main">
<div class="phead read-head"><div class="w"><div>
<nav class="crumbs" aria-label="مسار الصفحة">${[["/", "الرئيسية"], ...crumbs].map(([h, n]) => `<a href="${h}">${esc(n)}</a> <span aria-hidden="true">/</span> `).join("")}<span>${esc(h1)}</span></nav>
<h1>${esc(h1)}</h1>
<p>${esc(lead)}</p>
</div></div></div>
<article class="w read${wide ? " wide" : ""}">
${body}
<aside class="cta"><p>تطبيق سُنّة للآيفون والآيباد، مجاني.</p><a class="btn" href="${APP}">نزّل من App Store</a></aside>
</article>
${sectionNav(section)}
</main>
${T.footer}
</body>
</html>
`;
}

const list = (items, tag = "ul") => `<${tag}>${items.map((x) => `<li>${esc(x)}</li>`).join("")}</${tag}>`;
const block = (title, html) => (html ? `<section><h2>${esc(title)}</h2>${html}</section>\n` : "");
const paras = (text) =>
  text.split("\n").map((l) => l.trim()).filter(Boolean)
    .map((l) => (/^[٠-٩]+\. /.test(l) && l.length < 100 ? `<h3>${esc(l)}</h3>` : `<p>${esc(l)}</p>`)).join("\n");
const links = (items, cls = "links") => `<ul class="${cls}">${items.map(([h, n, small]) => `<li><a href="${h}">${esc(n)}${small ? `<small>${esc(small)}</small>` : ""}</a></li>`).join("")}</ul>`;

export function render({ surahs, people, prophets, quiz }) {
  T = template();
  const out = new Map();
  const add = (p) => out.set(p.path, page(p));
  const surahBy = new Map(surahs.map((s) => [s.number, s]));
  const sName = (n) => surahBy.get(n)?.name ?? String(n);
  const sPath = (s) => `/quran/surah-stories/${s.number}/`;
  const prophetSlugs = new Set(prophets.map((p) => p.meta.slug));

  const sCrumb = ["/quran/surah-stories/", "قصص السور"];
  surahs.forEach((s, i) => {
    const lessons = lessonsOf(s);
    const here = people.filter((p) => p.occurrences.some((o) => o.surah === s.number));
    const prev = surahs[i - 1], next = surahs[i + 1];
    const facts = `سورة ${s.name}: ${s.revelationPlace}، وعدد آياتها ${s.ayahCount}.`;
    add({
      path: sPath(s), section: sCrumb[0], deep: `quran/surah-stories/${s.number}`, crumbs: [sCrumb],
      title: titled(`سورة ${s.name}: سبب التسمية وموضوعاتها`),
      desc: fit(155, `${facts} سبب تسميتها، ومن موضوعاتها: ${s.mainThemes.join("، ")}.`, `${facts} سبب تسميتها وموضوعاتها ومصدرها.`),
      h1: `سورة ${s.name}`, lead: `${s.revelationPlace} · عدد آياتها ${s.ayahCount} · ترتيبها ${s.number}`,
      body:
        block("سبب التسمية", `<p>${esc(s.namingReason)}</p>`) +
        block("موضوعاتها", s.mainThemes.length ? list(s.mainThemes) : "") +
        block("قصص وردت فيها", s.mainStories.length ? list(s.mainStories) : "") +
        block("دروس منها", lessons.length ? list(lessons) : "") +
        block("فضلها", s.virtues ? `<p>${esc(s.virtues)}</p>` : "") +
        `<p class="src">المصدر: ${esc(s.source)}</p>\n` +
        block("شخصيات ذُكرت فيها", here.length ? links(here.map((p) => [`/quran/people/${p.slug}/`, p.nameAr])) : "") +
        pager(prev && [sPath(prev), `سورة ${prev.name}`], next && [sPath(next), `سورة ${next.name}`]),
    });
  });
  add({
    path: sCrumb[0], section: sCrumb[0], deep: "quran/surah-stories", crumbs: [], wide: true,
    title: titled("قصص سور القرآن: سبب التسمية والموضوعات"),
    desc: `سور القرآن الكريم (${surahs.length} سورة): سبب تسمية كل سورة وموضوعاتها وقصصها، مع ذكر المصدر.`,
    h1: "قصص السور", lead: "سبب التسمية والموضوعات والقصص لكل سورة، مع ذكر المصدر.",
    body: links(surahs.map((s) => [sPath(s), `${s.number}. ${s.name}`, s.revelationPlace]), "links grid"),
  });

  const pCrumb = ["/quran/people/", "شخصيات القرآن"];
  const pPath = (p) => `/quran/people/${p.slug}/`;
  people.forEach((p, i) => {
    const prev = people[i - 1], next = people[i + 1];
    const bySurah = new Map();
    for (const o of p.occurrences) (bySurah.get(o.surah) || bySurah.set(o.surah, []).get(o.surah)).push(o.ayah);
    const occ = [...bySurah].sort((a, b) => a[0] - b[0])
      .map(([n, a]) => [`/quran/surah-stories/${n}/`, `سورة ${sName(n)}`, `${a.length > 1 ? "الآيات" : "الآية"} ${[...new Set(a)].sort((x, y) => x - y).join("، ")}`]);
    add({
      path: pPath(p), section: pCrumb[0], deep: `quran/people/${p.slug}`, crumbs: [pCrumb],
      title: fit(60, `${p.nameAr} في القرآن: التعريف ومواضع الذكر | سُنّة`, `${p.nameAr} في القرآن الكريم | سُنّة`, p.nameAr),
      desc: fit(155, `${p.nameAr} في القرآن الكريم: التعريف والدروس ومواضع الذكر في السور: ${[...bySurah.keys()].sort((a, b) => a - b).map(sName).join("، ")}.`, `${p.nameAr} في القرآن الكريم: التعريف والدروس ومواضع الذكر بالسورة والآية.`),
      h1: p.nameAr, lead: "من شخصيات القرآن الكريم",
      body:
        block("التعريف", `<p>${esc(p.definition)}</p>`) +
        block("الدروس", p.lessons.length ? list(p.lessons) : "") +
        block("مواضع الذكر في القرآن الكريم", links(occ, "links grid")) +
        (prophetSlugs.has(p.prophetSlug) ? `<p><a href="/prophets/${p.prophetSlug}/">${esc(`قصة ${p.nameAr} في قصص الأنبياء`)}</a></p>\n` : "") +
        pager(prev && [pPath(prev), prev.nameAr], next && [pPath(next), next.nameAr]),
    });
  });
  const groups = [["الأنبياء", (p) => p.category === "prophet"], ["الصالحون", (p) => p.category === "righteous"], ["الطغاة", (p) => p.category === "tyrant"], ["شخصيات أخرى", (p) => !["prophet", "righteous", "tyrant"].includes(p.category)]];
  add({
    path: pCrumb[0], section: pCrumb[0], deep: "quran/people", crumbs: [], wide: true,
    title: titled("شخصيات القرآن الكريم ومواضع ذكرها"),
    desc: `${people.length} من شخصيات القرآن الكريم: التعريف بكل شخصية ودروسها ومواضع ذكرها بالسورة والآية.`,
    h1: "شخصيات القرآن", lead: "التعريف والدروس ومواضع الذكر بالسورة والآية.",
    body: groups.map(([n, f]) => block(n, links(people.filter(f).map((p) => [pPath(p), p.nameAr]), "links grid"))).join(""),
  });

  const rCrumb = ["/prophets/", "قصص الأنبياء"];
  const rPath = (p) => `/prophets/${p.meta.slug}/`;
  const order = ["adam", "idris", "nuh", "hud", "salih", "ibrahim", "lut", "ismail", "is-haq", "yaqub", "yusuf", "ayyub", "dhul-kifl", "shuayb", "musa", "harun", "ilyas", "al-yasa", "dawud", "sulayman", "yunus", "zakariyya", "yahya", "isa", "muhammad"];
  const rank = (p) => (order.indexOf(p.meta.slug) + 1 || 99);
  const chrono = [...prophets].sort((a, b) => rank(a) - rank(b));
  const LABEL = { intro: "مقدمة", identity: "التعريف", story: "القصة", sunnah: "من السنة" };
  chrono.forEach((p, i) => {
    const prev = chrono[i - 1], next = chrono[i + 1];
    const has = new Set(p.sections.map((s) => s.key));
    const parts = ["intro", "identity", "story", "sunnah"]
      .filter((k) => !(k === "identity" && has.has("intro")))
      .flatMap((k) => p.sections.filter((s) => s.key === k && s.sources?.length))
      .map((s) => block(LABEL[s.key], paras(s.body) +
        `<details class="src"><summary>مصادر هذا القسم</summary>${list(s.sources.map((x) => [x.author, x.book, x.locator].filter(Boolean).join("، ")))}</details>`));
    const ayat = p.evidences.filter((e) => e.type === "ayah" && e.text)
      .map((e) => `<li><p class="ayah">﴿${esc(e.text)}﴾</p><small>سورة ${esc(sName(e.surah))}: ${e.from}${e.to > e.from ? `–${e.to}` : ""}</small></li>`).join("");
    const person = people.find((x) => x.prophetSlug === p.meta.slug);
    add({
      path: rPath(p), section: rCrumb[0], deep: `prophets/${p.meta.slug}`, crumbs: [rCrumb],
      title: titled(`قصة ${p.title}`),
      desc: fit(155, `قصة ${p.title}: التعريف وأحداث القصة وآيات ذكره في القرآن الكريم، مع مصدر كل قسم.`, `قصة ${p.title} مع مصادرها.`),
      h1: `قصة ${p.title}`, lead: "مع آيات القرآن الكريم ومصدر كل قسم.",
      body: parts.join("") +
        (ayat ? `<details class="verses"><summary>آيات الشاهد (${p.evidences.length})</summary><ul>${ayat}</ul></details>\n` : "") +
        block("المصادر", list(p.sources.map((x) => [x.author, x.book, x.locator].filter(Boolean).join("، ")))) +
        (person ? `<p><a href="${pPath(person)}">${esc(person.nameAr)}: مواضع الذكر في القرآن الكريم</a></p>\n` : "") +
        pager(prev && [rPath(prev), prev.title], next && [rPath(next), next.title]),
    });
  });
  add({
    path: rCrumb[0], section: rCrumb[0], deep: "prophets", crumbs: [], wide: true,
    title: titled("قصص الأنبياء في القرآن الكريم"),
    desc: `قصص ${chrono.length} من الأنبياء عليهم السلام: التعريف وأحداث القصة وآيات القرآن، مع ذكر المصادر.`,
    h1: "قصص الأنبياء", lead: "من آدم إلى محمد ﷺ، مع ذكر المصادر.",
    body: links(chrono.map((p) => [rPath(p), p.title]), "links grid"),
  });

  add({
    path: "/quiz/", section: "/quiz/", deep: "quiz", crumbs: [],
    title: titled("أسئلة دينية وأجوبتها مع المراجع"),
    desc: `${quiz.length} سؤالًا في ${[...new Set(quiz.map((q) => q.section))].slice(0, 4).join(" و")} وغيرها، مع الجواب ومرجعه.`,
    h1: "اختبر معلوماتك", lead: "فكّر في الجواب ثم اضغط لإظهاره. لكل سؤال مرجعه.",
    body: quiz.map((q, i) =>
      `<section class="qa"><h2>${i + 1}. ${esc(q.question)}</h2><p class="src">${esc(q.section)}</p><details><summary>أظهر الجواب</summary><p>${esc(q.answer)}</p>` +
      (q.explanation && q.explanation !== q.answer ? `<p>${esc(q.explanation)}</p>` : "") +
      `<p class="src">المرجع: ${esc(q.reference)}</p></details></section>`).join("\n"),
  });
  return out;
}

const between = (text, block, anchor) => {
  const re = /<!--content:start-->[\s\S]*?<!--content:end-->\n/;
  const wrapped = `<!--content:start-->\n${block}\n<!--content:end-->\n`;
  if (re.test(text)) return text.replace(re, () => wrapped);
  if (!text.includes(anchor)) throw new Error(`لا يوجد موضع الإدراج: ${anchor}`);
  return text.replace(anchor, () => wrapped + anchor);
};
const patch = (file, block, anchor) => {
  const f = join(ROOT, file);
  writeFileSync(f, between(readFileSync(f, "utf8"), block, anchor));
};

export function build(dataDir) {
  const data = load(dataDir);
  const pages = render(data);
  for (const [path, html] of pages) {
    mkdirSync(join(ROOT, path), { recursive: true });
    writeFileSync(join(ROOT, path, "index.html"), html);
  }
  patch("sitemap.xml", [...pages.keys()].map((p) => `  <url><loc>${BASE}${p}</loc></url>`).join("\n"), "</urlset>");
  for (const f of ["index.html", ..."adhkar download hadith lessons mushaf prayer-times".split(" ").map((d) => `${d}/index.html`)])
    patch(f, sectionNav(), "</main>");
  const llms = join(ROOT, "llms.txt");
  const block = `\n<!--content:start-->\n## محتوى للقراءة\n\n${SECTIONS.map(([h, n]) => `- [${n}](${BASE}${h})`).join("\n")}\n<!--content:end-->\n`;
  writeFileSync(llms, readFileSync(llms, "utf8").replace(/\n<!--content:start-->[\s\S]*<!--content:end-->\n/, "").trimEnd() + "\n" + block);
  return { data, pages };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!process.argv[2]) { console.error("الاستعمال: node scripts/build-content.mjs <مجلد Data>"); process.exit(2); }
  const { data, pages } = build(process.argv[2]);
  console.log({ pages: pages.size, surahs: data.surahs.length, people: data.people.length, prophets: data.prophets.length, quiz: data.quiz.length,
    omittedLessons: data.surahs.reduce((n, s) => n + s.lessons.length - lessonsOf(s).length, 0),
    surahsWithoutLessons: data.surahs.filter((s) => !lessonsOf(s).length).length });
}
