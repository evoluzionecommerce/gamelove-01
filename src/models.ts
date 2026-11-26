// Le forme dei mobili, costruite da codice con box e cilindri (stile low-poly).
// Ogni forma si adatta alla misura (width x depth celle) ed è centrata
// nell'origine con la base a y = 0. Il "davanti" del mobile guarda verso +z.
// I modelli veri arriveranno in Fase 5: basterà cambiare questo file.
import * as THREE from 'three';
import { darker, lighter, paletteHex, type PaletteId } from './palette';

export type ModelKind = 'bed' | 'sofa' | 'table' | 'chair' | 'plant' | 'bookshelf';

// Regola dei colori (tutti dalla tavolozza unica, vedi palette.ts):
// - il COLORE PRINCIPALE è quello scelto dal giocatore (coperta del letto,
//   divano, piano del tavolo, seduta, foglie, libreria);
// - i DETTAGLI dello stesso pezzo (pieghe, cuscini, braccioli) sono il colore
//   principale schiarito o scurito;
// - le parti "di materiale" restano in un neutro fisso della tavolozza:
//   legno = nocciola, tessuti chiari = crema, terra = cacao, vaso = pesca.
const WOOD = paletteHex('nocciola');
const WOOD_DARK = darker(WOOD, 0.2);
const CREAM = paletteHex('crema');
const PILLOW = lighter(CREAM, 0.6);
const POT = paletteHex('pesca');
const SOIL = paletteHex('cacao');
const BOOKS: readonly PaletteId[] = ['pesca', 'menta', 'limone', 'cielo', 'rosa', 'lilla', 'crema', 'salvia'];

/** Margine tra il mobile e il bordo delle sue celle, per lasciare respiro. */
const MARGIN = 0.07;

function material(color: number): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0, flatShading: true });
}

function finish(mesh: THREE.Mesh): THREE.Mesh {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Un box con la base a quota `y` (non il centro): più comodo per impilare i pezzi. */
function box(w: number, h: number, d: number, color: number, x: number, y: number, z: number): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material(color));
  mesh.position.set(x, y + h / 2, z);
  return finish(mesh);
}

/** Un cilindro (o tronco di cono) con la base a quota `y`. */
function cylinder(
  rTop: number,
  rBottom: number,
  h: number,
  color: number,
  x: number,
  y: number,
  z: number,
  segments = 8,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, h, segments), material(color));
  mesh.position.set(x, y + h / 2, z);
  return finish(mesh);
}

function blob(radius: number, color: number, x: number, y: number, z: number): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(radius, 0), material(color));
  mesh.position.set(x, y, z);
  mesh.rotation.set(x * 3, y * 2, z * 5); // un po' di varietà tra i ciuffi
  return finish(mesh);
}

/** Costruisce il modello di un mobile. Restituisce un gruppo nuovo (materiali propri). */
export function buildModel(kind: ModelKind, width: number, depth: number, color: PaletteId): THREE.Group {
  const W = width - MARGIN * 2;
  const D = depth - MARGIN * 2;
  const group = new THREE.Group();
  const parts = BUILDERS[kind](W, D, paletteHex(color));
  group.add(...parts);
  return group;
}

type Builder = (W: number, D: number, color: number) => THREE.Mesh[];

