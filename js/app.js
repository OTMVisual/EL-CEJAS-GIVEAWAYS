/* El Cejas Giveaways — Instagram comment giveaway picker.
   No build step, no dependencies. Runs from GitHub Pages or straight from the file. */
(() => {
  "use strict";

  /* ---------------- helpers ---------------- */
  const C = window.APP_CONFIG || {};
  const BRAND = C.brand || {};
  const GV = C.graphVersion || "v21.0";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ico = (n, cls = "") => `<svg class="i ${cls}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const fmt = (n) => Number(n || 0).toLocaleString(lang === "es" ? "es-MX" : "en-US");
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
    del(k) { try { localStorage.removeItem(k); } catch { /* storage unavailable */ } }
  };
  const USER_RE = /^[a-z0-9._]{1,30}$/;
  const cleanUser = (u) => String(u || "").trim().replace(/^@/, "").toLowerCase();

  /* ---------------- i18n ---------------- */
  let lang = store.get("ec_lang", null);
  if (!lang) {
    const d = C.defaultLanguage || "auto";
    lang = d === "auto" ? ((navigator.language || "en").toLowerCase().startsWith("es") ? "es" : "en") : d;
  }
  const t = (k, vars) => {
    let s = (window.I18N[lang] && window.I18N[lang][k]) ?? (window.I18N.en[k] ?? k);
    if (vars) for (const [a, b] of Object.entries(vars)) s = s.split("{" + a + "}").join(b);
    return s;
  };
  function applyLang() {
    document.documentElement.lang = lang;
    $$("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
    $$("[data-i18n-ph]").forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
    $$("[data-i18n-title]").forEach((el) => { el.title = t(el.dataset.i18nTitle); });
    $("#langLbl").textContent = lang === "es" ? "EN" : "ES";
    document.title = `${BRAND.name || "El Cejas"} · ${t("appName")}`;
  }

  /* ---------------- SHA-256 (sync, no crypto.subtle needed) ---------------- */
  const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  function sha256(str) {
    const bytes = new TextEncoder().encode(str);
    const len = bytes.length;
    const nb = ((len + 9 + 63) >> 6) << 6;
    const m = new Uint8Array(nb);
    m.set(bytes); m[len] = 0x80;
    const dv = new DataView(m.buffer);
    dv.setUint32(nb - 4, (len * 8) >>> 0);
    dv.setUint32(nb - 8, Math.floor((len * 8) / 4294967296));
    const H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    const w = new Uint32Array(64);
    const ror = (x, n) => (x >>> n) | (x << (32 - n));
    for (let o = 0; o < nb; o += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4);
      for (let i = 16; i < 64; i++) {
        const x = w[i - 15], y = w[i - 2];
        const s0 = ror(x, 7) ^ ror(x, 18) ^ (x >>> 3);
        const s1 = ror(y, 17) ^ ror(y, 19) ^ (y >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (let i = 0; i < 64; i++) {
        const S1 = ror(e, 6) ^ ror(e, 11) ^ ror(e, 25);
        const ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + K[i] + w[i]) | 0;
        const S0 = ror(a, 2) ^ ror(a, 13) ^ ror(a, 22);
        const mj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + mj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    return H.map((x) => (x >>> 0).toString(16).padStart(8, "0")).join("");
  }

  /* Deterministic RNG: SHA-256(seed:fingerprint:counter) in counter mode, unbiased ints by rejection. */
  function makeRng(seed, fp) {
    let counter = 0, buf = [];
    const next = () => {
      if (!buf.length) {
        const hx = sha256(`${seed}:${fp}:${counter++}`);
        for (let i = 0; i < 64; i += 8) buf.push(parseInt(hx.slice(i, i + 8), 16));
      }
      return buf.shift();
    };
    return {
      int(n) {
        const lim = 4294967296 - (4294967296 % n);
        for (;;) { const u = next(); if (u < lim) return u % n; }
      }
    };
  }
  const randomHex = (bytes) => [...crypto.getRandomValues(new Uint8Array(bytes))].map((b) => b.toString(16).padStart(2, "0")).join("");

  /* ---------------- state ---------------- */
  const S = {
    step: 1, src: "api",
    token: "", api: null, base: "", accounts: [], account: null,
    media: [], mediaNext: null, post: null,
    comments: [], source: null,
    rules: { mode: "person", cap: 10, minMentions: 1, unique: true, keywords: "", exclude: "", host: true, deadline: "", replies: false },
    calc: null, list: "ok", result: null
  };

  /* ---------------- UI utilities ---------------- */
  function toast(msg, kind = "") {
    const el = document.createElement("div");
    el.className = "toast " + kind;
    el.innerHTML = ico(kind === "err" ? "info" : kind === "ok" ? "check" : "spark") + `<span>${esc(msg)}</span>`;
    $("#toasts").appendChild(el);
    setTimeout(() => el.remove(), 4200);
  }
  function busy(btn, on) { btn.classList.toggle("busy", on); btn.disabled = on; }
  function note(kind, html) { return `<div class="note ${kind}">${ico(kind === "ok" ? "check" : "info")}<div>${html}</div></div>`; }
  function ask(msg, yes) {
    return new Promise((res) => {
      const d = document.createElement("dialog");
      d.innerHTML = `<div class="dlg-b" style="padding:22px"><p style="font-size:16px;margin-bottom:18px">${esc(msg)}</p><div class="row" style="justify-content:flex-end"><button class="btn" data-a="0" type="button">${esc(t("cancel"))}</button><button class="btn primary" data-a="1" type="button">${esc(yes)}</button></div></div>`;
      document.body.appendChild(d);
      d.addEventListener("click", (e) => { const b = e.target.closest("[data-a]"); if (b) { d.close(); res(b.dataset.a === "1"); } });
      d.addEventListener("close", () => { d.remove(); res(false); });
      if (d.showModal) d.showModal(); else res(true);
    });
  }
  function download(name, text, type = "text/csv;charset=utf-8") {
    const blob = new Blob(["﻿" + text], { type });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  const csvCell = (v) => { const s = String(v ?? ""); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const csv = (rows) => rows.map((r) => r.map(csvCell).join(",")).join("\r\n");
  async function copyText(s) {
    try { await navigator.clipboard.writeText(s); toast(t("copied"), "ok"); }
    catch {
      const ta = document.createElement("textarea"); ta.value = s; document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand("copy"); } catch { ok = false; }
      ta.remove(); toast(ok ? t("copied") : t("copyFail"), ok ? "ok" : "err");
    }
  }

  /* ---------------- navigation ---------------- */
  const canGo = (n) => n === 1 || (n === 2 && S.comments.length > 0) || (n === 3 && !!S.calc && S.calc.eligible.length > 0) || (n === 4 && !!S.result);
  function go(n) {
    if (!canGo(n)) return;
    S.step = n;
    $$(".panel").forEach((p) => p.classList.toggle("on", p.id === "p" + n));
    if (n === 2) { recalc(); }
    if (n === 3) renderDrawSetup();
    if (n === 4) renderCert();
    renderNav();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function renderNav() {
    $$("#steps button").forEach((b) => {
      const n = +b.dataset.go;
      b.disabled = !canGo(n);
      b.classList.toggle("on", n === S.step);
      b.classList.toggle("done", n < S.step && canGo(n));
      b.setAttribute("aria-current", n === S.step ? "step" : "false");
    });
    const back = $("#navBack"), next = $("#navNext");
    back.style.visibility = S.step > 1 ? "visible" : "hidden";
    const labels = { 1: "toRules", 2: "toDraw", 3: "start", 4: "newG" };
    $("#navNextT").textContent = t(labels[S.step]);
    next.disabled = S.step === 4 ? false : (S.step === 3 ? !canGo(3) : !canGo(S.step + 1));
    let info = "";
    if (S.comments.length) info = t("navC", { n: fmt(S.comments.length) });
    if (S.calc && S.step >= 2) info = t("navE", { p: fmt(S.calc.eligible.length), t: fmt(S.calc.tickets) });
    if (S.result && S.step === 4) info = t("navR", { w: S.result.winners.filter((w) => w.status !== "dq").length });
    $("#navInfo").textContent = info;
  }

  /* ---------------- Instagram Graph API ---------------- */
  const gurl = (path, params = {}) => `${S.base}/${path}?${new URLSearchParams({ ...params, access_token: S.token })}`;
  async function gget(url) {
    let r;
    try { r = await fetch(url); } catch { throw new Error(t("netErr")); }
    let j = null;
    try { j = await r.json(); } catch { throw new Error("HTTP " + r.status); }
    if (j && j.error) throw new Error(j.error.error_user_msg || j.error.message || "API error");
    if (!r.ok) throw new Error("HTTP " + r.status);
    return j;
  }
  const MEDIA_FIELDS = "id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,comments_count,like_count";

  async function connect() {
    const tok = $("#tok").value.replace(/^\s*(bearer\s+|access_token=)/i, "").replace(/["'\s]/g, "");
    $("#tok").value = tok;
    if (!tok) { toast(t("needToken"), "err"); return; }
    const kind = /^\d{8,20}$/.test(tok) ? "tokAppId" : /^[a-f0-9]{32}$/i.test(tok) ? "tokSecret" : tok.length < 100 ? "tokShort" : "";
    if (kind) { $("#apiMsg").innerHTML = note("err", `<b>${esc(t(kind, { n: tok.length }))}</b><br>${esc(t("tokFix"))}`); return; }
    const btn = $("#btnConnect"); busy(btn, true);
    $("#apiMsg").innerHTML = note("", esc(t("connecting")));
    S.token = tok;
    const order = /^IG/i.test(tok) ? ["ig", "fb"] : ["fb", "ig"];
    let err = null;
    for (const kind of order) {
      try {
        if (kind === "ig") {
          S.base = "https://graph.instagram.com/" + GV;
          const me = await gget(gurl("me", { fields: "user_id,username,profile_picture_url,followers_count" }));
          S.accounts = [{ id: me.user_id || me.id, path: "me", username: me.username, pic: me.profile_picture_url, followers: me.followers_count }];
        } else {
          S.base = "https://graph.facebook.com/" + GV;
          const r = await gget(gurl("me/accounts", { fields: "name,instagram_business_account{id,username,profile_picture_url,followers_count}", limit: 100 }));
          const list = (r.data || []).filter((p) => p.instagram_business_account).map((p) => {
            const ig = p.instagram_business_account;
            return { id: ig.id, path: ig.id, username: ig.username, pic: ig.profile_picture_url, followers: ig.followers_count, page: p.name };
          });
          if (!list.length) throw new Error(t("noIgLinked"));
          S.accounts = list;
        }
        S.api = kind; err = null; break;
      } catch (e) { err = e; S.api = null; }
    }
    busy(btn, false);
    if (!S.api) {
      const m = err ? err.message : "?";
      const extra = /expired|session has been invalidated/i.test(m) ? t("tokExpired") : /parse|malformed|invalid oauth/i.test(m) ? t("tokFix") : /permission|scope/i.test(m) ? t("tokPerms") : "";
      $("#apiMsg").innerHTML = note("err", esc(t("tokErr", { e: m })) + (extra ? `<br>${esc(extra)}` : ""));
      return;
    }
    if ($("#tokRemember").checked) store.set("ec_token", tok); else store.del("ec_token");
    $("#apiMsg").innerHTML = "";
    $("#connectBox").classList.add("hidden");
    $("#acctBox").classList.remove("hidden");
    const sel = $("#acctSel");
    sel.classList.toggle("hidden", S.accounts.length < 2);
    sel.innerHTML = S.accounts.map((a, i) => `<option value="${i}">@${esc(a.username)}${a.page ? " · " + esc(a.page) : ""}</option>`).join("");
    pickAccount(0);
    toast(t("connected", { u: S.account.username }), "ok");
  }
  function pickAccount(i) {
    S.account = S.accounts[i];
    const a = S.account;
    $("#acctChip").innerHTML = `${a.pic ? `<img src="${esc(a.pic)}" alt="">` : `<span class="ph">${ico("cam")}</span>`}<div><b>@${esc(a.username)}</b><div class="small dim">${a.followers != null ? fmt(a.followers) + " followers · " : ""}${S.api === "ig" ? "Instagram Login" : "Facebook Login"}</div></div>`;
    S.media = []; S.mediaNext = null; S.post = null;
    $("#postCard").classList.remove("hidden");
    $("#loadCard").classList.add("hidden");
    loadMedia(false);
  }
  function disconnect() {
    Object.assign(S, { token: "", api: null, accounts: [], account: null, media: [], mediaNext: null, post: null });
    store.del("ec_token");
    $("#tok").value = "";
    $("#connectBox").classList.remove("hidden");
    $("#acctBox").classList.add("hidden");
    $("#postCard").classList.add("hidden");
    $("#loadCard").classList.add("hidden");
  }
  async function loadMedia(more) {
    const btn = $("#btnMore");
    try {
      busy(btn, true);
      const url = more ? S.mediaNext : gurl(`${S.account.path}/media`, { fields: MEDIA_FIELDS, limit: 24 });
      if (!url) return;
      const r = await gget(url);
      S.media.push(...(r.data || []));
      S.mediaNext = (r.paging && r.paging.next) || null;
      renderPosts();
    } catch (e) { $("#apiMsg").innerHTML = note("err", esc(e.message)); }
    finally { busy(btn, false); btn.classList.toggle("hidden", !S.mediaNext); }
  }
  function thumbOf(m) { return m.media_type === "VIDEO" ? (m.thumbnail_url || "") : (m.media_url || m.thumbnail_url || ""); }
  function renderPosts() {
    $("#posts").innerHTML = S.media.map((m, i) => {
      const th = thumbOf(m);
      return `<button type="button" class="post${S.post && S.post.id === m.id ? " on" : ""}" data-i="${i}" aria-label="${esc((m.caption || "").slice(0, 80))}">
        ${th ? `<img src="${esc(th)}" alt="" loading="lazy">` : `<span class="noimg">${esc((m.caption || m.media_type || "").slice(0, 60))}</span>`}
        <span class="meta">${ico("chat", "sm")}${fmt(m.comments_count)}</span></button>`;
    }).join("");
  }
  function choosePost(m) {
    S.post = m;
    renderPosts();
    const th = thumbOf(m);
    $("#chosen").innerHTML = `${th ? `<img src="${esc(th)}" alt="">` : ""}<div class="grow"><b>${fmt(m.comments_count)} ${esc(t("stComments"))}</b><p class="mute">${esc(m.caption || "")}</p>${m.permalink ? `<a class="small" href="${esc(m.permalink)}" target="_blank" rel="noopener">${esc(m.permalink)}</a>` : ""}</div>`;
    $("#loadCard").classList.remove("hidden");
    $("#loadTxt").textContent = "";
    $("#loadBar").classList.add("hidden");
    $("#loadCard").scrollIntoView({ behavior: "smooth", block: "center" });
  }
  async function findPost() {
    const raw = $("#postUrl").value.trim();
    if (!raw) return;
    const btn = $("#btnFind"); busy(btn, true);
    try {
      if (/^\d{6,}$/.test(raw)) { choosePost(await gget(gurl(raw, { fields: MEDIA_FIELDS }))); return; }
      const mm = raw.match(/instagram\.com\/(?:[^/]+\/)?(?:p|reel|reels|tv)\/([A-Za-z0-9_-]+)/i) || raw.match(/^([A-Za-z0-9_-]{8,14})$/);
      if (!mm) { toast(t("findBad"), "err"); return; }
      const code = mm[1];
      const hit = () => S.media.find((m) => m.permalink && m.permalink.includes("/" + code));
      let found = hit(), pages = 0;
      while (!found && S.mediaNext && pages < (C.maxPostPages || 40)) {
        $("#apiMsg").innerHTML = note("", esc(t("searching", { n: S.media.length })));
        const r = await gget(S.mediaNext);
        S.media.push(...(r.data || []));
        S.mediaNext = (r.paging && r.paging.next) || null;
        pages++; found = hit();
      }
      $("#apiMsg").innerHTML = "";
      renderPosts();
      $("#btnMore").classList.toggle("hidden", !S.mediaNext);
      if (found) choosePost(found); else toast(t("notFound", { u: S.account.username }), "err");
    } catch (e) { $("#apiMsg").innerHTML = note("err", esc(e.message)); }
    finally { busy(btn, false); }
  }
  const norm = (c, reply, parent) => ({
    id: c.id, user: cleanUser(c.username || (c.from && c.from.username)), text: c.text || "",
    ts: c.timestamp || null, likes: c.like_count || 0, reply: !!reply, parent: parent || null
  });
  async function loadComments() {
    const p = S.post; if (!p) return;
    const btn = $("#btnLoad"); busy(btn, true);
    const bar = $("#loadBar"), txt = $("#loadTxt");
    bar.classList.remove("hidden"); bar.firstElementChild.style.width = "2%";
    const withReplies = $("#optReplies").checked;
    const fields = "id,text,timestamp,username,like_count" + (withReplies ? ",replies.limit(50){id,text,timestamp,username,like_count}" : "");
    const out = [];
    const progress = () => {
      txt.textContent = t("loadingC", { n: fmt(out.length) });
      const total = Math.max(p.comments_count || 0, out.length, 1);
      bar.firstElementChild.style.width = Math.min(100, Math.round((out.length / total) * 100)) + "%";
    };
    try {
      let url = gurl(`${p.id}/comments`, { fields, limit: 50 });
      while (url) {
        const r = await gget(url);
        for (const c of r.data || []) {
          out.push(norm(c, false));
          if (withReplies && c.replies) {
            (c.replies.data || []).forEach((x) => out.push(norm(x, true, c.id)));
            let nx = c.replies.paging && c.replies.paging.next;
            while (nx) { const rr = await gget(nx); (rr.data || []).forEach((x) => out.push(norm(x, true, c.id))); nx = rr.paging && rr.paging.next; }
          }
        }
        progress();
        url = (r.paging && r.paging.next) || null;
      }
      bar.firstElementChild.style.width = "100%";
      if (!out.length) { txt.textContent = t("noComments"); return; }
      txt.textContent = t("loadedC", { n: fmt(out.length) });
      setSource(out, { kind: "api", host: S.account.username, permalink: p.permalink || "", caption: p.caption || "", thumb: thumbOf(p), postId: p.id });
      go(2);
    } catch (e) { txt.textContent = t("loadErr", { e: e.message }); toast(t("loadErr", { e: e.message }), "err"); }
    finally { busy(btn, false); }
  }

  /* ---------------- AppSorteos API (X-API-KEY, https://app-sorteos.com/api/v2) ---------------- */
  const AS_BASE = (C.appSorteosBase || "https://app-sorteos.com/api/v2").replace(/\/+$/, "");
  const AS = { key: "", items: [], raw: {} };
  async function asGet(path) {
    let r;
    try { r = await fetch(`${AS_BASE}/${path}`, { headers: { Accept: "application/json", "X-API-KEY": AS.key } }); }
    catch { const e = new Error(t("asCors")); e.cors = true; throw e; }
    let j = null;
    try { j = await r.json(); } catch { throw new Error("HTTP " + r.status); }
    AS.raw[path] = j;
    if (r.status === 401 || r.status === 403) throw new Error(t("asAuth"));
    if (!r.ok || (j && j.success === false)) {
      const m = j && (j.message || (j.error && (j.error.message || j.error)));
      throw new Error(typeof m === "string" ? m : "HTTP " + r.status);
    }
    return j;
  }
  const asArr = (j) => {
    if (Array.isArray(j)) return j;
    if (!j || typeof j !== "object") return [];
    for (const k of ["data", "items", "results", "giveaways", "raffles", "promotions", "leads"]) {
      const v = j[k];
      if (Array.isArray(v)) return v;
      if (v && typeof v === "object") { const inner = asArr(v); if (inner.length) return inner; }
    }
    return [];
  };
  const pick = (o, keys) => { for (const k of keys) { const v = k.split(".").reduce((a, b) => (a == null ? a : a[b]), o); if (v != null && v !== "") return v; } return null; };
  const USER_KEYS = ["username", "user_name", "userName", "handle", "instagram", "instagram_username", "ig", "screen_name", "login", "author.username", "user.username", "from.username", "owner.username", "profile.username", "user", "author", "name", "nombre", "full_name"];
  const TEXT_KEYS = ["text", "comment", "comment_text", "message", "content", "body", "comentario"];
  const TIME_KEYS = ["timestamp", "created_at", "createdAt", "created", "date", "fecha", "time"];
  function userOf(o) {
    let u = pick(o, USER_KEYS);
    if (u && typeof u === "object") u = pick(u, ["username", "handle", "name"]);
    u = cleanUser(String(u || "").replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/\/.*$/, ""));
    return USER_RE.test(u) ? u : "";
  }
  function findEntries(root) {
    let best = null;
    const walk = (v, key, depth) => {
      if (depth > 6 || !v || typeof v !== "object") return;
      if (Array.isArray(v)) {
        const objs = v.filter((x) => x && typeof x === "object" && !Array.isArray(x));
        const users = objs.filter((x) => userOf(x)).length;
        const isWin = /winner|ganador|substitute|suplente|alternate/i.test(key || "");
        if (users && users >= objs.length * 0.6 && !isWin && (!best || users > best.users)) best = { arr: objs, users };
        v.forEach((x) => walk(x, key, depth + 1));
        return;
      }
      Object.entries(v).forEach(([k, x]) => walk(x, k, depth + 1));
    };
    walk(root, "", 0);
    if (!best) return [];
    return best.arr.map((o, i) => {
      let txt = pick(o, TEXT_KEYS);
      if (txt && typeof txt === "object") txt = pick(txt, ["text", "body"]);
      return { id: String(pick(o, ["id", "comment_id", "uuid"]) || "as" + i), user: userOf(o), text: String(txt || ""), ts: pick(o, TIME_KEYS), likes: Number(pick(o, ["like_count", "likes"]) || 0), reply: !!pick(o, ["parent_id", "is_reply"]) };
    }).filter((c) => c.user);
  }
  function findUrl(root) {
    const m = JSON.stringify(root || {}).match(/instagram\.com\/(p|reel|tv)\/([A-Za-z0-9_-]+)/);
    return m ? `https://www.instagram.com/${m[1]}/${m[2]}/` : "";
  }
  function showAsRaw(open) {
    let txt = JSON.stringify(AS.raw, null, 2) || "";
    if (AS.key) txt = txt.split(AS.key).join("pk_•••");
    $("#asRaw").textContent = txt.slice(0, 30000);
    $("#asRawBox").classList.remove("hidden");
    if (open) $("#asRawBox").open = true;
  }
  async function loadAs() {
    const key = $("#asKey").value.replace(/["'\s]/g, "");
    $("#asKey").value = key;
    if (!key) { toast(t("needToken"), "err"); return; }
    AS.key = key; AS.raw = {}; AS.items = [];
    if ($("#asRemember").checked) store.set("ec_askey", key); else store.del("ec_askey");
    const btn = $("#btnAs"); busy(btn, true);
    $("#asList").innerHTML = "";
    $("#asMsg").innerHTML = note("", esc(t("asLoading")) + (/^pk_/.test(key) ? "" : "<br>" + esc(t("asPk"))));
    const kinds = [["giveaways", "g"], ["raffles", "r"], ["promotions", "p"]];
    const res = await Promise.allSettled(kinds.map(([path]) => asGet(path)));
    busy(btn, false);
    res.forEach((r, i) => {
      if (r.status !== "fulfilled") return;
      asArr(r.value).forEach((o) => {
        const id = pick(o, ["id", "uuid", "slug"]);
        if (id == null) return;
        AS.items.push({ type: kinds[i][1], id: String(id), name: String(pick(o, ["name", "title", "nombre"]) || id), date: pick(o, TIME_KEYS), count: pick(o, ["participants_count", "comments_count", "total_comments", "entries", "leads_count"]), obj: o });
      });
    });
    const errs = res.filter((r) => r.status === "rejected").map((r) => r.reason);
    if (!AS.items.length) {
      const e = errs.find((x) => x.cors) || errs[0];
      $("#asMsg").innerHTML = note(e ? "err" : "warn", esc(e ? e.message : t("asEmpty")) + (e && e.cors ? "<br>" + esc(t("asCorsFix")) : ""));
      if (Object.keys(AS.raw).length) showAsRaw(false);
      return;
    }
    $("#asMsg").innerHTML = note("ok", esc(t("asFound", { n: AS.items.length })));
    renderAsList();
    showAsRaw(false);
  }
  function renderAsList() {
    const lbl = { g: t("asTypeG"), r: t("asTypeR"), p: t("asTypeP") };
    $("#asList").innerHTML = AS.items.map((it, i) => `<button type="button" class="asitem" data-as="${i}">${ico(it.type === "p" ? "users" : it.type === "r" ? "drum" : "ticket")}<div class="grow"><b>${esc(it.name)}</b><span class="small dim">${esc(lbl[it.type])}${it.date ? " · " + esc(new Date(it.date).toLocaleDateString(lang)) : ""}${it.count != null ? " · " + fmt(it.count) : ""}</span></div>${ico("right", "sm")}</button>`).join("");
  }
  async function openAs(i) {
    const it = AS.items[i]; if (!it) return;
    $$("#asList .asitem").forEach((b) => b.classList.toggle("on", +b.dataset.as === i));
    $("#asMsg").innerHTML = note("", esc(t("asLoading")));
    let data = it.obj;
    try {
      if (it.type === "r") data = await asGet(`raffles/${encodeURIComponent(it.id)}`);
      else if (it.type === "p") data = await asGet(`promotions/${encodeURIComponent(it.id)}/leads`);
    } catch (e) { $("#asMsg").innerHTML = note("err", esc(e.message)); showAsRaw(false); return; }
    const entries = findEntries(data);
    if (!entries.length) { $("#asMsg").innerHTML = note("warn", esc(t("asNone"))); showAsRaw(true); return; }
    $("#asMsg").innerHTML = note("ok", esc(t("loadedC", { n: fmt(entries.length) })));
    setSource(entries, { kind: "as", host: BRAND.instagram || "", permalink: findUrl(data), caption: it.name });
    if (!$("#dTitle").value.trim()) $("#dTitle").value = it.name;
    go(2);
  }

  /* ---------------- other sources ---------------- */
  function setSource(comments, source) {
    S.comments = comments.filter((c) => c.user);
    S.source = source;
    S.result = null;
    recalc();
    renderNav();
  }
  function parseCsv(text) {
    const rows = []; let row = [], cell = "", q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) {
        if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += ch;
      } else if (ch === '"') q = true;
      else if (ch === "," || ch === "\t" || ch === ";") { row.push(cell); cell = ""; }
      else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
      else cell += ch;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows.filter((r) => r.some((c) => c.trim()));
  }
  function parseComments(text) {
    const out = [];
    const first = (text.split(/\r?\n/)[0] || "").toLowerCase();
    if (/(user|usuario|name)/.test(first) && /[,;\t]/.test(first)) {
      const rows = parseCsv(text);
      const h = rows.shift().map((x) => x.trim().toLowerCase());
      const ui = h.findIndex((x) => /user|usuario|name|nombre/.test(x));
      const ti = h.findIndex((x) => /text|comment|coment|mensaje/.test(x));
      const di = h.findIndex((x) => /date|time|fecha|timestamp/.test(x));
      rows.forEach((r, i) => {
        const u = cleanUser(r[ui]);
        if (USER_RE.test(u)) out.push({ id: "csv" + i, user: u, text: ti >= 0 ? (r[ti] || "") : "", ts: di >= 0 && r[di] ? r[di] : null, likes: 0, reply: false });
      });
      return out;
    }
    text.split(/\r?\n/).forEach((line, i) => {
      const l = line.trim(); if (!l) return;
      const m = l.match(/^@?([A-Za-z0-9._]{1,30})\s*[:|\t–-]\s*(.*)$/) || l.match(/^@([A-Za-z0-9._]{1,30})\s+(.+)$/);
      if (m) out.push({ id: "p" + i, user: cleanUser(m[1]), text: m[2] || "", ts: null, likes: 0, reply: false });
    });
    return out;
  }
  function usePaste() {
    const list = parseComments($("#pasteTxt").value);
    if (!list.length) { toast(t("pasteNone"), "err"); return; }
    setSource(list, { kind: "paste", host: cleanUser($("#pasteHost").value), permalink: $("#pasteUrl").value.trim(), caption: "" });
    go(2);
  }

  /* Demo giveaway — clearly fake data so people can practise. */
  function demo() {
    const a = ["maria", "juan", "ana", "carlos", "luis", "sofia", "diego", "valeria", "jose", "camila", "miguel", "lupita", "pedro", "fernanda", "jorge", "daniela", "ricardo", "paola", "alex", "karla", "beto", "itzel", "omar", "yesenia"];
    const b = ["", ".mx", "_lopez", "_garcia", "22", ".r", "_tx", "_bbq", "89", ".v", "_carnes", "_eats", "_ok", "07"];
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
    const users = new Set(); while (users.size < 170) users.add(pick(a) + pick(b) + (rnd() < 0.3 ? Math.floor(rnd() * 99) : ""));
    const U = [...users];
    const phrases = ["I want it!", "Yo quiero ganar 🙏", "Let's goooo", "Carne asada this weekend", "Ojalá gane", "Best meat in town", "Me encanta El Cejas", "Pick me!", "Suerte a todos", "#elcejas"];
    const out = []; const start = Date.now() - 4 * 86400000;
    for (let i = 0; i < 300; i++) {
      const u = pick(U);
      const n = rnd() < 0.15 ? 0 : rnd() < 0.55 ? 1 : rnd() < 0.8 ? 2 : 3;
      const tags = Array.from({ length: n }, () => "@" + pick(U)).join(" ");
      out.push({ id: "d" + i, user: u, text: `${tags} ${pick(phrases)}`.trim(), ts: new Date(start + rnd() * 3.5 * 86400000).toISOString(), likes: Math.floor(rnd() * 6), reply: rnd() < 0.06 });
    }
    out.push({ id: "dh", user: BRAND.instagram || "elcejasmeatmarket", text: "Good luck everyone! 🥩", ts: new Date().toISOString(), likes: 40, reply: false });
    const host = BRAND.instagram || "elcejasmeatmarket";
    setSource(out, { kind: "demo", host, permalink: "", caption: "Demo giveaway" });
    toast(t("demoLoaded", { n: fmt(out.length) }), "ok");
    go(2);
  }

  /* ---------------- rules → entries ---------------- */
  function readRules() {
    const R = S.rules;
    R.minMentions = Math.max(0, Math.min(20, parseInt($("#rMentions").value, 10) || 0));
    R.cap = Math.max(1, Math.min(999, parseInt($("#rCap").value, 10) || 1));
    R.unique = $("#rUnique").checked;
    R.keywords = $("#rKw").value;
    R.deadline = $("#rDeadline").value;
    R.replies = $("#rReplies").checked;
    R.exclude = $("#rExclude").value;
    R.host = $("#rHost").checked;
  }
  const mentionRe = /@([A-Za-z0-9._]{1,30})/g;
  function computeEntries() {
    const R = S.rules;
    const host = cleanUser(S.source && S.source.host);
    const excl = new Set(R.exclude.split(/[\s,;]+/).map(cleanUser).filter(Boolean));
    const kws = R.keywords.split(/[,\n]+/).map((s) => s.trim().toLowerCase()).filter(Boolean);
    const dl = R.deadline ? new Date(R.deadline).getTime() : null;
    const byUser = new Map();
    for (const c of S.comments) { if (!byUser.has(c.user)) byUser.set(c.user, []); byUser.get(c.user).push(c); }
    const eligible = [], removed = []; let tickets = 0;
    for (const [u, cs] of byUser) {
      cs.sort((x, y) => String(x.ts || "").localeCompare(String(y.ts || "")));
      let reason = null;
      if (R.host && host && u === host) reason = "host";
      else if (excl.has(u)) reason = "excluded";
      if (reason) { removed.push({ user: u, reason, comments: cs }); continue; }
      const used = new Set(), reasons = {}, valid = []; let tags = 0;
      for (const c of cs) {
        let r = null;
        const low = c.text.toLowerCase();
        if (!R.replies && c.reply) r = "reply";
        else if (dl && c.ts && new Date(c.ts).getTime() > dl) r = "late";
        else if (kws.length && !kws.every((k) => low.includes(k))) r = "keyword";
        else {
          const ms = [...new Set([...c.text.matchAll(mentionRe)].map((m) => m[1].replace(/\.+$/, "").toLowerCase()))].filter((m) => m !== u && m !== host);
          const fresh = R.unique ? ms.filter((m) => !used.has(m)) : ms;
          if (fresh.length < R.minMentions) r =ms.length >= R.minMentions ? "reused" : "mentions";
          else { fresh.forEach((m) => used.add(m)); tags += fresh.length; }
        }
        if (r) reasons[r] = (reasons[r] || 0) + 1; else valid.push(c);
      }
      if (!valid.length) {
        const top = Object.entries(reasons).sort((x, y) => y[1] - x[1])[0];
        removed.push({ user: u, reason: top ? top[0] : "mentions", comments: cs });
        continue;
      }
      let n = 1;
      if (R.mode === "comment") n = valid.length;
      else if (R.mode === "mentions") n = Math.floor(tags / Math.max(1, R.minMentions));
      n = Math.max(1, Math.min(n, R.mode === "person" ? 1 : R.cap));
      eligible.push({ user: u, tickets: n, comments: cs, valid, first: valid[0] });
      tickets += n;
    }
    eligible.sort((x, y) => (x.user < y.user ? -1 : x.user > y.user ? 1 : 0));
    removed.sort((x, y) => (x.user < y.user ? -1 : 1));
    return { eligible, removed, tickets, users: byUser.size, comments: S.comments.length };
  }
  function recalc() {
    if (!S.comments.length) { S.calc = null; renderNav(); return; }
    readRules();
    S.calc = computeEntries();
    renderStats(); renderTable(); renderModeHint();
    const src = S.source || {};
    $("#srcTag").innerHTML = `${ico(src.kind === "api" ? "cam" : src.kind === "as" ? "ticket" : src.kind === "demo" ? "spark" : "file", "sm")} ${esc(src.kind === "demo" ? t("sample") : src.host ? "@" + src.host : t("srcPaste"))}`;
    renderNav();
  }
  function renderStats() {
    const c = S.calc;
    const tiles = [["chat", c.comments, "stComments"], ["users", c.users, "stUsers"], ["usercheck", c.eligible.length, "stEligible", "hl"], ["ticket", c.tickets, "stTickets"]];
    $("#stats").innerHTML = tiles.map(([i, v, k, cl]) => `<div class="stat ${cl || ""}"><b>${fmt(v)}</b><span>${ico(i, "sm")}${esc(t(k))}</span></div>`).join("");
  }
  function renderModeHint() {
    const m = S.rules.mode;
    $("#modeHint").textContent = m === "person" ? t("mh1") : m === "comment" ? t("mh2") : t("mh3", { n: Math.max(1, S.rules.minMentions) });
    $("#capRow").classList.toggle("hidden", m === "person");
  }
  function renderTable() {
    const q = cleanUser($("#listQ").value);
    const ok = S.list === "ok";
    const src = ok ? S.calc.eligible : S.calc.removed;
    const rows = q ? src.filter((r) => r.user.includes(q)) : src;
    const LIMIT = 400;
    const head = ok
      ? `<thead><tr><th>${esc(t("thUser"))}</th><th class="num">${esc(t("thEntries"))}</th><th>${esc(t("thComment"))}</th></tr></thead>`
      : `<thead><tr><th>${esc(t("thUser"))}</th><th>${esc(t("thReason"))}</th><th>${esc(t("thComment"))}</th></tr></thead>`;
    const body = rows.slice(0, LIMIT).map((r) => {
      const cm = (ok ? r.first : r.comments[0]) || { text: "" };
      const mid = ok ? `<td class="num">${fmt(r.tickets)}</td>` : `<td><span class="tag red">${esc(t("rs_" + r.reason))}</span></td>`;
      return `<tr><td class="u">@${esc(r.user)}</td>${mid}<td class="c">${esc(cm.text)}${r.comments.length > 1 ? ` <span class="tag">+${r.comments.length - 1}</span>` : ""}</td></tr>`;
    }).join("");
    $("#tbl").innerHTML = head + `<tbody>${body || `<tr><td colspan="3" class="empty">${esc(t("noRows"))}</td></tr>`}</tbody>` +
      (rows.length > LIMIT ? `<tfoot><tr><td colspan="3" class="empty">${esc(t("moreRows", { n: LIMIT }))}</td></tr></tfoot>` : "");
    labelStack();
  }
  function labelStack() {
    $$(".stack").forEach((tb) => {
      const hs = tb.tHead ? [...tb.tHead.rows[0].cells].map((c) => c.textContent) : [];
      $$("tbody td", tb).forEach((td) => { if (td.colSpan === 1) td.dataset.l = hs[td.cellIndex] || ""; });
    });
  }
  function exportParticipants() {
    if (!S.calc) return;
    const rows = [["username", "entries", "status", "reason", "comments", "first_comment"]];
    S.calc.eligible.forEach((e) => rows.push([e.user, e.tickets, "eligible", "", e.comments.length, e.first.text]));
    S.calc.removed.forEach((e) => rows.push([e.user, 0, "removed", e.reason, e.comments.length, (e.comments[0] || {}).text || ""]));
    download(`participants-${new Date().toISOString().slice(0, 10)}.csv`, csv(rows));
  }

  /* ---------------- draw setup ---------------- */
  const num = (id, lo, hi, d) => Math.max(lo, Math.min(hi, parseInt($(id).value, 10) || d));
  function renderDrawSetup() {
    if (!S.calc) return;
    const title = $("#dTitle").value.trim() || t("dTitlePh");
    const prize = $("#dPrize").value.trim() || t("dPrizePh");
    $("#pvTitle").textContent = title;
    $("#pvPrize").textContent = prize;
    $("#pvPeople").textContent = fmt(S.calc.eligible.length);
    $("#pvTickets").textContent = fmt(S.calc.tickets);
    const w = num("#dWinners", 1, 100, 1), a = num("#dAlts", 0, 50, 0);
    $("#pvWin").textContent = w;
    const n = S.calc.eligible.length;
    $("#drawWarn").innerHTML = !n ? note("err", esc(t("drawNone"))) : n <= w + a ? note("warn", esc(t("drawFew", { n }))) : "";
    $("#btnStart").disabled = !n;
    store.set("ec_draw", { title: $("#dTitle").value, prize: $("#dPrize").value, w, a, c: $("#dCount").value, snd: $("#dSound").checked, sc: $("#dShowC").checked });
  }
  function rulesSummary() {
    const R = S.rules, out = [];
    if (R.minMentions) out.push(t("r_mentions", { n: R.minMentions }));
    if (R.unique && R.minMentions) out.push(t("r_unique"));
    out.push(t("r_mode_" + R.mode, { n: Math.max(1, R.minMentions), c: R.cap }));
    if (R.keywords.trim()) out.push(t("r_kw", { k: R.keywords.trim() }));
    if (R.deadline) out.push(t("r_dl", { d: new Date(R.deadline).toLocaleString(lang) }));
    out.push(R.replies ? t("r_replies") : t("r_noReplies"));
    const ex = R.exclude.split(/[\s,;]+/).map(cleanUser).filter(Boolean).length;
    if (ex) out.push(t("r_ex", { n: ex }));
    if (R.host) out.push(t("r_host"));
    return out;
  }

  /* ---------------- the draw ---------------- */
  function runDraw() {
    const el = S.calc.eligible;
    if (!el.length) return null;
    const W = num("#dWinners", 1, 100, 1), A = num("#dAlts", 0, 50, 0);
    const seed = randomHex(16);
    const fp = sha256(el.map((e) => `${e.user}:${e.tickets}`).join("\n"));
    const rng = makeRng(seed, fp);
    const pool = el.slice();
    const picks = [];
    const n = Math.min(W + A, pool.length);
    for (let i = 0; i < n; i++) {
      const total = pool.reduce((s, e) => s + e.tickets, 0);
      let r = rng.int(total), idx = 0;
      while (r >= pool[idx].tickets) { r -= pool[idx].tickets; idx++; }
      picks.push(pool[idx]); pool.splice(idx, 1);
    }
    const shape = (e) => ({ user: e.user, tickets: e.tickets, comment: e.first.text, ts: e.first.ts, status: "pending" });
    const res = {
      id: sha256(seed + fp).slice(0, 10).toUpperCase(), seed, fp, date: Date.now(), lang,
      title: $("#dTitle").value.trim() || t("dTitlePh"), prize: $("#dPrize").value.trim(),
      host: (S.source && S.source.host) || "", permalink: (S.source && S.source.permalink) || "", demo: S.source && S.source.kind === "demo",
      stats: { comments: S.calc.comments, people: el.length, tickets: S.calc.tickets },
      rules: rulesSummary(),
      winners: picks.slice(0, Math.min(W, picks.length)).map(shape),
      alternates: picks.slice(Math.min(W, picks.length)).map((e) => ({ ...shape(e), status: "alt" }))
    };
    return res;
  }

  /* sound */
  let actx = null;
  function beep(freq, dur, type = "square", vol = 0.04) {
    if (!$("#dSound").checked) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type; o.frequency.value = freq; g.gain.value = vol;
      o.connect(g); g.connect(actx.destination);
      const now = actx.currentTime;
      g.gain.setValueAtTime(vol, now); g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.start(now); o.stop(now + dur);
    } catch { /* audio unavailable */ }
  }
  const fanfare = () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 0.35, "triangle", 0.07), i * 120));

  /* confetti */
  let confRaf = 0;
  function confetti() {
    const cv = $("#confetti"); const ctx = cv.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cols = ["#d42a3a", "#ffffff", "#f0102a", "#ffc94a", "#7c0003"];
    const P = Array.from({ length: 180 }, () => ({ x: innerWidth / 2 + (Math.random() - 0.5) * 200, y: innerHeight * 0.45, vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 16 - 4, s: 5 + Math.random() * 7, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, c: cols[Math.floor(Math.random() * cols.length)] }));
    const t0 = performance.now();
    cancelAnimationFrame(confRaf);
    const frame = (now) => {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      P.forEach((p) => { p.vy += 0.38; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); });
      if (now - t0 < 4200) confRaf = requestAnimationFrame(frame); else ctx.clearRect(0, 0, innerWidth, innerHeight);
    };
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) confRaf = requestAnimationFrame(frame);
  }

  /* stage flow */
  let stageTimers = [], skip = false;
  const later = (fn, ms) => { const id = setTimeout(fn, ms); stageTimers.push(id); return id; };
  function clearStage() { stageTimers.forEach(clearTimeout); stageTimers = []; cancelAnimationFrame(confRaf); }
  function closeStage() { clearStage(); $("#stage").classList.add("hidden"); document.body.style.overflow = ""; }
  function startDraw() {
    renderDrawSetup();
    const res = runDraw();
    if (!res) return;
    S.result = res;
    saveHistory(res);
    skip = false;
    const st = $("#stage");
    st.classList.remove("hidden"); document.body.style.overflow = "hidden";
    $("#stTitle").textContent = res.title;
    $("#stPrize").textContent = res.prize;
    const secs = num("#dCount", 0, 10, 3);
    const countdown = (n) => {
      if (skip || n <= 0) { reveal(0); return; }
      $("#stLbl").textContent = t("stGet");
      $("#stBody").innerHTML = `<div class="count">${n}</div>`;
      $("#stActs").innerHTML = `<button class="btn ghost sm" type="button" data-st="skip">${esc(t("skip"))}</button>`;
      beep(440, 0.15);
      later(() => countdown(n - 1), 1000);
    };
    countdown(secs);
  }
  function ticketHtml(w, label) {
    const showC = $("#dShowC").checked && w.comment;
    return `<div class="ticket"><div class="av">${esc(w.user.charAt(0))}</div><div><div class="wl">${esc(label)}</div><div class="wn">@${esc(w.user)}</div>${showC ? `<div class="wc">“${esc(w.comment)}”</div>` : ""}</div></div>`;
  }
  function reveal(i) {
    const res = S.result, W = res.winners;
    if (i >= W.length) { showAlternates(); return; }
    const w = W[i];
    $("#stLbl").textContent = t("stPicking", { i: i + 1, n: W.length });
    const names = S.calc.eligible.map((e) => e.user);
    const done = () => {
      $("#stBody").innerHTML = ticketHtml(w, `${t("stWinner")} #${i + 1}`);
      confetti(); fanfare();
      const last = i + 1 >= W.length;
      $("#stActs").innerHTML = last
        ? (res.alternates.length ? `<button class="btn primary big" type="button" data-st="alts">${ico("users")}${esc(t("showAlts"))}</button>` : "") + `<button class="btn big" type="button" data-st="res">${ico("trophy")}${esc(t("seeRes"))}</button>`
        : `<button class="btn primary big" type="button" data-st="next" data-i="${i + 1}">${ico("right")}${esc(t("nextW"))}</button><button class="btn ghost sm" type="button" data-st="res">${esc(t("skip"))}</button>`;
    };
    if (skip || names.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) { done(); return; }
    $("#stBody").innerHTML = `<div class="reel" id="reel">@${esc(names[0])}</div>`;
    $("#stActs").innerHTML = `<button class="btn ghost sm" type="button" data-st="skip">${esc(t("skip"))}</button>`;
    let delay = 45, elapsed = 0;
    const spin = () => {
      if (skip) { done(); return; }
      const reel = $("#reel"); if (!reel) return;
      reel.textContent = "@" + names[Math.floor(Math.random() * names.length)];
      beep(900 + Math.random() * 300, 0.03, "square", 0.025);
      elapsed += delay; delay = delay * 1.075 + 2;
      if (elapsed < 3600) later(spin, delay); else later(done, 280);
    };
    spin();
  }
  function showAlternates() {
    const res = S.result;
    $("#stLbl").textContent = t("stAlt");
    $("#stBody").innerHTML = `<div class="altlist">${res.alternates.map((a, i) => `<span>${i + 1}. @${esc(a.user)}</span>`).join("")}</div>`;
    $("#stActs").innerHTML = `<button class="btn primary big" type="button" data-st="res">${ico("trophy")}${esc(t("seeRes"))}</button>`;
  }
  function onStageClick(e) {
    const b = e.target.closest("[data-st]"); if (!b) return;
    const a = b.dataset.st;
    if (a === "skip") { skip = true; clearStage(); reveal(0); }
    else if (a === "next") reveal(+b.dataset.i);
    else if (a === "alts") showAlternates();
    else if (a === "res") { closeStage(); go(4); }
  }

  /* ---------------- results / certificate ---------------- */
  function renderCert() {
    const r = S.result; if (!r) return;
    if (document.activeElement !== $("#rsTitle")) $("#rsTitle").value = r.title || "";
    if (document.activeElement !== $("#rsPrize")) $("#rsPrize").value = r.prize || "";
    const L = (k, v) => t(k, v);
    const dt = new Date(r.date).toLocaleString(lang, { dateStyle: "long", timeStyle: "short" });
    const winRow = (w, i, alt) => {
      const st = w.status;
      const tag = st === "verified" ? `<span class="tag ok">${ico("check", "sm")}${esc(L("verified"))}</span>` : st === "dq" ? `<span class="tag red">${esc(L("disq"))}</span>` : w.promoted ? `<span class="tag">${esc(L("promoted"))}</span>` : "";
      const acts = alt ? "" : st === "dq"
        ? `<button class="btn sm" type="button" data-w="undo" data-i="${i}">${esc(L("undo"))}</button>`
        : `<a class="btn sm" href="https://www.instagram.com/${encodeURIComponent(w.user)}/" target="_blank" rel="noopener">${ico("ext", "sm")}${esc(L("profile"))}</a>` +
          (st !== "verified" ? `<button class="btn sm ok" type="button" data-w="ok" data-i="${i}">${ico("check", "sm")}${esc(L("verify"))}</button>` : "") +
          `<button class="btn sm no" type="button" data-w="dq" data-i="${i}">${ico("x", "sm")}${esc(L("dq"))}</button>`;
      return `<div class="win ${alt ? "alt" : ""} ${st === "dq" ? "dq" : ""}"><div class="pos">${i + 1}</div><div><div class="wu"><a href="https://www.instagram.com/${encodeURIComponent(w.user)}/" target="_blank" rel="noopener">@${esc(w.user)}</a> ${tag}</div><div class="wc">${esc(w.comment || "")}${w.tickets > 1 ? ` · <span class="tag">${fmt(w.tickets)} ${esc(L("entries"))}</span>` : ""}</div></div><div class="wa">${acts}</div></div>`;
    };
    const alts = r.alternates.filter((a) => a.status === "alt");
    $("#certWrap").innerHTML = `
      <div class="cert">
        <div class="cert-h"><img src="${esc(BRAND.logo || "assets/logo.jpg")}" alt=""><div><div class="k">${esc(L("certK"))}${r.demo ? " · " + esc(L("sample")) : ""}</div><h2>${esc(r.title)}</h2>${r.prize ? `<div class="p">${esc(r.prize)}</div>` : ""}</div></div>
        <div class="cert-b">
          <div class="facts">
            <div><b style="font-size:16px">${esc(dt)}</b><span>${esc(L("fDate"))}</span></div>
            <div><b>${fmt(r.stats.comments)}</b><span>${esc(L("fComments"))}</span></div>
            <div><b>${fmt(r.stats.people)}</b><span>${esc(L("fPeople"))}</span></div>
            <div><b>${fmt(r.stats.tickets)}</b><span>${esc(L("fEntries"))}</span></div>
          </div>
          ${r.host || r.permalink ? `<p style="font-size:14px;color:#555;margin-bottom:6px">${r.host ? "@" + esc(r.host) : ""}${r.permalink ? ` · <a href="${esc(r.permalink)}" target="_blank" rel="noopener" style="color:#b0000f">${esc(r.permalink)}</a>` : ""}</p>` : ""}
          <h3>${esc(L("winners"))}</h3>
          ${r.winners.map((w, i) => winRow(w, i, false)).join("")}
          ${alts.length ? `<h3>${esc(L("alternates"))}</h3>${alts.map((w, i) => winRow(w, i, true)).join("")}` : ""}
          <h3>${esc(L("rulesUsed"))}</h3>
          <div class="rules">${r.rules.map((x) => `<span>${esc(x)}</span>`).join("")}</div>
          <div class="proof">
            <div><b>${ico("shield", "sm")} ${esc(L("proofH"))}</b></div>
            <div>${esc(L("proofId"))}: <code>${esc(r.id)}</code></div>
            <div>${esc(L("proofSeed"))}: <code>${esc(r.seed)}</code></div>
            <div>${esc(L("proofFp"))}: <code>${esc(r.fp)}</code></div>
            <div class="dim" style="margin-top:8px">${esc(L("proofNote"))}</div>
          </div>
        </div>
      </div>`;
    queueStory();
  }
  function onCertClick(e) {
    const b = e.target.closest("[data-w]"); if (!b) return;
    const r = S.result, i = +b.dataset.i, w = r.winners[i];
    if (b.dataset.w === "ok") w.status = "verified";
    else if (b.dataset.w === "dq") {
      const next = r.alternates.find((a) => a.status === "alt");
      if (!next) { w.status = "dq"; toast(t("noAltLeft"), "err"); }
      else {
        next.status = "used";
        r.winners.splice(i, 1, { ...next, status: "pending", promoted: true, replaced: w.user });
        r.dq = r.dq || []; r.dq.push({ ...w, status: "dq" });
      }
    } else if (b.dataset.w === "undo") w.status = "pending";
    saveHistory(r);
    renderCert(); renderNav();
  }
  function resultText() {
    const r = S.result;
    const w = r.winners.filter((x) => x.status !== "dq").map((x, i) => `${i + 1}. @${x.user}`).join("\n") || "—";
    const a = r.alternates.filter((x) => x.status === "alt").map((x, i) => `${i + 1}. @${x.user}`).join("\n") || "—";
    return t("resultTxt", { title: r.title, prize: r.prize || "—", date: new Date(r.date).toLocaleString(lang), p: r.stats.people, t: r.stats.tickets, w, a, id: r.id });
  }
  function exportWinners() {
    const r = S.result; if (!r) return;
    const rows = [["role", "position", "username", "status", "entries", "comment", "profile"]];
    r.winners.forEach((w, i) => rows.push(["winner", i + 1, w.user, w.status, w.tickets, w.comment, `https://www.instagram.com/${w.user}/`]));
    r.alternates.forEach((w, i) => rows.push(["alternate", i + 1, w.user, w.status, w.tickets, w.comment, `https://www.instagram.com/${w.user}/`]));
    (r.dq || []).forEach((w) => rows.push(["disqualified", "", w.user, "dq", w.tickets, w.comment, `https://www.instagram.com/${w.user}/`]));
    rows.push([]); rows.push(["draw_id", r.id]); rows.push(["seed", r.seed]); rows.push(["fingerprint", r.fp]);
    download(`giveaway-${r.id}.csv`, csv(rows));
  }

  /* ---------------- Instagram Story image (1080 × 1920, 9:16) ---------------- */
  const STORY = { style: store.get("ec_story_style", "red"), alts: store.get("ec_story_alts", false), blob: null, url: "", timer: 0, seq: 0 };
  const THEMES = {
    red: { bg: [[0, "#000000"], [0.36, "#100000"], [0.62, "#560002"], [0.86, "#c4000f"], [1, "#f30016"]], glow: true, ink: "#ffffff", sub: "#ffb3ba", kick: "#ffc94a", card: "#ffffff", cardInk: "#111111", cardSub: "#666666", accent: "#d42a3a", muted: "rgba(255,255,255,0.78)", conf: ["#d42a3a", "#ffffff", "#ffc94a", "#f0102a"] },
    black: { bg: [[0, "#000000"], [1, "#170f10"]], glow: false, ink: "#ffffff", sub: "#ff7b86", kick: "#ff4d5e", card: "#1d1517", cardInk: "#ffffff", cardSub: "#b9b0b1", accent: "#d42a3a", muted: "rgba(255,255,255,0.7)", conf: ["#d42a3a", "#ffffff", "#7c0003"] },
    white: { bg: [[0, "#ffffff"], [1, "#f4eeee"]], glow: false, ink: "#111111", sub: "#d42a3a", kick: "#d42a3a", card: "#111111", cardInk: "#ffffff", cardSub: "#bdbdbd", accent: "#d42a3a", muted: "rgba(0,0,0,0.6)", conf: ["#d42a3a", "#111111", "#ffc94a"] }
  };
  let logoImg = null;
  const loadLogo = () => logoImg ? Promise.resolve(logoImg) : new Promise((res) => {
    const i = new Image();
    i.onload = () => { logoImg = i; res(i); };
    i.onerror = () => res(null);
    i.src = window.LOGO_DATA || BRAND.logo || "assets/logo.jpg";
  });
  const fontsReady = async () => {
    if (!document.fonts || !document.fonts.load) return;
    const list = ["700 90px Oswald", "600 40px Oswald", "80px Yellowtail", "500 30px Inter", "600 30px Inter"];
    await Promise.race([Promise.all(list.map((f) => document.fonts.load(f).catch(() => null))), new Promise((r) => setTimeout(r, 1500))]);
  };
  const F = { head: (w, px) => `${w} ${px}px Oswald, Impact, "Arial Narrow", sans-serif`, script: (px) => `${px}px Yellowtail, "Brush Script MT", cursive`, body: (w, px) => `${w} ${px}px Inter, system-ui, sans-serif` };
  function fit(x, text, maxW, size, min, font) {
    let px = size;
    x.font = font(px);
    while (px > min && x.measureText(text).width > maxW) { px -= 2; x.font = font(px); }
    return px;
  }
  function ellipsize(x, text, maxW) {
    if (x.measureText(text).width <= maxW) return text;
    let s = text;
    while (s.length > 1 && x.measureText(s + "…").width > maxW) s = s.slice(0, -1);
    return s + "…";
  }
  function wrapLines(x, text, maxW) {
    const words = text.split(/\s+/).filter(Boolean), lines = [];
    let line = "";
    for (const w of words) {
      const test = line ? line + " " + w : w;
      if (x.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test;
    }
    if (line) lines.push(line);
    return lines;
  }
  function setSpacing(x, v) { if ("letterSpacing" in x) x.letterSpacing = v; }
  function ticket(th, w, h, notch) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const x = c.getContext("2d");
    x.fillStyle = th.card;
    x.beginPath(); x.roundRect(0, 0, w, h, Math.min(36, h / 3)); x.fill();
    if (notch) {
      x.globalCompositeOperation = "destination-out";
      const r = Math.min(26, h / 6);
      x.beginPath(); x.arc(0, h / 2, r, 0, Math.PI * 2); x.arc(w, h / 2, r, 0, Math.PI * 2); x.fill();
      x.globalCompositeOperation = "source-over";
    }
    return c;
  }
  async function drawStory() {
    const r = S.result; if (!r) return null;
    const W = 1080, H = 1920, th = THEMES[STORY.style] || THEMES.red;
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const x = cv.getContext("2d");
    await fontsReady();
    const logo = await loadLogo();
    const L = (k, v) => t(k, v);

    // background
    const g = x.createLinearGradient(0, 0, 0, H);
    th.bg.forEach(([o, c]) => g.addColorStop(o, c));
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    if (th.glow) {
      const rg = x.createRadialGradient(W / 2, H * 1.04, 40, W / 2, H * 1.04, H * 0.62);
      rg.addColorStop(0, "rgba(255,40,60,0.55)"); rg.addColorStop(1, "rgba(255,0,0,0)");
      x.fillStyle = rg; x.fillRect(0, 0, W, H);
    }
    // confetti in the margins only (seeded by draw id so it never changes)
    let sd = (parseInt(r.id.slice(0, 7), 16) % 2147483646) + 1;
    const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 80; i++) {
      const band = rnd();
      const px = band < 0.6 ? rnd() * W : (rnd() < 0.5 ? rnd() * 80 : W - rnd() * 80);
      const py = band < 0.3 ? 30 + rnd() * 190 : band < 0.6 ? 1720 + rnd() * 170 : 240 + rnd() * 1440;
      x.save(); x.translate(px, py); x.rotate(rnd() * 6.283); x.globalAlpha = 0.5 + rnd() * 0.5;
      x.fillStyle = th.conf[i % th.conf.length]; x.fillRect(-10, -4, 20, 8); x.restore();
    }

    x.textAlign = "center"; x.textBaseline = "alphabetic";
    // logo
    const cy = 400, rad = 150;
    x.save(); x.shadowColor = "rgba(240,16,42,0.7)"; x.shadowBlur = 60;
    x.fillStyle = "#000"; x.beginPath(); x.arc(W / 2, cy, rad + 12, 0, Math.PI * 2); x.fill(); x.restore();
    if (logo) { x.save(); x.beginPath(); x.arc(W / 2, cy, rad, 0, Math.PI * 2); x.clip(); x.drawImage(logo, W / 2 - rad, cy - rad, rad * 2, rad * 2); x.restore(); }
    x.lineWidth = 10; x.strokeStyle = th.accent; x.beginPath(); x.arc(W / 2, cy, rad + 7, 0, Math.PI * 2); x.stroke();

    const winners = r.winners.filter((w) => w.status !== "dq");
    const alts = STORY.alts ? r.alternates.filter((a) => a.status === "alt") : [];
    let y = cy + rad + 96;
    // kicker
    x.fillStyle = th.kick; x.font = F.head(600, 40); setSpacing(x, "8px");
    x.fillText((winners.length > 1 ? L("storyKickerN") : L("storyKicker")).toUpperCase(), W / 2, y);
    setSpacing(x, "0px");
    // title (max 2 lines, shrinks to fit)
    const title = (r.title || "").toUpperCase();
    let tpx = 96, lines;
    for (;;) { x.font = F.head(700, tpx); lines = wrapLines(x, title, 920); if (lines.length <= 2 || tpx <= 56) break; tpx -= 4; }
    lines = lines.slice(0, 2);
    x.fillStyle = th.ink;
    y += 30;
    lines.forEach((ln) => { y += tpx * 1.02; x.fillText(ellipsize(x, ln, 940), W / 2, y); });
    // prize
    if (r.prize) { y += 92; fit(x, r.prize, 900, 78, 44, F.script); x.fillStyle = th.sub; x.fillText(r.prize, W / 2, y); }

    // winners block
    const top = y + 70, bottom = alts.length ? 1330 : 1450;
    const n = Math.min(winners.length, 10);
    const gap = n > 6 ? 16 : 26;
    const maxH = n === 1 ? 260 : n <= 3 ? 200 : n <= 6 ? 136 : 100;
    const h = Math.max(70, Math.min(maxH, (bottom - top - gap * (n - 1)) / Math.max(1, n)));
    const tw = 900, tx = (W - tw) / 2;
    let ty = top + Math.max(0, (bottom - top - (h * n + gap * (n - 1))) / 2);
    winners.slice(0, n).forEach((w, i) => {
      x.save(); x.shadowColor = "rgba(0,0,0,0.35)"; x.shadowBlur = 40; x.shadowOffsetY = 14;
      x.drawImage(ticket(th, tw, h, h >= 120), tx, ty); x.restore();
      const br = Math.min(h * 0.32, 66), bx = tx + 40 + br, by = ty + h / 2;
      x.fillStyle = th.accent; x.beginPath(); x.arc(bx, by, br, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#fff"; x.textAlign = "center"; x.font = F.head(700, Math.round(br * 1.05));
      x.fillText(String(i + 1), bx, by + br * 0.37);
      x.textAlign = "left";
      const nx = bx + br + 30, nw = tx + tw - 40 - nx;
      const showC = n <= 3 && w.comment && $("#dShowC").checked;
      const npx = fit(x, "@" + w.user, nw, n === 1 ? 92 : n <= 3 ? 70 : n <= 6 ? 54 : 42, 28, (p) => F.head(700, p));
      x.fillStyle = th.cardInk; x.font = F.head(700, npx);
      x.fillText("@" + w.user, nx, showC ? by - 4 : by + npx * 0.36);
      if (showC) { x.font = F.body(500, n === 1 ? 32 : 27); x.fillStyle = th.cardSub; x.fillText(ellipsize(x, "“" + w.comment + "”", nw), nx, by + (n === 1 ? 48 : 40)); }
      x.textAlign = "center";
      ty += h + gap;
    });
    if (winners.length > n) { x.font = F.body(600, 30); x.fillStyle = th.muted; x.fillText(`+${winners.length - n}`, W / 2, ty + 20); }
    // alternates
    if (alts.length) {
      let ay = 1400;
      x.font = F.head(600, 34); x.fillStyle = th.kick; setSpacing(x, "6px"); x.fillText(L("storyAltL").toUpperCase(), W / 2, ay); setSpacing(x, "0px");
      const txt = alts.slice(0, 6).map((a, i) => `${i + 1}. @${a.user}`).join("   ");
      ay += 56; fit(x, txt, 960, 38, 22, (p) => F.body(600, p)); x.fillStyle = th.ink; x.fillText(txt, W / 2, ay);
    }
    // footer (kept above Instagram's bottom UI)
    x.textAlign = "center";
    x.fillStyle = th.sub; fit(x, L("storyCongrats"), 900, 76, 40, F.script); x.fillText(L("storyCongrats"), W / 2, 1560);
    const handle = r.host ? "@" + r.host : (BRAND.name || "");
    const date = new Date(r.date).toLocaleDateString(r.lang || lang, { day: "numeric", month: "long", year: "numeric" });
    x.font = F.head(600, 38); x.fillStyle = th.ink; x.fillText(ellipsize(x, `${handle}  ·  ${date}`, 960), W / 2, 1628);
    x.font = F.body(500, 26); x.fillStyle = th.muted; x.fillText(`${L("storyFair", { id: r.id })}  ·  ${L("storyDm")}`, W / 2, 1674);
    return new Promise((res) => cv.toBlob((b) => res(b), "image/png"));
  }
  function queueStory() {
    clearTimeout(STORY.timer);
    STORY.timer = setTimeout(renderStory, 60);
  }
  async function renderStory() {
    if (!S.result || !$("#storyImg")) return;
    const seq = ++STORY.seq;
    $("#storyFrame").classList.add("loading");
    try {
      const blob = await drawStory();
      if (seq !== STORY.seq || !blob) return;
      if (STORY.url) URL.revokeObjectURL(STORY.url);
      STORY.blob = blob; STORY.url = URL.createObjectURL(blob);
      $("#storyImg").src = STORY.url;
    } catch (e) { console.warn(e); toast(t("storyErr"), "err"); }
    finally { if (seq === STORY.seq) $("#storyFrame").classList.remove("loading"); }
  }
  const storyName = () => `elcejas-giveaway-${S.result ? S.result.id : "story"}.png`;
  function downloadStory() {
    if (!STORY.blob) return;
    const a = document.createElement("a");
    a.href = STORY.url; a.download = storyName();
    document.body.appendChild(a); a.click(); a.remove();
  }
  const canShareFiles = () => {
    try { return !!(navigator.canShare && navigator.share && navigator.canShare({ files: [new File([new Blob(["x"])], "a.png", { type: "image/png" })] })); } catch { return false; }
  };
  async function shareStory() {
    if (!STORY.blob) return;
    const file = new File([STORY.blob], storyName(), { type: "image/png" });
    if (canShareFiles()) {
      try { await navigator.share({ files: [file], title: S.result.title }); }
      catch (e) { if (e && e.name !== "AbortError") downloadStory(); }
    } else downloadStory();
  }

  /* ---------------- history ---------------- */
  function saveHistory(r) {
    const h = store.get("ec_history", []).filter((x) => x.id !== r.id);
    h.unshift(r);
    store.set("ec_history", h.slice(0, 25));
  }
  function openHistory() {
    const h = store.get("ec_history", []);
    $("#histList").innerHTML = h.length ? h.map((r, i) => `<button class="hist" type="button" data-h="${i}">${ico("trophy")}<div class="grow"><b>${esc(r.title)}</b><div class="small dim">${esc(new Date(r.date).toLocaleString(lang))} · ${r.winners.map((w) => "@" + esc(w.user)).join(", ")}</div></div>${ico("right", "sm")}</button>`).join("") : `<p class="empty">${esc(t("histEmpty"))}</p>`;
    const d = $("#histDlg"); if (d.showModal) d.showModal();
  }

  /* ---------------- reset ---------------- */
  async function newGiveaway() {
    if (!(await ask(t("confirmNew"), t("yes")))) return;
    S.comments = []; S.source = null; S.calc = null; S.result = null; S.post = null;
    $("#loadCard").classList.add("hidden");
    renderPosts();
    go(1);
  }

  /* ---------------- events ---------------- */
  function bind() {
    $("#langBtn").addEventListener("click", () => {
      lang = lang === "es" ? "en" : "es"; store.set("ec_lang", lang); applyLang();
      if (S.calc) recalc();
      if (S.step === 3) renderDrawSetup();
      if (S.step === 4) renderCert();
      renderNav();
    });
    $("#brandLink").addEventListener("click", (e) => { e.preventDefault(); go(1); });
    $("#histBtn").addEventListener("click", openHistory);
    $("#histClose").addEventListener("click", () => $("#histDlg").close());
    $("#histList").addEventListener("click", (e) => {
      const b = e.target.closest("[data-h]"); if (!b) return;
      S.result = store.get("ec_history", [])[+b.dataset.h];
      $("#histDlg").close(); go(4);
    });
    $("#steps").addEventListener("click", (e) => { const b = e.target.closest("[data-go]"); if (b) go(+b.dataset.go); });
    $("#navBack").addEventListener("click", () => go(S.step - 1));
    $("#navNext").addEventListener("click", () => {
      if (S.step === 3) startDraw();
      else if (S.step === 4) newGiveaway();
      else go(S.step + 1);
    });

    $("#srcSeg").addEventListener("click", (e) => {
      const b = e.target.closest("[data-src]"); if (!b) return;
      S.src = b.dataset.src;
      $$("#srcSeg button").forEach((x) => x.classList.toggle("on", x === b));
      $("#srcApi").classList.toggle("hidden", S.src !== "api");
      $("#srcPaste").classList.toggle("hidden", S.src !== "paste");
      $("#srcAs").classList.toggle("hidden", S.src !== "as");
      $("#srcDemo").classList.toggle("hidden", S.src !== "demo");
    });
    $("#tokShow").addEventListener("click", () => { const i = $("#tok"); i.type = i.type === "password" ? "text" : "password"; });
    $("#tok").addEventListener("keydown", (e) => { if (e.key === "Enter") connect(); });
    $("#btnConnect").addEventListener("click", connect);
    $("#btnDisconnect").addEventListener("click", disconnect);
    $("#acctSel").addEventListener("change", (e) => pickAccount(+e.target.value));
    $("#btnMore").addEventListener("click", () => loadMedia(true));
    $("#btnFind").addEventListener("click", findPost);
    $("#postUrl").addEventListener("keydown", (e) => { if (e.key === "Enter") findPost(); });
    $("#posts").addEventListener("click", (e) => { const b = e.target.closest("[data-i]"); if (b) choosePost(S.media[+b.dataset.i]); });
    $("#btnLoad").addEventListener("click", loadComments);
    $("#btnPaste").addEventListener("click", usePaste);
    $("#btnAs").addEventListener("click", loadAs);
    $("#asKey").addEventListener("keydown", (e) => { if (e.key === "Enter") loadAs(); });
    $("#asShow").addEventListener("click", () => { const i = $("#asKey"); i.type = i.type === "password" ? "text" : "password"; });
    $("#asList").addEventListener("click", (e) => { const b = e.target.closest("[data-as]"); if (b) openAs(+b.dataset.as); });
    $("#btnAsRawCopy").addEventListener("click", () => copyText($("#asRaw").textContent));
    $("#csvFile").addEventListener("change", async (e) => { const f = e.target.files[0]; if (f) { $("#pasteTxt").value = await f.text(); usePaste(); } e.target.value = ""; });
    $("#btnDemo").addEventListener("click", demo);

    // rules
    ["#rMentions", "#rCap", "#rKw", "#rDeadline", "#rExclude"].forEach((s) => $(s).addEventListener("input", recalc));
    ["#rUnique", "#rReplies", "#rHost"].forEach((s) => $(s).addEventListener("change", recalc));
    $("#modeSeg").addEventListener("click", (e) => {
      const b = e.target.closest("[data-mode]"); if (!b) return;
      S.rules.mode = b.dataset.mode;
      $$("#modeSeg button").forEach((x) => x.classList.toggle("on", x === b));
      recalc();
    });
    $("#listSeg").addEventListener("click", (e) => {
      const b = e.target.closest("[data-list]"); if (!b) return;
      S.list = b.dataset.list;
      $$("#listSeg button").forEach((x) => x.classList.toggle("on", x === b));
      renderTable();
    });
    $("#listQ").addEventListener("input", () => S.calc && renderTable());
    $("#btnCsvAll").addEventListener("click", exportParticipants);

    // steppers
    document.addEventListener("click", (e) => {
      const b = e.target.closest(".stepper button"); if (!b) return;
      const inp = b.parentElement.querySelector("input");
      const v = (parseInt(inp.value, 10) || 0) + (+b.dataset.d);
      inp.value = Math.max(+inp.min, Math.min(+inp.max, v));
      inp.dispatchEvent(new Event("input", { bubbles: true }));
    });

    // draw
    ["#dTitle", "#dPrize", "#dWinners", "#dAlts", "#dCount"].forEach((s) => $(s).addEventListener("input", renderDrawSetup));
    ["#dSound", "#dShowC"].forEach((s) => $(s).addEventListener("change", renderDrawSetup));
    $("#btnStart").addEventListener("click", startDraw);
    $("#stage").addEventListener("click", onStageClick);
    $("#stageX").addEventListener("click", () => { closeStage(); if (S.result) go(4); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#stage").classList.contains("hidden")) { closeStage(); if (S.result) go(4); } });

    // results
    $("#certWrap").addEventListener("click", onCertClick);
    $("#btnCopy").addEventListener("click", () => S.result && copyText(resultText()));
    $("#btnCsvWin").addEventListener("click", exportWinners);
    $("#btnPrint").addEventListener("click", () => window.print());
    $("#btnNew").addEventListener("click", newGiveaway);
    $("#storyStyle").addEventListener("click", (e) => {
      const b = e.target.closest("[data-style]"); if (!b) return;
      STORY.style = b.dataset.style; store.set("ec_story_style", STORY.style);
      $$("#storyStyle button").forEach((x) => x.classList.toggle("on", x === b));
      queueStory();
    });
    $("#storyAlts").addEventListener("change", (e) => { STORY.alts = e.target.checked; store.set("ec_story_alts", STORY.alts); queueStory(); });
    $("#btnStoryDl").addEventListener("click", downloadStory);
    let renameT = 0;
    const rename = () => {
      if (!S.result) return;
      S.result.title = $("#rsTitle").value.trim() || t("dTitlePh");
      S.result.prize = $("#rsPrize").value.trim();
      $("#dTitle").value = $("#rsTitle").value; $("#dPrize").value = $("#rsPrize").value;
      clearTimeout(renameT);
      renameT = setTimeout(() => { saveHistory(S.result); renderCert(); }, 180);
    };
    $("#rsTitle").addEventListener("input", rename);
    $("#rsPrize").addEventListener("input", rename);
    $("#btnStoryShare").addEventListener("click", shareStory);
    $("#btnStoryJump").addEventListener("click", () => $("#storyCard").scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  /* ---------------- init ---------------- */
  function init() {
    if (BRAND.name) $("#brandName").textContent = BRAND.name;
    if (BRAND.logo) $$("img[src='assets/logo.jpg']").forEach((i) => { i.src = BRAND.logo; });
    const askey = store.get("ec_askey", "");
    if (askey) { $("#asKey").value = askey; $("#asRemember").checked = true; }
    const saved = store.get("ec_token", "");
    if (saved) { $("#tok").value = saved; $("#tokRemember").checked = true; }
    const d = store.get("ec_draw", null);
    if (d) {
      $("#dTitle").value = d.title || ""; $("#dPrize").value = d.prize || "";
      $("#dWinners").value = d.w || 1; $("#dAlts").value = d.a ?? 2; $("#dCount").value = d.c ?? 3;
      $("#dSound").checked = d.snd !== false; $("#dShowC").checked = d.sc !== false;
    }
    $("#pasteHost").placeholder = BRAND.instagram || "";
    $("#storyAlts").checked = !!STORY.alts;
    $$("#storyStyle button").forEach((x) => x.classList.toggle("on", x.dataset.style === STORY.style));
    if (canShareFiles()) $("#btnStoryShare").classList.remove("hidden");
    applyLang(); bind(); renderNav();
  }
  init();

  // exposed for automated tests only
  window.__giveaway = { sha256, makeRng, parseComments, findEntries, computeEntries, state: S };
})();
