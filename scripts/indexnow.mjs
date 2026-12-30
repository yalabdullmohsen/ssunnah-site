// يبلّغ محركات IndexNow (Bing وYandex وNaver وSeznam وYep) بصفحات الخريطة التي تغيّرت.
// الاستعمال: node scripts/indexnow.mjs --all، أو node scripts/indexnow.mjs <commit السابق>. أضف --dry للعرض بلا إرسال.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const HOST = "ssunnah.com", KEY = "586e419029436f09cbc4b93bdf3916e8";
const root = fileURLToPath(new URL("..", import.meta.url));
const read = (f) => readFileSync(root + f, "utf8");


const origin = "https://" + HOST;
export const pageUrl = (file) => origin + "/" + file.replace(/index\.html$/, "");
const unescapeXml = (s) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
/** Strictly parse the site's known sitemap format. Never infer "all new" from an invalid baseline. */
export function sitemapEntries(xml) {
  const raw = String(xml).trim().replace(/^<\?xml\b[^?]*\?>\s*/, "").replace(/<!--[\s\S]*?-->/g, "");
  const body = raw.match(/^<urlset(?:\s+[^>]*)?>([\s\S]*?)<\/urlset>$/)?.[1];
  if (body === undefined) throw new Error("Invalid public sitemap wrapper");
  const seen = new Set(), entries = [];
  const rest = body.replace(/<url>([\s\S]*?)<\/url>/g, (_, block) => {
    const locs = [...block.matchAll(/<loc>([^<]+)<\/loc>/g)];
    if (locs.length !== 1) throw new Error("Missing/multiple page loc in sitemap");
    const url = unescapeXml(locs[0][1]), parsed = new URL(url);
    if (parsed.origin !== origin || parsed.href !== url || parsed.username || parsed.password || parsed.search || parsed.hash ||
        !/^\/(?:[A-Za-z0-9_-]+\/)*$/.test(parsed.pathname) || seen.has(url)) {
      throw new Error("Noncanonical, wrong-host or duplicate sitemap page: " + url);
    }
    const images = [];
    const leftovers = block.replace(/<loc>[^<]+<\/loc>/g, "").replace(/<lastmod>[^<]+<\/lastmod>/g, "")
      .replace(/<image:image>\s*<image:loc>([^<]+)<\/image:loc>\s*<\/image:image>/g, (_, image) => {
        images.push(unescapeXml(image)); return "";
      });
    if (leftovers.trim()) throw new Error("Invalid sitemap page block: " + url);
    seen.add(url); entries.push({url, images}); return "";
  });
  if (rest.trim() || !entries.length) throw new Error("Empty/malformed public sitemap");
  return entries;
}
export const select = (sitemap, changed) => {
  const all = sitemapEntries(sitemap).map(({url}) => url);
  if (!changed) return all;
  const urls = new Set(changed.filter((f) => f.endsWith("index.html")).map(pageUrl));
  return all.filter((u) => urls.has(u));
};
const attrs = (tag) => Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)].map((m) => [m[1].toLowerCase(), m[2] ?? m[3] ?? m[4]]));
const stable = (v) => Array.isArray(v) ? v.map(stable) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map(k => [k, stable(v[k])])) : v;
const headOf = (html) => html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1] ?? html.split(/<main\b/i)[0];
const mainOf = (html) => html.match(/<main\b[\s\S]*?<\/main>/i)?.[0] ?? "";
const metaOf = (html) => [...headOf(html).matchAll(/<meta\b[^>]*>/gi)].map(m => attrs(m[0]));
const canonicalOf = html => [...headOf(html).matchAll(/<link\b[^>]*>/gi)].map(m => attrs(m[0])).filter(a => a.rel?.toLowerCase() === "canonical").map(a => a.href ?? "");
const noIndex = (html) => metaOf(html).some(a => /^(robots|googlebot|bingbot)$/i.test(a.name ?? "") && /(?:^|[\s,])(?:noindex|none)(?:$|[\s,])/i.test(a.content ?? ""));
/** Fingerprint search and preview metadata + visible main. Header/footer/style-only changes are excluded. */
export const essence = (html) => {
  const head = headOf(html);
  const title = head.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "";
  const metas = metaOf(html).filter(a => /^(description|robots|googlebot|bingbot|twitter:.*|og:.*)$/i.test(a.name ?? "") || /^og:/i.test(a.property ?? "") || /^twitter:/i.test(a.property ?? "")).map(a => [a.name?.toLowerCase() ?? "", a.property?.toLowerCase() ?? "", a.content ?? ""]);
  const links = [...head.matchAll(/<link\b[^>]*>/gi)].map(m => attrs(m[0])).filter(a => a.rel?.toLowerCase() === "canonical" || (a.rel?.toLowerCase() === "alternate" && a.hreflang)).map(a => [a.rel.toLowerCase(), a.hreflang?.toLowerCase() ?? "", a.href ?? ""]);
  const data = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].filter(m => attrs(m[1]).type?.toLowerCase() === "application/ld+json").map(m => {
    try { return stable(JSON.parse(m[2])); } catch { return m[2].trim(); }
  });
  return JSON.stringify([title, metas, links, data, mainOf(html)]);
};
const publicPage = (html, url) => !!html && !noIndex(html) && canonicalOf(html).length === 1 && canonicalOf(html)[0] === url;
const imageFile = (f) => /^assets\/.+\.(?:avif|gif|ico|jpe?g|png|svg|webp)$/i.test(f);
const fileFor = (url) => decodeURIComponent(new URL(url).pathname.slice(1)) + "index.html";
const assetFor = (raw, url) => {
  try {
    const ref = new URL(unescapeXml(raw), url);
    if (ref.origin !== origin) return null;
    const f = decodeURIComponent(ref.pathname.slice(1));
    return imageFile(f) ? f : null;
  } catch { return null; }
};
export const referencedImages = (html, entry) => {
  const found = new Set(), add = raw => { const f = assetFor(raw, entry.url); if (f) found.add(f); };
  entry.images.forEach(add);
  // Only search/preview metadata, schema or visible content, not site chrome/CSS.
  for (const a of metaOf(html)) if (/^(?:og:image(?::url|:secure_url)?|twitter:image(?::src)?)$/i.test(a.property ?? a.name ?? "")) add(a.content ?? "");
  for (const m of mainOf(html).matchAll(/<(?:img|source|video|a)\b[^>]*>/gi)) {
    const a = attrs(m[0]); for (const k of ["src", "poster", "href"]) if (a[k]) add(a[k]);
    if (a.srcset) for (const candidate of a.srcset.split(",")) add(candidate.trim().split(/\s+/)[0]);
  }
  const scan = v => { if (typeof v === "string") add(v); else if (v && typeof v === "object") Object.values(v).forEach(scan); };
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) if (attrs(m[1]).type?.toLowerCase() === "application/ld+json") {
    try { scan(JSON.parse(m[2])); } catch { /* checked by site tests */ }
  }
  return found;
};
/** Current sitemap is the only public allowlist; deletion may use prior published sitemap only when page file is now absent. */
export function plan({sitemap, oldSitemap, changed, readCurrent, readBefore, all = false}) {
  const curr = sitemapEntries(sitemap), prev = all ? [] : sitemapEntries(oldSitemap), currentUrls = new Set(curr.map(e => e.url));
  const diff = new Set(changed), changedImages = new Set(changed.filter(imageFile)), previous = new Map(prev.map(e => [e.url, e]));
  const pages = [], removed = [], images = new Set();
  for (const entry of curr) {
    const file = fileFor(entry.url), oldEntry = previous.get(entry.url);
    if (!all && oldEntry && !diff.has(file) && !changedImages.size && JSON.stringify(oldEntry.images) === JSON.stringify(entry.images)) continue;
    const html = readCurrent(file);
    if (!publicPage(html, entry.url)) throw new Error("Nonpublic/missing/noncanonical sitemap page: " + entry.url);
    const refs = [...referencedImages(html, entry)].filter(f => changedImages.has(f));
    const old = diff.has(file) ? readBefore(file) : "";
    const contentChanged = diff.has(file) && (!old || essence(old) !== essence(html));
    if (all || !oldEntry || contentChanged || refs.length || JSON.stringify(oldEntry.images) !== JSON.stringify(entry.images)) {
      pages.push({url: entry.url, fingerprint: essence(html)});
      refs.forEach(f => images.add(f));
    }
  }
  if (!all) for (const entry of prev) {
    const file = fileFor(entry.url);
    if (!currentUrls.has(entry.url) && diff.has(file) && !readCurrent(file) && publicPage(readBefore(file), entry.url)) removed.push(entry.url);
  }
  return {pages, removed, images: [...images]};
}
const fetchTimeout = (url, options = {}) => fetch(url, {...options, signal: AbortSignal.timeout(15000)});
const bust = url => { const u = new URL(url); u.searchParams.set("_indexnow", Date.now()); return u; };
/** Do not acknowledge a metadata-only edit against an unchanged but already-live sitemap.
 * Check exact selected page fingerprint and dependent asset bytes, plus true public removals.
 */

