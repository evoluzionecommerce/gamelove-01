// La tavolozza unica dei "colori standard": l'UNICO posto dove sono scritti
// i colori di mobili, pavimento e pareti. Tutto il resto del gioco parla di
// colori per nome (l'id, es. "verde"), mai per valore.
// Per aggiungere o ritoccare un colore basta cambiare una riga qui sotto.
import * as THREE from 'three';

export const PALETTE = [
  { id: 'rosso', name: 'Rosso', l: 0.6, c: 0.18, h: 25 },
  { id: 'arancione', name: 'Arancione', l: 0.73, c: 0.16, h: 55 },
  { id: 'giallo', name: 'Giallo', l: 0.87, c: 0.16, h: 95 },
  { id: 'verde', name: 'Verde', l: 0.68, c: 0.14, h: 145 },
  { id: 'blu', name: 'Blu', l: 0.6, c: 0.13, h: 250 },
  { id: 'viola', name: 'Viola', l: 0.56, c: 0.14, h: 305 },
  // Il neutro: dal bianco al nero, appena caldo (un grigio freddo stona col resto).
  { id: 'neutro', name: 'Grigio', l: 0.62, c: 0.008, h: 80, neutral: true },
] as const;

// ---------- Toni: ogni tinta in 7 gradi, dal chiarissimo allo scuro ----------
// La tavolozza ha 7 TINTE; ognuna ha 7 TONI (0 = chiarissimo, 6 = scuro).
// Il tono 3, quello "di casa", è la tinta piena (`l`, `c`, `h` qui sopra, in
// OKLCH: luminosità, croma = quanto è viva, angolo della tinta in gradi).
// OKLCH è uno spazio colore "come lo vede l'occhio": schiarendo e scurendo la
// tinta resta la stessa. Verso il chiaro il colore si fa tenue (i pastelli),
// verso lo scuro un po' meno vivo, così non viene acceso come un evidenziatore.
// Il neutro va dal bianco al nero e i suoi toni hanno nomi loro.

/** Quanti toni ha ogni tinta. */
export const SHADES = 7;
/** Il tono in mezzo: la tinta piena (si scrive col solo nome della tinta). */
export const HOME_SHADE = 3;
const HOME = HOME_SHADE;
/** Dove arrivano il tono più chiaro e il più scuro (luminosità OKLCH). */
const LIGHTEST = 0.95;
const DARKEST = 0.34;
/** Quanto resta viva la tinta in ogni tono (1 = tinta piena). */
const CHROMA = [0.28, 0.5, 0.75, 1, 0.95, 0.85, 0.72] as const;

/** Il nome-codice di una tinta (es. "verde"). */
export type HueId = (typeof PALETTE)[number]['id'];
/** Un tono: 0 (chiarissimo) ... 6 (scuro). */
export type Shade = 0 | 1 | 2 | 3 | 4 | 5 | 6;
/**
 * Il nome-codice di un colore: la tinta da sola (es. "verde") è la tinta
 * piena; con un altro tono si scrive "verde~5".
 */
export type PaletteId = HueId | `${HueId}~${Shade}`;

export interface PaletteColor {
  id: PaletteId;
  hue: HueId;
  shade: Shade;
  name: string;
  hex: number;
}

type Hue = (typeof PALETTE)[number];
const HUES = new Map<string, Hue>(PALETTE.map((c) => [c.id, c]));
const CACHE = new Map<string, PaletteColor>();

const SHADE_NAMES = ['chiarissimo', 'molto chiaro', 'chiaro', '', 'scuro', 'molto scuro', 'scurissimo'] as const;
const NEUTRAL_NAMES = ['Bianco', 'Grigio perla', 'Grigio chiaro', 'Grigio', 'Grigio scuro', 'Antracite', 'Nero'] as const;

function colorName(hue: Hue, shade: Shade): string {
  if ('neutral' in hue) return NEUTRAL_NAMES[shade];
  return shade === HOME ? hue.name : `${hue.name} ${SHADE_NAMES[shade]}`;
}

