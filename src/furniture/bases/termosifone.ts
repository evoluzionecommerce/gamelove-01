// Base "Termosifone" (a parete, in basso): elementi, forma, valvola, asciugamano.
// Colori: "asciugamano" = l'asciugamano appeso; "termosifone" = il corpo.
// Sta nella fascia bassa del muro (regole in walls.ts): sopra ci può stare una
// finestra, un quadro o una mensola. Lo scaldasalviette del bagno è più alto
// e prende anche la fascia media.
import { lighter, paletteHex } from '../../palette';
import { MARGIN } from '../kit';
import { WALL_FACE, slab } from '../parts';
import type { BaseDef } from '../types';

const Y0 = 0.14;

export const termosifone: BaseDef = {
  id: 'termosifone',
  name: 'Termosifone',
  styled: true,
  wall: { blocksFloor: false, bands: (o) => (o.forma === 'scaldasalviette' ? ['bassa', 'media'] : ['bassa']) },
  colorSlots: [
    { id: 'fabric', label: 'Asciugamano' },
    { id: 'frame', label: 'Termosifone' },
  ],
  slots: [
    {
      id: 'elementi',
      label: 'Elementi',
      default: '10',
      options: [
        { id: '6', label: '6 (corto)' },
        { id: '10', label: '10' },
        { id: '16', label: '16 (lungo)' },
      ],
    },
    {
      id: 'forma',
      label: 'Forma',
      default: 'colonne',
      options: [
        { id: 'colonne', label: 'A colonne' },
        { id: 'piastra', label: 'A piastra' },
        { id: 'scaldasalviette', label: 'Scaldasalviette' },
      ],
    },
    {
      id: 'valvola',
      label: 'Valvola',
      default: 'destra',
      options: [
        { id: 'sinistra', label: 'A sinistra' },
        { id: 'destra', label: 'A destra' },
      ],
    },
    {
      id: 'asciugamano',
      label: 'Asciugamano',
      default: 'no',
      options: [
        { id: 'no', label: 'No' },
        { id: 'si', label: 'Sì' },
      ],
    },
  ],

  footprint(o) {
    const n = o.elementi === '16' ? 2 : 1;
    return { width: n, depth: 1, cells: Array.from({ length: n }, (_, x) => ({ x, z: 0 })) };
  },

  build({ kit, style: s, fabric, frame, options: o, width }) {
    const count = Number(o.elementi);
    const maxW = width - MARGIN * 2 - 0.12;
    const w = Math.min(maxW, count * 0.075);
    const towel = o.forma === 'scaldasalviette';
    const H = towel ? 1.15 : 0.6;
    const side = o.valvola === 'sinistra' ? -1 : 1;
    const d = towel ? 0.05 : s.finials ? 0.16 : 0.1;
    const z = WALL_FACE + 0.04 + d / 2;
    const zf = z + d / 2;
    const c = frame;

    if (towel) {
      // Scaldasalviette: due montanti e tante barre orizzontali.
      const tw = Math.min(w, 0.6);
      for (const sx of [-1, 1]) kit.cylinder(0.022, 0.022, H, c.main, sx * (tw / 2), Y0, z, 10);
      const bars = Math.round(H / 0.09);
      for (let i = 0; i < bars; i++) kit.roll(0.012, tw, c.light, 0, Y0 + 0.06 + i * ((H - 0.1) / (bars - 1)), z, 'x', 8);
      if (s.finials) for (const sx of [-1, 1]) kit.ball(0.03, c.dark, sx * (tw / 2), Y0 + H + 0.01, z, 8);
      valve(Y0 - 0.02, side * (tw / 2));
    } else if (o.forma === 'piastra') {
      // Piastra: un pannello liscio (moderno) o con le scanalature verticali.
      slab(kit, s, w, H, d * 0.7, c.light, 0, Y0, z);
      const n = Math.round(w / 0.05);
      for (let i = 0; i < n; i++) kit.rbox(0.012, H - 0.08, 0.006, c.main, -w / 2 + (w / n) * (i + 0.5), Y0 + 0.04, z + d * 0.35, 0.003);
      slab(kit, s, w, 0.03, d * 0.75, c.main, 0, Y0 + H - 0.03, z); // la griglia in cima
      valve(Y0 + 0.08, side * (w / 2 + 0.02));
    } else {
      // A colonne: tanti elementi uno accanto all'altro, nel classico più tondi e su piedini.
      const step = w / count;
      for (let i = 0; i < count; i++) {
        const ex = -w / 2 + step * (i + 0.5);
        if (s.finials) {
          for (const dz of [-d / 4, d / 4]) kit.cylinder(step * 0.32, step * 0.32, H - 0.08, c.light, ex, Y0 + 0.04, z + dz, 10);
          kit.rbox(step * 0.86, 0.06, d, c.main, ex, Y0, z, 0.025);
          kit.rbox(step * 0.86, 0.06, d, c.main, ex, Y0 + H - 0.06, z, 0.025);
        } else {
          kit.rbox(step * 0.8, H, d, c.light, ex, Y0, z, 0.012);
        }
      }
      if (s.finials) for (const sx of [-1, 1]) kit.rbox(0.05, Y0, d * 0.7, c.dark, sx * (w / 2 - step / 2), 0, z, 0.01); // piedini
      valve(Y0 + H - 0.1, side * (w / 2 + 0.03));
    }

    // Tubi che scendono nel pavimento.
    for (const sx of [-1, 1]) kit.cylinder(0.012, 0.012, Y0 + 0.04, lighter(paletteHex('neutro'), 0.2), sx * (w / 2 - 0.02), 0, WALL_FACE + 0.03, 6);

    // Asciugamano piegato sopra (o sulle barre dello scaldasalviette).
    if (o.asciugamano === 'si') {
      const ty = towel ? Y0 + H * 0.55 : Y0 + H;
      const tw = Math.min(w * 0.6, 0.42);
      kit.rbox(tw, 0.03, d + 0.04, fabric.main, -side * w * 0.12, ty, z, 0.012);
      kit.rbox(tw, towel ? 0.3 : 0.24, 0.025, fabric.main, -side * w * 0.12, ty - (towel ? 0.27 : 0.21), zf + 0.015, 0.01);
      kit.rbox(tw, 0.03, 0.028, fabric.dark, -side * w * 0.12, ty - (towel ? 0.24 : 0.18), zf + 0.016, 0.005); // la riga
    }

    /** La valvola termostatica col pomello, sul lato scelto. */
    function valve(y: number, x: number): void {
      kit.roll(0.012, 0.06, lighter(paletteHex('neutro'), 0.4), x, y, zf - 0.03, 'z', 8);
      kit.cylinder(0.03, 0.03, 0.06, s.finials ? paletteHex('neutro~0') : lighter(paletteHex('neutro'), 0.55), x, y - 0.03, zf + 0.01, 12);
    }
  },
};
