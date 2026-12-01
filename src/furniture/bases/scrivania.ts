// Base "Scrivania": larghezza, cassettiera, gambe, cosa c'è sopra.
// Usa gli stessi sostegni del tavolo e gli stessi frontali dei contenitori.
// Colori: "piano" = piano e cassetti; "struttura" = gambe e cassettiera.
// Appoggiata sul lato posteriore delle celle (la sedia va nella cella davanti).
import { NEUTRALS, type Tones } from '../../palette';
import { bookRow, bookStack, seeded, sprig, tableLamp } from '../decor';
import { MARGIN, type Kit } from '../kit';
import { front, handle, slab, tableSupport, type SupportKind } from '../parts';
import type { StyleRules } from '../styles';
import { laptop, tablet } from '../tech';
import type { BaseDef } from '../types';

const HEIGHT = 0.76;

export const scrivania: BaseDef = {
  id: 'scrivania',
  name: 'Scrivania',
  styled: true,
  colorSlots: [
    { id: 'fabric', label: 'Piano' },
    { id: 'frame', label: 'Struttura' },
  ],
  slots: [
    {
      id: 'larghezza',
      label: 'Larghezza',
      default: '2',
      options: [
        { id: '2', label: 'Media 2x1' },
        { id: '3', label: 'Grande 3x1' },
      ],
    },
    {
      id: 'cassettiera',
      label: 'Cassettiera',
      default: 'destra',
      options: [
        { id: 'nessuna', label: 'Nessuna' },
        { id: 'sinistra', label: 'A sinistra' },
        { id: 'destra', label: 'A destra' },
      ],
    },
    {
      id: 'gambe',
      label: 'Gambe',
      default: 'quattro',
      options: [
        { id: 'quattro', label: 'Gambe' },
        { id: 'cavalletto', label: 'Cavalletti' },
        { id: 'pannelli', label: 'Fianchi pieni' },
      ],
    },
    {
      id: 'sopra',
      label: 'Sopra',
      default: 'lampada',
      options: [
        { id: 'nulla', label: 'Niente' },
        { id: 'lampada', label: 'Lampada' },
        { id: 'libri', label: 'Libri' },
        { id: 'pianta', label: 'Piantina' },
        { id: 'tablet', label: 'Tablet' },
        { id: 'portatile', label: 'Portatile' },
      ],
    },
  ],

  footprint(o) {
    const w = Number(o.larghezza);
    return { width: w, depth: 1, cells: Array.from({ length: w }, (_, x) => ({ x, z: 0 })) };
  },

  build({ kit, style: s, fabric, frame, options: o, width }) {
    const W = width - MARGIN * 2;
    const d = 0.72;
    const z = -(1 - MARGIN * 2) / 2 + d / 2;
    const topT = 0.05;
    const legH = HEIGHT - topT;
    const side = o.cassettiera === 'sinistra' ? -1 : o.cassettiera === 'destra' ? 1 : 0;

    // Piano (nel classico con il bordo a gradino).
    slab(kit, s, W, topT, d, fabric.main, 0, legH, z);
    if (s.finials) slab(kit, s, W - 0.04, 0.035, d - 0.04, fabric.dark, 0, legH - 0.035, z);

    // Sostegni: dal lato della cassettiera ci pensa lei a reggere il piano.
    tableSupport(kit, s, o.gambe as SupportKind, W, d, legH - 0.01, frame, { inset: 0.07, cz: z, skip: side as -1 | 0 | 1 });
    if (side) drawers(kit, s, side * (W / 2 - 0.24), z, d, legH, fabric, frame);
    else if (s.finials) {
      // Classico senza cassettiera: un cassetto sottile al centro, sotto il piano.
      front(kit, s, W * 0.4, 0.09, fabric, 0, legH - 0.1, z + d / 2 - 0.05);
      handle(kit, s, 0, legH - 0.055, z + d / 2 - 0.05, frame.deep);
    }

    // Sopra, verso il fondo: la lampada dal lato opposto alla cassettiera.
    const top = HEIGHT;
    const far = (side || 1) * -1 * (W / 2 - 0.28);
    const near = -far;
    const backZ = z - d / 2 + 0.2;
    if (o.sopra === 'lampada') tableLamp(kit, s, far, top, backZ, frame, 0.46);
    else if (o.sopra === 'libri') {
      const rand = seeded(5);
      const end = bookRow(kit, near - 0.2, near + 0.05, top, backZ, 0.2, 0.3, rand);
      bookStack(kit, end + 0.16, top, backZ + 0.05, 0.26, 0.2, 3, rand);
    } else if (o.sopra === 'pianta') sprig(kit, far, top, backZ, NEUTRALS.pot, 1.1);
    else if (o.sopra === 'tablet') tablet(kit, near * 0.4, top, z + 0.06, 0.25);
    else if (o.sopra === 'portatile') laptop(kit, s, near * 0.3, top, z + 0.04, -0.2);
  },
};

/** Cassettiera sotto il piano: tre cassetti, centrata in (x, z). */
function drawers(kit: Kit, s: StyleRules, x: number, z: number, d: number, h: number, fronts: Tones, body: Tones): void {
  const w = 0.44;
  const y0 = s.finials ? 0 : 0.04; // il moderno resta un filo staccato da terra
  slab(kit, s, w, h - y0, d - 0.04, body.main, x, y0, z);
  const zFace = z + (d - 0.04) / 2;
  const n = 3;
  const gap = 0.015;
  const dh = (h - y0 - 0.04 - gap * (n - 1)) / n;
  for (let i = 0; i < n; i++) {
    const y = y0 + 0.02 + i * (dh + gap);
    front(kit, s, w - 0.05, dh, fronts, x, y, zFace);
    handle(kit, s, x, y + dh * 0.6, zFace, body.deep);
  }
}
