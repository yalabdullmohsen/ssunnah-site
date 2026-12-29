#!/usr/bin/env node
// صفحة «الأربعون النووية» من scripts/arbaeen.json: المتن بتشكيل بيانات التطبيق ومطابق للمطبوع المحقق، والتخريج من حواشيه.
// الاستعمال: node scripts/build-arbaeen.mjs [--check]
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "./shell.mjs";

const H1 = "الأربعون النووية كاملة بالتشكيل", TITLE = "الأربعون النووية كاملة مكتوبة بالتشكيل | سُنّة";
const DESC = "متن الأربعين النووية كاملًا: 42 حديثًا بالتشكيل، مع راوي كل حديث وتخريجه ورقمه في كتابه، وفهرس تنتقل منه إلى أي حديث.";
export const ITEMS = JSON.parse(readFileSync(new URL("arbaeen.json", import.meta.url), "utf8"));

const item = ({ n, title, says, matn, src, nawawi, note }) => `<section class="qa" id="h${n}"><h2>الحديث ${n}: ${title}</h2><p>${says}</p><p class="dhikr">${matn}</p><p class="src">${src}${nawawi ? `<br>${nawawi}` : ""}${note ? `<br>${note}` : ""}</p></section>`;
const body = `<details><summary>فهرس الأحاديث الـ42</summary><ol class="links grid">${ITEMS.map(({ n, title }) => `<li><a href="#h${n}">${n}. ${title}</a></li>`).join("")}</ol></details>
${ITEMS.map(item).join("\n")}
<section><h2>لماذا 42 حديثًا واسمها الأربعون؟</h2><p>عدد أحاديث الكتاب 42 حديثًا، واشتهر باسم الأربعين. جمعها الإمام يحيى بن شرف النووي (ت 676هـ)، وقال في مقدمتها إن كل حديث منها قاعدة عظيمة من قواعد الدين، وإن معظمها في صحيحي البخاري ومسلم.</p></section>
<section><h2>اقرأ أيضًا</h2><ul class="links"><li><a href="/hadith/">الحديث في تطبيق سُنّة<small>الكتب الستة والأربعون النووية</small></a></li><li><a href="/adhkar/sabah-masa/">أذكار الصباح والمساء<small>من الصحيحين بالتشكيل</small></a></li><li><a href="/quiz/">أسئلة دينية وأجوبتها<small>مع مرجع كل جواب</small></a></li><li><a href="/students/">أدوات طالب العلم<small>مجانية وبلا حساب</small></a></li></ul></section>
<p class="src">المتن مطابق لطبعة دار المنهاج، الأولى 1430هـ، بعناية قصي محمد نورس الحلاق وأنور بن أبي بكر الشيخي، والتخريج من حواشيها. وكلام ابن رجب من جامع العلوم والحكم، تحقيق الأرنؤوط. <a href="/sources/">مصادر المحتوى</a> · <a href="/corrections/">أبلغ عن خطأ</a></p>
<aside class="cta"><p>الأربعون النووية في تطبيق سُنّة للآيفون والآيباد، مجانًا.</p><a class="btn" href="https://apps.apple.com/app/id6791255718">نزّل من App Store</a></aside>`;

if (process.argv[1] === fileURLToPath(import.meta.url)) build({
  path: "arbaeen-nawawi/", h1: H1, title: TITLE, desc: DESC, lead: "42 حديثًا جمعها الإمام النووي، بالتشكيل، مع راوي كل حديث وتخريجه.",
  parent: ["/hadith/", "الحديث"], name: "الأربعون النووية", image: "og-hadith.jpg", arg: "hadith", body,
}, "scripts/build-arbaeen.mjs");
