// Base "Specchio": misura, forma, cornice.
// Colori: "cornice" = la cornice; "riflesso" = la tinta leggera del vetro.
// Si aggancia a una parete (regole in walls.ts). Piccolo e grande sono
// appesi e non occupano il pavimento; quello "da terra" è alto fino al
// pavimento, appoggiato al muro, e tiene libera la cella davanti.
import { lighter } from '../../palette';
import type { Kit } from '../kit';
import { WALL_FACE } from '../parts';
import type { BaseDef } from '../types';
import * as THREE from 'three';

/** Misura del vetro (larghezza, altezza) e quota da cui parte. */
const SIZES: Record<string, { w: number; h: number; y0: number }> = {
  piccolo: { w: 0.42, h: 0.56, y0: 1.3 },
  grande: { w: 0.56, h: 0.96, y0: 1.05 },
  terra: { w: 0.6, h: 1.62, y0: 0.08 },
};

type Shape = 'rettangolare' | 'tondo' | 'arco';

export const specchio: BaseDef = {
  id: 'specchio',
  name: 'Specchio',
  styled: true,
  wall: { blocksFloor: (o) => o.misura === 'terra', bands: (o) => (o.misura === 'terra' ? ['bassa', 'media'] : ['media']) },
  colorSlots: [
    { id: 'frame', label: 'Cornice' },
    { id: 'fabric', label: 'Riflesso' },
  ],
  slots: [
    {
      id: 'misura',
      label: 'Misura',
      default: 'grande',
      options: [
        { id: 'piccolo', label: 'Piccolo' },
        { id: 'grande', label: 'Grande' },
        { id: 'terra', label: 'Da terra' },
      ],
    },
    {
      id: 'forma',
      label: 'Forma',
      default: 'arco',
      options: [
        { id: 'rettangolare', label: 'Rettangolare' },
        { id: 'tondo', label: 'Tondo' },
        { id: 'arco', label: 'Ad arco' },
      ],
    },
    {
      id: 'cornice',
      label: 'Cornice',
      default: 'sottile',
      options: [
        { id: 'sottile', label: 'Sottile' },
        { id: 'larga', label: 'Larga' },
        { id: 'nessuna', label: 'Nessuna' },
      ],
    },
  ],

  footprint: () => ({ width: 1, depth: 1, cells: [{ x: 0, z: 0 }] }),

  build({ kit, style: s, fabric, frame, options: o }) {
    const { w, h, y0 } = SIZES[o.misura];
    const shape = o.forma as Shape;
    // Da terra sta un po' staccato dal muro: davanti al battiscopa.
    const zBack = WALL_FACE + (o.misura === 'terra' ? 0.07 : 0);
    const b = o.cornice === 'larga' ? (s.finials ? 0.09 : 0.07) : o.cornice === 'sottile' ? 0.035 : 0.012;
    const t = o.cornice === 'larga' ? 0.05 : 0.04;
    const glass = lighter(fabric.main, 0.6);

    // La cornice è la stessa forma, più grande, dietro al vetro (senza cornice: un filo di bordo chiaro).
    const rim = o.cornice === 'nessuna' ? lighter(glass, 0.4) : frame.main;
    silhouette(kit, shape, w + b * 2, h + b * 2, t, rim, y0 - b, zBack + t / 2);
    let zf = zBack + t;
    if (o.cornice === 'larga' && s.finials) {
      // Classico: un bordino scuro tra cornice e vetro e una borchia in cima.
      silhouette(kit, shape, w + 0.04, h + 0.04, 0.01, frame.deep, y0 - 0.02, zf + 0.005);
      zf += 0.01;
      kit.ball(0.04, frame.light, 0, y0 + h + b + 0.02, zBack + t, 8);
    }
    kit.lit(0.32, () => silhouette(kit, shape, w, h, 0.01, glass, y0, zf + 0.005));

    // Due riflessi in diagonale, sempre dentro il vetro.
    const streak = lighter(glass, 0.65);
    const len = Math.min(w, h) * 0.38;
    kit.lit(0.5, () => {
      for (const [dx, dy, k] of [[-0.12, 0.62, 1], [0.02, 0.5, 0.6]] as const) {
        const m = kit.rbox(0.025, len * k, 0.004, streak, w * dx, y0 + h * dy - (len * k) / 2, zf + 0.012, 0.002);
        m.rotation.z = -0.7;
      }
    });

    if (o.misura === 'terra') {
      // Due piedini che lo tengono appoggiato.
      for (const sx of [-1, 1]) kit.rbox(0.07, 0.05, 0.12, frame.dark, sx * (w / 2 + b - 0.05), 0, zBack + 0.06, 0.015);
    }
  },
};

/**
 * Una sagoma piatta della forma dello specchio, larga w e alta h, con la base
 * a quota y0 e lo spessore t centrato in z: rettangolo, tondo (ovale se non
 * è quadrato) o arco (rettangolo con mezzo cerchio in cima).
 */
function silhouette(kit: Kit, shape: Shape, w: number, h: number, t: number, color: number, y0: number, z: number): void {
  if (shape === 'tondo') {
    const m: THREE.Mesh = kit.roll(w / 2, t, color, 0, y0 + h / 2, z, 'z', 28);
    m.scale.z = h / w; // il rullo è girato: la sua "z" è l'altezza a schermo
    return;
  }
  if (shape === 'arco') {
    const r = w / 2;
    kit.rbox(w, h - r, t, color, 0, y0, z, 0.004);
    kit.halfDisc(r, t, color, 0, y0 + h - r, z, 20);
    return;
  }
  kit.rbox(w, h, t, color, 0, y0, z, 0.006);
}
