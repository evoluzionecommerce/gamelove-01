// Costanti condivise: griglia, misure della stanza e colori "tecnici".
// I colori di mobili, pavimento e pareti NON stanno qui: stanno nella
// tavolozza unica in `palette.ts`.
// Tutto ciò che "si regola" sta qui, così il resto del codice resta pulito.

/** Numero di celle per lato (la stanza è GRID_SIZE x GRID_SIZE). */
import type { RoomColors } from './grid';

export const GRID_SIZE = 8;

/** Lato di una cella in unità del mondo 3D (1 unità = 1 cella). */
export const CELL_SIZE = 1;

/** Metà della larghezza della stanza: utile per posizionare pareti e bordi. */
export const ROOM_HALF = (GRID_SIZE * CELL_SIZE) / 2;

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
  floor: 'sabbia',
  wallLeft: 'menta',
  wallRight: 'lilla',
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
