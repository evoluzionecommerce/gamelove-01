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

// ---------- Porte e finestre (pezzi a parete) ----------
// Il modello di un elemento a parete ha il "dietro" contro il muro: il filo
// del muro è a z = WALL_FACE. Il battiscopa della stanza sporge di 0.05 dal
// muro: le ante delle porte stanno davanti a lui.

/** Il filo del muro nel modello a parete (il dietro della cella). */
export const WALL_FACE = -0.5;
/** Quanto sporge la cornice dal muro: le ante e i vetri stanno più indietro, così sembrano "dentro" il muro. */
export const CASING_T = 0.1;

/**
 * Cornice intorno a un'apertura nel muro larga `ow` e alta `oh`, con la base
 * a quota `y0`. Moderno: listelli piatti e sottili. Classico: più larga, con
 * un capitello in alto e (con `plinths`, sulle porte) due dadi alla base.
 * `sill` aggiunge il listello sotto l'apertura (finestre).
 * Restituisce la larghezza dei listelli.
 */
export function casing(kit: Kit, s: StyleRules, ow: number, oh: number, y0: number, c: Tones, sill: boolean, plinths: boolean): number {
  const b = s.finials ? 0.11 : 0.06;
  const z = WALL_FACE + CASING_T / 2 + 0.001;
  for (const sx of [-1, 1]) slab(kit, s, b, oh + b, CASING_T, c.main, sx * (ow / 2 + b / 2), y0, z);
  slab(kit, s, ow + b * 2, b, CASING_T, c.main, 0, y0 + oh, z);
  if (sill) slab(kit, s, ow + b * 2, b, CASING_T, c.main, 0, y0 - b, z);
  if (s.finials) {
    // Capitello: due gradini sopra la traversa.
    const top = y0 + oh + b;
    slab(kit, s, ow + b * 2 + 0.06, 0.04, CASING_T + 0.03, c.dark, 0, top, z + 0.015);
    slab(kit, s, ow + b * 2 + 0.12, 0.05, CASING_T + 0.06, c.main, 0, top + 0.04, z + 0.03);
    if (plinths) {
      for (const sx of [-1, 1]) slab(kit, s, b + 0.025, 0.24, CASING_T + 0.02, c.dark, sx * (ow / 2 + b / 2), 0, z + 0.01);
    }
  }
  return b;
}

export type DoorPanel = 'liscia' | 'pannelli' | 'vetro';
/** Spessore di un'anta di porta. */
const LEAF_T = 0.04;

/**
 * Anta di una porta larga `w` e alta `h`, col cardine nell'origine: si
 * allunga verso +x (`dir` = 1) o verso -x (`dir` = -1), il dietro a z = 0.
 * Liscia, a pannelli (in rilievo nel classico, a scanalature nel moderno) o
 * con il vetro in alto (a riquadri nel classico).
 */
export function doorLeaf(kit: Kit, s: StyleRules, w: number, h: number, kind: DoorPanel, c: Tones, glass: number, dir: 1 | -1): void {
  const cx = (dir * w) / 2;
  const zf = LEAF_T; // faccia davanti
  slab(kit, s, w, h, LEAF_T, c.main, cx, 0, LEAF_T / 2);
  const m = Math.min(0.1, w * 0.16); // bordo intorno ai pannelli
  if (kind === 'pannelli') {
    if (s.finials) {
      // Due pannelli in rilievo: piccolo in alto, grande in basso.
      const gap = 0.08;
      const hTop = (h - m * 2 - gap) * 0.38;
      const hBot = h - m * 2 - gap - hTop;
      kit.rbox(w - m * 2, hBot, 0.014, c.light, cx, m, zf + 0.007, 0.01);
      kit.rbox(w - m * 2, hTop, 0.014, c.light, cx, m + hBot + gap, zf + 0.007, 0.01);
    } else {
      // Scanalature orizzontali, a distanza regolare.
      for (let i = 1; i <= 4; i++) kit.rbox(w - m, 0.014, 0.008, c.dark, cx, (h * i) / 5, zf + 0.004, 0.003);
    }
  } else if (kind === 'vetro') {
    const gw = s.finials ? w - m * 2 : Math.max(0.12, w * 0.28);
    const gh = h * (s.finials ? 0.5 : 0.62);
    const gy = h - m - gh;
    const gx = s.finials ? cx : cx - dir * (w * 0.12); // nel moderno una striscia verso il cardine
    kit.glass(gw, gh, 0.012, glass, gx, gy, zf + 0.002);
    if (s.finials) {
      // Riquadri: una croce di listelli sul vetro.
      kit.rbox(0.025, gh, 0.016, c.main, gx, gy, zf + 0.01, 0.004);
      for (const k of [1, 2]) kit.rbox(gw, 0.025, 0.016, c.main, gx, gy + (gh * k) / 3, zf + 0.01, 0.004);
      // Pannello in rilievo sotto il vetro.
      kit.rbox(w - m * 2, gy - m * 2, 0.014, c.light, cx, m, zf + 0.007, 0.01);
    }
  }
}

