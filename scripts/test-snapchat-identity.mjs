import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = p => readFileSync(join(root, p), "utf8");
const snapchat = "https://www.snapchat.com/add/sunnah.app";
const organization = "https://ssunnah.com/#organization";
const store = "https://apps.apple.com/app/id6791255718";
const social = [
  "https://www.instagram.com/sunnah.app/",
  "https://www.tiktok.com/@sunnah.app",
  "https://www.youtube.com/channel/UCK6hF_fBwiqRIJLQ39CNWqQ",
  snapchat,
];
function objects(value) {
  if (!value || typeof value !== "object") return [];
  return [value, ...Object.values(value).flatMap(objects)];
}
for (const path of ["index.html", "press/index.html", "press/en/index.html"]) {
  const html = read(path);
  assert.equal(html.split(`href="${snapchat}"`).length - 1, 1, path);
  assert.ok(html.includes(`href="${store}"`), `Missing direct App Store link: ${path}`);
  const graph = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)]
    .flatMap(([, raw]) => objects(JSON.parse(raw)));
  const entity = graph.filter(x => x["@id"] === organization && Array.isArray(x.sameAs));
  assert.equal(entity.length, 1, path);
  assert.deepEqual(entity[0].sameAs, social, path);
}
const short = read("llms.txt").split("<!--content:start-->")[0];
assert.equal(short.split(snapchat).length - 1, 1);
assert.ok(short.indexOf(store) < short.indexOf(snapchat));
console.log("Official Snapchat links and Organization identity: 3 public pages and short AI index.");
