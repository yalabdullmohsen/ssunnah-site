#!/usr/bin/env node
// فحص الصفحات المولّدة. الاستعمال: node scripts/check-content.mjs <مجلد app/ios/Data>
import { readFileSync, existsSync, statSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { loadQuran, badQuotes, badEvidences, verseWords, badVowels } from "./verse-match.mjs";
import { VOWELS_OK } from "./tafsir-fixes.mjs";
import { MAQASID } from "./surah-maqasid.mjs";
import { fixed, ROOT, BASE, load, render, lessonsOf, redirects, quizDefect, esc, plain, FADL, FADL_HELD, fadlFinal } from "./build-content.mjs";

if (!process.argv[2]) { console.error("الاستعمال: node scripts/check-content.mjs <مجلد Data>"); process.exit(2); }
const data = load(process.argv[2]);
const expected = render(data);
const errors = [];
const file = (p) => join(ROOT, p, p.endsWith("/") ? "index.html" : "");
const titles = new Map(), descs = new Map(), sizes = [];
let links = 0;
const hand = ["/", "/adhkar/", "/download/", "/hadith/", "/lessons/", "/mushaf/", "/prayer-times/", "/prayer-times/widget/", "/ramadan/", "/wird/", "/khatma/group/", "/hifz-review/", "/game/", "/lessons/add/", "/android/", "/press/", "/hijri/", "/embed/", "/partners/", "/students/", "/sources/", "/prayer-method/", "/corrections/", "/free/", "/features/", "/features/zakat/", "/features/mawarith/", "/features/tafsir/", "/features/siri/", "/releases/", "/quran/"];
for (const path of [...expected.keys(), ...hand]) {
  if (!existsSync(file(path))) { errors.push(`مفقودة ${path}`); continue; }
  const html = readFileSync(file(path), "utf8");
  for (const [, h] of html.matchAll(/(?:href|src)="([^"#?]*)[^"]*"/g)) {
    if (!h || /^[a-z]+:/.test(h)) continue;
    const target = new URL(h, BASE + path).pathname;
    links++;
    const f = join(ROOT, target);
    if (!existsSync(f) || (statSync(f).isDirectory() && !existsSync(join(f, "index.html")))) errors.push(`رابط مكسور ${h} في ${path}`);
  }
  for (const [, j] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(j); } catch { errors.push(`JSON-LD فاسد ${path}`); }
  }
  if (!expected.has(path)) continue;
  if (html !== expected.get(path)) errors.push(`لا تطابق المولّد ${path}`);
  if (!html.includes(`<link rel="canonical" href="${BASE}${path}">`)) errors.push(`canonical ${path}`);
  for (const [map, re, max] of [[titles, /<title>(.*?)<\/title>/, 60], [descs, /name="description" content="(.*?)"/, 155]]) {
    const v = html.match(re)[1].replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
    if ([...v].length > max) errors.push(`أطول من ${max}: ${path}`);
    if (map.has(v)) errors.push(`مكرر ${path} و${map.get(v)}: ${v}`);
    map.set(v, path);
  }
  sizes.push([Buffer.byteLength(html), path]);
}

// مطابقة النص المنشور للبيانات حرفيًا، حقلًا حقلًا.
let strings = 0;
const has = (path, values) => {
  const html = readFileSync(file(path), "utf8");
  for (const v of values.filter(Boolean)) { strings++; if (!html.includes(esc(plain(v)))) errors.push(`نص غير مطابق ${path}: ${v.slice(0, 60)}`); }
};
for (const s of data.surahs) has(`/quran/surah-stories/${s.number}/`, [s.namingReason, s.virtues, s.source, ...(MAQASID[s.number] ? [] : s.mainThemes), ...s.mainStories, ...lessonsOf(s)]);
for (const p of data.prophets) {
  const sec = p.sections.filter((s) => s.sources?.length && !(s.key === "identity" && p.sections.some((x) => x.key === "intro")));
  has(`/prophets/${p.meta.slug}/`, [...sec.flatMap((s) => s.body.split("\n").map((l) => l.trim())), ...p.evidences.map((e) => e.text), ...[...p.sources, ...sec.flatMap((s) => s.sources)].flatMap((x) => [x.author, x.book, x.locator])]);
}
// حركات الآيات داخل التفسير كما في المصحف، ويُقدَّم موضعها في آيات القسم.
const bare = (t) => t.replace(/[^\u0621-\u064A ]/g, "").trim();
const vw = verseWords(loadQuran(process.argv[2]));
for (const p of data.prophets) for (const s of p.sections) {
  const refs = new Set((s.sources ?? []).flatMap((x) => { const m = x.locator?.match(/سورة رقم (\d+)، الآيات (\d+)(?: إلى (\d+))?/); return m ? Array.from({ length: +(m[3] ?? m[2]) - m[2] + 1 }, (_, i) => `${m[1]}:${+m[2] + i}`) : []; }));
  for (const b of badVowels(s.body, vw, refs)) if (!(VOWELS_OK[p.meta.slug] ?? []).some((x) => bare(x) === bare(b.part)))
    errors.push(`حركات تخالف المصحف /prophets/${p.meta.slug}/: ${b.diff.map(([a, q, r]) => `${a} والصواب ${q} (${r})`).join("، ")}`);
}
for (const q of data.quiz) has("/quiz/", [q.question, q.answer, q.explanation, q.reference]);

// فضل الأذكار: كل حقل كما في البيانات، ونص الحديث كما في ملف الصحيح برقمه، والفضل من لفظ ذلك الحديث.
const letters = (t) => t.replace(/[^\u0621-\u064A]/g, "").replace(/\u0640/g, "");
const raw = (f) => JSON.parse(readFileSync(join(process.argv[2], f), "utf8"));
const fadlRaw = raw("adhkar/adhkar-fadl.json");
const fadlHtml = readFileSync(file(FADL), "utf8");
for (const x of fadlRaw.items) {
  if (FADL_HELD.has(`${x.repoFile.split("/").at(-1)}:${x.repoN}`)) { if (fadlHtml.includes(`id="${x.id}"`)) errors.push(`عنصر محجوب منشور ${x.id}`); continue; }
  const h = raw(`hadith/${x.repoFile.split("/").at(-1)}`).hadiths.find((h) => h.n === x.repoN);
  const t = h?.t;
  if (!t) { errors.push(`حديث مفقود ${x.id}`); continue; }
  if (!letters(t).includes(letters(x.fadl))) errors.push(`الفضل ليس من لفظ الحديث ${x.id}`);
  if (x.grade !== "صحيح" || !/^صحيح (البخاري|مسلم) \(\d+\)$/.test(x.source) || !x.source.endsWith(`(${Math.trunc(h.a ?? h.n)})`)) errors.push(`عزو أو درجة ${x.id}`);
  const part = fadlHtml.match(new RegExp(`<section class="qa" id="${x.id}">[\\s\\S]*?</section>`))?.[0] ?? "";
  for (const v of [`<h2>${esc(x.dhikr)}</h2>`, `<p>${esc(fadlRaw.prefix)}«${esc(fadlFinal({ ...x, fadl: fixed(x.source, x.fadl) }).fadl)}»</p>`, `${esc(x.source)} · الدرجة: ${esc(x.grade)}`]) { strings++; if (!part.includes(v)) errors.push(`نص غير مطابق ${FADL} ${x.id}`); }
}

// روابط الأسئلة من صفحات السور تصل إلى سؤال موجود.
const quizPage = readFileSync(file("/quiz/"), "utf8");
for (const [path, html] of expected) for (const [, id] of html.matchAll(/href="\/quiz\/#([^"]+)"/g)) if (!quizPage.includes(`id="${id}"`)) errors.push(`مرساة سؤال مفقودة ${id} في ${path}`);

// البيانات المنظمة للمقاطع وصور الخريطة تشير إلى ملفات موجودة.
const local = (u) => existsSync(join(ROOT, new URL(u).pathname));
for (const [, j] of readFileSync(file("/"), "utf8").matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g))
  for (const v of (JSON.parse(j)["@graph"] ?? []).filter((n) => n["@type"] === "VideoObject"))
    for (const u of [v.contentUrl, v.thumbnailUrl]) if (!u || !local(u)) errors.push(`ملف مقطع مفقود ${u}`);
