// قالب صفحات المقاطع يعمل قبل نشر أول مقطع: صفحة بمشغّل واحد لا يُحمَّل إلا بعد الضغط، وبيانات VideoObject كاملة، وخريطة فيديو.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { render } from "./shell.mjs";
import { page, videoMap } from "./build-videos.mjs";

const clip = { slug: "sample", title: "مقطع تجربة & فحص", desc: "وصف مقطع التجربة.", sec: 15, says: ["سطر أول", "سطر ثان"], text: "شرح.", link: ["/ramadan/", "ختمة رمضان"],
  sources: [{ on: "youtube", id: "AAAAAAAAAAA", date: "2027-01-02T17:00:00+03:00" }, { on: "tiktok", id: "7000000000000000000", date: "2027-01-01T17:00:00+03:00" }] };
const html = render(readFileSync(new URL("../adhkar/fadl/index.html", import.meta.url), "utf8"), page(clip));
const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])["@graph"], video = graph.filter((x) => x["@type"] === "VideoObject");
assert.equal(video.length, 1);
for (const k of ["name", "description", "thumbnailUrl", "uploadDate", "duration", "embedUrl"]) assert.ok(video[0][k]?.length, k);
assert.equal(video[0].uploadDate, "2027-01-01T17:00:00+03:00");
assert.equal(html.split('class="vbox"').length, 2);
assert.ok(!/<iframe/.test(html) && html.includes("youtube-nocookie.com/embed/AAAAAAAAAAA"));
assert.ok(html.includes("مقطع تجربة &amp; فحص | سُنّة</title>") && html.includes('rel="canonical" href="https://ssunnah.com/videos/sample/"'));
assert.ok(videoMap([clip]).includes("<video:title>مقطع تجربة &amp; فحص</video:title>"));
assert.throws(() => page({ ...clip, sources: clip.sources.slice(1) }), /لا مشغّل/); // تيك توك وحده لا يكفي بلا ملفنا
