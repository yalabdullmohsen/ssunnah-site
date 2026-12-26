// أدوات التضمين: الحجم، ومنع الفهرسة، وعدم وجود طلبات خارجية أو تخزين، وتنقية مدخلات الرابط.
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
const root = new URL("..", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");

await import("../assets/embed.js");
const { options } = globalThis.Embed;
assert.deepEqual(options(""), { theme: "auto", k: 1, d: 30, day: 1 });
assert.deepEqual(options("?theme=dark&k=2&d=15&day=7"), { theme: "dark", k: 2, d: 15, day: 7 });
assert.deepEqual(options('?theme="><script>&k=9&d=999&day=-1'), { theme: "auto", k: 1, d: 30, day: 1 });
assert.deepEqual(options("?k=2&d=1&day=2e1"), { theme: "auto", k: 2, d: 30, day: 1 });
assert.equal(options("?d=10&day=11").day, 1);

for (const [name, canonical] of [["khatma", "https://ssunnah.com/ramadan/"], ["hijri", "https://ssunnah.com/hijri/"]]) {
  const html = read(`embed/${name}/index.html`);
  assert.match(html, /<meta name="robots" content="noindex">/);
  assert.ok(html.includes(`<link rel="canonical" href="${canonical}">`));
  assert.ok(html.includes(">من سُنّة</a>"));
  const assets = [...html.matchAll(/(?:src="|rel="stylesheet" href=")([^"]+)"/g)].map((m) => m[1]);
  let bytes = statSync(new URL(`embed/${name}/index.html`, root)).size;
  for (const asset of assets) {
    assert.ok(asset.startsWith("/assets/"), `طلب غير محلي: ${asset}`);
    bytes += statSync(new URL(asset.slice(1), root)).size;
  }
  assert.ok(bytes < 60000, `${name}: ${bytes} بايت`);
  const code = [html, ...assets.map((a) => read(a.slice(1)))].join("\n");
  assert.doesNotMatch(code, /document\.cookie|localStorage|sessionStorage|indexedDB|sendBeacon|fetch\(|XMLHttpRequest|innerHTML/);
  console.log(`embed/${name}: ${bytes} بايت دون الخط`);
}

const css = read("assets/embed.css");
assert.match(css, /input,select,button\{[^}]*min-height:44px/, "مساحة لمس حقول التضمين");
assert.match(css, /\.by a\{[^}]*padding:13px 0/, "مساحة لمس رابطي التضمين");

const page = read("embed/index.html");
for (const name of ["khatma", "hijri"]) assert.ok(page.includes(`data-tool="${name}"`) && page.includes(`https://ssunnah.com/embed/${name}/`));
assert.equal((page.match(/&lt;iframe[^\n]*loading="lazy"/g) || []).length, 2);
assert.doesNotMatch(page, /&lt;script/);
for (const path of ["embed/", "hijri/", "partners/"]) assert.ok(read("sitemap.xml").includes(`<loc>https://ssunnah.com/${path}</loc>`));
assert.doesNotMatch(read("sitemap.xml"), /\/embed\/(khatma|hijri)\//);
console.log("embed: نجح");
