# gamelove-01 — Arredatore di stanze

**Prima di tutto leggi `REGIA.md`**: scelte decise, roadmap a fasi e stato attuale.
Regola: una fase per chat; a fine chat aggiorna la sezione "Stato" di REGIA.md.

## Stack
- Vite + TypeScript (strict) + Three.js
- Camera ortografica in vista isometrica, stile low-poly pastello
- Node 22 tramite fnm (se `npm` non si trova: `eval "$(fnm env)"`)

## Comandi
- `npm run dev` — dev server su http://localhost:5173 (nel pannello browser: config `gamelove-dev`)
- `npm run build` — controllo tipi + controllo dei budget di leggerezza + build in `dist/` (si ferma se un mobile o la stanza di prova supera il budget)
- `npm run budget` — solo il controllo dei budget, con la tabella dei mobili più pesanti
- **Gioco online**: https://evoluzionecommerce.github.io/gamelove-01/ (repo pubblico `evoluzionecommerce/gamelove-01`). Ogni push su `main` lo ripubblica da solo in 1-2 minuti (`.github/workflows/pages.yml`). Quindi: push solo di versioni che funzionano.
- `npm run telefono` — dev server aperto alla rete Wi-Fi di casa sulla porta 5180, per provare dall'iPhone di Alessio: aprire sul telefono l'indirizzo "Network" che stampa (es. `http://192.168.1.50:5180`)

