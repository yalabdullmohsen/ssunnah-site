// صفحة 404: يعرض للرابط القديم أقرب قسم حالي، بلا تحويل تلقائي ولا إرسال. الجدول يفحصه scripts/test-moved.mjs.
var Moved = (function () {
  var SECTIONS = [
    [["/lessons/", "/annual-courses", "/occasions-lessons", "/sheikhs"], "/lessons/", "دليل الدروس"],
    [["/quran/people", "/prophets/tree", "/prophets/isa", "/stories"], "/prophets/", "قصص الأنبياء"],
    [["/quran/", "/quran-hub", "/tafsir", "/mutashabihat"], "/quran/surah-stories/", "قصص السور"],
    [["/daily-wird"], "/wird/", "حاسبة الورد اليومي"],
    [["/adhkar/", "/duas"], "/adhkar/", "صفحة الأذكار"],
    [["/hadith/", "/arbaeen-nawawi"], "/hadith/", "صفحة الحديث"],
    [["/competitions"], "/quiz/", "اختبر معلوماتك"],
    [["/contact"], "https://yalabdullmohsen.github.io/sunnah-legal/support.html", "الدعم"]
  ];
  function find(path) {
    var p = String(path).replace(/\/+$/, "") || "/";
    for (var i = 0; i < SECTIONS.length; i++) {
      var hit = SECTIONS[i][0].some(function (prefix) {
        if (prefix.slice(-1) === "/") return p.indexOf(prefix) === 0;
        return p === prefix || p.indexOf(prefix + "/") === 0;
      });
      if (hit) return { href: SECTIONS[i][1], title: SECTIONS[i][2] };
    }
    return null;
  }
  return { find: find, SECTIONS: SECTIONS };
})();
if (typeof document !== "undefined") {
  (function () {
    var found = Moved.find(location.pathname), box = document.getElementById("moved");
    if (!found || !box) return;
    var a = document.createElement("a");
    a.href = found.href; a.textContent = found.title;
    box.append("لم تعد هذه الصفحة منشورة على الموقع. أقرب قسم حالي: ", a, ".");
    box.hidden = false;
  })();
}
