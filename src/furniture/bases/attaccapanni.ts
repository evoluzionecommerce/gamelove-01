// Base "Attaccapanni" (a parete): lunghezza, mensola, cosa c'è appeso.
// Colori: "giacche" = giacche e sciarpe; "struttura" = l'asse con i ganci.
// Si aggancia a una parete (regole in walls.ts) all'altezza media: sotto ci
// sta una panca o una cassettiera bassa.
import { tonesOf } from '../../palette';
import { coat, hat } from '../decor';
import { MARGIN } from '../kit';
import { WALL_FACE, shelfBracket, slab } from '../parts';
import type { BaseDef } from '../types';

const BOARD_Y = 1.5;

export const attaccapanni: BaseDef = {
  id: 'attaccapanni',
  name: 'Attaccapanni',
  styled: true,
  wall: { blocksFloor: false, bands: ['media'] },
  colorSlots: [
    { id: 'fabric', label: 'Giacche' },
    { id: 'frame', label: 'Struttura' },
  ],
  slots: [
    {
      id: 'lunghezza',
      label: 'Lunghezza',
      default: '1',
      options: [
        { id: '1', label: 'Corto' },
        { id: '2', label: 'Lungo' },
      ],
    },
    {
      id: 'mensola',
      label: 'Mensola',
      default: 'si',
      options: [
        { id: 'no', label: 'Solo ganci' },
        { id: 'si', label: 'Con mensola' },
      ],
    },
    {
      id: 'appeso',
      label: 'Appeso',
      default: 'misto',
      options: [
        { id: 'niente', label: 'Niente' },
        { id: 'giacche', label: 'Giacche' },
        { id: 'cappelli', label: 'Cappelli' },
        { id: 'misto', label: 'Giacche e cappelli' },
      ],
    },
  ],

  footprint(o) {
    const n = Number(o.lunghezza);
    return { width: n, depth: 1, cells: Array.from({ length: n }, (_, x) => ({ x, z: 0 })) };
  },

  build({ kit, style: s, fabric, frame, options: o, width }) {
    const W = width - MARGIN * 2 - 0.1;
    const boardH = s.finials ? 0.16 : 0.1;
    const t = 0.03;
    slab(kit, s, W, boardH, t, frame.main, 0, BOARD_Y, WALL_FACE + t / 2);
    if (s.finials) slab(kit, s, W - 0.06, boardH - 0.05, 0.012, frame.light, 0, BOARD_Y + 0.025, WALL_FACE + t + 0.006);
    const zf = WALL_FACE + t;

    // Ganci a passo regolare.
    const n = width > 1 ? 6 : 3;
    const step = (W - 0.2) / (n - 1);
    const hookY = BOARD_Y + boardH / 2;
    const xs = Array.from({ length: n }, (_, i) => -W / 2 + 0.1 + step * i);
    for (const x of xs) {
      if (s.finials) {
        kit.tube(0.012, frame.deep, [x, hookY, zf], [x, hookY + 0.03, zf + 0.09]);
        kit.ball(0.022, frame.deep, x, hookY + 0.035, zf + 0.095, 8);
      } else {
        kit.rbox(0.03, 0.03, 0.08, frame.deep, x, hookY - 0.015, zf + 0.04, 0.01);
        kit.rbox(0.03, 0.05, 0.02, frame.deep, x, hookY - 0.015, zf + 0.08, 0.008);
      }
    }

    // Mensola sopra, con un cappello appoggiato.
    if (o.mensola === 'si') {
      const sy = BOARD_Y + boardH + 0.14;
      const d = 0.24;
      slab(kit, s, W, 0.03, d, frame.main, 0, sy, WALL_FACE + d / 2);
      for (const sx of [-1, 1]) shelfBracket(kit, s, sx * (W / 2 - 0.12), sy, d, frame.dark);
      if (o.appeso === 'cappelli' || o.appeso === 'misto') hat(kit, W / 2 - 0.22, sy + 0.03, WALL_FACE + 0.12, tonesOf('arancione~1'));
    }

    // Appeso: le giacche e i cappelli si alternano sui ganci.
    const coats = o.appeso === 'giacche' || o.appeso === 'misto';
    const hats = o.appeso === 'cappelli' || o.appeso === 'misto';
    const colors = [fabric, tonesOf('neutro'), tonesOf('neutro~0')];
    xs.forEach((x, i) => {
      if (coats && (!hats || i % 2 === 0)) coat(kit, x, hookY + 0.03, zf + 0.09, colors[i % colors.length], 0, 0.62);
      else if (hats && i % 2 === 1) hat(kit, x, hookY - 0.05, zf + 0.12, i % 4 === 1 ? fabric : tonesOf('arancione~1'), true);
    });
  },
};
