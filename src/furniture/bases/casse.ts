// Base "Casse": tipo, griglia, quante.
// Colori: "tessuto" = la tela davanti (o i coni, senza tela); "mobile" = il
// corpo della cassa e il piedistallo. Una cassa sta in una cella; la coppia
// ne occupa due, una cassa per cella (da mettere ai lati della TV, per esempio).
import { speaker, type SpeakerKind } from '../tech';
import type { BaseDef } from '../types';

export const casse: BaseDef = {
  id: 'casse',
  name: 'Casse',
  category: 'Tecnologia',
  styled: true,
  colorSlots: [
    { id: 'fabric', label: 'Tessuto' },
    { id: 'frame', label: 'Mobile' },
  ],
  slots: [
    {
      id: 'tipo',
      label: 'Tipo',
      default: 'colonna',
      options: [
        { id: 'colonna', label: 'A colonna' },
        { id: 'scaffale', label: 'Su piedistallo' },
      ],
    },
    {
      id: 'griglia',
      label: 'Davanti',
      default: 'si',
      options: [
        { id: 'si', label: 'Con tela' },
        { id: 'no', label: 'Coni a vista' },
      ],
    },
    {
      id: 'quante',
      label: 'Quante',
      default: 'una',
      options: [
        { id: 'una', label: 'Una' },
        { id: 'coppia', label: 'Coppia' },
      ],
    },
  ],

  footprint(o) {
    const n = o.quante === 'coppia' ? 2 : 1;
    return { width: n, depth: 1, cells: Array.from({ length: n }, (_, x) => ({ x, z: 0 })) };
  },

  build({ kit, style: s, fabric, frame, options: o, width }) {
    const kind = o.tipo as SpeakerKind;
    const z = -0.12;
    for (let i = 0; i < width; i++) {
      const x = -width / 2 + i + 0.5;
      speaker(kit, s, kind, o.griglia === 'si', x, z, fabric, frame);
      kit.shadow(kind === 'colonna' ? 0.36 : 0.3, kind === 'colonna' ? 0.38 : 0.3, x, z);
    }
  },
};
