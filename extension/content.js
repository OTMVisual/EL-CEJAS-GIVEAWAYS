/* global chrome */
/* Adds a "Collect comments" button on Instagram post and reel pages. Runs the El Cejas collector (collector.js). */
(() => {
  "use strict";
  const POST = /^\/(?:[^/]+\/)?(p|reel|reels|tv)\/[A-Za-z0-9_-]+/;
  const es = (navigator.language || "").toLowerCase().startsWith("es");
  let btn = null;
  function run() { if (typeof window.EC_COLLECTOR === "function") window.EC_COLLECTOR(); }
  function ensure() {
    const onPost = POST.test(location.pathname);
    if (onPost && !btn) {
      btn = document.createElement("button");
      btn.type = "button";
      btn.id = "ec-collect-btn";
      btn.textContent = es ? "Recolectar comentarios" : "Collect comments";
      btn.style.cssText = "position:fixed;z-index:2147483646;left:16px;bottom:16px;padding:12px 18px;border:0;border-radius:999px;background:#d42a3a;color:#fff;font:700 14px -apple-system,system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.35);cursor:pointer";
      btn.addEventListener("click", run);
      document.documentElement.appendChild(btn);
    }
    if (btn) btn.style.display = onPost ? "block" : "none";
  }
  ensure();
  setInterval(ensure, 1000);
  chrome.runtime.onMessage.addListener((msg) => { if (msg && msg.type === "ec-collect") run(); });
})();
