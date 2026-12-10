// I pezzi della tecnologia, riutilizzabili da più basi: schermi (spenti o
// accesi), TV su piedino o a tubo, soundbar, console, casse acustiche, radio,
// giradischi, dischi, tablet e altoparlante smart.
// Convenzione come in parts.ts: misure in unità cella, `y` = quota su cui il
// pezzo è appoggiato, il davanti guarda verso +z. I pezzi accesi brillano
// con `kit.lit` (niente luci vere: non pesa sul telefono).
import { darker, lighter, paletteHex, tonesOf, type PaletteId, type Tones } from '../palette';
import { seeded } from './decor';
import type { Kit } from './kit';
import { pedestal, slab } from './parts';
import type { StyleRules } from './styles';

/** Il nero (morbido) degli schermi spenti, dei dischi e dei coni delle casse. */
export const SCREEN_OFF = darker(paletteHex('neutro'), 0.55);
/** Il grigio scuro dei corpi "elettronici" (TV moderna, console, giradischi). */
export const DEVICE = darker(paletteHex('neutro'), 0.3);
/** Quanto brilla uno schermo acceso. */
const SCREEN_GLOW = 0.5;
/** Spessore di ogni strato dell'immagine sullo schermo. */
const LAYER_T = 0.003;

export type ScreenKind = 'spento' | 'paesaggio' | 'musica';

/**
 * Uno schermo largo `w` e alto `h` (base a quota `y0`) appoggiato sulla
 * faccia a `zf`. Spento: nero con un riflesso chiaro di traverso. Acceso:
 * un'immagine nelle tinte di `c` che brilla (un paesaggio, o le barre
 * colorate della musica).
 */
export function screen(kit: Kit, kind: ScreenKind, w: number, h: number, x: number, y0: number, zf: number, c: Tones): void {
  const t = 0.008;
  if (kind === 'spento') {
    kit.rbox(w, h, t, SCREEN_OFF, x, y0, zf + t / 2, 0.002);
    const streak = kit.rbox(Math.min(w, h) * 0.08, h * 0.55, LAYER_T, lighter(SCREEN_OFF, 0.22), x - w * 0.18, y0 + h * 0.22, zf + t + LAYER_T / 2, 0.001);
    streak.rotation.z = -0.55;
    return;
  }
  const z = (k: number) => zf + t + LAYER_T * (k + 0.5);
  kit.lit(SCREEN_GLOW, () => {
    if (kind === 'paesaggio') {
      // Cielo, sole, due colline e un prato (come il quadro, ma che brilla).
      kit.rbox(w, h, t, c.light, x, y0, zf + t / 2, 0.002);
      const sun = Math.min(w, h) * 0.13;
      kit.roll(sun, LAYER_T, paletteHex('giallo~1'), x + w * 0.26, y0 + h * 0.7, z(0), 'z', 20);
      const far = kit.halfDisc(w * 0.34, LAYER_T, c.main, x - w * 0.16, y0 + h * 0.12, z(0), 14);
      far.scale.y = (h * 0.46) / (w * 0.34);
      const near = kit.halfDisc(w * 0.3, LAYER_T, c.dark, x + w * 0.2, y0 + h * 0.12, z(1), 14);
      near.scale.y = (h * 0.3) / (w * 0.3);
      kit.rbox(w, h * 0.14, LAYER_T, c.deep, x, y0, z(2), 0.001);
      return;
    }
    // Musica: fondo scuro e barre colorate di altezze diverse.
    kit.rbox(w, h, t, darker(c.deep, 0.35), x, y0, zf + t / 2, 0.002);
    const heights = [0.35, 0.6, 0.85, 0.55, 0.75, 0.4, 0.65, 0.3];
    const n = heights.length;
    const step = (w * 0.86) / n;
    heights.forEach((k, i) => {
      const bx = x - w * 0.43 + step * (i + 0.5);
      const bh = h * 0.8 * k;
      kit.rbox(step * 0.62, bh, LAYER_T, i % 3 === 0 ? c.pale : i % 3 === 1 ? c.light : paletteHex('giallo~1'), bx, y0 + h * 0.1, z(0), 0.001);
    });
  });
}

