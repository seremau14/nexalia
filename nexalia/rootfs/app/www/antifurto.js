// ================================================================== card dell'antifurto (licenza completa)
// Un'unica card in stile app della centrale: stato grande, Inserisci / Disinserisci / Notte / In casa
// col PIN di Nexalia (o il codice della centrale) e il pulsante Allarme da tenere premuto.
(() => {
  const TASTI = [
    ["alarm_arm_away", "armed_away", "Inserisci", "lucchetto"],
    ["alarm_disarm", "disarmed", "Disinserisci", "sicurezza"],
    ["alarm_arm_night", "armed_night", "Notte", "luna"],
    ["alarm_arm_home", "armed_home", "In casa", "casa"],
  ];
  const BIT = { armed_away: 2, armed_home: 1, armed_night: 4 };
  const panicoPossibile = (id) => !!id && ((Number(attr(id, "supported_features")) & 8) || (attr(id, "hub_id") && ((S.servizi || {}).aegis_ajax || []).includes("press_panic_button")));
  const classe = (v) => ["unavailable", "unknown"].includes(v) ? "nd" : v === "triggered" ? "scattato" : v === "disarmed" ? "dis" : ["arming", "pending"].includes(v) ? "attesa" : v === "armed_night" ? "notte" : "ins";
  const da = (id) => { const t = new Date(st(id).last_changed); return isNaN(t) ? "" : "dalle " + t.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" }); };

  window.vCardAntifurto = function () {
    if (!completa()) return "";
    const s = statoAntifurto(), id = s.id;
    if (!id) return `<section class="card nxa"><div class="nxa-testa"><b>Antifurto</b></div><p class="mut">Nessuna centrale d'allarme in Home Assistant.</p></section>`;
    const v = s.scattato ? "triggered" : st(id).state, c = classe(v), nd = c === "nd";
    const f = attr(id, "supported_features");
    const ok = (modo) => modo === "disarmed" || f == null || (Number(f) & BIT[modo]);
    const cp = S.cfg.antifurto_pin || {}, conPin = !!attr(id, "code_format") || cp.attivo;
    const online = attr(id, "connection_status");
    return `<section class="card nxa nxa-${c}">
      <div class="nxa-testa"><b>Antifurto</b><small>${esc(nomeE(id))}${online ? " · " + (String(online).toUpperCase() === "ONLINE" ? "in linea" : esc(String(online).toLowerCase())) : ""}</small></div>
      <div class="nxa-stato"><div class="nxa-scudo">${ico(c === "notte" ? "luna" : c === "dis" ? "sicurezza" : "lucchetto", "l")}</div>
        <div><b>${nd ? "Non disponibile" : v === "triggered" ? "ALLARME SCATTATO" : testoAllarme(v)}</b><small>${nd ? "La centrale non risponde" : da(id)}${conPin && !nd ? " · con PIN" : ""}</small></div></div>
      <div class="nxa-tasti">${TASTI.map(([srv, modo, nome, ic]) => {
        const att = !nd && v === modo;
        const dis = nd || !ok(modo) || v === modo;
        return `<button class="nxa-t ${att ? "on" : ""} nxa-t-${modo}" data-nxa="${srv}" data-id="${id}" ${dis ? "disabled" : ""}>${ico(ic)}<span>${nome}</span></button>`;
      }).join("")}</div>
      ${typeof extraAntifurto === "function" ? `<div class="nxa-extra">${extraAntifurto()}</div>` : ""}
      ${panicoPossibile(id) ? `<button class="nxa-panico" data-nxa-panico="${id}" ${nd ? "disabled" : ""}><i></i>${ico("allerta")}<span>Allarme</span><small>tieni premuto</small></button>` : ""}
    </section>`;
  };

  // pulsanti: passano dal tastierino di sempre (PIN di Nexalia o codice della centrale)
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-nxa]"); if (!b || b.disabled) return;
    e.preventDefault(); e.stopImmediatePropagation();
    tastierino(b.dataset.id, b.dataset.nxa);
  }, true);

  // Allarme: tieni premuto 2 secondi, poi conferma
  let tPanico = null;
  const ferma = (b) => { clearTimeout(tPanico); tPanico = null; if (b) b.classList.remove("carica"); };
  document.addEventListener("pointerdown", (e) => {
    const b = e.target.closest("[data-nxa-panico]"); if (!b || b.disabled) return;
    b.classList.add("carica");
    tPanico = setTimeout(() => { ferma(b); confermaPanico(b.dataset.nxaPanico); }, 2000);
  });
  ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => document.addEventListener(ev, (e) => { const b = e.target.closest && e.target.closest("[data-nxa-panico]"); if (b && tPanico) { ferma(b); avviso("Tieni premuto Allarme per 2 secondi"); } }, true));
  document.addEventListener("click", (e) => { if (e.target.closest("[data-nxa-panico]")) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);

  function confermaPanico(id) {
    finestra(`<div class="tit"><h2>Inviare l'allarme?</h2><button class="btn pic" data-chiudi aria-label="Chiudi">${ico("chiudi", "s")}</button></div>
      <p>Parte l'allarme panico della centrale <b>${esc(nomeE(id))}</b>: suonano le sirene e, se ce l'hai, viene avvisato l'istituto di vigilanza.</p>
      <div class="riga"><span class="spazio"></span><button class="btn" data-chiudi>Annulla</button><button class="btn r" data-nxa-panico-ok="${id}">Invia allarme</button></div>`);
  }
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-nxa-panico-ok]"); if (!b) return;
    e.preventDefault(); e.stopImmediatePropagation(); b.disabled = true;
    try { await api("api/allarme/panico", { metodo: "POST", corpo: { id: b.dataset.nxaPanicoOk } }); $("#finestra").hidden = true; avviso("Allarme inviato", "ok"); }
    catch (err) { avviso(err.message, "err"); b.disabled = false; }
  }, true);
})();
