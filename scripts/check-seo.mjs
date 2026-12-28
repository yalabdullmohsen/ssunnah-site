#!/usr/bin/env node
// فحص كل صفحات الموقع (المولّدة واليدوية) بلا بيانات التطبيق: العنوان والوصف وcanonical وog وJSON-LD وH1 والصور والروابط وخريطة الموقع ورابط المتجر، ونسب الأحكام في كل ملف منشور (scripts/grades.mjs).
// الاستعمال: node scripts/check-seo.mjs
import { readFileSync, existsSync, statSync, readdirSync } from "node:fs";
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
  // خارج الفهرسة: التحويلات وصفحتا 404 والانقطاع وأدوات التضمين.
  if (/http-equiv="refresh"/.test(html) || /name="robots" content="[^"]*noindex/.test(html) || path === "/404.html" || path === "/offline.html") continue;
  indexable.add(BASE + path);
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

// نسب الأحكام في كل ملف منشور، لا الصفحات وحدها.
for (const f of readdirSync(ROOT, { recursive: true })) {
  if (!/\.(html|json|txt|xml|js|webmanifest|ics)$/.test(f) || /^(\.|node_modules|scripts)/.test(f)) continue;
  for (const s of unsourced(read(join(ROOT, f)))) errors.push(`/${f}: حكم حديثي بلا مرجع محدد أو بلا قائل: ${s.trim().slice(0, 160)}`);
}

console.log(errors.join("\n"));
console.log(JSON.stringify({ pages: pages.length, indexable: indexable.size, sitemap: map.length, links, errors: errors.length }));
process.exit(errors.length ? 1 : 0);