const BUILDERS: Record<ModelKind, Builder> = {
  bed(W, D, color) {
    const parts: THREE.Mesh[] = [];
    const back = -D / 2;
    parts.push(box(W, 0.3, D, WOOD, 0, 0, 0)); // struttura
    parts.push(box(W, 1.0, 0.12, WOOD_DARK, 0, 0, back + 0.06)); // testiera
    parts.push(box(W, 0.48, 0.1, WOOD_DARK, 0, 0, D / 2 - 0.05)); // pediera
    parts.push(box(W - 0.12, 0.22, D - 0.3, CREAM, 0, 0.3, 0.03)); // materasso
    // Due cuscini vicino alla testiera.
    const pillowW = W / 2 - 0.16;
    for (const side of [-1, 1]) {
      parts.push(box(pillowW, 0.12, 0.42, PILLOW, side * (W / 4), 0.52, back + 0.42));
    }
    // Coperta colorata sui due terzi verso i piedi, con una piega più chiara.
    const blanketD = (D - 0.3) * 0.62;
    const blanketZ = D / 2 - 0.12 - blanketD / 2;
    parts.push(box(W - 0.06, 0.07, blanketD, color, 0, 0.5, blanketZ));
    parts.push(box(W - 0.04, 0.08, 0.16, lighter(color, 0.45), 0, 0.5, blanketZ - blanketD / 2 + 0.08));
    return parts;
  },

  sofa(W, D, color) {
    const parts: THREE.Mesh[] = [];
    const legY = 0.08;
    // Piedini agli angoli.
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        parts.push(cylinder(0.04, 0.03, legY, WOOD_DARK, sx * (W / 2 - 0.1), 0, sz * (D / 2 - 0.12), 6));
      }
    }
    parts.push(box(W, 0.3, D - 0.06, color, 0, legY, 0)); // base
    parts.push(box(W, 0.62, 0.24, color, 0, legY, -D / 2 + 0.12)); // schienale
    const armW = 0.2;
    for (const side of [-1, 1]) {
      parts.push(box(armW, 0.48, D - 0.06, darker(color, 0.12), side * (W / 2 - armW / 2), legY, 0)); // braccioli
    }
    // Un cuscino per ogni posto (circa uno per cella).
    const seats = Math.max(1, Math.round(W));
    const seatSpan = W - armW * 2;
    const cushionW = seatSpan / seats - 0.05;
    for (let i = 0; i < seats; i++) {
      const x = -seatSpan / 2 + seatSpan / seats * (i + 0.5);
      parts.push(box(cushionW, 0.12, D - 0.4, lighter(color, 0.3), x, legY + 0.3, 0.1));
      parts.push(box(cushionW, 0.34, 0.12, lighter(color, 0.3), x, legY + 0.36, -D / 2 + 0.3));
    }
    return parts;
  },

  table(W, D, color) {
    const parts: THREE.Mesh[] = [];
    const legH = 0.66;
    parts.push(box(W, 0.08, D, color, 0, legH, 0)); // piano
    parts.push(box(W - 0.2, 0.08, D - 0.2, darker(color, 0.1), 0, legH - 0.08, 0)); // fascia sotto il piano
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        parts.push(cylinder(0.05, 0.04, legH, WOOD_DARK, sx * (W / 2 - 0.14), 0, sz * (D / 2 - 0.14), 6));
      }
    }
    return parts;
  },

  chair(W, D, color) {
    const parts: THREE.Mesh[] = [];
    const seatW = Math.min(W, 0.66);
    const seatD = Math.min(D, 0.62);
    const seatY = 0.42;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        parts.push(cylinder(0.035, 0.03, seatY, WOOD_DARK, sx * (seatW / 2 - 0.07), 0, sz * (seatD / 2 - 0.07), 6));
      }
    }
    parts.push(box(seatW, 0.08, seatD, color, 0, seatY, 0)); // seduta
    // Schienale: due montanti e una tavola.
    const backZ = -seatD / 2 + 0.04;
    for (const sx of [-1, 1]) {
      parts.push(box(0.07, 0.55, 0.07, WOOD_DARK, sx * (seatW / 2 - 0.07), seatY + 0.08, backZ));
    }
    parts.push(box(seatW, 0.26, 0.07, color, 0, seatY + 0.36, backZ));
    return parts;
  },

  plant(_W, _D, color) {
    const parts: THREE.Mesh[] = [];
    parts.push(cylinder(0.24, 0.17, 0.36, POT, 0, 0, 0)); // vaso
    parts.push(cylinder(0.27, 0.27, 0.07, lighter(POT, 0.25), 0, 0.33, 0)); // bordo
    parts.push(cylinder(0.22, 0.22, 0.02, SOIL, 0, 0.39, 0)); // terra
    parts.push(cylinder(0.035, 0.04, 0.35, darker(color, 0.4), 0, 0.4, 0, 5)); // gambo
    parts.push(blob(0.3, color, 0, 0.82, 0));
    parts.push(blob(0.22, lighter(color, 0.2), 0.13, 1.05, 0.06));
    parts.push(blob(0.2, darker(color, 0.15), -0.12, 1.12, -0.06));
    parts.push(blob(0.15, lighter(color, 0.3), 0.02, 1.3, 0.02));
    return parts;
  },

  bookshelf(W, D, color) {
    const parts: THREE.Mesh[] = [];
    const H = 1.8;
    const depth = Math.min(D, 0.55);
    const z = -D / 2 + depth / 2; // appoggiata sul lato posteriore della cella
    const t = 0.06; // spessore delle tavole
    parts.push(box(W, H, 0.04, darker(color, 0.12), 0, 0, z - depth / 2 + 0.02)); // fondo
    for (const side of [-1, 1]) parts.push(box(t, H, depth, color, side * (W / 2 - t / 2), 0, z)); // fianchi
    parts.push(box(W, t, depth, color, 0, H - t, z)); // cappello
    parts.push(box(W, 0.1, depth, color, 0, 0, z)); // zoccolo
    const shelves = [0.1, 0.66, 1.22];
    for (const y of shelves.slice(1)) parts.push(box(W - t * 2, 0.05, depth - 0.04, color, 0, y, z));

    // Libri: una fila per ripiano, altezze e colori "casuali" ma sempre uguali.
    let seed = 7;
    const rand = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };
    const inner = W - t * 2 - 0.04;
    for (const y of shelves) {
      const baseY = y === 0.1 ? 0.1 : y + 0.05;
      let x = -inner / 2;
      const end = inner / 2 - (0.15 + rand() * 0.25); // lascia un po' di vuoto
      while (x < end) {
        const bw = 0.06 + rand() * 0.06;
        const bh = 0.32 + rand() * 0.14;
        const c = paletteHex(BOOKS[Math.floor(rand() * BOOKS.length)]);
        parts.push(box(bw, bh, depth - 0.12, c, x + bw / 2, baseY, z + 0.02));
        x += bw + 0.01;
      }
    }
    return parts;
  },
};
