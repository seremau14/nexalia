// ================================================================== utenti di Home Assistant che non sono amministratori
// vedono e usano la plancia, ma non le Impostazioni di Nexalia (il server blocca comunque le modifiche)
(() => {
  const vietato = () => S.configuratore === false;
  const _sa = schedeAttive;
  schedeAttive = function () { const s = _sa(); return vietato() ? s.filter((x) => x.id !== "impostazioni") : s; };
  const _ds = disegnaSchede;
  disegnaSchede = function () { _ds(); if (vietato()) document.querySelectorAll('[data-scheda="impostazioni"]').forEach((b) => b.remove()); };
  const _vai = vai;
  vai = function (s) {
    if (s === "impostazioni" && vietato()) { avviso("Le impostazioni di Nexalia le può aprire solo un amministratore di Home Assistant", "err"); return; }
    return _vai(s);
  };
  const _d = disegna;
  disegna = function () { if (S.scheda === "impostazioni" && vietato()) { S.scheda = "agente"; localStorage.setItem("nx_scheda", "agente"); } return _d.apply(this, arguments); };
  document.addEventListener("click", (e) => { if (vietato() && e.target.closest('[data-scheda="impostazioni"],[data-modifica3d]')) { e.preventDefault(); e.stopImmediatePropagation(); avviso("Questa parte la può cambiare solo un amministratore di Home Assistant", "err"); } }, true);
})();
