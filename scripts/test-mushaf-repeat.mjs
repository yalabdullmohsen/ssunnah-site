// قواعد رابط «تدرّب على هذا المقطع» كما في MushafRangeLink.swift، وصفحته /mushaf/repeat/.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
await import("../assets/mushaf-repeat.js");
const { parse, describe, ERRORS, TIMES } = globalThis.MushafRepeat;

const html = readFileSync(new URL("../mushaf/repeat/index.html", import.meta.url), "utf8");
const surahs = JSON.parse(/<script type="application\/json" id="surahs">([\s\S]*?)<\/script>/.exec(html)[1]);
const link = (surah, from, to, times) => `?surah=${surah}&from=${from}&to=${to}&times=${times}`;

assert.equal(surahs.length, 114);
assert.deepEqual(TIMES, [1, 3, 5, 7, 10]);
assert.deepEqual(parse(link(2, 1, 5, 3), surahs), { surah: 2, from: 1, to: 5, times: 3 });
assert.deepEqual(parse(link(114, 6, 6, 10) + "&fbclid=x", surahs), { surah: 114, from: 6, to: 6, times: 10 });
surahs.forEach(([, ayat], i) => {
  assert.ok(!parse(link(i + 1, 1, ayat, 1), surahs).error);
  assert.equal(parse(link(i + 1, 1, ayat + 1, 1), surahs).error, ERRORS.ayah);
});
for (const empty of ["", "?", "?utm_source=x"]) assert.equal(parse(empty, surahs), null);

const rejected = {
  malformed: ["?surah=2&from=1&to=5", "?surah=2", link(2, 1, 5, 3) + "&surah=2", link(2, 1, 5, 3) + "&times=3",
    link("", 1, 5, 3), link(2, "-1", 5, 3), link(2, "%2B1", 5, 3), link(2, "1.0", 5, 3), link(2, "١", 5, 3), link(2, 1, "5a", 3),
    link("<img src=x onerror=alert(1)>", 1, 5, 3), link(2, 1, 5, "%3Cscript%3E"), link("9".repeat(30), 1, 5, 3), "?Surah=2&from=1&to=5&times=3"],
  surah: [link(0, 1, 5, 3), link(115, 1, 5, 3)],
  reversed: [link(2, 5, 1, 3)],
  ayah: [link(1, 1, 8, 3), link(1, 0, 5, 3), link(2, 287, 287, 3)],
  times: [link(2, 1, 5, 0), link(2, 1, 5, 2), link(2, 1, 5, 11)],
};
for (const [kind, links] of Object.entries(rejected)) for (const q of links) assert.deepEqual(parse(q, surahs), { error: ERRORS[kind] }, q);

assert.deepEqual(describe({ surah: 2, from: 1, to: 5, times: 3 }, surahs), {
  title: "سورة البقرة", ayahs: "من الآية 1 إلى الآية 5", times: "3 مرات", pages: "من صفحة 2 إلى 49",
  app: "majlisilm://mushaf/repeat?surah=2&from=1&to=5&times=3", page: "/quran/surah-stories/2/",
});
assert.equal(describe({ surah: 1, from: 2, to: 2, times: 1 }, surahs).pages, "صفحة 1");

const js = readFileSync(new URL("../assets/mushaf-repeat.js", import.meta.url), "utf8");
assert.doesNotMatch(js, /innerHTML|insertAdjacentHTML|document\.write|localStorage|sessionStorage|document\.cookie|fetch\(|XMLHttpRequest|sendBeacon|location\.(href|assign|replace)\s*[=(]/);
assert.match(html, /<meta name="robots" content="noindex">/);
assert.doesNotMatch(html, /cloudflareinsights|http-equiv="refresh"/);
assert.doesNotMatch(readFileSync(new URL("../sitemap.xml", import.meta.url), "utf8"), /mushaf\/repeat/);
console.log("رابط تمرين المقطع: القواعد والصفحة سليمة");
