// Base "Pianta": tipo, vaso, altezza.
// Colori: "pianta" = foglie o cactus (nella fiorita sono i fiori, le foglie
// restano verdi); "vaso" = il vaso. Lo stile cambia il vaso: il classico ha
// il piede e un bordo più ricco.
import { NEUTRALS, darker, paletteHex, tonesOf, type Tones } from '../../palette';
import type { Kit } from '../kit';
import { leg } from '../parts';
import type { StyleRules } from '../styles';
import type { BaseDef } from '../types';

/** Quanto è grande la pianta (il vaso cresce meno). */
const SCALE: Record<string, number> = { piccola: 0.7, media: 1, grande: 1.3 };

export const pianta: BaseDef = {
  id: 'pianta',
  name: 'Pianta',
  category: 'Decorazioni',
  styled: true,
  colorSlots: [
    { id: 'fabric', label: 'Pianta' },
    { id: 'frame', label: 'Vaso' },
  ],
  slots: [
    {
      id: 'tipo',
      label: 'Tipo',
      default: 'foglie',
      options: [
        { id: 'foglie', label: 'Foglie larghe' },
        { id: 'cactus', label: 'Cactus' },
        { id: 'fiorita', label: 'Fiorita' },
      ],
    },
    {
      id: 'vaso',
      label: 'Vaso',
      default: 'tondo',
      options: [
        { id: 'tondo', label: 'Tondo' },
        { id: 'cilindro', label: 'Cilindro' },
        { id: 'cesto', label: 'Cesto' },
        { id: 'gambe', label: 'Su gambe' },
      ],
    },
    {
      id: 'altezza',
      label: 'Altezza',
      default: 'media',
      options: [
        { id: 'piccola', label: 'Piccola' },
        { id: 'media', label: 'Media' },
        { id: 'grande', label: 'Grande' },
      ],
    },
  ],

  footprint: () => ({ width: 1, depth: 1, cells: [{ x: 0, z: 0 }] }),

  build({ kit, style: s, fabric, frame, options: o }) {
    const k = SCALE[o.altezza];
    const potK = o.altezza === 'piccola' ? 0.8 : 1;
    const soil = pot(kit, s, o.vaso, potK, frame);
    if (o.tipo === 'cactus') cactus(kit, soil, k, fabric);
    else if (o.tipo === 'fiorita') flowering(kit, soil, k, fabric);
    else broadLeaves(kit, soil, k, fabric);
  },
};

/** Disegna il vaso e restituisce la quota della terra. */
function pot(kit: Kit, s: StyleRules, kind: string, k: number, c: Tones): number {
  let y = 0;
  if (kind === 'gambe') {
    // Ciotola su tre gambe dello stile.
    const h = 0.3 * k;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      leg(kit, s, Math.cos(a) * 0.15 * k, Math.sin(a) * 0.15 * k, h, c.deep);
    }
    y = h;
    kit.cylinder(0.22 * k, 0.14 * k, 0.24 * k, c.main, 0, y, 0, 12);
    kit.cylinder(0.235 * k, 0.225 * k, 0.04 * k, c.light, 0, y + 0.22 * k, 0, 12);
    y += 0.25 * k;
  } else if (kind === 'cilindro') {
    if (s.finials) kit.cylinder(0.21 * k, 0.22 * k, 0.05 * k, c.dark, 0, 0, 0, 12); // piede
    kit.cylinder(0.2 * k, 0.2 * k, 0.44 * k, c.main, 0, 0, 0, 12);
    if (s.finials) for (const by of [0.12, 0.32]) kit.cylinder(0.205 * k, 0.205 * k, 0.03 * k, c.light, 0, by * k, 0, 12);
    y = 0.44 * k;
  } else if (kind === 'cesto') {
    // Cesto intrecciato: fasce alternate chiare e scure, bordo arrotolato.
    kit.cylinder(0.25 * k, 0.2 * k, 0.36 * k, c.light, 0, 0, 0, 12);
    for (let i = 0; i < 4; i++) {
      const r = 0.2 + (0.05 * (i + 0.5)) / 4;
      kit.cylinder(r * k + 0.006, r * k + 0.004, 0.035 * k, c.dark, 0, (0.04 + i * 0.08) * k, 0, 12);
    }
    kit.cylinder(0.265 * k, 0.26 * k, 0.05 * k, c.main, 0, 0.33 * k, 0, 12);
    y = 0.37 * k;
  } else {
    // Tondo: svasato, con la fascia e il bordo (come la pianta della Fase 5).
    if (s.finials) kit.cylinder(0.15 * k, 0.19 * k, 0.06 * k, c.dark, 0, 0, 0, 12); // piede
    const base = s.finials ? 0.05 * k : 0;
    kit.cylinder(0.23 * k, 0.17 * k, 0.36 * k, c.main, 0, base, 0, 12);
    kit.cylinder(0.235 * k, 0.22 * k, 0.05 * k, c.dark, 0, base + 0.18 * k, 0, 12);
    kit.cylinder((s.finials ? 0.29 : 0.27) * k, 0.26 * k, 0.07 * k, c.light, 0, base + 0.33 * k, 0, 12);
    y = base + 0.385 * k;
  }
  kit.cylinder(0.21 * k, 0.21 * k, 0.02, NEUTRALS.soil, 0, y - 0.015, 0, 12); // terra
  return y;
}

