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
| A4 | Mobile-first | Solo desktop / Desktop e poi mobile / Mobile-first | **Mobile-first**: ogni funzione deve funzionare anche con il dito e su uno schermo stretto; tastiera, passaggio del mouse e clic destro sono solo comodità da desktop | DECISA |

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
| D4 | Struttura del catalogo | Un prodotto per ogni variante / Basi con parti personalizzabili | Basi modulari: ogni mobile è una base (letto, divano...) con parametri e 3-4 slot di parti a scelta. Le categorie sono solo etichette del catalogo | DECISA |
| D5 | Stili | Nessuno / Pochi stili trasversali | Due stili per cominciare, **moderno** e **classico** (scandinavo eventualmente dopo). Lo stile è una regola che vale per tutti i pezzi, non un prodotto | DECISA |
| D6 | Colori per mobile | Uno / Due / Uno per parte | **Due slot colore** per mobile (struttura + tessuto), sempre dalla tavolozza unica; i dettagli si abbinano da soli con `tonesOf` | DECISA |
| D7 | Preset | No / Sì | Una voce per base nel catalogo (si parte da lì e si personalizza tutto dal pannello); i preset con nome restano nel codice per un uso futuro | DECISA |

### E. Stile e sensazioni

| # | Scelta | Opzioni | Consiglio PM | Stato |
|---|--------|---------|--------------|-------|
| E1 | Stile grafico | Low-poly colorato / Pixel art / Minimal pastello / Realistico | Low-poly pastello: bello, coerente, facile da ottenere | DECISA |
| E2 | Da dove arrivano i modelli | Pacchetti gratuiti con licenza libera / Generati con AI / Fatti a mano da codice | Mobili costruiti interamente da codice (forme low-poly rifinite), niente modelli esterni; un pacchetto CC0 resta un'opzione futura | DECISA |
| E3 | Audio | Nessuno / Effetti / Effetti + musica | Effetti piccoli ("pop" quando posi) + musica soft | PROPOSTA |

### F. Comodità e uscita