function shadeHex(hue: Hue, shade: Shade): number {
  const neutral = 'neutral' in hue;
  // Il neutro arriva fino al bianco e al nero veri (quasi).
  const top = neutral ? 0.985 : Math.max(LIGHTEST, hue.l + 0.03);
  const bottom = neutral ? 0.2 : DARKEST;
  const L = shade <= HOME ? top + (hue.l - top) * (shade / HOME) : hue.l + (bottom - hue.l) * ((shade - HOME) / (SHADES - 1 - HOME));
  return oklchToHex(L, hue.c * (neutral ? 1 : CHROMA[shade]), (hue.h * Math.PI) / 180);
}

// ---------- I colori di prima (fino al 2026-12-10) ----------
// Le stanze salvate e le descrizioni dei mobili possono avere ancora i nomi
// della tavolozza di prima (12 tinte pastello, es. "salvia" o "salvia~5"):
// si leggono come il colore nuovo più vicino (`toPaletteId`).

/** Tinta di prima -> tinta nuova, e il tono che aveva il suo nome da solo. */
const OLD_HUES: Record<string, [HueId, Shade]> = {
  crema: ['neutro', 0],
  sabbia: ['arancione', 0],
  nocciola: ['arancione', 1],
  cacao: ['neutro', 4],
  ardesia: ['neutro', 3],
  pesca: ['arancione', 1],
  rosa: ['rosso', 1],
  lilla: ['viola', 1],
  cielo: ['blu', 1],
  menta: ['verde', 1],
  salvia: ['verde', 2],
  limone: ['giallo', 1],
};

/**
 * Un nome di colore letto da fuori (salvataggio, descrizione di un mobile):
 * il PaletteId da usare, o null se non è un colore. Accetta anche i nomi di prima.
 */
export function toPaletteId(value: string): PaletteId | null {
  if (isPaletteId(value)) return value;
  const [oldHue, rest] = value.split('~');
  const old = OLD_HUES[oldHue];
  if (!old) return null;
  if (rest === undefined) return shadeOf(old[0], old[1]);
  if (!/^[0-6]$/.test(rest)) return null;
  return shadeOf(old[0], Number(rest) as Shade);
}

function parse(id: string): { hue: Hue; shade: Shade } | null {
  const [hueId, rest] = id.split('~');
  const hue = HUES.get(hueId);
  if (!hue) return null;
  if (rest === undefined) return { hue, shade: HOME };
  const shade = Number(rest);
  // Il tono di casa si scrive solo col nome della tinta: "salvia~2" non vale.
  if (!/^[0-6]$/.test(rest) || shade === HOME) return null;
  return { hue, shade: shade as Shade };
}

export function isPaletteId(value: string): value is PaletteId {
  return parse(value) !== null;
}

/** Il colore di una tinta in un certo tono (col nome-codice giusto). */
export function shadeOf(hue: HueId, shade: Shade): PaletteId {
  return (shade === HOME ? hue : `${hue}~${shade}`) as PaletteId;
}

export function paletteColor(id: PaletteId): PaletteColor {
  let color = CACHE.get(id);
  if (!color) {
    // Ogni PaletteId è valido per costruzione, il "!" è sicuro.
    const { hue, shade } = parse(id)!;
    color = { id, hue: hue.id, shade, name: colorName(hue, shade), hex: shadeHex(hue, shade) };
    CACHE.set(id, color);
  }
  return color;
}

/** Il valore numerico (0xRRGGBB) di un colore della tavolozza. */
export function paletteHex(id: PaletteId): number {
  return paletteColor(id).hex;
}

/** Il colore in formato CSS (#rrggbb), per l'interfaccia HTML. */
export function paletteCss(id: PaletteId): string {
  return `#${paletteHex(id).toString(16).padStart(6, '0')}`;
}

// ---------- Conversione sRGB <-> OKLCH ----------
// Formule di Björn Ottosson (https://bottosson.github.io/posts/oklab/).

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toSrgb = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

/** Da 0xRRGGBB a [luminosità, croma, angolo della tinta in radianti]. */
function hexToOklch(hex: number): [number, number, number] {
  const r = toLinear(((hex >> 16) & 255) / 255);
  const g = toLinear(((hex >> 8) & 255) / 255);
  const b = toLinear((hex & 255) / 255);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, B), Math.atan2(B, A)];
}

