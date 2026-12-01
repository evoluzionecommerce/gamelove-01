// Base "Mobile TV": larghezza, frontale, base, cosa c'è sopra.
// Colori: "frontali" = ante e cassetti (e l'immagine della TV accesa);
// "struttura" = corpo, piano, gambe (e il legno della TV a tubo).
// Lungo e basso, appoggiato sul lato posteriore delle celle (contro il muro).
// Sopra: la TV su piedino (nel classico la TV "a tubo"), con la soundbar o
// la console, oppure niente.
import { seeded, bookStack } from '../decor';
import { cabinetBase, cabinetTop, front, handle, slab } from '../parts';
import { gameConsole, records, soundbar, standTv } from '../tech';
import type { BaseDef } from '../types';

const HEIGHT = 0.5;

export const mobiletv: BaseDef = {
  id: 'mobiletv',
  name: 'Mobile TV',
  category: 'Tecnologia',
  styled: true,
  colorSlots: [
    { id: 'fabric', label: 'Frontali' },
    { id: 'frame', label: 'Struttura' },
  ],
  slots: [
    {
      id: 'larghezza',
      label: 'Larghezza',
      default: '2',
      options: [
        { id: '2', label: 'Medio 2x1' },
        { id: '3', label: 'Lungo 3x1' },
      ],
    },
    {
      id: 'frontale',
      label: 'Frontale',
      default: 'ante',
      options: [
        { id: 'ante', label: 'Ante' },
        { id: 'cassetti', label: 'Cassetti' },
        { id: 'giorno', label: 'A giorno' },
      ],
    },
    {
      id: 'base',
      label: 'Base',
      default: 'gambe',
      options: [
        { id: 'gambe', label: 'Su gambe' },
        { id: 'zoccolo', label: 'Zoccolo' },
      ],
    },
    {
      id: 'sopra',
      label: 'Sopra',
      default: 'tv',
      options: [
        { id: 'nulla', label: 'Niente' },
        { id: 'tv', label: 'TV' },
        { id: 'soundbar', label: 'TV e soundbar' },
        { id: 'console', label: 'TV e console' },
      ],
    },
  ],

  footprint(o) {
    const w = Number(o.larghezza);
    return { width: w, depth: 1, cells: Array.from({ length: w }, (_, x) => ({ x, z: 0 })) };
  },

  build({ kit, style: s, fabric, frame, options: o, width }) {
    const W = width - 0.12;
    const d = 0.44;
    const z = -0.44 + d / 2;
    const zFace = z + d / 2;

    const y0 = cabinetBase(kit, s, o.base as 'gambe' | 'zoccolo', W, d, z, frame.dark, 1);
    const topY = HEIGHT - (s.finials ? 0.08 : 0.04);
    const t = 0.04;
    for (const sx of [-1, 1]) slab(kit, s, t, topY - y0, d, frame.main, sx * (W / 2 - t / 2), y0, z);
    slab(kit, s, W - t * 2, 0.03, d, frame.main, 0, y0, z);
    kit.rbox(W - t * 2, topY - y0, 0.02, frame.deep, 0, y0, z - d / 2 + 0.01, 0.004);
    const top = cabinetTop(kit, s, W, d, topY, z, frame);
    kit.shadow(W, d, 0, z);

    // Un vano per cella, divisi da un fianco interno.
    const n = width;
    const inner = W - t * 2;
    const cw = inner / n;
    for (let i = 1; i < n; i++) slab(kit, s, 0.03, topY - y0 - 0.03, d - 0.02, frame.main, -inner / 2 + cw * i, y0 + 0.03, z);
    const fy0 = y0 + 0.03;
    const fh = topY - y0 - 0.05;
    for (let i = 0; i < n; i++) {
      const cx = -inner / 2 + cw * (i + 0.5);
      const fw = cw - 0.03;
      if (o.frontale === 'ante') {
        front(kit, s, fw, fh, fabric, cx, fy0, zFace);
        const side = i < n / 2 ? 1 : -1;
        handle(kit, s, cx + side * (fw / 2 - 0.06), fy0 + fh * 0.55, zFace, frame.deep, true);
      } else if (o.frontale === 'cassetti') {
        const dh = (fh - 0.02) / 2;
        for (let r = 0; r < 2; r++) {
          const y = fy0 + r * (dh + 0.02);
          front(kit, s, fw, dh, fabric, cx, y, zFace);
          handle(kit, s, cx, y + dh / 2, zFace, frame.deep);
        }
      } else if (i === 0) {
        // A giorno: nel primo vano una fila di dischi, negli altri una pila di libri.
        records(kit, 'fila', cx - fw / 2 + 0.04, cx + fw / 2 - 0.04, y0 + 0.03, z + 0.02, Math.min(0.24, fh - 0.04));
      } else bookStack(kit, cx, y0 + 0.03, z + 0.02, Math.min(cw - 0.12, 0.3), 0.22, 3, seeded(7 + i));
    }

    // Sopra: la TV al centro, un po' indietro.
    if (o.sopra === 'nulla') return;
    const tvW = s.finials ? 0.7 : Math.min(W * 0.66, 1.5);
    const tvZ = z - (s.finials ? 0.02 : 0.08);
    const tvX = o.sopra === 'console' && s.finials ? -0.18 : 0;
    standTv(kit, s, tvW, tvX, top, tvZ, 'paesaggio', fabric, frame);
    if (o.sopra === 'soundbar') soundbar(kit, s, Math.min(tvW * 0.85, 1.1), 0, top, z + d / 2 - 0.07, frame);
    else if (o.sopra === 'console') {
      const cx = s.finials ? tvX + tvW / 2 + 0.22 : tvW / 2 + 0.1;
      if (s.finials || W / 2 - cx > 0.1) gameConsole(kit, s, Math.min(cx, W / 2 - 0.16), top, z + (s.finials ? -0.02 : -0.08), fabric);
    }
  },
};