export type DoorHandle = 'leva' | 'pomello' | 'maniglione';

/** Maniglia di una porta sulla faccia davanti dell'anta (`x` = dal cardine, verso `dir`). */
export function doorHandle(kit: Kit, s: StyleRules, kind: DoorHandle, x: number, color: number, dir: 1 | -1): void {
  const z = LEAF_T;
  const y = 1.0;
  if (kind === 'maniglione') {
    // Barra verticale lunga, staccata dall'anta da due piedini.
    for (const dy of [-0.3, 0.3]) kit.rbox(0.025, 0.025, 0.05, color, x, y + dy - 0.012, z + 0.025, 0.006);
    kit.rbox(0.03, 0.72, 0.03, color, x, y - 0.36, z + 0.06, s.finials ? 0.012 : 0.006);
    return;
  }
  // Rosetta (piastrina) sotto la maniglia: tonda nel classico, quadrata nel moderno.
  if (s.finials) kit.cylinder(0.04, 0.04, 0.012, color, x, y, z + 0.006, 12).rotation.x = Math.PI / 2;
  else kit.rbox(0.06, 0.06, 0.01, color, x, y - 0.03, z + 0.005, 0.004);
  if (kind === 'pomello') {
    kit.ball(s.finials ? 0.045 : 0.038, color, x, y, z + 0.06, 10);
    kit.cylinder(0.014, 0.014, 0.04, color, x, y, z + 0.01, 6).rotation.x = Math.PI / 2;
    return;
  }
  // Leva: un braccetto orizzontale verso il cardine.
  kit.rbox(0.02, 0.02, 0.05, color, x, y - 0.01, z + 0.025, 0.005);
  kit.rbox(0.13, 0.025, 0.025, color, x - dir * 0.055, y - 0.012, z + 0.05, 0.01);
}

/**
 * Anta di una finestra (w x h, base a quota `y`): telaio sottile intorno al
 * vetro. Nel classico il vetro è diviso a riquadri (inglesine).
 * `zBack` = dove sta il vetro (il telaio sporge un poco davanti).
 */
export function windowSash(kit: Kit, s: StyleRules, w: number, h: number, x: number, y: number, zBack: number, c: Tones, glass: number): void {
  const f = s.finials ? 0.05 : 0.035; // larghezza del telaio
  const t = 0.035;
  const z = zBack + t / 2;
  kit.glass(w - f, h - f, 0.01, glass, x, y + f / 2, zBack);
  for (const sx of [-1, 1]) kit.rbox(f, h, t, c.light, x + sx * (w / 2 - f / 2), y, z, 0.005);
  for (const yy of [y, y + h - f]) kit.rbox(w - f * 2, f, t, c.light, x, yy, z, 0.005);
  if (s.finials) {
    const cols = w > 0.5 ? 2 : 1;
    const rows = 3;
    for (let i = 1; i < cols; i++) kit.rbox(0.02, h - f * 2, 0.02, c.light, x - w / 2 + (w * i) / cols, y + f, z, 0.003);
    for (let i = 1; i < rows; i++) kit.rbox(w - f * 2, 0.02, 0.02, c.light, x, y + f + ((h - f * 2) * i) / rows - 0.01, z, 0.003);
  }
}

/**
 * Tenda laterale larga `w`, appesa a quota `top` e lunga fino a `bottom`,
 * centrata in (x, z). Moderno: un telo dritto con le pieghe. Classico:
 * raccolta a metà da una fascia (si stringe e poi si riapre).
 */