const exact = (res, target) => {
  try {
    const live = new URL(res.url), wanted = new URL(target);
    return !res.redirected && live.origin === wanted.origin && live.pathname === wanted.pathname;
  } catch { return false; }
};
export async function verifyPublished(sitemap, planned, get, readAsset) {
  const mapUrl = origin + "/sitemap.xml", map = await get(mapUrl, {redirect: "manual"});
  if (!map.ok || !exact(map, mapUrl) || await map.text() !== sitemap) return false;
  const tasks = [
    ...planned.pages.map(p => async () => {
      const res = await get(p.url, {redirect: "manual"});
      if (!res.ok || !exact(res, p.url)) return false;
      const html = await res.text();
      return publicPage(html, p.url) && essence(html) === p.fingerprint;
    }),
    ...planned.images.map(f => async () => {
      const target = origin + "/" + f, res = await get(target, {redirect: "manual"});
      if (!res.ok || !exact(res, target)) return false;
      const digest = bytes => createHash("sha256").update(bytes).digest("hex");
      return digest(new Uint8Array(await res.arrayBuffer())) === digest(readAsset(f));
    }),
    ...planned.removed.map(url => async () => {
      const res = await get(url, {redirect: "manual"});
      return exact(res, url) && [404,410].includes(res.status);
    }),
  ];
  for (let i = 0; i < tasks.length; i += 6) {
    if (!(await Promise.all(tasks.slice(i, i + 6).map(task => task()))).every(Boolean)) return false;
  }
  return true;
}
async function published(sitemap, planned) {
  const get = (url, options) => fetchTimeout(bust(url), {...options, headers: {"Cache-Control": "no-cache"}});
  const deadline = Date.now() + 300000;
  do {
    try {
      if (await verifyPublished(sitemap, planned, (url, opts) => {
        if (Date.now() >= deadline) throw new Error("Publish deadline");
        return get(url, opts);
      }, f => readFileSync(root + f))) return;
    } catch { /* Retry boundedly, never submit unverified state. */ }
    if (Date.now() < deadline) await new Promise(r => setTimeout(r, 10000));
  } while (Date.now() < deadline);
  throw new Error("لم تُنشر الصفحات أو الأصول المحددة خلال خمس دقائق");
}
/** Retry only a definite rate-limit refusal with a bounded Retry-After.
 * Transport failures/timeouts and 5xx are ambiguous: do not repeat submission automatically.
 */
