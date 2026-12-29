/* رابط «تدرّب على هذا المقطع»: قواعد الصحة والرسائل منقولة من MushafRangeLink.swift في التطبيق. لا يخزّن ولا يرسل شيئًا. */
(function (root) {
  "use strict";
  var FIELDS = ["surah", "from", "to", "times"], TIMES = [1, 3, 5, 7, 10];
  var ERRORS = {
    malformed: "رابط المقطع ناقص أو غير صالح.",
    surah: "لا توجد سورة بهذا الرقم.",
    reversed: "بداية المقطع بعد نهايته.",
    ayah: "المقطع يتجاوز آيات هذه السورة.",
    times: "عدد مرات التكرار غير مسموح."
  };

  // surahs[n-1] = [الاسم، عدد الآيات، أول صفحة، آخر صفحة]. تعيد null لرابط بلا قيم، و{error} لقيمة خاطئة: لا تصحيح إلى مقطع آخر.
  function parse(search, surahs) {
    var q = new URLSearchParams(search), v = {};
    if (!FIELDS.some(function (name) { return q.has(name); })) return null;
    for (var i = 0; i < FIELDS.length; i++) {
      var all = q.getAll(FIELDS[i]);
      if (all.length !== 1 || !/^[0-9]{1,18}$/.test(all[0])) return { error: ERRORS.malformed };
      v[FIELDS[i]] = Number(all[0]);
    }
    if (v.surah < 1 || v.surah > surahs.length) return { error: ERRORS.surah };
    if (v.from > v.to) return { error: ERRORS.reversed };
    if (TIMES.indexOf(v.times) < 0) return { error: ERRORS.times };
    if (v.from < 1 || v.to > surahs[v.surah - 1][1]) return { error: ERRORS.ayah };
    return v;
  }

  function describe(v, surahs) {
    var s = surahs[v.surah - 1], first = s[2], last = s[3];
    return {
      title: "سورة " + s[0],
      ayahs: v.from === v.to ? "الآية " + v.from : "من الآية " + v.from + " إلى الآية " + v.to,
      times: v.times === 1 ? "مرة واحدة" : v.times + " مرات",
      pages: first === last ? "صفحة " + first : "من صفحة " + first + " إلى " + last,
      app: "majlisilm://mushaf/repeat?" + FIELDS.map(function (name) { return name + "=" + v[name]; }).join("&"),
      page: "/quran/surah-stories/" + v.surah + "/"
    };
  }

  root.MushafRepeat = { parse: parse, describe: describe, TIMES: TIMES, ERRORS: ERRORS };

  var d = root.document;
  if (!d) return;
  var surahs = JSON.parse(d.getElementById("surahs").textContent);
  var v = parse(root.location.search, surahs);
  if (!v) return;
  var $ = function (id) { return d.getElementById(id); };
  if (v.error) {
    $("err-text").textContent = v.error;
    $("err").hidden = false;
    return;
  }
  var out = describe(v, surahs);
  ["title", "ayahs", "times", "pages"].forEach(function (k) { $("seg-" + k).textContent = out[k]; });
  $("seg-open").setAttribute("href", out.app);
  $("seg-page").setAttribute("href", out.page);
  $("seg-page").textContent = "صفحة " + out.title + " في الموقع";
  $("seg").hidden = false;
  d.querySelector('meta[name="apple-itunes-app"]').setAttribute("content", "app-id=6791255718, app-argument=" + out.app);
})(typeof window === "undefined" ? globalThis : window);
