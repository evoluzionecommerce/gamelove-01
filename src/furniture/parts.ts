// I pezzi riutilizzabili: gambe, pannelli, imbottiture, cuscini, braccioli,
// testate. Ogni pezzo sa disegnarsi in ogni stile (legge le regole di
// styles.ts), così le basi dicono solo "metti qui una gamba" e lo stile
// decide se è sottile e dritta o tornita.
// Convenzione: misure in unità cella, `y` = quota della base del pezzo,
// il davanti guarda verso +z.
import type { Kit } from './kit';
import type { StyleRules } from './styles';
import type { Tones } from '../palette';

/** Una gamba con la base a terra e la cima a quota `h`. */
export function leg(kit: Kit, s: StyleRules, x: number, z: number, h: number, color: number): void {
  if (s.leg === 'stick') {
    // Sottile, dritta e un po' affusolata verso il basso.
    kit.cylinder(0.028, 0.018, h, color, x, 0, z, 8);
    return;
  }
  // Tornita: piedino, pallina, rocchetto e un dado sotto il telaio.
  kit.cylinder(0.03, 0.026, h * 0.22, color, x, 0, z, 8);
  kit.ball(0.042, color, x, h * 0.38, z);
  kit.cylinder(0.026, 0.034, h * 0.34, color, x, h * 0.46, z, 8);
  kit.rbox(0.075, h * 0.22, 0.075, color, x, h * 0.78, z, 0.012);
}

/** Quattro gambe agli angoli di un rettangolo w x d centrato in (cx, cz). */
export function fourLegs(kit: Kit, s: StyleRules, w: number, d: number, inset: number, h: number, color: number, cx = 0, cz = 0): void {
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) leg(kit, s, cx + sx * (w / 2 - inset), cz + sz * (d / 2 - inset), h, color);
  }
}

/** Parte rigida (telaio, pannello, piano): spigoli netti o morbidi secondo lo stile. */
export function slab(kit: Kit, s: StyleRules, w: number, h: number, d: number, color: number, x: number, y: number, z: number) {
  return kit.rbox(w, h, d, color, x, y, z, s.edge);
}

/** Parte morbida (imbottitura, cuscino di seduta). */
export function pad(kit: Kit, s: StyleRules, w: number, h: number, d: number, color: number, x: number, y: number, z: number) {
  return kit.rbox(w, h, d, color, x, y, z, s.soft);
}

/**
 * Imbottitura verticale (testata, schienale). Nel classico è capitonné:
 * bottoni sul davanti disposti "a rombo".
 */
export function upholstery(kit: Kit, s: StyleRules, w: number, h: number, t: number, c: Tones, x: number, y: number, z: number): void {
  pad(kit, s, w, h, t, c.main, x, y, z);
  if (!s.tufted) {
    // Moderno: una sola cucitura orizzontale, discreta.
    kit.rbox(w - 0.06, 0.012, 0.01, c.dark, x, y + h * 0.5, z + t / 2, 0.004);
    return;
  }
  const cols = Math.max(2, Math.round(w / 0.24));
  const rows = Math.max(1, Math.round(h / 0.22));
  const stepX = w / cols;
  const stepY = h / (rows + 1);
  for (let r = 0; r < rows; r++) {
    // File sfalsate di mezzo passo: l'effetto a rombo.
    const even = r % 2 === 0;
    const n = even ? cols : cols - 1;
    for (let i = 0; i < n; i++) {
      const bx = x - w / 2 + stepX * (i + (even ? 0.5 : 1));
      kit.ball(0.022, c.deep, bx, y + stepY * (r + 1), z + t / 2 - 0.005, 6);
    }
  }
}

/**
 * Testata del letto, appoggiata sul lato posteriore (`zBack` = filo dietro).
 * Moderno: un pannello imbottito liscio e pieno. Classico: cornice con
 * montanti e pomelli, imbottitura capitonné nel mezzo.
 */
export function headboard(kit: Kit, s: StyleRules, w: number, h: number, frame: Tones, fabric: Tones, zBack: number): void {
  if (!s.finials) {
    slab(kit, s, w, 0.3, 0.06, frame.main, 0, 0, zBack + 0.03); // piede nascosto dietro il letto
    upholstery(kit, s, w, h - 0.22, 0.14, fabric, 0, 0.22, zBack + 0.1);
    return;
  }
  const post = 0.09;
  for (const sx of [-1, 1]) {
    const px = sx * (w / 2 - post / 2);
    slab(kit, s, post, h, post, frame.main, px, 0, zBack + post / 2);
    kit.ball(0.05, frame.dark, px, h + 0.04, zBack + post / 2);
  }
  slab(kit, s, w - post * 2 + 0.02, 0.08, 0.07, frame.main, 0, h - 0.1, zBack + 0.045); // traverso in alto
  upholstery(kit, s, w - post * 2 - 0.04, h - 0.5, 0.1, fabric, 0, 0.36, zBack + 0.07);
}

/**
 * Bracciolo di divano lungo l'asse z. `x` = centro, `zc` = centro in profondità.
 * Squadrato (moderno) o con il rullo in cima (classico).
 */
export function arm(kit: Kit, s: StyleRules, w: number, h: number, d: number, color: number, x: number, y: number, zc: number): void {
  if (s.arm === 'square') {
    kit.rbox(w, h, d, color, x, y, zc, Math.min(0.04, w / 3));
    return;
  }
  const r = w * 0.62;
  kit.rbox(w, h - r, d, color, x, y, zc, s.soft * 0.6);
  // Il rullo sporge un poco verso l'esterno, come nei divani di una volta.
  const outward = Math.sign(x) * (r - w / 2);
  kit.roll(r, d + 0.02, color, x + outward, y + h - r, zc, 'z');
}

/**
 * Cuscino decorativo appoggiato (all'indietro di `lean` radianti, girato di `turn`).
 * Moderno: quadrato e piatto. Classico: più paffuto con un bottone al centro.
 */
export function pillow(kit: Kit, s: StyleRules, size: number, color: number, button: number, x: number, y: number, z: number, lean: number, turn = 0): void {
  const thick = s.tufted ? 0.13 : 0.09;
  const p = kit.rbox(size, size, thick, color, x, y, z, s.tufted ? thick / 2 - 0.005 : 0.035);
  p.rotation.set(-lean, turn, 0);
  if (s.tufted) {
    const b = kit.ball(0.024, button, 0, 0, thick / 2, 6);
    // Il bottone segue il cuscino: lo appendiamo a lui invece che al mobile.
    kit.parts.pop();
    p.add(b);
  }
}

/** Cuscino a rullo (classico), sdraiato lungo `axis`, con due fasce alle estremità. */
export function bolster(kit: Kit, length: number, r: number, color: number, band: number, x: number, y: number, z: number, axis: 'x' | 'z' = 'x'): void {
  kit.roll(r, length, color, x, y + r, z, axis);
  for (const side of [-1, 1]) {
    const off = side * (length / 2 - 0.02);
    kit.roll(r * 1.04, 0.03, band, axis === 'x' ? x + off : x, y + r, axis === 'z' ? z + off : z, axis);
  }
}
