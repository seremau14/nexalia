// ================================================================== elettrodomestici, licenza completa
// 1) Frigorifero e congelatore: statistiche di apertura della porta (aperture al giorno,
//    tempo a porta aperta, grafico degli ultimi 7 giorni) dallo storico di Home Assistant.
// 2) Lavatrice, lavastoviglie, asciugatrice: programma in corso e al massimo 4 comandi
//    essenziali (i programmi preferiti da avviare, oppure Ferma mentre lava).
(() => {
  const campi = SEZ_GEN.elettrodomestici.elementi.campi;
  const NUOVI = [
    E("porta", "Sensore della porta (statistiche delle aperture)", "binario", "Frigorifero e congelatore: aperture al giorno e tempo a porta aperta"),
    E("regola", "Temperatura da impostare", "qualsiasi", "Frigorifero e congelatore: termostato (climate) o numero della temperatura desiderata"),
    E("programma_sel", "Scelta del programma", "qualsiasi", "La tendina «programma» dell'elettrodomestico (select)"),
    E("avvia", "Avvia il programma", "comando", "Pulsante o interruttore che fa partire il lavaggio"),
    E("ferma", "Ferma il programma", "comando"),
    E("durata", "Durata totale del programma (min)", "numerico", "Serve per la barra di avanzamento"),
    ["preferiti", "Programmi rapidi (max 4, separati da virgola)", "t"],
  ];
  const posto = campi.findIndex((c) => c[0] === "potenza");
  for (const c of NUOVI.reverse()) if (!campi.some((x) => x[0] === c[0])) campi.splice(posto, 0, c);
  const CHIAVI = ["regola", "porta", "programma_sel", "avvia", "ferma", "preferiti", "durata"];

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
    return (el.tipo === "lavatrice" || el.tipo === "asciugatrice" ? heroLavatrice(el) : heroLavaggio(el)) + (tasti.length ? `<div class="nxw-tasti" style="--n:${tasti.length}">${tasti.join("")}</div>` : "");
  }

  // ---------------------------------------------------------------- disegni animati
  const num = (id) => { const s = id && st(id); const n = s ? parseFloat(s.state) : NaN; return isNaN(n) ? null : n; };
  const impostata = (el) => { const s = el.regola && st(el.regola); if (!s) return null; const v = dom(el.regola) === "climate" ? s.attributes.temperature : parseFloat(s.state); return v == null || isNaN(v) ? null : Number(v); };
  document.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-nxf-t]"); if (!b) return;
    const [i, d] = b.dataset.nxfT.split("|"); const el = elementiDi("elettrodomestici")[Number(i)]; if (!el || !el.regola) return;
    const s = st(el.regola), cl = dom(el.regola) === "climate";
    const passo = Number(cl ? s.attributes.target_temp_step : s.attributes.step) || 1;
    const min = Number(cl ? s.attributes.min_temp : s.attributes.min), max = Number(cl ? s.attributes.max_temp : s.attributes.max);
    let v = (impostata(el) || 0) + Number(d) * passo; if (!isNaN(min)) v = Math.max(min, v); if (!isNaN(max)) v = Math.min(max, v);
    v = Math.round(v * 10) / 10;
    const span = b.parentElement.querySelector("span"); if (span) span.innerHTML = `<small>Impostata</small>${v.toLocaleString("it-IT")}°`;
    clearTimeout(b.parentElement._t);
    b.parentElement._t = setTimeout(() => { avviso((el.nome || "") + " impostato a " + v.toLocaleString("it-IT") + "°"); cl ? chiama("climate", "set_temperature", { entity_id: el.regola, temperature: v }) : chiama(dom(el.regola), "set_value", { entity_id: el.regola, value: v }); }, 900);
  });
  function heroFreddo(el, i) {
    const t = num(el.stato), gelo = el.tipo === "congelatore";
    const aperta = el.porta && st(el.porta) && st(el.porta).state === "on";
    const fiocchi = gelo ? Array.from({ length: 14 }, (_, k) => `<i style="left:${(k * 37) % 100}%;animation-delay:${(k * 0.53) % 6}s;animation-duration:${5 + (k % 4)}s;font-size:${8 + (k % 3) * 4}px">❄</i>`).join("") : Array.from({ length: 6 }, (_, k) => `<i style="left:${10 + k * 15}%;animation-delay:${k * 0.9}s"></i>`).join("");
    return `<div class="nxf ${gelo ? "gelo" : "frigo"} ${aperta ? "aperta" : ""}">
      <div class="nxf-aria">${fiocchi}</div>
      <svg class="nxf-svg" viewBox="0 0 80 120" aria-hidden="true">
        <rect class="nxf-corpo" x="6" y="4" width="68" height="112" rx="9"/>
        <rect class="nxf-interno" x="11" y="9" width="58" height="102" rx="6"/>
        <g class="nxf-ripiani"><path d="M14 40h52M14 64h52M14 88h52"/></g>
        <g class="nxf-porta"><rect x="6" y="4" width="68" height="112" rx="9"/><rect class="nxf-maniglia" x="62" y="${gelo ? 50 : 24}" width="4" height="22" rx="2"/>${gelo ? "" : '<path class="nxf-riga" d="M10 86h60"/>'}</g>
      </svg>
      <div class="nxf-dati"><b>${t != null ? (Math.round(t * 10) / 10).toLocaleString("it-IT") + "°" : "—"}</b><small>${aperta ? "Porta aperta!" : gelo ? "Congelatore" : "Frigorifero"}</small>
        ${impostata(el) != null ? `<div class="nxf-regola"><button class="btn pic" data-nxf-t="${i}|-1" aria-label="Più freddo">−</button><span><small>Impostata</small>${(Math.round(impostata(el) * 10) / 10).toLocaleString("it-IT")}°</span><button class="btn pic" data-nxf-t="${i}|1" aria-label="Più caldo">+</button></div>` : ""}
        <div class="nxf-term"><i style="width:${t == null ? 0 : gelo ? Math.min(100, Math.max(8, (-t - 10) / 14 * 100)) : Math.min(100, Math.max(8, (12 - t) / 12 * 100))}%"></i></div></div>
    </div>`;
  }
  // scorte della lavastoviglie (sale, brillantante, detersivo) dai sensori dello stesso dispositivo
  const SCORTE = [["Sale", /\bsale\b|salt/i], ["Brillantante", /brillant|rinse.?aid/i]];
  function scorte(el) {
    const disp = new Set(Object.values(el).filter((v) => typeof v === "string" && /^[a-z_]+\.[a-z0-9_]+$/.test(v)).map((v) => { const e = S.entita.find((x) => x.id === v); return e && e.dispositivo; }).filter(Boolean));
    if (!disp.size) return [];
    const out = [];
    for (const [nome, re] of SCORTE) {
      const e = S.entita.find((x) => disp.has(x.dispositivo) && /^binary_sensor\./.test(x.id) && re.test(x.id + " " + nomeE(x.id)) && st(x.id));
      if (e) out.push({ nome, manca: st(e.id).state === "on" });
    }
    return out;
  }
  const htmlScorte = (el) => { const sc = scorte(el); return sc.length ? `<div class="nxd-scorte">${sc.map((x) => `<span class="${x.manca ? "manca" : "ok"}">${x.manca ? "Manca " + x.nome.toLowerCase() : x.nome + " ok"}</span>`).join("")}</div>` : ""; };

  function heroLavaggio(el) {
    const corre = inCorso(el), sel = el.programma_sel && st(el.programma_sel);
    const rim = num(el.fine), tot = num(el.durata);
    const perc = corre && rim != null && tot ? Math.max(3, Math.min(100, Math.round((1 - rim / tot) * 100))) : corre ? null : 0;
    const gocce = Array.from({ length: 10 }, (_, k) => `<i style="left:${8 + k * 9}%;animation-delay:${(k * 0.27) % 1.6}s"></i>`).join("");
    const bolle = Array.from({ length: 8 }, (_, k) => `<b style="left:${10 + k * 11}%;animation-delay:${(k * 0.7) % 3.5}s;width:${5 + (k % 3) * 3}px;height:${5 + (k % 3) * 3}px"></b>`).join("");
    return `<div class="nxd ${corre ? "corre" : ""}">
      <div class="nxd-macchina">
        <div class="nxd-pannello"><span class="nxd-led"></span><span class="nxd-display">${corre && rim != null ? Math.round(rim) + "'" : "--"}</span></div>
        <div class="nxd-vasca">
          <div class="nxd-piatti"><i></i><i></i><i></i><i></i><i></i></div>
          <div class="nxd-gocce">${gocce}</div><div class="nxd-bolle">${bolle}</div>
          <div class="nxd-braccio"><i></i></div>
          <div class="nxd-acqua"></div>
        </div>
      </div>
      <div class="nxd-info">
        <small>${corre ? "In lavaggio" : esc(statoTesto(el) || "Pronta")}</small>
        <b>${esc(corre ? nomeProg(sel ? sel.state : "") : "Pronta a partire")}</b>
        ${corre ? `<span>${esc(residuo(el) || "Sto lavando…")}</span>` : sel ? `<span>Ultimo programma: ${esc(nomeProg(sel.state))}</span>` : ""}
        ${corre ? `<div class="nxd-barra ${perc == null ? "indef" : ""}"><i style="width:${perc == null ? 35 : perc}%"></i></div>${perc != null ? `<em>${perc}%</em>` : ""}` : ""}
        ${htmlScorte(el)}
      </div>
    </div>`;
  }

  // ---------------------------------------------------------------- lavatrice / asciugatrice animata
  let LAVAGGI = {}, lavT = 0;
  async function caricaLavaggi() { lavT = Date.now(); try { const d = await api("api/lavaggi"); if (d.ok) { LAVAGGI = d.lavaggi || {}; ridisegna && ridisegna(); } } catch (e) {} }
  function faseLavatrice(el, w) {
    if (el.tipo === "asciugatrice") return w > 600 ? "Asciuga" : "Gira";
    if (w > 900) return "Scalda l'acqua";
    if (w > 250) return "Centrifuga";
    return "Lava";
  }
  function heroLavatrice(el) {
    if (Date.now() - lavT > 60000) setTimeout(caricaLavaggi, 0);
    const corre = inCorso(el), w = numE(el.potenza), fase = corre ? faseLavatrice(el, w || 0) : "";
    const l = LAVAGGI[el.potenza], da = corre && l && l.inizio ? Math.round((Date.now() - l.inizio) / 60000) : null;
    const dur = da == null ? "" : da >= 60 ? Math.floor(da / 60) + " h " + (da % 60) + " min" : da + " min";
    const vel = fase === "Centrifuga" ? "veloce" : fase === "Scalda l'acqua" ? "piano" : "";
    const bolle = Array.from({ length: 7 }, (_, k) => `<b style="left:${15 + k * 11}%;animation-delay:${(k * 0.6) % 3}s;width:${4 + (k % 3) * 3}px;height:${4 + (k % 3) * 3}px"></b>`).join("");
    return `<div class="nxm ${corre ? "corre" : ""} ${vel}">
      <div class="nxm-macchina">
        <div class="nxm-pannello"><span class="nxm-led"></span><i></i><i></i><span class="nxm-manopola"></span></div>
        <div class="nxm-oblo"><div class="nxm-vetro"><div class="nxm-acqua"></div><div class="nxm-cesto"><i class="c1"></i><i class="c2"></i><i class="c3"></i></div><div class="nxm-bolle">${bolle}</div><div class="nxm-riflesso"></div></div></div>
      </div>
      <div class="nxd-info">
        <small>${corre ? esc(fase) : "Ferma"}</small>
        <b>${corre ? (el.tipo === "asciugatrice" ? "Sta asciugando" : "Sta lavando") : "Pronta"}</b>
        <span>${corre ? (dur ? "In funzione da " + dur : "Appena partita") + (w != null ? " · " + Math.round(w) + " W" : "") : "Ti avviso io quando ha finito"}</span>
        ${corre ? `<div class="nxd-barra indef"><i style="width:35%"></i></div>` : ""}
      </div>
    </div>`;
  }

  const _scheda = schedaElemento;
  schedaElemento = function (id, el, i) {
    if (id !== "elettrodomestici") return _scheda(id, el, i);
    const base = { ...el }; for (const k of CHIAVI) delete base[k];
    if (!completa()) return _scheda(id, base, i);
    const lavaggio = ((el.avvia || el.programma_sel) && ["lavatrice", "lavastoviglie", "asciugatrice", "generico", "", undefined].includes(el.tipo)) || (["lavatrice", "asciugatrice", "lavastoviglie"].includes(el.tipo) && el.potenza && st(el.potenza));
    const freddo = ["frigo", "congelatore"].includes(el.tipo) && el.stato && st(el.stato);
    if (lavaggio) { delete base.stato; delete base.fine; delete base.interruttore; }
    if (freddo) delete base.stato;
    if (lavaggio && ["lavatrice", "asciugatrice"].includes(el.tipo)) delete base.potenza;
    let html = _scheda(id, base, i);
    let blocco = "";
    if (freddo) blocco += heroFreddo(el, i);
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
