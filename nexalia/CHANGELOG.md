# Novità

## 1.38.5
- Avviso del vento: riguarda solo le vere tende da sole. Tapparelle, persiane, serrande e veneziane non sono più considerate tende, anche se l'integrazione le classifica come "shade", e le entità nascoste vengono ignorate.

## 1.38.4
- Sezione Temperatura: esclusi anche i sensori di presenza e gli apparecchi con prese, relè, luci o tapparelle. Restano solo i sensori di temperatura e umidità.

## 1.38.3
- Sezione Temperatura: mostra solo i veri sensori di temperatura e umidità delle stanze. Non compaiono più le temperature interne di elettrodomestici (frigo, forno, lavatrice…), sensori porta e finestra, termostati, caldaie e pompe di calore, né i sensori diagnostici.

## 1.38.2
- Tolte le funzioni sperimentali della 1.37.0.

## 1.38.1
- Tolte le funzioni sperimentali della 1.38.0.

## 1.36.0
- Backup nel cloud (licenza completa): ogni notte, e 10 minuti dopo ogni modifica, le impostazioni della plancia vengono salvate cifrate sul server delle licenze. Su un computer nuovo basta inserire la licenza: Nexalia propone di ripristinare la plancia com'era. In Impostazioni › Backup ci sono «Salva ora» e «Ripristina dal cloud».

## 1.35.2
- Procedura guidata più semplice: mostra in primo piano solo le sezioni con dispositivi trovati (le altre sono in «Altre sezioni»), non accende da sola le sezioni tecniche e conta gli elettrodomestici, non le loro entità.

## 1.35.1
- Correzione: la procedura guidata riconosce il frigorifero combinato come frigorifero (con la card del congelatore a parte) e prepara i comandi di avvio della lavastoviglie.

## 1.35.0
- Procedura guidata (licenza completa): al primo avvio Nexalia riconosce da sola luci, tapparelle, prese ed elettrodomestici, propone le sezioni da mostrare e prepara le card degli elettrodomestici. Si può rifare da Impostazioni › Procedura guidata.

## 1.34.1
- Correzione: la Casa 3D è molto più fluida sui tablet. La casa non viene più ricostruita a ogni fotogramma, mentre la giri o la ingrandisci disegna una versione leggera e appena ti fermi torna con tutti i dettagli.

## 1.34.0
- Elettrodomestici (licenza completa): la card della lavastoviglie mostra se sale e brillantante ci sono o sono finiti, e quando finiscono arriva un avviso.

## 1.33.2
- Correzione: la porta degli elettrodomestici (per esempio la lavastoviglie aperta ad asciugare) non conta più tra le porte aperte nel riepilogo, negli avvisi di uscita e nella zona dell'allarme.

## 1.33.1
- Correzione: la presa smart usata per un elettrodomestico (per esempio quella della lavatrice) non compare più tra le prese e gli interruttori: resta solo in Elettrodomestici.

## 1.33.0
- Elettrodomestici (licenza completa): l'avviso «ha finito» arriva anche per lavastoviglie, lavatrici e asciugatrici senza presa con misura dei consumi (per esempio collegate con hOn), leggendo lo stato della macchina.
- Elettrodomestici (licenza completa): se la porta del frigorifero (o di un altro elettrodomestico con sensore porta) resta aperta, arriva un avviso dopo 2 minuti, ripetuto ogni 3 minuti per al massimo 3 volte.

## 1.32.3
- Correzione: i comandi degli elettrodomestici (per esempio «apri porta» della lavastoviglie o il blocco bambini della presa della lavatrice) non compaiono più in «Apri porte e cancelli» e tra le serrature.

## 1.32.2
- Correzione: dopo un riavvio di Home Assistant la plancia aperta (per esempio sul tablet a muro) poteva restare ferma su dati vecchi. Ora, se non riesce a collegarsi per circa un minuto, si ricarica da sola.

## 1.32.1
- Correzione: con i canali degli avvisi attivi, gli avvisi di una categoria non ancora impostata nella tabella (per esempio «la lavatrice ha finito») andavano persi. Ora arrivano come gli altri avvisi.
- Card lavatrice: il consumo non compare più due volte.

## 1.32.0
- Elettrodomestici (licenza completa): card animata per lavatrice e asciugatrice collegate a una presa smart. Mentre lava il cestello gira con i panni, l'acqua ondeggia, salgono le bolle e la macchina vibra; in centrifuga gira più veloce. Mostra la fase (scalda l'acqua, lava, centrifuga), da quanto è in funzione e il consumo. Quando ha finito arriva l'avviso «La lavatrice ha finito».

## 1.31.7
- Correzione: su tablet in verticale le card di Luci e Finestre erano strette a metà colonna, con il nome tagliato e coperto dalle icone. Ora occupano tutta la larghezza, il nome si legge per intero e stella e occhio stanno in basso.

## 1.31.6
- Elettrodomestici (licenza completa): nelle card di frigorifero e congelatore si imposta la temperatura con − e +.

## 1.31.5
- Correzione: frigoriferi e congelatori non compaiono più in Clima, nel riquadro Clima della home, nella Casa 3D e nella temperatura delle stanze. Restano solo termostati e condizionatori.

## 1.31.4
- Correzione: la temperatura del congelatore nella card animata ora si legge bene.

## 1.31.3
- Correzione: le porte di frigorifero, congelatore, lavastoviglie, lavatrice e forno non compaiono più in Porte e finestre e non fanno scattare gli avvisi di finestre aperte.
- Correzione: in Elettrodomestici le entità degli elettrodomestici già messi in una scheda non si ripetono più sotto «Altre entità».

