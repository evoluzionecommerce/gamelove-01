// Base "Cassettiera": larghezza, cassetti, base, cosa c'è sopra.
// Colori: "frontali" = i cassetti; "struttura" = corpo, piano, base.
// Appoggiata sul lato posteriore della cella, contro la parete (come il comodino).
import { NEUTRALS } from '../../palette';
import { bookStack, seeded, sprig, tableLamp } from '../decor';
import { MARGIN } from '../kit';
import { cabinetBase, cabinetTop, front, handle, slab } from '../parts';
import type { BaseDef } from '../types';

export const cassettiera: BaseDef = {
  id: 'cassettiera',
  name: 'Cassettiera',
  styled: true,
  colorSlots: [
    { id: 'fabric', label: 'Frontali' },
    { id: 'frame', label: 'Struttura' },
  ],
  slots: [
    {
      id: 'larghezza',
      label: 'Larghezza',
      default: '1',
      options: [
        { id: '1', label: 'Alta e stretta' },
        { id: '2', label: 'Bassa e larga' },
      ],
    },
    {
      id: 'cassetti',
      label: 'Cassetti',
      default: 'quattro',
      options: [
        { id: 'tre', label: '3 cassetti' },
        { id: 'quattro', label: '4 cassetti' },
        { id: 'cinque', label: '5 cassetti' },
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
      default: 'pianta',
      options: [
        { id: 'nulla', label: 'Niente' },
        { id: 'lampada', label: 'Lampada' },
        { id: 'pianta', label: 'Piantina' },
        { id: 'libri', label: 'Libri' },
      ],
    },
  ],

  footprint(o) {
    const w = Number(o.larghezza);
    return { width: w, depth: 1, cells: Array.from({ length: w }, (_, x) => ({ x, z: 0 })) };
  },

  build({ kit, style: s, fabric, frame, options: o, width }) {
    const wide = width > 1;
    const w = wide ? width - MARGIN * 2 - 0.16 : 0.72;
    const d = 0.46;
    const z = -0.43 + d / 2;
    const zFace = z + d / 2;
    const H = wide ? 0.86 : 1.12;

    const y0 = cabinetBase(kit, s, o.base as 'gambe' | 'zoccolo', w, d, z, frame.dark, 1.2);
    const topY = H - (s.finials ? 0.08 : 0.04);
    slab(kit, s, w, topY - y0, d, frame.main, 0, y0, z);
    const top = cabinetTop(kit, s, w, d, topY, z, frame);
    kit.shadow(w, d, 0, z);

    // Cassetti: dal basso in alto, i più bassi un po' più alti. Con "5" sulla
    // cassettiera larga, quello in cima è diviso in due.
    const n = { tre: 3, quattro: 4, cinque: 5 }[o.cassetti] ?? 4;
    const rows = wide && n === 5 ? 4 : n;
    const gap = 0.018;
    const fh = topY - y0 - 0.05;
    const weights = Array.from({ length: rows }, (_, i) => 1.15 - (i / Math.max(1, rows - 1)) * 0.3);
    const total = weights.reduce((a, b) => a + b, 0);
    let y = y0 + 0.025;
    weights.forEach((k, i) => {
      const dh = ((fh - gap * (rows - 1)) * k) / total;
      const split = wide && n === 5 && i === rows - 1;
      const cols = split ? [-1, 1] : [0];
      const fw = split ? (w - 0.06 - gap) / 2 : w - 0.06;
      for (const c of cols) {
        const fx = c * (fw / 2 + gap / 2);
        front(kit, s, fw, dh, fabric, fx, y, zFace);
        if (wide && !split && !s.finials) handle(kit, s, fx, y + dh * 0.6, zFace, frame.deep);
        else if (wide && !split) for (const hx of [-1, 1]) handle(kit, s, fx + hx * fw * 0.28, y + dh * 0.55, zFace, frame.deep);
        else handle(kit, s, fx, y + dh * 0.6, zFace, frame.deep);
      }
      y += dh + gap;
    });

    // Sopra.
    const side = wide ? w / 2 - 0.25 : 0.12;
    if (o.sopra === 'lampada') tableLamp(kit, s, -side, top, z, fabric);
    else if (o.sopra === 'pianta') sprig(kit, side * (wide ? 1 : -1), top, z + 0.02, NEUTRALS.pot, 1.1);
    else if (o.sopra === 'libri') bookStack(kit, 0, top, z + 0.02, 0.28, 0.22, 3, seeded(14));
    if (wide && o.sopra === 'lampada') bookStack(kit, side, top, z + 0.02, 0.26, 0.2, 2, seeded(6));
  },
};
