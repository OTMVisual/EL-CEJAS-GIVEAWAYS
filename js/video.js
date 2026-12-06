/* El Cejas giveaway video — renders the draw as a 1080×1920 (9:16) MP4 for Instagram Stories.
   Frame-accurate: every frame is drawn on a canvas and encoded with WebCodecs (H.264 High profile, 30 fps,
   ~8 Mbps, keyframe every 15 frames, AAC 128 kbps 48 kHz stereo), muxed with mp4-muxer (MIT) with the
   index at the front of the file. Falls back to real-time recording on browsers without WebCodecs. MIT licensed. */
(() => {
  "use strict";
  const W = 1080, H = 1920, FPS = 30, BITRATE = 8_000_000, GOP = 15, SR = 48000;
  const MAX_SECONDS = 59;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const easeOutCubic = (k) => 1 - (1 - k) ** 3;
  const easeOutQuart = (k) => 1 - (1 - k) ** 4;
  const easeOutBack = (k) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * (k - 1) ** 3 + c1 * (k - 1) ** 2; };
  const F = { head: (w, px) => `${w} ${px}px Oswald, Impact, "Arial Narrow", sans-serif`, script: (px) => `${px}px Yellowtail, "Brush Script MT", cursive`, body: (w, px) => `${w} ${px}px Inter, system-ui, sans-serif` };
  const C = { ink: "#ffffff", sub: "#ffb3ba", kick: "#ffc94a", accent: "#d42a3a", card: "#ffffff", cardInk: "#111111", cardSub: "#666666", muted: "rgba(255,255,255,0.78)", conf: ["#d42a3a", "#ffffff", "#ffc94a", "#f0102a"] };

  function seeded(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    let s = (h >>> 0) % 2147483646 + 1;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  }
  function fit(x, text, maxW, size, min, font) {
    let px = size; x.font = font(px);
    while (px > min && x.measureText(text).width > maxW) { px -= 2; x.font = font(px); }
    return px;
  }
  function ellipsize(x, text, maxW) {
    if (x.measureText(text).width <= maxW) return text;
    let s = text;
    while (s.length > 1 && x.measureText(s + "…").width > maxW) s = s.slice(0, -1);
    return s + "…";
  }
  function wrap(x, text, maxW) {
    const words = String(text).split(/\s+/).filter(Boolean), lines = []; let line = "";
    for (const w of words) { const tst = line ? line + " " + w : w; if (x.measureText(tst).width > maxW && line) { lines.push(line); line = w; } else line = tst; }
    if (line) lines.push(line);
    return lines;
  }
  const spacing = (x, v) => { if ("letterSpacing" in x) x.letterSpacing = v; };

  /* ---------- timeline ---------- */
  function plan(r, opts) {
    const winners = r.winners.filter((w) => w.status !== "dq");
    const shown = winners.slice(0, 5);
    let intro = 1.6, outro = 3.4, spin = 3.2, reveal = 2.6;
    if (shown.length > 2) { spin = 2.4; reveal = 2.0; }
    let count = clamp(Math.round(opts.countdown ?? 5), 0, 30);
    const total = () => intro + count + shown.length * (spin + reveal) + outro;
    while (total() > MAX_SECONDS && count > 3) count--;
    const segs = [];
    let t = 0;
    segs.push({ type: "intro", a: t, b: (t += intro) });
    if (count) segs.push({ type: "count", a: t, b: (t += count), n: count });
    shown.forEach((w, i) => {
      segs.push({ type: "spin", a: t, b: (t += spin), i, w });
      segs.push({ type: "reveal", a: t, b: (t += reveal), i, w });
    });
    segs.push({ type: "outro", a: t, b: (t += outro) });
    return { segs, duration: t, winners, shown, count, trimmed: count < Math.round(opts.countdown ?? 5) };
  }

  /* ---------- drawing ---------- */
  function makeBackground(r) {
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const x = c.getContext("2d");
    const g = x.createLinearGradient(0, 0, 0, H);
    [[0, "#000000"], [0.36, "#100000"], [0.62, "#560002"], [0.86, "#c4000f"], [1, "#f30016"]].forEach(([o, col]) => g.addColorStop(o, col));
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    const rg = x.createRadialGradient(W / 2, H * 1.04, 40, W / 2, H * 1.04, H * 0.62);
    rg.addColorStop(0, "rgba(255,40,60,0.55)"); rg.addColorStop(1, "rgba(255,0,0,0)");
    x.fillStyle = rg; x.fillRect(0, 0, W, H);
    const rnd = seeded("bg" + r.id);
    for (let i = 0; i < 70; i++) {
      const band = rnd();
      const px = band < 0.6 ? rnd() * W : (rnd() < 0.5 ? rnd() * 70 : W - rnd() * 70);
      const py = band < 0.3 ? 30 + rnd() * 180 : band < 0.6 ? 1740 + rnd() * 160 : 260 + rnd() * 1400;
      x.save(); x.translate(px, py); x.rotate(rnd() * 6.283); x.globalAlpha = 0.35 + rnd() * 0.4;
      x.fillStyle = C.conf[i % C.conf.length]; x.fillRect(-10, -4, 20, 8); x.restore();
    }
    return c;
  }
  function drawLogo(x, logo, cx, cy, rad, alpha = 1) {
    if (rad <= 1) return;
    x.save(); x.globalAlpha = alpha;
    x.shadowColor = "rgba(240,16,42,0.7)"; x.shadowBlur = rad * 0.4;
    x.fillStyle = "#000"; x.beginPath(); x.arc(cx, cy, rad + rad * 0.08, 0, Math.PI * 2); x.fill();
    x.shadowBlur = 0;
    if (logo) { x.save(); x.beginPath(); x.arc(cx, cy, rad, 0, Math.PI * 2); x.clip(); x.drawImage(logo, cx - rad, cy - rad, rad * 2, rad * 2); x.restore(); }
    x.lineWidth = Math.max(4, rad * 0.066); x.strokeStyle = C.accent; x.beginPath(); x.arc(cx, cy, rad + rad * 0.045, 0, Math.PI * 2); x.stroke();
    x.restore();
  }
  function ticketPath(x, tx, ty, tw, th) {
    const r = Math.min(36, th / 3), n = Math.min(26, th / 6);
    x.beginPath();
    x.moveTo(tx + r, ty); x.lineTo(tx + tw - r, ty); x.arcTo(tx + tw, ty, tx + tw, ty + r, r);
    x.lineTo(tx + tw, ty + th / 2 - n); x.arc(tx + tw, ty + th / 2, n, -Math.PI / 2, Math.PI / 2, true);
    x.lineTo(tx + tw, ty + th - r); x.arcTo(tx + tw, ty + th, tx + tw - r, ty + th, r);
    x.lineTo(tx + r, ty + th); x.arcTo(tx, ty + th, tx, ty + th - r, r);
    x.lineTo(tx, ty + th / 2 + n); x.arc(tx, ty + th / 2, n, Math.PI / 2, -Math.PI / 2, true);
    x.lineTo(tx, ty + r); x.arcTo(tx, ty, tx + r, ty, r);
    x.closePath();
  }
  function drawTicket(x, w, num, cx, cy, tw, th, showComment, scale = 1, alpha = 1) {
    x.save(); x.globalAlpha = alpha; x.translate(cx, cy); x.scale(scale, scale);
    const tx = -tw / 2, ty = -th / 2;
    x.shadowColor = "rgba(0,0,0,0.4)"; x.shadowBlur = 40; x.shadowOffsetY = 16;
    x.fillStyle = C.card; ticketPath(x, tx, ty, tw, th); x.fill();
    x.shadowColor = "transparent";
    const br = Math.min(th * 0.32, 70), bx = tx + 44 + br;
    x.fillStyle = C.accent; x.beginPath(); x.arc(bx, 0, br, 0, Math.PI * 2); x.fill();
    x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "alphabetic"; x.font = F.head(700, Math.round(br * 1.05));
    x.fillText(String(num), bx, br * 0.37);
    x.textAlign = "left";
    const nx = bx + br + 30, nw = tx + tw - 44 - nx;
    const hasC = showComment && w.comment;
    const npx = fit(x, "@" + w.user, nw, th >= 260 ? 92 : th >= 190 ? 70 : 52, 28, (p) => F.head(700, p));
    x.fillStyle = C.cardInk; x.font = F.head(700, npx);
    x.fillText("@" + w.user, nx, hasC ? -6 : npx * 0.36);
    if (hasC) { x.font = F.body(500, th >= 260 ? 32 : 26); x.fillStyle = C.cardSub; x.fillText(ellipsize(x, "“" + w.comment + "”", nw), nx, th >= 260 ? 46 : 38); }
    x.restore();
  }
  function confettiBurst(x, seed, tau) {
    if (tau < 0 || tau > 2.8) return;
    const rnd = seeded(seed);
    for (let i = 0; i < 160; i++) {
      const vx = (rnd() - 0.5) * 1500, vy = -600 - rnd() * 1300, x0 = W / 2 + (rnd() - 0.5) * 240, y0 = 1150, rot = rnd() * 6.28, vr = (rnd() - 0.5) * 10, s = 12 + rnd() * 14;
      const px = x0 + vx * tau * 0.92, py = y0 + vy * tau + 0.5 * 1900 * tau * tau;
      if (py > H + 40) continue;
      x.save(); x.translate(px, py); x.rotate(rot + vr * tau); x.globalAlpha = clamp(1.4 - tau / 2.2);
      x.fillStyle = C.conf[i % C.conf.length]; x.fillRect(-s / 2, -s / 4, s, s / 2); x.restore();
    }
  }
  function drawHeader(x, r, L, logo, mode, k) {
    // mode "big" (intro) or "top" (rest); k = 0..1 transition progress
    const big = { cy: 760, rad: 220, ty: 1130 }, top = { cy: 360, rad: 120, ty: 560 };
    const cy = big.cy + (top.cy - big.cy) * k, rad = big.rad + (top.rad - big.rad) * k, ty = big.ty + (top.ty - big.ty) * k;
    drawLogo(x, logo, W / 2, cy, rad);
    x.textAlign = "center";
    const title = (r.title || "").toUpperCase();
    let tpx = Math.round(96 - 30 * k), lines;
    for (;;) { x.font = F.head(700, tpx); lines = wrap(x, title, 920); if (lines.length <= 2 || tpx <= 48) break; tpx -= 4; }
    lines = lines.slice(0, 2);
    x.fillStyle = C.ink;
    let y = ty;
    lines.forEach((ln) => { y += tpx * 1.02; x.fillText(ellipsize(x, ln, 940), W / 2, y); });
    if (r.prize) { y += Math.round(84 - 26 * k); fit(x, r.prize, 900, Math.round(76 - 22 * k), 36, F.script); x.fillStyle = C.sub; x.fillText(r.prize, W / 2, y); }
    return y;
  }
  function label(x, text, y, color = C.kick, size = 42) {
    x.textAlign = "center"; x.fillStyle = color; x.font = F.head(600, size); spacing(x, "8px");
    x.fillText(String(text).toUpperCase(), W / 2, y); spacing(x, "0px");
  }

  function makeSpinList(r, w, i) {
    const pool = (r.names && r.names.length ? r.names : r.winners.concat(r.alternates).map((v) => v.user)).filter((n) => n !== w.user);
    const rnd = seeded(r.id + ":" + i);
    const list = [];
    for (let k = 0; k < 34; k++) list.push(pool.length ? pool[Math.floor(rnd() * pool.length)] : w.user);
    list.push(w.user);
    for (let k = 0; k < 3; k++) list.push(pool.length ? pool[Math.floor(rnd() * pool.length)] : w.user);
    return list;
  }
  const spinPos = (k, len) => easeOutQuart(clamp(k)) * (len - 4);

  function drawFrame(x, t, P, ctx) {
    const { r, L, logo, bg, opts } = ctx;
    x.drawImage(bg, 0, 0);
    const seg = P.segs.find((s) => t >= s.a && t < s.b) || P.segs[P.segs.length - 1];
    const lt = t - seg.a, dur = seg.b - seg.a;
    if (seg.type === "intro") {
      const k = clamp(lt / 0.7);
      const s = easeOutBack(k);
      x.save(); x.translate(W / 2, 760); x.scale(s, s); x.translate(-W / 2, -760);
      drawLogo(x, logo, W / 2, 760, 220); x.restore();
      x.save(); x.globalAlpha = clamp((lt - 0.45) / 0.6); x.translate(0, 40 * (1 - easeOutCubic(clamp((lt - 0.45) / 0.6))));
      label(x, L.kicker, 1080);
      const title = (r.title || "").toUpperCase();
      let tpx = 96, lines;
      for (;;) { x.font = F.head(700, tpx); lines = wrap(x, title, 920); if (lines.length <= 2 || tpx <= 56) break; tpx -= 4; }
      x.fillStyle = C.ink; x.textAlign = "center";
      let y = 1130;
      lines.slice(0, 2).forEach((ln) => { y += tpx * 1.02; x.fillText(ellipsize(x, ln, 940), W / 2, y); });
      if (r.prize) { y += 90; fit(x, r.prize, 900, 76, 40, F.script); x.fillStyle = C.sub; x.fillText(r.prize, W / 2, y); }
      x.restore();
      return;
    }
    const k = seg.type === "count" ? easeOutCubic(clamp(lt / 0.5)) : 1;
    if (seg.type !== "outro") drawHeader(x, r, L, logo, "top", seg === P.segs[1] ? k : 1);
    if (seg.type === "count") {
      const n = seg.n - Math.floor(lt), frac = lt % 1;
      label(x, L.getReady, 820);
      const cx = W / 2, cy = 1180, R = 280;
      x.lineWidth = 18; x.strokeStyle = "rgba(255,255,255,0.14)"; x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2); x.stroke();
      x.strokeStyle = C.accent; x.lineCap = "round"; x.beginPath(); x.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - frac)); x.stroke(); x.lineCap = "butt";
      const sc = 1 + 0.28 * (1 - easeOutCubic(clamp(frac / 0.35)));
      x.save(); x.translate(cx, cy); x.scale(sc, sc);
      x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#fff"; x.font = F.head(700, n >= 10 ? 300 : 380);
      x.shadowColor = "rgba(240,16,42,0.9)"; x.shadowBlur = 60;
      x.fillText(String(n), 0, 12); x.restore(); x.textBaseline = "alphabetic";
      return;
    }
    if (seg.type === "spin") {
      label(x, L.picking(seg.i + 1, P.shown.length), 820);
      const list = ctx.spins[seg.i], pos = spinPos(lt / (dur - 0.25), list.length);
      const bx = 90, bw = W - 180, by = 960, bh = 440, cy = by + bh / 2, row = 140;
      x.save();
      x.fillStyle = "rgba(0,0,0,0.55)"; x.beginPath(); x.roundRect(bx, by, bw, bh, 34); x.fill();
      x.lineWidth = 4; x.strokeStyle = "rgba(255,255,255,0.18)"; x.stroke();
      x.beginPath(); x.roundRect(bx, by, bw, bh, 34); x.clip();
      x.fillStyle = "rgba(212,42,58,0.35)"; x.fillRect(bx, cy - row / 2, bw, row);
      x.textAlign = "center"; x.textBaseline = "middle";
      const base = Math.floor(pos);
      for (let j = base - 2; j <= base + 3; j++) {
        if (j < 0 || j >= list.length) continue;
        const off = (j - pos) * row, d = Math.abs(off) / row;
        x.globalAlpha = clamp(1 - d * 0.55);
        const px = fit(x, "@" + list[j], bw - 80, d < 0.5 ? 80 : 62, 30, (p) => F.head(700, p));
        x.font = F.head(700, px); x.fillStyle = "#fff";
        x.fillText("@" + list[j], W / 2, cy + off + 4);
      }
      x.restore(); x.textBaseline = "alphabetic"; x.globalAlpha = 1;
      return;
    }
    if (seg.type === "reveal") {
      label(x, `${L.winner} #${seg.i + 1}`, 820);
      confettiBurst(x, r.id + "c" + seg.i, lt);
      const s = easeOutBack(clamp(lt / 0.55));
      drawTicket(x, seg.w, seg.i + 1, W / 2, 1180, 940, 300, opts.showComment, s, clamp(lt / 0.2));
      return;
    }
    // outro: summary
    const a = clamp(lt / 0.5);
    x.save(); x.globalAlpha = a;
    drawLogo(x, logo, W / 2, 330, 120);
    label(x, P.winners.length > 1 ? L.kickerN : L.kicker, 540, C.kick, 38);
    x.textAlign = "center"; x.fillStyle = C.ink;
    const title = (r.title || "").toUpperCase();
    let tpx = 72, lines;
    for (;;) { x.font = F.head(700, tpx); lines = wrap(x, title, 920); if (lines.length <= 2 || tpx <= 44) break; tpx -= 4; }
    let y = 560;
    lines.slice(0, 2).forEach((ln) => { y += tpx * 1.02; x.fillText(ellipsize(x, ln, 940), W / 2, y); });
    if (r.prize) { y += 70; fit(x, r.prize, 900, 60, 34, F.script); x.fillStyle = C.sub; x.fillText(r.prize, W / 2, y); }
    const list = P.winners.slice(0, 6), n = list.length;
    const top = y + 60, bottom = 1450, gap = n > 4 ? 16 : 24;
    const th = Math.max(80, Math.min(n === 1 ? 260 : n <= 3 ? 190 : 130, (bottom - top - gap * (n - 1)) / Math.max(1, n)));
    let ty = top + Math.max(0, (bottom - top - (th * n + gap * (n - 1))) / 2);
    list.forEach((w, i) => {
      const kk = clamp((lt - 0.2 - i * 0.12) / 0.45);
      drawTicket(x, w, i + 1, W / 2, ty + th / 2, 900, th, opts.showComment && n <= 3, 0.85 + 0.15 * easeOutBack(kk), kk);
      ty += th + gap;
    });
    if (P.winners.length > n) { x.font = F.body(600, 30); x.fillStyle = C.muted; x.fillText(`+${P.winners.length - n}`, W / 2, ty + 24); }
    x.textAlign = "center";
    x.fillStyle = C.sub; fit(x, L.congrats, 900, 76, 40, F.script); x.fillText(L.congrats, W / 2, 1560);
    x.font = F.head(600, 38); x.fillStyle = C.ink; x.fillText(ellipsize(x, L.footer, 960), W / 2, 1626);
    x.font = F.body(500, 26); x.fillStyle = C.muted; x.fillText(ellipsize(x, L.fair, 980), W / 2, 1672);
    x.restore();
  }

  /* ---------- audio (synthesized, deterministic) ---------- */
  function tickTimes(P, ctx) {
    const out = [];
    P.segs.forEach((s) => {
      if (s.type === "count") for (let i = 0; i < s.n; i++) out.push({ t: s.a + i, f: i === s.n - 1 ? 880 : 520, d: 0.16, v: 0.22, type: "square" });
      if (s.type === "spin") {
        const list = ctx.spins[s.i], dur = s.b - s.a; let last = -1;
        for (let f = 0; f < dur * FPS; f++) { const p = Math.floor(spinPos((f / FPS) / (dur - 0.25), list.length)); if (p !== last) { out.push({ t: s.a + f / FPS, f: 1100, d: 0.035, v: 0.12, type: "square" }); last = p; } }
      }
      if (s.type === "reveal") [523, 659, 784, 1047].forEach((f, i) => out.push({ t: s.a + i * 0.11, f, d: 0.45, v: 0.22, type: "triangle" }));
      if (s.type === "outro") [392, 523, 659, 784].forEach((f, i) => out.push({ t: s.a + 0.2 + i * 0.09, f, d: 0.6, v: 0.16, type: "triangle" }));
    });
    return out;
  }
  async function renderAudio(P, ctx) {
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OAC) return null;
    const ac = new OAC(2, Math.ceil(P.duration * SR), SR);
    const master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination);
    tickTimes(P, ctx).forEach((n) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = n.type; o.frequency.value = n.f;
      g.gain.setValueAtTime(0.0001, n.t); g.gain.linearRampToValueAtTime(n.v, n.t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, n.t + n.d);
      o.connect(g); g.connect(master); o.start(n.t); o.stop(n.t + n.d + 0.02);
    });
    return ac.startRendering();
  }

  /* ---------- encoders ---------- */
  async function pickVideoConfig() {
    if (!window.VideoEncoder || !window.VideoFrame) return null;
    for (const codec of ["avc1.640028", "avc1.4d0028", "avc1.42e028"]) {
      const cfg = { codec, width: W, height: H, bitrate: BITRATE, framerate: FPS, bitrateMode: "variable", latencyMode: "quality", avc: { format: "avc" } };
      try { const s = await VideoEncoder.isConfigSupported(cfg); if (s.supported) return cfg; } catch { /* try next */ }
    }
    return null;
  }
  async function pickAudioConfig() {
    if (!window.AudioEncoder || !window.AudioData) return null;
    const cfg = { codec: "mp4a.40.2", sampleRate: SR, numberOfChannels: 2, bitrate: 128000 };
    try { const s = await AudioEncoder.isConfigSupported(cfg); return s.supported ? cfg : null; } catch { return null; }
  }
  const support = async () => ({ webcodecs: !!(await pickVideoConfig()), recorder: !!(window.MediaRecorder && HTMLCanvasElement.prototype.captureStream) });

  async function prepare(r, opts) {
    if (document.fonts && document.fonts.load) {
      await Promise.race([Promise.all(["700 90px Oswald", "600 40px Oswald", "80px Yellowtail", "500 30px Inter", "600 30px Inter"].map((f) => document.fonts.load(f).catch(() => null))), new Promise((res) => setTimeout(res, 1500))]);
    }
    const logo = await new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = opts.logo; });
    const P = plan(r, opts);
    const ctx = { r, L: opts.labels, logo, bg: makeBackground(r), opts, spins: P.shown.map((w, i) => makeSpinList(r, w, i)) };
    return { P, ctx };
  }

  async function renderWebCodecs(r, opts, onProgress, vcfg) {
    const { P, ctx } = await prepare(r, opts);
    const acfg = opts.audio === false ? null : await pickAudioConfig();
    const muxer = new window.Mp4Muxer.Muxer({
      target: new window.Mp4Muxer.ArrayBufferTarget(),
      video: { codec: "avc", width: W, height: H, frameRate: FPS },
      audio: acfg ? { codec: "aac", numberOfChannels: 2, sampleRate: SR } : undefined,
      fastStart: "in-memory", firstTimestampBehavior: "offset"
    });
    let failure = null;
    const venc = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: (e) => { failure = e; } });
    venc.configure(vcfg);
    const canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H;
    const x = canvas.getContext("2d", { alpha: false });
    const frames = Math.round(P.duration * FPS);
    for (let f = 0; f < frames; f++) {
      if (failure) throw failure;
      if (opts.signal && opts.signal.aborted) { venc.close(); throw new DOMException("cancelled", "AbortError"); }
      drawFrame(x, f / FPS, P, ctx);
      const vf = new VideoFrame(canvas, { timestamp: Math.round((f * 1e6) / FPS), duration: Math.round(1e6 / FPS) });
      venc.encode(vf, { keyFrame: f % GOP === 0 });
      vf.close();
      if (venc.encodeQueueSize > 6) await new Promise((res) => { const h = () => { venc.removeEventListener("dequeue", h); res(); }; venc.addEventListener("dequeue", h); setTimeout(h, 50); });
      if (f % 10 === 0) { onProgress && onProgress(f / frames * (acfg ? 0.92 : 0.98)); await new Promise((res) => setTimeout(res, 0)); }
    }
    await venc.flush(); venc.close();
    if (failure) throw failure;
    let audio = false;
    if (acfg) {
      try {
        const buf = await renderAudio(P, ctx);
        if (buf) {
          const aenc = new AudioEncoder({ output: (chunk, meta) => muxer.addAudioChunk(chunk, meta), error: (e) => { failure = e; } });
          aenc.configure(acfg);
          const L = buf.getChannelData(0), R = buf.getChannelData(1), step = 1024;
          for (let i = 0; i < buf.length; i += step) {
            const n = Math.min(step, buf.length - i), data = new Float32Array(n * 2);
            data.set(L.subarray(i, i + n), 0); data.set(R.subarray(i, i + n), n);
            const ad = new AudioData({ format: "f32-planar", sampleRate: SR, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round((i / SR) * 1e6), data });
            aenc.encode(ad); ad.close();
          }
          await aenc.flush(); aenc.close();
          audio = !failure;
        }
      } catch (e) { console.warn("audio skipped", e); }
    }
    muxer.finalize();
    onProgress && onProgress(1);
    const blob = new Blob([muxer.target.buffer], { type: "video/mp4" });
    return { blob, ext: "mp4", type: "video/mp4", duration: P.duration, audio, codec: vcfg.codec, trimmed: P.trimmed, frames };
  }

  async function renderRecorder(r, opts, onProgress) {
    const { P, ctx } = await prepare(r, opts);
    const canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H;
    const x = canvas.getContext("2d", { alpha: false });
    drawFrame(x, 0, P, ctx);
    const stream = canvas.captureStream(FPS);
    const types = ["video/mp4;codecs=avc1.640028", "video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
    const type = types.find((m) => window.MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || "";
    const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: BITRATE });
    const parts = [];
    rec.ondataavailable = (e) => { if (e.data && e.data.size) parts.push(e.data); };
    const done = new Promise((res) => { rec.onstop = res; });
    rec.start(500);
    const t0 = performance.now();
    await new Promise((res) => {
      const tick = () => {
        const t = (performance.now() - t0) / 1000;
        if ((opts.signal && opts.signal.aborted) || t >= P.duration) { res(); return; }
        drawFrame(x, t, P, ctx); onProgress && onProgress(t / P.duration);
        requestAnimationFrame(tick);
      };
      tick();
    });
    rec.stop(); await done; stream.getTracks().forEach((tr) => tr.stop());
    if (opts.signal && opts.signal.aborted) throw new DOMException("cancelled", "AbortError");
    const mime = (type || "video/webm").split(";")[0];
    onProgress && onProgress(1);
    return { blob: new Blob(parts, { type: mime }), ext: mime.includes("mp4") ? "mp4" : "webm", type: mime, duration: P.duration, audio: false, codec: type, trimmed: P.trimmed, realtime: true };
  }

  async function render(r, opts, onProgress) {
    const vcfg = await pickVideoConfig();
    if (vcfg && window.Mp4Muxer) return renderWebCodecs(r, opts, onProgress, vcfg);
    if (window.MediaRecorder && HTMLCanvasElement.prototype.captureStream) return renderRecorder(r, opts, onProgress);
    throw new Error("unsupported");
  }
  function poster(r, opts) {
    return prepare(r, opts).then(({ P, ctx }) => {
      const c = document.createElement("canvas"); c.width = W; c.height = H;
      drawFrame(c.getContext("2d"), P.duration - 0.5, P, ctx);
      return c;
    });
  }

  window.EC_VIDEO = { render, support, plan, poster, SPEC: { width: W, height: H, fps: FPS, bitrate: BITRATE, gop: GOP, sampleRate: SR, maxSeconds: MAX_SECONDS } };
})();