## 1.31.2
- Elettrodomestici (licenza completa): card animate. Frigorifero con la porta che si apre quando la apri davvero e aria fresca che sale; congelatore con la neve che scende; lavastoviglie disegnata che, mentre lava, accende il led, fa girare il braccio, spruzza acqua e fa salire le bolle, con barra di avanzamento e minuti rimanenti sul display.

## 1.31.1
- Statistiche della porta del frigo: i giorni prima che il sensore esistesse non vengono più contati come «0 aperture».

## 1.31.0
- Elettrodomestici (licenza completa): per frigorifero e congelatore, statistiche di apertura della porta come nell'app del produttore: aperture di oggi, tempo a porta aperta, apertura più lunga, ultima apertura e grafico degli ultimi 7 giorni. Avviso in rosso se la porta è rimasta aperta.
- Elettrodomestici (licenza completa): lavatrice, lavastoviglie e asciugatrice mostrano il programma in corso con il tempo rimanente e l'ora di fine, e al massimo 4 comandi essenziali: i programmi rapidi da avviare oppure Ferma mentre lava.

## 1.30.6

- Finestre e Luci compatte (licenza completa): le card sono tutte allineate in una griglia regolare, una per casella e tutte della stessa altezza, anche quando una stanza ne ha più di una.

## 1.30.5

- Correzione: quando Nexalia si aggiorna, le plance già aperte (tablet a muro, Echo, telefoni) si ricaricano da sole con la versione nuova, senza doverle riaprire a mano.

## 1.30.4

- Correzione: sui tablet in verticale la barra in fondo mostrava tagliato il pulsante Home; ora i pulsanti si stringono e si vedono tutti.

## 1.30.3

- Luci più compatta (licenza completa): come per le Finestre, le stanze sono affiancate e le card delle luci più piccole, così si vedono tutte in una pagina. Nel nome della card non si ripete più "Luce".

## 1.30.2

- Finestre più compatta (licenza completa): le stanze sono affiancate e le card delle tapparelle sono più piccole, così si vedono tutte in una pagina. Nel nome della card non si ripete più "Tapparella".

## 1.30.1

- Finestre (licenza completa): pulsanti Apri tutte, Chiudi tutte e Ferma per tutte le tapparelle e tende di casa insieme, come per le luci. Garage, cancelli e porte motorizzate non vengono toccati.

## 1.30.0

- Card nuove per tapparelle e luci (licenza completa): la tapparella è una finestra disegnata con la tapparella che sale e scende davvero, anche mentre si muove; la luce accesa si illumina con una lampadina e un alone caldo, più intenso con la luminosità più alta.

## 1.29.5

- Correzione: l'ingresso del pulsante dei relè (per esempio i Sonoff ZBMINI), che Home Assistant chiama "Apertura", non viene più scambiato per una finestra: non compare più in Finestre e non fa partire gli avvisi di finestra aperta.

## 1.29.4

- Correzione: nei campi del PIN (e negli altri campi nascosti o di testo lungo) quello che scrivi non si cancella più quando la plancia si aggiorna.

## 1.29.3

- Card dell'antifurto: con le centrali Ajax il pulsante In casa non c'è più, perché per Ajax è la stessa cosa della modalità Notte. Restano Inserisci, Disinserisci e Notte.

## 1.29.2

- Correzione: con la card dell'antifurto, in Sicurezza non compaiono più le altre centrali non disponibili; il riquadro sotto la card si vede solo se ci sono altre centrali, sensori di sicurezza o serrature.

## 1.29.1

- Correzione: la card dell'antifurto risponde subito al tocco. Il pulsante premuto gira e lo stato diventa "Inserimento in corso…" o "Disinserimento in corso…" finché la centrale non conferma; se dopo 25 secondi la centrale non ha risposto compare un avviso.

## 1.29.0

- Card dell'antifurto (licenza completa): un'unica card con lo stato della centrale e i pulsanti Inserisci, Disinserisci, Notte e In casa (con il PIN di Nexalia o il codice della centrale) e il pulsante Allarme (allarme panico, da tenere premuto e confermare). In Sicurezza e, se la scegli, nella Home.

## 1.28.2

- Correzione: la temperatura interna delle sirene e delle centrali d'allarme non viene più presa come temperatura della casa o della stanza (widget Temperatura della Home, temperatura delle stanze, Casa 3D, sezione Temperatura).

## 1.28.1

- Correzione: Nexalia ora è visibile nella barra laterale anche agli utenti di Home Assistant che non sono amministratori (per esempio i familiari). Usano la plancia normalmente; le Impostazioni di Nexalia, la modifica della Casa 3D, la licenza e le prove degli avvisi restano solo agli amministratori.

## 1.28.0

- Ricarica intelligente del tablet (licenza completa): la presa o il modulo del caricatore si accende quando la batteria del tablet scende alla soglia minima (20%) e si spegne alla massima (99%). Se il tablet smette di mandare il livello della batteria per 30 minuti, il caricatore viene acceso per sicurezza con un avviso. Impostazioni › Ricarica del tablet.

## 1.27.0

- Casa 3D tutta nuova (licenza completa): vista "casa delle bambole" con pavimenti, pareti e mobili, luci che illuminano le stanze, icone dei dispositivi da toccare, temperatura, umidità e CO₂ per stanza, pannello della casa, scenari e dettagli della stanza. Viste Dall'alto, Isometrica e Per stanza, mappa del calore, foto e schermo intero. Mostra solo i dispositivi assegnati alle stanze che servono sulla mappa (luci, prese, tapparelle, clima, serrature, TV, porte, finestre e movimento). Pianta, pareti e mobili si modificano come prima con Modifica.

