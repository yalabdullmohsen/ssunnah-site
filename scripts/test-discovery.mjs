import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import { renderDiscovery } from "./build-discovery.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(root, p), "utf8");
const generated = renderDiscovery();
assert.equal(read("llms-full.txt"), generated);
const urls = [...read("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, u]) => u);
const entries = [...generated.matchAll(/^\- \[.*?\]\((https:\/\/ssunnah\.com\/[^)]*)\): /gm)].map(([, u]) => u);
assert.deepEqual(entries, urls);
assert.equal(new Set(entries).size, entries.length);
assert.equal(read("llms.txt").match(/https:\/\/ssunnah\.com\/llms-full\.txt/g)?.length, 1);
// الروابط المنتقاة في الفهرس المختصر تُحفظ خارج مقطع المحتوى المولّد.
const short = read("llms.txt");
const manual = short.split("<!--content:start-->")[0];
const curated = [
  "/features/", "/features/zakat/", "/features/mawarith/", "/features/tafsir/", "/releases/",
];
for (const path of curated) {
  const url = "https://ssunnah.com" + path;
  const link = `](${url})`;
  assert.equal(short.split(link).length - 1, 1, url);
  assert.ok(manual.includes(link), `رابط خارج القسم اليدوي: ${url}`);
  assert.ok(urls.includes(url), `رابط خارج خريطة الموقع: ${url}`);
}

// Keep the feature directory evergreen; the current release belongs on the release page.
assert.doesNotMatch(read("features/index.html"), /نسخة\s+App Store\s+الحالية\s+\d+\.\d+\.\d+/u);

// Hadith landing page describes search in the iOS app, not on the website.
const hadith = read("hadith/index.html");
const hadithTitle = hadith.match(/<title>([^<]+)<\/title>/)?.[1];
const hadithDesc = hadith.match(/<meta name="description" content="([^"]+)">/)?.[1];
const hadithSchema = JSON.parse(hadith.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1])["@graph"];
const hadithPage = hadithSchema.find(x => x["@type"] === "WebPage");
assert.match(hadithTitle, /السنة النبوية/u);
assert.match(hadithDesc, /ابحث في الحديث داخل تطبيق سُنّة/u);
assert.ok(hadith.includes('ابحث في الحديث داخل تطبيق سُنّة؛ تظهر النتيجة باسم الكتاب ورقم الحديث.'));
assert.ok(hadith.includes('href="https://apps.apple.com/app/id6791255718"'));
assert.ok(hadith.includes('rel="canonical" href="https://ssunnah.com/hadith/"'));
assert.ok(hadith.includes(`<meta property="og:title" content="${hadithTitle}">`));
assert.ok(hadith.includes(`<meta property="og:description" content="${hadithDesc}">`));
assert.equal(hadithPage.name, hadithTitle);
assert.equal(hadithPage.description, hadithDesc);
assert.ok(manual.includes(`[الحديث](https://ssunnah.com/hadith/): ${hadithDesc}`));


const sample = mkdtempSync(join(tmpdir(), "ssunnah-discovery-"));
try {
  const page = '<html><head><title>A &amp; B</title><meta name="description" content="X &quot;Y&quot; and apostrophe\'s"><link href="https://ssunnah.com/example/" rel="canonical"></head></html>';
  mkdirSync(join(sample, "example"));
  const sitemap = '<urlset><url><loc>https://ssunnah.com/example/</loc><image:image><image:loc>https://ssunnah.com/img.png</image:loc></image:image></url></urlset>';
  writeFileSync(join(sample, "sitemap.xml"), sitemap);
  writeFileSync(join(sample, "example/index.html"), page);
  assert.ok(renderDiscovery(sample).includes('[A & B](https://ssunnah.com/example/): X "Y" and apostrophe\'s'));
  assert.ok(!renderDiscovery(sample).includes("img.png"));
  for (const invalid of [
    page.replace("</head>", '<meta content="NOINDEX,follow" name="robots"></head>'),
    page.replace("</head>", '<meta http-equiv="refresh" content="0; url=/"></head>'),
    page.replace('https://ssunnah.com/example/', 'https://ssunnah.com/'),
    page.replace(/<meta name="description"[^>]+>/, ""),
  ]) {
    writeFileSync(join(sample, "example/index.html"), invalid);
    assert.throws(() => renderDiscovery(sample), /Not a canonical/);
  }
  writeFileSync(join(sample, "example/index.html"), page);
  writeFileSync(join(sample, "sitemap.xml"), sitemap.replace("</urlset>", "<url><loc>https://ssunnah.com/example/</loc></url></urlset>"));
  assert.throws(() => renderDiscovery(sample), /duplicate sitemap/);
  writeFileSync(join(sample, "sitemap.xml"), sitemap.replace("https://ssunnah.com/example/", "https://other.example/example/"));
  assert.throws(() => renderDiscovery(sample), /Unexpected sitemap URL/);
} finally { rmSync(sample, { recursive: true, force: true }); }

console.log(`Discovery checks passed: ${entries.length} canonical sitemap URLs, exact order/set, no duplicates; fixtures reject noindex, redirects, missing metadata, alternate canonical, duplicates and foreign URLs.`);
