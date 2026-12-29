#!/usr/bin/env node
// صفحات الأذكار من الصحيحين: الصباح والمساء، والنوم، وبعد الصلاة. النصوص منقولة من صحيح البخاري وصحيح مسلم بأرقامها، ومعها صيغة الصباح من صحيح ابن حبان. والآيات من scripts/ayat.json حرفيًا.
// الاستعمال: node scripts/build-adhkar.mjs، و--check للفحص، و--print <sabah-masa|nawm|baad-salah> يطبع ورقة A4 (تُحوَّل إلى assets/adhkar-<الاسم>.pdf).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { stamp } from "./partner-link.mjs";
import { fileURLToPath } from "node:url";

const root = new URL("..", import.meta.url), NONE = "لم يُذكر عدد في الحديث";
const AYAT = JSON.parse(readFileSync(new URL("ayat.json", import.meta.url), "utf8"));
const end = (n) => `۝${String(n).replace(/\d/g, (c) => "٠١٢٣٤٥٦٧٨٩"[c])}`;
/** آيات متصلة من سورة، وكل آية يتبعها رقمها بمسافة لا تنكسر. */
export const verses = (surah, from, to = from) => Array.from({ length: to - from + 1 }, (_, i) => `${AYAT[`${surah}:${from + i}`]}\u00a0${end(from + i)}`).join(" ");
const BASMALA = AYAT["1:1"];
const SURAHS = [["سورة الإخلاص", 112, 4], ["سورة الفلق", 113, 5], ["سورة الناس", 114, 6]];
// كل ذكر: id، الاسم، الوقت، العدد، الذكر (أو quran: [عنوان، نص، بسملة] مع note)، سياق الحديث ولفظه، المصدر. وmorning صيغة أخرى للصباح
const SABAH_MASA = [
  { id: "sayyid", name: "سيد الاستغفار", when: "صباحًا ومساءً", times: NONE,
    dhikr: "اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ وَأَبُوءُ لَكَ بِذَنْبِي فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ",
    says: "قال ﷺ:", hadith: "وَمَنْ قَالَهَا مِنَ النَّهَارِ مُوقِنًا بِهَا، فَمَاتَ مِنْ يَوْمِهِ قَبْلَ أَنْ يُمْسِيَ، فَهُوَ مِنْ أَهْلِ الْجَنَّةِ، وَمَنْ قَالَهَا مِنَ اللَّيْلِ وَهُوَ مُوقِنٌ بِهَا، فَمَاتَ قَبْلَ أَنْ يُصْبِحَ، فَهُوَ مِنْ أَهْلِ الْجَنَّةِ", src: "صحيح البخاري (6306)",
    note: "لفظ الدعاء من طبعة البغا لصحيح البخاري، ورقمه فيها 5947." },
  { id: "amsayna", name: "أمسينا وأمسى الملك لله", when: "صباحًا ومساءً", times: NONE,
    dhikr: "أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذِهِ اللَّيْلَةِ وَخَيْرَ مَا بَعْدَهَا، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذِهِ اللَّيْلَةِ وَشَرِّ مَا بَعْدَهَا، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ",
    says: "قال ابن مسعود رضي الله عنه:", hadith: "كَانَ نَبِيُّ اللَّهِ ﷺ إِذَا أَمْسَى قَالَ: أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ", src: "صحيح مسلم (2723)",
    morning: { short: "أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ", origin: "وَإِذَا أَصْبَحَ قَالَ ذَلِكَ أَيْضًا: أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ", originSrc: "صحيح مسلم (2723)",
      note: "فالذكر نفسه يُقال في الصباح، والصيغة المكتوبة هنا مختصرة: اقتصر مسلم على أولها ولم يكتب بقيتها. وجاء للصباح لفظ كامل في رواية ابن حبان:",
      dhikr: "أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، أَسْأَلُكَ مِنْ خَيْرِ هَذَا الْيَوْمِ، وَمِنْ خَيْرِ مَا فِيهِ، وَخَيْرِ مَا بَعْدَهُ، وَأَعُوذُ بِكَ مِنَ الْكَسَلِ وَالْهَرَمِ، وَسُوءِ الْعُمُرِ، وَفِتْنَةِ الدَّجَّالِ، وَعَذَابِ الْقَبْرِ",
      says: "قال ابن مسعود رضي الله عنه:", hadith: "كَانَ النَّبِيُّ ﷺ يَقُولُ إِذَا أَصْبَحَ", src: "صحيح ابن حبان (963)" } },
  { id: "mia", name: "سبحان الله وبحمده", when: "صباحًا ومساءً", times: "مئة مرة",
    dhikr: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ",
    says: "قال ﷺ:", hadith: "مَنْ قَالَ حِينَ يُصْبِحُ وَحِينَ يُمْسِي سُبْحَانَ اللَّهِ وَبِحَمْدِهِ مِائَةَ مَرَّةٍ، لَمْ يَأْتِ أَحَدٌ يَوْمَ الْقِيَامَةِ بِأَفْضَلَ مِمَّا جَاءَ بِهِ، إِلَّا أَحَدٌ قَالَ مِثْلَ مَا قَالَ أَوْ زَادَ عَلَيْهِ", src: "صحيح مسلم (2692)" },
  { id: "adad", name: "سبحان الله وبحمده عدد خلقه", when: "صباحًا", times: "ثلاث مرات",
    dhikr: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، عَدَدَ خَلْقِهِ، وَرِضَا نَفْسِهِ، وَزِنَةَ عَرْشِهِ، وَمِدَادَ كَلِمَاتِهِ",
    says: "خرج ﷺ من عند جويرية رضي الله عنها حين صلى الصبح، ثم رجع وهي في مصلاها، فقال:", hadith: "لَقَدْ قُلْتُ بَعْدَكِ أَرْبَعَ كَلِمَاتٍ ثَلَاثَ مَرَّاتٍ، لَوْ وُزِنَتْ بِمَا قُلْتِ مُنْذُ الْيَوْمِ لَوَزَنَتْهُنَّ", src: "صحيح مسلم (2726)" },
  { id: "tammat", name: "أعوذ بكلمات الله التامات", when: "مساءً", times: NONE,
    dhikr: "أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ",
    says: "قال ﷺ لرجل لدغته عقرب:", hadith: "أَمَا لَوْ قُلْتَ حِينَ أَمْسَيْتَ أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ لَمْ تَضُرَّكَ", src: "صحيح مسلم (2709)" },
  { id: "ayatan", name: "آخر آيتين من سورة البقرة", when: "ليلًا", times: NONE,
    quran: [["", verses(2, 285, 286)]], note: "سورة البقرة، الآيتان 285 و286، صفحة 49 من مصحف المدينة.",
    says: "قال ﷺ:", hadith: "مَنْ قَرَأَ بِالْآيَتَيْنِ مِنْ آخِرِ سُورَةِ الْبَقَرَةِ فِي لَيْلَةٍ كَفَتَاهُ", src: "صحيح البخاري (5009)" },
  { id: "tahlil", name: "لا إله إلا الله وحده لا شريك له", when: "في اليوم", times: "مئة مرة",
    dhikr: "لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ",
    says: "قال ﷺ فيمن قالها في يوم مئة مرة:", hadith: "كَانَتْ لَهُ عَدْلَ عَشْرِ رِقَابٍ، وَكُتِبَتْ لَهُ مِائَةُ حَسَنَةٍ، وَمُحِيَتْ عَنْهُ مِائَةُ سَيِّئَةٍ، وَكَانَتْ لَهُ حِرْزًا مِنَ الشَّيْطَانِ يَوْمَهُ ذَلِكَ حَتَّى يُمْسِيَ، وَلَمْ يَأْتِ أَحَدٌ بِأَفْضَلَ مِمَّا جَاءَ بِهِ، إِلَّا أَحَدٌ عَمِلَ أَكْثَرَ مِنْ ذَلِكَ", src: "صحيح البخاري (3293)", group: "أذكار اليوم" },
];
const BED = "عند النوم";
const NAWM = [
  { id: "kursi", name: "آية الكرسي", when: BED, times: NONE,
    quran: [["", verses(2, 255)]], note: "سورة البقرة، الآية 255، صفحة 42 من مصحف المدينة.",
    says: "في حديث أبي هريرة رضي الله عنه، وفيه قوله ﷺ: «أَمَا إِنَّهُ قَدْ صَدَقَكَ وَهُوَ كَذُوبٌ»، أن من قرأها إذا أوى إلى فراشه:", hadith: "لَنْ يَزَالَ عَلَيْكَ مِنَ اللَّهِ حَافِظٌ، وَلَا يَقْرَبَنَّكَ شَيْطَانٌ حَتَّى تُصْبِحَ", src: "صحيح البخاري (2311)" },
  { id: "muawwidhat", name: "الإخلاص والمعوذتان", when: BED, times: "ثلاث مرات",
    quran: SURAHS.map(([name, n, last]) => [name, verses(n, 1, last), BASMALA]), note: "السور الثلاث في صفحة 604 من مصحف المدينة.",
    says: "عن عائشة رضي الله عنها أن النبي ﷺ كان إذا أوى إلى فراشه كل ليلة:", hadith: "جَمَعَ كَفَّيْهِ ثُمَّ نَفَثَ فِيهِمَا، فَقَرَأَ فِيهِمَا ﴿قُلْ هُوَ اللَّهُ أَحَدٌ﴾ وَ﴿قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ﴾ وَ﴿قُلْ أَعُوذُ بِرَبِّ النَّاسِ﴾، ثُمَّ يَمْسَحُ بِهِمَا مَا اسْتَطَاعَ مِنْ جَسَدِهِ، يَبْدَأُ بِهِمَا عَلَى رَأْسِهِ وَوَجْهِهِ وَمَا أَقْبَلَ مِنْ جَسَدِهِ، يَفْعَلُ ذَلِكَ ثَلَاثَ مَرَّاتٍ", src: "صحيح البخاري (5017)" },
  { id: "bismik", name: "باسمك ربي وضعت جنبي", when: BED, times: NONE,
    dhikr: "بِاسْمِكَ رَبِّ وَضَعْتُ جَنْبِي، وَبِكَ أَرْفَعُهُ، إِنْ أَمْسَكْتَ نَفْسِي فَارْحَمْهَا، وَإِنْ أَرْسَلْتَهَا فَاحْفَظْهَا بِمَا تَحْفَظُ بِهِ عِبَادَكَ الصَّالِحِينَ",
    says: "قال ﷺ:", hadith: "إِذَا أَوَى أَحَدُكُمْ إِلَى فِرَاشِهِ فَلْيَنْفُضْ فِرَاشَهُ بِدَاخِلَةِ إِزَارِهِ، فَإِنَّهُ لَا يَدْرِي مَا خَلَفَهُ عَلَيْهِ، ثُمَّ يَقُولُ", src: "صحيح البخاري (6320)" },
  { id: "amut", name: "باسمك أموت وأحيا", when: "عند النوم، ثم عند الاستيقاظ", times: NONE,
    dhikr: "بِاسْمِكَ أَمُوتُ وَأَحْيَا، وعند الاستيقاظ: الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ",
    says: "قال حذيفة رضي الله عنه:", hadith: "كَانَ النَّبِيُّ ﷺ إِذَا أَوَى إِلَى فِرَاشِهِ قَالَ بِاسْمِكَ أَمُوتُ وَأَحْيَا، وَإِذَا قَامَ قَالَ الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ", src: "صحيح البخاري (6312)" },
  { id: "tasbih", name: "التسبيح والتحميد والتكبير", when: BED, times: "33 تسبيحة، و33 تحميدة، و34 تكبيرة", short: "33 و33 و34",
    dhikr: "سُبْحَانَ اللَّهِ، الْحَمْدُ لِلَّهِ، اللَّهُ أَكْبَرُ",
    says: "قال ﷺ لعلي وفاطمة رضي الله عنهما:", hadith: "أَلَا أُعَلِّمُكُمَا خَيْرًا مِمَّا سَأَلْتُمَا، إِذَا أَخَذْتُمَا مَضَاجِعَكُمَا أَنْ تُكَبِّرَا اللَّهَ أَرْبَعًا وَثَلَاثِينَ، وَتُسَبِّحَاهُ ثَلَاثًا وَثَلَاثِينَ، وَتَحْمَدَاهُ ثَلَاثًا وَثَلَاثِينَ، فَهُوَ خَيْرٌ لَكُمَا مِنْ خَادِمٍ", src: "صحيح مسلم (2727)" },
  { id: "atamana", name: "الحمد لله الذي أطعمنا وسقانا", when: BED, times: NONE,
    dhikr: "الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنَا وَسَقَانَا، وَكَفَانَا وَآوَانَا، فَكَمْ مِمَّنْ لَا كَافِيَ لَهُ وَلَا مُؤْوِيَ",
    says: "عن أنس رضي الله عنه", hadith: "أَنَّ رَسُولَ اللَّهِ ﷺ كَانَ إِذَا أَوَى إِلَى فِرَاشِهِ قَالَ", src: "صحيح مسلم (2715)" },
  { id: "khalaqta", name: "اللهم خلقت نفسي وأنت توفاها", when: BED, times: NONE,
    dhikr: "اللَّهُمَّ خَلَقْتَ نَفْسِي وَأَنْتَ تَوَفَّاهَا، لَكَ مَمَاتُهَا وَمَحْيَاهَا، إِنْ أَحْيَيْتَهَا فَاحْفَظْهَا، وَإِنْ أَمَتَّهَا فَاغْفِرْ لَهَا، اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَافِيَةَ",
    says: "أمر به عبد الله بن عمر رضي الله عنهما رجلًا إذا أخذ مضجعه، وقال إنه سمعه", hadith: "مِنْ رَسُولِ اللَّهِ ﷺ", src: "صحيح مسلم (2712)" },
  { id: "samawat", name: "اللهم رب السماوات ورب الأرض", when: BED, times: NONE,
    dhikr: "اللَّهُمَّ رَبَّ السَّمَاوَاتِ وَرَبَّ الْأَرْضِ وَرَبَّ الْعَرْشِ الْعَظِيمِ، رَبَّنَا وَرَبَّ كُلِّ شَيْءٍ، فَالِقَ الْحَبِّ وَالنَّوَى، وَمُنْزِلَ التَّوْرَاةِ وَالْإِنْجِيلِ وَالْفُرْقَانِ، أَعُوذُ بِكَ مِنْ شَرِّ كُلِّ شَيْءٍ أَنْتَ آخِذٌ بِنَاصِيَتِهِ، اللَّهُمَّ أَنْتَ الْأَوَّلُ فَلَيْسَ قَبْلَكَ شَيْءٌ، وَأَنْتَ الْآخِرُ فَلَيْسَ بَعْدَكَ شَيْءٌ، وَأَنْتَ الظَّاهِرُ فَلَيْسَ فَوْقَكَ شَيْءٌ، وَأَنْتَ الْبَاطِنُ فَلَيْسَ دُونَكَ شَيْءٌ، اقْضِ عَنَّا الدَّيْنَ وَأَغْنِنَا مِنَ الْفَقْرِ",
    says: "لفظ الذكر من رواية أبي صالح، وكان يرويه عن أبي هريرة عن النبي ﷺ. وفي الطريق الثاني للحديث قال أبو هريرة رضي الله عنه:", hadith: "كَانَ رَسُولُ اللَّهِ ﷺ يَأْمُرُنَا إِذَا أَخَذْنَا مَضْجَعَنَا أَنْ نَقُولَ", src: "صحيح مسلم (2713)" },
  { id: "aslamtu", name: "اللهم أسلمت نفسي إليك", when: BED, times: NONE,
    dhikr: "اللَّهُمَّ أَسْلَمْتُ نَفْسِي إِلَيْكَ، وَفَوَّضْتُ أَمْرِي إِلَيْكَ، وَوَجَّهْتُ وَجْهِي إِلَيْكَ، وَأَلْجَأْتُ ظَهْرِي إِلَيْكَ، رَغْبَةً وَرَهْبَةً إِلَيْكَ، لَا مَلْجَأَ وَلَا مَنْجَا مِنْكَ إِلَّا إِلَيْكَ، آمَنْتُ بِكِتَابِكَ الَّذِي أَنْزَلْتَ، وَبِنَبِيِّكَ الَّذِي أَرْسَلْتَ",
    says: "أوصى ﷺ رجلًا أن يقوله إذا أراد مضجعه، وقال:", hadith: "فَإِنْ مُتَّ مُتَّ عَلَى الْفِطْرَةِ", src: "صحيح البخاري (6313)" },
];
const AFTER = "بعد كل صلاة";
const BAAD_SALAH = [
  { id: "istighfar", name: "الاستغفار واللهم أنت السلام", when: "بعد السلام", times: "الاستغفار ثلاث مرات", short: "ثلاث مرات",
    dhikr: "أَسْتَغْفِرُ اللَّهَ، أَسْتَغْفِرُ اللَّهَ، أَسْتَغْفِرُ اللَّهَ، اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ ذَا الْجَلَالِ وَالْإِكْرَامِ",
    says: "عن ثوبان رضي الله عنه قال:", hadith: "كَانَ رَسُولُ اللَّهِ ﷺ إِذَا انْصَرَفَ مِنْ صَلَاتِهِ اسْتَغْفَرَ ثَلَاثًا", src: "صحيح مسلم (591)" },
  { id: "mani", name: "اللهم لا مانع لما أعطيت", when: "بعد الصلاة المكتوبة", times: NONE,
    dhikr: "لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، اللَّهُمَّ لَا مَانِعَ لِمَا أَعْطَيْتَ، وَلَا مُعْطِيَ لِمَا مَنَعْتَ، وَلَا يَنْفَعُ ذَا الْجَدِّ مِنْكَ الْجَدُّ",
    says: "كتب المغيرة بن شعبة رضي الله عنه إلى معاوية رضي الله عنه", hadith: "أَنَّ النَّبِيَّ ﷺ كَانَ يَقُولُ فِي دُبُرِ كُلِّ صَلَاةٍ مَكْتُوبَةٍ", src: "صحيح البخاري (844)" },
  { id: "hawl", name: "لا حول ولا قوة إلا بالله", when: AFTER, times: NONE,
    dhikr: "لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَلَا نَعْبُدُ إِلَّا إِيَّاهُ، لَهُ النِّعْمَةُ وَلَهُ الْفَضْلُ وَلَهُ الثَّنَاءُ الْحَسَنُ، لَا إِلَهَ إِلَّا اللَّهُ مُخْلِصِينَ لَهُ الدِّينَ وَلَوْ كَرِهَ الْكَافِرُونَ",
    says: "قال عبد الله بن الزبير رضي الله عنهما:", hadith: "كَانَ رَسُولُ اللَّهِ ﷺ يُهَلِّلُ بِهِنَّ دُبُرَ كُلِّ صَلَاةٍ", src: "صحيح مسلم (594)" },
  { id: "tamam", name: "التسبيح وتمام المئة", when: AFTER, times: "33 تسبيحة، و33 تحميدة، و33 تكبيرة، والتهليل مرة", short: "33 لكل ذكر، ثم التهليل",
    dhikr: "سُبْحَانَ اللَّهِ، الْحَمْدُ لِلَّهِ، اللَّهُ أَكْبَرُ، ثم تمام المئة: لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ",
    says: "قال ﷺ:", hadith: "مَنْ سَبَّحَ اللَّهَ فِي دُبُرِ كُلِّ صَلَاةٍ ثَلَاثًا وَثَلَاثِينَ، وَحَمِدَ اللَّهَ ثَلَاثًا وَثَلَاثِينَ، وَكَبَّرَ اللَّهَ ثَلَاثًا وَثَلَاثِينَ، فَتِلْكَ تِسْعَةٌ وَتِسْعُونَ، وَقَالَ تَمَامَ الْمِائَةِ لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، غُفِرَتْ خَطَايَاهُ وَإِنْ كَانَتْ مِثْلَ زَبَدِ الْبَحْرِ", src: "صحيح مسلم (597)" },
  { id: "muaqqibat", name: "المعقبات، بأربع وثلاثين تكبيرة", when: "بعد الصلاة المكتوبة", times: "33 تسبيحة، و33 تحميدة، و34 تكبيرة", short: "33 و33 و34",
    dhikr: "سُبْحَانَ اللَّهِ، الْحَمْدُ لِلَّهِ، اللَّهُ أَكْبَرُ",
    says: "صيغة أخرى للتسبيح بعد الصلاة. قال ﷺ:", hadith: "دُبُرَ كُلِّ صَلَاةٍ مَكْتُوبَةٍ ثَلَاثٌ وَثَلَاثُونَ تَسْبِيحَةً، وَثَلَاثٌ وَثَلَاثُونَ تَحْمِيدَةً، وَأَرْبَعٌ وَثَلَاثُونَ تَكْبِيرَةً", src: "صحيح مسلم (596)" },
];