## 1.26.0

- Licenza completa: ora includono anche Energia, Automazioni, temi Vetro, PIN dell'antifurto e Diagnosi. Chi ha già impostato il PIN lo mantiene attivo e può toglierlo; per sceglierne uno nuovo serve la licenza completa.
- Scenari: con la versione gratuita restano gli scenari creati con Nexalia e le scene.

## 1.25.1
- Correzione per tutti: nelle stanze non compaiono più le entità tecniche dei dispositivi (diagnostica, firmware, eventi) e, quando il dispositivo ha già un comando principale, nemmeno pulsanti, batteria, coperchio, connessione e «problema». Esempio: un hub dell'antifurto mostra solo il pannello dell'allarme invece di 8 riquadri.

## 1.25.0
- **Avvisi su telefono, Alexa e Google Home** (licenza completa): in Impostazioni › Avvisi scegli per ogni tipo di avviso (rifiuti, urgenti, sicurezza, campanello, allerte meteo, persone, elettrodomestici, casa) se arriva sul telefono, detto dagli Echo o dalle casse Google Home, con un tasto per ciascuno. La sera prima della raccolta gli altoparlanti dicono cosa portare fuori. Silenzio di notte regolabile.
- Gli Echo collegati senza Alexa Media Player (per esempio con VACA) parlano con la sintesi vocale di Home Assistant.
- Correzione per tutti: con le notifiche sul telefono, il promemoria dei rifiuti e l'avviso della lavatrice seguono la categoria «Casa e consigli».

## 1.24.0
- **Icone piene** (licenza completa): nuovo stile per tutte le icone della plancia, colorate a tinta piena con i dettagli chiari, più grandi e dentro un cerchio. Si accende in Impostazioni › Generali.

## 1.23.0
- **La lavatrice ha finito** (licenza completa): quando lavatrice, lavastoviglie o asciugatrice finiscono il programma arriva un avviso sugli Echo e sul telefono, capito dal calo dei consumi (serve un sensore di potenza, per esempio una presa smart). Gli elettrodomestici si trovano da soli o si scelgono in Impostazioni › Elettrodomestici; si regola in Impostazioni › Lavatrice finita.

## 1.22.0
- **Campanello in primo piano**, **notifiche sul telefono** e **meteo dei prossimi 7 giorni** sono ora inclusi nella licenza completa. Senza licenza, al loro posto compare un riquadro con il lucchetto e il pulsante «Scopri la licenza»; gli avvisi continuano ad arrivare come prima (Echo e notifiche di Home Assistant).

## 1.21.7
- Persone: chi ha creato in Home Assistant una zona propria per la casa (per esempio «CASA», o una zona sopra la casa) ora risulta «In casa» ovunque: home, pagina Persone, riquadri, avvisi di rientro e controllo «tutti fuori». Prima la home diceva «Fuori» e la pagina Persone mostrava il nome della zona.

## 1.21.6
- Persone in home: «In casa» / «Fuori» ora viene dalla persona di Home Assistant, come nella pagina Persone (che unisce GPS, Wi-Fi e gli altri tracker). Prima, se in Impostazioni › Persone era scelto il tracker del telefono, la home poteva dire «Fuori» mentre la persona era in casa. Il tracker scelto resta usato per la batteria.

## 1.21.5
- La frase dell'assistente in home («Tutto tranquillo. …») e il riquadro Aperture ora contano le stesse luci e finestre dei riquadri: prima la frase poteva dire «Luci spente» mentre il riquadro Luci ne mostrava una accesa.

## 1.21.4
- Come per le luci, anche gli altri riquadri e le pastiglie della home seguono le sezioni di Impostazioni: Prese, Clima, Finestre (e tapparelle), Temperatura, Musica, Robot, Presenza e Agenda. Le entità escluse in una sezione spariscono dalla home, quelle aggiunte a mano compaiono. Le sezioni mai toccate restano come prima.

## 1.21.3
- Le luci della home seguono la sezione Luci: se in Impostazioni › Luci togli una luce o ne aggiungi una, il riquadro Luci della home (conteggio e finestra che si apre toccandolo) cambia di conseguenza.

## 1.21.1
- Meteo 7 giorni: se le previsioni non arrivano al primo colpo, Nexalia riprova dopo un minuto invece di aspettare mezz'ora; con le fonti meteo che non danno la probabilità di pioggia mostra i millimetri previsti.

## 1.21.0
- **Meteo 7 giorni in home**: nuovo riquadro con le previsioni della settimana di Home Assistant, con icone del tempo, massima e minima e probabilità di pioggia (o millimetri, se la fonte meteo non dà la probabilità). Si attiva e si sposta in Impostazioni › Home; nelle installazioni nuove compare sotto l'intestazione.

## 1.20.4
- Barra in fondo sul telefono: tutti i tasti ora stanno nello schermo, anche Impostazioni. Con più di 6 tasti si vedono solo le icone.

