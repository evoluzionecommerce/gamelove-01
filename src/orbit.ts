// Da che lato si guarda la stanza: la vista gira intorno alla stanza a scatti
// di 90° (quattro "quarti"). Qui ci sono solo i dati e le regole che ne
// dipendono, niente disegno:
// - quali due muri stanno in fondo (alti, si arredano) e quali due davanti
//   (bassi come il battiscopa, le cose appese si nascondono);
// - come una direzione "dello schermo" (frecce da 10 cm, tasti freccia)
//   diventa una direzione nella stanza.
// L'animazione della telecamera sta in view.ts: cambia il quarto a metà giro.
import * as THREE from 'three';
import type { WallSide } from './walls';

/** 0 = la vista di partenza (muri in fondo: sinistro e destro), poi un quarto di giro alla volta. */
export type Quarter = 0 | 1 | 2 | 3;

const KEY = 'gamelove-01:vista';
const Y = new THREE.Vector3(0, 1, 0);

function readSaved(): Quarter {
  try {
    const n = Number(localStorage.getItem(KEY));
    return n === 1 || n === 2 || n === 3 ? n : 0;
  } catch {
    return 0;
  }
}

let quarter: Quarter = readSaved();
const listeners: ((q: Quarter) => void)[] = [];

export function viewQuarter(): Quarter {
  return quarter;
}

/** Cambia il lato da cui si guarda (lo chiama view.ts a metà del giro). */
export function setViewQuarter(q: Quarter): void {
  if (q === quarter) return;
  quarter = q;
  try {
    localStorage.setItem(KEY, String(q));
  } catch {
    // pazienza: alla prossima apertura si riparte dalla vista di partenza
  }
  for (const l of listeners) l(q);
}

export function onViewQuarter(listener: (q: Quarter) => void): void {
  listeners.push(listener);
}

/** L'angolo (intorno all'asse verticale) della telecamera per un quarto. */
export function quarterAngle(q: number): number {
  return (q * Math.PI) / 2;
}

/** Il quarto più vicino a un angolo qualsiasi (anche a metà di un giro). */
export function quarterOf(angle: number): Quarter {
  return ((((Math.round(angle / (Math.PI / 2)) % 4) + 4) % 4) as Quarter);
}

/**
 * I due muri in fondo per un quarto: quelli che la telecamera vede "da dentro".
 * La telecamera di partenza sta dalla parte di +x e +z.
 */
export function backWalls(q: Quarter = quarter): WallSide[] {
  const cam = new THREE.Vector3(1, 0, 1).applyAxisAngle(Y, quarterAngle(q));
  return [cam.x > 0 ? 'left' : 'frontRight', cam.z > 0 ? 'right' : 'frontLeft'];
}

/** Vero se il muro sta in fondo (alto, si vede e si arreda). */
export function isBackWall(side: WallSide, q: Quarter = quarter): boolean {
  return backWalls(q).includes(side);
}

/**
 * Una direzione "dello schermo" (come le frecce la intendono nella vista di
 * partenza, in celle) diventa una direzione nella stanza.
 */
export function screenToRoom(dx: number, dz: number, q: Quarter = quarter): { x: number; z: number } {
  const v = new THREE.Vector3(dx, 0, dz).applyAxisAngle(Y, quarterAngle(q));
  return { x: Math.round(v.x), z: Math.round(v.z) };
}