const LINKS = {
  "sabah-masa": ["أذكار الصباح والمساء", "ستة أذكار للصباح والمساء، وذكر من أذكار اليوم"],
  nawm: ["أذكار النوم", "تسعة أذكار تقال عند النوم"],
  "baad-salah": ["أذكار بعد الصلاة", "الاستغفار والتهليل والتسبيح"],
};
export const PAGES = [
  { slug: "sabah-masa", items: SABAH_MASA, h1: "أذكار الصباح والمساء من الصحيحين", title: "أذكار الصباح والمساء مكتوبة من صحيح البخاري ومسلم",
    desc: "أذكار الصباح والمساء مكتوبة بالتشكيل من صحيح البخاري وصحيح مسلم، مع وقت كل ذكر وعدده وفضله ورقم الحديث، وورقة PDF للطباعة.",
    lead: "ستة أذكار للصباح والمساء وذكر من أذكار اليوم، مكتوبة بالتشكيل، مع وقتها وعددها ورقم الحديث. واللفظ الكامل لذكر «أصبحنا» من صحيح ابن حبان.", extra: "واللفظ الكامل لذكر «أصبحنا» من صحيح ابن حبان بترقيم الإحسان. ", tight: true },
  { slug: "nawm", items: NAWM, h1: "أذكار النوم من الصحيحين", title: "أذكار النوم مكتوبة من صحيح البخاري ومسلم",
    desc: "أذكار النوم مكتوبة بالتشكيل من صحيح البخاري وصحيح مسلم: آية الكرسي والمعوذات والتسبيح وأدعية النوم، مع العدد ورقم الحديث وورقة PDF للطباعة.",
    lead: "تسعة أذكار تقال عند النوم، مكتوبة بالتشكيل مع عددها ورقم الحديث." },
  { slug: "baad-salah", items: BAAD_SALAH, h1: "أذكار بعد الصلاة من الصحيحين", title: "أذكار بعد الصلاة مكتوبة من صحيح البخاري ومسلم",
    desc: "أذكار بعد الصلاة المفروضة مكتوبة بالتشكيل من صحيح البخاري وصحيح مسلم: الاستغفار والتهليل والتسبيح، مع العدد ورقم الحديث وورقة PDF للطباعة.",
    lead: "الأذكار بعد السلام مكتوبة بالتشكيل، مع عددها ورقم الحديث." },
];

