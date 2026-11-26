// Base "Armadio": larghezza, ante, cassetti, altezza.
// Colori: "frontali" = ante e cassetti; "struttura" = corpo, cappello, base.
// Appoggiato sul lato posteriore delle celle, contro la parete.
import { lighter, paletteHex } from '../../palette';
import { MARGIN } from '../kit';
import { FRONT_T, cabinetBase, cabinetTop, front, handle, slab } from '../parts';
import type { BaseDef } from '../types';

const HEIGHTS: Record<string, number> = { media: 1.75, alta: 2.15 };
/** Il colore dello specchio: un cielo quasi bianco (sempre dalla tavolozza). */
const MIRROR = lighter(paletteHex('cielo'), 0.45);

export const armadio: BaseDef = {
  id: 'armadio',
  name: 'Armadio',
  category: 'Contenitori',
  styled: true,
  colorSlots: [
    { id: 'fabric', label: 'Frontali' },
    { id: 'frame', label: 'Struttura' },
  ],
  slots: [
    {
      id: 'larghezza',
      label: 'Larghezza',
      default: '2',
      options: [
        { id: '1', label: 'Stretto 1x1' },
        { id: '2', label: 'Medio 2x1' },
        { id: '3', label: 'Largo 3x1' },
      ],
    },
    {
      id: 'ante',
      label: 'Ante',
      default: 'battenti',
      options: [
        { id: 'battenti', label: 'A battente' },
        { id: 'scorrevoli', label: 'Scorrevoli' },
        { id: 'specchio', label: 'Con specchio' },
      ],
    },
    {
      id: 'cassetti',
      label: 'Cassetti',
      default: 'nessuno',
      options: [
        { id: 'nessuno', label: 'Nessuno' },
        { id: 'basso', label: 'In basso' },
      ],
    },
    {
      id: 'altezza',
      label: 'Altezza',
      default: 'media',
      options: [
        { id: 'media', label: 'Media' },
        { id: 'alta', label: 'Alta' },
      ],
    },
  ],

  footprint(o) {
    const w = Number(o.larghezza);
    return { width: w, depth: 1, cells: Array.from({ length: w }, (_, x) => ({ x, z: 0 })) };
  },

  build({ kit, style: s, fabric, frame, options: o, width }) {
    const W = width - MARGIN * 2;
    const d = 0.6;
    const z = -(1 - MARGIN * 2) / 2 + d / 2;
    const zFace = z + d / 2;
    const H = HEIGHTS[o.altezza];

    const y0 = cabinetBase(kit, s, s.leg === 'stick' ? 'gambe' : 'zoccolo', W, d, z, frame.dark);
    const topY = H - (s.finials ? 0.08 : 0.04);
    slab(kit, s, W, topY - y0, d, frame.main, 0, y0, z); // corpo
    cabinetTop(kit, s, W, d, topY, z, frame);

    // Una colonna di frontali per ogni cella di larghezza.
    const cols = width;
    const gap = 0.015;
    const fw = (W - 0.04 - gap * (cols - 1)) / cols;
    const colX = (i: number) => -W / 2 + 0.02 + fw / 2 + i * (fw + gap);
    let fy0 = y0 + 0.02;
    const fy1 = topY - 0.02;

    // Cassetti in basso: uno per colonna.
    if (o.cassetti === 'basso') {
      const dh = 0.24;
      for (let i = 0; i < cols; i++) {
        front(kit, s, fw, dh, fabric, colX(i), fy0, zFace);
        handle(kit, s, colX(i), fy0 + dh / 2, zFace, frame.deep);
      }
      fy0 += dh + gap;
    }
    const dh = fy1 - fy0;

    if (o.ante === 'scorrevoli') {
      // Pannelli che si sovrappongono un poco, alternati avanti e indietro.
      const panels = Math.max(2, cols);
      const overlap = 0.03;
      const pw = (W - 0.04 + overlap * (panels - 1)) / panels;
      for (let i = 0; i < panels; i++) {
        const px = -W / 2 + 0.02 + pw / 2 + i * (pw - overlap);
        const pz = zFace + (i % 2 === 0 ? FRONT_T : 0);
        front(kit, s, pw, dh, fabric, px, fy0, pz);
        // Maniglia "a incasso": una fessura verticale sul bordo esterno.
        const edge = i === 0 ? -1 : 1;
        const hx = px + edge * (pw / 2 - 0.05);
        kit.rbox(0.03, 0.3, 0.012, fabric.deep, hx, fy0 + dh * 0.45, pz + FRONT_T + 0.002, 0.005);
      }
      return;
    }

    // Ante a battente: la maniglia sta sul lato che si apre verso il centro.
    for (let i = 0; i < cols; i++) {
      // Lo specchio va sull'anta di sinistra (o su quella centrale, se sono tre).
      const mirror = o.ante === 'specchio' && i === Math.floor((cols - 1) / 2);
      front(kit, s, fw, dh, fabric, colX(i), fy0, zFace, mirror ? MIRROR : undefined);
      const side = cols > 1 && i >= (cols - 1) / 2 ? -1 : 1;
      handle(kit, s, colX(i) + side * (fw / 2 - 0.06), fy0 + dh * 0.5, zFace, frame.deep, true);
    }
  },
};
