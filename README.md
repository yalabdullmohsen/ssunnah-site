# ssunnah-site

صفحة تطبيق سُنّة على ssunnah.com. صفحات ثابتة تُنشر من الفرع `main` عبر GitHub Pages. الطلب الخارجي الوحيد عدّاد زيارات Cloudflare Web Analytics.

سياسة الخصوصية وصفحة الدعم في مستودع `sunnah-legal`، والمساران `/privacy` و`/support` يحوّلان إليهما. خط Cairo وخط Amiri (لنص الآيات، مجموعة محارف مختصرة) برخصة OFL المرفقة لكل منهما.

## الفحوص قبل الدمج

`node scripts/check-all.mjs --base=origin/main` يشغّل كل الاختبارات وفحوص المولّدات و`check-seo.mjs` (روابط مكسورة، صفحات وأقسام فارغة، شرطات في النص الظاهر، عنوان منشور اختفى بلا تحويل). ومنها `check-verses.mjs`: كل آية مقتبسة تطابق المصحف حروفًا وحركات. ويشغّله `.github/workflows/checks.yml` لكل طلب دمج. وفحص مطابقة المحتوى لبيانات التطبيق يحتاج مجلد البيانات: `node scripts/check-content.mjs <مجلد app/ios/Data>`.

نص خاطئ في بيانات التطبيق يُصحح في `FIXES` أو يُحجب في `LESSONS_HELD` بـ`scripts/build-content.mjs`، لا في الصفحة وحدها، حتى لا يعيده التوليد.

## تطبيق الويب (PWA)

`sw.js` يخزّن الصفحات المزارة والأساسية (HTML وCSS وJS من الشبكة أولًا). عند تغيير قائمة `CORE` أو منطق التخزين يُرفع `CACHE`. اختباره: `node scripts/test-sw.mjs`.

## فهرس الصفحات للبحث الآلي

يولّد `node scripts/build-discovery.mjs` ملف `llms-full.txt` من خريطة الموقع وعناوين الصفحات وأوصافها المنشورة. يستدعيه مولّد المحتوى أيضًا؛ بعد تعديل صفحة يدوية أو خريطة الموقع شغّله ثم تحقق باستخدام `node scripts/build-discovery.mjs --check` و`node scripts/test-discovery.mjs`. الملف فهرس اختياري للبحث، لا يضمن الفهرسة أو توصيات الذكاء الاصطناعي.

## دليل الصفحات في الذيل

`scripts/site-nav.mjs` مصدر واحد لدليل صفحات الموقع في ذيل كل صفحة عربية. بعد إضافة صفحة قسم أضف رابطها إلى `GROUPS` ثم شغّل `node scripts/site-nav.mjs`، و`--check` يفحصه. ويمنع `node scripts/test-site-nav.mjs` بقاء صفحة قسم خارج الدليل أو صفحة بروابط داخلية قليلة.

## عدّاد الزيارات

سطر Cloudflare Web Analytics في كل صفحة عامة، يضيفه `node scripts/analytics.mjs` (ومولّد المحتوى يضعه في صفحاته)، وفحصه `node scripts/analytics.mjs --check`. مستثنى من أدوات التضمين وصفحة الانقطاع وصفحات التحويل، ومن `/khatma/group/` و`/hifz-review/` لأن روابطهما تحمل بيانات بعد # وتَعِدان ألا تصل إلى أحد.

## إبلاغ محركات البحث

بعد كل دمج مناسب في `main` يرسل `.github/workflows/indexnow.yml` الصفحات العامة الجديدة والتي تغيّر متنها أو عنوانها أو بياناتها الوصفية أو صورها المشار إليها، والصفحات العامة المحذوفة فعلًا، إلى IndexNow (Bing وYandex وNaver وSeznam وYep). يتحقق من الخريطة الحية وبصمات الصفحات والصور المعنية وحالة الحذف قبل الإرسال. لا يرسل تغييرات التنسيق وحدها أو الصفحات خارج الخريطة. عند فشل التحقق أو غموض نتيجة الإرسال يتوقف الإبلاغ للمراجعة بدل تكرار الطلب تلقائيًا؛ الاستثناء استجابة 429 الصريحة ذات مهلة إعادة محاولة محدودة. لا يوجد إرسال شامل تلقائيًا عند فساد الخريطة السابقة. لإرسالها كلها شغّل سير العمل يدويًا. الإبلاغ لا يضمن الفهرسة، وجوجل لا يستعمل IndexNow.

## زر التنزيل وشريطه

`scripts/app-cta.mjs` مصدر واحد لزر التنزيل في الترويسة والشريط أسفل الشاشة، ويضيفهما لكل صفحة (`--check` يفحص). و`assets/pwa.js` يبدّلهما بحسب الجهاز: أندرويد إلى طريقة إضافة الموقع في `/android/`، والحاسوب إلى `/download/` وفيها رمز QR. وشريط أبل الذكي وسم `apple-itunes-app` في كل صفحة عامة، ولا يظهر إلا في Safari.

## روابط المتجر وقياسها

معرّف مزوّد App Store في ثابت `PT` بـ`scripts/partner-link.mjs`، وهو فارغ فتبقى الروابط عادية. بعد وضعه شغّل `node scripts/partner-link.mjs --apply` (و`--check` يفحص)، فيأخذ كل رابط رمز قسمه (`web-mushaf`…) بلا كوكيز ولا تتبع. المولّدات تسم ما تكتبه بنفسها.

## جداول الختمة والورد

`node scripts/build-tables.mjs` يكتب جداول `/ramadan/` و`/wird/` من منطق `assets/khatma.js` نفسه، وأمثلة `/hifz-review/` من `assets/hifz-review.js`، ومواعيد `/hijri/` وملف `assets/hijri.ics` من `assets/hijri.js` (السنوات في `scripts/hijri-dates.mjs`)، و`--check` يفحصها. والورقة `assets/khatma-ramadan-29.pdf` من `node scripts/build-tables.mjs --print` ثم تحويلها إلى PDF بمقاس A4.

## فهرس القرآن

`node scripts/build-adhkar.mjs` يولّد `/adhkar/sabah-masa/` و`/adhkar/nawm/` و`/adhkar/baad-salah/` من النصوص المكتوبة فيه بأرقامها في الصحيحين (و`--check` يفحصها، و`--print <الاسم>` يطبع ورقة `assets/adhkar-<الاسم>.pdf`).

`node scripts/build-arbaeen.mjs` يولّد `/arbaeen-nawawi/` من `scripts/arbaeen.json` (المتن مطابق للمطبوع المحقق في بيانات التطبيق)، و`--check` يفحصها.

`scripts/mushaf-data.json` فيه صفحات السور والأجزاء بمصحف المدينة، و`node scripts/build-mushaf.mjs` يولّد `/quran/` منه (و`--check` يفحصها)، وصفحات السور تأخذ منه قسم «في أي جزء وصفحة» عبر مولّد المحتوى. والورقة `assets/quran-index.pdf` من `--print` ثم تحويلها إلى PDF بمقاس A4.
