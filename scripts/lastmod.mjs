#!/usr/bin/env node
// Update truthful sitemap lastmod dates from significant publication changes only.
// No network, no external notifications; --check never writes.
// Usage: node scripts/lastmod.mjs [--base=HEAD] [--check]
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { essence, plan, referencedImages, sitemapEntries } from "./indexnow.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
export const utcDay = () => new Date().toISOString().slice(0, 10);
const validDay = d => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d + "T00:00:00Z")) && new Date(d + "T00:00:00Z").toISOString().slice(0, 10) === d;
const requireDay = d => { if (!validDay(d)) throw new Error("Invalid lastmod day: " + d); return d; };
const fileFor = url => new URL(url).pathname.slice(1) + "index.html";

/** Use the same strict public sitemap parser as IndexNow, and require one real date per row. */
export function sitemapDates(xml) {
  const entries = sitemapEntries(xml), rows = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)];
  if (rows.length !== entries.length) throw new Error("Ambiguous sitemap row structure");
  const dates = new Map();
  for (let i = 0; i < entries.length; i++) {
    if (rows[i][1].match(/<loc>([^<]+)<\/loc>/)?.[1] !== entries[i].url) throw new Error("Ambiguous sitemap row order");
    const values = [...rows[i][1].matchAll(/<lastmod>([^<]+)<\/lastmod>/g)];
    if (values.length !== 1) throw new Error("Expected one lastmod for " + entries[i].url);
    dates.set(entries[i].url, requireDay(values[0][1]));
  }
  return dates;
}
/** Google lastmod: significant main/title/description, canonical/hreflang and structured data.
 * Share-only OG/Twitter metadata belongs to IndexNow, not a freshness claim by itself.
 */
const fields = (tag, names) => {
  const attrs = Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)].map(m => [m[1].toLowerCase(),m[2]??m[3]??m[4]]));
  return names.map(name => attrs[name] ?? "");
};
const cleanText = text => text.replace(/<[^>]+>/g," ").replace(/\s+/g," ").trim();
/** Ignore class/style/id/chrome-only edits, but retain changed visible text and actual link/image targets. */
const semanticMain = raw => {
  const body = raw.replace(/<!--[\s\S]*?-->/g,"").replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,"");
  const data = [...body.matchAll(/<script\b[^>]*type\s*=\s*["']application\/json["'][^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1].trim());
  const content = body.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"");
  const links = [...content.matchAll(/<a\b[^>]*>/gi)].map(m=>fields(m[0],["href"]));
  const images = [...content.matchAll(/<(?:img|source|video)\b[^>]*>/gi)].map(m=>fields(m[0],["src","srcset","poster","alt"]));
  const headings = [...content.matchAll(/<(h[1-6])\b[^>]*>([\s\S]*?)<\/\1>/gi)].map(m=>[m[1].toLowerCase(),cleanText(m[2])]);
  return [cleanText(content),links,images,headings,data];
};
export const significant = html => {
  const [title, meta, links, data, main] = JSON.parse(essence(html));
  return JSON.stringify([title, meta.filter(([name]) => name === "description"), links, data, semanticMain(main)]);
};
/** Only images in meaningful body, structured data or sitemap; not generic share/chrome assets. */
const meaningfulImageRefs = (html, entry) => {
  const main = html.match(/<main\b[\s\S]*?<\/main>/i)?.[0] ?? "";
  const data = [...html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi)].map(m => m[0]).join("");
  return referencedImages("<head></head>" + main + data, entry);
};

/** Replace only lastmod text, preserving all URL/image records, order and other XML bytes. */
export function rewriteLastmod({oldSitemap, sitemap, changed, readCurrent, readBefore, day}) {
  requireDay(day);
  const oldDates = sitemapDates(oldSitemap), currentDates = sitemapDates(sitemap);
  const oldEntries = new Map(sitemapEntries(oldSitemap).map(e => [e.url, e]));
  const entries = sitemapEntries(sitemap), entryByUrl = new Map(entries.map(e => [e.url, e]));
  const delta = plan({oldSitemap, sitemap, changed, readCurrent, readBefore});
  const affected = new Set(), changedFiles = new Set(changed);
  for (const p of delta.pages) {
    const prev = oldEntries.get(p.url), entry = entryByUrl.get(p.url);
    const file = fileFor(p.url), current = readCurrent(file), before = prev ? readBefore(file) : "";
    if (prev && !before) throw new Error("Previous source unreadable for " + p.url);
    if (!prev || significant(before) !== significant(current) ||
      JSON.stringify(prev.images) !== JSON.stringify(entry.images) ||
      [...meaningfulImageRefs(current, entry)].some(f => changedFiles.has(f))) {
      affected.add(p.url);
    }
  }
  let i = 0, corrected = [];
  const xml = sitemap.replace(/<url>([\s\S]*?)<\/url>/g, (row) => {
    const url = entries[i++].url;
    const old = oldDates.get(url), current = currentDates.get(url);
    const target = affected.has(url) ? day : old;
    if (!target) throw new Error("No verified date for " + url);
    if (old && target < old) throw new Error("Refusing date regression for " + url);
    if (target === current) return row;
    corrected.push(url);
    return row.replace(/<lastmod>[^<]+<\/lastmod>/, "<lastmod>" + target + "</lastmod>");
  });
  return {xml, affected: [...affected], corrected};
}
const git = (...args) => execFileSync("git", ["-C", root, ...args], {encoding:"utf8", maxBuffer:1<<26, stdio:["ignore","pipe","ignore"]});
const read = f => readFileSync(root + f, "utf8");
const current = f => { try { return read(f); } catch (e) { if (e.code === "ENOENT") return ""; throw e; } };
export function updateLastmodWorktree({base = "HEAD", check = false} = {}) {
  // An unknown/nonancestor baseline is not a reason to touch all dates.
  git("merge-base", "--is-ancestor", base, "HEAD");
  const oldSitemap = git("show", base + ":sitemap.xml");
  const sitemap = read("sitemap.xml");
  const changed = [...new Set([
    ...git("diff", "--name-only", "--no-renames", "-z", base, "--").split("\0"),
    ...git("ls-files", "--others", "--exclude-standard", "-z").split("\0"),
  ].filter(Boolean))];
  const before = f => { try { return git("show", base + ":" + f); } catch { return ""; } };
  // Dirty work is being published now. Clean CI uses the candidate commit's date, not an arbitrary clock refresh.
  const commitDate = git("show", "-s", "--format=%cI", "HEAD").trim();
  const day = git("status", "--porcelain").trim() ? utcDay() : new Date(Date.parse(commitDate)).toISOString().slice(0,10);
  const result = rewriteLastmod({oldSitemap, sitemap, changed, readCurrent:current, readBefore:before, day});
  if (result.corrected.length && check) throw new Error("Stale/unsupported lastmod dates: " + result.corrected.join(", ") + ". Run node scripts/lastmod.mjs --base=" + base);
  if (result.corrected.length) writeFileSync(root + "sitemap.xml", result.xml);
  return result;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const base = process.argv.find(a => a.startsWith("--base="))?.slice(7) ?? "HEAD";
  const result = updateLastmodWorktree({base, check:process.argv.includes("--check")});
  console.log("lastmod: " + result.affected.length + " significant; " + result.corrected.length + " corrected");
}
