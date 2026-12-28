#!/usr/bin/env node
// كل آية مقتبسة في الموقع بين ﴿ ﴾ أو { } تطابق المصحف، حروفًا وحركات، وكذلك الآية المشكولة بلا أقواس في قصص الأنبياء.
// يعمل على الصفحات نفسها ونص المصحف في quran.json، فلا يحتاج بيانات التطبيق. الاستعمال: node scripts/check-verses.mjs
import { readFileSync, readdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { badQuotes, badVowels, skeleton, verseWords } from "./verse-match.mjs";
import { VOWELS_OK } from "./tafsir-fixes.mjs";

const ROOT = new URL("..", import.meta.url).pathname;
const verses = new Map(JSON.parse(readFileSync(new URL("quran.json", import.meta.url), "utf8")).surahs
  .flatMap((ayahs, s) => ayahs.map((text, a) => [`${s + 1}:${a + 1}`, text])));
const quran = { verses, whole: skeleton([...verses.values()].join(" ")) }, words = verseWords(quran);

const QUOTED = /\{[^{}]*\}|﴿[^﴾]*﴾|«[^»]*»/g;
const RUN = /(?:[\u0621-\u064A]*[\u064B-\u0653][\u0621-\u0653\u0670]*(?:[ \n]+|(?=[^\u0621-\u0653\u0670]))){3,}/g;
const bare = (t) => t.replace(/[^\u0621-\u064A ]/g, "").trim();
const visible = (html) => html.replace(/<(script|style|head)\b[\s\S]*?<\/\1>/g, "").replace(/<br\s*\/?>/g, " ").replace(/<[^>]+>/g, "");

/** عيوب الآيات في نص. allowed: فروق مقصودة من كلام المفسر. tafsir: نص تفسير، فالكلام المشكول فيه آيات، أما في غيره فقد يكون حديثًا. */
export function verseDefects(text, { allowed = [], tafsir = false } = {}) {
  const ok = new Set(allowed.map(bare));
  const vowels = (t, label) => badVowels(t, words).filter((b) => !ok.has(bare(b.part)))
    .map((b) => `${label}: ${b.diff.map(([a, q, ref]) => `${a} والصواب ${q} (${ref})`).join("، ")}`);
  const loose = !tafsir ? [] : [...text.replace(QUOTED, "\u2016").matchAll(RUN)].map((m) => m[0].trim()).filter((r) => quran.whole.includes(skeleton(r)));
  return [
    ...badQuotes(text, quran).map((q) => `ليست في المصحف بهذا اللفظ: ${q.slice(0, 100)}`),
    ...vowels(text.replace(/﴿([^﴾]*)﴾/g, "{$1}"), "حركة تخالف المصحف"),
    ...vowels(loose.map((r) => `{${r}}`).join(" "), "حركة تخالف المصحف في آية بلا أقواس"),
  ];
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  let quotes = 0;
  const errors = [];
  for (const file of readdirSync(ROOT, { recursive: true }).filter((f) => f.endsWith(".html"))) {
    const text = visible(readFileSync(ROOT + file, "utf8"));
    quotes += [...text.matchAll(/\{[^{}]*\}|﴿[^﴾]*﴾/g)].length;
    for (const d of verseDefects(text, { allowed: VOWELS_OK[file.split("/")[1]], tafsir: file.startsWith("prophets/") })) errors.push(`${file}: ${d}`);
  }
  for (const e of errors) console.error(e);
  console.log(`${quotes} آية مقتبسة، والأخطاء ${errors.length}`);
  process.exit(errors.length || quotes < 1000 ? 1 : 0);
}
