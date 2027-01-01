#!/usr/bin/env node
// دليل صفحات الموقع داخل ذيل كل صفحة عربية مفهرسة: مصدر واحد، فلا تبقى صفحة بلا روابط داخلية تدل عليها.
// الاستعمال: node scripts/site-nav.mjs يضعه أو يحدّثه، و--check يفحص فقط. الصفحات المولّدة تأخذه من ذيل hadith/index.html.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

// صفحة المقاطع تدخل الدليل مع أول مقطع في scripts/videos.json.
const VIDEOS = JSON.parse(readFileSync(new URL("videos.json", import.meta.url), "utf8")).length ? [["/videos/", "مقاطع سُنّة"]] : [];
export const GROUPS = [
  ["رمضان", [["/ramadan/", "ختمة رمضان"], ["/ramadan/countdown/", "كم باقي على رمضان؟"], ["/ramadan/laylat-al-qadr/", "ليلة القدر"], ["/ramadan/taraweeh/", "صلاة التراويح"], ["/ramadan/duas/", "أدعية رمضان"], ["/ramadan/itikaf/", "الاعتكاف"], ["/khatma/dua/", "دعاء ختم القرآن"]]],
  ["القرآن", [["/mushaf/", "المصحف والحفظ"], ["/features/quran-plans/", "خطط القرآن"], ["/quran/", "فهرس السور والأجزاء"], ["/quran/surah-stories/", "قصص السور"], ["/features/tafsir/", "التفسير من الآية"], ["/wird/", "الورد اليومي"], ["/hifz-review/", "جدول مراجعة الحفظ"], ["/khatma/group/", "ختمة جماعية"]]],
  ["الصلاة والأذكار", [["/prayer-times/", "مواقيت الصلاة"], ["/prayer-times/widget/", "وقت الصلاة على الشاشة"], ["/prayer-method/", "طرق حساب المواقيت"], ["/hijri/", "التقويم الهجري"], ["/adhkar/", "الأذكار والمسبحة"], ["/adhkar/sabah-masa/", "أذكار الصباح والمساء"], ["/adhkar/nawm/", "أذكار النوم"], ["/adhkar/baad-salah/", "أذكار بعد الصلاة"], ["/adhkar/fadl/", "فضل الأذكار"]]],
  ["العلم", [["/hadith/", "الحديث"], ["/arbaeen-nawawi/", "الأربعون النووية"], ["/prophets/", "قصص الأنبياء"], ["/quiz/", "أسئلة دينية وأجوبتها"], ["/lessons/", "دروس الكويت"], ["/lessons/add/", "أضف درسًا أو حلقة"], ["/students/", "أدوات طالب العلم"]]],
  ["أدوات وميزات", [["/features/", "كل الميزات"], ["/features/zakat/", "حاسبة الزكاة"], ["/features/mawarith/", "حاسبة المواريث"], ["/features/siri/", "أوامر Siri"], ["/game/", "لعبة سؤال وجواب"], ["/embed/", "أدوات لموقعك"]]],
  ["عن سُنّة", [["/download/", "تنزيل التطبيق"], ["/releases/", "سجل التحديثات"], ["/free/", "المجاني وبلا إنترنت"], ["/android/", "الموقع على أندرويد"], ["/sources/", "المصادر"], ["/corrections/", "الأخطاء والتصحيح"], ["/partners/", "التعاون"], ["/press/", "المركز الإعلامي"], ...VIDEOS]],
];
export const NAV = `<details class="w dir"><summary>كل صفحات سُنّة</summary><nav aria-label="كل صفحات سُنّة">${GROUPS.map(([g, items]) =>
  `<div><b>${g}</b><ul>${items.map(([h, n]) => `<li><a href="${h}">${n}</a></li>`).join("")}</ul></div>`).join("")}</nav></details>`;

const OLD = /<details class="w dir">[\s\S]*?<\/details>/;
export const place = (html) => (OLD.test(html) ? html.replace(OLD, () => NAV) : html.replace("<footer>", () => `<footer>${NAV}`));

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = new URL("..", import.meta.url), check = process.argv.includes("--check"), stale = [];
  // مصدر القائمة خريطة الموقع؛ والصفحة الإنجليزية لها ذيلها.
  const paths = [...readFileSync(new URL("sitemap.xml", root), "utf8").matchAll(/<loc>https:\/\/ssunnah\.com\/(.*?)<\/loc>/g)].map((m) => m[1]).filter((p) => p !== "press/en/");
  for (const p of paths) {
    const url = new URL(`${p}index.html`, root), html = readFileSync(url, "utf8"), next = place(html);
    if (next === html && html.includes(NAV)) continue;
    stale.push(p);
    if (!check) writeFileSync(url, next);
  }
  if (check && stale.length) { console.error(`دليل الصفحات قديم أو غائب في ${stale.length}: ${stale.slice(0, 10).join("، ")}`); process.exit(1); }
  console.log(`دليل الصفحات: ${check ? "مطابق" : `عُدّل ${stale.length}`} في ${paths.length} صفحة`);
}