const retryAfterMs = (header, now) => {
  if (!header) return null;
  const seconds = /^\d+$/.test(header) ? Number(header) : Math.ceil((Date.parse(header) - now) / 1000);
  return Number.isFinite(seconds) && seconds >= 1 && seconds <= 60 ? seconds * 1000 : null;
};
export async function postIndexNow(send, delay, now = Date.now) {
  for (let i = 0; i < 3; i++) {
    let res;
    try { res = await send(); }
    catch { throw new Error("IndexNow outcome unknown (transport/timeout); hold for reconciliation, do not retry automatically"); }
    if (res.status === 200 || res.status === 202) return res.status;
    if (res.status >= 500 || (res.status >= 200 && res.status < 300)) throw new Error("IndexNow outcome unknown (HTTP " + res.status + "); hold for reconciliation");
    if (res.status !== 429) throw new Error("IndexNow refused HTTP " + res.status);
    const wait = retryAfterMs(res.headers.get("Retry-After"), now());
    if (wait === null || i === 2) throw new Error("IndexNow rate limited; hold (Retry-After absent/out of bounds or attempts exhausted)");
    await delay(wait);
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), base = args.find(a => !a.startsWith("--")), all = args.includes("--all");
  if (!base && !all) throw new Error("حدّد --all أو الالتزام السابق");
  const sitemap = read("sitemap.xml");
  const git = (...a) => execFileSync("git", ["-C", root, ...a], { encoding: "utf8", maxBuffer: 1 << 26, stdio: ["ignore", "pipe", "ignore"] });
  const before = f => { try { return git("show", base + ":" + f); } catch { return ""; } };
  const current = f => { try { return read(f); } catch (e) { if (e.code === "ENOENT") return ""; throw e; } };
  const changed = all ? [] : git("diff", "--name-only", "--no-renames", "-z", base, "HEAD").split("\0").filter(Boolean);
  const oldSitemap = all ? "" : before("sitemap.xml");
  if (!all && !oldSitemap) throw new Error("Previous public sitemap unavailable; refusing broad resend");
  const planned = plan({sitemap, oldSitemap, changed, readCurrent: current, readBefore: all ? () => "" : before, all});
  const urlList = [...new Set([...planned.pages.map(p => p.url), ...planned.removed])];
  console.log("صفحات للإبلاغ: " + urlList.length);
  if (urlList.length && !args.includes("--dry")) {
    await published(sitemap, planned);
    const body = JSON.stringify({host: HOST, key: KEY, keyLocation: origin + "/" + KEY + ".txt", urlList});
    const status = await postIndexNow(
      () => fetchTimeout("https://api.indexnow.org/indexnow", {method: "POST", redirect: "manual", headers: {"Content-Type": "application/json; charset=utf-8"}, body}),
      ms => new Promise(r => setTimeout(r, ms)),
    );
    console.log("IndexNow: " + status);
  }
}
