// Base "Tavolo": forma, sostegno, piano, centrotavola.
// Il piano (o la tovaglia) prende il colore "piano", gambe e fascia il
// colore "struttura".
import { NEUTRALS } from '../../palette';
import { candles, fruitBowl, sprig } from '../decor';
import { MARGIN } from '../kit';
import { slab, tableSupport, type SupportKind } from '../parts';
import type { BaseDef } from '../types';

/** Celle occupate da ogni forma. */
const SHAPES: Record<string, { w: number; d: number }> = {
  quadrato: { w: 2, d: 2 },
  lungo: { w: 2, d: 3 },
  tondo: { w: 2, d: 2 },
};
/** Altezza del piano da terra. */
const HEIGHT = 0.74;

export const tavolo: BaseDef = {
  id: 'tavolo',
  name: 'Tavolo',
  category: 'Tavoli',
  styled: true,
  colorSlots: [
    { id: 'fabric', label: 'Piano' },
    { id: 'frame', label: 'Struttura' },
  ],
  slots: [
    {
      id: 'forma',
      label: 'Forma',
      default: 'quadrato',
      options: [
        { id: 'quadrato', label: 'Quadrato 2x2' },
        { id: 'lungo', label: 'Lungo 2x3' },
        { id: 'tondo', label: 'Tondo' },
      ],
    },
    {
      id: 'gambe',
      label: 'Gambe',
      default: 'quattro',
      options: [
        { id: 'quattro', label: 'Quattro gambe' },
        { id: 'centrale', label: 'Colonna' },
        { id: 'cavalletto', label: 'Cavalletti' },
      ],
    },
    {
      id: 'piano',
      label: 'Piano',
      default: 'spesso',
      options: [
        { id: 'spesso', label: 'Spesso' },
        { id: 'sottile', label: 'Sottile' },
        { id: 'tovaglia', label: 'Con tovaglia' },
      ],
    },
    {
      id: 'centrotavola',
      label: 'Centrotavola',
      default: 'vaso',
      options: [
        { id: 'nessuno', label: 'Nessuno' },
        { id: 'vaso', label: 'Vasetto' },
        { id: 'frutta', label: 'Frutta' },
        { id: 'candele', label: 'Candele' },
      ],
    },
  ],

  footprint(o) {
    const { w, d } = SHAPES[o.forma];
    const cells = [];
    for (let x = 0; x < w; x++) for (let z = 0; z < d; z++) cells.push({ x, z });
    return { width: w, depth: d, cells };
  },

  build({ kit, style: s, fabric, frame, options: o, width, depth }) {
    const W = width - MARGIN * 2;
    const D = depth - MARGIN * 2;
    const round = o.forma === 'tondo';
    const topT = o.piano === 'sottile' ? 0.045 : 0.09;
    const legH = HEIGHT - topT;

    // Piano: nel classico con un bordo a gradino sotto.
    if (round) {
      kit.cylinder(W / 2, W / 2, topT, fabric.main, 0, legH, 0, 28);
      if (s.finials) kit.cylinder(W / 2 - 0.03, W / 2 - 0.05, 0.04, fabric.dark, 0, legH - 0.04, 0, 28);
    } else {
      slab(kit, s, W, topT, D, fabric.main, 0, legH, 0);
      if (s.finials) slab(kit, s, W - 0.05, 0.04, D - 0.05, fabric.dark, 0, legH - 0.04, 0);
    }

    // Fascia sotto il piano (solo con le quattro gambe) e sostegni.
    const inset = round ? W * 0.22 : 0.17;
    if (o.gambe === 'quattro') {
      if (round) kit.cylinder(W / 2 - 0.2, W / 2 - 0.2, 0.09, frame.main, 0, legH - 0.09, 0, 20);
      else slab(kit, s, W - 0.26, 0.09, D - 0.26, frame.main, 0, legH - 0.09, 0);
    }
    tableSupport(kit, s, o.gambe as SupportKind, W, D, legH - 0.02, frame, { inset });

    // Tovaglia: copre il piano e scende un po' sui lati.
    let top = HEIGHT;
    if (o.piano === 'tovaglia') {
      const drop = 0.3;
      if (round) {
        kit.cylinder(W / 2 + 0.03, W / 2 + 0.08, drop, fabric.light, 0, HEIGHT - drop + 0.015, 0, 28);
      } else {
        kit.rbox(W + 0.06, drop, D + 0.06, fabric.light, 0, HEIGHT - drop + 0.015, 0, 0.02);
        kit.rbox(W + 0.075, 0.035, D + 0.075, fabric.pale, 0, HEIGHT - drop + 0.015, 0, 0.012); // orlo
      }
      top = HEIGHT + 0.015;
    }

    // Centrotavola.
    if (o.centrotavola === 'vaso') sprig(kit, 0, top, 0, NEUTRALS.fabric);
    else if (o.centrotavola === 'frutta') fruitBowl(kit, 0, top, 0);
    else if (o.centrotavola === 'candele') candles(kit, 0, top, 0);
  },
};
