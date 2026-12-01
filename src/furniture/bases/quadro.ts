// Base "Quadro": misura, cornice, soggetto.
// Colori: "dipinto" = le tinte del soggetto (dal più chiaro al più scuro);
// "cornice" = la cornice. Si appende a una parete (regole in walls.ts) e non
// occupa celle del pavimento: sotto ci può stare un mobile.
import { paletteHex, type Tones } from '../../palette';
import type { Kit } from '../kit';
import { WALL_FACE, wallFrame, type FrameKind } from '../parts';
import type { BaseDef } from '../types';

/** Misure del dipinto (larghezza, altezza) e celle di muro occupate. */
const SIZES: Record<string, { w: number; h: number; cells: number }> = {
  piccolo: { w: 0.5, h: 0.4, cells: 1 },
  verticale: { w: 0.52, h: 0.74, cells: 1 },
  grande: { w: 1.3, h: 0.78, cells: 2 },
};
/** Il centro del quadro: all'altezza degli occhi, sopra un divano o un comò. */
const CENTER_Y = 1.6;
/** Spessore della tela e dei pezzi di colore sopra di lei. */
const CANVAS_T = 0.03;
const LAYER_T = 0.006;

export const quadro: BaseDef = {
  id: 'quadro',
  name: 'Quadro',
  category: 'Decorazioni',
  styled: true,
  wall: { blocksFloor: false },
  colorSlots: [
    { id: 'fabric', label: 'Dipinto' },
    { id: 'frame', label: 'Cornice' },
  ],
  slots: [
    {
      id: 'misura',
      label: 'Misura',
      default: 'verticale',
      options: [
        { id: 'piccolo', label: 'Piccolo' },
        { id: 'verticale', label: 'Verticale' },
        { id: 'grande', label: 'Grande' },
      ],
    },
    {
      id: 'cornice',
      label: 'Cornice',
      default: 'sottile',
      options: [
        { id: 'sottile', label: 'Sottile' },
        { id: 'larga', label: 'Larga' },
        { id: 'nessuna', label: 'Solo tela' },
      ],
    },
    {
      id: 'soggetto',
      label: 'Soggetto',
      default: 'paesaggio',
      options: [
        { id: 'paesaggio', label: 'Paesaggio' },
        { id: 'astratto', label: 'Astratto' },
        { id: 'geometrico', label: 'Geometrico' },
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
    wallFrame(kit, s, o.cornice as FrameKind, w, h, y0, frame);
    // La tela: senza cornice è più spessa, coi bordi dipinti ("tela su telaio").
    const t = o.cornice === 'nessuna' ? CANVAS_T * 1.6 : CANVAS_T;
    kit.rbox(w, h, t, fabric.pale, 0, y0, WALL_FACE + t / 2, 0.004);
    painting(kit, o.soggetto, w, h, y0, WALL_FACE + t, fabric);
  },
};

/**
 * Il soggetto, a strati sottili sulla tela (riquadro largo w e alto h, base a
 * y0, davanti della tela a `zf`). Ogni pezzo resta dentro la tela.
 */
function painting(kit: Kit, kind: string, w: number, h: number, y0: number, zf: number, c: Tones): void {
  const z = (k: number) => zf + LAYER_T * (k + 0.5);
  if (kind === 'paesaggio') {
    // Cielo (la tela), sole, due colline e un prato in basso.
    const sun = Math.min(w, h) * 0.13;
    kit.roll(sun, LAYER_T, paletteHex('limone'), w * 0.24, y0 + h * 0.72, z(0), 'z', 28);
    const far = kit.halfDisc(w * 0.34, LAYER_T, c.light, -w * 0.16, y0 + h * 0.12, z(0), 14);
    far.scale.y = (h * 0.46) / (w * 0.34);
    const near = kit.halfDisc(w * 0.3, LAYER_T, c.main, w * 0.2, y0 + h * 0.12, z(1), 14);
    near.scale.y = (h * 0.3) / (w * 0.3);
    kit.rbox(w, h * 0.14, LAYER_T, c.dark, 0, y0, z(2), 0.002);
    return;
  }
  if (kind === 'astratto') {
    // Un grande cerchio, una barra scura e un quadratino chiaro che si sovrappongono.
    const r = Math.min(w, h) * 0.3;
    kit.roll(r, LAYER_T, c.main, -w * 0.12, y0 + h * 0.56, z(0), 'z', 28);
    kit.rbox(Math.max(0.05, w * 0.1), h * 0.62, LAYER_T, c.deep, w * 0.2, y0 + h * 0.14, z(1), 0.002);
    const q = Math.min(w, h) * 0.22;
    kit.rbox(q, q, LAYER_T, c.light, w * 0.02, y0 + h * 0.16, z(2), 0.002);
    return;
  }
  // Geometrico: rettangoli uno dentro l'altro (due pannelli se il quadro è largo).
  const panels = w > h * 1.3 ? 2 : 1;
  const pw = w / panels;
  for (let p = 0; p < panels; p++) {
    const cx = -w / 2 + pw * (p + 0.5);
    const tones = p === 0 ? [c.deep, c.main, c.light] : [c.main, c.light, c.deep];
    [0.78, 0.54, 0.3].forEach((k, i) => {
      const rw = pw * k;
      const rh = h * k;
      kit.rbox(rw, rh, LAYER_T, tones[i], cx, y0 + (h - rh) / 2 - h * 0.04 * i, z(i), 0.002);
    });
  }
}
