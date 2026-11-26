// I pezzi riutilizzabili: gambe, pannelli, imbottiture, cuscini, braccioli,
// testate. Ogni pezzo sa disegnarsi in ogni stile (legge le regole di
// styles.ts), così le basi dicono solo "metti qui una gamba" e lo stile
// decide se è sottile e dritta o tornita.
// Convenzione: misure in unità cella, `y` = quota della base del pezzo,
// il davanti guarda verso +z.
import type { Kit } from './kit';
import type { StyleRules } from './styles';
import type { Tones } from '../palette';

/**
 * Una gamba con la base a terra e la cima a quota `h`. `thick` ingrossa la
 * gamba (1 = gamba di divano o letto, 2 = gamba di tavolo).
 */
export function leg(kit: Kit, s: StyleRules, x: number, z: number, h: number, color: number, thick = 1): void {
  const k = thick;
  if (s.leg === 'stick') {
    // Sottile, dritta e un po' affusolata verso il basso.
    kit.cylinder(0.028 * k, 0.018 * k, h, color, x, 0, z, 8);
    return;
  }
  // Tornita: piedino, pallina, rocchetto e un dado sotto il telaio.
  kit.cylinder(0.03 * k, 0.026 * k, h * 0.22, color, x, 0, z, 8);
  kit.ball(0.042 * k, color, x, h * 0.38, z);
  kit.cylinder(0.026 * k, 0.034 * k, h * 0.34, color, x, h * 0.46, z, 8);
  kit.rbox(0.075 * k, h * 0.22, 0.075 * k, color, x, h * 0.78, z, 0.012);
}

/** Quattro gambe agli angoli di un rettangolo w x d centrato in (cx, cz). */
export function fourLegs(kit: Kit, s: StyleRules, w: number, d: number, inset: number, h: number, color: number, cx = 0, cz = 0, thick = 1): void {
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) leg(kit, s, cx + sx * (w / 2 - inset), cz + sz * (d / 2 - inset), h, color, thick);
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

// ---------- Sostegni dei piani (tavoli e scrivanie) ----------

/** Come si regge un piano: quattro gambe, colonna centrale, cavalletti, fianchi pieni. */
export type SupportKind = 'quattro' | 'centrale' | 'cavalletto' | 'pannelli';

/**
 * Sostegni di un piano largo `w` (lungo x) e profondo `d` (lungo z), alti `h`
 * (fino a sotto il piano). Cavalletti e fianchi stanno alle due estremità del
 * lato lungo. `skip` (-1 o 1) toglie i sostegni di un'estremità (dove c'è una
 * cassettiera); `cz` sposta tutto in profondità.
 */
export function tableSupport(
  kit: Kit,
  s: StyleRules,
  kind: SupportKind,
  w: number,
  d: number,
  h: number,
  c: Tones,
  opt: { inset?: number; cz?: number; skip?: -1 | 0 | 1 } = {},
): void {
  const { inset = 0.12, cz = 0, skip = 0 } = opt;
  const alongZ = d > w;
  const L = alongZ ? d : w; // lato lungo
  const S = alongZ ? w : d; // lato corto
  // Un box scritto "lungo il lato lungo" (u) e "di traverso" (v).
  const box = (lu: number, hh: number, lv: number, color: number, pu: number, y: number, pv: number) =>
    alongZ ? slab(kit, s, lv, hh, lu, color, pv, y, cz + pu) : slab(kit, s, lu, hh, lv, color, pu, y, cz + pv);
  const at = (pu: number, pv: number): [number, number] => (alongZ ? [pv, cz + pu] : [pu, cz + pv]);
  const ends = ([-1, 1] as const).filter((e) => e !== skip);

  switch (kind) {
    case 'quattro':
      for (const e of ends) {
        for (const sv of [-1, 1]) {
          const [x, z] = at(e * (L / 2 - inset), sv * (S / 2 - inset));
          leg(kit, s, x, z, h, c.deep, 2);
        }
      }
      return;
    case 'centrale': {
      // Una colonna, o due se il piano è molto più lungo che largo.
      const posts = L > S * 1.25 ? [-L / 4, L / 4] : [0];
      for (const pu of posts) {
        const [x, z] = at(pu, 0);
        pedestal(kit, s, x, z, h, Math.min(S, 0.9) * 0.4, c);
      }
      return;
    }
    case 'cavalletto':
      for (const e of ends) {
        const pu = e * (L / 2 - inset);
        box(0.08, 0.06, S * 0.8, c.dark, pu, 0, 0); // piede a terra
        box(0.07, h - 0.11, 0.12, c.main, pu, 0.06, 0); // montante
        box(0.08, 0.05, S * 0.75, c.dark, pu, h - 0.05, 0); // traverso sotto il piano
      }
      if (ends.length === 2) box(L - inset * 2, 0.06, 0.06, c.main, 0, h * 0.35, 0); // asta tra i due
      return;
    case 'pannelli':
      for (const e of ends) box(0.06, h, S - 0.04, c.main, e * (L / 2 - 0.03), 0, 0);
      return;
  }
}

/**
 * Colonna centrale con il piede. Moderno: asta dritta su un disco piatto.
 * Classico: piede svasato, colonna tornita e capitello.
 */
