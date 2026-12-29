// صفحات رمضان: كل سطر من النص الذي وافق عليه المالك ظاهر في صفحته، وليالي الوتر توافق التقويم، ولا رابط إلى صفحة لم تُنشر.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PAGES } from "./build-ramadan.mjs";
await import("../assets/hijri.js");
const H = globalThis.Hijri;
assert.ok(H.supported());
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const flat = (t) => t.replace(/\s+/g, " ").trim(), visible = (html) => flat(html.slice(html.indexOf("<main")).replace(/<[^>]+>/g, " "));
const parts = read("scripts/ramadan-pages.md").split(/^## /m).slice(1);
assert.equal(PAGES.length, parts.length);
for (const [i, page] of PAGES.entries()) {
  const html = read(`${page.path}index.html`), seen = visible(html);
  let from = 0;
  for (const line of parts[i].slice(parts[i].indexOf("### ")).split("\n").filter((l) => l && !/^\|[-|]+\|$/.test(l)))
    for (const piece of line.replace(/^(?:### |> |- |\*(?!\*))|(?<!\*)\*$/g, "").split(/\*\*|\||(?=﴿)/).map(flat).filter(Boolean)) {
      const at = seen.indexOf(piece, from);
      assert.ok(at >= 0, `${page.path}: غاب أو تغيّر موضعه: ${piece}`);
      from = at + piece.length;
    }
  assert.ok(html.includes(`<title>${page.title}</title>`) && html.includes(`content="${page.desc}"`), page.path);
  for (const f of ["sitemap.xml", "llms.txt", "ramadan/index.html", "ramadan/countdown/index.html"]) assert.ok(read(f).includes(`/${page.path}`), `${page.path} غائبة عن ${f}`);
}
// صورة المشاركة باسم الصفحة نفسها: كانت الصفحات الخمس تظهر عند إرسالها بصورة «خطة ختمة رمضان».
const images = ["ramadan/", "ramadan/countdown/", ...PAGES.map((p) => p.path)].map((p) => read(`${p}index.html`).match(/og:image" content="[^"]*\/(assets\/[^"]+)"/)[1]);
assert.equal(new Set(images).size, images.length, `صورة مشاركة مكررة: ${images}`);
// الليلة تسبق نهارها: ليلة 21 تبدأ من مغرب يوم 20.
const qadr = read("ramadan/laylat-al-qadr/index.html");
for (const n of [21, 23, 25, 27, 29]) {
  const eve = H.toGregorian(1448, 9, n - 1);
  assert.ok(qadr.includes(`<th scope="row">ليلة ${n}</th><td>${H.weekday(eve)} ${H.gregText(eve).replace(/ م$/, "")}</td>`), `ليلة ${n}`);
}
assert.ok(read("ramadan/itikaf/index.html").includes("من مغرب السبت 27 فبراير 2027"));
