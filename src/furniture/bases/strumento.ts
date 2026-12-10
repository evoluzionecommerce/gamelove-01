// Base "Strumenti musicali": quale strumento, la sua variante, cosa c'è accanto.
// Pianoforte verticale e batteria occupano due celle; chitarra sul supporto e
// leggio una. Colori: "dettagli" = cassa della chitarra e dei tamburi, cuscini,
// spartiti colorati; "legno" = il mobile del pianoforte, supporti, leggio.
// Le varianti dipendono dallo strumento (regola `onlyIf`).
import { darker, lighter, paletteHex, type Tones } from '../../palette';
import { bookStack, seeded } from '../decor';
import type { Kit } from '../kit';
import { MARGIN } from '../kit';
import { cabinetTop, fourLegs, front, leg, pad, slab } from '../parts';
import type { StyleRules } from '../styles';
import { SCREEN_OFF } from '../tech';
import type { BaseDef } from '../types';

/** Ottone dei piatti e metallo dei supporti (colori fissi). */
const BRASS = darker(paletteHex('giallo~1'), 0.28);
const METAL = lighter(paletteHex('neutro'), 0.15);
const IVORY = lighter(paletteHex('neutro~0'), 0.5);

export const strumento: BaseDef = {
  id: 'strumento',
  name: 'Strumenti',
  styled: true,
  colorSlots: [
    { id: 'fabric', label: 'Dettagli' },
    { id: 'frame', label: 'Legno' },
  ],
  slots: [
    {
      id: 'tipo',
      label: 'Strumento',
      default: 'pianoforte',
      options: [
        { id: 'pianoforte', label: 'Pianoforte' },
        { id: 'chitarra', label: 'Chitarra' },
        { id: 'batteria', label: 'Batteria' },
        { id: 'leggio', label: 'Leggio' },
      ],
    },
    {
      id: 'variante',
      label: 'Variante',
      default: 'aperto',
      options: [
        { id: 'aperto', label: 'Tastiera aperta', onlyIf: { tipo: 'pianoforte' }, hideWhenOff: true },
        { id: 'chiuso', label: 'Tastiera chiusa', onlyIf: { tipo: 'pianoforte' }, hideWhenOff: true },
        { id: 'acustica', label: 'Acustica', onlyIf: { tipo: 'chitarra' }, hideWhenOff: true },
        { id: 'elettrica', label: 'Elettrica', onlyIf: { tipo: 'chitarra' }, hideWhenOff: true },
        { id: 'essenziale', label: 'Essenziale', onlyIf: { tipo: 'batteria' }, hideWhenOff: true },
        { id: 'completa', label: 'Completa', onlyIf: { tipo: 'batteria' }, hideWhenOff: true },
        { id: 'spartito', label: 'Spartito', onlyIf: { tipo: 'leggio' }, hideWhenOff: true },
        { id: 'libro', label: 'Libro aperto', onlyIf: { tipo: 'leggio' }, hideWhenOff: true },
      ],
    },
    {
      id: 'accanto',
      label: 'Accanto',
      default: 'sgabello',
      options: [
        { id: 'niente', label: 'Niente' },
        { id: 'sgabello', label: 'Sgabello' },
        { id: 'spartiti', label: 'Pila di spartiti' },
      ],
    },
  ],

  footprint(o) {
    return o.tipo === 'pianoforte' || o.tipo === 'batteria'
      ? { width: 2, depth: 1, cells: [{ x: 0, z: 0 }, { x: 1, z: 0 }] }
      : { width: 1, depth: 1, cells: [{ x: 0, z: 0 }] };
  },

  build({ kit, style: s, fabric, frame, options: o, width }) {
    const W = width - MARGIN * 2;
    if (o.tipo === 'pianoforte') piano(kit, s, W, o.variante === 'aperto', o.accanto, fabric, frame);
    else if (o.tipo === 'chitarra') guitar(kit, s, o.variante === 'elettrica', o.accanto, fabric, frame);
    else if (o.tipo === 'batteria') drums(kit, s, W, o.variante === 'completa', o.accanto, fabric, frame);
    else stand(kit, s, o.variante === 'libro', o.accanto, fabric, frame);
  },
};

/** Sgabello tondo (pianoforte, batteria, chitarra) in (x, z), alto `h`. */
function stool(kit: Kit, s: StyleRules, x: number, z: number, h: number, c: Tones, wood: Tones, wide = false): void {
  if (wide) {
    // La panchetta del pianoforte.
    fourLegs(kit, s, 0.62, 0.3, 0.05, h - 0.05, wood.deep, x, z);
    slab(kit, s, 0.64, 0.05, 0.32, wood.main, x, h - 0.05, z);
    pad(kit, s, 0.6, 0.06, 0.28, c.main, x, h, z);
    if (s.tufted) for (const sx of [-1, 0, 1]) kit.ball(0.016, c.deep, x + sx * 0.18, h + 0.06, z, 6);
    return;
  }
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    kit.tube(0.016, s.finials ? wood.deep : METAL, [x, h - 0.04, z], [x + Math.sin(a) * 0.17, 0, z + Math.cos(a) * 0.17]);
  }
  kit.cylinder(0.16, 0.15, 0.07, c.main, x, h - 0.04, z, 16);
}