## 1.20.3
- Temi Vetro: le finestre (icone, PIN dell'antifurto, allerte, impostazioni) ora hanno uno sfondo pieno e si leggono bene; la barra in alto, la barra in fondo e l'intestazione delle impostazioni non lasciano più vedere i contenuti che scorrono sotto. I pulsanti principali restano colorati.

## 1.20.2
- Le persone eliminate in Impostazioni › Persone non ricompaiono più in home: la home mostra solo quelle dell'elenco. Finché l'elenco non è mai stato toccato, compaiono da sole tutte le persone di Home Assistant.
- Singolare e plurale distinti anche nei testi rimasti («1 lettore», «1 rilevatore», «1 calendario», «1 batteria carica», «1 finestra aperta», «1 errore», «1 area», «chiede / chiedono»).

## 1.20.1
- Corretta l'ortografia della plancia: singolare e plurale ora sono sempre giusti («1 acceso», «2 accesi», «1 luce accesa», «1 dispositivo», «1 stanza», «1 ora fa»…).

## 1.20.0
- **Campanello in primo piano**: quando suonano alla porta, la telecamera dell'ingresso compare a tutto schermo su ogni plancia aperta (anche dal salvaschermo e con Fully Kiosk riaccende lo schermo), con «din don» e pulsante Apri. Campanello e telecamera vengono trovati da soli o si scelgono in Impostazioni › Campanello.
- **Notifiche sul telefono**: gli avvisi della plancia arrivano sullo smartphone tramite l'app Home Assistant. Scegli i telefoni e cosa ricevere (urgenti, sicurezza, campanello con foto, allerte meteo, persone, casa) e il silenzio notturno. Toccando la notifica si apre la plancia.

## 1.19.1
- Le fotocamere degli Echo Show (Alexa) non vengono più trattate come telecamere: non compaiono nella Sicurezza, nelle stanze, nel conteggio delle telecamere e nelle scelte delle impostazioni.

## 1.19.0
- **Novità**: dopo ogni aggiornamento Nexalia mostra una finestra con le funzioni nuove, spiegate con un'immagine. Le ritrovi sempre in Impostazioni › Novità.
- **Icone personalizzate**: una libreria di oltre 80 icone divise per categoria (luci, clima, elettrodomestici, media, sicurezza, casa ed esterno), con la ricerca. Tieni premuta una tessera per cambiare l'icona di quel dispositivo.
- **Diagnosi con un tocco**: in Impostazioni › Diagnosi Nexalia controlla collegamento, licenza, plancia predefinita e permessi e prepara un rapporto da copiare, scaricare o inviare all'assistenza via email.

## 1.18.12
- **Nuovi temi Vetro**: in Impostazioni › Generali › Tema, oltre a Scuro, Chiaro e Automatico, ci sono sei temi con riquadri trasparenti e sfondo sfumato: Vetro Aurora, Notte blu, Tramonto, Smeraldo, Grafite e Chiaro.

## 1.18.11
- **PIN dell'antifurto**: in Impostazioni › Sicurezza puoi scegliere un PIN. Dalla plancia l'antifurto si disinserisce solo dopo averlo digitato sul tastierino (e, se vuoi, anche per inserirlo). Dopo 5 PIN sbagliati il tastierino si blocca per qualche minuto. Se la centrale ha già il suo codice, Nexalia usa quello.
- **Mappa della casa nella sezione Sicurezza**: le stanze con i sensori di porte, finestre e movimento. Verde chiuso, arancione aperto, rosso lampeggiante se è aperto con l'allarme inserito. Gli stessi sensori compaiono anche nella Casa 3D, dove puoi spostarli nel punto giusto.
- **Backup automatico**: Nexalia salva da sola le impostazioni nella cartella share/nexalia di Home Assistant, con una copia al giorno per 7 giorni. Restano anche se disinstalli l'app: quando la reinstalli, Nexalia ti propone di ritrovare la plancia com'era, licenza compresa.

## 1.18.10
- Corretto il controllo del collegamento introdotto nella 1.18.8: Nexalia non leggeva la risposta di Home Assistant al controllo periodico, e quindi si scollegava e ricollegava ogni 30 secondi. Ora il collegamento resta stabile.

## 1.18.9
- Corretto il pulsante "Cerca aggiornamenti" nelle impostazioni, che dava sempre errore.
- Plancia predefinita: attivando "Nexalia come schermata iniziale per tutti" si aggiorna anche la scelta fatta nel profilo dell'utente che la attiva. Prima quella scelta, se presente, aveva la precedenza e Nexalia non partiva.
- Collegamento a Home Assistant: se il collegamento non riesce, Nexalia riprova subito invece di aspettare 20 secondi.
- Un errore imprevisto non ferma più la plancia: viene scritto nel registro e Nexalia continua a funzionare.

## 1.18.8
- Collegamento a Home Assistant più robusto. Se Home Assistant si riavvia o il collegamento resta bloccato senza rispondere, Nexalia se ne accorge entro 20-45 secondi e si ricollega da solo, senza doverla riavviare.
- Prima in certi casi restava su "Mi sto collegando a Home Assistant…" e l'assistente rispondeva che Home Assistant non era collegato.
- Il registro ora riporta ogni tentativo di collegamento e il motivo di ogni scollegamento.

## 1.18.7
- Con più allerte meteo, il numero delle altre (per esempio "+3") sta dentro il riquadro dell'allerta invece che sotto: meteo e allerta restano alti uguali. Toccalo per vederle tutte.

## 1.18.6
- Quando apri o ricarichi la plancia, l'allerta meteo compare subito insieme al meteo, invece di apparire un attimo dopo. Le ultime allerte restano salvate anche dopo un riavvio.

## 1.18.5
- In home il riquadro del meteo e quello dell'allerta hanno la stessa altezza.

## 1.18.4
- In home il meteo sta a sinistra e l'allerta meteo a destra, sulla stessa riga.

## 1.18.3
- In home l'allerta meteo (a sinistra) e il riquadro del meteo (a destra) stanno sulla stessa riga, ognuno a metà larghezza. Sul telefono restano uno sotto l'altro. Se le allerte sono più di una, se ne vede una con il tasto "Altre allerte".
- All'apertura della plancia non si vedono più per un attimo le vecchie schede in alto: la barra compare solo quando le impostazioni sono caricate. Se un file della plancia non si carica, la pagina si ricarica da sola.

## 1.18.2
- La tessera "Aggiornamenti" (le app e i componenti di Home Assistant da aggiornare) non sta più nella home. Ora è un piccolo pulsante in alto a destra, vicino all'ingranaggio, con il numero degli aggiornamenti. Toccandolo vedi l'elenco. Se non c'è nulla da aggiornare, non compare.
- L'avviso di una nuova versione di Nexalia torna com'era, in cima alla pagina.

## 1.18.1
- Allerte meteo: le soglie predefinite valgono sempre, anche se ne hai salvata solo una parte.

## 1.18.0
- Allerte meteo: Nexalia legge gli avvisi ufficiali **Meteoalarm** (EUMETNET) direttamente dal servizio. Basta scegliere la regione in Impostazioni → Avvisi → Allerte meteo, senza configurare nulla in Home Assistant. Per l'Italia l'integrazione Meteoalarm di Home Assistant non funziona più. Se in un altro paese c'è il suo sensore, Nexalia usa anche quello.

## 1.17.0
- Allerte meteo in cima alla home, gialle, arancioni o rosse, da due fonti:
  - **Meteoalarm**, l'integrazione ufficiale di Home Assistant con gli avvisi EUMETNET della tua regione. Tocca l'avviso per leggere la descrizione.
  - **Le previsioni orarie** del meteo di Home Assistant per le prossime 24 ore: vento forte, pioggia forte, temporali, grandine, neve, caldo e gelo.
- Le soglie si cambiano in Impostazioni → Avvisi → Allerte meteo. Lì trovi anche come aggiungere Meteoalarm se non c'è.
- L'agente non fa nulla da solo, ma chiede:
  - con pioggia o temporale in arrivo e finestre aperte, te lo segnala;
  - con vento forte e tende da sole aperte, ti chiede se chiuderle.
- L'assistente vocale sa rispondere a "ci sono allerte meteo?": Nexalia crea in Home Assistant il sensore "Allerte meteo" e lo rende visibile all'assistente.

## 1.16.0
- Stanze con illustrazione: ogni stanza ha un disegno in base al tipo (camera, cameretta, bagno, cucina, soggiorno, studio, garage, lavanderia, corridoio o ingresso, giardino o terrazzo). Il disegno compare in piccolo nell'elenco e grande in cima alla stanza aperta.
- Il tipo si riconosce dal nome della stanza o dalla sua icona.
- Con una luce della stanza accesa, nel disegno si accende anche la lampada.

## 1.15.1
- Interruttori più chiari. Se tocchi un dispositivo che Home Assistant vede scollegato, la plancia lo dice invece di sembrare acceso. Se un comando non riceve risposta entro 6 secondi, l'interruttore torna com'era e compare un avviso.

## 1.15.0
- Icone animate quando un dispositivo è in funzione: la ventola gira, la lampadina accesa brilla, la tapparella mostra se sale o scende, il multimediale pulsa quando suona, il robot si muove quando pulisce, il clima pulsa caldo o freddo quando scalda o raffresca. Vale anche nella Casa 3D.
- Passaggio morbido tra le schede della barra in fondo.
- Quando un dispositivo cambia stato, la sua tessera si illumina per un attimo, così vedi subito cosa è appena successo.
- Chi ha attivato "riduci movimento" sul dispositivo non vede le animazioni.

## 1.14.0
- Comandi rapidi senza AI, attivi da subito: accendi, spegni, alza e abbassa li esegue direttamente Home Assistant, in meno di un secondo. L'assistente AI (Gemini, Claude, ChatGPT…) risponde solo alle domande che Home Assistant non capisce.
  - Vale sia nella casella "Chiedi a Nexalia" sia a voce (Echo, telefono, satelliti): Nexalia attiva "preferisci i comandi locali" negli assistenti vocali che usano un agente AI.
  - Si spegne in Impostazioni → Assist e voce → "Comandi rapidi senza AI".

## 1.13.0
- Casa 3D: ogni parete si può accorciare, allungare o togliere, per esempio per fare una parete divisoria corta.
  - Modifica → tocca una stanza → "Pareti" → scegli la parete (In alto, In basso, A sinistra, A destra).
  - Con − e ＋ la accorci o la allunghi da un lato o dall'altro. "Nessuna" la toglie, "Intera" la rimette com'era.
  - Se la parete è in comune con la stanza accanto, si aggiorna anche lì.

## 1.12.1
- Casa 3D: "Arreda in automatico" riconosce anche le stanze chiamate "Sala" come soggiorno.

## 1.12.0
- Casa 3D tridimensionale: le stanze hanno muri e pavimenti (piastrelle, parquet) e si possono arredare con mobili 3D.
  - Mobili disponibili: letto matrimoniale e singolo, comodino con lampada, armadio, doccia, vasca, water, bidet, lavandino con specchio, lavatrice, cucina, frigorifero, tavolo con sedie, divano, poltrona, mobile TV, scrivania, libreria, pianta, tappeto.
  - I mobili li scegli tu: Modifica → tocca una stanza → "Aggiungi mobile". Poi li trascini dove vuoi, li ruoti o li togli.
  - "Arreda in automatico" (facoltativo) propone un arredo in base al nome della stanza: bagno, camera, cucina, soggiorno, studio, lavanderia.
  - Collegati alla casa: con la luce accesa si illuminano le lampade, con la TV accesa si illumina lo schermo, con la lavatrice in funzione si anima l'oblò.

## 1.11.0
- Impostazioni più chiare: la vecchia pagina unica è divisa in pagine corte.
  - Plancia: Generali, Home, **Barra in fondo e sezioni** (nuova), Widget, Azioni, **Assistente e voce** (nuova), Licenza, Collega da fuori casa.
  - Nuova categoria **Avanzate**: Automazioni, A muro, Le tue entità, Le tue sezioni, Dispositivi nascosti, Backup, **Manutenzione** (nuova), Runtime.
  - Ogni pagina nuova ha una riga che spiega a cosa serve.

## 1.10.2
- Barra rapida ancorata in fondo allo schermo, a tutta larghezza e con fondo pieno: sempre allo stesso posto, non si confonde più con i riquadri. Icone e scritte più grandi.

## 1.10.1
- Home ordinata: nasconde anche i widget senza nulla da mostrare (es. Agenda con 0 calendari); intestazione più bassa quando il meteo non c'è.

## 1.10.0
- Home ordinata (attiva da sola, si spegne in Impostazioni › Home): ogni informazione compare una volta sola.
  - Via il blocco "Cosa succede in casa" (ripeteva data, ora e stanze) e la fila consumo/porte/allarme quando ci sono i widget.
  - Le pastiglie uguali a un widget non compaiono più.
  - Niente riquadri vuoti: i widget senza dati ("—", "non disponibile") e quelli "0, tutto a posto" si nascondono; "Cosa è successo" compare solo quando c'è qualcosa.
  - Intestazione: niente più "— UNAVAILABLE" quando il meteo non risponde.

## 1.9.1
- La plancia si aggiorna anche sui browser integrati che bloccano il collegamento in tempo reale (tablet, Echo con LineageOS, app che la mostrano a tutto schermo): in quel caso chiede lo stato ogni 6 secondi.

## 1.9.0
- L'agente non fa più nulla da solo: quando vede qualcosa che non va lo mostra in cima alla home e chiede cosa fare, con i pulsanti per farlo.
  - Siete usciti tutti e l'antifurto non è inserito → "Inserisci l'antifurto".
  - Siete tutti fuori e una porta o finestra è aperta.
  - Siete tutti fuori e ci sono luci accese → "Spegni le luci".
  - Consumi vicini o oltre il limite del contatore → "Spegni …" per i carichi differibili.
  - L'antifurto sta suonando → avviso urgente, "Guarda le telecamere" o "Disinserisci".
- Gli avvisi spariscono da soli quando il problema si risolve; arrivano anche come notifica.

## 1.8.2
- Correzione: la home restava vuota se un sensore della batteria del telefono non aveva stato.

## 1.8.1
- Batteria del telefono anche quando arriva solo con la posizione (iPhone e app di Home Assistant senza sensori attivi).

## 1.8.0
- Persone in home: batteria del telefono sempre visibile (livello colorato e fulmine quando è in carica). Con l'app di Home Assistant la trova da sola.
- Avatar animati (sbattono le palpebre, respirano, salutano quando sei in casa) personalizzabili in Impostazioni › Persone: pelle, capelli, colore, barba, occhiali, maglia e sfondo, oppure foto o iniziale. Tasto "A caso".

## 1.7.3
- Impostazioni: nuovo interruttore "Nexalia come schermata iniziale per tutti". Aprendo Home Assistant parte subito Nexalia per tutti gli utenti.

## 1.7.2
- Voce: sui telefoni e nell'app di Home Assistant la risposta ora si sente (l'audio viene sbloccato al tocco su "Invia").
- Nuova opzione "Dove parla": questo apparecchio oppure un altoparlante di casa (Echo, Google, Sonos…).

