// Basi "semplici": i mobili che non sono ancora modulari (tavolo, sedia,
// pianta, libreria). Hanno una misura fissa, nessuno slot, nessuno stile e un
// solo colore (lo slot "tessuto", mostrato come "Colore"). Le forme sono
// quelle della Fase 5, identiche. Nella Fase 5c diventeranno basi complete.
import { NEUTRALS, darker, lighter, paletteHex, type PaletteId, type Tones } from '../../palette';
import { MARGIN, type Kit } from '../kit';
import type { BaseDef } from '../types';

/** Colori dei libri: decorazioni fisse, sempre dalla tavolozza. */
const BOOKS: readonly PaletteId[] = ['pesca', 'menta', 'limone', 'cielo', 'rosa', 'lilla', 'crema', 'salvia', 'ardesia'];

type SimpleBuild = (kit: Kit, W: number, D: number, c: Tones) => void;

/** Costruisce una base semplice: rettangolo fisso, niente opzioni. */
function simpleBase(id: string, name: string, category: string, width: number, depth: number, draw: SimpleBuild): BaseDef {
  const cells: { x: number; z: number }[] = [];
  for (let x = 0; x < width; x++) for (let z = 0; z < depth; z++) cells.push({ x, z });
  return {
    id,
    name,
    category,
    styled: false,
    slots: [],
    colorSlots: [{ id: 'fabric', label: 'Colore' }],
    footprint: () => ({ width, depth, cells }),
    build: ({ kit, fabric }) => draw(kit, width - MARGIN * 2, depth - MARGIN * 2, fabric),
  };
}

/** Quattro gambe agli angoli di un rettangolo w x d. */
function legs(kit: Kit, w: number, d: number, inset: number, h: number, rTop: number, rBottom: number, color: number): void {
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      kit.cylinder(rTop, rBottom, h, color, sx * (w / 2 - inset), 0, sz * (d / 2 - inset), 8);
    }
  }
}

