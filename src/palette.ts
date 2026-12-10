// La tavolozza unica dei "colori standard": l'UNICO posto dove sono scritti
// i colori di mobili, pavimento e pareti. Tutto il resto del gioco parla di
// colori per nome (l'id, es. "salvia"), mai per valore.
// Per aggiungere o ritoccare un colore basta cambiare una riga qui sotto.
import * as THREE from 'three';

export const PALETTE = [
  // Neutri chiari e scuri: stanno bene con tutto.
  { id: 'crema', name: 'Crema', hex: 0xfbf4e6, level: 0, neutral: true },
  { id: 'sabbia', name: 'Sabbia', hex: 0xf0dfc4, level: 1 },
  { id: 'nocciola', name: 'Nocciola', hex: 0xd9b48f, level: 3 },
  { id: 'cacao', name: 'Cacao', hex: 0x96786a, level: 5 },
  { id: 'ardesia', name: 'Ardesia', hex: 0x8a93a6, level: 4, neutral: true },
  // Pastelli.
  { id: 'pesca', name: 'Pesca', hex: 0xf7b7a3, level: 2 },
  { id: 'rosa', name: 'Rosa', hex: 0xf4b6cf, level: 2 },
  { id: 'lilla', name: 'Lilla', hex: 0xcdbfec, level: 2 },
  { id: 'cielo', name: 'Cielo', hex: 0x9fc9eb, level: 2 },
  { id: 'menta', name: 'Menta', hex: 0xb4e0d0, level: 2 },
  { id: 'salvia', name: 'Salvia', hex: 0xadcb9c, level: 2 },
  { id: 'limone', name: 'Limone', hex: 0xf9db8f, level: 1 },
] as const;

// ---------- Toni: ogni tinta in 7 gradi, dal chiarissimo allo scuro ----------
// La tavolozza ha 12 TINTE; ognuna ha 7 TONI (0 = chiarissimo, 6 = scuro).
// Il tono "di casa" di una tinta (`level` qui sopra) è proprio il suo colore
// `hex`: le stanze salvate e il catalogo restano come prima. Gli altri toni
// si calcolano in OKLCH, uno spazio colore "come lo vede l'occhio": lo stesso
// tono è chiaro o scuro allo stesso modo in tutte le tinte. Scendendo verso lo
// scuro il colore diventa un po' più vivo, così non viene un grigio spento.

/** Quanto è chiaro ogni tono (luminosità percepita OKLCH, da 0 nero a 1 bianco). */
const LADDER = [0.95, 0.89, 0.82, 0.74, 0.64, 0.53, 0.41] as const;
/** Quanti toni ha ogni tinta. */
export const SHADES = LADDER.length;

/** Il nome-codice di una tinta (es. "salvia"). */
export type HueId = (typeof PALETTE)[number]['id'];
/** Un tono: 0 (chiarissimo) ... 6 (scuro). */
export type Shade = 0 | 1 | 2 | 3 | 4 | 5 | 6;
/**
 * Il nome-codice di un colore: la tinta da sola (es. "salvia") è il suo tono
 * di casa; con un altro tono si scrive "salvia~5".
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

/** Come si chiama ogni tono (il tono di casa di una tinta porta solo il nome della tinta). */
const SHADE_NAMES = ['chiarissimo', 'molto chiaro', 'chiaro', 'medio', 'scuro', 'molto scuro', 'scurissimo'] as const;

function parse(id: string): { hue: Hue; shade: Shade } | null {
  const [hueId, rest] = id.split('~');
  const hue = HUES.get(hueId);
  if (!hue) return null;
  if (rest === undefined) return { hue, shade: hue.level as Shade };
  const shade = Number(rest);
  // Il tono di casa si scrive solo col nome della tinta: "salvia~2" non vale.
  if (!/^[0-6]$/.test(rest) || shade === hue.level) return null;
  return { hue, shade: shade as Shade };
}

export function isPaletteId(value: string): value is PaletteId {
  return parse(value) !== null;
}

/** Il colore di una tinta in un certo tono (col nome-codice giusto). */
export function shadeOf(hue: HueId, shade: Shade): PaletteId {
  const h = HUES.get(hue)!;
  return (shade === h.level ? hue : `${hue}~${shade}`) as PaletteId;
}

export function paletteColor(id: PaletteId): PaletteColor {
  let color = CACHE.get(id);
  if (!color) {
    // Ogni PaletteId è valido per costruzione, il "!" è sicuro.
    const { hue, shade } = parse(id)!;
    color = { id, hue: hue.id, shade, name: shade === hue.level ? hue.name : `${hue.name} ${SHADE_NAMES[shade]}`, hex: shadeHex(hue, shade) };
    CACHE.set(id, color);
  }
  return color;
}

function shadeHex(hue: Hue, shade: number): number {
  const home = hue.level;
  if (shade === home) return hue.hex;
  const [, c0, h] = hexToOklch(hue.hex);
  let chroma: number;
  if (shade < home) {
    // Verso il chiaro il colore si fa più tenue.
    chroma = c0 * (0.45 + 0.55 * (shade / home));
  } else {
    // Verso lo scuro un po' più vivo (i neutri appena), senza esagerare in fondo.
    const t = (shade - home) / (SHADES - 1 - home);
    const boost = 'neutral' in hue ? 0.3 * t : 0.55 * Math.sin(Math.min(1, t * 1.4) * (Math.PI / 2)) - 0.1 * t * t;
    chroma = Math.min(c0 * (1 + boost), 0.13);
  }
  return oklchToHex(LADDER[shade], chroma, h);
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

/** I neutri fissi dei "materiali", tutti dalla tavolozza. */
export const NEUTRALS = {
  wood: paletteHex('nocciola'),
  woodDark: darker(paletteHex('nocciola'), 0.28),
  fabric: paletteHex('crema'),
  fabricSoft: lighter(paletteHex('crema'), 0.5),
  soil: paletteHex('cacao'),
  pot: paletteHex('pesca'),
} as const;