## 1.7.1
- "Applica all'assistente" non riporta più il modello AI a quello predefinito quando cambia il carattere.

## 1.7.0
- Impostazioni › Assistente: la plancia può rispondere con una voce di Home Assistant (Piper o un servizio cloud), uguale su tutti gli apparecchi, con il tasto "Prova la voce".
- Carattere dell'assistente AI: Maggiordomo, Amichevole, Essenziale o "A modo mio". Nexalia scrive le istruzioni direttamente nell'assistente AI di Home Assistant (Claude, ChatGPT, Gemini…).

## 1.6.3
- Casa 3D, modifica: le stanze si ridimensionano da tutti e quattro i bordi e dai quattro angoli, con maniglie grandi e dentro la stanza (prima c'era solo un quadratino nell'angolo, spesso coperto dalla stanza accanto).
- Passo di mezza cella, misura visibile mentre trascini e griglia di riferimento.
- Tocca una stanza per sceglierla: compare una barra con Larghezza −/＋, Profondità −/＋ e le frecce per spostarla.

## 1.6.2
- Rifiuti: sul telefono la pagina andava fuori schermo a destra; ora il riquadro "Domani" va sotto al calendario.

## 1.6.1
- Il blocco "Dispositivi" sparisce dalla home anche per chi lo aveva acceso senza preferiti.

