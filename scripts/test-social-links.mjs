import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const existing = ["https://www.instagram.com/sunnah.app/", "https://www.tiktok.com/@sunnah.app"];
const youtube = "https://www.youtube.com/channel/UCK6hF_fBwiqRIJLQ39CNWqQ";
const snapchat = "https://www.snapchat.com/add/sunnah.app";
const store = "https://apps.apple.com/app/id6791255718";
const expected = [...existing, youtube, snapchat];
const home = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const press = readFileSync(new URL("../press/index.html", import.meta.url), "utf8");
const footer = home.match(/<footer>[\s\S]*?<\/footer>/)?.[0];
const contact = press.match(/<section><h2>تواصل<\/h2>[\s\S]*?<\/section>/)?.[0];
for (const section of [footer, contact]) {
  assert.ok(section);
  assert.deepEqual([...section.matchAll(/<a href="(https:\/\/www\.(?:instagram|tiktok)\.com\/[^"]+)">[^<]+<bdi dir="ltr">@sunnah\.app<\/bdi><\/a>/g)].map(m=>m[1]), existing);
  assert.equal(section.split('href="' + youtube + '"').length - 1, 1);
  assert.equal(section.split('href="' + snapchat + '"').length - 1, 1);
  assert.ok(section.includes('<a href="' + snapchat + '">سناب شات <bdi dir="ltr">@sunnah.app</bdi></a>'));
}
const schemas = [...home.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m=>JSON.parse(m[1]));
const website = schemas.find(x=>x["@type"]==="WebSite");
const app = schemas.find(x=>x["@type"]==="MobileApplication");
assert.equal(website.publisher["@id"], "https://ssunnah.com/#organization");
assert.deepEqual(website.publisher.sameAs, expected);
assert.equal(app.publisher["@id"], website.publisher["@id"]);
assert.equal(app.sameAs, store);
assert.ok(home.includes('href="' + store + '"'));
assert.equal(app.installUrl, app.sameAs);
for (const path of ["../press/index.html", "../press/en/index.html"]) {
  const html = readFileSync(new URL(path, import.meta.url), "utf8");
  const entities = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(m=>JSON.parse(m[1])["@graph"]);
  const org = entities.find(x=>x["@type"]==="Organization");
  assert.equal(org["@id"], website.publisher["@id"]);
  assert.deepEqual(org.sameAs, expected);
  assert.equal(html.split('href="' + youtube + '"').length - 1, 1);
  assert.equal(html.split('href="' + snapchat + '"').length - 1, 1);
  assert.ok(html.includes('href="' + store + '"'), path);
  if (path.includes("/en/")) assert.ok(html.includes('<a href="' + snapchat + '">Snapchat @sunnah.app</a>'));
}
const discovery = readFileSync(new URL("../llms.txt", import.meta.url), "utf8").split("<!--content:start-->")[0];
assert.equal(discovery.split(youtube).length - 1, 1);
assert.equal(discovery.split(snapchat).length - 1, 1);
assert.ok(discovery.includes(store) && discovery.indexOf(store) < discovery.indexOf(snapchat));
console.log("social links: ok (visible footer + press, correct organisation schema, unchanged App Store identity)");