function oklchToLinear(L: number, C: number, h: number): [number, number, number] {
  const A = C * Math.cos(h);
  const B = C * Math.sin(h);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

/** Da OKLCH a 0xRRGGBB; se il colore esce dallo schermo si toglie croma finché entra. */
function oklchToHex(L: number, C: number, h: number): number {
  const fits = (rgb: number[]) => rgb.every((x) => x >= -1e-4 && x <= 1 + 1e-4);
  let rgb = oklchToLinear(L, C, h);
  if (!fits(rgb)) {
    let lo = 0;
    let hi = C;
    for (let i = 0; i < 20; i++) {
      const mid = (lo + hi) / 2;
      if (fits(oklchToLinear(L, mid, h))) lo = mid;
      else hi = mid;
    }
    rgb = oklchToLinear(L, lo, h);
  }
  const [r, g, b] = rgb.map((x) => Math.round(Math.min(1, Math.max(0, toSrgb(x))) * 255));
  return (r << 16) | (g << 8) | b;
}

// ---------- Tonalità derivate ----------
// I dettagli dei mobili (cuscini, pieghe, braccioli) non hanno un colore loro:
// sono il colore principale schiarito o scurito. Così restano sempre in armonia.

const WHITE = new THREE.Color(0xffffff);
/** Scurire verso un marrone caldo (non verso il nero) mantiene l'aria pastello. */
const SHADOW = new THREE.Color(0x5a4a3a);

export function lighter(hex: number, amount: number): number {
  return new THREE.Color(hex).lerp(WHITE, amount).getHex();
}

export function darker(hex: number, amount: number): number {
  return new THREE.Color(hex).lerp(SHADOW, amount).getHex();
}

// ---------- La regola dei colori dei mobili (unica, valida per tutti) ----------
// 1. La parte PRINCIPALE di un mobile ha il colore scelto dal giocatore (`main`).
// 2. I DETTAGLI dello stesso pezzo (cuscini, braccioli, pieghe, listelli...)
//    usano una delle tonalità derivate qui sotto: sempre lo stesso colore,
//    solo più chiaro o più scuro. Così ricolorando cambia tutto insieme.
// 3. Le parti "di materiale" (legno, materasso, terra, vaso) usano i NEUTRI
//    fissi qui sotto, presi dalla tavolozza: non cambiano col colore scelto.

/** Le tonalità di un colore scelto, dalla più chiara alla più scura. */
export interface Tones {
  /** Quasi bianco ma ancora "tinto": fodere, bordini. */
  pale: number;
  /** Cuscini, pieghe, ripiani. */
  light: number;
  /** Il colore scelto, sulla parte principale. */
  main: number;
  /** Braccioli, fianchi, imbottiture in ombra. */
  dark: number;
  /** Fondi e incavi (es. il fondo della libreria). */
  deep: number;
}

/**
 * Schiarisce restando nella stessa tinta (in OKLCH): un colore scuro diventa
 * un tono più chiaro di sé, non un grigio come mescolandolo col bianco.
 */
export function lighterTint(hex: number, amount: number): number {
  const [L, C, h] = hexToOklch(hex);
  return oklchToHex(L + (1 - L) * amount, C * (1 - amount * 0.9), h);
}

export function tonesOf(id: PaletteId): Tones {
  const main = paletteHex(id);
  return {
    pale: lighterTint(main, 0.6),
    light: lighterTint(main, 0.3),
    main,
    dark: darker(main, 0.14),
    deep: darker(main, 0.3),
  };
}

/**
 * I neutri fissi dei "materiali" (legno, stoffa, terra, vaso): non sono colori
 * da scegliere, quindi hanno un valore loro (quelli della tavolozza pastello di prima).
 */
export const NEUTRALS = {
  wood: 0xd9b48f,
  woodDark: darker(0xd9b48f, 0.28),
  fabric: 0xfbf4e6,
  fabricSoft: lighter(0xfbf4e6, 0.5),
  soil: 0x96786a,
  pot: 0xf7b7a3,
} as const;