## 1.6.0
- Stanze come GdAHome: piani della casa, vista Tessere o Righe, icona, piano e "all'aperto" per ogni stanza, ordine con le frecce. Niente più assegnazione dei dispositivi da qui: arrivano dalle aree di Home Assistant e dalla stanza scelta nelle sezioni.
- Le tue entità come GdAHome: scegli un'entità, la scheda in cui farla comparire, nome e icona; compare in fondo a quella scheda.
- Home: tolto il blocco "Dispositivi". La stella su una tessera ora aggiunge l'entità in fondo alla Home (i vecchi preferiti passano lì da soli).
- Rifiuti: più materiali nello stesso giorno (es. lunedì plastica e vetro) e materiali in più a scelta (sfalci, pannolini, olio…).

## 1.5.1
- Tema scuro, chiaro o automatico (segue il telefono o il computer): Impostazioni › Impostazioni › Schermo. Nel tema chiaro le icone usano tinte più scure per restare leggibili.

## 1.5.0
- Icone a colori in tutta la plancia: tessere, widget, pastiglie, titoli delle sezioni, riquadri, menu delle impostazioni e barra rapida. Lo stesso tipo di cosa ha sempre lo stesso colore (luci gialle, clima verde acqua, finestre azzurre, sicurezza rossa, rifiuti verdi…). Le tessere accese si colorano nel loro colore, quelle non disponibili restano grigie.
- Si torna alle icone grigie da Impostazioni › Impostazioni › Icone colorate.

