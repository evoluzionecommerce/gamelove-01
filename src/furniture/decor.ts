// I piccoli oggetti decorativi che fanno parte di un mobile: libri, vasetti,
// frutta, candele, sveglia, lampada da tavolo. Non sono mobili a sé (quelli
// "sopra altri mobili" arrivano con la Fase 7): sono dettagli che una base
// mette dove serve, sempre con colori fissi della tavolozza.
// Convenzione come in parts.ts: `y` = quota su cui l'oggetto è appoggiato.
import { NEUTRALS, paletteHex, tonesOf, type PaletteId, type Tones } from '../palette';
import type { Kit } from './kit';
import { lampShade } from './parts';
import type { StyleRules } from './styles';

/** Numeri "casuali" ma sempre uguali a parità di seme: il mobile non cambia a ogni ridisegno. */
export function seeded(seed: number): () => number {
  let n = seed;
  return () => {
    n = (n * 9301 + 49297) % 233280;
    return n / 233280;
  };
}

/** Colori dei libri e dei soprammobili: decorazioni fisse, sempre dalla tavolozza. */
const BOOKS: readonly PaletteId[] = ['arancione~1', 'verde~1', 'giallo~1', 'blu~1', 'rosso~1', 'viola~1', 'neutro~0', 'verde~2', 'neutro'];
const TRINKETS: readonly PaletteId[] = ['neutro~0', 'blu~1', 'arancione~1', 'verde~1', 'rosso~1', 'giallo~1', 'viola~1'];

const pick = (list: readonly PaletteId[], rand: () => number) => paletteHex(list[Math.floor(rand() * list.length)]);

/** Una fila di libri in piedi da x0 verso x1 (alti al massimo `maxH`). Restituisce dove finisce. */
export function bookRow(kit: Kit, x0: number, x1: number, y: number, z: number, depth: number, maxH: number, rand: () => number): number {
  let x = x0;
  for (;;) {
    const bw = 0.06 + rand() * 0.06;
    if (x + bw > x1) return x;
    const bh = Math.min(maxH, 0.46) * (0.68 + rand() * 0.32);
    kit.rbox(bw, bh, depth, pick(BOOKS, rand), x + bw / 2, y, z, 0.012);
    x += bw + 0.008;
  }
}

/** Una pila di libri sdraiati, centrata in (x, z). Restituisce la quota in cima. */
export function bookStack(kit: Kit, x: number, y: number, z: number, w: number, d: number, count: number, rand: () => number): number {
  for (let k = 0; k < count; k++) {
    kit.rbox(w - k * 0.03, 0.05, d - k * 0.01, pick(BOOKS, rand), x, y + k * 0.05, z, 0.01);
  }
  return y + count * 0.05;
}

/**
 * Un ripiano di libri tra x0 e x1: una fila in piedi e, nello spazio rimasto,
 * un libro appoggiato storto (`row` dispari) o una pila sdraiata.
 */
export function shelfOfBooks(kit: Kit, x0: number, x1: number, y: number, z: number, depth: number, maxH: number, rand: () => number, row: number): void {
  const room = Math.min(0.45, (x1 - x0) * 0.4);
  const end = bookRow(kit, x0, x1 - room * (0.5 + rand() * 0.5), y, z, depth, maxH, rand);
  const free = x1 - end;
  if (row % 2 === 1 && free > 0.2 && maxH > 0.3) {
    const h = Math.min(0.4, maxH - 0.04);
    const lean = kit.rbox(0.08, h, depth, paletteHex('giallo~1'), end + 0.05 + h * 0.17, y, z, 0.012);
    lean.rotation.z = -0.35;
  } else if (free > 0.16) {
    bookStack(kit, (end + x1) / 2, y, z, Math.min(0.26, free - 0.04), depth - 0.04, Math.min(3, Math.floor(maxH / 0.06)), rand);
  }
}

/** Un ripiano di soprammobili tra x0 e x1: vasi, scatole, palline e piantine. */
export function shelfOfObjects(kit: Kit, x0: number, x1: number, y: number, z: number, maxH: number, rand: () => number): void {
  let x = x0 + 0.04;
  let kind = Math.floor(rand() * 4);
  for (;;) {
    const sizes = [0.16, 0.22, 0.15, 0.18];
    const w = sizes[kind % 4];
    if (x + w > x1) return;
    const cx = x + w / 2;
    const col = pick(TRINKETS, rand);
    switch (kind % 4) {
      case 0: { // vaso con il collo
        const h = Math.min(maxH * 0.65, 0.28);
        kit.cylinder(0.055, 0.075, h, col, cx, y, z, 10);
        kit.cylinder(0.04, 0.05, 0.05, col, cx, y + h, z, 10);
        break;
      }
      case 1: { // due scatole una sull'altra
        const h = Math.min(maxH * 0.3, 0.12);
        kit.rbox(0.2, h, 0.2, col, cx, y, z, 0.015);
        kit.rbox(0.15, h * 0.8, 0.15, pick(TRINKETS, rand), cx, y + h, z, 0.015);
        break;
      }
      case 2: // pallina decorativa su un piedino
        kit.cylinder(0.035, 0.045, 0.03, NEUTRALS.woodDark, cx, y, z, 8);
        kit.ball(0.065, col, cx, y + 0.09, z, 10);
        break;
      default:
        sprig(kit, cx, y, z, NEUTRALS.pot, Math.min(1, maxH / 0.36));
    }
    x += w + 0.05;
    kind++;
  }
}

