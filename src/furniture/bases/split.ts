// Base "Split" dell'aria condizionata (a parete, in alto): misura, alette,
// lucina, tubo. Colori: "lucina" = la spia e il display; "corpo" = la scocca.
// Sta nella fascia alta del muro (regole in walls.ts): sotto ci può stare un
// quadro, una TV o una finestra bassa.
import type * as THREE from 'three';
import { darker } from '../../palette';
import { MARGIN } from '../kit';
import { WALL_FACE, slab } from '../parts';
import type { BaseDef } from '../types';

/** Quota della base dello split. */
const Y0 = 2.38;

export const split: BaseDef = {
  id: 'split',
  name: 'Condizionatore',
  styled: true,
  wall: { blocksFloor: false, bands: ['alta'] },
  colorSlots: [
    { id: 'fabric', label: 'Lucina' },
    { id: 'frame', label: 'Corpo' },
  ],
  slots: [
    {
      id: 'misura',
      label: 'Misura',
      default: 'piccolo',
      options: [
        { id: 'piccolo', label: 'Piccolo' },
        { id: 'grande', label: 'Grande' },
      ],
    },
    {
      id: 'alette',
      label: 'Alette',
      default: 'chiuse',
      options: [
        { id: 'chiuse', label: 'Chiuse' },
        { id: 'aperte', label: 'Aperte' },
      ],
    },
    {
      id: 'lucina',
      label: 'Lucina',
      default: 'accesa',
      options: [
        { id: 'accesa', label: 'Accesa' },
        { id: 'spenta', label: 'Spenta' },
      ],
    },
    {
      id: 'tubo',
      label: 'Tubo',
      default: 'nascosto',
      options: [
        { id: 'nascosto', label: 'Nascosto' },
        { id: 'vista', label: 'A vista' },
      ],
    },
  ],

  footprint(o) {
    const n = o.misura === 'grande' ? 2 : 1;
    return { width: n, depth: 1, cells: Array.from({ length: n }, (_, x) => ({ x, z: 0 })) };
  },

  build({ kit, style: s, fabric, frame, options: o, width }) {
    const w = width > 1 ? width - MARGIN * 2 - 0.3 : 0.86;
    const h = 0.28;
    const d = 0.2;
    const z = WALL_FACE + d / 2;
    const zf = WALL_FACE + d;
    const open = o.alette === 'aperte';
    const on = o.lucina === 'accesa';

    // Scocca: liscia e squadrata (moderno), più tonda con la griglia a listelli (classico).
    kit.rbox(w, h, d, frame.light, 0, Y0, z, s.finials ? 0.07 : 0.03);
    if (s.finials) {
      for (let i = 0; i < 5; i++) kit.rbox(w - 0.12, 0.014, 0.012, frame.main, 0, Y0 + 0.1 + i * 0.03, zf, 0.004);
    } else {
      kit.rbox(w - 0.02, 0.006, 0.01, frame.main, 0, Y0 + h * 0.62, zf - 0.002, 0.002); // la linea del frontale
    }
    // La bocca dell'aria in basso, con l'aletta chiusa o aperta.
    kit.rbox(w - 0.08, 0.05, 0.03, darker(frame.main, 0.25), 0, Y0 + 0.005, zf - 0.04, 0.01);
    const flap = kit.rbox(w - 0.1, 0.012, 0.09, frame.main, 0, Y0 - 0.006, zf - 0.04, 0.004);
    if (open) {
      flap.rotation.x = 0.6;
      flap.position.z += 0.03;
      flap.position.y -= 0.03;
      // Un filo d'aria fresca: tre righe chiare che scendono (brillano appena).
      kit.lit(0.6, () => {
        for (let i = 0; i < 3; i++) {
          const line = kit.rbox(0.012, 0.22, 0.004, 0xeaf6ff, -w * 0.25 + i * w * 0.25, Y0 - 0.32, zf + 0.12, 0.002);
          line.rotation.x = -0.5;
          line.material = (line.material as THREE.MeshStandardMaterial).clone();
          (line.material as THREE.MeshStandardMaterial).transparent = true;
          (line.material as THREE.MeshStandardMaterial).opacity = 0.45;
        }
      });
    }
    // Display e lucina.
    const led = () => {
      kit.rbox(0.08, 0.03, 0.006, on ? fabric.light : darker(frame.main, 0.4), w / 2 - 0.12, Y0 + 0.1, zf + 0.003, 0.004);
      kit.ball(0.009, on ? fabric.main : darker(frame.main, 0.3), w / 2 - 0.2, Y0 + 0.115, zf + 0.004, 6);
    };
    if (on) kit.lit(0.7, led);
    else led();
    if (on) kit.wallGlow(0.14, w / 2 - 0.14, Y0 + 0.11, zf + 0.002, fabric.light, 0.35);

    // Tubo a vista: la canalina che sale dal fianco fino al soffitto.
    if (o.tubo === 'vista') {
      const tx = -w / 2 + 0.06;
      slab(kit, s, 0.07, 3 - Y0 - h + 0.04, 0.06, frame.light, tx, Y0 + h - 0.04, WALL_FACE + 0.03);
    }
  },
};
