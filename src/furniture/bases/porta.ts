// Base "Porta": larghezza, anta, maniglia, chiusa o aperta.
// Colori: "anta" = l'anta (o le due ante); "cornice" = cornice, soglia e maniglia.
// Si aggancia a una parete (regole in walls.ts) e tiene libere le celle del
// pavimento davanti. Il modello ha il dietro contro il muro (z = WALL_FACE).
import { darker, lighter, paletteHex } from '../../palette';
import { CASING_T, WALL_FACE, casing, doorHandle, doorLeaf, slab, type DoorHandle, type DoorPanel } from '../parts';
import type { BaseDef } from '../types';

/** Altezza dell'apertura (la parete è alta 3). */
const OPENING_H = 2.15;
/** Il vetro: un cielo quasi bianco (sempre dalla tavolozza). */
const GLASS = lighter(paletteHex('cielo'), 0.35);
/** Oltre la porta aperta: la stanza accanto, in penombra (muro e pavimento). */
const BEYOND_WALL = darker(paletteHex('cacao'), 0.35);
const BEYOND_FLOOR = darker(paletteHex('sabbia'), 0.35);
/** Le ante stanno davanti al battiscopa (che sporge 0.05 dal muro), dietro il filo della cornice. */
const LEAF_Z = WALL_FACE + 0.052;
/** Quanto si apre l'anta aperta (radianti): un po' meno di un angolo retto. */
const OPEN_ANGLE = 1.25;

export const porta: BaseDef = {
  id: 'porta',
  name: 'Porta',
  category: 'Struttura',
  styled: true,
  wall: { blocksFloor: true },
  colorSlots: [
    { id: 'fabric', label: 'Anta' },
    { id: 'frame', label: 'Cornice' },
  ],
  slots: [
    {
      id: 'larghezza',
      label: 'Larghezza',
      default: '1',
      options: [
        { id: '1', label: 'Singola' },
        { id: '2', label: 'Doppia' },
      ],
    },
    {
      id: 'anta',
      label: 'Anta',
      default: 'pannelli',
      options: [
        { id: 'liscia', label: 'Liscia' },
        { id: 'pannelli', label: 'A pannelli' },
        { id: 'vetro', label: 'Con vetro' },
      ],
    },
    {
      id: 'maniglia',
      label: 'Maniglia',
      default: 'leva',
      options: [
        { id: 'leva', label: 'A leva' },
        { id: 'pomello', label: 'Pomello' },
        { id: 'maniglione', label: 'Maniglione' },
      ],
    },
    {
      id: 'apertura',
      label: 'Apertura',
      default: 'chiusa',
      options: [
        { id: 'chiusa', label: 'Chiusa' },
        { id: 'aperta', label: 'Aperta' },
      ],
    },
  ],

  footprint(o) {
    const w = Number(o.larghezza);
    return { width: w, depth: 1, cells: Array.from({ length: w }, (_, x) => ({ x, z: 0 })) };
  },

  build({ kit, style: s, fabric, frame, options: o, width }) {
    const ow = width - (s.finials ? 0.4 : 0.3);
    const oh = OPENING_H;
    casing(kit, s, ow, oh, 0, frame, false, true);
    // Soglia sul pavimento, da un lato all'altro dell'apertura.
    slab(kit, s, ow + 0.02, 0.018, CASING_T + 0.06, frame.dark, 0, 0, WALL_FACE + (CASING_T + 0.06) / 2);

    const open = o.apertura === 'aperta';
    if (open) {
      // Il "buco" nel muro: si vede la stanza accanto in penombra.
      kit.rbox(ow, oh, 0.01, BEYOND_WALL, 0, 0, LEAF_Z - 0.003, 0);
      kit.rbox(ow, 0.5, 0.012, BEYOND_FLOOR, 0, 0, LEAF_Z - 0.001, 0);
    }

    // Una o due ante, col cardine sul lato esterno; aperte girano verso la stanza.
    const leaves: { hinge: number; dir: 1 | -1 }[] =
      width > 1 ? [{ hinge: -ow / 2, dir: 1 }, { hinge: ow / 2, dir: -1 }] : [{ hinge: -ow / 2, dir: 1 }];
    const lw = ow / leaves.length - (leaves.length > 1 ? 0.006 : 0.004);
    for (const { hinge, dir } of leaves) {
      kit.pivot(hinge, 0.012, LEAF_Z, open ? -dir * OPEN_ANGLE : 0, () => {
        doorLeaf(kit, s, lw, oh - 0.02, o.anta as DoorPanel, fabric, GLASS, dir);
        doorHandle(kit, s, o.maniglia as DoorHandle, dir * (lw - 0.09), frame.deep, dir);
      });
    }
  },
};
