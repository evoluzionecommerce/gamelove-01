# REGIA — Arredatore di stanze (gamelove-01)

File di regia del progetto. Ogni nuova chat parte leggendo questo file.
Regola: **una sotto-fase per chat**. A fine chat si aggiorna la sezione "Stato".

---

## 1. L'idea in una frase

Un gioco rilassante in cui arredi una stanza vista in **isometrico**, posizionando
oggetti su una **griglia** e personalizzandoli (colori, pavimento, pareti...).

Riferimenti di genere (solo come ispirazione per le meccaniche, non da copiare):
giochi "cozy" di arredamento e costruzione su griglia.

---

## 2. Mappa delle scelte

Legenda stato: APERTA / PROPOSTA (consiglio del PM) / DECISA

### A. Fondamenta tecniche (vanno decise subito)

| # | Scelta | Opzioni | Consiglio PM | Stato |
|---|--------|---------|--------------|-------|
| A1 | Dove gira il gioco | Browser / App desktop / Mobile | Browser: si apre con un link, zero installazioni, poi eventualmente desktop | DECISA |
| A2 | Tecnologia | Three.js (3D con camera isometrica) / Phaser o PixiJS (2D a sprite) / Godot (motore completo) | Three.js: la rotazione degli oggetti è gratis, esistono modelli 3D di mobili gratuiti e liberi, Claude lo conosce benissimo | DECISA |
| A3 | Linguaggio | JavaScript / TypeScript | TypeScript: aiuta l'AI a fare meno errori, per te non cambia nulla | DECISA |

**Perché A2 conta tanto:** in 2D isometrico ogni mobile va disegnato 4 volte
(una per ogni rotazione). In 3D con telecamera isometrica il modello è uno solo
e ruota da sé, e il risultato a schermo è comunque "isometrico classico".

### B. Il cuore del gioco (cosa fa il giocatore)

| # | Scelta | Opzioni | Consiglio PM | Stato |
|---|--------|---------|--------------|-------|
| B1 | Tipo di esperienza | Sandbox libero (arredi come vuoi) / Obiettivi (richieste di clienti, budget, punteggio) / Misto | Partire sandbox, aggiungere obiettivi dopo se ci diverte | DECISA |
| B2 | Quante stanze | Una stanza / Più stanze / Casa intera | Una stanza, dimensione modificabile | PROPOSTA |
| B3 | Progressione | Tutto sbloccato / Si sbloccano oggetti | Tutto sbloccato all'inizio | PROPOSTA |

### C. Griglia e oggetti

| # | Scelta | Opzioni | Consiglio PM | Stato |
|---|--------|---------|--------------|-------|
| C1 | Dimensione griglia | Fissa (es. 8x8) / Variabile | Variabile, partenza 8x8 | PROPOSTA |
| C2 | Oggetti su più celle | Solo 1x1 / Anche 2x1, 2x2... | Sì, multi-cella (letto 2x3, divano 3x1) | PROPOSTA |
| C3 | Rotazione | No / 4 direzioni | 4 direzioni (tasto R) | PROPOSTA |
| C4 | Oggetti a parete | No / Sì (quadri, mensole, finestre) | Sì, ma in una fase successiva | PROPOSTA |
| C5 | Oggetti sopra oggetti | No / Sì (lampada sul tavolo) | Sì, in fase successiva | PROPOSTA |

### D. Personalizzazione

| # | Scelta | Opzioni | Consiglio PM | Stato |
|---|--------|---------|--------------|-------|
| D1 | Colore degli oggetti | No / Tavolozza / Colore libero | Tavolozza unica di colori standard per tutti gli elementi (12 colori, niente colore libero) | DECISA |
| D2 | Pavimento e pareti | Fissi / Materiali e colori a scelta | Colori a scelta dalla stessa tavolozza unica dei mobili (materiali come legno o piastrelle: eventuale extra futuro) | DECISA |
| D3 | Luce | Fissa / Giorno-notte / Lampade che illuminano | Fissa all'inizio, giorno-notte come "bonus wow" | APERTA |

### E. Stile e sensazioni

| # | Scelta | Opzioni | Consiglio PM | Stato |
|---|--------|---------|--------------|-------|
| E1 | Stile grafico | Low-poly colorato / Pixel art / Minimal pastello / Realistico | Low-poly pastello: bello, coerente, facile da ottenere | DECISA |
| E2 | Da dove arrivano i modelli | Pacchetti gratuiti con licenza libera / Generati con AI / Fatti a mano da codice | Mobili costruiti interamente da codice (forme low-poly rifinite), niente modelli esterni; un pacchetto CC0 resta un'opzione futura | DECISA |
| E3 | Audio | Nessuno / Effetti / Effetti + musica | Effetti piccoli ("pop" quando posi) + musica soft | PROPOSTA |

