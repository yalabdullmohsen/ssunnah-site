// صفحة مقال من القالب المنشور (صفحة «فضل الأذكار»): الرأس والتذييل والعدّاد منه، والباقي من الصفحة. يستعمله build-arbaeen.mjs وbuild-countdown.mjs وbuild-ramadan.mjs.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { stamp } from "./partner-link.mjs";
import { STYLE } from "./build-adhkar.mjs";

const root = new URL("..", import.meta.url), BASE = "https://ssunnah.com/";
const crumb = (position, name, item) => ({ "@type": "ListItem", position, name, item });

/** جدول، أول خانة في كل صف عنوانه. */
export const table = (caption, heads, rows) => `<table class="plan">${caption && `<caption>${caption}</caption>`}<thead><tr>${heads.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows.map(([h, ...c]) => `<tr><th scope="row">${h}</th>${c.map((x) => `<td>${x}</td>`).join("")}</tr>`).join("\n")}</tbody></table>`;
/** بطاقة رابط في قائمة. */
export const link = (href, name, small) => `<li><a href="${href}">${name}<small>${small}</small></a></li>`;

/** page: path، h1، title، desc، lead، parent [رابط، اسم]، name (في المسار)، image، arg (رابط داخل التطبيق)، body، ld وhead وscripts اختيارية. */
export function render(shell, page) {
  const { path, h1, title, desc, lead, parent, name, image, arg, body, ld: extra = [], head = "", scripts = "" } = page, url = BASE + path, img = `${BASE}assets/${image}`;
  const ld = { "@context": "https://schema.org", "@graph": [
    { "@type": "Article", headline: h1, description: desc, inLanguage: "ar", mainEntityOfPage: url, image: img, publisher: { "@type": "Organization", name: "سُنّة", url: BASE } },
    { "@type": "BreadcrumbList", itemListElement: [crumb(1, "سُنّة", BASE), crumb(2, parent[1], BASE + parent[0].slice(1)), crumb(3, name, url)] }, ...extra,
  ] };
  const swaps = [
    [/<title>.*?<\/title>/, `<title>${title}</title>`], [/<meta name="description" content=".*?">/, `<meta name="description" content="${desc}">`],
    [/<link rel="canonical" href=".*?">/, `<link rel="canonical" href="${url}">`], [/app-argument=majlisilm:\/\/adhkar/, `app-argument=majlisilm://${arg}`],
    [/<meta property="og:url" content=".*?">/, `<meta property="og:url" content="${url}">`], [/<meta property="og:title" content=".*?">/, `<meta property="og:title" content="${title}">`],
    [/<meta property="og:description" content=".*?">/, `<meta property="og:description" content="${desc}">`], [/<meta property="og:image" content=".*?">/, `<meta property="og:image" content="${img}">`],
    [/<script type="application\/ld\+json">[\s\S]*?<\/script>/, `<script type="application/ld+json">${JSON.stringify(ld)}</script>\n${STYLE}${head}`],
    [/<a href="\/adhkar\/">الأذكار<\/a> <span aria-hidden="true">\/<\/span> <span>فضل الأذكار<\/span><\/nav>\n<h1>.*?<\/h1>\n<p>.*?<\/p>/, `<a href="${parent[0]}">${parent[1]}</a> <span aria-hidden="true">/</span> <span>${name}</span></nav>\n<h1>${h1}</h1>\n<p>${lead}</p>`],
    [/<article class="w read">[\s\S]*?<\/article>/, `<article class="w read">\n${body}\n</article>${scripts}`], [/ aria-current="page"/, ""],
  ];
  return stamp(swaps.reduce((h, [re, to]) => { if (!re.test(h)) throw new Error(`القالب تغيّر: ${re}`); return h.replace(re, () => to); }, shell), `${path}index.html`);
}

/** يكتب الصفحة، أو يفحصها مع --check. */
export function build(page, script) {
  const out = new URL(`${page.path}index.html`, root), next = render(readFileSync(new URL("adhkar/fadl/index.html", root), "utf8"), page);
  let old = "";
  try { old = readFileSync(out, "utf8"); } catch { /* أول بناء */ }
  if (!process.argv.includes("--check")) { mkdirSync(new URL(".", out), { recursive: true }); writeFileSync(out, next); }
  else if (old !== next) { console.error(`${page.path} قديمة، شغّل ${script}`); process.exitCode = 1; }
}
