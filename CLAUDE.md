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
- `src/constants.ts` — griglia, misure, palette, `cellToWorld` / `worldToCell`
- `src/scene.ts` — renderer, camera, luci
- `src/room.ts` — pavimento, griglia, pareti
- `src/main.ts` — avvio e ciclo di disegno

## Come lavorare con Alessio
- Spiegazioni in italiano semplice, niente gergo non spiegato, niente emoji nelle tabelle.
- Commit solo dopo il suo ok.
