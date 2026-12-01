// Base "Robot aspirapolvere": forma, sopra, basetta.
// Colori: "corpo" = il guscio; "dettagli" = paraurti, pulsante e basetta.
// Sta in una cella come un mobile normale: si posa sopra un tappeto (come
// ogni mobile), ma non sotto un altro mobile. La spia accesa brilla.
import * as THREE from 'three';
import { paletteHex } from '../../palette';
import type { BaseDef } from '../types';

const R = 0.17;
const H = 0.08;
const LIFT = 0.012; // le ruote: il robot sta appena sollevato da terra

export const robot: BaseDef = {
  id: 'robot',
  name: 'Robot aspirapolvere',
  category: 'Tecnologia',
  styled: true,
  colorSlots: [
    { id: 'fabric', label: 'Corpo' },
    { id: 'frame', label: 'Dettagli' },
  ],
  slots: [
    {
      id: 'forma',
      label: 'Forma',
      default: 'tondo',
      options: [
        { id: 'tondo', label: 'Tondo' },
        { id: 'd', label: 'A forma di D' },
      ],
    },
    {
      id: 'sopra',
      label: 'Sopra',
      default: 'torretta',
      options: [
        { id: 'liscio', label: 'Liscio' },
        { id: 'torretta', label: 'Torretta' },
      ],
    },
    {
      id: 'basetta',
      label: 'Basetta',
      default: 'si',
      options: [
        { id: 'no', label: 'No' },
        { id: 'si', label: 'Sì' },
      ],
    },
  ],

  footprint: () => ({ width: 1, depth: 1, cells: [{ x: 0, z: 0 }] }),

  build({ kit, style: s, fabric, frame, options: o }) {
    const dock = o.basetta === 'si';
    // Con la basetta il robot è "a casa": attaccato a lei, contro il fondo della cella.
    const z = dock ? -0.18 : 0;
    const round = o.forma === 'tondo';

    // Il guscio: tondo, oppure a D (dietro squadrato, davanti tondo).
    kit.cylinder(R, R, H, fabric.main, 0, LIFT, z, 24);
    if (!round) kit.rbox(R * 2, H, R, fabric.main, 0, LIFT, z - R / 2, 0.02);
    // Paraurti sul davanti (una fascia), più scura.
    kit.add(halfBand(R + 0.006, H * 0.4), frame.dark, 0, LIFT + H * 0.35, z);
    // Il coperchio: piatto nel moderno, bombato nel classico.
    if (s.finials) {
      const dome = kit.ball(R * 0.92, fabric.light, 0, LIFT + H, z, 20);
      dome.scale.y = 0.18;
      kit.ball(0.03, frame.main, 0, LIFT + H + R * 0.17, z + 0.06, 10); // pulsante a pomello
    } else {
      kit.cylinder(R * 0.9, R * 0.9, 0.006, fabric.light, 0, LIFT + H, z, 24);
      kit.cylinder(0.03, 0.03, 0.008, frame.main, 0, LIFT + H, z + 0.07, 16);
    }
    const top = LIFT + H + (s.finials ? R * 0.16 : 0.006);
    if (o.sopra === 'torretta') {
      kit.cylinder(0.05, 0.055, 0.035, frame.deep, 0, top - 0.01, z - 0.06, 16);
      kit.cylinder(0.045, 0.045, 0.006, frame.light, 0, top + 0.025, z - 0.06, 16);
    }
    kit.lit(0.8, () => kit.ball(0.01, paletteHex('menta'), 0.05, top + 0.003, z + 0.07, 6)); // spia
    kit.shadow(R * 2.2, R * 2.2, 0, z);

    if (dock) {
      // La basetta: una pedana e uno schienale contro il fondo, con la lucina.
      const dz = -0.44;
      kit.rbox(0.3, 0.012, 0.12, frame.deep, 0, 0, dz + 0.06, 0.004);
      kit.rbox(0.28, 0.13, 0.07, frame.main, 0, 0, dz + 0.035, s.finials ? 0.03 : 0.012);
      kit.lit(0.8, () => kit.ball(0.012, paletteHex('menta'), 0, 0.1, dz + 0.072, 6));
      kit.shadow(0.32, 0.14, 0, dz + 0.06);
    }
  },
};

/** Metà di un anello alto `h` (la fascia del paraurti sul davanti), centrata sull'origine. */
function halfBand(r: number, h: number): THREE.BufferGeometry {
  return new THREE.CylinderGeometry(r, r, h, 20, 1, true, -Math.PI / 2, Math.PI);
}