export function pedestal(kit: Kit, s: StyleRules, x: number, z: number, h: number, footR: number, c: Tones): void {
  if (s.leg === 'stick') {
    kit.cylinder(footR, footR * 1.05, 0.03, c.dark, x, 0, z, 16);
    kit.cylinder(0.045, 0.045, h - 0.03, c.main, x, 0.03, z, 10);
    return;
  }
  kit.cylinder(footR * 0.5, footR, 0.08, c.dark, x, 0, z, 12);
  kit.cylinder(0.06, 0.09, 0.22, c.main, x, 0.08, z, 10);
  kit.ball(0.085, c.main, x, 0.36, z, 10);
  kit.cylinder(0.045, 0.06, Math.max(0.05, h - 0.47), c.main, x, 0.42, z, 10);
  kit.cylinder(0.11, 0.06, 0.05, c.dark, x, h - 0.05, z, 12);
}

// ---------- Mobili contenitore (comodini, armadi, librerie) ----------

/** Spessore di un frontale (cassetto o anta): sporge di tanto dal corpo del mobile. */
export const FRONT_T = 0.025;

/**
 * Basamento di un mobile contenitore largo `w` e profondo `d` (centro in `z`).
 * "gambe": quattro gambe dello stile (alte `legScale` volte il normale);
 * "zoccolo": base piena, nel classico su piedini "a cipolla".
 * Restituisce la quota su cui poggia il corpo del mobile.
 */
export function cabinetBase(kit: Kit, s: StyleRules, kind: 'gambe' | 'zoccolo', w: number, d: number, z: number, color: number, legScale = 1): number {
  if (kind === 'gambe') {
    const h = s.legHeight * legScale;
    fourLegs(kit, s, w, d, 0.05, h, color, 0, z);
    return h;
  }
  if (!s.finials) {
    slab(kit, s, w - 0.06, 0.08, d - 0.06, color, 0, 0, z); // zoccolo rientrato
    return 0.08;
  }
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) kit.ball(0.045, color, sx * (w / 2 - 0.06), 0.045, z + sz * (d / 2 - 0.06));
  }
  slab(kit, s, w, 0.07, d, color, 0, 0.07, z);
  return 0.14;
}

/**
 * Cappello di un mobile contenitore (il piano in cima), con la base a quota `y`.
 * Moderno: una tavola sottile a filo. Classico: cornice sporgente a gradino.
 * Restituisce la quota della superficie in cima.
 */
export function cabinetTop(kit: Kit, s: StyleRules, w: number, d: number, y: number, z: number, c: Tones): number {
  if (!s.finials) {
    slab(kit, s, w, 0.04, d, c.main, 0, y, z);
    return y + 0.04;
  }
  slab(kit, s, w + 0.03, 0.03, d + 0.02, c.dark, 0, y, z + 0.01);
  slab(kit, s, w + 0.07, 0.05, d + 0.045, c.main, 0, y + 0.03, z + 0.0225);
  return y + 0.08;
}

/**
 * Frontale di un cassetto o di un'anta (w x h, base a quota `y`), appoggiato
 * sulla faccia del mobile a `zFace`. Nel classico ha un pannello in rilievo;
 * `inset` disegna comunque il pannello interno di quel colore (es. lo specchio).
 */
export function front(kit: Kit, s: StyleRules, w: number, h: number, c: Tones, x: number, y: number, zFace: number, inset?: number): void {
  kit.rbox(w, h, FRONT_T, c.main, x, y, zFace + FRONT_T / 2, Math.min(s.edge, 0.02));
  if ((s.finials || inset !== undefined) && h > 0.12 && w > 0.15) {
    const m = inset !== undefined && !s.finials ? 0.06 : 0.04;
    kit.rbox(w - m * 2, h - m * 2, 0.012, inset ?? c.light, x, y + m, zFace + FRONT_T + 0.004, 0.006);
  }
}

/**
 * Maniglia sul davanti a `zFace` (la faccia del frontale), centrata in (x, y).
 * Classico: un pomello. Moderno: una barretta, orizzontale o verticale.
 */
export function handle(kit: Kit, s: StyleRules, x: number, y: number, zFace: number, color: number, vertical = false): void {
  const z = zFace + FRONT_T;
  if (s.finials) {
    kit.ball(0.026, color, x, y, z + 0.018, 6);
    return;
  }
  const len = 0.14;
  if (vertical) kit.rbox(0.022, len, 0.025, color, x, y - len / 2, z + 0.0125, 0.008);
  else kit.rbox(len, 0.022, 0.025, color, x, y - 0.011, z + 0.0125, 0.008);
}

// ---------- Lampade ----------

export type ShadeKind = 'cono' | 'cilindro' | 'globo';

/**
 * Paralume di raggio `r` e altezza `h`, con la base a quota `y`.
 * Cono (stretto in alto), cilindro o globo. Nel classico ha i bordini.
 */
export function lampShade(kit: Kit, s: StyleRules, kind: ShadeKind, r: number, h: number, c: Tones, x: number, y: number, z: number): void {
  if (kind === 'globo') {
    kit.cylinder(0.03, 0.03, 0.04, c.dark, x, y + r * 1.9, z, 8); // attacco
    kit.ball(r, c.main, x, y + r, z, 14);
    return;
  }
  const top = kind === 'cono' ? r * 0.62 : r * 0.88;
  const bottom = kind === 'cono' ? r : r * 0.88;
  kit.cylinder(top, bottom, h, c.main, x, y, z, 16);
  if (s.finials) {
    kit.cylinder(bottom * 1.03, bottom * 1.03, 0.022, c.dark, x, y, z, 16);
    kit.cylinder(top * 1.04, top * 1.04, 0.022, c.dark, x, y + h - 0.022, z, 16);
  }
}
