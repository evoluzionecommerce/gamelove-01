// Base "Applique" (lampada da muro): paralume, braccio, luci.
// Colori: "paralume" = i paralumi (accesi: brillano un poco); "struttura" =
// piastra e bracci. Si aggancia a una parete (regole in walls.ts) e non
// occupa il pavimento. Sul muro, dietro ogni paralume, un alone di luce
// (un cerchio sfumato, niente luci vere).
import { lampShade, WALL_FACE, type ShadeKind } from '../parts';
import type { BaseDef } from '../types';

/** Quota dell'attacco al muro. */
const MOUNT_Y = 1.62;
const SHADE_R = 0.11;
const SHADE_H = 0.16;
const ROD = 0.014;

export const applique: BaseDef = {
  id: 'applique',
  name: 'Applique',
  category: 'Decorazioni',
  styled: true,
  wall: { blocksFloor: false },
  colorSlots: [
    { id: 'fabric', label: 'Paralume' },
    { id: 'frame', label: 'Struttura' },
  ],
  slots: [
    {
      id: 'paralume',
      label: 'Paralume',
      default: 'cono',
      options: [
        { id: 'cono', label: 'Cono' },
        { id: 'cilindro', label: 'Cilindro' },
        { id: 'globo', label: 'Globo' },
      ],
    },
    {
      id: 'braccio',
      label: 'Braccio',
      default: 'dritto',
      options: [
        { id: 'muro', label: 'Senza' },
        { id: 'dritto', label: 'Dritto' },
        { id: 'curvo', label: 'Curvo' },
      ],
    },
    {
      id: 'luci',
      label: 'Luci',
      default: 'una',
      options: [
        { id: 'una', label: 'Una' },
        { id: 'due', label: 'Due' },
      ],
    },
  ],

  footprint: () => ({ width: 1, depth: 1, cells: [{ x: 0, z: 0 }] }),

  build({ kit, style: s, fabric, frame, options: o }) {
    const shade = o.paralume as ShadeKind;
    const shadeH = shade === 'globo' ? SHADE_R * 2 : SHADE_H;
    const two = o.luci === 'due';
    const xs = two ? [-0.22, 0.22] : [0];

    // La piastra sul muro: tonda e piatta nel moderno, ovale con una borchia nel classico.
    const plate = kit.roll(s.finials ? 0.07 : 0.06, 0.03, frame.dark, 0, MOUNT_Y, WALL_FACE + 0.015, 'z');
    if (s.finials) {
      plate.scale.z = 1.5;
      kit.ball(0.025, frame.main, 0, MOUNT_Y, WALL_FACE + 0.035, 8);
    }
    if (two) kit.roll(ROD, 0.44, frame.main, 0, MOUNT_Y, WALL_FACE + 0.05, 'x'); // la barra delle due luci
    if (two || o.braccio !== 'muro') kit.rbox(ROD * 2, ROD * 2, 0.05, frame.main, 0, MOUNT_Y - ROD, WALL_FACE + 0.035, 0.005);

    for (const x of xs) {
      // Dove sta il paralume (la sua base): senza braccio è attaccato al muro.
      let z: number;
      let y: number;
      const z0 = WALL_FACE + 0.05;
      if (o.braccio === 'curvo') {
        // Collo di cigno: esce dal muro e sale.
        const pts: [number, number, number][] = [
          [x, MOUNT_Y, z0],
          [x, MOUNT_Y + 0.02, z0 + 0.12],
          [x, MOUNT_Y + 0.1, z0 + 0.2],
          [x, MOUNT_Y + 0.2, z0 + 0.22],
        ];
        for (let i = 1; i < pts.length; i++) kit.tube(ROD, frame.main, pts[i - 1], pts[i]);
        z = pts[3][2];
        y = pts[3][1];
      } else if (o.braccio === 'dritto') {
        kit.tube(ROD, frame.main, [x, MOUNT_Y, z0], [x, MOUNT_Y, z0 + 0.2]);
        kit.cylinder(ROD, ROD, 0.06, frame.main, x, MOUNT_Y, z0 + 0.2, 8);
        z = z0 + 0.2;
        y = MOUNT_Y + 0.06;
      } else {
        z = WALL_FACE + SHADE_R + 0.02;
        y = MOUNT_Y - shadeH / 2;
        if (two) kit.tube(ROD, frame.main, [x, MOUNT_Y, z0], [x, MOUNT_Y, z]);
      }
      // Nel classico, un piattino a coppa sotto il paralume.
      if (s.finials && o.braccio !== 'muro') {
        kit.cylinder(0.04, 0.022, 0.03, frame.dark, x, y, z, 10);
        y += 0.03;
      }
      kit.lit(0.35, () => lampShade(kit, s, shade, SHADE_R, shadeH, fabric, x, y, z));
      kit.wallGlow(0.42, x, y + shadeH / 2, WALL_FACE + 0.004);
    }
  },
};
