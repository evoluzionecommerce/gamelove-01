// Base "Tappeto": misura, forma, motivo, frange.
// Colori: "fondo" = il tappeto; "motivo" = bordo, righe e disegni.
// Sta nello strato "sotto" (regole in layers.ts): i mobili si posano sopra
// di lui e lui sotto di loro; due tappeti non si sovrappongono. È sottile:
// tutto resta sotto `UNDER_TOP` (constants.ts).
import { UNDER_TOP } from '../../constants';
import type { Tones } from '../../palette';
import type { Kit } from '../kit';
import type { StyleRules } from '../styles';
import type { BaseDef } from '../types';

/** Spessore del fondo e di ogni strato del motivo. */
const BASE_T = 0.01;
const MOTIF_T = 0.004;
/** Quanto il tappeto resta dentro le sue celle (le frange arrivano fino al bordo). */
const INSET = 0.09;

const SIZES: Record<string, [number, number]> = {
  '1x2': [1, 2],
  '2x2': [2, 2],
  '2x3': [2, 3],
  '3x3': [3, 3],
};

export const tappeto: BaseDef = {
  id: 'tappeto',
  name: 'Tappeto',
  category: 'Decorazioni',
  styled: true,
  layer: 'under',
  colorSlots: [
    { id: 'fabric', label: 'Fondo' },
    { id: 'frame', label: 'Motivo' },
  ],
  slots: [
    {
      id: 'misura',
      label: 'Misura',
      default: '2x3',
      options: Object.keys(SIZES).map((id) => ({ id, label: id.replace('x', ' x ') })),
    },
    {
      id: 'forma',
      label: 'Forma',
      default: 'rettangolare',
      options: [
        { id: 'rettangolare', label: 'Rettangolare' },
        { id: 'tondo', label: 'Tondo' },
      ],
    },
    {
      id: 'motivo',
      label: 'Motivo',
      default: 'bordo',
      options: [
        { id: 'unito', label: 'Tinta unita' },
        { id: 'bordo', label: 'Bordo' },
        { id: 'righe', label: 'Righe' },
      ],
    },
    {
      id: 'frange',
      label: 'Frange',
      default: 'no',
      options: [
        { id: 'no', label: 'No' },
        { id: 'si', label: 'Sì', onlyIf: { forma: 'rettangolare' } },
      ],
    },
  ],

  footprint(o) {
    const [width, depth] = SIZES[o.misura];
    const cells: { x: number; z: number }[] = [];
    for (let x = 0; x < width; x++) for (let z = 0; z < depth; z++) cells.push({ x, z });
    return { width, depth, cells };
  },

  build({ kit, style: s, fabric, frame, options: o, width, depth }) {
    const w = width - INSET * 2;
    const d = depth - INSET * 2;
    if (o.forma === 'tondo') roundRug(kit, s, o.motivo, w, d, fabric, frame);
    else rectRug(kit, s, o.motivo, w, d, fabric, frame);
    if (o.frange === 'si') fringes(kit, w, d, fabric);
  },
};

/** Quota dello strato `k` del motivo (0 = appena sopra il fondo). */
const layerY = (k: number) => BASE_T + MOTIF_T * k;