## 1.4.3
- Barra rapida a colori: ogni sezione ha la sua icona colorata e il tasto aperto si accende nel colore della sezione. Si torna alle icone grigie da Impostazioni › Impostazioni › Icone colorate.

## 1.4.2
- Riquadro dell'agente più compatto: cerchio piccolo a sinistra, frase e domanda a destra.
- Schede delle persone più piccole, due per riga sul telefono.

## 1.4.1
- Le schede delle persone stanno in cima alla home, sotto le pastiglie.
- La pastiglia Presenza compare solo quando qualcuno è in casa (niente più «Nessuno in casa»).
- In home compaiono anche le persone aggiunte in Impostazioni › Persone con il solo telefono, ognuna col suo stato.

## 1.4.0
- Barra rapida in fondo con le icone delle sezioni preferite: si accende, si spegne e si sceglie quali tasti mettere e in che ordine (Impostazioni › Impostazioni). In alto resta solo l'ingranaggio delle impostazioni; le sezioni in alto si possono rimettere.
- Le pagine delle impostazioni hanno le caselle complete di ogni sezione: più UPS (stato NUT, rete, autonomia), più piscine (pH e cloro con limiti, filtrazione giornaliera automatica), zone e programma dell'irrigazione (salta col terreno bagnato o la pioggia probabile, parte da sola col terreno secco), veicoli (auto o moto, elettrica/termica/ibrida, batteria, autonomia, ricarica, gomme, portiere, EVCC e wallbox), unità clima con tasto rapido, temperature per stanza con associazione automatica, impianti di gestione termica (solare, scaldabagno, caldaia, stufa a pellet), piante, contatori acqua e gas, finestre e tapparelle, elettrodomestici con soglia «in funzione», stampanti, robot, animali, acquari e terrari, persone con telefono e orologio, prese «si vedono ma non si comandano», telecamere, aperture con conferma, citofoni e cassette della posta, calendari e liste, nodi del MiniPC.
- Meteo: previsioni ora per ora e dei prossimi giorni, la tua stazione (trova i sensori da sola), radar pioggia e ordine dei blocchi.
- Allerte: terremoti, protezione civile, fulmini, pollini, comfort termico, voli sopra casa, scioperi, treni e qualità dell'aria.
- Agenda con gli eventi dei prossimi 14 giorni e le liste delle cose da fare.
- Radio: cerca fra le radio vicine, le più ascoltate o per nome e salva le preferite.
- Salute con l'anello dei passi e le misure.
- Alexa: gli Echo dicono le notifiche (urgenti, sicurezza, casa, persone) con il silenzio di notte, e avvisi personalizzati a orario o quando cambia qualcosa.
- Dispositivi non connessi: ricerca e dispositivi da ignorare.

## 1.3.2
- Dispositivi non connessi contati per dispositivo (non per singola entità), con marca, modello, stanza e da quando non rispondono.
- Apri porte e cancelli: niente più falsi riconoscimenti come la "echo cancellation" degli Echo.

## 1.3.1
- Riconoscimento più preciso: le entità di Echo, altoparlanti e telecamere non finiscono più in Veicoli, UPS, Animali o MiniPC, e la stampante non finisce più in Salute.

## 1.3.0
- Impostazioni ordinate per categorie: Plancia, Energia, Clima e acqua, Casa, Sicurezza, Avvisi, Alexa, Macchine e rete, con 52 pagine.
- Nuove sezioni, ognuna con la sua pagina nell'editor (accendila e compare nella barra in alto): Batteria di accumulo, Veicoli, UPS, Clima, Temperatura, Meteo (con previsioni, alba e tramonto), Gestione termica, Piscina, Irrigazione, Piante, Acqua e gas, Luci, Finestre, Elettrodomestici, Musica, Radio (con le tue stazioni), Sport, Robot, Stampanti, Animali, Batterie, Salute, Prese, Varchi, Presenza, Apri porte e cancelli, Citofono e posta, Allerte, Agenda, Musica su Alexa, MiniPC e rete, Dispositivi non connessi.
- Ogni sezione trova da sola le sue entità; puoi togliere quelle che non c'entrano, aggiungerne altre e scegliere le entità principali.
- Le tue sezioni: crei sezioni tue con nome, icona ed entità.
- A muro: per i tablet appesi, con pagina fissa, orologio di riposo e luminosità ridotta di notte.
- Automazioni: tutte le automazioni di Home Assistant da accendere e spegnere.
- Runtime: come sta girando la plancia.
- La sezione Raccolta si chiama Rifiuti.

## 1.2.2
- Sul telefono i popup (luci, prese, widget) non escono più dallo schermo.

## 1.2.1
- Modo chiosco: la plancia occupa davvero tutto lo schermo anche con Home Assistant 2026 (prima restava una striscia vuota a sinistra).

