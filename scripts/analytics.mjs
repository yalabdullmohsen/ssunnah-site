// عدّاد زيارات Cloudflare Web Analytics: سطر واحد قبل </body> في كل صفحة عامة.
// الاستعمال: node scripts/analytics.mjs يضيفه حيث ينقص، و--check يفحص فقط.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const BEACON = `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "d5cab3dc2e8e40ee87d09a3055ff0f0c"}'></script>`;
const root = new URL("..", import.meta.url);

// بلا عدّاد: أدوات التضمين (تُعرض في مواقع الآخرين)، وصفحة الانقطاع،
// وصفحتان تحمل روابطهما أسماء أو محفوظًا بعد # وتَعِدان ألا يصل ذلك إلى أحد،
// وصفحة تمرين المقطع التي تحمل روابطها السورة والآيات.
const EXCLUDED = /^(embed\/.+\/index\.html|offline\.html|khatma\/group\/index\.html|hifz-review\/index\.html|mushaf\/repeat\/index\.html)$/;
const isStub = (html) => html.includes('http-equiv="refresh"');
export const counted = (file, html) => !EXCLUDED.test(file) && !isStub(html);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes("--check");
  const files = execFileSync("git", ["ls-files", "*.html"], { cwd: root, encoding: "utf8" }).trim().split("\n");
  const wrong = [];
  let total = 0;
  for (const file of files) {
    const url = new URL(file, root), html = readFileSync(url, "utf8");
    const want = counted(file, html), found = html.split("cloudflareinsights.com").length - 1;
    if (want) total++;
    if (found === (want ? 1 : 0) && html.includes(BEACON) === want) continue;
    if (!check && want && !found && html.split("</body>").length === 2) writeFileSync(url, html.replace("</body>", () => `${BEACON}\n</body>`));
    else wrong.push(file);
  }
  if (wrong.length) { console.error(`العدّاد غير صحيح في ${wrong.length}: ${wrong.slice(0, 10).join("، ")}`); process.exit(1); }
  console.log(`العدّاد مرة واحدة في ${total} صفحة، وغائب عن ${files.length - total}`);
}