const DRAW: Record<'table' | 'chair' | 'plant' | 'bookshelf', SimpleBuild> = {
  table(kit, W, D, c) {
    const legH = 0.64;
    kit.rbox(W, 0.09, D, c.main, 0, legH, 0, 0.04); // piano
    kit.rbox(W - 0.24, 0.1, D - 0.24, c.dark, 0, legH - 0.1, 0, 0.02); // fascia sotto il piano
    legs(kit, W, D, 0.17, legH, 0.055, 0.035, NEUTRALS.woodDark);
    // Centrotavola: un vasetto con un rametto.
    const top = legH + 0.09;
    kit.cylinder(0.08, 0.06, 0.16, NEUTRALS.fabric, 0, top, 0, 8);
    kit.leaf(0.24, 0.1, paletteHex('salvia'), 0, top + 0.12, 0, 0.4, 0.3);
    kit.leaf(0.22, 0.09, paletteHex('salvia'), 0, top + 0.12, 0, 0.5, 2.6);
    kit.leaf(0.2, 0.08, paletteHex('salvia'), 0, top + 0.12, 0, 0.45, 4.4);
  },

  chair(kit, W, D, c) {
    const { woodDark } = NEUTRALS;
    const seatW = Math.min(W, 0.64);
    const seatD = Math.min(D, 0.6);
    const seatY = 0.42;
    legs(kit, seatW, seatD, 0.07, seatY, 0.035, 0.028, woodDark);
    kit.rbox(seatW, 0.07, seatD, c.main, 0, seatY, 0, 0.03); // seduta
    kit.rbox(seatW - 0.1, 0.05, seatD - 0.12, c.light, 0, seatY + 0.07, 0.03, 0.025); // cuscinetto
    // Schienale: due montanti, tre listelli verticali e un traverso in alto.
    const backZ = -seatD / 2 + 0.05;
    const backH = 0.58;
    for (const sx of [-1, 1]) kit.rbox(0.07, backH, 0.07, woodDark, sx * (seatW / 2 - 0.07), seatY + 0.07, backZ, 0.025);
    const slatSpan = seatW - 0.28;
    for (let i = 0; i < 3; i++) {
      kit.rbox(0.06, backH - 0.16, 0.04, c.dark, -slatSpan / 2 + (slatSpan / 2) * i, seatY + 0.1, backZ, 0.015);
    }
    kit.rbox(seatW, 0.13, 0.08, c.main, 0, seatY + backH - 0.04, backZ, 0.035); // traverso
  },

  plant(kit, _W, _D, c) {
    const { pot, soil } = NEUTRALS;
    kit.cylinder(0.23, 0.17, 0.36, pot, 0, 0, 0, 12); // vaso
    kit.cylinder(0.235, 0.22, 0.05, darker(pot, 0.15), 0, 0.18, 0, 12); // fascia decorativa
    kit.cylinder(0.27, 0.26, 0.07, lighter(pot, 0.25), 0, 0.33, 0, 12); // bordo
    kit.cylinder(0.22, 0.22, 0.02, soil, 0, 0.385, 0, 12); // terra
    // Foglie a spirale: le esterne basse e aperte, le interne alte e dritte.
    const tones = [c.main, c.light, c.dark];
    const count = 11;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1); // 0 = esterna, 1 = interna
      const turn = i * 2.4; // angolo "aureo": foglie ben distribuite
      const length = 0.55 + 0.35 * t;
      const tilt = 1.0 - 0.75 * t;
      kit.leaf(length, 0.22 - 0.05 * t, tones[i % 3], 0, 0.38, 0, tilt, turn);
    }
  },

  bookshelf(kit, W, D, c) {
    const H = 1.8;
    const depth = Math.min(D, 0.55);
    const z = -D / 2 + depth / 2; // appoggiata sul lato posteriore della cella
    const t = 0.07; // spessore delle tavole
    kit.rbox(W - 0.04, H - 0.04, 0.04, c.deep, 0, 0.02, z - depth / 2 + 0.03, 0.01); // fondo
    for (const side of [-1, 1]) kit.rbox(t, H, depth, c.main, side * (W / 2 - t / 2), 0, z, 0.025); // fianchi
    kit.rbox(W + 0.04, t, depth + 0.04, c.main, 0, H - t, z + 0.01, 0.03); // cappello sporgente
    kit.rbox(W, 0.12, depth, c.dark, 0, 0, z, 0.025); // zoccolo
    const shelves = [0.12, 0.68, 1.24];
    for (const y of shelves.slice(1)) kit.rbox(W - t * 2, 0.05, depth - 0.04, c.light, 0, y, z, 0.015);

    // Libri: altezze e colori "casuali" ma sempre uguali, qualcuno inclinato.
    let seed = 7;
    const rand = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };
    const inner = W - t * 2 - 0.04;
    const bookD = depth - 0.14;
    shelves.forEach((y, row) => {
      const baseY = row === 0 ? y : y + 0.05;
      let x = -inner / 2;
      const end = inner / 2 - (0.2 + rand() * 0.25); // lascia spazio in fondo
      while (x < end) {
        const bw = 0.06 + rand() * 0.06;
        const bh = 0.3 + rand() * 0.16;
        const col = paletteHex(BOOKS[Math.floor(rand() * BOOKS.length)]);
        kit.rbox(bw, bh, bookD, col, x + bw / 2, baseY, z + 0.03, 0.012);
        x += bw + 0.008;
      }
      // Nello spazio rimasto: un libro appoggiato storto, o una pila sdraiata.
      if (row === 1) {
        const lean = kit.rbox(0.08, 0.4, bookD, paletteHex('limone'), x + 0.12, baseY, z + 0.03, 0.012);
        lean.rotation.z = -0.35;
      } else {
        for (let k = 0; k < 3; k++) {
          const col = paletteHex(BOOKS[(row * 3 + k) % BOOKS.length]);
          kit.rbox(0.26 - k * 0.03, 0.05, bookD - 0.04, col, (end + inner / 2) / 2 + 0.04, baseY + k * 0.05, z + 0.03, 0.01);
        }
      }
    });
    // Sul cappello: un vasetto con una piantina.
    const topY = H;
    kit.cylinder(0.08, 0.06, 0.14, NEUTRALS.pot, W / 2 - 0.22, topY, z, 8);
    for (let i = 0; i < 4; i++) kit.leaf(0.2, 0.09, paletteHex('salvia'), W / 2 - 0.22, topY + 0.12, z, 0.6, i * 1.6);
  },
};

export const tavolo = simpleBase('tavolo', 'Tavolo', 'Soggiorno', 2, 2, DRAW.table);
export const sedia = simpleBase('sedia', 'Sedia', 'Soggiorno', 1, 1, DRAW.chair);
export const pianta = simpleBase('pianta', 'Pianta', 'Decorazioni', 1, 1, DRAW.plant);
export const libreria = simpleBase('libreria', 'Libreria', 'Soggiorno', 2, 1, DRAW.bookshelf);