/** Pila di spartiti a terra in (x, z). */
function sheets(kit: Kit, x: number, z: number, c: Tones): void {
  for (let i = 0; i < 4; i++) {
    const p = kit.rbox(0.24, 0.018, 0.32, i % 2 ? IVORY : c.pale, x + (i % 2) * 0.01, i * 0.018, z, 0.003);
    p.rotation.y = 0.15 * (i - 1.5);
  }
  bookStack(kit, x, 0.072, z, 0.22, 0.28, 1, seeded(2));
}

/**
 * Pianoforte verticale contro il muro. Moderno: un parallelepipedo liscio.
 * Classico: zampe tornite sotto la tastiera, cappello a cornice, due
 * pannelli in rilievo e i candelieri. Aperto: si vedono i tasti e lo spartito.
 */
function piano(kit: Kit, s: StyleRules, W: number, open: boolean, beside: string, c: Tones, wood: Tones): void {
  const w = Math.min(W, 1.5);
  const d = 0.5;
  const z = -0.5 + MARGIN + d / 2;
  const H = 1.22;
  const keyY = 0.72;
  const keyD = 0.24;
  const zFace = z + d / 2;
  // Corpo: parte alta e zoccolo; tra i due la mensola della tastiera sporge.
  slab(kit, s, w, keyY - 0.02, d - 0.08, wood.main, 0, 0, z - 0.04);
  const topY = H - (s.finials ? 0.08 : 0.04);
  slab(kit, s, w, topY - keyY - 0.12, d - 0.06, wood.main, 0, keyY + 0.12, z - 0.03);
  cabinetTop(kit, s, w, d - 0.06, topY, z - 0.03, wood);
  for (const sx of [-1, 1]) slab(kit, s, 0.06, keyY + 0.14, d + keyD - 0.1, wood.dark, sx * (w / 2 - 0.03), 0, z + keyD / 2 - 0.05); // le "guance" ai lati
  slab(kit, s, w - 0.12, 0.05, keyD, wood.main, 0, keyY - 0.05, zFace + keyD / 2 - 0.08); // mensola della tastiera
  if (s.finials) {
    for (const sx of [-1, 1]) leg(kit, s, sx * (w / 2 - 0.12), zFace + keyD - 0.14, keyY - 0.05, wood.deep, 1.5);
    for (const sx of [-1, 1]) front(kit, s, w * 0.34, 0.3, wood, sx * w * 0.22, keyY + 0.2, z - 0.03 + (d - 0.06) / 2);
    for (const sx of [-1, 1]) {
      kit.tube(0.01, BRASS, [sx * w * 0.36, keyY + 0.3, zFace - 0.03], [sx * w * 0.36, keyY + 0.3, zFace + 0.04]);
      kit.cylinder(0.018, 0.018, 0.08, IVORY, sx * w * 0.36, keyY + 0.3, zFace + 0.04, 8);
    }
  }
  // I pedali.
  for (const px of [-0.06, 0, 0.06]) kit.rbox(0.03, 0.015, 0.08, BRASS, px, 0.06, zFace - 0.02, 0.005);

  const keysW = w - 0.16;
  const kz = zFace + keyD / 2 - 0.06;
  if (open) {
    kit.rbox(keysW, 0.03, keyD - 0.06, IVORY, 0, keyY, kz, 0.004);
    const n = Math.round(keysW / 0.045);
    for (let i = 0; i < n; i++) {
      if ([0, 3].includes(i % 7)) continue; // dove mancano i tasti neri
      kit.rbox(0.022, 0.025, 0.1, SCREEN_OFF, -keysW / 2 + (keysW / n) * (i + 0.5) + 0.02, keyY + 0.02, kz - 0.04, 0.003);
    }
    // Lo spartito appoggiato al leggio del pianoforte.
    const sheet = kit.rbox(0.42, 0.26, 0.012, IVORY, 0, keyY + 0.14, zFace - 0.02, 0.003);
    sheet.rotation.x = -0.25;
    kit.rbox(0.3, 0.02, 0.014, c.main, 0, keyY + 0.3, zFace - 0.05, 0.002).rotation.x = -0.25;
  } else {
    kit.rbox(keysW, 0.09, keyD - 0.04, wood.dark, 0, keyY, kz, s.edge); // il coperchio chiuso
  }
  if (beside === 'sgabello') stool(kit, s, 0, zFace + keyD + 0.1, 0.48, c, wood, true);
  else if (beside === 'spartiti') sheets(kit, w / 2 + 0.05 > W / 2 - 0.15 ? W / 2 - 0.16 : w / 2 + 0.05, zFace + 0.2, c);
}

