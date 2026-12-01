// Base "TV" (a parete): misura, cornice, schermo, sotto.
// Colori: "immagine" = le tinte di quello che si vede sullo schermo acceso;
// "cornice" = la cornice intorno allo schermo. Si appende a una parete
// (regole in walls.ts) e non occupa il pavimento: sotto ci sta un mobile
// porta-TV. Accesa, l'immagine brilla e lascia un alone colorato sul muro e
// un riflesso leggero sul pavimento (niente luci vere).
// La TV su piedino (moderna o "a tubo") sta invece sopra il mobile porta-TV.
import { WALL_FACE, slab } from '../parts';
import { DEVICE, screen, soundbar, type ScreenKind } from '../tech';
import type { BaseDef } from '../types';

/** Misure dello schermo (larghezza, altezza) e celle di muro occupate. */
const SIZES: Record<string, { w: number; h: number; cells: number }> = {
  piccola: { w: 0.8, h: 0.46, cells: 1 },
  media: { w: 1.32, h: 0.74, cells: 2 },
  grande: { w: 2.1, h: 1.18, cells: 3 },
};
/** Il centro dello schermo: comodo da guardare stando seduti sul divano. */
const CENTER_Y = 1.42;
/** La TV sta staccata dal muro di tanto (la staffa). */
const GAP = 0.03;

export const tv: BaseDef = {
  id: 'tv',
  name: 'TV',
  category: 'Tecnologia',
  styled: true,
  wall: { blocksFloor: false },
  colorSlots: [
    { id: 'fabric', label: 'Immagine' },
    { id: 'frame', label: 'Cornice' },
  ],
  slots: [
    {
      id: 'misura',
      label: 'Misura',
      default: 'media',
      options: [
        { id: 'piccola', label: 'Piccola' },
        { id: 'media', label: 'Media' },
        { id: 'grande', label: 'Grande' },
      ],
    },
    {
      id: 'cornice',
      label: 'Cornice',
      default: 'sottile',
      options: [
        { id: 'sottile', label: 'Sottile' },
        { id: 'spessa', label: 'Spessa' },
      ],
    },
    {
      id: 'schermo',
      label: 'Schermo',
      default: 'paesaggio',
      options: [
        { id: 'spento', label: 'Spento' },
        { id: 'paesaggio', label: 'Paesaggio' },
        { id: 'musica', label: 'Musica' },
      ],
    },
    {
      id: 'sotto',
      label: 'Sotto',
      default: 'niente',
      options: [
        { id: 'niente', label: 'Niente' },
        { id: 'soundbar', label: 'Soundbar' },
      ],
    },
  ],

  footprint(o) {
    const n = SIZES[o.misura].cells;
    return { width: n, depth: 1, cells: Array.from({ length: n }, (_, x) => ({ x, z: 0 })) };
  },

  build({ kit, style: s, fabric, frame, options: o }) {
    const { w, h } = SIZES[o.misura];
    const y0 = CENTER_Y - h / 2;
    // Cornice: sottile o spessa; nel classico è in legno, spessa, con un
    // bordino scuro intorno allo schermo e la fascia dell'altoparlante sotto.
    const thick = o.cornice === 'spessa';
    const b = thick ? (s.finials ? 0.09 : 0.06) : s.finials ? 0.04 : 0.018;
    const below = s.finials && thick ? b + 0.05 : b;
    const t = s.finials ? 0.08 : 0.05;
    const z0 = WALL_FACE + GAP;
    kit.rbox(w * 0.4, h * 0.5, GAP, DEVICE, 0, y0 + h * 0.25, WALL_FACE + GAP / 2, 0.004); // staffa
    slab(kit, s, w + b * 2, h + b + below, t, frame.main, 0, y0 - below, z0 + t / 2);
    const zf = z0 + t;
    if (s.finials) {
      const lip = 0.02;
      for (const sx of [-1, 1]) kit.rbox(lip, h + lip * 2, 0.012, frame.deep, sx * (w / 2 + lip / 2), y0 - lip, zf + 0.006, 0.003);
      for (const y of [y0 - lip, y0 + h]) kit.rbox(w, lip, 0.012, frame.deep, 0, y, zf + 0.006, 0.003);
      if (thick) {
        // La fascia dell'altoparlante sotto lo schermo, con le righe.
        for (let i = 0; i < 3; i++) kit.rbox(w * 0.5, 0.008, 0.008, frame.deep, 0, y0 - below + 0.03 + i * 0.022, zf + 0.004, 0.002);
        for (const sx of [-1, 1]) kit.roll(0.022, 0.02, frame.light, sx * (w / 2 - 0.02), y0 - below / 2 - 0.01, zf + 0.01, 'z', 10);
      }
    }
    const picture = o.schermo as ScreenKind;
    screen(kit, picture, w, h, 0, y0, zf, fabric);
    if (picture !== 'spento') {
      kit.wallGlow(Math.max(w, h) * 0.85, 0, CENTER_Y, WALL_FACE + 0.004, fabric.light, 0.55);
      kit.lightPatch(w + 0.3, 1.4, 0, WALL_FACE, fabric.light, 0.25);
    }
    if (o.sotto === 'soundbar') {
      const sw = Math.min(w * 0.8, 1.4);
      soundbar(kit, s, sw, 0, y0 - below - 0.2, WALL_FACE + 0.06, frame);
      kit.rbox(0.04, 0.05, 0.02, DEVICE, 0, y0 - below - 0.17, WALL_FACE + 0.01, 0.004); // il gancio sul muro
    }
  },
};
