/* تحدي 3 أسئلة «أكمل الآية». النتيجة في هذا المتصفح فقط، ولا يُرسل شيء. المنطق نقي ليُختبر في Node. */
(function (root) {
  "use strict";
  // الحالة: مصفوفة خيارات المستخدم بترتيب الأسئلة. الإجابة الأولى تثبت، فالنقر المتكرر لا يغيّرها ولا يضاعفها.
  function answer(state, i, pick, total) { return i === state.length && i < total ? state.concat([pick]) : state; }
  function score(state, correct) { return state.filter(function (p, i) { return p === correct[i]; }).length; }
  function restore(raw, sizes) {
    try { var s = JSON.parse(raw); } catch (e) { return []; }
    return Array.isArray(s) && s.length <= sizes.length && s.every(function (p, i) { return Number.isInteger(p) && p >= 0 && p < sizes[i]; }) ? s : [];
  }
  root.QuizChallenge = { answer: answer, score: score, restore: restore };
  if (!root.document) return;

  var box = document.getElementById("challenge"); if (!box) return;
  var qs = [].slice.call(box.querySelectorAll("[data-q]")), end = box.querySelector("[data-end]"), KEY = "quiz-challenge:" + box.dataset.set;
  var opts = qs.map(function (q) { return [].slice.call(q.querySelectorAll("button[data-o]")); });
  var correct = qs.map(function (q) { return Number(q.dataset.q); });
  function store(v) { try { v ? sessionStorage.setItem(KEY, JSON.stringify(v)) : sessionStorage.removeItem(KEY); } catch (e) { /* التصفح الخاص: تعمل بلا حفظ */ } }
  var saved = null; try { saved = sessionStorage.getItem(KEY); } catch (e) { /* كما سبق */ }
  var state = restore(saved || "[]", opts.map(function (o) { return o.length; })), at = Math.min(state.length, qs.length);

  function draw(focus) {
    qs.forEach(function (q, i) {
      q.hidden = i !== at;
      var done = i < state.length, fb = q.querySelector("[data-fb]");
      opts[i].forEach(function (b, n) {
        b.disabled = done; b.className = "opt" + (done && n === correct[i] ? " ok" : done && n === state[i] ? " no" : "");
      });
      fb.hidden = !done;
      if (done) fb.querySelector("[data-v]").textContent = state[i] === correct[i] ? "إجابة صحيحة" : "الجواب الصحيح: " + opts[i][correct[i]].textContent;
    });
    end.hidden = at < qs.length;
    if (!end.hidden) end.querySelector("[data-s]").textContent = "أجبت عن " + score(state, correct) + " من " + qs.length + " إجابة صحيحة";
    if (focus) (at < qs.length ? qs[at].querySelector("h3") : end.querySelector("h3")).focus();
  }
  qs.forEach(function (q, i) {
    opts[i].forEach(function (b, n) { b.addEventListener("click", function () { state = answer(state, i, n, qs.length); store(state); draw(); q.querySelector("[data-next]").focus(); }); });
    q.querySelector("[data-next]").addEventListener("click", function () { at = i + 1; draw(true); });
  });
  box.querySelector("[data-again]").addEventListener("click", function () { state = []; at = 0; store(null); draw(true); });
  box.hidden = false; draw();
})(typeof window === "undefined" ? globalThis : window);
