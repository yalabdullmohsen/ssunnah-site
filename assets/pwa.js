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