## Struttura
- `src/main.ts` — avvio: collega stanza, interazione, interfaccia, salvataggio; ciclo di disegno
- `src/constants.ts` — griglia fine (1 cella = 10 cm, 1 modulo = 1 unità = 80 cm: scelta C6), misure, colori "tecnici" (sfondo, luci, evidenziazioni), `cellToWorld` / `worldToCell`; le misure della stanza (larghezza `roomW()` lungo x, profondità `roomD()` lungo z, in celle, da 200 a 1000 cm; centro della stanza nell'origine) si cambiano con `setRoomCells` e chi disegna ascolta `onRoomSize`
- `src/palette.ts` — tavolozza unica: 7 tinte semplici (rosso, arancione, giallo, verde, blu, viola, neutro dal bianco al nero), ognuna in 7 toni calcolati in OKLCH (`PaletteId` = "verde" per la tinta piena, "verde~5" per gli altri toni; `shadeOf`); i nomi della tavolozza pastello di prima si leggono con `toPaletteId`; tonalità derivate (`tonesOf`) e neutri fissi (`NEUTRALS`)
- `src/scene.ts` — renderer, camera isometrica, luci (niente ombre: quelle proiettate sono tolte, i veli sotto i mobili spenti con `CONTACT_SHADOWS` in `kit.ts`)
- `src/redraw.ts` — disegnare solo quando serve: confronta la scena con il fotogramma prima e ridisegna (e ricalcola l'ombra) solo se è cambiato qualcosa; nessuno deve chiedere il ridisegno
- `src/perf.ts` — contatore nascosto delle prestazioni, si accende con `?prova` nel link
- `src/budget.ts` — tutti i limiti di leggerezza (fps, nitidezza, pezzi e triangoli per mobile, stanza di prova); `src/quality.ts` — tetto di fps e nitidezza che si adatta
- `scripts/budget-check.ts` — il controllo dei budget (`npm run budget`, gira anche dentro `npm run build`)
- `src/view.ts` — la vista: la stanza entra sempre intera nello spazio libero (`setInsets`), zoom, spostamento, centratura, `turn` (gira la telecamera di 90° intorno alla stanza, con le luci)
- `src/orbit.ts` — da che lato si guarda (quarto 0-3, ricordato nel browser): quali due muri stanno in fondo (`backWalls`), frecce dello schermo che diventano direzioni nella stanza (`screenToRoom`)
- `src/room.ts` — pavimento, griglia, quattro muri con battiscopa e bordo superiore; i due davanti alla vista sono muretti bassi, con un varco dove c'è una porta (`setCutaway`)
- `src/furniture/` — costruttore modulare dei mobili:
  - `types.ts` (base, slot, opzione, `FurnitureSpec` = base + scelte + stile + 2 colori)
  - `kit.ts` (mattoncini geometrici, vetro, perno per le ante, `gather` per girare o inclinare un gruppo di pezzi già disegnati, pezzi che brillano (`lit`), velo d'ombra, luce della finestra, alone dell'applique), `styles.ts` (regole moderno/classico, solo dati)
  - `parts.ts` (pezzi riutilizzabili che si disegnano secondo lo stile: gambe, imbottiture, braccioli, sostegni dei piani, basamenti, frontali, maniglie, paralumi, pezzi a parete, cornici appese, sostegni delle mensole)
  - `decor.ts` (piccoli oggetti che fanno parte di un mobile: libri, vasetti, frutta, candele, sveglia, lampada da tavolo, giacche e cappelli appesi)
  - `tech.ts` (pezzi della tecnologia riutilizzabili: schermo spento o acceso, TV su piedino o a tubo, soundbar, console, casse, radio, giradischi, dischi, tablet, altoparlante smart, monitor, tastiera e mouse, computer fisso, portatile)
  - `bases/` (un file per base: slot, opzioni, `onlyIf`, impronta, assemblaggio; elenco in `bases/index.ts`). Basi: letto, comodino, divano, poltrona, sedia, panca, pouf, tavolo, tavolino, scrivania, postazione PC (`pc`), poltrona gaming (`gaming`), libreria, armadio, cassettiera, appendiabiti (a stelo), pianta, lampada, strumenti musicali (`strumento`: pianoforte, chitarra, batteria, leggio), mobile TV, casse, radio, robot; nello strato "sotto" (`BaseDef.layer`): tappeto; a parete (`BaseDef.wall`, con le fasce di altezza in `bands`): porta, finestra, quadro, specchio, applique, orologio, mensola, TV, domotica, attaccapanni, split (`split`, fascia alta), termosifone (fascia bassa). Un'opzione con `hideWhenOff` sparisce dal pannello quando la sua regola `onlyIf` non vale
  - `spec.ts` (correzione delle scelte, compatibilità, impronta ruotata), `builder.ts` (da descrizione a gruppo 3D; alla fine unisce i pezzi normali dello stesso colore in un pezzo solo: `mergeParts`)
  - `presets.ts` (le voci del catalogo: una per base; combinazioni con nome tenute da parte in `IDEAS`)
  - `catalog.ts` (il catalogo per tipo di prodotto, scelta D8: le categorie Sedute, Letti, Tavoli e scrivanie, Contenitori, Illuminazione, Decorazioni, TV e musica, Casa e impianti, e dentro i gruppi col titoletto; solo riferimenti alle voci di `presets.ts`, ogni mobile in una sola categoria; `feed` = le categorie Google Shopping che ogni categoria accoglie, `categoryForFeed` sceglie quella di un prodotto importato)
- `src/walls.ts` — le regole delle pareti, tutte qui: quattro muri (`left`, `right` in fondo nella vista di partenza, `frontLeft`, `frontRight` davanti); porte, finestre e decorazioni appese si agganciano ai due muri in fondo alla vista di adesso (il muro decide la rotazione: 0, 2, 4, 6); quelle sui muri davanti si nascondono, occupano "celle di muro" in una o più fasce di altezza (bassa, media, alta: due oggetti sullo stesso pezzo di muro si scontrano solo se hanno una fascia in comune; e la porta e lo specchio da terra anche il pavimento davanti), scorrono lungo la parete più vicina al dito
- `src/layers.ts` — gli strati: il tappeto sta nello strato "sotto" (i mobili ci si posano sopra, lui sotto di loro); `nextPick` = toccando di nuovo il mobile selezionato si prende quello sotto
- `src/grid.ts` — stato della griglia (solo dati): mobili posati (descrizione, posizione, rotazione a scatti di 45°, celle anche a L o di muro), colori di pavimento e pareti, Deposito (mobili riposti); `resizeDoc` = la stessa stanza con altre misure (le cose sui muri davanti seguono il muro, chi non entra viene spinto dentro o va nel Deposito)
- `src/placement.ts` — dito, mouse e tastiera (gesti in `Gesture`: tocco, trascinamento, due dita; rotella e tasto centrale per la vista): cursore libero con selezione (ruota, sposta, duplica, modifica, riponi, elimina), mobile in mano (catalogo, Deposito, spostato, copia), pennello, animazioni; `selectionAnchor` per la barra di icone; toccare la cella di un mobile lo prende anche se si manca il disegno (oggetti piccoli come il robot)
- `src/ui.ts` — barra del catalogo a due livelli: le categorie (tasti 1-8, con l'icona; il Deposito è il tasto 9) e dentro i gruppi col titoletto (di lato su desktop, in giù nel cassetto del telefono); ricorda l'ultima categoria aperta. Poi i colori, barra di icone del mobile selezionato, barra degli strumenti (mobile in mano, pennello), pannello "Modifica", pannello "Misure della stanza" (− e + a passi di 10 cm, numero da scrivere, misure pronte; sul telefono si apre dal pulsante "Stanza" nella barra in fondo e contiene anche "Nuova stanza": la barra in alto deve restare corta per non coprire il "?"), istruzioni, barra della memoria (con Centra e zoom), finestrella di conferma. Su schermo stretto (`COMPACT_MEDIA`, stessa regola del CSS) barra in fondo con cassetti dal basso; `insets()` dice alla vista quanto spazio occupano le barre
- `src/scenarios/` — la modalità Scenari (accanto alla Modalità libera): `scenarios.ts` (i clienti: misure, budget, porta e finestra, richieste `needs` e due `bonus`; stanza di partenza; stelle ricordate), `evaluate.ts` (controllo delle richieste sul documento stanza: mobili, budget, "dalla porta si arriva a ogni mobile" con una persona di 50 cm; gira solo quando la stanza cambia), `prices.ts` (prezzi dei mobili), `scenarioUI.ts` (schermata di scelta, pannello "Incarico", consegna con le stelle). Il cambio di modalità è in `main.ts`; ogni modalità ha la sua stanza salvata (`storage.ts`)
- `src/roomDoc.ts` — il "documento stanza" salvato (versione 7: misure della stanza `width` x `depth`, scelte dei mobili posati e Deposito, posizioni in celle da 10 cm, rotazione in ottavi di giro), il suo controllo e la conversione dalle versioni 1-6
- `src/storage.ts` — lettura e scrittura nel browser
- `src/history.ts` — annulla/ripeti (`amend`: una serie di + e − delle misure è un passo solo)

## Regola fissa: mobile-first (scelta A4 in REGIA.md)
- Ogni funzione deve funzionare anche con il dito e su uno schermo stretto (telefono in verticale e in orizzontale, tablet).
- Tastiera, passaggio del mouse e clic destro sono solo comodità da desktop: ogni azione ha anche un pulsante o un tocco.
- Bersagli toccabili di almeno 44px, zone sicure del telefono rispettate, niente che esca dallo schermo.
- Safari su iPhone (lezioni della Fase 5f):
  - Il dito deve restare sul punto che ha toccato: niente anteprime spostate rispetto al dito (danno un salto fastidioso).
  - I cassetti e i pannelli cambiano misura un attimo dopo l'apertura: tutto quello che dipende dallo spazio libero (zoom, posizioni) va ricalcolato quando cambia (`setInsets`, `resize`), non solo all'apertura.
  - Sul telefono la ricarica non sempre prende il codice nuovo (soprattutto dall'icona della Home, che non ha il pulsante): per capire se è arrivato, chiedere di guardare un cambiamento visibile; i numeri si leggono con uno screenshot di Alessio.
  - Le meta `apple-mobile-web-app-*` in `index.html` fanno aprire il gioco a tutto schermo dalla schermata Home.
- Prima di chiudere una fase: prova nel pannello browser con `resize_window` (mobile 375x812, telefono in orizzontale, tablet, desktop).

## Regola fissa: leggerezza (il DNA del gioco)
Il gioco deve restare leggero e fluido su un iPhone. I numeri stanno tutti in `src/budget.ts`.
- **Da fermo non si disegna.** Il ciclo ridisegna solo se la scena cambia (`redraw.ts`), al massimo 60 volte al secondo (`quality.ts`). Niente animazioni che girano da sole quando nessuno tocca: se un giorno servono (es. giorno-notte), devono fermarsi da sole.
- **Ogni mobile ha un budget**: al massimo 30 pezzi (dopo l'unione per colore) e 20.000 triangoli nella sua variante più pesante. La stanza di prova (40 mobili) sta sotto i 1.000 comandi di disegno e i 300.000 triangoli. `npm run build` si ferma se un mobile nuovo li supera: si alleggerisce il mobile, non si alza il budget senza l'ok di Alessio.
- **Pezzi**: un colore = un materiale condiviso nel mobile (`Kit.material`), così `mergeParts` li unisce. Un materiale tutto suo (vetri, pezzi che brillano) solo se serve davvero. Per i dettagli piccoli bastano pochi lati (cilindri da 6-10, sfere da 6-8).
- **Niente luci vere in più** oltre a quelle di `scene.ts`: la luce delle lampade e delle finestre è finta (pezzi che brillano, chiazze trasparenti). Niente ombre proiettate; per ora anche i veli d'ombra sotto i mobili sono spenti (`CONTACT_SHADOWS` in `kit.ts`): alle ombre si dedicherà un capitolo a parte.
- **Immagini** (es. foto dei prodotti dai feed): al massimo 512 pixel per lato, e la stessa immagine si carica una volta sola.
- **Nitidezza**: al massimo 2x; se i disegni scendono sotto 45 fps cala da sola (`quality.ts`).
- **Prima di chiudere una fase**: `npm run budget`, poi una prova con `?prova` nel link (fps mentre si trascina un mobile in una stanza ben arredata, comandi, pezzi). Sull'iPhone di Alessio si legge dallo screenshot.

## Come lavorare con Alessio
- Spiegazioni in italiano semplice, niente gergo non spiegato, niente emoji nelle tabelle.
- Commit e pubblicazione su `main` senza chiedere, quando `npm run build` passa e le prove vanno (indicazione di Alessio, 2026-12-08).
