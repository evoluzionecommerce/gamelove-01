// I limiti di leggerezza del gioco, tutti qui (le regole sono in CLAUDE.md,
// "Leggerezza"). Li usano il ciclo di disegno (main.ts, quality.ts) e il
// controllo automatico `npm run budget` (scripts/budget-check.ts).
export const BUDGET = {
  /** Al massimo tanti disegni al secondo, anche sugli schermi da 120 Hz. */
  maxFps: 60,
  /** Sotto questi fps, durante un gesto, la nitidezza scende un poco. */
  minFps: 45,
  /** Nitidezza massima (pixel del disegno per pixel dello schermo) e minima. */
  maxPixelRatio: 2,
  minPixelRatio: 1,
  /**
   * Un mobile, nella sua variante più pesante, dopo che i pezzi dello stesso
   * colore sono stati uniti (builder.ts): pezzi = comandi di disegno.
   */
  meshesPerItem: 30,
  trianglesPerItem: 20_000,
  /** La stanza piena di prova: quanti mobili e quanti comandi di disegno al massimo. */
  testRoomItems: 40,
  callsTestRoom: 1000,
  trianglesTestRoom: 300_000,
} as const;
