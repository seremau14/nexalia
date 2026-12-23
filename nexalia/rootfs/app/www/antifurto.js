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

  // comando appena inviato: la card risponde subito, poi si aggiorna quando la centrale cambia stato
  let attesa = null;
  const FRASE = { alarm_arm_away: "Inserimento in corso…", alarm_arm_home: "Inserimento in casa…", alarm_arm_night: "Modalità notte in corso…", alarm_disarm: "Disinserimento in corso…" };
  function inAttesa(id) {
    if (!attesa || attesa.id !== id) return null;
    if (Date.now() - attesa.t > 25000 || (st(id) && st(id).last_changed !== attesa.lc)) { attesa = null; return null; }
    return attesa;
  }
  function avvia(id, srv) {
    attesa = { id, srv, t: Date.now(), lc: st(id) ? st(id).last_changed : "" };
    aggiorna();
    const mio = attesa; setTimeout(() => { if (attesa && attesa === mio) { attesa = null; avviso("La centrale non ha ancora risposto: controlla l'app della centrale", "err"); aggiorna(); } }, 25500);
  }
  function aggiorna() { document.querySelectorAll(".nxa").forEach((el) => { const n = document.createElement("div"); n.innerHTML = window.vCardAntifurto(); if (n.firstElementChild) el.replaceWith(n.firstElementChild); }); }
  window.nxaAggiorna = aggiorna;

  window.vCardAntifurto = function () {
    if (!completa()) return "";
    const s = statoAntifurto(), id = s.id;
    if (!id) return `<section class="card nxa"><div class="nxa-testa"><b>Antifurto</b></div><p class="mut">Nessuna centrale d'allarme in Home Assistant.</p></section>`;
    const at = inAttesa(id);
    const v = s.scattato ? "triggered" : st(id).state, c = at ? "attesa" : classe(v), nd = classe(v) === "nd";
    const f = attr(id, "supported_features");
    const ok = (modo) => modo === "disarmed" || f == null || (Number(f) & BIT[modo]);
    const cp = S.cfg.antifurto_pin || {}, conPin = !!attr(id, "code_format") || cp.attivo;
    const online = attr(id, "connection_status");
    const ajax = !!attr(id, "hub_id") && !!(S.servizi || {}).aegis_ajax; // Ajax: "in casa" è la stessa modalità notte
    return `<section class="card nxa nxa-${c}">
      <div class="nxa-testa"><b>Antifurto</b><small>${esc(nomeE(id))}${online ? " · " + (String(online).toUpperCase() === "ONLINE" ? "in linea" : esc(String(online).toLowerCase())) : ""}</small></div>
      <div class="nxa-stato"><div class="nxa-scudo">${ico(c === "notte" ? "luna" : c === "dis" ? "sicurezza" : "lucchetto", "l")}</div>
        <div><b>${at ? FRASE[at.srv] || "Invio…" : nd ? "Non disponibile" : v === "triggered" ? "ALLARME SCATTATO" : testoAllarme(v)}</b><small>${at ? "comando inviato alla centrale" : nd ? "La centrale non risponde" : da(id)}${conPin && !nd && !at ? " · con PIN" : ""}</small></div></div>
      <div class="nxa-tasti${ajax ? " tre" : ""}">${TASTI.filter(([srv]) => !(ajax && srv === "alarm_arm_home")).map(([srv, modo, nome, ic]) => {
        const att = !nd && !at && v === modo, inv = at && at.srv === srv;
        const dis = nd || !!at || !ok(modo) || v === modo;
        return `<button class="nxa-t ${att ? "on" : ""} ${inv ? "invio" : ""} nxa-t-${modo}" data-nxa="${srv}" data-id="${id}" ${dis ? "disabled" : ""}>${ico(ic)}<span>${nome}</span></button>`;
      }).join("")}</div>
      ${typeof extraAntifurto === "function" ? `<div class="nxa-extra">${extraAntifurto()}</div>` : ""}
      ${panicoPossibile(id) ? `<button class="nxa-panico" data-nxa-panico="${id}" ${nd ? "disabled" : ""}><i></i>${ico("allerta")}<span>Allarme</span><small>tieni premuto</small></button>` : ""}
    </section>`;
  };

  // pulsanti: passano dal tastierino di sempre (PIN di Nexalia o codice della centrale)
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-nxa]"); if (!b || b.disabled) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const id = b.dataset.id, srv = b.dataset.nxa;
    tastierino(id, srv);
    if (!pinPer || pinPer.id !== id || pinPer.servizio !== srv || $("#finestra").hidden) avvia(id, srv); // nessun PIN: il comando è già partito
  }, true);
  // col PIN: la card passa "in corso" appena confermi
  document.addEventListener("click", (e) => { if (e.target.closest("[data-conferma-pin]") && pinPer && pin && document.querySelector(".nxa")) { avvia(pinPer.id, pinPer.servizio); setTimeout(() => { if (!$("#finestra").hidden && attesa) { attesa = null; aggiorna(); } }, 2500); } }, true);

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
