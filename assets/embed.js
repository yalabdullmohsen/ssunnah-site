/* أدوات التضمين: المظهر من الرابط، وأداة الختمة. لا كوكيز ولا تخزين ولا طلبات. مدخلات الرابط غير موثوقة. */
(function (root) {
  "use strict";
  // تُقبل القيم المعروفة والأعداد الصحيحة في مداها فقط، وما عداها يأخذ الافتراضي.
  function int(v, min, max, fallback) {
    return /^\d{1,3}$/.test(v || "") && +v >= min && +v <= max ? +v : fallback;
  }
  function options(search) {
    var q = new URLSearchParams(search), theme = q.get("theme");
    var k = int(q.get("k"), 1, 2, 1), d = int(q.get("d"), k, 30, 30);
    return { theme: theme === "light" || theme === "dark" ? theme : "auto", k: k, d: d, day: int(q.get("day"), 1, d, 1) };
  }
  root.Embed = { options: options };

  if (typeof document === "undefined") return;
  var o = options(location.search);
  if (o.theme !== "auto") document.documentElement.setAttribute("data-theme", o.theme);

  document.addEventListener("DOMContentLoaded", function () {
    var form = document.getElementById("w-khatma"), K = root.Khatma;
    if (!form || !K) return;
    var e = form.elements, $ = function (id) { return document.getElementById(id); };
    e.k.value = String(o.k);
    e.d.value = o.d;
    e.day.value = o.day;
    form.hidden = false;

    function render() {
      var k = Number(e.k.value), d = Number(e.d.value), list = $("w-list");
      list.textContent = "";
      if (d % 1 || !K.fits(k, d)) { $("w-total").textContent = "اكتب عدد أيام من " + k + " إلى 30."; return; }
      var all = [].concat.apply([], K.plans(k, d)), n = Math.min(Math.max(Math.floor(Number(e.day.value)) || 1, 1), d), day = all[n - 1];
      $("w-total").textContent = "اليوم " + n + " من " + d + ": " + K.label(day.startIndex, day.pages);
      K.portions(day).forEach(function (s) {
        var li = document.createElement("li"), b = document.createElement("b"), t = document.createElement("span");
        b.textContent = "بعد " + s.prayer;
        t.textContent = K.label(s.startIndex, s.count);
        li.appendChild(b);
        li.appendChild(t);
        list.appendChild(li);
      });
      $("w-prev").disabled = n <= 1;
      $("w-next").disabled = n >= d;
      $("w-full").href = "https://ssunnah.com/ramadan/?k=" + k + "&d=" + d;
    }
    function step(by) {
      e.day.value = Math.min(Math.max((Math.floor(Number(e.day.value)) || 1) + by, 1), Number(e.d.value) || 30);
      render();
    }
    form.addEventListener("input", render);
    form.addEventListener("submit", function (ev) { ev.preventDefault(); });
    $("w-prev").addEventListener("click", function () { step(-1); });
    $("w-next").addEventListener("click", function () { step(1); });
    render();
  });
})(typeof globalThis !== "undefined" ? globalThis : this);
