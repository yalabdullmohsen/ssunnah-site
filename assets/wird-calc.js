/* «كم صفحة أقرأ يوميًا؟»: نقل جزء الجدول من QuranWirdPlan.schedule في تطبيق سُنّة (بلا مضاعفة رمضان).
   الحالات المشتركة مع Swift في scripts/wird-cases.json. يعمل في المتصفح وحده: لا شبكة ولا حفظ ولا مدخلات في الرابط. */
(function (root) {
  "use strict";
  var ENABLED = true; // مفتاح التعطيل: false يخفي الحاسبة ويُبقي الصفحة.
  var PAGES = 604, MAX_DAYS = 4000;

  // أرقام ٠-٩ و۰-۹ و0-9؛ غير ذلك NaN.
  function number(text) {
    var s = String(text).trim().replace(/[٠-٩۰-۹]/g, function (d) { return d.charCodeAt(0) & 0xf; });
    return /^\d+$/.test(s) ? Number(s) : NaN;
  }

  function parseDay(key) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key || "");
    if (!m) return NaN;
    var ms = Date.UTC(+m[1], +m[2] - 1, +m[3]);
    return new Date(ms).toISOString().slice(0, 10) === key ? ms : NaN;
  }

  // plan = {startDay, totalPages, kind: "span"|"daily", value, restWeekdays: [1 الأحد … 7 السبت]}
  function schedule(plan) {
    var start = parseDay(plan.startDay), total = plan.totalPages, rest = plan.restWeekdays || [], out = [], prev = 0, i;
    if (isNaN(start)) return [];
    function dayAt(n) {
      var d = new Date(start + n * 864e5);
      return { key: d.toISOString().slice(0, 10), rest: rest.length < 7 && rest.indexOf(d.getUTCDay() + 1) >= 0 };
    }
    function push(d, cum) { out.push({ dayKey: d.key, startIndex: prev, pages: cum - prev, isRest: d.rest }); prev = cum; }
    if (plan.kind === "span") {
      var days = [], readers = 0, acc = 0;
      for (i = 0; i < Math.max(Math.floor(plan.value), 1); i++) { days.push(dayAt(i)); if (!days[i].rest) readers++; }
      // لا تزيد أيام القراءة على الصفحات: تُقصَّر المدة من آخرها.
      while (readers > total) { if (!days.pop().rest) readers--; }
      days.forEach(function (d) {
        if (d.rest) { push(d, prev); return; }
        acc++;
        push(d, acc === readers ? total : Math.round(total * acc / readers));
      });
      while (out.length && out[out.length - 1].isRest) out.pop();
    } else {
      var sum = 0;
      for (i = 0; prev < total && i < MAX_DAYS; i++) {
        var d = dayAt(i);
        if (d.rest) { push(d, prev); continue; }
        sum += plan.value;
        push(d, Math.min(total, Math.max(Math.round(sum), prev + 1)));
      }
    }
    return out;
  }

  // full: ختمة كاملة تعود إلى صفحة البداية؛ end: إلى آخر المصحف؛ left: ما بقي بعدد يذكره القارئ.
  function totalPages(mode, startPage, left) {
    if (!(startPage >= 1 && startPage <= PAGES)) return NaN;
    if (mode === "full") return PAGES;
    if (mode === "end") return PAGES - startPage + 1;
    return left >= 1 && left <= PAGES ? left : NaN;
  }

  function counted(n, one, two, few, many) {
    if (n === 1) return one;
    if (n === 2) return two;
    return n + " " + (n % 100 >= 3 && n % 100 <= 10 ? few : many);
  }
  // بعد «تقرأ … في» (نصب وجر) أو في خبر مرفوع (nominative).
  function pagesText(n, nominative) { return counted(n, "صفحة واحدة", nominative ? "صفحتان" : "صفحتين", "صفحات", "صفحة"); }
  function daysText(n, nominative) { return counted(n, "يوم واحد", nominative ? "يومان" : "يومين", "أيام", "يومًا"); }

  // «20 صفحة في 26 يومًا، و21 صفحة في 4 أيام»، من الجدول نفسه.
  function distribution(days) {
    var by = {};
    days.forEach(function (d) { if (!d.isRest) by[d.pages] = (by[d.pages] || 0) + 1; });
    return Object.keys(by).map(Number).sort(function (a, b) { return by[b] - by[a] || a - b; })
      .map(function (p) { return pagesText(p) + " في " + daysText(by[p]); }).join("، و");
  }

  root.WirdCalc = { PAGES: PAGES, number: number, schedule: schedule, totalPages: totalPages, distribution: distribution };

  if (typeof document === "undefined") return;
  var form = document.getElementById("wird-form");
  if (!form || !ENABLED) return;
  var $ = function (id) { return document.getElementById(id); };
  var out = $("wird-out"), sum = $("wird-sum");
  var dateText = new Intl.DateTimeFormat("ar-KW-u-ca-gregory-nu-latn", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  var dayText = function (key) { return dateText.format(new Date(key + "T00:00:00Z")); };

  function el(tag, text, cls) {
    var n = document.createElement(tag);
    if (text) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  }

  function table(days, offset, startPage, caption) {
    var t = el("table"), head = el("tr"), body = el("tbody");
    t.appendChild(el("caption", caption));
    ["اليوم", "وردك"].forEach(function (h) { var th = el("th", h); th.scope = "col"; head.appendChild(th); });
    t.appendChild(el("thead")).appendChild(head);
    days.forEach(function (d, i) {
      var tr = el("tr", "", d.isRest ? "rest" : ""), th = el("th", "اليوم " + (offset + i + 1));
      th.scope = "row";
      th.appendChild(el("small", dayText(d.dayKey)));
      tr.appendChild(th);
      tr.appendChild(el("td", d.isRest ? "راحة" : root.Khatma.label(d.startIndex, d.pages, startPage)));
      body.appendChild(tr);
    });
    t.appendChild(body);
    return t;
  }

  function fail(input, message) {
    sum.textContent = message;
    if (input) input.setAttribute("aria-invalid", "true");
  }

  function update() {
    var mode = $("wird-mode").value, kind = $("wird-kind").value, startEl = $("wird-start"), leftEl = $("wird-left"), valueEl = $("wird-value"), dateEl = $("wird-date");
    $("wird-left-field").hidden = mode !== "left";
    $("wird-start-label").textContent = mode === "left" ? "الصفحة التي ستقرأ منها" : "صفحة البداية";
    $("wird-value-label").textContent = kind === "span" ? "عدد الأيام (تشمل الراحة)" : "الصفحات في يوم القراءة";
    out.textContent = "";
    [startEl, leftEl, valueEl, dateEl].forEach(function (n) { n.removeAttribute("aria-invalid"); });
    var startPage = number(startEl.value), value = number(valueEl.value);
    if (!(startPage >= 1 && startPage <= PAGES)) return fail(startEl, "اكتب رقم صفحة من 1 إلى 604.");
    var total = totalPages(mode, startPage, number(leftEl.value));
    if (!total) return fail(leftEl, "اكتب عدد الصفحات الباقية من 1 إلى 604.");
    var max = kind === "span" ? 1000 : PAGES;
    if (!(value >= 1 && value <= max)) return fail(valueEl, "اكتب عددًا من 1 إلى " + max + ".");
    if (isNaN(parseDay(dateEl.value))) return fail(dateEl, "اختر يوم البداية.");
    var rest = [].slice.call(form.querySelectorAll("input[type=checkbox]:checked")).map(function (c) { return Number(c.value); });
    if (rest.length === 7) return fail(null, "اترك يومًا واحدًا على الأقل للقراءة.");
    var days = schedule({ startDay: dateEl.value, totalPages: total, kind: kind, value: value, restWeekdays: rest });
    if (!days.length) return fail(null, "كل أيام هذه المدة راحة. زد المدة أو غيّر أيام الراحة.");
    var last = days[days.length - 1];
    if (last.startIndex + last.pages < total) return fail(valueEl, "الخطة أطول من " + MAX_DAYS + " يوم. زد الصفحات أو قلّل أيام الراحة.");
    var readers = days.filter(function (d) { return !d.isRest; }).length;
    sum.textContent = "";
    sum.appendChild(el("strong", "تقرأ " + distribution(days) + "."));
    sum.appendChild(el("span", "المجموع " + pagesText(total, true) + "، أيام القراءة: " + readers + "، وأيام الراحة: " + (days.length - readers) + "."));
    sum.appendChild(el("span", "آخر يوم قراءة: " + dayText(last.dayKey) + "، وورده: " + root.Khatma.label(last.startIndex, last.pages, startPage) + "."));
    out.appendChild(table(days.slice(0, 7), 0, startPage, days.length > 7 ? "الأسبوع الأول" : "الخطة"));
    if (days.length > 7) {
      var more = el("details");
      more.appendChild(el("summary", "اعرض بقية الخطة (" + daysText(days.length - 7, true) + ")"));
      // يُبنى عند الفتح فقط: قد تبلغ الخطة آلاف الأيام.
      more.addEventListener("toggle", function () {
        if (more.open && more.childNodes.length === 1) more.appendChild(table(days.slice(7), 7, startPage, "بقية الخطة"));
      });
      out.appendChild(more);
    }
  }

  var now = new Date(), two = function (n) { return (n < 10 ? "0" : "") + n; };
  $("wird-date").value = now.getFullYear() + "-" + two(now.getMonth() + 1) + "-" + two(now.getDate());
  form.hidden = false;
  form.addEventListener("input", update);
  form.addEventListener("change", update);
  form.addEventListener("submit", function (e) { e.preventDefault(); update(); });
  update();
})(typeof globalThis !== "undefined" ? globalThis : this);
