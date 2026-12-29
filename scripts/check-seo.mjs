#!/usr/bin/env node
// فحص كل صفحات الموقع (المولّدة واليدوية) بلا بيانات التطبيق: العنوان والوصف وcanonical وog وJSON-LD وH1 والصور والروابط وخريطة الموقع ورابط المتجر، ونسب الأحكام في كل ملف منشور (scripts/grades.mjs).
// ومعها: لا شرطات في النص الظاهر، ولا صفحة أو قسم فارغ. وبـ--base=<مرجع git> لا يختفي عنوان كان في خريطة ذلك المرجع بلا صفحة أو تحويل.
// الاستعمال: node scripts/check-seo.mjs [--base=origin/main]
import { readFileSync, existsSync, statSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { unsourced } from "./grades.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const BASE = "https://ssunnah.com";
const pages = readdirSync(ROOT, { recursive: true }).filter((f) => f.endsWith(".html") && !/^(\.|node_modules)/.test(f)).sort();
const map = [...readFileSync(join(ROOT, "sitemap.xml"), "utf8").matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
const errors = [], titles = new Map(), descs = new Map(), indexable = new Set(), cache = new Map();
const read = (f) => cache.get(f) ?? cache.set(f, readFileSync(f, "utf8")).get(f);
const meta = (html, attr, name) => html.match(new RegExp(`<meta ${attr}="${name}" content="([^"]*)"`))?.[1];
const MIN_TEXT = 400; // أقصر صفحة مفهرسة اليوم أطول من هذا الحد بفارق واسع، فما دونه صفحة لم تُملأ.
let links = 0;

for (const f of pages) {
  const path = `/${f.replace(/(^|\/)index\.html$/, "$1")}`;
  const html = read(join(ROOT, f));
  const bare = html.replace(/<script[\s\S]*?<\/script>|<!--[\s\S]*?-->/g, "");
  const err = (m) => errors.push(`${path}: ${m}`);
  for (const [, j] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g))
    try { JSON.parse(j); } catch { err("JSON-LD فاسد"); }
  for (const [tag] of bare.matchAll(/<img\b[^>]*>/g)) if (!/\salt="/.test(tag)) err(`صورة بلا alt ${tag.slice(0, 80)}`);
  for (const [, h] of bare.matchAll(/<(?:a|link|img|script|source|video|iframe)\b[^>]*?\s(?:href|src|poster)="([^"]*)"/g)) {
    if (!h || /^[a-z][a-z0-9+.-]*:/i.test(h) && !h.startsWith(BASE)) continue;
    const u = new URL(h.replace(/&amp;/g, "&"), BASE + path);
    let t = join(ROOT, decodeURIComponent(u.pathname));
    links++;
    if (existsSync(t) && statSync(t).isDirectory()) t = join(t, "index.html");
    if (!existsSync(t)) { err(`رابط مكسور ${h}`); continue; }
    // مراسي صفحات الأدوات قد تكون بيانات يقرؤها السكربت (#g=...) فلا تُفحص.
    const id = decodeURIComponent(u.hash.slice(1));
    if (id && !id.includes("=") && t.endsWith(".html") && !read(t).includes(`id="${id}"`)) err(`مرساة مفقودة ${h}`);
  }
  const bar = html.match(/<div [^>]*\bid="bar"[^>]*>/)?.[0];
  if (bar && !/role="region" aria-label="[^"]+"/.test(bar)) err("الشريط المثبت خارج معالم الصفحة (role وaria-label)");
  if (path === "/press/" || path === "/press/en/") {
    const expectedBarLabel = path === "/press/en/" ? "Download the app" : "تنزيل التطبيق";
    if (!bar?.includes(`aria-label="${expectedBarLabel}"`)) err("لغة عنوان شريط التنزيل");
  }
  // خارج الفهرسة: التحويلات وصفحتا 404 والانقطاع وأدوات التضمين.
  if (/http-equiv="refresh"/.test(html) || /name="robots" content="[^"]*noindex/.test(html) || path === "/404.html" || path === "/offline.html") continue;
  indexable.add(BASE + path);
  if (!html.includes('<meta name="robots" content="max-image-preview:large">')) err("بلا إذن الصورة الكبيرة في نتائج البحث وDiscover");
  const body = bare.slice(bare.indexOf("<body")).replace(/<(style|svg)[\s\S]*?<\/\1>/g, "");
  const text = body.replace(/<[^>]+>/g, "\n").replace(/&nbsp;/g, " ");
  if ([...text.replace(/\s+/g, " ")].length < MIN_TEXT) err("صفحة شبه فارغة");
  for (const [m] of body.matchAll(/<section\b[^>]*>\s*(?:<h2\b[^>]*>[^<]*<\/h2>)?\s*<\/section>/g)) err(`قسم فارغ ${m.slice(0, 80)}`);
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  for (const id of new Set(ids.filter((x, i) => ids.indexOf(x) !== i))) err(`معرّف مكرر #${id}`);
  const seen = [...text.split("\n"), ...[...html.matchAll(/<title>(.*?)<\/title>|\b(?:content|alt|aria-label|placeholder)="([^"]*)"/g)].map((m) => m[1] ?? m[2])];
  for (const l of seen) if (/[\u0600-\u06FF]/.test(l) && /[—–]|\s-|-\s/.test(l)) err(`شرطة في نص ظاهر: ${l.trim().slice(0, 80)}`);
  const title = html.match(/<title>(.*?)<\/title>/)?.[1];
  const desc = meta(html, "name", "description");
  for (const [v, m, what] of [[title, titles, "title"], [desc, descs, "description"]]) {
    if (!v) err(`بلا ${what}`);
    else if (m.has(v)) err(`${what} مكرر مع ${m.get(v)}`);
    else m.set(v, path);
  }
  const canonical = html.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
  if (canonical !== BASE + path) err(`canonical ${canonical ?? "مفقود"}`);
  // المركز الإعلامي هو الزوج المترجم الوحيد؛ تبقى القاعدة القديمة لكل الصفحات الأخرى.
  const press = path === "/press/" || path === "/press/en/";
  const alts = [...html.matchAll(/<link rel="alternate" hreflang="([^"]*)" href="([^"]*)"/g)];
  if (press) {
    const expected = { ar: BASE + "/press/", en: BASE + "/press/en/", "x-default": BASE + "/press/" };
    if (alts.length !== 3 || new Set(alts.map(a => a[1])).size !== 3 || alts.some(a => expected[a[1]] !== a[2])) err("press hreflang pair");
  } else {
    for (const [, u] of html.matchAll(/hreflang="[^"]*" href="([^"]*)"/g)) if (u !== BASE + path) err(`hreflang ${u}`);
  }
  const locale = path === "/press/en/" ? '<html lang="en" dir="ltr"' : '<html lang="ar" dir="rtl"';
  if (!html.includes(locale)) err("lang/dir");
  const h1 = bare.match(/<h1[\s>]/g)?.length ?? 0;
  if (h1 !== 1) err(`عدد H1 = ${h1}`);
  for (const p of ["og:title", "og:description", "og:image", "og:url"]) if (!meta(html, "property", p)) err(`بلا ${p}`);
  const ogUrl = meta(html, "property", "og:url"), ogImage = meta(html, "property", "og:image");
  if (ogUrl && ogUrl !== BASE + path) err(`og:url ${ogUrl}`);
  if (ogImage && !(ogImage.startsWith(BASE) && existsSync(join(ROOT, new URL(ogImage).pathname)))) err(`og:image ${ogImage}`);
  if (!html.includes("apps.apple.com/app/id6791255718")) err("بلا رابط المتجر");
}
for (const u of map) if (!indexable.has(u)) errors.push(`في الخريطة وليست صفحة مفهرسة: ${u}`);
for (const u of indexable) if (!map.includes(u)) errors.push(`خارج الخريطة: ${u}`);

const base = process.argv.find((a) => a.startsWith("--base="))?.slice(7);
if (base) for (const [, u] of execFileSync("git", ["show", `${base}:sitemap.xml`], { cwd: ROOT, encoding: "utf8" }).matchAll(/<loc>https:\/\/ssunnah\.com(.*?)<\/loc>/g))
  if (!existsSync(join(ROOT, u, "index.html"))) errors.push(`عنوان منشور اختفى بلا تحويل (أضفه إلى scripts/build-moved.mjs): ${u}`);

// نسب الأحكام في كل ملف منشور، لا الصفحات وحدها.
for (const f of readdirSync(ROOT, { recursive: true })) {
  if (!/\.(html|json|txt|xml|js|webmanifest|ics)$/.test(f) || /^(\.|node_modules|scripts)/.test(f)) continue;
  for (const s of unsourced(read(join(ROOT, f)))) errors.push(`/${f}: حكم حديثي بلا مرجع محدد أو بلا قائل: ${s.trim().slice(0, 160)}`);
}

console.log(errors.join("\n"));
console.log(JSON.stringify({ pages: pages.length, indexable: indexable.size, sitemap: map.length, links, errors: errors.length }));
process.exit(errors.length ? 1 : 0);
