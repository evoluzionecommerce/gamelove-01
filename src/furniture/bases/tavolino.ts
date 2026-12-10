// Base "Tavolino" da salotto: forma, ripiano sotto, cosa c'è sopra.
// Colori: "piano" = il piano (e il ripiano); "struttura" = gambe e fascia.
// Basso (0,4): sta davanti al divano. Rettangolare occupa due celle.
import { MARGIN } from '../kit';
import { NEUTRALS, paletteHex } from '../../palette';
import { bookStack, candles, fruitBowl, seeded, sprig } from '../decor';
import { fourLegs, slab } from '../parts';
import type { BaseDef } from '../types';

const HEIGHT = 0.4;

export const tavolino: BaseDef = {
  id: 'tavolino',
  name: 'Tavolino',
  styled: true,
  colorSlots: [
    { id: 'fabric', label: 'Piano' },
    { id: 'frame', label: 'Struttura' },
  ],
  slots: [
    {
      id: 'forma',
      label: 'Forma',
      default: 'rettangolare',
      options: [
        { id: 'rettangolare', label: 'Rettangolare' },
        { id: 'quadrato', label: 'Quadrato' },
        { id: 'tondo', label: 'Tondo' },
      ],
    },
    {
      id: 'ripiano',
      label: 'Ripiano sotto',
      default: 'si',
      options: [
        { id: 'no', label: 'No' },
        { id: 'si', label: 'Sì' },
      ],
    },
    {
      id: 'sopra',
      label: 'Sopra',
      default: 'libri',
      options: [
        { id: 'nulla', label: 'Niente' },
        { id: 'libri', label: 'Libri' },
        { id: 'vaso', label: 'Vasetto' },
        { id: 'frutta', label: 'Frutta' },
        { id: 'candele', label: 'Candele' },
      ],
    },
  ],

  footprint(o) {
    return o.forma === 'rettangolare'
      ? { width: 2, depth: 1, cells: [{ x: 0, z: 0 }, { x: 1, z: 0 }] }
      : { width: 1, depth: 1, cells: [{ x: 0, z: 0 }] };
  },

  build({ kit, style: s, fabric, frame, options: o, width }) {
    const round = o.forma === 'tondo';
    const W = width - MARGIN * 2 - (width > 1 ? 0.3 : 0.12);
    const D = width > 1 ? 0.66 : W;
    const topT = s.finials ? 0.05 : 0.04;
    const legH = HEIGHT - topT;
    const inset = round ? W * 0.2 : 0.06;

    // Piano.
    if (round) {
      kit.cylinder(W / 2, W / 2, topT, fabric.main, 0, legH, 0, 24);
      if (s.finials) kit.cylinder(W / 2 - 0.02, W / 2 - 0.04, 0.03, fabric.dark, 0, legH - 0.03, 0, 24);
    } else {
      slab(kit, s, W, topT, D, fabric.main, 0, legH, 0);
      if (s.finials) slab(kit, s, W - 0.06, 0.06, D - 0.06, frame.main, 0, legH - 0.06, 0); // fascia sotto il piano
    }

    // Gambe (nel classico tornite, un po' più grosse).
    fourLegs(kit, s, W, D, inset, legH - (s.finials && !round ? 0.06 : 0), frame.deep, 0, 0, s.finials ? 1.4 : 1.2);

    // Ripiano sotto.
    if (o.ripiano === 'si') {
      const y = 0.1;
      if (round) kit.cylinder(W / 2 - inset + 0.06, W / 2 - inset + 0.06, 0.03, fabric.dark, 0, y, 0, 20);
      else slab(kit, s, W - 0.08, 0.03, D - 0.08, fabric.dark, 0, y, 0);
      if (o.sopra !== 'libri') bookStack(kit, 0.04, y + 0.03, 0.02, 0.26, 0.2, 2, seeded(21));
    }

    // Sopra.
    const top = HEIGHT;
    if (o.sopra === 'libri') bookStack(kit, -W * 0.15, top, 0, 0.3, 0.22, 3, seeded(8));
    else if (o.sopra === 'vaso') sprig(kit, 0, top, 0, paletteHex('blu~1'), 0.9);
    else if (o.sopra === 'frutta') fruitBowl(kit, 0, top, 0);
    else if (o.sopra === 'candele') candles(kit, 0, top, 0);
    if (width > 1 && o.sopra !== 'nulla' && o.sopra !== 'vaso') sprig(kit, W * 0.32, top, 0.05, NEUTRALS.pot, 0.7);
  },
};
