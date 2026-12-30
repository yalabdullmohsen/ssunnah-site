import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { essence, pageUrl, select, plan, verifyPublished, postIndexNow } from "./indexnow.mjs";
const root = new URL("..", import.meta.url), sitemap = readFileSync(new URL("sitemap.xml", root), "utf8");
assert.equal(pageUrl("index.html"), "https://ssunnah.com/");
assert.equal(pageUrl("prayer-times/widget/index.html"), "https://ssunnah.com/prayer-times/widget/");
const all = select(sitemap, null);
assert.equal(new Set(all).size, all.length);
for (const u of all) assert.ok(existsSync(new URL(`.${new URL(u).pathname}index.html`, root)), u);
assert.deepEqual(select(sitemap, ["index.html", "sw.js", "embed/hijri/index.html", "404.html"]), ["https://ssunnah.com/"], "ما ليس في الخريطة لا يُرسل");
const page = (h, m, f) => `<title>ع</title><meta name="description" content="و"><header>${h}</header><main id="main">${m}</main><footer>${f}</footer>`;
assert.equal(essence(page("1", "م", "1")), essence(page("2", "م", "2")), "الترويسة والذيل لا يستدعيان إبلاغًا");
assert.notEqual(essence(page("1", "م", "1")), essence(page("1", "ن", "1")));
const key = readFileSync(new URL("scripts/indexnow.mjs", root), "utf8").match(/KEY = "([^"]+)"/)[1];
assert.equal(readFileSync(new URL(`${key}.txt`, root), "utf8").trim(), key);
console.log(`indexnow: ${all.length} صفحة`);