| # | Scelta | Opzioni | Consiglio PM | Stato |
|---|--------|---------|--------------|-------|
| F1 | Controlli | Mouse / Mouse + tastiera / Touch | Schema a selezione (Fase 5d): cursore libero, clic su un mobile = selezionato con una barra di icone (Ruota, Sposta, Duplica, Modifica, Riponi, Elimina); scorciatoie R, M, Ctrl/Cmd+D, E, Canc, Esc, Ctrl/Cmd+Z. Col dito (Fase 5e): trascina e lascia per posare, due dita per la vista, ogni azione con un pulsante (vedi A4) | DECISA |
| F2 | Salvataggio | Nessuno / Automatico nel browser / Più slot | Automatico nel browser (una stanza, si salva da sola a ogni modifica) | DECISA |
| F3 | Condivisione | Nessuna / Screenshot / Link alla stanza | Screenshot della stanza (fase finale) | PROPOSTA |
| F4 | Pubblicazione | Solo locale / itch.io / Sito proprio | GitHub Pages da repo pubblico: https://projectevoluzione.github.io/gamelove-01/, si aggiorna da solo a ogni push su main | DECISA |
| F5 | App installabile | Solo pagina web / App installabile dal browser (PWA) / App negli store | Per il futuro, da non fare ora: prima la PWA (icona sulla schermata del telefono, si apre a tutto schermo, funziona anche senza rete); eventualmente dopo l'impacchettamento per App Store e Google Play (con strumenti come Capacitor) | APERTA |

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
| 5b | Costruttore modulare | Pezzi riutilizzabili + basi + stili + preset; letto e divano personalizzabili (dimensione, parti, stile, 2 colori) con un pannello dedicato |
| 5c | Catalogo modulare completo | Gli altri mobili convertiti nel nuovo sistema e qualche base nuova (poco più che dati) |
| 5d | Interazione a selezione | Cursore libero, clic = mobile selezionato con barra di icone, pannello solo con "Modifica", Deposito per i mobili riposti |
| 5e | Mobile-first | Si gioca bene col dito e su ogni schermo: trascina e lascia, due dita per la vista, zoom, stanza sempre intera, cassetti dal basso sul telefono |
| 5f | Prova sul telefono vero | Il gioco aperto dal telefono di Alessio: si corregge quello che col dito è scomodo o lento |
| 5g | Pareti (filone Costruttore) | Porte e finestre in una nuova scheda "Struttura": basi modulari con slot, stile e colori, si agganciano alle due pareti visibili; la porta tiene libere le celle davanti; la finestra fa entrare luce |
| 5h | Decorazioni (filone Costruttore) | La scheda Decorazioni si arricchisce: tappeto (a terra, i mobili ci stanno sopra), quadro, applique, specchio, orologio, mensola (a parete, con le regole della 5g) |
| 5i | Tecnologia (filone Costruttore) | Nuova scheda "Tecnologia": TV (a parete o su mobile porta-TV), casse, radio e giradischi, console, robot aspirapolvere, domotica a parete (termostato, pannello) |
| 5j | Strati (filone Costruttore) | Oggetti appoggiati sopra altri mobili come oggetti a sé (vaso sul tavolo, lampada sul comodino, smartphone, tablet, altoparlante smart) |
| 5k | Catalogo più ricco (filone Costruttore) | Più stili, mobili per altre stanze (cucina, bagno), finiture |
| 6 | Rifinitura | Suoni, animazioni, menu, schermata iniziale |
| 7 | Extra | Quadri e mensole a parete, giorno-notte (la lampada e la finestra fanno luce davvero) |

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
- 2026-11-26 — **Decisione di regia: costruttore modulare** (D4-D7). Invece di un catalogo con un prodotto per ogni variante, ogni mobile diventa una base con parametri e slot di parti personalizzabili, costruita con pezzi riutilizzabili (gamba, cuscino, pannello, imbottitura...). Stili moderno e classico come regole trasversali, 2 slot colore (struttura + tessuto), preset con nome nel catalogo. Si parte con letto e divano per validare il sistema (Fase 5b), poi si convertono gli altri (5c). La rifinitura (6) slitta dopo, così menu e pannelli nascono già pensati per la personalizzazione.
- 2026-11-26 — **Fase 5b COMPLETATA.** I mobili si costruiscono a pezzi: letto e divano si personalizzano da un pannello.
  - **Catalogo: una voce per base** (scelta di Alessio): Letto, Divano, Tavolo, Sedia, Libreria, Pianta, raggruppati per categoria (Camera, Soggiorno, Decorazioni; le categorie sono solo etichette). Tasti 1-6. Ogni voce parte da una configurazione sensata (letto matrimoniale moderno, divano 3 posti moderno) e tutte le opzioni stanno nel pannello. Le combinazioni con nome (Letto Brezza, Letto Vienna, Divano Oslo, Divano Firenze) restano scritte in `presets.ts` come `IDEAS`, non mostrate, per un uso futuro.
  - **Pannello di personalizzazione** a destra, solo quando hai un mobile in mano (preso dal catalogo o ripreso dalla stanza): anteprima e nome, stile (Moderno / Classico), una riga per slot con le opzioni, i due colori (Tessuto e Struttura). Clic su uno dei due colori e poi su un colore della barra. Le opzioni non compatibili sono spente e dicono perché ("Solo con 3 posti"). "Torna a ..." riporta la voce del catalogo com'era in partenza. Il catalogo ricorda l'ultima personalizzazione di ogni voce (l'icona si aggiorna), finché la pagina resta aperta.
  - **Letto**: dimensione (singolo 1x3, una piazza e mezza 2x3, matrimoniale 2x3), testata (nessuna / bassa / alta), copriletto (piumone / trapunta / solo lenzuolo), cuscini (semplici / con decorativi / nessuno).
  - **Divano**: posti (2 / 3), chaise longue (nessuna / a sinistra / a destra, solo col 3 posti; sinistra e destra viste da davanti), braccioli (larghi / sottili / nessuno), cuscini decorativi (nessuno / due / tanti). Con la chaise l'impronta è a L: anteprima, rotazione nelle 4 direzioni e collisioni seguono la L (la cella vuota dell'incavo resta libera per altri mobili).
  - **Stili**: moderno = spigoli netti, gambe sottili e dritte più alte, imbottiture lisce, braccioli squadrati, cuscini di schienale sciolti. Classico = spigoli morbidi, gambe tornite, capitonné con bottoni (testata, schienale, cuscinetti), braccioli a rullo, pomelli e pediera, cuscini a rullo.
  - **Colori**: tessuto = parte morbida e principale; struttura = gambe, telaio, cornici. Materasso e cuscini da letto restano crema fissi. Il pennello tinge il tessuto. Tavolo, sedia, pianta e libreria per ora hanno un solo colore ("Colore") e nessuna opzione: sono "basi semplici" con le forme della Fase 5, identiche.
  - **Spostare e modificare un mobile posato**: clic per riprenderlo in mano, cambi quello che vuoi nel pannello (mentre il mouse è sul pannello l'anteprima resta al suo posto), clic per riposarlo. Esc lo rimette com'era prima. Annulla/ripeti coprono anche questi cambi (posa + modifiche = un passo).
  - **Salvataggio, versione 2**: per ogni mobile si salvano solo le scelte (base, opzioni, stile, due colori), mai la geometria. Le stanze salvate nella versione 1 si convertono da sole al caricamento (il vecchio colore diventa il tessuto, struttura nocciola, il letto di prima diventa un matrimoniale classico con testata alta). Scelte sconosciute o non compatibili vengono corrette, mobili sconosciuti saltati.
  - **Codice nuovo** in `src/furniture/` (sostituisce `catalog.ts` e `models.ts`):
    - `types.ts` — le parole del sistema: base, slot, opzione, descrizione di un mobile (`FurnitureSpec`);
    - `kit.ts` — i mattoncini (box smussati, cilindri, rulli, palline, foglie, velo d'ombra);
    - `styles.ts` — le regole dei due stili (solo dati);
    - `parts.ts` — i pezzi riutilizzabili (gamba, gambe, telaio, imbottitura capitonné, testata, bracciolo, cuscino, rullo), ognuno si disegna secondo lo stile;
    - `bases/` — un file per base (`letto.ts`, `divano.ts`, `semplici.ts`) e l'elenco in `bases/index.ts`;
    - `spec.ts` — regole generiche: controllo e correzione delle scelte, compatibilità (`onlyIf`), impronta ruotata, firma di un mobile;
    - `builder.ts` — il costruttore generico: da descrizione a modello 3D;
    - `presets.ts` — il catalogo: una voce per base (`PRESETS`) più le combinazioni con nome per il futuro (`IDEAS`).
  - **Come si aggiunge un'opzione**: in `bases/<base>.ts` si aggiunge `{ id, label }` alle `options` dello slot (con `onlyIf: { slot: valore }` se vale solo con certe scelte) e si disegna il caso nel `build` della base, usando i pezzi di `parts.ts`.
  - **Come si aggiunge una base**: un file in `bases/` con nome, categoria, slot, slot colore, `footprint` (le celle occupate, anche non rettangolari) e `build`; una riga in `bases/index.ts`; la sua voce di partenza in `PRESETS` (`presets.ts`). Il resto (pannello, rotazione, collisioni, salvataggio, annulla) funziona da solo.
  - **Come si aggiunge uno stile**: una riga in `styles.ts`; se serve un aspetto nuovo, un caso in più nei pezzi di `parts.ts`.
  - Nota per dopo: con la finestra molto stretta la barra scorre di lato (6 mobili + gomma + colori). Da ripensare nella Fase 6 insieme allo zoom.
- 2026-11-26 — **Fase 5c COMPLETATA.** Catalogo modulare completo: 11 basi, tutte con slot, due stili e due colori.
  - **Barra a schede**: cinque schede in alto nella barra (Dormire, Sedute, Tavoli, Contenitori, Decorazioni); sotto si vedono solo i mobili della scheda aperta. Tasti **1-5** aprono una scheda e prendono il suo primo mobile; premendo di nuovo lo stesso numero si passa al mobile dopo (es. 2, 2, 2 = divano, poltrona, sedia). Prendendo un mobile con un clic si apre da sola la sua scheda. Gomma e colori restano dove erano.
  - **Basi e opzioni** (tra parentesi i due colori, come si chiamano nel pannello):
    - Dormire — **Letto** (invariato) e **Comodino** *nuovo* (Frontali + Struttura): frontale 1 cassetto / 2 cassetti / anta / a giorno, base su gambe / zoccolo, sopra niente / lampada / libri / sveglia.
    - Sedute — **Divano** (invariato), **Poltrona** *nuova* (Tessuto + Struttura): schienale basso / alto / con orecchie, braccioli larghi / sottili / nessuno, base gambe / gonna fino a terra, extra niente / cuscino / plaid. **Sedia** (Seduta + Struttura): schienale a listelli / pieno / basso / sgabello, seduta liscia / con cuscino / imbottita, braccioli sì o no.
    - Tavoli — **Tavolo** (Piano + Struttura): forma quadrato 2x2 / lungo 2x3 / tondo, gambe quattro / colonna / cavalletti, piano spesso / sottile / con tovaglia, centrotavola nessuno / vasetto / frutta / candele. **Scrivania** *nuova* (Piano + Struttura): media 2x1 / grande 3x1, cassettiera nessuna / a sinistra / a destra, gambe / cavalletti / fianchi pieni, sopra niente / lampada / libri / piantina.
    - Contenitori — **Libreria** (Mobile + Interno, cioè fondo e ripiani): stretta 1x1 / larga 2x1, altezza bassa / media / alta, contenuto libri / oggetti / misto / vuota, ante in basso sì o no. **Armadio** *nuovo* (Frontali + Struttura): stretto 1x1 / medio 2x1 / largo 3x1, ante a battente / scorrevoli / con specchio, cassetti in basso sì o no, altezza media / alta.
    - Decorazioni — **Pianta** (Pianta + Vaso; nella fiorita il primo colore sono i fiori): tipo foglie larghe / cactus / fiorita, vaso tondo / cilindro / cesto / su gambe, altezza piccola / media / grande. **Lampada da terra** *nuova* (Paralume + Struttura): dritta / ad arco / treppiede, paralume cono / cilindro / globo, altezza media / alta.
  - **Stili** su tutte le basi: il classico aggiunge gambe tornite, cornici a gradino in cima ai mobili, piedini "a cipolla", pannelli in rilievo su ante e cassetti, pomelli al posto delle barrette, bordini sui paralumi, piede ai vasi. Il moderno tiene i mobili contenitore sollevati su gambe sottili.
  - **Codice**: un file per base in `src/furniture/bases/` (`semplici.ts` eliminato). Pezzi nuovi e riutilizzabili in `parts.ts`: sostegni dei piani (`tableSupport`, `pedestal`: usati da tavolo e scrivania), basamento e cappello dei contenitori (`cabinetBase`, `cabinetTop`), frontali e maniglie (`front`, `handle`: comodino, armadio, libreria, scrivania), paralume (`lampShade`); `leg` e `fourLegs` sanno fare gambe più grosse. Nuovo `decor.ts` con i piccoli oggetti che fanno parte di un mobile (libri, soprammobili, vasetto, frutta, candele, sveglia, lampada da tavolo). Nel kit un mattoncino nuovo, `tube` (asta tra due punti, per l'arco e il treppiede). Le schede stanno in `CATEGORIES` / `CATALOG_TABS` (`presets.ts`).
  - **Salvataggio, versione 3**: stessa forma della 2. Le stanze salvate prima (versione 1 e 2) si convertono al caricamento: tavolo, sedia, libreria e pianta ricevono le scelte che le fanno sembrare come prima e un colore di struttura adatto (pianta: vaso pesca; libreria: interno dello stesso colore del mobile). Provato con una stanza vecchia: si carica uguale.
  - **Ritocco al pannello**: ora è agganciato in alto a destra invece che centrato, così quando compare "Torna a ..." le opzioni non saltano sotto il mouse.
  - Fuori dalla fase, da tenere a mente: la lampada è solo un mobile (non fa luce: arriverà con giorno-notte); i soprammobili su comodino, tavolo e scrivania sono parte del mobile, non oggetti a sé (oggetti sopra oggetti = Fase 7).
- 2026-11-26 — **Fase 5d COMPLETATA.** Nuova interazione con i mobili (scelta F1 decisa): niente più clone in mano dopo la posa.
  - **Cursore libero** come stato normale: il mobile sotto il mouse si illumina appena.
  - **Clic su un mobile posato = selezionato**: si illumina di più, sotto si vedono le sue celle e sopra compare una piccola **barra di icone** che lo segue senza coprirlo (sotto il mobile se in alto non c'è spazio): **Ruota, Sposta, Duplica, Modifica, Riponi** e, un po' staccata, **Elimina**. Ogni icona ha un fumetto con nome e scorciatoia. Le icone compaiono solo selezionando un mobile posato. Clic sul pavimento vuoto, clic destro o Esc = deseleziona.
  - **Ruota** gira il mobile sul posto (intorno al suo centro) con una piccola animazione; se non c'è spazio fa "no" con la testa e resta com'è.
  - **Sposta** lo prende in mano; clic per riposarlo, Esc lo rimette dov'era. **Duplica** mette in mano una copia identica (stesse opzioni, stile, colori e rotazione). Dopo ogni posa si torna al cursore libero con il mobile appena posato selezionato.
  - **Posa dal catalogo**: dopo la posa il mobile resta selezionato con le sue icone. **Shift+clic** posa e tiene in mano un'altra copia (vale per catalogo e Duplica).
  - **Modifica** apre il pannello delle opzioni (stile, parti, 2 colori) fisso a destra, e ogni cambio si vede subito sul mobile dov'è. Le opzioni che lì non ci stanno (es. tavolo lungo contro un altro mobile) sono spente con il fumetto "Qui non c'è spazio: prima spostalo". "Come da catalogo" riporta il mobile alla sua voce di partenza. Il pannello resta aperto cliccando su un altro mobile (passa a quello); si chiude con la x, con E, deselezionando o facendo altro.
  - **Decisione: niente pannello col mobile in mano dal catalogo.** Si posa e poi si personalizza con Modifica (il mobile resta già selezionato, è un clic): così il pannello ha un solo significato ("sto modificando questo mobile nella stanza") e non copre la stanza mentre cerchi il posto. Con un mobile in mano, un clic su un colore della barra tinge il suo colore principale. Di conseguenza il catalogo non "ricorda" più l'ultima personalizzazione: ogni voce esce sempre com'è di partenza (per avere un altro mobile uguale c'è Duplica).
  - **Riponi** mette il mobile nel **Deposito**, l'ultima scheda del catalogo (tasto 6, con il numero dei mobili riposti; fa un saltello quando ne arriva uno). Il più recente sta per primo. Clic su una voce = lo riprendi in mano identico; esce dal Deposito solo quando lo posi (Esc lo lascia lì).
  - **Elimina** (o Canc) toglie definitivamente il mobile selezionato. **La gomma è stata tolta** (e con lei il tasto G): faceva la stessa cosa di Elimina, che ora è sempre a un clic.
  - **Tastiera**: R ruota (il mobile in mano o quello selezionato), M sposta, Ctrl/Cmd+D duplica, E apre/chiude Modifica, Canc elimina, Esc rimette giù / deseleziona, Ctrl/Cmd+Z annulla, con Shift ripete. 1-5 schede del catalogo, 6 Deposito, P pennello. Istruzioni a schermo aggiornate per ogni situazione (normale, mobile selezionato, mobile in mano, pennello).
  - **Annulla/ripeti** coprono tutto: rotazione sul posto, Sposta, Duplica, ogni modifica dal pannello, Riponi e ritiro dal Deposito. Dopo un annulla la selezione resta se il mobile è ancora lì.
  - **Salvataggio, versione 4**: in più c'è il Deposito (`storage`, solo le scelte dei mobili). Le stanze delle versioni 1-3 si convertono come prima e partono con il Deposito vuoto. "Nuova stanza" svuota anche il Deposito (si può annullare).
  - **Codice**: `placement.ts` riscritto (stati: cursore libero con selezione, mobile in mano, pennello; azioni sul selezionato; `selectionAnchor` dice dove sta il mobile sullo schermo). `ui.ts`: barra di icone (`createActionBar`, icone SVG disegnate da codice), scheda Deposito, pannello solo per Modifica; il "fotografo" delle icone ora ricorda le foto già fatte. `grid.ts`: Deposito (`store`, `takeStored`), `moveItem` (ruotare sul posto) e `canPlaceIgnoring`. `roomDoc.ts`: versione 4. `presets.ts`: `presetForBase`.
  - Verificato nel pannello browser (azioni simulate da codice, perché il pannello era nascosto): posa senza clone, selezione con icone, ogni icona, Shift+clic, Esc, opzioni spente se non c'è spazio, Deposito che sopravvive al ricaricamento, annulla/ripeti, console senza errori, `tsc` pulito.
- 2026-11-26 — **Fase 5e COMPLETATA.** Il gioco si usa bene col dito e su ogni schermo (scelta A4 decisa: **mobile-first**, regola fissa anche in CLAUDE.md). Il desktop funziona come prima.
  - **Telecamera adattiva**: con lo zoom a 1 la stanza entra sempre intera nello spazio libero dello schermo (tolte le barre), in qualsiasi forma di finestra: risolto il problema delle finestre strette annotato in Fase 1 e Fase 2. Quando sul telefono si apre il pannello Modifica, la stanza si rimpicciolisce piano e resta visibile sopra (o a sinistra, in orizzontale).
  - **Vista**: due dita = pizzico per lo zoom e trascinamento per spostare. Mouse: rotella (e pizzico del trackpad) = zoom intorno al puntatore; tasto centrale, spazio + trascina o trascinamento dal pavimento vuoto = sposta. Pulsante **Centra** (in alto a destra, sempre) che riporta la stanza intera con un'animazione; su schermo largo anche **+** e **-**. Limiti: da un filo più piccola della stanza intera fino a 4 volte; la stanza non può uscire dalla vista.
  - **Regola chiara per un dito**: con un mobile in mano un dito lavora sempre sul mobile (mai sulla vista). Senza niente in mano: il dito sul mobile selezionato lo trascina; da qualsiasi altro punto sposta la vista; un tocco veloce seleziona (o deseleziona sul vuoto). Due dita sono sempre la vista. Col mouse si può trascinare subito qualsiasi mobile.
  - **Mobile in mano col dito** (scelta della sotto-chat): l'anteprima compare subito in un posto libero vicino al centro (o vicino al mobile copiato). Due modi, insieme: **trascina e lascia** (l'anteprima sta 80 pixel sopra il dito, così si vede; alzando il dito si posa, se ci sta; se no resta in mano, rossa) e **tocca e conferma** per la precisione (un tocco veloce sposta l'anteprima in quel punto; un tocco sull'anteprima, o il pulsante Posa, la posa). Col mouse resta tutto come prima (segue il puntatore, clic = posa).
  - **Ogni azione ha un pulsante**: barra degli strumenti col mobile in mano (Ruota, Colore sul telefono, **Più copie** al posto di Shift+clic, **Posa**, Annulla/Rimetti al posto di Esc e clic destro) e col pennello (colore attuale, che riapre i colori, e Posa pennello). Annulla/Ripeti/Nuova stanza erano già pulsanti. Il passaggio del mouse resta solo come aiuto su desktop (evidenziazione e fumetti).
  - **Schermo stretto** (fino a 820 pixel di larghezza o 520 di altezza: telefono in verticale e in orizzontale, tablet in verticale): in fondo una barra con **Mobili, Deposito, Colori** che aprono un **cassetto** dal basso (si chiude da solo quando prendi qualcosa o tocchi la stanza); col mobile in mano o il pennello al suo posto c'è la barra degli strumenti. Il pannello **Modifica** è un cassetto dal basso (a destra in orizzontale) con dentro la tavolozza. Le istruzioni stanno dietro il pulsante **?** e col dito parlano di tocchi, non di tasti. La barra di icone del mobile ha il nome sotto ogni icona e non esce mai dallo schermo né finisce sotto le barre.
  - **Dito e schermi**: bersagli di almeno 44 pixel, zone sicure del telefono rispettate (notch, barra di sistema), il canvas blocca zoom e scorrimento del browser (`touch-action: none`) ma il resto della pagina no, i pulsanti non aspettano il doppio tocco. Su schermi touch niente effetti "appiccicosi" del passaggio del mouse.
  - **Prestazioni**: su telefoni e tablet ombre più leggere (mappa 1024 invece di 2048, meno campioni di sfumatura). Nitidezza dello schermo già limitata a 2. Non misurato su un telefono vero: il pannello browser era nascosto, quindi i fotogrammi al secondo non erano attendibili. Da provare sul telefono di Alessio.
  - **Codice**: nuovo `src/view.ts` (telecamera adattiva, zoom, spostamento, centratura, spazio libero animato). `placement.ts`: eventi unici per dito, mouse e due dita (`Gesture`), anteprima col dito (`holdOrigin`, `freeSpotNear`), azioni nuove `placeHeldNow`, `rotateHeld`, `toggleRepeat`, `cancel`; nello stato `touch`, `repeat`, `canPlace`. `ui.ts`: barra in fondo e cassetti, barra degli strumenti, aiuto ripiegabile, `insets()` (quanto spazio occupano le barre). `scene.ts`: `LIGHT_MODE` per le ombre leggere. `style.css`: sezione "Fase 5e". `index.html`: `viewport-fit=cover` per le zone sicure.
  - Verificato nel pannello browser a 375x812, 812x375 (telefono in orizzontale), 768x1024 (tablet) e desktop: gesti simulati da codice come tocchi veri (posa trascinando, tocca e conferma, Più copie, pizzico, spostamento con un dito, trascinamento del mobile selezionato, pennello, Modifica, Deposito, annulla/ripeti); col mouse vero posa, selezione, trascinamento, rotella, tasto centrale, spazio + trascina, Centra. Console senza errori, `tsc` pulito, `npm run build` ok.
  - Per il futuro (non fatto): **app installabile** (PWA) ed eventualmente gli store (scelta F5); disegnare solo quando qualcosa cambia, per consumare meno batteria sul telefono.
- 2026-11-27 — **Regia.** Il lavoro delle Fasi 5d e 5e, che era ancora da parte, è stato messo al sicuro in un commit unico (`1bd840d`). Le due fasi avevano riscritto gli stessi file (`placement.ts`, `ui.ts`, `style.css`), quindi non esisteva uno stato intermedio da cui ripartire: due commit separati avrebbero richiesto di indovinare come era il codice a fine 5d, e il primo dei due non avrebbe nemmeno compilato. Build e controllo dei tipi puliti.
- 2026-12-01 — **Fase 5f IN CORSO (prima tornata di fix fatta).** Alessio prova il gioco sul suo iPhone (Safari e "Aggiungi alla schermata Home"), con il server aperto alla rete di casa (`npm run telefono`, porta 5180). La chat della 5f resta aperta per i fix che emergono usando il gioco.
  - **Trascinamento col dito senza salto**: prima l'anteprima stava 80 pixel sopra il dito (per non coprirla) e appena muovevi il dito schizzava in alto. Ora il punto del mobile che tocchi resta sotto il dito per tutto il gesto, sia per un mobile posato sia per uno preso da catalogo o Deposito. Col mouse non cambia niente.
  - **Modifica più comoda**: aprendo Modifica la vista si avvicina al mobile, al massimo dello zoom (come col pizzico), mettendolo al centro dello spazio libero sopra il cassetto (a sinistra in orizzontale); i mobili grandi si fermano prima, così restano interi. Se cambi una scelta che cambia la forma, o passi a un altro mobile, la vista si riadatta; se giri il telefono o il cassetto cambia altezza, si ricalcola. Chiudendo il pannello la vista torna com'era. Con due dita si zooma comunque a mano. Vale anche su desktop (lì il pannello sta a destra).
  - **Niente barra di icone durante Modifica**: Ruota, Sposta, Duplica, Riponi, Elimina spariscono finché il pannello è aperto, così il mobile si vede meglio.
  - **Schermata Home a tutto schermo**: aggiunte in `index.html` le righe che dicono all'iPhone di aprire il gioco come un'app, senza barre di Safari, con il nome "Arredatore".
  - Lezione pratica: la prima prova del nuovo zoom sembrava "non funzionare" sul telefono. Il cassetto di Modifica finisce di crescere un attimo dopo l'apertura: lo zoom calcolato subito era sbagliato. Ora la vista si ricalcola quando cambia lo spazio libero. Per capire cosa succede sul telefono vero è servito chiedere ad Alessio un controllo visivo (la barra di icone sparisce? allora il codice nuovo è arrivato) e uno screenshot.
  - **Codice**: `placement.ts` (`startTouchDrag`, tolto `TOUCH_LIFT`; nuovo `selectionBox`), `view.ts` (`focus` / `unfocus`, `FOCUS_FILL`; il focus si ricalcola in `setInsets` e `resize`, si spegne con un gesto a mano o Centra), `main.ts` (`followEditing` nel ciclo di disegno), `ui.ts` (barra di icone nascosta con Modifica aperto), `index.html` (meta per la schermata Home), `package.json` (script `telefono`).
  - Verificato: sull'iPhone di Alessio trascinamento e Modifica; nel pannello browser telefono in verticale e in orizzontale (gesti simulati) e desktop col mouse vero; `tsc` e `npm run build` puliti.
  - Ancora da provare sul telefono: cassetti Mobili/Deposito/Colori, due dita, fluidità e calore, orizzontale e zone sicure, apertura dalla Home. In Safari (non dalla Home) la barra degli indirizzi in basso copre l'ultima riga del cassetto Modifica, che si raggiunge scorrendo: da rivedere se dà fastidio.
- **PROSSIMO PASSO (era): Fase 5f — Prova sul telefono vero.** Chat corta per chiudere il debito della Fase 5e, prima di aggiungere altro. La 5e è stata provata solo nel pannello browser con gesti simulati: i fotogrammi al secondo non erano attendibili e nessun dito vero ha mai toccato il gioco.
  - Cosa si fa: si avvia `npm run dev` aperto sulla rete locale (`npm run dev -- --host`), Alessio apre il gioco dal telefono, prova tutto col dito e dice cosa è scomodo; si sistema subito quello che si può.
  - Da guardare in particolare: la fluidità (ombre più leggere: bastano?), i cassetti dal basso, "trascina e lascia" contro "tocca e conferma" (quale usa di istinto?), il pizzico per lo zoom, la barra di icone del mobile selezionato con le dita grosse, le zone sicure (notch e barra di sistema), il consumo di batteria.
  - Da tenere a mente come possibile correzione: disegnare solo quando qualcosa cambia (ora il gioco ridisegna sempre, e sul telefono questo consuma batteria senza motivo).
  - Dopo la 5f si torna sulla roadmap: Fase 6 (rifinitura: suoni, animazioni, menu, schermata iniziale, dove si decide E3 audio), poi Fase 7. Ogni fase nuova rispetta la regola mobile-first (A4).
- 2026-12-01 — **Regia: gioco online.** Repo `projectevoluzione/gamelove-01` reso pubblico (scelta di Alessio, consapevole che codice, note e email dei commit sono visibili) e pubblicato su GitHub Pages: https://projectevoluzione.github.io/gamelove-01/ (scelta F4 decisa). `vite.config.ts` con percorsi relativi, workflow `.github/workflows/pages.yml`: ogni push su `main` ripubblica in 1-2 minuti. Le stanze salvate restano legate all'indirizzo (locale e online hanno salvataggi separati).
- 2026-12-01 — **Regia: filone Costruttore.** Prima della rifinitura (Fase 6) si continua ad arricchire il costruttore, in tre fasi: **5g Pareti** (porte e finestre), **5h Strati** (tappeti, oggetti sopra i mobili), **5i Catalogo più ricco**. La 5f resta aperta in parallelo per i fix che emergono dal telefono.
- 2026-12-01 — **Fase 5g COMPLETATA — Pareti: porte e finestre.** Nuova scheda del catalogo "Struttura" (tasto 6; il Deposito passa al tasto 7) con due basi del costruttore, come i mobili: stili moderno e classico, due colori.
  - **Porta**: larghezza (singola o doppia), anta (liscia, a pannelli, con vetro), maniglia (a leva, pomello, maniglione), apertura (chiusa o aperta). Colori: anta e cornice. Aperta, le ante girano verso la stanza e nel muro si vede "la stanza accanto" in penombra: sembra davvero un buco nella parete. Tiene libere le celle del pavimento davanti: lì non si posano mobili.
  - **Finestra**: larghezza (1, 2 o 3 celle), ante (una, due; tre solo se è larga 3), davanzale (sì o no), tende (nessuna, ai lati, a pacchetto). Colori: telaio e dettagli (tende e davanzale). Nel classico vetri a riquadri, cornice col capitello, tende raccolte da una fascia. Sta a mezza altezza (davanzale a 0,95) e non occupa il pavimento: sotto ci può stare un mobile basso.
  - **Luce dalla finestra**: una chiazza chiara e sfumata sul pavimento davanti, più un filo di luce propria nei vetri. È un solo rettangolo trasparente per finestra, niente luci vere: non pesa sul telefono.
  - **Come si posano**: solo lungo le due pareti visibili, agganciate al muro. Col mouse o col dito scorrono lungo la parete più vicina e saltano sull'altra parete se ci passi sopra; rosse se lì c'è già qualcosa. L'orientamento lo decide la parete. Il pulsante "Ruota" su porte e finestre si chiama "Parete": le passa sull'altra parete (nel punto libero più vicino).
  - Funzionano tutte le azioni di sempre: selezione, barra di icone, Modifica (le opzioni che non ci stanno sono spente), Sposta, Duplica, Riponi/Deposito, Elimina, pennello, annulla/ripeti, salvataggio. **Il formato del documento stanza non cambia** (resta versione 4: porte e finestre sono mobili come gli altri, con posizione e rotazione), quindi le stanze salvate di Alessio si aprono come prima.
  - **Codice**: nuovo `src/walls.ts` (tutte le regole delle pareti in un posto: parete e rotazione, celle di muro, posti liberi, quale parete indica il dito). `furniture/bases/porta.ts` e `finestra.ts`; in `parts.ts` i pezzi a parete (`casing`, `doorLeaf`, `doorHandle`, `windowSash`, `curtain`); in `kit.ts` `glass`, `pivot` (ante girate sul cardine) e `lightPatch`; `types.ts`: `BaseDef.wall`. `grid.ts`: le celle possono essere "di muro" (`Cell.wall`), così due elementi sullo stesso pezzo di parete non si sovrappongono. `builder.ts`: niente velo d'ombra per gli elementi a parete, `furnitureBounds` (misura senza la luce sul pavimento). `placement.ts`: `aimHeldAt` / `grabOffset` (un solo modo di puntare il mobile in mano, con le regole delle pareti), `freeSpotNear` che cerca anche sulle pareti, Ruota = cambia parete. `ui.ts`: etichetta "Parete" e aiuto da tastiera.
  - Verificato nel pannello browser a 375x812 (con tocchi simulati: comparsa in un posto libero, trascinamento lungo il muro e sull'altra parete, posa alzando il dito), 812x375, 768x1024 e desktop col mouse vero (posa, Modifica, cambio parete, Riponi e ripresa dal Deposito, annulla). Console senza errori, `npm run build` pulito.
  - Cosa resta: un mobile alto (armadio, libreria alta) sotto una finestra la attraversa: per ora nessuna regola lo impedisce (si potrebbe dare un'altezza a ogni base). Le icone del catalogo scrivono "2x1" anche per porte e finestre. Sul telefono la fila delle schede scorre di lato (ora sono 7): già prima Decorazioni restava fuori. Da provare sull'iPhone di Alessio.
- 2026-12-01 — **Regia: prima le Decorazioni.** Alessio sceglie di arricchire le categorie prima degli Strati. Nuova Fase **5h Decorazioni**; gli Strati diventano 5i (solo oggetti sopra i mobili) e il catalogo più ricco 5j. Il tappeto entra già nella 5h con uno strato "pavimento" minimo: sta sotto e i mobili ci si posano sopra.
- 2026-12-01 — **Fase 5h COMPLETATA — Decorazioni.** Alessio ha confermato all'inizio tutti e sei gli oggetti proposti. La scheda Decorazioni passa da 2 a 8 voci; ognuna è una base del costruttore con stili moderno e classico e due colori.
  - **Tappeto** (Fondo + Motivo): misura 1x2, 2x2, 2x3, 3x3; rettangolare o tondo (ovale se non è quadrato); tinta unita, bordo o righe (sul tondo diventano cerchi); frange sì/no (solo sul rettangolare). Nel classico bordo doppio con un rombo al centro e righe fitte.
  - **Quadro** (Dipinto + Cornice): piccolo, verticale o grande (2 celle di muro); cornice sottile, larga o solo tela; soggetto paesaggio, astratto o geometrico, disegnati a strati con le tinte del colore scelto.
  - **Specchio** (Cornice + Riflesso): piccolo, grande o **da terra** (alto fino al pavimento, appoggiato al muro, tiene libera la cella davanti come la porta); rettangolare, tondo o ad arco; cornice sottile, larga o nessuna. Il vetro brilla un poco, con due riflessi.
  - **Applique** (Paralume + Struttura): paralume cono, cilindro o globo; braccio senza, dritto o a collo di cigno; una o due luci. I paralumi sono "accesi" e sul muro c'è un alone di luce (un cerchio sfumato, niente luci vere: non pesa sul telefono).
  - **Orologio** (Cassa + Quadrante): tondo, quadrato o a raggiera; tacche, punti o niente; piccolo o grande; pendolo sì/no. Segna le dieci e dieci.
  - **Mensola** (Ripiano + Oggetti): corta o lunga; uno o due ripiani; sostegni a vista (squadrette nel moderno, mensoline sagomate nel classico) o nascosti; sopra un po' di tutto, libri, piantine (una ricade dal bordo), vasetti o niente.
  - **A parete**: quadro, specchio, applique, orologio e mensola usano le regole della 5g (si agganciano a una delle due pareti, scorrono lungo il muro, "Parete" li passa sull'altra). Non bucano il muro, stanno ad altezza da oggetto appeso e non occupano il pavimento (sotto ci sta un mobile). Due oggetti sullo stesso pezzo di muro non si sovrappongono, porte e finestre comprese, a qualsiasi altezza.
  - **Il tappeto sta sotto i mobili**: ha uno strato suo. I mobili si posano sopra di lui e lui si posa sotto mobili già posati; due tappeti non si sovrappongono (rosso). Toccando un mobile sopra un tappeto si prende il mobile; il tappeto si prende toccando una sua parte libera, oppure **toccando di nuovo il mobile già selezionato** (col mouse: un secondo clic senza trascinare). Vale in generale per cose una sopra l'altra, quindi servirà anche nella 5i.
  - Funzionano tutte le azioni: selezione, barra di icone, Modifica (le frange si spengono sul tappeto tondo), Sposta, Duplica, Riponi/Deposito, Elimina, pennello, annulla/ripeti, salvataggio. **Il formato del documento stanza non cambia** (resta versione 4: le decorazioni sono mobili come gli altri, con posizione e rotazione; lo strato si ricava dalla base), quindi le stanze salvate si aprono come prima.
  - Sistemate le due note della 5g: le icone del catalogo scrivono "a muro" invece della misura per gli oggetti a parete; sul telefono le schede vanno a capo su due righe invece di scorrere di lato (si vedono tutte).
  - **Codice**: nuovo `src/layers.ts` (le regole degli strati: `Layer`, `layerCells`, `nextPick` per il tocco ripetuto); `grid.ts`: `Cell.layer` (celle dello strato "sotto" che non si scontrano coi mobili); `constants.ts`: `UNDER_TOP` (spessore del tappeto: veli d'ombra, luce della finestra e celle illuminate stanno sopra); `types.ts`: `BaseDef.layer`, e `wall.blocksFloor` può essere una regola sulle scelte (lo specchio da terra); `walls.ts` aggiornato di conseguenza. Sei basi nuove in `furniture/bases/` (`tappeto`, `quadro`, `specchio`, `applique`, `orologio`, `mensola`); in `parts.ts` `wallFrame` e `shelfBracket`; in `kit.ts` `halfDisc`, `lit` (pezzi che brillano di luce propria), `wallGlow`, e `roll` con più lati per i dischi. `builder.ts`: niente velo d'ombra sotto il tappeto. `placement.ts`: `itemsUnderPointer` e il secondo tocco/clic. `ui.ts` e `style.css`: "a muro", schede a capo, una riga di aiuto. `presets.ts`: le sei voci nuove.
  - Verificato nel pannello browser: desktop col mouse (stanza di prova con tutti gli oggetti e le varianti, secondo clic sul divano = tappeto, Ruota e Sposta del tappeto, tappeto posato sotto un divano, tappeto rosso sopra un altro tappeto, Modifica del tappeto, quadro e applique a parete, Duplica, Riponi e Deposito), 375x812 con tocchi simulati (quadro dal catalogo, tocco per spostarlo, Posa, doppio tocco sul divano = tappeto), 812x375 e 768x1024. Salvataggio e ricarica ok, console senza errori, `npm run build` pulito.
  - Cosa resta: un oggetto a parete in mano sopra un posto già occupato diventa rosso ma resta nascosto dietro l'oggetto che c'è già (si capisce dal pulsante Posa spento); i mobili alti possono ancora coprire quadri e finestre (nessuna regola di altezza); le icone di applique e mensola nel catalogo sono piccole. Da provare sull'iPhone di Alessio.
- 2026-12-01 — **Regia: Tecnologia prima degli Strati.** Alessio chiede TV, radio, domotica, smartphone/tablet, casse. Nuova Fase **5i Tecnologia**; Strati diventano 5j e il catalogo più ricco 5k. Gli oggetti piccoli da appoggiare (smartphone, tablet, altoparlante smart) aspettano la 5j, perché senza strati non avrebbero un posto: in 5i entrano solo come decoro fisso dentro un mobile, se serve.
- 2026-12-01 — **Fase 5i COMPLETATA — Tecnologia.** Alessio ha confermato all'inizio tutta la proposta. Nuova scheda **Tecnologia** (tasto 6; Struttura passa al 7, Deposito all'8) con sei voci, ognuna una base del costruttore con stili moderno e classico e due colori:
  - **TV** (a parete, 1-3 celle di muro): misura, cornice sottile o spessa (nel classico in legno, con la fascia dell'altoparlante), schermo spento (nero col riflesso) o acceso (paesaggio o "musica" a barre, che brillano), sotto niente o soundbar. Accesa lascia un alone colorato sul muro e un riflesso leggero sul pavimento.
  - **Mobile TV** (2 o 3 celle, basso, contro il muro): frontale ante, cassetti o a giorno (con dischi e libri), su gambe o zoccolo; sopra niente, TV, TV e soundbar, TV e console. La TV su piedino nasce qui: nel classico è la TV "a tubo" in legno con manopole e antenne.
  - **Casse**: a colonna o su piedistallo, con tela o coni a vista, una o una coppia (2 celle).
  - **Radio e giradischi**: mobiletto con sopra radio (moderna con antenna, o classica "a cappella") o giradischi (nel classico in legno col coperchio aperto); dischi in fila, in pila o anta chiusa.
  - **Robot aspirapolvere** (1 cella): tondo o a forma di D, liscio o con torretta, con o senza basetta di ricarica; spie che brillano. **Scelta**: è un mobile normale, non sta nello strato "sotto": si posa sopra un tappeto ma non sotto un divano (sotto i mobili non si vedrebbe e non si potrebbe toccare).
  - **Domotica** (a parete, 1 cella di muro): termostato tondo, pannello touch o interruttore smart; bordo sottile o spesso; luce accesa (brilla, piccolo alone) o spenta.
  - **Tablet e altoparlante smart** solo come decoro fisso: nuova scelta "Tablet" nel "Sopra" della scrivania, "Altoparlante smart" in quello del comodino. Da soli arrivano con gli Strati (5j).
  - **Sistemati dalle note della 5h**: un oggetto a parete in mano sopra un posto occupato ora si vede (rosso, disegnato davanti a quello che c'è già). Le icone di applique e mensola: provato a inquadrarle in altro modo, ma sono già larghe quanto la casella (sembrano piccole perché gli oggetti sono sottili): lasciate così.
  - **Più comodo col dito**: toccare la cella di un mobile lo prende anche se si manca il disegno (il robot era quasi impossibile da centrare); viene prima di un tappeto che sta sotto.
  - **Schede sul telefono**: con 7 schede + Deposito andavano su tre righe; ora un po' più strette, stanno in due righe su 375px.
  - **Codice**: nuovo `furniture/tech.ts` (pezzi della tecnologia: `screen`, `standTv`, `soundbar`, `gameConsole`, `speaker`, `radio`, `turntable`, `records`, `tablet`, `smartSpeaker`); sei basi nuove in `furniture/bases/` (`tv`, `mobiletv`, `casse`, `radio`, `robot`, `domotica`); `kit.ts`: `wallGlow` e `lightPatch` accettano colore e intensità; `presets.ts`: scheda Tecnologia e sei voci; `comodino.ts` e `scrivania.ts`: le scelte nuove; `placement.ts`: fantasma a parete davanti quando è rosso, tocco sulla cella; `style.css`: schede più strette sul telefono. Il documento stanza non cambia (resta versione 4).
  - Verificato nel pannello browser: stanza di prova con tutti gli oggetti e le varianti (desktop), TV in mano sopra un posto occupato, robot preso col clic sulla cella, Modifica (stile, forma, sopra), annulla; 375x812 con tocchi (scheda Tecnologia, casse posate col tocco, robot preso col dito, Modifica), 812x375, 768x1024. Salvataggio e ricarica ok, console senza errori, `npm run build` pulito.
  - Cosa resta: i mobili alti possono ancora coprire TV e domotica a parete (nessuna regola di altezza); una TV e un quadro non possono stare sullo stesso pezzo di muro anche se ad altezze diverse; da provare sull'iPhone di Alessio.
- **PROSSIMO PASSO: decide la regia** (5j Strati: oggetti sopra i mobili, compresi smartphone, tablet e altoparlante smart). La 5f resta aperta per i fix dal telefono.
