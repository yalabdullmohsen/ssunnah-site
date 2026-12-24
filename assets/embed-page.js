/* صفحة /embed/: يبني رمز النسخ والمعاينة من خيارات معروفة فقط. */
(function () {
  "use strict";
  document.querySelectorAll("[data-tool]").forEach(function (box) {
    var form = box.querySelector("form"), frame = box.querySelector("iframe"), code = box.querySelector("textarea"),
      button = box.querySelector("button"), status = box.querySelector("[role=status]");
    function update() {
      var theme = form.elements.theme.value, width = form.elements.width.value;
      var path = "/embed/" + box.dataset.tool + "/" + (theme === "auto" ? "" : "?theme=" + theme);
      frame.src = path;
      frame.width = width;
      code.value = '<iframe src="https://ssunnah.com' + path + '" width="' + width + '" height="' + box.dataset.height +
        '" style="border:0;max-width:100%" loading="lazy" referrerpolicy="no-referrer" title="' + box.dataset.name + '"></iframe>';
      status.textContent = "";
    }
    form.hidden = false;
    button.hidden = false;
    form.addEventListener("change", update);
    button.addEventListener("click", function () {
      var manual = function () { code.focus(); code.select(); status.textContent = "حُدد الرمز؛ انسخه من القائمة أو بلوحة المفاتيح."; };
      if (!navigator.clipboard) { manual(); return; }
      navigator.clipboard.writeText(code.value).then(function () { status.textContent = "نُسخ الرمز."; }, manual);
    });
    // المتصفح قد يستعيد اختيارًا سابقًا عند الرجوع إلى الصفحة.
    if (form.elements.theme.value !== "auto" || form.elements.width.value !== "100%") update();
  });
})();
