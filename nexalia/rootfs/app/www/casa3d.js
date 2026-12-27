// ================================================================== Casa 3D: vista "casa delle bambole" (canvas)
// Usa i dati della Casa 3D (pianta, pareti, mobili, posizione dei dispositivi) e mostra solo le entità
// assegnate alle stanze che servono davvero sulla mappa. La modifica resta quella di sempre (Modifica).
(() => {
  const N3 = { V: { yaw: 0.62, pitch: 0.78, zoom: 1, cx: 0, cy: 0 }, T: null, vista: "iso", sel: null, mobili: true, calore: false, el: null, cv: null, ctx: null, W: 0, H: 0, F: [], PAV: [], ICONE: [], sporco: true, raf: 0, pronto: false };
  const HM = 0.85, SP = 0.14;
  const EMOJI = { light: "💡", switch: "🔌", fan: "🌀", cover: "▤", climate: "❄️", lock: "🔒", media_player: "📺", input_boolean: "🔘", door: "🚪", garage_door: "🚪", window: "🪟", opening: "🪟", motion: "🏃", occupancy: "🏃", presence: "🏃" };
  const emojiDi = (id) => (dom(id) === "binary_sensor" ? EMOJI[attr(id, "device_class")] : (eLuce(id) ? "💡" : EMOJI[dom(id)])) || "•";
  const attivo = (id) => ACCESO.includes((st(id) || {}).state);
  const sensoreDi = (s, dc) => { const id = (s.entita || []).find((i) => dom(i) === "sensor" && attr(i, "device_class") === dc); const v = id && parseFloat((st(id) || {}).state); return isFinite(v) ? v : null; };
  const piastrelle = (s) => /bagn|wc|toilet|servizi|cucin|kitchen|lavand|ripost|lavator|garage|box|cantin/.test((s.nome || "").toLowerCase());
  const movimento = (s) => (s.entita || []).some((id) => dom(id) === "binary_sensor" && ["motion", "occupancy", "presence"].includes(attr(id, "device_class")) && st(id).state === "on");
  const luceAccesa = (s) => (s.entita || []).some((id) => eLuce(id) && st(id).state === "on");

  // ------------------------------------------------ dati: stanze in metri (y verso il fondo = in alto nella pianta)
  function dati() {
    const { ss, p } = piantaStanze();
    let maxY = 0, maxX = 0; for (const s of ss) { maxY = Math.max(maxY, p[s.id].y + p[s.id].h); maxX = Math.max(maxX, p[s.id].x + p[s.id].w); }
    return { ss, p, maxX, maxY, Y: (y) => y };
  }

  // ------------------------------------------------ geometria
  let F = [];
  const q = (pp, col, o = {}) => F.push({ p: pp, col, ...o });
  function box(x, y, z, w, d, h, col, o = {}) {
    const X = x + w, Y = y + d, Z = z + h, a = o.anc || [x + w / 2, y + d / 2, z + h / 2], t = o.top || col;
    q([[x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]], t, { ...o, anc: a, n: [0, 0, 1] });
    q([[x, y, z], [X, y, z], [X, y, Z], [x, y, Z]], col, { ...o, anc: a, n: [0, -1, 0] });
    q([[X, y, z], [X, Y, z], [X, Y, Z], [X, y, Z]], col, { ...o, anc: a, n: [1, 0, 0] });
    q([[X, Y, z], [x, Y, z], [x, Y, Z], [X, Y, Z]], col, { ...o, anc: a, n: [0, 1, 0] });
    q([[x, Y, z], [x, y, z], [x, y, Z], [x, Y, Z]], col, { ...o, anc: a, n: [-1, 0, 0] });
  }
  // mobili: quelli scelti in Modifica; se la stanza non ne ha, quelli suggeriti dal tipo di stanza (non salvati)
  const suggeriti = {};
  function mobiliDi(s, r) {
    const l = arrediDi(s.id); if (l.length) return l;
    const tp = tipo3d(s); if (!tp) return [];
    const k = s.id + "|" + r.w + "x" + r.h; if (suggeriti[k]) return suggeriti[k];
    const lista = [];
    for (const t of tp[2]) { const pos = postoLibero(r, lista.filter((o) => o.t !== "tappeto"), t, ["letto", "letto1", "tavolo", "tappeto"].includes(t)); if (pos) lista.push(pos); }
    return (suggeriti[k] = lista);
  }
  const chiaro = (h, f) => { const n = parseInt(h.slice(1), 16), c = (k) => Math.min(255, Math.round(((n >> k) & 255) * f)); return "#" + ((1 << 24) | (c(16) << 16) | (c(8) << 8) | c(0)).toString(16).slice(1); };
  function costruisci(D) {
    F = [];
    const { ss, p, maxX, maxY, Y } = D;
    box(-1, -1, -0.4, maxX + 2, maxY + 2, 0.4, "#18212c", { tipo: "base", top: "#1d2733" });
    const visti = new Set();
    for (const s of ss) {
      const r = p[s.id];
      q([[r.x, Y(r.y + r.h), 0.01], [r.x + r.w, Y(r.y + r.h), 0.01], [r.x + r.w, Y(r.y), 0.01], [r.x, Y(r.y), 0.01]], "#000", { tipo: "pav", st: s, r, anc: [r.x + r.w / 2, Y(r.y + r.h / 2), -5] });
      // pareti: tratti esistenti di ogni lato (n = alto della pianta, s = basso, o = sinistra, e = destra)
      for (const l of ["n", "s", "o", "e"]) for (const [a, b] of tratti(s.id, r, l)) {
        for (let u = a; u < b - 1e-6; u += 0.5) {
          const v = Math.min(b, u + 0.5);
          let k, bx;
          if (l === "n" || l === "s") { const yy = l === "n" ? r.y : r.y + r.h; k = `h${yy.toFixed(2)}|${(r.x + u).toFixed(2)}`; bx = [r.x + u, Y(yy) - SP / 2, v - u, SP]; }
          else { const xx = l === "o" ? r.x : r.x + r.w; k = `v${xx.toFixed(2)}|${(r.y + u).toFixed(2)}`; bx = [xx - SP / 2, Math.min(Y(r.y + u), Y(r.y + v)), SP, v - u]; }
          if (visti.has(k)) continue; visti.add(k);
          box(bx[0], bx[1], 0, bx[2], bx[3], HM, "#e6e9ee", { tipo: "muro", top: "#1b2430" });
        }
      }
      if (!N3.mobili) continue;
      const stt = statoStanza3d(s);
      for (const m of mobiliDi(s, r)) {
        const k = MOBILI3D[m.t]; if (!k) continue;
        const ig = ingombro(m), cx = r.x + m.x + ig.w / 2, cy = r.y + m.y + ig.d / 2, ang = ((m.r || 0) * Math.PI) / 180, c = Math.cos(ang), sn = Math.sin(ang);
        const ruota = (u, v) => [u * c - v * sn, u * sn + v * c];
        for (const pz of k.parti) {
          const [px, py, pz0, pw, pd, ph, col, o = {}] = pz;
          const u0 = px - k.w / 2, v0 = py - k.d / 2, A = ruota(u0, v0), Bp = ruota(u0 + pw, v0 + pd);
          const x0 = cx + Math.min(A[0], Bp[0]), x1 = cx + Math.max(A[0], Bp[0]), y0 = cy + Math.min(A[1], Bp[1]), y1 = cy + Math.max(A[1], Bp[1]);
          let colore = /^#[0-9a-f]{6}$/i.test(col) ? col : "#8a96a4";
          if (o.cl === "schermo3d" && stt.tv) colore = "#4f8dff";
          if (o.cl === "lampada" && stt.luce) colore = "#ffd27a";
          box(x0, Math.min(Y(y0), Y(y1)), pz0 + 0.01, x1 - x0, y1 - y0, ph, colore, { tipo: "arredo", alfa: o.a, top: chiaro(colore, 1.12), anc: [cx, Y(cy), 0.4] });
        }
      }
    }
  }

  // ------------------------------------------------ proiezione e disegno
  let M = null; // proiezione del fotogramma (calcolata una volta sola, non a ogni punto)
  function preparaProiezione() {
    const V = N3.V;
    M = { cx: V.cx, cy: V.cy, c: Math.cos(V.yaw), s: Math.sin(V.yaw), cp: Math.cos(V.pitch), sp: Math.sin(V.pitch),
      k: (N3.W < 700 ? N3.W / (N3.dim * 1.2 + 2) : Math.min(N3.W - (N3.W > 980 ? 320 : 0), N3.H * 1.35) / (N3.dim + 5)) * V.zoom,
      ox: N3.W > 980 ? (N3.W - 320) / 2 : N3.W / 2, oy: N3.H * 0.53 };
  }
  function pr([x, y, z]) {
    if (!M) preparaProiezione();
    const cx = x - M.cx, cy = y - M.cy, rx = cx * M.c - cy * M.s, ry = cx * M.s + cy * M.c;
    return [M.ox + rx * M.k, M.oy + (ry * M.sp - z * M.cp) * M.k, ry * M.cp + z * M.sp, M.k];
  }
  const LU = [-0.35, -0.55, 0.76];
  const scur = (h, f) => { const n = parseInt(h.slice(1), 16), c = (k) => Math.max(0, Math.min(255, Math.round(((n >> k) & 255) * f))); return `rgb(${c(16)},${c(8)},${c(0)})`; };
  const calore = (t) => { const st0 = [[18, [79, 141, 255]], [20.5, [76, 195, 138]], [23, [255, 180, 84]], [25, [255, 122, 106]]]; t = Math.max(18, Math.min(25, t)); for (let i = 0; i < 3; i++) if (t <= st0[i + 1][0]) { const f = (t - st0[i][0]) / (st0[i + 1][0] - st0[i][0]), a = st0[i][1], b = st0[i + 1][1]; return `rgb(${a.map((v, j) => Math.round(v + (b[j] - v) * f)).join(",")})`; } return "rgb(255,122,106)"; };
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  let tempo = 0;
  function disegnaScena() {
    const ctx = N3.ctx, W = N3.W, H = N3.H, D = dati(), V = N3.V;
    if (!W || !H) return;
    N3.dim = Math.max(D.maxX, D.maxY, 4);
    if (N3.geo !== false || N3.geoMobili !== N3.mobili) { costruisci(D); N3.geo = false; N3.geoMobili = N3.mobili; N3.COL = null; }
    if (!N3.COL) { const cs = getComputedStyle(document.body), cv = (n, d) => cs.getPropertyValue(n).trim() || d;
      N3.COL = { bg: cv("--bg", "#0B0F14"), card: cv("--card", "#11171F"), card2: cv("--card2", "#141C27"), line2: cv("--line2", "#2A3644"), tx: cv("--tx", "#E8EDF2"), blu: cv("--blu", "#5AB0FF") }; }
    const COL = N3.COL;
    preparaProiezione();
    ctx.fillStyle = COL.bg; ctx.fillRect(0, 0, W, H);
    const c = Math.cos(V.yaw), s = Math.sin(V.yaw), cp = Math.cos(V.pitch), sp = Math.sin(V.pitch);
    const P = [];
    for (const f of F) {
      if (f.n) { const vis = (f.n[0] * s + f.n[1] * c) * cp + f.n[2] * sp; if (vis < 0.001) continue; f.lum = 0.66 + 0.34 * Math.max(0, f.n[0] * LU[0] + f.n[1] * LU[1] + f.n[2] * LU[2]); }
      const pts = f.p.map(pr); P.push({ f, pts, d: pts.reduce((a, v) => a + v[2], 0) / pts.length, ad: pr(f.anc)[2] });
    }
    const rk = (o) => (o.f.tipo === "base" ? 0 : o.f.tipo === "pav" ? 1 : 2);
    P.sort((a, b) => rk(a) - rk(b) || a.ad - b.ad || a.d - b.d);
    N3.PAV = [];
    for (const o of P) {
      const f = o.f; ctx.beginPath(); o.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
      if (f.tipo === "pav") { pavimento(ctx, o, D); continue; }
      ctx.globalAlpha = f.alfa == null ? 1 : Math.max(0.25, f.alfa); ctx.fillStyle = scur(f.col, f.lum || 1); ctx.fill();
      if (f.tipo === "muro") { ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 0.8; ctx.stroke(); }
      ctx.globalAlpha = 1;
      if (f.tipo === "arredo") { ctx.strokeStyle = "rgba(0,0,0,.18)"; ctx.lineWidth = 0.6; ctx.stroke(); }
    }
    if (N3.sel) { const r = D.p[N3.sel]; if (r) { const pts = [[r.x, D.Y(r.y + r.h), 0.02], [r.x + r.w, D.Y(r.y + r.h), 0.02], [r.x + r.w, D.Y(r.y), 0.02], [r.x, D.Y(r.y), 0.02]].map(pr);
      ctx.save(); ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.strokeStyle = COL.blu; ctx.lineWidth = 2.5; ctx.shadowColor = COL.blu; ctx.shadowBlur = 14; ctx.stroke(); ctx.restore(); } }
    icone(ctx, D); etichette(ctx, D, COL);
  }
  function pavimento(ctx, o, D) {
    const s = o.f.st, r = o.f.r, x0 = r.x, x1 = r.x + r.w, y0 = D.Y(r.y + r.h), y1 = D.Y(r.y), tile = piastrelle(s);
    const t = tempStanza(s);
    ctx.fillStyle = N3.calore ? (t != null ? calore(t) : "#3a4757") : tile ? "#c9ced6" : "#8a6748"; ctx.fill();
    if (N3.moto) { N3.PAV.push({ s, pts: o.pts }); return; } // mentre giri o zoomi: solo il colore del pavimento
    ctx.save(); ctx.clip();
    if (!N3.calore) {
      ctx.strokeStyle = tile ? "rgba(80,90,105,.35)" : "rgba(40,24,10,.28)"; ctx.lineWidth = 0.7; ctx.beginPath();
      const linea = (a, b) => { const A = pr(a), Bq = pr(b); ctx.moveTo(A[0], A[1]); ctx.lineTo(Bq[0], Bq[1]); };
      if (tile) { for (let y = y0; y <= y1 + 1e-6; y += 0.5) linea([x0, y, 0], [x1, y, 0]); for (let x = x0; x <= x1 + 1e-6; x += 0.5) linea([x, y0, 0], [x, y1, 0]); }
      else for (let y = y0; y <= y1; y += 0.22) linea([x0, y, 0], [x1, y, 0]);
      ctx.stroke();
      const luci = pinStanza(s).filter((id) => eLuce(id) && st(id).state === "on");
      if (luci.length) {
        ctx.globalCompositeOperation = "lighter";
        pinStanza(s).forEach((id, i) => { if (!(eLuce(id) && st(id).state === "on")) return; const pos = posPin(id, i), pt = pr([r.x + (r.w * pos.x) / 100, D.Y(r.y + (r.h * pos.y) / 100), 0]), rad = pt[3] * 3, g = ctx.createRadialGradient(pt[0], pt[1], 0, pt[0], pt[1], rad); g.addColorStop(0, "rgba(255,190,110,.45)"); g.addColorStop(1, "rgba(255,170,80,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, N3.W, N3.H); });
        ctx.globalCompositeOperation = "source-over";
      } else if (luciStanzaTutte(s).length) { ctx.fillStyle = "rgba(8,12,20,.32)"; ctx.fillRect(0, 0, N3.W, N3.H); }
      if (movimento(s)) { ctx.fillStyle = "rgba(90,176,255,.14)"; ctx.fillRect(0, 0, N3.W, N3.H); }
    }
    ctx.restore();
    N3.PAV.push({ s, pts: o.pts });
  }
  const luciStanzaTutte = (s) => pinStanza(s).filter((id) => eLuce(id));
  function icone(ctx, D) {
    N3.ICONE = [];
    for (const s of D.ss) {
      const r = D.p[s.id];
      pinStanza(s).forEach((id, i) => {
        const pos = posPin(id, i), pt = pr([r.x + (r.w * pos.x) / 100, D.Y(r.y + (r.h * pos.y) / 100), 1.45]);
        const on = attivo(id), allerta = eSensoreSic(id) && on && allarmeInserito(), R = 14, nd = st(id).state === "unavailable";
        ctx.save();
        if (on && !N3.moto) { ctx.shadowColor = allerta ? "#FF8A80" : "#FFC36B"; ctx.shadowBlur = 16; }
        const g = ctx.createRadialGradient(pt[0] - 4, pt[1] - 5, 2, pt[0], pt[1], R);
        if (allerta) { g.addColorStop(0, "#FFB3AA"); g.addColorStop(1, "#E5574A"); } else if (on) { g.addColorStop(0, "#FFD08A"); g.addColorStop(1, "#F08A24"); } else { g.addColorStop(0, "#2a3644"); g.addColorStop(1, "#1b2430"); }
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(pt[0], pt[1], R, 0, 7); ctx.fill();
        ctx.shadowBlur = 0; ctx.lineWidth = 1.5; ctx.strokeStyle = on ? "rgba(255,230,190,.9)" : "#3a4757"; ctx.stroke();
        ctx.font = '13px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.globalAlpha = nd ? 0.3 : on ? 1 : 0.6; ctx.fillStyle = "#fff"; ctx.fillText(emojiDi(id), pt[0], pt[1] + 1);
        ctx.restore();
        N3.ICONE.push({ id, s, x: pt[0], y: pt[1], r: R });
      });
    }
  }
  function chip(ctx, x, y, txt, stile, COL) {
    ctx.font = "600 11.5px Inter,system-ui"; const w = ctx.measureText(txt).width + 18;
    const c = { n: [COL.card2, COL.line2, COL.tx], a: ["#FFB454", "#FFB454", "#1A1205"], r: ["#FF7a6a", "#FF7a6a", "#2a0806"] }[stile || "n"];
    if (stile === "r") ctx.globalAlpha = 0.55 + 0.45 * Math.abs(Math.sin(tempo / 400));
    ctx.fillStyle = c[0]; ctx.strokeStyle = c[1]; rr(ctx, x - w / 2, y - 11, w, 22, 11); ctx.fill(); ctx.stroke();
    ctx.globalAlpha = 1; ctx.fillStyle = c[2]; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(txt, x, y + 1);
  }
  function etichette(ctx, D, COL) {
    for (const s of D.ss) {
      const r = D.p[s.id], pt = pr([r.x + r.w / 2, D.Y(r.y + r.h / 2), 0.6]), sel = N3.sel === s.id;
      ctx.font = "700 13px Inter,system-ui"; const w = ctx.measureText(s.nome).width + 22;
      ctx.fillStyle = sel ? COL.blu : COL.card; ctx.strokeStyle = sel ? COL.blu : COL.line2; rr(ctx, pt[0] - w / 2, pt[1] - 13, w, 26, 13); ctx.fill(); ctx.stroke();
      ctx.fillStyle = sel ? "#06101C" : COL.tx; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(s.nome, pt[0], pt[1] + 1);
      if ((N3.V.zoom < 0.85 || N3.W < 700) && !sel) continue;
      const t = tempStanza(s), u = sensoreDi(s, "humidity"), co2 = sensoreDi(s, "carbon_dioxide"), ch = [];
      if (t != null || u != null) ch.push([[t != null ? `🌡 ${fmt1(t)}°` : "", u != null ? `💧 ${Math.round(u)}%` : ""].filter(Boolean).join(" · "), "n"]);
      if (co2 != null) ch.push([`CO₂ ${Math.round(co2)}`, co2 >= 1500 ? "r" : co2 >= 1000 ? "a" : "n"]);
      if (!ch.length) continue;
      ctx.font = "600 11.5px Inter,system-ui";
      const ws = ch.map(([x]) => ctx.measureText(x).width + 18), tot = ws.reduce((a, b) => a + b, 0) + 6 * (ws.length - 1);
      let x = pt[0] - tot / 2; ch.forEach(([txt, sti], i) => { chip(ctx, x + ws[i] / 2, pt[1] + 26, txt, sti, COL); x += ws[i] + 6; });
    }
  }

  // ------------------------------------------------ pannelli laterali (HTML)
  function pannelli() {
    if (!N3.el) return;
    const D = dati(), tutte = D.ss.flatMap((s) => pinStanza(s));
    const luci = tutte.filter(eLuce), acc = luci.filter((id) => st(id).state === "on").length;
    const ap = tutte.filter(eApertura), apO = ap.filter((id) => st(id).state === "on").length;
    const temps = D.ss.map(tempStanza).filter((t) => t != null), media = temps.length ? temps.reduce((a, b) => a + b, 0) / temps.length : null;
    const clima = tutte.filter((id) => climaCasa(id) && attivo(id)).length;
    const aria = D.ss.filter((s) => (sensoreDi(s, "carbon_dioxide") || 0) >= 1500);
    const riga = (e, n, t, al) => `<div class="c3n-kpi ${al ? "al" : ""}"><span>${e}</span><b>${n}</b><span>${t}</span></div>`;
    let h = `<div class="c3n-pan"><h3>🏠 Casa</h3>`
      + (luci.length ? riga("💡", acc, `${acc === 1 ? "luce accesa" : "luci accese"} su ${luci.length}`) : "")
      + (ap.length ? riga("🪟", apO, `${apO === 1 ? "aperta" : "aperte"} · ${ap.length - apO} ${ap.length - apO === 1 ? "chiusa" : "chiuse"}`, apO > 0) : "")
      + (media != null ? riga("🌡", fmt1(media) + "°", "media" + (clima ? ` · ${clima} ${clima === 1 ? "clima acceso" : "climi accesi"}` : "")) : "")
      + (aria.length ? riga("🫁", aria.length, `da arieggiare: ${aria.map((s) => esc(s.nome)).join(", ")}`, true) : "")
      + (!luci.length && !ap.length && media == null ? `<div class="dim">Aggiungi dispositivi alle stanze per vederli qui.</div>` : "") + `</div>`;
    const scene = Object.keys(S.stati).filter((id) => dom(id) === "scene" && visibile(id)).slice(0, 8);
    if (scene.length) h += `<div class="c3n-pan"><h3>✨ Momenti</h3><div class="c3n-mom">${scene.map((id) => `<button data-c3n-scena="${esc(id)}">✨ ${esc(nomeE(id))}</button>`).join("")}</div></div>`;
    const s = N3.sel && D.ss.find((x) => x.id === N3.sel);
    if (s) {
      const t = tempStanza(s), u = sensoreDi(s, "humidity"), co2 = sensoreDi(s, "carbon_dioxide"), pins = pinStanza(s);
      h += `<div class="c3n-pan"><h3>${esc(s.nome)}<button class="c3n-x" data-c3n-chiudi aria-label="Chiudi">✕</button></h3>
        <div class="c3n-chips">${t != null ? `<span class="c3n-chip">🌡 ${fmt1(t)}°</span>` : ""}${u != null ? `<span class="c3n-chip">💧 ${Math.round(u)}%</span>` : ""}${co2 != null ? `<span class="c3n-chip ${co2 >= 1500 ? "r" : co2 >= 1000 ? "a" : "g"}">CO₂ ${Math.round(co2)}</span>` : ""}${movimento(s) ? `<span class="c3n-chip b">🏃 movimento</span>` : ""}</div>
        ${co2 >= 1500 ? `<div class="c3n-nota">Aria viziata: conviene aprire la finestra per qualche minuto.</div>` : ""}
        ${pins.length ? pins.map((id) => { const on = attivo(id), sens = dom(id) === "binary_sensor" || dom(id) === "climate"; return `<div class="c3n-disp ${on ? "acc" : ""}"><i>${emojiDi(id)}</i><div>${esc(nomeE(id))}<small>${esc(testoStato(id))}</small></div>${sens ? "" : `<button class="c3n-tg ${on ? "on" : ""}" data-c3n-pin="${esc(id)}" aria-label="Accendi o spegni"></button>`}</div>`; }).join("") : `<div class="dim">Nessun dispositivo in questa stanza.</div>`}</div>`;
    } else h += `<div class="c3n-pan"><h3>🏠 Stanza</h3><div class="dim">Tocca una stanza per vedere sensori e dispositivi.</div></div>`;
    const lato = N3.el.querySelector(".c3n-lato"); if (lato.innerHTML !== h) lato.innerHTML = h;
  }
  function azione(id) {
    const dm = dom(id);
    if (dm === "binary_sensor") return avviso(nomeE(id) + ": " + testoStato(id));
    if (dm === "climate") return vai("stanze");
    if (dm === "cover") return chiama("cover", st(id).state === "closed" ? "open_cover" : "close_cover", { entity_id: id });
    if (dm === "lock") return chiama("lock", st(id).state === "locked" ? "unlock" : "lock", { entity_id: id });
    return chiama(dm === "light" ? "light" : "homeassistant", "toggle", { entity_id: id });
  }

  // ------------------------------------------------ viste
  function centro(D) { return { cx: D.maxX / 2, cy: D.maxY / 2 }; }
  function vista(v, sid) {
    const D = dati(); N3.vista = v;
    if (v === "alto") Object.assign(N3.T, { pitch: 1.5, yaw: 0, zoom: 1.05, ...centro(D) });
    if (v === "iso") Object.assign(N3.T, { pitch: 0.78, yaw: 0.62, zoom: 1, ...centro(D) });
    if (v === "stanza") { const s = D.ss.find((x) => x.id === (sid || N3.sel)) || D.ss[0]; if (!s) return; N3.sel = s.id; const r = D.p[s.id]; Object.assign(N3.T, { pitch: 0.85, zoom: Math.min(2.1, (N3.dim * 0.7) / Math.max(r.w, r.h, 3)), cx: r.x + r.w / 2, cy: D.Y(r.y + r.h / 2) }); }
    N3.el.querySelectorAll("[data-c3n-v]").forEach((b) => b.classList.toggle("on", b.dataset.c3nV === v));
    pannelli(); N3.sporco = true;
  }

  // ------------------------------------------------ montaggio (l'elemento resta lo stesso tra un aggiornamento e l'altro)
  function crea() {
    const el = document.createElement("div"); el.className = "c3n";
    el.innerHTML = `<canvas></canvas>
      <div class="c3n-bar">
        <div class="c3n-seg"><button data-c3n-v="alto">⬇ Dall'alto</button><button data-c3n-v="iso" class="on">◇ Isometrica</button><button data-c3n-v="stanza">▭ Per stanza</button></div>
        <button class="c3n-ib on" data-c3n-t="mobili" title="Mobili">🛋️</button><button class="c3n-ib" data-c3n-t="calore" title="Mappa del calore">🌡️</button>
        <button class="c3n-ib" data-c3n-foto title="Salva immagine">📷</button><button class="c3n-ib" data-c3n-full title="Schermo intero">⤢</button>
        ${S.configuratore === false ? "" : '<button class="btn pic" data-modifica3d>✏️ Modifica</button>'}
      </div>
      <div class="c3n-zoom"><button class="c3n-ib" data-c3n-z="1.2">＋</button><button class="c3n-ib" data-c3n-z="0.833">－</button></div>
      <div class="c3n-leg">18°<i></i>25°</div>
      <div class="c3n-lato"></div>`;
    N3.el = el; N3.cv = el.querySelector("canvas"); N3.ctx = N3.cv.getContext("2d");
    N3.T = { ...N3.V };
    el.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.c3nV) return vista(b.dataset.c3nV);
      if (b.dataset.c3nT) { N3[b.dataset.c3nT] = !N3[b.dataset.c3nT]; b.classList.toggle("on", N3[b.dataset.c3nT]); el.classList.toggle("calore", N3.calore); N3.sporco = true; return; }
      if (b.dataset.c3nZ) { N3.T.zoom = Math.max(0.5, Math.min(3.5, N3.T.zoom * Number(b.dataset.c3nZ))); return; }
      if (b.dataset.c3nFoto !== undefined) { const a = document.createElement("a"); a.download = "casa-3d.png"; a.href = N3.cv.toDataURL("image/png"); a.click(); return; }
      if (b.dataset.c3nFull !== undefined) { try { document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen(); } catch (_) {} return; }
      if (b.dataset.c3nScena) { chiama("scene", "turn_on", { entity_id: b.dataset.c3nScena }); return avviso(nomeE(b.dataset.c3nScena)); }
      if (b.dataset.c3nPin) return azione(b.dataset.c3nPin);
      if (b.dataset.c3nChiudi !== undefined) { N3.sel = null; pannelli(); N3.sporco = true; }
    });
    // trascinamento, zoom con due dita, tocco breve e tocco lungo
    const cv = N3.cv, dita = new Map(); let tr = null, mosso = false, pin = null, lungo = null;
    const dentro = (x, y, pts) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
    const loc = (e) => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    const stanzaIn = (x, y) => { for (let i = N3.PAV.length - 1; i >= 0; i--) if (dentro(x, y, N3.PAV[i].pts)) return N3.PAV[i].s; return null; };
    cv.addEventListener("pointerdown", (e) => {
      cv.setPointerCapture(e.pointerId); dita.set(e.pointerId, [e.clientX, e.clientY]); N3.dito = true; tr = { x: e.clientX, y: e.clientY, yaw: N3.T.yaw, pitch: N3.T.pitch }; mosso = false;
      if (dita.size === 2) { const [a, b] = [...dita.values()]; pin = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: N3.T.zoom }; }
      clearTimeout(lungo); const [lx, ly] = loc(e); lungo = setTimeout(() => { if (!mosso) { const s = stanzaIn(lx, ly); if (s) { mosso = true; vista("stanza", s.id); } } }, 550);
    });
    cv.addEventListener("pointermove", (e) => {
      if (!dita.has(e.pointerId)) return; dita.set(e.pointerId, [e.clientX, e.clientY]);
      if (dita.size === 2 && pin) { const [a, b] = [...dita.values()]; N3.T.zoom = Math.max(0.5, Math.min(3.5, (pin.z * Math.hypot(a[0] - b[0], a[1] - b[1])) / pin.d)); mosso = true; return; }
      if (!tr) return; const dx = e.clientX - tr.x, dy = e.clientY - tr.y; if (Math.abs(dx) + Math.abs(dy) > 5) mosso = true;
      if (mosso) { N3.T.yaw = tr.yaw + dx * 0.008; N3.T.pitch = Math.max(0.35, Math.min(1.5, tr.pitch + dy * 0.004)); }
    });
    cv.addEventListener("pointerup", (e) => {
      clearTimeout(lungo); dita.delete(e.pointerId); if (dita.size < 2) pin = null;
      if (!mosso && tr) {
        const [x, y] = loc(e), ic = N3.ICONE.slice().reverse().find((i) => Math.hypot(i.x - x, i.y - y) <= i.r + 3);
        if (ic) { N3.sel = ic.s.id; azione(ic.id); } else { const s = stanzaIn(x, y); N3.sel = s ? s.id : null; }
        pannelli(); N3.sporco = true;
      }
      if (!dita.size) { tr = null; N3.dito = false; }
    });
    cv.addEventListener("wheel", (e) => { e.preventDefault(); N3.T.zoom = Math.max(0.5, Math.min(3.5, N3.T.zoom * (e.deltaY < 0 ? 1.1 : 0.9))); }, { passive: false });
    new ResizeObserver(() => dimensiona()).observe(el);
    const D = dati(); Object.assign(N3.V, centro(D)); Object.assign(N3.T, centro(D));
  }
  function dimensiona() {
    const b = N3.el.getBoundingClientRect(), d = Math.min(1.5, devicePixelRatio || 1);
    N3.W = b.width; N3.H = b.height; N3.cv.width = N3.W * d; N3.cv.height = N3.H * d; N3.ctx.setTransform(d, 0, 0, d, 0, 0); N3.sporco = true;
  }
  let firma = "";
  function ciclo(ts) {
    N3.raf = 0;
    if (!N3.el || !N3.el.isConnected) return;
    tempo = ts;
    let mv = false; const V = N3.V, T = N3.T;
    for (const k of ["yaw", "pitch", "zoom", "cx", "cy"]) { const d = T[k] - V[k]; if (Math.abs(d) > 1e-4) { V[k] += d * 0.2; mv = true; } }
    if (ts - (N3.controllo || 0) > 500) {
      N3.controllo = ts;
      const D = dati(), f2 = D.ss.map((s) => (s.entita || []).map((id) => (st(id) || {}).state).join()).join("|") + JSON.stringify([S.cfg.pianta, S.cfg.muri, S.cfg.arredi, S.cfg.posizioni]);
      if (f2 !== firma) { firma = f2; pannelli(); N3.sporco = true; N3.geo = true; }
      N3.co2 = D.ss.some((s) => (sensoreDi(s, "carbon_dioxide") || 0) >= 1500);
    }
    const pulsa = N3.co2 && ts - (N3.ultimo || 0) > 60;
    const fermo = N3.moto && !mv && !N3.dito; // appena ti fermi ridisegno tutto con i dettagli
    N3.moto = mv || !!N3.dito;
    if (mv || N3.sporco || pulsa || fermo) { N3.sporco = false; N3.ultimo = ts; disegnaScena(); }
    N3.raf = requestAnimationFrame(ciclo);
  }
  function monta() {
    const posto = $("#c3n-posto"); if (!posto) return;
    if (!N3.el) crea();
    posto.replaceWith(N3.el);
    dimensiona(); pannelli();
    if (!N3.raf) N3.raf = requestAnimationFrame(ciclo);
  }

  // ------------------------------------------------ aggancio alla scheda Casa 3D
  const _v = vCasa3d;
  vCasa3d = function () {
    if (!completa() || modifica3d) return _v();
    return `<section class="card c3n-card"><div id="c3n-posto"></div></section>`;
  };
  const _dopo = dopoCasa3d;
  dopoCasa3d = function () { if ($("#c3n-posto")) return monta(); return _dopo(); };
  window.nxCasa3d = { N3, vista };
})();
