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

## Struttura
- `src/main.ts` — avvio: collega stanza, interazione, interfaccia, salvataggio; ciclo di disegno
- `src/constants.ts` — griglia, misure, colori "tecnici" (sfondo, luci, evidenziazioni), `cellToWorld` / `worldToCell`
- `src/palette.ts` — tavolozza unica dei 12 colori; tonalità derivate (`tonesOf`) e neutri fissi (`NEUTRALS`)
- `src/scene.ts` — renderer, camera isometrica, luci e ombre
- `src/room.ts` — pavimento, griglia, pareti, battiscopa e bordo superiore
- `src/furniture/` — costruttore modulare dei mobili:
  - `types.ts` (base, slot, opzione, `FurnitureSpec` = base + scelte + stile + 2 colori)
  - `kit.ts` (mattoncini geometrici, velo d'ombra), `styles.ts` (regole moderno/classico, solo dati)
  - `parts.ts` (pezzi riutilizzabili che si disegnano secondo lo stile: gambe, imbottiture, braccioli, sostegni dei piani, basamenti, frontali, maniglie, paralumi)
  - `decor.ts` (piccoli oggetti che fanno parte di un mobile: libri, vasetti, frutta, candele, sveglia, lampada da tavolo)
  - `bases/` (un file per base: slot, opzioni, `onlyIf`, impronta, assemblaggio; elenco in `bases/index.ts`). Basi: letto, comodino, divano, poltrona, sedia, tavolo, scrivania, libreria, armadio, pianta, lampada
  - `spec.ts` (correzione delle scelte, compatibilità, impronta ruotata), `builder.ts` (da descrizione a gruppo 3D)
  - `presets.ts` (il catalogo della barra: una voce per base, divise nelle schede `CATEGORIES`; combinazioni con nome tenute da parte in `IDEAS`)
- `src/grid.ts` — stato della griglia (solo dati): mobili posati (descrizione, posizione, rotazione, celle anche a L), colori di pavimento e pareti
- `src/placement.ts` — mouse e tastiera: mobile in mano (con le sue modifiche dal pannello), rotazione, posa, sposta, elimina, pennello, animazioni
- `src/ui.ts` — barra del catalogo a schede (tasti 1-5) e dei colori, pannello di personalizzazione, istruzioni, barra della memoria, finestrella di conferma
- `src/roomDoc.ts` — il "documento stanza" salvato (versione 3: solo le scelte dei mobili), il suo controllo e la conversione dalle versioni 1 e 2
- `src/storage.ts` — lettura e scrittura nel browser
- `src/history.ts` — annulla/ripeti

## Come lavorare con Alessio
- Spiegazioni in italiano semplice, niente gergo non spiegato, niente emoji nelle tabelle.
- Commit solo dopo il suo ok.
