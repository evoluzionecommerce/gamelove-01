// Base "Lampada da terra": tipo, paralume, altezza.
// Colori: "paralume" = il paralume; "struttura" = base e asta. Lo stile
// cambia la base (disco piatto o cupola tornita) e i bordini del paralume.
import { lampShade, type ShadeKind } from '../parts';
import type { BaseDef } from '../types';

const HEIGHTS: Record<string, number> = { media: 1.45, alta: 1.8 };
const SHADE_R = 0.2;
const SHADE_H = 0.28;

export const lampada: BaseDef = {
  id: 'lampada',
  name: 'Lampada',
  category: 'Decorazioni',
  styled: true,
  colorSlots: [
    { id: 'fabric', label: 'Paralume' },
    { id: 'frame', label: 'Struttura' },
  ],
  slots: [
    {
      id: 'tipo',
      label: 'Tipo',
      default: 'dritta',
      options: [
        { id: 'dritta', label: 'Dritta' },
        { id: 'arco', label: 'Ad arco' },
        { id: 'treppiede', label: 'Treppiede' },
      ],
    },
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
      id: 'altezza',
      label: 'Altezza',
      default: 'alta',
      options: [
        { id: 'media', label: 'Media' },
        { id: 'alta', label: 'Alta' },
      ],
    },
  ],

  footprint: () => ({ width: 1, depth: 1, cells: [{ x: 0, z: 0 }] }),

  build({ kit, style: s, fabric, frame, options: o }) {
    const H = HEIGHTS[o.altezza];
    const shade = o.paralume as ShadeKind;
    const shadeH = shade === 'globo' ? SHADE_R * 2 : SHADE_H;
    const pole = 0.018;

    /** Base appoggiata a terra in (x, z): disco (moderno) o cupola con pallina (classico). */
    const foot = (x: number, z: number): number => {
      if (!s.finials) {
        kit.cylinder(0.17, 0.18, 0.035, frame.dark, x, 0, z, 18);
        return 0.035;
      }
      kit.cylinder(0.11, 0.19, 0.08, frame.dark, x, 0, z, 14);
      kit.ball(0.05, frame.main, x, 0.1, z, 8);
      return 0.12;
    };
    /** Asta verticale da y0 a y1; nel classico con due "nodi" torniti. */
    const stem = (x: number, z: number, y0: number, y1: number) => {
      kit.cylinder(pole, pole, y1 - y0, frame.main, x, y0, z, 8);
      if (s.finials) for (const f of [0.35, 0.7]) kit.ball(0.032, frame.dark, x, y0 + (y1 - y0) * f, z, 8);
    };

    if (o.tipo === 'arco') {
      // L'asta sale da un lato, fa un mezzo cerchio e il paralume pende dall'altro lato.
      // L'arco sta lungo x: guardando la stanza si vede di fianco, non di punta.
      const R = 0.23;
      const yTop = H - R;
      const bx = -R;
      kit.rbox(0.2, 0.07, 0.26, frame.dark, bx - 0.02, 0, 0, s.edge); // base pesante
      stem(bx, 0, 0.07, yTop);
      const steps = 8;
      let prev: [number, number, number] = [bx, yTop, 0];
      for (let i = 1; i <= steps; i++) {
        const a = Math.PI - (i / steps) * Math.PI; // da sinistra (π) a destra (0)
        const p: [number, number, number] = [Math.cos(a) * R, yTop + Math.sin(a) * R, 0];
        kit.tube(pole, frame.main, prev, p);
        kit.ball(pole, frame.main, ...p, 6);
        prev = p;
      }
      kit.cylinder(pole, pole, 0.06, frame.main, prev[0], yTop - 0.06, prev[2], 8);
      lampShade(kit, s, shade, SHADE_R, shadeH, fabric, prev[0], yTop - 0.06 - shadeH, prev[2]);
      return;
    }

    let y0: number;
    if (o.tipo === 'treppiede') {
      // Tre gambe inclinate che si uniscono a metà altezza.
      const joint = H * 0.5;
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
        kit.tube(0.02, frame.dark, [Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3], [0, joint, 0]);
      }
      kit.ball(0.035, frame.dark, 0, joint, 0, 8);
      y0 = joint;
    } else {
      y0 = foot(0, 0);
    }
    const shadeY = H - shadeH;
    stem(0, 0, y0, shadeY + (shade === 'globo' ? 0 : 0.1));
    lampShade(kit, s, shade, SHADE_R, shadeH, fabric, 0, shadeY, 0);
  },
};
