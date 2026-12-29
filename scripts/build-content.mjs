#!/usr/bin/env node
// مولّد صفحات المحتوى الثابتة. الاستعمال: node scripts/build-content.mjs <مجلد app/ios/Data>
// المدخل هو تصدير التطبيق المحجوبة عناصرُه سلفًا. الناتج حتمي: لا تواريخ ولا عشوائية.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { BEACON } from "./analytics.mjs";
import { stamp } from "./partner-link.mjs";
import { execFileSync } from "node:child_process";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { loadQuran, badQuotes, badEvidences, skeleton, noBasmala } from "./verse-match.mjs";
import { buildDiscovery } from "./build-discovery.mjs";
import { buildMushaf, where, whereSection } from "./build-mushaf.mjs";
import { buildAdhkar } from "./build-adhkar.mjs";
import { ungraded } from "./grades.mjs";
import { fixTafsir, braceVerses } from "./tafsir-fixes.mjs";
import { MAQASID, maqsudSection } from "./surah-maqasid.mjs";
import { asbabSection, surahTitle } from "./surah-asbab.mjs";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const BASE = "https://ssunnah.com";
const APP = "https://apps.apple.com/app/id6791255718";

// أسطر قالبية آلية في «الدروس» لا تصح نسبتها إلى التفسير المذكور مصدرًا: تُحذف كاملة ولا يُعدَّل نص.
const TEMPLATED = [
  /^العمل بمحور «.+» كما تقصده سورة .+$/,
  /^تدبّر موضوع «.+» في سياقه القرآني$/,
  /^استحضار مقصد «.+» في السلوك والدعوة$/,
  /^تدبّر أحكام .+ في سياقها$/,
  /^العمل بما يظهر من الأوامر والنواهي$/,
  /^استحضار مقاصد التشريع لا مجرد الصور$/,
];
// دروس حُذفت من الموقع لأنها غير دقيقة وبلا مصدر، وما زالت في بيانات التطبيق: رقم السورة ثم النص كما هو.
export const LESSONS_HELD = { 112: ["الإخلاص يعدل كثيراً من العمل"] };
export const lessonsOf = (s) => s.lessons.filter((l) => !TEMPLATED.some((r) => r.test(l.trim())) && !LESSONS_HELD[s.number]?.includes(l.trim()));
export const QUIZ_FILE = "quiz/منقول_من_الأسئلة-edu.json";
const QUIZ_SECTIONS = ["العقيدة", "القرآن", "التفسير", "علوم القرآن", "السيرة", "الأنبياء", "الصحابة", "الحديث", "الآداب", "الأخلاق", "الأذكار", "التاريخ"];
const QUIZ_COUNT = 21;
const FIQH = ["الفقه", "الصلاة", "الصيام", "الطهارة", "الحج", "الزكاة"];
// أسئلة استُبعدت بالقراءة واحدًا واحدًا، ولا يلتقطها فحص آلي. لا يُصلَح نصها هنا بل في بيانات التطبيق.
export const QUIZ_HELD = {
  "seed-qa-1783": "مرجع عام («كتب الاعتقاد») بدل الدليل",
  "seed-qa-396": "«قال تعالى» بلا نص الآية",
  "seed-qa-547": "رقم النسائي 9928 لم يُتحقق منه",
  "seed-qa-493": "الجواب متناقض: «ثوابهما واحد» ثم تفضيل أحدهما",
  "seed-qa-541": "التقييد بـ«قبل النوم» ليس في الحديث المذكور مرجعًا",
  "seed-qa-205": "«وقالها أيضًا لجعفر» ثم يذكر لفظًا آخر",
  "seed-qa-282": "مكرر لـ seed-qa-298 (حكم الكذب)",
  "seed-qa-477": "مرجع «الترمذي 2390» لا يوافق حديث «تهادوا تحابوا»",
  "seed-qa-257": "ينسب الذكر 33 مرة بعد الصلاة إلى حديث لا يدل عليه",
  "seed-qa-511": "مرجع «مسلم 93» للفظ «آمنوا بالقدر خيره وشره» لا يوافقه (حديث جبريل: مسلم 8)",
  "seed-qa-395": "عبارة مختلة: «فضل أسرى بدر وأثر فدائهم»",
  "seed-qa-480": "حكمان متناقضان في مصافحة المرأة الأجنبية",
  "seed-qa-481": "«وأثقلها في الميزان» دعوى لا يسندها الحديث المذكور",
  "seed-qa-515": "الجواب عن «قبل النوم» والحديث المستشهد به في الصباح والمساء",
  "seed-qa-314": "حكم فقهي (أبواب الفقه خارج الصفحة)",
};
const BROKEN_ANSWER = [
  ["عبارة عامة بدل الدليل", /ثابتة? في [^.]{0,80}المعتمدة|أجمع عليها أهل السنة والجماعة في كتب|المأثورة في الكتاب والسنة عند أهل العلم/],
  ["نص آية مفقود", /نص الآية \(Tanzil\): \(|قال تعالى — [^«﴿{]*: [٠-٩0-9]+[^«﴿{]*$/],
  ["قوسان فارغان", /\(\s*\)|«\s*»|﴿\s*﴾|\{\s*\}/],
];
// مرجع قرآني في الجواب لا يظهر في حقل المرجع = مرجعان متعارضان.
const ayahRefs = (text, names) =>
  [...text.matchAll(/([\u0621-\u064A]+(?: [\u0621-\u064A]+)?): ([٠-٩0-9]+)/g)]
    .map(([, n, a]) => [names.find((x) => n === x || n.endsWith(` ${x}`)), a.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d))])
    .filter(([n]) => n).map((r) => r.join(":"));
export function quizDefect(q, names, quran) {
  if (QUIZ_HELD[q.id]) return QUIZ_HELD[q.id];
  const text = [q.answer, q.explanation].filter(Boolean).join("\n");
  for (const [why, re] of BROKEN_ANSWER) if ([q.answer, q.explanation].some((t) => t && re.test(t))) return why;
  const cited = ayahRefs(q.reference, names);
  if (cited.length && ayahRefs(text, names).some((r) => !cited.includes(r))) return "مرجعان متعارضان";
  if (badQuotes(text, quran).length) return "اقتباس لا يطابق المصحف";
}

// تحدي «أكمل الآية» من بنك التطبيق كما هو: سؤال موثق، خياراته الأربعة مختلفة، والآية المركبة من السؤال والجواب تطابق نص المصحف.
export const CHALLENGE = ["quiz-ayah-101-4", "quiz-ayah-113-5", "quiz-ayah-114-5"];
function loadChallenge(j, quran, names) {
  const all = [1, 2, 3, 4, 5, 6, 7].flatMap((n) => j(`knowledge/quiz/batch-00${n}.json`).items);
  return CHALLENGE.map((id, i) => {
    const q = all.find((x) => x.id === id), options = q?.meta.options.map((o) => o.trim()), [s, a] = (q?.evidences[0]?.ref ?? ":").split(":").map(Number);
    const stem = q?.body.match(/^أكمل: (.+) …/)?.[1];
    // علامات الضبط والوقف الصغيرة لا يرسمها خط الموقع بدقة، فلا تُختار آية فيها
    if (q?.review_status !== "verified" || !stem || /[\u06D6-\u06ED]/.test(stem + options.join("")) || new Set(options).size !== 4 || badQuotes(`﴿${stem} ${q.meta.correct}﴾`, quran).length || q.evidences[0].text.trim() !== `${stem} ${q.meta.correct}`)
      throw new Error(`سؤال التحدي ${id} لا يصلح للنشر`);
    options.forEach((o, k) => { options[k] = noBasmala(o); });
    const c = options.indexOf(q.meta.correct), at = (i * 2 + 1) % 4;   // موضع ثابت متغيّر بين الأسئلة، فالبناء حتمي
    [options[c], options[at]] = [options[at], options[c]];
    return { id, stem, options, correct: at, ref: `سورة ${names[s - 1]}، الآية ${a}` };
  });
}
const challengeHtml = (qs) => `<style>#challenge{margin-bottom:24px}#challenge .btn{border:0;font:inherit;font-weight:700}.opt{display:block;width:100%;min-height:48px;margin:8px 0;padding:8px 16px;border:1px solid var(--line,#cfd8cf);border-radius:12px;background:transparent;color:inherit;font:inherit;font-size:1.15rem;line-height:2.1;text-align:start;cursor:pointer}.opt:disabled{cursor:default;opacity:1}.opt.ok{border:2px solid #2f7d5b}.opt.no{border:2px dashed #a3472f}</style>
<section class="card" id="challenge" data-set="${CHALLENGE.join(",")}" hidden aria-labelledby="challenge-h"><h2 id="challenge-h">تحدي 3 أسئلة: أكمل الآية</h2>
${qs.map((q, i) => `<div data-q="${q.correct}"><h3 tabindex="-1">السؤال ${i + 1} من ${qs.length}</h3><p class="ayah">${esc(q.stem)} …</p>${q.options.map((o) => `<button type="button" class="opt" data-o>${esc(o)}</button>`).join("")}<div data-fb role="status" hidden><p data-v></p><p class="src">المرجع: ${esc(q.ref)}</p><button type="button" class="btn" data-next>${i + 1 < qs.length ? "السؤال التالي" : "النتيجة"}</button></div></div>`).join("\n")}
<div data-end hidden><h3 tabindex="-1">انتهى التحدي</h3><p data-s></p><p class="src">النتيجة في هذه الصفحة فقط، ولا تنتقل إلى التطبيق.</p><button type="button" class="btn" data-again>أعد التحدي</button> <a href="/game/">أسئلة أكثر في لعبة سُنّة</a></div>
</section><!--challenge:end-->
<script src="/assets/quiz-challenge.js"></script>
`;

// تصحيحات بالحرف لنصوص سُجّل خطؤها لبيانات التطبيق. يُحذف السطر حين تصل البيانات مصححة، وغيابُ النص القديم لا يضر.
const SOME = ["مواضع ذكره في القرآن", "من مواضع ذكره في القرآن"];
export const FIXES = {
  // الآية «وإلى مدين أخاهم شعيبًا»؛ و«أخيهم» وصف له لا اسم لقومه.
  shuayb: [["شعيب عليه السلام نبي مدين، أرسله الله إلى «أخيهم» (الأعراف ٨٥)، يدعوهم", "شعيب عليه السلام نبي مدين، أرسله الله إلى قومه، قال تعالى: ﴿وَإِلَىٰ مَدْيَنَ أَخَاهُمْ شُعَيْبًا﴾ (الأعراف ٨٥)، يدعوهم"]],
  // الضمير في الصافات ٧٧ لنوح: «ذريته هم الباقين»، لا ذرية من حُمل معه.
  nuh: [SOME,
    ["فصارت ذرية من حمل معه هي الباقية (الصافات ٧٧)", "وجعل ذريته هم الباقين، قال تعالى: ﴿وَجَعَلْنَا ذُرِّيَّتَهُ هُمُ الْبَاقِينَ﴾ (الصافات ٧٧)"],
    ["سورة الصافات، الآيات 75 إلى 76", "سورة الصافات، الآيات 75 إلى 77"]],
  // لفظ الآية «حاجّك» والواو من كلام المفسر.
  isa: [["{ وحاجك }", "و{ حاجك }"], SOME,
    ["شَيْئًا فًريًّا", "شَيْئًا فَرِيًّا"],
    // الجمل المعترضة في كلام السعدي بين فاصلتين بدل الشرطتين، بلا تغيير كلمة.
    [" - خصوصا مع اجتماع الدواعي، وعدم المانع - ", "، خصوصا مع اجتماع الدواعي، وعدم المانع، "],
    [" - في الغالب - ", "، في الغالب، "],
    [" - بحسب ما قام بقلوبهم - ", "، بحسب ما قام بقلوبهم، "],
    [" -بعد موسى- ", "، بعد موسى، "],
    [" -إن كفروا- ", "، إن كفروا، "],
    // الحديثان بتشكيلهما من صحيح البخاري 3443 (السلطانية 4/167) وصحيح مسلم 2365.
    ["«أنا أولى الناس بعيسى ابن مريم في الدنيا والآخرة، والأنبياء إخوة لعلّات، أمهاتهم شتى ودينهم واحد»", "«أَنَا أَوْلَى النَّاسِ بِعِيسَى ابْنِ مَرْيَمَ فِي الدُّنْيَا وَالْآخِرَةِ، وَالْأَنْبِيَاءُ إِخْوَةٌ لِعَلَّاتٍ، أُمَّهَاتُهُمْ شَتَّى وَدِينُهُمْ وَاحِدٌ»"],
    ["«ليس بيني وبينه نبي» (صحيح مسلم، كتاب الفضائل)", "«وَلَيْسَ بَيْنِي وَبَيْنَهُ نَبِيٌّ» (مسلم ٢٣٦٥)"],
    ["كتاب الفضائل، باب فضائل عيسى عليه السلام", "حديث رقم 2365"],
    // السعدي نفسه يذكر الخلاف في نزولها، فالملخص بلفظ الآية (المائدة ١١٤ و١١٥).
    ["فاستجاب الله دعاءه.", "فدعا عيسى ربه، فقال الله: ﴿إِنِّي مُنَزِّلُهَا عَلَيْكُمْ﴾ (المائدة ١١٥)."],
    // بقية الفقرة في تعداد أفعال أخرى لأهل الكتاب، وليست من قصة عيسى عليه السلام.
    [/ وادعائهم أن قلوبهم غلف.*/g, ""]],
  // القائمة في هذه الصفحات لا تستوعب كل المواضع.
  ...Object.fromEntries(["dawud", "harun", "hud", "ibrahim", "ismail", "lut", "musa", "salih", "yaqub"].map((k) => [k, [SOME]])),
  // رقم الحديث بدل اسم الكتاب.
  ismail: [SOME, ["كتاب الفضائل، باب فضل نسب النبي ﷺ", "حديث رقم 2276"]],
  muhammad: [["كتاب الفضائل، باب فضل نسب النبي ﷺ", "حديث رقم 2276"]],
  // ترقيم عبد الباقي: حديث الاستخارة 1162 (فتح الباري 3/48، والطبعة السلطانية)، و1166 حديث آخر.
  "seed-qa-258": [["صحيح البخاري: 1166", "صحيح البخاري: 1162"]],
  // موضع الآية بجانب نصها.
  "seed-qa-255": [["عَن مَّوَاضِعِهِ﴾.", "عَن مَّوَاضِعِهِ﴾ (النساء: 46)."]],
  // شرح هو رقم آية وحده، والمرجع مذكور في موضعه.
  "seed-qa-393": [[/^التوبة: 40$/g, ""]],
  // الجمهور على جواز الشرب قائمًا (فتح الباري 10/82 عن المازري)؛ ولفظ مسلم 2734 «أو يشرب».
  "seed-qa-479": [
    ["ويُكره الشرب قائماً عند جمهور العلماء.", "والأولى الشرب قاعدًا لثبوت النهي عن الشرب قائمًا، وجمهور العلماء على جوازه."],
    ["فيحمده عليها، ويشرب الشربة", "فيحمده عليها، أو يشرب الشربة"],
    ["مسلم 2734، أبو داود 3763", "مسلم 2734، فتح الباري 10/82، أبو داود 3763"]],
  // لفظ الترمذي 1899، وقد قال عن الموقوف: وهذا أصح.
  "seed-qa-520": [["وقال ﷺ: «رضا الله في رضا الوالد». رواه الترمذي (1899) وصححه الألباني.", "وروى الترمذي (1899) عن عبد الله بن عمرو رضي الله عنهما عن النبي ﷺ: «رضى الرب في رضى الوالد، وسخط الرب في سخط الوالد»، وصححه الألباني، ورجّح الترمذي أنه من كلام عبد الله بن عمرو."]],
  // صحيح مسلم 2137: باء الجر مكسورة في الطبعتين التركية وعبد الباقي، والفتح خطأ في النسخة الرقمية.
  "صحيح مسلم (2137)": [["بَأَيِّهِنَّ", "بِأَيِّهِنَّ"]],
  // صحيح البخاري 110 بلفظه؛ و«كذاب» اسم أنّ.
  "seed-qa-458": [["أن في سنده كذاب معروف", "أن في سنده كذابًا معروفًا"], ["«من كذب عليّ متعمداً فليتبوأ مقعده من النار»", "«وَمَنْ كَذَبَ عَلَيَّ مُتَعَمِّدًا فَلْيَتَبَوَّأْ مَقْعَدَهُ مِنَ النَّارِ»"]],
  // صحيح مسلم 2607 و2605، وشرح النووي 16/158.
  "seed-qa-298": [["(وإياكم والكذب؛ فإن الكذب يهدي إلى الفجور، وإن الفجور يهدي إلى النار)", "«وَإِيَّاكُمْ وَالْكَذِبَ، فَإِنَّ الْكَذِبَ يَهْدِي إِلَى الْفُجُورِ، وَإِنَّ الْفُجُورَ يَهْدِي إِلَى النَّارِ»"],
    ["ويُستثنى منه الكذب لإصلاح ذات البين، ولإنقاذ حياة، وللحرب.", "وجاءت الرخصة في الإصلاح بين الناس، والحرب، وحديث الزوجين أحدهما للآخر (مسلم 2605)، ونقل النووي عن العلماء أنه لا خلاف في الكذب لإخفاء رجل يطلبه ظالم ليقتله (شرح مسلم 16/158)."]],
  // مراجعة نصوص السور: ما لا يوافق السورة أو لفظ الحديث أو من رواه.
  "surah-1": [["«لم تنزل في التوراة ولا في الإنجيل ولا في الزبور ولا في الفرقان مثلها، وهي السبع المثاني والقرآن العظيم» — رواه الترمذي", "«وَالَّذِي نَفْسِي بِيَدِهِ مَا أُنْزِلَتْ فِي التَّوْرَاةِ وَلاَ فِي الإِنْجِيلِ وَلاَ فِي الزَّبُورِ وَلاَ فِي الْفُرْقَانِ مِثْلُهَا، وَإِنَّهَا سَبْعٌ مِنَ الْمَثَانِي وَالْقُرْآنُ الْعَظِيمُ الَّذِي أُعْطِيتُهُ»، رواه الترمذي (2875)"]],
  "surah-3": [["لأنها تذكر قصة آل عمران، وهم والدا مريم وعيسى وزكريا ويحيى.", "لذكر آل عمران فيها، وهم أهل بيت مريم ابنة عمران عليها السلام."],
    ["«اقرؤوا الزهراوين: البقرة وسورة آل عمران؛ فإنهما يأتيان يوم القيامة كأنهما غمامتان أو فرقان من طير صوافّ تحاجّان عن صاحبهما» — رواه مسلم", "«اقْرَءُوا الزَّهْرَاوَيْنِ الْبَقَرَةَ وَسُورَةَ آلِ عِمْرَانَ، فَإِنَّهُمَا تَأْتِيَانِ يَوْمَ الْقِيَامَةِ كَأَنَّهُمَا غَمَامَتَانِ، أَوْ كَأَنَّهُمَا غَيَايَتَانِ، أَوْ كَأَنَّهُمَا فِرْقَانِ مِنْ طَيْرٍ صَوَافَّ، تُحَاجَّانِ عَنْ أَصْحَابِهِمَا»، رواه مسلم (804)"]],
  "surah-9": [["قصة ثلاثة الذين", "قصة الثلاثة الذين"]],
  // موسى في هود 17 و96 و110، ولا ذكر للتيه فيها.
  "surah-11": [["قصة موسى والتيه", "قصة موسى مع فرعون مختصرة"]],
  // بناء البيت في البقرة 127، لا في سورة إبراهيم.
  "surah-14": [[" ودعائه لأهل مكة وبنائه الكعبة.", " ودعائه لأهل مكة."]],
  "surah-18": [["البارزة فيها — ولها فضل خاص يوم الجمعة.", "البارزة فيها."], ["قصة ذو القرنين والسد بين يأجوج ومأجوج", "قصة ذي القرنين وبناء السد دون يأجوج ومأجوج"],
    ["«من قرأ العشر آيات الأولى من الكهف عُصم من الدجال» — رواه مسلم.", "«مَنْ حَفِظَ عَشْرَ آيَاتٍ مِنْ أَوَّلِ سُورَةِ الْكَهْفِ عُصِمَ مِنَ الدَّجَّالِ»، رواه مسلم (809)."]],
  // محاجّة الملك في البقرة 258.
  "surah-21": [["ومحاجّة الملك", "ومحاجّة قومه"]],
  // السعدي (ص 614): صاحب مدين ليس شعيبًا النبي، وشعيب غير مذكور في السورة.
  "surah-28": [["موسى في التابوت، فرعون وقارون، شعيب.", "موسى في التابوت، وفرعون، وصاحب مدين، وقارون."]],
  "surah-41": [["وتُسمى أيضاً سجدة", "وتُسمى أيضاً حم السجدة"]],
  // الشورى 38 ليست من الآيات التي قيل إنها مدنية (الماوردي 5/191، القرطبي 16/1).
  "surah-42": [["من صفات المؤمنين، وهي آية مدنية في سورة مكية.", "من صفات المؤمنين."]],
  "surah-46": [["في أحقاف", "في الأحقاف"]],
  "surah-47": [["في أول ربعها", "في الآية الثانية منها"]],
  "surah-67": [["«إن سورة في القرآن ثلاثون آية شفعت لرجل حتى غُفر له وهي سورة تبارك» — رواه الترمذي وأبو داود", "«إِنَّ سُورَةً مِنَ الْقُرْآنِ ثَلاَثُونَ آيَةً شَفَعَتْ لِرَجُلٍ حَتَّى غُفِرَ لَهُ، وَهِيَ سُورَةُ تَبَارَكَ الَّذِي بِيَدِهِ الْمُلْكُ»، رواه الترمذي (2891) وحسّنه، ورواه أبو داود (1400) بنحوه"]],
  // المدة في العنكبوت 14.
  "surah-71": [[" ألف سنة إلا خمسين عاماً", ""]],
  "surah-93": [["واللينل", "والليل"]],
  "surah-109": [["رواه الترمذي", "رواه الترمذي (2894) وقال: حديث غريب"]],
  "surah-113": [["«تعوّذ بهما فما تعوّذ متعوّذ بمثلهما» — رواه النسائي والحاكم", "«يَا عُقْبَةُ تَعَوَّذْ بِهِمَا فَمَا تَعَوَّذَ مُتَعَوِّذٌ بِمِثْلِهِمَا»، رواه أبو داود (1463)"]],
  "surah-114": [["من المعوذتين المستحبة قراءتهما عند النوم وبعد الصلاة — رواه البخاري وغيره.", "كان ﷺ يقرأ المعوذتين مع سورة الإخلاص إذا أوى إلى فراشه كل ليلة، رواه البخاري (5017). وأمر عقبة بن عامر رضي الله عنه أن يقرأ بالمعوذات دبر كل صلاة، رواه أبو داود (1523)."]],
};
// فضل الأذكار: ترقيم الطبعة المقابَلة وسياق الرواية (قرار المالك 28-12). الحروف والحركات من البيانات، ولا يُضاف هنا إلا الترقيم.
export const FADL_TEXT = {
  "fadl-01": { text: "مَنْ قَالَ سُبْحَانَ اللَّهِ وَبِحَمْدِهِ فِي يَوْمٍ مِائَةَ مَرَّةٍ، حُطَّتْ خَطَايَاهُ وَإِنْ كَانَتْ مِثْلَ زَبَدِ الْبَحْرِ." },
  "fadl-02": { text: "كَلِمَتَانِ خَفِيفَتَانِ عَلَى اللِّسَانِ، ثَقِيلَتَانِ فِي الْمِيزَانِ، حَبِيبَتَانِ إِلَى الرَّحْمَنِ: سُبْحَانَ اللَّهِ الْعَظِيمِ، سُبْحَانَ اللَّهِ وَبِحَمْدِهِ." },
  "fadl-03": { note: "زيادة «إِلَيْهِ» من طبعة البغا لصحيح البخاري (5948)، وليست في الطبعة السلطانية (6307)." },
  "fadl-06": { text: "لأَنْ أَقُولَ: سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلاَ إِلَهَ إِلاَّ اللَّهُ، وَاللَّهُ أَكْبَرُ أَحَبُّ إِلَيَّ مِمَّا طَلَعَتْ عَلَيْهِ الشَّمْسُ" },
  "fadl-08": { text: "إِنَّ اللَّهَ لَيَرْضَى عَنِ الْعَبْدِ أَنْ يَأْكُلَ الأَكْلَةَ فَيَحْمَدَهُ عَلَيْهَا، أَوْ يَشْرَبَ الشَّرْبَةَ فَيَحْمَدَهُ عَلَيْهَا" },
  "fadl-09": { note: "رواية أبي ذر رضي الله عنه، وفيها أن النبي ﷺ ابتدأه فقال: «أَلَا أُخْبِرُكَ بِأَحَبِّ الْكَلَامِ إِلَى اللَّهِ؟»." },
  "fadl-10": { text: "مَا اصْطَفَى اللَّهُ لِمَلاَئِكَتِهِ، أَوْ لِعِبَادِهِ سُبْحَانَ اللَّهِ وَبِحَمْدِهِ", note: "رواية أبي ذر رضي الله عنه، وهذا اللفظ جواب سؤال: «أَيُّ الْكَلَامِ أَفْضَلُ؟»." },
  "fadl-11": { text: "مَنْ قَالَ حِينَ يُصْبِحُ وَحِينَ يُمْسِي سُبْحَانَ اللَّهِ وَبِحَمْدِهِ مِائَةَ مَرَّةٍ لَمْ يَأْتِ أَحَدٌ يَوْمَ الْقِيَامَةِ بِأَفْضَلَ مِمَّا جَاءَ بِهِ، إِلاَّ أَحَدٌ قَالَ مِثْلَ مَا قَالَ، أَوْ زَادَ عَلَيْهِ" },
  "fadl-12": { text: "أَحَبُّ الْكَلاَمِ إِلَى اللَّهِ أَرْبَعٌ: سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلاَ إِلَهَ إِلاَّ اللَّهُ، وَاللَّهُ أَكْبَرُ، لاَ يَضُرُّكَ بِأَيِّهِنَّ بَدَأْتَ", note: "مقتطف من حديث أطول رواه سمرة بن جندب رضي الله عنه، وبقيته في النهي عن تسمية الغلام بأسماء معيّنة." },
};
// ترقيمٌ فقط: إن تغيّرت كلمة في البيانات توقف التوليد بدل أن يحلّ نصنا محل الجديد.
const unpunctuated = (t) => t.replace(/[\s.،:«»؟]+/g, "");
export function fadlFinal(x) {
  const { text = x.fadl, note } = FADL_TEXT[x.id] ?? {};
  if (unpunctuated(text) !== unpunctuated(x.fadl)) throw new Error(`نص ${x.id} تغيّر في البيانات: راجع FADL_TEXT`);
  return { ...x, fadl: text, note };
}
// النسخة الرقمية للصحيحين تكتب ياء المتكلم المشددة ألفًا مقصورة (عَلَىَّ، إِلَىَّ).
const yaa = (t) => t.replaceAll("ى\u064E\u0651", "ي\u064E\u0651").replaceAll("ى\u0651\u064E", "ي\u0651\u064E");
export const fixed = (id, text) => (typeof text === "string" ? (FIXES[id] ?? []).reduce((t, [from, to]) => (to && t.includes(to) ? t : t.replaceAll(from, () => to)), yaa(text)) : text);

// الشرطة في كلام المفسر علامة ترقيم من الناشر: تصير فاصلة، ولا تتغير كلمة.
const undash = (s) => s.replace(/\s*[-–—]+\s*(?=[:،.؟])/g, "").replace(/([:،])\s*[-–—]+\s*/g, "$1 ").replace(/\s+[-–—]+\s*|\s*[-–—]+\s+/g, "، ");
// علامات ترقيم لاتينية في النسخة الرقمية من التفسير تصير عربية: ، و« ». وعلامة تنصيص بلا قرين تُحذف، ولا تتغير كلمة.
const quotes = (line) => {
  let out = "", open = -1;
  for (let i = 0; i < line.length; i++) {
    if (line[i] !== '"') { out += line[i]; continue; }
    if (open >= 0) { out += "»"; open = -1; } else if (i === 0 || /[\s:(و]/.test(line[i - 1])) { open = out.length; out += (line[i - 1] === "و" && /أو$|معنى و$/.test(line.slice(0, i)) ? " " : "") + "«"; if (out[out.length - 1] === "«") open = out.length - 1; }
  }
  return open >= 0 ? out.slice(0, open) + out.slice(open + 1) : out;
};
const punct = (s) => s.split("\n").map((l) => quotes(l.replace(/\{[^{}]*\}/g, (v) => v.replaceAll('"', "")))).join("\n")
  .replace(/«[ \u00A0]+/g, "«").replace(/[ \u00A0]+»/g, "»").replace(/[,;]/g, "،").replace(/[ \u00A0]+(?=[،؛؟.:](?!\.))/g, "").replace(/([،؛؟])(?=[\u0621-\u064A«{])/g, "$1 ").replace(/ {2,}/g, " ");
// آثار نقل ظاهرة في نص التفسير: شرطة قبل علامة التنصيص، وسكون منفصل عن حرفه، ونقطة بعد فاصلة أو استفهام.
export const tidy = (s) => punct(undash(s).replaceAll('\\"', '"')).replace(/ \u0652/g, "").replace(/،\s*\.(?!\.)/g, ".").replace(/؟\.(?!\.)/g, "؟").replace(/([\u0621-\u0652}»\]]\.)(?=[\u0621-\u064A{])/g, "$1 ");
// فقرة من التفسير تكررت بنصها داخل فقرة مجاورة أطول منها: تبقى الأطول وحدها، ولا يسقط من النص شيء.
const letters = (s) => s.replace(/[^ء-ي ]/g, "").replace(/\s+/g, " ").trim();
export const dedupe = (body) => {
  const lines = body.split("\n"), keys = lines.map(letters);
  const inside = (i, j) => keys[j] && keys[j].includes(keys[i]) && (keys[j] !== keys[i] || j < i);
  return lines.filter((_, i) => keys[i].length <= 60 || ![i - 2, i - 1, i + 1, i + 2].some((j) => inside(i, j))).join("\n");
};

export function load(dir) {
  const j = (f) => JSON.parse(readFileSync(join(dir, f), "utf8"));
  const surahs = j("quran/surah-stories.json").filter((s) => s.source && s.namingReason);
  const quran = loadQuran(dir);
  const names = surahs.map((s) => s.name);
  for (const s of surahs) for (const k of ["namingReason", "virtues", "mainThemes", "mainStories", "lessons"])
    s[k] = Array.isArray(s[k]) ? s[k].map((t) => ungraded(fixed(`surah-${s.number}`, t))).filter(Boolean) : s[k] && ungraded(fixed(`surah-${s.number}`, s[k]));
  // الشخصيات لا تُنشر (نصوصها مبتورة وبلا مصدر)؛ تُقرأ للربط بين السورة والنبي وللتحويلات.
  const people = j("quran/people.json").filter((p) => p.category === "prophet" && p.occurrences?.length).map((p) => ({ ...p, prophetSlug: p.slug }));
  const prophets = [], held = [];
  for (const p of j("sirah/prophets-knowledge.json").filter((p) => p.review_status === "verified" && p.sources?.length)) {
    for (const s of p.sections) s.body = dedupe(fixTafsir(p.meta.slug, tidy(fixed(p.meta.slug, s.body))));
    for (const s of p.sections) if (s.key === "story") s.body = braceVerses(s.body, (v) => skeleton(v).length > 4 && quran.whole.includes(skeleton(v)));
    for (const s of [...p.sources, ...p.sections.flatMap((x) => x.sources ?? [])]) s.locator = fixed(p.meta.slug, s.locator);
    const bad = [...badEvidences(p.evidences, quran), ...p.sections.flatMap((s) => badQuotes(s.body, quran))];
    for (const e of p.evidences) if (e.type === "ayah" && e.text && e.surah > 1) e.text = noBasmala(e.text);
    if (bad.length) held.push({ slug: p.meta.slug, title: p.title, bad }); else prophets.push(p);
  }
  // سؤال موثق: معتمد تحريريًا ومرجعه برقم. تُترك أبواب الفقه، ويُوزَّع بالتناوب على الأبواب.
  const pool = j(QUIZ_FILE)
    .filter((q) => q.status === "approved" && q.documentation_status === "sourced" && q.editorial_review_status === "approved")
    .filter((q) => /[0-9٠-٩]/.test(q.reference || "") && q.source_class !== "fiqh" && !FIQH.includes(q.section))
    .filter((q) => !quizDefect(q, names, quran))
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const bySection = new Map();
  for (const q of pool) (bySection.get(q.section) || bySection.set(q.section, []).get(q.section)).push(q);
  const order = [...bySection.keys()].sort((a, b) => ((QUIZ_SECTIONS.indexOf(a) + 1 || 99) - (QUIZ_SECTIONS.indexOf(b) + 1 || 99)) || (a < b ? -1 : 1));
  // الأسئلة المنشورة تبقى ما دامت سليمة في البيانات، ويُكمَل النقص فقط؛ وإلا بدّل كل توليد أسئلة الصفحة.
  const published = [...readFileSync(join(ROOT, "quiz/index.html"), "utf8").matchAll(/class="qa" id="(seed-qa-\d+)"/g)].map((m) => m[1]);
  const quiz = published.map((id) => pool.find((q) => q.id === id)).filter(Boolean);
  for (let i = 0; quiz.length < QUIZ_COUNT && i < pool.length; i++)
    for (const s of order) { const q = bySection.get(s)[i]; if (quiz.length < QUIZ_COUNT && q && !quiz.includes(q)) quiz.push(q); }
  for (const q of quiz) for (const k of ["answer", "explanation", "reference"]) q[k] = fixed(q.id, q[k]);
  quiz.sort((a, b) => order.indexOf(a.section) - order.indexOf(b.section));
  // فضل الأذكار: كل عنصر مع نص حديثه كاملًا من الصحيحين برقمه.
  const fadl = j("adhkar/adhkar-fadl.json");
  // لا يُنشر على الموقع عنصر يخصّ عنوانه ذكرًا بعينه وحديثه في الذكر عمومًا، حتى يراجعه مختص.
  fadl.items = fadl.items.filter((x) => !FADL_HELD.has(`${x.repoFile.split("/").at(-1)}:${x.repoN}`));
  fadl.items = fadl.items.map((x) => fadlFinal({ ...x, fadl: fixed(x.source, x.fadl) }));
  return { surahs, people, prophets, held, quiz, fadl, challenge: loadChallenge(j, quran, names) };
}

// أسئلة «اختبر معلوماتك» المنشورة التي يذكر حقل مرجعها السورة برقم آية.
export const surahQuestions = (quiz, names, name) => quiz.filter((q) => ayahRefs(q.reference, names).some((r) => r.split(":")[0] === name));
// آيات السورة المستشهد بها في قصص الأنبياء المنشورة: [القصة، مدى الآيات].
export const surahEvidences = (prophets, n) =>
  prophets.map((p) => {
    const ranges = [...new Map(p.evidences.filter((e) => e.type === "ayah" && e.surah === n)
      .sort((a, b) => a.from - b.from || a.to - b.to)
      .map((e) => [`${e.from}-${e.to}`, e.to > e.from ? `${e.from}–${e.to}` : `${e.from}`])).values()];
    return [p, ranges.join("، ")];
  }).filter(([, r]) => r);

export const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** نصوص البيانات تُعرض بلا شرطات: «— رواه مسلم» تصير «، رواه مسلم»، و«١٨–١٩» تصير «١٨ إلى ١٩». */
export const plain = (s) => String(s).replace(/\s+[—–]\s+/g, "، ").replace(/([0-9٠-٩])–(?=[0-9٠-٩])/g, "$1 إلى ").replace(/(?<![-\w/])(\d{1,3})-(?=\d{1,3}(?![-\w]))/g, "$1 إلى ");
const fit = (max, ...options) => options.find((o) => [...o].length <= max) ?? options.at(-1);
const titled = (t) => fit(60, `${t} | سُنّة`, t);
/** وصف السورة يبدأ بجواب «لماذا سميت»، أكثر ما ظهرت به صفحات السور في جوجل (Search Console، ديسمبر 2026)، ثم موضعها إن اتسع. */
export const surahDesc = (s) => {
  const head = `سورة ${s.name}: ${plain(s.namingReason).replace(/[.،]?$/, ".")}`;
  return fit(155, `${head} وهي ${where(s.number)}، وعدد آياتها ${s.ayahCount}.`, `${head} وهي ${where(s.number)}.`, `${head} وعدد آياتها ${s.ayahCount}.`, head);
};
/** أنبياء خبرهم قليل: يُسأل عنهم «من هو» و«كم مرة ذُكر»، فالعنوان والوصف من قسم التعريف في الصفحة نفسها. */
const WHO = {
  idris: "ذُكر باسمه في سورتين فقط: مريم والأنبياء.",
  "dhul-kifl": "ذُكر في سورتين فقط: الأنبياء وص.",
  "al-yasa": "ذُكر في سورتين: الأنعام وص.",
};

const template = () => {
  const t = readFileSync(join(ROOT, "hadith/index.html"), "utf8");
  return { symbol: t.match(/<svg width="0"[\s\S]*?<\/symbol><\/svg>/)[0], footer: t.match(/<footer>[\s\S]*?<\/footer>/)[0] };
};
let T;

const TANZIL = `<p class="w tanzil">نص الآيات من <a href="https://tanzil.net">مشروع تنزيل (Tanzil.net)</a> برخصة CC BY 3.0، منقول دون تغيير.</p>`;

const KIND = { "مكة المكرمة": "مكية", "المدينة المنورة": "مدنية" };
const SECTIONS = [["/quran/surah-stories/", "قصص السور"], ["/prophets/", "قصص الأنبياء"], ["/quiz/", "اختبر معلوماتك"], ["/adhkar/sabah-masa/", "أذكار الصباح والمساء"], ["/adhkar/nawm/", "أذكار النوم"], ["/adhkar/baad-salah/", "أذكار بعد الصلاة"]];
// صفحة تُربط من فهارس المحتوى المولّدة ومن صفحة الأذكار، لا من بقية الصفحات اليدوية.
export const FADL = "/adhkar/fadl/";
export const FADL_HELD = new Set(["bukhari.json:6407"]);
const HUB_SECTIONS = [...SECTIONS, [FADL, "فضل الأذكار"]];
const sectionNav = (current, items = SECTIONS) =>
  `<nav class="w more" aria-labelledby="content-sections"><h2 id="content-sections">اقرأ في الموقع</h2><ul>${items.map(([h, n]) => `<li><a href="${h}"${h === current ? ' aria-current="page"' : ""}>${n}</a></li>`).join("")}</ul></nav>`;

// الأدوات المجانية: مصدر واحد لبطاقات الرئيسية وللتنقل بين الأدوات.
const TOOLS = [
  ["/quran/", "فهرس القرآن", "صفحة كل سورة وجزؤها وعدد آياتها."],
  ["/wird/", "حاسبة ورد القرآن", "حدّد عدد صفحاتك اليومية لإتمام ختمتك."],
  ["/hifz-review/", "جدول المراجعة", "جدول يومي موزع على محفوظك."],
  ["/ramadan/", "ختمة رمضان", "صفحات كل يوم على الصلوات الخمس."],
  ["/khatma/group/", "الختمة الجماعية", "وزّع الأجزاء على مجموعتك برابط."],
  ["/hijri/", "التاريخ الهجري", "تاريخ اليوم ومحوّل هجري وميلادي."],
  ["/quiz/", "اختبر معلوماتك", "أسئلة وأجوبتها مع المراجع."],
];
const toolsNav = (current) =>
  `<nav class="w more" aria-labelledby="free-tools"><h2 id="free-tools">أدوات مجانية</h2><ul>${TOOLS.map(([h, n]) => `<li><a href="${h}"${h === current ? ' aria-current="page"' : ""}>${n}</a></li>`).join("")}</ul></nav>`;

const pager = (prev, next) =>
  prev || next
    ? `<nav class="pager" aria-label="التنقل">${prev ? `<a rel="prev" href="${prev[0]}"><small>السابق</small>${esc(prev[1])}</a>` : "<span></span>"}${next ? `<a rel="next" href="${next[0]}"><small>التالي</small>${esc(next[1])}</a>` : ""}</nav>`
    : "";

// دعوة التطبيق وصورة المعاينة حسب نوع الرابط المشارَك (deep).
const KINDS = {
  quran: { cta: "قصص السور مع المصحف", og: "og-stories.jpg", alt: "قصص السور" },
  prophets: { cta: "قصص الأنبياء", og: "og-prophets.jpg", alt: "قصص الأنبياء" },
  quiz: { cta: "لعبة «سؤال وجواب»", og: "og-quiz.jpg", alt: "اختبر معلوماتك" },
  adhkar: { cta: "«الأذكار»" },
};

function page({ path, title, desc, h1, lead, crumbs, body, section, deep, wide, tanzil, tool }) {
  const url = BASE + path;
  const kind = KINDS[deep.split("/")[0]];
  const og = kind.og
    ? `<meta property="og:image" content="${BASE}/assets/${kind.og}">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta property="og:image:alt" content="${kind.alt}">`
    : `<meta property="og:image" content="${BASE}/assets/og.png">`;
  const trail = [["/", "سُنّة"], ...crumbs, [path, h1]];
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      tool
        ? { "@type": "WebApplication", "@id": url, url, name: h1, description: desc, inLanguage: "ar", applicationCategory: "EducationalApplication", operatingSystem: "Any", isAccessibleForFree: true, offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }, publisher: { "@type": "Organization", name: "سُنّة", url: `${BASE}/` } }
        : { "@type": "Article", headline: h1, description: desc, inLanguage: "ar", mainEntityOfPage: url, image: `${BASE}/assets/${kind.og ?? "og.png"}`, author: { "@type": "Organization", name: "سُنّة", url: `${BASE}/` }, publisher: { "@type": "Organization", name: "سُنّة", url: `${BASE}/` } },
      { "@type": "BreadcrumbList", itemListElement: trail.map(([h, n], i) => ({ "@type": "ListItem", position: i + 1, name: n, item: BASE + h })) },
    ],
  };
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta name="apple-itunes-app" content="app-id=6791255718, app-argument=majlisilm://${deep}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="سُنّة">
<meta property="og:locale" content="ar_KW">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
${og}
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#1F5C46">
<link rel="icon" href="/assets/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<script defer src="/assets/pwa.js"></script>
<link rel="preload" href="/assets/cairo-Regular.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/cairo-Bold.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/site.css?v=18">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>
</head>
<body class="sub">
${T.symbol}
<a class="skip" href="#main">تخطَّ إلى المحتوى</a>
<header class="top"><div class="w"><a class="brand" href="/"><svg viewBox="0 0 1024 1024" aria-hidden="true"><use href="#star"/></svg>سُنّة</a></div></header>
<main id="main">
<div class="phead read-head"><div class="w"><div>
<nav class="crumbs" aria-label="مسار الصفحة">${[["/", "الرئيسية"], ...crumbs].map(([h, n]) => `<a href="${h}">${esc(n)}</a> <span aria-hidden="true">/</span> `).join("")}<span>${esc(h1)}</span></nav>
<h1>${esc(h1)}</h1>
<p>${esc(lead)}</p>
</div></div></div>
<article class="w read${wide ? " wide" : ""}">
${plain(body)}
<aside class="cta"><p>${kind.cta} في تطبيق سُنّة للآيفون والآيباد، مجانًا.</p><a class="btn" href="${APP}">نزّل من App Store</a></aside>
</article>
${tool ? `${toolsNav(path)}\n` : ""}${sectionNav(section, wide || tool || path === FADL ? HUB_SECTIONS : SECTIONS)}
</main>
${tanzil ? T.footer.replace("</footer>", () => `${TANZIL}</footer>`) : T.footer}
<div class="bar" id="bar" role="region" aria-label="تنزيل التطبيق"><span><b>سُنّة</b> مجاني بلا إعلانات</span><a class="btn sm" href="https://apps.apple.com/app/id6791255718">حمّل التطبيق</a></div>
${BEACON}
</body>
</html>
`;
}

const list = (items, tag = "ul") => `<${tag}>${items.map((x) => `<li>${esc(x)}</li>`).join("")}</${tag}>`;
const block = (title, html) => (html ? `<section><h2>${esc(title)}</h2>${html}</section>\n` : "");
const isHead = (l) => /^[٠-٩]+\. /.test(l) && l.length < 100;
const lines = (text) => text.split("\n").map((l) => l.trim()).filter(Boolean);
// أرقام الأقسام بالترتيب لا من النص، فالمعرّف ثابت ما دام ترتيبها: #q1 للقصة.
const paras = (text, id) => { let n = 0; return lines(text).map((l) => (isHead(l) ? `<h3${id ? ` id="${id}${++n}"` : ""}>${esc(l)}</h3>` : `<p>${esc(l)}</p>`)).join("\n"); };
const heads = (text) => lines(text).filter(isHead).map((l) => l.replace(/^[٠-٩]+\. /, ""));
/** عنوان القصة مضاف ومضاف إليه: «ذو الكفل» تُجر فتصير «ذي الكفل». */
export const storyOf = (p) => `قصة ${p.title.replace(/^ذو /, "ذي ")}`;
const links = (items, cls = "links") => `<ul class="${cls}">${items.map(([h, n, small]) => `<li><a href="${h}">${esc(n)}${small ? `<small>${esc(small)}</small>` : ""}</a></li>`).join("")}</ul>`;

export function render({ surahs, people, prophets, quiz, fadl, challenge }) {
  T = template();
  const out = new Map();
  const add = (p) => out.set(p.path, page(p));
  const surahBy = new Map(surahs.map((s) => [s.number, s]));
  const sName = (n) => surahBy.get(n)?.name ?? String(n);
  const sPath = (s) => `/quran/surah-stories/${s.number}/`;
  const prophetBy = new Map(prophets.map((p) => [p.meta.slug, p]));

  const sCrumb = ["/quran/surah-stories/", "قصص السور"];
  surahs.forEach((s, i) => {
    const lessons = lessonsOf(s);
    const here = [...new Set(people.filter((p) => prophetBy.has(p.prophetSlug) && p.occurrences.some((o) => o.surah === s.number)).map((p) => p.prophetSlug))];
    const cited = surahEvidences(prophets, s.number);
    const asked = surahQuestions(quiz, surahs.map((x) => x.name), s.name);
    const prev = surahs[i - 1], next = surahs[i + 1];
    add({
      path: sPath(s), section: sCrumb[0], deep: `quran/surah-stories/${s.number}`, crumbs: [sCrumb],
      title: titled(surahTitle(s.number, s.name)),
      desc: surahDesc(s),
      h1: `سورة ${s.name}`, lead: `سورة ${KIND[s.revelationPlace]} · عدد آياتها ${s.ayahCount} · ترتيبها ${s.number}`,
      body:
        block(`لماذا سُمّيت سورة ${s.name} بهذا الاسم؟`, `<p>${esc(s.namingReason)}</p>`) +
        asbabSection(s.number, s.name) +
        (MAQASID[s.number] ? `${maqsudSection(s.number)}\n` : block("موضوعاتها", s.mainThemes.length ? list(s.mainThemes) : "")) +
        block("قصص وردت فيها", s.mainStories.length ? list(s.mainStories) : "") +
        block("دروس منها", lessons.length ? list(lessons) : "") +
        block("فضلها", s.virtues ? `<p>${esc(s.virtues)}</p>` : "") +
        `<p class="src">المصدر: ${esc(s.source)}</p>\n` +
        whereSection(s.number) + "\n" +
        block("أنبياء ذُكروا فيها", here.length ? links(here.map((k) => [`/prophets/${k}/`, prophetBy.get(k).title])) : "") +
        block("آيات منها في قصص الأنبياء", cited.length ? links(cited.map(([p, r]) => [`/prophets/${p.meta.slug}/`, storyOf(p), `الآيات: ${r}`])) : "") +
        block("أسئلة من آياتها", asked.length ? links(asked.map((q) => [`/quiz/#${q.id}`, q.question])) : "") +
        pager(prev && [sPath(prev), `سورة ${prev.name}`], next && [sPath(next), `سورة ${next.name}`]),
    });
  });
  add({
    path: sCrumb[0], section: sCrumb[0], deep: "quran/surah-stories", crumbs: [], wide: true,
    title: titled("قصص سور القرآن: سبب التسمية والموضوعات"),
    desc: `سور القرآن الكريم (${surahs.length} سورة): سبب تسمية كل سورة وموضوعاتها وقصصها، مع ذكر المصدر.`,
    h1: "قصص السور", lead: "سبب التسمية والموضوعات والقصص لكل سورة، مع ذكر المصدر.",
    body: `<p>تبحث عن صفحة سورة أو جزئها؟ افتح <a href="/quran/">فهرس القرآن الكريم</a>.</p>\n` + links(surahs.map((s) => [sPath(s), `${s.number}. ${s.name}`, KIND[s.revelationPlace]]), "links grid"),
  });

  const rCrumb = ["/prophets/", "قصص الأنبياء"];
  const rPath = (p) => `/prophets/${p.meta.slug}/`;
  const order = ["adam", "idris", "nuh", "hud", "salih", "ibrahim", "lut", "ismail", "is-haq", "yaqub", "yusuf", "ayyub", "dhul-kifl", "shuayb", "musa", "harun", "ilyas", "al-yasa", "dawud", "sulayman", "yunus", "zakariyya", "yahya", "isa", "muhammad"];
  const rank = (p) => (order.indexOf(p.meta.slug) + 1 || 99);
  const chrono = [...prophets].sort((a, b) => rank(a) - rank(b));
  const LABEL = { intro: "مقدمة", identity: "التعريف", story: "القصة", sunnah: "من السنة" };
  chrono.forEach((p, i) => {
    const prev = chrono[i - 1], next = chrono[i + 1];
    const has = new Set(p.sections.map((s) => s.key));
    const story = p.sections.filter((s) => s.key === "story" && s.sources?.length).flatMap((s) => heads(s.body));
    const topics = story.map((h) => h.replace(/\s*\(ابن كثير\)$/, "")).filter((h) => !/^(ما (تُرك|لم يُجزم|نبّه)|من كلام|مدخل)/.test(h));
    const intro = `${storyOf(p)} في القرآن الكريم مع المصادر: `;
    const fits = topics.reduce((n, _, k) => ([...`${intro}${topics.slice(0, k + 1).join("، ")}.`].length <= 155 ? k + 1 : n), 0);
    const surahsCited = [...new Set(p.evidences.filter((e) => e.type === "ayah" && surahBy.has(e.surah)).map((e) => e.surah))].sort((a, b) => a - b);
    const parts = ["intro", "identity", "story", "sunnah"]
      .filter((k) => !(k === "identity" && has.has("intro")))
      .flatMap((k) => p.sections.filter((s) => s.key === k && s.sources?.length))
      .map((s) => block(LABEL[s.key], (s.key === "story" && story.length > 3
        ? `<details><summary>أقسام القصة (${story.length})</summary>${links(story.map((h, k) => [`#q${k + 1}`, h]))}</details>\n` : "") + paras(s.body, s.key === "story" && story.length > 3 ? "q" : "") +
        `<details class="src"><summary>مصادر هذا القسم</summary>${list(s.sources.map((x) => [x.author, x.book, x.locator].filter(Boolean).join("، ")))}</details>`));
    const ayat = p.evidences.filter((e) => e.type === "ayah" && e.text)
      .map((e) => `<li><p class="ayah">﴿${esc(e.text)}﴾</p><small>سورة ${esc(sName(e.surah))}: ${e.from}${e.to > e.from ? `–${e.to}` : ""}</small></li>`).join("");
    add({
      path: rPath(p), tanzil: Boolean(ayat), section: rCrumb[0], deep: `prophets/${p.meta.slug}`, crumbs: [rCrumb],
      title: titled(WHO[p.meta.slug] ? `من هو ${p.title}؟ قصته في القرآن` : `${storyOf(p)} في القرآن`),
      desc: WHO[p.meta.slug] ? `من هو ${p.title}؟ ${WHO[p.meta.slug]} نسبه وما ثبت من خبره، مع آيات القرآن ومصدر كل قسم.` : fits ? `${intro}${topics.slice(0, fits).join("، ")}.` : `${storyOf(p)} في القرآن الكريم مع مصدر كل قسم.`,
      h1: storyOf(p), lead: "مع آيات القرآن الكريم ومصدر كل قسم.",
      body: parts.join("") +
        (ayat ? `<details class="verses"><summary>آيات الشاهد (${p.evidences.length})</summary><ul>${ayat}</ul></details>\n` : "") +
        block("السور التي وردت فيها هذه الآيات", surahsCited.length ? links(surahsCited.map((n) => [sPath(surahBy.get(n)), `سورة ${sName(n)}`])) : "") +
        block("المصادر", list(p.sources.map((x) => [x.author, x.book, x.locator].filter(Boolean).join("، ")))) +
        pager(prev && [rPath(prev), prev.title], next && [rPath(next), next.title]),
    });
  });
  add({
    path: rCrumb[0], section: rCrumb[0], deep: "prophets", crumbs: [], wide: true,
    title: titled("قصص الأنبياء في القرآن الكريم"),
    desc: `قصص ${chrono.length} من الأنبياء عليهم السلام: التعريف وأحداث القصة وآيات القرآن، مع ذكر المصادر.`,
    h1: "قصص الأنبياء", lead: "من آدم إلى محمد ﷺ، مع ذكر المصادر.",
    body: links(chrono.map((p) => [rPath(p), p.title]), "links grid"),
  });

  add({
    path: "/quiz/", section: "/quiz/", deep: "quiz", crumbs: [], tool: true, tanzil: true,
    title: titled("أسئلة دينية وأجوبتها مع المراجع"),
    desc: `${quiz.length} سؤالًا في ${[...new Set(quiz.map((q) => q.section))].slice(0, 4).join(" و")} وغيرها، مع الجواب ومرجعه.`,
    h1: "اختبر معلوماتك", lead: "فكّر في الجواب ثم اضغط لإظهاره. لكل سؤال مرجعه.",
    body: challengeHtml(challenge) + quiz.map((q, i) =>
      `<section class="qa" id="${esc(q.id)}"><h2>${i + 1}. ${esc(q.question)}</h2><p class="src">${esc(q.section)}</p><details><summary>أظهر الجواب</summary><p>${esc(q.answer)}</p>` +
      (q.explanation && q.explanation !== q.answer ? `<p>${esc(q.explanation)}</p>` : "") +
      `<p class="src">المرجع: ${esc(q.reference)}</p></details></section>`).join("\n"),
  });
  add({
    path: FADL, section: FADL, deep: "adhkar", crumbs: [["/adhkar/", "الأذكار"]],
    title: titled("فضل الأذكار من صحيح البخاري ومسلم"),
    desc: `${fadl.items.length} حديثًا في فضل الأذكار من صحيح البخاري وصحيح مسلم، مع الذكر ورقم الحديث ودرجته.`,
    h1: "فضل الأذكار", lead: "الذكر وما ورد فيه من صحيح البخاري ومسلم، برقم الحديث.",
    body:
      fadl.items.map((x) =>
        `<section class="qa" id="${esc(x.id)}"><h2>${esc(x.dhikr)}</h2><p>${esc(fadl.prefix)}«${esc(x.fadl)}»</p><p class="src">${esc(x.source)} · الدرجة: ${esc(x.grade)}</p>${x.note ? `<p class="src">${esc(x.note)}</p>` : ""}</section>`).join("\n") +
      `\n<p class="src">النسخة الرقمية لنص الصحيحين من مشروع <a href="https://github.com/fawazahmed0/hadith-api">fawazahmed0/hadith-api</a> (رخصة Unlicense). <a href="/sources/">مصادر المحتوى</a></p>\n`,
  });
  return new Map([...out].map(([p, h]) => [p, stamp(h, `${p.slice(1)}index.html`)]));
}

