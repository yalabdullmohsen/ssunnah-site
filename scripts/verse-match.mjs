// مطابقة اقتباسات القرآن في المحتوى بنص المصحف المحمي في التطبيق (quran/surah-NNN.json، مصدره Tanzil).
// التطبيع للرسم فقط: هيكل الحروف بلا حركات ولا ألفات ولا همزات، مع فروق الرسم العثماني عن الإملائي.
import { readFileSync } from "node:fs";
import { join } from "node:path";

function word(w) {
  let t = w
    .replace(/[ىي][\u064B-\u065F]*\u06DF/g, "") // ياء صامتة
    .replace(/\u0647\u0650\u06E6\u0645/g, "هيم") // إبرهۦم
    .replace(/\u0635\u0652?\u06DC/g, "س")
    .replace(/\u06E7/g, "ي").replace(/\u06E8/g, "ن").replace(/\u0671/g, "ا")
    .replace(/[^\u0621-\u064A\u0670]/g, "").replace(/\u0640/g, "");
  t = t.replace(/(صل|زك|حي|نج|مشك|من|غد|رب)و\u0670/g, "$1ا")
    .replace(/^(و|ف)?ر[أء][ىا]\u0670?$/, "$1ر").replace("أقصى", "أقصا").replace("تراءى", "تراءا")
    .replace(/ى\u0670(?=.)/g, "").replace(/\u0670/g, "");
  return t.replace(/[اأإآءؤئ]/g, "").replace(/ى/g, "ي").replace(/ة/g, "ه");
}
export const skeleton = (text) =>
  text.split(/\s+/).map(word).join("")
    .replace(/غيبت/g, "غيبه").replace(/رأي|رءي/g, "ر")
    .replace(/ي+/g, "ي").replace(/و+/g, "و").replace(/ل+/g, "ل");

export function loadQuran(dir) {
  const verses = new Map();
  const all = [];
  for (let s = 1; s <= 114; s++)
    for (const a of JSON.parse(readFileSync(join(dir, `quran/surah-${String(s).padStart(3, "0")}.json`), "utf8")).ayahs) {
      verses.set(`${s}:${a.numberInSurah}`, a.text);
      all.push(a.text);
    }
  return { verses, whole: skeleton(all.join(" ")) };
}

// كل ما بين { } أو ﴿ ﴾ يجب أن يوجد في المصحف.
export const badQuotes = (text, quran) =>
  [...text.matchAll(/\{([^{}]*)\}|﴿([^﴿﴾]*)﴾/g)]
    .flatMap((m) => (m[1] ?? m[2]).split(/\.\.+|…|\*/))
    .map((f) => f.trim())
    .filter((f) => skeleton(f) && !quran.whole.includes(skeleton(f)));

/** البسملة ليست من الآية الأولى إلا في الفاتحة، ونص المصحف في بيانات التطبيق يلصقها بها. */
const M = "[\\u064B-\\u065F\\u0670]*", letters = (w) => [...w].join(M) + M;
const BASMALA = new RegExp(`^(?:${letters("بسم")} ${letters("ٱلله")} )?${letters("ٱلرحمن")} ${letters("ٱلرحيم")} (?=\\S)`);
export const noBasmala = (text) => text.replace(BASMALA, "");
const verseText = (e, text) => (e.surah > 1 && e.from === 1 ? noBasmala(text) : text);

// حقول الآيات: حرفيًا، وبرقم السورة والآية.
export const badEvidences = (evidences, quran) =>
  evidences.filter((e) => e.type === "ayah" && e.text &&
    verseText(e, e.text) !== verseText(e, Array.from({ length: e.to - e.from + 1 }, (_, i) => quran.verses.get(`${e.surah}:${e.from + i}`)).join(" ")))
    .map((e) => `${e.surah}:${e.from}-${e.to}`);

// حركات الآيات المقتبسة داخل التفسير: skeleton لا يرى الحركات، فمرّ عليه «تُوعَدُونَ» مكان ﴿تُوعِدُونَ﴾.
const VOWEL = { "\u064E": "a", "\u064F": "u", "\u0650": "i", "\u064B": "A", "\u0657": "A", "\u08F0": "A", "\u064C": "U", "\u065E": "U", "\u08F1": "U", "\u064D": "I", "\u0656": "I", "\u08F2": "I" };
const vowels = (w) => [...w.replace(/آ/g, "ا\u064E")].map((c) => VOWEL[c] ?? "").join("");
const wordsOf = (t) => t.replace(/(^|\s)(و?يا|ها) (?=[\u0621-\u064A])/g, "$1$2").replace(/(^|\s)((?:و\u064E?)?يَا|هَا) (?=\S)/g, "$1$2").split(/\s+/).filter((w) => /[\u0621-\u064A]/.test(w));
const key = (w) => word(w).replace(/ي+/g, "ي").replace(/و+/g, "و").replace(/ل+/g, "ل");

export function verseWords(quran) {
  const all = [], at = new Map();
  for (const [ref, text] of quran.verses) {
    const clean = ref.endsWith(":1") && !/^(1|9):/.test(ref) ? text.split(/\s+/).slice(4).join(" ") : text;
    for (const w of wordsOf(clean)) { const k = key(w); (at.get(k) ?? at.set(k, []).get(k)).push(all.length); all.push({ ref, w, k, v: vowels(w) }); }
  }
  return { all, at };
}
/** الكلمات التي تخالف حركاتها المصحف في الاقتباسات بين { }. refs: آيات القسم، ويُقدَّم موضعها على غيره. */
export function badVowels(text, qw, refs) {
  const bad = [];
  for (const [, inner] of text.matchAll(/\{([^{}]*)\}/g)) for (const part of inner.split(/\.\.+|…|\*/)) {
    const ws = wordsOf(part);
    if (!ws.length || !/[\u064E-\u0650]/.test(part)) continue;
    const ks = ws.map(key);
    let best = null, bestIn = null;
    // الكلمة الأولى قد يُحذف منها حرف العطف
    const starts = [[ks[0], 0], ["و" + ks[0], 1], ["ف" + ks[0], 1]].flatMap(([k, cut]) => (qw.at.get(k) ?? []).map((i) => [i, cut]));
    for (const [i, cut] of starts) {
      if (!ks.every((k, j) => j === 0 || qw.all[i + j]?.k === k)) continue;
      const diff = ws.filter((w, j) => { const q = qw.all[i + j].v; return vowels(w) !== (j === 0 && cut ? q.slice(1) : q); }).map((w) => [w, qw.all[i + ws.indexOf(w)].w, qw.all[i].ref]);
      if (!best || diff.length < best.length) best = diff;
      if (refs?.has(qw.all[i].ref) && (!bestIn || diff.length < bestIn.length)) bestIn = diff;
    }
    const d = bestIn ?? best;
    if (d?.length) bad.push({ part: part.trim(), diff: d });
  }
  return bad;
}
