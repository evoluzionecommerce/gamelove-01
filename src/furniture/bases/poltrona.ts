// Base "Poltrona": schienale, braccioli, base, cuscino.
// È un divano da un posto: usa gli stessi pezzi (imbottitura, bracciolo,
// cuscino). Gambe e telaio prendono il colore "struttura" (e il plaid un
// suo tono chiaro), tutto il resto il "tessuto".
import { MARGIN } from '../kit';
import { arm, fourLegs, pad, pillow, slab, upholstery } from '../parts';
import type { BaseDef } from '../types';

const ARM_WIDTH: Record<string, number> = { larghi: 0.2, sottili: 0.11, nessuno: 0 };
const BACK_HEIGHT: Record<string, number> = { basso: 0.4, alto: 0.66, orecchie: 0.72 };

export const poltrona: BaseDef = {
  id: 'poltrona',
  name: 'Poltrona',
  category: 'Sedute',
  styled: true,
  colorSlots: [
    { id: 'fabric', label: 'Tessuto' },
    { id: 'frame', label: 'Struttura' },
  ],
  slots: [
    {
      id: 'schienale',
      label: 'Schienale',
      default: 'alto',
      options: [
        { id: 'basso', label: 'Basso' },
        { id: 'alto', label: 'Alto' },
        { id: 'orecchie', label: 'Con orecchie' },
      ],
    },
    {
      id: 'braccioli',
      label: 'Braccioli',
      default: 'larghi',
      options: [
        { id: 'larghi', label: 'Larghi' },
        { id: 'sottili', label: 'Sottili' },
        { id: 'nessuno', label: 'Nessuno' },
      ],
    },
    {
      id: 'base',
      label: 'Base',
      default: 'gambe',
      options: [
        { id: 'gambe', label: 'Gambe' },
        { id: 'gonna', label: 'Gonna' },
      ],
    },
    {
      id: 'cuscino',
      label: 'Extra',
      default: 'cuscino',
      options: [
        { id: 'nessuno', label: 'Niente' },
        { id: 'cuscino', label: 'Cuscino' },
        { id: 'plaid', label: 'Plaid' },
      ],
    },
  ],

  footprint: () => ({ width: 1, depth: 1, cells: [{ x: 0, z: 0 }] }),

  build({ kit, style: s, fabric, frame, options: o }) {
    const W = 1 - MARGIN * 2 - 0.04;
    const D = 1 - MARGIN * 2 - 0.04;
    const back = -D / 2;
    const armW = ARM_WIDTH[o.braccioli];
    const backH = BACK_HEIGHT[o.schienale];

    // Base: gambe con un telaio sottile, oppure una "gonna" di stoffa fino a terra.
    let baseY: number;
    if (o.base === 'gambe') {
      const legH = s.legHeight * 0.9;
      fourLegs(kit, s, W, D, 0.09, legH, frame.dark);
      slab(kit, s, W, 0.05, D, frame.main, 0, legH, 0);
      baseY = legH + 0.05;
    } else {
      pad(kit, s, W + 0.015, 0.2, D + 0.015, fabric.dark, 0, 0.005, 0);
      kit.rbox(W + 0.02, 0.025, D + 0.02, fabric.deep, 0, 0.17, 0, 0.01); // cordoncino
      baseY = 0.19;
    }
    pad(kit, s, W, 0.22, D - 0.02, fabric.main, 0, baseY, 0); // seduta

    // Schienale (capitonné nel classico) e orecchie ai lati in alto.
    const backT = 0.2;
    upholstery(kit, s, W, backH, backT, fabric, 0, baseY + 0.1, back + backT / 2 + 0.01);
    if (o.schienale === 'orecchie') {
      for (const side of [-1, 1]) {
        pad(kit, s, 0.12, 0.36, 0.34, fabric.dark, side * (W / 2 - 0.06), baseY + backH - 0.26, back + 0.27);
      }
    }

    // Braccioli.
    if (armW > 0) {
      for (const side of [-1, 1]) arm(kit, s, armW, 0.46, D, fabric.dark, side * (W / 2 - armW / 2), baseY - 0.02, 0);
    }

    // Cuscino di seduta (e di schienale nel moderno).
    const span = W - armW * 2 - 0.02;
    const seatTop = baseY + 0.22;
    const seatBack = back + backT + (s.tufted ? 0.02 : 0.13);
    const front = D / 2 - 0.03;
    pad(kit, s, span, 0.12, front - seatBack, fabric.light, 0, seatTop - 0.02, (front + seatBack) / 2);
    if (!s.tufted) {
      const bc = pad(kit, s, span, Math.min(0.42, backH - 0.08), 0.15, fabric.light, 0, seatTop + 0.04, back + backT + 0.06);
      bc.rotation.x = -0.12;
    }

    // Extra: un cuscino decorativo o un plaid piegato che scende dal davanti.
    if (o.cuscino === 'cuscino') {
      pillow(kit, s, 0.3, fabric.pale, fabric.dark, 0.04, seatTop + 0.05, seatBack + 0.1, 0.3, -0.2);
    } else if (o.cuscino === 'plaid') {
      const pw = span * 0.55;
      const px = -span / 2 + pw / 2 + 0.04;
      kit.rbox(pw, 0.03, front - seatBack - 0.05, frame.light, px, seatTop + 0.1, (front + seatBack) / 2 + 0.03, 0.012);
      kit.rbox(pw, 0.3, 0.03, frame.light, px, seatTop - 0.18, front + 0.03, 0.012);
      for (const dy of [0.06, 0.2]) kit.rbox(pw + 0.004, 0.025, 0.034, frame.dark, px, seatTop - 0.18 + dy, front + 0.03, 0.006); // righe
    }
  },
};
