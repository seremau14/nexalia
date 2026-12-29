// ================================================================== Timer da cucina e sveglia, licenza completa
// «Ehi Nexalia, imposta un timer di 10 minuti»: il server prepara il timer di Home Assistant e i comandi vocali,
// qui la plancia mostra il conto alla rovescia grande, con +1 minuto, pausa e annulla. Quando scade lo schermo
// lampeggia «Tempo scaduto» finché qualcuno non tocca OK (o per due minuti).
(() => {
  const TIMER = "timer.nexalia_cucina";
  let scaduto = 0, ultimoStato = null, el = null;

  const secondi = (hms) => { const p = String(hms || "0:0:0").split(":").map(Number); return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : 0; };
  const hms = (n) => [Math.floor(n / 3600), Math.floor((n % 3600) / 60), n % 60].map((x) => String(x).padStart(2, "0")).join(":");
  const mmss = (s) => { s = Math.max(0, Math.ceil(s)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(x).padStart(2, "0"); };
  function rimasti(s) {
    if (s.state === "active" && s.attributes.finishes_at) return (new Date(s.attributes.finishes_at).getTime() - Date.now()) / 1000;
    return secondi(s.attributes.remaining);
  }

  function crea() {
    el = document.createElement("div");
    el.id = "nx-timer";
    el.setAttribute("role", "timer");
    el.hidden = true;
    el.innerHTML = `<div class="nxtm-box"><div class="nxtm-tit">Timer</div><div class="nxtm-ora" aria-live="off">0:00</div>
      <div class="nxtm-barra"><i></i></div>
      <div class="nxtm-tasti"><button data-nxtm="piu">+1 min</button><button data-nxtm="pausa">Pausa</button><button data-nxtm="annulla" class="r">Annulla</button></div>
      <div class="nxtm-fine"><button data-nxtm="ok">OK</button></div></div>`;
    document.body.appendChild(el);
    el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-nxtm]"); if (!b) return;
      const s = st(TIMER); const a = b.dataset.nxtm;
      if (a === "ok") { scaduto = 0; return giro(); }
      if (!s) return;
      if (a === "annulla") return chiama("timer", "cancel", { entity_id: TIMER });
      if (a === "pausa") return chiama("timer", s.state === "active" ? "pause" : "start", { entity_id: TIMER });
      if (a === "piu") {
        // un minuto in più: il timer riparte con il tempo rimasto + 60 secondi
        return chiama("timer", "start", { entity_id: TIMER, duration: hms(Math.round(rimasti(s)) + 60) });
      }
    });
  }

  function giro() {
    if (typeof S === "undefined" || !S.stati || typeof completa !== "function") return;
    const s = st(TIMER);
    if (!completa() || !s) { if (el) el.hidden = true; ultimoStato = s ? s.state : null; return; }
    if (!el) crea();
    // scaduto: era attivo ed è tornato fermo proprio all'ora prevista (se lo annulli a mano non lampeggia)
    if (ultimoStato === "active" && s.state === "idle" && S._nxtmFine && Math.abs(Date.now() - S._nxtmFine) < 4000) scaduto = Date.now();
    ultimoStato = s.state;
    const attivo = s.state === "active" || s.state === "paused";
    if (scaduto && Date.now() - scaduto > 120000) scaduto = 0;
    el.hidden = !attivo && !scaduto;
    el.classList.toggle("fine", !!scaduto && !attivo);
    el.classList.toggle("ferma", s.state === "paused");
    if (attivo) {
      const r = rimasti(s), tot = secondi(s.attributes.duration) || r;
      if (s.state === "active") S._nxtmFine = Date.now() + r * 1000;
      el.querySelector(".nxtm-ora").textContent = mmss(r);
      el.querySelector(".nxtm-barra i").style.width = Math.max(0, Math.min(100, (r / tot) * 100)) + "%";
      el.querySelector('[data-nxtm="pausa"]').textContent = s.state === "active" ? "Pausa" : "Riprendi";
      el.querySelector(".nxtm-tit").textContent = s.state === "paused" ? "Timer in pausa" : "Timer";
    } else if (scaduto) {
      el.querySelector(".nxtm-ora").textContent = "0:00";
      el.querySelector(".nxtm-tit").textContent = "Tempo scaduto!";
      el.querySelector(".nxtm-barra i").style.width = "0%";
    }
  }
  const css = document.createElement("style");
  css.textContent = `
#nx-timer{position:fixed;inset:0;z-index:900;display:flex;align-items:center;justify-content:center;background:rgba(6,9,13,.82);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
#nx-timer[hidden]{display:none}
.nxtm-box{text-align:center;padding:28px 34px;border-radius:24px;background:var(--card);border:1px solid var(--line2);min-width:min(92vw,520px)}
.nxtm-tit{font-size:clamp(18px,3.2vw,26px);color:var(--mut);font-weight:600}
.nxtm-ora{font-size:clamp(90px,24vw,220px);line-height:1;font-weight:700;letter-spacing:-.03em;font-variant-numeric:tabular-nums;color:var(--tx);margin:8px 0 14px}
.nxtm-barra{height:10px;border-radius:6px;background:var(--line);overflow:hidden;margin:0 0 22px}
.nxtm-barra i{display:block;height:100%;background:var(--blu);transition:width .3s linear}
.nxtm-tasti,.nxtm-fine{display:flex;gap:12px;justify-content:center}
#nx-timer button{min-height:56px;min-width:110px;padding:0 20px;border-radius:14px;border:1px solid var(--line2);background:var(--card2);font-weight:650;font-size:18px}
#nx-timer button.r{color:var(--rosso)}
.nxtm-fine{display:none}
#nx-timer.ferma .nxtm-ora{color:var(--ambra)}
#nx-timer.fine .nxtm-tasti{display:none}#nx-timer.fine .nxtm-fine{display:flex}
#nx-timer.fine .nxtm-tit,#nx-timer.fine .nxtm-ora{color:var(--rosso);animation:nxtm-lamp 1s steps(2) infinite}
#nx-timer.fine .nxtm-fine button{background:var(--rosso);border-color:var(--rosso);color:#1A0A08;min-width:200px}
@keyframes nxtm-lamp{50%{opacity:.25}}`;
  document.head.appendChild(css);
  setInterval(() => { try { giro(); } catch (e) {} }, 250);

  // ---------------------------------------------------------------- sveglia che suona: «Spegni» o «Tra 5 minuti»
  const SUONA = "input_boolean.nexalia_sveglia_suona";
  let sv = null;
  function giroSveglia() {
    if (typeof S === "undefined" || !S.stati || typeof completa !== "function") return;
    const s = st(SUONA), on = completa() && s && s.state === "on";
    if (!on) { if (sv) sv.hidden = true; return; }
    if (!sv) {
      sv = document.createElement("div"); sv.id = "nx-sveglia"; sv.setAttribute("role", "alertdialog"); sv.setAttribute("aria-label", "Sveglia");
      sv.innerHTML = `<div class="nxtm-box"><div class="nxtm-tit">Buongiorno!</div><div class="nxtm-ora"></div><div class="nxtm-tasti"><button data-nxsv="posponi">Tra 5 minuti</button><button data-nxsv="spegni" class="spegni">Spegni</button></div></div>`;
      document.body.appendChild(sv);
      sv.addEventListener("click", async (e) => {
        const b = e.target.closest("[data-nxsv]"); if (!b) return;
        await chiama("input_boolean", "turn_off", { entity_id: SUONA });
        if (b.dataset.nxsv === "posponi") {
          const d = new Date(Date.now() + 5 * 60000), p = (n) => String(n).padStart(2, "0");
          await chiama("input_datetime", "set_datetime", { entity_id: "input_datetime.nexalia_sveglia", time: p(d.getHours()) + ":" + p(d.getMinutes()) + ":00" });
          await chiama("input_boolean", "turn_on", { entity_id: "input_boolean.nexalia_sveglia_attiva" });
        }
        sv.hidden = true;
      });
    }
    sv.hidden = false;
    sv.querySelector(".nxtm-ora").textContent = new Date().toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" });
  }
  css.textContent += `
#nx-sveglia{position:fixed;inset:0;z-index:901;display:flex;align-items:center;justify-content:center;background:rgba(6,9,13,.88)}
#nx-sveglia[hidden]{display:none}
#nx-sveglia .nxtm-tit{color:var(--ambra)}
#nx-sveglia .nxtm-ora{animation:nxtm-lamp 1.4s ease-in-out infinite}
#nx-sveglia .nxtm-tasti{display:flex;gap:12px;justify-content:center}
#nx-sveglia button{min-height:64px;min-width:150px;padding:0 22px;border-radius:14px;border:1px solid var(--line2);background:var(--card2);font-weight:650;font-size:20px}
#nx-sveglia button.spegni{background:var(--ambra);border-color:var(--ambra);color:#1A1205}`;
  setInterval(() => { try { giroSveglia(); } catch (e) {} }, 500);
})();