/** Misura di una TV su piedino larga `w`: lo schermo è in 16:9. */
export function standTvHeight(w: number): number {
  return w * 0.56;
}

/**
 * TV appoggiata su un mobile (base a quota `y`), centrata in (x, z), larga `w`.
 * Moderno: schermo piatto sottile su un piedino. Classico: TV "a tubo",
 * bombata, in legno, con le manopole di lato e le antenne a V.
 * Restituisce la quota della cima.
 */
export function standTv(kit: Kit, s: StyleRules, w: number, x: number, y: number, z: number, picture: ScreenKind, c: Tones, wood: Tones): number {
  if (!s.finials) {
    const h = standTvHeight(w);
    const foot = 0.06;
    kit.rbox(w * 0.32, 0.015, 0.16, DEVICE, x, y, z, 0.006); // piedino
    kit.rbox(0.05, foot + 0.03, 0.03, DEVICE, x, y + 0.015, z - 0.01, 0.006); // collo
    const y0 = y + foot;
    const b = 0.02;
    kit.rbox(w + b * 2, h + b * 2, 0.04, DEVICE, x, y0, z, 0.01);
    screen(kit, picture, w, h, x, y0 + b, z + 0.02, c);
    return y0 + h + b * 2;
  }
  // A tubo: un cassone di legno, con lo schermo bombato a sinistra e le manopole a destra.
  const bw = Math.min(w, 0.7);
  const bh = bw * 0.72;
  const bd = 0.36;
  slab(kit, s, bw, bh, bd, wood.main, x, y + 0.02, z);
  for (const sx of [-1, 1]) kit.ball(0.02, wood.deep, x + sx * (bw / 2 - 0.05), y + 0.01, z + bd / 2 - 0.05, 6); // piedini
  const zf = z + bd / 2;
  const sw = bw * 0.68;
  const sh = bh * 0.74;
  const sx0 = x - bw / 2 + 0.05 + sw / 2;
  const sy0 = y + 0.02 + (bh - sh) / 2;
  kit.rbox(sw + 0.04, sh + 0.04, 0.02, wood.deep, sx0, sy0 - 0.02, zf + 0.01, 0.03); // cornice scura
  // Il vetro bombato: spento è scuro col riflesso, acceso è l'immagine che brilla.
  if (picture === 'spento') {
    kit.rbox(sw, sh, 0.03, SCREEN_OFF, sx0, sy0, zf + 0.02, 0.05);
    screen(kit, 'spento', sw * 0.9, sh * 0.9, sx0, sy0 + sh * 0.05, zf + 0.035, c);
  } else screen(kit, picture, sw * 0.94, sh * 0.92, sx0, sy0 + sh * 0.04, zf + 0.02, c);
  // Manopole e griglia dell'altoparlante.
  const kx = x + bw / 2 - (bw - sw - 0.05) / 2 - 0.01;
  for (const k of [0.72, 0.48]) kit.roll(0.03, 0.03, wood.light, kx, y + 0.02 + bh * k, zf + 0.015, 'z');
  for (let i = 0; i < 3; i++) kit.rbox(0.07, 0.008, 0.01, wood.deep, kx, y + 0.02 + bh * (0.14 + i * 0.07), zf + 0.004, 0.002);
  // Antenne a V.
  const top = y + 0.02 + bh;
  kit.ball(0.03, DEVICE, x + 0.05, top + 0.01, z - 0.05, 8);
  for (const sx of [-1, 1]) kit.tube(0.006, DEVICE, [x + 0.05, top + 0.02, z - 0.05], [x + 0.05 + sx * 0.18, top + 0.3, z - 0.1]);
  return top;
}

