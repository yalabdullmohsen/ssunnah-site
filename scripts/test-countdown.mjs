// صفحة «كم باقي على رمضان؟»: التواريخ ثابتة ومعروفة، والصفحة موصولة بغيرها.
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";
import { FAQ, LEFT } from "./build-countdown.mjs";
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8"), html = read("ramadan/countdown/index.html");
assert.match(FAQ[0][1], /الإثنين 8 فبراير 2027/);
assert.deepEqual(LEFT[0], ["1 يناير 2027", "38 يومًا"]);
assert.deepEqual(LEFT.at(-1), ["5 فبراير 2027", "3 أيام"]);
assert.equal((html.match(/<tr><th scope="row">/g) ?? []).length, LEFT.length + 29, "صفوف الجدولين");
for (const id of ["ramadan-left", "ramadan-date"]) assert.equal(html.split(`id="${id}"`).length, 2, id);
assert.ok(html.indexOf("/assets/hijri.js") > html.indexOf('id="ramadan-date"'), "السكربت بعد العدّاد");
for (const f of ["sitemap.xml", "index.html", "ramadan/index.html", "hijri/index.html", "llms.txt"]) assert.ok(read(f).includes("/ramadan/countdown/"), f);

assert.match(html, /id="ramadan-left" data-ramadan-year="1448"/);
// Exercise the actual browser script, with a local-clock fixture and only the two countdown nodes.
const source = read("assets/hijri.js");
function run(date, fixed, unavailable = false) {
  const nodes = { "ramadan-left": { textContent: "", getAttribute: (name) => name === "data-ramadan-year" ? fixed : null },
    "ramadan-date": { textContent: "أول رمضان 1448 هـ: الإثنين 8 فبراير 2027 م" } };
  class Clock extends Date { constructor(...args) { super(...(args.length ? args : [new Date(date + "T12:00:00").getTime()])); } }
  vm.runInNewContext(source, { Date: Clock, Intl: unavailable ? { DateTimeFormat() { throw new Error("unsupported"); } } : Intl,
    document: { readyState: "complete", getElementById: (id) => nodes[id] || null }, setInterval() {} });
  return [nodes["ramadan-left"].textContent, nodes["ramadan-date"].textContent];
}
const fixed = html.match(/data-ramadan-year="(\d+)"/)[1], initial = "أول رمضان 1448 هـ: الإثنين 8 فبراير 2027 م";
for (const [date, expected] of [["2027-02-07", "بقي يوم واحد على رمضان 1448 هـ"], ["2027-02-08", "اليوم 1 رمضان 1448 هـ"], ["2027-03-08", "اليوم 29 رمضان 1448 هـ"], ["2027-03-09", "انتهى رمضان 1448 هـ وفق تقويم أم القرى."], ["2028-01-28", "انتهى رمضان 1448 هـ وفق تقويم أم القرى."]])
  assert.deepEqual(run(date, fixed), [expected, initial], date);
assert.match(run("2026-02-18", fixed)[0], /رمضان 1448 هـ$/, "an earlier device date still targets the named year");
assert.match(run("2027-03-09", null)[0], /رمضان 1449 هـ$/, "general countdown still rolls");
assert.deepEqual(run("2027-03-09", fixed, true), ["", initial], "unsupported calendar keeps static date");
