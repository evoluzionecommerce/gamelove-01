// Base "Domotica" (a parete): tipo, bordo, luce.
// Colori: "luce" = lo schermo o la lucina; "placca" = il corpo sul muro.
// Un piccolo oggetto appeso: termostato tondo, pannello touch o interruttore
// smart. Si aggancia a una parete (regole in walls.ts) come un quadro e non
// occupa il pavimento. Acceso, lo schermo brilla e lascia un piccolo alone
// sul muro (niente luci vere).
import { paletteHex, type Tones } from '../../palette';
import type { Kit } from '../kit';
import { WALL_FACE, slab } from '../parts';
import type { StyleRules } from '../styles';
import { SCREEN_OFF } from '../tech';
import type { BaseDef } from '../types';

/** Altezza del centro, per tipo: l'interruttore sta dove arriva la mano. */
const CENTER_Y: Record<string, number> = { termostato: 1.45, pannello: 1.4, interruttore: 1.1 };

export const domotica: BaseDef = {
  id: 'domotica',
  name: 'Domotica',
  category: 'Tecnologia',
  styled: true,
  wall: { blocksFloor: false },
  colorSlots: [
    { id: 'fabric', label: 'Luce' },
    { id: 'frame', label: 'Placca' },
  ],
  slots: [
    {
      id: 'tipo',
      label: 'Tipo',
      default: 'termostato',
      options: [
        { id: 'termostato', label: 'Termostato' },
        { id: 'pannello', label: 'Pannello' },
        { id: 'interruttore', label: 'Interruttore' },
      ],
    },
    {
      id: 'bordo',
      label: 'Bordo',
      default: 'sottile',
      options: [
        { id: 'sottile', label: 'Sottile' },
        { id: 'spesso', label: 'Spesso' },
      ],
    },
    {
      id: 'luce',
      label: 'Luce',
      default: 'accesa',
      options: [
        { id: 'accesa', label: 'Accesa' },
        { id: 'spenta', label: 'Spenta' },
      ],
    },
  ],

  footprint: () => ({ width: 1, depth: 1, cells: [{ x: 0, z: 0 }] }),

  build({ kit, style: s, fabric, frame, options: o }) {
    const y = CENTER_Y[o.tipo];
    const on = o.luce === 'accesa';
    const wide = o.bordo === 'spesso';
    /** Disegna la parte che si accende: brilla se è accesa. */
    const glow = (draw: () => void) => (on ? kit.lit(0.55, draw) : draw());
    if (o.tipo === 'termostato') thermostat(kit, s, y, wide, on, fabric, frame, glow);
    else if (o.tipo === 'pannello') panel(kit, s, y, wide, on, fabric, frame, glow);
    else smartSwitch(kit, s, y, wide, on, fabric, frame, glow);
    if (on) kit.wallGlow(o.tipo === 'pannello' ? 0.32 : 0.22, 0, y, WALL_FACE + 0.004, fabric.light, 0.5);
  },
};

type Glow = (draw: () => void) => void;

/**
 * Termostato tondo. Moderno: un disco liscio con lo schermo tondo e un
 * puntino. Classico: la ghiera con le tacche tutt'intorno e la lancetta.
 */
function thermostat(kit: Kit, s: StyleRules, y: number, wide: boolean, on: boolean, c: Tones, f: Tones, glow: Glow): void {
  const r = wide ? 0.11 : 0.085;
  const t = 0.035;
  kit.roll(r, t, f.main, 0, y, WALL_FACE + t / 2, 'z', 28);
  if (s.finials) kit.roll(r + 0.012, 0.012, f.dark, 0, y, WALL_FACE + 0.006, 'z', 28);
  const zf = WALL_FACE + t;
  const sr = r * 0.68;
  glow(() => kit.roll(sr, 0.006, on ? c.light : SCREEN_OFF, 0, y, zf + 0.003, 'z', 24));
  if (s.finials) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const tick = kit.rbox(0.006, 0.018, 0.006, f.deep, Math.sin(a) * (r * 0.84), y + Math.cos(a) * (r * 0.84) - 0.009, zf + 0.003, 0.001);
      tick.rotation.z = -a;
    }
    const needle = kit.rbox(0.008, sr * 0.8, 0.006, f.deep, 0, y, zf + 0.009, 0.002);
    needle.geometry.translate(0, sr * 0.4, 0); // il perno in fondo alla lancetta
    needle.position.y = y;
    needle.rotation.z = -0.7;
  } else {
    glow(() => kit.rbox(sr * 0.7, 0.03, 0.004, on ? c.pale : f.dark, 0, y - 0.01, zf + 0.008, 0.002)); // i numeri
    kit.ball(0.008, paletteHex('menta'), 0, y + sr * 0.6, zf + 0.008, 6);
  }
}

/**
 * Pannello touch: un rettangolo con lo schermo e quattro "pulsanti" colorati.
 * Nel classico ha la cornice in rilievo e quattro viti agli angoli.
 */
function panel(kit: Kit, s: StyleRules, y: number, wide: boolean, on: boolean, c: Tones, f: Tones, glow: Glow): void {
  const w = 0.24;
  const h = 0.17;
  const b = wide ? 0.045 : 0.018;
  const t = 0.025;
  slab(kit, s, w + b * 2, h + b * 2, t, f.main, 0, y - h / 2 - b, WALL_FACE + t / 2);
  const zf = WALL_FACE + t;
  if (s.finials) {
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) kit.ball(0.009, f.deep, sx * (w / 2 + b / 2), y + sy * (h / 2 + b / 2), zf, 6);
  }
  glow(() => {
    kit.rbox(w, h, 0.006, on ? c.deep : SCREEN_OFF, 0, y - h / 2, zf + 0.003, 0.003);
    if (!on) return;
    const tiles = [c.pale, c.light, paletteHex('limone'), c.main];
    tiles.forEach((color, i) => {
      const tx = (i % 2 === 0 ? -1 : 1) * w * 0.22;
      const ty = y + (i < 2 ? 1 : -1) * h * 0.2;
      kit.rbox(w * 0.36, h * 0.3, 0.004, color, tx, ty - h * 0.15, zf + 0.008, 0.003);
    });
  });
}

/**
 * Interruttore smart. Moderno: una placca quadrata con il tasto piatto e la
 * lucina. Classico: una placca tonda con la levetta e il cerchietto di luce.
 */
function smartSwitch(kit: Kit, s: StyleRules, y: number, wide: boolean, on: boolean, c: Tones, f: Tones, glow: Glow): void {
  const t = 0.014;
  const zf = WALL_FACE + t;
  if (s.finials) {
    const r = wide ? 0.07 : 0.055;
    kit.roll(r, t, f.main, 0, y, WALL_FACE + t / 2, 'z', 24);
    kit.roll(r * 0.4, 0.012, f.dark, 0, y, zf + 0.006, 'z', 16);
    kit.tube(0.007, f.light, [0, y, zf + 0.012], [0, y + 0.03, zf + 0.04]);
    glow(() => kit.roll(0.008, 0.004, on ? c.light : f.deep, 0, y - r * 0.7, zf + 0.002, 'z', 10));
    return;
  }
  const size = wide ? 0.14 : 0.1;
  kit.rbox(size, size, t, f.main, 0, y - size / 2, WALL_FACE + t / 2, 0.006);
  kit.rbox(size * 0.6, size * 0.66, 0.01, f.light, 0, y - size * 0.33, zf + 0.005, 0.005);
  glow(() => kit.rbox(size * 0.3, 0.008, 0.004, on ? c.light : f.dark, 0, y - size * 0.38, zf + 0.012, 0.002));
}
