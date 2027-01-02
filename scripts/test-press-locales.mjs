import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const base = 'https://ssunnah.com';
const map = read('sitemap.xml');
const releases = read('releases/index.html');
const latest = releases.match(/<section id="v(\d+)-(\d+)-(\d+)"><h2>الإصدار (\d+\.\d+\.\d+)/);
assert.ok(latest, 'release history must begin with the current version');
const version = latest[4];
assert.equal(latest.slice(1,4).join('.'), version);
const anchor = `v${version.replaceAll('.', '-')}`;
const upcoming = JSON.parse(read('scripts/upcoming-release.json'));
if (upcoming.released) {
  // A published upcoming release must be promoted on every current-version surface.
  assert.equal(version, upcoming.version, 'released version must be first in the formal release history');
}
const labels = ['02','03','05','07','09','10'];
const links = [['ar', '/press/'], ['en','/press/en/'], ['x-default','/press/']];
for (const [path, lang, dir, counterpart] of [['press/index.html','ar','rtl','/press/en/'], ['press/en/index.html','en','ltr','/press/']]) {
  const html = read(path), url = base + '/' + path.replace('index.html','');
  assert.ok(html.includes(`<html lang="${lang}" dir="${dir}">`));
  assert.ok(html.includes(`<link rel="canonical" href="${url}">`));
  assert.deepEqual([...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map(x=>[x[1],x[2]]), links.map(([l,p])=>[l,base+p]));
  assert.match(html, new RegExp(`<a href="${counterpart}" lang="${lang==='ar'?'en':'ar'}" hreflang=`));
  const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1])['@graph'];
  const page = graph.find(x=>x['@type']==='WebPage'), app = graph.find(x=>x['@type']==='MobileApplication');
  assert.equal(page.inLanguage,lang); assert.equal(page.url,url);
  assert.equal(app.inLanguage,'ar'); assert.equal(app['@id'],base+'/#app'); assert.equal(app.softwareVersion,version);
  assert.equal(app.installUrl,'https://apps.apple.com/app/id6791255718');
  const entry = map.match(new RegExp(`<url><loc>${url}</loc>.*?</url>`))[0];
  for (const device of ['iphone','ipad']) for (const n of labels) {
    const f=`assets/press/${device}-${n}.jpg`; assert.ok(existsSync(new URL('../'+f, import.meta.url)));
    assert.ok(html.includes(`href="/${f}"`)); assert.ok(entry.includes(`<image:loc>${base}/${f}</image:loc>`)); assert.ok(app.screenshot.includes(base+'/'+f));
  }
  assert.ok(read('llms-full.txt').includes(`](${url})`));
  if (lang==='en') {
    assert.ok(html.includes('The app interface and content are in Arabic.'));
    assert.ok(html.includes(`Public App Store version: ${version}`));
    assert.ok(html.includes('Illustrative screenshots from earlier versions'));
  } else {
    assert.ok(html.includes(`الإصدار المتاح في App Store: ${version}`));
    assert.ok(html.includes('لقطات توضيحية من إصدارات سابقة'));
  }
}
assert.ok(read('index.html').includes('<a href="/press/en/">English press kit</a>'));
assert.ok(read('llms.txt').includes('](https://ssunnah.com/press/en/)'));
const home = read('index.html'), download = read('download/index.html');
const appEntities = html => [...html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)].flatMap(x => { const obj=JSON.parse(x[1]); return obj['@graph'] || [obj]; }).filter(x=> x['@id']===base+'/#app');
for (const html of [home,download]) assert.equal(appEntities(html)[0].softwareVersion,version);
assert.ok(home.includes(`الإصدار ${version}،`));
assert.ok(home.includes(`/releases/#${anchor}`));
assert.ok(home.includes('اللقطات التالية توضيحية من الإصدار 1.3.1'));
assert.ok(download.includes(`الجديد في ${version}`));
assert.ok(download.includes(`/releases/#${anchor}`));
const historyIds = [...releases.matchAll(/<section id="v(\d+)-(\d+)-(\d+)">/g)].map(m=>m.slice(1,4).map(Number));
assert.ok(historyIds.length>=3);
for (let i=1; i<historyIds.length; i++) {
  const previous=historyIds[i-1], next=historyIds[i];
  const differingPart=previous.findIndex((n,j)=>n!==next[j]);
  assert.ok(differingPart>=0 && previous[differingPart]>next[differingPart], 'release history must be strictly newest first');
}
for (const p of ['press/index.html','press/en/index.html']) assert.ok(read(p).includes(`/releases/#${anchor}`));
for (const p of ['llms.txt','llms-full.txt']) assert.ok(read(p).includes(`حمّل سُنّة ${version}`));
assert.ok(read('llms.txt').includes(`الإصدار المتاح في App Store: ${version}`));

console.log('Press locale checks passed: reciprocal hreflang, canonical, language truth, 12 iPhone/iPad assets, sitemap and AI catalog.');
