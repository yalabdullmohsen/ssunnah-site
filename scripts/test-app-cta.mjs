// طريق الزائر إلى التطبيق: زر وشريط وشريط أبل الذكي في كل صفحة عامة، ولا رابط متجر آيفون على أندرويد.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { place } from "./app-cta.mjs";
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
for (const file of execFileSync("git", ["ls-files", "*.html"], { cwd: new URL("..", import.meta.url), encoding: "utf8" }).trim().split("\n")) {
  const html = read(file);
  if (html.includes('http-equiv="refresh"') || /^(embed\/.+\/|offline)/.test(file)) continue;
  assert.match(html, /<meta name="apple-itunes-app" content="app-id=6791255718/, `${file}: شريط أبل الذكي`);
  if (file.startsWith("android/")) assert.ok(!html.includes('id="bar"') && html.includes('id="home-screen"'), file);
  else assert.match(html, /<header class="top">.*?class="btn sm" href="https:\/\/apps\.apple\.com\/app\/id6791255718/s, `${file}: زر الترويسة`);
}
const html = read("quran/surah-stories/93/index.html");
assert.equal(place(html, "quran/surah-stories/93/index.html"), html, "الإضافة لا تتكرر");

/** يشغّل pwa.js على صفحة صغيرة وهمية ويعيد الأزرار والشريط. */
function run({ ua = "iPhone", wide = false, touch = 5, off = null, path = "/quran/" } = {}) {
  const btn = (box) => ({ box, href: "store", textContent: "حمّل التطبيق", closest: (s) => (s === `.${box}` ? {} : null) });
  const links = [btn("top"), btn("bar"), btn("cta")], span = { textContent: "سُنّة" }, saved = new Map(off ? [["bar", off]] : []);
  const x = { addEventListener: (_, f) => { x.click = f; } }, bar = { hidden: false, querySelector: () => x, classList: { toggle() {} } };
  const document = {
    documentElement: { lang: "ar" }, body: { classList: { contains: () => false } }, getElementById: () => bar,
    querySelector: (s) => (s === "#bar span" ? span : s.startsWith(".top") ? links[0] : null), querySelectorAll: () => links,
  };
  vm.runInNewContext(read("assets/pwa.js"), {
    document, navigator: { userAgent: ua, maxTouchPoints: touch }, location: { pathname: path }, addEventListener() {},
    matchMedia: () => ({ matches: wide }), sessionStorage: { getItem: (k) => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, v) },
  });
  return { links, span, bar, x, saved };
}
assert.deepEqual(run().links.map((a) => a.href), ["store", "store", "store"], "الآيفون: رابط المتجر كما هو");
const android = run({ ua: "Mozilla/5.0 (Linux; Android 15)" });
assert.ok(android.links.every((a) => a.href === "/android/#home-screen" && !/حمّل|نزّل|تطبيق/.test(a.textContent)) && !/تطبيق/.test(android.span.textContent), "أندرويد: لا وعد بتطبيق");
assert.deepEqual(run({ ua: "Windows", wide: true, touch: 0 }).links.map((a) => a.href), ["/download/", "store", "store"], "الحاسوب: صفحة رمز QR");
assert.equal(run({ ua: "Macintosh", wide: true, touch: 5 }).links[0].href, "store", "الآيباد: المتجر مباشرة");
const closed = run(); closed.x.click();
assert.ok(closed.bar.hidden && closed.saved.get("bar") === "off" && run({ off: "off" }).bar.hidden && !run().bar.hidden, "الإغلاق يبقى طوال الزيارة");
console.log("app-cta: ناجح");
