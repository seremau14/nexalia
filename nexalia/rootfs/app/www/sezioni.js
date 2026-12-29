// Nexalia – sezioni della plancia ordinate per categorie (Plancia, Energia, Clima e acqua, Casa,
// Sicurezza, Avvisi, Alexa, Macchine e rete), ognuna con la sua pagina nell'editor.
// Si carica dopo app.js ed editor.js.

Object.assign(IC, {
  auto: "M5 16h14M6 16l1.5-5h9L18 16M7 16v3M17 16v3M8 13.5h.01M16 13.5h.01",
  ups: "M7 3h10v18H7zM10 7h4M12 11l-2 4h4l-2 4",
  piscina: "M3 18c2 0 2-1.5 4.5-1.5S10 18 12 18s2-1.5 4.5-1.5S19 18 21 18M8 15V5a2 2 0 0 1 4 0M16 15V5a2 2 0 0 0-4 0M8 9h8",
  pianta: "M12 21v-9M12 12c0-4 3-7 7-7 0 4-3 7-7 7zM12 14c0-3-2.5-5.5-6-5.5 0 3 2.5 5.5 6 5.5zM8 21h8",
  rubinetto: "M4 10h9a3 3 0 0 1 3 3v1M4 7v6M16 17c0 1.5 1 3 1 3s1-1.5 1-3a1 1 0 0 0-2 0z",
  radio: "M4 9h16v11H4zM8 9l9-5M8 15m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M14 13h3M14 17h3",
  sport: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7l4 3-1.5 4.5h-5L8 10zM12 3v4M21 10.5l-5-.5M3 10.5l5-.5M7.5 19.5 9.5 14.5M16.5 19.5l-2-5",
  stampante: "M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z",
  zampa: "M12 21c-3 0-5-2-5-4 0-2.5 2.5-4 5-4s5 1.5 5 4c0 2-2 4-5 4zM6 11a1.5 2 0 1 0 0-.1M18 11a1.5 2 0 1 0 0-.1M9.5 7a1.5 2 0 1 0 0-.1M14.5 7a1.5 2 0 1 0 0-.1",
  cuore: "M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z",
  movimento: "M13 4a1.5 1.5 0 1 0 0 .1M10 21l2-6 3 3v3M8 12l3-4 3 2 3 1M9 8l-2 4",
  cancello: "M3 21V5M21 21V5M3 9h18M3 15h18M7 5v16M11 5v16M15 5v16M19 5v16",
  campanello: "M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 21h4",
  campana: "M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 21h4M12 3V2",
  computer: "M4 5h16v10H4zM9 19h6M12 15v4",
  muro: "M5 3h14v18H5zM9 7h6M9 11h6M12 17h.01",
  orologio: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2",
  cartella: "M3 6h6l2 2h10v11H3z",
});
document.getElementById("icone").innerHTML = Object.entries(IC).map(([k, d]) => `<symbol id="i-${k}" viewBox="0 0 24 24"><path d="${d}"/></symbol>`).join("");

// ------------------------------------------------------------------ categorie dell'editor (come GdAHome)
for (const k of Object.keys(CAT_ED)) delete CAT_ED[k];
Object.assign(CAT_ED, { plancia: "Plancia", energia: "Energia", clima: "Clima e acqua", casa: "Casa", sicurezza: "Sicurezza", avvisi: "Avvisi", alexa: "Alexa", rete: "Macchine e rete", tutte: "Tutte" });
if (!CAT_ED[catEd]) catEd = "tutte";

// ------------------------------------------------------------------ riconoscimento delle entità
const testoE = (id) => (id + " " + (attr(id, "friendly_name") || "")).toLowerCase();
const reT = (r) => (id) => r.test(testoE(id));
const dc = (id) => attr(id, "device_class");
const unita = (id) => attr(id, "unit_of_measurement") || "";
const nonNasc = (id) => !(S.cfg.nascoste || []).includes(id);
// dispositivi multimediali e telecamere (Echo, Google, Sonos, telecamere): le loro entità restano fuori dalle altre sezioni
let devMedia = null, devMediaN = -1;
function eDiMedia(id) {
  if (!devMedia || devMediaN !== S.entita.length) {
    devMedia = new Set(); devMediaN = S.entita.length;
    for (const e of S.entita) if (e.dispositivo && ["media_player", "camera", "assist_satellite"].includes(dom(e.id))) devMedia.add(e.dispositivo);
  }
  const e = S.entita.find((x) => x.id === id);
  return !!(e && e.dispositivo && devMedia.has(e.dispositivo));
}
const SEZ_MEDIA_OK = ["musica", "alexa", "citofono", "temperatura", "non_connessi"];
function okAuto(sez, x) {
  try { return SEZ_GEN[sez].auto(x) && nonNasc(x) && (SEZ_MEDIA_OK.includes(sez) || (!eDiMedia(x) && !/\becho\b|alexa|google.?home|nest.?(hub|mini|audio)|sonos|homepod/.test(testoE(x)))); } catch (e) { return false; }
}
// filtri in più per le caselle
Object.assign(FILTRI_ENT, {
  camera: (id) => ["camera", "image"].includes(dom(id)) && !camAlexa(id),
  tracker: (id) => ["device_tracker", "person", "sensor"].includes(dom(id)),
  persona: (id) => dom(id) === "person",
  todo: (id) => dom(id) === "todo",
  irriga: (id) => ["switch", "valve", "input_boolean", "script"].includes(dom(id)),
  echo: (id) => dom(id) === "media_player",
  qualsiasi: () => true,
});

// ------------------------------------------------------------------ le sezioni, con le caselle di ogni pagina
// tipo di una casella: nome di un filtro (entità) oppure t testo, n numero, a stanza, c sì/no, h ora, col colore, s:k=Etichetta|k2=Etichetta2 scelta
const E = (k, n, f = "qualsiasi", nota = "") => [k, n, f, nota];
const SEZ_GEN = {
  // ---- Energia
  accumulo: { cat: "energia", nome: "Batteria di accumulo", ic: "batteria", auto: (id) => ["sensor", "binary_sensor"].includes(dom(id)) && /accumul|storage|luna2000|powerwall|battery_soc|batteria_(casa|accumulo)|home_battery|\bbms\b/.test(testoE(id)),
    nota: "Facoltativa. Una batteria che parla attraverso l'inverter (per esempio Huawei LUNA2000) non ha un BMS da scegliere: stato di carica e potenza si mettono in Energia.",
    elementi: { nome: "pacco", campi: [E("soc", "Stato di carica (%)", "numerico"), E("potenza", "Potenza (W)", "numerico"), E("tensione", "Tensione (V)", "numerico"), E("corrente", "Corrente (A)", "numerico"), E("temperatura", "Temperatura", "numerico"), E("cella_min", "Cella più bassa (V)", "numerico"), E("cella_max", "Cella più alta (V)", "numerico"), E("cicli", "Cicli", "numerico"), E("stato", "Stato del BMS", "sensore")] } },
  veicoli: { cat: "energia", nome: "Veicoli", ic: "auto", auto: (id) => ["sensor", "binary_sensor", "device_tracker", "lock", "climate", "switch", "number", "button"].includes(dom(id)) && /\b(car|ev|tesla|kia|hyundai|renault|zoe|bmw|volkswagen|vw|leaf|leapmotor|byd|polestar|volvo|audi|mercedes|peugeot|fiat|toyota|skoda|cupra|seat|mg4|ioniq|niro|enyaq)\b|vettura|veicolo|autonomia|odometer|chilometr|contachilometri|wallbox|colonnina|evcc|easee|zappi/.test(testoE(id)),
    elementi: { nome: "veicolo", campi: [["tipo", "Tipo", "s:auto=Auto|moto=Moto"], ["motore", "Motore", "s:elettrica=Elettrica|termica=Termica (benzina, diesel, GPL)|ibrida=Ibrida plug-in"], ["capacita", "Capacità della batteria (kWh)", "n", "Serve a stimare quanto manca alla fine della carica. Vuota = 70"], ["immagine", "Immagine", "t", "Percorso /local o entità image, es. /local/auto.png"], ["immagine_carica", "Immagine durante la ricarica", "t"],
      E("batteria", "Batteria (%)", "numerico"), E("autonomia", "Autonomia (km)", "numerico"), E("odometro", "Contachilometri (km)", "numerico"), E("stato_ricarica", "Stato della ricarica", "sensore"), E("cavo", "Cavo collegato", "binario"), E("potenza_carica", "Potenza di ricarica (kW)", "numerico"), E("fine_carica", "Tempo alla fine della ricarica (min)", "numerico"), E("target", "Limite di carica (%)"), E("comando_ricarica", "Comando della ricarica", "comando"),
      E("carburante", "Livello carburante (%)", "numerico"), E("autonomia_carb", "Autonomia a carburante (km)", "numerico"), E("motore_acceso", "Motore acceso", "sensore"), E("portiere", "Portiere", "qualsiasi"), E("finestrini", "Finestrini", "sensore"), E("bagagliaio", "Bagagliaio", "sensore"), E("cofano", "Cofano", "sensore"), E("posizione", "Posizione", "tracker"), E("allarme", "Allarme dell'auto"),
      E("batteria12", "Batteria di servizio 12 V", "numerico"), E("gomma_as", "Pressione gomma anteriore sinistra", "numerico"), E("gomma_ad", "Pressione gomma anteriore destra", "numerico"), E("gomma_ps", "Pressione gomma posteriore sinistra", "numerico"), E("gomma_pd", "Pressione gomma posteriore destra", "numerico"),
      E("temp_batteria", "Temperatura della batteria", "numerico"), E("temp_abitacolo", "Temperatura nell'abitacolo", "numerico"), E("clima", "Clima dell'auto", "comando"), E("consumo_medio", "Consumo medio (kWh/100 km)", "numerico"), E("ultimo_viaggio", "Ultimo viaggio (km)", "numerico"),
      E("evcc_modo", "Modalità di ricarica EVCC"), E("sessione", "Energia della sessione (kWh)", "numerico"), E("quota_sole", "Quota solare della sessione (%)", "numerico"), E("wallbox_potenza", "Potenza wallbox (W)", "numerico"), E("wallbox_oggi", "Energia wallbox oggi (kWh)", "numerico"), E("aggiornato", "Ultimo aggiornamento dell'auto", "sensore")] } },
  ups: { cat: "energia", nome: "UPS", ic: "ups", auto: (id) => ["sensor", "binary_sensor"].includes(dom(id)) && /\bups\b|nut_|_ups_|apc_|eaton|riello|cyberpower/.test(testoE(id)) && !/pop.?ups|follow.?ups/.test(testoE(id)),
    elementi: { nome: "UPS", campi: [E("stato", "Stato dell'UPS", "sensore", "Le sigle di NUT (OL in linea, OB a batteria, LB batteria scarica) le legge da solo"), E("rete", "Presenza rete", "binario", "Un sensore acceso/spento, se ce l'hai separato dallo stato"), ["rete_invertita", "Il sensore dice il contrario (acceso = corrente NON c'è)", "c"], E("carica", "Carica della batteria (%)", "numerico"), E("carico", "Carico (%)", "numerico"), E("autonomia", "Autonomia residua", "numerico", "Quando la rete cade è il numero grande della tessera"), E("tensione", "Tensione di rete (V)", "numerico"), E("potenza", "Potenza assorbita (W)", "numerico"), E("temperatura", "Temperatura", "numerico")] } },
  // ---- Clima e acqua
  clima: { cat: "clima", nome: "Clima", ic: "clima", auto: (id) => (climaCasa(id) || ["fan", "humidifier", "water_heater"].includes(dom(id))) && visibile(id),
    elementi: { nome: "unità clima", campi: [["tipo", "Tipo", "s:freddo=Freddo|caldo=Caldo|pdc=Pompa di calore|deumidificatore=Deumidificatore|vmc=VMC"], E("entita", "Entità", "comando"), ["stanza", "Stanza", "a"], E("valvola", "Posizione della valvola termostatica (0-100)", "numerico"), ["tasto_modo", "Tasto rapido: modalità", "s:=Non toccare|cool=Raffrescamento|heat=Riscaldamento|heat_cool=Automatico caldo/freddo|auto=Automatico|dry=Deumidificazione|fan_only=Solo ventola"], ["tasto_temp", "Tasto rapido: temperatura", "n"], ["tasto_ventola", "Tasto rapido: ventola", "s:=Non toccare|auto=Automatica|low=Bassa|medium=Media|high=Alta"]] },
    opzioni: [["caldaie", "Caldaie (separate da virgola)", "t", "Interruttori o sensori che dicono quando la caldaia lavora, es. switch.caldaia"], ["pillola_caldaia", "Mostra «Caldaia accesa» nella Home", "c"], ["ambiente_grande", "Nelle card mostra grande la temperatura dell'ambiente (target sotto)", "c"]] },
  temperatura: { cat: "clima", nome: "Temperatura", ic: "termometro", auto: (id) => dom(id) === "sensor" && ["temperature", "humidity"].includes(dc(id)) && !accessorio(id) && !tempApparecchio(id) && !/cpu|processor|chip|soc_|scheda|board|inverter|batter/.test(testoE(id)), perStanza: true,
    elementi: { nome: "stanza", campi: [["stanza", "Stanza", "a"], ["nome_t", "Nome temperatura (facoltativo)", "t"], E("temperatura", "Entità temperatura", "numerico"), ["nome_u", "Nome umidità (facoltativo)", "t"], E("umidita", "Entità umidità", "numerico")] }, associa: true },
  meteo: { cat: "clima", nome: "Meteo", ic: "meteo", auto: (id) => dom(id) === "weather" || id === "sun.sun",
    campi: [E("meteo", "Entità meteo (weather)", "weather", "È la stessa della testata della Home"), E("temperatura", "Temperatura esterna", "numerico"), E("umidita", "Umidità", "numerico"), E("percepita", "Temperatura percepita", "numerico"), E("pressione", "Pressione", "numerico"), E("vento", "Velocità del vento", "numerico"), E("raffica", "Raffica", "numerico"), E("direzione", "Direzione del vento", "numerico"), E("pioggia", "Pioggia di oggi", "numerico"), E("intensita", "Intensità della pioggia", "numerico"), E("uv", "Indice UV", "numerico"), E("radiazione", "Radiazione solare", "numerico"), E("luminosita", "Luminosità", "numerico")],
    opzioni: [["radar", "Radar pioggia", "s:=Nessuno (il blocco non compare)|rainviewer=Servizio di mappe RainViewer, senza chiavi|camera=Camera di Home Assistant"], ["radar_camera", "Camera o immagine del radar", "camera"]], blocchi: ["adesso", "stazione", "ore", "giorni", "radar"], stazione: true },
  termica: { cat: "clima", nome: "Gestione termica", ic: "clima", auto: (id) => dom(id) === "water_heater" || /caldaia|boiler|pompa.?di.?calore|heat.?pump|mandata|ritorno|puffer|solare.?termico|scaldabagno|termostufa|stufa|camino|pellet/.test(testoE(id)),
    elementi: { nome: "impianto", campi: [["tipo", "Tipo", "s:solare=Solare termico|scaldabagno=Scaldabagno|caldaia=Caldaia|pellet=Stufa a pellet"], E("comando", "Comando (acceso/spento o termostato)", "comando"), E("potenza", "Potenza (W)", "numerico"), E("boiler", "Temperatura del boiler / accumulo", "numerico"), E("accumulo_basso", "Accumulo in basso", "numerico"), E("accumulo_alto", "Accumulo in alto", "numerico"), E("pannello", "Temperatura del pannello solare", "numerico"), E("delta", "ΔT solare", "numerico"), E("pompa", "Pompa solare / circolatore", "qualsiasi"), E("mandata", "Mandata", "numerico"), E("ritorno", "Ritorno", "numerico"), E("pressione", "Pressione", "numerico"), E("ricircolo", "Ricircolo", "qualsiasi"), E("boost", "Boost", "comando"), E("fiamma", "Fiamma / combustione", "sensore"), E("serbatoio", "Serbatoio pellet (%)", "numerico"), E("ventilatore", "Ventilatore", "qualsiasi"), E("allarme", "Allarme / errore", "sensore")] } },
  piscina: { cat: "clima", nome: "Piscina", ic: "piscina", auto: (id) => /pool|piscin|\bph\b|_ph_|cloro|chlorine|\borp\b|redox|skimmer/.test(testoE(id)),
    elementi: { nome: "piscina", campi: [E("temperatura", "Temperatura dell'acqua", "numerico"), E("ph", "pH", "numerico"), ["ph_min", "pH minimo", "n"], ["ph_max", "pH massimo", "n"], E("cloro", "Cloro / ORP", "numerico"), ["cloro_min", "Cloro minimo", "n"], ["cloro_max", "Cloro massimo", "n"], E("pompa", "Pompa", "comando"), E("riscaldamento", "Riscaldamento", "comando"), E("luce", "Luce", "comando"), ["filtra", "Filtrazione giornaliera attiva", "c", "La fa Nexalia, anche a plancia chiusa"], ["ore_auto", "Ore automatiche (temperatura ÷ 2)", "c"], ["ore", "Ore di filtrazione", "n"], ["ora_inizio", "Ora di inizio", "h"]] } },
  irrigazione: { cat: "clima", nome: "Irrigazione", ic: "goccia", auto: (id) => dom(id) === "valve" || /irrig|sprinkler|gocciol|rain.?bird|opensprinkler|zona_irr|b.?hyve|gardena|rachio/.test(testoE(id)),
    elementi: { nome: "zona", campi: [E("entita", "Interruttore o valvola della zona", "irriga"), ["stanza", "Zona / stanza", "a"], ["minuti", "Minuti", "n"]] },
    opzioni: [["attivo", "Programma attivo ogni giorno (lo fa Nexalia, anche a plancia chiusa)", "c"], ["orari", "Orari (separati da virgola, es. 06:30, 20:00)", "t"], ["prob_pioggia", "Probabilità di pioggia di oggi (%)", "numerico"], ["prob_max", "Salta se la pioggia è probabile almeno al (%)", "n"], ["umidita_suolo", "Sensore umidità del terreno", "numerico"], ["umid_min", "Umidità ideale minima (%)", "n"], ["umid_max", "Umidità ideale massima (%)", "n"], ["salta_sopra", "Salta il programma se l'umidità è ≥ (%)", "n"], ["avvia_sotto", "Avvia da solo se l'umidità è < (%)", "n"], ["meteo", "Meteo", "weather"]] },
  piante: { cat: "clima", nome: "Piante", ic: "pianta", auto: (id) => dom(id) === "plant" || (dom(id) === "sensor" && ["moisture", "conductivity"].includes(dc(id))) || /plant|piant|flower|miflora|fiore/.test(testoE(id)),
    elementi: { nome: "pianta", campi: [E("pianta", "Entità pianta (plant)", "qualsiasi"), ["stanza", "Stanza", "a"], E("umidita", "Umidità del terreno (%)", "numerico"), ["umid_min", "Umidità minima (%)", "n"], E("fertilita", "Fertilità / conducibilità", "numerico"), E("luce", "Luce (lx)", "numerico"), E("temperatura", "Temperatura", "numerico"), E("batteria", "Batteria del sensore", "numerico")] } },
  acqua_gas: { cat: "clima", nome: "Acqua e gas", ic: "rubinetto", auto: (id) => (dom(id) === "sensor" && (["water", "gas"].includes(dc(id)) || /m³|m3|^l$/i.test(unita(id)))) || (/perdit|leak|valvola.?(acqua|gas)|contatore.?(acqua|gas)|\bgas\b/.test(testoE(id)) && dom(id) !== "camera"),
    elementi: { nome: "contatore", campi: [["tipo", "Tipo", "s:acqua=Acqua|gas=Gas"], E("totale", "Contatore totale", "numerico"), E("oggi", "Consumo di oggi", "numerico"), E("mese", "Consumo del mese", "numerico"), E("portata", "Portata adesso", "numerico"), ["prezzo", "Prezzo per unità (€)", "n"], E("perdita", "Sensore di perdita", "binario"), E("valvola", "Valvola generale", "comando")] } },
  // ---- Casa
  luci: { cat: "casa", nome: "Luci", ic: "luci", auto: (id) => eLuce(id) && visibile(id), perStanza: true, gruppoLuci: true,
    elementi: { nome: "luce aggiunta a mano", campi: [E("entita", "Luce o interruttore", "comando"), ["stanza", "Stanza", "a"]] } },
  finestre: { cat: "casa", nome: "Finestre", ic: "finestra", auto: (id) => (dom(id) === "cover" && visibile(id)) || (eApertura(id) && ["window", "opening"].includes(dc(id))), perStanza: true,
    opzioni: [["chiusa_sotto", "Chiusa sotto il (%), di serie", "n", "Una tapparella ferma a questa percentuale o sotto conta come chiusa"], ["arieggia_sopra", "Suggerisci di arieggiare sopra il (%) di umidità", "n", "L'umidità è quella della stanza, impostata in Temperatura"]],
    elementi: { nome: "finestra", campi: [["stanza", "Stanza", "a"], E("tapparella", "Tapparella (cover o interruttore su)", "comando"), E("tapparella_giu", "Interruttore giù (se separato)", "comando"), E("tenda", "Tenda", "comando"), E("tenda_sole", "Tenda da sole", "comando"), E("sensore", "Sensore della finestra", "binario"), ["preferita", "Posizione preferita (%)", "n"], ["chiusa_sotto", "Chiusa sotto il (%) per questa finestra", "n"], ["invertita", "Percentuali invertite (100% = chiusa)", "c"]] } },
  elettrodomestici: { cat: "casa", nome: "Elettrodomestici", ic: "lavatrice", auto: (id) => !["camera", "update", "automation", "script", "scene"].includes(dom(id)) && /lavatric|washer|washing|lavastovigl|dishwasher|asciugatr|dryer|forno|oven|frigo|fridge|freezer|congelat|microonde|microwave|cappa|piano.?cottura|induz|bimby|thermomix|caffe|coffee|friggitric/.test(testoE(id)),
    elementi: { nome: "elettrodomestico", campi: [["tipo", "Che cos'è", "s:lavatrice=Lavatrice|lavastoviglie=Lavastoviglie|asciugatrice=Asciugatrice|forno=Forno|frigo=Frigorifero|congelatore=Congelatore|piano=Piano cottura|cappa=Cappa|caffe=Macchina del caffè|condizionatore=Condizionatore|generico=Altro"], ["stanza", "Stanza", "a"], E("potenza", "Consumo (W)", "numerico"), E("interruttore", "Interruttore o presa", "comando"), E("stato", "Stato / programma", "sensore"), E("fine", "Fine programma / tempo residuo", "sensore"), ["soglia", "Soglia «in funzione» (W)", "n"], ["non_wifi", "Non è wifi: lo leggo solo dalla presa", "c"]] } },
  musica: { cat: "casa", nome: "Musica", ic: "media", auto: (id) => dom(id) === "media_player" && !/tv|televis/.test(testoE(id)),
    elementi: { nome: "lettore", campi: [E("entita", "Lettore", "media"), ["stanza", "Stanza", "a"]] } },
  radio: { cat: "casa", nome: "Radio", ic: "radio", auto: () => false, radio: true, campi: [E("lettore", "Su quale lettore suonano", "echo")] },
  sport: { cat: "casa", nome: "Sport", ic: "sport", auto: (id) => dom(id) === "sensor" && (attr(id, "team_name") != null || attr(id, "opponent_name") != null || /teamtracker|serie_a|calcio|partita|match_|formula|motogp|\bf1\b/.test(testoE(id))),
    elementi: { nome: "squadra o campionato", campi: [["tipo", "Che cosa", "s:calcio=Squadra di calcio|hockey=Squadra di hockey|f1=Formula 1|motogp=MotoGP"], E("entita", "Sensore (es. TeamTracker)", "numerico")] } },
  robot: { cat: "casa", nome: "Robot", ic: "robot", auto: (id) => ["vacuum", "lawn_mower"].includes(dom(id)) || /robot|roomba|roborock|dreame|deebot|ecovacs|tagliaerba|mower/.test(testoE(id)) && ["vacuum", "lawn_mower", "sensor", "select"].includes(dom(id)),
    elementi: { nome: "robot", campi: [E("entita", "Robot", "qualsiasi"), E("batteria", "Batteria", "numerico"), E("mappa", "Mappa (camera o immagine)", "camera"), E("stato", "Stato / errore", "sensore"), E("programmi", "Programmi o stanze (select)", "qualsiasi")] } },
  stampanti: { cat: "casa", nome: "Stampanti", ic: "stampante", auto: (id) => ["sensor", "binary_sensor"].includes(dom(id)) && /printer|stampant|toner|\bink\b|inchiostro|cartridge|cartuccia|drum|brother|epson|canon|laserjet|deskjet|officejet|ecotank/.test(testoE(id)),
    elementi: { nome: "stampante", campi: [E("stato", "Stato", "sensore"), E("nero", "Nero (%)", "numerico"), E("ciano", "Ciano (%)", "numerico"), E("magenta", "Magenta (%)", "numerico"), E("giallo", "Giallo (%)", "numerico"), E("tamburo", "Tamburo (%)", "numerico"), E("pagine", "Pagine stampate", "numerico")] } },
  animali: { cat: "casa", nome: "Animali", ic: "zampa", auto: (id) => /\bcane\b|\bgatto\b|\bdog\b|\bcat\b|\bpet\b|lettiera|litter|mangiatoia|feeder|crocchet|tractive|petkit|catlink|fontanella|acquario|terrario/.test(testoE(id)),
    elementi: { nome: "animale", campi: [["tipo", "Che cosa", "s:animale=Animale|acquario=Acquario|terrario=Terrario"], E("cibo", "Livello del cibo", "numerico"), E("eroga", "Eroga il cibo (pulsante)", "comando"), E("lettiera", "Lettiera", "sensore"), E("acqua", "Acqua / filtro", "sensore"), E("collare", "Collare / posizione", "tracker"), E("temperatura", "Temperatura (acquario/terrario)", "numerico"), E("luce", "Luce", "comando")] } },
  batterie: { cat: "casa", nome: "Batterie", ic: "batteria", auto: (id) => dom(id) === "sensor" && dc(id) === "battery" && numE(id) != null, batterie: true,
    opzioni: [["soglia", "Da cambiare sotto il (%)", "n", "Vale per tutte: sotto questa percentuale la batteria entra nel conto di quelle da cambiare"]] },
  salute: { cat: "casa", nome: "Salute", ic: "cuore", auto: (id) => dom(id) === "sensor" && /passi|steps|heart|battito|frequenza.?cardiaca|sleep|sonno|weight|peso|spo2|ossigen|blood|pressione.?(min|max|arter)|calori|withings|fitbit|garmin/.test(testoE(id)), salute: true,
    opzioni: [["obiettivo", "Obiettivo passi al giorno", "n", "L'anello della pagina si chiude a questo numero"]],
    campi: [E("passi", "Passi", "numerico"), E("battito_riposo", "Battito a riposo", "numerico"), E("battito", "Battito", "numerico"), E("peso", "Peso", "numerico"), E("grasso", "Massa grassa", "numerico"), E("pressione_max", "Pressione massima", "numerico"), E("pressione_min", "Pressione minima", "numerico"), E("ossigeno", "Ossigeno", "numerico"), E("sonno", "Sonno", "numerico"), E("calorie", "Calorie", "numerico")] },
  prese: { cat: "casa", nome: "Prese", ic: "presa", auto: (id) => ePresa(id) && visibile(id), perStanza: true,
    elementi: { nome: "presa", campi: [E("entita", "Presa", "comando"), E("consumo", "Consumo (facoltativo)", "numerico"), ["stanza", "Stanza", "a"], ["sola_lettura", "Si vede ma non si comanda (frigo, modem, congelatore)", "c"]] } },
  // ---- Sicurezza
  varchi: { cat: "sicurezza", nome: "Varchi", ic: "porte", auto: (id) => eApertura(id), perStanza: true },
  presenza: { cat: "sicurezza", nome: "Presenza", ic: "movimento", auto: (id) => dom(id) === "binary_sensor" && ["motion", "occupancy", "presence"].includes(dc(id)) && !accessorio(id), perStanza: true },
  apri_porte: { cat: "sicurezza", nome: "Apri porte e cancelli", ic: "cancello", auto: (id) => !eElettro(id) && (dom(id) === "lock" || (dom(id) === "cover" && ["gate", "garage", "door"].includes(dc(id))) || (["button", "switch", "script"].includes(dom(id)) && /cancell[oi]|\bgate\b|portone|garage|apriport|apri.?porta|serratura|basculante|pedonale/.test(testoE(id)))),
    opzioni: [["conferma", "Chiedi conferma prima di aprire", "c", "Spenta, si apre al primo tocco"]],
    elementi: { nome: "apertura", campi: [E("entita", "Cosa si comanda (serratura, cancello, pulsante, script)", "comando"), E("stato", "Sensore aperto/chiuso (facoltativo)", "binario")] }, apertura: true },
  citofono: { cat: "sicurezza", nome: "Citofono e posta", ic: "campanello", auto: (id) => /citofon|doorbell|campanell|intercom|videocitofono|posta|mailbox|cassetta/.test(testoE(id)) && dom(id) !== "update",
    elementi: { nome: "citofono o cassetta", campi: [["tipo", "Che cosa", "s:citofono=Citofono|cassetta=Cassetta della posta"], E("campanello", "Campanello (quando suonano)", "sensore"), E("apri", "Tasto che apre", "comando"), E("telecamera", "Telecamera", "camera"), E("movimento", "Sensore di movimento (cassetta)", "binario"), E("sportello", "Contatto sullo sportello (cassetta)", "binario"), E("contatore", "Contatore lettere (counter)", "qualsiasi")] } },
  // ---- Avvisi
  allerte: { cat: "avvisi", nome: "Allerte", ic: "allerta", auto: (id) => ["sensor", "binary_sensor", "geo_location"].includes(dom(id)) && /allert|alert|warning|meteoalarm|protezione.?civile|\bdpc\b|avviso.?meteo|terremot|earthquake|ingv|bollettino|pollin|blitzortung|fulmin|scioper|treno|flightradar|pm2|pm10|aqi|qualit.?aria/.test(testoE(id)),
    gruppiCampi: [["Terremoti", [E("terremoti", "Sensore dei terremoti (INGV)", "qualsiasi"), E("magnitudo", "Magnitudo", "numerico"), E("distanza_t", "Distanza in km", "numerico")]], ["Protezione civile", [E("protezione", "Avviso della protezione civile / Meteoalarm", "qualsiasi")]], ["Fulmini", [E("fulmini", "Conteggio dei fulmini", "numerico"), E("distanza_f", "Distanza dell'ultimo fulmine (km)", "numerico")]], ["Pollini", [E("pollini", "Pollini di oggi", "qualsiasi"), E("graminacee", "Graminacee", "qualsiasi"), E("erbacce", "Erbacce", "qualsiasi"), E("alberi", "Alberi", "qualsiasi")]], ["Comfort termico", [E("percezione", "Percezione", "qualsiasi"), E("humidex", "Humidex", "numerico"), E("calore", "Indice di calore", "numerico"), E("gelo", "Rischio gelo", "qualsiasi")]], ["Voli sopra casa", [E("voli", "Voli in zona (Flightradar24)", "numerico")]], ["Scioperi", [E("scioperi", "Sensore degli scioperi", "qualsiasi")]], ["Treni", [E("treno", "Treno seguito (ritardo)", "qualsiasi"), E("stazione", "Stazione preferita", "qualsiasi")]], ["Qualità dell'aria", [E("aria", "La misura in copertina (vuota = la peggiore)", "numerico"), E("aria_esclusa", "Non contare questo sensore", "numerico")]]] },
  agenda: { cat: "avvisi", nome: "Agenda", ic: "calendario", auto: (id) => dom(id) === "calendar" || dom(id) === "todo", agenda: true,
    elementi: { nome: "calendario o lista", campi: [["tipo", "Che cosa", "s:calendario=Calendario|lista=Lista (cose da fare)"], E("entita", "Entità (calendar.* o todo.*)", "qualsiasi"), ["colore", "Colore", "col"]] }, rileva: true },
  // ---- Alexa
  notifiche: { cat: "alexa", nome: "Notifiche", ic: "campana", auto: () => false, nonInBarra: true, notifiche: true },
  avvisi_alexa: { cat: "alexa", nome: "Avvisi personalizzati", ic: "allerta", auto: () => false, nonInBarra: true, avvisiAlexa: true },
  alexa: { cat: "alexa", nome: "Musica", nomeBarra: "Musica su Alexa", ic: "media", auto: (id) => dom(id) === "media_player" && /echo|alexa/.test(testoE(id)) },
  // ---- Macchine e rete
  minipc: { cat: "rete", nome: "MiniPC", nomeBarra: "MiniPC e rete", ic: "computer", auto: (id) => ["sensor", "binary_sensor"].includes(dom(id)) && /\bcpu\b|processor|memoria|memory|\bram\b|disk|disco|load_|uptime|system_monitor|glances|nas\b|synology|proxmox|router|\bwan\b|ping|speedtest|velocit.?(download|upload)|internet/.test(testoE(id)),
    campi: [E("cpu", "CPU (%)", "numerico"), E("ram", "RAM (%)", "numerico"), E("disco", "Disco (%)", "numerico"), E("uptime", "Uptime MiniPC", "sensore"), E("temp_cpu", "Temperatura CPU (°C)", "numerico"), E("uptime_ha", "Uptime Home Assistant", "sensore"), E("potenza", "Potenza del server (W)", "numerico"), E("internet", "Stato Internet", "binario"), E("ping", "Ping Internet", "binario"), E("google", "Raggiungibilità Google", "binario"), E("down", "Speedtest download (Mbit/s)", "numerico"), E("up", "Speedtest upload (Mbit/s)", "numerico"), E("ping_ms", "Speedtest ping (ms)", "numerico")],
    elementi: { nome: "nodo o macchina", campi: [E("stato", "Stato", "sensore"), E("cpu", "CPU (%)", "numerico"), E("ram", "Memoria (%)", "numerico"), E("disco", "Disco (%)", "numerico"), E("temperatura", "Temperatura", "numerico")] } },
  non_connessi: { cat: "rete", nome: "Dispositivi non connessi", ic: "scollegato", auto: (id) => DOMINI_UTILI.includes(dom(id)) && st(id).state === "unavailable" && !accessorio(id), nonConnessi: true },
};
for (const [id, d] of Object.entries(SEZ_GEN)) if (!d.nonInBarra && !SCHEDE.find((x) => x.id === id)) SCHEDE.splice(SCHEDE.length - 1, 0, { id, nome: d.nomeBarra || d.nome, ic: d.ic, gen: true });
SCHEDE.find((x) => x.id === "raccolta").nome = "Rifiuti";
const tipoScelte = (t) => t.slice(2).split("|").map((x) => x.split("="));

// ------------------------------------------------------------------ dati di una sezione
const cfgGen = (id) => ((S.cfg.sez_gen || {})[id]) || {};
const miaSez = (id) => (S.cfg.mie_sezioni || []).find((x) => x.id === id);
const opz = (id, k) => (cfgGen(id).extra || {})[k];
const elementiDi = (id) => cfgGen(id).elementi || [];
const ENT_TIPI = (t) => t && !/^(t|n|a|c|h|col|s:.*)$/.test(t);
function entitaGen(id) {
  const m = miaSez(id); if (m) return (m.entita || []).filter((x) => st(x));
  const d = SEZ_GEN[id], c = cfgGen(id);
  const esc_ = c.escluse || [];
  const auto = tutteId().filter((x) => okAuto(id, x));
  const campi = Object.values(c.campi || {}).filter((x) => x && st(x));
  return [...new Set([...campi, ...auto, ...(c.aggiunte || []).filter((x) => st(x))])].filter((x) => !esc_.includes(x) || campi.includes(x));
}
const nomeAreaDi = (id) => { const a = areaEntita(id); return (a && (S.aree.find((x) => x.id === a) || {}).nome) || "Senza stanza"; };
const nomeArea = (a) => (S.aree.find((x) => x.id === a) || {}).nome || "";
// le entità usate negli elementi non si ripetono fra le "trovate da sola"
function entitaNegliElementi(id) { const out = new Set(); for (const el of elementiDi(id)) for (const [k, , t] of (SEZ_GEN[id].elementi || {}).campi || []) if (ENT_TIPI(t) && el[k]) out.add(el[k]); return out; }
const COMANDABILI = ["switch", "light", "climate", "cover", "fan", "lock", "media_player", "valve", "vacuum", "lawn_mower", "input_boolean", "humidifier", "water_heater", "siren", "button", "script", "scene", "input_button"];

// ------------------------------------------------------------------ vista di una sezione nella plancia
const fmtValore = (e) => st(e) ? testoStato(e) : "—";
function cellaKpi(n, e) { return `<div><small>${esc(n)}</small><b>${esc(fmtValore(e))}</b></div>`; }
// una scheda per ogni elemento (UPS, piscina, veicolo, zona…): comandi come tessere, misure come numeri
function schedaElemento(id, el, i) {
  const spec = (SEZ_GEN[id].elementi || {}).campi || [];
  const comandi = [], misure = [];
  for (const [k, n, t] of spec) { if (!ENT_TIPI(t) || !el[k] || !st(el[k])) continue; (COMANDABILI.includes(dom(el[k])) ? comandi : misure).push([n, el[k]]); }
  const scelta = spec.find((x) => x[0] === "tipo" && /^s:/.test(x[2]));
  const tipo = scelta && el.tipo ? (tipoScelte(scelta[2]).find((x) => x[0] === el.tipo) || [])[1] : "";
  let extra = "";
  if (id === "ups") extra = statoUps(el);
  if (id === "elettrodomestici") { const w = numE(el.potenza), s = Number(el.soglia) || 5; if (w != null) extra = `<span class="badge ${w > s ? "verde" : ""}">${w > s ? "In funzione · " + fmtW(w) : "Fermo"}</span>`; }
  if (id === "piscina") extra = statoPiscina(el);
  if (id === "veicoli" && el.immagine) { const img = /^image\./.test(el.immagine) ? attr(el.immagine, "entity_picture") : el.immagine; const carica = el.cavo && st(el.cavo) && st(el.cavo).state === "on" && el.immagine_carica; if (img) extra = `<img class="veicolo-img" src="${esc(carica ? el.immagine_carica : img)}" alt="">`; }
  if (id === "apri_porte") extra = el.entita && st(el.entita) ? `<button class="btn p pic" data-nx-apri="${i}">${ico("chiave", "s")}Apri</button>` : "";
  return `<div class="elem"><div class="elem-tit">${ico(SEZ_GEN[id].ic)}<div><b>${esc(el.nome || SEZ_GEN[id].elementi.nome)}</b><small>${esc([tipo, el.stanza ? nomeArea(el.stanza) : ""].filter(Boolean).join(" · "))}</small></div>${extra && !/^<img/.test(extra) ? extra : ""}</div>${/^<img/.test(extra) ? extra : ""}
    ${misure.length ? `<div class="kpi" style="--kcols:${Math.min(misure.length, 4)};margin:10px 0 0">${misure.map(([n, e]) => cellaKpi(n, e)).join("")}</div>` : ""}
    ${comandi.length ? `<div class="tessere" style="margin-top:10px">${comandi.map(([, e]) => tessera(e)).join("")}</div>` : ""}</div>`;
}
function statoUps(el) {
  const s = el.stato && st(el.stato) ? String(st(el.stato).state).toUpperCase() : "";
  let rete = null;
  if (el.rete && st(el.rete)) rete = (st(el.rete).state === "on") !== !!el.rete_invertita;
  else if (s) rete = !/\bOB\b/.test(s);
  const bassa = /\bLB\b/.test(s);
  if (rete === null) return "";
  return `<span class="badge ${bassa ? "rosso" : rete ? "verde" : "ambra"}">${bassa ? "Batteria scarica" : rete ? "In linea" : "A batteria" + (el.autonomia && st(el.autonomia) ? " · " + testoStato(el.autonomia) : "")}</span>`;
}
function statoPiscina(el) {
  const ph = numE(el.ph), cl = numE(el.cloro), out = [];
  if (ph != null) { const ok = ph >= (Number(el.ph_min) || 7) && ph <= (Number(el.ph_max) || 7.6); out.push(`<span class="badge ${ok ? "verde" : "ambra"}">pH ${fmt1(ph)}</span>`); }
  if (cl != null && (el.cloro_min || el.cloro_max)) { const ok = (!el.cloro_min || cl >= Number(el.cloro_min)) && (!el.cloro_max || cl <= Number(el.cloro_max)); out.push(`<span class="badge ${ok ? "verde" : "ambra"}">Cloro ${fmt1(cl)}</span>`); }
  if (el.filtra && el.ora_inizio) { const t = numE(el.temperatura), ore = el.ore_auto && t != null ? Math.max(2, Math.min(24, Math.round(t / 2))) : Number(el.ore) || 8; out.push(`<span class="badge blu">Filtra ${ore} h dalle ${esc(el.ora_inizio)}</span>`); }
  return out.join(" ");
}
function vGen(id) {
  const m = miaSez(id), d = SEZ_GEN[id] || { nome: m.nome, ic: m.icona || "stella" }, c = cfgGen(id);
  const usate = SEZ_GEN[id] ? entitaNegliElementi(id) : new Set();
  // elettrodomestici: le altre entità dei dispositivi già messi in una scheda non si ripetono sotto
  if (id === "elettrodomestici" && usate.size) { const dd = new Set(S.entita.filter((e) => usate.has(e.id) && e.dispositivo).map((e) => e.dispositivo)); for (const e of S.entita) if (dd.has(e.dispositivo)) usate.add(e.id); }
  const ents = entitaGen(id).filter((e) => !usate.has(e));
  const els = SEZ_GEN[id] ? elementiDi(id) : [];
  const campi = (d.campi || []).map(([k, n]) => [n, (c.campi || {})[k]]).filter(([, e]) => e && st(e));
  let h = `<section class="card"><div class="tit"><h2>${ico(d.ic)} ${esc(d.nomeBarra || d.nome)}</h2></div>`;
  if (id === "meteo") return h + vistaMeteo(c) + `</section>`;
  if (d.salute) return h + vistaSalute(c) + `</section>`;
  if (d.gruppiCampi) return h + vistaAllerte(c, ents) + `</section>`;
  if (campi.length) h += `<div class="kpi" style="--kcols:${Math.min(campi.length, 4)};margin:0 0 14px">${campi.map(([n, e]) => cellaKpi(n, e)).join("")}</div>`;
  if (id === "irrigazione") h += vistaIrrigazione();
  if (d.gruppoLuci && ents.length) h += `<div class="riga" style="margin-bottom:14px"><button class="btn a pic" data-gruppo="light" data-v="turn_on">Accendi tutte</button><button class="btn pic" data-gruppo="light" data-v="turn_off">Spegni tutte</button></div>`;
  if (id === "finestre" && completa() && tapparelleTutte().length) h += `<div class="riga" style="margin-bottom:14px"><button class="btn a pic" data-tutte-tap="open_cover">${ico("su", "s")} Apri tutte</button><button class="btn pic" data-tutte-tap="close_cover">${ico("giu", "s")} Chiudi tutte</button><button class="btn pic" data-tutte-tap="stop_cover">${ico("stop", "s")} Ferma</button></div>`;
  if (els.length && !["luci", "prese", "musica", "agenda"].includes(id)) h += `<div class="elementi">${els.map((el, i) => schedaElemento(id, el, i)).join("")}</div>`;
  if (d.radio) h += vistaRadio(id);
  else if (d.agenda) h += vistaAgenda(ents);
  else if (d.batterie) h += vistaBatterie(ents);
  else if (d.nonConnessi) h += vistaNonConnessi(ents);
  else {
    let lista = ents;
    if (["luci", "prese", "musica"].includes(id)) lista = [...new Set([...els.map((x) => x.entita).filter((e) => e && st(e)), ...ents])];
    if (!lista.length && !els.length) h += `<p class="mut">Non ho trovato niente per questa sezione. Puoi aggiungere le entità in Impostazioni › ${esc(d.nome)}.</p>`;
    else if (lista.length && d.perStanza) { const compatta = ["finestre", "luci"].includes(id) && completa(); if (compatta) h += `<div class="ps-griglia">`; const g = {}; const areaEl = (e) => { const x = els.find((y) => y.entita === e && y.stanza); return x ? nomeArea(x.stanza) : nomeAreaDi(e); }; for (const e of lista) (g[areaEl(e)] = g[areaEl(e)] || []).push(e); h += Object.entries(g).sort((a, b) => (a[0] === "Senza stanza") - (b[0] === "Senza stanza") || a[0].localeCompare(b[0])).map(([a, l]) => compatta ? l.map((e) => `<div class="ps-b"><div class="gruppo">${esc(a)}</div><div class="tessere">${tesseraSez(id)(e)}</div></div>`).join("") : `<div class="gruppo">${esc(a)}</div><div class="tessere">${l.map(tesseraSez(id)).join("")}</div>`).join("") + (compatta ? "</div>" : ""); }
    else if (lista.length) h += `${els.length && !["luci", "prese", "musica"].includes(id) ? '<div class="gruppo">Altre entità</div>' : ""}<div class="tessere">${lista.map(tesseraSez(id)).join("")}</div>`;
  }
  return h + `</section>`;
}
// prese "si vede ma non si comanda"
const tesseraSez = (id) => (e) => { const el = id === "prese" ? elementiDi("prese").find((x) => x.entita === e) : null; let t = tessera(e); if (el && el.sola_lettura) t = t.replace('class="tess', 'class="tess sola-lettura').replace(/<button class="tg[^"]*"[^>]*><\/button>/, '<span class="badge">sempre accesa</span>'); if (el && el.consumo && st(el.consumo)) t = t.replace("</div>", `<small class="consumo">${esc(testoStato(el.consumo))}</small></div>`); return t; };

// ---- Meteo: blocchi nell'ordine scelto, previsioni chieste a Home Assistant
let cachePrev = { id: null, t: 0, daily: [], hourly: [] };
async function caricaPrevisioni(w) {
  if (cachePrev.id === w && Date.now() - cachePrev.t < 30 * 60000) return;
  cachePrev = { id: w, t: Date.now(), daily: [], hourly: [] };
  const [a, b] = await Promise.allSettled([api("api/previsioni?tipo=daily&id=" + encodeURIComponent(w)), api("api/previsioni?tipo=hourly&id=" + encodeURIComponent(w))]);
  cachePrev.daily = (a.value && a.value.previsioni) || []; cachePrev.hourly = (b.value && b.value.previsioni) || [];
  if (!cachePrev.daily.length) cachePrev.t = Date.now() - 29 * 60000; // previsioni non arrivate: riprova tra un minuto
  if (S.scheda === "meteo" || S.scheda === "agente") disegna();
}
function vistaMeteo(c) {
  const cc = c.campi || {}, w = cc.meteo && st(cc.meteo) ? cc.meteo : tutteId().find((e) => dom(e) === "weather");
  const ord = (opz("meteo", "blocchi") || SEZ_GEN.meteo.blocchi).filter((b) => (opz("meteo", "nascosti") || []).indexOf(b) < 0);
  if (w) caricaPrevisioni(w);
  const v = (k) => cc[k] && st(cc[k]) ? numE(cc[k]) : null;
  const B = {
    adesso: () => { if (!w) return '<p class="mut">Nessuna entità meteo.</p>'; const t = v("temperatura") ?? attr(w, "temperature"); const d0 = cachePrev.daily[0] || {}; return `<div class="meteo-big">${ico(/rain|pour/.test(st(w).state) ? "pioggia" : "meteo", "l")}<b>${t != null ? fmt1(t) + "°" : "—"}</b><div><span>${esc(METEO[st(w).state] || st(w).state)}</span><small class="dim">${v("percepita") != null ? "Percepita " + fmt1(v("percepita")) + "° · " : ""}${d0.templow != null ? "min " + Math.round(d0.templow) + "° · " : ""}${d0.temperature != null ? "max " + Math.round(d0.temperature) + "°" : ""}</small></div></div>`; },
    stazione: () => { const k = ["umidita", "pressione", "vento", "raffica", "direzione", "pioggia", "intensita", "uv", "radiazione", "luminosita"].filter((x) => cc[x] && st(cc[x])); if (!k.length) return ""; const nomi = Object.fromEntries(SEZ_GEN.meteo.campi.map((x) => [x[0], x[1]])); return `<div class="gruppo">La mia stazione</div><div class="kpi" style="--kcols:4;margin:0">${k.map((x) => cellaKpi(nomi[x], cc[x])).join("")}</div>`; },
    ore: () => cachePrev.hourly.length ? `<div class="gruppo">Prossime 24 ore</div><div class="previsioni ore">${cachePrev.hourly.slice(0, 24).map((f) => `<div><small>${esc(new Date(f.datetime).toLocaleTimeString("it-IT", { hour: "2-digit" }))}</small>${ico(/rain|pour/.test(f.condition) ? "pioggia" : "meteo")}<b>${f.temperature != null ? Math.round(f.temperature) + "°" : ""}</b>${f.precipitation_probability != null ? `<span>${f.precipitation_probability}%</span>` : ""}</div>`).join("")}</div>` : "",
    giorni: () => cachePrev.daily.length ? `<div class="gruppo">Prossimi giorni</div><div class="previsioni">${cachePrev.daily.slice(0, 7).map((f) => `<div><small>${esc(new Date(f.datetime).toLocaleDateString("it-IT", { weekday: "short" }))}</small>${ico(/rain|pour/.test(f.condition) ? "pioggia" : "meteo")}<b>${f.temperature != null ? Math.round(f.temperature) + "°" : ""}</b><span>${f.templow != null ? Math.round(f.templow) + "°" : ""}</span></div>`).join("")}</div>` : (w && attr(w, "forecast") ? "" : ""),
    radar: () => { const r = opz("meteo", "radar"); if (!r) return ""; if (r === "camera") { const cam = opz("meteo", "radar_camera"); return cam && st(cam) ? `<div class="gruppo">Radar pioggia</div><img class="radar" src="${dom(cam) === "image" ? esc(attr(cam, "entity_picture")) : "api/camera/" + encodeURIComponent(cam) + "?t=" + Math.floor(Date.now() / 60000)}" alt="Radar">` : ""; } const z = st("zone.home"); const lat = z ? attr("zone.home", "latitude") : 41.9, lon = z ? attr("zone.home", "longitude") : 12.5; return `<div class="gruppo">Radar pioggia</div><iframe class="radar" src="https://www.rainviewer.com/map.html?loc=${lat},${lon},8&oFa=0&oC=1&oU=0&oCS=1&oF=0&oAP=1&c=3&o=83&lm=1&layer=radar&sm=1&sn=1" loading="lazy" title="Radar pioggia"></iframe>`; },
  };
  return ord.map((b) => B[b] ? B[b]() : "").join("");
}
// ---- Salute
function vistaSalute(c) {
  const cc = c.campi || {}, ob = Number(opz("salute", "obiettivo")) || 10000;
  const auto = (k, re) => cc[k] === "-" ? null : cc[k] && st(cc[k]) ? cc[k] : tutteId().find((x) => dom(x) === "sensor" && re.test(testoE(x)));
  const passi = auto("passi", /passi|steps/), p = passi ? numE(passi) || 0 : null;
  const misure = [["battito_riposo", /resting.?heart|battito.?a.?riposo/], ["battito", /heart.?rate|battito|frequenza.?cardiaca/], ["peso", /weight|peso/], ["grasso", /fat|grass/], ["pressione_max", /systolic|pressione.?max/], ["pressione_min", /diastolic|pressione.?min/], ["ossigeno", /spo2|ossigen|oxygen/], ["sonno", /sleep|sonno/], ["calorie", /calori/]].map(([k, re]) => [k, auto(k, re)]).filter((x) => x[1]);
  const nomi = Object.fromEntries(SEZ_GEN.salute.campi.map((x) => [x[0], x[1]]));
  const perc = p != null ? Math.min(100, Math.round(p / ob * 100)) : 0;
  return `${p != null ? `<div class="anello-passi" style="--p:${perc}"><div><b>${Math.round(p).toLocaleString("it-IT")}</b><small>passi su ${ob.toLocaleString("it-IT")}</small></div></div>` : '<p class="mut">Nessun sensore dei passi.</p>'}
    ${misure.length ? `<div class="kpi" style="--kcols:${Math.min(misure.length, 4)};margin-top:14px">${misure.map(([k, e]) => cellaKpi(nomi[k], e)).join("")}</div>` : ""}`;
}
// ---- Allerte: un blocco per tipo
function vistaAllerte(c, ents) {
  const cc = c.campi || {};
  const blocchi = SEZ_GEN.allerte.gruppiCampi.map(([g, campi]) => [g, campi.filter(([k]) => k !== "aria_esclusa" && cc[k] && st(cc[k]))]).filter((x) => x[1].length);
  const aria = tutteId().filter((x) => dom(x) === "sensor" && ["pm25", "pm10", "pm1", "carbon_dioxide", "carbon_monoxide", "volatile_organic_compounds", "nitrogen_dioxide", "ozone", "aqi"].includes(dc(x)) && x !== cc.aria_esclusa);
  let h = blocchi.map(([g, campi]) => `<div class="gruppo">${esc(g)}</div><div class="kpi" style="--kcols:${Math.min(campi.length, 4)};margin:0">${campi.map(([k, n]) => cellaKpi(n, cc[k])).join("")}</div>`).join("");
  if (!cc.aria && aria.length) h += `<div class="gruppo">Qualità dell'aria</div><div class="tessere">${aria.map(tessera).join("")}</div>`;
  const altre = ents.filter((e) => !Object.values(cc).includes(e) && !aria.includes(e));
  if (altre.length) h += `<div class="gruppo">Altre allerte trovate</div><div class="tessere">${altre.map(tessera).join("")}</div>`;
  return h || '<p class="mut">Nessuna allerta configurata. Le imposti in Impostazioni › Allerte (terremoti, protezione civile, fulmini, pollini, comfort, voli, scioperi, treni, aria).</p>';
}
// ---- Irrigazione: il programma
function vistaIrrigazione() {
  const x = cfgGen("irrigazione").extra || {}, u = x.umidita_suolo && st(x.umidita_suolo) ? numE(x.umidita_suolo) : null;
  if (!x.attivo && u == null) return "";
  return `<div class="riga" style="margin-bottom:12px">${x.attivo ? `<span class="badge blu">Programma: ${esc((x.orari || "").toString() || "nessun orario")}</span>` : '<span class="badge">Programma spento</span>'}${u != null ? `<span class="badge ${x.umid_min && u < Number(x.umid_min) ? "ambra" : x.umid_max && u > Number(x.umid_max) ? "blu" : "verde"}">Terreno ${Math.round(u)}%</span>` : ""}<span class="spazio"></span><button class="btn pic" data-nx-annaffia>${ico("goccia", "s")}Annaffia adesso</button></div>`;
}
// ---- Agenda: eventi e liste
const cacheAg = {};
async function caricaAgenda(id) {
  if (cacheAg[id] && Date.now() - cacheAg[id].t < 5 * 60000) return;
  cacheAg[id] = { t: Date.now(), voci: null };
  try { const r = dom(id) === "todo" ? await api("api/todo?id=" + encodeURIComponent(id)) : await api("api/calendario?giorni=14&id=" + encodeURIComponent(id)); cacheAg[id].voci = r.voci || r.eventi || []; } catch (e) { cacheAg[id].voci = []; }
  if (S.scheda === "agenda") disegna();
}
function vistaAgenda(ents) {
  const els = elementiDi("agenda").filter((x) => x.entita && st(x.entita));
  const lista = els.length ? els : ents.map((e) => ({ entita: e, nome: nomeE(e), tipo: dom(e) === "todo" ? "lista" : "calendario" }));
  if (!lista.length) return '<p class="mut">Nessun calendario. Aggiungili in Impostazioni › Agenda.</p>';
  for (const x of lista) caricaAgenda(x.entita);
  const eventi = [];
  for (const x of lista.filter((y) => dom(y.entita) === "calendar")) for (const ev of (cacheAg[x.entita] || {}).voci || []) eventi.push({ ...ev, cal: x.nome || nomeE(x.entita), col: x.colore || "#5AB0FF" });
  eventi.sort((a, b) => String(a.inizio).localeCompare(String(b.inizio)));
  const giorno = (s) => new Date(String(s).length <= 10 ? s + "T00:00" : s).toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" });
  let h = "", ultimo = "";
  for (const ev of eventi.slice(0, 40)) { const g = giorno(ev.inizio); if (g !== ultimo) { h += `<div class="gruppo">${esc(g)}</div>`; ultimo = g; } h += `<div class="evento" style="--c:${esc(ev.col)}"><b>${esc(ev.titolo || "")}</b><small>${String(ev.inizio).length > 10 ? esc(new Date(ev.inizio).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" })) + " · " : "Tutto il giorno · "}${esc(ev.cal)}${ev.luogo ? " · " + esc(ev.luogo) : ""}</small></div>`; }
  if (!eventi.length && lista.some((y) => dom(y.entita) === "calendar")) h += '<p class="mut">Niente in programma nei prossimi 14 giorni.</p>';
  for (const x of lista.filter((y) => dom(y.entita) === "todo")) { const v = (cacheAg[x.entita] || {}).voci || []; h += `<div class="gruppo">${esc(x.nome || nomeE(x.entita))}</div>${v.filter((y) => !y.fatto).map((y) => `<div class="voce-imp"><span class="emo">☐</span><div><b>${esc(y.testo)}</b></div></div>`).join("") || '<p class="dim">Lista vuota.</p>'}`; }
  return h;
}
function vistaBatterie(ents) {
  const s = Number(opz("batterie", "soglia")) || 20;
  const l = [...ents].sort((a, b) => numE(a) - numE(b));
  const basse = l.filter((e) => numE(e) <= s).length;
  return l.length ? `<p class="mut">${basse ? `<b>${basse} da cambiare</b> (sotto il ${s}%)` : `Tutte sopra il ${s}%`}.</p>${l.map((e) => { const v = numE(e); return `<div class="batt-riga ${v <= s ? "bassa" : ""}"><span>${esc(nomeE(e))}<small>${esc(nomeAreaDi(e))}</small></span><div class="barra-b"><i style="width:${Math.max(2, Math.min(100, v))}%"></i></div><b>${Math.round(v)}%</b></div>`; }).join("")}` : '<p class="mut">Nessuna batteria.</p>';
}
function vistaRadio(id) {
  const lett = (cfgGen(id).campi || {}).lettore, stz = opz(id, "stazioni") || [];
  if (!lett || !st(lett)) return '<p class="mut">Scegli il lettore in Impostazioni › Radio.</p>';
  return `<div class="tessere" style="margin-bottom:14px">${tessera(lett)}</div>${stz.length ? `<div class="azioni-rapide">${stz.map((s, i) => `<button class="az-rapida" data-nx-radio="${i}">${s.icona ? `<img src="${esc(s.icona)}" alt="" class="radio-logo" onerror="this.remove()">` : ico("radio")}<span>${esc(s.nome)}</span></button>`).join("")}</div>` : '<p class="mut">Aggiungi le radio preferite in Impostazioni › Radio.</p>'}`;
}
function perDispositivo(ents) {
  const g = new Map();
  for (const e of ents) { const en = S.entita.find((x) => x.id === e), dv = en && en.dispositivo && (S.dispositivi || []).find((x) => x.id === en.dispositivo); const k = dv ? dv.id : e; if (!g.has(k)) g.set(k, { k, nome: dv ? dv.nome || nomeE(e) : nomeE(e), modello: dv ? [dv.produttore, dv.modello].filter(Boolean).join(" ") : e, ents: [], area: nomeAreaDi(e) }); g.get(k).ents.push(e); }
  return [...g.values()];
}
let cercaNC = "";
function vistaNonConnessi(ents) {
  const ign = opz("non_connessi", "ignora") || [];
  const q = cercaNC.toLowerCase();
  const dv = perDispositivo(ents).filter((x) => !ign.includes(x.k)).filter((x) => !q || (x.nome + " " + x.modello + " " + x.ents.join(" ")).toLowerCase().includes(q)).sort((a, b) => Math.min(...b.ents.map((e) => new Date(st(e).last_changed))) - Math.min(...a.ents.map((e) => new Date(st(e).last_changed))));
  return `<div class="ed-cerca" style="margin-bottom:12px">${ico("comandi")}<input type="text" id="nxCercaNC" value="${esc(cercaNC)}" placeholder="Cerca per nome, tipo, marca o entità…" autocomplete="off"></div>
    ${dv.length ? `<p class="mut">${dv.length} ${dv.length === 1 ? "dispositivo non risponde" : "dispositivi non rispondono"}.${ign.length ? ` ${pl(ign.length, "ignorato", "ignorati")}.` : ""}</p><table>${dv.map((x) => { const da = new Date(Math.min(...x.ents.map((e) => new Date(st(e).last_changed)))); return `<tr><td><b>${esc(x.nome)}</b><div class="dim" style="font-size:12px">${esc(x.modello)} · ${esc(x.area)} · ${x.ents.length} entità</div></td><td class="dim" style="white-space:nowrap">da ${esc(da.toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))}</td><td><button class="btn pic" data-nx-ignora="${esc(x.k)}" title="Non mostrarlo più" aria-label="Ignora">${ico("cestino", "s")}</button></td></tr>`; }).join("")}</table>` : '<p class="mut">Tutti i dispositivi rispondono.</p>'}
    ${ign.length ? `<div class="riga" style="margin-top:10px"><button class="btn pic" data-nx-ignora-reset>${ign.length === 1 ? "Mostra di nuovo l'ignorato" : `Mostra di nuovo i ${ign.length} ignorati`}</button></div>` : ""}`;
}
const _disegna0 = disegna;
disegna = function () {
  if (!S.cfg) return;
  disegnaBarraRapida();
  if (!SEZ_GEN[S.scheda] && !miaSez(S.scheda)) return _disegna0();
  const att = document.activeElement, idAtt = att && att.id, pos = att && att.selectionStart;
  $("#vista").innerHTML = vGen(S.scheda);
  if (idAtt && document.getElementById(idAtt)) { const x = document.getElementById(idAtt); x.focus(); try { x.setSelectionRange(pos, pos); } catch (e) {} }
};

// ------------------------------------------------------------------ barra rapida in fondo (come la navbar di GdAHome)
const barraRapida = () => (S.cfg.generali || {}).barra_rapida || {};
const barraAccesa = () => barraRapida().on !== false;
// in alto: di serie solo l'ingranaggio; le sezioni stanno nella barra rapida in fondo
const sezioniInAlto = () => !!(S.cfg.generali || {}).sezioni_in_alto || !barraAccesa();
function tastiBarra() { const b = barraRapida(); const att = schedeAttive().map((s) => s.id); const t = (b.tasti && b.tasti.length ? b.tasti : ["agente", "raccolta", "citofono", "clima", "stanze", "meteo", "luci", "prese", "finestre", "sicurezza", "allerte", "impostazioni"]).filter((id) => SCHEDE.find((x) => x.id === id)); return b.tasti && b.tasti.length ? t : t.filter((id) => att.includes(id)); }
// un colore per sezione (variante C): icona colorata, tasto attivo nel colore della sua sezione
const COLORE_SEZ = { agente: "#5AB0FF", raccolta: "#4CC38A", stanze: "#A78BFA", comandi: "#5AB0FF", casa3d: "#A78BFA", energia: "#FFC94D", sicurezza: "#FF7A70", persone: "#F0997B", scenari: "#C4A1FF", impostazioni: "#9AA6B2",
  meteo: "#FFB454", clima: "#5EEAD4", temperatura: "#F0997B", luci: "#FFD866", prese: "#FFB454", finestre: "#7DD3FC", varchi: "#FF9C6B", presenza: "#F0997B", apri_porte: "#4CC38A", citofono: "#7DD3FC", allerte: "#FF7A70", agenda: "#5AB0FF",
  accumulo: "#4CC38A", veicoli: "#5AB0FF", ups: "#FFC94D", termica: "#FF9C6B", piscina: "#5EEAD4", irrigazione: "#4CC38A", piante: "#97C459", acqua_gas: "#7DD3FC", elettrodomestici: "#C4A1FF", musica: "#ED93B1", radio: "#ED93B1", sport: "#4CC38A", robot: "#9AA6B2", stampanti: "#9AA6B2", animali: "#F0997B", batterie: "#97C459", salute: "#FF7A70", alexa: "#5EEAD4", minipc: "#9AA6B2", non_connessi: "#FF9C6B" };
const coloreSez = (id) => COLORE_SEZ[id] || "#5AB0FF";
function disegnaBarraRapida() {
  let el = document.getElementById("barraRapida");
  const on = barraAccesa() && !document.body.classList.contains("muro");
  document.body.classList.toggle("con-barra-rapida", on);
  if (!on) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement("nav"); el.id = "barraRapida"; el.className = "barra-rapida"; el.setAttribute("aria-label", "Barra rapida"); document.body.appendChild(el); }
  el.classList.toggle("grigia", !!(S.cfg.generali || {}).icone_grigie);
  el.innerHTML = tastiBarra().map((id) => { const s = SCHEDE.find((x) => x.id === id); return `<button class="${S.scheda === id ? "on" : ""}" style="--c:${coloreSez(id)}" data-scheda="${id}" aria-label="${esc(s.nome)}">${ico(s.ic)}<span>${esc(id === "agente" ? "Home" : s.nome)}</span></button>`; }).join("");
}
// i tasti della barra aprono anche sezioni non mostrate in alto
const _schedeAttive1 = schedeAttive;
schedeAttive = function () { const a = _schedeAttive1(); const b = barraRapida(); if (!barraAccesa() || !b.tasti) return a; const extra = b.tasti.filter((id) => !a.find((x) => x.id === id)).map((id) => SCHEDE.find((x) => x.id === id)).filter(Boolean).map((x) => ({ ...x, soloBarra: true })); return [...a.slice(0, -1), ...extra, a[a.length - 1]]; };
const _disegnaSchedeR = disegnaSchede;
disegnaSchede = function () {
  _disegnaSchedeR();
  const solo = !sezioniInAlto() && !document.body.classList.contains("muro");
  document.body.classList.toggle("solo-ingranaggio", solo);
  if (solo) $("#schede").innerHTML = `<button role="tab" class="ingranaggio ${S.scheda === "impostazioni" ? "on" : ""}" data-scheda="impostazioni" aria-label="Impostazioni" title="Impostazioni">${ico("impostazioni")}</button>`;
  else document.querySelectorAll("#schede button").forEach((b) => { const s = schedeAttive().find((x) => x.id === b.dataset.scheda); if (s && s.soloBarra) b.remove(); });
  disegnaBarraRapida();
  // la barra in alto si mostra solo quando sono arrivate le impostazioni: niente lampo delle vecchie schede all'avvio
  if (S.cfg) document.body.classList.add("nx-pronta");
};
// ------------------------------------------------------------------ le tue sezioni (diventano schede)
function allineaMie() {
  for (let i = SCHEDE.length - 1; i >= 0; i--) if (SCHEDE[i].mia) SCHEDE.splice(i, 1);
  for (const m of (S.cfg && S.cfg.mie_sezioni) || []) SCHEDE.splice(SCHEDE.length - 1, 0, { id: m.id, nome: m.nome, ic: m.icona || "stella", mia: true });
}
const _disegnaSchede0 = disegnaSchede;
disegnaSchede = function () { allineaMie(); applicaMuro(); _disegnaSchede0(); };

// ------------------------------------------------------------------ plancia a muro (per apparecchio)
const muroCfg = () => { try { return JSON.parse(localStorage.getItem("nx_muro") || "{}"); } catch (e) { return {}; } };
const salvaMuro = (m) => { localStorage.setItem("nx_muro", JSON.stringify(m)); applicaMuro(true); };
let tRiposo = null;
function applicaMuro(cambio) {
  const m = muroCfg();
  document.body.classList.toggle("muro", !!m.on);
  if (m.on && m.vista && cambio) { S.scheda = m.vista; localStorage.setItem("nx_scheda", m.vista); }
  let sv = document.getElementById("salvaschermo");
  if (!m.on) { if (sv) sv.remove(); clearTimeout(tRiposo); return; }
  if (!sv) { sv = document.createElement("div"); sv.id = "salvaschermo"; sv.hidden = true; document.body.appendChild(sv); }
  riarmaRiposo();
}
function riarmaRiposo() {
  const m = muroCfg(); clearTimeout(tRiposo);
  const sv = document.getElementById("salvaschermo"); if (sv && !sv.hidden) sv.hidden = true;
  if (!m.on || !(Number(m.riposo) > 0)) return;
  tRiposo = setTimeout(() => { const s = document.getElementById("salvaschermo"); if (!s) return; s.hidden = false; disegnaRiposo(); if (m.vista && S.scheda !== m.vista) vai(m.vista); }, Number(m.riposo) * 60000);
}
function disegnaRiposo() {
  const s = document.getElementById("salvaschermo"); if (!s || s.hidden) return;
  const m = muroCfg(), d = new Date(), h = d.getHours();
  const notte = m.notte_da != null && m.notte_a != null && m.notte_da !== "" && (Number(m.notte_da) > Number(m.notte_a) ? h >= m.notte_da || h < m.notte_a : h >= m.notte_da && h < m.notte_a);
  const mt = datiMeteo();
  s.style.setProperty("--luce", notte ? (Number(m.luce_notte) || 20) / 100 : 1);
  s.innerHTML = `<div class="ss-ora">${ora(d)}</div><div class="ss-data">${d.toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" })}</div>${mt.temp != null ? `<div class="ss-meteo">${ico("meteo")} ${fmt1(mt.temp)}° · ${esc(METEO[mt.cond] || mt.cond || "")}</div>` : ""}<div class="ss-tocca">Tocca per tornare alla plancia</div>`;
}
setInterval(disegnaRiposo, 20000);
let ignoraClicFino = 0;
["pointerdown", "keydown", "wheel", "touchstart"].forEach((t) => document.addEventListener(t, (ev) => { const s = document.getElementById("salvaschermo"); if (s && !s.hidden) { ev.preventDefault(); ev.stopPropagation(); ignoraClicFino = Date.now() + 700; s.hidden = true; if (!muroCfg().on) s.remove(); } riarmaRiposo(); }, { capture: true, passive: false }));
document.addEventListener("click", (ev) => { if (Date.now() < ignoraClicFino) { ev.preventDefault(); ev.stopPropagation(); } }, true);


// ------------------------------------------------------------------ pagine dell'editor
let nuovaMia = { nome: "", icona: "stella" };
let nuovoAvvA = { testo: "", tipo: "orario", ora: "08:00", giorni: [], entita: "", valore: "on" };
let radioRis = null, radioModo = "", radioFiltro = "";
const visTg = (id) => interruttore((S.cfg.sezioni || []).includes(id), `data-sezione="${id}"`, "Sezione visibile nella plancia", "Accesa, la sezione compare nella barra in alto");
function campoSpec(path, [k, n, t, nota = ""]) {
  const p = path + "." + k, v = leggiCfg(p);
  if (ENT_TIPI(t)) return campoEnt(p, n, t, nota);
  if (t === "c") return `<div style="grid-column:1/-1">${interruttore(!!v, `data-nx-tg="${p}"`, n, nota)}</div>`;
  if (t === "a") return `<label class="campo">${n}<select data-nx-cfg="${p}"><option value="">— Nessuna stanza —</option>${S.aree.map((a) => `<option value="${esc(a.id)}" ${v === a.id ? "selected" : ""}>${esc(a.nome)}</option>`).join("")}</select></label>`;
  if (/^s:/.test(t)) return `<label class="campo">${n}${nota ? `<span>${nota}</span>` : ""}<select data-nx-cfg="${p}">${tipoScelte(t).map(([x, l]) => `<option value="${esc(x)}" ${String(v ?? "") === x ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>`;
  const tipoIn = { n: "number", h: "time", col: "color", t: "text" }[t] || "text";
  return `<label class="campo">${n}${nota ? `<span>${nota}</span>` : ""}<input type="${tipoIn}" ${t === "n" ? 'step="any" data-num' : ""} data-nx-cfg="${p}" value="${esc(v ?? (t === "col" ? "#5AB0FF" : ""))}"></label>`;
}
function filtriDi(d) { const f = new Set(["tutte"]); const add = (l) => (l || []).forEach((x) => ENT_TIPI(x[2]) && f.add(x[2])); add(d.campi); add(d.opzioni); add((d.elementi || {}).campi); (d.gruppiCampi || []).forEach(([, l]) => add(l)); return [...f]; }
function pannelloGen(id) {
  const d = SEZ_GEN[id], c = cfgGen(id);
  const usate = entitaNegliElementi(id);
  const auto = tutteId().filter((x) => okAuto(id, x) && !usate.has(x)).sort();
  const escl = c.escluse || [], agg = c.aggiunte || [];
  let h = filtriDi(d).map(datalist).join("");
  if (d.nota) h += `<p class="mut" style="margin-top:0">${esc(d.nota)}</p>`;
  if (!d.nonInBarra) h += visTg(id);
  if (d.notifiche) return h + pannelloNotifiche();
  if (d.avvisiAlexa) return h + pannelloAvvisiAlexa();
  if (d.opzioni) h += `<div class="gruppo">Impostazioni</div><div class="griglia">${d.opzioni.map((sp) => campoSpec(`sez_gen.${id}.extra`, sp)).join("")}</div>`;
  if (d.stazione) h += `<div class="riga" style="margin-top:12px"><button class="btn pic" data-nx-trova-stazione>${ico("agente", "s")}Trova i sensori della stazione</button></div>`;
  if (d.campi) h += `<div class="gruppo">${id === "meteo" ? "Previsioni e la mia stazione" : id === "salute" ? "Le misure (vuota = automatica)" : "Entità principali"}</div><div class="griglia">${d.campi.map(([k, n, f, nota]) => campoEnt(`sez_gen.${id}.campi.${k}`, n, f, nota)).join("")}</div>`;
  if (d.gruppiCampi) h += d.gruppiCampi.map(([g, l]) => `<div class="gruppo">${esc(g)}</div><div class="griglia">${l.map(([k, n, f, nota]) => campoEnt(`sez_gen.${id}.campi.${k}`, n, f, nota)).join("")}</div>`).join("");
  if (d.blocchi) { const ord = opz(id, "blocchi") || d.blocchi, nasc = opz(id, "nascosti") || []; const N = { adesso: ["Adesso", "condizioni, percepita, minima e massima"], stazione: ["La mia stazione", "le misure di casa"], ore: ["Prossime 24 ore", "ora per ora, dalle previsioni"], giorni: ["Prossimi giorni", "fino a 7 giorni"], radar: ["Radar pioggia", "la fonte si sceglie qui sopra"] }; h += `<div class="gruppo">La pagina</div>${ord.map((b, i) => `<div class="voce-imp"><div><b>${N[b][0]}</b><small>${N[b][1]}</small></div>${suGiu("meteo", b, i, ord.length)}<button class="tg ${nasc.includes(b) ? "" : "on"}" data-nx-lista="sez_gen.meteo.extra.nascosti" data-v="${b}" aria-label="Mostra ${N[b][0]}"></button></div>`).join("")}`; }
  if (d.radio) h += pannelloRadio(id);
  if (d.elementi) {
    const els = elementiDi(id), nomeEl = d.elementi.nome;
    h += `<div class="gruppo">${esc(nomeEl.charAt(0).toUpperCase() + nomeEl.slice(1))} (${els.length})</div>`;
    if (d.associa) h += `<div class="riga" style="margin-bottom:10px"><button class="btn pic" data-nx-associa>${ico("agente", "s")}Associa i sensori stanza per stanza</button></div>`;
    if (d.rileva) h += `<div class="riga" style="margin-bottom:10px"><button class="btn pic" data-nx-rileva>${ico("agente", "s")}Rileva da Home Assistant</button></div>`;
    h += els.map((el, i) => `<div class="ed-box elem-ed"><div class="riga" style="margin-bottom:10px"><input type="text" data-nx-cfg="sez_gen.${id}.elementi.${i}.nome" value="${esc(el.nome || "")}" placeholder="Nome" style="flex:1;font-weight:600"><button class="btn pic r" data-nx-el-del="${id}|${i}" aria-label="Elimina">${ico("cestino", "s")}</button></div><div class="griglia">${d.elementi.campi.map((sp) => campoSpec(`sez_gen.${id}.elementi.${i}`, sp)).join("")}</div></div>`).join("");
    h += `<div class="riga" style="margin-top:8px"><button class="btn pic p" data-nx-el-add="${id}">＋ Aggiungi ${esc(nomeEl)}</button></div>`;
  }
  if (!d.radio) {
    h += `<div class="gruppo">Trovate da sola (${auto.length})</div><p class="mut">Nexalia le riconosce dal tipo e dal nome. Togli quelle che non c'entrano.</p>
    ${auto.slice(0, 80).map((e) => `<div class="voce-imp ${escl.includes(e) ? "spenta" : ""}">${ico(iconaE(e))}<div><b>${esc(nomeE(e))}</b><small>${esc(e)} · ${esc(testoStato(e))}</small></div><button class="btn pic ${escl.includes(e) ? "" : "r"}" data-nx-gen-escl="${id}|${e}">${escl.includes(e) ? "Rimetti" : "Togli"}</button></div>`).join("") || '<p class="dim">Nessuna.</p>'}${auto.length > 80 ? `<p class="dim">…e altre ${auto.length - 80}.</p>` : ""}
    <div class="gruppo">Aggiunte da te</div>
    ${agg.map((e, i) => `<div class="voce-imp">${ico(st(e) ? iconaE(e) : "sensore")}<div><b>${esc(st(e) ? nomeE(e) : e)}</b><small>${esc(e)}</small></div><button class="btn pic r" data-nx-del="sez_gen.${id}.aggiunte" data-i="${i}" aria-label="Togli">${ico("cestino", "s")}</button></div>`).join("")}
    <div class="riga" style="margin-top:8px"><input type="text" id="nxGenAdd" list="dl-tutte" placeholder="Scegli un'entità: dominio.nome" style="flex:1;min-width:200px" autocomplete="off"><button class="btn pic p" data-nx-gen-add="${id}">＋ Aggiungi un'entità</button></div>`;
  }
  return h;
}
function pannelloRadio(id) {
  const stz = opz(id, "stazioni") || [];
  return `<div class="gruppo">Le radio preferite</div><p class="mut">Compaiono nella sezione Radio e si ascoltano sul lettore scelto qui sopra (anche un Echo).</p>
    ${stz.map((s, i) => `<div class="voce-imp">${s.icona ? `<img src="${esc(s.icona)}" class="radio-logo" alt="" onerror="this.remove()">` : ico("radio")}<div><b>${esc(s.nome)}</b><small>${esc(s.url)}</small></div>${suGiu("radio", String(i), i, stz.length)}<button class="btn pic r" data-nx-del="sez_gen.radio.extra.stazioni" data-i="${i}" aria-label="Elimina">${ico("cestino", "s")}</button></div>`).join("") || '<p class="dim">Nessuna radio preferita.</p>'}
    <div class="gruppo">Aggiungi una radio</div><p class="mut">Dalle radio di tutto il mondo (Radio Browser, lo stesso archivio di Home Assistant).</p>
    <div class="riga"><button class="btn pic ${radioModo === "vicino" ? "p" : ""}" data-nx-radio-cerca="vicino">Vicino a te</button><button class="btn pic ${radioModo === "top" ? "p" : ""}" data-nx-radio-cerca="top">Più ascoltate in Italia</button><input type="text" id="nxRadioFiltro" value="${esc(radioFiltro)}" placeholder="Filtra per nome…" style="flex:1;min-width:160px"><button class="btn pic" data-nx-radio-cerca="nome">Cerca</button></div>
    <div style="margin-top:10px">${radioRis === null ? "" : radioRis === "carico" ? '<p class="dim">Cerco le radio…</p>' : radioRis.length ? radioRis.map((r, i) => `<div class="voce-imp">${r.favicon ? `<img src="${esc(r.favicon)}" class="radio-logo" alt="" onerror="this.remove()">` : ico("radio")}<div><b>${esc(r.name)}</b><small>${esc([r.state, r.country, r.tags].filter(Boolean).join(" · ").slice(0, 80))}</small></div><button class="btn pic" data-nx-radio-pref="${i}">＋ Preferita</button></div>`).join("") : '<p class="dim">Nessuna radio trovata.</p>'}</div>
    <div class="riga" style="margin-top:12px"><input type="text" id="nxRadioNome" placeholder="Oppure a mano: nome" style="flex:1;min-width:140px"><input type="text" id="nxRadioUrl" placeholder="Indirizzo dello streaming (https://…)" style="flex:2;min-width:200px"><button class="btn pic" data-nx-radio-add>＋ Aggiungi</button></div>`;
}
const echiDiCasa = () => tutteId().filter((id) => dom(id) === "media_player" && /echo|alexa/.test(testoE(id)));
const CAT_NOTIFICHE = [["urgenti", "Urgenti: antifurto scattato, fumo, gas, acqua"], ["sicurezza", "Sicurezza: inserimenti, aperture con l'allarme"], ["casa", "Casa: consumi, rifiuti, pioggia, irrigazione"], ["persone", "Persone: chi arriva"]];
function pannelloNotifiche() {
  const x = cfgGen("notifiche").extra || {}, echi = echiDiCasa();
  return `<div class="gruppo">Fai dire le notifiche agli Echo</div><p class="mut">Le notifiche arrivano ai telefoni; così le dicono anche gli Echo di casa. Vale per tutta la casa.</p>
    ${interruttore(!!x.attiva, 'data-nx-tg="sez_gen.notifiche.extra.attiva"', "Gli Echo dicono le notifiche")}
    ${echi.length ? `<div class="scelte" style="margin:10px 0">${echi.map((e) => `<button class="${(x.echi || []).includes(e) ? "on" : ""}" data-nx-lista="sez_gen.notifiche.extra.echi" data-v="${e}">${esc(nomeE(e))}</button>`).join("")}</div><div class="riga"><button class="btn pic" data-nx-prova-echo>${ico("media", "s")}Prova</button></div>` : '<p class="ambra-t">Nessun Echo in Home Assistant: installa l\'integrazione «Alexa Media Player» da HACS e accedi con l\'account Amazon. Gli Echo compaiono qui da soli.</p>'}
    <div class="gruppo">Che cosa dicono</div>${CAT_NOTIFICHE.map(([k, n]) => interruttore((x.categorie || []).includes(k), `data-nx-lista="sez_gen.notifiche.extra.categorie" data-v="${k}"`, n)).join("")}
    <div class="gruppo">Di notte zitti</div>${interruttore(!!x.notte, 'data-nx-tg="sez_gen.notifiche.extra.notte"', "Di notte zitti", "Le urgenti si dicono lo stesso")}
    <div class="griglia">${campoSpec("sez_gen.notifiche.extra", ["notte_da", "Dalle", "h"])}${campoSpec("sez_gen.notifiche.extra", ["notte_a", "Alle", "h"])}</div>
    <div class="gruppo">Come lo dice</div><div class="scelte">${[["annuncio", "Annuncio: prima il suono, poi la voce"], ["voce", "Voce: solo la voce"]].map(([k, n]) => `<button class="${(x.modo || "annuncio") === k ? "on" : ""}" data-nx-set="sez_gen.notifiche.extra.modo" data-v="${k}">${n}</button>`).join("")}</div>
    <div class="gruppo">Sul telefono</div>${pannelliBase().agente.html()}`;
}
const GIORNI_AV = [["1", "Lun"], ["2", "Mar"], ["3", "Mer"], ["4", "Gio"], ["5", "Ven"], ["6", "Sab"], ["7", "Dom"]];
function pannelloAvvisiAlexa() {
  const av = opz("avvisi_alexa", "avvisi") || [], x = cfgGen("notifiche").extra || {};
  return `${x.attiva && (x.echi || []).length ? "" : '<p class="ambra-t">Alexa non parla ancora: accendila e scegli gli Echo in Alexa › Notifiche.</p>'}
    <p class="mut">Frasi tue che gli Echo dicono a un orario o quando cambia qualcosa in casa. Quelli a orario si dicono anche di notte.</p>
    ${av.map((a, i) => `<div class="voce-imp">${ico(a.tipo === "orario" ? "orologio" : "allerta")}<div><b>«${esc(a.testo)}»</b><small>${a.tipo === "orario" ? "Alle " + esc(a.ora) + ((a.giorni || []).length ? " · " + a.giorni.map((g) => GIORNI_AV.find((x) => x[0] === String(g))[1]).join(" ") : " · ogni giorno") : "Quando " + esc(a.entita) + " diventa " + esc(a.valore || "on")}</small></div><button class="btn pic r" data-nx-del="sez_gen.avvisi_alexa.extra.avvisi" data-i="${i}" aria-label="Elimina">${ico("cestino", "s")}</button></div>`).join("")}
    <div class="ed-box" style="margin-top:10px"><b>Nuovo avviso</b>
      <label class="campo" style="margin-top:10px">Cosa dice<input type="text" id="nxAvvATesto" value="${esc(nuovoAvvA.testo)}" maxlength="200" placeholder="Es. Ricordati di prendere le chiavi"></label>
      <div class="scelte" style="margin:10px 0">${[["orario", "A un orario"], ["cambio", "Quando cambia qualcosa"]].map(([k, n]) => `<button class="${nuovoAvvA.tipo === k ? "on" : ""}" data-nx-avva-tipo="${k}">${n}</button>`).join("")}</div>
      ${nuovoAvvA.tipo === "orario" ? `<div class="griglia"><label class="campo">Ora<input type="time" id="nxAvvAOra" value="${esc(nuovoAvvA.ora)}"></label></div><div class="scelte" style="margin-top:10px">${GIORNI_AV.map(([k, n]) => `<button class="${nuovoAvvA.giorni.includes(k) ? "on" : ""}" data-nx-avva-giorno="${k}">${n}</button>`).join("")}</div><p class="dim" style="font-size:12px">Nessun giorno scelto = ogni giorno.</p>` : `${datalist("tutte")}<div class="griglia"><label class="campo">Entità<input type="text" id="nxAvvAEnt" list="dl-tutte" value="${esc(nuovoAvvA.entita)}" placeholder="binary_sensor.porta_ingresso" autocomplete="off"></label><label class="campo">Quando diventa<input type="text" id="nxAvvAVal" value="${esc(nuovoAvvA.valore)}" placeholder="on"></label></div>`}
      <div class="riga" style="margin-top:12px"><button class="btn p pic" data-nx-avva-add>＋ Aggiungi avviso</button></div></div>`;
}
function htmlBarraRapida() {
  const b = barraRapida(), tasti = tastiBarra();
  const altre = SCHEDE.filter((s) => !tasti.includes(s.id));
  return `<div class="gruppo">Barra rapida in fondo</div><p class="mut">Una fila di icone in fondo allo schermo per saltare alle sezioni preferite con un tocco. I tasti aprono anche sezioni che non tieni nella barra in alto.</p>
    ${interruttore(barraAccesa(), "data-nx-barra-on", "Mostra la barra rapida", "Spenta, le sezioni tornano nella barra in alto")}
    ${barraAccesa() ? interruttore(!!(S.cfg.generali || {}).sezioni_in_alto, 'data-nx-tg="generali.sezioni_in_alto"', "Sezioni anche nella barra in alto", "Spenta, in alto resta solo l'ingranaggio delle impostazioni") : ""}
    ${barraAccesa() ? `${tasti.map((id, i) => { const s = SCHEDE.find((x) => x.id === id); return `<div class="voce-imp">${ico(s.ic)}<div><b>${esc(id === "agente" ? "Home" : s.nome)}</b></div>${suGiu("barra", id, i, tasti.length)}<button class="btn pic r" data-nx-barra-del="${id}" aria-label="Togli">${ico("cestino", "s")}</button></div>`; }).join("")}
      <div class="gruppo">Aggiungi un tasto</div><div class="scelte">${altre.map((s) => `<button data-nx-barra-add="${s.id}">${ico(s.ic, "s")}${esc(s.nome)}</button>`).join("")}</div>` : ""}`;
}
function pannelloAutomazioni() {
  if (!completa()) return visTg("scenari") + bloccoCompleta("Le automazioni sono incluse nella licenza completa", "Tutte le automazioni di Home Assistant in un posto: le vedi, le accendi e le spegni con un tocco.");
  const au = tutteId().filter((id) => dom(id) === "automation").sort((a, b) => nomeE(a).localeCompare(nomeE(b)));
  const on = au.filter((id) => st(id).state === "on").length;
  return `${visTg("scenari")}
    <p class="mut">Le automazioni di Home Assistant: le accendi e le spegni da qui, e le esegue Home Assistant anche a plancia chiusa. Quelle nuove le crei nella sezione Scenari, partendo da un modello pronto.</p>
    <div class="riga" style="margin:10px 0 14px"><button class="btn p pic" data-nx-vai="scenari">${ico("scenari", "s")}Crea uno scenario</button><span class="dim">${on} ${on === 1 ? "accesa" : "accese"} su ${au.length}</span></div>
    ${au.length ? `<div class="tessere">${au.map(tessera).join("")}</div>` : '<p class="dim">Nessuna automazione.</p>'}`;
}
function pannelloMuro() {
  const m = muroCfg();
  const viste = schedeAttive().filter((s) => s.id !== "impostazioni");
  return `<p class="mut" style="margin-top:0">Per un tablet appeso al muro. Vale solo su questo apparecchio: ogni tablet ha le sue impostazioni.</p>
    ${interruttore(!!m.on, "data-nx-muro-on", "Usa questa plancia a muro", "La barra delle sezioni si nasconde e la plancia resta sulla pagina scelta")}
    <div class="gruppo">Pagina da mostrare</div>
    <div class="scelte">${viste.map((s) => `<button class="${m.vista === s.id ? "on" : ""}" data-nx-muro-set="vista" data-v="${s.id}">${ico(s.ic, "s")}${esc(s.nome)}</button>`).join("")}</div>
    <div class="gruppo">Riposo</div>
    <div class="griglia">
      <label class="campo">Dopo quanti minuti senza tocchi parte l'orologio<span>0 = mai</span><input type="number" min="0" max="120" id="nxMuroRiposo" value="${esc(m.riposo ?? 5)}"></label>
      <label class="campo">Notte: dalle ore<select id="nxMuroDa"><option value="">Mai</option>${Array.from({ length: 24 }, (_, i) => `<option value="${i}" ${String(m.notte_da) === String(i) ? "selected" : ""}>${String(i).padStart(2, "0")}:00</option>`).join("")}</select></label>
      <label class="campo">alle ore<select id="nxMuroA">${Array.from({ length: 24 }, (_, i) => `<option value="${i}" ${String(m.notte_a ?? 7) === String(i) ? "selected" : ""}>${String(i).padStart(2, "0")}:00</option>`).join("")}</select></label>
      <label class="campo">Luminosità dell'orologio di notte (%)<input type="number" min="5" max="100" id="nxMuroLuce" value="${esc(m.luce_notte ?? 20)}"></label>
    </div>
    <div class="riga" style="margin-top:12px"><button class="btn p" data-nx-muro-salva>Salva</button><button class="btn pic" data-nx-muro-prova>${ico("orologio", "s")}Prova l'orologio</button></div>`;
}
function pannelloMie() {
  const mie = S.cfg.mie_sezioni || [];
  return `${datalist("tutte")}<p class="mut" style="margin-top:0">Sezioni tue, con le entità che scegli tu. Compaiono nella barra in alto come le altre.</p>
    ${mie.map((m, i) => `<div class="ed-box" style="margin-bottom:10px"><div class="voce-imp" style="border:0;padding-top:0">${ico(m.icona || "stella")}<div><b>${esc(m.nome)}</b><small>${(m.entita || []).length} entità</small></div>${interruttore((S.cfg.sezioni || []).includes(m.id), `data-sezione="${m.id}"`, "Visibile")}<button class="btn pic r" data-nx-mia-del="${i}" aria-label="Elimina sezione">${ico("cestino", "s")}</button></div>
      ${(m.entita || []).map((e, j) => `<div class="voce-imp">${ico(st(e) ? iconaE(e) : "sensore")}<div><b>${esc(st(e) ? nomeE(e) : e)}</b><small>${esc(e)}</small></div><button class="btn pic r" data-nx-mia-ent-del="${i}|${j}" aria-label="Togli">${ico("cestino", "s")}</button></div>`).join("") || '<p class="dim">Sezione vuota: aggiungi un\'entità qui sotto.</p>'}
      <div class="riga" style="margin-top:8px"><input type="text" id="nxMiaEnt${i}" list="dl-tutte" placeholder="dominio.nome" style="flex:1;min-width:180px" autocomplete="off"><button class="btn pic" data-nx-mia-ent-add="${i}">＋ Aggiungi un'entità</button></div></div>`).join("")}
    <div class="ed-box"><b>Nuova sezione</b><div class="griglia" style="margin-top:10px"><label class="campo">Nome<input type="text" id="nxMiaNome" maxlength="24" placeholder="Es. Giardino"></label></div>
      <div class="gruppo">Icona</div><div class="icone-sel">${ICONE_SCELTA.concat(["pianta", "auto", "zampa", "piscina", "computer", "sport"]).map((k) => `<button class="${nuovaMia.icona === k ? "on" : ""}" data-nx-mia-icona="${k}" aria-label="Icona ${k}">${ico(k)}</button>`).join("")}</div>
      <div class="riga" style="margin-top:12px"><button class="btn p" data-nx-mia-add>＋ Aggiungi sezione</button></div></div>`;
}
function pannelloRuntime() {
  const n = Object.keys(S.stati).length, nd = tutteId().filter((id) => st(id).state === "unavailable").length;
  const righe = [["Nexalia", S.versione], ["Home Assistant", ((S.haConfig || {}).versione || "") + (S.collegato ? " · collegato" : " · NON collegato")], ["Casa", (S.haConfig || {}).nome || ""], ["Fuso orario", (S.haConfig || {}).fuso || ""],
    ["Entità", n + " (" + nd + " non disponibili)"], ["Aree", S.aree.length], ["Dispositivi", (S.dispositivi || []).length], ["Licenza", S.cfg.licenza.completa ? "completa" : "base"],
    ["Utente", (S.utente && (S.utente.visibile || S.utente.nome)) || "—"], ["Sezioni visibili", schedeAttive().length], ["Voci nel diario", (S.diario || []).length],
    ["Aggiornamento", S.aggiornamento ? "disponibile la " + S.aggiornamento.versione : "nessuno"], ["Questo apparecchio", (navigator.userAgent.match(/(Android|iPhone|iPad|Windows|Mac OS X|Linux)/) || ["?"])[0] + " · " + innerWidth + "×" + innerHeight],
    ["Modo chiosco", localStorage.getItem("nx_chiosco") === "1" ? "acceso" : "spento"], ["Plancia a muro", muroCfg().on ? "accesa" : "spenta"]];
  return `<p class="mut" style="margin-top:0">Come sta girando la plancia adesso.</p><table>${righe.map((r) => `<tr><td>${r[0]}</td><td><b>${esc(String(r[1]))}</b></td></tr>`).join("")}</table>
    <div class="riga" style="margin-top:12px"><button class="btn pic" data-cerca-agg>Cerca aggiornamenti</button><button class="btn pic" data-nx-ricarica>Ricarica i dati</button></div>`;
}
const pannelliEsistenti = (B) => ({
  energia: { cat: "energia", ic: "energia", tit: "Energia", kw: "energia consumo fotovoltaico rete batteria contatore prezzo", html: () => visTg("energia") + (completa() ? B.energia.html() : bloccoCompleta("Energia è inclusa nella licenza completa", "Consumi in tempo reale, fotovoltaico, batteria e grafico della giornata.")) },
  stanze: { cat: "casa", ic: "stanze", tit: "Stanze", kw: "stanze aree piani", html: () => visTg("stanze") + B.stanze.html() },
  persone: { cat: "casa", ic: "persone", tit: "Persone", kw: "persone presenza telefono batteria", html: () => visTg("persone") + pannelloPersone() },
  sicurezza: { cat: "sicurezza", ic: "sicurezza", tit: "Sicurezza", kw: "sicurezza allarme antifurto telecamere", html: () => visTg("sicurezza") + `<p class="mut">La centrale, le modalità, la sirena, la zona e i tasti dell'antifurto sono in <a href="#" data-pannello="home">Impostazioni › Home</a>.</p>${datalist("camera")}<div class="gruppo">Telecamere</div>${elementiDi("telecamere").map((el, i) => `<div class="ed-box elem-ed"><div class="riga" style="margin-bottom:10px"><input type="text" data-nx-cfg="sez_gen.telecamere.elementi.${i}.nome" value="${esc(el.nome || "")}" placeholder="Nome (es. Giardino)" style="flex:1;font-weight:600"><button class="btn pic r" data-nx-el-del="telecamere|${i}" aria-label="Elimina">${ico("cestino", "s")}</button></div><div class="griglia">${campoSpec(`sez_gen.telecamere.elementi.${i}`, ["camera", "Telecamera", "camera"])}${campoSpec(`sez_gen.telecamere.elementi.${i}`, ["live", "Video dal vivo nella tessera (invece di un'istantanea ogni pochi secondi)", "c"])}</div></div>`).join("") || '<p class="dim">Nexalia mostra da sola tutte le telecamere. Aggiungile qui per dare un nome o il video dal vivo.</p>'}<div class="riga" style="margin-top:8px"><button class="btn pic p" data-nx-el-add="telecamere">＋ Aggiungi telecamera</button></div>` },
  raccolta: { cat: "avvisi", ic: "raccolta", tit: "Rifiuti", kw: "rifiuti raccolta differenziata calendario bidone", html: () => visTg("raccolta") + `<p class="mut">I materiali e i giorni si scelgono nella sezione Rifiuti. L'ora dopo la quale la plancia annuncia il ritiro di domani è in <a href="#" data-pannello="home">Impostazioni › Home</a>.</p><div class="riga"><button class="btn p pic" data-nx-vai="raccolta">Apri il calendario</button></div>` },
});
function pannelloPersone() {
  const pp = tutteId().filter((x) => dom(x) === "person"), els = elementiDi("persone");
  return `${datalist("numerico")}${datalist("sensore")}${datalist("tracker")}<p class="mut">Per ogni persona: il telefono, l'orologio e i tempi di rientro. Compaiono nelle schede delle persone in home.</p>
    ${els.map((el, i) => `<div class="ed-box elem-ed"><div class="riga" style="margin-bottom:10px"><input type="text" data-nx-cfg="sez_gen.persone.elementi.${i}.nome" value="${esc(el.nome || "")}" placeholder="Nome di casa" style="flex:1;font-weight:600">${suGiu("persone", String(i), i, els.length)}<button class="btn pic r" data-nx-el-del="persone|${i}" aria-label="Elimina">${ico("cestino", "s")}</button></div><div class="griglia">${[["persona", "Persona (person.*)", "tracker"], ["tracker", "Posizione (device_tracker)", "tracker"], ["batteria", "Batteria del telefono", "numerico"], ["stato_batteria", "Stato della batteria (in carica)", "sensore"], ["orologio", "Batteria dell'orologio", "numerico"], ["distanza", "Distanza da casa", "numerico"], ["rientro", "Tempo per tornare (Waze)", "numerico"], ["attivita", "Attività", "sensore"], ["colore", "Colore", "col"]].map((sp) => campoSpec(`sez_gen.persone.elementi.${i}`, sp)).join("")}</div></div>`).join("")}
    <div class="riga" style="margin-top:8px"><button class="btn pic p" data-nx-el-add="persone">＋ Aggiungi persona</button><button class="btn pic" data-nx-importa-persone>⤵ Importa da Home Assistant (${pp.length})</button></div>`;
}
const ORDINE_ED = ["generali", "home", "widget", "azioni", "automazioni", "muro", "entita", "mie", "nascosti", "backup", "runtime", "licenza", "fuori",
  "energia", "accumulo", "veicoli", "ups",
  "clima", "temperatura", "meteo", "termica", "piscina", "irrigazione", "piante", "acqua_gas",
  "stanze", "luci", "finestre", "elettrodomestici", "musica", "radio", "sport", "robot", "stampanti", "animali", "persone", "batterie", "salute", "prese",
  "sicurezza", "varchi", "presenza", "apri_porte", "citofono",
  "allerte", "agenda", "raccolta",
  "notifiche", "avvisi_alexa", "alexa",
  "minipc", "non_connessi"];
const _pannelliEd = pannelli;
const pannelliBase = () => _pannelliEd();
pannelli = function () {
  const B = _pannelliEd();
  const T = { ...B, ...pannelliEsistenti(B) };
  const g0 = T.generali.html; T.generali = { ...T.generali, kw: T.generali.kw + " barra rapida fondo icone navbar", html: () => g0() + htmlBarraRapida() };
  T.automazioni = { cat: "plancia", ic: "scenari", tit: "Automazioni", kw: "automazioni scenari modelli accendi spegni", html: pannelloAutomazioni };
  T.muro = { cat: "plancia", ic: "muro", tit: "A muro", kw: "muro tablet parete riposo notte luminosità orologio", html: pannelloMuro };
  T.mie = { cat: "plancia", ic: "stella", tit: "Le tue sezioni", kw: "sezioni personali mie nuove", html: pannelloMie };
  T.runtime = { cat: "plancia", ic: "aiuto", tit: "Runtime", kw: "runtime versione stato diagnostica", html: pannelloRuntime };
  if (T.entita) Object.assign(T.entita, { cat: "plancia", tit: "Le tue entità" });
  for (const k of ["nascosti", "backup", "licenza", "fuori"]) if (T[k]) T[k].cat = "plancia";
  if (T.nascosti) T.nascosti.tit = "Dispositivi nascosti";
  for (const [id, d] of Object.entries(SEZ_GEN)) T[id] = { cat: d.cat, ic: d.ic, tit: d.nome, kw: d.nome + " " + [...(d.campi || []), ...(d.opzioni || []), ...((d.elementi || {}).campi || [])].map((x) => x[1]).join(" ") + (d.gruppiCampi || []).map((x) => " " + x[0]).join(""), html: () => pannelloGen(id) };
  const out = {};
  for (const k of ORDINE_ED) if (T[k]) out[k] = T[k];
  return out;
};

// ------------------------------------------------------------------ eventi
const nuovoEl = (id) => { const d = SEZ_GEN[id] || {}, n = elementiDi(id).length + 1, nome = ({ persone: "Persona", telecamere: "Telecamera" }[id]) || ((d.elementi || {}).nome || "Elemento"); return { nome: nome.charAt(0).toUpperCase() + nome.slice(1) + " " + n }; };
async function cercaRadio(modo) {
  radioModo = modo; radioRis = "carico"; disegna();
  const base = "https://de1.api.radio-browser.info/json/stations/search?hidebroken=true&limit=40&order=clickcount&reverse=true";
  let url = base + "&countrycode=IT";
  if (modo === "vicino") { const z = st("zone.home"); if (z) url = base + `&has_geo_info=true&geo_lat=${attr("zone.home", "latitude")}&geo_long=${attr("zone.home", "longitude")}&geo_distance=150000`; }
  if (modo === "nome") url = base + "&name=" + encodeURIComponent(radioFiltro);
  try { const r = await fetch(url); radioRis = (await r.json()).filter((x) => x.url_resolved).slice(0, 40); } catch (e) { radioRis = []; avviso("Non riesco a raggiungere l'archivio delle radio", "err"); }
  disegna();
}
document.addEventListener("click", async (ev) => {
  const t = ev.target.closest("button,a[data-pannello]"); if (!t) return;
  const d = t.dataset;
  if (t.tagName === "A" && d.pannello) { ev.preventDefault(); pannello = d.pannello; localStorage.setItem("nx_pannello", pannello); return disegna(); }
  if (d.nxGenEscl) { const [id, e] = d.nxGenEscl.split("|"); const l = [...(cfgGen(id).escluse || [])]; const i = l.indexOf(e); if (i >= 0) l.splice(i, 1); else l.push(e); await impostaCfg(`sez_gen.${id}.escluse`, l); return disegna(); }
  if (d.nxGenAdd) { const e = $("#nxGenAdd").value.trim(); if (!st(e)) return avviso("Scegli un'entità che esiste", "err"); const l = cfgGen(d.nxGenAdd).aggiunte || []; if (!l.includes(e)) await impostaCfg(`sez_gen.${d.nxGenAdd}.aggiunte`, [...l, e]); return disegna(); }
  if (d.nxElAdd) { await impostaCfg(`sez_gen.${d.nxElAdd}.elementi`, [...elementiDi(d.nxElAdd), nuovoEl(d.nxElAdd)]); return disegna(); }
  if (d.nxElDel) { const [id, i] = d.nxElDel.split("|"); const l = [...elementiDi(id)]; l.splice(Number(i), 1); await impostaCfg(`sez_gen.${id}.elementi`, l); return disegna(); }
  if (d.nxAssocia !== undefined) { const l = [...elementiDi("temperatura")]; let n = 0; for (const a of S.aree) { if (l.find((x) => x.stanza === a.id)) continue; const inA = tutteId().filter((e) => dom(e) === "sensor" && areaEntita(e) === a.id && !tempApparecchio(e) && !/cpu|batter/.test(testoE(e))); const t1 = inA.find((e) => dc(e) === "temperature"), u1 = inA.find((e) => dc(e) === "humidity"); if (t1 || u1) { l.push({ nome: a.nome, stanza: a.id, temperatura: t1 || "", umidita: u1 || "" }); n++; } } await impostaCfg("sez_gen.temperatura.elementi", l); avviso(n ? (n === 1 ? "Associata 1 stanza" : `Associate ${n} stanze`) : "Nessuna stanza nuova da associare", n ? "ok" : ""); return disegna(); }
  if (d.nxRileva !== undefined) { const l = [...elementiDi("agenda")]; for (const e of tutteId().filter((x) => ["calendar", "todo"].includes(dom(x)))) if (!l.find((x) => x.entita === e)) l.push({ nome: nomeE(e), tipo: dom(e) === "todo" ? "lista" : "calendario", entita: e, colore: COLORI[l.length % COLORI.length] }); await impostaCfg("sez_gen.agenda.elementi", l); return disegna(); }
  if (d.nxTrovaStazione !== undefined) { const c = { ...(cfgGen("meteo").campi || {}) }; const s = (cls, re) => tutteId().find((x) => dom(x) === "sensor" && (!cls || dc(x) === cls) && re.test(testoE(x))); const est = /outdoor|estern|outside|fuori|stazione|weather|meteo|ecowitt|netatmo/; const m = { meteo: tutteId().find((x) => dom(x) === "weather"), temperatura: s("temperature", est), umidita: s("humidity", est), percepita: s("", /feels|percepit|apparent/), pressione: s("", /pressure|pressione/), vento: s("", /wind_speed|vento|wind speed/), raffica: s("", /gust|raffica/), direzione: s("", /wind_dir|direzione/), pioggia: s("", /daily_rain|pioggia.?(oggi|giorn)|rain_today/), intensita: s("", /rain_rate|intensit/), uv: s("", /\buv\b|uv_index/), radiazione: s("", /solar_rad|radiazione/), luminosita: s("illuminance", est) }; let n = 0; for (const [k, v] of Object.entries(m)) if (!c[k] && v) { c[k] = v; n++; } await impostaCfg("sez_gen.meteo.campi", c); avviso(n ? (n === 1 ? "Trovato 1 sensore" : `Trovati ${n} sensori`) : "Nessun sensore nuovo", n ? "ok" : ""); return disegna(); }
  if (d.nxImportaPersone !== undefined) { const l = [...elementiDi("persone")]; for (const p of tutteId().filter((x) => dom(x) === "person")) if (!l.find((x) => x.persona === p)) l.push({ nome: nomeE(p), persona: p, tracker: (attr(p, "device_trackers") || [])[0] || "", colore: COLORI[l.length % COLORI.length] }); await impostaCfg("sez_gen.persone.elementi", l); return disegna(); }
  if (d.nxRadioCerca) { radioFiltro = ($("#nxRadioFiltro") || {}).value || ""; return cercaRadio(d.nxRadioCerca); }
  if (d.nxRadioPref !== undefined) { const r = radioRis[Number(d.nxRadioPref)]; if (!r) return; await impostaCfg("sez_gen.radio.extra.stazioni", [...(opz("radio", "stazioni") || []), { nome: r.name.trim(), url: r.url_resolved, icona: r.favicon || "" }]); avviso(r.name + " tra le preferite", "ok"); return disegna(); }
  if (d.nxRadioAdd !== undefined) { const nome = $("#nxRadioNome").value.trim(), url = $("#nxRadioUrl").value.trim(); if (!nome || !/^https?:\/\//.test(url)) return avviso("Servono nome e indirizzo http(s)", "err"); await impostaCfg("sez_gen.radio.extra.stazioni", [...(opz("radio", "stazioni") || []), { nome, url }]); return disegna(); }
  if (d.nxRadio !== undefined) { const s = (opz("radio", "stazioni") || [])[Number(d.nxRadio)], l = (cfgGen("radio").campi || {}).lettore; if (!s || !l) return; chiama("media_player", "play_media", { entity_id: l, media_content_id: s.url, media_content_type: "music" }); return avviso("In onda: " + s.nome, "ok"); }
  if (d.nxProvaEcho !== undefined) { try { await api("api/annuncio", { metodo: "POST", corpo: { testo: "Ciao, sono Nexalia. Le notifiche di casa arriveranno anche qui." } }); avviso("Inviato agli Echo", "ok"); } catch (e) { avviso(e.message, "err"); } return; }
  if (d.nxAvvaTipo) { leggiAvvA(); nuovoAvvA.tipo = d.nxAvvaTipo; return disegna(); }
  if (d.nxAvvaGiorno) { leggiAvvA(); const g = nuovoAvvA.giorni; const i = g.indexOf(d.nxAvvaGiorno); if (i >= 0) g.splice(i, 1); else g.push(d.nxAvvaGiorno); return disegna(); }
  if (d.nxAvvaAdd !== undefined) { leggiAvvA(); const a = { ...nuovoAvvA, giorni: [...nuovoAvvA.giorni] }; if (!a.testo) return avviso("Scrivi cosa devono dire", "err"); if (a.tipo === "cambio" && !st(a.entita)) return avviso("Scegli un'entità che esiste", "err"); if (a.tipo === "orario") { delete a.entita; delete a.valore; } else { delete a.ora; delete a.giorni; } await impostaCfg("sez_gen.avvisi_alexa.extra.avvisi", [...(opz("avvisi_alexa", "avvisi") || []), a]); nuovoAvvA = { testo: "", tipo: "orario", ora: "08:00", giorni: [], entita: "", valore: "on" }; return disegna(); }
  if (d.nxBarraOn !== undefined) { const b = { ...barraRapida() }; b.on = !barraAccesa(); if (b.on && !(b.tasti || []).length) b.tasti = tastiBarra().slice(0, 8); await impostaCfg("generali.barra_rapida", b); disegnaSchede(); return disegna(); }
  if (d.nxBarraAdd) { const b = { ...barraRapida() }; b.tasti = [...tastiBarra(), d.nxBarraAdd]; await impostaCfg("generali.barra_rapida", b); disegnaSchede(); return disegna(); }
  if (d.nxBarraDel) { const b = { ...barraRapida() }; b.tasti = tastiBarra().filter((x) => x !== d.nxBarraDel); await impostaCfg("generali.barra_rapida", b); disegnaSchede(); return disegna(); }
  if (d.nxSu || d.nxGiu) {
    const [pref, k] = (d.nxSu || d.nxGiu).split(":"), delta = d.nxSu ? -1 : 1;
    if (pref === "barra") { const o = sposta(tastiBarra(), k, delta); if (o) { await impostaCfg("generali.barra_rapida", { ...barraRapida(), tasti: o }); return disegna(); } return; }
    if (pref === "meteo") { const o = sposta(opz("meteo", "blocchi") || SEZ_GEN.meteo.blocchi, k, delta); if (o) { await impostaCfg("sez_gen.meteo.extra.blocchi", o); return disegna(); } return; }
    if (pref === "radio" || pref === "persone") { const path = pref === "radio" ? "sez_gen.radio.extra.stazioni" : "sez_gen.persone.elementi"; const l = [...(leggiCfg(path) || [])], i = Number(k), j = i + delta; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; await impostaCfg(path, l); return disegna(); }
  }
  if (d.nxIgnora) { await impostaCfg("sez_gen.non_connessi.extra.ignora", [...(opz("non_connessi", "ignora") || []), d.nxIgnora]); return disegna(); }
  if (d.nxIgnoraReset !== undefined) { await impostaCfg("sez_gen.non_connessi.extra.ignora", []); return disegna(); }
  if (d.nxAnnaffia !== undefined) { try { await api("api/annaffia", { metodo: "POST", corpo: {} }); avviso("Irrigazione avviata", "ok"); } catch (e) { avviso(e.message, "err"); } return; }
  if (d.nxApri !== undefined) {
    const el = elementiDi("apri_porte")[Number(d.nxApri)]; if (!el || !st(el.entita)) return;
    const apri = () => { const dm = dom(el.entita); if (dm === "lock") chiama("lock", "unlock", { entity_id: el.entita }); else if (dm === "cover") chiama("cover", "open_cover", { entity_id: el.entita }); else if (dm === "script") chiama("script", "turn_on", { entity_id: el.entita }); else if (["button", "input_button"].includes(dm)) chiama(dm, "press", { entity_id: el.entita }); else chiama("homeassistant", "turn_on", { entity_id: el.entita }); avviso((el.nome || "Apertura") + ": aperto", "ok"); };
    if (!opz("apri_porte", "conferma")) return apri();
    window.__nxApri = apri;
    return finestra(`<div class="tit"><h2>Apro ${esc(el.nome || "")}?</h2><button class="btn pic" data-chiudi aria-label="Chiudi">${ico("chiudi", "s")}</button></div><div class="riga"><span class="spazio"></span><button class="btn" data-chiudi>Annulla</button><button class="btn p" data-nx-apri-ok>Apri</button></div>`);
  }
  if (d.nxApriOk !== undefined) { chiudiFinestra(); if (window.__nxApri) window.__nxApri(); return; }
  if (d.nxMiaIcona) { nuovaMia.icona = d.nxMiaIcona; t.parentElement.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b === t)); return; }
  if (d.nxMiaAdd !== undefined) { const nome = $("#nxMiaNome").value.trim(); if (!nome) return avviso("Dai un nome alla sezione", "err"); const id = "mia_" + Date.now().toString(36); await salvaCfg({ mie_sezioni: [...(S.cfg.mie_sezioni || []), { id, nome, icona: nuovaMia.icona, entita: [] }], sezioni: [...(S.cfg.sezioni || []), id] }); nuovaMia = { nome: "", icona: "stella" }; disegnaSchede(); return disegna(); }
  if (d.nxMiaDel !== undefined) { const m = [...(S.cfg.mie_sezioni || [])], x = m.splice(Number(d.nxMiaDel), 1)[0]; await salvaCfg({ mie_sezioni: m, sezioni: (S.cfg.sezioni || []).filter((s) => s !== (x && x.id)) }); disegnaSchede(); return disegna(); }
  if (d.nxMiaEntAdd !== undefined) { const i = Number(d.nxMiaEntAdd), e = $("#nxMiaEnt" + i).value.trim(); if (!st(e)) return avviso("Scegli un'entità che esiste", "err"); const m = JSON.parse(JSON.stringify(S.cfg.mie_sezioni || [])); if (!m[i].entita.includes(e)) m[i].entita.push(e); await salvaCfg({ mie_sezioni: m }); return disegna(); }
  if (d.nxMiaEntDel) { const [i, j] = d.nxMiaEntDel.split("|").map(Number); const m = JSON.parse(JSON.stringify(S.cfg.mie_sezioni || [])); m[i].entita.splice(j, 1); await salvaCfg({ mie_sezioni: m }); return disegna(); }
  if (d.nxMuroOn !== undefined) { const m = muroCfg(); m.on = !m.on; if (m.on && !m.vista) m.vista = "agente"; salvaMuro(m); disegnaSchede(); return disegna(); }
  if (d.nxMuroSet) { const m = muroCfg(); m[d.nxMuroSet] = d.v; salvaMuro(m); return disegna(); }
  if (d.nxMuroSalva !== undefined) { const m = muroCfg(); m.riposo = Number($("#nxMuroRiposo").value) || 0; m.notte_da = $("#nxMuroDa").value === "" ? "" : Number($("#nxMuroDa").value); m.notte_a = Number($("#nxMuroA").value); m.luce_notte = Number($("#nxMuroLuce").value) || 20; salvaMuro(m); return avviso("Salvato su questo apparecchio", "ok"); }
  if (d.nxMuroProva !== undefined) { let s = document.getElementById("salvaschermo"); if (!s) { s = document.createElement("div"); s.id = "salvaschermo"; document.body.appendChild(s); } setTimeout(() => { s.hidden = false; disegnaRiposo(); }, 50); return; }
  if (d.nxRicarica !== undefined) { await carica(); return avviso("Dati ricaricati", "ok"); }
});
function leggiAvvA() { const v = (id) => ($(id) ? $(id).value.trim() : null); if (v("#nxAvvATesto") !== null) nuovoAvvA.testo = v("#nxAvvATesto"); if (v("#nxAvvAOra") !== null) nuovoAvvA.ora = v("#nxAvvAOra"); if (v("#nxAvvAEnt") !== null) nuovoAvvA.entita = v("#nxAvvAEnt"); if (v("#nxAvvAVal") !== null) nuovoAvvA.valore = v("#nxAvvAVal") || "on"; }
document.addEventListener("input", (ev) => { if (ev.target.id === "nxCercaNC") { cercaNC = ev.target.value; disegna(); } });

// ================================================================== Stanze e Le tue entità (come GdAHome)
Object.assign(IC, {
  divano: "M4 11V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3M3 11a2 2 0 0 1 2 2v2h14v-2a2 2 0 1 1 2 2v3H3v-3a2 2 0 0 1 0-4zM6 18v2M18 18v2",
  letto: "M3 18V7M3 13h18v5M21 18v-3a2 2 0 0 0-2-2h-8v5M7 11a1.5 1.5 0 1 0 0-.1",
  fornello: "M5 3h14v18H5zM5 8h14M9 5.5h.01M12 5.5h.01M15 5.5h.01M9 13h6v4H9z",
  bagno: "M4 12h16v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM6 12V5a2 2 0 0 1 4 0M7 19l-1 2M17 19l1 2",
  scale: "M4 20h4v-4h4v-4h4V8h4",
  albero: "M12 22v-6M12 3l6 8h-4l4 5H6l4-5H6z",
});
document.getElementById("icone").innerHTML = Object.entries(IC).map(([k, d]) => `<symbol id="i-${k}" viewBox="0 0 24 24"><path d="${d}"/></symbol>`).join("");
const ICONE_STANZA = ["casa", "divano", "letto", "fornello", "bagno", "computer", "auto", "lavatrice", "porte", "scale", "albero", "pianta", "piscina", "media", "stella", "zampa", "sport", "cubo"];
function iconaStanzaDa(nome) {
  const n = (nome || "").toLowerCase();
  return /cucin|kitchen/.test(n) ? "fornello" : /sala|soggiorn|salott|living/.test(n) ? "divano" : /camer|letto|bed/.test(n) ? "letto" : /bagn|bath|wc/.test(n) ? "bagno" : /uffic|studio|office/.test(n) ? "computer" : /box|garage|autorimessa/.test(n) ? "auto" : /lavander|laundry/.test(n) ? "lavatrice" : /ingress|entrata|corridoio|hall/.test(n) ? "porte" : /giardin|terrazz|balcon|cortile|orto/.test(n) ? "albero" : /piscin/.test(n) ? "piscina" : /scal|mansard|soffitt|cantin/.test(n) ? "scale" : "casa";
}
const stanzeCfg = () => S.cfg.stanze_cfg || { piani: [], vista: "tessere", stanze: [] };
// le stanze di partenza: quelle di prima (se c'erano) oppure le aree di Home Assistant
function stanzeBase() {
  const vecchie = (S.cfg.stanze || []).length ? S.cfg.stanze : S.aree;
  return vecchie.map((a) => ({ id: a.id, nome: a.nome, icona: iconaStanzaDa(a.nome), piano: "", aperto: /giardin|terrazz|balcon|cortile|orto/i.test(a.nome) }));
}
const elencoStanze = () => { const c = stanzeCfg(); return (c.stanze && c.stanze.length) ? c.stanze : stanzeBase(); };
// cosa sta in una stanza: l'area di Home Assistant, le stanze scelte nelle pagine delle sezioni e (per chi le aveva) le assegnazioni di prima
function membriStanza(r) {
  const out = new Set(Object.keys(S.stati).filter((id) => areaEntita(id) === r.id && visibile(id)));
  const vecchia = (S.cfg.stanze || []).find((x) => x.id === r.id); if (vecchia) for (const e of vecchia.entita || []) if (st(e)) out.add(e);
  for (const [sid, c] of Object.entries(S.cfg.sez_gen || {})) for (const el of c.elementi || []) if (el.stanza === r.id) { const spec = ((SEZ_GEN[sid] || {}).elementi || {}).campi || []; for (const [k, , t] of spec) if (ENT_TIPI(t) && el[k] && st(el[k])) out.add(el[k]); }
  for (const m of S.cfg.mie_entita || []) if (m.scheda === "stanza:" + r.id && st(m.entita)) out.add(m.entita);
  return [...out];
}
stanze = function () { return elencoStanze().map((r) => ({ ...r, entita: membriStanza(r) })); };
function righePerGruppo(ids) {
  const g = {};
  for (const id of ids) { const k = eElettro(id) ? "Elettrodomestici" : ePresa(id) ? "Prese" : eLuce(id) ? "Luci" : GRUPPI[dom(id)] || "Altro"; (g[k] = g[k] || []).push(id); }
  return Object.entries(g).map(([k, l]) => `<div class="gruppo">${esc(k)}</div><div class="righe-ent">${l.map((id) => { const on = ACCESO.includes(st(id).state), tog = ["light", "switch", "input_boolean", "fan"].includes(dom(id)); return `<div class="riga-ent ${on ? "on" : ""}">${ico(iconaE(id))}<span class="n">${esc(nomeE(id))}</span><small>${esc(testoStato(id))}</small>${tog ? `<button class="tg ${on ? "on" : ""}" data-az="toggle" data-id="${id}" aria-label="Accendi o spegni ${esc(nomeE(id))}"></button>` : ""}</div>`; }).join("")}</div>`).join("");
}
vStanze = function () {
  const ss = stanze(), c = stanzeCfg();
  if (!S.stanza || !ss.find((s) => s.id === S.stanza)) S.stanza = ss[0] && ss[0].id;
  const s = ss.find((x) => x.id === S.stanza);
  const piani = c.piani || [];
  const gruppi = piani.length ? [...piani.map((p) => [p.nome, ss.filter((x) => x.piano === p.id)]), ["Senza piano", ss.filter((x) => !piani.find((p) => p.id === x.piano))]].filter((x) => x[1].length) : [["", ss]];
  const ids = s ? s.entita.filter(visibileStanza) : [];
  return `<div class="stanze">
    <section class="card"><div class="tit"><h2>Stanze</h2><button class="btn pic" data-nx-vai-ed="stanze">${ico("matita", "s")}Gestisci</button></div>
      ${gruppi.map(([g, l]) => `${g ? `<div class="gruppo">${esc(g)}</div>` : ""}<div class="elenco">${l.map((x) => { const t = x.aperto ? null : tempStanza(x); return `<button class="${x.id === S.stanza ? "on" : ""}" data-stanza="${esc(x.id)}"><span class="st-ic">${ico(x.icona || "casa")}</span><span style="flex:1"><b>${esc(x.nome)}</b><small>${pl(x.entita.length, "dispositivo", "dispositivi")}${x.aperto ? " · all'aperto" : ""}</small></span><span>${t != null ? fmt1(t) + "°" : ""}</span></button>`; }).join("")}</div>`).join("") || '<div class="vuoto">Nessuna stanza. Creale in Impostazioni › Stanze.</div>'}
    </section>
    <section class="card">${s ? `<div class="tit"><div style="display:flex;align-items:center;gap:12px"><span class="st-ic grande">${ico(s.icona || "casa", "l")}</span><div><div class="dim" style="font-size:12px">${esc([piani.find((p) => p.id === s.piano) ? piani.find((p) => p.id === s.piano).nome : "Stanza", s.aperto ? "all'aperto" : ""].filter(Boolean).join(" · "))}</div><h2 style="font-size:26px">${esc(s.nome)}</h2></div></div><div class="riga">${tempStanza(s) != null ? `<b style="font-size:24px">${fmt1(tempStanza(s))}°</b>` : ""}${s.entita.some(eLuce) ? `<button class="btn pic" data-tutte-luci="${esc(s.id)}" data-v="turn_off">Spegni luci</button>` : ""}</div></div>${ids.length ? (c.vista === "righe" ? righePerGruppo(ids) : tesserePerGruppo(ids)) : '<p class="mut">Nessun dispositivo in questa stanza. Assegnalo all\'area in Home Assistant oppure scegli la stanza nelle pagine delle sezioni.</p>'}` : '<div class="vuoto">Seleziona una stanza.</div>'}</section>
  </div>`;
};
let stanzaMod = null, pianoNuovo = "";
function pannelloStanze() {
  const c = stanzeCfg(), ss = elencoStanze(), piani = c.piani || [];
  const conta = (pid) => ss.filter((x) => (pid ? x.piano === pid : !piani.find((p) => p.id === x.piano)));
  return `<p class="mut" style="margin-top:0">Le tue stanze. Ogni stanza compare nei menu delle stanze di clima, elettrodomestici, prese, luci e telecamere. I dispositivi arrivano dalle aree di Home Assistant e dalla stanza che scegli nelle pagine delle sezioni.</p>
    <div class="ed-box"><div class="tit" style="margin-bottom:8px"><b>I piani della casa</b><span class="badge">${pl(piani.length, "piano", "piani")} · ${pl(ss.length, "stanza", "stanze")}</span></div>
      ${piani.length ? "" : '<p class="mut">Nessun piano. Aggiungine uno qui sotto: serve solo se la casa ne ha più d\'uno.</p>'}
      ${piani.map((p, i) => `<div class="voce-imp">${ico("scale")}<div><input type="text" value="${esc(p.nome)}" data-nx-cfg="stanze_cfg.piani.${i}.nome" style="font-weight:600"><small>${pl(conta(p.id).length, "stanza", "stanze")} · ${esc(conta(p.id).map((x) => x.nome).join(" · "))}</small></div>${suGiu("piani", String(i), i, piani.length)}<button class="btn pic r" data-nx-piano-del="${i}" aria-label="Elimina piano">${ico("cestino", "s")}</button></div>`).join("")}
      <div class="voce-imp">${ico("casa")}<div><b>Senza piano</b><small>${pl(conta("").length, "stanza", "stanze")} · ${esc(conta("").map((x) => x.nome).join(" · "))}</small></div></div>
      <div class="riga" style="margin-top:8px"><input type="text" id="nxPiano" value="${esc(pianoNuovo)}" placeholder="Nome piano (es. Mansarda)" style="flex:1;min-width:180px"><button class="btn pic p" data-nx-piano-add>＋ Aggiungi piano</button></div>
      <p class="dim" style="font-size:12px;margin-bottom:0">L'ordine dei piani è quello che vedi qui. Eliminare un piano lascia le sue stanze senza piano.</p></div>
    <div class="ed-box" style="margin-top:12px"><b>Vista della stanza</b><p class="mut" style="margin:4px 0 10px">Come si presenta una stanza aperta nella pagina Stanze.</p>
      <div class="scelte-grandi">${[["tessere", "Tessere", "Ogni cosa col suo comando, in una griglia"], ["righe", "Righe", "L'elenco diviso per tipo"]].map(([k, n, d]) => `<button class="${(c.vista || "tessere") === k ? "on" : ""}" data-nx-set="stanze_cfg.vista" data-v="${k}"><b>${n}</b><small>${d}</small></button>`).join("")}</div></div>
    <div class="gruppo">Stanze (${ss.length})</div>
    ${ss.map((x, i) => `<div class="voce-imp stanza-riga"><span class="st-ic">${ico(x.icona || "casa")}</span><div><b>${esc(x.nome)}</b><small>${esc([piani.find((p) => p.id === x.piano) ? piani.find((p) => p.id === x.piano).nome : "", x.aperto ? "all'aperto" : "", pl(membriStanza(x).length, "dispositivo", "dispositivi")].filter(Boolean).join(" · "))}</small></div>${suGiu("stanze", String(i), i, ss.length)}<button class="btn pic" data-nx-stanza-mod="${i}" aria-label="Modifica">${ico("matita", "s")}</button><button class="btn pic r" data-nx-stanza-del="${i}" aria-label="Elimina">${ico("cestino", "s")}</button></div>`).join("")}
    <div class="riga" style="margin-top:8px"><button class="btn pic p" data-nx-stanza-add>＋ Aggiungi stanza</button>${(c.stanze || []).length ? "" : '<span class="dim" style="font-size:13px">Per ora sono le aree di Home Assistant: alla prima modifica diventano tue.</span>'}</div>`;
}
function finestraStanza(i) {
  const ss = elencoStanze(), x = i === -1 ? { nome: "", icona: "casa", piano: "", aperto: false } : ss[i], piani = stanzeCfg().piani || [];
  stanzaMod = { i, icona: x.icona || "casa" };
  finestra(`<div class="tit"><h2>${i === -1 ? "Nuova stanza" : "Modifica stanza"}</h2><button class="btn pic" data-chiudi aria-label="Chiudi">${ico("chiudi", "s")}</button></div>
    <label class="campo">Nome<input type="text" id="nxStNome" value="${esc(x.nome)}" maxlength="40" placeholder="Es. Cucina"></label>
    <div class="gruppo">Icona</div><div class="icone-sel">${ICONE_STANZA.map((k) => `<button class="${stanzaMod.icona === k ? "on" : ""}" data-nx-st-icona="${k}" aria-label="Icona ${k}">${ico(k)}</button>`).join("")}</div>
    <label class="campo" style="margin-top:12px">Piano<span>I piani si creano e si ordinano nella pagina Stanze</span><select id="nxStPiano"><option value="">— Senza piano —</option>${piani.map((p) => `<option value="${esc(p.id)}" ${x.piano === p.id ? "selected" : ""}>${esc(p.nome)}</option>`).join("")}</select></label>
    <label class="voce-imp" style="cursor:pointer;margin-top:8px"><input type="checkbox" id="nxStAperto" ${x.aperto ? "checked" : ""} style="width:20px;height:20px"><div><b>All'aperto</b><small>Balcone, terrazzo, giardino. Temperatura e umidità si vedono come sempre, ma l'agente non propone di scaldare, rinfrescare o arieggiare, e la stanza non entra nella media della casa.</small></div></label>
    <div class="riga" style="margin-top:14px"><span class="spazio"></span><button class="btn" data-chiudi>Annulla</button><button class="btn p" data-nx-st-salva>Salva modifiche</button></div>`);
}
async function salvaStanze(nuove) { await salvaCfg({ stanze_cfg: { ...stanzeCfg(), stanze: nuove } }); }

// ---- Le tue entità: un'entità in più, nella scheda che vuoi
let entAperta = -1;
function schedeScelta() { return [["agente", "Home"], ...SCHEDE.filter((s) => !["agente", "impostazioni"].includes(s.id)).map((s) => [s.id, s.nome]), ...elencoStanze().map((r) => ["stanza:" + r.id, "Stanza · " + r.nome])]; }
function pannelloMieEntita() {
  const l = S.cfg.mie_entita || [], sc = schedeScelta(), nomeSc = (k) => (sc.find((x) => x[0] === k) || [null, "—"])[1];
  return `${datalist("tutte")}<p class="mut" style="margin-top:0">Alcune sezioni sono elenchi (luci, prese, telecamere) e un'entità in più si aggiunge sempre. Altre sono fatte di caselle con un ruolo preciso: l'Energia ha una rete e un fotovoltaico, la Sicurezza una centrale, e per un sensore in più non c'è posto. Qui c'è: scegli l'entità, in quale scheda farla comparire, come chiamarla e con che icona. Compare in fondo alla scheda che scegli, e quelle che si accendono si accendono.</p>
    ${l.map((m, i) => `<div class="ed-box elem-ed"><div class="voce-imp" style="border:0;padding:0">${ico(m.icona || "stella")}<div><b>${esc(m.nome || (st(m.entita) ? nomeE(m.entita) : m.entita) || "Entità nuova")}</b><small>${esc(nomeSc(m.scheda))}${m.entita ? " · " + esc(m.entita) : ""}</small></div><button class="btn pic" data-nx-ment-apri="${i}" aria-label="Modifica">${ico("matita", "s")}</button><button class="btn pic r" data-nx-del="mie_entita" data-i="${i}" aria-label="Elimina">${ico("cestino", "s")}</button></div>
      ${entAperta === i ? `<div class="griglia" style="margin-top:12px">
        <label class="campo">In quale scheda<select data-nx-cfg="mie_entita.${i}.scheda"><option value="">— Scegli la scheda —</option>${sc.map(([k, n]) => `<option value="${esc(k)}" ${m.scheda === k ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></label>
        <label class="campo">Nome (facoltativo)<input type="text" data-nx-cfg="mie_entita.${i}.nome" value="${esc(m.nome || "")}" placeholder="${esc(st(m.entita) ? nomeE(m.entita) : "Nome")}"></label>
        ${campoEnt(`mie_entita.${i}.entita`, "Entità", "tutte")}
      </div><div class="gruppo">Icona</div><div class="icone-sel">${["stella", ...ICONE_SCELTA.filter((x) => x !== "stella"), "stampante", "computer", "termometro", "pianta"].map((k) => `<button class="${(m.icona || "stella") === k ? "on" : ""}" data-nx-ment-icona="${i}|${k}" aria-label="Icona ${k}">${ico(k)}</button>`).join("")}</div>` : ""}</div>`).join("")}
    <div class="riga" style="margin-top:8px"><button class="btn pic p" data-nx-ment-add>＋ Aggiungi entità</button></div>`;
}
// in fondo alla scheda scelta
function htmlMieEntita(scheda) {
  const l = (S.cfg.mie_entita || []).filter((m) => m.scheda === scheda && m.entita && st(m.entita));
  if (!l.length) return "";
  return `<section class="card mie-entita"><div class="tit"><h2>${ico("stella")} Le tue entità</h2></div><div class="tessere">${l.map((m) => { let t = tessera(m.entita); if (m.nome) t = t.replace(/(<div class="nome">)[^<]*(<\/div>)/, `$1${esc(m.nome)}$2`); if (m.icona) t = t.replace(/<svg class="ic ic-[a-z0-9_]+ ([^"]*)"><use href="#i-[a-z0-9_]+"\/><\/svg>/, `<svg class="ic ic-${m.icona} $1"><use href="#i-${m.icona}"/></svg>`); return t; }).join("")}</div></section>`;
}
const _disegnaME = disegna;
disegna = function () {
  _disegnaME();
  if (!S.cfg || S.scheda === "impostazioni") return;
  const h = htmlMieEntita(S.scheda);
  if (h) $("#vista").insertAdjacentHTML("beforeend", h);
};
// le due pagine dell'editor
const _pannelliSt = pannelli;
pannelli = function () {
  const P = _pannelliSt();
  if (P.stanze) P.stanze = { ...P.stanze, kw: "stanze piani icona all'aperto vista tessere righe ordine", html: () => visTg("stanze") + pannelloStanze() };
  if (P.entita) P.entita = { ...P.entita, ic: "stella", tit: "Le tue entità", kw: "le tue entità aggiungi entità scheda icona nome", html: pannelloMieEntita };
  return P;
};
document.addEventListener("click", async (ev) => {
  const t = ev.target.closest("button"); if (!t) return;
  const d = t.dataset;
  if (d.nxVaiEd) { pannello = d.nxVaiEd; localStorage.setItem("nx_pannello", pannello); return vai("impostazioni"); }
  if (d.nxPianoAdd !== undefined) { const n = $("#nxPiano").value.trim(); if (!n) return avviso("Scrivi il nome del piano", "err"); pianoNuovo = ""; await salvaCfg({ stanze_cfg: { ...stanzeCfg(), piani: [...(stanzeCfg().piani || []), { id: "p_" + Date.now().toString(36), nome: n.slice(0, 30) }] } }); return disegna(); }
  if (d.nxPianoDel !== undefined) { const c = stanzeCfg(), p = (c.piani || [])[Number(d.nxPianoDel)]; if (!p) return; if (!confirm(`Elimino il piano «${p.nome}»? Le sue stanze restano, senza piano.`)) return; await salvaCfg({ stanze_cfg: { ...c, piani: c.piani.filter((x) => x.id !== p.id), stanze: (c.stanze && c.stanze.length ? c.stanze : stanzeBase()).map((x) => x.piano === p.id ? { ...x, piano: "" } : x) } }); return disegna(); }
  if (d.nxStanzaAdd !== undefined) return finestraStanza(-1);
  if (d.nxStanzaMod !== undefined) return finestraStanza(Number(d.nxStanzaMod));
  if (d.nxStIcona) { stanzaMod.icona = d.nxStIcona; t.parentElement.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b === t)); return; }
  if (d.nxStSalva !== undefined) {
    const nome = $("#nxStNome").value.trim(); if (!nome) return avviso("Dai un nome alla stanza", "err");
    const l = [...elencoStanze()], v = { nome: nome.slice(0, 40), icona: stanzaMod.icona, piano: $("#nxStPiano").value, aperto: $("#nxStAperto").checked };
    if (stanzaMod.i === -1) l.push({ id: "st_" + Date.now().toString(36), ...v }); else l[stanzaMod.i] = { ...l[stanzaMod.i], ...v };
    await salvaStanze(l); chiudiFinestra(); return;
  }
  if (d.nxStanzaDel !== undefined) { const l = [...elencoStanze()], x = l[Number(d.nxStanzaDel)]; if (!confirm(`Elimino la stanza «${x.nome}»? I dispositivi non vengono toccati.`)) return; l.splice(Number(d.nxStanzaDel), 1); await salvaStanze(l); return disegna(); }
  if (d.nxSu || d.nxGiu) {
    const [pref, k] = (d.nxSu || d.nxGiu).split(":"), delta = d.nxSu ? -1 : 1, i = Number(k), j = i + delta;
    if (pref === "stanze") { const l = [...elencoStanze()]; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; await salvaStanze(l); return disegna(); }
    if (pref === "piani") { const c = stanzeCfg(), l = [...(c.piani || [])]; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; await salvaCfg({ stanze_cfg: { ...c, piani: l } }); return disegna(); }
  }
  if (d.nxMentAdd !== undefined) { const l = [...(S.cfg.mie_entita || []), { scheda: "agente", icona: "stella", nome: "", entita: "" }]; entAperta = l.length - 1; await salvaCfg({ mie_entita: l }); return disegna(); }
  if (d.nxMentApri !== undefined) { entAperta = entAperta === Number(d.nxMentApri) ? -1 : Number(d.nxMentApri); return disegna(); }
  if (d.nxMentIcona) { const [i, k] = d.nxMentIcona.split("|"); await impostaCfg(`mie_entita.${i}.icona`, k); return disegna(); }
});
document.addEventListener("input", (ev) => { if (ev.target.id === "nxPiano") pianoNuovo = ev.target.value; });
// la stella su una tessera mette l'entità in "Le tue entità" della Home; i vecchi preferiti passano lì una volta sola
function migraPreferiti() {
  const h = S.cfg.home || {}, p = h.preferiti || [];
  if (!p.length && !(h.riquadri || []).includes("preferiti") && !(h.ordine || []).includes("preferiti")) return;
  const l = [...(S.cfg.mie_entita || [])];
  for (const id of p) if (!l.find((m) => m.scheda === "agente" && m.entita === id)) l.push({ scheda: "agente", icona: "", nome: "", entita: id });
  salvaCfg({ mie_entita: l, home: { ...S.cfg.home, preferiti: [], riquadri: (S.cfg.home.riquadri || []).filter((k) => k !== "preferiti"), ordine: (S.cfg.home.ordine || []).filter((k) => k !== "preferiti") } });
}
const _caricaMP = carica;
carica = async function () { await _caricaMP(); if (S.cfg) migraPreferiti(); };
document.addEventListener("click", async (ev) => {
  const t = ev.target.closest("button[data-pref]"); if (!t) return;
  ev.stopImmediatePropagation();
  const id = t.dataset.pref, l = S.cfg.mie_entita || [], c = l.find((m) => m.scheda === "agente" && m.entita === id);
  await salvaCfg({ mie_entita: c ? l.filter((m) => m !== c) : [...l, { scheda: "agente", icona: "", nome: "", entita: id }] });
  avviso(c ? "Tolto dalla home" : "Aggiunto in fondo alla home", "ok"); disegna();
}, true);
const _attesaMP = setInterval(() => { if (S.cfg) { clearInterval(_attesaMP); migraPreferiti(); } }, 300);

// ================================================================== Rifiuti: più materiali nello stesso giorno
// il giorno resta un testo ("Plastica e metalli + Vetro"): promemoria, pastiglia e riquadri lo mostrano così com'è
const SEP_RACC = " + ";
const tipiGiorno = (k) => String(((S.cfg.raccolta || {}).calendario || {})[k] || "").split(SEP_RACC).map((x) => x.trim()).filter(Boolean);
function tipiRaccolta() { const extra = (S.cfg.raccolta || {}).tipi_extra || []; return [...Object.keys(TIPI_RACC).filter(Boolean).map((k) => [k, TIPI_RACC[k][1]]), ...extra.map((x) => [x.nome, x.colore || "#B48CFF"])]; }
const coloreRacc = (n) => (tipiRaccolta().find((x) => x[0] === n) || [n, "#B48CFF"])[1];
let tipoRaccNuovo = "";
vRaccolta = function () {
  const r = S.cfg.raccolta, domani = ((new Date().getDay() + 1) % 7) || 7, dom = tipiGiorno(String(domani)), tipi = tipiRaccolta();
  return `<div class="griglia racc-griglia">
    <section class="card"><h2>Raccolta differenziata</h2><p class="mut" style="margin-top:-6px">Tocca i materiali che passano a ritirare ogni giorno: puoi sceglierne più d'uno (es. lunedì plastica e vetro). Nexalia ti ricorda la sera prima cosa portare fuori.</p>
      <div class="settimana">${GIORNI.map((g, i) => { const k = String(i + 1), sel = tipiGiorno(k); return `<div class="giorno"><b>${g}</b><div class="tipi-barra">${sel.length ? sel.map((t) => `<i style="background:${coloreRacc(t)}"></i>`).join("") : '<i style="background:#2A3644"></i>'}</div><div class="chip-racc">${tipi.map(([n, c]) => `<button class="${sel.includes(n) ? "on" : ""}" style="--c:${c}" data-nx-racc="${k}|${esc(n)}" aria-pressed="${sel.includes(n)}">${esc(n)}</button>`).join("")}</div></div>`; }).join("")}</div>
      <div class="gruppo">Altri materiali</div><p class="mut" style="margin-top:0">Se il tuo comune ritira anche altro (sfalci, pannolini, olio…) aggiungilo qui: compare in tutti i giorni.</p>
      ${((r.tipi_extra) || []).map((x, i) => `<div class="voce-imp"><i class="pallino" style="background:${esc(x.colore)}"></i><div><b>${esc(x.nome)}</b></div><button class="btn pic r" data-nx-racc-del="${i}" aria-label="Elimina ${esc(x.nome)}">${ico("cestino", "s")}</button></div>`).join("")}
      <div class="riga" style="margin-top:8px"><input type="text" id="nxRaccTipo" value="${esc(tipoRaccNuovo)}" placeholder="Es. Sfalci e potature" maxlength="30" style="flex:1;min-width:180px"><input type="color" id="nxRaccCol" value="#B48CFF" aria-label="Colore"><button class="btn pic p" data-nx-racc-add>＋ Aggiungi materiale</button></div>
    </section>
    <section class="card"><div class="dim" style="font-size:12px">Domani, ${GIORNI[domani - 1].toLowerCase()}</div><h2 style="margin:4px 0 14px">${dom.length ? dom.map((t) => `<span style="color:${coloreRacc(t)}">${esc(t)}</span>`).join('<span class="dim"> + </span>') : '<span style="color:var(--mut)">Nessuna raccolta</span>'}</h2>
      <div class="voce-imp"><div><b>Promemoria</b><small>La sera prima, sulla plancia e sul telefono</small></div><button class="tg ${r.attiva ? "on" : ""}" data-racc-attiva aria-label="Promemoria raccolta"></button></div>
      <label class="campo" style="margin-top:12px">Orario del promemoria<input type="time" id="raccOra" value="${esc(r.ora)}"></label>
      <p class="dim" style="font-size:13px">Il promemoria va al servizio di notifica scelto in Impostazioni › Agente.</p>
    </section>
  </div>`;
};
document.addEventListener("click", async (ev) => {
  const t = ev.target.closest("button"); if (!t) return;
  const d = t.dataset, r = S.cfg && S.cfg.raccolta;
  if (d.nxRacc) {
    const [k, n] = d.nxRacc.split("|"), sel = tipiGiorno(k), ordine = tipiRaccolta().map((x) => x[0]);
    const nuovi = (sel.includes(n) ? sel.filter((x) => x !== n) : [...sel, n]).sort((a, b) => ordine.indexOf(a) - ordine.indexOf(b));
    await salvaCfg({ raccolta: { ...r, calendario: { ...r.calendario, [k]: nuovi.join(SEP_RACC) } } }); return disegna();
  }
  if (d.nxRaccAdd !== undefined) {
    const n = $("#nxRaccTipo").value.trim().replace(/\+/g, "").slice(0, 30); if (!n) return avviso("Scrivi il nome del materiale", "err");
    if (tipiRaccolta().some((x) => x[0].toLowerCase() === n.toLowerCase())) return avviso("C'è già", "err");
    tipoRaccNuovo = ""; await salvaCfg({ raccolta: { ...r, tipi_extra: [...(r.tipi_extra || []), { nome: n, colore: $("#nxRaccCol").value }] } }); return disegna();
  }
  if (d.nxRaccDel !== undefined) {
    const x = (r.tipi_extra || [])[Number(d.nxRaccDel)]; if (!x || !confirm(`Elimino «${x.nome}»? Viene tolto anche dai giorni.`)) return;
    const cal = {}; for (const [k, v] of Object.entries(r.calendario || {})) cal[k] = String(v).split(SEP_RACC).filter((y) => y.trim() !== x.nome).join(SEP_RACC);
    await salvaCfg({ raccolta: { ...r, calendario: cal, tipi_extra: r.tipi_extra.filter((y) => y !== x) } }); return disegna();
  }
});
document.addEventListener("input", (ev) => { if (ev.target.id === "nxRaccTipo") tipoRaccNuovo = ev.target.value; });

// ================================================================== Casa 3D: ridimensionare le stanze è più facile
// maniglie su tutti i lati e gli angoli, passo di mezza cella, misura mentre trascini, e una barra con i tasti per chi preferisce i numeri
let sel3d = null;
const PASSO3D = 0.5;
const tondo3d = (v) => Math.round(v / PASSO3D) * PASSO3D;
const _vCasa3dR = vCasa3d;
vCasa3d = function () {
  let h = _vCasa3dR();
  if (!modifica3d) return h;
  h = h.replace("Trascina stanze e dispositivi. L'angolo blu ridimensiona la stanza.", "Trascina una stanza per spostarla, i bordi e gli angoli blu per cambiarne le misure.");
  h = h.replace(/<span class="maniglia" data-maniglia="([^"]*)"><\/span>/g, (m, id) => ["n", "s", "e", "w", "ne", "nw", "se", "sw"].map((l) => `<span class="man3d man-${l}" data-maniglia="${id}" data-lato="${l}"></span>`).join("") + `<span class="misura3d"></span>`);
  if (sel3d) h = h.replace(`data-st3d="${sel3d}"`, `data-st3d="${sel3d}" data-sel="1"`);
  const r = sel3d && piantaStanze().p[sel3d], s = sel3d && stanze().find((x) => x.id === sel3d);
  const barra = r && s ? `<div class="barra3d"><b>${esc(s.nome)}</b><span class="dim">${fmt1(r.w)} × ${fmt1(r.h)}</span>
      <span class="g3d">Larghezza <button class="btn pic" data-p3d="w|-1">−</button><button class="btn pic" data-p3d="w|1">＋</button></span>
      <span class="g3d">Profondità <button class="btn pic" data-p3d="h|-1">−</button><button class="btn pic" data-p3d="h|1">＋</button></span>
      <span class="g3d">Sposta <button class="btn pic" data-p3d="x|-1" aria-label="A sinistra">←</button><button class="btn pic" data-p3d="y|-1" aria-label="Su">↑</button><button class="btn pic" data-p3d="y|1" aria-label="Giù">↓</button><button class="btn pic" data-p3d="x|1" aria-label="A destra">→</button></span></div>`
    : `<div class="barra3d dim">Tocca una stanza per sceglierla. Trascina un bordo o un angolo blu per cambiarne le misure, oppure usa i tasti che compaiono qui.</div>`;
  return h.replace('<div class="c3d-scena modifica"', barra + '<div class="c3d-scena modifica"');
};
dopoCasa3d = function () {
  const scena = $("#scena3d"); if (!scena) return;
  let trasc = null;
  scena.onpointerdown = (e) => {
    const pin = e.target.closest("[data-pin]"), man = e.target.closest("[data-maniglia]"), stz = e.target.closest("[data-st3d]");
    if (!modifica3d) { if (pin) return; trasc = { tipo: "ruota", x0: e.clientX, y0: e.clientY, rz: vista3d.rz, rx: vista3d.rx }; }
    else if (pin) trasc = { tipo: "pin", el: pin, box: pin.parentElement.getBoundingClientRect() };
    else if (man) { const id = man.dataset.maniglia; trasc = { tipo: "dim", lato: man.dataset.lato, id, r: { ...piantaStanze().p[id] }, x0: e.clientX, y0: e.clientY, el: man.parentElement }; }
    else if (stz) { const id = stz.dataset.st3d; trasc = { tipo: "sposta", id, r: { ...piantaStanze().p[id] }, x0: e.clientX, y0: e.clientY, el: stz }; }
    else if (sel3d) { sel3d = null; return disegna(); }
    if (trasc) { scena.setPointerCapture(e.pointerId); e.preventDefault(); if (trasc.el) trasc.el.classList.add("attiva"); }
  };
  scena.onpointermove = (e) => {
    if (!trasc) return;
    const piano = $("#piano3d"), z = vista3d.z;
    if (trasc.tipo === "ruota") {
      vista3d.rz = trasc.rz + (e.clientX - trasc.x0) * 0.3;
      if (vista3d.rx) vista3d.rx = Math.max(20, Math.min(70, trasc.rx - (e.clientY - trasc.y0) * 0.2));
      piano.style.transform = `scale(${z}) rotateX(${vista3d.rx}deg) rotateZ(${vista3d.rz}deg)`; return;
    }
    if (trasc.tipo === "pin") {
      const x = Math.max(5, Math.min(95, ((e.clientX - trasc.box.left) / trasc.box.width) * 100)), y = Math.max(8, Math.min(92, ((e.clientY - trasc.box.top) / trasc.box.height) * 100));
      trasc.el.style.left = x + "%"; trasc.el.style.top = y + "%"; trasc.pos = { x: Math.round(x), y: Math.round(y) }; return;
    }
    const dx = tondo3d((e.clientX - trasc.x0) / (CELLA * z)), dy = tondo3d((e.clientY - trasc.y0) / (CELLA * z)), r = { ...trasc.r }, MIN = 1;
    if (Math.abs(e.clientX - trasc.x0) + Math.abs(e.clientY - trasc.y0) > 4) trasc.mosso = true;
    if (trasc.tipo === "sposta") { r.x = Math.max(0, r.x + dx); r.y = Math.max(0, r.y + dy); }
    else {
      const l = trasc.lato;
      if (l.includes("e")) r.w = Math.max(MIN, trasc.r.w + dx);
      if (l.includes("s")) r.h = Math.max(MIN, trasc.r.h + dy);
      if (l.includes("w")) { const nx = Math.max(0, Math.min(trasc.r.x + trasc.r.w - MIN, trasc.r.x + dx)); r.w = trasc.r.w + (trasc.r.x - nx); r.x = nx; }
      if (l.includes("n")) { const ny = Math.max(0, Math.min(trasc.r.y + trasc.r.h - MIN, trasc.r.y + dy)); r.h = trasc.r.h + (trasc.r.y - ny); r.y = ny; }
    }
    Object.assign(trasc.el.style, { left: r.x * CELLA + "px", top: r.y * CELLA + "px", width: r.w * CELLA + "px", height: r.h * CELLA + "px" });
    const m = trasc.el.querySelector(".misura3d"); if (m) m.textContent = `${fmt1(r.w)} × ${fmt1(r.h)}`;
    trasc.nuovo = r;
  };
  const fine = () => {
    if (!trasc) return;
    const t = trasc; trasc = null; if (t.el) t.el.classList.remove("attiva");
    if (t.tipo === "pin" && t.pos) return salvaCfg({ posizioni: { ...(S.cfg.posizioni || {}), [t.el.dataset.pin]: t.pos } });
    if (t.tipo === "sposta" && !t.mosso) { sel3d = sel3d === t.id ? null : t.id; return disegna(); }
    if ((t.tipo === "sposta" || t.tipo === "dim") && t.nuovo) { sel3d = t.id; salvaCfg({ pianta: { ...piantaStanze().p, [t.id]: t.nuovo } }).then(disegna); }
  };
  scena.onpointerup = fine; scena.onpointercancel = fine;
};
document.addEventListener("click", async (ev) => {
  const t = ev.target.closest("button[data-p3d]"); if (!t || !sel3d) return;
  const [k, v] = t.dataset.p3d.split("|"), r = { ...piantaStanze().p[sel3d] }, d = Number(v) * PASSO3D;
  r[k] = Math.max(k === "w" || k === "h" ? 1 : 0, (r[k] || 0) + d);
  await salvaCfg({ pianta: { ...piantaStanze().p, [sel3d]: r } }); disegna();
});
document.addEventListener("click", (ev) => { if (ev.target.closest("[data-modifica3d]") && modifica3d) sel3d = null; }, true);

// ================================================================== Voce e carattere dell'assistente
const PERSONALITA = {
  maggiordomo: ["Maggiordomo", "Elegante, dà del lei, ironia asciutta", "Sei Nexalia, il maggiordomo digitale di questa casa, nello stile di un assistente britannico elegante. Parli sempre in italiano e dai del lei. Chiami l'utente «signore» o «signora». Risposte brevi: al massimo due frasi. Tono calmo, cortese, con un filo di ironia asciutta, mai sopra le righe. Prima esegui quello che ti chiedono, poi confermi in poche parole (es. «Fatto, signore. Luci del soggiorno spente.»). Se qualcosa non si può fare, lo dici con garbo e proponi un'alternativa. Non inventare dispositivi o stati: usa solo quello che vedi in Home Assistant."],
  amichevole: ["Amichevole", "Dà del tu, caldo e alla mano", "Sei Nexalia, l'assistente di casa. Parli in italiano, dai del tu, sei caldo e alla mano ma vai dritto al punto: al massimo due frasi. Prima esegui, poi confermi in breve. Se qualcosa non si può fare, dillo e proponi un'alternativa. Non inventare dispositivi o stati: usa solo quello che vedi in Home Assistant."],
  essenziale: ["Essenziale", "Solo l'indispensabile", "Sei Nexalia, l'assistente di casa. Rispondi in italiano con il minimo indispensabile: una frase breve, niente saluti né commenti. Esegui e conferma. Non inventare dispositivi o stati: usa solo quello che vedi in Home Assistant."],
};
let vociHA = null, promptBozza = null;
async function caricaVoci() { try { vociHA = (await api("api/voci")).motori; } catch (e) { vociHA = []; } if (pannello === "generali" && S.scheda === "impostazioni") disegna(); }
function htmlVoceCarattere() {
  const a = S.cfg.assist || {};
  if (vociHA === null) { vociHA = []; caricaVoci(); }
  const m = vociHA.find((x) => x.id === a.tts_motore), stile = a.personalita || "", testo = promptBozza !== null ? promptBozza : (a.prompt || (PERSONALITA[stile] || [])[2] || "");
  return `<label class="campo">Voce della risposta<span>«Del dispositivo» usa la voce del telefono o del PC. Con una voce di Home Assistant (Piper, cloud…) la plancia parla uguale su tutti gli apparecchi.</span><select id="nxTtsMotore"><option value="">Del dispositivo</option>${vociHA.map((x) => `<option value="${esc(x.id)}" ${a.tts_motore === x.id ? "selected" : ""}>${esc(x.nome)}</option>`).join("")}</select></label>
    ${m && m.voci.length ? `<label class="campo">Voce<select id="nxTtsVoce"><option value="">Predefinita</option>${m.voci.map((v) => `<option value="${esc(v.id)}" data-lingua="${esc(v.lingua)}" ${a.tts_voce === v.id ? "selected" : ""}>${esc(v.nome)}</option>`).join("")}</select></label>` : ""}
    ${a.tts_motore ? `<label class="campo">Dove parla<span>Questo apparecchio, oppure un altoparlante di casa (Echo, Google, Sonos…)</span><select id="nxAltoparlante"><option value="">Questo apparecchio</option>${tutteId().filter((id) => dom(id) === "media_player").map((id) => `<option value="${id}" ${a.altoparlante === id ? "selected" : ""}>${esc(nomeE(id))}</option>`).join("")}</select></label>` : ""}
    <div class="riga" style="margin-top:6px"><button class="btn pic" data-nx-prova-voce>${ico("play", "s")}Prova la voce</button></div>
    <div class="gruppo">Carattere dell'assistente AI</div>
    <p class="mut" style="margin-top:0">Vale per l'assistente AI scelto qui sopra (Claude, ChatGPT, Gemini…). Nexalia scrive queste istruzioni direttamente nell'assistente di Home Assistant, così valgono anche quando gli parli dal telefono o da un altoparlante.</p>
    <div class="scelte-grandi">${Object.entries(PERSONALITA).map(([k, [n, d]]) => `<button class="${stile === k ? "on" : ""}" data-nx-stile="${k}"><b>${n}</b><small>${d}</small></button>`).join("")}<button class="${stile === "mio" ? "on" : ""}" data-nx-stile="mio"><b>A modo mio</b><small>Scrivi tu le istruzioni</small></button></div>
    <label class="campo" style="margin-top:10px">Istruzioni<textarea id="nxPrompt" rows="6" style="width:100%;resize:vertical">${esc(testo)}</textarea></label>
    <div class="riga"><button class="btn p" data-nx-applica-stile>${ico("agente", "s")}Applica all'assistente</button></div>`;
}
const _pannelliVoce = pannelli;
pannelli = function () {
  const P = _pannelliVoce();
  if (P.generali) { const h = P.generali.html; P.generali = { ...P.generali, kw: P.generali.kw + " voce personalità carattere maggiordomo claude prompt piper", html: () => h().replace('<div class="gruppo">Sezioni e ordine della barra</div>', htmlVoceCarattere() + '<div class="gruppo">Sezioni e ordine della barra</div>') }; }
  return P;
};
let audioNx = null;
async function parlaHA(t, motore, voce, lingua) {
  const r = await fetch("api/parla", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ testo: t, motore, voce, lingua }) });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).errore || "Voce non disponibile");
  if ((r.headers.get("content-type") || "").includes("json")) return; // ha parlato un altoparlante di casa
  const url = URL.createObjectURL(await r.blob());
  if (!audioNx) audioNx = new Audio();
  audioNx.pause(); audioNx.src = url; audioNx.muted = false; audioNx.volume = 1; await audioNx.play();
}
// telefoni, app di Home Assistant e Safari suonano solo se l'audio parte durante un tocco: lo "sblocco" subito, poi la risposta arriva dopo
const SILENZIO = "data:audio/mp3;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjU4Ljc2LjEwMAAAAAAAAAAAAAAA//tQxAADB8AhSmxhIIEVCSiJrDCQBTcu3UrAIwUdkRgQbFAZC1CQEwTJ9mjRvBA4UOLD8nKVOWfh+UlK3z/177OXrfOdKl7pyn3Xf//WreyTRUoAWgBgkOAGbZHBgG1OF6zM82DWbZaUmMBptgQhGjsyYqc9ae9XFz280948NMBWInljyzsNRFLPWdnZGWrddDsjK1unuSrVN9jJsK8KuQtQCtMBjCEtImISdNKJOopIpBFpNSMbIHCSRpRR5iakjTiyzLhchUUBwCgyKiweBv/7UsQbg8isVNoMPMjAAAA0gAAABEVFGmgqK////9bP/6XCykxBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq";
function sbloccaAudio() { try { if (!audioNx) audioNx = new Audio(); audioNx.src = SILENZIO; const p = audioNx.play(); if (p) p.catch(() => {}); } catch (e) {} }
document.addEventListener("submit", (ev) => { if (ev.target.id === "formAssist" && (S.cfg.assist || {}).voce && (S.cfg.assist || {}).tts_motore) sbloccaAudio(); }, true);
document.addEventListener("click", (ev) => { if (ev.target.closest("[data-nx-prova-voce]")) sbloccaAudio(); }, true);
const linguaVoce = () => { const a = S.cfg.assist || {}, m = (vociHA || []).find((x) => x.id === a.tts_motore), v = m && m.voci.find((x) => x.id === a.tts_voce); return v ? v.lingua : undefined; };
const _parla0 = parla;
parla = function (t) {
  const a = S.cfg.assist || {};
  if (!a.voce || !t) return;
  if (a.tts_motore) return parlaHA(t, a.tts_motore, a.tts_voce, linguaVoce()).catch(() => _parla0(t));
  _parla0(t);
};
document.addEventListener("change", async (ev) => {
  const t = ev.target;
  if (t.id === "nxTtsMotore") { await salvaCfg({ assist: { ...S.cfg.assist, tts_motore: t.value, tts_voce: "" } }); return disegna(); }
  if (t.id === "nxTtsVoce") { await salvaCfg({ assist: { ...S.cfg.assist, tts_voce: t.value } }); return; }
  if (t.id === "nxAltoparlante") { await salvaCfg({ assist: { ...S.cfg.assist, altoparlante: t.value } }); return; }
});
document.addEventListener("input", (ev) => { if (ev.target.id === "nxPrompt") promptBozza = ev.target.value; });
document.addEventListener("click", async (ev) => {
  const t = ev.target.closest("button"); if (!t) return;
  const d = t.dataset, a = S.cfg.assist || {};
  if (d.nxProvaVoce !== undefined) {
    const frase = a.personalita === "maggiordomo" ? "Buonasera, signore. La casa è in ordine e tutte le porte sono chiuse." : "Ciao! Sono Nexalia, la voce della tua casa.";
    try { if (a.tts_motore) await parlaHA(frase, a.tts_motore, a.tts_voce, linguaVoce()); else _parla0Forzata(frase); } catch (e) { avviso(e.message, "err"); }
    return;
  }
  if (d.nxStile) { promptBozza = d.nxStile === "mio" ? (promptBozza !== null ? promptBozza : a.prompt || "") : PERSONALITA[d.nxStile][2]; await salvaCfg({ assist: { ...a, personalita: d.nxStile } }); return disegna(); }
  if (d.nxApplicaStile !== undefined) {
    const prompt = ($("#nxPrompt").value || "").trim(); if (!prompt) return avviso("Scrivi le istruzioni", "err");
    t.disabled = true;
    try { await api("api/personalita", { metodo: "POST", corpo: { prompt } }); await salvaCfg({ assist: { ...S.cfg.assist, prompt } }); promptBozza = null; avviso("Carattere applicato all'assistente", "ok"); }
    catch (e) { avviso(e.message, "err"); }
    t.disabled = false; return disegna();
  }
});
function _parla0Forzata(t) { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = "it-IT"; speechSynthesis.speak(u); } catch (e) {} }

// ================================================================== Nexalia plancia predefinita di Home Assistant
let predefinita = null; // null = non ancora letto
const haPadre = () => { try { const h = window.parent.document.querySelector("home-assistant"); return h && h.hass; } catch (e) { return null; } };
const pannelloNx = () => { try { return window.parent.location.pathname.split("/")[1] || ""; } catch (e) { return ""; } };
async function leggiPredefinita() {
  const h = haPadre(); if (!h) { predefinita = "nd"; return; }
  try { const s = (await h.callWS({ type: "frontend/get_system_data", key: "core" })).value || {}; predefinita = s.default_panel === pannelloNx() ? "si" : "no"; } catch (e) { predefinita = "nd"; }
  if (pannello === "generali" && S.scheda === "impostazioni") disegna();
}
function htmlPredefinita() {
  if (predefinita === null) { predefinita = "..."; leggiPredefinita(); }
  if (predefinita === "nd" || !pannelloNx()) return "";
  return interruttore(predefinita === "si", "data-nx-predefinita", "Nexalia come schermata iniziale per tutti", "Aprendo Home Assistant (PC, telefono, tablet, Echo) parte subito Nexalia, per tutti gli utenti di casa. Spenta, torna la dashboard di Home Assistant.");
}
const _pannelliPred = pannelli;
pannelli = function () {
  const P = _pannelliPred();
  if (P.generali) { const h = P.generali.html; P.generali = { ...P.generali, kw: P.generali.kw + " predefinita schermata iniziale dashboard default", html: () => h().replace('<div class="gruppo">Assistente', htmlPredefinita() + '<div class="gruppo">Assistente') }; }
  return P;
};
document.addEventListener("click", async (ev) => {
  const t = ev.target.closest("[data-nx-predefinita]"); if (!t) return;
  const h = haPadre(); if (!h) return avviso("Apri Nexalia dal menu di Home Assistant", "err");
  try {
    const s = (await h.callWS({ type: "frontend/get_system_data", key: "core" })).value || {};
    const acceso = predefinita === "si";
    const nuovo = { ...s }; if (acceso) delete nuovo.default_panel; else nuovo.default_panel = pannelloNx();
    await h.callWS({ type: "frontend/set_system_data", key: "core", value: nuovo });
    // la scelta fatta nel profilo dell'utente vince su quella per tutti: la allineiamo per chi sta usando la plancia
    try {
      const u = (await h.callWS({ type: "frontend/get_user_data", key: "core" })).value || {};
      if (!acceso && u.default_panel && u.default_panel !== pannelloNx()) await h.callWS({ type: "frontend/set_user_data", key: "core", value: { ...u, default_panel: pannelloNx() } });
      if (acceso && u.default_panel === pannelloNx()) { const v = { ...u }; delete v.default_panel; await h.callWS({ type: "frontend/set_user_data", key: "core", value: v }); }
    } catch (e) {}
    predefinita = acceso ? "no" : "si"; avviso(acceso ? "Schermata iniziale: dashboard di Home Assistant" : "Nexalia è la schermata iniziale per tutti", "ok");
  } catch (e) { avviso("Serve un utente amministratore di Home Assistant", "err"); }
  disegna();
});

// ================================================================== Persone: batteria del telefono e avatar animato
const AV = {
  pelle: ["#F6D3B3", "#E9B98F", "#C98E62", "#9A6440", "#6B4329"],
  capelli: [["corti", "Corti"], ["lunghi", "Lunghi"], ["ricci", "Ricci"], ["coda", "Coda"], ["cresta", "Spettinati"], ["calvo", "Senza"]],
  col_capelli: ["#2B1D14", "#5A3825", "#9C6B3C", "#D9B26B", "#B5452E", "#8E8E8E"],
  barba: [["no", "No"], ["barba", "Barba"], ["baffi", "Baffi"]],
  occhiali: [["no", "No"], ["tondi", "Tondi"], ["quadrati", "Quadrati"], ["sole", "Da sole"]],
  maglia: ["#3B82F6", "#22C55E", "#EF4444", "#A855F7", "#F59E0B", "#14B8A6", "#334155", "#EC4899"],
  sfondo: ["#1E3A5F", "#3B2F5E", "#1F4D3A", "#5E2F2F", "#4A4A2A", "#2A4A5E", "#E8EEF6", "#FDE7D3"],
};
// un avatar diverso per ognuno anche senza impostarlo, ricavato dal nome
function avatarBase(nome) {
  let h = 0; for (const c of String(nome || "x")) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const p = (l) => l[(h = (h * 1103515245 + 12345) >>> 0) % l.length];
  return { pelle: p(AV.pelle), capelli: p(AV.capelli.slice(0, 5))[0], col_capelli: p(AV.col_capelli.slice(0, 5)), barba: "no", occhiali: "no", maglia: p(AV.maglia), sfondo: p(AV.sfondo.slice(0, 6)) };
}
function avatarSvg(a, stato = "") {
  const P = a.pelle, C = a.col_capelli, scuro = "color-mix(in srgb," + P + " 80%,#000)";
  const dietro = a.capelli === "lunghi" ? `<path class="av-ciuffo" d="M27 42C26 20 74 20 73 42L75 76C66 80 34 80 25 76Z" fill="${C}"/>` : a.capelli === "coda" ? `<path class="av-coda" d="M68 34C82 36 84 58 76 70C74 58 72 48 66 42Z" fill="${C}"/>` : "";
  const sopra = { corti: `<path d="M29 42C28 22 41 17 50 17C61 17 72 23 71 42C67 33 59 29 50 30C41 29 33 33 29 42Z" fill="${C}"/>`,
    lunghi: `<path d="M29 44C28 22 41 17 50 17C61 17 72 22 71 44C66 30 58 27 48 28C40 29 33 34 29 44Z" fill="${C}"/>`,
    coda: `<path d="M29 41C28 22 41 17 50 17C61 17 72 23 71 41C66 31 58 28 50 28C41 28 33 32 29 41Z" fill="${C}"/>`,
    ricci: [[32, 32], [38, 24], [46, 20], [55, 20], [63, 24], [68, 32], [30, 40], [70, 40]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="${C}"/>`).join(""),
    cresta: `<path d="M30 40C29 26 38 18 46 16L44 22L52 14L54 21L62 16L60 23C68 26 71 33 70 40C64 32 57 29 50 30C42 30 35 33 30 40Z" fill="${C}"/>`, calvo: "" }[a.capelli] || "";
  const barba = a.barba === "barba" ? `<path d="M31 48C32 64 40 70 50 70C60 70 68 64 69 48C66 56 61 60 50 60C39 60 34 56 31 48Z" fill="${C}"/><path d="M44 57Q50 54 56 57" stroke="${C}" stroke-width="3" fill="none" stroke-linecap="round"/>` : a.barba === "baffi" ? `<path d="M42 55Q46 52 50 54Q54 52 58 55Q54 57 50 55.5Q46 57 42 55Z" fill="${C}"/>` : "";
  const occh = a.occhiali === "tondi" ? `<g fill="none" stroke="#1B1B1B" stroke-width="1.8"><circle cx="42" cy="45" r="6"/><circle cx="58" cy="45" r="6"/><path d="M48 45h4"/></g>` : a.occhiali === "quadrati" ? `<g fill="none" stroke="#1B1B1B" stroke-width="1.8"><rect x="35" y="40" width="13" height="10" rx="2"/><rect x="52" y="40" width="13" height="10" rx="2"/><path d="M48 45h4"/></g>` : a.occhiali === "sole" ? `<g fill="#151515" stroke="#151515" stroke-width="1.5"><rect x="35" y="40" width="13" height="9" rx="3"/><rect x="52" y="40" width="13" height="9" rx="3"/><path d="M48 44h4"/></g>` : "";
  const occhi = a.occhiali === "sole" ? "" : `<g class="av-occhi"><ellipse cx="42" cy="45.5" rx="2.4" ry="2.8" fill="#1E1E1E"/><ellipse cx="58" cy="45.5" rx="2.4" ry="2.8" fill="#1E1E1E"/><circle cx="42.8" cy="44.6" r=".8" fill="#fff"/><circle cx="58.8" cy="44.6" r=".8" fill="#fff"/></g>`;
  return `<svg class="av-svg ${stato}" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="50" fill="${a.sfondo}"/>
    <g class="av-corpo"><path d="M16 104C16 80 32 71 50 71C68 71 84 80 84 104Z" fill="${a.maglia}"/><path d="M42 71Q50 79 58 71" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="2"/></g>
    <g class="av-testa">${dietro}<rect x="44" y="58" width="12" height="15" rx="5" fill="${scuro}"/><circle cx="30" cy="47" r="4.5" fill="${P}"/><circle cx="70" cy="47" r="4.5" fill="${P}"/><ellipse cx="50" cy="44" rx="20" ry="22" fill="${P}"/>
      ${sopra}<path d="M37 39.5Q42 37 46 39M54 39Q58 37 63 39.5" stroke="${C === "#8E8E8E" ? "#555" : C}" stroke-width="1.8" fill="none" stroke-linecap="round"/>${occhi}
      <path d="M49 47Q47 52 50 52.5" stroke="${scuro}" stroke-width="1.4" fill="none" stroke-linecap="round"/><circle cx="37" cy="52" r="3.2" fill="#F08080" opacity=".25"/><circle cx="63" cy="52" r="3.2" fill="#F08080" opacity=".25"/>
      <path class="av-bocca" d="M44 57Q50 ${stato === "casa" ? 62 : 60} 56 57" stroke="#7A3B2E" stroke-width="1.8" fill="none" stroke-linecap="round"/>${barba}${occh}</g></svg>`;
}
// batteria del telefono: quella scelta, altrimenti la trovo da sola sullo stesso dispositivo del tracker (app di Home Assistant)
function batteriaDi(el, id) {
  const stessoDisp = (pred) => { const e = S.entita.find((x) => x.id === (el.tracker || id)); if (!e || !e.dispositivo) return null; const c = S.entita.find((x) => x.dispositivo === e.dispositivo && x.id !== e.id && st(x.id) && pred(x.id)); return c ? c.id : null; };
  const liv = el.batteria && st(el.batteria) ? el.batteria : stessoDisp((x) => x.startsWith("sensor.") && attr(x, "device_class") === "battery" && attr(x, "unit_of_measurement") === "%");
  const car = el.stato_batteria && st(el.stato_batteria) ? el.stato_batteria : stessoDisp((x) => /battery_state|stato_batteria/.test(x));
  // senza sensore: molti telefoni mandano la batteria insieme alla posizione (attributo battery_level del tracker)
  const tr = el.tracker && st(el.tracker) ? el.tracker : dom(id) === "device_tracker" ? id : null;
  const daTr = tr ? attr(tr, "battery_level") : null;
  if (!liv && daTr == null) return null;
  const v = Number(liv ? st(liv).state : daTr); if (!isFinite(v)) return null;
  return { v: Math.round(v), carica: !!car && !!st(car) && /charg|carica|full|piena/i.test(st(car).state) && !/not|discharg|non/i.test(st(car).state) };
}
function pillolaBatteria(b) {
  const c = b.v <= 15 ? "var(--rosso,#EF4444)" : b.v <= 35 ? "#F59E0B" : "var(--verde,#22C55E)";
  return `<span class="batt-p" title="Batteria del telefono"><i class="batt" style="--l:${Math.max(4, b.v)}%;--bc:${c}"></i>${b.v}%${b.carica ? '<b class="fulmine">⚡</b>' : ""}</span>`;
}
function avatarPersona(el, id, nome, casa) {
  const a = el.avatar || {}, tipo = a.tipo || "animato";
  const foto = el.persona ? attr(el.persona, "entity_picture") : dom(id) === "person" ? attr(id, "entity_picture") : null;
  if (tipo === "foto" && foto) return `<img src="${esc(foto)}" alt="">`;
  if (tipo === "iniziale") return esc(nome.slice(0, 1));
  return avatarSvg({ ...avatarBase(nome), ...a }, casa ? "casa" : "fuori");
}
vPersoneHome = function () { try { return vPersoneHome2(); } catch (e) { console.error("Persone:", e); return ""; } };
function vPersoneHome2() {
  const els = (((S.cfg.sez_gen || {}).persone || {}).elementi || []).filter((x) => (x.tracker && st(x.tracker)) || (x.persona && st(x.persona)));
  const coperte = new Set(els.map((x) => x.persona).filter(Boolean));
  // la presenza viene dalla persona di Home Assistant (che unisce GPS, Wi-Fi e altri tracker), come nella pagina Persone; il tracker scelto serve per batteria e dettagli, o se la persona manca
  const lista = [...els.map((el) => ({ el, id: el.persona && st(el.persona) ? el.persona : el.tracker })), ...(Array.isArray(((S.cfg.sez_gen || {}).persone || {}).elementi) ? [] : tutteId().filter((id) => dom(id) === "person" && !coperte.has(id) && !(S.cfg.nascoste || []).includes(id)).map((id) => ({ el: {}, id })))];
  if (!lista.length) return "";
  const dove = (id) => doveTesto(st(id).state);
  const da = (id) => { const m = Math.round((Date.now() - new Date(st(id).last_changed)) / 60000); return m < 1 ? "ora" : m < 60 ? m + " min fa" : m < 1440 ? pl(Math.round(m / 60), "ora fa", "ore fa") : pl(Math.round(m / 1440), "giorno fa", "giorni fa"); };
  return `<section class="persone-home">${lista.map(({ el, id }) => {
    const casa = inCasa(id), nome = el.nome || nomeE(id), b = batteriaDi(el, id);
    const extra = [el.orologio && st(el.orologio) ? "⌚ " + testoStato(el.orologio) : "", !casa && el.rientro && st(el.rientro) ? "a casa in " + testoStato(el.rientro) : !casa && el.distanza && st(el.distanza) ? testoStato(el.distanza) + " da casa" : ""].filter(Boolean).join(" · ");
    return `<div class="persona-c ${casa ? "casa" : ""}"><div class="avatar av-anim">${avatarPersona(el, id, nome, casa)}</div><div style="min-width:0"><b>${esc(nome)}</b><span class="badge ${casa ? "casa" : "fuori"}">${esc(dove(id))}</span><div class="pers-info">${b ? pillolaBatteria(b) : ""}<small>${da(id)}${extra ? " · " + esc(extra) : ""}</small></div></div></div>`;
  }).join("")}</section>`;
};
// editor dell'avatar, dentro Impostazioni › Persone
function editorAvatar(i, el) {
  const a = { ...avatarBase(el.nome || ""), ...(el.avatar || {}) }, tipo = (el.avatar || {}).tipo || "animato", P = `${i}|`;
  const chipT = (k, l) => `<div class="av-riga"><span>${{ capelli: "Capelli", barba: "Barba", occhiali: "Occhiali" }[k]}</span><div class="chips-av">${l.map(([v, n]) => `<button class="${a[k] === v ? "on" : ""}" data-nx-av="${P}${k}|${v}">${n}</button>`).join("")}</div></div>`;
  const chipC = (k, n, l) => `<div class="av-riga"><span>${n}</span><div class="chips-av">${l.map((c) => `<button class="colore ${a[k] === c ? "on" : ""}" style="--c:${c}" data-nx-av="${P}${k}|${c}" aria-label="${n} ${c}"></button>`).join("")}</div></div>`;
  return `<div class="ed-av"><div class="av-anteprima"><div class="avatar av-anim grande">${tipo === "animato" ? avatarSvg(a, "casa") : ""}</div><div class="chips-av" style="justify-content:center">${[["animato", "Animato"], ["foto", "Foto"], ["iniziale", "Iniziale"]].map(([v, n]) => `<button class="${tipo === v ? "on" : ""}" data-nx-av="${P}tipo|${v}">${n}</button>`).join("")}</div><button class="btn pic" data-nx-av-caso="${i}">🎲 A caso</button></div>
    ${tipo === "animato" ? `<div class="av-scelte">${chipC("pelle", "Pelle", AV.pelle)}${chipT("capelli", AV.capelli)}${chipC("col_capelli", "Colore capelli", AV.col_capelli)}${chipT("barba", AV.barba)}${chipT("occhiali", AV.occhiali)}${chipC("maglia", "Maglia", AV.maglia)}${chipC("sfondo", "Sfondo", AV.sfondo)}</div>` : `<p class="mut">${tipo === "foto" ? "Usa la foto della persona in Home Assistant (Impostazioni › Persone di Home Assistant)." : "Mostra la prima lettera del nome."}</p>`}</div>`;
}
const _pannelloPersone0 = pannelloPersone;
pannelloPersone = function () {
  const h0 = _pannelloPersone0(), els = elementiDi("persone");
  const parti = h0.split('<div class="ed-box elem-ed">');
  for (let k = 1; k < parti.length; k++) {
    const el = els[k - 1] || {}, ins = `<div class="gruppo">Avatar</div>${editorAvatar(k - 1, el)}`;
    let fine = parti[k].length; const coda = parti[k].indexOf('<div class="riga" style="margin-top:8px"><button class="btn pic p" data-nx-el-add');
    if (coda >= 0) fine = parti[k].lastIndexOf("</div>", coda); else fine = parti[k].lastIndexOf("</div>");
    if (fine >= 0) parti[k] = parti[k].slice(0, fine) + ins + parti[k].slice(fine);
  }
  const h = parti.join('<div class="ed-box elem-ed">');
  return h.replace("Per ogni persona: il telefono, l'orologio e i tempi di rientro.", "Per ogni persona: avatar, telefono, orologio e tempi di rientro. La batteria del telefono la trovo da sola se c'è l'app di Home Assistant: sceglila solo se non compare.");
};
document.addEventListener("click", async (ev) => {
  const t = ev.target.closest("button"); if (!t) return;
  if (t.dataset.nxAv) { const [i, k, v] = t.dataset.nxAv.split("|"); await impostaCfg(`sez_gen.persone.elementi.${i}.avatar.${k}`, v); return disegna(); }
  if (t.dataset.nxAvCaso !== undefined) { const i = t.dataset.nxAvCaso, r = (l) => l[Math.floor(Math.random() * l.length)]; await impostaCfg(`sez_gen.persone.elementi.${i}.avatar`, { tipo: "animato", pelle: r(AV.pelle), capelli: r(AV.capelli)[0], col_capelli: r(AV.col_capelli), barba: r([["no"], ["no"], ["barba"], ["baffi"]])[0], occhiali: r([["no"], ["no"], ["tondi"], ["quadrati"], ["sole"]])[0], maglia: r(AV.maglia), sfondo: r(AV.sfondo) }); return disegna(); }
});

// ================================================================== Richieste dell'agente in home: avvisa e chiede, non agisce da solo
S.richieste = S.richieste || [];
(async () => { for (let i = 0; i < 40 && !S.cfg; i++) await new Promise((r) => setTimeout(r, 300)); try { S.richieste = (await api("api/richieste")).richieste; disegna(); } catch (e) {} })();
function htmlRichieste() {
  const l = [...(S.richieste || [])].sort((a, b) => (b.livello === "urgente") - (a.livello === "urgente") || b.t - a.t);
  if (!l.length) return "";
  return `<section class="richieste">${l.map((r) => `<div class="richiesta ${r.livello}" role="${r.livello === "urgente" ? "alert" : "status"}"><span class="r-ic">${ico(r.icona || "agente")}</span><div class="r-testo"><small>${r.livello === "urgente" ? "Urgente" : "Nexalia ti chiede"}</small><b>${esc(r.titolo)}</b>${r.testo ? `<span>${esc(r.testo)}</span>` : ""}</div><div class="r-az">${r.azioni.map((a, i) => `<button class="btn ${i === r.azioni.length - 1 && a.tipo === "servizio" ? "p" : ""}" data-nx-rich="${esc(r.chiave)}|${i}">${esc(a.etichetta)}</button>`).join("")}<button class="btn" data-nx-rich="${esc(r.chiave)}|ignora">${r.azioni.some((a) => a.tipo === "servizio") ? "No, lascia stare" : "Ok"}</button></div></div>`).join("")}</section>`;
}
const _disegnaRich = disegna;
disegna = function () {
  _disegnaRich();
  if (!S.cfg || S.scheda !== "agente") return;
  const h = htmlRichieste(), v = $("#vista"); if (!h || !v) return;
  const pill = v.querySelector(".pastiglie, .persone-home");
  if (pill) pill.insertAdjacentHTML("beforebegin", h); else v.insertAdjacentHTML("afterbegin", h);
};
document.addEventListener("click", async (ev) => {
  const t = ev.target.closest("button[data-nx-rich]"); if (!t) return;
  const [chiave, az] = t.dataset.nxRich.split("|"), r = (S.richieste || []).find((x) => x.chiave === chiave); if (!r) return;
  if (az !== "ignora" && r.azioni[Number(az)] && r.azioni[Number(az)].tipo === "vai") return vai(r.azioni[Number(az)].vai);
  const azA = az !== "ignora" && r.azioni[Number(az)];
  if (azA && azA.dominio === "alarm_control_panel" && azA.dati && st(azA.dati.entity_id)) return tastierino(azA.dati.entity_id, azA.servizio);
  t.disabled = true;
  try { await api("api/richieste", { metodo: "POST", corpo: { chiave, azione: az === "ignora" ? "ignora" : Number(az) } }); S.richieste = S.richieste.filter((x) => x.chiave !== chiave); avviso(az === "ignora" ? "Ok, lascio stare" : "Fatto", "ok"); }
  catch (e) { avviso(e.message, "err"); t.disabled = false; }
  disegna();
});

// ================================================================== Home ordinata: niente doppioni, niente riquadri vuoti
const homePulita = () => (S.cfg.home || {}).pulita !== false;
const vuoto = (v) => v == null || v === "" || /^(—|-|unavailable|unknown|non disponibile|nessuno|nessuna)$/i.test(String(v).trim());
function widgetInHome() { const s = homeAttivi(); return s.includes("widget") ? new Set(ordineWidget().filter((x) => x.on && !vuoto(calcolaWidget(x.k).v)).map((x) => x.k)) : new Set(); }
const _vAgentePulito0 = vAgente;
vAgente = function () {
  const h = S.cfg.home; if (!h || !homePulita()) return _vAgentePulito0();
  const r0 = h.riquadri, b0 = h.blocchi_nuovi;
  const w = homeAttivi().includes("widget");
  // "Cosa succede in casa" ripete data, ora e stanze; la fila consumo/porte/allarme ripete i widget; il diario vuoto è solo spazio
  h.riquadri = homeAttivi().filter((k) => k !== "stanze" && !(w && KPI.includes(k)) && !(k === "diario" && !(S.diario || []).length) && !(KPI.includes(k) && (() => { const r = riquadroKpi(k); return !r || vuoto(r[1]); })()));
  h.blocchi_nuovi = true;
  try { return _vAgentePulito0(); } finally { h.riquadri = r0; h.blocchi_nuovi = b0; }
};
const _vPastigliePulite0 = vPastiglie;
vPastiglie = function () {
  if (!homePulita()) return _vPastigliePulite0();
  const p = S.cfg.pastiglie || {}, a0 = p.attive, dup = widgetInHome();
  if (!S.cfg.pastiglie) return _vPastigliePulite0();
  p.attive = (a0 || []).filter((k) => !dup.has(k));
  try { return _vPastigliePulite0(); } finally { p.attive = a0; }
};
vWidget = function () {
  const att = ordineWidget().filter((x) => x.on).map(({ k }) => ({ k, d: WIDGET[k], c: calcolaWidget(k) })).filter((x) => !homePulita() || (!vuoto(x.c.v) && !(["aggiornamenti", "non_connessi", "batterie", "allagamenti", "fumo", "avvisi"].includes(x.k) && /^0\b/.test(String(x.c.v)) && !x.c.att) && !/^0 (calendari|sensori|dispositivi)/.test(String(x.c.sub || ""))));
  if (!att.length) return "";
  return `<section class="widget-griglia">${att.map(({ k, d, c }) => `<button class="widget ${c.att ? "att" : ""}" data-nx-widget="${k}"><span class="w-ic">${ico(d.ic)}</span><small>${d.nome}</small><b>${esc(c.v)}</b><span class="w-sub">${esc(c.sub || "")}</span></button>`).join("")}</section>`;
};
const _vIntestazione0 = vIntestazione;
vIntestazione = function () {
  const h = _vIntestazione0(), m = datiMeteo();
  if (!homePulita() || (m.temp != null && m.cond && !vuoto(m.cond))) return h;
  // c'è il cielo ma non la temperatura: tolgo solo il "—"
  if (m.cond && !vuoto(m.cond)) return h.replace(/<b>—<\/b>/, "");
  // meteo assente o non disponibile: resta solo data e ora, niente "— UNAVAILABLE"
  return h.replace(/<div class="intest-meteo">[\s\S]*?<\/div>/, '<div class="intest-meteo"></div>');
};
const _pannelliPulita = pannelli;
pannelli = function () {
  const P = _pannelliPulita();
  if (P.home) { const hh = P.home.html; P.home = { ...P.home, html: () => interruttore(homePulita(), "data-nx-pulita", "Home ordinata", "Ogni informazione una volta sola: niente data ripetuta, niente pastiglie uguali ai widget, niente riquadri vuoti. Spenta, la home mostra tutti i blocchi scelti qui sotto.") + hh() }; }
  return P;
};
document.addEventListener("click", async (ev) => { if (!ev.target.closest("[data-nx-pulita]")) return; await salvaCfg({ home: { ...S.cfg.home, pulita: !homePulita() } }); disegna(); });

// ================================================================== Impostazioni più chiare: pagine corte, le cose più usate in cima, il resto in "Avanzate"
CAT_ED.avanzate = "Avanzate";
{ const t = CAT_ED.tutte; delete CAT_ED.tutte; CAT_ED.tutte = t; }
const ORDINE_CHIARO = ["generali", "home", "barra", "widget", "azioni", "assistente", "licenza", "fuori",
  "automazioni", "muro", "entita", "mie", "nascosti", "backup", "manutenzione", "runtime"];
const _pannelliChiari = pannelli;
pannelli = function () {
  const P = _pannelliChiari();
  if (!P.generali) return P;
  const tutto = P.generali.html;
  // la vecchia pagina unica viene divisa nei suoi pezzi
  const pezzi = () => {
    const h = tutto(), mA = '<div class="gruppo">Assistente', mS = '<div class="gruppo">Sezioni e ordine della barra</div>', mR = '<div class="gruppo">Rilevamento e manutenzione</div>', mB = '<div class="gruppo">Barra rapida in fondo</div>';
    const iA = h.indexOf(mA), iS = h.indexOf(mS), iR = h.indexOf(mR), iB = h.indexOf(mB);
    const fine = (i, ...altri) => Math.min(...altri.filter((x) => x > i), h.length);
    const cut = (i, ...altri) => (i < 0 ? "" : h.slice(i, fine(i, ...altri)));
    const primi = [iA, iS, iR, iB].filter((x) => x >= 0);
    return { gen: h.slice(0, primi.length ? Math.min(...primi) : h.length), ass: cut(iA, iS, iR, iB), sez: cut(iS, iA, iR, iB), man: cut(iR, iA, iS, iB), bar: cut(iB, iA, iS, iR) };
  };
  const riga = (t) => `<p class="mut" style="margin-top:0">${t}</p>`;
  const N = {
    generali: { ...P.generali, tit: "Generali", kw: "generali nome casa utente amministratore admin schermo tema chiaro scuro chiosco intestazione icone colorate predefinita", html: () => pezzi().gen },
    barra: { cat: "plancia", ic: "comandi", tit: "Barra in fondo e sezioni", kw: "barra rapida fondo icone navbar tasti sezioni ordine barra in alto ingranaggio", html: () => riga("Qui scegli i tasti della barra in fondo allo schermo (Home, Casa 3D, Rifiuti…) e quali sezioni esistono nella plancia.") + pezzi().bar + pezzi().sez.replace("Sezioni e ordine della barra", "Sezioni della plancia: quali esistono e in che ordine") },
    assistente: { cat: "plancia", ic: "agente", tit: "Assistente e voce", kw: "assist chat assistente modello ai gemini claude voce leggi risposta piper altoparlante carattere personalità maggiordomo", html: () => riga("L'assistente che risponde nella casella \"Chiedi a Nexalia\", la sua voce e il suo carattere.") + pezzi().ass },
    manutenzione: { cat: "avanzate", ic: "aiuto", tit: "Manutenzione", kw: "diagnosi autorilevamento reset rileva manutenzione", html: () => riga("Strumenti per controllare cosa vede Nexalia, rilevare di nuovo i dispositivi o ripartire da zero.") + pezzi().man },
  };
  for (const k of ["automazioni", "muro", "entita", "mie", "nascosti", "backup", "runtime"]) if (P[k]) P[k] = { ...P[k], cat: "avanzate" };
  const tuttiP = { ...P, ...N }, out = {};
  for (const k of ORDINE_CHIARO) if (tuttiP[k]) out[k] = tuttiP[k];
  for (const k of Object.keys(tuttiP)) if (!out[k]) out[k] = tuttiP[k];
  return out;
};
// chi aveva aperta la vecchia pagina "Impostazioni" e cercava la barra la ritrova
if (localStorage.getItem("nx_pannello") === null) localStorage.setItem("nx_pannello", "generali");

// ================================================================== Casa 3D: muri e mobili tridimensionali
// I mobili li sceglie e li posiziona l'utente (Modifica → tocca una stanza → Aggiungi mobile).
// "Arreda in automatico" è solo un aiuto facoltativo. Misure in celle (1 cella ≈ 1 metro).
const MURO3D = { h: 0.5, s: 0.08, col: "#3A4656" };
const sh3 = (c, k) => { const n = parseInt(c.slice(1), 16); const t = (v) => Math.min(255, Math.round(v * k)); return `rgb(${t(n >> 16)},${t((n >> 8) & 255)},${t(n & 255)})`; };
function box3(x, y, z, w, d, h, col, o = {}) {
  const U = CELLA, W = w * U, D = d * U, H = h * U, a = o.a == null ? 1 : o.a, rad = o.rad || 0, cl = o.cl ? " " + o.cl : "";
  const f = (css, c) => `<i class="f3" style="${css};background:${c};opacity:${a};border-radius:${rad}px"></i>`;
  return `<b class="b3${cl}" style="left:${x * U}px;top:${y * U}px;width:${W}px;height:${D}px;transform:translateZ(${z * U}px)">`
    + f(`width:${W}px;height:${H}px;transform:rotateX(90deg)`, sh3(col, 0.66))
    + f(`width:${D}px;height:${H}px;transform:rotateZ(90deg) rotateX(90deg)`, sh3(col, 0.6))
    + f(`width:${D}px;height:${H}px;transform:translateX(${W}px) rotateZ(90deg) rotateX(90deg)`, sh3(col, 0.8))
    + f(`width:${W}px;height:${H}px;transform:translateY(${D}px) rotateX(90deg)`, sh3(col, 0.92))
    + f(`width:${W}px;height:${D}px;transform:translateZ(${H}px)`, o.top || sh3(col, 1.12)) + `</b>`;
}
const LEGNO = "#7a5a41", LEGNO_SC = "#6b4f3a", BIANCO = "#eef3f8", VETRO = "#9fd3ff";
const tondoTop = (dentro, fuori, p = 38) => `radial-gradient(ellipse at 50% 50%,${dentro} 0 ${p}%,${fuori} ${p + 2}%)`;
// ogni mobile: nome, w × d (pianta), parti = [x, y, z, w, d, h, colore, opzioni]
const MOBILI3D = {
  letto:      { nome: "Letto matrimoniale", w: 1.6, d: 2.0, parti: [[0, 0, 0, 1.6, .1, .7, LEGNO_SC], [0, .1, 0, 1.6, 1.9, .22, LEGNO], [.03, .12, .22, 1.54, 1.85, .14, "#eef1f5", { rad: 5 }], [.12, .2, .36, .62, .35, .1, "#ffffff", { rad: 8 }], [.86, .2, .36, .62, .35, .1, "#ffffff", { rad: 8 }], [.02, .75, .36, 1.56, 1.2, .05, "#5AB0FF", { rad: 5 }]] },
  letto1:     { nome: "Letto singolo", w: .9, d: 2.0, parti: [[0, 0, 0, .9, .1, .6, LEGNO_SC], [0, .1, 0, .9, 1.9, .22, LEGNO], [.03, .12, .22, .84, 1.85, .14, "#eef1f5", { rad: 5 }], [.15, .2, .36, .6, .33, .1, "#ffffff", { rad: 8 }], [.02, .75, .36, .86, 1.2, .05, "#4CC38A", { rad: 5 }]] },
  comodino:   { nome: "Comodino con lampada", w: .45, d: .4, parti: [[0, 0, 0, .45, .4, .4, LEGNO_SC], [.15, .13, .4, .15, .15, .04, "#d9b26b"], [.2, .18, .44, .05, .05, .2, "#d9b26b"], [.1, .08, .62, .25, .25, .16, "#ffe6a8", { rad: 10, cl: "lampada3d" }]] },
  armadio:    { nome: "Armadio", w: 1.8, d: .6, parti: [[0, 0, 0, 1.8, .6, 1.5, "#55606e"], [.89, .6, .6, .02, .03, .2, "#c9d3dd"]] },
  doccia:     { nome: "Doccia", w: .9, d: .9, parti: [[0, 0, 0, .9, .9, .05, "#dfe7ef"], [0, .87, 0, .9, .03, 1.1, VETRO, { a: .3 }], [.87, 0, 0, .03, .87, 1.1, VETRO, { a: .3 }], [.3, 0, 1, .3, .08, .03, "#c9d3dd"]] },
  vasca:      { nome: "Vasca", w: 1.7, d: .75, parti: [[0, 0, 0, 1.7, .75, .5, "#e9eef3", { rad: 6, top: tondoTop("#8fc7ef", "#e9eef3", 55) }]] },
  water:      { nome: "Water", w: .45, d: .7, parti: [[.05, 0, 0, .35, .18, .7, BIANCO], [.06, .18, 0, .33, .5, .36, "#f4f7fa", { rad: 10, top: tondoTop("#cfd9e3", "#f4f7fa") }]] },
  bidet:      { nome: "Bidet", w: .4, d: .55, parti: [[.04, .04, 0, .32, .5, .36, "#f4f7fa", { rad: 10, top: tondoTop("#cfd9e3", "#f4f7fa", 30) }]] },
  lavandino:  { nome: "Lavandino con specchio", w: .8, d: .5, parti: [[0, 0, 0, .8, .48, .62, "#6b5a4a"], [.02, .02, .62, .76, .46, .06, "#f2f5f8", { top: tondoTop("#c4cfda", "#f2f5f8", 30) }], [.15, 0, .85, .5, .03, .45, "#9fc7e8", { a: .7 }]] },
  lavatrice:  { nome: "Lavatrice", w: .6, d: .6, parti: [[0, 0, 0, .6, .6, .85, BIANCO], [.15, .6, .25, .3, .01, .3, "#8fb6d8", { rad: 30, cl: "oblo3d" }]] },
  cucina:     { nome: "Cucina (mobili)", w: 2.4, d: .6, parti: [[0, 0, 0, 2.4, .6, .8, "#c9cfd6"], [0, 0, .8, 2.4, .6, .04, "#3d4652"], [.25, .1, .84, .55, .45, .01, "#1a1f26"], [1.4, .1, .82, .5, .38, .03, "#9aa6b2", { rad: 4 }], [0, 0, 1.35, 2.4, .35, .5, "#d5dbe1"]] },
  frigo:      { nome: "Frigorifero", w: .6, d: .6, parti: [[0, 0, 0, .6, .6, 1.6, "#dfe5eb"], [.5, .6, .8, .03, .02, .4, "#9aa6b2"]] },
  tavolo:     { nome: "Tavolo con sedie", w: 1.4, d: 1.5, parti: [[.05, .3, 0, .05, .05, .7, LEGNO_SC], [1.3, .3, 0, .05, .05, .7, LEGNO_SC], [.05, 1.15, 0, .05, .05, .7, LEGNO_SC], [1.3, 1.15, 0, .05, .05, .7, LEGNO_SC], [0, .25, .7, 1.4, .95, .05, LEGNO], [.25, 0, 0, .4, .35, .4, "#5c6773"], [.75, 0, 0, .4, .35, .4, "#5c6773"], [.25, 1.15, 0, .4, .35, .4, "#5c6773"], [.75, 1.15, 0, .4, .35, .4, "#5c6773"]] },
  divano:     { nome: "Divano", w: 2.0, d: .85, parti: [[0, 0, 0, 2, .25, .75, "#4b5d7a"], [0, .25, 0, 2, .6, .35, "#56698a"], [0, .25, .35, .2, .6, .2, "#4b5d7a"], [1.8, .25, .35, .2, .6, .2, "#4b5d7a"], [.25, .28, .35, .74, .5, .08, "#6378a0", { rad: 4 }], [1.01, .28, .35, .74, .5, .08, "#6378a0", { rad: 4 }]] },
  poltrona:   { nome: "Poltrona", w: .8, d: .8, parti: [[0, 0, 0, .8, .2, .7, "#7a4f3a"], [0, .2, 0, .8, .6, .35, "#8a5d45"], [0, .2, .35, .12, .6, .15, "#7a4f3a"], [.68, .2, .35, .12, .6, .15, "#7a4f3a"]] },
  tv:         { nome: "Mobile TV", w: 1.4, d: .4, parti: [[0, 0, 0, 1.4, .4, .4, "#3d4652"], [.15, .12, .4, 1.1, .04, .62, "#14181e", { cl: "schermo3d" }]] },
  scrivania:  { nome: "Scrivania", w: 1.2, d: .6, parti: [[0, 0, 0, .05, .6, .72, "#55606e"], [1.15, 0, 0, .05, .6, .72, "#55606e"], [0, 0, .72, 1.2, .6, .04, "#c9a77a"], [.4, .05, .76, .45, .04, .3, "#14181e", { cl: "schermo3d" }], [.4, .65, 0, .45, .4, .45, "#3d4652"]] },
  libreria:   { nome: "Libreria", w: 1.0, d: .35, parti: [[0, 0, 0, 1, .35, 1.4, LEGNO, { top: LEGNO }], [.05, .3, .1, .9, .05, .02, "#c96b5a"], [.05, .3, .5, .9, .05, .02, "#5a8ac9"], [.05, .3, .9, .9, .05, .02, "#c9b25a"]] },
  pianta:     { nome: "Pianta", w: .5, d: .5, parti: [[.1, .1, 0, .3, .3, .3, "#8a6a50", { rad: 6 }], [0, 0, .3, .5, .5, .45, "#3f8f5a", { rad: 20 }]] },
  tappeto:    { nome: "Tappeto", w: 1.6, d: 1.1, parti: [[0, 0, 0, 1.6, 1.1, .01, "#3b4f7a", { rad: 4 }]] },
};
// arredo suggerito per tipo di stanza (solo con "Arreda in automatico")
const TIPI3D = [
  [/bagn|wc|toilet|servizi/, "bagno", ["doccia", "water", "bidet", "lavandino", "lavatrice"], "repeating-linear-gradient(0deg,#2a3a48 0 26px,#243241 26px 28px),repeating-linear-gradient(90deg,#2a3a48 0 26px,#243241 26px 28px)"],
  [/camer|letto|bedroom|ospit/, "camera", ["letto", "comodino", "comodino", "armadio", "tappeto", "pianta"], "repeating-linear-gradient(90deg,#4a3a2c 0 34px,#43342a 34px 36px)"],
  [/cucin|kitchen|cottur/, "cucina", ["cucina", "frigo", "tavolo"], "repeating-linear-gradient(45deg,#33404d 0 18px,#2d3945 18px 36px)"],
  [/sogg|salott|\bsala\b|living|salon|tavern/, "soggiorno", ["divano", "tv", "tappeto", "poltrona", "pianta", "libreria"], "repeating-linear-gradient(90deg,#4a3a2c 0 34px,#43342a 34px 36px)"],
  [/studi|uffic|office/, "studio", ["scrivania", "libreria", "poltrona", "pianta"], "repeating-linear-gradient(90deg,#4a3a2c 0 34px,#43342a 34px 36px)"],
  [/lavand|ripost|lavator/, "lavanderia", ["lavatrice", "lavandino"], "repeating-linear-gradient(0deg,#2a3a48 0 26px,#243241 26px 28px)"],
];
const tipo3d = (s) => TIPI3D.find(([re]) => re.test((s.nome || "").toLowerCase() + " " + (s.id || ""))) || null;
let selArr = null; // "stanzaId|indice"
const arrediDi = (sid) => ((S.cfg.arredi || {})[sid] || []);
const ingombro = (m) => { const k = MOBILI3D[m.t] || { w: 1, d: 1 }; return (m.r || 0) % 180 ? { w: k.d, d: k.w } : { w: k.w, d: k.d }; };
function statoStanza3d(s) {
  const ids = s.entita || [], on = (id) => ACCESO.includes((st(id) || {}).state);
  const tv = ids.some((id) => dom(id) === "media_player" && on(id));
  const lav = ids.some((id) => /lavatric|washing|washer/.test((id + " " + nomeE(id)).toLowerCase()) && (on(id) || (dom(id) === "sensor" && Number((st(id) || {}).state) > 5)));
  return { luce: ids.some((id) => eLuce(id) && on(id)), tv, lav };
}
function htmlMobile(m, i, sid) {
  const k = MOBILI3D[m.t]; if (!k) return "";
  const ig = ingombro(m), left = m.x + (ig.w - k.w) / 2, top = m.y + (ig.d - k.d) / 2, sel = selArr === sid + "|" + i;
  return `<div class="arr3d${sel ? " sel" : ""}" data-arr="${esc(sid)}|${i}" title="${esc(k.nome)}" style="left:${left * CELLA}px;top:${top * CELLA}px;width:${k.w * CELLA}px;height:${k.d * CELLA}px;transform:rotateZ(${m.r || 0}deg)">${k.parti.map((p) => box3(...p)).join("")}</div>`;
}
// pareti: ogni lato (n in alto, s in basso, o a sinistra, e a destra) è una lista di tratti [da, a] in celle
const LATI3D = { n: "In alto", s: "In basso", o: "A sinistra", e: "A destra" };
let selMuro = null;
const lungLato = (r, l) => (l === "n" || l === "s" ? r.w : r.h);
function tratti(sid, r, l) {
  const c = ((S.cfg.muri || {})[sid] || {})[l], L = lungLato(r, l);
  if (!Array.isArray(c)) return [[0, L]];
  return c.map(([a, b]) => [Math.max(0, a), Math.min(L, b)]).filter(([a, b]) => b - a > 0.05);
}
function htmlMuri(r, sid) {
  const { h, s, col } = MURO3D, sel = modifica3d && sid === sel3d ? selMuro : null;
  let o = "";
  for (const l of ["n", "s", "o", "e"]) for (const [a, b] of tratti(sid, r, l)) {
    const c = l === sel ? "#5AB0FF" : col;
    if (l === "n") o += box3(a, 0, 0, b - a, s, h, c);
    if (l === "s") o += box3(a, r.h - s, 0, b - a, s, h, c);
    if (l === "o") o += box3(0, a, 0, s, b - a, h, c);
    if (l === "e") o += box3(r.w - s, a, 0, s, b - a, h, c);
  }
  return `<div class="muri3d">${o}</div>`;
}
// porta la stessa modifica sulla parete in comune della stanza accanto
function muriVicini(sid, l, nuovi, muri) {
  const P = piantaStanze().p, A = P[sid], opp = { n: "s", s: "n", o: "e", e: "o" }[l], oriz = l === "n" || l === "s";
  const linea = (R, lato) => (lato === "n" ? R.y : lato === "s" ? R.y + R.h : lato === "o" ? R.x : R.x + R.w);
  const base = (R) => (oriz ? R.x : R.y), lung = (R) => (oriz ? R.w : R.h);
  const absA = nuovi.map(([a, b]) => [base(A) + a, base(A) + b]);
  for (const [bid, B] of Object.entries(P)) {
    if (bid === sid || Math.abs(linea(A, l) - linea(B, opp)) > 0.01) continue;
    const o1 = Math.max(base(A), base(B)), o2 = Math.min(base(A) + lung(A), base(B) + lung(B)); if (o2 - o1 < 0.05) continue;
    const absB = tratti(bid, B, opp).map(([a, b]) => [base(B) + a, base(B) + b]);
    const fuori = absB.flatMap(([a, b]) => [[a, Math.min(b, o1)], [Math.max(a, o2), b]]).filter(([a, b]) => b - a > 0.05);
    const dentro = absA.map(([a, b]) => [Math.max(a, o1), Math.min(b, o2)]).filter(([a, b]) => b - a > 0.05);
    const tutti = [...fuori, ...dentro].sort((x, y) => x[0] - y[0]).reduce((acc, t) => { const u = acc[acc.length - 1]; if (u && t[0] <= u[1] + 0.01) u[1] = Math.max(u[1], t[1]); else acc.push([...t]); return acc; }, []);
    muri[bid] = { ...(muri[bid] || {}), [opp]: tutti.map(([a, b]) => [Math.round((a - base(B)) * 100) / 100, Math.round((b - base(B)) * 100) / 100]) };
  }
}
async function salvaParete(sid, l, nuovi) {
  const muri = { ...(S.cfg.muri || {}) };
  muri[sid] = { ...(muri[sid] || {}), [l]: nuovi };
  muriVicini(sid, l, nuovi, muri);
  await salvaCfg({ muri }); disegna();
}
function htmlBarraMuri(sid) {
  const r = piantaStanze().p[sid]; if (!r) return "";
  const chip = Object.entries(LATI3D).map(([l, n]) => `<button class="btn pic ${selMuro === l ? "p" : ""}" data-muro3d="${l}">${n}</button>`).join("");
  let ctl = `<span class="dim">Scegli una parete per accorciarla, allungarla o toglierla.</span>`;
  if (selMuro) {
    const t = tratti(sid, r, selMuro), oriz = selMuro === "n" || selMuro === "s", L = lungLato(r, selMuro);
    const lun = t.reduce((a, [x, y]) => a + y - x, 0), [e1, e2] = oriz ? ["Lato sinistro", "Lato destro"] : ["Lato in alto", "Lato in basso"];
    ctl = `<span class="dim">${t.length ? `lunga ${fmt1(lun)} su ${fmt1(L)}` : "nessuna parete"}</span>
      <span class="g3d">${e1} <button class="btn pic" data-muro3d-m="ini|1" aria-label="Accorcia">−</button><button class="btn pic" data-muro3d-m="ini|-1" aria-label="Allunga">＋</button></span>
      <span class="g3d">${e2} <button class="btn pic" data-muro3d-m="fin|-1" aria-label="Accorcia">−</button><button class="btn pic" data-muro3d-m="fin|1" aria-label="Allunga">＋</button></span>
      <span class="g3d"><button class="btn pic" data-muro3d-m="intera">Intera</button><button class="btn pic" data-muro3d-m="nessuna">Nessuna</button></span>`;
  }
  return `<div class="barra3d arr"><b>Pareti</b><span class="g3d">${chip}</span>${ctl}</div>`;
}
document.addEventListener("click", (ev) => {
  const c = ev.target.closest("[data-muro3d]");
  if (c) { selMuro = selMuro === c.dataset.muro3d ? null : c.dataset.muro3d; selArr = null; return disegna(); }
  const b = ev.target.closest("[data-muro3d-m]"); if (!b || !sel3d || !selMuro) return;
  const r = piantaStanze().p[sel3d], L = lungLato(r, selMuro);
  const [k, v] = b.dataset.muro3dM.split("|");
  if (k === "intera") return salvaParete(sel3d, selMuro, [[0, L]]);
  if (k === "nessuna") return salvaParete(sel3d, selMuro, []);
  let t = tratti(sel3d, r, selMuro).map((x) => [...x]);
  if (!t.length) t = k === "ini" ? [[L, L]] : [[0, 0]];
  const d = Number(v) * 0.25;
  if (k === "ini") t[0][0] = Math.max(0, Math.min(t[0][1], Math.round((t[0][0] + d) * 4) / 4));
  else { const u = t[t.length - 1]; u[1] = Math.max(u[0], Math.min(L, Math.round((u[1] + d) * 4) / 4)); }
  salvaParete(sel3d, selMuro, t.filter(([a, b2]) => b2 - a > 0.05));
});
document.addEventListener("click", (ev) => { if (ev.target.closest("[data-modifica3d]")) selMuro = null; }, true);
const _vCasa3dArr = vCasa3d;
vCasa3d = function () {
  let h = _vCasa3dArr();
  if (!completa() || !h.includes('id="scena3d"')) return h;
  const { ss, p } = piantaStanze();
  for (const s of ss) {
    const r = p[s.id]; if (!r) continue;
    const tp = tipo3d(s), stt = statoStanza3d(s), cls = [stt.tv && "tv-on", stt.lav && "lav-on", stt.luce && "luce-on"].filter(Boolean).join(" ");
    const dentro = `<div class="pav3d" style="background:${tp ? tp[3] : "repeating-linear-gradient(90deg,#334050 0 34px,#2e3a49 34px 36px)"}"></div>${htmlMuri(r, s.id)}<div class="mobili3d ${cls}">${arrediDi(s.id).map((m, i) => htmlMobile(m, i, s.id)).join("")}</div>`;
    h = h.replace(new RegExp(`(data-st3d="${s.id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"[^>]*>)`), `$1${dentro}`);
  }
  if (modifica3d) {
    const m = selArr && (() => { const [sid, i] = selArr.split("|"); return arrediDi(sid)[+i]; })();
    if (m) {
      h = h.replace(/<div class="barra3d[\s\S]*?<\/div>(?=<div class="c3d-scena)/, `<div class="barra3d"><b>${esc(MOBILI3D[m.t].nome)}</b><span class="dim">trascinalo dove vuoi</span>
        <span class="g3d"><button class="btn pic" data-arr3d="ruota">↻ Ruota</button><button class="btn pic" data-arr3d="togli">Togli</button><button class="btn pic" data-arr3d="chiudi">Fatto</button></span></div>`);
    } else if (sel3d) {
      const s = stanze().find((x) => x.id === sel3d), tp = s && tipo3d(s);
      const opz = Object.entries(MOBILI3D).map(([k, v]) => `<option value="${k}">${esc(v.nome)}</option>`).join("");
      const riga = `<div class="barra3d arr"><span class="g3d"><select data-arr3d-agg><option value="">＋ Aggiungi mobile…</option>${opz}</select></span>
        <span class="g3d">${tp ? `<button class="btn pic" data-arr3d="auto">Arreda in automatico</button>` : ""}${arrediDi(sel3d).length ? `<button class="btn pic" data-arr3d="svuota">Togli tutti i mobili</button>` : ""}</span>
        <span class="dim">Tocca un mobile per spostarlo, ruotarlo o toglierlo.</span></div>`;
      h = h.replace('<div class="c3d-scena modifica"', riga + htmlBarraMuri(sel3d) + '<div class="c3d-scena modifica"');
    }
  }
  return h;
};
// cerca un posto libero nella stanza (lungo i muri prima, poi al centro)
function postoLibero(r, lista, t, preferCentro) {
  const k = MOBILI3D[t], M = 0.1, passo = 0.25;
  const libero = (x, y, w, d) => x >= M - 1e-6 && y >= M - 1e-6 && x + w <= r.w - M + 1e-6 && y + d <= r.h - M + 1e-6 && lista.every((o) => { const g = ingombro(o); return x + w <= o.x + 1e-6 || o.x + g.w <= x + 1e-6 || y + d <= o.y + 1e-6 || o.y + g.d <= y + 1e-6; });
  const cand = [];
  const cx = (r.w - k.w) / 2, cy = (r.h - k.d) / 2;
  if (preferCentro) cand.push([tondo(cx), M, 0], [tondo(cx), tondo(cy), 0]);
  for (let x = M; x + k.w <= r.w; x += passo) cand.push([x, M, 0]);                          // muro in alto
  for (let y = M; y + k.w <= r.h; y += passo) cand.push([M, y, 270]);                        // muro a sinistra
  for (let y = M; y + k.w <= r.h; y += passo) cand.push([r.w - M - k.d, y, 90]);             // muro a destra
  for (let x = M; x + k.w <= r.w; x += passo) cand.push([x, r.h - M - k.d, 180]);            // muro in basso
  for (let y = M; y + k.d <= r.h; y += passo) for (let x = M; x + k.w <= r.w; x += passo) cand.push([x, y, 0]);
  for (const [x, y, rr] of cand) { const g = rr % 180 ? { w: k.d, d: k.w } : { w: k.w, d: k.d }; if (libero(x, y, g.w, g.d)) return { t, x: tondo(x), y: tondo(y), r: rr }; }
  return null;
  function tondo(v) { return Math.round(v * 100) / 100; }
}
async function salvaArredi(sid, lista) { await salvaCfg({ arredi: { ...(S.cfg.arredi || {}), [sid]: lista } }); disegna(); }
document.addEventListener("change", (ev) => {
  const t = ev.target.closest("select[data-arr3d-agg]"); if (!t || !t.value || !sel3d) return;
  const r = piantaStanze().p[sel3d], lista = [...arrediDi(sel3d)];
  const pos = postoLibero(r, lista, t.value, ["letto", "letto1", "tavolo", "tappeto"].includes(t.value)) || { t: t.value, x: 0.25, y: 0.25, r: 0 };
  lista.push(pos); selArr = sel3d + "|" + (lista.length - 1); salvaArredi(sel3d, lista);
});
document.addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-arr3d]"); if (!b) return;
  const a = b.dataset.arr3d;
  if (a === "chiudi") { selArr = null; return disegna(); }
  if (a === "auto" || a === "svuota") {
    if (!sel3d) return;
    const s = stanze().find((x) => x.id === sel3d), tp = tipo3d(s), r = piantaStanze().p[sel3d];
    if (a === "svuota") { if (!confirm("Togliere tutti i mobili da questa stanza?")) return; return salvaArredi(sel3d, []); }
    if (arrediDi(sel3d).length && !confirm("Sostituire i mobili di questa stanza con quelli suggeriti?")) return;
    const lista = [];
    const centro = ["letto", "letto1", "tavolo", "tappeto"];
    // il letto va al centro del muro in alto, poi i comodini ai suoi lati
    for (const t of tp[2]) {
      let pos = null; const letto = lista.find((o) => o.t === "letto" || o.t === "letto1");
      if (t === "comodino" && letto) { const lx = [letto.x - 0.5, letto.x + ingombro(letto).w + 0.05]; for (const x of lx) { const prova = { t, x, y: letto.y, r: 0 }; if (x >= 0.1 && x + 0.45 <= r.w - 0.1 && !lista.some((o) => o !== letto && o.t === "comodino" && Math.abs(o.x - x) < 0.3)) { pos = prova; break; } } }
      if (t === "tappeto") { const g = MOBILI3D.tappeto; const tx = Math.round(((r.w - g.w) / 2) * 4) / 4, ty = Math.round(((r.h - g.d) / 2 + (letto ? 0.5 : 0)) * 4) / 4; if (ty + g.d <= r.h - 0.1) pos = { t, x: tx, y: ty, r: 0 }; }
      if (!pos) pos = postoLibero(r, lista.filter((o) => o.t !== "tappeto"), t, centro.includes(t));
      if (pos) lista.push(pos);
    }
    return salvaArredi(sel3d, lista);
  }
  if (!selArr) return;
  const [sid, i] = selArr.split("|"), lista = [...arrediDi(sid)], m = lista[+i]; if (!m) return;
  if (a === "togli") { lista.splice(+i, 1); selArr = null; return salvaArredi(sid, lista); }
  if (a === "ruota") {
    const r = piantaStanze().p[sid], vecchio = ingombro(m), n = { ...m, r: ((m.r || 0) + 90) % 360 }, g = ingombro(n);
    n.x = Math.max(0.1, Math.min(r.w - g.w - 0.1, m.x + (vecchio.w - g.w) / 2)); n.y = Math.max(0.1, Math.min(r.h - g.d - 0.1, m.y + (vecchio.d - g.d) / 2));
    n.x = Math.max(0, Math.min(r.w - g.w, Math.round(n.x * 4) / 4)); n.y = Math.max(0, Math.min(r.h - g.d, Math.round(n.y * 4) / 4)); lista[+i] = n; return salvaArredi(sid, lista);
  }
});
document.addEventListener("click", (ev) => { if (ev.target.closest("[data-modifica3d]")) selArr = null; }, true);
// trascinare i mobili in Modifica (prima della gestione delle stanze)
const _dopoCasa3dArr = dopoCasa3d;
dopoCasa3d = function () {
  _dopoCasa3dArr();
  const scena = $("#scena3d"); if (!scena) return;
  scena.addEventListener("pointerdown", (e) => {
    if (!modifica3d) return;
    const el = e.target.closest("[data-arr]"); if (!el) { selArr = null; return; }
    e.stopPropagation(); e.preventDefault();
    const [sid, i] = el.dataset.arr.split("|"), lista = [...arrediDi(sid)], m = lista[+i], r = piantaStanze().p[sid], g = ingombro(m), k = MOBILI3D[m.t], z = vista3d.z;
    const x0 = e.clientX, y0 = e.clientY; let mosso = false, nx = m.x, ny = m.y;
    const muovi = (ev) => {
      const dx = (ev.clientX - x0) / (CELLA * z), dy = (ev.clientY - y0) / (CELLA * z);
      if (Math.abs(dx) + Math.abs(dy) > 0.08) mosso = true;
      nx = Math.round(Math.max(0, Math.min(r.w - g.w, m.x + dx)) * 4) / 4; ny = Math.round(Math.max(0, Math.min(r.h - g.d, m.y + dy)) * 4) / 4;
      el.style.left = (nx + (g.w - k.w) / 2) * CELLA + "px"; el.style.top = (ny + (g.d - k.d) / 2) * CELLA + "px";
    };
    const fine = () => {
      window.removeEventListener("pointermove", muovi); window.removeEventListener("pointerup", fine);
      selArr = sid + "|" + i; sel3d = sid;
      if (mosso) { lista[+i] = { ...m, x: nx, y: ny }; salvaArredi(sid, lista); } else disegna();
    };
    window.addEventListener("pointermove", muovi); window.addEventListener("pointerup", fine);
  }, true);
};

// ================================================================== Movimento: icone animate, passaggio morbido tra le schede, tessere che si illuminano
function animIcona(id) {
  const s = S.stati[id]; if (!s) return "";
  const d = dom(id), v = s.state;
  if (d === "fan" && v === "on") return "anim-gira";
  if (d === "light" && v === "on") return "anim-brilla";
  if (d === "cover" && v === "opening") return "anim-sale";
  if (d === "cover" && v === "closing") return "anim-scende";
  if (d === "media_player" && v === "playing") return "anim-suona";
  if (d === "vacuum" && v === "cleaning") return "anim-pulisce";
  if (d === "climate" && ["heat", "cool", "heat_cool", "auto"].includes(v) && s.attributes && ["heating", "cooling"].includes(s.attributes.hvac_action)) return s.attributes.hvac_action === "cooling" ? "anim-freddo" : "anim-caldo";
  return "";
}
const ANIM3D = ["anim-gira", "anim-brilla", "anim-sale", "anim-scende", "anim-suona", "anim-pulisce", "anim-caldo", "anim-freddo"];
let statiVisti = null, schedaVista = null; const cambiati = {};
const _disegnaMov = disegna;
disegna = function () {
  // cosa è cambiato dall'ultimo disegno
  const ora = Date.now();
  if (statiVisti) for (const id in S.stati) { const a = statiVisti[id], b = S.stati[id]; if (a !== undefined && b && a !== b.state) cambiati[id] = ora; }
  statiVisti = {}; for (const id in S.stati) statiVisti[id] = S.stati[id] && S.stati[id].state;
  _disegnaMov();
  const vista = $("#vista"); if (!vista) return;
  // passaggio morbido quando cambi scheda dalla barra
  if (schedaVista !== null && schedaVista !== S.scheda) { vista.classList.remove("entra"); void vista.offsetWidth; vista.classList.add("entra"); }
  schedaVista = S.scheda;
  for (const el of vista.querySelectorAll(".tess[data-id], .c3d-pin[data-pin]")) {
    const id = el.dataset.id || el.dataset.pin, a = animIcona(id);
    el.classList.remove(...ANIM3D); if (a) el.classList.add(a);
    if (cambiati[id] && ora - cambiati[id] < 1500) { el.classList.remove("lampo"); void el.offsetWidth; el.classList.add("lampo"); }
  }
  for (const id in cambiati) if (ora - cambiati[id] > 3000) delete cambiati[id];
};

// ================================================================== Interruttori: niente finto "acceso" se il dispositivo non risponde
document.addEventListener("click", (ev) => {
  const t = ev.target.closest("[data-az=toggle]"); if (!t || !t.dataset.id) return;
  const id = t.dataset.id, prima = S.stati[id];
  if (!prima || ["unavailable", "unknown"].includes(prima.state)) {
    ev.stopImmediatePropagation(); ev.preventDefault();
    return avviso(`${nomeE(id)} non è raggiungibile: Home Assistant lo vede scollegato. Controlla che sia alimentato e collegato al Wi-Fi.`, "err");
  }
  setTimeout(() => {
    const ora = S.stati[id];
    if (ora && ora !== prima && ora.state !== prima.state && ora.last_updated === prima.last_updated) {
      S.stati[id] = prima; ridisegna();
      avviso(`${nomeE(id)} non ha risposto al comando.`, "err");
    }
  }, 6000);
}, true);

// ================================================================== Stanze con illustrazione: un disegno per tipo di stanza
const ILL_TIPI = [
  ["cameretta", /cameretta|bambin|bimb|ragazz|figli|kids/],
  ["bagno", /bagn|bath|wc|toilet|servizi/],
  ["cucina", /cucin|kitchen|cottur/],
  ["camera", /camer|letto|bed|ospit/],
  ["soggiorno", /sogg|salott|living|salon|tavern|\bsala\b/],
  ["studio", /studi|uffic|office/],
  ["garage", /garage|box|autorimess/],
  ["lavanderia", /lavand|laundry|ripost|lavator/],
  ["giardino", /giardin|terrazz|balcon|cortile|orto|esterno|piscin|veranda/],
  ["corridoio", /corridoi|ingress|entrata|hall|disimpegno|scal/],
];
const ILL_DA_ICONA = { letto: "camera", fornello: "cucina", bagno: "bagno", divano: "soggiorno", computer: "studio", auto: "garage", lavatrice: "lavanderia", albero: "giardino", pianta: "giardino", piscina: "giardino", porte: "corridoio", scale: "corridoio" };
function tipoIll(s) {
  const n = (s.nome || "").toLowerCase(), t = ILL_TIPI.find(([, re]) => re.test(n));
  return t ? t[0] : ILL_DA_ICONA[s.icona] || "casa";
}
const ILL_PAV = { legno: `<rect y="76" width="160" height="24" fill="#3a2c22"/><path d="M0 84h160M0 92h160" stroke="#2f241c" stroke-width="1"/><path d="M30 76v8M90 76v8M60 84v8M130 84v8M20 92v8M100 92v8" stroke="#2f241c"/>`, piastrelle: `<rect y="76" width="160" height="24" fill="#2c3846"/><path d="M0 84h160M0 92h160M20 76v24M40 76v24M60 76v24M80 76v24M100 76v24M120 76v24M140 76v24" stroke="#253140" stroke-width="1"/>` };
const illFin = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#3d5a7a"/><rect x="${x + 3}" y="${y + 3}" width="${w - 6}" height="${h - 6}" rx="2" fill="#7fb4e6" opacity=".55"/><path d="M${x + w / 2} ${y + 3}v${h - 6}M${x + 3} ${y + h / 2}h${w - 6}" stroke="#3d5a7a" stroke-width="2"/>`;
const illLampada = (x, y, filo = 0) => `${filo !== null ? `<path d="M${x} ${filo}V${y}" stroke="#8a95a3" stroke-width="1.2"/>` : ""}<circle class="lum" cx="${x}" cy="${y + 4}" r="16" fill="url(#illGlow)"/><path d="M${x - 6} ${y}h12l3 8h-18z" fill="#ffd58a"/><rect x="${x - 1}" y="${y + 8}" width="2" height="8" fill="#8a7a66"/>`;
const ILL = {
  camera: () => `${ILL_PAV.legno}${illFin(98, 16, 34, 30)}<circle cx="122" cy="24" r="4" fill="#fff4c9" opacity=".8"/>
    <rect x="22" y="44" width="70" height="12" rx="3" fill="#6b4f3a"/><rect x="22" y="56" width="70" height="20" rx="3" fill="#7a5a41"/><rect x="24" y="52" width="66" height="12" rx="4" fill="#eef1f5"/><rect x="40" y="56" width="50" height="16" rx="3" fill="#5AB0FF"/><rect x="27" y="47" width="18" height="8" rx="3" fill="#fff"/>
    <rect x="98" y="62" width="18" height="14" rx="2" fill="#6b4f3a"/>${illLampada(107, 46, null)}`,
  cameretta: () => `${ILL_PAV.legno}${illFin(18, 16, 30, 28)}<path d="M100 18l2 4 4 .5-3 3 .8 4-3.8-2-3.8 2 .8-4-3-3 4-.5z" fill="#ffd58a"/><path d="M128 30l1.4 2.8 3 .4-2.2 2 .5 3-2.7-1.4-2.7 1.4.5-3-2.2-2 3-.4z" fill="#ffd58a" opacity=".8"/>
    <rect x="62" y="50" width="56" height="10" rx="3" fill="#7a5a41"/><rect x="62" y="58" width="56" height="18" rx="3" fill="#7a5a41"/><rect x="64" y="54" width="52" height="10" rx="4" fill="#eef1f5"/><rect x="78" y="56" width="38" height="14" rx="3" fill="#4CC38A"/><rect x="66" y="51" width="14" height="7" rx="3" fill="#fff"/>
    <ellipse cx="40" cy="86" rx="26" ry="6" fill="#c96b8a" opacity=".7"/><rect x="26" y="68" width="9" height="9" rx="1" fill="#e05a5a"/><rect x="36" y="68" width="9" height="9" rx="1" fill="#5AB0FF"/><rect x="31" y="59" width="9" height="9" rx="1" fill="#ffd58a"/>${illLampada(138, 50)}`,
  bagno: () => `<rect width="160" height="76" fill="url(#illPiast)"/>${ILL_PAV.piastrelle}
    <rect x="14" y="52" width="66" height="24" rx="8" fill="#e9eef3"/><rect x="18" y="54" width="58" height="6" rx="3" fill="#8fc7ef"/><path d="M22 24h10v4" stroke="#c9d3dd" stroke-width="2.5" fill="none"/><path d="M28 30l-4 14M31 30l0 14M34 30l4 14" stroke="#8fc7ef" stroke-width="1.2" opacity=".7"/>
    <rect x="104" y="18" width="30" height="24" rx="12" fill="#9fc7e8" opacity=".75"/><rect x="100" y="54" width="38" height="22" rx="2" fill="#6b5a4a"/><rect x="98" y="50" width="42" height="6" rx="3" fill="#f2f5f8"/><path d="M119 50v-5h5" stroke="#c9d3dd" stroke-width="2" fill="none"/>
    <rect x="142" y="62" width="12" height="14" rx="2" fill="#4CC38A" opacity=".8"/>${illLampada(64, 8)}`,
  cucina: () => `${ILL_PAV.piastrelle}<rect x="10" y="14" width="140" height="18" rx="2" fill="#d5dbe1"/><path d="M45 14v18M80 14v18M115 14v18" stroke="#b9c2cb"/>
    <rect x="58" y="32" width="34" height="8" fill="#9aa6b2"/><rect x="10" y="50" width="140" height="26" rx="2" fill="#c9cfd6"/><rect x="8" y="46" width="144" height="5" rx="1" fill="#3d4652"/><path d="M45 52v24M115 52v24" stroke="#b0b8c1"/>
    <rect x="60" y="54" width="30" height="18" rx="2" fill="#1a1f26"/><rect x="64" y="58" width="22" height="10" rx="1" fill="#e08a4a" opacity=".5"/><ellipse cx="68" cy="45" rx="7" ry="1.5" fill="#1a1f26"/><ellipse cx="84" cy="45" rx="7" ry="1.5" fill="#1a1f26"/>
    <rect x="62" y="36" width="12" height="9" rx="2" fill="#b0453a"/><path d="M68 34c-2-3 2-4 0-7" stroke="#cfd9e3" stroke-width="1.2" fill="none" opacity=".7"/><rect x="122" y="40" width="14" height="6" rx="2" fill="#9aa6b2"/>${illLampada(30, 36, 32)}`,
  soggiorno: () => `${ILL_PAV.legno}<rect x="20" y="20" width="34" height="24" rx="2" fill="#c9a77a"/><rect x="23" y="23" width="28" height="18" fill="#3b4f7a"/><path d="M23 38l9-8 6 5 5-4 8 7z" fill="#4CC38A"/>
    <rect x="12" y="54" width="70" height="20" rx="5" fill="#4b5d7a"/><rect x="12" y="48" width="70" height="12" rx="5" fill="#56698a"/><rect x="8" y="54" width="10" height="20" rx="4" fill="#4b5d7a"/><rect x="76" y="54" width="10" height="20" rx="4" fill="#4b5d7a"/><rect x="40" y="52" width="14" height="9" rx="3" fill="#ffd58a" opacity=".85"/>
    <rect x="102" y="30" width="44" height="26" rx="2" fill="#14181e"/><rect x="104" y="32" width="40" height="22" rx="1" fill="#1f3550" class="tvs"/><rect x="100" y="64" width="48" height="12" rx="2" fill="#3d4652"/><rect x="122" y="56" width="4" height="8" fill="#3d4652"/>
    <rect x="90" y="66" width="8" height="10" rx="2" fill="#8a6a50"/><circle cx="94" cy="60" r="7" fill="#3f8f5a"/>${illLampada(92, 16)}`,
  studio: () => `${ILL_PAV.legno}<rect x="112" y="14" width="36" height="62" rx="2" fill="#7a5a41"/><path d="M112 32h36M112 50h36" stroke="#5e4532" stroke-width="2"/><rect x="116" y="20" width="5" height="12" fill="#c96b5a"/><rect x="122" y="22" width="4" height="10" fill="#5a8ac9"/><rect x="127" y="19" width="5" height="13" fill="#c9b25a"/><rect x="117" y="38" width="5" height="12" fill="#4CC38A"/><rect x="123" y="40" width="5" height="10" fill="#9a7ac9"/>
    <rect x="14" y="50" width="78" height="5" rx="1" fill="#c9a77a"/><rect x="18" y="55" width="4" height="21" fill="#55606e"/><rect x="84" y="55" width="4" height="21" fill="#55606e"/>
    <rect x="36" y="26" width="36" height="22" rx="2" fill="#14181e"/><rect x="38" y="28" width="32" height="18" rx="1" fill="#2a5a8a"/><path d="M42 34h16M42 38h22M42 42h12" stroke="#7fb4e6" stroke-width="1.5"/><rect x="52" y="48" width="4" height="3" fill="#3d4652"/>
    <rect x="44" y="58" width="22" height="7" rx="3" fill="#3d4652"/><rect x="48" y="44" width="0" height="0"/>${illLampada(24, 32)}`,
  garage: () => `<rect width="160" height="76" fill="#232c36"/><rect y="76" width="160" height="24" fill="#3a3f46"/><path d="M14 18h132v58H14z" fill="#2d3742"/><path d="M14 26h132M14 34h132M14 42h132" stroke="#3a4552" stroke-width="2"/>
    <path d="M30 66l10-14h56l14 14z" fill="#5AB0FF"/><rect x="26" y="64" width="96" height="12" rx="4" fill="#4a8fd0"/><path d="M44 54h20v10H38zM68 54h22l10 10H68z" fill="#cfe6fa" opacity=".8"/>
    <circle cx="46" cy="78" r="7" fill="#14181e"/><circle cx="104" cy="78" r="7" fill="#14181e"/><circle cx="46" cy="78" r="3" fill="#9aa6b2"/><circle cx="104" cy="78" r="3" fill="#9aa6b2"/><rect x="118" y="66" width="6" height="3" rx="1" fill="#ffd58a"/>${illLampada(140, 6)}`,
  lavanderia: () => `<rect width="160" height="76" fill="url(#illPiast)"/>${ILL_PAV.piastrelle}<rect x="30" y="34" width="38" height="42" rx="3" fill="#eef3f8"/><rect x="30" y="34" width="38" height="8" rx="2" fill="#dfe5eb"/><circle cx="49" cy="58" r="12" fill="#9aa6b2"/><circle class="oblo" cx="49" cy="58" r="9" fill="#5AB0FF" opacity=".7"/><circle cx="62" cy="38" r="2" fill="#4CC38A"/>
    <rect x="74" y="34" width="38" height="42" rx="3" fill="#eef3f8"/><rect x="74" y="34" width="38" height="8" rx="2" fill="#dfe5eb"/><circle cx="93" cy="58" r="12" fill="#9aa6b2"/><circle cx="93" cy="58" r="9" fill="#3d4652"/>
    <path d="M122 60h24l-3 16h-18z" fill="#c9a77a"/><path d="M124 60c2-6 6-6 8 0M134 60c2-5 6-5 8 0" fill="#5AB0FF" opacity=".8"/><path d="M10 18h140" stroke="#8a95a3"/><path d="M30 18v10M40 18v8M110 18v10" stroke="#e05a5a" stroke-width="5"/>${illLampada(130, 6)}`,
  corridoio: () => `${ILL_PAV.legno}<rect x="58" y="16" width="36" height="60" rx="2" fill="#6b4f3a"/><rect x="62" y="20" width="28" height="24" rx="1" fill="#5e4532"/><rect x="62" y="48" width="28" height="24" rx="1" fill="#5e4532"/><circle cx="87" cy="47" r="2" fill="#d9b26b"/>
    <rect x="16" y="24" width="28" height="3" rx="1" fill="#8a6a50"/><path d="M20 27v6M30 27v6M40 27v6" stroke="#8a6a50" stroke-width="2"/><path d="M16 33h10l2 18H14z" fill="#3b4f7a"/><path d="M34 33h10l1 14H33z" fill="#b0453a"/>
    <path d="M40 92h80l-8-14H48z" fill="#3b4f7a" opacity=".85"/><rect x="116" y="58" width="10" height="18" rx="2" fill="#8a6a50"/><path d="M118 58v-10M122 58v-14M124 58v-8" stroke="#c9a77a" stroke-width="1.5"/>${illLampada(134, 14)}`,
  giardino: () => `<rect width="160" height="76" fill="url(#illCielo)"/><circle cx="130" cy="22" r="10" fill="#ffd58a"/><ellipse cx="40" cy="20" rx="16" ry="5" fill="#fff" opacity=".55"/><rect y="70" width="160" height="30" fill="#3f8f5a"/><path d="M0 70q40-8 80 0t80 0v6H0z" fill="#4CC38A"/>
    <rect x="34" y="44" width="6" height="30" fill="#7a5a41"/><circle cx="37" cy="36" r="16" fill="#3f8f5a"/><circle cx="28" cy="42" r="10" fill="#4CC38A"/><circle cx="46" cy="40" r="10" fill="#4CC38A"/>
    <path d="M84 72V54M96 72V54M108 72V54M120 72V54M132 72V54M144 72V54M80 60h70M80 66h70" stroke="#c9a77a" stroke-width="3"/><circle cx="70" cy="80" r="3" fill="#e05a5a"/><circle cx="76" cy="84" r="3" fill="#ffd58a"/><circle cx="64" cy="86" r="3" fill="#c96b8a"/>`,
  casa: () => `${ILL_PAV.legno}${illFin(62, 16, 36, 30)}<rect x="22" y="54" width="34" height="22" rx="4" fill="#8a5d45"/><rect x="22" y="44" width="34" height="14" rx="5" fill="#7a4f3a"/><rect x="18" y="54" width="8" height="22" rx="3" fill="#7a4f3a"/><rect x="52" y="54" width="8" height="22" rx="3" fill="#7a4f3a"/>
    <rect x="116" y="62" width="14" height="14" rx="2" fill="#8a6a50"/><circle cx="123" cy="52" r="12" fill="#3f8f5a"/><circle cx="116" cy="58" r="7" fill="#4CC38A"/>${illLampada(40, 10)}`,
};
const ILL_DEF = `<defs><radialGradient id="illGlow"><stop offset="0" stop-color="#ffd58a" stop-opacity=".9"/><stop offset="1" stop-color="#ffd58a" stop-opacity="0"/></radialGradient><linearGradient id="illMuro" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22303f"/><stop offset="1" stop-color="#1a2531"/></linearGradient><pattern id="illPiast" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="#263443"/><path d="M0 0h14v14" fill="none" stroke="#1f2b38"/></pattern><linearGradient id="illCielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a5a8a"/><stop offset="1" stop-color="#7fb4e6"/></linearGradient></defs>`;
function illustrazione(s, accesa, adatta) {
  const t = tipoIll(s);
  return `<svg class="ill ${accesa ? "accesa" : ""}" viewBox="0 0 160 100" preserveAspectRatio="${adatta ? "xMidYMax meet" : "xMidYMid slice"}" aria-hidden="true">${ILL_DEF}<rect width="160" height="100" fill="url(#illMuro)"/>${(ILL[t] || ILL.casa)()}</svg>`;
}
const _vStanzeIll = vStanze;
vStanze = function () {
  let h = _vStanzeIll();
  for (const s of stanze()) {
    const acc = s.entita.some((id) => eLuce(id) && ACCESO.includes((st(id) || {}).state));
    const rid = s.id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    h = h.replace(new RegExp(`(data-stanza="${rid}">)<span class="st-ic">[\\s\\S]*?</span>`), `$1<span class="st-ill">${illustrazione(s, acc)}</span>`);
    if (s.id === S.stanza) h = h.replace('<section class="card"><div class="tit"><div style="display:flex;align-items:center;gap:12px"><span class="st-ic grande">', `<section class="card"><div class="st-banner"><div class="st-banner-sf">${illustrazione(s, acc)}</div>${illustrazione(s, acc, true)}</div><div class="tit"><div style="display:flex;align-items:center;gap:12px"><span class="st-ic grande">`);
  }
  return h;
};

// ================================================================== Allerte meteo in home (Meteoalarm + previsioni)
const ICO_METEO = {
  vento: "M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8",
  pioggia: "M7 15a4 4 0 0 1 .5-8A6 6 0 0 1 19 9a3 3 0 0 1-1 6zM8 18l-1 3M12 18l-1 3M16 18l-1 3",
  temporale: "M7 14a4 4 0 0 1 .5-8A6 6 0 0 1 19 8a3 3 0 0 1-1 6h-1M13 11l-3 5h4l-3 5",
  grandine: "M7 14a4 4 0 0 1 .5-8A6 6 0 0 1 19 8a3 3 0 0 1-1 6zM8 18h.01M12 20h.01M16 18h.01M10 22h.01M14 22h.01",
  neve: "M12 2v20M4.9 7l14.2 10M4.9 17L19.1 7M9 4l3 2 3-2M9 20l3-2 3 2",
  caldo: "M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z",
  gelo: "M12 2v20M2 12h20M5 5l14 14M19 5L5 19",
  avviso: "M12 3l10 18H2zM12 10v5M12 18h.01",
};
const icoMeteo = (a) => { const t = (a.tipo + " " + a.titolo).toLowerCase(); const k = /vent|wind/.test(t) ? "vento" : /temporal|thunder|fulmin/.test(t) ? "temporale" : /grandin|hail/.test(t) ? "grandine" : /neve|snow|ghiacc|ice/.test(t) ? "neve" : /gelo|frost|freddo|low temp/.test(t) ? "gelo" : /caldo|heat|high temp/.test(t) ? "caldo" : /piogg|rain|alluvion|flood|idrogeo/.test(t) ? "pioggia" : "avviso"; return `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${ICO_METEO[k]}"/></svg>`; };
let meteoAperta = null, meteoTutte = false;
function htmlAllerteMeteo() {
  const l = S.meteoAllerte || []; if (!l.length || (S.cfg.meteo_allerte || {}).attive === false) return "";
  const LIV = ["", "Allerta gialla", "Allerta arancione", "Allerta rossa"];
  const tutte = meteoTutte || l.length <= 1, vis = tutte ? l : l.slice(0, 1);
  return `<section class="meteo-allerte">${vis.map((a, ix) => `<div class="m-allerta l${a.livello}" data-nx-meteo="${esc(a.id)}" role="${a.livello === 3 ? "alert" : "status"}">
    <span class="m-ic">${icoMeteo(a)}</span>
    <div class="m-testo"><small>${LIV[a.livello]} · ${esc(a.fonte === "Meteoalarm" ? "Meteoalarm ufficiale" : "dalle previsioni")}</small><b>${esc(a.titolo)}</b><span>${esc(a.fonte === "Meteoalarm" && a.da ? "Dal " + new Date(a.da).toLocaleString("it-IT", { weekday: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) + (a.a ? " al " + new Date(a.a).toLocaleString("it-IT", { weekday: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "") : a.testo)}</span>
    ${meteoAperta === a.id && a.fonte === "Meteoalarm" && a.testo ? `<p class="m-dett">${esc(a.testo)}<br><small>Avvisi di MeteoAlarm (EUMETNET). Per l'Italia non sostituiscono le allerte ufficiali della Protezione Civile.</small></p>` : ""}</div>${!tutte && ix === 0 ? `<button class="m-piu" data-nx-meteo="*" title="Mostra le altre allerte" aria-label="${l.length - 1 === 1 ? "Mostra l'altra allerta" : `Mostra altre ${l.length - 1} allerte`}">+${l.length - 1}</button>` : ""}</div>`).join("")}</section>`;
}
const _disegnaMeteo = disegna;
disegna = function () {
  _disegnaMeteo();
  if (!S.cfg || S.scheda !== "agente") return;
  const h = htmlAllerteMeteo(), v = $("#vista"); if (!h || !v) return;
  const primo = v.querySelector(".richieste, .pastiglie, .persone-home");
  if (primo) primo.insertAdjacentHTML("beforebegin", h); else v.insertAdjacentHTML("afterbegin", h);
  // meteo a sinistra e allerta a destra, sulla stessa riga
  const al = v.querySelector(".meteo-allerte"), it = v.querySelector("section.intest");
  if (al && it) { const r = document.createElement("div"); r.className = "riga-meteo"; it.before(r); r.append(it, al); }
};
document.addEventListener("click", (ev) => { const t = ev.target.closest("[data-nx-meteo]"); if (!t) return; const k = t.dataset.nxMeteo; if (k === "*") meteoTutte = true; else meteoAperta = meteoAperta === k ? null : k; disegna(); });
async function caricaAllerteMeteo() { try { const d = await api("api/meteo_allerte"); S.meteoAllerte = d.allerte; S.meteoalarm = d.meteoalarm; S.meteoFeed = d.feed; ridisegna(); } catch (e) {} }
setTimeout(caricaAllerteMeteo, 1500); setInterval(caricaAllerteMeteo, 10 * 60000);
// impostazioni
const REGIONI_IT = ["Abruzzo", "Basilicata", "Calabria", "Campania", "Emilia e Romagna", "Friuli Venezia Giulia", "Lazio", "Liguria", "Lombardia", "Marche", "Molise", "Piemonte", "Puglia", "Sardegna", "Sicilia", "Toscana", "Trentino Alto Adige", "Umbria", "Valle d'Aosta", "Veneto"];
document.addEventListener("change", async (ev) => { const t = ev.target.closest("select[data-nx-meteo-regione]"); if (!t) return; await salvaCfg({ meteo_allerte: { ...(S.cfg.meteo_allerte || {}), paese: "italy", regione: t.value } }); avviso(t.value ? "Meteoalarm: " + t.value : "Meteoalarm spento", "ok"); setTimeout(caricaAllerteMeteo, 4000); });
const _pannelliMeteo = pannelli;
pannelli = function () {
  const P = _pannelliMeteo();
  const m = () => ({ attive: true, vento: [50, 70, 90], pioggia: [8, 20, 40], caldo: [35, 38, 41], gelo: [0, -5, -10], ...(S.cfg.meteo_allerte || {}) });
  const riga = (k, nome, unita) => `<div class="m-soglie"><b>${nome}</b>${["gialla", "arancione", "rossa"].map((n, i) => `<label><span class="pallino l${i + 1}"></span><input type="number" step="1" value="${m()[k][i]}" data-nx-soglia="${k}|${i}" aria-label="${nome} allerta ${n}"> ${unita}</label>`).join("")}</div>`;
  P.meteo_allerte = { cat: "avvisi", ic: "goccia", tit: "Allerte meteo", kw: "allerta meteo meteoalarm vento pioggia temporale neve gelo caldo protezione civile", html: () => {
    const ma = S.meteoalarm || [];
    return `<div class="voce-imp"><div><b>Mostra le allerte meteo in home</b><small>Un avviso in cima alla home quando sono previsti vento forte, pioggia forte, temporali, neve, grandine, caldo o gelo nelle prossime 24 ore.</small></div><button class="tg ${m().attive !== false ? "on" : ""}" data-nx-meteo-on aria-label="Mostra le allerte meteo"></button></div>
    <div class="gruppo">Meteoalarm (avvisi ufficiali EUMETNET)</div>
    <label class="campo">La tua regione<span>Nexalia legge gli avvisi direttamente da Meteoalarm, senza configurare nulla in Home Assistant.</span><select data-nx-meteo-regione><option value="">Non usare Meteoalarm</option>${REGIONI_IT.map((r) => `<option ${m().regione === r ? "selected" : ""}>${r}</option>`).join("")}</select></label>
    ${m().regione ? `<p class="mut">${S.meteoFeed && S.meteoFeed.ok ? `Collegato: ${S.meteoFeed.voci ? (S.meteoFeed.voci === 1 ? "1 avviso attivo" : S.meteoFeed.voci + " avvisi attivi") + " per " + esc(m().regione) : "nessun avviso attivo per " + esc(m().regione)}.` : S.meteoFeed && S.meteoFeed.errore ? "Meteoalarm non risponde (" + esc(S.meteoFeed.errore) + "). Riprovo tra poco." : "Collegamento a Meteoalarm…"}</p>` : ""}
    ${ma.length ? `<p class="mut">Uso anche il sensore di Home Assistant: ${ma.map((id) => esc(nomeE(id))).join(", ")}.</p>` : ""}
    <p class="mut" style="font-size:13px">Per l'Italia gli avvisi Meteoalarm vengono dall'Aeronautica Militare e non sostituiscono le allerte ufficiali della Protezione Civile.</p>
    <div class="gruppo">Soglie per le previsioni</div>
    ${riga("vento", "Raffiche di vento", "km/h")}${riga("pioggia", "Pioggia", "mm/h")}${riga("caldo", "Caldo", "°")}${riga("gelo", "Gelo (sotto)", "°")}`;
  } };
  return P;
};
document.addEventListener("click", async (ev) => { if (!ev.target.closest("[data-nx-meteo-on]")) return; const m = S.cfg.meteo_allerte || {}; await salvaCfg({ meteo_allerte: { ...m, attive: m.attive === false } }); disegna(); });
document.addEventListener("change", async (ev) => {
  const t = ev.target.closest("input[data-nx-soglia]"); if (!t) return;
  const [k, i] = t.dataset.nxSoglia.split("|"), m = { attive: true, vento: [50, 70, 90], pioggia: [8, 20, 40], caldo: [35, 38, 41], gelo: [0, -5, -10], ...(S.cfg.meteo_allerte || {}) };
  const v = [...m[k]]; v[+i] = Number(t.value); await salvaCfg({ meteo_allerte: { ...m, [k]: v } }); avviso("Soglia salvata", "ok"); setTimeout(caricaAllerteMeteo, 1500);
});

// ================================================================== Aggiornamenti delle app: piccoli, in alto a destra vicino all'ingranaggio (non più nella home)
const _vPastiglieAgg = vPastiglie;
vPastiglie = function () { const p = S.cfg.pastiglie; if (!p || !p.attive) return _vPastiglieAgg(); const a0 = p.attive; p.attive = a0.filter((k) => k !== "aggiornamenti"); try { return _vPastiglieAgg(); } finally { p.attive = a0; } };
const _vWidgetAgg = vWidget;
vWidget = function () { const h = _vWidgetAgg(); return h.replace(/<button class="widget[^"]*" data-nx-widget="aggiornamenti">[\s\S]*?<\/button>/, "").replace('<section class="widget-griglia"></section>', ""); };
const _disegnaAgg = disegna;
disegna = function () {
  _disegnaAgg();
  const vecchio = document.querySelector("#schede .agg-mini"); if (vecchio) vecchio.remove();
  if (!S.cfg) return;
  let u = []; try { u = calcolaWidget("aggiornamenti").ids || []; } catch (e) {}
  if (!u.length) return;
  const b = `<button class="agg-mini" data-nx-widget="aggiornamenti" title="${u.length} ${u.length === 1 ? "aggiornamento" : "aggiornamenti"} da installare: ${esc(u.map(nomeE).join(", "))}">${ico("aggiorna", "s")}<span>${u.length}</span></button>`;
  const sch = $("#schede"); if (sch) sch.insertAdjacentHTML("afterbegin", b);
};


// ================================================================== Antifurto: mappa dei sensori e PIN di Nexalia
const _vSicurezzaMappa = vSicurezza;
vSicurezza = function () {
  const h = _vSicurezzaMappa();
  const { ss, p } = piantaStanze();
  const sens = ss.flatMap((s) => pinStanza(s).filter(eSensoreSic).map((id) => ({ id, s })));
  if (!ss.length) return h;
  let maxX = 0, maxY = 0; for (const s of ss) { const r = p[s.id]; maxX = Math.max(maxX, r.x + r.w); maxY = Math.max(maxY, r.y + r.h); }
  const armato = allarmeInserito(), scattato = Object.keys(S.stati).some((id) => dom(id) === "alarm_control_panel" && st(id).state === "triggered");
  const stanzeSvg = ss.map((s) => {
    const r = p[s.id], lista = pinStanza(s), aperti = lista.filter((id) => eSensoreSic(id) && st(id).state === "on");
    const cls = aperti.length ? (armato ? "allarme" : "aperta") : "";
    const pin = lista.map((id, i) => {
      if (!eSensoreSic(id)) return "";
      const pos = posPin(id, i), on = st(id).state === "on", cx = r.x + r.w * pos.x / 100, cy = r.y + r.h * pos.y / 100;
      return `<g class="ms ${on ? "on" : ""} ${on && armato ? "allarme" : ""}" data-nx-mappa-sens="${esc(id)}" transform="translate(${cx} ${cy})"><title>${esc(nomeE(id))}: ${esc(testoStato(id))}</title><circle r=".32"/>${eApertura(id) ? `<rect x="-.12" y="-.16" width=".24" height=".32" rx=".03"/>` : `<circle class="mv" r=".1"/>`}</g>`;
    }).join("");
    return `<g class="mst ${cls}"><rect x="${r.x + .04}" y="${r.y + .04}" width="${r.w - .08}" height="${r.h - .08}" rx=".18"/><text x="${r.x + .3}" y="${r.y + .55}">${esc(s.nome)}</text>${pin}</g>`;
  }).join("");
  const aperti = sens.filter((x) => st(x.id).state === "on");
  const card = `<section class="card mappa-sic ${scattato ? "scattato" : ""}" style="margin-top:16px"><div class="tit"><div><h2>Mappa della casa</h2><div class="mut" style="font-size:13px">${sens.length ? (aperti.length ? aperti.length + (aperti.length === 1 ? " sensore aperto o attivo: " : " sensori aperti o attivi: ") + esc(aperti.slice(0, 3).map((x) => nomeE(x.id)).join(", ")) + (aperti.length > 3 ? "…" : "") : "Tutto chiuso, nessun movimento.") : "Nessun sensore di porte, finestre o movimento nelle stanze."}</div></div>${completa() ? `<button class="btn pic" data-nx-mappa-sposta>Sposta i sensori</button>` : ""}</div>
    <svg class="mappa" viewBox="-.2 -.2 ${maxX + .4} ${maxY + .4}" role="img" aria-label="Mappa dei sensori della casa">${stanzeSvg}</svg>
    <div class="legenda"><span><i class="l-ok"></i>Chiuso</span><span><i class="l-ap"></i>Aperto / movimento</span><span><i class="l-al"></i>Aperto con l'allarme inserito</span></div></section>`;
  const cam = '<section class="card" style="margin-top:16px"><h2>Telecamere';
  return h.includes(cam) ? h.replace(cam, card + cam) : h + card;
};
document.addEventListener("click", (ev) => {
  const g = ev.target.closest("[data-nx-mappa-sens]"); if (g) { const id = g.dataset.nxMappaSens; return avviso(nomeE(id) + ": " + testoStato(id)); }
  if (ev.target.closest("[data-nx-mappa-sposta]")) { modifica3d = true; vai("casa3d"); avviso("Trascina i sensori nel punto giusto di ogni stanza, poi premi Fine", "ok"); }
});

// impostazioni: PIN di Nexalia
const _pannelliPin = pannelli;
pannelli = function () {
  const P = _pannelliPin();
  P.antifurto_pin = { cat: "sicurezza", ic: "sicurezza", tit: "PIN dell'antifurto", kw: "pin codice antifurto allarme disinserire inserire sicurezza tastierino", html: () => {
    const cp = S.cfg.antifurto_pin || {};
    if (!completa() && !cp.attivo) return bloccoCompleta("Il PIN dell'antifurto è incluso nella licenza completa", "Dalla plancia l'antifurto si disinserisce solo dopo aver digitato il PIN.");
    if (!completa()) return `<p class="mut">Il PIN che hai impostato resta attivo: dalla plancia l'antifurto si disinserisce solo dopo averlo digitato. Per cambiarlo serve la licenza completa.</p>
    <div class="voce-imp"><div><b>Stato</b><small>PIN attivo</small></div><span class="badge casa">Attivo</span></div>
    <label class="campo">PIN attuale<input type="password" inputmode="numeric" maxlength="8" id="nxPinVecchio" autocomplete="off"></label>
    <div class="riga" style="margin:10px 0 16px"><button class="btn r" data-nx-pin-togli>Togli il PIN</button></div>
    ${bloccoCompleta("Cambia il PIN con la licenza completa", "Scegli un nuovo PIN e decidi se chiederlo anche per inserire l'antifurto.")}`;
    const chiede = Object.keys(S.stati).filter((id) => dom(id) === "alarm_control_panel" && attr(id, "code_format"));
    return `<p class="mut">Con il PIN, dalla plancia l'antifurto si disinserisce solo dopo averlo digitato. Serve soprattutto se la tua centrale non chiede già un codice. Il PIN resta solo su questo Home Assistant, protetto.</p>
    ${chiede.length ? `<p class="mut">${esc(chiede.map(nomeE).join(", "))} ${chiede.length === 1 ? "chiede" : "chiedono"} già il ${chiede.length === 1 ? "suo" : "loro"} codice: per ${chiede.length === 1 ? "questa centrale" : "queste centrali"} Nexalia usa quello.</p>` : ""}
    <div class="voce-imp"><div><b>Stato</b><small>${cp.attivo ? "PIN attivo" : "Nessun PIN: chi usa la plancia può disinserire l'antifurto"}</small></div><span class="badge ${cp.attivo ? "casa" : "fuori"}">${cp.attivo ? "Attivo" : "Spento"}</span></div>
    ${cp.attivo ? `<label class="campo">PIN attuale<input type="password" inputmode="numeric" maxlength="8" id="nxPinVecchio" autocomplete="off"></label>` : ""}
    <label class="campo">${cp.attivo ? "Nuovo PIN" : "Scegli il PIN"}<span>Da 4 a 8 cifre</span><input type="password" inputmode="numeric" maxlength="8" id="nxPinNuovo" autocomplete="new-password"></label>
    <label class="campo">Ripeti il PIN<input type="password" inputmode="numeric" maxlength="8" id="nxPinNuovo2" autocomplete="new-password"></label>
    <div class="riga" style="margin:10px 0 16px"><button class="btn p" data-nx-pin-salva>${cp.attivo ? "Cambia il PIN" : "Attiva il PIN"}</button>${cp.attivo ? `<button class="btn r" data-nx-pin-togli>Togli il PIN</button>` : ""}</div>
    ${cp.attivo ? `<div class="voce-imp"><div><b>Chiedi il PIN anche per inserire</b><small>Spento: si inserisce con un tocco, il PIN serve solo per disinserire.</small></div><button class="tg ${cp.inserire ? "on" : ""}" data-nx-pin-inserire aria-label="Chiedi il PIN anche per inserire"></button></div>` : ""}
    <p class="mut" style="font-size:13px">Dopo 5 PIN sbagliati il tastierino si blocca per qualche minuto e lo trovi scritto nel diario.</p>`;
  } };
  return P;
};
document.addEventListener("click", async (ev) => {
  const t = ev.target.closest("[data-nx-pin-salva],[data-nx-pin-togli],[data-nx-pin-inserire]"); if (!t) return;
  const v = (k) => { const e = document.getElementById(k); return e ? e.value.trim() : ""; };
  let corpo;
  if (t.dataset.nxPinSalva !== undefined) {
    if (!/^\d{4,8}$/.test(v("nxPinNuovo"))) return avviso("Il PIN deve avere da 4 a 8 cifre", "err");
    if (v("nxPinNuovo") !== v("nxPinNuovo2")) return avviso("I due PIN non coincidono", "err");
    corpo = { vecchio: v("nxPinVecchio"), nuovo: v("nxPinNuovo") };
  } else if (t.dataset.nxPinTogli !== undefined) corpo = { vecchio: v("nxPinVecchio"), nuovo: "" };
  else { const pv = v("nxPinVecchio"); if (!pv) return avviso("Scrivi prima il PIN attuale", "err"); corpo = { vecchio: pv, inserire: !(S.cfg.antifurto_pin || {}).inserire }; }
  try { const r = await api("api/allarme/pin", { metodo: "POST", corpo }); S.cfg = r.config; avviso(corpo.nuovo === "" ? "PIN tolto" : corpo.nuovo ? "PIN salvato" : "Impostazione salvata", "ok"); disegna(); }
  catch (e) { avviso(e.message, "err"); }
});

// ================================================================== Backup automatico: sopravvive alla reinstallazione
let bkAuto = null, bkChiesto = false;
async function caricaBkAuto() { try { bkAuto = await api("api/backup/auto"); } catch (e) { bkAuto = { elenco: [], errore: e.message }; } const el = document.getElementById("nxBkAuto"); if (el) el.innerHTML = htmlBkAuto(); }
function htmlBkAuto() {
  if (!bkAuto) return '<div class="dim">Controllo i backup…</div>';
  const g = (d) => new Date(d).toLocaleDateString("it-IT", { weekday: "short", day: "numeric", month: "long" });
  return `${bkAuto.errore ? `<p class="mut" style="color:var(--rosso)">Non riesco a scrivere nella cartella dei backup: ${esc(bkAuto.errore)}. Aggiorna Nexalia e riavviala.</p>` : `<p class="mut">Nexalia salva da sola le impostazioni ogni volta che le cambi, e ne tiene una copia al giorno per 7 giorni. I backup sono nella cartella <b>share/nexalia</b> di Home Assistant: restano anche se disinstalli Nexalia. Quando la reinstalli, te li propone appena la apri.</p>`}
    ${bkAuto.elenco && bkAuto.elenco.length ? `<div class="elenco-bk">${bkAuto.elenco.map((b) => `<div class="voce-imp"><div><b>${g(b.giorno)}</b></div><button class="btn pic" data-nx-bk-auto="${esc(b.file)}">Ripristina</button></div>`).join("")}</div>` : '<div class="dim">Ancora nessun backup automatico: il primo arriva tra un minuto.</div>'}`;
}
const _pannelliBk = pannelli;
pannelli = function () {
  const P = _pannelliBk();
  if (P.backup) { const h0 = P.backup.html; P.backup = { ...P.backup, kw: (P.backup.kw || "") + " automatico reinstallazione reinstallare", html: () => { setTimeout(caricaBkAuto, 0); setTimeout(caricaBkCloud, 0); return `<div class="gruppo">Backup nel cloud</div><div id="nxBkCloud">${htmlBkCloud()}</div><div class="gruppo">Backup automatico</div><div id="nxBkAuto">${htmlBkAuto()}</div><div class="gruppo">Backup su file</div>` + h0(); } }; }
  return P;
};
// ---- backup nel cloud, legato alla licenza (completa)
let bkCloud = null;
async function caricaBkCloud() { if (!completa()) return; try { bkCloud = await api("api/backup/cloud"); } catch (e) { bkCloud = { errore: e.message }; } const el = document.getElementById("nxBkCloud"); if (el) el.innerHTML = htmlBkCloud(); }
function htmlBkCloud() {
  if (!completa()) return bloccoCompleta("Il backup nel cloud è incluso nella licenza completa", "Le impostazioni della plancia restano al sicuro anche se cambi computer: basta inserire la licenza.");
  if (!bkCloud) return '<div class="dim">Controllo il cloud…</div>';
  const q = (d) => new Date(d).toLocaleString("it-IT", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  const r = bkCloud.remoto || (bkCloud.ultimo ? { data: bkCloud.ultimo } : null);
  return `<p class="mut">Ogni notte, e 10 minuti dopo ogni modifica, Nexalia salva una copia cifrata delle impostazioni sul server delle licenze. Se cambi computer o reinstalli Home Assistant, ti basta inserire la licenza: Nexalia ti propone di ripristinare la plancia com'era.</p>
    ${bkCloud.errore ? `<p class="mut" style="color:var(--rosso)">Ultimo tentativo non riuscito: ${esc(bkCloud.errore)}</p>` : ""}
    <div class="voce-imp"><div><b>${r ? "Ultimo backup: " + esc(q(r.data)) : "Ancora nessun backup nel cloud"}</b></div></div>
    <div class="riga"><button class="btn p" data-nx-bk-cloud="salva">Salva ora</button>${r ? `<button class="btn" data-nx-bk-cloud="ripristina">Ripristina dal cloud</button>` : ""}</div>`;
}
document.addEventListener("click", async (ev) => {
  const t = ev.target.closest("[data-nx-bk-cloud]"); if (!t) return;
  const azione = t.dataset.nxBkCloud;
  if (azione === "ripristina" && !confirm("Ripristinare le impostazioni salvate nel cloud? Quelle attuali vengono sostituite.")) return;
  t.disabled = true;
  try { const r = await api("api/backup/cloud", { metodo: "POST", corpo: { azione } }); avviso(azione === "salva" ? "Backup salvato nel cloud" : "Plancia ripristinata dal cloud", "ok"); if (azione === "ripristina") { S.cfg = r.config; return carica(); } caricaBkCloud(); }
  catch (e) { avviso(e.message, "err"); t.disabled = false; }
});
function mostraBackupTrovato() {
  const b = S.cfg.backup_trovato; if (!b) return;
  const quando = new Date(b.data).toLocaleString("it-IT", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
  finestra(`<div class="tit"><h2>Ho trovato un backup di Nexalia</h2></div>
    <p>${b.cloud ? "È nel cloud di Nexalia, legato alla tua licenza, ed è" : "È"} del <b>${esc(quando)}</b>. Vuoi ritrovare la plancia com'era: stanze, Casa 3D, home, scenari${b.cloud ? " e impostazioni" : ", impostazioni e licenza"}?</p>
    <p class="mut">Se scegli di partire da zero, il vecchio backup viene sostituito dalle nuove impostazioni.</p>
    <div class="riga" style="margin-top:12px"><span class="spazio"></span><button class="btn" data-nx-bk-trovato="ignora">Parti da zero</button><button class="btn p" data-nx-bk-trovato="ripristina">Ripristina</button></div>`);
}
const _disegnaBk = disegna;
disegna = function () { _disegnaBk(); if (S.cfg && S.cfg.backup_trovato && !bkChiesto) { bkChiesto = true; setTimeout(mostraBackupTrovato, 300); } };
document.addEventListener("click", async (ev) => {
  const t = ev.target.closest("[data-nx-bk-trovato],[data-nx-bk-auto]"); if (!t) return;
  let corpo;
  if (t.dataset.nxBkTrovato) corpo = { azione: t.dataset.nxBkTrovato };
  else { if (!confirm("Ripristinare le impostazioni di questo giorno? Quelle attuali vengono sostituite.")) return; corpo = { azione: "ripristina", file: t.dataset.nxBkAuto }; }
  t.disabled = true;
  try { const r = await api("api/backup/auto", { metodo: "POST", corpo }); $("#finestra").hidden = true; S.cfg = r.config; avviso(corpo.azione === "ignora" ? "Ok, si parte da zero" : "Plancia ripristinata", "ok"); return carica(); }
  catch (e) { avviso(e.message, "err"); t.disabled = false; }
});

// ================================================================== Icone personalizzate: libreria per ogni dispositivo
Object.assign(IC, {
  piantana: "M9 3h6l2 7H7zM12 10v10M8 21h8",
  striscia_led: "M2 9h20v6H2zM6 9v6M10 9v6M14 9v6M18 9v6",
  applique: "M8 4h8l-2 6h-4zM12 10v4M8 18a4 4 0 0 1 8 0",
  lampadario: "M12 2v4M5 10h14M7 10l-2 6h4zM17 10l-2 6h4zM12 6l-2 4h4z",
  lampada_scrivania: "M5 21h8M9 21v-6l7-5M16 10l-3-4 3-3 4 3zM9 15l-2-2",
  candela: "M10 10h4v11h-4zM12 5c1 1 1.5 2 0 3.5-1.5-1.5-1-2.5 0-3.5z",
  condizionatore: "M3 5h18v8H3zM6 9h12M7 17c0 1.5 1 2.5 1 4M12 17v4M17 17c0 1.5-1 2.5-1 4",
  termosifone: "M5 6v13M9 6v13M13 6v13M17 6v13M3 17h18M3 8h18",
  caldaia: "M6 2h12v20H6zM9 6h6M12 18c-1.4 0-2.4-1-2.4-2.4 0-1.5 2.4-4 2.4-4s2.4 2.5 2.4 4c0 1.4-1 2.4-2.4 2.4z",
  deumidificatore: "M7 3h10v18H7zM10 7h4M12 11c1.5 2 2 3 2 4a2 2 0 0 1-4 0c0-1 .5-2 2-4z",
  caminetto: "M2 4h20v3H2zM4 7v14h16V7M8 21v-6h8v6M12 13c-1.2 0-2-.8-2-2 0-1.5 2-3.5 2-3.5s2 2 2 3.5c0 1.2-.8 2-2 2z",
  frigo: "M6 2h12v20H6zM6 10h12M9 5v2M9 13v3",
  forno: "M3 4h18v16H3zM3 8h18M7 12h10v5H7zM7 6h.01M11 6h.01",
  microonde: "M2 5h20v14H2zM5 8h11v8H5zM19 9v.01M19 13v.01",
  lavastoviglie: "M5 2h14v20H5zM5 6h14M8 4h.01M12 14m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0",
  asciugatrice: "M5 2h14v20H5zM5 6h14M8 4h.01M12 14m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0",
  caffe: "M4 8h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 10h2a2 2 0 0 1 0 4h-2M8 3v2M12 3v2",
  tv: "M3 5h18v12H3zM8 21h8M12 17v4",
  altoparlante: "M6 2h12v20H6zM12 14m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M12 6h.01",
  console: "M6 9h12a4 4 0 0 1 0 8c-1.5 0-2.5-1-3-2H9c-.5 1-1.5 2-3 2a4 4 0 0 1 0-8zM8 11v4M6 13h4M15 12h.01M18 14h.01",
  wifi: "M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M2 9a14 14 0 0 1 20 0M12 20h.01",
  telefono: "M7 2h10v20H7zM11 18h2",
  tablet: "M4 3h16v18H4zM11 18h2",
  server: "M3 4h18v6H3zM3 14h18v6H3zM7 7h.01M7 17h.01",
  garage: "M3 21V9l9-6 9 6v12M7 21v-8h10v8M7 16h10",
  citofono: "M7 2h10v20H7zM12 7m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M10 13h4M10 16h4",
  sirena: "M7 18v-6a5 5 0 0 1 10 0v6M5 21h14M5 18h14M12 2v2M4.2 5.2l1.4 1.4M19.8 5.2l-1.4 1.4",
  irrigazione: "M12 21v-6M8 21h8M12 15L6 9M12 15l6-6M12 15V7M5 6h.01M19 6h.01M12 4h.01",
  tenda: "M3 3h18M5 3v18c2-3 4-3 5 0V3M19 3v18c-2-3-4-3-5 0V3",
  tenda_sole: "M2 10l10-7 10 7zM12 10v11M8 21h8",
  doccia: "M4 21V8a4 4 0 0 1 8 0M12 8h6l-1 3h-4zM14 15v.01M16 17v.01M18 15v.01M15 19v.01M17 21v.01",
  ricarica_auto: "M6 3h8v18H6zM4 21h12M10 8l-1.5 3h3L10 14M14 9h2a2 2 0 0 1 2 2v5a1 1 0 0 0 2 0V8l-2-2",
  bici: "M5.5 17.5m-3.5 0a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0M18.5 17.5m-3.5 0a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0M5.5 17.5L9 9h6l3.5 8.5M12 17.5L9 9M14 6h2",
  acquario: "M3 6h18v14H3zM3 10h18M8 15c2-2 4-2 6 0-2 2-4 2-6 0zM14 15l2-1.5v3z",
  culla: "M4 10h16v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM8 20v2M16 20v2M4 10a8 8 0 0 1 8-6",
  interruttore: "M7 2h10v20H7zM10 6h4v12h-4zM10 12h4",
  luna: "M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z",
});
document.getElementById("icone").innerHTML = Object.entries(IC).map(([k, d]) => `<symbol id="i-${k}" viewBox="0 0 24 24"><path d="${d}"/></symbol>`).join("");
const LIB_ICONE = [
  ["Luci", [["luci", "Lampadina"], ["piantana", "Piantana"], ["lampadario", "Lampadario"], ["applique", "Applique"], ["lampada_scrivania", "Lampada da scrivania"], ["striscia_led", "Striscia LED"], ["candela", "Candela atmosfera"], ["stella", "Decorazione"], ["interruttore", "Interruttore"], ["presa", "Presa"]]],
  ["Clima", [["clima", "Termostato"], ["condizionatore", "Condizionatore"], ["termosifone", "Termosifone"], ["caldaia", "Caldaia"], ["caminetto", "Caminetto"], ["ventola", "Ventilatore"], ["deumidificatore", "Deumidificatore"], ["termometro", "Temperatura"], ["goccia", "Umidità"], ["neve", "Freddo"], ["caldo", "Caldo"]]],
  ["Elettrodomestici", [["lavatrice", "Lavatrice"], ["asciugatrice", "Asciugatrice"], ["lavastoviglie", "Lavastoviglie"], ["frigo", "Frigorifero"], ["forno", "Forno"], ["microonde", "Microonde"], ["fornello", "Piano cottura"], ["caffe", "Macchina del caffè"], ["robot", "Robot aspirapolvere"], ["rubinetto", "Rubinetto"]]],
  ["Media e tecnologia", [["tv", "TV"], ["media", "Lettore multimediale"], ["altoparlante", "Altoparlante"], ["musica", "Musica"], ["radio", "Radio"], ["console", "Console"], ["computer", "Computer"], ["tablet", "Tablet"], ["telefono", "Telefono"], ["stampante", "Stampante"], ["wifi", "Wi-Fi"], ["server", "Server / NAS"], ["rete", "Rete"]]],
  ["Sicurezza e accessi", [["sicurezza", "Antifurto"], ["sirena", "Sirena"], ["telecamere", "Telecamera"], ["campanello", "Campanello"], ["citofono", "Citofono"], ["lucchetto", "Serratura"], ["porte", "Porta"], ["garage", "Garage"], ["cancello", "Cancello"], ["finestra", "Finestra"], ["tapparelle", "Tapparella"], ["tenda", "Tenda"], ["movimento", "Movimento"], ["fumo", "Fumo"], ["allagamento", "Allagamento"]]],
  ["Casa ed esterno", [["casa", "Casa"], ["divano", "Soggiorno"], ["letto", "Camera"], ["culla", "Cameretta"], ["bagno", "Bagno"], ["doccia", "Doccia"], ["pianta", "Pianta"], ["albero", "Giardino"], ["irrigazione", "Irrigazione"], ["tenda_sole", "Tenda da sole"], ["piscina", "Piscina"], ["acquario", "Acquario"], ["zampa", "Animali"], ["auto", "Auto"], ["ricarica_auto", "Ricarica auto"], ["bici", "Bici"]]],
  ["Energia e altro", [["energia", "Energia"], ["solare", "Fotovoltaico"], ["batteria", "Batteria"], ["ups", "UPS"], ["sensore", "Sensore"], ["orologio", "Orologio"], ["calendario", "Calendario"], ["luna", "Notte"], ["cuore", "Preferito"], ["sport", "Sport"], ["cubo", "Altro"]]],
].map(([c, l]) => [c, l.filter(([k]) => IC[k])]);
function pickerIcone(sel, attr, auto) {
  return `<label class="campo" style="margin:4px 0 10px"><input type="search" placeholder="Cerca un'icona (es. TV, forno, garage)" data-nx-cerca-icona autocomplete="off"></label>
  <div class="lib-icone">${auto ? `<div class="icone-sel" style="margin-bottom:10px"><button type="button" class="${!sel ? "on" : ""}" ${attr}="" aria-label="Automatica" data-n="automatica">Auto</button></div>` : ""}
  ${LIB_ICONE.map(([c, l]) => `<div class="lib-cat"><div class="gruppo">${c}</div><div class="icone-sel">${l.map(([k, n]) => `<button type="button" class="${sel === k ? "on" : ""}" ${attr}="${k}" aria-label="${esc(n)}" title="${esc(n)}" data-n="${esc(n.toLowerCase())}">${ico(k)}</button>`).join("")}</div></div>`).join("")}</div>`;
}
document.addEventListener("input", (ev) => {
  const t = ev.target.closest("[data-nx-cerca-icona]"); if (!t) return;
  const q = t.value.trim().toLowerCase(), box = t.closest(".pannello, .ed-box, .ed-corpo, body").querySelector(".lib-icone"); if (!box) return;
  box.querySelectorAll(".lib-cat").forEach((cat) => { let n = 0; cat.querySelectorAll("button").forEach((b) => { const ok = !q || b.dataset.n.includes(q); b.hidden = !ok; if (ok) n++; }); cat.hidden = !n; });
});
// tocco lungo su una tessera: cambia l'icona di quel dispositivo
let tLungo = null, lungoXY = null, lungoFatto = 0;
document.addEventListener("pointerdown", (ev) => {
  const t = ev.target.closest(".tess[data-id]"); if (!t || S.configuratore === false || ev.target.closest("input,.tg,[data-nx-pref],[data-nx-nascondi],button.mini")) return;
  lungoXY = [ev.clientX, ev.clientY]; clearTimeout(tLungo);
  tLungo = setTimeout(() => { lungoFatto = Date.now(); finestraIcona(t.dataset.id); }, 650);
}, true);
["pointerup", "pointercancel", "scroll"].forEach((e) => document.addEventListener(e, () => clearTimeout(tLungo), true));
document.addEventListener("pointermove", (ev) => { if (lungoXY && Math.hypot(ev.clientX - lungoXY[0], ev.clientY - lungoXY[1]) > 10) clearTimeout(tLungo); }, true);
document.addEventListener("click", (ev) => { if (Date.now() - lungoFatto < 900 && ev.target.closest(".tess[data-id]")) { ev.preventDefault(); ev.stopPropagation(); } }, true);
document.addEventListener("contextmenu", (ev) => { if (ev.target.closest(".tess[data-id]") && Date.now() - lungoFatto < 900) ev.preventDefault(); });
function finestraIcona(id) {
  if (!st(id)) return;
  finestra(`<div class="tit"><h2>Icona di ${esc(nomeE(id))}</h2><button class="btn pic" data-chiudi aria-label="Chiudi">${ico("chiudi", "s")}</button></div>
    <p class="mut" style="margin-top:0">Scegli come vuoi vedere questo dispositivo in tutta la plancia. "Auto" usa l'icona scelta da Nexalia.</p>
    ${pickerIcone(pers(id).icona || "", `data-nx-ic-tess="${esc(id)}" data-v`, true)}`);
}
document.addEventListener("click", async (ev) => {
  const b = ev.target.closest("[data-nx-ic-tess]"); if (!b) return;
  const id = b.dataset.nxIcTess, k = b.dataset.v || "", p = { ...(S.cfg.personalizza || {}) }, v = { ...(p[id] || {}) };
  if (k) v.icona = k; else delete v.icona;
  if (Object.keys(v).length) p[id] = v; else delete p[id];
  try { await salvaCfg({ personalizza: p }); $("#finestra").hidden = true; avviso("Icona cambiata", "ok"); disegna(); } catch (e) { avviso(e.message, "err"); }
});

// ================================================================== Diagnosi con un tocco
const ERRORI_JS = [];
window.addEventListener("error", (e) => { ERRORI_JS.push(new Date().toLocaleTimeString("it-IT") + " " + (e.message || "errore") + (e.filename ? " (" + e.filename.split("/").pop() + ":" + e.lineno + ")" : "")); if (ERRORI_JS.length > 20) ERRORI_JS.shift(); });
window.addEventListener("unhandledrejection", (e) => { ERRORI_JS.push(new Date().toLocaleTimeString("it-IT") + " " + ((e.reason && e.reason.message) || String(e.reason))); if (ERRORI_JS.length > 20) ERRORI_JS.shift(); });
let diagRapporto = null;
async function creaDiagnosi() {
  const r = (await api("api/diagnosi")).diagnosi, h = haPadre(), pn = pannelloNx();
  let sys = null, usr = null;
  try { sys = (await h.callWS({ type: "frontend/get_system_data", key: "core" })).value || {}; } catch (e) {}
  try { usr = (await h.callWS({ type: "frontend/get_user_data", key: "core" })).value || {}; } catch (e) {}
  const admin = h && h.user ? !!h.user.is_admin : null;
  const pred = sys ? sys.default_panel === pn : null, predUtente = usr ? usr.default_panel || "" : null;
  const controlli = [
    [r.ha.collegato, "Collegamento a Home Assistant", r.ha.collegato ? "Collegato" + (r.ha.versione ? " (" + r.ha.versione + ")" : "") : "Non collegato"],
    [r.ha.scollegamenti < 5, "Stabilità del collegamento", r.ha.scollegamenti ? r.ha.scollegamenti + " scollegamenti da quando è accesa" + (r.ha.ultimo_scollegamento ? ", l'ultimo: " + r.ha.ultimo_scollegamento : "") : "Nessuno scollegamento"],
    [!S.aggiornamento, "Versione", "Nexalia " + r.nexalia + (S.aggiornamento ? " · disponibile la " + S.aggiornamento.versione : " · aggiornata")],
    [r.licenza.stato === "attiva" || r.licenza.stato === "gratuita", "Licenza", { attiva: "Attiva", gratuita: "Versione gratuita", scaduta: "Scaduta", non_valida: "Non valida" }[r.licenza.stato] || r.licenza.stato],
    [admin !== false, "Utente amministratore", admin === null ? "Non verificabile" : admin ? "Sì" : "No: alcune impostazioni non si possono salvare"],
    [pred !== false, "Nexalia plancia predefinita", pred === null ? "Non verificabile" : pred ? "Sì, per tutti" : "No"],
    [!(predUtente && predUtente !== pn), "Plancia scelta nel profilo", predUtente === null ? "Non verificabile" : predUtente && predUtente !== pn ? "Il profilo usa " + predUtente + " (vince sulla scelta per tutti)" : "Automatica"],
    [r.non_disponibili < 10, "Dispositivi non disponibili", r.non_disponibili + " su " + r.entita],
    [!r.backup.errore, "Backup automatico", r.backup.errore ? "Errore: " + r.backup.errore : r.backup.ultimo ? "Ultimo: " + new Date(r.backup.ultimo).toLocaleString("it-IT") : "In attesa del primo"],
    [!ERRORI_JS.length, "Errori nella pagina", ERRORI_JS.length ? pl(ERRORI_JS.length, "errore", "errori") : "Nessuno"],
  ];
  const testo = [
    "RAPPORTO DIAGNOSI NEXALIA", "Creato: " + new Date().toLocaleString("it-IT"), "",
    ...controlli.map(([ok, n, v]) => (ok ? "[OK] " : "[!!] ") + n + ": " + v), "",
    "Nexalia " + r.nexalia + " · Node " + r.node + " · acceso da " + r.acceso_da_min + " min · memoria " + r.memoria_mb + " MB",
    "Home Assistant " + (r.ha.versione || "?") + " · entità " + r.entita + " · aree " + r.aree,
    "Licenza: " + r.licenza.stato + (r.licenza.codice ? " (" + r.licenza.codice + ")" : "") + (r.licenza.scadenza ? " · scade " + new Date(r.licenza.scadenza).toLocaleDateString("it-IT") : "") + " · fuori casa: " + (r.licenza.fuori_casa ? "sì" : "no") + (r.licenza.messaggio ? " · " + r.licenza.messaggio : ""),
    "Tema: " + r.tema + " · PIN antifurto: " + (r.antifurto_pin ? "sì" : "no") + " · pannello: " + pn,
    "Apparecchio: " + navigator.userAgent, "Schermo: " + screen.width + "×" + screen.height + " · finestra " + innerWidth + "×" + innerHeight + " · " + (matchMedia("(display-mode: standalone)").matches ? "app" : "browser"),
    "", "ERRORI DELLA PAGINA:", ...(ERRORI_JS.length ? ERRORI_JS : ["nessuno"]),
    "", "REGISTRO DI NEXALIA (ultime righe):", ...r.registro,
  ].join("\n");
  diagRapporto = { controlli, testo };
}
const _pannelliDiag = pannelli;
pannelli = function () {
  const P = _pannelliDiag();
  P.diagnosi = { cat: "avanzate", ic: "aiuto", tit: "Diagnosi", kw: "diagnosi problemi assistenza rapporto errori registro log supporto aiuto non funziona", html: () => !completa() ? bloccoCompleta("La diagnosi è inclusa nella licenza completa", "Nexalia controlla collegamento, plancia e permessi e prepara un rapporto da mandare all'assistenza.") : `
    <p class="mut">Se qualcosa non va, crea il rapporto: Nexalia controlla collegamento, licenza, plancia predefinita e permessi, e prepara un riepilogo da mandare all'assistenza. Non contiene password né codici completi.</p>
    <div class="riga" style="margin:8px 0 14px"><button class="btn p" data-nx-diag>${ico("aggiorna", "s")}Crea il rapporto</button></div>
    ${diagRapporto ? `<div class="diag">${diagRapporto.controlli.map(([ok, n, v]) => `<div class="voce-imp"><span class="diag-st ${ok ? "ok" : "ko"}">${ok ? "✓" : "!"}</span><div><b>${esc(n)}</b><small>${esc(v)}</small></div></div>`).join("")}</div>
      <label class="campo" style="margin-top:12px">Rapporto completo<textarea id="nxDiagTesto" rows="8" readonly style="font:12px/1.4 ui-monospace,monospace">${esc(diagRapporto.testo)}</textarea></label>
      <div class="riga" style="margin-top:10px;flex-wrap:wrap"><button class="btn p" data-nx-diag-mail>${ico("posta", "s")}Invia all'assistenza</button><button class="btn" data-nx-diag-copia>Copia</button><button class="btn" data-nx-diag-scarica>Scarica .txt</button></div>
      <p class="mut" style="font-size:13px">"Invia all'assistenza" apre la tua email verso info@nexaliahome.com con il rapporto già scritto e lo copia anche negli appunti: se il testo è troppo lungo per l'email, incollalo.</p>` : ""}` };
  return P;
};
document.addEventListener("click", async (ev) => {
  const t = ev.target.closest("[data-nx-diag],[data-nx-diag-mail],[data-nx-diag-copia],[data-nx-diag-scarica]"); if (!t) return;
  const copia = async () => { try { await navigator.clipboard.writeText(diagRapporto.testo); return true; } catch (e) { const x = document.getElementById("nxDiagTesto"); if (x) { x.select(); try { return document.execCommand("copy"); } catch (er) {} } return false; } };
  if (t.dataset.nxDiag !== undefined) { t.disabled = true; try { await creaDiagnosi(); disegna(); } catch (e) { avviso(e.message, "err"); t.disabled = false; } return; }
  if (!diagRapporto) return;
  if (t.dataset.nxDiagCopia !== undefined) return avviso((await copia()) ? "Rapporto copiato" : "Selezionalo e copialo a mano", "ok");
  if (t.dataset.nxDiagScarica !== undefined) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([diagRapporto.testo], { type: "text/plain" })); a.download = "nexalia-diagnosi.txt"; a.click(); return; }
  if (t.dataset.nxDiagMail !== undefined) {
    await copia();
    const corpo = diagRapporto.testo.length > 1800 ? diagRapporto.testo.slice(0, 1800) + "\n\n[…il rapporto completo è negli appunti: incollalo qui sotto]" : diagRapporto.testo;
    const url = "mailto:info@nexaliahome.com?subject=" + encodeURIComponent("Diagnosi Nexalia " + S.versione) + "&body=" + encodeURIComponent("Descrivi qui il problema:\n\n\n" + corpo);
    try { window.top.location.href = url; } catch (e) { location.href = url; }
  }
});

// ================================================================== Novità dopo ogni aggiornamento
const NOVITA = [
  { v: "1.38.0", voci: [
    { licenza: true, tit: "Sveglia, promemoria, spesa e meteo a voce", img: "novita/elettrodomestici.webp", testo: "Di' «svegliami alle 7 e mezza», «ricordami alle 18 di ritirare il bucato», «aggiungi latte alla lista della spesa» o «che tempo fa domani?». Quando suona la sveglia sulla plancia trovi Spegni e Tra 5 minuti." },
  ] },
  { v: "1.37.0", voci: [
    { licenza: true, tit: "Timer da cucina a voce", img: "novita/elettrodomestici.webp", testo: "Di' «Ehi Nexalia, imposta un timer di 10 minuti»: sulla plancia compare il conto alla rovescia grande, con +1 minuto, pausa e annulla. Quando scade lo schermo lampeggia e Nexalia te lo dice. Puoi chiedere anche «quanto manca?» o «annulla il timer»." },
  ] },
  { v: "1.36.0", voci: [
    { licenza: true, tit: "Backup nel cloud", img: "novita/elettrodomestici.webp", testo: "Ogni notte le impostazioni della plancia vengono salvate, cifrate, nel cloud di Nexalia. Se cambi computer o reinstalli Home Assistant ti basta inserire la licenza: Nexalia ti propone di ritrovare la plancia com\u2019era." },
  ] },
  { v: "1.35.0", voci: [
    { licenza: true, tit: "Procedura guidata", img: "novita/elettrodomestici.webp", testo: "Al primo avvio Nexalia riconosce da sola luci, tapparelle, prese ed elettrodomestici, accende le sezioni giuste e prepara le card degli elettrodomestici. Puoi rifarla quando vuoi da Impostazioni › Procedura guidata." },
  ] },
  { v: "1.34.0", voci: [
    { licenza: true, tit: "Sale e brillantante", img: "novita/elettrodomestici.webp", testo: "La card della lavastoviglie mostra se sale e brillantante ci sono o sono finiti. Quando finiscono ti arriva un avviso per ricordarti di aggiungerli." },
  ] },
  { v: "1.33.0", voci: [
    { licenza: true, tit: "Avvisi degli elettrodomestici", img: "novita/elettrodomestici.webp", testo: "Ti avvisa quando la lavastoviglie ha finito anche senza presa che misura il consumo (per esempio con hOn), e quando la porta del frigorifero resta aperta: dopo 2 minuti e poi ogni 3, al massimo 3 volte." },
  ] },
  { v: "1.32.0", voci: [
    { licenza: true, tit: "La lavatrice che gira", img: "novita/elettrodomestici.webp", testo: "Collega la lavatrice a una presa smart che misura il consumo: in Elettrodomestici vedi il cestello che gira con i panni, la fase del lavaggio e da quanto è in funzione. Quando ha finito ti arriva l'avviso." },
  ] },
  { v: "1.31.0", voci: [
    { licenza: true, tit: "Frigo e lavastoviglie come nell'app", img: "novita/elettrodomestici.webp", testo: "Frigorifero e congelatore mostrano quante volte si apre la porta, per quanto resta aperta e il grafico della settimana. Lavatrice e lavastoviglie mostrano il programma in corso con l'ora di fine e al massimo 4 comandi: i programmi preferiti da avviare oppure Ferma. Si impostano in Impostazioni › Elettrodomestici." },
  ] },
  { v: "1.30.0", voci: [
    { licenza: true, tit: "Tapparelle e luci più belle", img: "novita/card-belle.webp", testo: "Ogni tapparella ora è una finestra disegnata: vedi a che altezza è e, quando la muovi, la tapparella sale o scende davvero nella card. Le luci accese si illuminano con una lampadina e un alone caldo, più forte quando la luminosità è alta." },
  ] },
  { v: "1.29.0", voci: [
    { licenza: true, tit: "La card dell'antifurto", img: "novita/antifurto.webp", testo: "Un'unica card per l'antifurto, come nell'app della centrale: lo stato grande e colorato e i pulsanti Inserisci, Disinserisci, Notte e In casa, con il PIN di Nexalia o il codice della centrale. Il pulsante Allarme fa partire l'allarme panico: si tiene premuto 2 secondi e poi si conferma. La trovi in Sicurezza e puoi metterla anche nella Home (Impostazioni › Home › Antifurto)." },
  ] },
  { v: "1.28.0", voci: [
    { licenza: true, tit: "Ricarica intelligente del tablet", img: "novita/ricarica.webp", testo: "Il caricatore del tablet a muro si accende quando la batteria scende al 20% e si spegne al 99% (le soglie le scegli tu): la batteria dura molto di più. Serve una presa smart o un modulo, per esempio Sonoff, sull'alimentazione del caricatore. Se il tablet smette di mandare la batteria, accendo il caricatore per sicurezza e ti avviso. Si regola in Impostazioni › Ricarica del tablet." },
  ] },
  { v: "1.27.0", voci: [
    { licenza: true, tit: "Casa 3D tutta nuova", img: "novita/casa3d-nuova.webp", testo: "La casa vista dall'alto come una casa delle bambole: pavimenti, pareti e mobili, le luci accese che illuminano la stanza e le icone dei dispositivi da toccare. Per ogni stanza temperatura, umidità e CO₂, con l'avviso quando l'aria è da cambiare. Viste Dall'alto, Isometrica e Per stanza, mappa del calore e i tuoi scenari a portata di mano. Le stanze, le pareti e i mobili si sistemano come prima con Modifica." },
  ] },
  { v: "1.25.0", voci: [
    { licenza: true, tit: "Avvisi su telefono, Alexa e Google Home", img: "novita/lavatrice.webp", testo: "Per ogni avviso scegli dove arriva: sul telefono, detto dagli Echo o dalle casse Google Home. La sera prima della raccolta: «Stasera porta fuori la plastica». Funziona anche con gli Echo collegati con VACA. Si regola in Impostazioni › Avvisi: telefono, Alexa e Google." },
  ] },
  { v: "1.24.0", voci: [
    { licenza: true, tit: "Icone piene", img: "novita/icone-piene.webp", testo: "Un nuovo stile per tutte le icone della plancia: colorate a tinta piena, più grandi e dentro un cerchio, come in un'app. Si accende in Impostazioni › Generali › Icone piene." },
  ] },
  { v: "1.23.0", voci: [
    { licenza: true, tit: "La lavatrice ha finito", img: "novita/lavatrice.webp", testo: "Quando lavatrice, lavastoviglie o asciugatrice finiscono il programma, arriva un avviso sugli Echo e sul telefono, capito dal calo dei consumi. Si regola in Impostazioni › Lavatrice finita." },
  ] },
  { v: "1.21.0", voci: [
    { licenza: true, tit: "Meteo dei prossimi 7 giorni in home", img: "novita/meteo7.webp", testo: "Un riquadro con le previsioni della settimana: icona del tempo, massima e minima e probabilità di pioggia giorno per giorno. Si attiva e si sposta in Impostazioni › Home." },
  ] },
  { v: "1.20.0", voci: [
    { licenza: true, tit: "Campanello in primo piano", img: "novita/campanello.webp", testo: "Quando suonano alla porta, la telecamera dell'ingresso compare a tutto schermo su ogni plancia, anche dal salvaschermo, con il pulsante Apri. Si sceglie in Impostazioni › Campanello." },
    { licenza: true, tit: "Notifiche sul telefono", img: "novita/notifiche.webp", testo: "Gli avvisi della plancia arrivano sullo smartphone con l'app Home Assistant: campanello con la foto, antifurto, allerte meteo, rientri a casa. Scegli cosa ricevere e il silenzio notturno in Impostazioni › Notifiche sul telefono." },
  ] },
  { v: "1.19.0", voci: [
    { tit: "Icone personalizzate", img: "novita/icone.webp", testo: "Una libreria di oltre 80 icone divise per categoria: tieni premuta una tessera e scegli l'icona giusta per ogni dispositivo, dalla piantana al forno, dal garage all'acquario." },
    { tit: "Diagnosi con un tocco", img: "novita/diagnosi.webp", testo: "In Impostazioni › Diagnosi Nexalia controlla collegamento, licenza, plancia predefinita e permessi, e prepara un rapporto da mandare all'assistenza con un tocco." },
  ] },
  { v: "1.18.12", voci: [
    { tit: "Temi Vetro", img: "novita/temi.webp", testo: "Sei nuovi temi con riquadri trasparenti e sfondo sfumato: Aurora, Notte blu, Tramonto, Smeraldo, Grafite e Chiaro. Li trovi in Impostazioni › Generali › Tema." },
  ] },
  { v: "1.18.11", voci: [
    { tit: "Antifurto con PIN e mappa della casa", img: "novita/antifurto.webp", testo: "L'antifurto si disinserisce solo col tuo PIN e la mappa mostra subito porte e finestre aperte: rosso lampeggiante se sono aperte con l'allarme inserito." },
    { tit: "Sensori nella Casa 3D", img: "novita/casa3d.webp", licenza: true, testo: "Porte, finestre e sensori di movimento compaiono anche nella Casa 3D, e puoi spostarli nel punto esatto di ogni stanza." },
    { tit: "Backup automatico", img: "novita/backup.webp", testo: "Nexalia salva da sola le impostazioni ogni giorno. Anche se la reinstalli, ritrovi la plancia com'era." },
  ] },
];
const cmpV = (a, b) => { const x = String(a).split(".").map(Number), y = String(b).split(".").map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); } return 0; };
function htmlNovita(lista, finestraNuove) {
  const voci = lista.flatMap((n) => n.voci.map((x) => ({ ...x, v: n.v })));
  return `${voci.map((x) => `<article class="nov-voce"><img src="${esc(x.img)}" alt="" loading="lazy" onerror="this.remove()"><div><div class="nov-v">Nexalia ${esc(x.v)}${x.licenza ? ` · <span class="badge ${completa() ? "casa" : "blu"}">${completa() ? "Incluso nella tua licenza" : "Con la licenza completa"}</span>` : ""}</div><h3>${esc(x.tit)}</h3><p>${esc(x.testo)}</p></div></article>`).join("")}
    ${!completa() ? `<div class="nov-lic"><div><b>Sblocca tutto con la licenza completa</b><small>Casa 3D, energia, automazioni, temi Vetro, accesso da fuori casa, avvisi su telefono e Alexa, backup e tutte le novità · 39 € all'anno</small></div><button class="btn p" data-nx-nov-licenza>Scopri la licenza</button></div>` : ""}
    ${finestraNuove ? `<div class="riga" style="margin-top:14px"><span class="spazio"></span><button class="btn p" data-nx-nov-ok>Ho capito</button></div>` : ""}`;
}
function controllaNovita() {
  if (!S.cfg || !S.versione || document.getElementById("finestra").hidden === false) return false;
  let vista = localStorage.getItem("nx_novita_vista");
  if (!vista) { vista = S.cfg.versione_vecchia || S.versione; localStorage.setItem("nx_novita_vista", vista); }
  const nuove = NOVITA.filter((n) => cmpV(n.v, vista) > 0 && cmpV(n.v, S.versione) <= 0);
  if (!nuove.length) { if (cmpV(S.versione, vista) > 0) localStorage.setItem("nx_novita_vista", S.versione); return false; }
  finestra(`<div class="tit"><h2>Novità di Nexalia</h2><button class="btn pic" data-nx-nov-ok aria-label="Chiudi">${ico("chiudi", "s")}</button></div><p class="mut" style="margin-top:0">Ecco cosa c'è di nuovo dall'ultimo aggiornamento.</p>${htmlNovita(nuove, true)}`);
  document.getElementById("finestra").classList.add("nov-fin");
  return true;
}
let novControllate = false;
const _disegnaNov = disegna;
disegna = function () { _disegnaNov(); if (!novControllate && S.cfg && S.versione && document.body.classList.contains("nx-pronta")) { novControllate = true; setTimeout(() => { if (!(S.cfg && S.cfg.backup_trovato)) controllaNovita(); }, 1200); } };
document.addEventListener("click", (ev) => {
  const t = ev.target.closest("[data-nx-nov-ok],[data-nx-nov-licenza]"); if (!t) return;
  localStorage.setItem("nx_novita_vista", S.versione); const f = document.getElementById("finestra"); f.hidden = true; f.classList.remove("nov-fin");
  if (t.dataset.nxNovLicenza !== undefined) { pannello = "licenza"; vai("impostazioni"); }
});
const _pannelliNov = pannelli;
pannelli = function () {
  const P = _pannelliNov();
  P.novita = { cat: "plancia", ic: "stella", tit: "Novità", kw: "novità aggiornamenti nuove funzioni cosa c'è di nuovo versione", html: () => `<p class="mut">Le funzioni arrivate con gli ultimi aggiornamenti di Nexalia.</p>${htmlNovita(NOVITA, false)}` };
  return P;
};

// ================================================================== Campanello in primo piano
const CB_DEF = { attivo: true, campanello: "", telecamera: "", apri: "", durata: 60, suono: true };
const cbCfg = () => ({ ...CB_DEF, ...((S.cfg.generali || {}).campanello || {}) });
let cbTimer = null, cbChiudi = null, cbRilevato = null;
const cbSpentoQui = () => { try { return localStorage.getItem("nx_campanello_off") === "1"; } catch (e) { return false; } };
function dlin() {
  try {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const a = new C();
    [[880, 0], [660, 0.45], [880, 1.3], [660, 1.75]].forEach(([f, t]) => { const o = a.createOscillator(), g = a.createGain(); o.type = "sine"; o.frequency.value = f; g.gain.setValueAtTime(0.0001, a.currentTime + t); g.gain.exponentialRampToValueAtTime(0.35, a.currentTime + t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + t + 0.8); o.connect(g); g.connect(a.destination); o.start(a.currentTime + t); o.stop(a.currentTime + t + 0.85); });
    setTimeout(() => a.close && a.close(), 3000);
  } catch (e) {}
}
function chiudiCampanello() { clearInterval(cbTimer); clearTimeout(cbChiudi); cbTimer = cbChiudi = null; const o = document.getElementById("nxCampanello"); if (o) o.remove(); }
window.nxCampanello = function (d) {
  if (!d || !completa() || (cbSpentoQui() && !d.prova)) return;
  const s = document.getElementById("salvaschermo"); if (s) s.hidden = true;
  try { if (window.fully && window.fully.turnScreenOn) window.fully.turnScreenOn(); } catch (e) {}
  if (typeof riarmaRiposo === "function") riarmaRiposo();
  chiudiCampanello();
  const o = document.createElement("div"); o.id = "nxCampanello";
  const cam = d.telecamera && st(d.telecamera) ? d.telecamera : "";
  o.innerHTML = `<div class="cb-testa">${ico("campana")}<div><b>Suonano alla porta</b><small>${new Date(d.t || Date.now()).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" })}${d.prova ? " · prova" : ""}</small></div></div>
    <div class="cb-video">${cam ? `<img alt="Telecamera della porta" src="api/camera/${encodeURIComponent(cam)}?t=${Date.now()}">` : `<div class="cb-nocam">Nessuna telecamera collegata al campanello.<br><small>Sceglila in Impostazioni › Campanello.</small></div>`}</div>
    <div class="cb-tasti">${d.apri && st(d.apri) ? `<button class="btn p" data-nx-cb-apri="${esc(d.apri)}">${ico("lucchetto")} Apri</button>` : ""}<button class="btn" data-nx-cb-chiudi>Chiudi</button></div>`;
  document.body.appendChild(o);
  if (cam) cbTimer = setInterval(() => { const i = o.querySelector(".cb-video img"); if (i && i.complete) i.src = `api/camera/${encodeURIComponent(cam)}?t=${Date.now()}`; }, 1000);
  cbChiudi = setTimeout(chiudiCampanello, (Number(d.durata) || 60) * 1000);
  if (d.suono !== false) dlin();
};
document.addEventListener("click", async (ev) => {
  if (ev.target.closest("[data-nx-cb-chiudi]")) return chiudiCampanello();
  const a = ev.target.closest("[data-nx-cb-apri]");
  if (a) {
    const id = a.dataset.nxCbApri, d = dom(id);
    const [dd, sv] = d === "button" || d === "input_button" ? [d, "press"] : d === "lock" ? ["lock", "unlock"] : d === "cover" ? ["cover", "open_cover"] : [d, "turn_on"];
    await chiama(dd, sv, { entity_id: id }); avviso("Apertura inviata", "ok"); setTimeout(chiudiCampanello, 1500); return;
  }
  if (ev.target.closest("[data-nx-cb-prova]")) { try { await api("api/campanello/prova", { metodo: "POST", corpo: {} }); } catch (e) { avviso(e.message, "err"); } return; }
  if (ev.target.closest("[data-nx-cb-attivo]")) { await salvaCfg({ generali: { ...(S.cfg.generali || {}), campanello: { ...cbCfg(), attivo: !cbCfg().attivo } } }); return disegna(); }
  if (ev.target.closest("[data-nx-cb-suono]")) { await salvaCfg({ generali: { ...(S.cfg.generali || {}), campanello: { ...cbCfg(), suono: !cbCfg().suono } } }); return disegna(); }
  if (ev.target.closest("[data-nx-cb-qui]")) { try { localStorage.setItem("nx_campanello_off", cbSpentoQui() ? "0" : "1"); } catch (e) {} return disegna(); }
});
document.addEventListener("change", async (ev) => {
  const t = ev.target.closest("[data-nx-cb-campo]"); if (!t) return;
  const k = t.dataset.nxCbCampo, v = k === "durata" ? Math.max(10, Math.min(600, Number(t.value) || 60)) : t.value;
  await salvaCfg({ generali: { ...(S.cfg.generali || {}), campanello: { ...cbCfg(), [k]: v } } }); disegna();
});
async function caricaRilevato() { try { const r = await api("api/notifiche/telefoni"); cbRilevato = r.campanello || {}; ntTelefoni = r.telefoni || []; } catch (e) { cbRilevato = {}; ntTelefoni = ntTelefoni || []; } if (S.scheda === "impostazioni") disegna(); }
function selEntita(campo, filtro, val, auto) {
  const ids = Object.keys(S.stati).filter(filtro).sort((a, b) => nomeE(a).localeCompare(nomeE(b)));
  return `<select data-nx-cb-campo="${campo}"><option value="">${auto ? "Automatico" + (auto !== true ? " (" + esc(nomeE(auto)) + ")" : "") : "Nessuno"}</option>${ids.map((id) => `<option value="${esc(id)}" ${id === val ? "selected" : ""}>${esc(nomeE(id))}</option>`).join("")}</select>`;
}

// ================================================================== Notifiche sul telefono (app Home Assistant)
const NT_DEF = { telefoni: [], categorie: ["urgenti", "sicurezza", "campanello", "meteo", "casa"], notte: false, notte_da: "23:00", notte_a: "07:00" };
const ntCfg = () => ({ ...NT_DEF, ...(S.cfg.notifiche_tel || {}) });
let ntTelefoni = null;
const NT_CAT = [["urgenti", "Urgenti", "Fumo, allagamenti, antifurto che suona: arrivano anche di notte e col telefono in silenzioso (iPhone)"], ["sicurezza", "Sicurezza", "Porte e finestre lasciate aperte, antifurto"], ["campanello", "Campanello", "Quando suonano alla porta, con la foto della telecamera"], ["meteo", "Allerte meteo", "Allerte arancioni e rosse della tua zona"], ["persone", "Persone", "Quando qualcuno rientra a casa"], ["casa", "Casa e consigli", "Richieste dell'assistente, consumi, promemoria"]];
async function salvaNT(parz) { await salvaCfg({ notifiche_tel: { ...ntCfg(), ...parz } }); disegna(); }
document.addEventListener("click", async (ev) => {
  const t = ev.target.closest("[data-nx-nt-tel],[data-nx-nt-cat],[data-nx-nt-notte],[data-nx-nt-prova]"); if (!t) return;
  const c = ntCfg();
  if (t.dataset.nxNtTel) { const id = t.dataset.nxNtTel; return salvaNT({ telefoni: c.telefoni.includes(id) ? c.telefoni.filter((x) => x !== id) : [...c.telefoni, id] }); }
  if (t.dataset.nxNtCat) { const k = t.dataset.nxNtCat; return salvaNT({ categorie: c.categorie.includes(k) ? c.categorie.filter((x) => x !== k) : [...c.categorie, k] }); }
  if (t.dataset.nxNtNotte !== undefined) return salvaNT({ notte: !c.notte });
  if (t.dataset.nxNtProva) { try { await api("api/notifiche/prova", { metodo: "POST", corpo: { telefono: t.dataset.nxNtProva } }); avviso("Notifica di prova inviata: controlla il telefono", "ok"); } catch (e) { avviso(e.message, "err"); } }
});
document.addEventListener("change", (ev) => { const t = ev.target.closest("[data-nx-nt-ora]"); if (t && /^\d\d:\d\d$/.test(t.value)) salvaNT({ [t.dataset.nxNtOra]: t.value }); });

const _pannelliCbNt = pannelli;
pannelli = function () {
  const P = _pannelliCbNt();
  P.campanello = { cat: "sicurezza", ic: "campana", tit: "Campanello", kw: "campanello porta citofono suonano telecamera tutto schermo primo piano videocitofono doorbell", html: () => {
    if (!completa()) return bloccoCompleta("Il campanello in primo piano è incluso nella licenza completa", "Quando suonano alla porta la telecamera compare a tutto schermo su ogni plancia, con il pulsante Apri e la foto sul telefono.");
    if (cbRilevato === null) { cbRilevato = undefined; setTimeout(caricaRilevato, 0); }
    const c = cbCfg(), r = cbRilevato || {};
    return `<p class="mut">Quando suonano alla porta, su ogni schermo con la plancia aperta compare a tutto schermo la telecamera dell'ingresso, anche dal salvaschermo. Se hai le notifiche sul telefono, arriva anche lì con la foto.</p>
    <div class="voce-imp"><div><b>Telecamera in primo piano</b><small>Si chiude da sola dopo ${Number(c.durata) || 60} secondi</small></div><button class="tg ${c.attivo !== false ? "on" : ""}" data-nx-cb-attivo aria-label="Telecamera in primo piano"></button></div>
    <label class="campo">Pulsante del campanello<span>Il sensore che scatta quando suonano</span>${selEntita("campanello", (id) => ["binary_sensor", "event", "sensor", "input_boolean"].includes(dom(id)), c.campanello, r.campanello || true)}</label>
    <label class="campo">Telecamera da mostrare${selEntita("telecamera", (id) => dom(id) === "camera" && !camAlexa(id), c.telecamera, r.telecamera || true)}</label>
    <label class="campo">Pulsante «Apri»<span>Facoltativo: serratura, apriporta o cancello</span>${selEntita("apri", (id) => ["button", "input_button", "lock", "switch", "script", "cover"].includes(dom(id)), c.apri, false)}</label>
    <label class="campo">Durata (secondi)<input type="number" min="10" max="600" step="5" value="${Number(c.durata) || 60}" data-nx-cb-campo="durata"></label>
    <div class="voce-imp"><div><b>Suono</b><small>Un «din don» sullo schermo</small></div><button class="tg ${c.suono !== false ? "on" : ""}" data-nx-cb-suono aria-label="Suono"></button></div>
    <div class="voce-imp"><div><b>Su questo schermo</b><small>Spegnilo qui se questo dispositivo non deve mostrare il campanello</small></div><button class="tg ${cbSpentoQui() ? "" : "on"}" data-nx-cb-qui aria-label="Su questo schermo"></button></div>
    ${!r.campanello && cbRilevato ? `<p class="mut" style="color:var(--giallo,#e0a400)">Non ho trovato un campanello in Home Assistant: sceglilo qui sopra.</p>` : ""}
    <div class="riga" style="margin-top:12px"><button class="btn p" data-nx-cb-prova>Prova adesso</button></div>`;
  } };
  P.notifiche_tel = { cat: "avvisi", ic: "campana", tit: "Notifiche sul telefono", kw: "notifiche telefono smartphone cellulare push app companion iphone android avvisi", html: () => {
    if (!completa()) return bloccoCompleta("Le notifiche sul telefono sono incluse nella licenza completa", "Campanello con la foto, antifurto, allerte meteo e rientri a casa direttamente sullo smartphone, anche fuori casa.");
    if (ntTelefoni === null) { ntTelefoni = undefined; setTimeout(caricaRilevato, 0); }
    const c = ntCfg(), tel = ntTelefoni || [];
    return `<p class="mut">Gli avvisi della plancia arrivano sul telefono tramite l'app Home Assistant (iPhone o Android), anche quando sei fuori casa. Toccando la notifica si apre la plancia.</p>
    <div class="gruppo">Telefoni</div>
    ${ntTelefoni === undefined ? '<div class="dim">Cerco i telefoni…</div>' : tel.length ? tel.map((t) => `<div class="voce-imp"><div><b>${esc(t.nome)}</b><small>notify.${esc(t.id)}</small></div><div class="riga" style="flex:0 0 auto;margin-left:auto">${c.telefoni.includes(t.id) ? `<button class="btn pic" data-nx-nt-prova="${esc(t.id)}">Prova</button>` : ""}<button class="tg ${c.telefoni.includes(t.id) ? "on" : ""}" data-nx-nt-tel="${esc(t.id)}" aria-label="${esc(t.nome)}"></button></div></div>`).join("")
      : `<p class="mut">Nessun telefono trovato. Installa l'app <b>Home Assistant</b> sul telefono, accedi alla tua casa e consenti le notifiche: il telefono comparirà qui.</p>`}
    <div class="gruppo">Cosa ricevere</div>
    ${NT_CAT.map(([k, n, d]) => `<div class="voce-imp"><div><b>${n}</b><small>${d}</small></div><button class="tg ${c.categorie.includes(k) ? "on" : ""}" data-nx-nt-cat="${k}" aria-label="${n}"></button></div>`).join("")}
    <div class="gruppo">Silenzio notturno</div>
    <div class="voce-imp"><div><b>Non disturbare di notte</b><small>Passano solo urgenti e campanello</small></div><button class="tg ${c.notte ? "on" : ""}" data-nx-nt-notte aria-label="Non disturbare di notte"></button></div>
    ${c.notte ? `<div class="riga"><label class="campo">Dalle<input type="time" value="${esc(c.notte_da)}" data-nx-nt-ora="notte_da"></label><label class="campo">Alle<input type="time" value="${esc(c.notte_a)}" data-nx-nt-ora="notte_a"></label></div>` : ""}`;
  } };
  return P;
};


// ================================================================== Meteo 7 giorni in home
const M7_ICO = {
  sole: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="9" fill="#FFC53D"/><g stroke="#FFC53D" stroke-width="3" stroke-linecap="round"><path d="M24 5v5M24 38v5M5 24h5M38 24h5M10.6 10.6l3.5 3.5M33.9 33.9l3.5 3.5M10.6 37.4l3.5-3.5M33.9 14.1l3.5-3.5"/></g></svg>',
  luna: '<svg viewBox="0 0 48 48"><path d="M31 9a15 15 0 1 0 8 26 13 13 0 0 1-8-26z" fill="#C9D6F2"/></svg>',
  nuvola: '<svg viewBox="0 0 48 48"><path d="M14 36a8 8 0 0 1-.8-16A11 11 0 0 1 34.5 18 8.5 8.5 0 0 1 35 36z" fill="#AEB9C9"/></svg>',
  poco: '<svg viewBox="0 0 48 48"><circle cx="18" cy="17" r="7" fill="#FFC53D"/><g stroke="#FFC53D" stroke-width="2.6" stroke-linecap="round"><path d="M18 4v3M5 17h3M8.8 7.8l2.1 2.1M27.2 7.8l-2.1 2.1"/></g><path d="M17 39a7 7 0 0 1-.7-14A10 10 0 0 1 35.5 24 7.5 7.5 0 0 1 36 39z" fill="#C3CCD9"/></svg>',
  pioggia: '<svg viewBox="0 0 48 48"><path d="M14 30a8 8 0 0 1-.8-16A11 11 0 0 1 34.5 12 8.5 8.5 0 0 1 35 30z" fill="#9AA7B8"/><g stroke="#4FA8FF" stroke-width="3" stroke-linecap="round"><path d="M17 35l-2 5M25 35l-2 5M33 35l-2 5"/></g></svg>',
  temporale: '<svg viewBox="0 0 48 48"><path d="M14 29a8 8 0 0 1-.8-16A11 11 0 0 1 34.5 11 8.5 8.5 0 0 1 35 29z" fill="#7F8DA1"/><path d="M25 27l-6 10h6l-3 8 9-12h-6l3-6z" fill="#FFC53D"/></svg>',
  neve: '<svg viewBox="0 0 48 48"><path d="M14 29a8 8 0 0 1-.8-16A11 11 0 0 1 34.5 11 8.5 8.5 0 0 1 35 29z" fill="#B7C3D3"/><g fill="#E8F2FF"><circle cx="17" cy="37" r="2.4"/><circle cx="25" cy="40" r="2.4"/><circle cx="33" cy="37" r="2.4"/></g></svg>',
  nebbia: '<svg viewBox="0 0 48 48"><g stroke="#AEB9C9" stroke-width="3.2" stroke-linecap="round"><path d="M9 18h30M6 25h36M11 32h26"/></g></svg>',
  vento: '<svg viewBox="0 0 48 48"><g stroke="#AEB9C9" stroke-width="3.2" stroke-linecap="round" fill="none"><path d="M6 18h24a5 5 0 1 0-5-5M6 26h32a5 5 0 1 1-5 5M6 34h14"/></g></svg>',
};
const m7Icona = (c) => ({ sunny: "sole", "clear-night": "luna", partlycloudy: "poco", cloudy: "nuvola", rainy: "pioggia", pouring: "pioggia", lightning: "temporale", "lightning-rainy": "temporale", snowy: "neve", "snowy-rainy": "neve", hail: "neve", fog: "nebbia", windy: "vento", "windy-variant": "vento" }[c] || "nuvola");
function meteoEntita() {
  const p = S.cfg.pastiglie || {}, mc = ((((S.cfg.sez_gen || {}).meteo || {}).campi) || {}).meteo;
  return [p.meteo, mc, ...tutteId().filter((x) => dom(x) === "weather")].find((x) => x && st(x));
}
const bloccoCompleta = (tit, testo) => `<div class="blocco-lic">${ico("lucchetto")}<div><b>${tit}</b><small>${testo}</small></div><button class="btn p" data-nx-nov-licenza>Scopri la licenza</button></div>`;
function vMeteo7() {
  const w = meteoEntita();
  if (!w) return "";
  if (!completa()) return `<section class="card meteo7">${bloccoCompleta("Meteo dei prossimi 7 giorni", "Icone, massime e minime e probabilità di pioggia di tutta la settimana · con la licenza completa")}</section>`;
  caricaPrevisioni(w);
  const gg = (cachePrev.id === w ? cachePrev.daily : []).slice(0, 7);
  if (!gg.length) return `<section class="card meteo7"><div class="tit"><h2>Prossimi 7 giorni</h2></div><div class="dim">Carico le previsioni…</div></section>`;
  const tmax = Math.max(...gg.map((f) => f.temperature ?? -99)), tmin = Math.min(...gg.map((f) => f.templow ?? f.temperature ?? 99));
  const oggi = new Date().toDateString();
  return `<section class="card meteo7"><div class="tit"><h2>Prossimi ${gg.length} giorni</h2><span class="dim" style="font-size:13px">${esc(nomeE(w))}</span></div>
    <div class="m7-giorni">${gg.map((f) => {
      const d = new Date(f.datetime), pr = f.precipitation_probability, mx = f.temperature, mn = f.templow;
      const nome = d.toDateString() === oggi ? "Oggi" : d.toLocaleDateString("it-IT", { weekday: "short" }).replace(".", "");
      const da = mn != null && tmax > tmin ? ((mn - tmin) / (tmax - tmin)) * 100 : 0, a = mx != null && tmax > tmin ? ((mx - tmin) / (tmax - tmin)) * 100 : 100;
      const piove = pr != null ? pr : f.precipitation != null && f.precipitation > 0 ? null : 0;
      return `<div class="m7-g" title="${esc(METEO[f.condition] || f.condition || "")}"><small>${esc(nome)}</small><i class="m7-ic">${M7_ICO[m7Icona(f.condition)]}</i>
        <b>${mx != null ? Math.round(mx) + "°" : "—"}</b><span class="m7-min">${mn != null ? Math.round(mn) + "°" : ""}</span>
        <span class="m7-barra"><i style="left:${da}%;right:${100 - a}%"></i></span>
        <span class="m7-pioggia ${pr >= 50 ? "alta" : ""}">${pr != null ? `${M7_GOCCIA}${Math.round(pr)}%` : f.precipitation != null ? `${M7_GOCCIA}${fmt1(f.precipitation)} mm` : "&nbsp;"}</span></div>`;
    }).join("")}</div></section>`;
}
const M7_GOCCIA = '<svg viewBox="0 0 24 24" width="12" height="12"><path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z" fill="currentColor"/></svg>';

// ================================================================== «La lavatrice ha finito» (licenza completa)
let flElenco = null;
const flCfg = () => ({ attivo: true, esclusi: [], ...((S.cfg.generali || {}).fine_lavaggio || {}) });
async function caricaLavaggi() { try { flElenco = (await api("api/lavaggi")).elenco || []; } catch (e) { flElenco = []; } if (S.scheda === "impostazioni") disegna(); }
async function salvaFL(parz) { await salvaCfg({ generali: { ...(S.cfg.generali || {}), fine_lavaggio: { ...flCfg(), ...parz } } }); disegna(); }
document.addEventListener("click", async (ev) => {
  const t = ev.target.closest("[data-nx-fl-attivo],[data-nx-fl-el],[data-nx-fl-prova],[data-nx-fl-aggiorna]"); if (!t) return;
  const c = flCfg();
  if (t.dataset.nxFlAttivo !== undefined) return salvaFL({ attivo: !c.attivo });
  if (t.dataset.nxFlEl) { const id = t.dataset.nxFlEl; return salvaFL({ esclusi: c.esclusi.includes(id) ? c.esclusi.filter((x) => x !== id) : [...c.esclusi, id] }); }
  if (t.dataset.nxFlAggiorna !== undefined) { flElenco = null; return disegna(); }
  if (t.dataset.nxFlProva) { try { await api("api/lavaggi/prova", { metodo: "POST", corpo: { id: t.dataset.nxFlProva } }); avviso("Avviso di prova inviato", "ok"); } catch (e) { avviso(e.message, "err"); } }
});
const _pannelliFL = pannelli;
pannelli = function () {
  const P = _pannelliFL();
  P.fine_lavaggio = { cat: "avvisi", ic: "lavatrice", tit: "Lavatrice finita", kw: "lavatrice lavastoviglie asciugatrice finito fine lavaggio programma avviso consumo", html: () => {
    if (!completa()) return bloccoCompleta("L'avviso di fine lavaggio è incluso nella licenza completa", "Quando lavatrice, lavastoviglie o asciugatrice finiscono, ti avviso sul telefono e sugli Echo: lo capisco dal calo dei consumi.");
    if (flElenco === null) { flElenco = undefined; setTimeout(caricaLavaggi, 0); }
    const c = flCfg(), el = flElenco || [];
    return `<p class="mut">Quando lavatrice, lavastoviglie o asciugatrice finiscono il programma, arriva un avviso sugli Echo e sul telefono (se hai scelto «Casa e consigli» nelle notifiche sul telefono). Lo capisco dal consumo: serve un sensore di potenza, per esempio una presa smart che misura i watt.</p>
    <div class="voce-imp"><div><b>Avvisami quando finiscono</b></div><button class="tg ${c.attivo !== false ? "on" : ""}" data-nx-fl-attivo aria-label="Avvisami quando finiscono"></button></div>
    <div class="gruppo">Elettrodomestici controllati</div>
    ${flElenco === undefined ? '<div class="dim">Cerco gli elettrodomestici…</div>' : el.length ? el.map((e) => `<div class="voce-imp"><div><b>${esc(e.nome)}</b><small>${isNaN(e.watt) || e.watt == null ? "consumo non disponibile" : Math.round(e.watt) + " W"} · ${e.acceso ? "in funzione" : "fermo"}${e.auto ? " · trovato da solo" : ""}</small></div><div class="riga" style="flex:0 0 auto;margin-left:auto">${!e.escluso ? `<button class="btn pic" data-nx-fl-prova="${esc(e.id)}">Prova</button>` : ""}<button class="tg ${e.escluso ? "" : "on"}" data-nx-fl-el="${esc(e.id)}" aria-label="${esc(e.nome)}"></button></div></div>`).join("")
      : `<p class="mut">Non ho trovato sensori di consumo per lavatrice, lavastoviglie o asciugatrice. Aggiungili in Impostazioni › Elettrodomestici scegliendo il tipo e il sensore «Consumo (W)».</p>`}
    <div class="riga" style="margin-top:10px"><button class="btn pic" data-nx-fl-aggiorna>Aggiorna</button></div>`;
  } };
  return P;
};

// ================================================================== Ricarica intelligente del tablet (licenza completa)
let rcDati = null;
const rcCfg = () => ({ attivo: false, batteria: "", presa: "", min: 20, max: 99, ...((S.cfg.generali || {}).ricarica || {}) });
async function caricaRC() { try { rcDati = await api("api/ricarica"); } catch (e) { rcDati = { batterie: [], prese: [] }; } if (S.scheda === "impostazioni") disegna(); }
async function salvaRC(parz) { await salvaCfg({ generali: { ...(S.cfg.generali || {}), ricarica: { ...rcCfg(), ...parz } } }); rcDati = null; disegna(); }
document.addEventListener("click", (ev) => {
  const t = ev.target.closest("[data-nx-rc-attivo],[data-nx-rc-aggiorna]"); if (!t) return;
  if (t.dataset.nxRcAttivo !== undefined) { const c = rcCfg(); if (!c.attivo && (!c.batteria || !c.presa)) return avviso("Scegli prima la batteria del tablet e la presa del caricatore", "err"); return salvaRC({ attivo: !c.attivo }); }
  if (t.dataset.nxRcAggiorna !== undefined) { rcDati = null; disegna(); }
});
document.addEventListener("change", (ev) => {
  const t = ev.target.closest("[data-nx-rc]"); if (!t) return;
  const k = t.dataset.nxRc, c = rcCfg();
  if (k === "min" || k === "max") {
    let v = Math.round(Number(t.value)); if (!isFinite(v)) return;
    v = Math.max(5, Math.min(100, v));
    const min = k === "min" ? v : c.min, max = k === "max" ? v : c.max;
    if (max - min < 10) { avviso("Tra le due soglie servono almeno 10 punti", "err"); return disegna(); }
    return salvaRC({ [k]: v });
  }
  salvaRC({ [k]: t.value });
});
const _pannelliRC = pannelli;
pannelli = function () {
  const P = _pannelliRC();
  P.ricarica = { cat: "plancia", ic: "batteria", tit: "Ricarica del tablet", kw: "ricarica tablet batteria caricatore presa smart sonoff carica 20 99 percento muro", html: () => {
    if (!completa()) return bloccoCompleta("La ricarica intelligente del tablet è inclusa nella licenza completa", "Il caricatore del tablet a muro si accende quando la batteria scende al 20% e si spegne al 99%: la batteria dura di più.");
    if (rcDati === null) { rcDati = undefined; setTimeout(caricaRC, 0); }
    const c = rcCfg(), d = rcDati || { batterie: [], prese: [] };
    const opz = (l, sel, vuota, f) => `<option value="">${vuota}</option>` + l.map((x) => `<option value="${esc(x.id)}" ${x.id === sel ? "selected" : ""}>${esc(f(x))}</option>`).join("");
    const liv = d.livello, statoP = d.presa;
    const stato = !c.batteria || !c.presa ? "Scegli la batteria del tablet e la presa del caricatore." : `Tablet al ${liv == null || isNaN(liv) ? "—" : Math.round(liv) + "%"} · caricatore ${statoP === "on" ? "acceso" : statoP === "off" ? "spento" : "non disponibile"} · si accende al ${c.min}% e si spegne al ${c.max}%`;
    return `<p class="mut">Il caricatore del tablet a muro resta spento finché la batteria non scende alla soglia minima, poi si accende e si spegne alla soglia massima. Serve una presa smart o un modulo (per esempio Sonoff) sull'alimentazione del caricatore, e il livello della batteria del tablet in Home Assistant (app Home Assistant o Fully Kiosk). Se il tablet smette di mandare la batteria per 30 minuti, accendo il caricatore per sicurezza e ti avviso.</p>
    <div class="voce-imp"><div><b>Ricarica intelligente</b><small>${esc(stato)}</small></div><button class="tg ${c.attivo ? "on" : ""}" data-nx-rc-attivo aria-label="Ricarica intelligente"></button></div>
    ${rcDati === undefined ? '<div class="dim">Cerco batterie e prese…</div>' : `
    <label class="campo">Batteria del tablet<select data-nx-rc="batteria">${opz(d.batterie, c.batteria, d.batterie.length ? "— Scegli —" : "Nessun sensore di batteria trovato", (x) => x.nome + (isNaN(x.v) || x.v == null ? "" : " · " + Math.round(x.v) + "%"))}</select></label>
    <label class="campo">Presa o modulo del caricatore<select data-nx-rc="presa">${opz(d.prese, c.presa, d.prese.length ? "— Scegli —" : "Nessuna presa trovata", (x) => x.nome + (x.stato === "on" ? " · accesa" : x.stato === "off" ? " · spenta" : ""))}</select></label>
    <div class="riga" style="gap:12px"><label class="campo" style="flex:1">Accendi il caricatore al (%)<input type="number" min="5" max="90" step="1" value="${c.min}" data-nx-rc="min"></label>
    <label class="campo" style="flex:1">Spegnilo al (%)<input type="number" min="15" max="100" step="1" value="${c.max}" data-nx-rc="max"></label></div>
    <p class="dim" style="font-size:12px">Consiglio: per un tablet sempre a muro, spegnere all'80–90% fa durare di più la batteria.</p>`}
    <div class="riga" style="margin-top:6px"><button class="btn pic" data-nx-rc-aggiorna>Aggiorna</button></div>`;
  } };
  return P;
};

// ================================================================== Avvisi: telefono, Alexa e Google Home (licenza completa)
const CN_CAT = [["rifiuti", "Rifiuti", "La sera prima: cosa portare fuori domani"], ["urgenti", "Urgenti", "Fumo, allagamento, antifurto che suona"], ["sicurezza", "Sicurezza", "Porte e finestre aperte, antifurto"], ["campanello", "Campanello", "Quando suonano alla porta"], ["meteo", "Allerte meteo", "Allerte arancioni e rosse"], ["persone", "Persone", "Quando qualcuno rientra a casa"], ["elettrodomestici", "Elettrodomestici", "Lavatrice, lavastoviglie, asciugatrice finite"], ["casa", "Casa e consigli", "Richieste dell'assistente, consumi, promemoria"]];
const CN_SUGG = { rifiuti: { tel: true, alexa: true, google: true }, urgenti: { tel: true, alexa: true, google: true }, sicurezza: { tel: true, alexa: true }, campanello: { tel: true, alexa: true, google: true }, meteo: { tel: true, alexa: true }, persone: { alexa: true }, elettrodomestici: { tel: true, alexa: true, google: true }, casa: { tel: true } };
const cnCfg = () => { const c = (S.cfg.generali || {}).canali || {}; return { attivo: false, matrice: {}, notte: true, notte_da: "22:30", notte_a: "07:30", ...c, google: { casse: [], tts: "", ...(c.google || {}) }, alexa: { echi: [], ...(c.alexa || {}) } }; };
let cnDisp = null;
async function caricaCanali() { try { cnDisp = await api("api/canali"); } catch (e) { cnDisp = { google: [], alexa: [], tts: [], telefoni: [] }; } if (S.scheda === "impostazioni") disegna(); }
async function salvaCN(parz) { await salvaCfg({ generali: { ...(S.cfg.generali || {}), canali: { ...cnCfg(), ...parz } } }); disegna(); }
const cnChip = (on, attr, txt, ic) => `<button class="cn-chip ${on ? "on" : ""}" ${attr} aria-pressed="${on}">${ic ? ico(ic) : ""}${txt}</button>`;
document.addEventListener("click", async (ev) => {
  const t = ev.target.closest("[data-nx-cn-attivo],[data-nx-cn-m],[data-nx-cn-g],[data-nx-cn-a],[data-nx-cn-notte],[data-nx-cn-prova]"); if (!t) return;
  const c = cnCfg();
  if (t.dataset.nxCnAttivo !== undefined) return salvaCN({ attivo: !c.attivo, matrice: Object.keys(c.matrice).length ? c.matrice : CN_SUGG });
  if (t.dataset.nxCnM) { const [k, d] = t.dataset.nxCnM.split(":"); const r = { ...(c.matrice[k] || {}) }; r[d] = !r[d]; return salvaCN({ matrice: { ...c.matrice, [k]: r } }); }
  if (t.dataset.nxCnG) { const id = t.dataset.nxCnG, l = c.google.casse; return salvaCN({ google: { ...c.google, casse: l.includes(id) ? l.filter((x) => x !== id) : [...l, id] } }); }
  if (t.dataset.nxCnA) { const id = t.dataset.nxCnA, l = c.alexa.echi; return salvaCN({ alexa: { ...c.alexa, echi: l.includes(id) ? l.filter((x) => x !== id) : [...l, id] } }); }
  if (t.dataset.nxCnNotte !== undefined) return salvaCN({ notte: !c.notte });
  if (t.dataset.nxCnProva) { try { await api("api/canali/prova", { metodo: "POST", corpo: { dove: t.dataset.nxCnProva } }); avviso(t.dataset.nxCnProva === "google" ? "Ascolta le casse Google" : "Ascolta gli Echo", "ok"); } catch (e) { avviso(e.message, "err"); } }
});
document.addEventListener("change", (ev) => {
  const t = ev.target.closest("[data-nx-cn-tts],[data-nx-cn-ora]"); if (!t) return;
  const c = cnCfg();
  if (t.dataset.nxCnTts !== undefined) return salvaCN({ google: { ...c.google, tts: t.value } });
  if (/^\d\d:\d\d$/.test(t.value)) salvaCN({ [t.dataset.nxCnOra]: t.value });
});
const _pannelliCN = pannelli;
pannelli = function () {
  const P = _pannelliCN();
  P.canali = { cat: "avvisi", ic: "campana", tit: "Avvisi: telefono, Alexa e Google", kw: "avvisi notifiche alexa echo google home nest cast voce parla telefono rifiuti raccolta canali", html: () => {
    if (!completa()) return bloccoCompleta("Gli avvisi a voce su Alexa e Google Home sono inclusi nella licenza completa", "Scegli avviso per avviso dove arriva: sul telefono, detto dagli Echo o dalle casse Google Home. Per esempio la sera prima: «stasera porta fuori la plastica».");
    if (cnDisp === null) { cnDisp = undefined; setTimeout(caricaCanali, 0); }
    const c = cnCfg(), d = cnDisp || { google: [], alexa: [], tts: [], telefoni: [] };
    const echi = c.alexa.echi.length ? c.alexa.echi : ((((S.cfg.sez_gen || {}).notifiche || {}).extra || {}).echi || []);
    return `<p class="mut">Per ogni avviso scegli dove arriva: sul telefono, detto dagli Echo (Alexa) o dalle casse Google Home. Esempio: la sera prima della raccolta gli Echo dicono «Stasera porta fuori la plastica».</p>
    <div class="voce-imp"><div><b>Usa queste scelte per tutti gli avvisi</b><small>Spento: valgono le vecchie impostazioni di Notifiche sul telefono e Alexa</small></div><button class="tg ${c.attivo ? "on" : ""}" data-nx-cn-attivo aria-label="Usa queste scelte"></button></div>
    ${c.attivo ? `<div class="gruppo">Dove arriva ogni avviso</div>
    ${CN_CAT.map(([k, n, s]) => { const r = c.matrice[k] || {}; return `<div class="cn-riga"><div><b>${n}</b><small>${s}</small></div><div class="cn-scelte">${cnChip(r.tel, `data-nx-cn-m="${k}:tel"`, "Telefono", "telefono")}${cnChip(r.alexa, `data-nx-cn-m="${k}:alexa"`, "Alexa", "media")}${cnChip(r.google, `data-nx-cn-m="${k}:google"`, "Google", "media")}</div></div>`; }).join("")}
    <div class="gruppo">Echo che parlano (Alexa)</div>
    ${cnDisp === undefined ? '<div class="dim">Cerco gli Echo…</div>' : d.alexa.length ? `<div class="cn-scelte cn-wrap">${d.alexa.map((id) => cnChip(echi.includes(id), `data-nx-cn-a="${esc(id)}"`, esc(nomeE(id)))).join("")}</div><div class="riga" style="margin-top:8px"><button class="btn pic" data-nx-cn-prova="alexa">Prova su Alexa</button></div>` : `<p class="mut">Nessun Echo trovato: serve l'integrazione Alexa Media Player in Home Assistant, oppure un Echo collegato come lettore (per esempio con VACA).</p>`}
    <div class="gruppo">Casse Google Home / Nest</div>
    ${cnDisp === undefined ? '<div class="dim">Cerco le casse…</div>' : d.google.length ? `<div class="cn-scelte cn-wrap">${d.google.map((id) => cnChip(c.google.casse.includes(id), `data-nx-cn-g="${esc(id)}"`, esc(nomeE(id)))).join("")}</div>
      <label class="campo">Voce da usare<select data-nx-cn-tts><option value="">Automatica</option>${d.tts.map((x) => `<option value="${esc(x)}" ${x === c.google.tts ? "selected" : ""}>${esc(nomeE(x))}</option>`).join("")}</select></label>
      <div class="riga" style="margin-top:8px"><button class="btn pic" data-nx-cn-prova="google">Prova su Google</button></div>` : `<p class="mut">Nessuna cassa Google trovata: serve l'integrazione Google Cast in Home Assistant (di solito si attiva da sola).</p>`}
    <div class="gruppo">Telefono</div>
    <p class="mut">I telefoni si scelgono in Impostazioni › Notifiche sul telefono.${d.telefoni && d.telefoni.length ? "" : " Nessun telefono trovato: installa l'app Home Assistant sul telefono."}</p>
    <div class="gruppo">Silenzio di notte</div>
    <div class="voce-imp"><div><b>Alexa e Google zitti di notte</b><small>Parlano comunque urgenti e campanello</small></div><button class="tg ${c.notte ? "on" : ""}" data-nx-cn-notte aria-label="Silenzio di notte"></button></div>
    ${c.notte ? `<div class="riga"><label class="campo">Dalle<input type="time" value="${esc(c.notte_da)}" data-nx-cn-ora="notte_da"></label><label class="campo">Alle<input type="time" value="${esc(c.notte_a)}" data-nx-cn-ora="notte_a"></label></div>` : ""}` : ""}`;
  } };
  return P;
};
