// Le regole delle pareti, tutte qui: porte, finestre e decorazioni appese
// (quadro, specchio, applique, orologio, mensola: le basi con `wall` in
// furniture/types.ts) si agganciano a uno dei quattro muri e scorrono lungo
// di esso. Si appendono solo ai due muri in fondo alla vista (orbit.ts): per
// arredare un muro vicino si gira la vista. Qui si decide:
// - quale muro corrisponde a quale rotazione del modello (l'orientamento lo
//   decide il muro, non la rotazione libera);
// - quali celle occupa un elemento a parete: le sue "celle di muro", una per
//   ogni fascia di altezza che copre (bassa, media, alta: due elementi sullo
//   stesso pezzo di muro si scontrano solo se hanno una fascia in comune, così
//   un termosifone sta sotto una finestra e uno split sopra un quadro) e, per
//   la porta (e lo specchio da terra), anche le celle del pavimento davanti
//   (lì non si posano mobili);
// - verso quale muro e in che punto porta il dito o il mouse.
// Niente disegno qui: i modelli stanno in furniture/bases/ (porta.ts, finestra.ts, quadro.ts...).
import * as THREE from 'three';
import { CELL_SIZE, WALL_HEIGHT, roomD, roomHalfX, roomHalfZ, roomW } from './constants';
import { findBase } from './furniture/bases';
import { cellFootprint, rotateFootprint } from './furniture/spec';
import type { FurnitureSpec } from './furniture/types';
import type { Cell, Rotation } from './grid';
import { backWalls } from './orbit';

/**
 * I quattro muri, con i nomi della vista di partenza: "left" (lungo z, dietro
 * la colonna x = 0) e "right" (lungo x, dietro la riga z = 0) sono i due in
 * fondo; "frontLeft" (di fronte a right, dietro l'ultima riga) e "frontRight"
 * (di fronte a left, dietro l'ultima colonna) sono i due davanti.
 */
export type WallSide = 'left' | 'right' | 'frontLeft' | 'frontRight';
export const WALL_SIDES: readonly WallSide[] = ['right', 'left', 'frontLeft', 'frontRight'];

/**
 * La rotazione del modello su ogni muro: il "dietro" del modello (verso -z
 * quando non è ruotato) va contro il muro. Le cose a parete non vanno mai in
 * diagonale.
 */
const ROTATION_OF: Record<WallSide, Rotation> = { right: 0, frontRight: 2, frontLeft: 4, left: 6 };

/** Il muro corre lungo x (right, frontLeft) o lungo z (left, frontRight). */
export function wallAlongX(side: WallSide): boolean {
  return side === 'right' || side === 'frontLeft';
}

/** Vero per i muri dalla parte "alta" delle coordinate (ultima riga o colonna). */
export function farSide(side: WallSide): boolean {
  return side === 'frontLeft' || side === 'frontRight';
}

/** Quanto è lungo un muro, in celle: i muri lungo x sono larghi quanto la stanza, gli altri profondi quanto lei. */
export function wallLength(side: WallSide): number {
  return wallAlongX(side) ? roomW() : roomD();
}

/** Quante celle ci sono "di traverso" a un muro (dal muro a quello di fronte). */
function acrossLength(side: WallSide): number {
  return wallAlongX(side) ? roomD() : roomW();
}

/** Metà della lunghezza del muro, in unità del mondo. */
function halfAlong(side: WallSide): number {
  return wallAlongX(side) ? roomHalfX() : roomHalfZ();
}

/** Metà della stanza di traverso al muro, in unità del mondo: il muro sta a ± questo. */
function halfAcross(side: WallSide): number {
  return wallAlongX(side) ? roomHalfZ() : roomHalfX();
}

/**
 * Le fasce di altezza del muro (alto 3): bassa fino a circa 0,9 (termosifone,
 * specchio da terra), media fino a circa 2,3 (quadri, TV, mensole, applique,
 * orologio, domotica), alta sopra (split dell'aria condizionata). Porte e
 * finestre ne prendono più d'una.
 */
export type WallBand = 'bassa' | 'media' | 'alta';
export const WALL_BANDS: readonly WallBand[] = ['bassa', 'media', 'alta'];

/** Un posto su un muro: quale muro e la prima cella occupata lungo il muro. */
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
  return WALL_SIDES.find((side) => ROTATION_OF[side] === rotation) ?? null;
}

/** Quante celle di muro occupa (la larghezza scelta). */
function lengthOf(spec: FurnitureSpec): number {
  return cellFootprint(spec).width;
}

/**
 * Da posto sul muro a "cella d'origine + rotazione", come per ogni mobile.
 * Sui muri davanti il rettangolo dell'impronta finisce all'ultima riga (o colonna).
 */
export function spotToPlacement(spec: FurnitureSpec, spot: WallSpot): { origin: Cell; rotation: Rotation } {
  const rotation = ROTATION_OF[spot.side];
  const fp = rotateFootprint(cellFootprint(spec), rotation);
  const across = farSide(spot.side) ? acrossLength(spot.side) - (wallAlongX(spot.side) ? fp.depth : fp.width) : 0;
  const origin = wallAlongX(spot.side) ? { x: spot.offset, z: across } : { x: across, z: spot.offset };
  return { origin, rotation };
}

/** L'inverso: dove sta sul muro un elemento posato (null se non è su un muro). */
export function placementToSpot(origin: Cell, rotation: Rotation): WallSpot | null {
  const side = wallSideOf(rotation);
  if (!side) return null;
  return { side, offset: wallAlongX(side) ? origin.x : origin.z };
}