/** Chitarra in piedi sul suo supporto (acustica o elettrica con l'amplificatore). */
function guitar(kit: Kit, s: StyleRules, electric: boolean, beside: string, c: Tones, wood: Tones): void {
  const x = beside === 'niente' ? 0 : -0.14;
  const z = -0.1;
  // Supporto a "A".
  const st = s.finials ? wood.dark : METAL;
  for (const sx of [-1, 1]) kit.tube(0.014, st, [x + sx * 0.14, 0, z + 0.12], [x + sx * 0.08, 0.32, z + 0.05]);
  kit.tube(0.014, st, [x, 0, z - 0.16], [x, 0.75, z - 0.04]);
  kit.rbox(0.3, 0.03, 0.05, st, x, 0.3, z + 0.06, 0.01);
  // Cassa: due "palle" schiacciate (acustica) o un corpo sagomato (elettrica).
  const start = kit.parts.length;
  if (!electric) {
    const lower = kit.ball(0.2, c.main, x, 0.52, z, 18);
    lower.scale.z = 0.3;
    const upper = kit.ball(0.15, c.main, x, 0.78, z, 18);
    upper.scale.z = 0.32;
    kit.roll(0.06, 0.01, SCREEN_OFF, x, 0.72, z + 0.06, 'z', 16); // la buca
    kit.rbox(0.14, 0.02, 0.02, wood.deep, x, 0.47, z + 0.055, 0.005); // il ponte
  } else {
    kit.rbox(0.34, 0.42, 0.06, c.main, x, 0.36, z, 0.1);
    kit.rbox(0.12, 0.14, 0.06, c.main, x + 0.12, 0.72, z, 0.05); // il corno
    kit.rbox(0.24, 0.24, 0.008, c.pale, x - 0.02, 0.44, z + 0.03, 0.06);
    for (const py of [0.5, 0.6]) kit.rbox(0.1, 0.025, 0.012, SCREEN_OFF, x, py, z + 0.035, 0.004);
  }
  // Manico e paletta.
  const neckTop = 1.42;
  kit.rbox(0.055, neckTop - 0.82, 0.03, wood.dark, x, 0.82, z + 0.01, 0.01);
  kit.rbox(0.08, 0.17, 0.03, wood.deep, x, neckTop, z, 0.015);
  for (const sx of [-1, 1]) for (const py of [0.04, 0.09, 0.14]) kit.ball(0.012, BRASS, x + sx * 0.05, neckTop + py, z + 0.01, 6);
  for (let i = 0; i < 6; i++) kit.rbox(0.003, neckTop - 0.5, 0.003, IVORY, x - 0.02 + i * 0.008, 0.5, z + 0.03, 0.001); // le corde
  // Leggermente appoggiata all'indietro.
  kit.gather(start, 0, 0, 0, 0).rotation.x = -0.06;

  if (electric) {
    // Amplificatore a terra.
    const ax = 0.24;
    kit.rbox(0.3, 0.3, 0.2, SCREEN_OFF, ax, 0, 0.18, 0.02);
    kit.rbox(0.25, 0.2, 0.01, lighter(SCREEN_OFF, 0.2), ax, 0.03, 0.285, 0.01);
    for (let i = 0; i < 4; i++) kit.ball(0.012, IVORY, ax - 0.09 + i * 0.06, 0.26, 0.28, 6);
  } else if (beside === 'sgabello') stool(kit, s, 0.22, 0.2, 0.62, c, wood);
  if (beside === 'spartiti') sheets(kit, 0.25, electric ? -0.15 : 0.15, c);
  else if (beside === 'sgabello' && electric) stool(kit, s, 0.24, -0.2, 0.62, c, wood);
}