const baseHead = '<title>Title</title><meta name="description" content="Description"><link rel="canonical" href="https://ssunnah.com/"><meta property="og:image" content="/assets/a.png"><meta property="og:image:alt" content="Before"><link rel="alternate" hreflang="ar" href="https://ssunnah.com/"><script type="application/ld+json">{"@type":"WebPage","name":"Title"}</script>';
const fixture = (head = baseHead, main = "Body", chrome = "") => '<html><head>' + head + '</head><body><header>' + chrome + '</header><main id="main">' + main + '</main><footer>' + chrome + '</footer></body></html>';
const url = path => "https://ssunnah.com/" + path;
const map = (...entries) => '<urlset>' + entries.map(([path, imgs = []]) => '<url><loc>' + url(path) + '</loc>' + imgs.map(i => '<image:image><image:loc>' + url(i) + '</image:loc></image:image>').join("") + '</url>').join("") + '</urlset>';
const oldMap = map([""], ["gone/"], ["hidden/"], ["unpublished/"]);
const newMap = map([""], ["new/"], ["unpublished/"]);
const forPage = (path, html) => html.replace('rel="canonical" href="https://ssunnah.com/"', 'rel="canonical" href="'+url(path)+'"');
const oldHtml = fixture();
const newHtml = fixture(baseHead.replace('content="Before"', 'content="After"'));
const present = {"index.html":newHtml, "new/index.html":forPage("new/",fixture(baseHead,"New")), "unpublished/index.html":forPage("unpublished/",fixture(baseHead,"Unchanged")), "hidden/index.html":forPage("hidden/",fixture(baseHead+'<meta name="robots" content="noindex">'))};
const previous = {"index.html":oldHtml, "gone/index.html":forPage("gone/",fixture()), "hidden/index.html":forPage("hidden/",fixture()), "unpublished/index.html":present["unpublished/index.html"]};
const buildPlan = (change, current = present, old = previous, sitemap = newMap, oldSitemap = oldMap) => plan({sitemap,oldSitemap,changed:change,readCurrent:f=>current[f]??"",readBefore:f=>old[f]??""});
let cases = 0;
const check = (name, fn) => { fn(); cases++; console.log("PASS " + name); };
check("OG alt change",()=>assert.notEqual(essence(oldHtml),essence(newHtml)));
check("canonical change",()=>assert.notEqual(essence(fixture()),essence(fixture(baseHead.replace('rel="canonical" href="https://ssunnah.com/"','rel="canonical" href="https://ssunnah.com/new/"')))));
check("hreflang change",()=>assert.notEqual(essence(fixture()),essence(fixture(baseHead.replace('hreflang="ar"','hreflang="en"')))));
check("schema content change",()=>assert.notEqual(essence(fixture()),essence(fixture(baseHead.replace('"name":"Title"','"name":"New"')))));
check("schema object key reorder no churn",()=>assert.equal(essence(fixture()),essence(fixture(baseHead.replace('{"@type":"WebPage","name":"Title"}','{"name":"Title","@type":"WebPage"}')))));
check("Twitter change",()=>assert.notEqual(essence(fixture()),essence(fixture(baseHead+'<meta name="twitter:card" content="summary_large_image">'))));
check("header/footer/style change ignored",()=>assert.equal(essence(fixture()),essence(fixture(baseHead+'<link rel="stylesheet" href="/style.css?v=2">','Body','New'))));
check("public allowlist/new/deletion/noindex",()=>{
 const p=buildPlan(["index.html","new/index.html","gone/index.html","hidden/index.html","private/index.html","sitemap.xml"]);
 assert.deepEqual(p.pages.map(x=>x.url),[url(""),url("new/")]);
 assert.deepEqual(p.removed,[url("gone/")]);
});
check("metadata-only same sitemap",()=>{
 const p=buildPlan(["index.html"],present,previous,newMap,newMap);
 assert.deepEqual(p.pages.map(x=>x.url),[url("")]);
});
check("image-only exact referenced public page",()=>{
 const sitemap=map([""],["other/"]), other=forPage("other/",fixture(baseHead.replace("/assets/a.png","/assets/b.png")));
 const p=buildPlan(["assets/a.png"],{"index.html":oldHtml,"other/index.html":other},{"index.html":oldHtml,"other/index.html":other},sitemap,sitemap);
 assert.deepEqual(p.pages.map(x=>x.url),[url("")]);
 assert.deepEqual(p.images,["assets/a.png"]);
});
check("main srcset and sitemap references, not chrome",()=>{
 const sitemap=map(["",["assets/sitemap.webp?v=2"]],["other/"]);
 const html=fixture(baseHead.replace("/assets/a.png","/assets/b.png"),'<img srcset="/assets/main.png 2x, /assets/low.png 1x">','<img src="/assets/chrome.png">');
 const other=forPage("other/",fixture(baseHead.replace("/assets/a.png","/assets/b.png")));
 const p=buildPlan(["assets/sitemap.webp","assets/main.png","assets/chrome.png","assets/unrelated.png"],{"index.html":html,"other/index.html":other},{"index.html":html,"other/index.html":other},sitemap,sitemap);
 assert.deepEqual(p.pages.map(x=>x.url),[url("")]); assert.deepEqual(p.images,["assets/sitemap.webp","assets/main.png"]);
});
check("CSS/unreferenced image no URLs",()=>{
 const sitemap=map([""]); const p=buildPlan(["assets/site.css","assets/unrelated.png"],{"index.html":oldHtml},{"index.html":oldHtml},sitemap,sitemap);
 assert.deepEqual(p.pages,[]);
});
check("reject changed noindex in allowlist",()=>assert.throws(()=>buildPlan(["index.html"],{"index.html":fixture(baseHead+'<meta name="robots" content="none">')},{"index.html":oldHtml},map([""]),map([""])),/Nonpublic/));
check("deleted unsitemapped route excluded",()=>assert.deepEqual(buildPlan(["private/index.html"],present,previous,newMap,newMap).removed,[]));
check("deleted prior noindex excluded",()=>assert.deepEqual(buildPlan(["gone/index.html"],present,{...previous,"gone/index.html":forPage("gone/",fixture(baseHead+'<meta name="robots" content="noindex">'))},newMap,oldMap).removed,[]));
check("deleted prior missing page excluded",()=>assert.deepEqual(buildPlan(["gone/index.html"],present,{...previous,"gone/index.html":""},newMap,oldMap).removed,[]));
check("deleted prior canonical mismatch excluded",()=>assert.deepEqual(buildPlan(["gone/index.html"],present,{...previous,"gone/index.html":fixture()},newMap,oldMap).removed,[]));
check("current wrong canonical rejected",()=>assert.throws(()=>buildPlan(["index.html"],{"index.html":forPage("other/",oldHtml)},{"index.html":oldHtml},map([""]),map([""])),/Nonpublic/));
const onceMap = map([""]);
const planned = {pages:[{url:url(""),fingerprint:essence(newHtml)}],removed:[url("gone/")],images:["assets/a.png"]};
const mock = ({html=newHtml,mapText=onceMap,mapStatus=200,asset=new Uint8Array([1,2]),removedStatus=404,redirectFrom="",redirected=false,targetUrl=""}={}) => async (u,opts) => {
 assert.equal(opts.redirect,"manual");
 const identity = {url:u===redirectFrom ? targetUrl : u, redirected:u===redirectFrom && redirected};
 if(u.endsWith("sitemap.xml")) return {...identity,ok:mapStatus===200,status:mapStatus,text:async()=>mapText};
 if(u.endsWith("a.png")) return {...identity,ok:true,status:200,arrayBuffer:async()=>asset.buffer};
 if(u.endsWith("gone/")) return {...identity,ok:false,status:removedStatus};
 return {...identity,ok:true,status:200,text:async()=>html};
};
const verify = opt=>verifyPublished(onceMap,planned,mock(opt),()=>new Uint8Array([1,2]));
for(const [name,opt,wanted] of [
 ["deployed metadata+asset+404",{},true],
 ["unchanged sitemap but stale metadata",{html:oldHtml},false],
 ["sitemap non-2xx",{mapStatus:503},false],
 ["different sitemap",{mapText:"old"},false],
 ["different asset bytes",{asset:new Uint8Array([2,1])},false],
 ["removed still live",{removedStatus:200},false],
 ["removed 410 accepted",{removedStatus:410},true],
 ["sitemap redirect rejected",{redirectFrom:url("sitemap.xml"),redirected:true,targetUrl:url("sitemap.xml")},false],
 ["page same-origin different path rejected",{redirectFrom:url(""),targetUrl:url("alternate/")},false],
 ["page cross-origin rejected",{redirectFrom:url(""),targetUrl:"https://evil.example/"},false],
 ["matching body foreign redirect rejected",{redirectFrom:url(""),redirected:true,targetUrl:"https://evil.example/"},false],
 ["asset redirect rejected",{redirectFrom:url("assets/a.png"),redirected:true,targetUrl:url("assets/a.png")},false],
 ["removed redirect rejected",{redirectFrom:url("gone/"),targetUrl:url("elsewhere/")},false]
]) {
 assert.equal(await verify(opt),wanted,name); cases++; console.log("PASS " + name);
}
for (const [name, invalid] of [
 ["empty baseline rejected","<urlset></urlset>"],
 ["wrong host baseline rejected","<urlset><url><loc>https://example.org/</loc></url></urlset>"],
 ["duplicate baseline rejected",map([""],[""])],
 ["malformed baseline rejected","<urlset><url><loc>https://ssunnah.com/</loc></url><broken></urlset>"],
 ["noncanonical baseline query rejected","<urlset><url><loc>https://ssunnah.com/?a=1</loc></url></urlset>"],
 ["missing canonical slash rejected","<urlset><url><loc>https://ssunnah.com/x</loc></url></urlset>"],
 ["partial malformed baseline rejected","<urlset><url><loc>https://ssunnah.com/</loc></url><url><loc>https://ssunnah.com/x/</loc></urlset>"]
]) check(name,()=>assert.throws(()=>buildPlan(["index.html"],present,previous,newMap,invalid)));
check("garbage previous plus unrelated image cannot select everything",()=>assert.throws(()=>buildPlan(["assets/unrelated.png"],present,previous,newMap,"<garbage/>"),/Invalid public sitemap/));
check("invalid current sitemap rejected",()=>assert.throws(()=>buildPlan(["index.html"],present,previous,"<urlset></urlset>",newMap)));
const result = (status,after=null) => ({status,headers:{get:()=>after}});
async function testPost(name, responses, expected, expectedCalls, expectedDelays) {
 let calls=0, waits=[];
 const send=async()=>{const r=responses[calls++];if(r instanceof Error)throw r;return r;};
 const attempt=()=>postIndexNow(send,ms=>{waits.push(ms); return Promise.resolve();},()=>Date.parse("2026-12-30T12:00:00Z"));
 if (typeof expected==="number") assert.equal(await attempt(),expected);
 else await assert.rejects(attempt,expected);
 assert.equal(calls,expectedCalls);assert.deepEqual(waits,expectedDelays);cases++;console.log("PASS "+name);
}
await testPost("200 accepted once",[result(200)],200,1,[]);
await testPost("202 accepted once",[result(202)],202,1,[]);
await testPost("transport unknown no retry",[new Error("timeout"),result(200)],/outcome unknown/,1,[]);
await testPost("5xx unknown no retry",[result(503),result(200)],/outcome unknown/,1,[]);
await testPost("other success status unknown no retry",[result(204),result(200)],/outcome unknown/,1,[]);
await testPost("explicit 429 with bounded Retry-After",[result(429,"2"),result(200)],200,2,[2000]);
await testPost("Retry-After date",[result(429,"Wed, 30 Dec 2026 12:00:04 GMT"),result(202)],202,2,[4000]);
await testPost("unbounded 429 hold",[result(429,"600"),result(200)],/rate limited/,1,[]);
await testPost("missing 429 Retry-After hold",[result(429),result(200)],/rate limited/,1,[]);
await testPost("429 attempt limit",[result(429,"1"),result(429,"2"),result(429,"3"),result(200)],/rate limited/,3,[1000,2000]);
await testPost("definite 4xx refusal no retry",[result(422),result(200)],/refused HTTP 422/,1,[]);
console.log(cases + " targeted IndexNow fixture cases passed");
