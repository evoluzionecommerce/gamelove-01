// Costanti condivise: griglia, misure della stanza e palette colori.
// Tutto ciò che "si regola" sta qui, così il resto del codice resta pulito.

/** Numero di celle per lato (la stanza è GRID_SIZE x GRID_SIZE). */
export const GRID_SIZE = 8;

/** Lato di una cella in unità del mondo 3D (1 unità = 1 cella). */
export const CELL_SIZE = 1;

/** Metà della larghezza della stanza: utile per posizionare pareti e bordi. */
export const ROOM_HALF = (GRID_SIZE * CELL_SIZE) / 2;

export const WALL_HEIGHT = 3;
export const WALL_THICKNESS = 0.2;
export const FLOOR_THICKNESS = 0.2;

/** Palette low-poly pastello. */
export const COLORS = {
  background: 0xf6efe6,
  floor: 0xf0dfc4,
  floorSide: 0xd4bc9a,
  gridLine: 0xa88d6a,
  wallLeft: 0xcfe8dc,
  wallBack: 0xe6dcf2,
  skyLight: 0xfff6ec,
  groundLight: 0xd8c8b4,
  sunLight: 0xffffff,
} as const;

/**
 * Converte una cella della griglia (colonna x, riga z, da 0 a GRID_SIZE-1)
 * nella posizione del suo centro nel mondo 3D. Servirà dalla Fase 1.
 */
export function cellToWorld(x: number, z: number): { x: number; z: number } {
  return {
    x: (x + 0.5) * CELL_SIZE - ROOM_HALF,
    z: (z + 0.5) * CELL_SIZE - ROOM_HALF,
  };
}

/**
 * Operazione inversa: da un punto sul pavimento alla cella che lo contiene.
 * Restituisce null se il punto è fuori dalla stanza. Servirà dalla Fase 1.
 */
export function worldToCell(wx: number, wz: number): { x: number; z: number } | null {
  const x = Math.floor((wx + ROOM_HALF) / CELL_SIZE);
  const z = Math.floor((wz + ROOM_HALF) / CELL_SIZE);
  if (x < 0 || z < 0 || x >= GRID_SIZE || z >= GRID_SIZE) return null;
  return { x, z };
}
