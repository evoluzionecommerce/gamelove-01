// Base "Appendiabiti" a stelo (da terra): forma, cosa c'è appeso, piede.
// Colori: "giacche" = giacche e sciarpe; "struttura" = l'appendiabiti.
// Quello a parete è una base a sé: attaccapanni.ts.
// A stelo e ad albero sta in una cella; "a barra" (lo stender) in due.
import { paletteHex, tonesOf, type Tones } from '../../palette';
import { coat, hat } from '../decor';
import type { Kit } from '../kit';
import { MARGIN } from '../kit';
import { slab } from '../parts';
import type { StyleRules } from '../styles';
import type { BaseDef } from '../types';

const POLE_H = 1.75;

export const appendiabiti: BaseDef = {
  id: 'appendiabiti',
  name: 'Appendiabiti',
  styled: true,
  colorSlots: [
    { id: 'fabric', label: 'Giacche' },
    { id: 'frame', label: 'Struttura' },
  ],
  slots: [
    {
      id: 'forma',
      label: 'Forma',
      default: 'stelo',
      options: [
        { id: 'stelo', label: 'A stelo' },
        { id: 'albero', label: 'Ad albero' },
        { id: 'barra', label: 'A barra' },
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
    {
      id: 'piede',
      label: 'Piede',
      default: 'croce',
      options: [
        { id: 'croce', label: 'A croce' },
        { id: 'disco', label: 'A disco' },
      ],
    },
  ],

  footprint(o) {
    return o.forma === 'barra'
      ? { width: 2, depth: 1, cells: [{ x: 0, z: 0 }, { x: 1, z: 0 }] }
      : { width: 1, depth: 1, cells: [{ x: 0, z: 0 }] };
  },

  build({ kit, style: s, fabric, frame, options: o, width }) {
    const coats = o.appeso === 'giacche' || o.appeso === 'misto';
    const hats = o.appeso === 'cappelli' || o.appeso === 'misto';
    const second = tonesOf('neutro');
    const hatTones = tonesOf('arancione~1');

    if (o.forma === 'barra') {
      const W = width - MARGIN * 2 - 0.2;
      const top = 1.6;
      for (const sx of [-1, 1]) {
        const x = sx * (W / 2);
        foot(kit, s, o.piede, x, 0, frame, 0.18);
        upright(kit, s, x, 0, top, frame);
      }
      kit.roll(0.022, W, frame.light, 0, top - 0.03, 0, 'x');
      slab(kit, s, W - 0.06, 0.03, 0.36, frame.main, 0, 0.16, 0); // ripiano per le scarpe e i cappelli
      if (coats) {
        const list: Tones[] = [fabric, second, fabric, tonesOf('neutro~0')];
        list.forEach((c, i) => {
          const x = -W / 2 + 0.25 + ((W - 0.5) / (list.length - 1)) * i;
          kit.tube(0.008, frame.deep, [x, top - 0.03, 0], [x, top - 0.12, 0]); // gruccia
          coat(kit, x, top - 0.08, 0, c, 0, 0.9);
        });
      }
      if (hats) for (const [i, hx] of [-0.3, 0.3].entries()) hat(kit, hx * W, 0.19, 0.02, i === 0 ? hatTones : fabric);
      return;
    }

    foot(kit, s, o.piede, 0, 0, frame, 0.26);
    upright(kit, s, 0, 0, POLE_H, frame);

    // Ganci: quattro in cima (stelo) o due giri di rami (albero).
    const tops: { y: number; a: number }[] = [];
    if (o.forma === 'stelo') {
      for (let i = 0; i < 4; i++) tops.push({ y: POLE_H - 0.08, a: Math.PI / 4 + (i * Math.PI) / 2 });
    } else {
      for (let i = 0; i < 3; i++) tops.push({ y: POLE_H - 0.12, a: (i * Math.PI * 2) / 3 });
      for (let i = 0; i < 3; i++) tops.push({ y: POLE_H - 0.42, a: Math.PI / 3 + (i * Math.PI * 2) / 3 });
    }
    const reach = o.forma === 'albero' ? 0.2 : 0.13;
    for (const t of tops) {
      const ex = Math.sin(t.a) * reach;
      const ez = Math.cos(t.a) * reach;
      kit.tube(0.014, frame.dark, [0, t.y - 0.08, 0], [ex, t.y + (o.forma === 'albero' ? 0.06 : 0), ez]);
      kit.ball(0.026, s.finials ? frame.light : frame.deep, ex, t.y + (o.forma === 'albero' ? 0.06 : 0), ez, 8);
    }

    // Cosa c'è appeso: giacche davanti e di lato (quelle dietro non si vedono), cappelli sugli altri ganci.
    const hooks = tops.filter((t) => Math.cos(t.a) > -0.3);
    hooks.forEach((t, i) => {
      const ex = Math.sin(t.a) * (reach + 0.05);
      const ez = Math.cos(t.a) * (reach + 0.05);
      const wantsCoat = coats && (!hats || i % 2 === 0);
      if (wantsCoat) coat(kit, ex, t.y + 0.02, ez, i % 2 === 0 ? fabric : second, t.a, 0.72);
      else if (hats) hat(kit, ex, t.y - 0.02, ez, i % 2 === 0 ? hatTones : fabric, true);
    });
  },
};

/** Il piede: a croce (quattro zampe) o a disco pesante. */
function foot(kit: Kit, s: StyleRules, kind: string, x: number, z: number, c: Tones, r: number): void {
  if (kind === 'disco') {
    kit.cylinder(r * 0.9, r, 0.04, c.dark, x, 0, z, 20);
    if (s.finials) kit.cylinder(r * 0.4, r * 0.6, 0.05, c.main, x, 0.04, z, 16);
    return;
  }
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const ex = x + Math.sin(a) * r;
    const ez = z + Math.cos(a) * r;
    kit.tube(0.02, c.dark, [x, 0.12, z], [ex, 0.02, ez]);
    if (s.finials) kit.ball(0.03, c.deep, ex, 0.03, ez, 8);
  }
}

/** Il palo: dritto e sottile (moderno) o tornito con le palline (classico). */
function upright(kit: Kit, s: StyleRules, x: number, z: number, h: number, c: Tones): void {
  kit.cylinder(s.finials ? 0.03 : 0.022, s.finials ? 0.04 : 0.026, h, c.main, x, 0, z, 10);
  if (s.finials) {
    for (const y of [0.15, h * 0.5]) kit.ball(0.05, c.dark, x, y, z, 10);
    kit.ball(0.055, c.dark, x, h + 0.03, z, 10);
  } else kit.cylinder(0.03, 0.03, 0.03, paletteHex('neutro'), x, h, z, 10);
}