function rectRug(kit: Kit, s: StyleRules, motif: string, w: number, d: number, c: Tones, m: Tones): void {
  const flat = (rw: number, rd: number, color: number, k: number, x = 0, z = 0) =>
    kit.rbox(rw, k < 0 ? BASE_T : MOTIF_T, rd, color, x, k < 0 ? 0 : layerY(k), z, 0.003);
  flat(w, d, c.main, -1);
  if (motif === 'bordo') {
    // Una cornice di colore e il fondo dentro; nel classico doppia, con un rombo al centro.
    const b = Math.min(w, d) * 0.1;
    flat(w - 0.04, d - 0.04, m.main, 0);
    flat(w - 0.04 - b * 2, d - 0.04 - b * 2, c.main, 1);
    if (s.finials) {
      flat(w - 0.04 - b * 3, d - 0.04 - b * 3, m.light, 2);
      flat(w - 0.04 - b * 3.6, d - 0.04 - b * 3.6, c.light, 3);
      const r = Math.min(w, d) * 0.22;
      const diamond = flat(r, r, m.main, 4);
      diamond.rotation.y = Math.PI / 4;
    }
    return;
  }
  if (motif === 'righe') {
    // Righe di traverso al lato lungo; nel classico sottili e fitte, con un bordino.
    const along = d >= w ? 'z' : 'x';
    const L = along === 'z' ? d : w;
    const W = along === 'z' ? w : d;
    const n = s.finials ? 9 : 5;
    const step = L / n;
    const band = step * (s.finials ? 0.35 : 0.5);
    for (let i = 1; i < n; i += s.finials ? 1 : 2) {
      const p = -L / 2 + step * i + (s.finials ? 0 : step / 2); // il centro della riga
      if (along === 'z') flat(W - 0.02, band, i % 4 === 1 ? m.main : m.light, 0, 0, p);
      else flat(band, W - 0.02, i % 4 === 1 ? m.main : m.light, 0, p, 0);
    }
    if (s.finials) {
      const t = 0.035;
      for (const sx of [-1, 1]) {
        if (along === 'z') flat(t, d - 0.02, m.dark, 1, sx * (w / 2 - t / 2 - 0.01), 0);
        else flat(w - 0.02, t, m.dark, 1, 0, sx * (d / 2 - t / 2 - 0.01));
      }
    }
    return;
  }
  // Tinta unita: solo un bordino appena più scuro del fondo.
  flat(w - 0.02, d - 0.02, c.dark, 0);
  flat(w - 0.08, d - 0.08, c.main, 1);
}

function roundRug(kit: Kit, s: StyleRules, motif: string, w: number, d: number, c: Tones, m: Tones): void {
  /** Un disco (ovale se il tappeto non è quadrato), ridotto di `k` rispetto al bordo. */
  const disc = (k: number, color: number, layer: number) => {
    const mesh = kit.cylinder(0.5, 0.5, layer < 0 ? BASE_T : MOTIF_T, color, 0, layer < 0 ? 0 : layerY(layer), 0, 32);
    mesh.scale.x = w * k;
    mesh.scale.z = d * k;
  };
  disc(1, c.main, -1);
  if (motif === 'bordo') {
    disc(0.96, m.main, 0);
    disc(0.84, c.main, 1);
    if (s.finials) {
      disc(0.5, m.light, 2);
      disc(0.38, c.light, 3);
    }
    return;
  }
  if (motif === 'righe') {
    // Sul tondo le righe diventano cerchi uno dentro l'altro.
    const rings = s.finials ? [0.94, 0.84, 0.66, 0.56, 0.36, 0.26] : [0.86, 0.66, 0.42, 0.22];
    rings.forEach((k, i) => disc(k, i % 2 === 0 ? m.main : c.main, i));
    return;
  }
  disc(0.97, c.dark, 0);
  disc(0.92, c.main, 1);
}

/** Le frange alle due estremità del lato lungo: tanti fiocchetti chiari. */
function fringes(kit: Kit, w: number, d: number, c: Tones): void {
  const along = d >= w ? 'z' : 'x';
  const W = along === 'z' ? w : d;
  const L = along === 'z' ? d : w;
  const n = Math.max(5, Math.round(W * 9));
  const len = INSET - 0.015;
  for (const end of [-1, 1]) {
    for (let i = 0; i < n; i++) {
      const across = -W / 2 + (W / n) * (i + 0.5);
      const at = end * (L / 2 + len / 2 - 0.005);
      const [x, z] = along === 'z' ? [across, at] : [at, across];
      const [fw, fd] = along === 'z' ? [0.025, len] : [len, 0.025];
      kit.rbox(fw, 0.005, fd, c.pale, x, 0, z, 0.002);
    }
  }
}

// Il tappeto resta sotto lo spessore dello strato: se il motivo crescesse troppo, meglio saperlo subito.
if (BASE_T + MOTIF_T * 5 > UNDER_TOP + 1e-9) throw new Error('Tappeto: il motivo supera lo spessore dello strato "sotto"');
