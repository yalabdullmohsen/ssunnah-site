// «شارك الصفحة»: تظهر في صفحات القراءة، وتشارك العنوان المعتمد، ولا تتكرر حيث للصفحة مشاركتها.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
const code = readFileSync(new URL("../assets/pwa.js", import.meta.url), "utf8");

async function run(path, { native = false, clipboard = true } = {}) {
  const placed = [], shared = [], copied = [];
  const make = () => ({ style: {}, on: {}, setAttribute() {}, append(...x) { this.kids = x; }, addEventListener(t, f) { this.on[t] = f; } });
  const document = {
    documentElement: { lang: "ar" }, body: { classList: { contains: () => false } }, getElementById: () => null, querySelectorAll: () => [], createElement: make,
    querySelector: (s) => (s === "main nav.more" ? { before: (x) => placed.push(x) } : s.includes("canonical") ? { href: `https://ssunnah.com${path}` } : s === "h1" ? { textContent: " قصة نوح عليه السلام " } : null),
  };
  const navigator = { userAgent: "iPhone", maxTouchPoints: 5, ...(native && { share: async (x) => shared.push(x) }), ...(clipboard && { clipboard: { writeText: async (x) => copied.push(x) } }) };
  vm.runInNewContext(code, { document, navigator, location: { pathname: path }, addEventListener() {}, matchMedia: () => ({ matches: false }), encodeURIComponent });
  return { row: placed[0], placed, shared, copied };
}
const url = "https://ssunnah.com/prophets/nuh/";
const plain = await run("/prophets/nuh/"), [share, copy, note] = plain.row.kids;
assert.equal(plain.placed.length, 1);
assert.equal(decodeURIComponent(share.href), `https://wa.me/?text=قصة نوح عليه السلام\n${url}`);
copy.on.click(); await null; await null;
assert.deepEqual(plain.copied, [url]); assert.equal(note.textContent, "نُسخ الرابط");
const phone = await run("/prophets/nuh/", { native: true }); let stopped = false;
phone.row.kids[0].on.click({ preventDefault: () => { stopped = true; } });
assert.ok(stopped); assert.equal(phone.shared[0].url, url);
const bare = await run("/prophets/nuh/", { clipboard: false }); bare.row.kids[1].on.click(); assert.equal(bare.row.kids[2].textContent, url);
for (const p of ["/khatma/group/", "/hifz-review/", "/ramadan/", "/lessons/add/"]) assert.equal((await run(p)).placed.length, 0, p);
assert.equal((await run("/ramadan/duas/")).placed.length, 1);
console.log("share: ناجح");