### F. Comodità e uscita

| # | Scelta | Opzioni | Consiglio PM | Stato |
|---|--------|---------|--------------|-------|
| F1 | Controlli | Mouse / Mouse + tastiera / Touch | Mouse + scorciatoie (R ruota, Canc elimina, Ctrl+Z annulla) | PROPOSTA |
| F2 | Salvataggio | Nessuno / Automatico nel browser / Più slot | Automatico nel browser (una stanza, si salva da sola a ogni modifica) | DECISA |
| F3 | Condivisione | Nessuna / Screenshot / Link alla stanza | Screenshot della stanza (fase finale) | PROPOSTA |
| F4 | Pubblicazione | Solo locale / itch.io / Sito proprio | Decidiamo a fine progetto | APERTA |

---

## 3. Roadmap (una fase = una chat)

| Fase | Obiettivo | Si vede a schermo |
|------|-----------|-------------------|
| 0 | Setup progetto + stanza vuota | Pavimento a griglia e due pareti in isometrico nel browser |
| 1 | Posare un oggetto | Muovi il mouse, la cella si illumina, clic = compare un cubo |
| 2 | Catalogo + regole | Barra con 5-6 mobili, rotazione, niente sovrapposizioni, elimina |
| 3 | Personalizzazione | Colori degli oggetti, pavimento, pareti |
| 4 | Memoria | Salvataggio automatico, annulla/ripeti |
| 5 | Grafica vera | Modelli di mobili al posto dei cubi, luci morbide |
| 6 | Rifinitura | Suoni, animazioni, menu, schermata iniziale |
| 7 | Extra e pubblicazione | Oggetti a parete, oggetti impilati, giorno-notte, link pubblico |

La fase 2 è il momento in cui "è già un gioco": tutto il resto è abbellimento.

---

## 4. Glossario minimo

- **Isometrico**: vista dall'alto a 45°, senza prospettiva (le linee parallele restano parallele).
- **Griglia / cella**: la scacchiera invisibile su cui si appoggiano gli oggetti.
- **Asset**: qualsiasi risorsa del gioco (modelli, suoni, immagini).
- **CC0**: licenza "fai quello che vuoi", anche commerciale, senza obbligo di citare.
- **Dev server**: il programmino che fa girare il gioco sul tuo Mac mentre lo costruiamo.

---

## 5. Stato

- 2026-11-26 — Chat di regia avviata. Mappa delle scelte creata.
- 2026-11-26 — Decise: browser + Three.js + TypeScript (A1-A3), sandbox con obiettivi eventuali dopo (B1), low-poly pastello (E1). Pubblico: progetto personale per imparare, priorita al divertimento.
- 2026-11-26 — **Fase 0 COMPLETATA.** Repo git proprio in `~/Dev/gamelove-01` (separato da quello della home). Progetto Vite + TypeScript + Three.js. Nel browser si vede la stanza vuota: pavimento 8x8 con griglia, due pareti posteriori (verde salvia e lilla), luce morbida e ombre, camera ortografica isometrica. Console senza errori.
  - Codice in `src/`: `constants.ts` (misure griglia, palette, conversioni cella <-> mondo pronte per la Fase 1), `scene.ts` (renderer, camera, luci, ridimensionamento), `room.ts` (pavimento, linee griglia, pareti), `main.ts` (avvio e ciclo di disegno).
  - Avvio: `npm run dev` (porta 5173), oppure la configurazione `gamelove-dev` in `.claude/launch.json` per il pannello browser.