/** Foglie larghe a spirale: le esterne basse e aperte, le interne alte e dritte. */
function broadLeaves(kit: Kit, y: number, k: number, c: Tones): void {
  const tones = [c.main, c.light, c.dark];
  const count = 11;
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1); // 0 = esterna, 1 = interna
    kit.leaf((0.55 + 0.35 * t) * k, (0.22 - 0.05 * t) * Math.sqrt(k), tones[i % 3], 0, y, 0, 1.0 - 0.75 * t, i * 2.4);
  }
}

/** Cactus: un fusto con due braccia e un fiorellino in cima. */
function cactus(kit: Kit, y: number, k: number, c: Tones): void {
  const h = 0.62 * k;
  const r = 0.11 * Math.sqrt(k);
  kit.cylinder(r, r * 1.08, h, c.main, 0, y, 0, 8);
  kit.ball(r, c.main, 0, y + h, 0, 8);
  // Braccia: un tratto orizzontale e uno verticale, ai due lati.
  const arms: [number, number, number][] = [[1, 0.3, 0.26], [-1, 0.45, 0.2]];
  for (const [side, at, len] of arms) {
    const ar = r * 0.6;
    const ay = y + h * at;
    const ax = side * (r + 0.06 * k);
    kit.tube(ar, c.light, [0, ay, 0], [ax, ay, 0.02]);
    kit.cylinder(ar, ar, len * k, c.light, ax, ay, 0.02, 8);
    kit.ball(ar, c.light, ax, ay + len * k, 0.02, 8);
  }
  // Puntini delle spine, chiari.
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4;
    kit.ball(0.012, c.pale, Math.sin(a) * r * 1.02, y + 0.1 * k + (i / 8) * h * 0.85, Math.cos(a) * r * 1.02, 4);
  }
  kit.ball(0.045 * Math.sqrt(k), paletteHex('rosa'), 0, y + h + r * 0.9, 0, 8);
}

/** Pianta fiorita: un cespuglio verde con i fiori del colore scelto in cima alle foglie. */
function flowering(kit: Kit, y: number, k: number, c: Tones): void {
  const green = tonesOf('salvia');
  const leafTones = [green.main, green.dark, darker(green.main, 0.25)];
  const count = 12;
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const len = (0.38 + 0.18 * t) * k;
    const tilt = 0.95 - 0.6 * t;
    const turn = i * 2.4;
    kit.leaf(len, 0.15 * Math.sqrt(k), leafTones[i % 3], 0, y, 0, tilt, turn);
    // Un fiore sulla punta di una foglia sì e una no (punta = lunghezza x direzione).
    if (i % 2 === 0) {
      const tip = len * 0.92;
      const fx = tip * Math.sin(tilt) * Math.sin(turn);
      const fy = y + tip * Math.cos(tilt);
      const fz = tip * Math.sin(tilt) * Math.cos(turn);
      const petal = 0.05 * Math.sqrt(k);
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        kit.ball(petal, i % 4 === 0 ? c.main : c.light, fx + Math.cos(a) * petal * 0.9, fy, fz + Math.sin(a) * petal * 0.9, 6);
      }
      kit.ball(petal * 0.7, paletteHex('limone'), fx, fy + petal * 0.4, fz, 6);
    }
  }
}