/**
 * Soundbar: una barra lunga `w` (base a quota `y`, centrata in (x, z)), con
 * la griglia a puntini. Nel classico ha gli spigoli tondi e i fianchi in legno.
 */
export function soundbar(kit: Kit, s: StyleRules, w: number, x: number, y: number, z: number, wood: Tones): void {
  const h = 0.075;
  const d = 0.09;
  kit.rbox(w, h, d, DEVICE, x, y, z, s.finials ? 0.03 : 0.012);
  if (s.finials) for (const sx of [-1, 1]) kit.rbox(0.03, h + 0.01, d + 0.01, wood.main, x + sx * (w / 2 + 0.01), y - 0.005, z, 0.012);
  const dots = Math.max(6, Math.round(w / 0.05));
  for (let i = 0; i < dots; i++) kit.rbox(0.012, 0.03, 0.006, lighter(DEVICE, 0.18), x - w * 0.42 + ((w * 0.84) / (dots - 1)) * i, y + 0.022, z + d / 2, 0.002);
  kit.lit(0.6, () => kit.ball(0.008, paletteHex('verde~1'), x + w / 2 - 0.05, y + 0.06, z + d / 2, 6));
}

/**
 * Console per videogiochi con il suo controller, appoggiata a quota `y`.
 * Moderno: una scatola chiara in piedi. Classico: una consolle "di una
 * volta", bassa e larga, con la cartuccia infilata sopra.
 */
export function gameConsole(kit: Kit, s: StyleRules, x: number, y: number, z: number, c: Tones): void {
  if (!s.finials) {
    kit.rbox(0.08, 0.3, 0.24, paletteHex('neutro~0'), x, y, z, 0.02);
    kit.rbox(0.09, 0.3, 0.02, c.main, x, y, z + 0.11, 0.008);
    kit.lit(0.7, () => kit.ball(0.008, paletteHex('blu~1'), x, y + 0.26, z + 0.125, 6));
  } else {
    kit.rbox(0.3, 0.07, 0.22, lighter(DEVICE, 0.5), x, y, z, 0.02);
    kit.rbox(0.14, 0.1, 0.03, c.main, x, y + 0.04, z - 0.03, 0.006); // cartuccia
    for (const sx of [-1, 1]) kit.rbox(0.05, 0.015, 0.02, DEVICE, x + sx * 0.08, y + 0.03, z + 0.11, 0.004);
  }
  // Controller davanti.
  const cx = x - (s.finials ? 0 : 0.16);
  const cz = z + 0.2;
  kit.rbox(0.14, 0.03, 0.08, c.dark, cx, y, cz, 0.014);
  for (const sx of [-1, 1]) kit.ball(0.03, c.dark, cx + sx * 0.065, y + 0.02, cz + 0.015, 8);
  kit.ball(0.012, c.pale, cx - 0.04, y + 0.035, cz, 6);
  kit.ball(0.012, c.pale, cx + 0.04, y + 0.035, cz, 6);
}

export type SpeakerKind = 'colonna' | 'scaffale';

/**
 * Una cassa acustica in (x, z), a terra. "colonna": alta e stretta, su uno
 * zoccolo. "scaffale": piccola, su un piedistallo. `grille` = coperta dal
 * tessuto, altrimenti si vedono i coni. Colori: `c` = tessuto e coni, `wood` = mobile.
 */
