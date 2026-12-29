// صفحة «كم باقي على رمضان؟»: التواريخ ثابتة ومعروفة، والصفحة موصولة بغيرها.
import assert from "node:assert/strict";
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
