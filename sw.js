// عامل خدمة صغير: الصفحات المزارة والأساسية تعمل بلا إنترنت. لا طرف ثالث.
// ارفع رقم VERSION عند تغيير هذا الملف أو قائمة CORE ليُحذف الكاش السابق.
const VERSION = 14;
const CACHE = `sunnah-v${VERSION}`;
const WAIT_MS = 4000;
const CORE = [
  "/", "/ramadan/", "/quiz/", "/wird/", "/offline.html",
  "/assets/site.css?v=19", "/assets/khatma.js", "/assets/hijri.js", "/assets/quiz-challenge.js", "/assets/wird-calc.js", "/assets/site.js?v=9", "/assets/pwa.js",
  "/assets/cairo-Regular.woff2", "/assets/cairo-Bold.woff2", "/assets/icon.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE.map((u) => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith("sunnah-") && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// المقاطع وملفات المركز الإعلامي تمر إلى الشبكة كما هي ولا تُخزَّن.
const handled = (request) => {
  if (request.method !== "GET" || request.headers.has("range")) return false;
  const url = new URL(request.url);
  return url.origin === self.location.origin && !url.pathname.startsWith("/assets/press/") && !/\.(mp4|pdf)$/.test(url.pathname);
};

// صفحة المقطع ثابتة، وJavaScript يقرأ القيم من عنوان الزائر؛ لا تحفظ اختيار المقطع في مفتاح الكاش.
const cacheKey = (request) => {
  const url = new URL(request.url);
  return url.pathname === "/mushaf/repeat/" ? url.origin + url.pathname : request;
};

const save = async (request, response) => {
  // جزء # قد يحمل أسماء المشاركين في الختمة الجماعية، فلا يدخل مفتاح الكاش.
  const target = cacheKey(request);
  const key = typeof target === "string" ? target : request.url.includes("#") ? request.url.split("#")[0] : request;
  // امتلاء مساحة الكاش أو تعطيله لا يحوّل استجابة الشبكة الناجحة إلى خطأ.
  if (response.ok && response.type === "basic") {
    try { await (await caches.open(CACHE)).put(key, response.clone()); } catch { /* الكاش اختياري */ }
  }
  return response;
};

// قد يتعذّر فتح الكاش أو قراءته؛ تبقى الشبكة متاحة في هذه الحالة.
const match = async (key) => {
  try { return await caches.match(key); } catch { return undefined; }
};

// الصفحات والأنماط والسكربتات: الشبكة أولًا فلا يعلق أحد على نسخة قديمة؛ الكاش عند انقطاعها أو بطئها.
async function networkFirst(event) {
  const { request } = event;
  const network = fetch(request).then((r) => save(request, r));
  event.waitUntil(network.catch(() => {}));
  const key = cacheKey(request);
  let timer;
  const slow = new Promise((resolve) => { timer = setTimeout(resolve, WAIT_MS); });
  try {
    const first = await Promise.race([network, slow]);
    if (first) return first;
    return (await match(key)) || (await network);
  } catch (error) {
    const saved = (await match(key)) || (request.mode === "navigate" && (await match("/offline.html")));
    if (saved) return saved;
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

// الخطوط والصور: من الكاش فورًا مع تحديثه في الخلفية.
async function cacheFirstThenRefresh(event) {
  const { request } = event;
  const saved = await match(request);
  const network = fetch(request).then((r) => save(request, r));
  event.waitUntil(network.catch(() => {}));
  return saved || network;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (!handled(request)) return;
  const still = /\.(woff2|webp|png|jpg|svg)$/.test(new URL(request.url).pathname);
  event.respondWith(still ? cacheFirstThenRefresh(event) : networkFirst(event));
});