const pdf = (slug) => `/assets/adhkar-${slug}.pdf`;
const count = (x) => (x.times === NONE ? "لم يُذكر" : x.short ?? x.times);
const src = (x) => `<p class="src">${x.src}</p>`;
const text = (x) => x.quran
  ? `${x.quran.map(([name, t, first]) => `${name ? `<h3>${name}</h3>` : ""}${first ? `<p class="ayah">${first}</p>` : ""}<p class="ayah">${t}</p>`).join("")}<p class="src">${x.note}</p>`
  : `${x.morning ? "<h3>في المساء</h3>" : ""}<p class="dhikr">${x.dhikr}</p>${x.note ? `<p class="src">${x.note}</p>` : ""}`;
const morning = (m) => (m ? `<h3>في الصباح</h3><p class="dhikr">${m.short}</p><p>في الحديث نفسه: «${m.origin}»</p><p class="src">${m.originSrc}</p><p>${m.note}</p><p class="dhikr">${m.dhikr}</p><p>${m.says} «${m.hadith}»</p>${src(m)}` : "");
const TANZIL = '<p class="w tanzil">نص الآيات من <a href="https://tanzil.net">مشروع تنزيل (Tanzil.net)</a> برخصة CC BY 3.0، منقول دون تغيير.</p>';
const body = ({ slug, items, extra = "" }) => `<article class="w read">
<p><a class="btn" href="${pdf(slug)}" download>نزّل الأذكار PDF للطباعة</a></p>
${items.map((x) => `${x.group ? `<h2>${x.group}</h2>\n` : ""}<section class="qa" id="${x.id}">${x.group ? `<h3>${x.name}</h3>` : `<h2>${x.name}</h2>`}${text(x)}<p><b>الوقت:</b> ${x.when}. <b>العدد:</b> ${x.times}.</p><p>${x.says} «${x.hadith}»</p>${src(x)}${morning(x.morning)}</section>`).join("\n")}
<section aria-labelledby="table"><h2 id="table">جدول الأذكار وعددها</h2><table class="plan"><thead><tr><th scope="col">الذكر</th><th scope="col">الوقت</th><th scope="col">العدد</th></tr></thead>
<tbody>${items.map((x) => `<tr><th scope="row"><a href="#${x.id}">${x.name}</a></th><td>${x.when}</td><td>${count(x)}</td></tr>`).join("\n")}</tbody></table></section>
<section><h2>اقرأ أيضًا</h2><ul class="links">${Object.entries(LINKS).filter(([k]) => k !== slug).map(([k, [n, small]]) => `<li><a href="/adhkar/${k}/">${n}<small>${small}</small></a></li>`).join("")}<li><a href="/adhkar/fadl/">فضل الأذكار<small>أحاديث من الصحيحين برقمها</small></a></li><li><a href="/ramadan/duas/">أدعية رمضان<small>الإفطار وليلة القدر والقنوت</small></a></li><li><a href="/adhkar/">الأذكار في تطبيق سُنّة<small>الصباح والمساء والنوم، مع عدّاد</small></a></li></ul></section>
<p class="src">هذه أذكار من الصحيحين، وفي كتب السنة غيرها. ${extra}أرقام أحاديث الصحيحين بترقيم محمد فؤاد عبد الباقي. <a href="/sources/">مصادر المحتوى</a></p>
<aside class="cta"><p>«الأذكار» في تطبيق سُنّة للآيفون والآيباد، مجانًا.</p><a class="btn" href="https://apps.apple.com/app/id6791255718">نزّل من App Store</a></aside>
</article>`;
export const STYLE = "<style>@font-face{font-family:Amiri;src:url(/assets/amiri-quran-text.woff2) format(\"woff2\");font-display:swap}.ayah{font-family:Amiri,serif;font-size:1.6rem;line-height:2.1;color:var(--ink)}.dhikr{font-size:1.3rem;line-height:2.2;color:var(--ink)}.plan{width:100%;border-collapse:collapse;text-align:center;margin-bottom:16px}.plan th,.plan td{border:1px solid var(--line);padding:8px 6px}.plan thead th{background:var(--surface);color:var(--green)}.plan tbody a{display:flex;min-height:44px;align-items:center;justify-content:center}</style>";

