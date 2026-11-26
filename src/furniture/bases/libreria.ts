// Base "Libreria": larghezza, altezza, contenuto, ante in basso.
// Colori: "mobile" = fianchi, cappello, zoccolo e ante; "interno" = fondo e
// ripiani (un interno di un altro colore è un classico delle librerie).
// Appoggiata sul lato posteriore della cella, contro la parete.
import { cabinetBase, cabinetTop, front, handle, slab } from '../parts';
import { seeded, shelfOfBooks, shelfOfObjects, sprig } from '../decor';
import { NEUTRALS } from '../../palette';
import { MARGIN } from '../kit';
import type { BaseDef } from '../types';

/** Altezza totale e numero di vani per ogni altezza. */
const HEIGHTS: Record<string, { h: number; rows: number }> = {
  bassa: { h: 0.95, rows: 2 },
  media: { h: 1.4, rows: 3 },
  alta: { h: 1.85, rows: 3 },
};

export const libreria: BaseDef = {
  id: 'libreria',
  name: 'Libreria',
  category: 'Contenitori',
  styled: true,
  colorSlots: [
    { id: 'fabric', label: 'Mobile' },
    { id: 'frame', label: 'Interno' },
  ],
  slots: [
    {
      id: 'larghezza',
      label: 'Larghezza',
      default: '2',
      options: [
        { id: '1', label: 'Stretta 1x1' },
        { id: '2', label: 'Larga 2x1' },
      ],
    },
    {
      id: 'altezza',
      label: 'Altezza',
      default: 'alta',
      options: [
        { id: 'bassa', label: 'Bassa' },
        { id: 'media', label: 'Media' },
        { id: 'alta', label: 'Alta' },
      ],
    },
    {
      id: 'contenuto',
      label: 'Contenuto',
      default: 'libri',
      options: [
        { id: 'libri', label: 'Libri' },
        { id: 'oggetti', label: 'Oggetti' },
        { id: 'misto', label: 'Misto' },
        { id: 'vuota', label: 'Vuota' },
      ],
    },
    {
      id: 'ante',
      label: 'Ante',
      default: 'nessuna',
      options: [
        { id: 'nessuna', label: 'Nessuna' },
        { id: 'basse', label: 'In basso' },
      ],
    },
  ],

  footprint(o) {
    const w = Number(o.larghezza);
    return { width: w, depth: 1, cells: Array.from({ length: w }, (_, x) => ({ x, z: 0 })) };
  },

  build({ kit, style: s, fabric, frame, options: o, width }) {
    const W = width - MARGIN * 2;
    const D = 1 - MARGIN * 2;
    const depth = 0.5;
    const z = -D / 2 + depth / 2;
    const zFace = z + depth / 2;
    const { h: H, rows } = HEIGHTS[o.altezza];
    const t = 0.06; // spessore dei fianchi

    const y0 = cabinetBase(kit, s, s.leg === 'stick' ? 'gambe' : 'zoccolo', W, depth, z, fabric.dark);
    const topY = H - (s.finials ? 0.08 : 0.04);
    for (const side of [-1, 1]) slab(kit, s, t, topY - y0, depth, fabric.main, side * (W / 2 - t / 2), y0, z); // fianchi
    cabinetTop(kit, s, W, depth, topY, z, fabric);
    kit.rbox(W - t * 2 + 0.01, topY - y0, 0.03, frame.deep, 0, y0, z - depth / 2 + 0.02, 0.005); // fondo
    slab(kit, s, W - t * 2, 0.05, depth - 0.02, frame.light, 0, y0, z); // piano più basso

    // Ripiani: dividono l'interno in vani uguali.
    const inner = W - t * 2;
    const yb = y0 + 0.05;
    const comp = (topY - yb) / rows;
    for (let i = 1; i < rows; i++) slab(kit, s, inner, 0.04, depth - 0.04, frame.light, 0, yb + comp * i - 0.02, z);

    // Contenuto, vano per vano (dal basso). "Misto" alterna libri e oggetti.
    const rand = seeded(7);
    const bookD = depth - 0.14;
    const x0 = -inner / 2 + 0.02;
    const x1 = inner / 2 - 0.02;
    for (let r = 0; r < rows; r++) {
      const floor = yb + comp * r + (r > 0 ? 0.02 : 0);
      const maxH = comp - 0.08;
      if (r === 0 && o.ante === 'basse') {
        const doors = width > 1 ? 2 : 1;
        const dw = (inner - 0.01 * (doors + 1)) / doors;
        for (let i = 0; i < doors; i++) {
          const dx = -inner / 2 + 0.01 + dw / 2 + i * (dw + 0.01);
          front(kit, s, dw, comp - 0.03, fabric, dx, yb + 0.005, zFace - 0.025);
          const hx = doors === 1 ? dx + dw / 2 - 0.07 : dx + (i === 0 ? 1 : -1) * (dw / 2 - 0.07);
          handle(kit, s, hx, yb + comp * 0.55, zFace - 0.025, frame.deep, true);
        }
        continue;
      }
      const books = o.contenuto === 'libri' || (o.contenuto === 'misto' && r % 2 === 0);
      if (o.contenuto === 'vuota') continue;
      if (books) shelfOfBooks(kit, x0, x1, floor, z + 0.03, bookD, maxH, rand, r);
      else shelfOfObjects(kit, x0, x1, floor, z + 0.03, maxH, rand);
    }

    // In cima: un vasetto con una piantina.
    if (o.contenuto !== 'vuota') sprig(kit, W / 2 - 0.22, H, z, NEUTRALS.pot, 0.95);
  },
};
