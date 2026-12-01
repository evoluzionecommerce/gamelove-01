// Base "Pouf": forma, morbido o rigido, piedini.
// Colori: "rivestimento" = il tessuto; "dettagli" = piedini, bordi e fascia.
import { MARGIN } from '../kit';
import { leg, pad, slab } from '../parts';
import type { BaseDef } from '../types';

export const pouf: BaseDef = {
  id: 'pouf',
  name: 'Pouf',
  styled: true,
  colorSlots: [
    { id: 'fabric', label: 'Rivestimento' },
    { id: 'frame', label: 'Dettagli' },
  ],
  slots: [
    {
      id: 'forma',
      label: 'Forma',
      default: 'tondo',
      options: [
        { id: 'tondo', label: 'Tondo' },
        { id: 'quadrato', label: 'Quadrato' },
      ],
    },
    {
      id: 'tipo',
      label: 'Tipo',
      default: 'morbido',
      options: [
        { id: 'morbido', label: 'Morbido' },
        { id: 'rigido', label: 'Rigido' },
      ],
    },
    {
      id: 'piedini',
      label: 'Piedini',
      default: 'no',
      options: [
        { id: 'no', label: 'A terra' },
        { id: 'si', label: 'Con piedini' },
      ],
    },
  ],

  footprint: () => ({ width: 1, depth: 1, cells: [{ x: 0, z: 0 }] }),

  build({ kit, style: s, fabric, frame, options: o }) {
    const round = o.forma === 'tondo';
    const soft = o.tipo === 'morbido';
    const size = 1 - MARGIN * 2 - 0.22; // lato (o diametro)
    const r = size / 2;
    const feet = o.piedini === 'si';
    const y0 = feet ? 0.1 : 0;
    const H = 0.42 - y0 * 0.4;

    if (feet) {
      const k = round ? r * 0.62 : r - 0.07;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) leg(kit, s, sx * k, sz * k, y0 + 0.01, frame.deep);
    }

    if (soft) {
      // Morbido: un cuscinone gonfio, con la cupola in cima.
      const bodyH = H * 0.72;
      if (round) kit.cylinder(r, r * 0.94, bodyH, fabric.main, 0, y0, 0, 20);
      else pad(kit, s, size, bodyH, size, fabric.main, 0, y0, 0);
      const dome = round ? kit.ball(r * 0.99, fabric.light, 0, y0 + bodyH, 0, 20) : kit.rbox(size - 0.02, 0.1, size - 0.02, fabric.light, 0, y0 + bodyH - 0.05, 0, 0.05);
      if (round) dome.scale.y = (H - bodyH) / r;
      // Cucitura in mezzo (moderno) o bottoni del capitonné (classico).
      if (s.tufted) {
        kit.ball(0.024, fabric.deep, 0, y0 + H, 0, 6);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          kit.ball(0.02, fabric.deep, Math.sin(a) * r * 0.55, y0 + H - 0.03, Math.cos(a) * r * 0.55, 6);
        }
      } else if (round) kit.cylinder(r * 1.005, r * 1.005, 0.012, fabric.dark, 0, y0 + bodyH * 0.5, 0, 20);
      else slab(kit, s, size + 0.005, 0.012, size + 0.005, fabric.dark, 0, y0 + bodyH * 0.5, 0);
      return;
    }

    // Rigido: un tamburo (o cubo) pieno, con la fascia in basso e il piano imbottito.
    const band = 0.06;
    if (round) {
      kit.cylinder(r, r, band, frame.main, 0, y0, 0, 20);
      kit.cylinder(r - 0.01, r - 0.01, H - band - 0.05, fabric.main, 0, y0 + band, 0, 20);
      kit.cylinder(r, r, 0.05, fabric.light, 0, y0 + H - 0.05, 0, 20);
      if (s.finials) kit.cylinder(r + 0.008, r + 0.008, 0.016, frame.dark, 0, y0 + H - 0.06, 0, 20); // bordino
    } else {
      slab(kit, s, size, band, size, frame.main, 0, y0, 0);
      slab(kit, s, size - 0.02, H - band - 0.05, size - 0.02, fabric.main, 0, y0 + band, 0);
      pad(kit, s, size, 0.06, size, fabric.light, 0, y0 + H - 0.06, 0);
      if (s.finials) for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.ball(0.02, frame.dark, sx * (r - 0.01), y0 + H - 0.06, sz * (r - 0.01), 6);
    }
    if (s.tufted) kit.ball(0.02, fabric.deep, 0, y0 + H, 0, 6);
  },
};
