import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const BASE = "https://ssunnah.com";
const APP_ID = BASE + "/#app";
const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const graphs = (html) => [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
  .flatMap(([, json]) => { const data = JSON.parse(json); return data["@graph"] ?? (Array.isArray(data) ? data : [data]); });

const app = graphs(read("index.html")).filter(n => n["@id"] === APP_ID);
assert.equal(app.length, 1, "one canonical app entity on homepage");
assert.ok(["MobileApplication", "SoftwareApplication"].includes(app[0]["@type"]));
for (const path of ["features/", "features/siri/", "features/zakat/", "features/mawarith/", "features/tafsir/"]) {
  const html = read(path + "index.html");
  const nodes = graphs(html);
  const pages = nodes.filter(n => n["@type"] === "WebPage");
  assert.equal(pages.length, 1, path);
  assert.equal(pages[0].url, BASE + "/" + path, path);
  assert.deepEqual(pages[0].about, { "@id": APP_ID }, path);
  assert.deepEqual(pages[0].isPartOf, { "@id": BASE + "/#website" }, path);
  assert.equal(nodes.filter(n => n["@id"] === APP_ID).length, 0, "reference the canonical app, do not duplicate it");
  assert.match(html, /<meta name="apple-itunes-app" content="app-id=6791255718">/);
  assert.match(html, /https:\/\/apps\.apple\.com\/[^"\s<>]*6791255718/);
}
console.log("feature pages identify the same canonical app entity");
