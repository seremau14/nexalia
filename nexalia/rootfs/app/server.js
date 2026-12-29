// Nexalia – server dell'app per Home Assistant
// Nessuna dipendenza esterna: Node 22 (http, fetch e WebSocket integrati).
"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { spawn } = require("child_process");

const VERSIONE = "1.38.0";
const PORTA = Number(process.env.PORTA || 8099);
const DATI = process.env.NEXALIA_DATI || "/data";
const WWW = path.join(__dirname, "www");
const TOKEN = process.env.SUPERVISOR_TOKEN || process.env.HA_TOKEN || "";
const HA_HTTP = process.env.HA_HTTP || "http://supervisor/core";
const HA_WS = process.env.HA_WS || "ws://supervisor/core/websocket";
const LICENZE = process.env.NEXALIA_LICENZE || "https://licenze.nexaliahome.com";
const CLOUDFLARED = process.env.CLOUDFLARED || "/usr/bin/cloudflared";
const FILE_CONFIG = path.join(DATI, "nexalia.json");
const GIORNI_OFFLINE = 7;

// Ora locale della casa (il contenitore lavora in UTC): usa il fuso orario impostato in Home Assistant
function adesso() {
  const tz = global.fusoHA || "Europe/Rome";
  let t;
  try { t = new Date().toLocaleString("sv-SE", { timeZone: tz, hour12: false }); } catch (e) { t = new Date().toISOString().replace("T", " ").slice(0, 19); }
  const [data, orario] = t.split(" ");
  const g = new Date(data + "T12:00:00Z").getUTCDay(); // 0 = domenica
  return { data, hhmm: orario.slice(0, 5), hms: orario.slice(0, 8), giorno: g };
}
const LOG_RECENTI = [];
const log = (...a) => {
  console.log(adesso().hms, ...a);
  try { LOG_RECENTI.push(adesso().hms + " " + a.map((x) => (typeof x === "string" ? x : x instanceof Error ? x.message : JSON.stringify(x))).join(" ").slice(0, 400)); if (LOG_RECENTI.length > 150) LOG_RECENTI.shift(); } catch (e) {}
};
const AVVIO = Date.now();
const statHA = { scollegamenti: 0, ultimo: "", versione: "" };

// ---------------------------------------------------------------- configurazione salvata
const CONFIG_BASE = {
  id_casa: null,
  stanze: [],            // [{id, nome, icona, entita:[entity_id]}]  vuoto = usa le aree di HA
  nascoste: [],          // entità da non mostrare
  posizioni: {},         // casa 3D: {entity_id: {x, y}}  (percentuali nella stanza)
  pianta: {},            // casa 3D: {stanza_id: {x, y, w, h}} in celle
  meteo_allerte: { attive: true, paese: "italy", regione: "", vento: [50, 70, 90], pioggia: [8, 20, 40], caldo: [35, 38, 41], gelo: [0, -5, -10] }, // soglie giallo/arancione/rosso (km/h, mm/h, °C)
  muri: {},              // casa 3D: {stanza_id: {n/s/o/e: [[da, a]]}} tratti di parete, assente = parete intera
  arredi: {},            // casa 3D: {stanza_id: [{t, x, y, r}]} mobili 3D, x/y in celle dentro la stanza
  energia: { solare: "", rete: "", batteria: "", batteria_livello: "", casa: "", contatore_kw: 3, differibili: [] },
  agente: { notifica: "", spegni_luci_uscita: false, avvisa_consumi: true, avvisa_finestre_pioggia: true },
  raccolta: { attiva: false, ora: "20:00", calendario: {} },   // calendario: {"1":"Organico", ...} giorno settimana 1-7 -> tipo (sera prima)
  aspetto: { nome_casa: "" },
  assist: { agente: "", rapidi: true, voce: false, nascondi: false, tts_motore: "", tts_voce: "", altoparlante: "", personalita: "", prompt: "" }, // voce di Home Assistant (Piper, cloud…) e carattere dell'assistente AI
  personalizza: {},      // {entity_id: {nome, icona, gruppo}}
  sezioni_ordine: [],
  generali: { admin: "", intestazione_fissa: true },
  pastiglie: { attive: ["sicurezza", "posta", "rifiuti", "porte", "finestre", "serrature", "aggiornamenti", "clima", "pioggia_adesso"], meteo: "", sensori_meteo: false, temperatura: "", umidita: "", vento: "", pioggia: "", pioggia_oggi: "", posta: "", rifiuti_ora: 18 },
  antifurto: { entita: "", modi: ["armed_home", "armed_away", "armed_night"], scattato: "", scattato_valore: "", sirena: "", zona: "", tasti: [] },
  widget: { compatte: "auto", popup_avvisi: true, elenco: [], avvisi: [] },
  azioni: [],            // [{tipo, icona, nome, entita, lista:[], conferma}]
  sez_gen: {},           // {sezione: {campi:{chiave: entità}, aggiunte:[], escluse:[], extra:{}}}
  mie_sezioni: [],       // [{id, nome, icona, entita:[]}]
  mie_entita: [],        // [{scheda, icona, nome, entita}]: entità in più, in fondo alla scheda scelta
  stanze_cfg: { piani: [], vista: "tessere", stanze: [] }, // stanze come GdAHome: nome, icona, piano, all'aperto, ordine
  home: { riquadri: ["stanze", "diario", "preferiti", "consumo", "persone", "aperture", "allarme"], preferiti: [] },
  sezioni: ["agente", "stanze", "comandi", "energia", "sicurezza", "persone", "scenari", "raccolta"],
  tema: "scuro",
  licenza: { codice: "", stato: "gratuita", scadenza: null, indirizzo: null, tunnel_token: null, ultimo_ok: null, messaggio: "" },
};

// ---------------------------------------------------------------- backup automatico fuori dall'app
// Va nella cartella /share di Home Assistant: resta anche se Nexalia viene disinstallata e reinstallata.
const CARTELLA_BK = process.env.NEXALIA_BACKUP || "/share/nexalia";
const RE_BK = /^nexalia-\d{4}-\d{2}-\d{2}\.json$/;
let backupTrovato = null, tBackup = null, bkErrore = "", bkUltimo = null;
function scriviBackupAuto() {
  if (backupTrovato) return; // installazione nuova: non sovrascrivo il vecchio backup finché non si decide
  try {
    fs.mkdirSync(CARTELLA_BK, { recursive: true });
    const txt = JSON.stringify({ nexalia: VERSIONE, data: new Date().toISOString(), automatico: true, config }, null, 1);
    fs.writeFileSync(path.join(CARTELLA_BK, "ultimo.json.tmp"), txt); fs.renameSync(path.join(CARTELLA_BK, "ultimo.json.tmp"), path.join(CARTELLA_BK, "ultimo.json"));
    fs.writeFileSync(path.join(CARTELLA_BK, "nexalia-" + new Date().toISOString().slice(0, 10) + ".json"), txt);
    for (const n of fs.readdirSync(CARTELLA_BK).filter((x) => RE_BK.test(x)).sort().slice(0, -7)) fs.unlinkSync(path.join(CARTELLA_BK, n));
    bkErrore = ""; bkUltimo = new Date().toISOString();
  } catch (e) { if (bkErrore !== e.message) log("Backup automatico non salvato:", e.message); bkErrore = e.message; }
}
function programmaBackup() { clearTimeout(tBackup); tBackup = setTimeout(scriviBackupAuto, 30000); programmaCloud(); }
function elencoBackupAuto() {
  try { return fs.readdirSync(CARTELLA_BK).filter((x) => RE_BK.test(x)).sort().reverse().map((n) => ({ file: n, giorno: n.slice(8, 18) })); } catch (e) { return []; }
}
function leggiBackupAuto(n) {
  if (n !== "ultimo.json" && !RE_BK.test(n || "")) return null;
  try { const b = JSON.parse(fs.readFileSync(path.join(CARTELLA_BK, n), "utf8")); return b && b.config ? b : null; } catch (e) { return null; }
}
const installazioneNuova = !fs.existsSync(FILE_CONFIG);
if (installazioneNuova) { const b = leggiBackupAuto("ultimo.json"); if (b) backupTrovato = { data: b.data, versione: b.nexalia }; }

function carica() {
  let c = {};
  try { c = JSON.parse(fs.readFileSync(FILE_CONFIG, "utf8")); } catch (e) {}
  const out = JSON.parse(JSON.stringify(CONFIG_BASE));
  for (const k of Object.keys(c)) {
    if (out[k] && typeof out[k] === "object" && !Array.isArray(out[k]) && c[k] && typeof c[k] === "object" && !Array.isArray(c[k])) Object.assign(out[k], c[k]);
    else out[k] = c[k];
  }
  if (!out.id_casa) out.id_casa = crypto.randomBytes(16).toString("hex");
  return out;
}
let config = carica();
function salva() {
  try {
    fs.mkdirSync(DATI, { recursive: true });
    fs.writeFileSync(FILE_CONFIG + ".tmp", JSON.stringify(config, null, 1));
    fs.renameSync(FILE_CONFIG + ".tmp", FILE_CONFIG);
  } catch (e) { log("Salvataggio fallito:", e.message); }
  programmaBackup();
}
// novità: ricordo da che versione si è aggiornato, per mostrare cosa c'è di nuovo
if (config.ultima_versione !== VERSIONE) { config.versione_vecchia = config.ultima_versione || (installazioneNuova ? "" : "1.18.10"); config.ultima_versione = VERSIONE; }
salva();
setInterval(scriviBackupAuto, 24 * 3600e3); // una copia al giorno anche se non cambia nulla

const completa = () => config.licenza.stato === "attiva";

function applicaBackup(c, conLicenza) {
  for (const k of CHIAVI_MODIFICABILI) if (k in c) config[k] = c[k];
  if (c.antifurto_pin && c.antifurto_pin.hash) config.antifurto_pin = c.antifurto_pin;
  if (conLicenza) { config.licenza = { ...config.licenza, ...c.licenza }; if (c.id_casa) config.id_casa = c.id_casa; }
  salva(); inviaSSE("config", configPubblica());
}