// عناوين الموقع القديم: أسماء بديلة للأنبياء (من ROUTE_TEMPLATE_MAP) وصفحات الشخصيات التي لها صفحة نبي.
const ALIASES = { ishaq: "is-haq", ishaaq: "is-haq", alyasa: "al-yasa", "al-yasaa": "al-yasa", zakariya: "zakariyya", zakaria: "zakariyya" };
export function redirects({ people, prophets }) {
  const published = new Map(prophets.map((p) => [p.meta.slug, p.title]));
  const pairs = [
    ...Object.entries(ALIASES).map(([from, to]) => [`/prophets/${from}/`, to]),
    ...people.map((p) => [`/quran/people/${p.slug}/`, p.prophetSlug]),
  ].filter(([, to]) => published.has(to));
  return new Map(pairs.map(([from, to]) => [from, `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>انتقلت الصفحة | سُنّة</title>
<link rel="canonical" href="${BASE}/prophets/${to}/">
<meta http-equiv="refresh" content="0; url=/prophets/${to}/">
<link rel="stylesheet" href="/assets/site.css?v=18">
</head>
<body class="sub">
<main class="w read"><p>انتقلت الصفحة إلى <a href="/prophets/${to}/">قصة ${esc(published.get(to))}</a>.</p></main>
</body>
</html>
`]));
}

