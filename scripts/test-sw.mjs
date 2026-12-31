#!/usr/bin/env node
// اختبار منطق عامل الخدمة والبيان دون متصفح. الاستعمال: node scripts/test-sw.mjs
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(fileURLToPath(import.meta.url), "../..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");
const ORIGIN = "https://ssunnah.com";
const key = (r) => new URL(typeof r === "string" ? r : r.url, ORIGIN).href;

const stores = new Map(), listeners = {};
let cacheWriteError = false, cacheReadError = false;
const open = async (name) => {
  const m = stores.get(name) || stores.set(name, new Map()).get(name);
  return { put: async (r, res) => { if (cacheWriteError) throw new Error("QuotaExceededError"); m.set(key(r), res); }, addAll: async (rs) => rs.forEach((r) => m.set(key(r), response("مسبق " + new URL(r.url).pathname))) };
};
const caches = {
  open, keys: async () => [...stores.keys()], delete: async (k) => stores.delete(k),
  match: async (r) => { if (cacheReadError) throw new Error("Cache unavailable"); for (const m of stores.values()) if (m.has(key(r))) return m.get(key(r)); },
};
const response = (body, extra) => ({ body, ok: true, type: "basic", clone() { return this; }, ...extra });
let network;
let skipped = false, claimed = false;
const self = { location: { origin: ORIGIN }, addEventListener: (t, f) => (listeners[t] = f), skipWaiting: async () => (skipped = true), clients: { claim: async () => (claimed = true) } };
const fastTimeout = (f) => setTimeout(f, 20);
vm.runInNewContext(read("sw.js"), { self, caches, URL, fetch: (r) => network(r), setTimeout: fastTimeout, clearTimeout, Promise, Request: class { constructor(u) { this.url = key(u); } } });

const lifecycle = async (type) => { let p; listeners[type]({ waitUntil: (x) => (p = x) }); await p; };
const request = (path, extra) => ({ url: new URL(path, ORIGIN).href, method: "GET", mode: "navigate", headers: new Map(), ...extra });
const get = async (path, extra) => {
  let answer; const waits = [];
  listeners.fetch({ request: request(path, extra), respondWith: (p) => (answer = p), waitUntil: (p) => waits.push(p) });
  const out = answer && (await answer);
  return { handled: Boolean(answer), body: out?.body, settled: () => Promise.all(waits) };
};

const rangeA = "/mushaf/repeat/?surah=2&from=1&to=5&times=3";
const rangeB = "/mushaf/repeat/?surah=114&from=1&to=6&times=7&example=synthetic";
stores.set("sunnah-v0", new Map()); stores.set("other", new Map());
stores.set("sunnah-v11", new Map([[key(rangeA), response("قديم")]]));
await lifecycle("install");
await lifecycle("activate");
assert.ok(skipped && claimed);
const current = `sunnah-v${read("sw.js").match(/VERSION = (\d+)/)[1]}`;
assert.deepEqual([...stores.keys()].sort(), ["other", current], "يُحذف كاش الموقع القديم فقط");

// الشبكة أولًا: المحفوظ لا يسبق الجديد.
network = async () => response("جديد");
let r = await get("/quiz/"); await r.settled();
assert.equal(r.body, "جديد");
// انقطاع: آخر نسخة محفوظة، ثم صفحة بلا اتصال لما لم يُزر.
network = async () => { throw new TypeError("offline"); };
assert.equal((await get("/quiz/")).body, "جديد");
assert.equal((await get("/ramadan/")).body, "مسبق /ramadan/");
assert.equal((await get("/prophets/nuh/")).body, "مسبق /offline.html");
await assert.rejects(get("/assets/missing.css", { mode: "no-cors" }));
// شبكة بطيئة: المحفوظ بعد المهلة، والكاش يتحدث حين يصل الرد.
network = () => new Promise((done) => setTimeout(() => done(response("متأخر")), 80));
r = await get("/quiz/");
assert.equal(r.body, "جديد");
await r.settled();
assert.equal((await caches.match("/quiz/")).body, "متأخر");
assert.equal((await get("/prophets/hud/")).body, "متأخر", "بلا محفوظ ننتظر الشبكة");
// فشل مساحة التخزين لا يحجب وصول الزائر إلى الشبكة (صفحة أو صورة).
network = async () => response("شبكة معطّلة التخزين");
cacheWriteError = true;
for (const path of ["/quiz/", "/assets/cache-error.webp"]) {
  const loaded = await get(path); await loaded.settled();
  assert.equal(loaded.body, "شبكة معطّلة التخزين", path);
}
cacheWriteError = false;
cacheReadError = true;
for (const path of ["/quiz/", "/assets/read-error.webp"]) {
  const loaded = await get(path); await loaded.settled();
  assert.equal(loaded.body, "شبكة معطّلة التخزين", path);
}
cacheReadError = false;
// الرد الفاشل لا يُخزَّن.
network = async () => response("خطأ", { ok: false });
await (await get("/x/")).settled();
assert.equal(await caches.match("/x/"), undefined);
// أسماء الختمة الجماعية في جزء # لا تُخزَّن.
await (await get("/khatma/group/#g=names")).settled();
assert.ok(![...stores.values()].some((m) => [...m.keys()].some((k) => k.includes("#"))), "جزء # دخل الكاش");

