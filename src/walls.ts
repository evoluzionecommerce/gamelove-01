// Le regole delle pareti, tutte qui: porte, finestre e decorazioni appese
// (quadro, specchio, applique, orologio, mensola: le basi con `wall` in
// furniture/types.ts) si agganciano a una delle due pareti visibili e
// scorrono lungo di essa. Qui si decide:
// - quale parete corrisponde a quale rotazione del modello (l'orientamento lo
//   decide la parete, non la rotazione libera);
// - quali celle occupa un elemento a parete: le sue "celle di muro", una per
//   ogni fascia di altezza che copre (bassa, media, alta: due elementi sullo
//   stesso pezzo di muro si scontrano solo se hanno una fascia in comune, così
//   un termosifone sta sotto una finestra e uno split sopra un quadro) e, per
//   la porta (e lo specchio da terra), anche le celle del pavimento davanti
//   (lì non si posano mobili);
// - verso quale parete e in che punto porta il dito o il mouse.
// Niente disegno qui: i modelli stanno in furniture/bases/ (porta.ts, finestra.ts, quadro.ts...).
import * as THREE from 'three';
import { CELL_SIZE, GRID_SIZE, ROOM_HALF, WALL_HEIGHT } from './constants';
import { findBase } from './furniture/bases';
import { cellFootprint } from './furniture/spec';
import type { FurnitureSpec } from './furniture/types';
import type { Cell, Rotation } from './grid';

/** Le due pareti visibili: sinistra (lungo z, dietro la colonna x = 0) e destra (lungo x, dietro la riga z = 0). */
export type WallSide = 'left' | 'right';

/**
 * La rotazione del modello su ogni parete: il "dietro" del modello (verso -z
 * quando non è ruotato) va contro il muro. Sulla destra non si ruota; sulla
 * sinistra sono tre quarti di giro, cioè 6 ottavi (il davanti guarda verso +x).
 * Le cose a parete non vanno mai in diagonale.
 */
const ROTATION_OF: Record<WallSide, Rotation> = { right: 0, left: 6 };

/**
 * Le fasce di altezza del muro (alto 3): bassa fino a circa 0,9 (termosifone,
 * specchio da terra), media fino a circa 2,3 (quadri, TV, mensole, applique,
 * orologio, domotica), alta sopra (split dell'aria condizionata). Porte e
 * finestre ne prendono più d'una.
 */
export type WallBand = 'bassa' | 'media' | 'alta';
export const WALL_BANDS: readonly WallBand[] = ['bassa', 'media', 'alta'];

/** Un posto su una parete: quale parete e la prima cella occupata lungo il muro. */
export interface WallSpot {
  side: WallSide;
  offset: number;
}

/** Vero se il mobile si aggancia a una parete (porta, finestra, quadro...). */
export function isWallItem(spec: FurnitureSpec): boolean {
  return !!findBase(spec.base)?.wall;
}

/** La parete che corrisponde a una rotazione (null = rotazione non valida a parete). */
export function wallSideOf(rotation: Rotation): WallSide | null {
  if (rotation === ROTATION_OF.right) return 'right';
  if (rotation === ROTATION_OF.left) return 'left';
  return null;
}

/** Quante celle di muro occupa (la larghezza scelta). */
function lengthOf(spec: FurnitureSpec): number {
  return cellFootprint(spec).width;
}

/** Da posto sulla parete a "cella d'origine + rotazione", come per ogni mobile. */
export function spotToPlacement(spot: WallSpot): { origin: Cell; rotation: Rotation } {
  return spot.side === 'right'
    ? { origin: { x: spot.offset, z: 0 }, rotation: ROTATION_OF.right }
    : { origin: { x: 0, z: spot.offset }, rotation: ROTATION_OF.left };
}

/** L'inverso: dove sta sulla parete un elemento posato (null se non è su una parete). */
export function placementToSpot(origin: Cell, rotation: Rotation): WallSpot | null {
  const side = wallSideOf(rotation);
  if (!side) return null;
  return { side, offset: side === 'right' ? origin.x : origin.z };
}

/** Il posto più vicino a `offset` dove l'elemento entra tutto nella parete. */
export function clampSpot(spec: FurnitureSpec, side: WallSide, offset: number): WallSpot {
  const max = GRID_SIZE - lengthOf(spec);
  return { side, offset: Math.min(Math.max(Math.round(offset), 0), Math.max(max, 0)) };
}

