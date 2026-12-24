/* جدول مراجعة القرآن حسب المحفوظ. كل شيء في المتصفح، والخطة في جزء # من الرابط. يعتمد على khatma.js و khatma-group.js. */
(function (root) {
  "use strict";
  var K = root.Khatma, G = root.KhatmaGroup, PAGES = K.PAGES, MAX_NEW = 20, LINK_MAX = 3000;
  var WEEK = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

  // [اسم السورة، أول صفحة، آخر صفحة] من صفحات الآيات في بيانات مصحف التطبيق (لا من lastPage في الفهرس، ففيه زيادة صفحة لست سور).
  var SURAHS = [["الفاتحة",1,1],["البقرة",2,49],["آل عمران",50,76],["النساء",77,106],["المائدة",106,127],["الأنعام",128,150],["الأعراف",151,176],["الأنفال",177,186],["التوبة",187,207],["يونس",208,221],["هود",221,235],["يوسف",235,248],["الرعد",249,255],["إبراهيم",255,261],["الحجر",262,267],["النحل",267,281],["الإسراء",282,293],["الكهف",293,304],["مريم",305,312],["طه",312,321],["الأنبياء",322,331],["الحج",332,341],["المؤمنون",342,349],["النور",350,359],["الفرقان",359,366],["الشعراء",367,376],["النمل",377,385],["القصص",385,396],["العنكبوت",396,404],["الروم",404,410],["لقمان",411,414],["السجدة",415,417],["الأحزاب",418,427],["سبإ",428,434],["فاطر",434,440],["يس",440,445],["الصافات",446,452],["ص",453,458],["الزمر",458,467],["غافر",467,476],["فصلت",477,482],["الشورى",483,489],["الزخرف",489,495],["الدخان",496,498],["الجاثية",499,502],["الأحقاف",502,506],["محمد",507,510],["الفتح",511,515],["الحجرات",515,517],["ق",518,520],["الذاريات",520,523],["الطور",523,525],["النجم",526,528],["القمر",528,531],["الرحمن",531,534],["الواقعة",534,537],["الحديد",537,541],["المجادلة",542,545],["الحشر",545,548],["الممتحنة",549,551],["الصف",551,552],["الجمعة",553,554],["المنافقون",554,555],["التغابن",556,557],["الطلاق",558,559],["التحريم",560,561],["الملك",562,564],["القلم",564,566],["الحاقة",566,568],["المعارج",568,570],["نوح",570,571],["الجن",572,573],["المزمل",574,575],["المدثر",575,577],["القيامة",577,578],["الإنسان",578,580],["المرسلات",580,581],["النبإ",582,583],["النازعات",583,584],["عبس",585,585],["التكوير",586,586],["الإنفطار",587,587],["المطففين",587,589],["الإنشقاق",589,589],["البروج",590,590],["الطارق",591,591],["الأعلى",591,592],["الغاشية",592,592],["الفجر",593,594],["البلد",594,594],["الشمس",595,595],["الليل",595,596],["الضحى",596,596],["الشرح",596,596],["التين",597,597],["العلق",597,597],["القدر",598,598],["البينة",598,599],["الزلزلة",599,599],["العاديات",599,600],["القارعة",600,600],["التكاثر",600,600],["العصر",601,601],["الهمزة",601,601],["الفيل",601,601],["قريش",602,602],["الماعون",602,602],["الكوثر",602,602],["الكافرون",603,603],["النصر",603,603],["المسد",603,603],["الإخلاص",604,604],["الفلق",604,604],["الناس",604,604]];

  // يضم المدى المتداخل والمتجاور ويرتبه.
  function merge(ranges) {
    var out = [];
    ranges.map(function (r) { return r.slice(); }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).forEach(function (r) {
      var last = out[out.length - 1];
      if (last && r[0] <= last[1] + 1) last[1] = Math.max(last[1], r[1]);
      else out.push(r);
    });
    return out;
  }

  function count(ranges) { return ranges.reduce(function (s, r) { return s + r[1] - r[0] + 1; }, 0); }
  function fromJuz(list) { return merge(list.map(function (n) { var j = G.juz(n); return [j.first, j.last]; })); }
  function fromSurahs(list) { return merge(list.map(function (n) { return [SURAHS[n - 1][1], SURAHS[n - 1][2]]; })); }

  function digits(s) {
    return String(s).replace(/[٠-٩۰-۹]/g, function (c) { var n = c.charCodeAt(0); return String(n - (n >= 0x6F0 ? 0x6F0 : 0x660)); });
  }

  // "1-21، 50، 582 إلى 604". يعيد null عند أي جزء لا يُفهم أو خارج 1..604.
  function parseRanges(text) {
    var s = digits(text).replace(/\s*(?:-|–|—|إلى)\s*/g, "-").trim(), out = [];
    if (!s) return out;
    var items = s.split(/[\s,،;؛]+/).filter(Boolean);
    for (var i = 0; i < items.length; i++) {
      var m = /^(\d{1,3})(?:-(\d{1,3}))?$/.exec(items[i]);
      if (!m) return null;
      var a = +m[1], b = m[2] === undefined ? a : +m[2];
      if (a < 1 || b > PAGES || a > b) return null;
      out.push([a, b]);
    }
    return merge(out);
  }

  function compact(ranges) { return ranges.map(function (r) { return r[0] === r[1] ? String(r[0]) : r[0] + "-" + r[1]; }).join(","); }
  function rangeLabel(ranges) { return ranges.map(function (r) { return K.label(r[0] - 1, r[1] - r[0] + 1); }).join("، و"); }

  // أسماء السور الواقعة على الصفحات؛ ثلاث متتابعة فأكثر تُختصر "من .. إلى ..".
  function surahsOn(ranges) {
    var runs = [];
    SURAHS.forEach(function (s, i) {
      if (!ranges.some(function (r) { return s[1] <= r[1] && s[2] >= r[0]; })) return;
      var run = runs[runs.length - 1];
      if (run && run[1] === i - 1) run[1] = i;
      else runs.push([i, i]);
    });
    return runs.map(function (r) {
      if (r[1] - r[0] >= 2) return "من " + SURAHS[r[0]][0] + " إلى " + SURAHS[r[1]][0];
      return r[0] === r[1] ? SURAHS[r[0]][0] : SURAHS[r[0]][0] + "، " + SURAHS[r[1]][0];
    }).join("، ");
  }

  function realDate(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || "");
    if (!m || +m[1] < 2000 || +m[1] > 2100) return false;
    return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).toISOString().slice(0, 10) === s;
  }

  function whole(v, lo, hi) { return typeof v === "number" && v === Math.floor(v) && v >= lo && v <= hi; }

  // يعيد {data} أو {error, field}. تستعمله الاستمارة وفك الرابط معًا.
  function check(s) {
    if (!s.ranges || !s.ranges.length) return { error: "حدد محفوظك أولًا: جزءًا أو سورة أو مدى صفحات.", field: "r" };
    if (s.mode !== "c" && s.mode !== "q") return { error: "اختر طريقة التقسيم.", field: "m" };
    if (!whole(s.n, 1, PAGES)) return { error: (s.mode === "c" ? "أيام الدورة" : "صفحات اليوم") + " من 1 إلى " + PAGES + ".", field: "n" };
    var days = WEEK.map(function (_, i) { return i; }).filter(function (i) { return s.days.indexOf(i) >= 0; });
    if (!days.length) return { error: "اختر يومًا واحدًا على الأقل من أيام الأسبوع.", field: "w" };
    if (!realDate(s.start)) return { error: "اختر يوم البداية.", field: "s" };
    if (!whole(s.fresh, 0, MAX_NEW)) return { error: "الحفظ الجديد من 0 إلى " + MAX_NEW + " صفحة في اليوم.", field: "h" };
    if (s.fresh && !whole(s.from, 1, PAGES)) return { error: "اكتب الصفحة التي يبدأ منها الحفظ الجديد (من 1 إلى " + PAGES + ").", field: "f" };
    return { data: { ranges: merge(s.ranges), mode: s.mode, n: s.n, days: days, start: s.start, fresh: s.fresh, from: s.fresh ? s.from : 0 } };
  }

  function pagesOf(ranges) {
    var out = [];
    ranges.forEach(function (r) { for (var p = r[0]; p <= r[1]; p++) out.push(p); });
    return out;
  }

  // دورة واحدة: توزيع تراكمي، فلا يزيد يوم على يوم بأكثر من صفحة.
  function plan(s) {
    var pages = pagesOf(s.ranges), total = pages.length;
    var sessions = s.mode === "c" ? Math.min(s.n, total) : Math.ceil(total / s.n);
    var have = {}, fresh = [], out = [], prev = 0, t = Date.parse(s.start + "T00:00:00Z");
    pages.forEach(function (p) { have[p] = true; });
    if (s.fresh) for (var p = s.from; p <= PAGES; p++) if (!have[p]) fresh.push(p);
    var ranged = function (list) { return merge(list.map(function (x) { return [x, x]; })); };
    for (var i = 1; i <= sessions; i++) {
      while (s.days.indexOf(new Date(t).getUTCDay()) < 0) t += 864e5;
      var cum = Math.round(total * i / sessions);
      out.push({ date: new Date(t).toISOString().slice(0, 10), ranges: ranged(pages.slice(prev, cum)), pages: cum - prev, fresh: ranged(fresh.splice(0, s.fresh)) });
      prev = cum;
      t += 864e5;
    }
    return out;
  }

  function encode(s) {
    return "r=1&p=" + compact(s.ranges) + "&" + s.mode + "=" + s.n + "&w=" + s.days.join("") + "&s=" + s.start + (s.fresh ? "&h=" + s.fresh + "&f=" + s.from : "");
  }

  // null لكل رابط تالف أو خارج الحدود.
  function decode(hash) {
    if (typeof hash !== "string" || hash.length > LINK_MAX) return null;
    var m = /^#?r=1&p=([0-9,-]+)&([cq])=(\d{1,3})&w=([0-6]{1,7})&s=(\d{4}-\d{2}-\d{2})(?:&h=(\d{1,2})&f=(\d{1,3}))?$/.exec(hash);
    if (!m || !/^\d{1,3}(-\d{1,3})?(,\d{1,3}(-\d{1,3})?)*$/.test(m[1])) return null;
    var ranges = parseRanges(m[1]);
    if (!ranges) return null;
    return check({ ranges: ranges, mode: m[2], n: +m[3], days: m[4].split("").map(Number), start: m[5], fresh: m[6] ? +m[6] : 0, from: m[7] ? +m[7] : 0 }).data || null;
  }

  // مفتاح قصير للخطة (FNV-1a) لعلامات الإتمام ومعرّفات التقويم.
  function keyOf(s) {
    var h = 2166136261, text = encode(s);
    for (var i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619) >>> 0;
    return h.toString(36);
  }

  function ics(s, stamp) {
    var key = keyOf(s);
    return K.calendar("مراجعة القرآن", plan(s).map(function (d, i) {
      var fresh = d.fresh.length ? "\nحفظ جديد: " + rangeLabel(d.fresh) + " (" + surahsOn(d.fresh) + ")" : "";
      return { uid: "hifz-" + key + "-" + (i + 1) + "@ssunnah.com", date: d.date, summary: "مراجعة: " + rangeLabel(d.ranges),
        description: "السور: " + surahsOn(d.ranges) + fresh };
    }), stamp);
  }

  root.HifzReview = { SURAHS: SURAHS, merge: merge, count: count, fromJuz: fromJuz, fromSurahs: fromSurahs, parseRanges: parseRanges,
    compact: compact, rangeLabel: rangeLabel, surahsOn: surahsOn, check: check, plan: plan, encode: encode, decode: decode, keyOf: keyOf, ics: ics };

  if (typeof document === "undefined") return;
  var $ = function (id) { return document.getElementById(id); };
  var form = $("hifz-form");
  if (!form) return;
  var view = $("hifz-view"), bad = $("hifz-bad"), rows = $("hifz-rows"), status = $("hifz-status"), error = $("hifz-error"),
    linkBox = $("hifz-link"), total = $("hifz-total");
  var state, done = [];

  function el(tag, text, cls) {
    var n = document.createElement(tag);
    if (text) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  }

  function choice(box, name, value, text, label) {
    var wrap = el("label"), input = el("input");
    input.type = "checkbox";
    input.name = name;
    input.value = String(value);
    if (label) input.setAttribute("aria-label", label);
    wrap.appendChild(input);
    wrap.appendChild(el("span", text));
    $(box).appendChild(wrap);
    return input;
  }

  for (var j = 1; j <= 30; j++) choice("hifz-juz", "juz", j, String(j), "الجزء " + j);
  SURAHS.forEach(function (s, i) { choice("hifz-surahs", "surah", i + 1, i + 1 + ". " + s[0]); });
  WEEK.forEach(function (d, i) { choice("hifz-week", "day", i, d).checked = true; });

  function checked(name) {
    return Array.prototype.filter.call(form.querySelectorAll("input[name=" + name + "]"), function (b) { return b.checked; })
      .map(function (b) { return Number(b.value); });
  }

  // اتحاد الأقسام الثلاثة؛ null إن كان في خانة الصفحات ما لا يُفهم.
  function selected() {
    var typed = parseRanges(form.elements.p.value);
    return typed && merge(fromJuz(checked("juz")).concat(fromSurahs(checked("surah")), typed));
  }

  function showTotal() {
    var r = selected();
    total.textContent = !r ? "مدى الصفحات غير مفهوم. مثال صحيح: 1-21، 582-604" : r.length ? "محفوظك المحدد: " + count(r) + " من " + PAGES + " صفحة." : "لم تحدد محفوظًا بعد.";
  }

  function fromForm() {
    var f = form.elements, r = selected(), number = function (v) { v = digits(v).trim(); return /^\d+$/.test(v) ? Number(v) : v === "" ? 0 : NaN; };
    if (!r) return { error: "مدى الصفحات غير مفهوم أو خارج 1 إلى 604. مثال: 1-21، 582-604", field: "r" };
    return check({ ranges: r, mode: f.m.value, n: number(f.n.value), days: checked("day"), start: f.s.value, fresh: number(f.h.value), from: number(f.f.value) });
  }

  function fill(s) {
    var f = form.elements;
    Array.prototype.forEach.call(form.querySelectorAll("input[name=juz],input[name=surah]"), function (b) { b.checked = false; });
    Array.prototype.forEach.call(form.querySelectorAll("input[name=day]"), function (b) { b.checked = s.days.indexOf(Number(b.value)) >= 0; });
    f.p.value = compact(s.ranges).replace(/,/g, "، ");
    f.m.value = s.mode;
    f.n.value = s.n;
    f.s.value = s.start;
    f.h.value = s.fresh || "";
    f.f.value = s.from || "";
    showTotal();
  }

  function load() {
    try {
      var v = JSON.parse(root.localStorage.getItem("hifz-review:" + keyOf(state)));
      return Array.isArray(v) ? v.filter(function (n) { return whole(n, 1, PAGES); }) : [];
    } catch (e) {
      return [];
    }
  }

  function save() {
    try {
      root.localStorage.setItem("hifz-review:" + keyOf(state), JSON.stringify(done));
      return true;
    } catch (e) {
      return false;
    }
  }

  function dateText(s) {
    return new Intl.DateTimeFormat("ar-KW-u-ca-gregory-nu-latn", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(s + "T00:00:00Z"));
  }

  function doneText(n) { return done.length ? "أتممت " + done.length + " من " + n + " يومًا." : ""; }

  function renderPlan() {
    var days = plan(state), all = count(state.ranges), sizes = days.map(function (d) { return d.pages; });
    var lo = Math.min.apply(null, sizes), hi = Math.max.apply(null, sizes);
    var text = "محفوظك " + all + " صفحة، تراجعه في " + days.length + " من أيام المراجعة، وصفحات اليوم " + (lo === hi ? lo : lo + " أو " + hi) +
      ". تبدأ الدورة " + dateText(days[0].date) + " وتنتهي " + dateText(days[days.length - 1].date) + " " + days[days.length - 1].date.slice(0, 4) + ".";
    if (state.mode === "c" && state.n > all) text += " طلبت " + state.n + " يومًا ومحفوظك " + all + " صفحة، فجُعلت صفحة لكل يوم.";
    if (state.fresh) {
      var added = days.reduce(function (s, d) { return s + count(d.fresh); }, 0);
      if (!added) text += " ولا توجد بعد صفحة " + state.from + " صفحات غير محفوظة، فلم يُضف حفظ جديد.";
      else text += " وحفظ جديد مجموعه " + added + " صفحة" + (added < state.fresh * days.length ? " (انتهت الصفحات غير المحفوظة بعد صفحة البداية)" : "") + "، لا يدخل في هذه الدورة.";
    }
    $("hifz-sum").textContent = text;
    $("hifz-new-h").hidden = !state.fresh;
    rows.textContent = "";
    days.forEach(function (d, i) {
      var tr = el("tr"), th = el("th"), review = el("td"), mark = el("td", "", "mark"), box = el("input");
      th.scope = "row";
      th.appendChild(el("span", "اليوم " + (i + 1)));
      th.appendChild(el("small", dateText(d.date)));
      review.appendChild(el("span", rangeLabel(d.ranges)));
      review.appendChild(el("small", surahsOn(d.ranges)));
      tr.appendChild(th);
      tr.appendChild(review);
      if (state.fresh) {
        var fresh = el("td", "", "fresh");
        fresh.appendChild(el("span", d.fresh.length ? rangeLabel(d.fresh) : "لا يوجد"));
        if (d.fresh.length) fresh.appendChild(el("small", surahsOn(d.fresh)));
        tr.appendChild(fresh);
      }
      box.type = "checkbox";
      box.checked = done.indexOf(i + 1) >= 0;
      box.setAttribute("aria-label", "أتممت اليوم " + (i + 1));
      box.addEventListener("change", function () {
        done = done.filter(function (x) { return x !== i + 1; });
        if (box.checked) done.push(i + 1);
        status.textContent = save() ? (box.checked ? "عُلّم اليوم " + (i + 1) + " على جهازك. " : "أُزيلت العلامة. ") + doneText(days.length)
          : "متصفحك يمنع الحفظ، فتبقى العلامة حتى تغلق الصفحة.";
      });
      var hit = el("label");
      hit.appendChild(box);
      mark.appendChild(hit);
      tr.appendChild(mark);
      rows.appendChild(tr);
    });
    status.textContent = doneText(days.length);
  }

  function display(data) {
    state = data;
    done = load();
    view.hidden = false;
    var url = location.origin + location.pathname + "#" + encode(data);
    linkBox.value = url;
    $("hifz-wa").href = "https://wa.me/?text=" + encodeURIComponent("جدول مراجعة القرآن:\n" + url);
    renderPlan();
  }

  function show() {
    var hash = location.hash, shared = hash.indexOf("#r=") === 0, data = shared ? decode(hash) : null;
    bad.hidden = !(shared && !data);
    view.hidden = !data;
    if (!data) return;
    fill(data);
    display(data);
  }

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var r = fromForm();
    error.textContent = r.error || "";
    Array.prototype.forEach.call(form.querySelectorAll("[aria-invalid]"), function (n) { n.removeAttribute("aria-invalid"); });
    if (r.error) {
      var target = { r: form.elements.p, m: form.elements.m, n: form.elements.n, w: form.querySelector("input[name=day]"), s: form.elements.s, h: form.elements.h, f: form.elements.f }[r.field];
      for (var d = target.closest("details"); d; d = d.parentElement.closest("details")) d.open = true;
      target.setAttribute("aria-invalid", "true");
      target.focus();
      return;
    }
    bad.hidden = true;
    history.replaceState(null, "", "#" + encode(r.data));
    display(r.data);
    $("hifz-title").focus();
  });
  form.addEventListener("input", showTotal);
  form.addEventListener("change", showTotal);
  form.elements.m.addEventListener("change", function () { form.elements.n.value = form.elements.m.value === "c" ? 30 : 10; });
  $("hifz-all").addEventListener("click", function () {
    Array.prototype.forEach.call(form.querySelectorAll("input[name=juz]"), function (b) { b.checked = true; });
    showTotal();
  });
  $("hifz-none").addEventListener("click", function () {
    Array.prototype.forEach.call(form.querySelectorAll("input[name=juz],input[name=surah]"), function (b) { b.checked = false; });
    form.elements.p.value = "";
    showTotal();
  });
  $("hifz-print").addEventListener("click", function () { window.print(); });
  $("hifz-ics").addEventListener("click", function () {
    var a = el("a"), url = URL.createObjectURL(new Blob([ics(state, new Date().toISOString().replace(/[-:]|\.\d+/g, ""))], { type: "text/calendar;charset=utf-8" }));
    a.href = url;
    a.download = "hifz-review.ics";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    status.textContent = "افتح الملف hifz-review.ics لإضافة أيام المراجعة إلى تقويمك.";
  });
  $("hifz-share").addEventListener("click", function () {
    var fail = function () { linkBox.focus(); linkBox.select(); status.textContent = "حُدّد الرابط، فانسخه يدويًا."; };
    if (navigator.share) { navigator.share({ title: document.title, url: linkBox.value }).catch(function () {}); return; }
    if (!navigator.clipboard) { fail(); return; }
    navigator.clipboard.writeText(linkBox.value).then(function () { status.textContent = "نُسخ الرابط."; }, fail);
  });
  // رابط التخطي لا يغيّر العنوان، وإلا ضاعت الخطة من بعد #.
  document.querySelector(".skip").addEventListener("click", function (ev) { ev.preventDefault(); $("main").focus(); });
  root.addEventListener("hashchange", show);
  var now = new Date(), two = function (n) { return (n < 10 ? "0" : "") + n; };
  form.elements.s.value = now.getFullYear() + "-" + two(now.getMonth() + 1) + "-" + two(now.getDate());
  form.hidden = false;
  showTotal();
  show();
})(typeof globalThis !== "undefined" ? globalThis : this);