/** القالب هو صفحة «فضل الأذكار» المنشورة: الرأس والتذييل والعدّاد منها، والباقي من هنا. */
export function render(shell, page) {
  const { slug, h1, title, desc, lead } = page, url = `https://ssunnah.com/adhkar/${slug}/`;
  const crumb = (position, name, item) => ({ "@type": "ListItem", position, name, item });
  const ld = { "@context": "https://schema.org", "@graph": [
    { "@type": "Article", headline: h1, description: desc, inLanguage: "ar", mainEntityOfPage: url, image: "https://ssunnah.com/assets/og.png", publisher: { "@type": "Organization", name: "سُنّة", url: "https://ssunnah.com/" } },
    { "@type": "BreadcrumbList", itemListElement: [crumb(1, "سُنّة", "https://ssunnah.com/"), crumb(2, "الأذكار", "https://ssunnah.com/adhkar/"), crumb(3, h1, url)] },
  ] };
  const swap = (html, re, to) => { if (!re.test(html)) throw new Error(`القالب تغيّر: ${re}`); return html.replace(re, () => to); };
  let h = shell;
  h = swap(h, /<title>.*?<\/title>/, `<title>${title} | سُنّة</title>`);
  h = swap(h, /<meta name="description" content=".*?">/, `<meta name="description" content="${desc}">`);
  h = swap(h, /<link rel="canonical" href=".*?">/, `<link rel="canonical" href="${url}">`);
  h = swap(h, /<meta property="og:url" content=".*?">/, `<meta property="og:url" content="${url}">`);
  h = swap(h, /<meta property="og:title" content=".*?">/, `<meta property="og:title" content="${title}">`);
  h = swap(h, /<meta property="og:description" content=".*?">/, `<meta property="og:description" content="${desc}">`);
  h = swap(h, /<script type="application\/ld\+json">[\s\S]*?<\/script>/, `<script type="application/ld+json">${JSON.stringify(ld)}</script>\n${STYLE}`);
  h = swap(h, /<span>فضل الأذكار<\/span><\/nav>\n<h1>.*?<\/h1>\n<p>.*?<\/p>/, `<span>${h1}</span></nav>\n<h1>${h1}</h1>\n<p>${lead}</p>`);
  h = swap(h, /<article class="w read">[\s\S]*?<\/article>/, body(page));
  h = swap(h, / aria-current="page"/, "");
  if (page.items.some((x) => x.quran)) h = swap(h, /<\/footer>/, `${TANZIL}</footer>`);
  const link = `<li><a href="/adhkar/${slug}/"`, nav = h.lastIndexOf(link, h.indexOf("<footer>"));
  if (nav < 0) throw new Error(`القائمة بلا رابط ${slug}`);
  return `${h.slice(0, nav + link.length)} aria-current="page"${h.slice(nav + link.length)}`;
}
export function buildAdhkar(check = false) {
  const shell = readFileSync(new URL("adhkar/fadl/index.html", root), "utf8");
  return PAGES.filter((page) => {
    const out = new URL(`adhkar/${page.slug}/index.html`, root), next = stamp(render(shell, page), `adhkar/${page.slug}/index.html`);
    let old = "";
    try { old = readFileSync(out, "utf8"); } catch { /* أول بناء */ }
    if (old !== next && !check) { mkdirSync(new URL(".", out), { recursive: true }); writeFileSync(out, next); }
    return old !== next;
  }).map((page) => page.slug);
}