export function speaker(kit: Kit, s: StyleRules, kind: SpeakerKind, grille: boolean, x: number, z: number, c: Tones, wood: Tones): void {
  const tall = kind === 'colonna';
  const w = tall ? 0.28 : 0.24;
  const d = tall ? 0.3 : 0.24;
  const h = tall ? 0.92 : 0.36;
  let y = 0;
  if (tall) {
    // Zoccolo: una lastra con quattro punte nel moderno, piedini a palla nel classico.
    if (s.finials) {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.ball(0.035, wood.deep, x + sx * (w / 2 - 0.04), 0.035, z + sz * (d / 2 - 0.04));
      y = 0.06;
    } else {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.cylinder(0.012, 0.004, 0.04, DEVICE, x + sx * (w / 2 - 0.02), 0, z + sz * (d / 2 - 0.02), 6);
      kit.rbox(w + 0.06, 0.025, d + 0.06, DEVICE, x, 0.04, z, 0.008);
      y = 0.065;
    }
  } else {
    // Piedistallo.
    const ph = 0.58;
    if (s.finials) pedestal(kit, s, x, z, ph, 0.16, wood);
    else {
      kit.rbox(0.26, 0.025, 0.26, DEVICE, x, 0, z, 0.008);
      for (const sx of [-1, 1]) kit.rbox(0.025, ph - 0.05, 0.025, DEVICE, x + sx * 0.07, 0.025, z, 0.006);
      kit.rbox(0.22, 0.025, 0.2, DEVICE, x, ph - 0.025, z, 0.008);
    }
    y = ph;
  }
  slab(kit, s, w, h, d, wood.main, x, y, z);
  if (s.finials) slab(kit, s, w + 0.03, 0.03, d + 0.02, wood.dark, x, y + h, z); // cappello
  const zf = z + d / 2;
  if (grille) {
    // Tessuto su un telaio, con un bordino; nel classico una riga di legno in basso.
    kit.rbox(w - 0.03, h - 0.04, 0.015, c.main, x, y + 0.02, zf + 0.0075, s.finials ? 0.02 : 0.006);
    if (s.finials) kit.rbox(w - 0.03, 0.04, 0.02, wood.dark, x, y + 0.02, zf + 0.01, 0.006);
    return;
  }
  // I coni: un woofer (due nella colonna) e un tweeter in alto.
  const cone = (r: number, cy: number) => {
    kit.roll(r, 0.02, SCREEN_OFF, x, cy, zf + 0.01, 'z', 16);
    kit.roll(r * 0.72, 0.022, c.main, x, cy, zf + 0.012, 'z', 16);
    kit.ball(r * 0.25, c.dark, x, cy, zf + 0.022, 8);
  };
  const r = w * 0.36;
  if (tall) {
    cone(r, y + h * 0.22);
    cone(r, y + h * 0.48);
  } else cone(r, y + h * 0.34);
  kit.roll(r * 0.38, 0.02, SCREEN_OFF, x, y + h * (tall ? 0.78 : 0.78), zf + 0.01, 'z', 12);
  kit.ball(r * 0.16, c.light, x, y + h * (tall ? 0.78 : 0.78), zf + 0.02, 8);
}

/**
 * Radio da appoggiare (base a quota `y`, centrata in (x, z)).
 * Moderno: una scatola squadrata con l'altoparlante tondo, il quadrante che
 * brilla e l'antenna. Classico: la radio "a cappella", con la cima ad arco
 * e la tela dell'altoparlante.
 */
