# gamelove-01 — Arredatore di stanze

**Prima di tutto leggi `REGIA.md`**: scelte decise, roadmap a fasi e stato attuale.
Regola: una fase per chat; a fine chat aggiorna la sezione "Stato" di REGIA.md.

## Stack
- Vite + TypeScript (strict) + Three.js
- Camera ortografica in vista isometrica, stile low-poly pastello
- Node 22 tramite fnm (se `npm` non si trova: `eval "$(fnm env)"`)

## Comandi
- `npm run dev` — dev server su http://localhost:5173 (nel pannello browser: config `gamelove-dev`)
- `npm run build` — controllo tipi + build in `dist/`
- **Gioco online**: https://projectevoluzione.github.io/gamelove-01/ (repo pubblico `projectevoluzione/gamelove-01`). Ogni push su `main` lo ripubblica da solo in 1-2 minuti (`.github/workflows/pages.yml`). Quindi: push solo di versioni che funzionano.
- `npm run telefono` — dev server aperto alla rete Wi-Fi di casa sulla porta 5180, per provare dall'iPhone di Alessio: aprire sul telefono l'indirizzo "Network" che stampa (es. `http://192.168.1.50:5180`)

## Struttura
- `src/main.ts` — avvio: collega stanza, interazione, interfaccia, salvataggio; ciclo di disegno
- `src/constants.ts` — griglia fine (1 cella = 10 cm, 1 modulo = 1 unità = 80 cm: scelta C6), misure, colori "tecnici" (sfondo, luci, evidenziazioni), `cellToWorld` / `worldToCell`
- `src/palette.ts` — tavolozza unica dei 12 colori; tonalità derivate (`tonesOf`) e neutri fissi (`NEUTRALS`)
- `src/scene.ts` — renderer, camera isometrica, luci e ombre (più leggere su telefoni e tablet: `LIGHT_MODE`)
- `src/redraw.ts` — disegnare solo quando serve: confronta la scena con il fotogramma prima e ridisegna (e ricalcola l'ombra) solo se è cambiato qualcosa; nessuno deve chiedere il ridisegno
- `src/perf.ts` — contatore nascosto delle prestazioni, si accende con `?prova` nel link
- `src/view.ts` — la vista: la stanza entra sempre intera nello spazio libero (`setInsets`), zoom, spostamento, centratura
- `src/room.ts` — pavimento, griglia, pareti, battiscopa e bordo superiore
- `src/furniture/` — costruttore modulare dei mobili:
  - `types.ts` (base, slot, opzione, `FurnitureSpec` = base + scelte + stile + 2 colori)
  - `kit.ts` (mattoncini geometrici, vetro, perno per le ante, `gather` per girare o inclinare un gruppo di pezzi già disegnati, pezzi che brillano (`lit`), velo d'ombra, luce della finestra, alone dell'applique), `styles.ts` (regole moderno/classico, solo dati)
  - `parts.ts` (pezzi riutilizzabili che si disegnano secondo lo stile: gambe, imbottiture, braccioli, sostegni dei piani, basamenti, frontali, maniglie, paralumi, pezzi a parete, cornici appese, sostegni delle mensole)
  - `decor.ts` (piccoli oggetti che fanno parte di un mobile: libri, vasetti, frutta, candele, sveglia, lampada da tavolo, giacche e cappelli appesi)
  - `tech.ts` (pezzi della tecnologia riutilizzabili: schermo spento o acceso, TV su piedino o a tubo, soundbar, console, casse, radio, giradischi, dischi, tablet, altoparlante smart, monitor, tastiera e mouse, computer fisso, portatile)
  - `bases/` (un file per base: slot, opzioni, `onlyIf`, impronta, assemblaggio; elenco in `bases/index.ts`). Basi: letto, comodino, divano, poltrona, sedia, panca, pouf, tavolo, tavolino, scrivania, postazione PC (`pc`), poltrona gaming (`gaming`), libreria, armadio, cassettiera, appendiabiti (a stelo), pianta, lampada, strumenti musicali (`strumento`: pianoforte, chitarra, batteria, leggio), mobile TV, casse, radio, robot; nello strato "sotto" (`BaseDef.layer`): tappeto; a parete (`BaseDef.wall`, con le fasce di altezza in `bands`): porta, finestra, quadro, specchio, applique, orologio, mensola, TV, domotica, attaccapanni, split (`split`, fascia alta), termosifone (fascia bassa). Un'opzione con `hideWhenOff` sparisce dal pannello quando la sua regola `onlyIf` non vale
  - `spec.ts` (correzione delle scelte, compatibilità, impronta ruotata), `builder.ts` (da descrizione a gruppo 3D)
  - `presets.ts` (le voci del catalogo: una per base; combinazioni con nome tenute da parte in `IDEAS`)
  - `catalog.ts` (il catalogo per stanze, scelta D8: le stanze Soggiorno, Camera, Cucina, Bagno, Studio e svago, Decorazioni, Casa, e dentro i gruppi per tipo; solo riferimenti alle voci di `presets.ts`, un mobile può stare in più stanze; `comingSoon` = riga "in arrivo")
- `src/walls.ts` — le regole delle pareti, tutte qui: porte, finestre e decorazioni appese si agganciano alla parete sinistra o destra (la parete decide la rotazione), occupano "celle di muro" in una o più fasce di altezza (bassa, media, alta: due oggetti sullo stesso pezzo di muro si scontrano solo se hanno una fascia in comune; e la porta e lo specchio da terra anche il pavimento davanti), scorrono lungo la parete più vicina al dito
- `src/layers.ts` — gli strati: il tappeto sta nello strato "sotto" (i mobili ci si posano sopra, lui sotto di loro); `nextPick` = toccando di nuovo il mobile selezionato si prende quello sotto
- `src/grid.ts` — stato della griglia (solo dati): mobili posati (descrizione, posizione, rotazione, celle anche a L o di muro), colori di pavimento e pareti, Deposito (mobili riposti)
- `src/placement.ts` — dito, mouse e tastiera (gesti in `Gesture`: tocco, trascinamento, due dita; rotella e tasto centrale per la vista): cursore libero con selezione (ruota, sposta, duplica, modifica, riponi, elimina), mobile in mano (catalogo, Deposito, spostato, copia), pennello, animazioni; `selectionAnchor` per la barra di icone; toccare la cella di un mobile lo prende anche se si manca il disegno (oggetti piccoli come il robot)
- `src/ui.ts` — barra del catalogo a due livelli: le stanze (tasti 1-7, con l'icona; il Deposito è il tasto 8) e dentro i gruppi col titoletto (di lato su desktop, in giù nel cassetto del telefono); ricorda l'ultima stanza aperta. Poi i colori, barra di icone del mobile selezionato, barra degli strumenti (mobile in mano, pennello), pannello "Modifica", istruzioni, barra della memoria (con Centra e zoom), finestrella di conferma. Su schermo stretto (`COMPACT_MEDIA`, stessa regola del CSS) barra in fondo con cassetti dal basso; `insets()` dice alla vista quanto spazio occupano le barre
- `src/roomDoc.ts` — il "documento stanza" salvato (versione 5: scelte dei mobili posati e Deposito, posizioni in celle da 10 cm), il suo controllo e la conversione dalle versioni 1-4
- `src/storage.ts` — lettura e scrittura nel browser
- `src/history.ts` — annulla/ripeti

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

## Come lavorare con Alessio
- Spiegazioni in italiano semplice, niente gergo non spiegato, niente emoji nelle tabelle.
- Commit solo dopo il suo ok.
