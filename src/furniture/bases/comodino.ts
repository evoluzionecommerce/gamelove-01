// Base "Comodino": frontale, base, cosa c'è sopra.
// Colori: "frontali" = cassetti e anta; "struttura" = corpo, piano, gambe.
// Appoggiato sul lato posteriore della cella (accanto alla testata del letto).
import { tonesOf } from '../../palette';
import { alarmClock, bookStack, seeded, tableLamp } from '../decor';
import { cabinetBase, cabinetTop, front, handle, slab } from '../parts';
import { smartSpeaker } from '../tech';
import type { BaseDef } from '../types';

export const comodino: BaseDef = {
  id: 'comodino',
  name: 'Comodino',
  category: 'Dormire',
  styled: true,
  colorSlots: [
    { id: 'fabric', label: 'Frontali' },
    { id: 'frame', label: 'Struttura' },
  ],
  slots: [
    {
      id: 'frontale',
      label: 'Frontale',
      default: 'due',
      options: [
        { id: 'uno', label: '1 cassetto' },
        { id: 'due', label: '2 cassetti' },
        { id: 'anta', label: 'Anta' },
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
      default: 'lampada',
      options: [
        { id: 'nulla', label: 'Niente' },
        { id: 'lampada', label: 'Lampada' },
        { id: 'libri', label: 'Libri' },
        { id: 'sveglia', label: 'Sveglia' },
        { id: 'altoparlante', label: 'Altoparlante smart' },
      ],
    },
  ],

  footprint: () => ({ width: 1, depth: 1, cells: [{ x: 0, z: 0 }] }),

  build({ kit, style: s, fabric, frame, options: o }) {
    const w = 0.56;
    const d = 0.44;
    const z = -0.43 + d / 2;
    const zFace = z + d / 2;
    const H = 0.6;

    const y0 = cabinetBase(kit, s, o.base as 'gambe' | 'zoccolo', w, d, z, frame.dark, 1.5);
    const topY = H - (s.finials ? 0.08 : 0.04);
    // Corpo a "scatola" aperta davanti: fianchi, fondo e schienale (si vede nei vani aperti).
    const t = 0.04;
    for (const sx of [-1, 1]) slab(kit, s, t, topY - y0, d, frame.main, sx * (w / 2 - t / 2), y0, z);
    slab(kit, s, w - t * 2, 0.03, d, frame.main, 0, y0, z);
    kit.rbox(w - t * 2, topY - y0, 0.02, frame.deep, 0, y0, z - d / 2 + 0.01, 0.004);
    const top = cabinetTop(kit, s, w, d, topY, z, frame);
    kit.shadow(w, d, 0, z);

    // Frontale: copre la faccia da y0 a topY lasciando un bordino.
    const fw = w - 0.06;
    const fy0 = y0 + 0.03;
    const fh = topY - y0 - 0.05;
    const shelf = (y: number) => slab(kit, s, w - t * 2, 0.03, d - 0.02, frame.main, 0, y, z); // ripiano interno
    if (o.frontale === 'due') {
      const dh = (fh - 0.02) / 2;
      for (let i = 0; i < 2; i++) {
        const y = fy0 + i * (dh + 0.02);
        front(kit, s, fw, dh, fabric, 0, y, zFace);
        handle(kit, s, 0, y + dh / 2, zFace, frame.deep);
      }
    } else if (o.frontale === 'uno') {
      // Un cassetto in alto e un vano aperto sotto.
      const dh = fh * 0.42;
      front(kit, s, fw, dh, fabric, 0, fy0 + fh - dh, zFace);
      handle(kit, s, 0, fy0 + fh - dh / 2, zFace, frame.deep);
      shelf(fy0 + fh - dh - 0.03);
    } else if (o.frontale === 'anta') {
      front(kit, s, fw, fh, fabric, 0, fy0, zFace);
      handle(kit, s, fw / 2 - 0.07, fy0 + fh * 0.6, zFace, frame.deep, true);
    } else {
      // A giorno: due vani aperti; in quello basso una pila di libri.
      shelf(fy0 + fh / 2);
      bookStack(kit, -0.04, y0 + 0.03, z + 0.03, 0.26, 0.2, 2, seeded(3));
    }

    // Sopra.
    if (o.sopra === 'lampada') tableLamp(kit, s, -0.06, top, z, fabric);
    else if (o.sopra === 'libri') bookStack(kit, 0, top, z + 0.02, 0.28, 0.22, 3, seeded(11));
    else if (o.sopra === 'sveglia') alarmClock(kit, 0.05, top, z + 0.06, tonesOf('cielo'));
    else if (o.sopra === 'altoparlante') smartSpeaker(kit, s, 0.06, top, z + 0.02, tonesOf('ardesia'));
  },
};
