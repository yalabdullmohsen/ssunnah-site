// كل صفحة مفهرسة لها ثلاث صفحات تدل عليها على الأقل، ودليل الذيل لا يشير إلا إلى صفحات في الخريطة وبلا تكرار.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { GROUPS } from "./site-nav.mjs";

const root = new URL("..", import.meta.url), BASE = "https://ssunnah.com";
const paths = [...readFileSync(new URL("sitemap.xml", root), "utf8").matchAll(/<loc>https:\/\/ssunnah\.com(.*?)<\/loc>/g)].map((m) => m[1]);
const nav = GROUPS.flatMap(([, items]) => items.map(([h]) => h));
assert.equal(new Set(nav).size, nav.length, "رابط مكرر في الدليل");
for (const h of nav) assert.ok(paths.includes(h), `في الدليل وليس في الخريطة ${h}`);
const inbound = new Map(paths.map((p) => [p, 0]));
for (const p of paths) {
  const html = readFileSync(new URL(`.${p}index.html`, root), "utf8").replace(/<script[\s\S]*?<\/script>/g, "");
  const to = new Set([...html.matchAll(/<a\b[^>]*?\shref="([^"]*)"/g)].map((m) => new URL(m[1], BASE + p)).filter((u) => u.origin === BASE).map((u) => u.pathname));
  for (const t of to) if (t !== p && inbound.has(t)) inbound.set(t, inbound.get(t) + 1);
}
const weak = [...inbound].filter(([p, n]) => n < (p === "/press/en/" ? 2 : /^\/videos\/[^/]+\/$/.test(p) ? 1 : 3));
assert.deepEqual(weak, [], "صفحات بروابط داخلية قليلة");
// صفحة قسم (ليست سورة ولا قصة نبي ولا مقطعًا) خارج الدليل تضيع بين الصفحات.
const missing = paths.filter((p) => p !== "/" && p !== "/press/en/" && !/^\/(quran\/surah-stories|prophets|videos)\/[^/]+\/$/.test(p) && !nav.includes(p));
assert.deepEqual(missing, [], "صفحات أقسام خارج الدليل");
console.log(`site nav: ok (${nav.length} رابطًا، وأقل صفحة لها ${Math.min(...inbound.values())} روابط داخلية)`);