const sheet = ({ slug, items, h1, lead, tight }) => `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>${h1}</title>
<style>@font-face{font-family:Amiri;src:url(${new URL("assets/amiri-quran-text.woff2", root)})}@font-face{font-family:Cairo;src:url(${new URL("assets/cairo-Regular.woff2", root)})}@font-face{font-family:Cairo;font-weight:700;src:url(${new URL("assets/cairo-Bold.woff2", root)})}
@page{size:A4;margin:${tight ? "6mm 12mm" : "11mm 14mm"}}body{font-family:Cairo;color:#17241E;font-size:${tight ? 9.7 : 10}pt;margin:0;zoom:${tight ? .94 : 1}}h1{font-size:18pt;margin:0;color:#1F5C46}p{margin:0}.in{color:#444F49;line-height:1.5}
section{border-top:.5pt solid #D6CEBB;padding:${tight ? 1 : 2}mm 0;break-inside:avoid}h3{font-size:9.5pt;margin:1mm 0 0;color:#444F49}.q{font-family:Amiri;font-size:${tight ? "13pt;line-height:1.6" : "15pt;line-height:1.75"}}h2{font-size:11pt;margin:0;color:#1F5C46}.d{font-size:${tight ? "11.5pt;line-height:1.55" : "13pt;line-height:1.8"}}.s{color:#444F49;font-size:9pt}h2.g{font-size:12.5pt}
footer{border-top:.5pt solid #D6CEBB;padding-top:2.5mm;color:#444F49;display:flex;justify-content:space-between;align-items:center}footer img{width:13mm;height:13mm}</style>
<h1>${h1}</h1><p class="in">${lead}</p>
${items.map((x) => `<section>${x.group ? `<h2 class="g">${x.group}</h2>` : ""}<h2>${x.name}</h2>${x.quran ? x.quran.map(([name, t, first]) => `${name ? `<h3>${name}</h3>` : ""}<p class="q">${first ? `${first}<br>` : ""}${t}</p>`).join("") : `${x.morning ? "<h3>في المساء</h3>" : ""}<p class="d">${x.dhikr}</p>`}<p class="s"><b>الوقت:</b> ${x.when}. <b>العدد:</b> ${x.times}. ${x.src}.</p>${x.morning ? `<h3>في الصباح</h3><p class="d">${x.morning.short}</p><p class="s">لفظ مختصر، ففي الحديث: «${x.morning.origin}» ${x.morning.originSrc}. وجاء بلفظ كامل:</p><p class="d">${x.morning.dhikr}</p><p class="s">${x.morning.src}.</p>` : ""}</section>`).join("")}
<footer><span>من سُنّة، مجاني للطباعة والتوزيع<br><span dir="ltr">ssunnah.com/adhkar/${slug}</span></span><span style="display:flex;align-items:center;gap:3mm;white-space:nowrap">تطبيق سُنّة للآيفون والآيباد<img src="${new URL("assets/qr.svg", root)}" alt=""></span></footer></html>`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const print = process.argv.indexOf("--print"), check = process.argv.includes("--check");
  if (print > 0) process.stdout.write(sheet(PAGES.find((p) => p.slug === process.argv[print + 1])));
  else { const old = buildAdhkar(check); if (check && old.length) { console.error(`${old.join("، ")}: قديمة، شغّل scripts/build-adhkar.mjs`); process.exitCode = 1; } }
}