/** Vasetto con un rametto (centrotavola, ripiani, scrivania). */
export function sprig(kit: Kit, x: number, y: number, z: number, potColor: number, scale = 1): void {
  const k = scale;
  kit.cylinder(0.08 * k, 0.06 * k, 0.15 * k, potColor, x, y, z, 8);
  const green = paletteHex('verde~2');
  for (let i = 0; i < 4; i++) kit.leaf((0.23 - i * 0.01) * k, 0.09 * k, green, x, y + 0.12 * k, z, 0.45 + 0.08 * (i % 2), 0.3 + i * 1.6);
}

/** Ciotola con la frutta. */
export function fruitBowl(kit: Kit, x: number, y: number, z: number): void {
  kit.cylinder(0.19, 0.1, 0.08, NEUTRALS.fabric, x, y, z, 12);
  const fruits: [PaletteId, number, number][] = [['arancione~1', -0.07, 0.02], ['giallo~1', 0.07, -0.02], ['verde~2', 0, 0.08], ['rosso~1', 0.01, -0.07]];
  for (const [color, dx, dz] of fruits) kit.ball(0.065, paletteHex(color), x + dx, y + 0.1, z + dz, 8);
}

/** Tre candele su un piattino. */
export function candles(kit: Kit, x: number, y: number, z: number): void {
  kit.cylinder(0.15, 0.16, 0.025, NEUTRALS.woodDark, x, y, z, 12);
  const flame = paletteHex('giallo~1');
  const sticks: [number, number, number][] = [[-0.06, -0.03, 0.22], [0.06, -0.02, 0.16], [0, 0.07, 0.11]];
  for (const [dx, dz, h] of sticks) {
    kit.cylinder(0.032, 0.032, h, NEUTRALS.fabric, x + dx, y + 0.025, z + dz, 8);
    kit.leaf(0.05, 0.03, flame, x + dx, y + 0.03 + h, z + dz, 0, 0);
  }
}

/** Sveglia tonda con due campanelle, la faccia verso +z. */
export function alarmClock(kit: Kit, x: number, y: number, z: number, body: Tones): void {
  const cy = y + 0.1;
  for (const sx of [-1, 1]) kit.ball(0.018, body.deep, x + sx * 0.05, y + 0.02, z, 6); // piedini
  kit.roll(0.08, 0.06, body.main, x, cy, z, 'z');
  kit.roll(0.064, 0.064, NEUTRALS.fabricSoft, x, cy, z + 0.002, 'z'); // quadrante
  kit.rbox(0.008, 0.045, 0.01, body.deep, x, cy, z + 0.035, 0.002); // lancette
  kit.rbox(0.035, 0.008, 0.01, body.deep, x + 0.017, cy, z + 0.035, 0.002);
  for (const sx of [-1, 1]) kit.ball(0.03, body.dark, x + sx * 0.05, cy + 0.075, z, 8); // campanelle
}

/** Lampada da tavolo: base dello stile (disco o vaso tondo) e paralume a cono crema. */
export function tableLamp(kit: Kit, s: StyleRules, x: number, y: number, z: number, base: Tones, h = 0.38): void {
  const shade = tonesOf('neutro~0');
  if (s.finials) {
    kit.cylinder(0.05, 0.07, 0.03, base.dark, x, y, z, 10);
    kit.ball(0.07, base.main, x, y + 0.1, z, 10);
    kit.cylinder(0.012, 0.012, h - 0.3, base.dark, x, y + 0.16, z, 6);
  } else {
    kit.cylinder(0.07, 0.075, 0.025, base.dark, x, y, z, 12);
    kit.cylinder(0.011, 0.011, h - 0.14, base.main, x, y + 0.025, z, 6);
  }
  lampShade(kit, s, 'cono', 0.12, 0.15, shade, x, y + h - 0.15, z);
}

/**
 * Una giacca appesa a un gancio in (x, yTop, z): spalle, corpo e colletto,
 * girata di `turn` (0 = il davanti verso +z). Serve ad appendiabiti e attaccapanni.
 */
export function coat(kit: Kit, x: number, yTop: number, z: number, c: Tones, turn = 0, long = 0.62): void {
  const parts: ReturnType<Kit['rbox']>[] = [];
  const sx = Math.sin(turn);
  const cz = Math.cos(turn);
  const at = (dx: number, dz: number): [number, number] => [x + dx * cz + dz * sx, z - dx * sx + dz * cz];
  // Spalle (strette in cima), corpo che si allarga un poco, colletto e due bottoni.
  const [ax, az] = at(0, 0);
  parts.push(kit.rbox(0.26, 0.1, 0.1, c.main, ax, yTop - 0.12, az, 0.04));
  parts.push(kit.rbox(0.3, long - 0.12, 0.09, c.main, ax, yTop - long, az, 0.035));
  const [bx, bz] = at(0, 0.05);
  parts.push(kit.rbox(0.12, 0.08, 0.02, c.dark, bx, yTop - 0.11, bz, 0.008));
  parts.push(kit.rbox(0.025, long - 0.2, 0.012, c.deep, bx, yTop - long + 0.06, bz, 0.004));
  for (const p of parts) p.rotation.y = turn;
}

/** Un cappello (cupola e tesa) appoggiato a quota `y`; `hook` = appeso inclinato a un gancio. */
export function hat(kit: Kit, x: number, y: number, z: number, c: Tones, hook = false): void {
  const brim = kit.cylinder(0.14, 0.14, 0.015, c.dark, x, y, z, 16);
  const crown = kit.cylinder(0.08, 0.09, 0.09, c.main, x, y + 0.012, z, 14);
  const band = kit.cylinder(0.091, 0.091, 0.022, c.deep, x, y + 0.014, z, 14);
  if (hook) for (const p of [brim, crown, band]) p.rotation.x = 0.5;
}
