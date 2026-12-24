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

// حقول الآيات: حرفيًا، وبرقم السورة والآية.
export const badEvidences = (evidences, quran) =>
  evidences.filter((e) => e.type === "ayah" && e.text &&
    e.text !== Array.from({ length: e.to - e.from + 1 }, (_, i) => quran.verses.get(`${e.surah}:${e.from + i}`)).join(" "))
    .map((e) => `${e.surah}:${e.from}-${e.to}`);