// ---------------------------------------------------------------- backup nel cloud, legato alla licenza (completa)
// Le impostazioni partono cifrate (AES-256-GCM, chiave ricavata dal codice di licenza) verso il server licenze,
// che ne tiene l'ultima copia. Su un hardware nuovo, appena si attiva la licenza, Nexalia propone di ripristinarle.
var tCloud = null, bkCloud = { ultimo: null, errore: "" };
const chiaveCloud = () => crypto.createHash("sha256").update("nexalia-backup:" + config.licenza.codice).digest();
function cifraCloud(txt) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv("aes-256-gcm", chiaveCloud(), iv);
  const ct = Buffer.concat([c.update(txt, "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), ct]).toString("base64");
}
function decifraCloud(b64) {
  const b = Buffer.from(b64, "base64"), d = crypto.createDecipheriv("aes-256-gcm", chiaveCloud(), b.subarray(0, 12));
  d.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8");
}
function programmaCloud() { clearTimeout(tCloud); tCloud = setTimeout(() => salvaCloud().catch(() => {}), 10 * 60e3); }
async function salvaCloud() {
  if (!completa() || !config.licenza.codice) return { ok: false, errore: "Il backup nel cloud è incluso nella licenza completa" };
  if (backupTrovato) return { ok: false, errore: "Prima scegli se ripristinare il backup trovato" };
  const c = JSON.parse(JSON.stringify(config)); delete c.licenza; delete c.id_casa;
  const dati = cifraCloud(JSON.stringify({ nexalia: VERSIONE, data: new Date().toISOString(), config: c }));
  try {
    const d = await chiamaLicenze("/api/backup/salva", { codice: config.licenza.codice, id_casa: config.id_casa, dati, versione: VERSIONE });
    if (d.ok) bkCloud = { ultimo: d.data, errore: "" }; else bkCloud.errore = d.errore || "Errore " + d.http;
    return d;
  } catch (e) { bkCloud.errore = e.message; return { ok: false, errore: e.message }; }
}
async function leggiCloud(soloInfo) {
  const d = await chiamaLicenze("/api/backup/leggi", { codice: config.licenza.codice, id_casa: config.id_casa, solo_info: !!soloInfo });
  if (!d.ok || soloInfo) return d;
  const b = JSON.parse(decifraCloud(d.dati));
  return b && b.config ? { ok: true, ...b } : { ok: false, errore: "Backup nel cloud non leggibile" };
}
setTimeout(() => salvaCloud().catch(() => {}), 120e3);
setInterval(() => salvaCloud().catch(() => {}), 24 * 3600e3);

// ---------------------------------------------------------------- PIN dell'antifurto di Nexalia
// Serve quando la centrale non chiede un codice: senza PIN dalla plancia non si disinserisce.
const pinAttivo = () => !!(config.antifurto_pin && config.antifurto_pin.hash);
const centraleChiedeCodice = (id) => { const x = ha.stati[id]; return !!(x && x.attributes && x.attributes.code_format); };
const pinServe = (srv, id) => pinAttivo() && !centraleChiedeCodice(id) && (srv === "alarm_disarm" || (!!config.antifurto_pin.inserire && /^alarm_arm_/.test(srv)));
const hashPin = (pin, sale) => crypto.scryptSync(String(pin), sale, 32).toString("hex");
const tentPin = { n: 0, finoA: 0 };
function verificaPin(pin) {
  if (Date.now() < tentPin.finoA) return { ok: false, errore: "Troppi tentativi sbagliati: riprova tra " + Math.ceil((tentPin.finoA - Date.now()) / 1000) + " secondi" };
  const a = config.antifurto_pin || {};
  const ok = /^\d{4,8}$/.test(String(pin || "")) && crypto.timingSafeEqual(Buffer.from(hashPin(pin, a.sale), "hex"), Buffer.from(a.hash, "hex"));
  if (ok) { tentPin.n = 0; return { ok: true }; }
  tentPin.n++; if (tentPin.n >= 5) { tentPin.finoA = Date.now() + 60000 * (tentPin.n - 4); annota({ tipo: "avviso", icona: "sicurezza", titolo: "PIN dell'antifurto sbagliato " + tentPin.n + " volte" }); }
  return { ok: false, errore: "PIN sbagliato" };
}

// config inviata alla plancia: senza il token del tunnel
function configPubblica() {
  const c = JSON.parse(JSON.stringify(config));
  delete c.licenza.tunnel_token;
  delete c.id_casa;
  c.licenza.completa = completa();
  const pn = c.antifurto_pin || {}; c.antifurto_pin = { attivo: !!pn.hash, inserire: !!pn.inserire };
  if (backupTrovato) c.backup_trovato = backupTrovato;
  return c;
}

// ---------------------------------------------------------------- collegamento a Home Assistant
const ha = { ws: null, pronto: false, id: 1, attese: new Map(), stati: {}, aree: [], dispositivi: [], entita: [], config: {}, servizi: {} };
const clientiSSE = new Set();

function inviaSSE(tipo, dati) {
  const riga = `event: ${tipo}\ndata: ${JSON.stringify(dati)}\n\n`;
  for (const r of clientiSSE) { try { r.write(riga); } catch (e) {} }
}

function wsChiama(msg, timeout = 20000) {
  return new Promise((ok, ko) => {
    if (!ha.ws || !ha.pronto) return ko(new Error("Home Assistant non collegato"));
    const id = ha.id++;
    const t = setTimeout(() => { ha.attese.delete(id); ko(new Error("Home Assistant non risponde")); }, timeout);
    ha.attese.set(id, { ok: (r) => { clearTimeout(t); ok(r); }, ko: (e) => { clearTimeout(t); ko(e); } });
    ha.ws.send(JSON.stringify({ ...msg, id }));
  });
}

async function haRest(metodo, percorso, corpo) {
  const r = await fetch(HA_HTTP + percorso, {
    method: metodo,
    headers: { authorization: "Bearer " + TOKEN, "content-type": "application/json" },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  if (!r.ok) throw new Error("Home Assistant: " + r.status + " " + (await r.text()).slice(0, 200));
  const t = r.headers.get("content-type") || "";
  return t.includes("json") ? r.json() : r.text();
}

// cambia le istruzioni (prompt) di un agente AI di Home Assistant passando dalla sua riconfigurazione, come si fa a mano
async function scriviPrompt(agente, prompt) {
  const reg = await wsChiama({ type: "config/entity_registry/get", entity_id: agente });
  if (!reg || !reg.config_entry_id) throw new Error("Questo assistente non è un agente AI configurabile");
  const val = (sch) => { const d = {}; for (const c of sch || []) { const v = c.description && c.description.suggested_value != null ? c.description.suggested_value : c.default; if (v != null) d[c.name] = v; } return d; };
  let passo;
  if (reg.config_subentry_id) {
    const sub = (await wsChiama({ type: "config_entries/subentries/list", entry_id: reg.config_entry_id })).find((x) => x.subentry_id === reg.config_subentry_id) || {};
    passo = await haRest("POST", "/api/config/config_entries/subentries/flow", { handler: [reg.config_entry_id, sub.subentry_type || "conversation"], subentry_id: reg.config_subentry_id });
    for (let i = 0; i < 5 && passo.type === "form"; i++) {
      const dati = val(passo.data_schema); if ((passo.data_schema || []).some((c) => c.name === "prompt")) dati.prompt = prompt;
      passo = await haRest("POST", "/api/config/config_entries/subentries/flow/" + passo.flow_id, dati);
    }
  } else {
    passo = await haRest("POST", "/api/config/config_entries/options/flow", { handler: reg.config_entry_id });
    for (let i = 0; i < 5 && passo.type === "form"; i++) {
      const dati = val(passo.data_schema); if ((passo.data_schema || []).some((c) => c.name === "prompt")) dati.prompt = prompt;
      passo = await haRest("POST", "/api/config/config_entries/options/flow/" + passo.flow_id, dati);
    }
  }
  if (!["create_entry", "abort"].includes(passo.type) || (passo.type === "abort" && passo.reason !== "reconfigure_successful")) throw new Error("Home Assistant non ha accettato le istruzioni (" + (passo.reason || passo.type) + ")");
  return { esito: passo.type };
}

async function caricaRegistri() {
  const [stati, aree, disp, ent, cfg, serv] = await Promise.all([
    wsChiama({ type: "get_states" }),
    wsChiama({ type: "config/area_registry/list" }).catch(() => []),
    wsChiama({ type: "config/device_registry/list" }).catch(() => []),
    wsChiama({ type: "config/entity_registry/list" }).catch(() => []),
    wsChiama({ type: "get_config" }).catch(() => ({})),
    wsChiama({ type: "get_services" }).catch(() => ({})),
  ]);
  ha.stati = {};
  for (const s of stati) ha.stati[s.entity_id] = s;
  ha.aree = aree.map((a) => ({ id: a.area_id, nome: a.name, icona: a.icon || null }));
  ha.dispositivi = disp.map((d) => ({ id: d.id, area: d.area_id, nome: d.name_by_user || d.name, produttore: d.manufacturer, modello: d.model }));
  ha.entita = ent.map((e) => ({ id: e.entity_id, area: e.area_id, dispositivo: e.device_id, nascosta: !!(e.hidden_by || e.disabled_by), categoria: e.entity_category || null, piattaforma: e.platform || "" }));
  ha.config = { nome: cfg.location_name, unita: cfg.unit_system, lingua: cfg.language, fuso: cfg.time_zone, versione: cfg.version };
  if (cfg.time_zone) global.fusoHA = cfg.time_zone;
  ha.servizi = Object.fromEntries(Object.entries(serv).map(([d, s]) => [d, Object.keys(s)]));
  inviaSSE("ricarica", {});
}

// Collegamento a Home Assistant: se si blocca (nessuna risposta, Home Assistant che si riavvia, proxy del Supervisor fermo)
// si chiude e si riprova da solo, senza dover riavviare Nexalia.
// un errore imprevisto non deve mai spegnere la plancia: lo scriviamo nel registro e si continua
process.on("unhandledRejection", (e) => { try { log("Errore non gestito:", (e && e.stack) || String(e)); } catch (er) {} });
process.on("uncaughtException", (e) => { try { log("Eccezione non gestita:", (e && e.stack) || String(e)); } catch (er) {} });
let haGen = 0, haTentativi = 0;
function riprovaHA(gen, motivo) {
  if (gen !== haGen) return; // questo collegamento è già stato sostituito
  haGen++; ha.pronto = false;
  for (const a of ha.attese.values()) a.ko(new Error("Collegamento chiuso"));
  ha.attese.clear();
  try { ha.ws && ha.ws.close(); } catch (e) {}
  const attesa = Math.min(60000, 5000 * Math.max(1, haTentativi));
  statHA.scollegamenti++; statHA.ultimo = adesso().hms + " " + motivo;
  log(`Home Assistant scollegato (${motivo}), riprovo tra ${Math.round(attesa / 1000)} secondi`);
  setTimeout(collegaHA, attesa);
}
setInterval(() => {
  if (!ha.pronto) return;
  const gen = haGen;
  wsChiama({ type: "ping" }, 15000).catch(() => riprovaHA(gen, "nessuna risposta al controllo"));
}, 30000);
function collegaHA() {
  if (!TOKEN) { log("Manca il token di Home Assistant: la plancia non può leggere i dispositivi."); return; }
  const gen = ++haGen; haTentativi++;
  let ws;
  try { ws = new WebSocket(HA_WS); } catch (e) { log("WebSocket:", e.message); return setTimeout(collegaHA, 5000); }
  ha.ws = ws; ha.pronto = false;
  if (haTentativi > 1) log("Nuovo tentativo di collegamento a Home Assistant (" + haTentativi + ")");
  const tAvvio = setTimeout(() => { if (gen === haGen && !ha.pronto) riprovaHA(gen, "nessuna risposta entro 20 secondi"); }, 20000);
  ws.onmessage = async (ev) => {
    if (gen !== haGen) return;
    let m; try { m = JSON.parse(typeof ev.data === "string" ? ev.data : ev.data.toString()); } catch (e) { return; }
    const lista = Array.isArray(m) ? m : [m];
    for (const msg of lista) {
      if (msg.type === "auth_required") ws.send(JSON.stringify({ type: "auth", access_token: TOKEN }));
      else if (msg.type === "auth_ok") {
        if (gen !== haGen) { try { ws.close(); } catch (e) {} return; }
        clearTimeout(tAvvio); haTentativi = 0;
        ha.pronto = true; statHA.versione = msg.ha_version || ""; log("Collegato a Home Assistant", msg.ha_version || ""); setTimeout(() => caricaUtentiHA().catch(() => {}), 3000);
        try {
          await wsChiama({ type: "subscribe_events", event_type: "state_changed" });
          for (const e of ["area_registry_updated", "entity_registry_updated", "device_registry_updated"]) await wsChiama({ type: "subscribe_events", event_type: e });
          await caricaRegistri();
          setTimeout(() => { try { controllaUscita(); controllaAllarme(); controllaConsumi(); } catch (e) {} }, 8000);
          setTimeout(() => comandiRapidiVoce().catch(() => {}), 10000);
          setTimeout(() => preparaTimerVoce().catch((e) => log("Timer a voce:", e.message)), 14000);
          setTimeout(() => preparaAssistenteVoce().catch((e) => log("Assistente a voce:", e.message)), 18000);
          setTimeout(() => aggiornaAllerteMeteo().catch(() => {}), 12000);
        } catch (e) { log("Iscrizione eventi fallita:", e.message); }
      } else if (msg.type === "auth_invalid") { log("Token di Home Assistant rifiutato:", msg.message || ""); }
      else if (msg.type === "result" || msg.type === "pong") {
        const a = ha.attese.get(msg.id); if (!a) continue; ha.attese.delete(msg.id);
        msg.type === "pong" || msg.success ? a.ok(msg.result) : a.ko(new Error((msg.error && msg.error.message) || "Errore Home Assistant"));
      } else if (msg.type === "event" && msg.event) {
        const e = msg.event;
        if (e.event_type === "state_changed") {
          const { entity_id, new_state, old_state } = e.data;
          if (new_state) ha.stati[entity_id] = new_state; else delete ha.stati[entity_id];
          inviaSSE("stato", { id: entity_id, s: new_state });
          try { agenteCambio(entity_id, old_state, new_state); } catch (er) { log("Agente:", er.message); }
          try { controllaCampanello(entity_id, old_state, new_state); } catch (er) { log("Campanello:", er.message); }
          if (entity_id.startsWith("sensor.") && LAVAGGI !== undefined) { try { controllaLavaggi(); } catch (er) {} }
          { const rc = cfgRC(); if (entity_id === rc.batteria || entity_id === rc.presa) { try { controllaRicarica(); } catch (er) {} } }
          try { if (old_state && new_state && old_state.state !== new_state.state) avvisiAlexa(entity_id, new_state); } catch (er) {}
        } else { clearTimeout(ha.tRicarica); ha.tRicarica = setTimeout(() => caricaRegistri().catch(() => {}), 1500); }
      }
    }
  };
  ws.onclose = (ev) => { clearTimeout(tAvvio); riprovaHA(gen, "connessione chiusa" + (ev && ev.code ? " " + ev.code : "")); };
  ws.onerror = (ev) => {
    if (gen !== haGen) return;
    log("Errore di collegamento a Home Assistant:", (ev && (ev.message || (ev.error && ev.error.message))) || "sconosciuto");
    if (!ha.pronto) { clearTimeout(tAvvio); riprovaHA(gen, "collegamento non riuscito"); }
  };
}

// ---------------------------------------------------------------- agente
const diario = []; // [{t, tipo:"info"|"fatto"|"avviso", icona, titolo, testo, stanza}]
function annota(voce) {
  const v = { t: Date.now(), tipo: "info", ...voce };
  diario.unshift(v); if (diario.length > 150) diario.pop();
  inviaSSE("diario", v);
  return v;
}
const nome = (id) => (ha.stati[id] && ha.stati[id].attributes.friendly_name) || id;
const dominio = (id) => id.split(".")[0];
const classe = (id) => (ha.stati[id] && ha.stati[id].attributes.device_class) || "";
function areaDi(id) {
  for (const st of config.stanze) if ((st.entita || []).includes(id)) return st.nome;
  const e = ha.entita.find((x) => x.id === id); if (!e) return "";
  let a = e.area; if (!a && e.dispositivo) { const d = ha.dispositivi.find((x) => x.id === e.dispositivo); a = d && d.area; }
  const ar = ha.aree.find((x) => x.id === a); return ar ? ar.nome : "";
}
async function servizio(dom, srv, dati) {
  return wsChiama({ type: "call_service", domain: dom, service: srv, service_data: dati || {} });
}
// ---------------------------------------------------------------- avvisi a voce e sul telefono, avviso per avviso (licenza completa)
// per ogni tipo di avviso si sceglie dove arriva: telefono, Alexa (Echo), Google Home (casse Google/Nest)
const CANALI_CAT = ["rifiuti", "urgenti", "sicurezza", "campanello", "meteo", "persone", "elettrodomestici", "casa"];
const CANALI_PREDEF = { attivo: false, matrice: {}, google: { casse: [], tts: "" }, alexa: { echi: [] }, notte: true, notte_da: "22:30", notte_a: "07:30" };
const cfgCanali = () => { const c = (config.generali || {}).canali || {}; return { ...CANALI_PREDEF, ...c, google: { ...CANALI_PREDEF.google, ...(c.google || {}) }, alexa: { ...CANALI_PREDEF.alexa, ...(c.alexa || {}) } }; };
const casseGoogle = () => ha.entita.filter((e) => e.piattaforma === "cast" && e.id.startsWith("media_player.") && !e.nascosta).map((e) => e.id);
const echiAlexa = () => ha.entita.filter((e) => e.id.startsWith("media_player.") && !e.nascosta && (e.piattaforma === "alexa_media" || e.piattaforma === "vaca" || /echo|alexa/i.test(e.id + " " + nome(e.id)))).map((e) => e.id);
const eAlexaMedia = (id) => (ha.entita.find((e) => e.id === id) || {}).piattaforma === "alexa_media";
const motoriTts = () => Object.keys(ha.stati).filter((id) => id.startsWith("tts."));
async function diGoogle(testo, casse, preferito) {
  const c = cfgCanali(), lista = (casse || c.google.casse || []).filter((x) => ha.stati[x]);
  const motore = (c.google.tts && ha.stati[c.google.tts]) ? c.google.tts : motoriTts().find((x) => (preferito || /google|cloud/).test(x)) || motoriTts()[0];
  if (!lista.length || !testo || !motore) return false;
  try { await servizio("tts", "speak", { entity_id: motore, media_player_entity_id: lista, message: testo, cache: true }); return true; }
  catch (e) { log("Google Home non raggiungibile:", e.message); return false; }
}
// Alexa: gli Echo di Alexa Media Player annunciano, gli altri (VACA, LineageOS…) parlano con la sintesi vocale di Home Assistant
async function diAlexa(testo, echi) {
  const lista = (echi || []).filter((x) => ha.stati[x]); if (!lista.length || !testo) return false;
  const am = lista.filter(eAlexaMedia), altri = lista.filter((x) => !eAlexaMedia(x));
  if (am.length) await diQualcosa(testo, am, (sezX("notifiche").extra || {}).modo);
  if (altri.length) await diGoogle(testo, altri, /piper|google|cloud/);
  return true;
}
function echiScelti() { const c = cfgCanali(), x = sezX("notifiche").extra || {}; return (c.alexa.echi && c.alexa.echi.length ? c.alexa.echi : x.echi) || []; }
// true se l'avviso è stato gestito qui (allora non si usano le vecchie impostazioni)
async function avvisaCanali(titolo, testo, categoria, extra) {
  const c = cfgCanali();
  // una categoria non ancora impostata nella tabella dei canali segue gli avvisi normali, invece di andare persa
  if (!completa() || !c.attivo || !c.matrice[categoria]) return false;
  const r = c.matrice[categoria], frase = (extra && extra.voce) || testo || titolo;
  const silenzio = c.notte && !["urgenti", "campanello"].includes(categoria) && inFascia(c.notte_da, c.notte_a, adesso().hhmm);
  if (r.alexa && !silenzio) diAlexa(frase, echiScelti());
  if (r.google && !silenzio) diGoogle(frase);
  if (r.tel) await aiTelefoni(titolo, testo, categoria, { ...(extra || {}), ignoraCategorie: true });
  return true;
}

// ---------------------------------------------------------------- notifiche sul telefono (app Home Assistant)
const telefoniNotify = () => (ha.servizi.notify || []).filter((x) => /^mobile_app_/.test(x));
const pannelloURL = () => "/" + String(process.env.HOSTNAME || "nexalia").replace(/-/g, "_");
const NT_PREDEF = { telefoni: [], categorie: ["urgenti", "sicurezza", "campanello", "meteo", "casa"], notte: false, notte_da: "23:00", notte_a: "07:00" };
const cfgNT = () => ({ ...NT_PREDEF, ...(config.notifiche_tel || {}) });
async function avvisoMeteo(titolo, testo, categoria, extra) { if (!(await avvisaCanali(titolo, testo, categoria, { ...(extra || {}), voce: titolo + ". " + String(testo || "").split(" – ")[0] }))) return aiTelefoni(titolo, testo, categoria, extra); }
async function aiTelefoni(titolo, testo, categoria, extra = {}) {
  if (!completa()) return 0;
  const c = cfgNT(), tel = (c.telefoni || []).filter((t) => telefoniNotify().includes(t));
  const catTel = ["rifiuti", "elettrodomestici"].includes(categoria) ? "casa" : categoria;
  if (!tel.length || (!(extra && extra.ignoraCategorie) && !(c.categorie || []).includes(catTel))) return 0;
  if (c.notte && categoria !== "urgenti" && categoria !== "campanello" && inFascia(c.notte_da, c.notte_a, adesso().hhmm)) return 0;
  const urg = categoria === "urgenti";
  const data = { url: pannelloURL(), clickAction: pannelloURL(), group: "nexalia-" + categoria, tag: extra.tag || undefined, channel: urg ? "Nexalia urgenti" : "Nexalia", importance: urg ? "high" : "default", priority: urg ? "high" : "normal", ttl: urg ? 0 : undefined };
  if (extra.immagine) data.image = extra.immagine;
  if (urg) data.push = { sound: { name: "default", critical: 1, volume: 1 }, "interruption-level": "critical" };
  else if (categoria === "campanello") { data.priority = "high"; data.importance = "high"; data.ttl = 0; data.push = { "interruption-level": "time-sensitive" }; }
  let ok = 0;
  for (const t of tel) { try { await servizio("notify", t, { title: titolo, message: testo || titolo, data }); ok++; } catch (e) { log("Notifica al telefono non inviata (" + t + "):", e.message); } }
  return ok;
}
async function notifica(titolo, testo, categoria = "casa", extra) {
  if (await avvisaCanali(titolo, testo, categoria, extra)) return;
  annunciaEcho(testo || titolo, categoria === "rifiuti" || categoria === "elettrodomestici" ? "casa" : categoria);
  if (completa() && cfgNT().telefoni.length) { await aiTelefoni(titolo, testo, categoria, extra); return; }
  const n = config.agente.notifica;
  try {
    if (n && n.startsWith("notify.")) await servizio("notify", n.slice(7), { title: titolo, message: testo });
    else await servizio("persistent_notification", "create", { title: titolo, message: testo, notification_id: "nexalia_" + Date.now() });
  } catch (e) { log("Notifica non inviata:", e.message); }
}

// ---------------------------------------------------------------- «la lavatrice ha finito» (licenza completa)
// capito dal consumo: in funzione sopra la soglia per almeno 1 minuto, finito quando resta sotto per 5 minuti
const ELETTRO_TIPI = { lavatrice: "La lavatrice", lavastoviglie: "La lavastoviglie", asciugatrice: "L'asciugatrice" };
const ELETTRO_RE = [["lavatrice", /lavatric|washer|washing/], ["lavastoviglie", /lavastovigl|dishwasher/], ["asciugatrice", /asciugatr|dryer/]];
const cfgFL = () => ({ attivo: true, esclusi: [], ...((config.generali || {}).fine_lavaggio || {}) });
const LAVAGGI = {}, FL_T = Number(process.env.NEXALIA_TEMPI_LAVAGGI) || 1; // solo per le prove: accorcia i tempi
function elettroSorvegliati() {
  const el = (((config.sez_gen || {}).elettrodomestici || {}).elementi || []).filter((e) => e && ELETTRO_TIPI[e.tipo] && e.potenza && ha.stati[e.potenza])
    .map((e) => ({ id: e.potenza, tipo: e.tipo, nome: e.nome || ELETTRO_TIPI[e.tipo].replace(/^(La |L')/, ""), soglia: Number(e.soglia) || 8 }));
  const usati = new Set(el.map((x) => x.id));
  for (const [id, x] of Object.entries(ha.stati)) {
    if (!id.startsWith("sensor.") || usati.has(id)) continue;
    const a = x.attributes || {};
    if (a.device_class !== "power" && !/^k?W$/.test(a.unit_of_measurement || "")) continue;
    const t = (id + " " + (a.friendly_name || "")).toLowerCase(), r = ELETTRO_RE.find(([, re]) => re.test(t));
    if (r) el.push({ id, tipo: r[0], nome: a.friendly_name || id, soglia: 8, auto: true });
  }
  const esc_ = cfgFL().esclusi || [];
  return el.map((e) => ({ ...e, escluso: esc_.includes(e.id) }));
}
const wattDi = (id) => { const x = ha.stati[id]; if (!x) return NaN; const v = parseFloat(x.state); return /kW/.test((x.attributes || {}).unit_of_measurement || "") ? v * 1000 : v; };
function controllaLavaggi() {
  if (!completa() || cfgFL().attivo === false) return;
  const ora = Date.now();
  for (const e of elettroSorvegliati()) {
    if (e.escluso) continue;
    const w = wattDi(e.id); if (isNaN(w)) continue;
    const s = LAVAGGI[e.id] || (LAVAGGI[e.id] = { acceso: false, sopraDa: 0, sottoDa: 0, inizio: 0 });
    if (w > e.soglia) {
      s.sottoDa = 0; if (!s.sopraDa) s.sopraDa = ora;
      if (!s.acceso && ora - s.sopraDa >= 60000 * FL_T) { s.acceso = true; s.inizio = s.sopraDa; }
    } else {
      s.sopraDa = 0;
      if (s.acceso) {
        if (!s.sottoDa) s.sottoDa = ora;
        if (ora - s.sottoDa >= 5 * 60000 * FL_T) {
          s.acceso = false; s.sottoDa = 0;
          const min = Math.round((ora - 5 * 60000 * FL_T - s.inizio) / 60000 / FL_T);
          if (min >= 10) {
            const chi = ELETTRO_TIPI[e.tipo], dur = min >= 60 ? Math.floor(min / 60) + " h " + (min % 60) + " min" : min + " min";
            annota({ icona: "energia", titolo: chi + " ha finito", testo: "Programma durato circa " + dur, stanza: "Casa" });
            notifica("Nexalia", chi + " ha finito", "elettrodomestici").catch(() => {});
          }
        }
      }
    }
  }
}
setInterval(() => { try { controllaLavaggi(); } catch (e) { log("Lavaggi:", e.message); } }, Math.max(500, 30000 * FL_T));
// fine programma dallo stato (per gli elettrodomestici senza misura dei consumi, per esempio hOn) e porta rimasta aperta
const STATO_ON = /^(running|run|in funzione|on_?going|washing|lavaggio|drying|pause|paused|in pausa|rinse|prewash)$/i;
const STATO_OFF = /^(ending|end|ready|idle|off|finished|fine|complete|completed|pronto|pronta|spento|standby)$/i;
const STATI_EL = {}, PORTE_EL = {}, SCORTE_EL = {};
function controllaElettro() {
  if (!completa()) return;
  const ora = Date.now(), elementi = (((config.sez_gen || {}).elettrodomestici || {}).elementi || []).filter(Boolean);
  if (cfgFL().attivo !== false) for (const e of elementi) {
    if (!ELETTRO_TIPI[e.tipo] || (e.potenza && ha.stati[e.potenza]) || !e.stato || !ha.stati[e.stato]) continue;
    if ((cfgFL().esclusi || []).includes(e.stato)) continue;
    const v = String(ha.stati[e.stato].state || ""), s = STATI_EL[e.stato] || (STATI_EL[e.stato] = { acceso: STATO_ON.test(v), inizio: ora });
    if (STATO_ON.test(v)) { if (!s.acceso) { s.acceso = true; s.inizio = ora; } }
    else if (STATO_OFF.test(v) && s.acceso) {
      s.acceso = false; const min = Math.round((ora - s.inizio) / 60000);
      if (min >= 10) {
        const chi = ELETTRO_TIPI[e.tipo], dur = min >= 60 ? Math.floor(min / 60) + " h " + (min % 60) + " min" : min + " min";
        annota({ icona: "energia", titolo: chi + " ha finito", testo: "Programma durato circa " + dur, stanza: "Casa" });
        notifica("Nexalia", chi + " ha finito", "elettrodomestici").catch(() => {});
      }
    }
  }
  // sale e brillantante finiti (sensori dello stesso dispositivo dell'elettrodomestico)
  for (const e of elementi) {
    if (!ELETTRO_TIPI[e.tipo] && e.tipo !== "lavastoviglie") continue;
    const disp = new Set(Object.values(e).filter((v) => typeof v === "string").map((v) => { const x = ha.entita.find((y) => y.id === v); return x && x.dispositivo; }).filter(Boolean));
    if (!disp.size) continue;
    for (const [cosa, re] of [["il sale", /\bsale\b|salt/i], ["il brillantante", /brillant|rinse.?aid/i]]) {
      const x = ha.entita.find((y) => disp.has(y.dispositivo) && y.id.startsWith("binary_sensor.") && re.test(y.id + " " + nome(y.id)) && ha.stati[y.id]);
      if (!x) continue;
      const ora_ = ha.stati[x.id].state, prima = SCORTE_EL[x.id]; SCORTE_EL[x.id] = ora_;
      if (prima === "off" && ora_ === "on") {
        const chi = ELETTRO_TIPI[e.tipo] || "La lavastoviglie", testo = chi + ": è finito " + cosa + ", aggiungilo";
        annota({ icona: "energia", titolo: testo, stanza: "Casa" });
        notifica("Nexalia", testo, "elettrodomestici").catch(() => {});
      }
    }
  }
  for (const e of elementi) {
    if (!e.porta || !ha.stati[e.porta]) continue;
    const aperta = ha.stati[e.porta].state === "on", p = PORTE_EL[e.porta] || (PORTE_EL[e.porta] = { da: 0, avvisi: 0 });
    if (!aperta) { p.da = 0; p.avvisi = 0; continue; }
    if (!p.da) p.da = ora;
    const min = (ora - p.da) / 60000, prossimo = 2 + p.avvisi * 3; // dopo 2 minuti, poi ogni 3 (al massimo 3 avvisi)
    if (p.avvisi < 3 && min >= prossimo) {
      p.avvisi++; const nome = e.nome || "elettrodomestico", m = Math.floor(min);
      const testo = "La porta del " + nome.toLowerCase() + " è aperta da " + m + " minuti: chiudila";
      if (p.avvisi === 1) annota({ icona: "energia", titolo: "Porta " + nome.toLowerCase() + " aperta", testo, stanza: "Casa" });
      notifica("Nexalia", testo, "elettrodomestici").catch(() => {});
    }
  }
}
setInterval(() => { try { controllaElettro(); } catch (e) { log("Elettrodomestici:", e.message); } }, 20000);

// ---------------------------------------------------------------- ricarica intelligente del tablet (licenza completa)
// la presa del caricatore si accende quando la batteria scende alla soglia minima e si spegne alla massima
const RC_PREDEF = { attivo: false, batteria: "", presa: "", min: 20, max: 99 };
const cfgRC = () => ({ ...RC_PREDEF, ...((config.generali || {}).ricarica || {}) });
const RC = { mancaDa: 0, avvisato: false, ultima: 0, T: Number(process.env.NEXALIA_TEMPI_RICARICA) || 1 };
const livelloBatteria = (id) => { const x = ha.stati[id]; const v = x ? parseFloat(x.state) : NaN; return isFinite(v) ? v : NaN; };
function batterieDisponibili() {
  return Object.entries(ha.stati).filter(([id, x]) => id.startsWith("sensor.") && ((x.attributes || {}).device_class === "battery" || /batter/.test(id)) && ((x.attributes || {}).unit_of_measurement === "%"))
    .map(([id, x]) => ({ id, nome: (x.attributes || {}).friendly_name || id, v: livelloBatteria(id), tablet: /tablet|teclast|fully|kiosk|tab\b|pad\b|lenovo|samsung|galaxy|android|plancia|muro/i.test(id + " " + ((x.attributes || {}).friendly_name || "")) }))
    .sort((a, b) => (b.tablet - a.tablet) || a.nome.localeCompare(b.nome));
}
const preseDisponibili = () => Object.entries(ha.stati).filter(([id]) => id.startsWith("switch.") || id.startsWith("input_boolean.")).filter(([id]) => { const e = ha.entita.find((x) => x.id === id); return !(e && (e.nascosta || e.categoria)); })
  .map(([id, x]) => ({ id, nome: (x.attributes || {}).friendly_name || id, stato: x.state }));
async function accendiPresa(id, on) { await servizio(id.split(".")[0], on ? "turn_on" : "turn_off", { entity_id: id }); RC.ultima = Date.now(); }
function controllaRicarica() {
  const c = cfgRC();
  if (!completa() || !c.attivo || !c.batteria || !c.presa) return;
  const p = ha.stati[c.presa]; if (!p || p.state === "unavailable") return;
  const ora = Date.now(), v = livelloBatteria(c.batteria), min = Number(c.min) || 20, max = Number(c.max) || 99;
  if (isNaN(v)) {
    // il tablet non manda più la batteria: dopo 30 minuti accendo il caricatore per sicurezza e avviso una volta
    if (!RC.mancaDa) RC.mancaDa = ora;
    if (!RC.avvisato && ora - RC.mancaDa >= 30 * 60000 * RC.T) {
      RC.avvisato = true;
      if (p.state === "off") accendiPresa(c.presa, true).catch(() => {});
      annota({ icona: "batteria", titolo: "Tablet: batteria non disponibile", testo: "Ho acceso il caricatore per sicurezza", stanza: "Casa" });
      notifica("Nexalia", "Il tablet a muro non manda più il livello della batteria: ho acceso il caricatore per sicurezza.", "casa").catch(() => {});
    }
    return;
  }
  RC.mancaDa = 0; RC.avvisato = false;
  if (ora - RC.ultima < 60000 * RC.T) return; // niente accendi/spegni a raffica
  if (v <= min && p.state === "off") { accendiPresa(c.presa, true).catch((e) => log("Ricarica:", e.message)); annota({ icona: "batteria", titolo: "Tablet in carica", testo: "Batteria al " + Math.round(v) + "%", stanza: "Casa" }); }
  else if (v >= max && p.state === "on") { accendiPresa(c.presa, false).catch((e) => log("Ricarica:", e.message)); annota({ icona: "batteria", titolo: "Tablet carico", testo: "Batteria al " + Math.round(v) + "%: caricatore spento", stanza: "Casa" }); }
}
setInterval(() => { try { controllaRicarica(); } catch (e) { log("Ricarica:", e.message); } }, Math.max(500, 60000 * RC.T));

// ---------------------------------------------------------------- campanello: telecamera in primo piano e notifica
const CB_PREDEF = { attivo: true, campanello: "", telecamera: "", apri: "", durata: 60, suono: true };
const cfgCB = () => ({ ...CB_PREDEF, ...((config.generali || {}).campanello || {}) });
function campanelloRilevato() {
  const c = cfgCB(), el = (((config.sez_gen || {}).citofono || {}).elementi || []).find((x) => x && x.campanello) || {};
  const tutte = Object.keys(ha.stati);
  const camp = (c.campanello && ha.stati[c.campanello] ? c.campanello : "") || (el.campanello && ha.stati[el.campanello] ? el.campanello : "")
    || tutte.find((id) => /^(binary_sensor|event)\./.test(id) && (ha.stati[id].attributes || {}).device_class === "doorbell")
    || tutte.find((id) => /^(binary_sensor|event)\./.test(id) && /doorbell|campanell|ring_/.test(id)) || "";
  const reg = (id) => ha.entita.find((x) => x.id === id) || {};
  const devCamp = camp ? reg(camp).dispositivo : null;
  const tel = (c.telecamera && ha.stati[c.telecamera] ? c.telecamera : "") || (el.telecamera && ha.stati[el.telecamera] ? el.telecamera : "")
    || (devCamp ? tutte.find((id) => id.startsWith("camera.") && reg(id).dispositivo === devCamp) : "")
    || tutte.find((id) => id.startsWith("camera.") && /porta|ingresso|citofon|door|front|campanell|cancello/.test(id + " " + ((ha.stati[id].attributes || {}).friendly_name || "").toLowerCase())) || "";
  return { campanello: camp, telecamera: tel, apri: c.apri || el.apri || "" };
}
let ultimoDlin = 0;
function controllaCampanello(id, vecchio, nuovo) {
  if (!completa()) return;
  const c = cfgCB(); if (c.attivo === false) return;
  const r = campanelloRilevato(); if (!r.campanello || id !== r.campanello || !nuovo || !vecchio) return;
  const d = id.split(".")[0];
  const suona = d === "binary_sensor" ? nuovo.state === "on" && vecchio.state !== "on" : d === "event" ? nuovo.state !== vecchio.state && !["unavailable", "unknown"].includes(vecchio.state) && nuovo.state !== "unavailable" : nuovo.state !== vecchio.state;
  if (!suona || Date.now() - ultimoDlin < 15000) return;
  ultimoDlin = Date.now();
  annota({ tipo: "avviso", icona: "sicurezza", titolo: "Hanno suonato alla porta", stanza: "Ingresso" });
  inviaSSE("campanello", { ...r, durata: Number(c.durata) || 60, suono: c.suono !== false, t: Date.now() });
  notifica("Nexalia", "Suonano alla porta", "campanello", { immagine: r.telecamera ? "/api/camera_proxy/" + r.telecamera : undefined, tag: "campanello" });
}
function numero(id) { const s = ha.stati[id]; if (!s) return null; const v = parseFloat(s.state); if (isNaN(v)) return null; const u = (s.attributes.unit_of_measurement || "").toLowerCase(); return u === "kw" ? v * 1000 : v; }

const APERTURE = ["door", "window", "garage_door", "opening"];
const PERICOLI = { smoke: "fumo", gas: "gas", moisture: "acqua", carbon_monoxide: "monossido", problem: "un problema" };
let ultimoAvvisoConsumi = 0;

function agenteCambio(id, vecchio, nuovo) {
  if (!nuovo || !vecchio || vecchio.state === nuovo.state) return;
  const d = dominio(id), c = classe(id), stanza = areaDi(id), s = nuovo.state;
  if (d === "person") {
    if (statoCasa(s) && statoCasa(vecchio.state)) return;
    if (statoCasa(s)) { annota({ icona: "persone", titolo: nome(id) + " è rientrato a casa", stanza: "Casa" }); avvisaCanali("Nexalia", nome(id) + " è rientrato a casa", "persone", { voce: nome(id) + " è arrivato a casa" }).then((fatto) => { if (!fatto) { annunciaEcho(nome(id) + " è arrivato a casa", "persone"); aiTelefoni("Nexalia", nome(id) + " è rientrato a casa", "persone").catch(() => {}); } }).catch(() => {}); }
    else if (statoCasa(vecchio.state)) {
      annota({ icona: "persone", titolo: nome(id) + " è uscito", testo: s !== "not_home" ? "Ora è in " + s : "", stanza: "Casa" });
      const tutti = Object.values(ha.stati).filter((x) => x.entity_id.startsWith("person."));
      if (tutti.length && tutti.every((p) => !statoCasa(p.state))) uscitiTutti();
    }
  } else if (d === "binary_sensor" && PERICOLI[c] && s === "on") {
    const v = annota({ tipo: "avviso", icona: "allerta", titolo: "Rilevato " + PERICOLI[c] + (stanza ? " in " + stanza.toLowerCase() : ""), testo: nome(id), stanza });
    notifica("Nexalia – attenzione", v.titolo, "urgenti");
  } else if (d === "binary_sensor" && APERTURE.includes(c) && s === "on" && !accessorio(id) && !ingressoRele(id)) {
    const allarme = Object.values(ha.stati).find((x) => x.entity_id.startsWith("alarm_control_panel.") && x.state.startsWith("armed"));
    if (allarme) {
      const v = annota({ tipo: "avviso", icona: "sicurezza", titolo: nome(id) + " aperta con l'allarme inserito", stanza });
      notifica("Nexalia – allarme", v.titolo, "sicurezza");
    } else if (config.agente.avvisa_finestre_pioggia && c === "window" && piove()) {
      annota({ tipo: "avviso", icona: "goccia", titolo: "Sta piovendo e " + nome(id).toLowerCase() + " è aperta", stanza });
    }
  } else if (d === "alarm_control_panel") {
    const t = { armed_away: "Allarme inserito (totale)", armed_home: "Allarme inserito (in casa)", armed_night: "Allarme inserito (notte)", disarmed: "Allarme disinserito", triggered: "ALLARME SCATTATO" }[s];
    if (t) { const v = annota({ tipo: s === "triggered" ? "avviso" : "info", icona: "sicurezza", titolo: t }); if (s === "triggered") notifica("Nexalia – allarme", v.titolo + ": " + nome(id), "urgenti"); else annunciaEcho(t, "sicurezza"); }
  } else if (d === "weather" && config.agente.avvisa_finestre_pioggia && ["rainy", "pouring", "lightning-rainy"].includes(s)) {
    const aperte = Object.values(ha.stati).filter((x) => x.entity_id.startsWith("binary_sensor.") && x.attributes.device_class === "window" && x.state === "on" && !accessorio(x.entity_id) && !ingressoRele(x.entity_id));
    if (aperte.length) { const v = annota({ tipo: "avviso", icona: "goccia", titolo: "Inizia a piovere: " + aperte.length + (aperte.length === 1 ? " finestra aperta" : " finestre aperte"), testo: aperte.map((x) => x.attributes.friendly_name).join(", ") }); notifica("Nexalia", v.titolo); }
  }
  if (config.energia.casa && id === config.energia.casa) controllaConsumi();
  if (d === "person" || d === "alarm_control_panel" || d === "light" || (d === "binary_sensor" && ["window", "door", "garage_door"].includes(c))) controllaUscita();
  if (d === "alarm_control_panel") controllaAllarme();
  if (d === "binary_sensor" && sensoriMeteoalarm().some((x) => x.entity_id === id)) aggiornaAllerteMeteo().catch(() => {});
  else if ((d === "binary_sensor" && c === "window") || d === "cover") controllaMeteoCasa();
}

function piove() { return Object.values(ha.stati).some((x) => x.entity_id.startsWith("weather.") && ["rainy", "pouring", "lightning-rainy"].includes(x.state)); }

// luci/interruttori di smart speaker e display (Echo Show ecc.): non sono vere luci
// relè (es. Sonoff ZBMINI): il sensore "apertura" è l'ingresso del pulsante, non una porta o finestra
// elettrodomestici (frigo, lavastoviglie…): la loro porta non è una porta di casa
const APP_RE = /frigo|fridge|congelat|freezer|lavastovigl|dishwasher|lavatric|washer|washing|asciugatric|dryer|forno|oven|\b(haier|candy|hoover|hon)\b/i;
function ingressoRele(id) {
  const e = ha.entita.find((x) => x.id === id);
  if (!e || !e.dispositivo) return false;
  const dc = ((ha.stati[id] || {}).attributes || {}).device_class;
  const fratelli = ha.entita.filter((x) => x.dispositivo === e.dispositivo);
  if (["door", "window", "opening", "garage_door"].includes(dc)) {
    const d = ha.dispositivi.find((x) => x.id === e.dispositivo) || {};
    const usate = new Set(); for (const el of (((config.sez_gen || {}).elettrodomestici || {}).elementi || [])) for (const v of Object.values(el)) if (typeof v === "string") usate.add(v);
    if (APP_RE.test([d.produttore, d.modello, d.nome, ...fratelli.map((x) => x.id)].join(" ")) || fratelli.some((x) => usate.has(x.id))) return true;
  }
  if (dc !== "opening") return false;
  return fratelli.some((x) => /^(switch|light)\./.test(x.id) && !x.categoria);
}
function accessorio(id) {
  const e = ha.entita.find((x) => x.id === id);
  if (/\b(echo|alexa)\b|non disturbare|do not disturb/i.test(nome(id) + " " + id)) return true;
  if (!e || !e.dispositivo) return false;
  const d = ha.dispositivi.find((x) => x.id === e.dispositivo) || {};
  if (/amazon|echo|alexa|google home|nest (hub|mini|audio)|sonos|homepod/i.test([d.produttore, d.modello, d.nome].join(" "))) return true;
  return ha.entita.some((x) => x.dispositivo === e.dispositivo && /^(media_player|assist_satellite|camera)\./.test(x.id));
}

// ---------------------------------------------------------------- Richieste dell'agente
// L'agente non fa mai nulla da solo: quando vede qualcosa che non va lo mostra sulla plancia e chiede. Agisce solo se tocchi un pulsante.
const richieste = new Map(); // chiave -> { chiave, t, livello, icona, titolo, testo, azioni:[{etichetta, tipo:"servizio"|"vai", dominio, servizio, dati, vai}] }
function chiedi(r) {
  const v = { t: Date.now(), livello: "attenzione", icona: "agente", azioni: [], ...r };
  const gia = richieste.get(v.chiave);
  richieste.set(v.chiave, v); inviaSSE("richieste", [...richieste.values()]);
  if (!gia) { annota({ tipo: "avviso", icona: v.icona, titolo: v.titolo, testo: v.testo || "" }); notifica("Nexalia", v.titolo + (v.testo ? " – " + v.testo : ""), v.livello === "urgente" ? "urgenti" : "casa"); }
  return v;
}
function chiudiRichiesta(chiave) { if (richieste.delete(chiave)) inviaSSE("richieste", [...richieste.values()]); }
// «in casa»: lo stato home di Home Assistant, ma anche una zona creata dall'utente per la casa
// (chiamata Casa/Home, oppure che si sovrappone alla zona Casa di Home Assistant)
function distM(a1, o1, a2, o2) { const r = Math.PI / 180, x = (o2 - o1) * r * Math.cos(((a1 + a2) / 2) * r), y = (a2 - a1) * r; return Math.sqrt(x * x + y * y) * 6371000; }
function NOMI_CASA(stati) {
  const h = stati["zone.home"], ha = (h && h.attributes) || {}, out = new Set(["home"]);
  for (const [id, z] of Object.entries(stati)) {
    if (!id.startsWith("zone.")) continue;
    const a = z.attributes || {}, n = String(a.friendly_name || "").trim();
    if (!n) continue;
    if (id === "zone.home" || /^(casa|home|a casa|la mia casa|mia casa)$/i.test(n)) { out.add(n); continue; }
    if (ha.latitude != null && a.latitude != null && distM(ha.latitude, ha.longitude, a.latitude, a.longitude) < (Number(a.radius) || 100) + (Number(ha.radius) || 100)) out.add(n);
  }
  return out;
}
const statoCasa = (v) => NOMI_CASA(ha.stati).has(v);
const tuttiFuori = () => { const p = Object.values(ha.stati).filter((x) => x.entity_id.startsWith("person.")); return p.length > 0 && p.every((x) => !statoCasa(x.state)); };
const centrale = () => { const c = (config.antifurto || {}).entita; if (c && ha.stati[c]) return c; const x = Object.values(ha.stati).find((y) => y.entity_id.startsWith("alarm_control_panel.")); return x ? x.entity_id : null; };
const apertureAperte = () => Object.values(ha.stati).filter((x) => x.entity_id.startsWith("binary_sensor.") && ["window", "door", "garage_door"].includes(x.attributes.device_class) && x.state === "on" && !accessorio(x.entity_id));
function controllaUscita() {
  if (!tuttiFuori()) { for (const k of ["antifurto_fuori", "aperture_fuori", "luci_fuori"]) chiudiRichiesta(k); return; }
  const c = centrale();
  if (c && ha.stati[c].state === "disarmed") {
    const modo = ((config.antifurto || {}).modi || []).includes("armed_away") ? "alarm_arm_away" : "alarm_arm_away";
    chiedi({ chiave: "antifurto_fuori", icona: "sicurezza", titolo: "Siete usciti tutti e l'antifurto non è inserito", testo: "Vuoi che lo inserisca?", azioni: [{ etichetta: "Inserisci l'antifurto", tipo: "servizio", dominio: "alarm_control_panel", servizio: modo, dati: { entity_id: c } }] });
  } else chiudiRichiesta("antifurto_fuori");
  const ap = apertureAperte();
  if (ap.length) chiedi({ chiave: "aperture_fuori", icona: "finestra", titolo: "Siete tutti fuori e " + (ap.length === 1 ? nome(ap[0].entity_id).toLowerCase() + " è aperta" : ap.length + " porte o finestre sono aperte"), testo: ap.length > 1 ? ap.map((x) => x.attributes.friendly_name).join(", ") : "", azioni: [{ etichetta: "Vedi in Sicurezza", tipo: "vai", vai: "sicurezza" }] });
  else chiudiRichiesta("aperture_fuori");
  const accese = Object.values(ha.stati).filter((x) => x.entity_id.startsWith("light.") && x.state === "on" && !accessorio(x.entity_id));
  if (accese.length) chiedi({ chiave: "luci_fuori", icona: "luci", titolo: "Siete tutti fuori e " + (accese.length === 1 ? "una luce è accesa" : accese.length + " luci sono accese"), testo: "Le spengo?", azioni: [{ etichetta: "Spegni " + (accese.length === 1 ? "la luce" : "le luci"), tipo: "servizio", dominio: "light", servizio: "turn_off", dati: { entity_id: accese.map((x) => x.entity_id) } }] });
  else chiudiRichiesta("luci_fuori");
}
async function uscitiTutti() { controllaUscita(); }

async function controllaConsumi() {
  if (!config.agente.avvisa_consumi) return;
  const w = numero(config.energia.casa), lim = (Number(config.energia.contatore_kw) || 3) * 1000;
  if (w == null) return;
  if (w < lim * 0.85) return chiudiRichiesta("consumi");
  if (w < lim * 0.92 || (richieste.has("consumi") && Date.now() - ultimoAvvisoConsumi < 10 * 60000)) return;
  ultimoAvvisoConsumi = Date.now();
  const diff = (config.energia.differibili || []).filter((id) => ha.stati[id] && ha.stati[id].state === "on");
  chiedi({ chiave: "consumi", icona: "energia", livello: w >= lim ? "urgente" : "attenzione", titolo: "Consumi a " + (w / 1000).toFixed(1).replace(".", ",") + " kW: " + (w >= lim ? "oltre" : "vicino al") + " limite di " + config.energia.contatore_kw + " kW", testo: diff.length ? "Vuoi che spenga qualcosa?" : "Spegni qualche elettrodomestico per non far saltare il contatore.", azioni: diff.slice(0, 3).map((id) => ({ etichetta: "Spegni " + nome(id).toLowerCase(), tipo: "servizio", dominio: dominio(id), servizio: "turn_off", dati: { entity_id: id } })) });
}
function controllaAllarme() {
  const c = centrale();
  if (c && ha.stati[c].state === "triggered") chiedi({ chiave: "allarme", livello: "urgente", icona: "sicurezza", titolo: "L'antifurto sta suonando!", testo: nome(c), azioni: [{ etichetta: "Guarda le telecamere", tipo: "vai", vai: "sicurezza" }, { etichetta: "Disinserisci", tipo: "servizio", dominio: "alarm_control_panel", servizio: "alarm_disarm", dati: { entity_id: c } }] });
  else chiudiRichiesta("allarme");
}

// ---------------------------------------------------------------- Alexa: gli Echo dicono le notifiche
const sezX = (id) => ((config.sez_gen || {})[id] || {});
const minuti = (hhmm) => { const m = String(hhmm || "").match(/^(\d{1,2}):(\d{2})$/); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
function inFascia(da, a, ora) { const x = minuti(da), y = minuti(a), z = minuti(ora); if (x == null || y == null || z == null) return false; return x <= y ? z >= x && z < y : z >= x || z < y; }
async function diQualcosa(testo, echi, modo) {
  const lista = (echi || []).filter((e) => ha.stati[e]);
  if (!lista.length || !testo) return;
  try { await servizio("notify", "alexa_media", { message: testo, target: lista, data: { type: modo === "voce" ? "tts" : "announce" } }); }
  catch (e) { log("Echo non raggiungibili:", e.message); }
}
function annunciaEcho(testo, categoria) {
  const x = sezX("notifiche").extra || {};
  if (!x.attiva || !(x.categorie || []).includes(categoria)) return;
  if (x.notte && categoria !== "urgenti" && inFascia(x.notte_da || "23:00", x.notte_a || "07:00", adesso().hhmm)) return;
  diQualcosa(testo, x.echi, x.modo);
}
// avvisi personalizzati degli Echo: a orario o quando un'entità cambia
const avvisiDetti = new Set();
function avvisiAlexa(id, nuovo) {
  const av = (sezX("avvisi_alexa").extra || {}).avvisi || [], x = sezX("notifiche").extra || {};
  for (const a of av) {
    if (a.tipo !== "cambio" || a.entita !== id || !nuovo) continue;
    if (String(nuovo.state) !== String(a.valore || "on")) continue;
    diQualcosa(a.testo, (a.echi && a.echi.length) ? a.echi : x.echi, x.modo);
  }
}
// piscina: filtrazione giornaliera; irrigazione: programma
const irrigazioneInCorso = new Set();
async function annaffia(motivo) {
  const ir = sezX("irrigazione"), zone = (ir.elementi || []).filter((z) => z.entita && ha.stati[z.entita]);
  if (!zone.length || irrigazioneInCorso.size) return;
  annota({ icona: "goccia", titolo: "Irrigazione partita", testo: motivo, stanza: "Giardino" });
  for (const z of zone) {
    irrigazioneInCorso.add(z.entita);
    const d = dominio(z.entita);
    try { await servizio(d === "valve" ? "valve" : "homeassistant", d === "valve" ? "open_valve" : "turn_on", { entity_id: z.entita }); } catch (e) {}
    await new Promise((r) => setTimeout(r, Math.max(1, Number(z.minuti) || 10) * 60000));
    try { await servizio(d === "valve" ? "valve" : "homeassistant", d === "valve" ? "close_valve" : "turn_off", { entity_id: z.entita }); } catch (e) {}
    irrigazioneInCorso.delete(z.entita);
  }
  annota({ tipo: "fatto", icona: "goccia", titolo: "Irrigazione finita", stanza: "Giardino" });
}
let ultimoAutoIrriga = "";
setInterval(() => {
  if (!ha.pronto) return;
  const { hhmm, data: oggi, giorno } = adesso();
  // avvisi Alexa a orario
  for (const a of (sezX("avvisi_alexa").extra || {}).avvisi || []) {
    if (a.tipo !== "orario" || a.ora !== hhmm) continue;
    if ((a.giorni || []).length && !a.giorni.map(Number).includes(giorno)) continue;
    const k = oggi + hhmm + a.testo; if (avvisiDetti.has(k)) continue; avvisiDetti.add(k);
    diQualcosa(a.testo, (a.echi && a.echi.length) ? a.echi : (sezX("notifiche").extra || {}).echi, (sezX("notifiche").extra || {}).modo);
  }
  // piscina
  for (const v of sezX("piscina").elementi || []) {
    if (!v.filtra || !v.pompa || !ha.stati[v.pompa] || minuti(v.ora_inizio) == null) continue;
    const t = numero(v.temperatura), ore = v.ore_auto && t != null ? Math.max(2, Math.min(24, Math.round(t / 2))) : Number(v.ore) || 8;
    const inizio = minuti(v.ora_inizio), fine = (inizio + ore * 60) % 1440, ora = minuti(hhmm);
    if (ora === inizio) { servizio("homeassistant", "turn_on", { entity_id: v.pompa }).catch(() => {}); annota({ icona: "goccia", titolo: "Filtrazione " + (v.nome || "piscina") + " avviata", testo: ore + (Number(ore) === 1 ? " ora" : " ore") }); }
    if (ora === fine) { servizio("homeassistant", "turn_off", { entity_id: v.pompa }).catch(() => {}); annota({ icona: "goccia", titolo: "Filtrazione " + (v.nome || "piscina") + " finita" }); }
  }
  // irrigazione
  const ir = sezX("irrigazione").extra || {};
  if (ir.attivo) {
    const umid = numero(ir.umidita_suolo), prob = numero(ir.prob_pioggia);
    if ((ir.orari || []).includes(hhmm)) {
      if (umid != null && ir.salta_sopra !== "" && ir.salta_sopra != null && umid >= Number(ir.salta_sopra)) annota({ icona: "goccia", titolo: "Irrigazione saltata", testo: "Terreno già bagnato (" + Math.round(umid) + "%)" });
      else if (prob != null && prob >= (Number(ir.prob_max) || 70)) annota({ icona: "goccia", titolo: "Irrigazione saltata", testo: "Probabilità di pioggia " + Math.round(prob) + "%" });
      else annaffia("Programma delle " + hhmm);
    } else if (umid != null && ir.avvia_sotto !== "" && ir.avvia_sotto != null && umid < Number(ir.avvia_sotto) && ultimoAutoIrriga !== oggi) { ultimoAutoIrriga = oggi; annaffia("Terreno secco (" + Math.round(umid) + "%)"); }
  }
}, 30000);

// promemoria raccolta + batterie, ogni minuto
let ultimoPromemoria = "", ultimoControlloBatterie = "";
setInterval(() => {
  const { hhmm, data: oggi, giorno } = adesso();
  const r = config.raccolta;
  if (r.attiva && hhmm === r.ora && ultimoPromemoria !== oggi) {
    ultimoPromemoria = oggi;
    const domani = ((giorno + 1) % 7) || 7; // 1 = lunedì ... 7 = domenica
    const tipo = r.calendario[String(domani)];
    if (tipo) { const v = annota({ tipo: "avviso", icona: "raccolta", titolo: "Stasera porta fuori: " + tipo, testo: "Domani mattina passa la raccolta.", stanza: "Raccolta" }); notifica("Nexalia – raccolta", v.titolo, "rifiuti", { voce: "Promemoria: stasera porta fuori " + tipo + ". Domani mattina passa la raccolta." }); }
  }
  if (hhmm === "09:00" && ultimoControlloBatterie !== oggi) {
    ultimoControlloBatterie = oggi;
    const scariche = Object.values(ha.stati).filter((x) => x.attributes.device_class === "battery" && x.entity_id.startsWith("sensor.") && parseFloat(x.state) <= 15);
    if (scariche.length) annota({ tipo: "avviso", icona: "batteria", titolo: scariche.length === 1 ? "Una batteria è quasi scarica" : scariche.length + " batterie quasi scariche", testo: scariche.map((x) => x.attributes.friendly_name + " " + x.state + "%").join(" · ") });
  }
}, 30000);

// ---------------------------------------------------------------- licenza e accesso da fuori casa
let tunnel = null, tunnelStato = "spento";
function avviaTunnel() {
  fermaTunnel();
  const tk = config.licenza.tunnel_token;
  if (!tk || !completa()) return;
  if (!fs.existsSync(CLOUDFLARED)) { tunnelStato = "mancante"; log("cloudflared non trovato"); return; }
  tunnelStato = "avvio";
  tunnel = spawn(CLOUDFLARED, ["tunnel", "--no-autoupdate", "run", "--token", tk], { stdio: ["ignore", "pipe", "pipe"] });
  const leggi = (b) => { const t = b.toString(); if (/Registered tunnel connection|Connection .* registered/i.test(t)) tunnelStato = "attivo"; };
  tunnel.stdout.on("data", leggi); tunnel.stderr.on("data", leggi);
  tunnel.on("exit", (c) => { const era = tunnel; tunnel = null; tunnelStato = "spento"; if (era && !era.voluto && completa()) { log("Tunnel chiuso (" + c + "), riavvio tra 15 s"); setTimeout(avviaTunnel, 15000); } });
}
function fermaTunnel() { if (tunnel) { tunnel.voluto = true; tunnel.kill(); tunnel = null; } tunnelStato = "spento"; }

async function chiamaLicenze(percorso, corpo) {
  const r = await fetch(LICENZE + percorso, { method: "POST", headers: { "content-type": "application/json", "user-agent": "Nexalia/" + VERSIONE }, body: JSON.stringify(corpo) });
  const d = await r.json().catch(() => ({ ok: false, errore: "Risposta non valida dal server licenze" }));
  return { http: r.status, ...d };
}

async function attivaLicenza(codice) {
  codice = String(codice || "").trim().toUpperCase();
  if (!/^NXL-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(codice)) return { ok: false, errore: "Il codice ha la forma NXL-XXXX-XXXX" };
  const d = await chiamaLicenze("/api/attiva", { codice, id_casa: config.id_casa });
  if (!d.ok) return { ok: false, errore: d.errore || "Attivazione non riuscita" };
  Object.assign(config.licenza, { codice, stato: "attiva", scadenza: d.scadenza, indirizzo: d.indirizzo, tunnel_token: d.tunnel_token, ultimo_ok: Date.now(), messaggio: "" });
  salva(); avviaTunnel();
  // hardware nuovo: se questa licenza ha un backup nel cloud, propongo di ripristinarlo
  if (installazioneNuova && !backupTrovato) {
    try { const i = await leggiCloud(true); if (i.ok) { backupTrovato = { data: i.data, versione: i.versione, cloud: true }; inviaSSE("config", configPubblica()); } } catch (e) {}
  }
  annota({ tipo: "fatto", icona: "sicurezza", titolo: "Licenza completa attivata", testo: "L'accesso da fuori casa è pronto: trovi il collegamento in Impostazioni." });
  return { ok: true };
}

async function disattivaLicenza() {
  const codice = config.licenza.codice;
  let d = { ok: true };
  if (codice) d = await chiamaLicenze("/api/disattiva", { codice, id_casa: config.id_casa }).catch((e) => ({ ok: false, errore: e.message }));
  fermaTunnel();
  config.licenza = { ...CONFIG_BASE.licenza };
  salva();
  return { ok: true, avviso: d.ok ? "" : d.errore };
}

async function verificaLicenza() {
  const l = config.licenza;
  if (!l.codice) return;
  try {
    const d = await chiamaLicenze("/api/verifica", { codice: l.codice, id_casa: config.id_casa });
    if (d.ok) { Object.assign(l, { stato: "attiva", scadenza: d.scadenza, indirizzo: d.indirizzo || l.indirizzo, ultimo_ok: Date.now(), messaggio: "" }); if (!tunnel) avviaTunnel(); }
    else if (d.stato === "scaduta") { fermaTunnel(); Object.assign(l, { stato: "scaduta", scadenza: d.scadenza, messaggio: "Licenza scaduta il " + d.scadenza + ". Rinnovala per riavere tutte le sezioni." }); }
    else if (d.http === 404 || d.stato === "revocata" || d.stato === "non_valida") { fermaTunnel(); Object.assign(l, { stato: "gratuita", messaggio: "La licenza non è più valida su questa casa." }); }
    salva();
  } catch (e) {
    // server non raggiungibile: si continua per qualche giorno
    if (l.stato === "attiva" && l.ultimo_ok && Date.now() - l.ultimo_ok > GIORNI_OFFLINE * 86400000) {
      fermaTunnel(); l.stato = "gratuita"; l.messaggio = "Nessun contatto con il server licenze da " + GIORNI_OFFLINE + " giorni."; salva();
    }
  }
}
setInterval(verificaLicenza, 6 * 3600000);

// ---------------------------------------------------------------- aggiornamenti
// Controlla su GitHub se c'è una versione nuova: la segnala con una notifica in Home Assistant e nella plancia,
// e chiede al Supervisor di ricaricare lo store, così compare subito anche in Impostazioni › Aggiornamenti.
const REPO_RAW = "https://raw.githubusercontent.com/seremau14/nexalia/main/nexalia/";
let aggiornamento = null; // { versione, note, link }
const piuNuova = (a, b) => { const x = String(a).split(".").map(Number), y = String(b).split(".").map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
async function supervisor(metodo, percorso) {
  const r = await fetch("http://supervisor" + percorso, { method: metodo, headers: { authorization: "Bearer " + TOKEN } });
  return r.ok ? r.json().catch(() => ({})) : null;
}
let slugApp = null;
async function linkApp() {
  if (!slugApp) { try { const d = await supervisor("GET", "/addons/self/info"); slugApp = d && d.data && d.data.slug; } catch (e) {} }
  return slugApp ? "/config/app/" + slugApp + "/info" : "/config/apps/installed";
}
async function controllaAggiornamenti() {
  try {
    const cfgTxt = await (await fetch(REPO_RAW + "config.yaml", { headers: { "cache-control": "no-cache" } })).text();
    const m = cfgTxt.match(/^version:\s*"?([0-9.]+)"?/m);
    if (!m) return;
    const nuova = m[1];
    if (!piuNuova(nuova, VERSIONE)) {
      aggiornamento = null;
      if (config.avviso_aggiornamento) { delete config.avviso_aggiornamento; salva(); servizio("persistent_notification", "dismiss", { notification_id: "nexalia_aggiornamento" }).catch(() => {}); }
      return;
    }
    let note = "";
    try {
      const ch = await (await fetch(REPO_RAW + "CHANGELOG.md")).text();
      const blocco = ch.split(/^## /m).find((b) => b.startsWith(nuova));
      if (blocco) note = blocco.split("\n").slice(1).join("\n").trim();
    } catch (e) {}
    const link = await linkApp();
    aggiornamento = { versione: nuova, note, link };
    inviaSSE("aggiornamento", aggiornamento);
    supervisor("POST", "/store/reload").catch(() => {});
    if (config.avviso_aggiornamento !== nuova) {
      config.avviso_aggiornamento = nuova; salva();
      await servizio("persistent_notification", "create", {
        notification_id: "nexalia_aggiornamento",
        title: "Nexalia " + nuova + " disponibile",
        message: "È disponibile una nuova versione di Nexalia (tu hai la " + VERSIONE + ").\n\n" + (note ? note + "\n\n" : "") + "[Aggiorna ora](" + link + ")",
      }).catch(() => {});
      annota({ tipo: "info", icona: "agente", titolo: "Nexalia " + nuova + " è disponibile", testo: "Aggiornala da Impostazioni › Applicazioni › Nexalia." });
    }
  } catch (e) { /* GitHub non raggiungibile: riprovo più tardi */ }
}
setTimeout(controllaAggiornamenti, 90000);
setInterval(controllaAggiornamenti, 6 * 3600000);

// ---------------------------------------------------------------- contatore anonimo delle installazioni
// Invia una volta al giorno solo: un codice casuale non riconducibile alla casa, la versione e se la licenza è completa.
// Si disattiva dalle opzioni dell'app ("statistiche_anonime").
function statisticheAttive() {
  try { const o = JSON.parse(fs.readFileSync(path.join(DATI, "options.json"), "utf8")); return o.statistiche_anonime !== false; } catch (e) { return true; }
}
async function contaInstallazione() {
  if (!statisticheAttive()) return;
  const id = crypto.createHash("sha256").update("nexalia-installazione:" + config.id_casa).digest("hex");
  try { await chiamaLicenze("/api/ping", { id, versione: VERSIONE, completa: completa() }); } catch (e) {}
}
setTimeout(contaInstallazione, 60000);
setInterval(contaInstallazione, 24 * 3600000);

// ---------------------------------------------------------------- server web
const TIPI = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2", ".ico": "image/x-icon" };
const json = (res, d, st = 200) => { res.writeHead(st, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }); res.end(JSON.stringify(d)); };
function corpo(req, max = 2e6) {
  return new Promise((ok, ko) => {
    let b = ""; req.on("data", (c) => { b += c; if (b.length > max) { ko(new Error("Troppo grande")); req.destroy(); } });
    req.on("end", () => { try { ok(b ? JSON.parse(b) : {}); } catch (e) { ko(new Error("JSON non valido")); } });
  });
}

// comandi rapidi anche a voce (Echo, satelliti): negli assistenti vocali che usano un agente AI,
// Home Assistant prova prima i suoi comandi (accendi, spegni, alza, abbassa) e chiama l'AI solo se serve
// ------------------------------------------------------------------ timer da cucina a voce (licenza completa)
// «Ehi Nexalia, imposta un timer di 10 minuti»: un timer di Home Assistant (timer.nexalia_cucina) e un'automazione
// con le frasi scritte una per una, così le riconosce anche Speech-to-Phrase (che non accetta frasi con parti libere).
// La plancia mostra il conto alla rovescia grande (timer-cucina.js); quando scade lo annuncia sui satelliti vocali.
const TIMER_VOCE_V = "timer-voce v1";
async function preparaTimerVoce() {
  if (!completa() || !ha.pronto) return;
  const l = await wsChiama({ type: "timer/list" }).catch(() => null);
  if (!Array.isArray(l)) return;
  if (!ha.stati["timer.nexalia_cucina"] && !l.some((t) => t.id === "nexalia_cucina" || t.name === "Nexalia cucina"))
    await wsChiama({ type: "timer/create", name: "Nexalia cucina", icon: "mdi:timer-outline", duration: "00:10:00", restore: true });
  const id = "nexalia_timer_cucina";
  const att = await haRest("GET", "/api/config/automation/config/" + id).catch(() => null);
  if (att && att.description === TIMER_VOCE_V) return;
  const frasi = [];
  const modi = ["imposta un timer di", "metti un timer di", "timer di", "timer"];
  for (let n = 2; n <= 60; n++) for (const m of modi) frasi.push(`${m} ${n} minuti`);
  for (const m of modi) frasi.push(`${m} un minuto`, `${m} 1 minuto`, `${m} mezz'ora`, `${m} un'ora`, `${m} 30 secondi`, `${m} 90 minuti`, `${m} due ore`);
  const durata = "{% set t = trigger.sentence | lower %}{% set n = (t | regex_findall_index('(\\\\d+)') | int(0)) if t is search('\\\\d') else 0 %}"
    + "{% if 'secondi' in t %}{% set sec = n %}{% elif 'mezz' in t %}{% set sec = 1800 %}{% elif 'due ore' in t %}{% set sec = 7200 %}{% elif \"un'ora\" in t %}{% set sec = 3600 %}{% elif 'un minuto' in t %}{% set sec = 60 %}{% else %}{% set sec = n * 60 %}{% endif %}";
  const cfg = {
    id, alias: "Nexalia · timer da cucina a voce", description: TIMER_VOCE_V, mode: "parallel",
    triggers: [
      { trigger: "conversation", command: frasi, id: "avvia" },
      { trigger: "conversation", command: ["annulla il timer", "ferma il timer", "cancella il timer", "spegni il timer", "togli il timer"], id: "annulla" },
      { trigger: "conversation", command: ["quanto manca al timer", "quanto manca", "quanto tempo manca", "quanto manca alla fine del timer"], id: "manca" },
      { trigger: "event", event_type: "timer.finished", event_data: { entity_id: "timer.nexalia_cucina" }, id: "fine" },
    ],
    conditions: [],
    actions: [{ choose: [
      { conditions: [{ condition: "trigger", id: "avvia" }], sequence: [
        { variables: { sec: durata + "{{ sec }}" } },
        { action: "timer.start", target: { entity_id: "timer.nexalia_cucina" }, data: { duration: "{{ '%02d:%02d:%02d' | format(sec // 3600, (sec % 3600) // 60, sec % 60) }}" } },
        { set_conversation_response: "{% if sec < 60 %}Timer di {{ sec }} secondi avviato{% elif sec % 3600 == 0 %}Timer di {{ (sec // 3600) }} {{ 'ora' if sec == 3600 else 'ore' }} avviato{% elif sec == 60 %}Timer di un minuto avviato{% else %}Timer di {{ sec // 60 }} minuti avviato{% endif %}" } ] },
      { conditions: [{ condition: "trigger", id: "annulla" }], sequence: [
        { action: "timer.cancel", target: { entity_id: "timer.nexalia_cucina" } }, { set_conversation_response: "Timer annullato" } ] },
      { conditions: [{ condition: "trigger", id: "manca" }], sequence: [
        { set_conversation_response: "{% set s = states.timer.nexalia_cucina %}{% if s is none or s.state == 'idle' %}Non c'è nessun timer attivo{% else %}{% set r = ((as_timestamp(s.attributes.finishes_at) - as_timestamp(now())) if s.state == 'active' else (s.attributes.remaining.split(':')[0]|int*3600 + s.attributes.remaining.split(':')[1]|int*60 + s.attributes.remaining.split(':')[2]|int)) | int %}{% if r < 60 %}Mancano {{ r }} secondi{% elif r < 120 %}Manca un minuto e {{ r % 60 }} secondi{% else %}Mancano {{ r // 60 }} minuti{% endif %}{% endif %}" } ] },
      { conditions: [{ condition: "trigger", id: "fine" }], sequence: [
        { action: "assist_satellite.announce", target: { entity_id: "{{ states.assist_satellite | map(attribute='entity_id') | list }}" }, data: { message: "Il tempo è scaduto" }, continue_on_error: true } ] },
    ] }],
  };
  await haRest("POST", "/api/config/automation/config/" + id, cfg);
  log("Timer da cucina a voce pronto");
}

// ------------------------------------------------------------------ sveglia, promemoria, lista della spesa e meteo a voce (licenza completa)
// Come il timer: frasi scritte una per una (Speech-to-Phrase non accetta parti libere), aiutanti creati da Nexalia.
const ASSIST_VOCE_V = "assist-voce v1";
const SPESA = ["latte", "pane", "uova", "burro", "zucchero", "sale", "caffè", "tè", "acqua", "vino", "birra", "pasta", "riso", "farina", "olio", "aceto", "pomodori", "passata di pomodoro", "patate", "cipolle", "aglio", "insalata", "carote", "zucchine", "melanzane", "peperoni", "mele", "banane", "arance", "limoni", "pere", "fragole", "uva", "pollo", "carne macinata", "bistecche", "salsiccia", "prosciutto", "prosciutto cotto", "salame", "mozzarella", "parmigiano", "formaggio", "yogurt", "panna", "pesce", "tonno", "biscotti", "fette biscottate", "marmellata", "nutella", "cereali", "crackers", "grissini", "succo di frutta", "legumi", "ceci", "fagioli", "piselli", "surgelati", "gelato", "pizza", "detersivo", "detersivo per piatti", "pastiglie per lavastoviglie", "sale per lavastoviglie", "brillantante", "ammorbidente", "candeggina", "carta igienica", "scottex", "tovaglioli", "sacchetti della spazzatura", "shampoo", "bagnoschiuma", "dentifricio", "sapone", "deodorante", "pannolini", "cibo per il cane", "cibo per il gatto", "pile", "lampadine"];
const COMPITI = ["ritirare il bucato", "stendere i panni", "prendere le medicine", "spegnere il forno", "togliere la pasta", "buttare la spazzatura", "portare fuori il cane", "uscire", "prendere i bambini", "comprare il pane", "pagare le bollette", "innaffiare le piante", "scongelare la carne", "mettere in carica il telefono", "chiudere le finestre", "fare la lavatrice", "avviare la lavastoviglie", "controllare il forno", "fare la spesa", "chiamare il dottore"];
const oraParola = (h) => (h === 1 ? "all'una" : "alle " + h);
async function preparaAssistenteVoce() {
  if (!completa() || !ha.pronto) return;
  // aiutanti: sveglia (ora + attiva + suona) e lista dei promemoria
  const dt = await wsChiama({ type: "input_datetime/list" }).catch(() => []);
  if (!dt.some((x) => x.id === "nexalia_sveglia")) await wsChiama({ type: "input_datetime/create", name: "Nexalia sveglia", has_date: false, has_time: true, icon: "mdi:alarm" });
  const ib = await wsChiama({ type: "input_boolean/list" }).catch(() => []);
  if (!ib.some((x) => x.id === "nexalia_sveglia_attiva")) await wsChiama({ type: "input_boolean/create", name: "Nexalia sveglia attiva", icon: "mdi:alarm-check" });
  if (!ib.some((x) => x.id === "nexalia_sveglia_suona")) await wsChiama({ type: "input_boolean/create", name: "Nexalia sveglia suona", icon: "mdi:alarm-bell" });
  const todo = await wsChiama({ type: "config_entries/get", domain: "local_todo" }).catch(() => []);
  if (!todo.some((e) => /promemoria nexalia/i.test(e.title))) {
    const f = await haRest("POST", "/api/config/config_entries/flow", { handler: "local_todo" });
    if (f && f.flow_id) await haRest("POST", "/api/config/config_entries/flow/" + f.flow_id, { todo_list_name: "Promemoria Nexalia" });
  }
  const id = "nexalia_assistente_voce";
  const att = await haRest("GET", "/api/config/automation/config/" + id).catch(() => null);
  if (att && att.description === ASSIST_VOCE_V) return;
  const lista = Object.keys(ha.stati).find((k) => k === "todo.shopping_list" || k === "todo.lista_della_spesa") || Object.keys(ha.stati).find((k) => k.startsWith("todo.") && /spesa|shopping/.test(k)) || "todo.shopping_list";
  const meteo = meteoEntita() || "weather.home";
  // frasi
  const sveglia = [];
  for (let h = 1; h <= 23; h++) for (const m of ["svegliami", "metti la sveglia", "imposta la sveglia", "sveglia"]) for (const q of ["", " e 15", " e un quarto", " e 30", " e mezza", " e 45"]) sveglia.push(`${m} ${oraParola(h)}${q}`);
  const prom = [];
  for (const c of COMPITI) {
    for (let h = 1; h <= 23; h++) { prom.push(`ricordami ${oraParola(h)} di ${c}`); prom.push(`ricordami ${oraParola(h)} e 30 di ${c}`); }
    for (const n of [5, 10, 15, 20, 30, 45, 60]) { prom.push(`ricordami tra ${n} minuti di ${c}`); prom.push(`ricordami fra ${n} minuti di ${c}`); }
    prom.push(`ricordami tra un'ora di ${c}`);
  }
  const spesa = [];
  for (const p of SPESA) for (const m of ["aggiungi", "metti"]) for (const d of ["alla lista della spesa", "nella lista della spesa", "alla spesa"]) spesa.push(`${m} ${p} ${d}`);
  const T = String.raw;
  const leggiOra = T`{% set t = trigger.sentence | lower %}{% set nn = t | regex_findall('(\\d+)') %}{% set h = 1 if "all'una" in t else (nn[0] | int(0)) %}{% set m = (nn[1] | int(0)) if nn | count > 1 else (30 if 'mezza' in t else (15 if 'quarto' in t else 0)) %}`;
  const cfg = {
    id, alias: "Nexalia · sveglia, promemoria, spesa e meteo a voce", description: ASSIST_VOCE_V, mode: "parallel", max: 20,
    triggers: [
      { trigger: "conversation", command: sveglia, id: "sveglia" },
      { trigger: "conversation", command: ["spegni la sveglia", "ferma la sveglia", "stop sveglia", "basta sveglia", "sono sveglio", "sono sveglia"], id: "sveglia_stop" },
      { trigger: "conversation", command: ["posponi la sveglia", "ancora cinque minuti", "ancora 5 minuti", "rimanda la sveglia"], id: "sveglia_posponi" },
      { trigger: "conversation", command: ["annulla la sveglia", "togli la sveglia", "cancella la sveglia", "disattiva la sveglia"], id: "sveglia_annulla" },
      { trigger: "conversation", command: ["a che ora è la sveglia", "a che ora suona la sveglia", "quando suona la sveglia"], id: "sveglia_quando" },
      { trigger: "time", at: "input_datetime.nexalia_sveglia", id: "sveglia_ora" },
      { trigger: "conversation", command: prom, id: "promemoria" },
      { trigger: "conversation", command: ["quali promemoria ho", "che promemoria ho", "leggi i promemoria"], id: "promemoria_lista" },
      { trigger: "time_pattern", minutes: "/1", id: "promemoria_controllo" },
      { trigger: "conversation", command: spesa, id: "spesa" },
      { trigger: "conversation", command: ["cosa c'è nella lista della spesa", "leggi la lista della spesa", "cosa devo comprare", "cosa manca nella spesa"], id: "spesa_leggi" },
      { trigger: "conversation", command: ["svuota la lista della spesa", "cancella la lista della spesa"], id: "spesa_svuota" },
      { trigger: "conversation", command: ["che tempo fa", "che tempo fa oggi", "com'è il tempo", "previsioni del tempo", "che tempo farà oggi", "piove oggi"], id: "meteo_oggi" },
      { trigger: "conversation", command: ["che tempo fa domani", "che tempo farà domani", "previsioni per domani", "piove domani", "com'è il tempo domani"], id: "meteo_domani" },
    ],
    conditions: [],
    variables: { lista, meteo, nomi_meteo: { "clear-night": "sereno", cloudy: "nuvoloso", exceptional: "tempo eccezionale", fog: "nebbia", hail: "grandine", lightning: "temporali", "lightning-rainy": "temporali con pioggia", partlycloudy: "poco nuvoloso", pouring: "pioggia forte", rainy: "pioggia", snowy: "neve", "snowy-rainy": "pioggia mista a neve", sunny: "sole", windy: "vento", "windy-variant": "vento e nuvole" } },
    actions: [{ choose: [
      { conditions: [{ condition: "trigger", id: "sveglia" }], sequence: [
        { variables: { hh: leggiOra + "{{ h }}", mm: leggiOra + "{{ m }}" } },
        { action: "input_datetime.set_datetime", target: { entity_id: "input_datetime.nexalia_sveglia" }, data: { time: "{{ '%02d:%02d:00' | format(hh | int, mm | int) }}" } },
        { action: "input_boolean.turn_on", target: { entity_id: "input_boolean.nexalia_sveglia_attiva" } },
        { set_conversation_response: "Sveglia impostata alle {{ hh }}{{ ':%02d' | format(mm | int) if mm | int else '' }}" } ] },
      { conditions: [{ condition: "trigger", id: "sveglia_stop" }], sequence: [
        { action: "input_boolean.turn_off", target: { entity_id: "input_boolean.nexalia_sveglia_suona" } }, { set_conversation_response: "Buona giornata!" } ] },
      { conditions: [{ condition: "trigger", id: "sveglia_posponi" }], sequence: [
        { action: "input_boolean.turn_off", target: { entity_id: "input_boolean.nexalia_sveglia_suona" } },
        { action: "input_datetime.set_datetime", target: { entity_id: "input_datetime.nexalia_sveglia" }, data: { time: "{{ (now() + timedelta(minutes=5)).strftime('%H:%M:00') }}" } },
        { action: "input_boolean.turn_on", target: { entity_id: "input_boolean.nexalia_sveglia_attiva" } },
        { set_conversation_response: "Va bene, ti risveglio tra cinque minuti" } ] },
      { conditions: [{ condition: "trigger", id: "sveglia_annulla" }], sequence: [
        { action: "input_boolean.turn_off", target: { entity_id: ["input_boolean.nexalia_sveglia_attiva", "input_boolean.nexalia_sveglia_suona"] } }, { set_conversation_response: "Sveglia annullata" } ] },
      { conditions: [{ condition: "trigger", id: "sveglia_quando" }], sequence: [
        { set_conversation_response: "{% if is_state('input_boolean.nexalia_sveglia_attiva', 'on') %}La sveglia suona alle {{ states('input_datetime.nexalia_sveglia')[:5] }}{% else %}Non c'è nessuna sveglia impostata{% endif %}" } ] },
      { conditions: [{ condition: "trigger", id: "sveglia_ora" }, { condition: "state", entity_id: "input_boolean.nexalia_sveglia_attiva", state: "on" }], sequence: [
        { action: "input_boolean.turn_off", target: { entity_id: "input_boolean.nexalia_sveglia_attiva" } },
        { action: "input_boolean.turn_on", target: { entity_id: "input_boolean.nexalia_sveglia_suona" } },
        { repeat: { sequence: [
          { action: "assist_satellite.announce", target: { entity_id: "{{ states.assist_satellite | map(attribute='entity_id') | list }}" }, data: { message: "Buongiorno! Sono le {{ now().strftime('%H:%M') }}, è ora di alzarsi." }, continue_on_error: true },
          { wait_template: "{{ is_state('input_boolean.nexalia_sveglia_suona', 'off') }}", timeout: "00:00:40" } ],
          while: [{ condition: "state", entity_id: "input_boolean.nexalia_sveglia_suona", state: "on" }, { condition: "template", value_template: "{{ repeat.index <= 10 }}" }] } },
        { action: "input_boolean.turn_off", target: { entity_id: "input_boolean.nexalia_sveglia_suona" } } ] },
      { conditions: [{ condition: "trigger", id: "promemoria" }], sequence: [
        { variables: { cosa: "{% set t = trigger.sentence | lower %}{{ (t.split(' di ')[1:] | join(' di ')) }}",
          quando: T`{% set t = trigger.sentence | lower %}{% set nn = t | regex_findall('(\\d+)') %}{% if ' tra ' in t or ' fra ' in t %}{{ (now() + timedelta(minutes=(60 if "un'ora" in t else nn[0] | int(10)))).strftime('%Y-%m-%d %H:%M:00') }}{% else %}{% set h = 1 if "all'una" in t else nn[0] | int(0) %}{% set m = 30 if ' e 30' in t else 0 %}{% set d = now().replace(hour=h, minute=m, second=0, microsecond=0) %}{{ (d if d > now() else d + timedelta(days=1)).strftime('%Y-%m-%d %H:%M:00') }}{% endif %}` } },
        { action: "todo.add_item", target: { entity_id: "todo.promemoria_nexalia" }, data: { item: "{{ cosa }}", due_datetime: "{{ quando }}" } },
        { set_conversation_response: "Va bene, ti ricorderò di {{ cosa }} {{ 'oggi' if quando[:10] == now().strftime('%Y-%m-%d') else 'domani' }} alle {{ quando[11:16] }}" } ] },
      { conditions: [{ condition: "trigger", id: "promemoria_lista" }], sequence: [
        { action: "todo.get_items", target: { entity_id: "todo.promemoria_nexalia" }, data: { status: "needs_action" }, response_variable: "r" },
        { set_conversation_response: "{% set v = r['todo.promemoria_nexalia']['items'] %}{% if v | count == 0 %}Non hai promemoria{% else %}Hai {{ v | count }} promemoria: {% for i in v %}{{ i.summary }}{{ ' alle ' ~ i.due[11:16] if i.due is defined and i.due | length > 10 else '' }}{{ ', ' if not loop.last else '' }}{% endfor %}{% endif %}" } ] },
      { conditions: [{ condition: "trigger", id: "promemoria_controllo" }, { condition: "template", value_template: "{{ states('todo.promemoria_nexalia') | int(0) > 0 }}" }], sequence: [
        { action: "todo.get_items", target: { entity_id: "todo.promemoria_nexalia" }, data: { status: "needs_action" }, response_variable: "r" },
        { repeat: { for_each: "{{ r['todo.promemoria_nexalia']['items'] | selectattr('due', 'defined') | selectattr('due', 'le', now().isoformat()) | list }}", sequence: [
          { action: "assist_satellite.announce", target: { entity_id: "{{ states.assist_satellite | map(attribute='entity_id') | list }}" }, data: { message: "Promemoria: {{ repeat.item.summary }}" }, continue_on_error: true },
          { action: "todo.update_item", target: { entity_id: "todo.promemoria_nexalia" }, data: { item: "{{ repeat.item.uid }}", status: "completed" } } ] } } ] },
      { conditions: [{ condition: "trigger", id: "spesa" }], sequence: [
        { variables: { cosa: T`{{ trigger.sentence | lower | regex_replace('^(aggiungi|metti) ', '') | regex_replace(' (alla lista della spesa|nella lista della spesa|alla spesa)$', '') }}` } },
        { action: "todo.add_item", target: { entity_id: "{{ lista }}" }, data: { item: "{{ cosa[:1] | upper ~ cosa[1:] }}" } },
        { set_conversation_response: "Ho aggiunto {{ cosa }} alla lista della spesa" } ] },
      { conditions: [{ condition: "trigger", id: "spesa_leggi" }], sequence: [
        { action: "todo.get_items", target: { entity_id: "{{ lista }}" }, data: { status: "needs_action" }, response_variable: "r" },
        { set_conversation_response: "{% set v = r[lista]['items'] %}{% if v | count == 0 %}La lista della spesa è vuota{% else %}Nella lista della spesa ci sono: {{ v | map(attribute='summary') | join(', ') | lower }}{% endif %}" } ] },
      { conditions: [{ condition: "trigger", id: "spesa_svuota" }], sequence: [
        { action: "todo.get_items", target: { entity_id: "{{ lista }}" }, response_variable: "r" },
        { if: [{ condition: "template", value_template: "{{ r[lista]['items'] | count > 0 }}" }], then: [{ action: "todo.remove_item", target: { entity_id: "{{ lista }}" }, data: { item: "{{ r[lista]['items'] | map(attribute='uid') | list }}" } }] },
        { set_conversation_response: "Ho svuotato la lista della spesa" } ] },
      { conditions: [{ condition: "trigger", id: ["meteo_oggi", "meteo_domani"] }], sequence: [
        { action: "weather.get_forecasts", target: { entity_id: "{{ meteo }}" }, data: { type: "daily" }, response_variable: "f" },
        { variables: { g: "{{ 1 if trigger.id == 'meteo_domani' else 0 }}" } },
        { set_conversation_response: "{% set v = f[meteo]['forecast'] %}{% if v | count > g | int %}{% set d = v[g | int] %}{{ 'Domani' if g | int else 'Oggi' }} {{ nomi_meteo.get(d.condition, d.condition) }}, massima {{ d.temperature | round(0) | int }} gradi{{ ', minima ' ~ (d.templow | round(0) | int) ~ ' gradi' if d.templow is defined else '' }}{{ ', probabilità di pioggia ' ~ d.precipitation_probability ~ ' per cento' if d.precipitation_probability is defined and d.precipitation_probability | int >= 30 else '' }}.{% else %}Non ho le previsioni in questo momento{% endif %}" } ] },
    ] }],
  };
  await haRest("POST", "/api/config/automation/config/" + id, cfg);
  log("Sveglia, promemoria, spesa e meteo a voce pronti");
}

async function comandiRapidiVoce() {
  const on = (config.assist || {}).rapidi !== false;
  const l = await wsChiama({ type: "assist_pipeline/pipeline/list" });
  for (const pp of (l && l.pipelines) || []) {
    if (!pp.conversation_engine || pp.conversation_engine === "conversation.home_assistant" || !!pp.prefer_local_intents === on) continue;
    const campi = ["conversation_engine", "conversation_language", "language", "name", "stt_engine", "stt_language", "tts_engine", "tts_language", "tts_voice", "wake_word_entity", "wake_word_id"];
    const dati = {}; for (const k of campi) dati[k] = pp[k] === undefined ? null : pp[k];
    await wsChiama({ type: "assist_pipeline/pipeline/update", ...dati, pipeline_id: pp.id, prefer_local_intents: on });
  }
}
// ------------------------------------------------------------------ allerte meteo
// due fonti: Meteoalarm (integrazione ufficiale di Home Assistant, avvisi EUMETNET) e le previsioni orarie del meteo di Home Assistant
// le ultime allerte restano salvate: alla riapertura della plancia (e dopo un riavvio) compaiono subito, senza attese
const FILE_ALLERTE = path.join(DATI, "allerte_meteo.json");
let allerteMeteo = [], meteoPrimoGiro = true;
try { allerteMeteo = JSON.parse(fs.readFileSync(FILE_ALLERTE, "utf8")).filter((a) => !a.a || new Date(a.a).getTime() + 3600000 > Date.now()); } catch (e) {}
const LIVELLI_METEO = ["", "gialla", "arancione", "rossa"];
const sensoriMeteoalarm = () => Object.values(ha.stati).filter((x) => x.entity_id.startsWith("binary_sensor.") && (x.attributes.awareness_level !== undefined || /meteoalarm/i.test(String(x.attributes.attribution || "")) || /meteoalarm/.test(x.entity_id)));
const meteoEntita = () => { const m = (config.pastiglie || {}).meteo; if (m && ha.stati[m]) return m; const w = Object.keys(ha.stati).find((id) => id.startsWith("weather.")); return w || null; };
const oraIt = (d) => { const x = new Date(d), oggi = new Date(), dom = new Date(Date.now() + 86400000); const g = x.toDateString() === oggi.toDateString() ? "oggi" : x.toDateString() === dom.toDateString() ? "domani" : x.toLocaleDateString("it-IT", { weekday: "long" }); return g + " alle " + x.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" }); };
// Meteoalarm letto direttamente dal servizio ufficiale (feeds.meteoalarm.org): l'integrazione di Home Assistant per l'Italia non funziona più
let meteoalarmFeed = { t: 0, voci: [], errore: "" };
async function leggiMeteoalarm() {
  const c = config.meteo_allerte || {};
  if (!c.regione) { meteoalarmFeed = { t: Date.now(), voci: [], errore: "" }; return; }
  try {
    const r = await fetch("https://feeds.meteoalarm.org/api/v1/warnings/feeds-" + encodeURIComponent(c.paese || "italy"), { headers: { "user-agent": "Nexalia/" + VERSIONE } });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const j = await r.json(), ora = Date.now(), reg = String(c.regione).toLowerCase(), voci = [];
    for (const w of j.warnings || []) {
      const al = w.alert || {}; if (al.msgType === "Cancel") continue;
      const infos = al.info || [], i = infos.find((x) => /^it/i.test(x.language || "")) || infos[0]; if (!i) continue;
      if (!infos.some((x) => (x.area || []).some((a) => String(a.areaDesc || "").toLowerCase() === reg))) continue;
      const par = (k) => ((i.parameter || []).find((p) => p.valueName === k) || {}).value || "";
      const n = parseInt(par("awareness_level"), 10); if (!(n >= 2)) continue;
      if (i.expires && new Date(i.expires).getTime() < ora) continue;
      voci.push({ id: "ma_" + (w.uuid || al.identifier), fonte: "Meteoalarm", livello: Math.min(3, n - 1), tipo: par("awareness_type").replace(/^\d+;\s*/, ""), titolo: String(i.headline || i.event || "Avviso meteo"), testo: String(i.description || "").split("(DISCLAIMER")[0].trim(), da: i.onset || i.effective || null, a: i.expires || null });
    }
    meteoalarmFeed = { t: ora, voci, errore: "" };
  } catch (e) { meteoalarmFeed = { ...meteoalarmFeed, errore: String(e.message || e) }; }
}
function allerteDaMeteoalarm() {
  const out = [...meteoalarmFeed.voci];
  for (const x of sensoriMeteoalarm()) {
    if (x.state !== "on") continue;
    const a = x.attributes, n = parseInt(String(a.awareness_level || "2"), 10), liv = Math.max(1, Math.min(3, (isNaN(n) ? 2 : n) - 1));
    const tipo = String(a.awareness_type || a.event || "").replace(/^\d+;\s*/, "");
    out.push({ id: "ma_" + x.entity_id, fonte: "Meteoalarm", livello: liv, tipo: tipo || "Avviso", titolo: (a.headline || a.event || "Avviso meteo") + "", testo: String(a.description || "").split("(DISCLAIMER")[0].trim(), da: a.onset || null, a: a.expires || null });
  }
  return out;
}
function allerteDaPrevisioni(prev, unitaVento) {
  const s = { vento: [50, 70, 90], pioggia: [8, 20, 40], caldo: [35, 38, 41], gelo: [0, -5, -10], ...(config.meteo_allerte || {}) }, kmh = (v) => (v == null ? null : unitaVento === "m/s" ? v * 3.6 : unitaVento === "mph" ? v * 1.609 : unitaVento === "kn" ? v * 1.852 : v);
  const livello = (v, soglie, giu) => { if (v == null || !soglie) return 0; let l = 0; soglie.forEach((t, i) => { if (giu ? v <= t : v >= t) l = i + 1; }); return l; };
  const gruppi = {};
  const segna = (tipo, l, ora, val) => { if (!l) return; const g = gruppi[tipo] || (gruppi[tipo] = { livello: 0, da: ora, a: ora, max: val }); g.livello = Math.max(g.livello, l); g.a = ora; if (val != null) g.max = tipo === "gelo" ? Math.min(g.max, val) : Math.max(g.max, val); };
  for (const h of (prev || []).slice(0, 24)) {
    const ora = h.datetime, c = h.condition || "", vento = kmh(h.wind_gust_speed != null ? h.wind_gust_speed : h.wind_speed);
    segna("vento", livello(vento, s.vento), ora, vento != null ? Math.round(vento) : null);
    segna("pioggia", livello(h.precipitation, s.pioggia), ora, h.precipitation);
    if (/lightning/.test(c)) segna("temporale", 2, ora, null);
    if (/hail/.test(c)) segna("grandine", 2, ora, null);
    if (/snowy/.test(c)) segna("neve", 2, ora, null);
    segna("caldo", livello(h.temperature, s.caldo), ora, h.temperature);
    segna("gelo", livello(h.temperature, s.gelo, true), ora, h.temperature);
  }
  const NOMI = { vento: "Vento forte", pioggia: "Pioggia forte", temporale: "Temporale", grandine: "Grandine", neve: "Neve", caldo: "Caldo intenso", gelo: "Gelo" };
  return Object.entries(gruppi).map(([tipo, g]) => {
    const dett = tipo === "vento" ? `, raffiche fino a ${g.max} km/h` : tipo === "pioggia" ? `, fino a ${String(g.max).replace(".", ",")} mm all'ora` : tipo === "caldo" ? `, fino a ${Math.round(g.max)}°` : tipo === "gelo" ? `, fino a ${Math.round(g.max)}°` : "";
    const quando = g.da === g.a ? oraIt(g.da) : `da ${oraIt(g.da)} fino a ${oraIt(new Date(new Date(g.a).getTime() + 3600000))}`;
    return { id: "pr_" + tipo, fonte: "Previsioni", livello: g.livello, tipo, titolo: NOMI[tipo], testo: quando.charAt(0).toUpperCase() + quando.slice(1) + dett, da: g.da, a: g.a };
  });
}
async function aggiornaAllerteMeteo() {
  const cfg = config.meteo_allerte || {};
  if (cfg.attive === false) { allerteMeteo = []; inviaSSE("meteo_allerte", allerteMeteo); return; }
  if (Date.now() - meteoalarmFeed.t > 25 * 60000 || meteoalarmFeed.regione !== cfg.regione) { await leggiMeteoalarm(); meteoalarmFeed.regione = cfg.regione; }
  let prev = [], unita = "km/h";
  const w = meteoEntita();
  if (w) {
    try {
      const r = await wsChiama({ type: "call_service", domain: "weather", service: "get_forecasts", service_data: { type: "hourly" }, target: { entity_id: w }, return_response: true }, 20000);
      prev = ((r && r.response && r.response[w]) || {}).forecast || [];
      unita = (ha.stati[w] && ha.stati[w].attributes.wind_speed_unit) || "km/h";
    } catch (e) {}
  }
  const nuove = [...allerteDaMeteoalarm(), ...allerteDaPrevisioni(prev, unita)].sort((a, b) => b.livello - a.livello);
  const chiaveA = (a) => a.fonte + "|" + a.titolo + "|" + a.livello;
  const giaViste = new Set(allerteMeteo.map(chiaveA));
  for (const a of nuove) if (a.livello >= 2 && !giaViste.has(chiaveA(a)) && !meteoPrimoGiro) avvisoMeteo("Allerta meteo " + (LIVELLI_METEO[a.livello] || ""), a.titolo + (a.testo ? " – " + a.testo : ""), "meteo", { tag: "meteo-" + chiaveA(a) }).catch(() => {});
  const cambiate = JSON.stringify(nuove) !== JSON.stringify(allerteMeteo);
  allerteMeteo = nuove; meteoPrimoGiro = false;
  if (cambiate) { inviaSSE("meteo_allerte", allerteMeteo); pubblicaAllerteHA().catch(() => {}); try { fs.writeFileSync(FILE_ALLERTE, JSON.stringify(allerteMeteo)); } catch (e) {} }
  controllaMeteoCasa();
}
// un sensore in Home Assistant, così l'assistente vocale può rispondere a "ci sono allerte meteo?"
let espostoAllerte = false;
async function pubblicaAllerteHA() {
  const testo = allerteMeteo.length ? allerteMeteo.map((a) => `Allerta ${LIVELLI_METEO[a.livello]} ${a.titolo.toLowerCase()} (${a.fonte}): ${a.testo}`).join(". ") : "Nessuna allerta meteo nelle prossime 24 ore";
  await haRest("POST", "/api/states/sensor.nexalia_allerte_meteo", { state: allerteMeteo.length ? LIVELLI_METEO[allerteMeteo[0].livello] : "nessuna", attributes: { friendly_name: "Allerte meteo", icon: "mdi:weather-lightning-rainy", descrizione: testo.slice(0, 250), numero: allerteMeteo.length } });
  if (!espostoAllerte) { try { await wsChiama({ type: "homeassistant/expose_entity", assistants: ["conversation"], entity_ids: ["sensor.nexalia_allerte_meteo"], should_expose: true }); espostoAllerte = true; } catch (e) {} }
}
// l'agente non fa nulla da solo: con pioggia o vento in arrivo chiede
function controllaMeteoCasa() {
  const eBagnato = (a) => ["pioggia", "temporale", "grandine", "neve"].includes(a.tipo) || /pioggia|temporal|rain|thunder|neve|snow|grandin/i.test(a.tipo + " " + a.titolo);
  const bagnato = allerteMeteo.find((a) => a.fonte === "Previsioni" && eBagnato(a)) || allerteMeteo.find(eBagnato);
  const fin = apertureAperte().filter((x) => x.attributes.device_class === "window");
  if (bagnato && fin.length) chiedi({ chiave: "meteo_finestre", icona: "finestra", titolo: `${bagnato.fonte === "Meteoalarm" ? "Allerta meteo" : bagnato.titolo} in arrivo e ${fin.length === 1 ? "la " + nome(fin[0].entity_id).toLowerCase() + " è aperta" : fin.length + " finestre sono aperte"}`, testo: bagnato.testo, azioni: [{ etichetta: "Vedi le finestre", tipo: "vai", vai: "sicurezza" }] });
  else chiudiRichiesta("meteo_finestre");
  const vento = allerteMeteo.find((a) => (a.tipo === "vento" || /vento|wind/i.test(a.tipo)) && a.livello >= 2);
  const tende = Object.values(ha.stati).filter((x) => x.entity_id.startsWith("cover.") && ["awning", "shade"].includes(x.attributes.device_class) && ["open", "opening"].includes(x.state));
  if (vento && tende.length) chiedi({ chiave: "meteo_tende", icona: "tapparelle", titolo: "Vento forte in arrivo: le tende da sole sono aperte", testo: vento.testo + ". Vuoi che le chiuda?", azioni: tende.slice(0, 3).map((x) => ({ etichetta: "Chiudi " + nome(x.entity_id).toLowerCase(), tipo: "servizio", dominio: "cover", servizio: "close_cover", dati: { entity_id: x.entity_id } })) });
  else chiudiRichiesta("meteo_tende");
}
setInterval(() => aggiornaAllerteMeteo().catch(() => {}), 30 * 60000);

const CHIAVI_MODIFICABILI = ["mie_entita", "stanze_cfg", "sez_gen", "mie_sezioni", "generali", "pastiglie", "antifurto", "widget", "azioni", "aspetto", "assist", "notifiche_tel", "personalizza", "sezioni_ordine", "home", "stanze", "nascoste", "posizioni", "pianta", "arredi", "muri", "meteo_allerte", "energia", "agente", "raccolta", "sezioni", "tema", "guida_fatta"];

// utente di Home Assistant che sta guardando (Home Assistant lo passa a Nexalia con l'ingress)
function utenteDi(req) {
  const h = (k) => { try { return decodeURIComponent(String(req.headers[k] || "")); } catch (e) { return String(req.headers[k] || ""); } };
  return { id: h("x-remote-user-id"), nome: h("x-remote-user-name"), visibile: h("x-remote-user-display-name") };
}
// chi è amministratore in Home Assistant: solo loro cambiano le impostazioni di Nexalia
const UTENTI_HA = { admin: {}, quando: 0, inCorso: false };
async function caricaUtentiHA() {
  if (UTENTI_HA.inCorso || !ha.pronto) return; UTENTI_HA.inCorso = true;
  try {
    const l = await wsChiama({ type: "config/auth/list" });
    const m = {}; for (const u of l || []) m[u.id] = !!(u.is_owner || (u.group_ids || []).includes("system-admin"));
    UTENTI_HA.admin = m; UTENTI_HA.quando = Date.now();
  } catch (e) { log("Utenti HA:", e.message); UTENTI_HA.quando = Date.now(); }
  UTENTI_HA.inCorso = false;
}
setInterval(() => caricaUtentiHA().catch(() => {}), 10 * 60000);
function puoConfigurare(req) {
  const u = utenteDi(req);
  const a = String((config.generali && config.generali.admin) || "").trim().toLowerCase();
  if (a) return [u.nome, u.visibile, u.id].some((x) => x && x.toLowerCase() === a);
  if (!u.id) return true; // accesso diretto o da fuori casa: è la plancia del proprietario
  const ad = UTENTI_HA.admin[u.id];
  if (ad === undefined) { if (Date.now() - UTENTI_HA.quando > 60000) caricaUtentiHA().catch(() => {}); return true; }
  return ad;
}
async function api(req, res, p) {
  if (req.method !== "GET" && ["/api/licenza/attiva", "/api/licenza/disattiva", "/api/canali/prova", "/api/campanello/prova", "/api/lavaggi/prova", "/api/automazione", "/api/diario"].includes(p) && !puoConfigurare(req))
    return json(res, { ok: false, errore: "Solo un amministratore di Home Assistant può farlo" }, 403);
  if (p === "/api/stato" && req.method === "GET") {
    return json(res, {
      versione: VERSIONE, collegato: ha.pronto, utente: utenteDi(req), configuratore: puoConfigurare(req),
      ha: { stati: Object.values(ha.stati), aree: ha.aree, dispositivi: ha.dispositivi, entita: ha.entita, config: ha.config, servizi: ha.servizi },
      config: configPubblica(), diario, tunnel: tunnelStato, aggiornamento, meteo_allerte: allerteMeteo,
    });
  }
  if (p === "/api/eventi") {
    res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-store", connection: "keep-alive", "x-accel-buffering": "no" });
    res.write("retry: 3000\n\n"); clientiSSE.add(res);
    const k = setInterval(() => res.write(": ping\n\n"), 25000);
    req.on("close", () => { clearInterval(k); clientiSSE.delete(res); });
    return;
  }
  if (p === "/api/servizio" && req.method === "POST") {
    const b = await corpo(req);
    if (!/^[a-z_]+$/.test(b.dominio || "") || !/^[a-z0-9_]+$/.test(b.servizio || "")) return json(res, { ok: false, errore: "Servizio non valido" }, 400);
    if (b.dominio === "alarm_control_panel" && pinServe(b.servizio, (b.dati || {}).entity_id)) return json(res, { ok: false, errore: "Serve il PIN dell'antifurto" }, 403);
    await servizio(b.dominio, b.servizio, b.dati || {});
    return json(res, { ok: true });
  }
  if (p === "/api/allarme" && req.method === "POST") {
    const b = await corpo(req);
    if (!/^alarm_control_panel\.[a-z0-9_]+$/.test(b.id || "") || !/^alarm_(disarm|arm_[a-z_]+)$/.test(b.servizio || "")) return json(res, { ok: false, errore: "Comando non valido" }, 400);
    if (pinServe(b.servizio, b.id)) { const v = verificaPin(b.pin); if (!v.ok) return json(res, v, 403); }
    const dati = { entity_id: b.id }; if (b.codice) dati.code = String(b.codice);
    try { await servizio("alarm_control_panel", b.servizio, dati); } catch (e) { return json(res, { ok: false, errore: /code|codice/i.test(e.message) ? "Codice della centrale sbagliato" : e.message }, 400); }
    return json(res, { ok: true });
  }
  if (p === "/api/allarme/panico" && req.method === "POST") {
    const b = await corpo(req);
    if (!completa()) return json(res, { ok: false, errore: "Il pulsante Allarme è nella licenza completa" }, 403);
    const x = ha.stati[b.id];
    if (!/^alarm_control_panel\.[a-z0-9_]+$/.test(b.id || "") || !x) return json(res, { ok: false, errore: "Centrale non trovata" }, 400);
    try {
      if (Number((x.attributes || {}).supported_features) & 8) await servizio("alarm_control_panel", "alarm_trigger", { entity_id: b.id });
      else if ((x.attributes || {}).hub_id && (ha.servizi.aegis_ajax || []).includes("press_panic_button")) await servizio("aegis_ajax", "press_panic_button", { entity_id: b.id, confirm: true });
      else return json(res, { ok: false, errore: "Questa centrale non ha il pulsante Allarme" }, 400);
    } catch (e) { return json(res, { ok: false, errore: e.message }, 400); }
    annota({ tipo: "avviso", icona: "sicurezza", titolo: "Allarme panico inviato dalla plancia" });
    return json(res, { ok: true });
  }
  if (p === "/api/allarme/pin" && req.method === "POST") {
    if (!puoConfigurare(req)) return json(res, { ok: false, errore: "Solo l'amministratore della plancia" }, 403);
    const b = await corpo(req);
    if (pinAttivo()) { const v = verificaPin(b.vecchio); if (!v.ok) return json(res, { ok: false, errore: v.errore === "PIN sbagliato" ? "Il PIN attuale è sbagliato" : v.errore }, 403); }
    if (!completa() && !(b.nuovo === "" || b.nuovo === null)) return json(res, { ok: false, errore: "Il PIN dell'antifurto si imposta con la licenza completa" }, 403);
    if (b.nuovo === "" || b.nuovo === null) { delete config.antifurto_pin; salva(); inviaSSE("config", configPubblica()); return json(res, { ok: true, config: configPubblica() }); }
    if (b.nuovo !== undefined) {
      if (!/^\d{4,8}$/.test(String(b.nuovo))) return json(res, { ok: false, errore: "Il PIN deve avere da 4 a 8 cifre" }, 400);
      const sale = crypto.randomBytes(16).toString("hex");
      config.antifurto_pin = { sale, hash: hashPin(b.nuovo, sale), inserire: b.inserire !== undefined ? !!b.inserire : !!(config.antifurto_pin || {}).inserire };
    } else if (b.inserire !== undefined && pinAttivo()) config.antifurto_pin.inserire = !!b.inserire;
    salva(); inviaSSE("config", configPubblica());
    return json(res, { ok: true, config: configPubblica() });
  }
  if (p === "/api/assist" && req.method === "POST") {
    const b = await corpo(req);
    const agente = config.assist && /^conversation\.[a-z0-9_]+$/.test(config.assist.agente || "") ? config.assist.agente : undefined;
    const testo = String(b.testo || "").slice(0, 500), lingua = ha.config.lingua || "it";
    // comandi rapidi: prima i comandi di Home Assistant senza AI (luci, tapparelle…), l'AI solo se non li capisce
    if (agente && config.assist.rapidi !== false) {
      try {
        const v = await wsChiama({ type: "conversation/process", text: testo, language: lingua, agent_id: "conversation.home_assistant" }, 8000);
        if (v && v.response && v.response.response_type !== "error") {
          const sp = v.response.speech && v.response.speech.plain && v.response.speech.plain.speech;
          return json(res, { ok: true, risposta: sp || "Fatto.", conversazione: b.conversazione, rapido: true });
        }
      } catch (e) {}
    }
    const r = await wsChiama({ type: "conversation/process", text: testo, language: lingua, conversation_id: b.conversazione || undefined, agent_id: agente }, 60000);
    const sp = r && r.response && r.response.speech && r.response.speech.plain && r.response.speech.plain.speech;
    return json(res, { ok: true, risposta: sp || "Fatto.", conversazione: r.conversation_id });
  }
  // voci di Home Assistant: motori tts.* e le loro voci nella lingua della casa
  if (p === "/api/voci" && req.method === "GET") {
    const motori = Object.keys(ha.stati).filter((id) => id.startsWith("tts."));
    const out = [];
    for (const m of motori) {
      let voci = [];
      try {
        const e = await wsChiama({ type: "tts/engine/get", engine_id: m });
        const lingue = ((e.provider || {}).supported_languages || []).filter((l) => l.toLowerCase().startsWith((ha.config.lingua || "it").slice(0, 2)));
        for (const l of lingue.slice(0, 3)) { const v = await wsChiama({ type: "tts/engine/voices", engine_id: m, language: l }); for (const x of (v.voices || [])) voci.push({ id: x.voice_id, nome: x.name, lingua: l }); }
        if (!lingue.length) continue;
      } catch (e) {}
      out.push({ id: m, nome: (ha.stati[m].attributes || {}).friendly_name || m, voci });
    }
    return json(res, { ok: true, motori: out });
  }
  // fa parlare la plancia con la voce di Home Assistant: restituisce l'audio
  if (p === "/api/parla" && req.method === "POST") {
    const b = await corpo(req), a = config.assist || {};
    const motore = /^tts\.[a-z0-9_]+$/.test(b.motore || a.tts_motore || "") ? (b.motore || a.tts_motore) : null;
    if (!motore) return json(res, { ok: false, errore: "Nessuna voce di Home Assistant scelta" }, 400);
    const voce = String(b.voce !== undefined ? b.voce : a.tts_voce || "");
    const lingua = String(b.lingua || "") || undefined;
    const alto = b.qui ? "" : String(b.altoparlante !== undefined ? b.altoparlante : a.altoparlante || "");
    if (/^media_player\.[a-z0-9_]+$/.test(alto)) { // parla da un altoparlante di casa invece che dall'apparecchio
      await servizio("tts", "speak", { entity_id: motore, media_player_entity_id: alto, message: String(b.testo || "").slice(0, 600), language: lingua, options: voce ? { voice: voce } : undefined });
      return json(res, { ok: true, altoparlante: alto });
    }
    const r = await haRest("POST", "/api/tts_get_url", { engine_id: motore, message: String(b.testo || "").slice(0, 600), language: lingua, options: voce ? { voice: voce } : undefined });
    const audio = await fetch(HA_HTTP + r.path, { headers: { authorization: "Bearer " + TOKEN } });
    if (!audio.ok) return json(res, { ok: false, errore: "Audio non disponibile" }, 502);
    res.writeHead(200, { "content-type": audio.headers.get("content-type") || "audio/mpeg", "cache-control": "no-store" });
    return res.end(Buffer.from(await audio.arrayBuffer()));
  }
  // carattere dell'assistente: scrive le istruzioni nell'agente AI di Home Assistant (Anthropic, OpenAI, Google…)
  if (p === "/api/personalita" && req.method === "POST") {
    if (!puoConfigurare(req)) return json(res, { ok: false, errore: "Solo l'amministratore" }, 403);
    const b = await corpo(req), agente = String(b.agente || (config.assist || {}).agente || "");
    if (!/^conversation\.[a-z0-9_]+$/.test(agente)) return json(res, { ok: false, errore: "Scegli prima un assistente AI qui sopra" }, 400);
    try { return json(res, { ok: true, ...(await scriviPrompt(agente, String(b.prompt || "").slice(0, 4000))) }); }
    catch (e) { return json(res, { ok: false, errore: e.message }, 500); }
  }
  if (p === "/api/meteo_allerte" && req.method === "GET") return json(res, { ok: true, allerte: allerteMeteo, meteoalarm: sensoriMeteoalarm().map((x) => x.entity_id), feed: { regione: (config.meteo_allerte || {}).regione || "", ok: !!meteoalarmFeed.t && !meteoalarmFeed.errore, errore: meteoalarmFeed.errore, voci: meteoalarmFeed.voci.length } });
  if (p === "/api/richieste" && req.method === "GET") return json(res, { ok: true, richieste: [...richieste.values()] });
  if (p === "/api/richieste" && req.method === "POST") {
    const b = await corpo(req), r = richieste.get(String(b.chiave || ""));
    if (!r) return json(res, { ok: true, gia: true });
    if (b.azione === "ignora") { chiudiRichiesta(r.chiave); annota({ icona: r.icona, titolo: "Ok, lascio stare: " + r.titolo.charAt(0).toLowerCase() + r.titolo.slice(1) }); return json(res, { ok: true }); }
    const az = r.azioni[Number(b.azione)];
    if (!az || az.tipo !== "servizio") return json(res, { ok: false, errore: "Azione non valida" }, 400);
    if (az.dominio === "alarm_control_panel" && pinServe(az.servizio, (az.dati || {}).entity_id)) return json(res, { ok: false, errore: "Serve il PIN dell'antifurto: usa il tastierino" }, 403);
    try { await servizio(az.dominio, az.servizio, az.dati); }
    catch (e) { return json(res, { ok: false, errore: /code|codice/i.test(e.message) ? "Serve il codice dell'antifurto: inseriscilo dalla sezione Sicurezza" : e.message }, 500); }
    chiudiRichiesta(r.chiave); annota({ tipo: "fatto", icona: r.icona, titolo: "Fatto su tua richiesta: " + az.etichetta.toLowerCase() });
    return json(res, { ok: true });
  }
  if (p === "/api/previsioni" && req.method === "GET") {
    const u = new URL(req.url, "http://x"); const id = u.searchParams.get("id"), tipo = u.searchParams.get("tipo") === "hourly" ? "hourly" : "daily";
    if (!/^weather\.[a-z0-9_]+$/.test(id || "")) return json(res, { ok: false }, 400);
    try { const r = await wsChiama({ type: "call_service", domain: "weather", service: "get_forecasts", service_data: { type: tipo }, target: { entity_id: id }, return_response: true }); return json(res, { ok: true, previsioni: ((r.response || {})[id] || {}).forecast || [] }); }
    catch (e) { return json(res, { ok: false, errore: e.message }); }
  }
  if (p === "/api/calendario" && req.method === "GET") {
    const u = new URL(req.url, "http://x"); const id = u.searchParams.get("id"), giorni = Math.min(60, Number(u.searchParams.get("giorni") || 14));
    if (!/^calendar\.[a-z0-9_]+$/.test(id || "")) return json(res, { ok: false }, 400);
    try { const da = new Date(), a = new Date(Date.now() + giorni * 86400000); const ev = await haRest("GET", `/api/calendars/${id}?start=${encodeURIComponent(da.toISOString())}&end=${encodeURIComponent(a.toISOString())}`); return json(res, { ok: true, eventi: (ev || []).slice(0, 50).map((e) => ({ titolo: e.summary, inizio: e.start && (e.start.dateTime || e.start.date), fine: e.end && (e.end.dateTime || e.end.date), luogo: e.location || "" })) }); }
    catch (e) { return json(res, { ok: false, errore: e.message }); }
  }
  if (p === "/api/todo" && req.method === "GET") {
    const u = new URL(req.url, "http://x"); const id = u.searchParams.get("id");
    if (!/^todo\.[a-z0-9_]+$/.test(id || "")) return json(res, { ok: false }, 400);
    try { const r = await wsChiama({ type: "todo/item/list", entity_id: id }); return json(res, { ok: true, voci: (r.items || []).map((x) => ({ uid: x.uid, testo: x.summary, fatto: x.status === "completed" })) }); }
    catch (e) { return json(res, { ok: false, errore: e.message }); }
  }
  if (p === "/api/annaffia" && req.method === "POST") { if (irrigazioneInCorso.size) return json(res, { ok: false, errore: "L'irrigazione è già in corso" }); annaffia("Avviata a mano dalla plancia"); return json(res, { ok: true }); }
  if (p === "/api/annuncio" && req.method === "POST") {
    const b = await corpo(req); const x = sezX("notifiche").extra || {};
    await diQualcosa(String(b.testo || "Prova di Nexalia").slice(0, 300), (b.echi && b.echi.length) ? b.echi : x.echi, x.modo);
    return json(res, { ok: true });
  }
  if (p === "/api/lavaggi" && req.method === "GET") {
    // da quando lavatrice, lavastoviglie e asciugatrice sono in funzione (per le card animate)
    if (!completa()) return json(res, { ok: false }, 403);
    const out = {}; for (const [id, s] of Object.entries(LAVAGGI)) out[id] = { acceso: !!s.acceso, inizio: s.acceso ? s.inizio : (s.sopraDa || 0) };
    return json(res, { ok: true, lavaggi: out });
  }
  if (p === "/api/aperture" && req.method === "GET") {
    // statistiche di apertura di una porta (frigo, congelatore…): intervalli in cui è rimasta aperta
    if (!completa()) return json(res, { ok: false, errore: "Licenza completa" }, 403);
    const u = new URL(req.url, "http://x"); const id = u.searchParams.get("id"); const giorni = Math.min(31, Math.max(1, Number(u.searchParams.get("giorni") || 7)));
    if (!/^binary_sensor\.[a-z0-9_]+$/.test(id || "")) return json(res, { ok: false }, 400);
    const inizio = new Date(); inizio.setHours(0, 0, 0, 0); inizio.setDate(inizio.getDate() - (giorni - 1));
    try {
      const d = await haRest("GET", `/api/history/period/${encodeURIComponent(inizio.toISOString())}?filter_entity_id=${id}&minimal_response&no_attributes`);
      const pt = (d[0] || []).map((x) => [new Date(x.last_changed || x.lu * 1000).getTime(), x.state !== undefined ? x.state : x.s]);
      const intervalli = []; let aperta = null;
      for (const [t, s] of pt) { if (s === "on" && aperta == null) aperta = Math.max(t, inizio.getTime()); else if (s !== "on" && aperta != null) { intervalli.push([aperta, t]); aperta = null; } }
      if (aperta != null) intervalli.push([aperta, null]);
      // da quando esiste il sensore: i giorni prima non hanno dati (non sono "zero aperture")
      let dal = pt.length ? pt[0][0] : null;
      try { const r = await wsChiama({ type: "config/entity_registry/get", entity_id: id }); if (r && r.created_at) dal = Math.max(dal || 0, r.created_at * 1000); } catch (e) {}
      return json(res, { ok: true, da: inizio.getTime(), dal, intervalli });
    } catch (e) { return json(res, { ok: false, errore: e.message }); }
  }
  if (p === "/api/storico" && req.method === "GET") {
    const u = new URL(req.url, "http://x"); const id = u.searchParams.get("id"); const ore = Math.min(24 * 31, Number(u.searchParams.get("ore") || 24));
    if (!/^[a-z_]+\.[a-z0-9_]+$/.test(id || "")) return json(res, { ok: false }, 400);
    const da = new Date(Date.now() - ore * 3600000).toISOString();
    const d = await haRest("GET", `/api/history/period/${encodeURIComponent(da)}?filter_entity_id=${id}&minimal_response&no_attributes`);
    return json(res, { ok: true, punti: (d[0] || []).map((x) => [x.last_changed || x.lu * 1000, parseFloat(x.state !== undefined ? x.state : x.s)]).filter((x) => !isNaN(x[1])) });
  }
  if (p.startsWith("/api/camera/") && req.method === "GET") {
    const id = decodeURIComponent(p.slice(12));
    if (!/^camera\.[a-z0-9_]+$/.test(id)) { res.writeHead(400); return res.end(); }
    const r = await fetch(HA_HTTP + "/api/camera_proxy/" + id, { headers: { authorization: "Bearer " + TOKEN } });
    res.writeHead(r.status, { "content-type": r.headers.get("content-type") || "image/jpeg", "cache-control": "no-store" });
    return res.end(Buffer.from(await r.arrayBuffer()));
  }
  if (p === "/api/config" && req.method === "PUT") {
    const b = await corpo(req);
    if (!puoConfigurare(req) && Object.keys(b).some((k) => !["home", "nascoste"].includes(k))) return json(res, { ok: false, errore: "Solo l'amministratore della plancia può cambiare le impostazioni" }, 403);
    for (const k of CHIAVI_MODIFICABILI) if (k in b) config[k] = b[k];
    if ("assist" in b) comandiRapidiVoce().catch(() => {});
    if ("meteo_allerte" in b) { meteoalarmFeed.t = 0; aggiornaAllerteMeteo().catch(() => {}); }
    if (!completa()) { config.posizioni = config.posizioni || {}; }
    salva();
    inviaSSE("config", configPubblica());
    return json(res, { ok: true, config: configPubblica() });
  }
  if (p === "/api/automazione" && req.method === "POST") {
    const b = await corpo(req);
    if (!b.alias || !Array.isArray(b.trigger) || !Array.isArray(b.action)) return json(res, { ok: false, errore: "Scenario incompleto" }, 400);
    const id = "nexalia_" + Date.now();
    await haRest("POST", "/api/config/automation/config/" + id, { id, alias: String(b.alias).slice(0, 80), description: "Creato con Nexalia", mode: "single", trigger: b.trigger, condition: b.condition || [], action: b.action });
    await servizio("automation", "reload", {}).catch(() => {});
    annota({ tipo: "fatto", icona: "scenari", titolo: "Nuovo scenario: " + b.alias });
    return json(res, { ok: true, id });
  }
  if (p === "/api/automazione" && req.method === "DELETE") {
    const b = await corpo(req);
    if (!/^[A-Za-z0-9_]+$/.test(b.id || "")) return json(res, { ok: false }, 400);
    await haRest("DELETE", "/api/config/automation/config/" + b.id);
    return json(res, { ok: true });
  }
  if (p === "/api/backup" && req.method === "GET") {
    if (!completa()) return json(res, { ok: false, errore: "Il backup è incluso nella licenza completa" }, 403);
    const c = JSON.parse(JSON.stringify(config)); delete c.licenza; delete c.id_casa;
    res.writeHead(200, { "content-type": "application/json", "content-disposition": `attachment; filename="nexalia-backup-${new Date().toISOString().slice(0, 10)}.json"` });
    return res.end(JSON.stringify({ nexalia: VERSIONE, data: new Date().toISOString(), config: c }, null, 1));
  }
  if (p === "/api/reset" && req.method === "POST") {
    if (!puoConfigurare(req)) return json(res, { ok: false, errore: "Solo l'amministratore della plancia" }, 403);
    const tieni = { id_casa: config.id_casa, licenza: config.licenza };
    config = Object.assign(JSON.parse(JSON.stringify(CONFIG_BASE)), tieni);
    salva(); inviaSSE("config", configPubblica());
    annota({ tipo: "info", icona: "agente", titolo: "Configurazione azzerata", testo: "La licenza resta attiva." });
    return json(res, { ok: true, config: configPubblica() });
  }
  if (p === "/api/backup" && req.method === "POST") {
    if (!puoConfigurare(req)) return json(res, { ok: false, errore: "Solo l'amministratore della plancia" }, 403);
    if (!completa()) return json(res, { ok: false, errore: "Il ripristino è incluso nella licenza completa" }, 403);
    const b = await corpo(req, 5e6);
    if (!b.config) return json(res, { ok: false, errore: "File di backup non valido" }, 400);
    applicaBackup(b.config, false);
    return json(res, { ok: true });
  }
  if (p === "/api/notifiche/telefoni" && req.method === "GET") return json(res, { ok: true, telefoni: telefoniNotify().map((t) => ({ id: t, nome: t.replace(/^mobile_app_/, "").replace(/_/g, " ") })), campanello: campanelloRilevato() });
  if (p === "/api/notifiche/prova" && req.method === "POST") {
    if (!puoConfigurare(req)) return json(res, { ok: false, errore: "Solo l'amministratore della plancia" }, 403);
    const b = await corpo(req), t = String(b.telefono || "");
    if (!completa()) return json(res, { ok: false, errore: "Le notifiche sul telefono sono incluse nella licenza completa" }, 403);
    if (!telefoniNotify().includes(t)) return json(res, { ok: false, errore: "Telefono non trovato" }, 400);
    try { await servizio("notify", t, { title: "Nexalia", message: "Prova riuscita: le notifiche della plancia arrivano su questo telefono 👋", data: { url: pannelloURL(), clickAction: pannelloURL(), group: "nexalia-prova" } }); return json(res, { ok: true }); }
    catch (e) { return json(res, { ok: false, errore: e.message }, 400); }
  }
  if (p === "/api/canali" && req.method === "GET") return json(res, { ok: true, completa: completa(), google: casseGoogle(), alexa: echiAlexa(), tts: motoriTts(), telefoni: telefoniNotify() });
  if (p === "/api/canali/prova" && req.method === "POST") {
    if (!completa()) return json(res, { ok: false, errore: "Gli avvisi a voce sono inclusi nella licenza completa" }, 403);
    const b = await corpo(req), frase = "Ciao, sono Nexalia. Gli avvisi a voce funzionano.";
    if (b.dove === "google") { const ok = await diGoogle(frase, b.casse); return json(res, ok ? { ok: true } : { ok: false, errore: "Scegli almeno una cassa Google e un motore di voce" }, ok ? 200 : 400); }
    if (b.dove === "alexa") { const e = (b.echi && b.echi.length ? b.echi : echiScelti()); if (!e.length) return json(res, { ok: false, errore: "Scegli almeno un Echo" }, 400); await diAlexa(frase, e); return json(res, { ok: true }); }
    return json(res, { ok: false, errore: "Canale sconosciuto" }, 400);
  }
  if (p === "/api/ricarica" && req.method === "GET") { const c = cfgRC(); return json(res, { ok: true, completa: completa(), cfg: c, batterie: batterieDisponibili(), prese: preseDisponibili(), livello: c.batteria ? livelloBatteria(c.batteria) : null, presa: c.presa && ha.stati[c.presa] ? ha.stati[c.presa].state : null }); }
  if (p === "/api/lavaggi" && req.method === "GET") return json(res, { ok: true, completa: completa(), elenco: elettroSorvegliati().map((e) => ({ ...e, watt: wattDi(e.id), acceso: !!(LAVAGGI[e.id] || {}).acceso })) });
  if (p === "/api/lavaggi/prova" && req.method === "POST") {
    if (!completa()) return json(res, { ok: false, errore: "L'avviso di fine lavaggio è incluso nella licenza completa" }, 403);
    const b = await corpo(req), e = elettroSorvegliati().find((x) => x.id === b.id);
    await notifica("Nexalia", (e ? ELETTRO_TIPI[e.tipo] : "La lavatrice") + " ha finito (prova)", "casa");
    return json(res, { ok: true });
  }
  if (p === "/api/campanello/prova" && req.method === "POST") {
    if (!completa()) return json(res, { ok: false, errore: "Il campanello in primo piano è incluso nella licenza completa" }, 403);
    const c = cfgCB(), r = campanelloRilevato();
    inviaSSE("campanello", { ...r, durata: Number(c.durata) || 60, suono: c.suono !== false, t: Date.now(), prova: true });
    return json(res, { ok: true });
  }
  if (p === "/api/diagnosi" && req.method === "GET") {
    if (!completa()) return json(res, { ok: false, errore: "La diagnosi è inclusa nella licenza completa" }, 403);
    if (!puoConfigurare(req)) return json(res, { ok: false, errore: "Solo l'amministratore della plancia" }, 403);
    const l = config.licenza || {}, cod = String(l.codice || "");
    const dom = {}; for (const id of Object.keys(ha.stati)) { const d = id.split(".")[0]; dom[d] = (dom[d] || 0) + 1; }
    const nd = Object.values(ha.stati).filter((x) => x.state === "unavailable").length;
    return json(res, { ok: true, diagnosi: {
      nexalia: VERSIONE, node: process.version, acceso_da_min: Math.round((Date.now() - AVVIO) / 60000), memoria_mb: Math.round(process.memoryUsage().rss / 1048576),
      ha: { versione: statHA.versione, collegato: ha.pronto, scollegamenti: statHA.scollegamenti, ultimo_scollegamento: statHA.ultimo },
      licenza: { stato: l.stato, codice: cod ? cod.replace(/^(.{4}).*(.{4})$/, "$1…$2") : "", scadenza: l.scadenza || null, fuori_casa: !!l.indirizzo, messaggio: l.messaggio || "" },
      entita: Object.keys(ha.stati).length, non_disponibili: nd, domini: dom, aree: (ha.aree || []).length,
      backup: { cartella: CARTELLA_BK, ultimo: bkUltimo, errore: bkErrore },
      tema: (config.generali || {}).tema || "scuro", antifurto_pin: pinAttivo(),
      registro: LOG_RECENTI.slice(-60),
    } });
  }
  if (p === "/api/backup/cloud" && req.method === "GET") {
    if (!completa()) return json(res, { ok: false, errore: "Il backup nel cloud è incluso nella licenza completa" }, 403);
    let remoto = null; try { const i = await leggiCloud(true); if (i.ok) remoto = { data: i.data, versione: i.versione }; } catch (e) {}
    return json(res, { ok: true, ultimo: bkCloud.ultimo, errore: bkCloud.errore, remoto });
  }
  if (p === "/api/backup/cloud" && req.method === "POST") {
    if (!puoConfigurare(req)) return json(res, { ok: false, errore: "Solo l'amministratore della plancia" }, 403);
    if (!completa()) return json(res, { ok: false, errore: "Il backup nel cloud è incluso nella licenza completa" }, 403);
    const b = await corpo(req);
    if (b.azione === "salva") { const d = await salvaCloud(); return json(res, d.ok ? { ok: true, data: d.data } : { ok: false, errore: d.errore || "Backup non salvato" }, d.ok ? 200 : 502); }
    if (b.azione === "ripristina") {
      let d; try { d = await leggiCloud(false); } catch (e) { d = { ok: false, errore: e.message }; }
      if (!d.ok) return json(res, { ok: false, errore: d.errore || "Backup nel cloud non trovato" }, 404);
      applicaBackup(d.config, false);
      annota({ tipo: "fatto", icona: "freccia", titolo: "Plancia ripristinata dal cloud (backup del " + new Date(d.data).toLocaleDateString("it-IT") + ")" });
      return json(res, { ok: true, config: configPubblica() });
    }
    return json(res, { ok: false, errore: "Azione sconosciuta" }, 400);
  }
  if (p === "/api/backup/auto" && req.method === "GET") return json(res, { ok: true, cartella: CARTELLA_BK, elenco: elencoBackupAuto(), ultimo: bkUltimo, errore: bkErrore, trovato: backupTrovato });
  if (p === "/api/backup/auto" && req.method === "POST") {
    if (!puoConfigurare(req)) return json(res, { ok: false, errore: "Solo l'amministratore della plancia" }, 403);
    const b = await corpo(req);
    if (b.azione === "ignora") { backupTrovato = null; scriviBackupAuto(); inviaSSE("config", configPubblica()); return json(res, { ok: true, config: configPubblica() }); }
    let bk;
    if (!b.file && backupTrovato && backupTrovato.cloud) { try { const d = await leggiCloud(false); bk = d.ok ? d : null; } catch (e) { bk = null; } }
    else bk = leggiBackupAuto(b.file || "ultimo.json");
    if (!bk) return json(res, { ok: false, errore: "Backup non trovato o rovinato" }, 404);
    // dopo una reinstallazione riprendo anche la licenza (stessa casa, stesso codice)
    const conLicenza = !completa() && bk.config.licenza && bk.config.licenza.stato === "attiva";
    backupTrovato = null;
    applicaBackup(bk.config, conLicenza);
    if (conLicenza) verificaLicenza().then(() => inviaSSE("config", configPubblica())).catch(() => {});
    annota({ tipo: "fatto", icona: "freccia", titolo: "Plancia ripristinata dal backup del " + new Date(bk.data).toLocaleDateString("it-IT") });
    return json(res, { ok: true, config: configPubblica() });
  }
  if (p === "/api/licenza/attiva" && req.method === "POST") { const b = await corpo(req); const r = await attivaLicenza(b.codice); if (r.ok) { setTimeout(() => preparaTimerVoce().catch(() => {}), 2000); setTimeout(() => preparaAssistenteVoce().catch(() => {}), 5000); } inviaSSE("config", configPubblica()); return json(res, r, r.ok ? 200 : 400); }
  if (p === "/api/licenza/disattiva" && req.method === "POST") { const r = await disattivaLicenza(); inviaSSE("config", configPubblica()); return json(res, r); }
  if (p === "/api/licenza/verifica" && req.method === "POST") { await verificaLicenza(); inviaSSE("config", configPubblica()); return json(res, { ok: true, config: configPubblica(), tunnel: tunnelStato }); }
  if (p === "/api/aggiornamenti" && req.method === "POST") { await controllaAggiornamenti(); return json(res, { ok: true, aggiornamento }); }
  if (p === "/api/diario" && req.method === "DELETE") { diario.length = 0; return json(res, { ok: true }); }
  return json(res, { ok: false, errore: "Non trovato" }, 404);
}

const server = http.createServer(async (req, res) => {
  // HA Ingress: accetta solo il proxy del Supervisor (o localhost in prova)
  const ip = req.socket.remoteAddress || "";
  if (!process.env.NEXALIA_PROVA && !/^(::ffff:)?(172\.30\.32\.2|127\.0\.0\.1)$|^::1$/.test(ip)) { res.writeHead(403); return res.end("Accesso consentito solo da Home Assistant"); }
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  try {
    if (p.startsWith("/api/")) return await api(req, res, p);
    if (p === "/") p = "/index.html";
    const f = path.normalize(path.join(WWW, p));
    if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end("Non trovato"); }
    if (p === "/index.html") {
      // la versione nei link obbliga il browser a scaricare i file nuovi dopo ogni aggiornamento
      const html = fs.readFileSync(f, "utf8").replace(/((?:href|src)="[a-z0-9_-]+\.(?:css|js))"/g, `$1?v=${VERSIONE}"`);
      res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
      return res.end(html);
    }
    res.writeHead(200, { "content-type": TIPI[path.extname(f)] || "application/octet-stream", "cache-control": "no-cache" });
    fs.createReadStream(f).pipe(res);
  } catch (e) {
    log("Errore", p, e.message);
    if (!res.headersSent) json(res, { ok: false, errore: e.message }, 500); else res.end();
  }
});

server.listen(PORTA, () => {
  log("Nexalia " + VERSIONE + " in ascolto sulla porta " + PORTA);
  collegaHA();
  if (completa()) { avviaTunnel(); verificaLicenza(); }
});
process.on("SIGTERM", () => { fermaTunnel(); process.exit(0); });
