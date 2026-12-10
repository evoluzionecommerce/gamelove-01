// Base "Finestra": larghezza, ante, davanzale, tende.
// Colori: "telaio" = cornice e ante; "dettagli" = tende e davanzale.
// Si aggancia a una parete (regole in walls.ts) a mezza altezza e NON occupa
// celle del pavimento: sotto ci può stare un mobile basso. Davanti, sul
// pavimento, una chiazza di luce leggera (un solo rettangolo sfumato).
import { lighter, paletteHex } from '../../palette';
import { WALL_FACE, casing, curtain, pad, slab, windowSash } from '../parts';
import type { BaseDef } from '../types';

/** Quota del davanzale: più in alto di un comodino o di una scrivania. */
const SILL_Y = 0.95;
const OPENING_H = 1.3;
/** Il vetro: un cielo quasi bianco (sempre dalla tavolozza). */
const GLASS = lighter(paletteHex('blu~1'), 0.3);
/** Dove stanno i vetri: appena davanti al muro, ben dietro il filo della cornice. */
const GLASS_Z = WALL_FACE + 0.02;

export const finestra: BaseDef = {
  id: 'finestra',
  name: 'Finestra',
  styled: true,
  wall: { blocksFloor: false, bands: ['media', 'alta'] },
  colorSlots: [
    { id: 'frame', label: 'Telaio' },
    { id: 'fabric', label: 'Dettagli' },
  ],
  slots: [
    {
      id: 'larghezza',
      label: 'Larghezza',
      default: '1',
      options: [
        { id: '1', label: 'Stretta' },
        { id: '2', label: 'Media' },
        { id: '3', label: 'Larga' },
      ],
    },
    {
      id: 'ante',
      label: 'Ante',
      default: 'due',
      options: [
        { id: 'una', label: 'Una' },
        { id: 'due', label: 'Due' },
        { id: 'tre', label: 'Tre', onlyIf: { larghezza: '3' } },
      ],
    },
    {
      id: 'davanzale',
      label: 'Davanzale',
      default: 'si',
      options: [
        { id: 'si', label: 'Sì' },
        { id: 'no', label: 'No' },
      ],
    },
    {
      id: 'tende',
      label: 'Tende',
      default: 'laterali',
      options: [
        { id: 'nessuna', label: 'Nessuna' },
        { id: 'laterali', label: 'Ai lati' },
        { id: 'pacchetto', label: 'A pacchetto' },
      ],
    },
  ],

  footprint(o) {
    const w = Number(o.larghezza);
    return { width: w, depth: 1, cells: Array.from({ length: w }, (_, x) => ({ x, z: 0 })) };
  },

  build({ kit, style: s, fabric, frame, options: o, width }) {
    const ow = width - (s.finials ? 0.44 : 0.34);
    const oh = OPENING_H;
    const y0 = SILL_Y;
    const top = y0 + oh;
    const b = casing(kit, s, ow, oh, y0, frame, true, false);

    // Le ante, una accanto all'altra.
    const n = o.ante === 'tre' ? 3 : o.ante === 'due' ? 2 : 1;
    const sw = ow / n;
    for (let i = 0; i < n; i++) windowSash(kit, s, sw, oh, -ow / 2 + sw * (i + 0.5), y0, GLASS_Z, frame, GLASS);

    // La luce che entra: chiazza chiara sul pavimento davanti alla finestra.
    kit.lightPatch(ow + 0.2, 1.7, 0, WALL_FACE);

    if (o.davanzale === 'si') {
      const sd = 0.2;
      slab(kit, s, ow + b * 2 + 0.08, 0.05, sd, fabric.light, 0, y0 - 0.045, WALL_FACE + sd / 2);
      if (s.finials) {
        // Due mensoline sotto il davanzale.
        for (const sx of [-1, 1]) slab(kit, s, 0.05, 0.12, sd * 0.7, fabric.main, sx * (ow / 2), y0 - 0.165, WALL_FACE + sd * 0.35);
      }
    }

    if (o.tende === 'pacchetto') {
      // Tenda a pacchetto: un telo raccolto in alto, con le pieghe orizzontali.
      const h = oh * 0.34;
      const z = GLASS_Z + 0.06;
      pad(kit, s, ow - 0.02, h, 0.05, fabric.main, 0, top - h, z);
      for (let k = 0; k < 3; k++) kit.rbox(ow - 0.03, 0.04, 0.06, fabric.dark, 0, top - h + 0.02 + k * (h / 3.2), z, 0.02);
      return;
    }
    if (o.tende === 'laterali') {
      // Bastone sopra la finestra e due teli ai lati (dentro la larghezza della parete occupata).
      const rodY = top + b + (s.finials ? 0.16 : 0.08);
      const z = WALL_FACE + 0.26;
      const rodL = width - 0.08;
      kit.roll(0.018, rodL, frame.deep, 0, rodY, z, 'x');
      for (const sx of [-1, 1]) {
        kit.rbox(0.02, 0.02, z - WALL_FACE, frame.deep, sx * (rodL / 2 - 0.08), rodY - 0.01, (z + WALL_FACE) / 2, 0.004); // staffa
        if (s.finials) kit.ball(0.035, frame.deep, sx * (rodL / 2 + 0.02), rodY, z, 8);
      }
      const cw = Math.min(0.24, 0.12 + width * 0.05);
      const bottom = o.davanzale === 'si' ? y0 - 0.35 : y0 - 0.15;
      for (const sx of [-1, 1] as const) {
        curtain(kit, s, cw, rodY - 0.02, bottom, sx * (width / 2 - 0.05 - cw / 2), z, fabric, sx);
      }
    }
  },
};
