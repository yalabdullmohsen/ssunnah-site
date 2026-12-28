#!/usr/bin/env node
// الروابط القديمة: أهداف 404 موجودة، ولا حلقة. الاستعمال: node scripts/test-moved.mjs
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(fileURLToPath(import.meta.url), "../..");
const ctx = {};
vm.runInNewContext(readFileSync(join(ROOT, "assets/moved.js"), "utf8"), ctx);
const { find, SECTIONS } = ctx.Moved;

for (const [prefixes, href] of SECTIONS) {
  for (const p of prefixes) assert.ok(find(p.endsWith("/") ? `${p}x` : p), p);
  if (href.startsWith("https://")) continue;
  const file = join(ROOT, href, "index.html");
  assert.ok(existsSync(file), `الهدف مفقود ${href}`);
  assert.ok(!readFileSync(file, "utf8").includes('http-equiv="refresh"'), `سلسلة تحويل ${href}`);
}
assert.equal(find("/lessons/kw-old-0").href, "/lessons/");
assert.equal(find("/quran/people/abu-lahab/").href, "/prophets/");
assert.equal(find("/sheikhs").href, "/lessons/");
assert.equal(find("/quran-hub").href, "/quran/surah-stories/");
for (const p of ["/", "/tarikh-islami/x", "/zakat", "/admin", "/auth/callback", "/contacts"]) assert.equal(find(p), null, p);
// حتى مع تعطيل JavaScript تظل صفحة 404 مفيدة، مع عدم فهرستها أو تحويلها.
const notFound = readFileSync(join(ROOT, "404.html"), "utf8");
const sitemap = readFileSync(join(ROOT, "sitemap.xml"), "utf8");
assert.match(notFound, /<meta name="robots" content="noindex,follow">/);
assert.doesNotMatch(notFound, /http-equiv="refresh"|rel="canonical"/);
assert.match(notFound, /<p id="moved" hidden><\/p>/);
assert.match(notFound, /<script src="\/assets\/moved\.js"><\/script>/);
assert.ok(!sitemap.includes("<loc>https://ssunnah.com/404.html</loc>"));
const nav = notFound.match(/<nav aria-labelledby="current-sections">([\s\S]*?)<\/nav>/)?.[1];
assert.ok(nav, "روابط الأقسام الحالية مفقودة");
assert.match(nav, /<h2 id="current-sections">[^<]+<\/h2>/);
const current = [...nav.matchAll(/<a href="([^"]+)">([^<]+)<\/a>/g)].map((m) => m[1]);
assert.deepEqual(current, ["/quran/surah-stories/", "/prophets/", "/lessons/", "/hadith/", "/adhkar/"]);
for (const href of current) {
  assert.ok(sitemap.includes(`<loc>https://ssunnah.com${href}</loc>`), href);
  const target = readFileSync(join(ROOT, href, "index.html"), "utf8");
  assert.doesNotMatch(target, /http-equiv="refresh"/, href);
}
assert.equal(find("/annual-courses/course-seerah-deep-2026").href, "/lessons/");
assert.equal(find("/tarikh-islami/ottoman-decline"), null);
console.log("ok: الروابط القديمة");
