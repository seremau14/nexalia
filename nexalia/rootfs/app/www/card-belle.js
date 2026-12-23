// ================================================================== card di luci e tapparelle (licenza completa)
// Tapparella: una finestra disegnata con la tapparella che sale e scende davvero.
// Luce: lampadina che si accende con alone caldo.
(() => {
  const ultima = {}; // ultima posizione disegnata per ogni tapparella, per animare il passaggio
  const LAMPADINA = `<svg viewBox="0 0 48 48" class="nxl-svg" aria-hidden="true">
    <g class="nxl-raggi"><path d="M24 3v5M8.5 9.5l3.5 3.5M39.5 9.5 36 13M3 24h5M40 24h5"/></g>
    <path class="nxl-vetro" d="M24 10c-7.2 0-12.5 5.4-12.5 12.2 0 4.3 2.2 7.4 4.6 9.7 1.4 1.4 2.2 3 2.2 4.6v1h11.4v-1c0-1.6.8-3.2 2.2-4.6 2.4-2.3 4.6-5.4 4.6-9.7C36.5 15.4 31.2 10 24 10Z"/>
    <path class="nxl-filo" d="M20 30c1.2-3 2.6-4.5 4-4.5S26.8 27 28 30"/>
    <rect class="nxl-attacco" x="18.6" y="38.6" width="10.8" height="3.4" rx="1.2"/><rect class="nxl-attacco" x="19.8" y="43" width="8.4" height="2.6" rx="1.2"/>
  </svg>`;

  function finestra(id) {
    const s = st(id), v = s.state;
    let p = s.attributes.current_position;
    if (p == null) p = v === "closed" ? 0 : 100;
    const da = ultima[id] != null ? ultima[id] : p;
    ultima[id] = p;
    const moto = v === "opening" ? "sale" : v === "closing" ? "scende" : "";
    // copertura = parte di finestra nascosta dalla tapparella
    return `<div class="nxt-fin ${moto}" data-nxt="${id}" data-da="${100 - da}" data-a="${100 - p}" aria-hidden="true">
      <div class="nxt-vetro"><i class="nxt-cielo"></i><i class="nxt-luna"></i><i class="nxt-croce"></i></div>
      <div class="nxt-tap" style="height:${100 - da}%"><i class="nxt-fondo"></i></div>
      <div class="nxt-cassonetto"></div>
      <b class="nxt-perc">${v === "opening" ? "▲ sale" : v === "closing" ? "▼ scende" : p + "%"}</b>
    </div>`;
  }

  const _tessera = tessera;
  tessera = function (id) {
    const html = _tessera(id);
    if (!html || !completa()) return html;
    const d = dom(id), s = st(id);
    if (d === "cover" && s && !["awning", "shade", "curtain", "gate", "garage", "door"].includes(s.attributes.device_class)) {
      // nella card basta "Balcone cucina": che sia una tapparella si vede dal disegno
      return html.replace('class="tess ', 'class="tess nxt ').replace(/(<div class="nome">)(?:tapparella|tapparelle|persiana|serranda)\s+(\S)/i, (m, a, c) => a + c.toUpperCase()).replace(/(<\/div><\/div><\/div>)/, `$1${finestra(id)}`);
    }
    if (d === "light" && s) {
      const on = s.state === "on", b = s.attributes.brightness;
      const forza = on ? (b != null ? Math.max(0.35, b / 255) : 1) : 0;
      return html.replace('class="tess ', `class="tess nxl ${on ? "acc" : ""} `).replace(/(<div class="nome">)(?:luce|luci|lampada)\s+(\S)/i, (m, a, c) => a + c.toUpperCase())
        .replace(/<div class="ico">[\s\S]*?<\/div>/, `<div class="ico nxl-ico" style="--f:${forza.toFixed(2)}">${LAMPADINA}</div>`)
        .replace(/^<div class="tess /, `<div style="--f:${forza.toFixed(2)}" class="tess `);
    }
    return html;
  };

  // dopo ogni disegno: la tapparella scorre dalla posizione di prima a quella nuova
  const anima = () => document.querySelectorAll(".nxt-fin[data-da]").forEach((f) => {
    const tap = f.querySelector(".nxt-tap"), a = f.dataset.a;
    f.removeAttribute("data-da");
    if (f.classList.contains("sale")) { tap.style.transition = "height 25s linear"; requestAnimationFrame(() => requestAnimationFrame(() => { tap.style.height = "0%"; })); return; }
    if (f.classList.contains("scende")) { tap.style.transition = "height 25s linear"; requestAnimationFrame(() => requestAnimationFrame(() => { tap.style.height = "100%"; })); return; }
    tap.style.transition = "height 1.4s cubic-bezier(.4,.1,.2,1)";
    requestAnimationFrame(() => requestAnimationFrame(() => { tap.style.height = a + "%"; }));
  });
  new MutationObserver(() => { if (document.querySelector(".nxt-fin[data-da]")) anima(); }).observe(document.body, { childList: true, subtree: true });
})();
