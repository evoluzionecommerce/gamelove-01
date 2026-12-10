// Base "Postazione PC": scrivania con il computer. Monitor (uno, due o largo),
// computer (fisso a terra, fisso sul piano o portatile), accessori, gambe.
// Colori: "piano" = il piano; "struttura" = gambe e fianchi (e la luce del PC
// moderno prende le tinte del piano).
// Il portatile vero, da spostare da solo, arriva con gli Strati (Fase 5m):
// qui è un decoro fisso sulla scrivania.
import { NEUTRALS, tonesOf } from '../../palette';
import { tableLamp } from '../decor';
import { MARGIN } from '../kit';
import { slab, tableSupport, type SupportKind } from '../parts';
import { keyboard, laptop, monitor, tower } from '../tech';
import type { BaseDef } from '../types';

const HEIGHT = 0.76;

export const pc: BaseDef = {
  id: 'pc',
  name: 'Postazione PC',
  styled: true,
  colorSlots: [
    { id: 'fabric', label: 'Piano' },
    { id: 'frame', label: 'Struttura' },
  ],
  slots: [
    {
      id: 'monitor',
      label: 'Monitor',
      default: 'uno',
      options: [
        { id: 'uno', label: 'Uno' },
        { id: 'due', label: 'Due' },
        { id: 'largo', label: 'Largo' },
      ],
    },
    {
      id: 'computer',
      label: 'Computer',
      default: 'terra',
      options: [
        { id: 'terra', label: 'Fisso a terra' },
        { id: 'piano', label: 'Fisso sul piano' },
        { id: 'portatile', label: 'Portatile' },
      ],
    },
    {
      id: 'accessori',
      label: 'Accessori',
      default: 'casse',
      options: [
        { id: 'essenziali', label: 'Tastiera e mouse' },
        { id: 'casse', label: 'Con casse' },
        { id: 'lampada', label: 'Con lampada' },
      ],
    },
    {
      id: 'gambe',
      label: 'Gambe',
      default: 'pannelli',
      options: [
        { id: 'quattro', label: 'Quattro gambe' },
        { id: 'pannelli', label: 'Fianchi pieni' },
        { id: 'cavalletto', label: 'Cavalletti' },
      ],
    },
  ],

  footprint: () => ({ width: 2, depth: 1, cells: [{ x: 0, z: 0 }, { x: 1, z: 0 }] }),

  build({ kit, style: s, fabric, frame, options: o, width }) {
    const W = width - MARGIN * 2;
    const d = 0.74;
    const z = -(1 - MARGIN * 2) / 2 + d / 2;
    const topT = 0.05;
    const legH = HEIGHT - topT;
    const top = HEIGHT;
    const backZ = z - d / 2 + 0.17;
    const light = tonesOf(s.finials ? 'verde~1' : 'viola~1');

    slab(kit, s, W, topT, d, fabric.main, 0, legH, z);
    if (s.finials) slab(kit, s, W - 0.04, 0.035, d - 0.04, fabric.dark, 0, legH - 0.035, z);
    tableSupport(kit, s, o.gambe as SupportKind, W, d, legH - 0.01, frame, { inset: 0.07, cz: z });

    // Monitor: uno al centro, due girati un po' verso il centro, oppure uno largo.
    if (o.monitor === 'due') {
      for (const sx of [-1, 1]) monitor(kit, s, 0.5, sx * 0.29, top, backZ, -sx * 0.3);
    } else monitor(kit, s, o.monitor === 'largo' ? 0.92 : 0.56, 0, top, backZ);

    // Tastiera e mouse davanti (con il portatile, il portatile al posto della tastiera).
    const frontZ = z + d / 2 - 0.2;
    if (o.computer === 'portatile') laptop(kit, s, -0.05, top, frontZ, 0);
    else keyboard(kit, s, -0.05, top, frontZ);

    // Il computer fisso: sotto, a destra (a terra) o sul piano.
    if (o.computer === 'terra') tower(kit, s, W / 2 - 0.2, 0, z + 0.02, light);
    else if (o.computer === 'piano') tower(kit, s, W / 2 - 0.16, top, backZ - 0.02, light);

    // Accessori ai lati del monitor.
    const side = W / 2 - (o.computer === 'piano' ? 0.42 : 0.16);
    if (o.accessori === 'casse') {
      for (const sx of [-1, 1]) {
        const x = sx === 1 ? side : -(W / 2 - 0.16);
        kit.rbox(0.12, 0.2, 0.13, s.finials ? NEUTRALS.fabric : tonesOf('neutro').deep, x, top, backZ + 0.02, 0.02);
        kit.roll(0.035, 0.012, tonesOf('neutro').dark, x, top + 0.12, backZ + 0.09, 'z', 14);
      }
    } else if (o.accessori === 'lampada') tableLamp(kit, s, -(W / 2 - 0.2), top, backZ, frame, 0.46);
  },
};