const between = (text, block, anchor, name = "content") => {
  const re = new RegExp(`<!--${name}:start-->[\\s\\S]*?<!--${name}:end-->\n`);
  const wrapped = `<!--${name}:start-->\n${block}\n<!--${name}:end-->\n`;
  if (re.test(text)) return text.replace(re, () => wrapped);
  if (!text.includes(anchor)) throw new Error(`لا يوجد موضع الإدراج: ${anchor}`);
  return text.replace(anchor, () => wrapped + anchor);
};
const patch = (file, block, anchor, name) => {
  const f = join(ROOT, file);
  writeFileSync(f, between(readFileSync(f, "utf8"), block, anchor, name));
};

/** تاريخ آخر تغيير فعلي للصفحة من git، دون التزامات [بلا تغيير محتوى]؛ صفحة عُدّلت الآن أو جديدة = اليوم. */
const git = (...a) => execFileSync("git", ["-C", ROOT, ...a], { encoding: "utf8" }).trim();
const lastmod = (p) => {
  const f = `${p.slice(1)}index.html`;
  return (!git("status", "--porcelain", "--", f) && git("log", "-1", "--format=%cs", "--invert-grep", "--grep=\\[بلا تغيير محتوى\\]", "--", f)) || new Date().toISOString().slice(0, 10);
};

