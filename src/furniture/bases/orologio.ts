// Base "Orologio da parete": forma, segni, misura, pendolo.
// Colori: "cassa" = il corpo dell'orologio, le lancette e il pendolo;
// "quadrante" = il fondo dove girano le lancette. Si aggancia a una parete
// (regole in walls.ts), in alto, e non occupa il pavimento.
import { slab, WALL_FACE } from '../parts';
import type { BaseDef } from '../types';

const RADIUS: Record<string, number> = { piccolo: 0.2, grande: 0.3 };
/** Il centro del quadrante: più in alto dei quadri. */
const CENTER_Y = 1.98;
const BODY_T = 0.06;

export const orologio: BaseDef = {
  id: 'orologio',
  name: 'Orologio',
  category: 'Decorazioni',
  styled: true,
  wall: { blocksFloor: false },
  colorSlots: [
    { id: 'frame', label: 'Cassa' },
    { id: 'fabric', label: 'Quadrante' },
  ],
  slots: [
    {
      id: 'forma',
      label: 'Forma',
      default: 'tondo',
      options: [
        { id: 'tondo', label: 'Tondo' },
        { id: 'quadrato', label: 'Quadrato' },
        { id: 'sole', label: 'A raggiera' },
      ],
    },
    {
      id: 'segni',
      label: 'Segni',
      default: 'tacche',
      options: [
        { id: 'tacche', label: 'Tacche' },
        { id: 'punti', label: 'Punti' },
        { id: 'nessuno', label: 'Nessuno' },
      ],
    },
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
      id: 'pendolo',
      label: 'Pendolo',
      default: 'no',
      options: [
        { id: 'no', label: 'No' },
        { id: 'si', label: 'Sì' },
      ],
    },
  ],

  footprint: () => ({ width: 1, depth: 1, cells: [{ x: 0, z: 0 }] }),

  build({ kit, style: s, fabric, frame, options: o }) {
    const r = RADIUS[o.misura];
    const cy = CENTER_Y;
    const zb = WALL_FACE + BODY_T / 2;
    const zf = WALL_FACE + BODY_T; // davanti della cassa

    // Il pendolo: una cassetta aperta sotto l'orologio, con l'asta e il disco.
    if (o.pendolo === 'si') {
      const pw = r * 0.9;
      const ph = 0.62;
      const top = cy - r * 0.6;
      const y0 = top - ph;
      slab(kit, s, pw, ph, 0.025, frame.deep, 0, y0, WALL_FACE + 0.0125); // fondo
      for (const sx of [-1, 1]) slab(kit, s, 0.035, ph, 0.07, frame.main, sx * (pw / 2 - 0.0175), y0, WALL_FACE + 0.035);
      slab(kit, s, pw + 0.04, 0.04, 0.08, frame.dark, 0, y0 - 0.04, WALL_FACE + 0.04);
      const swing = 0.15;
      const bobY = y0 + 0.14;
      const rod = kit.rbox(0.012, top - bobY, 0.01, frame.light, 0, bobY, WALL_FACE + 0.04, 0.003);
      rod.rotation.z = swing;
      rod.position.x = Math.sin(swing) * ((top - bobY) / 2); // l'asta ruota intorno al suo centro: in cima resta in x = 0
      const bob = kit.roll(0.065, 0.02, frame.light, Math.sin(swing) * (top - bobY), bobY, WALL_FACE + 0.045, 'z', 28);
      if (s.finials) bob.scale.x = 1.15;
    }

    // La cassa.
    if (o.forma === 'quadrato') {
      slab(kit, s, r * 2.1, r * 2.1, BODY_T, frame.main, 0, cy - r * 1.05, zb);
    } else {
      kit.roll(r * 1.06, BODY_T, frame.main, 0, cy, zb, 'z', 28);
      if (o.forma === 'sole') {
        // I raggi tutto intorno (nel classico finiscono con una pallina).
        const n = 16;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          const len = i % 2 === 0 ? r * 0.75 : r * 0.5;
          const from: [number, number, number] = [Math.cos(a) * r, cy + Math.sin(a) * r, zb];
          const to: [number, number, number] = [Math.cos(a) * (r + len), cy + Math.sin(a) * (r + len), zb];
          kit.tube(0.012, frame.dark, from, to, 6);
          if (s.finials) kit.ball(0.025, frame.main, ...to, 6);
        }
      }
    }
    if (s.finials) kit.roll(r * 0.95, 0.012, frame.deep, 0, cy, zf + 0.006, 'z', 28); // bordino

    // Il quadrante.
    kit.roll(r * 0.88, 0.012, fabric.light, 0, cy, zf + 0.012, 'z', 28);
    const zm = zf + 0.02;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const big = i % 3 === 0;
      const rr = r * 0.72;
      const x = Math.sin(a) * rr;
      const y = cy + Math.cos(a) * rr;
      if (o.segni === 'punti') {
        kit.ball(big ? 0.022 : 0.013, frame.deep, x, y, zm, 6);
      } else if (o.segni === 'tacche') {
        const len = big ? r * 0.17 : r * 0.09;
        const m = kit.rbox(0.014, len, 0.006, frame.deep, x, y - len / 2, zm, 0.002);
        m.rotation.z = -a;
      }
    }

    // Le lancette: le dieci e dieci.
    const hand = (len: number, angle: number, w: number) => {
      const m = kit.rbox(w, len, 0.006, frame.deep, Math.sin(angle) * (len / 2), cy + Math.cos(angle) * (len / 2) - len / 2, zm + 0.006, 0.002);
      m.rotation.z = -angle;
    };
    hand(r * 0.45, -Math.PI / 3, 0.024);
    hand(r * 0.68, Math.PI / 3, 0.016);
    kit.ball(0.02, frame.dark, 0, cy, zm + 0.01, 8);
  },
};
