// Base "Mensola": lunghezza, ripiani, sostegni, cosa c'è sopra.
// Colori: "ripiano" = le assi e i sostegni; "oggetti" = vasetti e vasi delle
// piantine (i libri hanno i loro colori fissi). Gli oggetti sopra fanno parte
// della mensola (un decoro fisso, come i libri della libreria).
// Si aggancia a una parete (regole in walls.ts) e non occupa il pavimento.
import { NEUTRALS, paletteHex, type Tones } from '../../palette';
import { bookRow, seeded, sprig } from '../decor';
import type { Kit } from '../kit';
import { shelfBracket, slab, WALL_FACE } from '../parts';
import type { BaseDef } from '../types';

/** Quota del primo ripiano e distanza tra i due. */
const SHELF_Y = 1.3;
const GAP = 0.42;
const DEPTH = 0.24;

export const mensola: BaseDef = {
  id: 'mensola',
  name: 'Mensola',
  category: 'Decorazioni',
  styled: true,
  wall: { blocksFloor: false },
  colorSlots: [
    { id: 'frame', label: 'Ripiano' },
    { id: 'fabric', label: 'Oggetti' },
  ],
  slots: [
    {
      id: 'lunghezza',
      label: 'Lunghezza',
      default: '2',
      options: [
        { id: '1', label: 'Corta' },
        { id: '2', label: 'Lunga' },
      ],
    },
    {
      id: 'ripiani',
      label: 'Ripiani',
      default: 'uno',
      options: [
        { id: 'uno', label: 'Uno' },
        { id: 'due', label: 'Due' },
      ],
    },
    {
      id: 'sostegni',
      label: 'Sostegni',
      default: 'staffe',
      options: [
        { id: 'staffe', label: 'A vista' },
        { id: 'nascosti', label: 'Nascosti' },
      ],
    },
    {
      id: 'sopra',
      label: 'Sopra',
      default: 'misto',
      options: [
        { id: 'misto', label: 'Un po\' di tutto' },
        { id: 'libri', label: 'Libri' },
        { id: 'piante', label: 'Piantine' },
        { id: 'vasetti', label: 'Vasetti' },
        { id: 'niente', label: 'Niente' },
      ],
    },
  ],

  footprint(o) {
    const n = Number(o.lunghezza);
    return { width: n, depth: 1, cells: Array.from({ length: n }, (_, x) => ({ x, z: 0 })) };
  },

  build({ kit, style: s, fabric, frame, options: o, width }) {
    const len = width - 0.2;
    const hidden = o.sostegni === 'nascosti';
    const t = hidden ? 0.06 : 0.035; // la mensola "sospesa" è più spessa
    const levels = o.ripiani === 'due' ? [SHELF_Y, SHELF_Y + GAP] : [SHELF_Y];
    const rand = seeded(width * 7 + levels.length * 3 + o.sopra.length);

    levels.forEach((y, row) => {
      slab(kit, s, len, t, DEPTH, frame.main, 0, y, WALL_FACE + DEPTH / 2);
      if (s.finials) slab(kit, s, len + 0.03, 0.02, DEPTH + 0.02, frame.dark, 0, y + t - 0.01, WALL_FACE + DEPTH / 2 + 0.01); // bordo
      if (!hidden) for (const sx of [-1, 1]) shelfBracket(kit, s, sx * (len / 2 - 0.12), y, DEPTH, frame.dark);
      const top = y + t + (s.finials ? 0.01 : 0);
      const kind = o.sopra === 'misto' ? (['libri', 'piante', 'vasetti'] as const)[(row + width) % 3] : o.sopra;
      objects(kit, kind, -len / 2 + 0.06, len / 2 - 0.06, top, WALL_FACE + DEPTH / 2, fabric, rand, o.sopra === 'misto');
    });
  },
};

/** Gli oggetti appoggiati su un ripiano tra x0 e x1, alla quota `y`. */
function objects(kit: Kit, kind: string, x0: number, x1: number, y: number, z: number, c: Tones, rand: () => number, mixed: boolean): void {
  if (kind === 'niente') return;
  if (kind === 'libri') {
    // Libri in piedi, e se avanza posto un vasetto.
    const end = bookRow(kit, x0, x1 - (x1 - x0 > 0.9 ? 0.3 : 0.12), y, z, DEPTH - 0.06, 0.3, rand);
    if (x1 - end > 0.22) vase(kit, (end + x1) / 2, y, z, c.main, 0.2);
    return;
  }
  if (kind === 'piante') {
    // Piantine: una che ricade giù dal bordo e un rametto in un vasetto.
    const xa = x0 + 0.14;
    trailing(kit, xa, y, z, c);
    if (x1 - x0 > 0.9) sprig(kit, x1 - 0.14, y, z, c.main, 0.9);
    if (mixed || x1 - x0 > 0.9) vase(kit, (xa + x1 - 0.14) / 2, y, z, c.light, 0.16);
    return;
  }
  // Vasetti di altezze diverse nelle tinte scelte.
  const tones = [c.main, c.light, c.dark];
  const n = x1 - x0 > 0.9 ? 4 : 2;
  for (let i = 0; i < n; i++) {
    const x = x0 + ((i + 0.5) / n) * (x1 - x0);
    vase(kit, x, y, z, tones[i % 3], 0.14 + rand() * 0.14);
  }
}

/** Vasetto col collo: corpo e collo, alto `h`. */
function vase(kit: Kit, x: number, y: number, z: number, color: number, h: number): void {
  kit.cylinder(0.045, 0.06, h * 0.8, color, x, y, z, 10);
  kit.cylinder(0.03, 0.04, h * 0.2, color, x, y + h * 0.8, z, 10);
}

/** Vasetto con una pianta che ricade oltre il bordo del ripiano. */
function trailing(kit: Kit, x: number, y: number, z: number, c: Tones): void {
  kit.cylinder(0.07, 0.055, 0.12, c.main, x, y, z, 10);
  kit.cylinder(0.062, 0.062, 0.01, NEUTRALS.soil, x, y + 0.11, z, 10);
  const green = paletteHex('salvia');
  for (let i = 0; i < 5; i++) {
    const turn = -0.6 + i * 0.3;
    kit.leaf(0.13, 0.07, green, x + Math.sin(turn) * 0.05, y + 0.12, z + 0.03, 0.9, turn);
  }
  // Un tralcio che pende davanti al ripiano.
  for (let k = 0; k < 4; k++) {
    kit.leaf(0.08, 0.05, green, x + 0.04 + k * 0.01, y - k * 0.08, z + DEPTH / 2 + 0.02, Math.PI - 0.3, k % 2 === 0 ? 0.4 : -0.4);
  }
}
