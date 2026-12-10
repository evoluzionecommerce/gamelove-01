// Base "Panca": schienale, cosa c'è sotto, cuscino.
// Colori: "cuscino" = la parte morbida; "struttura" = seduta, gambe, schienale, cassone.
// Lunga due celle: va bene contro un muro, ai piedi del letto, all'ingresso
// o al tavolo della cucina.
import { MARGIN } from '../kit';
import { NEUTRALS, paletteHex, type Tones } from '../../palette';
import { fourLegs, front, handle, pad, pillow, slab } from '../parts';
import type { BaseDef } from '../types';

export const panca: BaseDef = {
  id: 'panca',
  name: 'Panca',
  styled: true,
  colorSlots: [
    { id: 'fabric', label: 'Cuscino' },
    { id: 'frame', label: 'Struttura' },
  ],
  slots: [
    {
      id: 'schienale',
      label: 'Schienale',
      default: 'no',
      options: [
        { id: 'no', label: 'Senza' },
        { id: 'si', label: 'Con schienale' },
      ],
    },
    {
      id: 'sotto',
      label: 'Sotto',
      default: 'gambe',
      options: [
        { id: 'gambe', label: 'Solo gambe' },
        { id: 'contenitore', label: 'Contenitore' },
        { id: 'cesti', label: 'Ripiano con cesti' },
      ],
    },
    {
      id: 'cuscino',
      label: 'Cuscino',
      default: 'lungo',
      options: [
        { id: 'nessuno', label: 'Nessuno' },
        { id: 'lungo', label: 'Lungo' },
        { id: 'cuscini', label: 'Con cuscini' },
      ],
    },
  ],

  footprint: () => ({ width: 2, depth: 1, cells: [{ x: 0, z: 0 }, { x: 1, z: 0 }] }),

  build({ kit, style: s, fabric, frame, options: o, width }) {
    const W = width - MARGIN * 2 - 0.08;
    const D = 0.48;
    const back = o.schienale === 'si';
    const z = back ? -0.5 + MARGIN + D / 2 : 0;
    const seatY = 0.44; // quota della tavola della seduta (sopra)
    const boardT = 0.06;
    const legH = seatY - boardT;

    if (o.sotto === 'contenitore') {
      // Cassone pieno con due ante (o due cassetti nel classico).
      const y0 = s.finials ? 0.06 : 0.03;
      if (s.finials) for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.ball(0.04, frame.deep, sx * (W / 2 - 0.06), 0.04, z + sz * (D / 2 - 0.06));
      else slab(kit, s, W - 0.06, y0, D - 0.06, frame.deep, 0, 0, z);
      slab(kit, s, W, legH - y0, D, frame.main, 0, y0, z);
      const fronts: Tones = { ...frame, main: frame.light, light: frame.pale };
      const fw = W / 2 - 0.06;
      for (const sx of [-1, 1]) {
        const fx = sx * (W / 4);
        front(kit, s, fw, legH - y0 - 0.06, fronts, fx, y0 + 0.03, z + D / 2);
        handle(kit, s, fx - sx * (fw / 2 - 0.08), y0 + (legH - y0) * 0.6, z + D / 2, frame.deep, true);
      }
    } else {
      fourLegs(kit, s, W, D, 0.06, legH, frame.deep, 0, z, 1.3);
      if (o.sotto === 'cesti') {
        // Ripiano basso con due cesti di vimini (colore fisso).
        slab(kit, s, W - 0.1, 0.035, D - 0.08, frame.main, 0, 0.1, z);
        const wicker = NEUTRALS.wood;
        for (const sx of [-1, 1]) {
          const bx = sx * (W / 4);
          kit.rbox(W / 2 - 0.2, 0.18, D - 0.16, wicker, bx, 0.135, z, 0.03);
          kit.rbox(W / 2 - 0.2, 0.025, D - 0.15, paletteHex('arancione~0'), bx, 0.27, z, 0.01);
        }
      } else if (s.finials) {
        // Classico: traversi tra le gambe.
        slab(kit, s, W - 0.14, 0.04, 0.04, frame.dark, 0, 0.14, z);
        for (const sx of [-1, 1]) slab(kit, s, 0.04, 0.04, D - 0.14, frame.dark, sx * (W / 2 - 0.08), 0.14, z);
      } else {
        // Moderno: una fascia sotto la seduta.
        slab(kit, s, W - 0.1, 0.06, D - 0.1, frame.dark, 0, legH - 0.06, z);
      }
    }
    slab(kit, s, W, boardT, D, frame.main, 0, legH, z);
    let top = seatY;

    // Cuscino.
    if (o.cuscino !== 'nessuno') {
      const t = o.cuscino === 'lungo' ? 0.09 : 0.06;
      pad(kit, s, W - 0.06, t, D - 0.04, fabric.main, 0, seatY, z + 0.01);
      if (s.tufted) for (let i = -2; i <= 2; i++) kit.ball(0.02, fabric.deep, (i * (W - 0.2)) / 5, seatY + t, z + 0.01, 6);
      top = seatY + t;
    }

    // Schienale: montanti alle estremità e uno schienale basso.
    const zBack = z - D / 2 + 0.03;
    if (back) {
      const backH = 0.42;
      for (const sx of [-1, 1]) {
        const px = sx * (W / 2 - 0.035);
        slab(kit, s, 0.06, backH, 0.06, frame.deep, px, seatY, zBack);
        if (s.finials) kit.ball(0.04, frame.dark, px, seatY + backH + 0.03, zBack);
      }
      if (s.finials) {
        // Classico: traverso in alto e colonnine tornite sotto.
        slab(kit, s, W - 0.06, 0.09, 0.06, frame.main, 0, seatY + backH - 0.09, zBack);
        const n = Math.round(W / 0.16);
        for (let i = 1; i < n; i++) kit.cylinder(0.018, 0.018, backH - 0.12, frame.dark, -W / 2 + (W / n) * i, seatY + 0.03, zBack, 8);
      } else {
        slab(kit, s, W - 0.06, 0.2, 0.05, frame.main, 0, seatY + backH - 0.22, zBack);
      }
    }

    // Cuscini decorativi: appoggiati allo schienale, o sdraiati alle estremità.
    if (o.cuscino === 'cuscini') {
      for (const sx of [-1, 1]) {
        if (back) pillow(kit, s, 0.34, fabric.light, fabric.deep, sx * (W / 2 - 0.3), top + 0.17, zBack + 0.13, 0.3, -sx * 0.15);
        else pillow(kit, s, 0.32, fabric.light, fabric.deep, sx * (W / 2 - 0.25), top + 0.07, z, 1.35, sx * 0.3);
      }
    }
  },
};
