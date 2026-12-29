#!/usr/bin/env node
// البسملة ليست جزءًا من الآية الأولى إلا في الفاتحة: لا تُطبع ملصقة بها في صفحة أو خيار سؤال (2026-12-29: 4 مواضع).
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
const root = new URL("..", import.meta.url);
const bare = (s) => s.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "").replace(/\u0671/g, "ا");
// ﴿ أو بداية نص عنصر، ثم البسملة أو ذيلها، ثم كلمة في العلامة نفسها. النمل 30 فيها البسملة آخر الآية فلا تُطابق.
export const GLUED = /(?:﴿|class="opt"[^>]*>)\s*(?:بسم الله )?(?:الرحمن )?الرحيم +(?=[^\s<﴾…])[^<﴾]{1,40}/g;
for (const [text, n] of [["﴿بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ وَٱلنَّجْمِ﴾", 1], ["﴿بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ﴾", 0], ['class="opt" data-o>ٱلرَّحْمَٰنِ ٱلرَّحِيمِ ٱلْقَارِعَةُ<', 1], ["﴿وَإِنَّهُۥ بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ﴾", 0]])
  if ((bare(text).match(GLUED) ?? []).length !== n) throw new Error(`اختبار ذاتي: ${text}`);
const hits = [];
for (const f of execFileSync("git", ["ls-files", "-z", "*.html"], { cwd: root, encoding: "utf8", maxBuffer: 1 << 26 }).split("\0").filter(Boolean))
  for (const m of bare(readFileSync(new URL(f, root), "utf8")).match(GLUED) ?? []) hits.push(`${f}: ${m}`);
if (hits.length) { console.error(`بسملة ملصقة بالآية:\n${hits.join("\n")}`); process.exit(1); }
console.log("لا بسملة ملصقة");