export function curtain(kit: Kit, s: StyleRules, w: number, top: number, bottom: number, x: number, z: number, c: Tones, side: 1 | -1): void {
  const t = 0.05;
  const h = top - bottom;
  const folds = (cx: number, ww: number, y0: number, hh: number) => {
    for (const k of [-1, 0, 1]) kit.rbox(0.018, hh * 0.96, 0.02, c.dark, cx + (k * ww) / 3.2, y0 + hh * 0.02, z + t / 2, 0.006);
  };
  if (!s.tufted) {
    pad(kit, s, w, h, t, c.main, x, bottom, z);
    folds(x, w, bottom, h);
    return;
  }
  // Classico: la parte alta si stringe verso la fascia, sotto si riapre.
  const tieY = bottom + h * 0.42;
  const upH = top - tieY;
  pad(kit, s, w, upH, t, c.main, x, tieY, z);
  folds(x, w, tieY, upH);
  const narrow = w * 0.55;
  const nx = x + side * (w - narrow) / 2; // si raccoglie verso l'esterno
  pad(kit, s, narrow, tieY - bottom, t * 1.3, c.main, nx, bottom, z);
  kit.rbox(narrow + 0.03, 0.05, t * 1.6, c.deep, nx, tieY - 0.04, z, 0.015); // fascia
}

// ---------- Decorazioni appese (quadri, specchi, mensole) ----------
// Come porte e finestre: il dietro contro il muro, a z = WALL_FACE.

export type FrameKind = 'sottile' | 'larga' | 'nessuna';

/**
 * Cornice appesa intorno a un riquadro largo `w` e alto `h` (base a quota
 * `y0`), contro il muro. Sottile o larga; nel classico la larga ha un
 * bordino scuro all'interno e quattro borchie agli angoli. "nessuna" non
 * disegna niente. Restituisce quanto sporge dal muro il davanti della cornice.
 */
export function wallFrame(kit: Kit, s: StyleRules, kind: FrameKind, w: number, h: number, y0: number, c: Tones): number {
  if (kind === 'nessuna') return 0;
  const b = kind === 'larga' ? (s.finials ? 0.09 : 0.07) : 0.03;
  const t = kind === 'larga' ? 0.06 : 0.045;
  const z = WALL_FACE + t / 2;
  for (const sx of [-1, 1]) slab(kit, s, b, h + b * 2, t, c.main, sx * (w / 2 + b / 2), y0 - b, z);
  for (const y of [y0 - b, y0 + h]) slab(kit, s, w, b, t, c.main, 0, y, z);
  if (kind === 'larga' && s.finials) {
    const lip = 0.022;
    const zl = WALL_FACE + t + 0.004;
    for (const sx of [-1, 1]) kit.rbox(lip, h, 0.01, c.deep, sx * (w / 2 - lip / 2), y0, zl, 0.003);
    for (const y of [y0, y0 + h - lip]) kit.rbox(w, lip, 0.01, c.deep, 0, y, zl, 0.003);
    for (const sx of [-1, 1]) for (const y of [y0 - b / 2, y0 + h + b / 2]) kit.ball(0.03, c.light, sx * (w / 2 + b / 2), y, WALL_FACE + t, 8);
  }
  return t;
}

/**
 * Sostegno di una mensola in x, sotto un ripiano a quota `y` profondo `d`:
 * nel moderno una squadretta sottile a L, nel classico una mensolina sagomata
 * (blocchetti che si stringono verso il basso).
 */
export function shelfBracket(kit: Kit, s: StyleRules, x: number, y: number, d: number, color: number): void {
  if (!s.finials) {
    const t = 0.018;
    kit.rbox(t, 0.16, t, color, x, y - 0.16, WALL_FACE + t / 2, 0.004);
    kit.rbox(t, t, d * 0.8, color, x, y - t, WALL_FACE + (d * 0.8) / 2, 0.004);
    kit.tube(0.007, color, [x, y - 0.14, WALL_FACE + 0.01], [x, y - t, WALL_FACE + d * 0.6]);
    return;
  }
  const steps = [0.9, 0.7, 0.5, 0.3];
  steps.forEach((k, i) => {
    const h = 0.045;
    kit.rbox(0.05, h, d * k, color, x, y - h * (i + 1), WALL_FACE + (d * k) / 2, 0.012);
  });
  kit.ball(0.022, color, x, y - 0.045 * steps.length - 0.02, WALL_FACE + 0.03, 6);
}
