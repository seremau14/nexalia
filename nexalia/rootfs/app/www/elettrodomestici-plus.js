// ================================================================== elettrodomestici, licenza completa
// 1) Frigorifero e congelatore: statistiche di apertura della porta (aperture al giorno,
//    tempo a porta aperta, grafico degli ultimi 7 giorni) dallo storico di Home Assistant.
// 2) Lavatrice, lavastoviglie, asciugatrice: programma in corso e al massimo 4 comandi
//    essenziali (i programmi preferiti da avviare, oppure Ferma mentre lava).
(() => {
  const campi = SEZ_GEN.elettrodomestici.elementi.campi;
  const NUOVI = [
    E("porta", "Sensore della porta (statistiche delle aperture)", "binario", "Frigorifero e congelatore: aperture al giorno e tempo a porta aperta"),
    E("programma_sel", "Scelta del programma", "qualsiasi", "La tendina «programma» dell'elettrodomestico (select)"),
    E("avvia", "Avvia il programma", "comando", "Pulsante o interruttore che fa partire il lavaggio"),
    E("ferma", "Ferma il programma", "comando"),
    ["preferiti", "Programmi rapidi (max 4, separati da virgola)", "t"],
  ];
  const posto = campi.findIndex((c) => c[0] === "potenza");
  for (const c of NUOVI.reverse()) if (!campi.some((x) => x[0] === c[0])) campi.splice(posto, 0, c);
  const CHIAVI = ["porta", "programma_sel", "avvia", "ferma", "preferiti"];

  const cache = {}; // id -> { t, lc, dati, carico }
  const GG = ["D", "L", "M", "M", "G", "V", "S"];

  function durata(ms) {
    const s = Math.round(ms / 1000);
    if (s < 60) return s + " s";
    const m = Math.floor(s / 60), r = s % 60;
    if (m < 60) return m + " min" + (r && m < 10 ? " " + r + " s" : "");
    return Math.floor(m / 60) + " h " + (m % 60) + " min";
  }
  const ora = (t) => new Date(t).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" });

  async function carica(id) {
    const c = cache[id] = cache[id] || {};
    if (c.carico) return;
    c.carico = true;
    try { const d = await api("api/aperture?giorni=7&id=" + encodeURIComponent(id)); if (d.ok) { c.dati = d; c.t = Date.now(); c.lc = (st(id) || {}).last_changed; } else c.errore = d.errore || "non disponibile"; }
    catch (e) { c.errore = e.message; }
    c.carico = false;
    document.querySelectorAll(`.nxp[data-nxp="${CSS.escape(id)}"]`).forEach((n) => { n.innerHTML = corpo(id); });
  }

  function corpo(id) {
    const c = cache[id] || {}, d = c.dati;
    if (!d) return `<div class="nxp-vuoto">${c.errore ? "Statistiche non disponibili" : "Carico le statistiche della porta…"}</div>`;
    const adesso = Date.now(), oggi0 = new Date(); oggi0.setHours(0, 0, 0, 0);
    const giorni = [];
    for (let i = 0; i < 7; i++) { const a = new Date(d.da); a.setDate(a.getDate() + i); const b = new Date(a); b.setDate(b.getDate() + 1); giorni.push({ a: a.getTime(), b: b.getTime(), n: 0, ms: 0, dati: d.dal == null || d.dal < b.getTime() }); }
    let lunga = 0, ultima = null;
    for (const [a, b0] of d.intervalli) {
      const b = b0 || adesso;
      ultima = a;
      for (const g of giorni) {
        if (a >= g.a && a < g.b) g.n++;
        const x = Math.max(a, g.a), y = Math.min(b, g.b);
        if (y > x) g.ms += y - x;
      }
      if (a >= oggi0.getTime()) lunga = Math.max(lunga, b - a);
    }
    const g = giorni[6], conDati = giorni.filter((x) => x.dati && x.a < oggi0.getTime());
    const media = conDati.length ? Math.round(conDati.reduce((s, x) => s + x.n, 0) / conDati.length) : null;
    const max = Math.max(1, ...giorni.map((x) => x.n));
    const s = st(id), aperta = s && s.state === "on";
    return `${aperta ? `<div class="nxp-allarme">Porta aperta da ${durata(adesso - new Date(s.last_changed).getTime())}</div>` : ""}
      <div class="nxp-num">
        <div><b>${g.n}</b><small>aperture oggi</small></div>
        <div><b>${g.ms ? durata(g.ms) : "0 s"}</b><small>porta aperta oggi</small></div>
        <div><b>${lunga ? durata(lunga) : "—"}</b><small>apertura più lunga</small></div>
        <div><b>${ultima ? ora(ultima) : "—"}</b><small>ultima apertura</small></div>
      </div>
      <div class="nxp-graf" role="img" aria-label="Aperture degli ultimi 7 giorni">${giorni.map((x, i) => `<div class="nxp-col ${i === 6 ? "oggi" : ""} ${x.dati ? "" : "nodati"}" title="${x.dati ? x.n + " aperture · " + durata(x.ms) : "nessun dato"}"><span>${x.dati ? x.n : ""}</span><i style="height:${x.dati ? Math.max(4, Math.round(x.n / max * 100)) : 4}%"></i><small>${i === 6 ? "Oggi" : GG[new Date(x.a).getDay()]}</small></div>`).join("")}</div>
      <div class="nxp-nota">${media != null ? `In media ${media} aperture al giorno negli ultimi giorni.` : "Le statistiche si riempiono giorno dopo giorno."}</div>`;
  }

  // ---------------------------------------------------------------- lavaggio
  const NOMI_PROG = { eco: "Eco", intensive: "Intensivo", universal: "Universale", auto_wash: "Auto", auto_plus: "Auto Plus", auto_care: "Auto Care", glass: "Delicato", hygiene: "Igiene", prewash: "Prelavaggio", dishwasher_care: "Pulizia macchina", cotton: "Cotone", synthetic: "Sintetici", wool: "Lana", mix: "Misti", delicate: "Delicati", quick: "Rapido" };
  function nomeProg(v) {
    if (v == null || v === "" || ["unknown", "unavailable"].includes(v)) return "—";
    v = String(v).replace(/^iot_(voice_)?/, "");
    let m = v.match(/^rapid_(\d+)$/); if (m) return "Rapido " + m[1] + "'";
    if (NOMI_PROG[v]) return NOMI_PROG[v];
    v = v.replace(/_/g, " ").replace(/\s+/g, " ").trim();
    return v.charAt(0).toUpperCase() + v.slice(1);
  }
  const FERMI = ["ready", "idle", "off", "standby", "finished", "end", "completed", "unknown", "unavailable", "0", "pronta", "spenta"];
  function inCorso(el) {
    const s = el.stato && st(el.stato), w = numE(el.potenza);
    if (s && !FERMI.includes(String(s.state).toLowerCase())) return true;
    return w != null && w > (Number(el.soglia) || 5);
  }
  function statoTesto(el) {
    const s = el.stato && st(el.stato); if (!s) return "";
    const v = String(s.state).toLowerCase();
    return ({ ready: "Pronta", idle: "Pronta", off: "Spenta", standby: "In attesa", running: "In lavaggio", washing: "In lavaggio", drying: "Asciuga", rinse: "Risciacquo", pause: "In pausa", paused: "In pausa", finished: "Ha finito", end: "Ha finito", delayed: "Partenza programmata", unavailable: "Non raggiungibile" })[v] || nomeProg(v);
  }
  function residuo(el) {
    const s = el.fine && st(el.fine); if (!s) return "";
    const n = parseFloat(s.state); if (isNaN(n) || n <= 0) return "";
    const u = s.attributes.unit_of_measurement; const min = u === "h" ? n * 60 : u === "s" ? n / 60 : n;
    const fine = new Date(Date.now() + min * 60000).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" });
    return (min >= 60 ? Math.floor(min / 60) + " h " + Math.round(min % 60) + " min" : Math.round(min) + " min") + " · finisce alle " + fine;
  }
  function preferiti(el) {
    const ops = (el.programma_sel && st(el.programma_sel) && st(el.programma_sel).attributes.options) || [];
    let l = String(el.preferiti || "").split(",").map((x) => x.trim()).filter(Boolean);
    if (!l.length) l = ["eco", "rapid_49", "intensive", "auto_wash", "universal", "cotton", "synthetic", "quick"].filter((x) => ops.includes(x));
    if (ops.length) l = l.filter((x) => ops.includes(x));
    return l.slice(0, 4);
  }
  function pannelloLavaggio(el, i) {
    const corre = inCorso(el), sel = el.programma_sel && st(el.programma_sel);
    const prog = corre ? nomeProg(sel ? sel.state : "") : "";
    const r = corre ? residuo(el) : "";
    const tasti = corre
      ? (el.ferma && st(el.ferma) ? [`<button class="btn r" data-nxw-ferma="${i}">${ico("stop", "s")}Ferma</button>`] : [])
      : (el.avvia && st(el.avvia) ? preferiti(el).map((p) => `<button class="btn" data-nxw-avvia="${i}" data-prog="${esc(p)}">${ico("play", "s")}${esc(nomeProg(p))}</button>`) : []);
    return `<div class="nxw ${corre ? "corre" : ""}">
      <div class="nxw-stato"><span class="nxw-pallino"></span><div><b>${corre ? "In corso: " + esc(prog) : esc(statoTesto(el) || "Ferma")}</b>${r ? `<small>${esc(r)}</small>` : corre ? "" : sel ? `<small>Ultimo programma: ${esc(nomeProg(sel.state))}</small>` : ""}</div></div>
      ${tasti.length ? `<div class="nxw-tasti" style="--n:${tasti.length}">${tasti.join("")}</div>` : ""}
    </div>`;
  }

  const _scheda = schedaElemento;
  schedaElemento = function (id, el, i) {
    if (id !== "elettrodomestici") return _scheda(id, el, i);
    const base = { ...el }; for (const k of CHIAVI) delete base[k];
    if (!completa()) return _scheda(id, base, i);
    const lavaggio = (el.avvia || el.programma_sel) && ["lavatrice", "lavastoviglie", "asciugatrice", "generico", "", undefined].includes(el.tipo);
    if (lavaggio) { delete base.stato; delete base.fine; delete base.interruttore; }
    let html = _scheda(id, base, i);
    let blocco = "";
    if (lavaggio) blocco += pannelloLavaggio(el, i);
    if (el.porta && st(el.porta)) {
      const c = cache[el.porta], lc = st(el.porta).last_changed;
      if (!c || (!c.carico && (Date.now() - (c.t || 0) > 120000 || c.lc !== lc))) setTimeout(() => carica(el.porta), 0);
      blocco += `<div class="nxp" data-nxp="${esc(el.porta)}">${corpo(el.porta)}</div>`;
    }
    return blocco ? html.replace(/<\/div>\s*$/, blocco + "</div>") : html;
  };

  document.addEventListener("click", async (ev) => {
    const a = ev.target.closest("[data-nxw-avvia]"), f = ev.target.closest("[data-nxw-ferma]");
    if (!a && !f) return;
    const el = elementiDi("elettrodomestici")[Number((a || f).dataset[a ? "nxwAvvia" : "nxwFerma"])]; if (!el) return;
    if (f) { if (!confirm("Fermo " + (el.nome || "il programma") + "?")) return; avviso("Fermo " + (el.nome || "")); return chiama(dom(el.ferma), dom(el.ferma) === "button" ? "press" : "turn_off", { entity_id: el.ferma }); }
    const p = a.dataset.prog;
    if (!confirm("Avvio " + (el.nome || "") + " con il programma " + nomeProg(p) + "?")) return;
    a.disabled = true;
    if (el.programma_sel && st(el.programma_sel)) { await chiama(dom(el.programma_sel), "select_option", { entity_id: el.programma_sel, option: p }); await new Promise((r) => setTimeout(r, 1500)); }
    avviso("Avvio " + nomeProg(p));
    await chiama(dom(el.avvia), dom(el.avvia) === "button" ? "press" : "turn_on", { entity_id: el.avvia });
  });
})();