export function radio(kit: Kit, s: StyleRules, x: number, y: number, z: number, c: Tones, wood: Tones): void {
  const d = 0.16;
  const zf = z + d / 2;
  if (!s.finials) {
    const w = 0.4;
    const h = 0.22;
    kit.rbox(w, h, d, c.main, x, y, z, 0.03);
    kit.roll(0.07, 0.01, SCREEN_OFF, x - 0.09, y + h / 2, zf, 'z', 16);
    kit.roll(0.05, 0.012, c.dark, x - 0.09, y + h / 2, zf + 0.002, 'z', 16);
    kit.lit(0.55, () => kit.rbox(0.14, 0.06, 0.008, paletteHex('giallo~1'), x + 0.09, y + h * 0.5, zf + 0.002, 0.004));
    for (const sx of [0.05, 0.13]) kit.roll(0.018, 0.02, c.deep, x + sx, y + h * 0.28, zf + 0.008, 'z', 10);
    kit.cylinder(0.012, 0.012, 0.02, c.deep, x + w / 2 - 0.04, y + h, z - 0.03, 6);
    kit.tube(0.005, DEVICE, [x + w / 2 - 0.04, y + h + 0.02, z - 0.03], [x + w / 2 - 0.16, y + h + 0.34, z - 0.06]);
    return;
  }
  // A cappella: corpo basso e un arco sopra, tutto in legno; davanti la tela ad arco.
  const w = 0.36;
  const h = 0.12;
  slab(kit, s, w, h, d, wood.dark, x, y, z);
  const arch = kit.halfDisc(w / 2, d, wood.dark, x, y + h, z - d / 2, 18);
  arch.scale.y = 1.05;
  const cloth = kit.halfDisc(w * 0.36, 0.012, c.light, x, y + h, zf - 0.002, 16);
  cloth.scale.y = 1.1;
  for (let i = -2; i <= 2; i++) kit.rbox(0.008, w * 0.3 - Math.abs(i) * 0.03, 0.006, wood.deep, x + i * 0.035, y + h, zf + 0.008, 0.002);
  kit.lit(0.55, () => kit.rbox(0.16, 0.045, 0.008, paletteHex('giallo~1'), x, y + 0.04, zf + 0.002, 0.004));
  for (const sx of [-1, 1]) kit.roll(0.022, 0.025, c.main, x + sx * 0.13, y + 0.06, zf + 0.008, 'z', 10);
}

/**
 * Giradischi (base a quota `y`, centrato in (x, z)): la base, il piatto con il
 * disco (l'etichetta nel colore `c`) e il braccio. Moderno: base grigia e
 * sottile. Classico: base in legno, più alta, con il coperchio aperto dietro.
 */
export function turntable(kit: Kit, s: StyleRules, x: number, y: number, z: number, c: Tones, wood: Tones): void {
  const w = 0.46;
  const d = 0.36;
  const h = s.finials ? 0.1 : 0.06;
  if (s.finials) slab(kit, s, w, h, d, wood.main, x, y, z);
  else kit.rbox(w, h, d, DEVICE, x, y, z, 0.012);
  const top = y + h;
  const px = x - 0.06;
  kit.cylinder(0.155, 0.155, 0.02, lighter(DEVICE, 0.35), px, top, z, 24); // piatto
  kit.cylinder(0.148, 0.148, 0.006, SCREEN_OFF, px, top + 0.02, z, 24); // disco
  kit.cylinder(0.05, 0.05, 0.004, c.main, px, top + 0.026, z, 16); // etichetta
  kit.cylinder(0.006, 0.006, 0.03, c.pale, px, top + 0.02, z, 6); // perno
  // Braccio: dal perno a destra fin sopra il disco.
  const ax = x + w / 2 - 0.06;
  const az = z - d / 2 + 0.07;
  kit.cylinder(0.025, 0.03, 0.04, s.finials ? wood.deep : lighter(DEVICE, 0.5), ax, top, az, 10);
  kit.tube(0.007, lighter(DEVICE, 0.6), [ax, top + 0.05, az], [px + 0.07, top + 0.05, z + 0.06]);
  kit.rbox(0.03, 0.02, 0.04, DEVICE, px + 0.07, top + 0.035, z + 0.06, 0.004);
  if (s.finials) {
    // Coperchio aperto, appoggiato dietro (un vetro fumé).
    const lid = kit.glass(w, 0.008, d * 0.9, lighter(DEVICE, 0.4), x, top, z - d / 2);
    lid.geometry.translate(0, 0, -d * 0.45); // il cardine sul bordo di dietro
    lid.rotation.x = 1.2;
  }
}

/** Le buste dei dischi: colori fissi dalla tavolozza, sempre uguali. */
const SLEEVES: readonly PaletteId[] = ['rosso~1', 'blu~1', 'giallo~1', 'verde~1', 'viola~1', 'arancione~1', 'verde~2', 'neutro~0', 'neutro'];

