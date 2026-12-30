#!/usr/bin/env node
// صفحة لكل مقطع منشور من مقاطع سُنّة: /videos/<slug>/، وصفحة تجمعها /videos/، وخريطة sitemap-videos.xml. لا يُنشأ شيء ما دام scripts/videos.json فارغًا.
// المقطع في الملف: { "slug", "title", "desc", "sec", "says": ["ما يظهر مكتوبًا في المقطع"], "text": "شرح قصير", "link": ["/ramadan/", "اسم الصفحة"], "sources": [{ "on": "youtube|tiktok|instagram", "id", "date": "2027-01-01T17:00:00+03:00" }] }
// المشغّل ملفنا assets/videos/<slug>.mp4 وهو الأفضل، وإن غاب فيوتيوب. تيك توك وإنستغرام رابطان فقط: مشغّل تيك توك أعطى خطأ داخل الصفحات (30-12-2026). الصورة assets/videos/<slug>.jpg (540×960).
// النص الشرعي في says وtext لا يُكتب إلا بنصه ومصدره وبعد موافقة المالك.
// الاستعمال: node scripts/build-videos.mjs ثم node scripts/site-nav.mjs (يضيف «مقاطع سُنّة» إلى ذيل كل صفحة) ثم node scripts/build-mushaf.mjs ثم node scripts/build-discovery.mjs
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { sitemapDates, utcDay, updateLastmodWorktree } from "./lastmod.mjs";
import { build, link } from "./shell.mjs";

const root = new URL("..", import.meta.url), BASE = "https://ssunnah.com/", check = process.argv.includes("--check");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const NAME = { youtube: "يوتيوب", tiktok: "تيك توك", instagram: "إنستغرام" };
const WATCH = { youtube: (id) => `https://www.youtube.com/shorts/${id}`, tiktok: (id) => `https://www.tiktok.com/@sunnah.app/video/${id}`, instagram: (id) => `https://www.instagram.com/reel/${id}/` };
const tube = (c) => { const s = c.sources.find((x) => x.on === "youtube"); if (!s) throw new Error(`لا مشغّل لمقطع ${c.slug}: ضع assets/videos/${c.slug}.mp4`); return s.id; };
const embed = (c) => `https://www.youtube-nocookie.com/embed/${tube(c)}`;
const HEAD = `
<style>.vbox{width:min(100%,20rem);aspect-ratio:9/16;margin:0 auto 12px;border-radius:20px;overflow:hidden;background:#111}.vbox img,.vbox video,.vbox iframe{display:block;width:100%;height:100%;border:0;object-fit:cover}
.vplay{position:relative;display:block;height:100%}.vplay b{position:absolute;inset-inline:16px;bottom:24px;min-height:48px;display:grid;place-items:center;border-radius:999px;background:#fff;color:#111}.vplay:focus-visible{outline:3px solid #fff;outline-offset:-6px}.vnote{text-align:center}</style>`;
// مشغّل يوتيوب لا يُحمَّل إلا بعد الضغط، فمن يفتح الصفحة لا يتصل بغير موقعنا.
const PLAY = `<script>document.querySelector("a.vplay").addEventListener("click",function(e){e.preventDefault();var f=document.createElement("iframe");f.src=this.dataset.embed;f.title=this.dataset.title;f.allow="autoplay; encrypted-media; fullscreen; picture-in-picture";f.allowFullscreen=true;f.referrerPolicy="strict-origin-when-cross-origin";this.replaceWith(f);f.focus()})</script>`;
const first = (c) => c.sources.map((s) => s.date).sort((a, b) => Date.parse(a) - Date.parse(b))[0];
const own = (c, base = root) => existsSync(new URL(`assets/videos/${c.slug}.mp4`, base)) && `assets/videos/${c.slug}.mp4`;

