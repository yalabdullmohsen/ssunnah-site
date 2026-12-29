#!/usr/bin/env node
// صفحة «الأربعون النووية» من scripts/arbaeen.json: المتن بتشكيل بيانات التطبيق ومطابق للمطبوع المحقق، والتخريج من حواشيه.
// الاستعمال: node scripts/build-arbaeen.mjs [--check]
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { stamp } from "./partner-link.mjs";
import { STYLE } from "./build-adhkar.mjs";

const root = new URL("..", import.meta.url), FILE = "arbaeen-nawawi/index.html", URL_ = "https://ssunnah.com/arbaeen-nawawi/";
const H1 = "الأربعون النووية كاملة بالتشكيل", TITLE = "الأربعون النووية كاملة مكتوبة بالتشكيل | سُنّة";
const DESC = "متن الأربعين النووية كاملًا: 42 حديثًا بالتشكيل، مع راوي كل حديث وتخريجه ورقمه في كتابه، وفهرس تنتقل منه إلى أي حديث.";
export const ITEMS = JSON.parse(readFileSync(new URL("arbaeen.json", import.meta.url), "utf8"));

const item = ({ n, title, says, matn, src, nawawi, note }) => `<section class="qa" id="h${n}"><h2>الحديث ${n}: ${title}</h2><p>${says}</p><p class="dhikr">${matn}</p><p class="src">${src}${nawawi ? `<br>${nawawi}` : ""}${note ? `<br>${note}` : ""}</p></section>`;
const body = `<article class="w read">
<section aria-labelledby="index"><h2 id="index">فهرس الأحاديث</h2><ol class="links grid">${ITEMS.map(({ n, title }) => `<li><a href="#h${n}">${n}. ${title}</a></li>`).join("")}</ol></section>
${ITEMS.map(item).join("\n")}
<section><h2>لماذا 42 حديثًا واسمها الأربعون؟</h2><p>عدد أحاديث الكتاب 42 حديثًا، واشتهر باسم الأربعين. جمعها الإمام يحيى بن شرف النووي (ت 676هـ)، وقال في مقدمتها إن كل حديث منها قاعدة عظيمة من قواعد الدين، وإن معظمها في صحيحي البخاري ومسلم.</p></section>
<section><h2>اقرأ أيضًا</h2><ul class="links"><li><a href="/hadith/">الحديث في تطبيق سُنّة<small>الكتب الستة والأربعون النووية</small></a></li><li><a href="/adhkar/sabah-masa/">أذكار الصباح والمساء<small>من الصحيحين بالتشكيل</small></a></li><li><a href="/quiz/">أسئلة دينية وأجوبتها<small>مع مرجع كل جواب</small></a></li><li><a href="/students/">أدوات طالب العلم<small>مجانية وبلا حساب</small></a></li></ul></section>
<p class="src">المتن مطابق لطبعة دار المنهاج، الأولى 1430هـ، بعناية قصي محمد نورس الحلاق وأنور بن أبي بكر الشيخي، والتخريج من حواشيها. وكلام ابن رجب من جامع العلوم والحكم، تحقيق الأرنؤوط. <a href="/sources/">مصادر المحتوى</a> · <a href="/corrections/">أبلغ عن خطأ</a></p>
<aside class="cta"><p>الأربعون النووية في تطبيق سُنّة للآيفون والآيباد، مجانًا.</p><a class="btn" href="https://apps.apple.com/app/id6791255718">نزّل من App Store</a></aside>
</article>`;

/** القالب صفحة «فضل الأذكار» المنشورة: الرأس والتذييل والعدّاد منها، والباقي من هنا. */
export function render(shell) {
  const crumb = (position, name, item) => ({ "@type": "ListItem", position, name, item });
  const ld = { "@context": "https://schema.org", "@graph": [
    { "@type": "Article", headline: H1, description: DESC, inLanguage: "ar", mainEntityOfPage: URL_, image: "https://ssunnah.com/assets/og-hadith.jpg", publisher: { "@type": "Organization", name: "سُنّة", url: "https://ssunnah.com/" } },
    { "@type": "BreadcrumbList", itemListElement: [crumb(1, "سُنّة", "https://ssunnah.com/"), crumb(2, "الحديث", "https://ssunnah.com/hadith/"), crumb(3, "الأربعون النووية", URL_)] },
  ] };
  const swaps = [
    [/<title>.*?<\/title>/, `<title>${TITLE}</title>`], [/<meta name="description" content=".*?">/, `<meta name="description" content="${DESC}">`],
    [/<link rel="canonical" href=".*?">/, `<link rel="canonical" href="${URL_}">`], [/app-argument=majlisilm:\/\/adhkar/, "app-argument=majlisilm://hadith"],
    [/<meta property="og:url" content=".*?">/, `<meta property="og:url" content="${URL_}">`], [/<meta property="og:title" content=".*?">/, `<meta property="og:title" content="${TITLE}">`],
    [/<meta property="og:description" content=".*?">/, `<meta property="og:description" content="${DESC}">`], [/<meta property="og:image" content=".*?">/, '<meta property="og:image" content="https://ssunnah.com/assets/og-hadith.jpg">'],
    [/<script type="application\/ld\+json">[\s\S]*?<\/script>/, `<script type="application/ld+json">${JSON.stringify(ld)}</script>\n${STYLE}`],
    [/<a href="\/adhkar\/">الأذكار<\/a> <span aria-hidden="true">\/<\/span> <span>فضل الأذكار<\/span><\/nav>\n<h1>.*?<\/h1>\n<p>.*?<\/p>/, `<a href="/hadith/">الحديث</a> <span aria-hidden="true">/</span> <span>الأربعون النووية</span></nav>\n<h1>${H1}</h1>\n<p>42 حديثًا جمعها الإمام النووي، بالتشكيل، مع راوي كل حديث وتخريجه.</p>`],
    [/<article class="w read">[\s\S]*?<\/article>/, body], [/ aria-current="page"/, ""],
  ];
  return stamp(swaps.reduce((h, [re, to]) => { if (!re.test(h)) throw new Error(`القالب تغيّر: ${re}`); return h.replace(re, () => to); }, shell), FILE);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = new URL(FILE, root), next = render(readFileSync(new URL("adhkar/fadl/index.html", root), "utf8"));
  let old = "";
  try { old = readFileSync(out, "utf8"); } catch { /* أول بناء */ }
  if (process.argv.includes("--check")) { if (old !== next) { console.error("صفحة الأربعين قديمة، شغّل scripts/build-arbaeen.mjs"); process.exit(1); } }
  else { mkdirSync(new URL(".", out), { recursive: true }); writeFileSync(out, next); }
}
