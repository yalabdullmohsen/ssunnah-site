/* خطة ختمة رمضان: المنطق نفسه في تطبيق سُنّة (RamadanWird و QuranWirdPlan.schedule). يعمل في المتصفح، ولا يرسل شيئًا. */
(function (root) {
  "use strict";
  var PAGES = 604, PRAYERS = ["الفجر", "الظهر", "العصر", "المغرب", "العشاء"];

  function fits(khatmas, days) { return (khatmas === 1 || khatmas === 2) && days >= khatmas && days <= 30; }

  // توزيع تراكمي: صفحات اليوم = تقريب (604×رقم اليوم ÷ المدة) ناقص ما سبقه.
  function schedule(days) {
    var out = [], prev = 0;
    for (var i = 1; i <= days; i++) {
      var cum = i === days ? PAGES : Math.round(PAGES * i / days);
      out.push({ startIndex: prev, pages: cum - prev });
      prev = cum;
    }
    return out;
  }

  function portions(day) {
    var base = Math.floor(day.pages / 5), extra = day.pages % 5, at = day.startIndex, out = [];
    for (var i = 0; i < 5; i++) {
      var count = base + (i < extra ? 1 : 0);
      if (!count) continue;
      out.push({ prayer: PRAYERS[i], startIndex: at, count: count });
      at += count;
    }
    return out;
  }

  function label(startIndex, count, startPage) {
    var from = ((startPage || 1) - 1 + startIndex) % PAGES + 1, to = from + count - 1;
    if (count === 1) return "صفحة " + from;
    if (to <= PAGES) return "الصفحات " + from + " إلى " + to;
    return "الصفحات " + from + " إلى " + PAGES + "، ثم الصفحات 1 إلى " + (to - PAGES);
  }

  // ختمتان: خطتان متتابعتان، للأولى النصف الأكبر من الأيام.
  function plans(khatmas, days) {
    if (!fits(khatmas, days)) return [];
    if (khatmas === 1) return [schedule(days)];
    var first = Math.ceil(days / 2);
    return [schedule(first), schedule(days - first)];
  }

  // أقل عدد صفحات لليوم وأكثره، من الجدول نفسه.
  function perDay(khatmas, days) {
    var n = [].concat.apply([], plans(khatmas, days)).map(function (x) { return x.pages; });
    var lo = Math.min.apply(null, n), hi = Math.max.apply(null, n);
    return lo === hi ? String(lo) : lo + (hi - lo === 1 ? " أو " : " إلى ") + hi;
  }

  root.Khatma = { PAGES: PAGES, perDay: perDay, fits: fits, schedule: schedule, portions: portions, label: label, plans: plans };

  if (typeof document === "undefined") return;
  var form = document.getElementById("khatma-form");
  if (!form) return;
  var kEl = form.elements.k, dEl = form.elements.d, out = document.getElementById("khatma-out"),
    sum = document.getElementById("khatma-sum"), status = document.getElementById("khatma-status");

  function el(tag, text, cls) {
    var n = document.createElement(tag);
    if (text) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  }

  function render() {
    var k = Number(kEl.value), d = Math.floor(Number(dEl.value));
    out.textContent = "";
    if (!fits(k, d)) {
      sum.textContent = "اكتب عدد أيام من " + k + " إلى 30.";
      return false;
    }
    sum.textContent = (k === 1 ? "ختمة واحدة" : "ختمتان") + " في " + d + " يومًا، عدد صفحات اليوم: " + perDay(k, d) + ".";
    var n = 0;
    plans(k, d).forEach(function (plan, p) {
      if (k === 2) out.appendChild(el("h2", p ? "الختمة الثانية" : "الختمة الأولى"));
      var grid = el("div", "", "days");
      plan.forEach(function (day) {
        var card = el("section", "", "card day");
        card.appendChild(el("h3", "اليوم " + (++n)));
        card.appendChild(el("p", label(day.startIndex, day.pages), "total"));
        var list = el("ul");
        portions(day).forEach(function (s) { list.appendChild(el("li", "بعد " + s.prayer + ": " + label(s.startIndex, s.count))); });
        card.appendChild(list);
        grid.appendChild(card);
      });
      out.appendChild(grid);
    });
    return true;
  }

  function link() { return location.origin + location.pathname + "?k=" + kEl.value + "&d=" + Math.floor(Number(dEl.value)); }

  function update() {
    status.textContent = "";
    if (render()) history.replaceState(null, "", link());
  }

  var q = new URLSearchParams(location.search), qk = Number(q.get("k")), qd = Number(q.get("d"));
  if (fits(qk, qd) && qd === Math.floor(qd)) { kEl.value = String(qk); dEl.value = String(qd); }
  form.hidden = false;
  form.addEventListener("input", update);
  form.addEventListener("submit", function (e) { e.preventDefault(); update(); });
  document.getElementById("khatma-print").addEventListener("click", function () { window.print(); });
  document.getElementById("khatma-share").addEventListener("click", function () {
    var url = link();
    if (navigator.share) { navigator.share({ title: document.title, url: url }).catch(function () {}); return; }
    var fail = function () { status.textContent = "انسخ الرابط من شريط العنوان."; };
    if (!navigator.clipboard) { fail(); return; }
    navigator.clipboard.writeText(url).then(function () { status.textContent = "نُسخ الرابط."; }, fail);
  });
  render();
})(typeof globalThis !== "undefined" ? globalThis : this);
