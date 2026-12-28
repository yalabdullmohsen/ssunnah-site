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

  // تقويم iCalendar (RFC 5545): حدث يوم كامل لكل يوم، والأسطر تُطوى عند 75 بايتًا دون قطع حرف.
  function fold(line) {
    var out = "", bytes = 0, enc = new TextEncoder();
    Array.from(line).forEach(function (ch) {
      var n = enc.encode(ch).length;
      if (bytes + n > 74) { out += "\r\n "; bytes = 1; }
      out += ch; bytes += n;
    });
    return out;
  }

  // تقويم من أحداث يوم كامل: events = [{uid, date: "YYYY-MM-DD", summary, description}].
  function calendar(name, events, stamp) {
    var text = function (v) { return String(v).replace(/[\\;,]/g, "\\$&").replace(/\n/g, "\\n"); };
    var plain = function (ms) { return new Date(ms).toISOString().slice(0, 10).replace(/-/g, ""); };
    var lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ssunnah.com//khatma//AR", "CALSCALE:GREGORIAN", "X-WR-CALNAME:" + text(name)];
    events.forEach(function (e) {
      var ms = Date.parse(e.date + "T00:00:00Z");
      lines.push("BEGIN:VEVENT", "UID:" + e.uid, "DTSTAMP:" + stamp, "DTSTART;VALUE=DATE:" + plain(ms), "DTEND;VALUE=DATE:" + plain(ms + 864e5),
        "SUMMARY:" + text(e.summary), "DESCRIPTION:" + text(e.description), "TRANSP:TRANSPARENT", "END:VEVENT");
    });
    lines.push("END:VCALENDAR");
    return lines.map(fold).join("\r\n") + "\r\n";
  }

  function ics(khatmas, days, start, stamp) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(start || ""), all = [].concat.apply([], plans(khatmas, days));
    if (!m || !all.length) return "";
    var base = Date.UTC(+m[1], +m[2] - 1, +m[3]);
    if (new Date(base).toISOString().slice(0, 10) !== start) return "";
    var date = function (i) { return new Date(base + i * 864e5).toISOString().slice(0, 10); };
    return calendar("خطة الختمة", all.map(function (day, i) {
      return {
        uid: "khatma-" + khatmas + "-" + days + "-" + date(0).replace(/-/g, "") + "-" + (i + 1) + "@ssunnah.com", date: date(i),
        summary: "ورد اليوم " + (i + 1) + ": " + label(day.startIndex, day.pages).replace(/،/g, " و"),
        description: portions(day).map(function (s) { return "بعد " + s.prayer + ": " + label(s.startIndex, s.count); }).join("\n")
      };
    }), stamp);
  }

  root.Khatma = { calendar: calendar, ics: ics, PAGES: PAGES, perDay: perDay, fits: fits, schedule: schedule, portions: portions, label: label, plans: plans };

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
      // بلا عنوان ظاهر في الختمة الواحدة، لكن العناوين h3 للأيام تحتاج h2 فوقها.
      out.appendChild(k === 2 ? el("h2", p ? "الختمة الثانية" : "الختمة الأولى") : el("h2", "أيام الخطة", "vh"));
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
  var now = new Date(), two = function (n) { return (n < 10 ? "0" : "") + n; };
  form.elements.s.value = now.getFullYear() + "-" + two(now.getMonth() + 1) + "-" + two(now.getDate());
  // يوم البداية: أول رمضان القادم بتقويم أم القرى (hijri.js)، ويبقى اليوم إن كنا في رمضان أو تعذّر الحساب.
  if (root.Hijri && root.Hijri.supported()) {
    var ramadan = root.Hijri.nextRamadan(root.Hijri.today());
    if (!ramadan.day) form.elements.s.value = ramadan.at.toISOString().slice(0, 10);
  }
  form.hidden = false;
  form.addEventListener("input", update);
  form.addEventListener("submit", function (e) { e.preventDefault(); update(); });
  document.getElementById("khatma-print").addEventListener("click", function () { window.print(); });
  document.getElementById("khatma-ics").addEventListener("click", function () {
    var text = ics(Number(kEl.value), Math.floor(Number(dEl.value)), form.elements.s.value, new Date().toISOString().replace(/[-:]|\.\d+/g, ""));
    if (!text) { status.textContent = "اختر يوم البداية أولًا."; form.elements.s.focus(); return; }
    var a = el("a"), url = URL.createObjectURL(new Blob([text], { type: "text/calendar;charset=utf-8" }));
    a.href = url; a.download = "khatma.ics"; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    status.textContent = "افتح الملف khatma.ics لإضافة الورد إلى تقويمك.";
  });
  document.getElementById("khatma-share").addEventListener("click", function () {
    var url = link();
    if (navigator.share) { navigator.share({ title: document.title, url: url }).catch(function () {}); return; }
    var fail = function () { status.textContent = "انسخ الرابط من شريط العنوان."; };
    if (!navigator.clipboard) { fail(); return; }
    navigator.clipboard.writeText(url).then(function () { status.textContent = "نُسخ الرابط."; }, fail);
  });
  render();
})(typeof globalThis !== "undefined" ? globalThis : this);
