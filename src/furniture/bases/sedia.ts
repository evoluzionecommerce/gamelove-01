// Base "Sedia": schienale, seduta, braccioli.
// Regola dei colori: le superfici (seduta, listelli, pannello, traverso
// dello schienale) prendono il colore "seduta"; gambe, montanti e braccioli
// il colore "struttura".
import { MARGIN } from '../kit';
import { fourLegs, pad, slab, upholstery } from '../parts';
import type { BaseDef } from '../types';

export const sedia: BaseDef = {
  id: 'sedia',
  name: 'Sedia',
  category: 'Sedute',
  styled: true,
  colorSlots: [
    { id: 'fabric', label: 'Seduta' },
    { id: 'frame', label: 'Struttura' },
  ],
  slots: [
    {
      id: 'schienale',
      label: 'Schienale',
      default: 'listelli',
      options: [
        { id: 'listelli', label: 'A listelli' },
        { id: 'pieno', label: 'Pieno' },
        { id: 'basso', label: 'Basso' },
        { id: 'nessuno', label: 'Sgabello' },
      ],
    },
    {
      id: 'seduta',
      label: 'Seduta',
      default: 'cuscino',
      options: [
        { id: 'legno', label: 'Liscia' },
        { id: 'cuscino', label: 'Con cuscino' },
        { id: 'imbottita', label: 'Imbottita' },
      ],
    },
    {
      id: 'braccioli',
      label: 'Braccioli',
      default: 'no',
      options: [
        { id: 'no', label: 'Senza' },
        { id: 'si', label: 'Con braccioli' },
      ],
    },
  ],

  footprint: () => ({ width: 1, depth: 1, cells: [{ x: 0, z: 0 }] }),

  build({ kit, style: s, fabric, frame, options: o }) {
    const arms = o.braccioli === 'si';
    const seatW = Math.min(1 - MARGIN * 2, arms ? 0.72 : 0.64);
    const seatD = 0.6;
    const seatY = 0.42; // quota della tavola della seduta
    const post = 0.065; // montanti dello schienale

    fourLegs(kit, s, seatW, seatD, 0.07, seatY, frame.deep, 0, 0, 1.25);
    // Classico: traversi bassi tra le gambe, come nelle sedie di una volta.
    if (s.finials) {
      for (const sx of [-1, 1]) slab(kit, s, 0.04, 0.04, seatD - 0.14, frame.dark, sx * (seatW / 2 - 0.07), 0.14, 0);
      slab(kit, s, seatW - 0.14, 0.04, 0.04, frame.dark, 0, 0.18, 0);
    }

    // Seduta.
    let seatTop = seatY + 0.07;
    if (o.seduta === 'imbottita') {
      slab(kit, s, seatW, 0.05, seatD, frame.main, 0, seatY, 0);
      pad(kit, s, seatW + 0.01, 0.11, seatD + 0.01, fabric.main, 0, seatY + 0.04, 0.005);
      if (s.tufted) kit.ball(0.02, fabric.deep, 0, seatY + 0.15, 0.03, 6);
      seatTop = seatY + 0.15;
    } else {
      slab(kit, s, seatW, 0.07, seatD, fabric.main, 0, seatY, 0);
      if (o.seduta === 'cuscino') {
        pad(kit, s, seatW - 0.1, 0.05, seatD - 0.12, fabric.light, 0, seatTop, 0.03);
        if (s.tufted) kit.ball(0.018, fabric.deep, 0, seatTop + 0.05, 0.03, 6);
      }
    }

    // Schienale (anche solo due montanti corti se c'è uno sgabello con braccioli).
    const backZ = -seatD / 2 + 0.05;
    const backH = o.schienale === 'basso' ? 0.32 : o.schienale === 'nessuno' ? (arms ? 0.24 : 0) : 0.58;
    if (backH > 0) {
      for (const sx of [-1, 1]) {
        const px = sx * (seatW / 2 - post);
        slab(kit, s, post, backH + 0.07, post, frame.deep, px, seatY, backZ);
        if (s.finials && o.schienale !== 'nessuno') kit.ball(0.04, frame.dark, px, seatY + backH + 0.1, backZ);
      }
    }
    const inner = seatW - post * 4; // spazio tra i montanti
    if (o.schienale === 'listelli') {
      for (let i = 0; i < 3; i++) slab(kit, s, 0.06, backH - 0.16, 0.04, fabric.dark, -inner / 2 + 0.03 + ((inner - 0.06) / 2) * i, seatY + 0.1, backZ);
      slab(kit, s, seatW - post, 0.13, 0.08, fabric.main, 0, seatY + backH - 0.04, backZ);
    } else if (o.schienale === 'pieno') {
      if (o.seduta === 'imbottita') upholstery(kit, s, seatW - post * 2, backH - 0.08, 0.08, fabric, 0, seatTop + 0.02, backZ + 0.01);
      else {
        slab(kit, s, seatW - post * 2, backH - 0.1, 0.05, fabric.main, 0, seatY + 0.14, backZ);
        if (s.finials) slab(kit, s, seatW - post * 2 - 0.12, backH - 0.24, 0.02, fabric.light, 0, seatY + 0.21, backZ + 0.03);
      }
    } else if (o.schienale === 'basso') {
      slab(kit, s, seatW - post, 0.16, 0.06, fabric.main, 0, seatY + backH - 0.06, backZ); // fascia curva
    }

    // Braccioli: un montante davanti e il poggiabraccio fino allo schienale.
    if (arms) {
      const armY = seatY + 0.28;
      for (const sx of [-1, 1]) {
        const ax = sx * (seatW / 2 - post / 2);
        slab(kit, s, 0.05, armY - seatY, 0.05, frame.deep, ax, seatY, seatD / 2 - 0.06);
        slab(kit, s, 0.075, 0.045, seatD - 0.02, frame.main, ax, armY, 0.0);
        if (s.finials) kit.ball(0.035, frame.dark, ax, armY + 0.04, seatD / 2 - 0.02);
      }
    }
  },
};
