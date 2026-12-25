#!/usr/bin/env node
// فهرس نصي للصفحات العامة المصرح بنشرها في خريطة الموقع، من بياناتها الوصفية فقط.
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BASE = "https://ssunnah.com";
const decode = (s) => s.replace(/&(?:amp|lt|gt|quot|apos|#\d+|#x[\da-fA-F]+);/g, (entity) => {
  if (entity.startsWith("&#")) return String.fromCodePoint(entity[2] === "x" ? parseInt(entity.slice(3, -1), 16) : Number(entity.slice(2, -1)));
  return { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&apos;": "'" }[entity];
}).replace(/\s+/g, " ").trim();

const attrs = (tag) => Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*(["'])(.*?)\2/gs)].map(([, k, , v]) => [k.toLowerCase(), decode(v)]));
const escapeMarkdown = (s) => s.replace(/[\\\[\]<>]/g, "\\$&");

export function renderDiscovery(root = ROOT) {
  const read = (path) => readFileSync(join(root, path), "utf8");
  const sitemap = read("sitemap.xml");
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, u]) => decode(u));
  if (!urls.length || new Set(urls).size !== urls.length) throw new Error("Empty or duplicate sitemap URLs");
  const entries = urls.map((url) => {
    // Only canonical page paths in the published sitemap, never assets, redirects or private app data.
    const u = new URL(url);
    if (u.origin !== BASE || u.href !== url || !/^\/(?:[a-z0-9-]+\/)*$/.test(u.pathname)) throw new Error(`Unexpected sitemap URL: ${url}`);
    const html = read(join(u.pathname.slice(1), "index.html"));
    const head = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1] ?? "";
    const title = decode(head.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? "");
    const metas = [...head.matchAll(/<meta\b[^>]*>/gi)].map(([t]) => attrs(t));
    const canonical = [...head.matchAll(/<link\b[^>]*>/gi)].map(([t]) => attrs(t)).filter((t) => t.rel === "canonical");
    const descriptions = metas.filter((t) => t.name === "description");
    if (!title || descriptions.length !== 1 || !descriptions[0].content || canonical.length !== 1 || canonical[0].href !== url ||
        metas.some((t) => /^(robots|googlebot)$/i.test(t.name || "") && /\b(?:noindex|none)\b/i.test(t.content || "") || /^refresh$/i.test(t["http-equiv"] || "")))
      throw new Error(`Not a canonical, indexable page with metadata: ${url}`);
    return `- [${escapeMarkdown(title)}](${url}): ${escapeMarkdown(descriptions[0].content)}`;
  });
  return [
    "# سُنّة (Sunnah) — فهرس الصفحات العامة",
    "",
    "> فهرس آلي للصفحات المنشورة في خريطة الموقع، بعناوينها وأوصافها المعروضة. تُراجع المصادر والأدلة في الصفحات نفسها.",
    "> Public page index generated from the sitemap and published page metadata. Consult the linked pages for sources and context.",
    "",
    "- App Store: https://apps.apple.com/app/id6791255718",
    "",
    "## الصفحات",
    "",
    ...entries,
    "",
  ].join("\n");
}
export function buildDiscovery(root = ROOT) {
  writeFileSync(join(root, "llms-full.txt"), renderDiscovery(root));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes("--check")) {
    if (readFileSync(join(ROOT, "llms-full.txt"), "utf8") !== renderDiscovery()) throw new Error("llms-full.txt is stale; run node scripts/build-discovery.mjs");
  } else buildDiscovery();
}