for (const [, u] of readFileSync(join(ROOT, "sitemap.xml"), "utf8").matchAll(/<image:loc>(.*?)<\/image:loc>/g)) if (!local(u)) errors.push(`صورة في الخريطة مفقودة ${u}`);

// التحويلات: مطابقة للمولّد، ووجهتها موجودة، وخارج الخريطة. ولا صفحة محجوبة أو قديمة باقية، ولا رابط للشخصيات.
const moved = redirects(data);
for (const [path, html] of moved) {
  if (!existsSync(file(path)) || readFileSync(file(path), "utf8") !== html) errors.push(`تحويل لا يطابق المولّد ${path}`);
  const to = html.match(/url=([^"]+)"/)[1];
  if (!expected.has(to)) errors.push(`تحويل إلى صفحة غير منشورة ${path} ${to}`);
}
for (const root of ["prophets", "quran/people"])
  for (const d of readdirSync(join(ROOT, root), { withFileTypes: true, recursive: true })) {
    if (d.name !== "index.html") continue;
    const path = `/${join(d.parentPath, "/").slice(join(ROOT, "/").length)}`;
    if (!expected.has(path) && !moved.has(path)) errors.push(`صفحة زائدة ${path}`);
  }
for (const p of [...expected.keys(), ...hand])
  if (existsSync(file(p)) && /href="\/quran\/people\//.test(readFileSync(file(p), "utf8"))) errors.push(`رابط لصفحات الشخصيات في ${p}`);

// الآيات: كل ما نُشر بين { } أو ﴿ ﴾ من المصحف، وحقول الآيات برقم سورتها وآيتها.
const quran = loadQuran(process.argv[2]);
let quotes = 0;
for (const p of data.prophets) {
  for (const s of p.sections) { quotes += [...s.body.matchAll(/\{[^{}]*\}|﴿[^﴿﴾]*﴾/g)].length; for (const f of badQuotes(s.body, quran)) errors.push(`آية لا تطابق ${p.meta.slug}: ${f.slice(0, 60)}`); }
  for (const r of badEvidences(p.evidences, quran)) errors.push(`حقل آية لا يطابق ${p.meta.slug} ${r}`);
}
for (const q of data.quiz) { const why = quizDefect(q, data.surahs.map((s) => s.name), quran); if (why) errors.push(`سؤال معيب ${q.id}: ${why}`); }

// الخريطة تضم كل صفحة مولّدة، ولا تضم تحويلًا ولا محجوبًا.
const map = readFileSync(join(ROOT, "sitemap.xml"), "utf8");
for (const p of expected.keys()) if (!map.includes(`<loc>${BASE}${p}</loc>`)) errors.push(`ليست في الخريطة ${p}`);
for (const p of [...moved.keys(), ...data.held.map((h) => `/prophets/${h.slug}/`)]) if (map.includes(`<loc>${BASE}${p}</loc>`)) errors.push(`لا يصح في الخريطة ${p}`);

// تباين ألوان صفحات القراءة (WCAG) فاتحًا وداكنًا.
const css = readFileSync(join(ROOT, "assets/site.css"), "utf8");
const vars = (block) => Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9A-Fa-f]{6})/g)].map((m) => [m[1], m[2]]));
const light = vars(css.match(/:root\s*\{[^}]*\}/)[0]);
const dark = { ...light, ...vars(css.match(/prefers-color-scheme:\s*dark\)\s*\{\s*:root\s*\{[^}]*\}/)[0]) };
const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const contrast = [];
for (const [theme, v] of [["فاتح", light], ["داكن", dark]])
  for (const [fg, bg] of [["ink", "bg"], ["ink", "surface"], ["soft", "bg"], ["soft", "surface"], ["green", "bg"], ["green", "surface"], ["onbtn", "btn"], ["#F7F4EC", "hero"], ["#E3E8DE", "hero"]]) {
    const r = ratio(fg.startsWith("#") ? fg : v[fg], v[bg]);
    contrast.push(r);
    if (r < 4.5) errors.push(`تباين ${theme} ${fg}/${bg} = ${r.toFixed(2)}`);
  }

sizes.sort((a, b) => b[0] - a[0]);
console.log({ pages: expected.size, redirects: moved.size, heldProphets: data.held.map((h) => h.slug), verseQuotes: quotes, verseFields: data.prophets.reduce((n, p) => n + p.evidences.length, 0), links, titles: titles.size, descriptions: descs.size, verbatimStrings: strings, minContrast: +Math.min(...contrast).toFixed(2),
  maxKB: Math.round(sizes[0][0] / 1024), medianKB: +(sizes[sizes.length >> 1][0] / 1024).toFixed(1), largest: sizes.slice(0, 3).map(([b, p]) => `${p} ${Math.round(b / 1024)}KB`), errors: errors.length });
if (errors.length) { console.error(errors.slice(0, 20).join("\n")); process.exit(1); }