/** Il posto più vicino a `offset` dove l'elemento entra tutto nella parete. */
export function clampSpot(spec: FurnitureSpec, side: WallSide, offset: number): WallSpot {
  const max = wallLength(side) - lengthOf(spec);
  return { side, offset: Math.min(Math.max(Math.round(offset), 0), Math.max(max, 0)) };
}

/**
 * Lo stesso punto sull'altro muro in fondo (il pulsante "Ruota" di porte e
 * finestre cambia muro). Se il muro di adesso non è in fondo (la vista è
 * girata), il primo muro in fondo.
 */
export function otherWall(spec: FurnitureSpec, spot: WallSpot): WallSpot {
  const back = backWalls();
  const i = back.indexOf(spot.side);
  return clampSpot(spec, back[i < 0 ? 0 : (i + 1) % back.length], spot.offset);
}

/**
 * I posti sull'altro muro in fondo, dal più vicino allo stesso punto al più
 * lontano: se lì c'è già qualcosa, si prova accanto.
 */
export function otherWallSpots(spec: FurnitureSpec, spot: WallSpot): WallSpot[] {
  const target = otherWall(spec, spot);
  return allSpots(spec)
    .filter((s) => s.side === target.side)
    .sort((a, b) => Math.abs(a.offset - target.offset) - Math.abs(b.offset - target.offset));
}

/** Tutti i posti possibili sui due muri in fondo (per cercare un posto libero). */
export function allSpots(spec: FurnitureSpec): WallSpot[] {
  const spots: WallSpot[] = [];
  for (const side of backWalls()) {
    for (let offset = 0; offset <= wallLength(side) - lengthOf(spec); offset++) spots.push({ side, offset });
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
  const onWall = floorCells.filter((c) => isAgainstWall(c, side));
  const wall = onWall.flatMap((c) => bands.map((band) => ({ x: c.x, z: c.z, wall: side, band })));
  if (wall.length === 0) return []; // non è contro il muro: non si posa
  const blocks = typeof rules.blocksFloor === 'function' ? rules.blocksFloor(spec.options) : rules.blocksFloor;
  return blocks ? [...wall, ...floorCells] : wall;
}

/** Vero se la cella del pavimento è nella fila contro il muro. */
function isAgainstWall(c: Cell, side: WallSide): boolean {
  const across = wallAlongX(side) ? c.z : c.x;
  return across === (farSide(side) ? acrossLength(side) - 1 : 0);
}

/** Vero se è una cella di muro che esiste (una delle celle lungo il suo muro). */
export function isWallCellInside(cell: Cell): boolean {
  if (!cell.wall) return false;
  const along = wallAlongX(cell.wall) ? cell.x : cell.z;
  return isAgainstWall(cell, cell.wall) && along >= 0 && along < wallLength(cell.wall);
}

/**
 * Le aperture delle porte su ogni muro, in unità del mondo lungo il muro (da
 * -metà a +metà della lunghezza del muro): sui muri bassi davanti la porta si vede come un
 * varco nel muretto.
 */
export function doorOpenings(items: { spec: FurnitureSpec; origin: Cell; rotation: Rotation }[]): Partial<Record<WallSide, [number, number][]>> {
  const out: Partial<Record<WallSide, [number, number][]>> = {};
  for (const it of items) {
    if (it.spec.base !== 'porta') continue;
    const spot = placementToSpot(it.origin, it.rotation);
    if (!spot) continue;
    const from = spot.offset * CELL_SIZE - halfAlong(spot.side);
    (out[spot.side] ??= []).push([from, from + lengthOf(it.spec) * CELL_SIZE]);
  }
  return out;
}

/**
 * Il muro in fondo e il punto lungo di esso (in celle, con i decimali)
 * indicati da un raggio dello schermo (dito o mouse):
 * - se il raggio tocca uno dei due muri in fondo (sopra il pavimento), quello;
 * - altrimenti, dal punto del pavimento, il muro in fondo più vicino.
 */
export function wallPointOnRay(ray: THREE.Ray): { side: WallSide; along: number } {
  const back = backWalls();
  let best: { side: WallSide; along: number; t: number } | null = null;
  for (const side of back) {
    const axis = wallAlongX(side) ? 'z' : 'x';
    const plane = farSide(side) ? halfAcross(side) : -halfAcross(side);
    const dir = ray.direction[axis];
    if (Math.abs(dir) < 1e-6) continue;
    const t = (plane - ray.origin[axis]) / dir;
    if (t < 0) continue;
    const hit = ray.at(t, new THREE.Vector3());
    const along = ((axis === 'z' ? hit.x : hit.z) + halfAlong(side)) / CELL_SIZE;
    const onWall = hit.y >= -0.2 && hit.y <= WALL_HEIGHT + 0.4 && along >= -0.3 && along <= wallLength(side) + 0.3;
    if (onWall && (!best || t < best.t)) best = { side, along, t };
  }
  if (best) return { side: best.side, along: best.along };

  const ground = ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3());
  if (!ground) return { side: back[0], along: wallLength(back[0]) / 2 };
  const x = (ground.x + roomHalfX()) / CELL_SIZE;
  const z = (ground.z + roomHalfZ()) / CELL_SIZE;
  // Distanza (in celle) dal punto a ciascun muro in fondo: vince il più vicino.
  const distance = (side: WallSide) => {
    const across = wallAlongX(side) ? z : x;
    return farSide(side) ? acrossLength(side) - across : across;
  };
  const side = distance(back[0]) <= distance(back[1]) ? back[0] : back[1];
  return { side, along: wallAlongX(side) ? x : z };
}
