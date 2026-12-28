#!/usr/bin/env node
// تحويل عناوين الموقع القديم التي لها صفحة مقابلة اليوم. ما لا مقابل له يبقى 404 ويقترح assets/moved.js أقرب قسم.
// الاستعمال: node scripts/build-moved.mjs [--check]
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const MOVED = [
  ["/about/", "/press/", "المركز الإعلامي"],
  ["/adhkar/after-salah/", "/adhkar/baad-salah/", "أذكار بعد الصلاة"],
  ["/adhkar/evening/", "/adhkar/sabah-masa/", "أذكار الصباح والمساء"],
  ["/adhkar/morning/", "/adhkar/sabah-masa/", "أذكار الصباح والمساء"],
  ["/adhkar/sleep/", "/adhkar/nawm/", "أذكار النوم"],
  ["/anbiya/", "/prophets/", "قصص الأنبياء"],
  ["/annual-courses/", "/lessons/", "دروس الكويت"],
  ["/arbaeen-nawawi/", "/hadith/", "صفحة الحديث"],
  ["/daily-wird/", "/wird/", "حاسبة الورد اليومي"],
  ["/data-licenses/", "/sources/", "مصادر المحتوى وتراخيصها"],
  ["/hadith/books/", "/hadith/", "صفحة الحديث"],
  ["/learning-plan/", "/students/", "أدوات طالب العلم"],
  ["/learning/quiz/", "/quiz/", "اختبر معلوماتك"],
  ["/methodology/", "/sources/", "مصادر المحتوى وتراخيصها"],
  ["/mushaf/page/", "/mushaf/", "المصحف"],
  ["/occasions-lessons/", "/lessons/", "دروس الكويت"],
  ["/quran-circles/", "/lessons/", "دروس الكويت وحلقات القرآن"],
  ["/quran-hub/", "/quran/", "فهرس القرآن الكريم"],
  ["/quran/memorization-plans/", "/hifz-review/", "جدول مراجعة القرآن"],
  ["/sections/", "/features/", "ميزات التطبيق"],
  ["/updates/", "/releases/", "سجل التحديثات"],
];

const file = (path) => join(ROOT, path, "index.html");
const page = (to, name) => `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>انتقلت الصفحة | سُنّة</title>
<link rel="canonical" href="https://ssunnah.com${to}">
<meta http-equiv="refresh" content="0; url=${to}">
<link rel="stylesheet" href="/assets/site.css?v=17">
</head>
<body class="sub">
<main class="w read"><p>انتقلت الصفحة إلى <a href="${to}">${name}</a>.</p></main>
</body>
</html>
`;

const check = process.argv.includes("--check");
const map = readFileSync(join(ROOT, "sitemap.xml"), "utf8");
const errors = [];
for (const [from, to, name] of MOVED) {
  if (!map.includes(`<loc>https://ssunnah.com${to}</loc>`)) errors.push(`وجهة خارج خريطة الموقع ${from} ${to}`);
  if (map.includes(`<loc>https://ssunnah.com${from}</loc>`)) errors.push(`عنوان محوّل في خريطة الموقع ${from}`);
  const now = existsSync(file(from)) ? readFileSync(file(from), "utf8") : "";
  if (now && !now.includes('http-equiv="refresh"')) { errors.push(`صفحة قائمة لا تُستبدل ${from}`); continue; }
  if (check) { if (now !== page(to, name)) errors.push(`تحويل لا يطابق المولّد ${from}`); }
  else { mkdirSync(dirname(file(from)), { recursive: true }); writeFileSync(file(from), page(to, name)); }
}
console.log(errors.join("\n") || `ok: ${MOVED.length} تحويلًا`);
process.exit(errors.length ? 1 : 0);
