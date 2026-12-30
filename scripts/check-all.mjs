#!/usr/bin/env node
// كل الفحوص التي لا تحتاج بيانات التطبيق، بأمر واحد: محليًا وفي .github/workflows/checks.yml.
// الاستعمال: node scripts/check-all.mjs [--base=origin/main]
import { readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const DIR = fileURLToPath(new URL(".", import.meta.url));
const args = process.argv.slice(2).filter((a) => /^--base=./.test(a));
const builders = ["app-cta", "build-adhkar", "build-arbaeen", "build-countdown", "build-discovery", "build-moved", "build-mushaf", "build-ramadan", "build-tables", "build-videos", "surah-maqasid", "site-nav", "analytics", "partner-link"];
const jobs = [
  ...readdirSync(DIR).filter((f) => /^test-.*\.mjs$/.test(f)).sort().map((f) => [f]),
  ...builders.map((b) => [`${b}.mjs`, "--check"]),
  ["check-verses.mjs"],
  ["check-seo.mjs", ...args],
  ...(args.length ? [["lastmod.mjs", "--check", ...args]] : []),
];
let failed = 0;
for (const [file, ...rest] of jobs) {
  const r = spawnSync(process.execPath, [DIR + file, ...rest], { encoding: "utf8" });
  if (r.status === 0) continue;
  failed++;
  console.error(`فشل ${file} ${rest.join(" ")}\n${(r.stdout + r.stderr).trim().slice(-3000)}\n`);
}
console.log(`${jobs.length - failed} من ${jobs.length} فحصًا ناجح`);
process.exit(failed ? 1 : 0);
