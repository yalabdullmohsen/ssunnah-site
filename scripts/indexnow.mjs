// يبلّغ محركات IndexNow (Bing وYandex وNaver وSeznam وYep) بصفحات الخريطة التي تغيّرت.
// الاستعمال: node scripts/indexnow.mjs --all، أو node scripts/indexnow.mjs <commit السابق>. أضف --dry للعرض بلا إرسال.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const HOST = "ssunnah.com", KEY = "586e419029436f09cbc4b93bdf3916e8";
const root = fileURLToPath(new URL("..", import.meta.url));
const read = (f) => readFileSync(root + f, "utf8");

export const pageUrl = (file) => `https://${HOST}/${file.replace(/index\.html$/, "")}`;
export const select = (sitemap, changed) => {
  const all = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  if (!changed) return all;
  const urls = new Set(changed.filter((f) => f.endsWith("index.html")).map(pageUrl));
  return all.filter((u) => urls.has(u));
};

/** ما يهم محرك البحث: العنوان والوصف ومتن الصفحة. تغيّر الترويسة والذيل ورقم الأنماط وحدها لا يُبلَّغ. */
export const essence = (html) => [/<title>.*?<\/title>/, /<meta name="description"[^>]*>/, /<main[\s\S]*<\/main>/].map((re) => html.match(re)?.[0] ?? "").join("\n");

/** ينتظر حتى تصير الخريطة الحية هي خريطة هذا الالتزام، فلا يُرسل رابط قبل نشره. */
async function published(sitemap) {
  for (let i = 0; i < 30; i++) {
    const live = await fetch(`https://${HOST}/sitemap.xml?t=${Date.now()}`).then((r) => r.text()).catch(() => "");
    if (live === sitemap) return;
    await new Promise((r) => setTimeout(r, 10000));
  }
  throw new Error("لم تُنشر الخريطة الجديدة خلال خمس دقائق");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), base = args.find((a) => !a.startsWith("--"));
  if (!base && !args.includes("--all")) throw new Error("حدّد --all أو الالتزام السابق");
  const sitemap = read("sitemap.xml");
  const git = (...a) => execFileSync("git", ["-C", root, ...a], { encoding: "utf8", maxBuffer: 1 << 26, stdio: ["ignore", "pipe", "ignore"] });
  const before = (f) => { try { return git("show", `${base}:${f}`); } catch { return ""; } };
  const changed = args.includes("--all") ? null : git("diff", "--name-only", "--diff-filter=d", base, "HEAD").trim().split("\n")
    .filter((f) => f.endsWith("index.html") && essence(before(f)) !== essence(read(f)));
  const urlList = select(sitemap, changed);
  console.log(`صفحات للإبلاغ: ${urlList.length}`);
  if (urlList.length && !args.includes("--dry")) {
    await published(sitemap);
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST", headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList }),
    });
    console.log(`IndexNow: ${res.status}`);
    if (!res.ok) throw new Error(await res.text());
  }
}
