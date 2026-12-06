/* El Cejas comment collector — runs on an instagram.com post in your own logged-in browser.
   It presses "Load more comments" (⊕) and "View replies" for you, collects every username + comment,
   and lets you download a CSV. Installed as a bookmarklet from export.html. MIT licensed.
   Built without innerHTML so it also works on pages that enforce Trusted Types. */
window.EC_COLLECTOR = function () {
  "use strict";
  if (window.__ecCollector) { window.__ecCollector.show(); return; }
  var LOAD_MORE = /load more comments|more comments|cargar m[aá]s comentarios|m[aá]s comentarios|carregar mais coment/i;
  var VIEW_REPLIES = /^(view|ver)\b.*(repl|respuesta|resposta)/i;
  var HIDE = /hide|ocultar/i;
  var SKIP_TEXT = /^(reply|responder|see translation|ver traducci[oó]n|\d+[\s,.]*(likes?|me gusta)|like|me gusta|edited|editado|\d+\s*[smhdw]|\d+\s*(sem|min|h|d))$/i;
  var RESERVED = { explore: 1, reels: 1, reel: 1, stories: 1, p: 1, tv: 1, direct: 1, accounts: 1, about: 1, legal: 1, web: 1, challenge: 1, privacy: 1, terms: 1 };
  var rows = new Map();
  var st = { run: true, idle: 0, clicks: 0, start: Date.now(), last: 0, done: false };
  var post = location.href.split("?")[0].split("#")[0];
  var MAX_MS = 45 * 60 * 1000;

  function el(tag, css, text) { var e = document.createElement(tag); if (css) e.style.cssText = css; if (text != null) e.textContent = text; return e; }
  function txt(e) { return ((e && (e.innerText || e.textContent)) || "").trim(); }
  var btnCss = "all:unset;cursor:pointer;padding:8px 12px;border-radius:10px;background:#2a2a2a;color:#fff;font:600 13px -apple-system,system-ui,sans-serif";
  var box = el("div", "position:fixed;z-index:2147483647;right:16px;bottom:16px;width:310px;max-width:calc(100vw - 32px);background:#0d0d0d;color:#fff;font:14px/1.4 -apple-system,system-ui,sans-serif;border:2px solid #d42a3a;border-radius:18px;padding:16px;box-shadow:0 24px 60px rgba(0,0,0,.6)");
  var title = el("div", "font-weight:700;color:#ff6b78;margin-bottom:6px", "El Cejas · Comment collector");
  var status = el("div", "font-size:13px;color:#bbb;min-height:36px", "Starting…");
  var big = el("div", "font:700 40px/1.1 -apple-system,system-ui,sans-serif;margin-top:6px", "0");
  var sub = el("div", "font-size:12px;color:#999", "comments · 0 people");
  var bar = el("div", "display:flex;gap:6px;flex-wrap:wrap;margin-top:12px");
  var bStop = el("button", btnCss + ";background:#d42a3a", "Stop");
  var bCsv = el("button", btnCss, "Download CSV");
  var bCopy = el("button", btnCss, "Copy");
  var bClose = el("button", btnCss + ";background:transparent;color:#aaa", "Close");
  bar.append(bStop, bCsv, bCopy, bClose);
  box.append(title, status, big, sub, bar);
  document.body.appendChild(box);

  function users() { var s = new Set(); rows.forEach(function (r) { s.add(r.username); }); return s.size; }
  function paint(msg) {
    if (msg) status.textContent = msg;
    big.textContent = rows.size.toLocaleString();
    sub.textContent = "comments · " + users().toLocaleString() + " people";
  }

  /* Find comment blocks: the author link shows the bare username (mentions show "@name"),
     and the comment block is the largest ancestor that still holds exactly one <time>. */
  function harvest() {
    var before = rows.size;
    document.querySelectorAll('a[href^="/"]').forEach(function (a) {
      if (box.contains(a)) return;
      var m = (a.getAttribute("href") || "").match(/^\/([A-Za-z0-9._]{1,30})\/?$/);
      if (!m) return;
      var u = m[1].toLowerCase();
      if (RESERVED[u] || txt(a).toLowerCase() !== u) return;
      var node = a, block = null;
      for (var i = 0; i < 12 && node && node !== document.body; i++) {
        var n = node.querySelectorAll("time").length;
        if (n === 1) block = node; else if (n > 1) break;
        node = node.parentElement;
      }
      if (!block) return;
      var time = block.querySelector("time");
      var best = "";
      var consider = function (root, outer) {
        root.querySelectorAll('span[dir="auto"], div[dir="auto"], h1, span').forEach(function (s) {
          if (s.closest("button") || s === a || a.contains(s) || s.contains(time) || box.contains(s)) return;
          if (outer) {
            if (block.contains(s)) return;
            for (var p = s; p && p !== root; p = p.parentElement) {
              var tt = p.querySelector("time");
              if (tt && tt !== time) return;
            }
          }
          var t = txt(s);
          if (!t || t.toLowerCase() === u || SKIP_TEXT.test(t) || t === txt(time) || VIEW_REPLIES.test(t)) return;
          if (t.length > best.length) best = t;
        });
      };
      consider(block, false);
      if (!best && block.parentElement) consider(block.parentElement, true);
      var date = (time && time.getAttribute("datetime")) || "";
      var key = u + "|" + date + "|" + best.slice(0, 80);
      if (!rows.has(key)) rows.set(key, { username: u, comment: best, date: date });
    });
    return rows.size - before;
  }

  function visible(e) { var r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }
  function clickMore() {
    var n = 0;
    document.querySelectorAll("svg[aria-label], [aria-label]").forEach(function (s) {
      var lbl = s.getAttribute("aria-label") || "";
      if (!LOAD_MORE.test(lbl) || box.contains(s)) return;
      var b = s.closest('button,[role="button"]') || s.parentElement;
      if (b && visible(b)) { b.click(); n++; }
    });
    document.querySelectorAll('span,button,[role="button"]').forEach(function (s) {
      if (s.dataset.ecDone || box.contains(s) || s.children.length > 2) return;
      var t = txt(s);
      if (t.length > 60 || !VIEW_REPLIES.test(t) || HIDE.test(t) || !visible(s)) return;
      s.dataset.ecDone = "1";
      (s.closest('button,[role="button"]') || s).click(); n++;
    });
    return n;
  }
  function scrollList() {
    var t = document.querySelector("time");
    var e = t;
    while (e && e !== document.body) {
      var cs = getComputedStyle(e);
      if (/(auto|scroll)/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + 20) { e.scrollTop = e.scrollHeight; return; }
      e = e.parentElement;
    }
    window.scrollTo(0, document.body.scrollHeight);
  }

  function finish(msg) {
    st.run = false; st.done = true;
    harvest(); paint(msg);
    bStop.textContent = "Restart";
  }
  function loop() {
    if (!st.run) return;
    var added = harvest();
    var clicked = clickMore();
    scrollList();
    st.clicks += clicked;
    if (added || clicked) st.idle = 0; else st.idle++;
    paint(clicked ? "Loading more comments… (" + st.clicks + " clicks)" : "Checking for more comments…");
    if (st.idle >= 7) return finish("Done. All comments collected. Download the CSV.");
    if (Date.now() - st.start > MAX_MS) return finish("Stopped after 45 minutes. Download what was collected.");
    var pause = 1200 + Math.random() * 1300 + (st.clicks && st.clicks % 60 === 0 ? 8000 : 0);
    setTimeout(loop, pause);
  }

  function csv() {
    var esc = function (v) { var s = String(v == null ? "" : v); if (/^[=+\-@]/.test(s)) s = "'" + s; return /[",\n\r]/.test(s) || s !== String(v == null ? "" : v) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    var out = [["username", "comment", "date", "profile_url", "post_url"]];
    rows.forEach(function (r) { out.push([r.username, r.comment, r.date, "https://www.instagram.com/" + r.username + "/", post]); });
    return out.map(function (r) { return r.map(esc).join(","); }).join("\r\n");
  }
  function download() {
    harvest();
    var blob = new Blob(["﻿" + csv()], { type: "text/csv;charset=utf-8" });
    var a = el("a"); a.href = URL.createObjectURL(blob);
    var code = (post.match(/\/(p|reel|tv)\/([A-Za-z0-9_-]+)/) || [])[2] || "post";
    a.download = "instagram-comments-" + code + ".csv";
    document.body.appendChild(a); a.click(); a.remove();
    paint("CSV downloaded (" + rows.size + " comments).");
  }
  function copy() {
    harvest();
    var data = csv();
    var ok = function () { paint("Copied. Paste it into the exporter or giveaway tool (Paste / CSV)."); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(data).then(ok, fallback); else fallback();
    function fallback() { var ta = el("textarea"); ta.value = data; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); ok(); } catch { paint("Couldn't copy. Use Download CSV."); } ta.remove(); }
  }

  bStop.onclick = function () {
    if (st.run) { finish("Stopped. Download the CSV, or press Restart to continue."); }
    else { st.run = true; st.done = false; st.idle = 0; st.start = Date.now(); bStop.textContent = "Stop"; loop(); }
  };
  bCsv.onclick = download;
  bCopy.onclick = copy;
  bClose.onclick = function () { st.run = false; box.remove(); window.__ecCollector = null; };
  window.__ecCollector = { show: function () { if (!box.isConnected) document.body.appendChild(box); }, rows: rows, state: st, csv: csv, harvest: harvest };

  if (!/instagram\.com$/i.test(location.hostname) && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
    st.run = false; paint("Open an Instagram post first, then click the bookmark again."); return;
  }
  paint("Collecting… keep this tab open.");
  loop();
};
