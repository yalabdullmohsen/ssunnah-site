# ssunnah-site

صفحة تطبيق سُنّة على ssunnah.com. صفحة ثابتة بلا تتبّع ولا طلبات خارجية، تُنشر من الفرع `main` عبر GitHub Pages.

سياسة الخصوصية وصفحة الدعم في مستودع `sunnah-legal`، والمساران `/privacy` و`/support` يحوّلان إليهما. خط Cairo برخصة OFL المرفقة.

## تطبيق الويب (PWA)

`sw.js` يخزّن الصفحات المزارة والأساسية (HTML وCSS وJS من الشبكة أولًا). عند تغيير قائمة `CORE` أو منطق التخزين يُرفع `CACHE`. اختباره: `node scripts/test-sw.mjs`.
