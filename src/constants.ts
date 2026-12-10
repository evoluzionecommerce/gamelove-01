// Costanti condivise: griglia, misure della stanza e colori "tecnici".
// I colori di mobili, pavimento e pareti NON stanno qui: stanno nella
// tavolozza unica in `palette.ts`.
// Tutto ciò che "si regola" sta qui, così il resto del codice resta pulito.
import type { RoomColors } from './grid';

// ---------- Misure in centimetri (scelta C6 in REGIA.md) ----------
// Il mondo 3D si misura in "moduli": 1 unità = 1 modulo = 80 cm. I mobili si
// disegnano in moduli (un letto matrimoniale è largo 2 moduli = 160 cm, il
// muro è alto 3 moduli = 240 cm). La griglia invece è fine: una cella = 10 cm,
// quindi un modulo = 8 celle, e i mobili si spostano a passi di 10 cm.

/** Centimetri in un modulo (1 unità del mondo 3D). */
export const MODULE_CM = 80;
/** Centimetri in una cella della griglia (il passo con cui si spostano i mobili). */
export const CELL_CM = 10;
/** Celle in un modulo. */
export const SUB = MODULE_CM / CELL_CM;
/** Ogni quante celle si disegna una riga sul pavimento (50 cm). */
export const GRID_LINE_EVERY = 50 / CELL_CM;

/** Lato della stanza in moduli (unità del mondo). */
export const ROOM_UNITS = 8;

/** Numero di celle per lato (la stanza è GRID_SIZE x GRID_SIZE celle da 10 cm). */
export const GRID_SIZE = ROOM_UNITS * SUB;

/** Lato di una cella in unità del mondo 3D. */
export const CELL_SIZE = 1 / SUB;

/** Metà della larghezza della stanza: utile per posizionare pareti e bordi. */
export const ROOM_HALF = ROOM_UNITS / 2;

/** Da celle a centimetri. */
export function cellsToCm(cells: number): number {
  return Math.round(cells * CELL_CM);
}

export const WALL_HEIGHT = 3;
export const WALL_THICKNESS = 0.2;
export const FLOOR_THICKNESS = 0.2;

/**
 * Spessore dello strato "sotto" i mobili (il tappeto, vedi layers.ts): quello
 * che si disegna sul pavimento per tutti (velo d'ombra dei mobili, celle
 * illuminate) sta appena più su, così non sparisce sotto un tappeto.
 */
export const UNDER_TOP = 0.03;

/** Colori della stanza appena aperto il gioco (nomi della tavolozza). */
export const DEFAULT_ROOM_COLORS: RoomColors = {
  floor: 'arancione~0',
  wallLeft: 'verde~1',
  wallRight: 'viola~1',
  // I muri davanti come quelli di fronte (ognuno si può ridipingere).
  wallFrontLeft: 'viola~1',
  wallFrontRight: 'verde~1',
};

/**
 * Colori "tecnici": sfondo, luci ed evidenziazioni. Non sono colori di oggetti,
 * quindi non fanno parte della tavolozza e il giocatore non li cambia.
 */
export const COLORS = {
  background: 0xf6efe6,
  skyLight: 0xfff6ec,
  groundLight: 0xd8c8b4,
  /** Sole caldo (luce del pomeriggio) e luce di riempimento appena fredda. */
  sunLight: 0xffeedd,
  fillLight: 0xe6ecff,
  /** Evidenziazione delle celle sotto il mobile in mano: libera / occupata. */
  highlightFree: 0xfff3a8,
  highlightBusy: 0xf08a8a,
} as const;

/** Durata dell'animazione "pop" quando compare un oggetto, in secondi. */
export const POP_DURATION = 0.28;

/**
 * Converte una cella della griglia (colonna x, riga z, da 0 a GRID_SIZE-1)
 * nella posizione del suo centro nel mondo 3D.
 */
export function cellToWorld(x: number, z: number): { x: number; z: number } {
  return {
    x: (x + 0.5) * CELL_SIZE - ROOM_HALF,
    z: (z + 0.5) * CELL_SIZE - ROOM_HALF,
  };
}

/**
 * Operazione inversa: da un punto sul pavimento alla cella che lo contiene.
 * Restituisce null se il punto è fuori dalla stanza.
 */
export function worldToCell(wx: number, wz: number): { x: number; z: number } | null {
  const x = Math.floor((wx + ROOM_HALF) / CELL_SIZE);
  const z = Math.floor((wz + ROOM_HALF) / CELL_SIZE);
  if (x < 0 || z < 0 || x >= GRID_SIZE || z >= GRID_SIZE) return null;
  return { x, z };
}
