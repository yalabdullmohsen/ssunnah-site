import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const base = 'https://ssunnah.com';
const map = read('sitemap.xml');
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
  assert.equal(app.inLanguage,'ar'); assert.equal(app['@id'],base+'/#app'); assert.equal(app.softwareVersion,'1.3.2');
  assert.equal(app.installUrl,'https://apps.apple.com/app/id6791255718');
  const entry = map.match(new RegExp(`<url><loc>${url}</loc>.*?</url>`))[0];
  for (const device of ['iphone','ipad']) for (const n of labels) {
    const f=`assets/press/${device}-${n}.jpg`; assert.ok(existsSync(new URL('../'+f, import.meta.url)));
    assert.ok(html.includes(`href="/${f}"`)); assert.ok(entry.includes(`<image:loc>${base}/${f}</image:loc>`)); assert.ok(app.screenshot.includes(base+'/'+f));
  }
  assert.ok(read('llms-full.txt').includes(`](${url})`));
  if (lang==='en') {
    assert.ok(html.includes('The app interface and content are in Arabic.'));
    assert.ok(html.includes('Public App Store version: 1.3.2'));
    assert.ok(html.includes('Illustrative screenshots from earlier versions'));
  } else {
    assert.ok(html.includes('الإصدار المتاح في App Store: 1.3.2'));
    assert.ok(html.includes('لقطات توضيحية من إصدارات سابقة'));
  }
}
assert.ok(read('index.html').includes('<a href="/press/en/">English press kit</a>'));
assert.ok(read('llms.txt').includes('](https://ssunnah.com/press/en/)'));
const home = read('index.html'), download = read('download/index.html'), releases = read('releases/index.html');
const appEntities = html => [...html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)].flatMap(x => { const obj=JSON.parse(x[1]); return obj['@graph'] || [obj]; }).filter(x=> x['@id']===base+'/#app');
for (const html of [home,download]) assert.equal(appEntities(html)[0].softwareVersion,'1.3.2');
assert.ok(home.includes('من تحسينات الإصدار السابق 1.3.1'));
assert.ok(download.includes('الجديد في 1.3.2'));
assert.ok(releases.indexOf('id="v1-3-2"') >=0 && releases.indexOf('id="v1-3-2"') < releases.indexOf('id="v1-3-1"'));
assert.ok(read('llms.txt').includes('الإصدار المتاح في App Store: 1.3.2'));

console.log('Press locale checks passed: reciprocal hreflang, canonical, language truth, 12 iPhone/iPad assets, sitemap and AI catalog.');