/**
 * Dischi nelle loro buste (lato `size`): "fila" = in piedi uno accanto
 * all'altro da x0 a x1; "pila" = una pila coricata centrata in x.
 */
export function records(kit: Kit, kind: 'fila' | 'pila', x0: number, x1: number, y: number, z: number, size: number): void {
  const rand = seeded(17);
  const color = () => paletteHex(SLEEVES[Math.floor(rand() * SLEEVES.length)]);
  if (kind === 'fila') {
    for (let x = x0 + 0.012; x < x1 - 0.012; x += 0.026) {
      const lean = (rand() - 0.5) * 0.08;
      const sleeve = kit.rbox(0.018, size, size, color(), x, y, z, 0.002);
      sleeve.rotation.z = lean;
    }
    return;
  }
  const cx = (x0 + x1) / 2;
  for (let i = 0; i < 6; i++) {
    const sleeve = kit.rbox(size, 0.018, size, color(), cx + (rand() - 0.5) * 0.03, y + i * 0.018, z, 0.002);
    sleeve.rotation.y = (rand() - 0.5) * 0.25;
  }
}

/** Tablet appoggiato (base a quota `y`), con lo schermo acceso. */
export function tablet(kit: Kit, x: number, y: number, z: number, turn = 0): void {
  const body = kit.rbox(0.26, 0.012, 0.18, DEVICE, x, y, z, 0.006);
  body.rotation.y = turn;
  kit.lit(0.5, () => {
    const glass = kit.rbox(0.23, 0.004, 0.15, tonesOf('blu~1').light, x, y + 0.012, z, 0.002);
    glass.rotation.y = turn;
    const icon = kit.rbox(0.05, 0.003, 0.05, paletteHex('giallo~1'), x - 0.05 * Math.cos(turn), y + 0.016, z + 0.05 * Math.sin(turn), 0.002);
    icon.rotation.y = turn;
  });
}

/**
 * Altoparlante smart (base a quota `y`): moderno = cilindro di tessuto con
 * l'anello di luce in cima; classico = cubetto di tessuto con il cappello in legno.
 */
export function smartSpeaker(kit: Kit, s: StyleRules, x: number, y: number, z: number, c: Tones): void {
  if (!s.finials) {
    kit.cylinder(0.065, 0.07, 0.17, c.light, x, y, z, 16);
    kit.cylinder(0.062, 0.062, 0.012, c.dark, x, y + 0.17, z, 16);
    kit.lit(0.7, () => kit.cylinder(0.05, 0.05, 0.006, paletteHex('blu~1'), x, y + 0.182, z, 16));
    return;
  }
  kit.rbox(0.13, 0.13, 0.12, c.light, x, y, z, 0.03);
  kit.rbox(0.14, 0.025, 0.13, darker(paletteHex('arancione~1'), 0.2), x, y + 0.13, z, 0.01);
  kit.lit(0.7, () => kit.ball(0.012, paletteHex('blu~1'), x, y + 0.04, z + 0.06, 6));
}

/**
 * Un monitor da scrivania appoggiato a quota `y`, largo `w`: piedino, collo e
 * schermo acceso (paesaggio). Moderno: cornice sottile scura. Classico: il
 * monitor "di una volta", color crema e spesso dietro. `turn` lo gira un po'
 * verso il centro (monitor doppio).
 */
