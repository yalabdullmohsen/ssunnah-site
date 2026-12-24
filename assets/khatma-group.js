/* ختمة جماعية: توزيع الأجزاء الثلاثين برابط واحد. كل البيانات في جزء # من الرابط، ولا خادم. يعتمد على khatma.js. */
(function (root) {
  "use strict";
  var K = root.Khatma, MAX = 30, NAME_MAX = 30, TITLE_MAX = 60, LINK_MAX = 6000;

  // [أول صفحة، سورة أول آية، رقمها، 1 إن بدأ الجزء في أثناء الصفحة] من بيانات مصحف التطبيق؛ يتحقق منها test-khatma-group.mjs.
  var JUZ = [[1,"الفاتحة",1,0],[22,"البقرة",142,0],[42,"البقرة",253,0],[62,"آل عمران",93,1],[82,"النساء",24,0],[102,"النساء",148,0],[121,"المائدة",82,1],[142,"الأنعام",111,0],[162,"الأعراف",88,0],[182,"الأنفال",41,0],[201,"التوبة",93,1],[222,"هود",6,0],[242,"يوسف",53,0],[262,"الحجر",1,0],[282,"الإسراء",1,0],[302,"الكهف",75,0],[322,"الأنبياء",1,0],[342,"المؤمنون",1,0],[362,"الفرقان",21,0],[382,"النمل",56,0],[402,"العنكبوت",46,0],[422,"الأحزاب",31,0],[442,"يس",28,0],[462,"الزمر",32,0],[482,"فصلت",47,0],[502,"الأحقاف",1,1],[522,"الذاريات",31,0],[542,"المجادلة",1,0],[562,"الملك",1,0],[582,"النبإ",1,0]];

  function juz(n) {
    var a = JUZ[n - 1], b = JUZ[n], end = b ? b[0] - 1 : K.PAGES;
    return {
      n: n, first: a[0], last: end, pages: end - a[0] + 1,
      from: a[1] + " " + a[2], until: b ? "ما قبل " + b[1] + " " + b[2] : "آخر المصحف",
      tail: b && b[3] ? b[0] : 0
    };
  }

  // أجزاء متتابعة، والفرق بين نصيب وآخر جزء واحد على الأكثر، والزيادة للأوائل.
  function assign(count) {
    var out = [], next = 1, base = Math.floor(MAX / count), extra = MAX % count;
    for (var i = 0; i < count; i++) {
      var list = [];
      for (var j = base + (i < extra ? 1 : 0); j > 0; j--) list.push(next++);
      out.push(list);
    }
    return out;
  }

  function juzLabel(list) {
    if (list.length === 1) return "الجزء " + list[0];
    if (list.length === 2) return "الجزآن " + list[0] + " و" + list[1];
    return "الأجزاء " + list[0] + " إلى " + list[list.length - 1];
  }

  function pageLabel(list) {
    var a = juz(list[0]), b = juz(list[list.length - 1]);
    return K.label(a.first - 1, b.last - a.first + 1) + (b.tail ? "، ويتمه في أول صفحة " + b.tail : "");
  }

  // تُزال محارف التحكم وقلب الاتجاه، وتُطوى المسافات.
  function clean(s) {
    return String(s).replace(/[\u0000-\u001F\u007F-\u009F\u061C\u200B\u200E\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/g, " ").replace(/\s+/g, " ").trim();
  }

  function realDate(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    if (!m) return false;
    var t = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return t.toISOString().slice(0, 10) === s;
  }

  // يعيد {data} أو {error}. تستعمله الاستمارة وفك الرابط معًا.
  function check(title, end, names) {
    var t = clean(title), list = names.map(clean).filter(Boolean);
    if (!t) return { error: "اكتب اسم الختمة.", field: "t" };
    if (Array.from(t).length > TITLE_MAX) return { error: "اسم الختمة أطول من " + TITLE_MAX + " حرفًا.", field: "t" };
    if (!realDate(end)) return { error: "اختر تاريخ الانتهاء.", field: "e" };
    if (!list.length) return { error: "اكتب أسماء المشاركين أو عددهم (من 1 إلى " + MAX + ").", field: "p" };
    if (list.length > MAX) return { error: "المشاركون " + list.length + "، والحد " + MAX + " مشاركًا.", field: "p" };
    for (var i = 0; i < list.length; i++) {
      if (Array.from(list[i]).length > NAME_MAX) return { error: "اسم أطول من " + NAME_MAX + " حرفًا في السطر " + (i + 1) + ".", field: "p" };
      if (list.indexOf(list[i]) !== i) return { error: "الاسم «" + list[i] + "» مكرر، فميّز بينهما.", field: "p" };
    }
    return { data: { title: t, end: end, names: list } };
  }

  // الأسماء (سطر أو فاصلة لكل اسم)، فإن خلت فالعدد.
  function fromForm(title, end, text, count) {
    var names = String(text).split(/[\n،,]/).map(clean).filter(Boolean);
    if (!names.length && /^\d+$/.test(String(count).trim()) && +count >= 1 && +count <= MAX)
      for (var i = 1; i <= +count; i++) names.push("المشارك " + i);
    return check(title, end, names);
  }

  function encode(data) {
    var bytes = new TextEncoder().encode(JSON.stringify([1, data.title, data.end, data.names])), s = "";
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return "g=" + btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  // null لكل رابط تالف أو خارج الحدود.
  function decode(hash) {
    var m = /^#?g=([A-Za-z0-9_-]+)$/.exec(hash);
    if (!m || m[1].length > LINK_MAX) return null;
    try {
      var s = atob(m[1].replace(/-/g, "+").replace(/_/g, "/")), bytes = new Uint8Array(s.length);
      for (var i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
      var v = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
      if (!Array.isArray(v) || v.length !== 4 || v[0] !== 1 || typeof v[1] !== "string" || typeof v[2] !== "string" || !Array.isArray(v[3])) return null;
      if (!v[3].every(function (n) { return typeof n === "string" && clean(n); })) return null;
      return check(v[1], v[2], v[3]).data || null;
    } catch (e) {
      return null;
    }
  }

  root.KhatmaGroup = { juz: juz, assign: assign, juzLabel: juzLabel, pageLabel: pageLabel, clean: clean, check: check, fromForm: fromForm, encode: encode, decode: decode };

  if (typeof document === "undefined" || !document.getElementById("group-form")) return;
  var $ = function (id) { return document.getElementById(id); };
  var form = $("group-form"), view = $("group-view"), bad = $("group-bad"), pick = $("group-pick"), mine = $("group-mine"),
    rows = $("group-rows"), status = $("group-status"), error = $("group-error"), linkBox = $("group-link");
  var group, parts, key, done = [];

  function el(tag, text, cls) {
    var n = document.createElement(tag);
    if (text) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  }

  // مفتاح الإتمام: بصمة قصيرة للرابط (FNV-1a)، فلا تُحفظ الأسماء في الجهاز.
  function keyOf(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
    return "khatma-group:" + h.toString(36);
  }

  function load() {
    try {
      var v = JSON.parse(root.localStorage.getItem(key));
      return Array.isArray(v) ? v.filter(function (n) { return n >= 1 && n <= MAX; }) : [];
    } catch (e) {
      return [];
    }
  }

  function save() {
    try {
      root.localStorage.setItem(key, JSON.stringify(done));
      return true;
    } catch (e) {
      return false;
    }
  }

  function dateText(s) {
    return new Intl.DateTimeFormat("ar-KW-u-ca-gregory-nu-latn", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(s + "T00:00:00Z"));
  }

  // يوم الجهاز، مع إضافة أيام إن طُلبت.
  function today(plus) {
    var now = new Date(), two = function (n) { return (n < 10 ? "0" : "") + n; };
    now.setDate(now.getDate() + (plus || 0));
    return now.getFullYear() + "-" + two(now.getMonth() + 1) + "-" + two(now.getDate());
  }

  function renderRows() {
    rows.textContent = "";
    parts.forEach(function (list, i) {
      var tr = el("tr"), name = el("th");
      name.scope = "row";
      name.appendChild(el("bdi", group.names[i]));
      var count = list.filter(function (n) { return done.indexOf(n) >= 0; }).length;
      tr.appendChild(name);
      tr.appendChild(el("td", juzLabel(list)));
      tr.appendChild(el("td", pageLabel(list)));
      tr.appendChild(el("td", count ? count + " من " + list.length : "", "mark"));
      rows.appendChild(tr);
    });
  }

  function renderMine() {
    mine.textContent = "";
    if (pick.value === "") return;
    var i = Number(pick.value);
    var head = el("h2");
    head.appendChild(document.createTextNode("نصيب "));
    head.appendChild(el("bdi", group.names[i]));
    head.appendChild(document.createTextNode(": " + juzLabel(parts[i])));
    mine.appendChild(head);
    var grid = el("div", "", "parts");
    parts[i].forEach(function (n) {
      var j = juz(n), card = el("section", "", "card part"), label = el("label"), box = el("input");
      card.appendChild(el("h3", "الجزء " + n));
      card.appendChild(el("p", pageLabel([n]), "total"));
      card.appendChild(el("p", "من " + j.from + " إلى " + j.until + "."));
      box.type = "checkbox";
      box.checked = done.indexOf(n) >= 0;
      box.addEventListener("change", function () {
        done = done.filter(function (x) { return x !== n; });
        if (box.checked) done.push(n);
        status.textContent = save() ? (box.checked ? "عُلّم الجزء " + n + " على جهازك." : "أُزيلت علامة الجزء " + n + ".")
          : "متصفحك يمنع الحفظ، فتبقى العلامة حتى تغلق الصفحة.";
        renderRows();
      });
      label.appendChild(box);
      label.appendChild(el("span", "أتممته"));
      box.setAttribute("aria-label", "أتممت الجزء " + n);
      card.appendChild(label);
      grid.appendChild(card);
    });
    mine.appendChild(grid);
  }

  function show() {
    var hash = location.hash, data = hash.indexOf("#g") === 0 ? decode(hash) : null;
    status.textContent = "";
    bad.hidden = !(hash.indexOf("#g") === 0 && !data);
    view.hidden = !data;
    form.hidden = !!data;
    mine.textContent = "";
    rows.textContent = "";
    if (!data) return;
    group = data;
    parts = assign(data.names.length);
    key = keyOf(encode(data));
    done = load();
    $("group-title").textContent = data.title;
    $("group-end").textContent = "موعد الإتمام: " + dateText(data.end) + (data.end < today() ? " (انتهى الموعد)" : "") + "، وعدد المشاركين: " + data.names.length + ".";
    pick.textContent = "";
    var none = el("option", "اختر اسمك");
    none.value = "";
    pick.appendChild(none);
    data.names.forEach(function (name, i) {
      var o = el("option", name);
      o.value = String(i);
      pick.appendChild(o);
    });
    var url = location.origin + location.pathname + "#" + encode(data);
    linkBox.value = url;
    $("group-wa").href = "https://wa.me/?text=" + encodeURIComponent("ختمة جماعية: " + data.title + "\nموعد الإتمام: " + dateText(data.end) + "\nافتح الرابط واختر اسمك:\n" + url);
    renderRows();
  }

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var f = form.elements, r = fromForm(f.t.value, f.e.value, f.p.value, f.n.value);
    if (r.data && r.data.end < today()) r = { error: "تاريخ الانتهاء مضى، فاختر يومًا قادمًا.", field: "e" };
    ["t", "e", "p", "n"].forEach(function (k) { f[k].removeAttribute("aria-invalid"); });
    error.textContent = r.error || "";
    if (r.error) {
      f[r.field].setAttribute("aria-invalid", "true");
      f[r.field].focus();
      return;
    }
    history.pushState(null, "", "#" + encode(r.data));
    show();
    $("group-title").focus();
  });
  pick.addEventListener("change", function () { status.textContent = ""; renderMine(); });
  $("group-print").addEventListener("click", function () { window.print(); });
  $("group-copy").addEventListener("click", function () {
    var fail = function () { linkBox.focus(); linkBox.select(); status.textContent = "حُدّد الرابط، فانسخه يدويًا."; };
    if (!navigator.clipboard) { fail(); return; }
    navigator.clipboard.writeText(linkBox.value).then(function () { status.textContent = "نُسخ الرابط."; }, fail);
  });
  // رابط التخطي لا يغيّر العنوان، وإلا ضاعت بيانات الختمة من بعد #.
  document.querySelector(".skip").addEventListener("click", function (ev) { ev.preventDefault(); $("main").focus(); });
  root.addEventListener("hashchange", show);
  root.addEventListener("popstate", show);
  form.elements.e.min = today();
  if (!form.elements.e.value) form.elements.e.value = today(30);
  show();
})(typeof globalThis !== "undefined" ? globalThis : this);