export function build(dataDir) {
  const data = load(dataDir);
  const pages = render(data);
  const moved = redirects(data);
  for (const [path, html] of [...pages, ...moved]) {
    mkdirSync(join(ROOT, path), { recursive: true });
    writeFileSync(join(ROOT, path, "index.html"), html);
  }
  patch("sitemap.xml", [...pages.keys()].map((p) => `  <url><loc>${BASE}${p}</loc><lastmod>${lastmod(p)}</lastmod></url>`).join("\n"), "</urlset>");
  for (const f of ["index.html", ..."adhkar download hadith lessons mushaf prayer-times ramadan game lessons/add prayer-times/widget".split(" ").map((d) => `${d}/index.html`)])
    patch(f, sectionNav(undefined, f === "adhkar/index.html" ? HUB_SECTIONS : SECTIONS), "</main>");
  const cards = `<section class="w read wide" aria-labelledby="free-tools"><h2 id="free-tools">أدوات مجانية</h2>${links(TOOLS, "links grid")}</section>`;
  patch("index.html", cards, '<div class="w"><section class="faq">', "tools");
  for (const [path] of TOOLS.filter(([p]) => !["/quiz/", "/quran/", "/wird/"].includes(p))) patch(`${path.slice(1)}index.html`, toolsNav(path), "</main>", "tools");
  const llms = join(ROOT, "llms.txt");
  const block = `<!--content:start-->\n## محتوى للقراءة\n\n${HUB_SECTIONS.map(([h, n]) => `- [${n}](${BASE}${h})`).join("\n")}\n<!--content:end-->\n`;
  writeFileSync(llms, readFileSync(llms, "utf8").replace(/\n*<!--content:start-->[\s\S]*<!--content:end-->\n/, "").trimEnd() + "\n" + block);
  buildMushaf();
  buildAdhkar();
  buildDiscovery(ROOT);
  return { data, pages, moved };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!process.argv[2]) { console.error("الاستعمال: node scripts/build-content.mjs <مجلد Data>"); process.exit(2); }
  const { data, pages, moved } = build(process.argv[2]);
  console.log({ pages: pages.size, surahs: data.surahs.length, redirects: moved.size, prophets: data.prophets.length, quiz: data.quiz.length, fadl: data.fadl.items.length, heldProphets: data.held.map((h) => h.slug),
    omittedLessons: data.surahs.reduce((n, s) => n + s.lessons.length - lessonsOf(s).length, 0),
    surahsWithoutLessons: data.surahs.filter((s) => !lessonsOf(s).length).length });
}