- 2026-11-26 — **Fase 1 COMPLETATA.** Si posano cubi con il mouse.
  - Passando sul pavimento la cella sotto il puntatore si illumina di giallo; se è già occupata diventa rossastra e il cursore mostra "vietato". Fuori dal pavimento non si evidenzia nulla.
  - Clic su una cella libera = compare un cubo pastello (colori a rotazione) con animazione "pop" a molla. Su una cella occupata il clic non fa nulla.
  - Codice nuovo: `src/grid.ts` (stato della griglia, solo dati: quali celle sono occupate e da quale oggetto; ogni oggetto ha già una lista di celle, pronta per i mobili multi-cella), `src/placement.ts` (mouse, raycast, evidenziazione, cubi e animazione). Misure e colori nuovi in `constants.ts`.
  - Nota per dopo: con la finestra stretta e alta la stanza viene tagliata ai lati (lo zoom della camera in `scene.ts` guarda solo l'altezza). Da sistemare in una fase di rifinitura.
- 2026-11-26 — **Fase 2 COMPLETATA.** È un gioco vero: si arreda la stanza scegliendo dal catalogo.
  - Barra in basso con 6 mobili (letto 2x3, divano 3x1, tavolo 2x2, sedia 1x1, pianta 1x1, libreria 2x1) più la gomma. Le icone sono "foto" dei modelli fatte all'avvio. Tasti 1-6 per scegliere, G per la gomma.
  - Scelto un mobile, segue il mouse come fantasma semitrasparente; sotto si colorano le sue celle: gialle se si può posare, rossastre (anche il mobile) se esce dalla stanza o tocca un altro mobile. Dopo la posa resti col mobile in mano per posarne altri.
  - R ruota di 90° il mobile in mano (anche l'impronta sulla griglia). Esc lo rimette giù.
  - Clic su un mobile posato = lo riprendi in mano per spostarlo (Esc lo riporta dov'era). Clic destro o Canc sul mobile sotto il mouse = eliminato (con piccola animazione). Gomma: clic su un mobile per toglierlo, il mobile sotto il mouse si colora di rosso.
  - Istruzioni in alto a sinistra che cambiano in base a cosa stai facendo.
  - Codice nuovo: `src/catalog.ts` (il catalogo, solo dati: un mobile = una riga), `src/models.ts` (forme low-poly da box e cilindri, si adattano alla misura: qui entreranno i modelli veri in Fase 5), `src/ui.ts` (barra, istruzioni, icone). `src/grid.ts` ora sa togliere oggetti e ricorda mobile, posizione e rotazione. `src/placement.ts` riscritto (fantasma, rotazione, sposta, elimina).
  - Nota per dopo: ricaricando la pagina la stanza si svuota (arriva il salvataggio in Fase 4). La barra copre un pezzetto dell'angolo davanti della stanza con finestre basse: da sistemare insieme al problema dello zoom.
- 2026-11-26 — **Fase 3 COMPLETATA.** Si colorano mobili, pavimento e pareti con un'unica tavolozza di "colori standard".
  - Tavolozza unica in `src/palette.ts`: 12 colori con nome (crema, sabbia, nocciola, cacao, ardesia come neutri; pesca, rosa, lilla, cielo, menta, salvia, limone come pastelli). È l'unico posto del gioco dove sono scritti i colori di mobili, pavimento e pareti; altrove si usa solo il nome (l'id).
  - Nella barra, a destra, la sezione "Colori" con i 12 campioni. Due modi di usarla:
    - con un mobile in mano, clic su un colore = il mobile cambia colore prima di posarlo; il catalogo se lo ricorda (l'icona nella barra prende quel colore e i prossimi mobili uguali escono così);
    - a mani libere, clic su un colore (o tasto P) = prendi il **pennello**: clic su un mobile, sul pavimento o su una parete per dipingerlo. Passando sopra, la cosa che verrà dipinta si illumina e il cursore diventa un pennello del colore scelto. Esc o clic destro posa il pennello; clic sullo stesso colore anche.
  - Regola dei mobili a più parti: il colore scelto va sulla parte principale (coperta, divano, piano del tavolo, seduta, foglie, libreria); i dettagli (cuscini, braccioli, pieghe) sono lo stesso colore schiarito o scurito; legno, materasso, terra e vaso restano neutri fissi della tavolozza (nocciola, crema, cacao, pesca).
  - Pavimento: i bordi della lastra e le linee della griglia seguono il colore scelto, un po' più scuri. Pareti: mostrate un po' schiarite perché stanno in ombra (altrimenti sembrerebbero grigie).
  - Stato: in `src/grid.ts` ogni mobile posato ricorda il suo colore come nome della tavolozza; lì ci sono anche i colori di pavimento, parete sinistra e parete destra. Tutto pronto per il salvataggio della Fase 4.
  - Colori "tecnici" rimasti in `constants.ts`: sfondo, luci, evidenziazione delle celle. Non sono colori di oggetti, il giocatore non li cambia.
- 2026-11-26 — **Fase 4 COMPLETATA.** Il gioco ricorda la stanza e si possono annullare gli errori.
  - **Salvataggio automatico** nel browser: a ogni modifica, dopo una breve pausa (0,4 secondi, così tante modifiche di fila diventano un solo salvataggio), e subito se chiudi o ricarichi la pagina. Ricaricando, la stanza torna com'era (i mobili ricompaiono col pop). Una scritta discreta "Salvato" compare per un attimo in alto a destra.
  - Se il salvataggio manca, è rovinato o è di una versione sconosciuta, il gioco parte con la stanza vuota senza errori; il testo illeggibile non viene buttato, si sposta da parte (chiave `gamelove-01:stanza-illeggibile`).
  - **Annulla / Ripeti**: Cmd+Z / Cmd+Shift+Z su Mac (Ctrl su Windows; anche Ctrl+Y ripete), più i pulsanti nella barretta in alto a destra (grigi quando non c'è niente da annullare o ripetere). Coprono posa, spostamento (anche con rotazione), eliminazione e tutti i cambi di colore. Fino a 100 passi indietro. A metà di uno spostamento, annulla rimette il mobile dov'era. La cronologia vale per la sessione: ricaricando la pagina si riparte da zero (la stanza invece resta).
  - **Nuova stanza**: pulsante in alto a destra, con una finestrella di conferma gentile (Invio = sì, Esc = no). Svuota la stanza e rimette i colori di partenza; si può annullare. Se la stanza è già vuota non chiede nulla.
  - Codice nuovo: `src/roomDoc.ts` (il "documento stanza": mobili con tipo, posizione, rotazione e colore, colori di pavimento e pareti, misura della griglia, numero di versione; e il controllo di un documento letto dal browser), `src/storage.ts` (lettura e scrittura nel browser, protette), `src/history.ts` (annulla/ripeti a istantanee). `grid.ts` sa scriversi e rileggersi come documento; `placement.ts` avvisa dopo ogni azione e sa sostituire la stanza con un documento (i mobili rimasti uguali non si muovono, i nuovi fanno pop, quelli spariti svaniscono). In `ui.ts` la barretta della memoria e la finestrella di conferma. `main.ts` collega il tutto.
  - Per cambiare in futuro la forma del salvataggio: alzare `ROOM_DOC_VERSION` in `roomDoc.ts` e aggiungere in `parseRoomDoc` la conversione dalla versione 1.
  - Non salvato apposta: lo strumento in mano e i colori "ricordati" dal catalogo (ripartono quelli di base).
- 2026-11-26 — **Fase 5 COMPLETATA.** Grafica più curata, sempre tutta fatta da codice (scelta E2 decisa).
  - **Mobili rifiniti**: spigoli smussati ovunque (`RoundedBoxGeometry`, che fa già parte di Three.js) e più dettagli. Letto con gambe, testiera imbottita e pomelli, cuscini inclinati, piumone con risvolto e copertina ai piedi. Divano con braccioli tondi, cuscini di seduta e di schienale e un cuscinetto decorativo. Tavolo con fascia sotto il piano e un vasetto al centro. Sedia con cuscinetto, schienale a tre listelli e traverso. Pianta con vaso a fascia e bordo e 11 foglie a spirale. Libreria con cappello sporgente, zoccolo, libri colorati, un libro inclinato, una pila sdraiata e una piantina in cima.
  - **Velo d'ombra** sotto ogni mobile: una macchia sfumata sul pavimento (disegnata da codice) che lo fa sembrare appoggiato. È una "occlusione ambientale" finta: non costa quasi niente. Il mouse la ignora; il mobile in mano non ce l'ha.
  - **Regola dei colori** unica in `palette.ts`: `tonesOf(colore)` dà 5 tonalità (pale, light, main, dark, deep). Il colore scelto va sulla parte principale, i dettagli usano le tonalità derivate, i materiali (legno, materasso, terra, vaso) usano i neutri fissi `NEUTRALS`. I libri e le foglioline decorative usano colori fissi della tavolozza. Ricolorare resta istantaneo (il modello si ricostruisce).
  - **Luci**: sole caldo del pomeriggio spostato un po' di lato, così le ombre (morbide, bordi sfumati) si vedono accanto ai mobili e non solo dietro; luce di riempimento leggera da sinistra; la "scatola" delle ombre abbraccia solo la stanza (ombre più nitide).
  - **Stanza**: battiscopa e bordo superiore sulle due pareti (si vede lo spessore del muro), dello stesso colore della parete molto schiarito; col pennello dipingono la loro parete. Le pareti hanno un filo di "luce propria" del loro colore, così anche quella in ombra resta colorata e non grigia.
  - **Animazioni**: il mobile in mano scivola da una cella all'altra e ruota con un giro morbido (sempre dalla parte più breve), con un piccolo saltello a ogni scatto. Restano il pop della posa, il saltello del cambio colore e lo svanire dell'eliminazione.
  - Salvataggio, annulla/ripeti e catalogo invariati: il formato del salvataggio non è cambiato (resta versione 1).
  - Non fatto apposta: contorno dei mobili e occlusione ambientale "vera" (sarebbero effetti di post-produzione, più pesanti); il velo d'ombra dà già buona parte dell'effetto.
- PROSSIMO PASSO: Fase 6 in una nuova chat — rifinitura: suoni, menu, schermata iniziale (e lo zoom della camera con finestre strette, vedi note Fase 1-2).
