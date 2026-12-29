// تسجيل عامل الخدمة للتصفح بلا إنترنت.
if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));

// «افتح في سُنّة» و«انسخ الرابط» في صفحات المادة: بنقرة الزائر فقط، بلا محاولة فتح تلقائية ولا إرسال.
// للإيقاف: اجعل APP_LINKS = false.
const APP_LINKS = false; // حتى يُجرَّب على آيفون بالتطبيق وبدونه
(() => {
  if (!APP_LINKS || typeof document === "undefined") return;
  const meta = document.querySelector('meta[name="apple-itunes-app"]');
  const deep = meta && (meta.content.match(/app-argument=(majlisilm:\/\/[a-z0-9\/_-]+)/) || [])[1];
  const box = document.querySelector("aside.cta");
  const canonical = document.querySelector('link[rel="canonical"]');
  if (!deep || !box || !canonical) return;
  const row = document.createElement("p");
  const open = document.createElement("a");
  open.className = "btn light"; open.href = deep; open.textContent = "افتح في سُنّة";
  const copy = document.createElement("button");
  copy.type = "button"; copy.className = "btn light"; copy.textContent = "انسخ الرابط";
  copy.style.font = "inherit"; copy.style.cursor = "pointer";
  const note = document.createElement("small");
  note.setAttribute("role", "status");
  note.style.display = "block";
  note.textContent = "إن لم يفتح شيء فالتطبيق غير مثبّت، والمادة كاملة هنا.";
  copy.addEventListener("click", () => {
    const manual = () => { note.textContent = "انسخ الرابط يدويًا: " + canonical.href; };
    if (!navigator.clipboard) return manual();
    navigator.clipboard.writeText(canonical.href).then(() => { note.textContent = "نُسخ الرابط."; }, manual);
  });
  row.append(open, " ", copy, note);
  box.append(row);
})();

// زر التنزيل بحسب الجهاز: على أندرويد طريقة إضافة الموقع إلى الشاشة (لا تطبيق له)، وعلى الحاسوب صفحة التنزيل وفيها رمز QR.
(() => {
  if (typeof document === "undefined" || document.documentElement.lang !== "ar" || document.body.classList.contains("widget-guide")) return;
  const store = 'a.btn[href^="https://apps.apple.com/app/id6791255718"]';
  if (/Android/i.test(navigator.userAgent)) {
    document.querySelectorAll(store).forEach((a) => {
      a.href = "/android/#home-screen";
      a.textContent = a.closest(".bar") ? "الطريقة" : a.closest(".top") ? "أضف الموقع" : "أضف الموقع إلى شاشتك";
    });
    const span = document.querySelector("#bar span");
    if (span) span.textContent = "أضف موقع سُنّة إلى شاشتك";
  } else if (matchMedia("(min-width:900px) and (pointer:fine)").matches && !navigator.maxTouchPoints && location.pathname !== "/download/") {
    const top = document.querySelector(`.top ${store}`);
    if (top) top.href = "/download/";
  }
})();

// إغلاق شريط التحميل يبقى طوال الزيارة، ولا يُرسل شيء.
(() => {
  if (typeof document === "undefined") return;
  const bar = document.getElementById("bar"), x = bar && bar.querySelector(".x");
  if (!x) return;
  try { bar.hidden = sessionStorage.getItem("bar") === "off"; } catch { /* التخزين مغلق */ }
  x.addEventListener("click", () => {
    bar.hidden = true;
    try { sessionStorage.setItem("bar", "off"); } catch { /* التخزين مغلق */ }
  });
})();

// شريط التحميل أسفل الشاشة في الصفحات الفرعية: يظهر بعد تجاوز الترويسة ويختفي عند الخاتمة.
(() => {
  if (typeof document === "undefined" || !document.body.classList.contains("sub") || !("IntersectionObserver" in window)) return;
  const bar = document.getElementById("bar"), head = document.querySelector(".phead"), end = document.querySelector(".last,.cta");
  if (!bar || !head) return;
  let top = true, tail = false;
  const sync = () => bar.classList.toggle("on", !top && !tail);
  new IntersectionObserver((e) => { top = e.at(-1).isIntersecting; sync(); }).observe(head);
  if (end) new IntersectionObserver((e) => { tail = e.at(-1).isIntersecting; sync(); }).observe(end);
})();

// «شارك الصفحة» قبل روابط الموقع في آخر صفحات القراءة: مشاركة الجهاز، وإلا رسالة واتساب جاهزة. بنقرة الزائر فقط، ولا يُعدّ ولا يُرسل شيء.
(() => {
  if (typeof document === "undefined" || document.documentElement.lang !== "ar") return;
  const nav = document.querySelector("main nav.more"), canonical = document.querySelector('link[rel="canonical"]'), h1 = document.querySelector("h1");
  // صفحات لها مشاركتها، أو ليست للقراءة.
  if (!nav || !canonical || !h1 || /^\/(khatma\/group|hifz-review|ramadan|lessons\/add|corrections|sources|download)\/$/.test(location.pathname)) return;
  const url = canonical.href, title = location.pathname === "/" ? "سُنّة" : h1.textContent.trim();
  const row = document.createElement("p"), share = document.createElement("a"), copy = document.createElement("button"), note = document.createElement("small");
  row.className = "w share";
  row.style.cssText = "display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding-top:28px";
  for (const x of [share, copy]) { x.className = "btn"; x.style.cssText = "font:inherit;min-height:44px;padding:0 20px;background:var(--surface);color:var(--ink);border:1px solid var(--line);box-shadow:none;cursor:pointer"; }
  share.textContent = "شارك الصفحة";
  share.href = `https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`;
  share.target = "_blank"; share.rel = "noopener";
  if (navigator.share) share.addEventListener("click", (e) => { e.preventDefault(); navigator.share({ title, url }).catch(() => {}); });
  copy.type = "button"; copy.textContent = "انسخ الرابط";
  note.setAttribute("role", "status");
  copy.addEventListener("click", () => {
    const manual = () => { note.textContent = url; };
    if (!navigator.clipboard) return manual();
    navigator.clipboard.writeText(url).then(() => { note.textContent = "نُسخ الرابط"; }, manual);
  });
  row.append(share, copy, note);
  nav.before(row);
})();
