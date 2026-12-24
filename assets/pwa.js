// تسجيل عامل الخدمة للتصفح بلا إنترنت.
if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