// رابط تكرار المقطع: الطلب الأصلي يصل الشبكة، لكن لا تحفظ قيمه في الكاش.
const fetched = [];
network = async (r) => { fetched.push(r.url); return response("صفحة المقطع"); };
for (const range of [rangeA, rangeB]) {
  const loaded = await get(range); await loaded.settled();
  assert.equal(loaded.body, "صفحة المقطع");
}
assert.deepEqual(fetched, [key(rangeA), key(rangeB)]);
const rangeKeys = [...stores.values()].flatMap((m) => [...m.keys()]).filter((u) => new URL(u).pathname === "/mushaf/repeat/");
assert.deepEqual(rangeKeys, [key("/mushaf/repeat/")], "لا تحفظ قيم المقطع في الكاش");
assert.equal(await caches.match(rangeA), undefined);
assert.equal(await caches.match(rangeB), undefined);
network = async () => { throw new TypeError("offline"); };
assert.equal((await get(rangeA)).body, "صفحة المقطع");
assert.equal((await get(rangeB)).body, "صفحة المقطع");
assert.equal((await get("/mushaf/repeat/?surah=1&from=1&to=7&times=3")).body, "صفحة المقطع");
// العناوين ذات القيم في المسارات الأخرى تبقى مفاتيح مستقلة.
network = async (r) => response(new URL(r.url).search);
for (const q of ["?example=one", "?example=two"]) await (await get("/quiz/" + q)).settled();
network = async () => { throw new TypeError("offline"); };
assert.equal((await get("/quiz/?example=one")).body, "?example=one");
assert.equal((await get("/quiz/?example=two")).body, "?example=two");
assert.equal((await get("/quiz/?example=three")).body, "مسبق /offline.html");

// ما لا يُعترض.
network = async () => response("جديد");
for (const [path, extra] of [["https://apps.apple.com/app/id1", {}], ["/assets/clip-verse.mp4?v=2", {}], ["/assets/press/poster-A4.pdf", {}], ["/assets/press/x.jpg", {}], ["/quiz/", { method: "POST" }], ["/a.png", { headers: new Map([["range", "bytes=0-1"]]) }]])
  assert.equal((await get(path, extra)).handled, false, `يجب ألا يُعترض ${path}`);

// كل أصل محلي تحتاجه الصفحات الأساسية مخزَّن مسبقًا بعنوانه نفسه.
const core = [...stores.get(current).keys()];
for (const page of ["/", "/ramadan/", "/quiz/", "/wird/", "/offline.html"]) {
  const file = page.endsWith("/") ? `${page}index.html` : page;
  const html = read(file);
  for (const [, tag, url] of html.matchAll(/<(link|script)\b[^>]*?(?:href|src)="([^"]+)"/g)) {
    if (tag === "link" && !/rel="(stylesheet|preload)"/.test(html.slice(html.lastIndexOf("<link", html.indexOf(`"${url}"`)), html.indexOf(">", html.indexOf(`"${url}"`))))) continue;
    if (/application\/ld/.test(url)) continue;
    const full = new URL(url, ORIGIN + page).href;
    if (full === "https://static.cloudflareinsights.com/beacon.min.js") continue; // عدّاد الزيارات خارجي ولا يُخزَّن
    assert.ok(core.includes(full), `${page}: ${url} ليس في CORE`);
  }
}
for (const u of core) assert.ok(existsSync(join(ROOT, new URL(u).pathname)), `مفقود ${u}`);

// البيان وأيقوناته بالمقاسات المعلنة، وكل صفحة قراءة تربطه.
const manifest = JSON.parse(read("manifest.webmanifest"));
assert.equal(manifest.dir, "rtl");
assert.equal(manifest.lang, "ar");
for (const icon of manifest.icons) {
  const png = readFileSync(join(ROOT, icon.src));
  assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, icon.sizes);
}
assert.ok(manifest.icons.some((i) => i.purpose === "maskable"));
for (const page of ["index.html", "ramadan/index.html", "quiz/index.html", "android/index.html", "press/index.html"])
  assert.ok(read(page).includes('rel="manifest" href="/manifest.webmanifest"') && read(page).includes("/assets/pwa.js"), page);

console.log("sw: ناجح");
