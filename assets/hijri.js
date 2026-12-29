/* التاريخ الهجري بتقويم أم القرى عبر Intl، وهو التقويم الذي يستعمله تطبيق سُنّة. يعمل في المتصفح، ولا يرسل شيئًا.
   كل تاريخ ميلادي هنا يوم UTC خالص، فلا تغيّره المنطقة الزمنية ولا التوقيت الصيفي. */
(function (root) {
  "use strict";
  var DAY = 864e5, MIN = 1356, MAX = 1500;
  var MONTHS = ["محرم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى", "جمادى الآخرة", "رجب", "شعبان", "رمضان", "شوال", "ذو القعدة", "ذو الحجة"];
  var GMONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  var WEEK = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  var fmt = null;

  function utc(y, m, d) { var x = new Date(Date.UTC(2000, m - 1, d)); x.setUTCFullYear(y, m - 1, d); return x; }
  function add(date, n) { return new Date(date.getTime() + n * DAY); }

  function toHijri(date) {
    var p = {};
    fmt.formatToParts(date).forEach(function (x) { p[x.type] = parseInt(x.value, 10); });
    return { y: p.year, m: p.month, d: p.day };
  }

  // المتصفح الذي لا يعرف التقويم يعود صامتًا إلى الميلادي، فنتحقق من اسمه ومن يوم معلوم.
  function supported() {
    try {
      fmt = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { timeZone: "UTC", year: "numeric", month: "numeric", day: "numeric" });
      if (fmt.resolvedOptions().calendar !== "islamic-umalqura") return false;
      var h = toHijri(utc(2026, 10, 14));
      return h.y === 1448 && h.m === 5 && h.d === 3;
    } catch (e) { return false; }
  }

  // يقدّر اليوم بمتوسط الشهر القمري ثم يبحث حوله؛ null إن لم يوجد التاريخ (كالثلاثين من شهر ناقص).
  function toGregorian(y, m, d) {
    if (!(y >= MIN && y <= MAX && m >= 1 && m <= 12 && d >= 1 && d <= 30) || y % 1 || m % 1 || d % 1) return null;
    var guess = add(utc(622, 7, 19), Math.floor(((y - 1) * 12 + m - 1) * 29.530588 + d - 1));
    for (var i = 0; i <= 6; i++) {
      for (var s = 0; s < 2; s++) {
        var at = add(guess, s ? -i : i), h = toHijri(at);
        if (h.y === y && h.m === m && h.d === d) return at;
      }
    }
    return null;
  }

  function monthDays(y, m) {
    var at = toGregorian(y, m, 1), out = [];
    while (at && toHijri(at).m === m) { out.push(at); at = add(at, 1); }
    return out;
  }

  // مدخل حقل التاريخ: YYYY-MM-DD حقيقي يقع في مدى السنوات المدعومة.
  function parseISO(text) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text || "");
    if (!m) return null;
    var d = utc(+m[1], +m[2], +m[3]);
    if (d.toISOString().slice(0, 10) !== text) return null;
    var h = toHijri(d);
    return h.y >= MIN && h.y <= MAX && d.getTime() > utc(1900, 1, 1).getTime() ? d : null;
  }

  function today(now) { now = now || new Date(); return utc(now.getFullYear(), now.getMonth() + 1, now.getDate()); }
  function hijriText(h) { return h.d + " " + MONTHS[h.m - 1] + " " + h.y + " هـ"; }
  function gregText(d) { return d.getUTCDate() + " " + GMONTHS[d.getUTCMonth()] + " " + d.getUTCFullYear() + " م"; }
  function remaining(n) {
    if (n < 0) return "مضى";
    if (n < 3) return ["اليوم", "غدًا", "بعد يومين"][n];
    return "بعد " + n + (n % 100 >= 3 && n % 100 <= 10 ? " أيام" : " يومًا");
  }
  // عدد الأيام بتمييزه: يوم واحد، يومان، 3 أيام، 11 يومًا، 100 يوم.
  function dayCount(n) {
    var r = n % 100;
    if (n === 1) return "يوم واحد";
    if (n === 2) return "يومان";
    return n + (r >= 3 && r <= 10 ? " أيام" : r >= 11 ? " يومًا" : " يوم");
  }
  // رمضان الجاري أو القادم من يوم معلوم؛ day رقم اليوم فيه، أو صفر إن لم يبدأ.
  function nextRamadan(now) {
    var h = toHijri(now), y = h.m > 9 ? h.y + 1 : h.y, at = toGregorian(y, 9, 1);
    return { y: y, at: at, day: h.m === 9 ? h.d : 0, left: Math.round((at - now) / DAY) };
  }
  function ramadanText(r) {
    return r.day ? "اليوم " + r.day + " رمضان " + r.y + " هـ" : (r.left === 2 ? "بقي يومان" : "بقي " + dayCount(r.left)) + " على رمضان " + r.y + " هـ";
  }
  function weekday(d) { return WEEK[d.getUTCDay()]; }

  root.Hijri = { MIN: MIN, MAX: MAX, MONTHS: MONTHS, WEEK: WEEK, utc: utc, add: add, supported: supported, toHijri: toHijri, toGregorian: toGregorian, monthDays: monthDays, parseISO: parseISO, today: today, hijriText: hijriText, gregText: gregText, weekday: weekday, remaining: remaining, dayCount: dayCount, nextRamadan: nextRamadan, ramadanText: ramadanText };

  if (typeof document === "undefined") return;
  var $ = function (id) { return document.getElementById(id); };
  // عدّاد رمضان في صفحة الختمة وصفحة التاريخ. بلا تقويم أم القرى يبقى التاريخ المكتوب وحده.
  function showRamadan() {
    var left = $("ramadan-left"), now = today(), fixed = Number(left.getAttribute("data-ramadan-year")), r;
    if (fixed >= MIN && fixed <= MAX && fixed % 1 === 0) {
      // الصفحة المؤرخة تعرض رمضان سنتها فقط، ولا تنتقل إلى السنة التالية تحت عنوان قديم.
      var start = toGregorian(fixed, 9, 1), end = toGregorian(fixed, 10, 1);
      if (!start || !end) return;
      var days = Math.round((start - now) / DAY);
      r = { y: fixed, at: start, day: now >= start && now < end ? 1 - days : 0, left: days };
      left.textContent = now >= end ? "انتهى رمضان " + fixed + " هـ وفق تقويم أم القرى." : ramadanText(r);
    } else {
      r = nextRamadan(now);
      left.textContent = ramadanText(r);
    }
    $("ramadan-date").textContent = "أول رمضان " + r.y + " هـ: " + weekday(r.at) + " " + gregText(r.at);
  }
  // صفحة التاريخ تشغّل هذا الملف قبل أقسامها اللاحقة حتى لا تدفعها الأداة بعد الرسم (CLS)، فما يخصها ينتظر تمام القراءة.
  function parsed(fn, id) { if (document.readyState === "loading" && !(id && $(id))) document.addEventListener("DOMContentLoaded", fn); else fn(); }
  parsed(function () {
    if (!$("ramadan-left") || !supported()) return;
    showRamadan();
    setInterval(showRamadan, 60000);
  }, "ramadan-date");
  if (!$("hijri-today")) return;
  if (!supported()) {
    $("hijri-unsupported").hidden = false;
    $("hijri-today").textContent = "";
    return;
  }

  function showToday() {
    var now = today();
    $("hijri-today").textContent = weekday(now) + " " + hijriText(toHijri(now));
    $("hijri-greg").textContent = "الموافق " + gregText(now);
  }
  showToday();
  setInterval(showToday, 60000);
  // جدول المواعيد في الصفحة: كم بقي على كل موعد، بحساب اليوم على الجهاز.
  parsed(function () {
    Array.prototype.forEach.call(document.querySelectorAll("#dates tr[data-d]"), function (row) {
      var left = Math.round((parseISO(row.getAttribute("data-d")) - today()) / DAY), small = document.createElement("small");
      small.textContent = remaining(left);
      row.lastElementChild.appendChild(small);
    });
  });
  if (!$("hijri-app")) return;
  $("hijri-app").hidden = false;

  var g2h = $("g2h"), h2g = $("h2g"), now = today(), h = toHijri(now), view = { y: h.y, m: h.m };
  MONTHS.forEach(function (name, i) { h2g.elements.m.add(new Option(name, String(i + 1))); });
  g2h.elements.g.value = now.toISOString().slice(0, 10);
  h2g.elements.d.value = h.d;
  h2g.elements.m.value = String(h.m);
  h2g.elements.y.value = h.y;

  function convertG() {
    var d = parseISO(g2h.elements.g.value);
    $("g2h-out").textContent = d ? weekday(d) + " " + hijriText(toHijri(d)) : "اختر تاريخًا ميلاديًا صحيحًا بين سنتي " + MIN + " و" + MAX + " هـ.";
  }
  function convertH() {
    var e = h2g.elements, y = Number(e.y.value), m = Number(e.m.value), d = Number(e.d.value), at = toGregorian(y, m, d);
    $("h2g-out").textContent = at ? weekday(at) + " " + gregText(at)
      : y >= MIN && y <= MAX && d === 30 ? "هذا الشهر 29 يومًا في تقويم أم القرى."
      : "اكتب يومًا من 1 إلى 30 وسنة من " + MIN + " إلى " + MAX + ".";
  }

  function month() {
    var days = monthDays(view.y, view.m), body = $("cal-body"), row, t = today().getTime();
    $("cal-title").textContent = MONTHS[view.m - 1] + " " + view.y + " هـ";
    body.textContent = "";
    var lead = days[0].getUTCDay();
    for (var i = 0; i < Math.ceil((lead + days.length) / 7) * 7; i++) {
      if (i % 7 === 0) row = body.insertRow();
      var cell = row.insertCell(), d = days[i - lead];
      if (!d) continue;
      var b = document.createElement("b"), s = document.createElement("small");
      b.textContent = i - lead + 1;
      s.textContent = d.getUTCDate() + "/" + (d.getUTCMonth() + 1);
      cell.appendChild(b);
      cell.appendChild(s);
      cell.title = gregText(d);
      if (d.getTime() === t) cell.setAttribute("aria-current", "date");
    }
    $("cal-prev").disabled = view.y === MIN && view.m === 1;
    $("cal-next").disabled = view.y === MAX && view.m === 12;
  }
  function move(step) {
    var n = view.y * 12 + view.m - 1 + step;
    view = { y: Math.floor(n / 12), m: n % 12 + 1 };
    month();
  }

  [g2h, h2g].forEach(function (f) { f.addEventListener("submit", function (e) { e.preventDefault(); }); });
  g2h.addEventListener("input", convertG);
  h2g.addEventListener("input", convertH);
  $("cal-prev").addEventListener("click", function () { move(-1); });
  $("cal-next").addEventListener("click", function () { move(1); });
  $("cal-now").addEventListener("click", function () { var x = toHijri(today()); view = { y: x.y, m: x.m }; month(); });
  convertG();
  convertH();
  month();
})(typeof globalThis !== "undefined" ? globalThis : this);