export function monitor(kit: Kit, s: StyleRules, w: number, x: number, y: number, z: number, turn = 0): void {
  const h = w * 0.58;
  const start = kit.parts.length;
  const body = s.finials ? paletteHex('neutro~0') : DEVICE;
  if (s.finials) {
    kit.rbox(0.22, 0.03, 0.18, body, 0, y, 0, 0.01);
    kit.rbox(w * 0.7, h * 0.8, 0.26, darker(body, 0.08), 0, y + 0.05, -0.12, 0.04); // la "schiena" del tubo
    kit.rbox(w + 0.06, h + 0.06, 0.06, body, 0, y + 0.04, 0.02, 0.02);
    screen(kit, 'paesaggio', w, h, 0, y + 0.07, 0.05, tonesOf('verde~2'));
  } else {
    kit.rbox(0.2, 0.015, 0.14, body, 0, y, 0, 0.006);
    kit.rbox(0.04, 0.16, 0.025, body, 0, y + 0.015, -0.03, 0.006);
    kit.rbox(w + 0.02, h + 0.02, 0.025, body, 0, y + 0.12, -0.005, 0.006);
    screen(kit, 'paesaggio', w, h, 0, y + 0.13, 0.008, tonesOf('blu~1'));
  }
  // Tutto il monitor girato intorno al suo piedino.
  kit.gather(start, x, 0, z, turn);
}

/** Tastiera e mouse appoggiati a quota `y`, centrati in (x, z). */
export function keyboard(kit: Kit, s: StyleRules, x: number, y: number, z: number): void {
  const body = s.finials ? paletteHex('neutro~0') : DEVICE;
  kit.rbox(0.44, 0.022, 0.14, body, x, y, z, 0.006);
  kit.rbox(0.4, 0.008, 0.1, s.finials ? darker(body, 0.12) : lighter(DEVICE, 0.25), x, y + 0.022, z, 0.002);
  const mouse = kit.ball(0.035, body, x + 0.32, y + 0.012, z, 8);
  mouse.scale.set(0.8, 0.45, 1.2);
}

/**
 * Il computer fisso (la "torre") con la base a quota `y`, il davanti verso +z.
 * Moderno: scuro con una striscia di luce colorata. Classico: color crema con
 * il lettore di dischetti.
 */
export function tower(kit: Kit, s: StyleRules, x: number, y: number, z: number, c: Tones): void {
  if (s.finials) {
    const body = paletteHex('neutro~0');
    kit.rbox(0.2, 0.44, 0.44, body, x, y, z, 0.015);
    kit.rbox(0.13, 0.02, 0.01, darker(body, 0.3), x, y + 0.36, z + 0.222, 0.003);
    kit.rbox(0.13, 0.02, 0.01, darker(body, 0.3), x, y + 0.31, z + 0.222, 0.003);
    kit.lit(0.7, () => kit.ball(0.01, paletteHex('verde~1'), x + 0.06, y + 0.1, z + 0.222, 6));
    return;
  }
  kit.rbox(0.2, 0.46, 0.44, DEVICE, x, y, z, 0.01);
  kit.lit(0.7, () => {
    kit.rbox(0.012, 0.36, 0.008, c.light, x - 0.07, y + 0.05, z + 0.222, 0.002);
    kit.ball(0.012, c.light, x + 0.05, y + 0.4, z + 0.222, 6);
  });
}

/** Portatile aperto appoggiato a quota `y`, lo schermo acceso verso +z. */
export function laptop(kit: Kit, s: StyleRules, x: number, y: number, z: number, turn = 0): void {
  const start = kit.parts.length;
  const body = s.finials ? lighter(DEVICE, 0.55) : lighter(DEVICE, 0.25);
  kit.rbox(0.36, 0.018, 0.24, body, 0, 0, 0, 0.008);
  kit.rbox(0.3, 0.004, 0.12, darker(body, 0.2), 0, 0.018, -0.02, 0.002);
  const lid = kit.rbox(0.36, 0.24, 0.014, body, 0, 0, 0, 0.006);
  lid.geometry.translate(0, 0, -0.007);
  lid.position.set(0, 0.018, -0.115);
  lid.rotation.x = -0.25;
  kit.lit(0.5, () => {
    const glass = kit.rbox(0.32, 0.2, 0.004, tonesOf('blu~1').light, 0, 0, 0, 0.002);
    glass.geometry.translate(0, 0.02, 0.002);
    glass.position.set(0, 0.018, -0.115);
    glass.rotation.x = -0.25;
  });
  kit.gather(start, x, y, z, turn);
}