/** Lo stesso punto sull'altra parete (il pulsante "Ruota" di porte e finestre cambia parete). */
export function otherWall(spec: FurnitureSpec, spot: WallSpot): WallSpot {
  return clampSpot(spec, spot.side === 'right' ? 'left' : 'right', spot.offset);
}

/**
 * I posti sull'altra parete, dal più vicino allo stesso punto al più lontano:
 * se lì c'è già qualcosa, si prova accanto.
 */
export function otherWallSpots(spec: FurnitureSpec, spot: WallSpot): WallSpot[] {
  const target = otherWall(spec, spot);
  return allSpots(spec)
    .filter((s) => s.side === target.side)
    .sort((a, b) => Math.abs(a.offset - target.offset) - Math.abs(b.offset - target.offset));
}

/** Tutti i posti possibili, su tutte e due le pareti (per cercare un posto libero). */
export function allSpots(spec: FurnitureSpec): WallSpot[] {
  const spots: WallSpot[] = [];
  for (const side of ['right', 'left'] as const) {
    for (let offset = 0; offset <= GRID_SIZE - lengthOf(spec); offset++) spots.push({ side, offset });
  }
  return spots;
}

/**
 * Le celle occupate da un elemento a parete, date le celle del pavimento
 * davanti a lui (`floorCells`, quelle dell'impronta normale): per ognuna una
 * cella di muro (stesse coordinate, con `wall`); la porta tiene in più le
 * celle del pavimento, la finestra e le decorazioni appese no (sotto ci può
 * stare un mobile).
 * Con una rotazione che non è di nessuna parete non occupa niente (= non si posa).
 */
export function wallCells(spec: FurnitureSpec, rotation: Rotation, floorCells: Cell[]): Cell[] {
  const side = wallSideOf(rotation);
  const rules = findBase(spec.base)?.wall;
  if (!side || !rules) return [];
  const bands = rules.bands === undefined ? WALL_BANDS : typeof rules.bands === 'function' ? rules.bands(spec.options) : rules.bands;
  // Il muro tocca solo la prima fila di celle (quella contro la parete): l'impronta
  // è profonda un modulo (8 celle), ma sul muro conta solo la sua lunghezza.
  const across = (c: Cell) => (side === 'right' ? c.z : c.x);
  const onWall = floorCells.filter((c) => across(c) === 0);
  const wall = onWall.flatMap((c) => bands.map((band) => ({ x: c.x, z: c.z, wall: side, band })));
  if (wall.length === 0) return []; // non è contro il muro: non si posa
  const blocks = typeof rules.blocksFloor === 'function' ? rules.blocksFloor(spec.options) : rules.blocksFloor;
  return blocks ? [...wall, ...floorCells] : wall;
}

/** Vero se è una cella di muro che esiste (una delle prime celle lungo la sua parete). */
export function isWallCellInside(cell: Cell, size: number): boolean {
  const along = cell.wall === 'right' ? cell.x : cell.z;
  const across = cell.wall === 'right' ? cell.z : cell.x;
  return across === 0 && along >= 0 && along < size;
}

/**
 * La parete e il punto lungo di essa (in celle, con i decimali) indicati da un
 * raggio dello schermo (dito o mouse):
 * - se il raggio tocca una parete (sopra il pavimento), quella;
 * - altrimenti, dal punto del pavimento, la parete più vicina.
 */
export function wallPointOnRay(ray: THREE.Ray): { side: WallSide; along: number } {
  const toCells = (v: number) => (v + ROOM_HALF) / CELL_SIZE;
  let best: { side: WallSide; along: number; t: number } | null = null;
  const planes: [WallSide, 'x' | 'z'][] = [
    ['right', 'z'],
    ['left', 'x'],
  ];
  for (const [side, axis] of planes) {
    const dir = ray.direction[axis];
    if (Math.abs(dir) < 1e-6) continue;
    const t = (-ROOM_HALF - ray.origin[axis]) / dir;
    if (t < 0) continue;
    const hit = ray.at(t, new THREE.Vector3());
    const along = toCells(axis === 'z' ? hit.x : hit.z);
    const onWall = hit.y >= -0.2 && hit.y <= WALL_HEIGHT + 0.4 && along >= -0.3 && along <= GRID_SIZE + 0.3;
    if (onWall && (!best || t < best.t)) best = { side, along, t };
  }
  if (best) return { side: best.side, along: best.along };

  const ground = ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3());
  if (!ground) return { side: 'right', along: GRID_SIZE / 2 };
  const x = toCells(ground.x);
  const z = toCells(ground.z);
  return z <= x ? { side: 'right', along: x } : { side: 'left', along: z };
}
