#!/usr/bin/env node
// صفحات رمضان الشرعية من scripts/ramadan-pages.md، وهو النص الذي وافق عليه المالك في 29-12-2026: لا يتغير فيه حرف إلا بموافقته.
// الاستعمال: node scripts/build-ramadan.mjs [--check]
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build, link, table } from "./shell.mjs";

// العنوان في الملف ← الرابط، وما يُكتب تحت اسمها في القوائم، وصورة المشاركة باسم الصفحة نفسها.
const AT = {
  "ليلة القدر": ["ramadan/laylat-al-qadr/", "لياليها بالميلادي وعلامتها ودعاؤها", "og-laylat-al-qadr.jpg"],
  "صلاة التراويح": ["ramadan/taraweeh/", "فضلها وعدد ركعاتها وصفتها", "og-taraweeh.jpg"],
  "أدعية رمضان": ["ramadan/duas/", "الإفطار وليلة القدر والقنوت", "og-ramadan-duas.jpg"],
  "دعاء ختم القرآن": ["khatma/dua/", "ماذا ورد فيه، وفي كم يُختم", "og-khatma-dua.jpg"],
  "الاعتكاف": ["ramadan/itikaf/", "حكمه ومتى تبدأ العشر الأواخر", "og-itikaf.jpg"],
};
const bold = (t) => t.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
const cells = (row) => row.split("|").slice(1, -1).map((c) => c.trim());
const lines = (block) => block.split("\n");
/** فقرة من الملف إلى HTML: نص حديث أو آية أو مصدر أو قائمة أو جدول أو كلام. */
function html(block) {
  if (block.startsWith("> ")) return `<p class="dhikr">${block.slice(2)}</p>`;
  if (/^\*[^*].*[^*]\*$/.test(block)) return `<p class="src">${block.slice(1, -1)}</p>`;
  if (block.startsWith("- ")) return `<ul>${lines(block).map((l) => `<li>${bold(l.slice(2))}</li>`).join("")}</ul>`;
  if (block.startsWith("| ")) { const [heads, , ...rows] = lines(block).map(cells); return table("", heads, rows); }
  return bold(block).split(/(﴿[^﴾]*﴾)/).map((t) => t.trim()).filter(Boolean).map((t) => `<p${t.startsWith("﴿") ? ' class="ayah"' : ""}>${t}</p>`).join("\n");
}
const text = (h) => h.replace(/<\/(?:p|li|th|td|tr)>/g, " ").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

export const PAGES = readFileSync(new URL("ramadan-pages.md", import.meta.url), "utf8").split(/^## /m).slice(1).map((part) => {
  const [head, ...sections] = part.split(/^### /m), [name, title, desc] = head.trim().split("\n\n");
  if (!AT[name]) throw new Error(`صفحة بلا رابط: ${name}`);
  return { name, path: AT[name][0], small: AT[name][1], image: AT[name][2], title: title.replace("**عنوان البحث:** ", ""), desc: desc.replace("**الوصف:** ", ""),
    sections: sections.map((s) => { const [h, ...blocks] = s.trim().split("\n\n"); return [h, blocks.map(html).join("\n")]; }) };
});
/** بطاقات الصفحات لقوائم «اقرأ أيضًا» في صفحات رمضان. */
export const LINKS = (except) => PAGES.filter((p) => p.path !== except).map((p) => link(`/${p.path}`, p.name, p.small)).join("");

const page = ({ name, path, title, desc, sections, image }) => ({
  path, h1: name, title, desc, lead: desc, parent: ["/ramadan/", "ختمة رمضان"], name, image, arg: "daily-wird",
  head: "\n<style>.read ul:not(.links){margin-bottom:12px}</style>",
  body: `${sections.map(([h, b]) => `<section><h2>${h}</h2>\n${b}</section>`).join("\n")}
<section><h2>اقرأ أيضًا</h2><ul class="links">${LINKS(path)}${link("/ramadan/countdown/", "كم باقي على رمضان؟", "عدّاد يومي وتقويم الشهر بالميلادي")}${link("/ramadan/", "جدول ختم القرآن في رمضان", "على الصلوات الخمس، وملف PDF للطباعة")}</ul></section>
<p class="src"><a href="/sources/">مصادر المحتوى</a> · <a href="/corrections/">أبلغ عن خطأ</a></p>
<aside class="cta"><p>المصحف ومواقيت الصلاة وختمة رمضان في تطبيق سُنّة للآيفون والآيباد، مجانًا.</p><a class="btn" href="https://apps.apple.com/app/id6791255718">نزّل من App Store</a></aside>`,
  // الأسئلة وحدها في البيانات المنظمة، لا عناوين الأدعية.
  ld: [{ "@type": "FAQPage", mainEntity: sections.filter(([h]) => h.endsWith("؟")).map(([h, b]) => ({ "@type": "Question", name: h, acceptedAnswer: { "@type": "Answer", text: text(b) } })) }],
});

// روابط رمضان في الصفحات التي يزورها الناس: لكل صفحة ما يناسب موضوعها. فهرس القرآن وصفحات الأذكار الثلاث روابطها في مولّديها، و«فضل الأذكار» قالب لغيره فلا يُضاف إليه شيء.
const COUNTDOWN = ["/ramadan/countdown/", "كم باقي على رمضان؟"], PLAN = ["/ramadan/", "ختمة رمضان"];
const at = (name) => [`/${AT[name][0]}`, name];
const [QADR, TARAWEEH, DUAS, DUA, ITIKAF] = Object.keys(AT).map(at);
const SEASON = {
  "index.html": [COUNTDOWN, PLAN, QADR, TARAWEEH, DUAS, ITIKAF, DUA],
  "hijri/index.html": [COUNTDOWN, QADR, ITIKAF],
  "prayer-times/index.html": [TARAWEEH, COUNTDOWN, DUAS],
  "adhkar/index.html": [DUAS, QADR],
  "mushaf/index.html": [PLAN, DUA],
  "wird/index.html": [PLAN, DUA],
  "khatma/group/index.html": [PLAN, DUA],
  "quran/surah-stories/97/index.html": [QADR, DUAS],
};
const BLOCK = /<!--season:start-->[\s\S]*?<!--season:end-->\n/;
export function placeSeason(check = false) {
  for (const [file, items] of Object.entries(SEASON)) {
    const url = new URL(`../${file}`, import.meta.url), old = readFileSync(url, "utf8"), html = old.replace(BLOCK, "");
    const i = [html.indexOf('<nav class="w more"'), html.indexOf("</main>")].find((n) => n > 0);
    const nav = `<!--season:start-->\n<nav class="w more" aria-labelledby="season"><h2 id="season">صفحات رمضان</h2><ul>${items.map(([h, n]) => `<li><a href="${h}">${n}</a></li>`).join("")}</ul></nav>\n<!--season:end-->\n`;
    const next = html.slice(0, i) + nav + html.slice(i);
    if (next === old) continue;
    if (check) { console.error(`${file}: روابط رمضان لا تطابق scripts/build-ramadan.mjs`); process.exitCode = 1; } else writeFileSync(url, next);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const p of PAGES) build(page(p), "scripts/build-ramadan.mjs");
  placeSeason(process.argv.includes("--check"));
}
