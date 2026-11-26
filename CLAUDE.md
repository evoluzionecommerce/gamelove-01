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
- `src/palette.ts` — tavolozza unica dei 12 colori; regola dei colori dei mobili (`tonesOf`, `NEUTRALS`)
- `src/scene.ts` — renderer, camera isometrica, luci e ombre
- `src/room.ts` — pavimento, griglia, pareti, battiscopa e bordo superiore
- `src/catalog.ts` — catalogo dei mobili (solo dati: un mobile = una riga)
- `src/models.ts` — forme dei mobili da codice (`buildModel`, box smussati, velo d'ombra)
- `src/grid.ts` — stato della griglia (solo dati): mobili posati, colori di pavimento e pareti
- `src/placement.ts` — mouse e tastiera: mobile in mano, rotazione, posa, sposta, elimina, pennello, animazioni
- `src/ui.ts` — barra del catalogo e dei colori, istruzioni, barra della memoria, finestrella di conferma
- `src/roomDoc.ts` — il "documento stanza" salvato (con numero di versione) e il suo controllo
- `src/storage.ts` — lettura e scrittura nel browser
- `src/history.ts` — annulla/ripeti

## Come lavorare con Alessio
- Spiegazioni in italiano semplice, niente gergo non spiegato, niente emoji nelle tabelle.
- Commit solo dopo il suo ok.