/** صفحة المقطع لقالب shell.mjs. */
export function page(c, base = root) {
  const file = own(c, base), thumb = `videos/${c.slug}.jpg`, t = esc(c.title);
  const player = file
    ? `<div class="vbox"><video controls playsinline preload="metadata" width="540" height="960" poster="/assets/${thumb}" aria-label="${t}"><source src="/${file}" type="video/mp4"></video></div>`
    : `<div class="vbox"><a class="vplay" href="${WATCH.youtube(tube(c))}" rel="noopener" data-embed="${embed(c)}?autoplay=1&amp;rel=0" data-title="${t}"><img src="/assets/${thumb}" width="540" height="960" alt="${t}"><b>شغّل المقطع</b></a></div>
<p class="vnote">مدته ${c.sec} ثانية. عند الضغط يعمل من مشغّل يوتيوب وتسري عليه سياسة خصوصيته.</p>`;
  return {
    path: `videos/${c.slug}/`, h1: t, title: `${t} | سُنّة`, desc: esc(c.desc), lead: esc(c.desc), parent: ["/videos/", "المقاطع"], name: t, image: thumb, arg: "home", head: HEAD, scripts: file ? "" : `\n${PLAY}`,
    body: `${player}
<section><h2>ما في المقطع</h2><ol>${c.says.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>${c.text ? `<p>${esc(c.text)}</p>` : ""}<p>المقطع في ${c.sources.map((s) => `<a href="${WATCH[s.on](s.id)}" rel="noopener">${NAME[s.on]}</a>`).join(" · ")}</p></section>
<section><h2>اقرأ أيضًا</h2><ul class="links">${link(c.link[0], esc(c.link[1]), "الصفحة التي يتحدث عنها المقطع")}${link("/videos/", "كل المقاطع", "مقاطع سُنّة القصيرة")}</ul></section>
<aside class="cta"><p>المصحف ومواقيت الصلاة والأذكار في تطبيق سُنّة للآيفون والآيباد، مجانًا.</p><a class="btn" href="https://apps.apple.com/app/id6791255718">نزّل من App Store</a></aside>`,
    ld: [{ "@type": "VideoObject", name: c.title, description: c.desc, thumbnailUrl: [`${BASE}assets/${thumb}`], uploadDate: first(c), duration: `PT${c.sec}S`, inLanguage: "ar",
      ...(file ? { contentUrl: BASE + file } : { embedUrl: embed(c) }), sameAs: c.sources.map((s) => WATCH[s.on](s.id)), mainEntityOfPage: `${BASE}videos/${c.slug}/` }],
  };
}
const hub = (clips) => ({
  path: "videos/", h1: "مقاطع سُنّة", title: "مقاطع سُنّة القصيرة | سُنّة", desc: "مقاطع سُنّة القصيرة، كل مقطع في صفحته ومعه ما يظهر فيه مكتوبًا ورابط الصفحة التي يتحدث عنها.", lead: "كل مقطع في صفحته، ومعه ما يظهر فيه مكتوبًا.",
  parent: ["/press/", "المركز الإعلامي"], name: "المقاطع", image: `videos/${clips[0].slug}.jpg`, arg: "home",
  body: `<ul class="links">${clips.map((c) => link(`/videos/${c.slug}/`, esc(c.title), `${c.sec} ثانية`)).join("")}</ul>`,
});
export const videoMap = (clips, base = root) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${clips.map((c) => `  <url><loc>${BASE}videos/${c.slug}/</loc><video:video><video:thumbnail_loc>${BASE}assets/videos/${c.slug}.jpg</video:thumbnail_loc><video:title>${esc(c.title)}</video:title><video:description>${esc(c.desc)}</video:description>${own(c, base) ? `<video:content_loc>${BASE}${own(c, base)}</video:content_loc>` : `<video:player_loc>${embed(c)}</video:player_loc>`}<video:duration>${c.sec}</video:duration><video:publication_date>${first(c)}</video:publication_date></video:video></url>`).join("\n")}
</urlset>
`;

function put(file, next) {
  const url = new URL(file, root), old = existsSync(url) ? readFileSync(url, "utf8") : "";
  if (old === next) return;
  if (check) { console.error(`${file} لا يطابق scripts/videos.json، شغّل scripts/build-videos.mjs`); process.exitCode = 1; } else writeFileSync(url, next);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const clips = JSON.parse(readFileSync(new URL("videos.json", import.meta.url), "utf8"));
  if (clips.length) {
    for (const c of clips) if (!existsSync(new URL(`assets/videos/${c.slug}.jpg`, root))) throw new Error(`صورة المقطع ناقصة: assets/videos/${c.slug}.jpg`);
    for (const p of [hub(clips), ...clips.map((c) => page(c))]) build(p, "scripts/build-videos.mjs");
    put("sitemap-videos.xml", videoMap(clips));
    const map = readFileSync(new URL("sitemap.xml", root), "utf8"), dates = sitemapDates(map);
    const rows = ["videos/", ...clips.map(c => `videos/${c.slug}/`)].map(p => `  <url><loc>${BASE}${p}</loc><lastmod>${dates.get(BASE + p) ?? utcDay()}</lastmod></url>\n`).join("");
    put("sitemap.xml", map.replace(/  <url><loc>https:\/\/ssunnah\.com\/videos\/.*\n/g, "").replace("</urlset>", `${rows}</urlset>`));
    if (!check) updateLastmodWorktree();
    const robots = readFileSync(new URL("robots.txt", root), "utf8"), line = `Sitemap: ${BASE}sitemap-videos.xml\n`;
    put("robots.txt", robots.includes(line) ? robots : `${robots.trimEnd()}\n${line}`);
  }
}