/** Batteria piccola: cassa, rullante, tom, timpano, charleston (e i piatti, nella "completa"). */
function drums(kit: Kit, s: StyleRules, W: number, full: boolean, beside: string, c: Tones, wood: Tones): void {
  const hoop = s.finials ? wood.main : METAL;
  const drum = (r: number, h: number, x: number, y: number, z: number) => {
    kit.cylinder(r, r, h, c.main, x, y, z, 18);
    kit.cylinder(r * 0.98, r * 0.98, 0.006, IVORY, x, y + h, z, 18); // la pelle
    kit.cylinder(r * 1.02, r * 1.02, 0.02, hoop, x, y + h - 0.02, z, 18);
    if (s.finials) for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      kit.ball(0.012, BRASS, x + Math.sin(a) * r, y + h / 2, z + Math.cos(a) * r, 6);
    }
  };
  const standTube = (x: number, z: number, h: number) => {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      kit.tube(0.008, METAL, [x, 0.25, z], [x + Math.sin(a) * 0.14, 0, z + Math.cos(a) * 0.14]);
    }
    kit.cylinder(0.01, 0.01, h, METAL, x, 0, z, 6);
  };
  const cymbal = (r: number, x: number, y: number, z: number, tilt = 0) => {
    const p = kit.cylinder(r, r * 0.6, 0.012, BRASS, x, y, z, 18);
    p.rotation.x = tilt;
  };
  // Cassa: un tamburo sdraiato, con la pelle verso di noi.
  const bz = -0.08;
  kit.roll(0.24, 0.3, c.main, 0, 0.25, bz, 'z', 20);
  kit.roll(0.235, 0.008, IVORY, 0, 0.25, bz + 0.152, 'z', 20);
  kit.roll(0.08, 0.004, c.light, 0, 0.25, bz + 0.157, 'z', 16); // il logo
  for (const sz of [-1, 1]) kit.roll(0.25, 0.02, hoop, 0, 0.25, bz + sz * 0.15, 'z', 20);
  // Tom sopra la cassa, timpano a terra a destra, rullante e charleston a sinistra.
  drum(0.12, 0.12, 0.08, 0.52, bz - 0.02);
  if (full) drum(0.13, 0.13, -0.18, 0.52, bz - 0.08);
  standTube(-0.4, 0.12, 0.5);
  drum(0.15, 0.1, -0.4, 0.5, 0.12);
  kit.cylinder(0.022, 0.022, 0.32, METAL, 0.42, 0, 0.1, 6);
  drum(0.18, 0.3, 0.42, 0.12, 0.1);
  for (const sx of [-0.06, 0.06]) for (const sz of [-0.06, 0.06]) kit.cylinder(0.008, 0.008, 0.12, METAL, 0.42 + sx * 2.5, 0, 0.1 + sz * 2.5, 6);
  const hx = -W / 2 + 0.18;
  standTube(hx, -0.15, 0.82);
  cymbal(0.16, hx, 0.8, -0.15);
  cymbal(0.16, hx, 0.82, -0.15);
  if (full) {
    standTube(W / 2 - 0.2, -0.25, 1.1);
    cymbal(0.22, W / 2 - 0.2, 1.1, -0.25, 0.3);
  }
  if (beside === 'sgabello') stool(kit, s, -0.05, 0.36, 0.5, c, wood);
  else if (beside === 'spartiti') sheets(kit, W / 2 - 0.2, 0.3, c);
}

/** Leggio: moderno in metallo, classico in legno; sopra uno spartito o un libro aperto. */
function stand(kit: Kit, s: StyleRules, book: boolean, beside: string, c: Tones, wood: Tones): void {
  const x = beside === 'niente' ? 0 : -0.12;
  const z = 0;
  const col = s.finials ? wood.main : METAL;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    kit.tube(s.finials ? 0.018 : 0.01, s.finials ? wood.dark : METAL, [x, 0.22, z], [x + Math.sin(a) * 0.2, 0, z + Math.cos(a) * 0.2]);
  }
  kit.cylinder(s.finials ? 0.025 : 0.012, s.finials ? 0.03 : 0.012, 1.0, col, x, 0, z, 8);
  if (s.finials) kit.ball(0.04, wood.dark, x, 0.22, z, 8);
  // Il piano inclinato, con il bordino sotto.
  const start = kit.parts.length;
  kit.rbox(0.46, 0.34, 0.02, s.finials ? wood.main : col, 0, 0, 0, s.finials ? 0.02 : 0.004);
  kit.rbox(0.46, 0.04, 0.05, s.finials ? wood.dark : col, 0, 0, 0.03, 0.005);
  if (book) {
    for (const sx of [-1, 1]) {
      const page = kit.rbox(0.2, 0.26, 0.012, IVORY, sx * 0.105, 0.05, 0.02, 0.003);
      page.rotation.y = sx * -0.12;
    }
    kit.rbox(0.44, 0.28, 0.01, c.main, 0, 0.04, 0.012, 0.004); // la copertina
  } else {
    kit.rbox(0.3, 0.3, 0.008, IVORY, 0, 0.04, 0.016, 0.002);
    for (let i = 0; i < 5; i++) kit.rbox(0.26, 0.004, 0.004, SCREEN_OFF, 0, 0.1 + i * 0.045, 0.022, 0.001);
    kit.rbox(0.08, 0.03, 0.004, c.main, -0.08, 0.3, 0.022, 0.002); // il titolo colorato
  }
  kit.gather(start, x, 1.0, z, 0).rotation.x = -0.55;
  if (beside === 'sgabello') stool(kit, s, 0.22, 0.2, 0.55, c, wood);
  else if (beside === 'spartiti') sheets(kit, 0.24, 0.15, c);
}
