// ================================================================== Procedura guidata, licenza completa
// Al primo avvio Nexalia guarda cosa c'è in Home Assistant (luci, tapparelle, prese, elettrodomestici…),
// propone le sezioni da mostrare e prepara da sola le card degli elettrodomestici. Si può rifare da
// Impostazioni › Procedura guidata. Non tocca niente finché non premi «Fatto».
(() => {
  const G = { passo: 0, sez: null, el: null, nome: "" };
  const BASE = ["stanze", "comandi", "sicurezza", "persone", "scenari"]; // sezioni che servono a tutti
  const TECNICHE = ["ups", "non_connessi", "termica", "alexa", "allerte", "rete", "batterie", "presenza"]; // utili agli esperti: non le accendo da sola

  // ---------------------------------------------------------------- cosa c'è in casa
  function conteggi() {
    const ids = Object.keys(S.stati).filter((id) => visibile(id));
    const out = [];
    for (const s of SCHEDE) {
      if (["agente", "impostazioni"].includes(s.id) || s.mia) continue;
      const d = SEZ_GEN[s.id];
      let n = null;
      if (d && d.auto) { try { n = ids.filter((id) => d.auto(id)).length; } catch (e) { n = 0; } }
      out.push({ id: s.id, nome: s.nome, ic: s.ic, n, completa: !!s.completa });
    }
    return out;
  }
  const TIPI = [["lavastoviglie", /lavastovigl|dishwasher/], ["lavatrice", /lavatric|washer|washing/], ["asciugatrice", /asciugatr|dryer/], ["frigo", /frigo|fridge|refrigerat/], ["congelatore", /congelat|freezer/], ["forno", /forno|oven/], ["piano", /piano.?cottura|induz|hob/], ["cappa", /cappa|hood/], ["caffe", /caffe|coffee/], ["condizionatore", /condizionat|clima|air.?cond/]];
  const tipoDa = (t) => { for (const [k, re] of TIPI) if (re.test(t)) return k; return "generico"; };
  // un elettrodomestico per dispositivo, con i campi della card già compilati
  function elettrodomestici() {
    const auto = SEZ_GEN.elettrodomestici.auto, giaUsati = new Set();
    for (const el of elementiDi("elettrodomestici")) for (const v of Object.values(el)) if (typeof v === "string") giaUsati.add(v);
    const perDisp = {};
    for (const id of Object.keys(S.stati)) {
      if (!visibile(id) || !auto(id)) continue;
      const e = S.entita.find((x) => x.id === id); if (!e || !e.dispositivo) continue;
      (perDisp[e.dispositivo] = perDisp[e.dispositivo] || []).push(id);
    }
    const out = [];
    for (const [did, ids0] of Object.entries(perDisp)) {
      const d = S.dispositivi.find((x) => x.id === did) || {};
      const tutte = S.entita.filter((x) => x.dispositivo === did && st(x.id)).map((x) => x.id);
      if (tutte.some((id) => giaUsati.has(id))) continue; // c'è già una card per questo dispositivo
      const testo = ((d.nome || "") + " " + tutte.join(" ")).toLowerCase();
      const trova = (dm, re, dc) => tutte.find((id) => dom(id) === dm && (!dc || attr(id, "device_class") === dc) && (!re || re.test(id + " " + (attr(id, "friendly_name") || "").toLowerCase())));
      const tipo = tipoDa(testo);
      const el = { nome: d.nome || nomeE(ids0[0]), tipo, stanza: d.area || "" };
      const pot = trova("sensor", null, "power"); if (pot) el.potenza = pot;
      const sw = trova("switch", /lavastovigl|lavatric|washer|dishwasher|presa|plug|socket|power|^switch\.[a-z0-9_]+$/); if (sw && !/blocco|child|lock|extra|eco|mezzo|tab|3_in_1|apri/.test(sw)) el.interruttore = sw;
      const stato = trova("sensor", /machine_status|stato|status|state|fase|phase/); if (stato) el.stato = stato;
      const fine = trova("sensor", /rimanent|remaining|residuo|fine|end_time|finish/); if (fine) el.fine = fine;
      if (/frigo|congelat/.test(tipo)) {
        const porta = trova("binary_sensor", null, "door"); if (porta) el.porta = porta;
        const t = trova("sensor", tipo === "congelatore" ? /congelat|freezer/ : /frigo|fridge/, "temperature"); if (t) el.stato = t;
        const cl = trova("climate", tipo === "congelatore" ? /congelat|freezer/ : /frigo|fridge/); if (cl) el.regola = cl;
      }
      if (["lavastoviglie", "lavatrice", "asciugatrice"].includes(tipo)) { const sel = trova("select", /programma|program/); if (sel) { el.programma_sel = sel; if (el.interruttore && !el.potenza) { el.avvia = el.interruttore; el.ferma = el.interruttore; } } }
      if (pot && !stato) el.soglia = "3";
      out.push({ el, ok: true, ids: tutte.length });
      // frigorifero combinato: una card anche per il congelatore
      if (tipo === "frigo" && /congelat|freezer/.test(testo)) {
        const c = { nome: "Congelatore", tipo: "congelatore", stanza: el.stanza };
        const t = trova("sensor", /congelat|freezer/, "temperature"); if (t) c.stato = t;
        const cl = trova("climate", /congelat|freezer/); if (cl) c.regola = cl;
        if (t || cl) { el.nome = el.nome.replace(/frigorifero|frigo/i, "").trim() ? el.nome : "Frigorifero"; out.push({ el: c, ok: true, ids: 0 }); }
      }
    }
    return out;
  }
  const NOMI_TIPO = { lavatrice: "Lavatrice", lavastoviglie: "Lavastoviglie", asciugatrice: "Asciugatrice", forno: "Forno", frigo: "Frigorifero", congelatore: "Congelatore", piano: "Piano cottura", cappa: "Cappa", caffe: "Macchina del caffè", condizionatore: "Condizionatore", generico: "Altro" };
  const nomeArea = (a) => { const x = (S.aree || []).find((y) => y.id === a); return x ? x.nome : ""; };

  // ---------------------------------------------------------------- finestra
  function apri() {
    if (!completa()) { finestra(`<div class="tit"><h2>Procedura guidata</h2><button class="btn pic" data-chiudi aria-label="Chiudi">${ico("chiudi", "s")}</button></div>${bloccoCompleta("La procedura guidata è inclusa nella licenza completa", "Nexalia riconosce da sola luci, tapparelle ed elettrodomestici e prepara le card al posto tuo.")}`); return; }
    const att = S.cfg.sezioni || [];
    G.passo = 0; G.nome = ((S.cfg.aspetto || {}).nome_casa) || "";
    G.sez = conteggi().map((s) => ({ ...s, on: att.includes(s.id) || BASE.includes(s.id) || ((s.n || 0) > 0 && !TECNICHE.includes(s.id)) }));
    G.nEl = new Set(Object.keys(S.stati).filter((id) => visibile(id) && SEZ_GEN.elettrodomestici.auto(id)).map((id) => (S.entita.find((x) => x.id === id) || {}).dispositivo).filter(Boolean)).size;
    G.el = elettrodomestici();
    mostra();
  }
  function passi() {
    const trovati = G.sez.filter((s) => s.n);
    const tot = (id) => id === "elettrodomestici" ? G.nEl : (G.sez.find((s) => s.id === id) || {}).n || 0;
    const P = [];
    P.push(`<p class="mut" style="margin-top:0">Ho guardato cosa c'è nella tua casa. In tre passaggi preparo la plancia: puoi cambiare tutto anche dopo, da Impostazioni.</p>
      <div class="gd-trovati">${[["luci", "luci", "luci"], ["finestre", "tapparelle e finestre", "finestra"], ["prese", "prese", "presa"], ["elettrodomestici", "elettrodomestici", "lavatrice"], ["clima", "termostati e clima", "clima"]].filter(([id]) => tot(id)).map(([id, n, ic]) => `<div>${ico(ic)}<b>${tot(id)}</b><span>${n}</span></div>`).join("") || `<div><b>${Object.keys(S.stati).length}</b><span>entità in Home Assistant</span></div>`}</div>
      <label class="campo">Nome della casa<span>Facoltativo, compare accanto a "Casa · Nexalia"</span><input type="text" id="gdNome" maxlength="30" value="${esc(G.nome)}" placeholder="es. Casa al mare"></label>`);
    P.push(`<p class="mut" style="margin-top:0">Queste sono le sezioni della barra. Ho acceso quelle in cui ho trovato qualcosa: tocca per accendere o spegnere.</p>
      <div class="gd-sez">${chip((s) => s.on || s.n == null || s.n > 0)}</div>
      <details class="gd-altre"><summary>Altre sezioni, per ora vuote</summary><div class="gd-sez">${chip((s) => !(s.on || s.n == null || s.n > 0))}</div></details>
      <p class="dim" style="font-size:13px">${trovati.length} sezioni con dispositivi trovati.</p>`);
    P.push(G.el.length ? `<p class="mut" style="margin-top:0">Ho riconosciuto questi elettrodomestici e ho già preparato le loro card. Togli la spunta a quelli che non vuoi.</p>
      <div class="gd-el">${G.el.map((x, i) => `<label class="gd-riga"><input type="checkbox" data-gd-el="${i}" ${x.ok ? "checked" : ""}><div><b>${esc(x.el.nome)}</b><small>${esc(NOMI_TIPO[x.el.tipo] || "Altro")}${x.el.stanza ? " · " + esc(nomeArea(x.el.stanza)) : ""}${x.el.potenza ? " · consumo" : ""}${x.el.stato ? " · stato" : ""}${x.el.porta ? " · porta" : ""}${x.el.regola ? " · temperatura" : ""}</small></div></label>`).join("")}</div>`
      : `<p class="mut" style="margin-top:0">Non ho trovato elettrodomestici nuovi da aggiungere${elementiDi("elettrodomestici").length ? ": quelli che hai sono già nella plancia" : ""}. Se colleghi una lavatrice a una presa smart, potrai aggiungerla da Impostazioni › Elettrodomestici.</p>`);
    return P;
  }
  const chip = (filtro) => G.sez.map((s, i) => (filtro(s) ? `<button class="gd-chip ${s.on ? "on" : ""}" data-gd-sez="${i}" ${s.completa && !completa() ? "disabled" : ""}>${ico(s.ic, "s")}<span>${esc(s.nome)}</span>${s.n ? `<em>${s.n}</em>` : ""}</button>` : "")).join("");
  const TITOLI = ["Benvenuto in Nexalia", "Le sezioni della plancia", "Gli elettrodomestici"];
  function mostra() {
    const P = passi(), n = G.passo;
    finestra(`<div class="tit"><h2>${TITOLI[n]}</h2><button class="btn pic" data-gd-chiudi aria-label="Chiudi">${ico("chiudi", "s")}</button></div>
      <div class="gd-punti">${P.map((_, i) => `<i class="${i === n ? "on" : i < n ? "fatto" : ""}"></i>`).join("")}</div>
      ${P[n]}
      <div class="riga" style="margin-top:16px">${n ? `<button class="btn" data-gd-indietro>Indietro</button>` : `<button class="btn" data-gd-chiudi>Non ora</button>`}<span class="spazio"></span>
      ${n < P.length - 1 ? `<button class="btn p" data-gd-avanti>Avanti</button>` : `<button class="btn p" data-gd-fatto>Fatto</button>`}</div>`);
  }
  function leggi() { const n = document.getElementById("gdNome"); if (n) G.nome = n.value.trim(); }
  async function salva() {
    leggi();
    const sezioni = ["agente", ...G.sez.filter((s) => s.on).map((s) => s.id)];
    const nuovi = G.el.filter((x) => x.ok).map((x) => x.el);
    const sg = JSON.parse(JSON.stringify(S.cfg.sez_gen || {}));
    sg.elettrodomestici = sg.elettrodomestici || {};
    sg.elettrodomestici.elementi = [...(sg.elettrodomestici.elementi || []), ...nuovi];
    if (nuovi.length && !sezioni.includes("elettrodomestici")) sezioni.push("elettrodomestici");
    await salvaCfg({ sezioni, sez_gen: sg, aspetto: { ...(S.cfg.aspetto || {}), nome_casa: G.nome }, guida_fatta: true });
    document.getElementById("finestra").hidden = true;
    disegnaSchede(); disegna();
    avviso(nuovi.length ? `Plancia pronta: ${nuovi.length} ${nuovi.length === 1 ? "elettrodomestico aggiunto" : "elettrodomestici aggiunti"}` : "Plancia pronta");
  }
  document.addEventListener("click", async (ev) => {
    const t = ev.target.closest("[data-gd-sez],[data-gd-avanti],[data-gd-indietro],[data-gd-fatto],[data-gd-chiudi],[data-gd-apri]"); if (!t) return;
    const d = t.dataset;
    if (d.gdApri !== undefined) { ev.preventDefault(); return apri(); }
    if (d.gdSez !== undefined) { const s = G.sez[Number(d.gdSez)]; s.on = !s.on; t.classList.toggle("on", s.on); return; }
    if (d.gdAvanti !== undefined) { leggi(); G.passo++; return mostra(); }
    if (d.gdIndietro !== undefined) { leggi(); G.passo--; return mostra(); }
    if (d.gdFatto !== undefined) return salva();
    if (d.gdChiudi !== undefined) { document.getElementById("finestra").hidden = true; if (!S.cfg.guida_fatta) salvaCfg({ guida_fatta: true }); }
  });
  document.addEventListener("change", (ev) => { const t = ev.target.closest("[data-gd-el]"); if (t) G.el[Number(t.dataset.gdEl)].ok = t.checked; });

  // ---------------------------------------------------------------- al primo avvio (prima delle Novità)
  const nuovaPlancia = () => !S.cfg.guida_fatta && !Object.keys(S.cfg.sez_gen || {}).length && !(S.cfg.backup_trovato);
  const _cn = controllaNovita;
  controllaNovita = function () {
    if (completa() && nuovaPlancia() && document.getElementById("finestra").hidden) { localStorage.setItem("nx_novita_vista", S.versione); apri(); return true; }
    return _cn();
  };
  // ---------------------------------------------------------------- per rifarla: Impostazioni › Procedura guidata
  const _pg = pannelli;
  pannelli = function () {
    const P = _pg();
    P.guida = { cat: "plancia", ic: "stella", tit: "Procedura guidata", kw: "procedura guidata primo avvio configurazione automatica riconosci dispositivi elettrodomestici sezioni benvenuto",
      html: () => `<p class="mut">Nexalia riconosce da sola luci, tapparelle, prese ed elettrodomestici, ti propone le sezioni da mostrare e prepara le card degli elettrodomestici. Non cancella niente di quello che hai già impostato.</p>${completa() ? "" : bloccoCompleta("La procedura guidata è inclusa nella licenza completa", "")}<div class="riga"><button class="btn p" data-gd-apri ${completa() ? "" : "disabled"}>Avvia la procedura guidata</button></div>` };
    return P;
  };
  window.nxGuida = { apri, conteggi, elettrodomestici };
})();
