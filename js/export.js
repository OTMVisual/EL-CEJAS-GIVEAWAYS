/* El Cejas Comment Exporter — Instagram comments → CSV.
   Collected with the in-browser Auto-collector, or converted from files of open-source tools such as Instaloader. MIT licensed. */
(() => {
  "use strict";
  const C = window.APP_CONFIG || {};
  const BRAND = C.brand || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ico = (n, cls = "") => `<svg class="i ${cls}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch { /* storage unavailable */ } }
  };
  const USER_RE = /^[a-z0-9._]{1,30}$/;
  const cleanUser = (u) => String(u || "").trim().replace(/^@/, "").replace(/^https?:\/\/(www\.)?instagram\.com\/(_u\/)?/i, "").replace(/\/.*$/, "").toLowerCase();

  /* ---------- text ---------- */
  const TXT = {
    en: {
      sub: "Comment exporter", toGiveaway: "Giveaways", h: "Export Instagram comments to CSV", p: "Collect every comment from any Instagram post, thousands at a time, and download clean spreadsheets.", mFile: "Convert a file", mCol: "Auto-collector",
      recTag: "Recommended", extH: "Chrome / Edge extension", e1: "Download and unzip", e1s: "Download the extension and unzip it. You get a folder called elcejas-collector-extension.", extDl: "Download extension",
      e2: "Add it to Chrome", e2s: "Open chrome://extensions (Edge: edge://extensions), turn on Developer mode (top right), click Load unpacked and choose that folder.",
      e3: "Open your post", e3s: "On instagram.com, open the post or reel. A red \"Collect comments\" button appears at the bottom left.",
      e4: "Click it and download", e4s: "The El Cejas panel collects every comment and reply. When it says Done, press Download CSV and drop the file in the giveaway tool.",
      bmkH: "Other option: bookmark", bmkP: "Drag this button to your bookmarks bar, open the Instagram post, then click the bookmark. If nothing happens, your browser is blocking bookmark scripts on Instagram: use the extension or the console instead.",
      phoneNote: "Use a computer. On phones, Instagram's website hides most comments behind the app, so the collector can't reach them.",
      colH: "Auto-collector: get every comment from any post", colP: "Runs on instagram.com in your own browser. It keeps pressing ⊕ (load more) and \"View replies\" until every comment is showing, then gives you a CSV.",
      c1: "Install it once", c1s: "Drag this button to your bookmarks bar (Chrome, Edge or Safari on a computer):", bmk: "El Cejas Collector", copyScript: "Copy script", c1h: "Bookmarks bar hidden? Chrome: Ctrl/Cmd + Shift + B. Safari: View → Show Favorites Bar.",
      c2: "Open the post", c2s: "Log in to instagram.com and open the post or reel link, for example instagram.com/p/…", c3: "Click the bookmark", c3s: "A small El Cejas panel appears and starts collecting. Keep the tab open. 400 comments take about 1–3 minutes.",
      c4: "Download the CSV", c4s: "When it says Done, press Download CSV, then drop the file in \"Convert a file\" here (or upload it in the giveaway tool).",
      colAlt: "Other option: paste a script (Safari, Firefox, any browser)", alt1: "Chrome / Edge: on the Instagram post press F12 (Mac: Cmd + Option + J), open Console, paste the script and press Enter.", alt2: "Safari: Settings → Advanced → turn on \"Show features for web developers\", then Develop → Show JavaScript Console, paste and press Enter.", alt3: "If the browser asks you to type \"allow pasting\", type it and paste again.",
      colWarn: "This clicks Instagram's page for you, so use it on your own giveaway posts and not nonstop. It pauses randomly between clicks to behave like a person. If Instagram changes its page design, it may need an update.",
      bmkTip: "Drag this button to your bookmarks bar. Clicking it here does nothing.", scriptCopied: "Script copied. Paste it in the Console on the Instagram post.", pasteL: "Or paste copied CSV / JSON", convert: "Convert",
      fileH: "Convert comments from another tool", fileP: "Works with Instaloader's *_comments.json, most JSON comment exports, and CSV files.", dropB: "Drop files here", dropS: "or tap to choose · JSON or CSV · several files are merged",
      howH: "Using Instaloader (open source)", how1: "Install Python, then run: pip install instaloader", how2: "Run: instaloader --login YOUR_USERNAME --comments --no-pictures --no-videos -- -SHORTCODE (the code after /p/ in the post link).", how3: "Upload the file ending in _comments.json from the folder it creates.", how4: "Heads-up: scrapers log in as you and Instagram may limit or flag the account. The Instagram API tab is the safe option.",
      resH: "Your data", sepL: "Separator", dupL: "Comments file", dupAll: "Every comment", dupFirst: "First comment per user only",
      dlC: "Comments CSV", dlCs: "Every comment with user, text, tags, likes, date and link", dlU: "Unique users CSV", dlUs: "One row per person with comment and tag counts", dlG: "Giveaway CSV", dlGs: "username, comment, date (works with the giveaway tool and AppSorteos-style imports)", dlJs: "Full raw data for developers",
      use: "Run a giveaway with these comments", foot: "Open source (MIT). Everything runs in your browser; comments are never uploaded anywhere.",
      stC: "comments", stU: "unique users", stR: "replies", stP: "posts", resSub: "Source: {s}", srcFile: "{n} file(s)",
      thUser: "Username", thText: "Comment", thTags: "Tags", thDate: "Date", showing: "Showing {a} of {b}",
      fileOk: "{c} comments read from {n} file(s).", fileNone: "No comments found in that file. It needs usernames and comment text.",
      saved: "Opening the giveaway tool…", tooBig: "Too many comments to pass along automatically. Download the Giveaway CSV and upload it in the giveaway tool under Paste / CSV."
    },
    es: {
      sub: "Exportador de comentarios", toGiveaway: "Sorteos", h: "Exporta comentarios de Instagram a CSV", p: "Recolecta todos los comentarios de cualquier publicación de Instagram, miles a la vez, en hojas de cálculo limpias.", mFile: "Convertir archivo", mCol: "Recolector automático",
      recTag: "Recomendado", extH: "Extensión para Chrome / Edge", e1: "Descarga y descomprime", e1s: "Descarga la extensión y descomprímela. Tendrás una carpeta llamada elcejas-collector-extension.", extDl: "Descargar extensión",
      e2: "Agrégala a Chrome", e2s: "Abre chrome://extensions (Edge: edge://extensions), activa el Modo de desarrollador (arriba a la derecha), toca Cargar descomprimida y elige esa carpeta.",
      e3: "Abre tu publicación", e3s: "En instagram.com abre la publicación o reel. Aparece un botón rojo \"Recolectar comentarios\" abajo a la izquierda.",
      e4: "Tócalo y descarga", e4s: "El panel de El Cejas recolecta todos los comentarios y respuestas. Cuando diga Done, presiona Download CSV y suelta el archivo en el sorteo.",
      bmkH: "Otra opción: marcador", bmkP: "Arrastra este botón a tu barra de marcadores, abre la publicación y toca el marcador. Si no pasa nada, tu navegador bloquea los marcadores en Instagram: usa la extensión o la consola.",
      phoneNote: "Usa una computadora. En el teléfono, la web de Instagram esconde casi todos los comentarios detrás de la app y el recolector no los alcanza.",
      colH: "Recolector automático: todos los comentarios de cualquier publicación", colP: "Corre en instagram.com en tu propio navegador. Presiona ⊕ (cargar más) y \"Ver respuestas\" hasta mostrar todos los comentarios y te da un CSV.",
      c1: "Instálalo una vez", c1s: "Arrastra este botón a tu barra de marcadores (Chrome, Edge o Safari en computadora):", bmk: "Recolector El Cejas", copyScript: "Copiar script", c1h: "¿No ves la barra? Chrome: Ctrl/Cmd + Shift + B. Safari: Visualización → Mostrar barra de favoritos.",
      c2: "Abre la publicación", c2s: "Inicia sesión en instagram.com y abre el enlace de la publicación o reel, por ejemplo instagram.com/p/…", c3: "Toca el marcador", c3s: "Aparece un panel de El Cejas y empieza a recolectar. Deja la pestaña abierta. 400 comentarios tardan de 1 a 3 minutos.",
      c4: "Descarga el CSV", c4s: "Cuando diga Done, presiona Download CSV y suelta el archivo en \"Convertir archivo\" aquí (o súbelo en el sorteo).",
      colAlt: "Otra opción: pegar un script (Safari, Firefox, cualquier navegador)", alt1: "Chrome / Edge: en la publicación presiona F12 (Mac: Cmd + Option + J), abre Console, pega el script y presiona Enter.", alt2: "Safari: Ajustes → Avanzado → activa \"Mostrar funciones para desarrolladores web\", luego Desarrollo → Mostrar consola JavaScript, pega y presiona Enter.", alt3: "Si el navegador pide escribir \"allow pasting\", escríbelo y vuelve a pegar.",
      colWarn: "Esto hace clics en la página de Instagram por ti; úsalo en tus propios sorteos y no sin parar. Hace pausas al azar para comportarse como una persona. Si Instagram cambia su diseño, puede necesitar una actualización.",
      bmkTip: "Arrastra este botón a tu barra de marcadores. Tocarlo aquí no hace nada.", scriptCopied: "Script copiado. Pégalo en la Consola en la publicación de Instagram.", pasteL: "O pega CSV / JSON copiado", convert: "Convertir",
      fileH: "Convierte comentarios de otra herramienta", fileP: "Funciona con *_comments.json de Instaloader, la mayoría de exportaciones JSON y archivos CSV.", dropB: "Suelta archivos aquí", dropS: "o toca para elegir · JSON o CSV · se combinan varios archivos",
      howH: "Usar Instaloader (código abierto)", how1: "Instala Python y ejecuta: pip install instaloader", how2: "Ejecuta: instaloader --login TU_USUARIO --comments --no-pictures --no-videos -- -CODIGO (el código después de /p/ en el enlace).", how3: "Sube el archivo que termina en _comments.json de la carpeta que crea.", how4: "Ojo: los scrapers inician sesión como tú e Instagram puede limitar o marcar la cuenta. La pestaña API de Instagram es la opción segura.",
      resH: "Tus datos", sepL: "Separador", dupL: "Archivo de comentarios", dupAll: "Todos los comentarios", dupFirst: "Solo el primer comentario de cada usuario",
      dlC: "CSV de comentarios", dlCs: "Cada comentario con usuario, texto, etiquetas, likes, fecha y enlace", dlU: "CSV de usuarios únicos", dlUs: "Una fila por persona con conteo de comentarios y etiquetas", dlG: "CSV para sorteo", dlGs: "usuario, comentario, fecha (sirve para el sorteo e importaciones tipo AppSorteos)", dlJs: "Datos completos para desarrolladores",
      use: "Hacer un sorteo con estos comentarios", foot: "Código abierto (MIT). Todo corre en tu navegador; los comentarios nunca se suben a ningún lado.",
      stC: "comentarios", stU: "usuarios únicos", stR: "respuestas", stP: "publicaciones", resSub: "Fuente: {s}", srcFile: "{n} archivo(s)",
      thUser: "Usuario", thText: "Comentario", thTags: "Etiquetas", thDate: "Fecha", showing: "Mostrando {a} de {b}",
      fileOk: "Se leyeron {c} comentarios de {n} archivo(s).", fileNone: "No se encontraron comentarios. El archivo necesita usuarios y texto.",
      saved: "Abriendo el sorteo…", tooBig: "Son demasiados comentarios para pasarlos automáticamente. Descarga el CSV para sorteo y súbelo en el sorteo en Pegar / CSV."
    }
  };
  let lang = store.get("ec_lang", null) || ((navigator.language || "en").toLowerCase().startsWith("es") ? "es" : "en");
  const t = (k, v) => { let s = (TXT[lang] && TXT[lang][k]) ?? TXT.en[k] ?? k; if (v) for (const [a, b] of Object.entries(v)) s = s.split("{" + a + "}").join(b); return s; };
  const fmt = (n) => Number(n || 0).toLocaleString(lang === "es" ? "es-MX" : "en-US");
  function applyLang() {
    document.documentElement.lang = lang;
    $$("[data-x]").forEach((el) => { el.textContent = t(el.dataset.x); });
    $("#langLbl").textContent = lang === "es" ? "EN" : "ES";
    document.title = `${BRAND.name || "El Cejas"} · ${t("sub")}`;
  }

  /* ---------- UI helpers ---------- */
  function toast(msg, kind = "") {
    const el = document.createElement("div");
    el.className = "toast " + kind;
    el.innerHTML = ico(kind === "err" ? "info" : "check") + `<span>${esc(msg)}</span>`;
    $("#toasts").appendChild(el);
    setTimeout(() => el.remove(), 4200);
  }
  const note = (kind, html) => `<div class="note ${kind}">${ico(kind === "ok" ? "check" : "info")}<div>${html}</div></div>`;

  /* ---------- state ---------- */
  const S = { rows: new Map(), source: "" };

  /* ---------- rows ---------- */
  const MENTION = /@([A-Za-z0-9._]{1,30})/g, HASH = /#([\p{L}\p{N}_]+)/gu;
  function makeRow(c, post, parent) {
    const text = String(c.text || "");
    const user = cleanUser(c.username || (c.from && c.from.username) || (c.owner && c.owner.username) || c.user || "");
    let ts = c.timestamp || c.created_at || c.date || null;
    if (typeof ts === "number") ts = new Date(ts * (ts < 1e12 ? 1000 : 1)).toISOString();
    return {
      post_id: post.id || "", post_url: post.permalink || "", comment_id: String(c.id || ""), parent_id: parent || "",
      username: user, text, mentions: [...new Set([...text.matchAll(MENTION)].map((m) => m[1].replace(/\.+$/, "").toLowerCase()))],
      hashtags: [...new Set([...text.matchAll(HASH)].map((m) => m[1].toLowerCase()))],
      likes: Number(c.like_count ?? c.likes_count ?? c.likes ?? 0) || 0, ts: ts ? String(ts) : "", reply: !!parent
    };
  }
  function addRow(r) {
    if (!r.username || !USER_RE.test(r.username)) return;
    const key = r.comment_id || `${r.username}|${r.ts}|${r.text}`;
    if (!S.rows.has(key)) S.rows.set(key, r);
  }

  /* ---------- convert files (Instaloader, JSON, CSV) ---------- */
  function parseCsv(text) {
    const rows = []; let row = [], cell = "", q = false;
    const first = text.split(/\r?\n/)[0] || "";
    const sep = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ";" : first.includes("\t") ? "\t" : ",";
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
      else if (ch === '"') q = true;
      else if (ch === sep) { row.push(cell); cell = ""; }
      else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
      else cell += ch;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows.filter((r) => r.some((x) => x.trim()));
  }
  function fromJson(data, name) {
    const post = { id: "", permalink: "" };
    const m = name.match(/([A-Za-z0-9_-]{8,14})_comments/);
    if (m) post.permalink = `https://www.instagram.com/p/${m[1]}/`;
    let n = 0;
    const isComment = (o) => o && typeof o === "object" && (o.text != null || o.comment != null) && (o.owner || o.username || o.user || o.from || o.author);
    const walk = (v, parent) => {
      if (Array.isArray(v)) { v.forEach((x) => walk(x, parent)); return; }
      if (!v || typeof v !== "object") return;
      if (isComment(v)) {
        const c = { ...v, text: v.text ?? v.comment, username: v.username || (v.owner && v.owner.username) || (v.from && v.from.username) || (v.author && (v.author.username || v.author)) || (typeof v.user === "object" ? v.user.username : v.user) };
        const before = S.rows.size; addRow(makeRow(c, post, parent)); n += S.rows.size - before;
        ["answers", "replies", "children"].forEach((k) => { const a = v[k] && (Array.isArray(v[k]) ? v[k] : v[k].data); if (Array.isArray(a)) walk(a, String(v.id || "")); });
        return;
      }
      Object.values(v).forEach((x) => walk(x, parent));
    };
    walk(data, null);
    return n;
  }
  function fromCsv(text) {
    const rows = parseCsv(text); if (rows.length < 2) return 0;
    const h = rows.shift().map((x) => x.trim().toLowerCase());
    const col = (re) => h.findIndex((x) => re.test(x));
    const ui = col(/^(user(name)?|usuario|owner|author|handle|name|nombre)/), ti = col(/text|comment|coment|mensaje/), di = col(/date|time|fecha|timestamp|created/), pi = col(/post.?url|permalink|link/), li = col(/like/);
    if (ui < 0) return 0;
    let n = 0;
    rows.forEach((r, i) => {
      const before = S.rows.size;
      addRow(makeRow({ id: "csv" + i + "_" + r[ui], username: r[ui], text: ti >= 0 ? r[ti] : "", timestamp: di >= 0 ? r[di] : "", like_count: li >= 0 ? r[li] : 0 }, { permalink: pi >= 0 ? r[pi] : "" }, null));
      n += S.rows.size - before;
    });
    return n;
  }
  async function convert(files) {
    S.rows.clear(); let n = 0;
    for (const f of files) {
      const text = await f.text();
      const s = text.trim();
      if (s.startsWith("{") || s.startsWith("[")) { try { n += fromJson(JSON.parse(s), f.name); continue; } catch { /* not JSON, try CSV */ } }
      n += fromCsv(text);
    }
    S.source = t("srcFile", { n: files.length });
    $("#fileMsg").innerHTML = n ? note("ok", esc(t("fileOk", { c: fmt(S.rows.size), n: files.length }))) : note("err", esc(t("fileNone")));
    renderResults();
  }

  /* ---------- outputs ---------- */
  const rowsAll = () => [...S.rows.values()].sort((a, b) => (a.post_id + a.ts).localeCompare(b.post_id + b.ts));
  function users() {
    const map = new Map();
    for (const r of rowsAll()) {
      let u = map.get(r.username);
      if (!u) { u = { username: r.username, comments: 0, replies: 0, mentions: 0, uniq: new Set(), first: r.ts, last: r.ts, firstText: r.text, likes: 0 }; map.set(r.username, u); }
      u.comments++; if (r.reply) u.replies++;
      u.mentions += r.mentions.length; r.mentions.forEach((m) => u.uniq.add(m)); u.likes += r.likes;
      if (r.ts && (!u.first || r.ts < u.first)) { u.first = r.ts; u.firstText = r.text; }
      if (r.ts && r.ts > u.last) u.last = r.ts;
    }
    return [...map.values()].sort((a, b) => b.comments - a.comments || a.username.localeCompare(b.username));
  }
  const cell = (v, sep) => { const s = String(v ?? ""); return s.includes(sep) || /["\n\r]/.test(s) || /^[=+\-@]/.test(s) ? `"${(/^[=+\-@]/.test(s) ? "'" : "") + s.replace(/"/g, '""')}"` : s; };
  const toCsv = (rows, sep) => rows.map((r) => r.map((v) => cell(v, sep)).join(sep)).join("\r\n");
  const stamp = () => new Date().toLocaleDateString("en-CA");
  function save(name, text, type = "text/csv;charset=utf-8") {
    const blob = new Blob([type.startsWith("text/csv") ? "﻿" + text : text], { type });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }
  const localTime = (ts) => { const d = new Date(ts); return ts && !isNaN(d) ? d.toLocaleString(lang === "es" ? "es-MX" : "en-US") : ""; };
  function dlComments() {
    const sep = $("#sep").value; let list = rowsAll();
    if ($("#dedupe").value === "first") { const seen = new Set(); list = list.filter((r) => !seen.has(r.username) && seen.add(r.username)); }
    const rows = [["username", "profile_url", "comment", "mentions", "mention_count", "hashtags", "likes", "is_reply", "comment_id", "parent_id", "timestamp_utc", "date_local", "post_url", "post_id"]];
    list.forEach((r) => rows.push([r.username, `https://www.instagram.com/${r.username}/`, r.text, r.mentions.map((m) => "@" + m).join(" "), r.mentions.length, r.hashtags.map((h) => "#" + h).join(" "), r.likes, r.reply ? "yes" : "no", r.comment_id, r.parent_id, r.ts, localTime(r.ts), r.post_url, r.post_id]));
    save(`instagram-comments-${stamp()}.csv`, toCsv(rows, sep));
  }
  function dlUsers() {
    const sep = $("#sep").value;
    const rows = [["username", "profile_url", "comments", "replies", "total_tags", "unique_friends_tagged", "likes_received", "first_comment_utc", "last_comment_utc", "first_comment"]];
    users().forEach((u) => rows.push([u.username, `https://www.instagram.com/${u.username}/`, u.comments, u.replies, u.mentions, u.uniq.size, u.likes, u.first, u.last, u.firstText]));
    save(`instagram-users-${stamp()}.csv`, toCsv(rows, sep));
  }
  function dlGive() {
    const sep = $("#sep").value;
    const rows = [["username", "comment", "date"]];
    rowsAll().forEach((r) => rows.push([r.username, r.text, r.ts]));
    save(`giveaway-entries-${stamp()}.csv`, toCsv(rows, sep));
  }
  function dlJson() { save(`instagram-comments-${stamp()}.json`, JSON.stringify(rowsAll(), null, 2), "application/json"); }
  function useInGiveaway() {
    const data = { host: BRAND.instagram || "", permalink: (rowsAll()[0] || {}).post_url || "", comments: rowsAll().map((r) => ({ id: r.comment_id, user: r.username, text: r.text, ts: r.ts || null, likes: r.likes, reply: r.reply })) };
    if (!store.set("ec_import", data)) { toast(t("tooBig"), "err"); return; }
    toast(t("saved"), "ok");
    location.href = "index.html#import";
  }

  /* ---------- results view ---------- */
  function renderResults() {
    const all = rowsAll();
    $("#resCard").classList.toggle("hidden", !all.length);
    if (!all.length) return;
    const us = new Set(all.map((r) => r.username)).size, rep = all.filter((r) => r.reply).length, posts = new Set(all.map((r) => r.post_id || r.post_url)).size;
    $("#stats").innerHTML = [["chat", all.length, "stC", "hl"], ["users", us, "stU"], ["chat", rep, "stR"], ["table", posts, "stP"]].map(([i, v, k, cl]) => `<div class="stat ${cl || ""}"><b>${fmt(v)}</b><span>${ico(i, "sm")}${esc(t(k))}</span></div>`).join("");
    $("#resSub").textContent = t("resSub", { s: S.source });
    renderTable();
  }
  function renderTable() {
    const q = $("#q").value.trim().toLowerCase();
    const all = rowsAll();
    const list = q ? all.filter((r) => r.username.includes(q.replace(/^@/, "")) || r.text.toLowerCase().includes(q)) : all;
    const LIMIT = 300;
    $("#tbl").innerHTML = `<thead><tr><th>${esc(t("thUser"))}</th><th>${esc(t("thText"))}</th><th class="num">${esc(t("thTags"))}</th><th>${esc(t("thDate"))}</th></tr></thead><tbody>` +
      list.slice(0, LIMIT).map((r) => `<tr><td class="u">@${esc(r.username)}${r.reply ? ' <span class="tag">↳</span>' : ""}</td><td class="c">${esc(r.text)}</td><td class="num">${r.mentions.length}</td><td class="dim small">${esc(localTime(r.ts))}</td></tr>`).join("") + "</tbody>";
    $("#shown").textContent = t("showing", { a: fmt(Math.min(LIMIT, list.length)), b: fmt(list.length) });
    const hs = [...$("#tbl").tHead.rows[0].cells].map((c) => c.textContent);
    $$("#tbl tbody td").forEach((td) => { td.dataset.l = hs[td.cellIndex] || ""; });
  }

  /* ---------- events ---------- */
  function bind() {
    $("#langBtn").addEventListener("click", () => { lang = lang === "es" ? "en" : "es"; store.set("ec_lang", lang); applyLang(); renderResults(); });
    $("#modeSeg").addEventListener("click", (e) => {
      const b = e.target.closest("[data-mode]"); if (!b) return;
      $$("#modeSeg button").forEach((x) => x.classList.toggle("on", x === b));
      $("#modeFile").classList.toggle("hidden", b.dataset.mode !== "file");
      $("#modeCol").classList.toggle("hidden", b.dataset.mode !== "col");
    });
    const drop = $("#drop");
    $("#files").addEventListener("change", (e) => { if (e.target.files.length) convert([...e.target.files]); e.target.value = ""; });
    ["dragenter", "dragover"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("over"); }));
    ["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove("over"); }));
    drop.addEventListener("drop", (e) => { if (e.dataTransfer.files.length) convert([...e.dataTransfer.files]); });
    $("#dlComments").addEventListener("click", dlComments);
    $("#dlUsers").addEventListener("click", dlUsers);
    $("#dlGive").addEventListener("click", dlGive);
    $("#dlJson").addEventListener("click", dlJson);
    $("#btnUse").addEventListener("click", useInGiveaway);
    $("#q").addEventListener("input", renderTable);
    $("#bmk").addEventListener("click", (e) => { e.preventDefault(); toast(t("bmkTip")); });
    $("#btnCopyCol").addEventListener("click", async () => {
      const code = collectorSource();
      try { await navigator.clipboard.writeText(code); toast(t("scriptCopied"), "ok"); }
      catch { const ta = document.createElement("textarea"); ta.value = code; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); toast(t("scriptCopied"), "ok"); } catch { /* ignore */ } ta.remove(); }
    });
    $("#btnPasteConv").addEventListener("click", () => {
      const v = $("#pasteBox").value; if (!v.trim()) return;
      convert([new File([v], v.trim().startsWith("{") || v.trim().startsWith("[") ? "pasted.json" : "pasted.csv")]);
    });
    const sep = store.get("ec_sep", lang === "es" ? ";" : ",");
    $("#sep").value = sep;
    $("#sep").addEventListener("change", (e) => store.set("ec_sep", e.target.value));
  }

  const collectorSource = () => window.EC_CONSOLE_SCRIPT || "";
  if (window.EC_BOOKMARKLET) $("#bmk").setAttribute("href", window.EC_BOOKMARKLET);
  if (BRAND.name) $("#brandName").textContent = BRAND.name;
  applyLang(); bind();
  window.__exporter = { state: S, parseCsv, makeRow, users, rowsAll, toCsv };
})();
