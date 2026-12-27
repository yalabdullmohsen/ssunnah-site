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
console.log("ok: الروابط القديمة");