## 1.2.0
- Impostazioni: utente amministratore (solo lui vede e cambia le impostazioni), modo chiosco senza la barra laterale di Home Assistant, intestazione fissa, assistente e voce, sezioni e ordine della barra, diagnosi, autorilevamento e reset totale.
- Home a blocchi in ordine libero: intestazione col meteo, pastiglie di stato, agente, stanze, dispositivi, cosa è successo, persone, widget, azioni rapide e i riquadri di prima.
- Pastiglie di stato: antifurto, posta, rifiuti, porte, finestre, serrature, stampanti, aggiornamenti, luci, tapparelle, clima, prese, musica, presenza, temperatura, umidità e pioggia. Compaiono solo quando hanno qualcosa da dire.
- Antifurto: modalità da mostrare, sensore "scattato" con il suo valore, sirena con il tasto per spegnerla, zona e tasti personalizzati per chi non ha una centrale.
- Widget: 24 widget da accendere e ordinare, tessere compatte (mai, auto, sempre) e avvisi personalizzati che si aprono da soli quando si accendono.
- Azioni rapide: popup delle luci (scelte o tutte), delle prese, del clima, dell'antifurto e della lavatrice, accendi/spegni, lettore multimediale, script e scene, con messaggio di conferma.
- Backup: copia negli appunti e ripristino incollando il testo.

## 1.1.4
- Dopo un aggiornamento la plancia mostra subito la versione nuova: il browser non riusa più i file vecchi rimasti in memoria.

## 1.1.3
- In alto a sinistra resta sempre "Casa · Nexalia"; in Impostazioni › Generali puoi aggiungere accanto il nome della tua casa (facoltativo).
- Tolta la scelta di tema e colori: la plancia mantiene i suoi colori originali.

## 1.1.2
- Gli aggiornamenti di Nexalia compaiono subito in Impostazioni › Aggiornamenti di Home Assistant: quando esce una nuova versione Nexalia chiede a Home Assistant di ricontrollare l'archivio delle app invece di aspettare il controllo periodico.

## 1.1.1
- Testi di esempio dell'editor più generici.

## 1.1.0
- Nuovo editor delle impostazioni: ricerca in tutte le impostazioni, filtri per categoria, menu laterale e pannelli (su telefono il menu diventa una barra scorrevole).
- Sezioni: accendi, spegni e riordina le sezioni della barra in alto.
- Le tue entità: rinomina un dispositivo, cambiagli l'icona o di' a Nexalia cos'è davvero (luce, presa, interruttore, multimedia, accessorio di telecamera, sensore). Vale solo nella plancia.
- Assist e voce: scegli quale assistente di Home Assistant usare, fai leggere le risposte ad alta voce o nascondi la casella "Chiedi a Nexalia".

## 1.0.6
- Schermata principale personalizzabile (Impostazioni › Schermata principale): scegli quali riquadri vedere (stanze, cosa è successo, preferiti, consumo, persone, porte e finestre, allarme, meteo, raccolta di domani) e in che ordine.
- Preferiti: tocca la stella su un dispositivo per averlo nella home.
- Nascondi dispositivo: tocca l'occhio barrato su una tessera; lo ritrovi in Impostazioni › Dispositivi nascosti.

## 1.0.5
- Luci: solo le luci vere. Il faretto delle telecamere e lo schermo di Echo Show e smart display non compaiono più tra le luci.
- Prese: solo le prese. Gli altri interruttori sono in "Altri interruttori"; quelli di telecamere ed Echo (privacy, microfono, sveglie, modalità notte…) sono raggruppati sotto Telecamere o Multimedia.
- Il copriobiettivo dell'Echo Show non viene più scambiato per una finestra aperta.
- Allarme non disponibile: niente più pulsanti, solo un avviso.
- Telecamere non disponibili: segnaposto al posto dell'immagine rotta.
- Nomi più puliti: "Scaldino Socket 1" diventa "Scaldino".
- Nuova scheda "Collega un dispositivo da fuori casa" in Impostazioni, con indirizzo nascosto (Mostra/Copia), QR code e istruzioni. Per privacy l'indirizzo non compare più nella schermata principale.

## 1.0.4
- Echo Show, Echo e altri smart speaker/display non vengono più contati come luci o prese: schermo, "non disturbare" e simili finiscono sotto Multimedia e sono esclusi da "Tutte le luci", dai conteggi dell'agente e dalla Casa 3D.

## 1.0.3
- Quando esce una nuova versione, Nexalia lo segnala con una notifica in Home Assistant, un avviso in cima alla plancia e il pulsante Aggiorna.
- Nuovo pulsante "Cerca aggiornamenti" in Impostazioni.

## 1.0.2
- Promemoria e controlli dell'agente all'ora giusta: Nexalia ora usa il fuso orario di Home Assistant.
- Allarme non disponibile mostrato come "Non disponibile".
- Corretto il testo "1 apertura aperta".
- Aggiornata la configurazione di installazione al nuovo formato di Home Assistant (niente più avviso su build.yaml).

## 1.0.1
- Contatore anonimo delle installazioni: una volta al giorno Nexalia invia solo un codice casuale, la versione e se la licenza è completa. Nessun dato della casa, dei dispositivi o delle persone. Si può disattivare dalle opzioni dell'app.

## 1.0.0
- Prima versione pubblica di Nexalia.
- Plancia collegata ai dispositivi di Home Assistant: agente, stanze, comandi, energia, sicurezza, persone, scenari, raccolta differenziata e Casa 3D.
- Licenza completa con accesso da fuori casa senza VPN.
