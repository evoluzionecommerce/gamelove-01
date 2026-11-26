// La tavolozza unica dei "colori standard": l'UNICO posto dove sono scritti
// i colori di mobili, pavimento e pareti. Tutto il resto del gioco parla di
// colori per nome (l'id, es. "salvia"), mai per valore.
// Per aggiungere o ritoccare un colore basta cambiare una riga qui sotto.
import * as THREE from 'three';

export const PALETTE = [
  // Neutri chiari e scuri: stanno bene con tutto.
  { id: 'crema', name: 'Crema', hex: 0xfbf4e6 },
  { id: 'sabbia', name: 'Sabbia', hex: 0xf0dfc4 },
  { id: 'nocciola', name: 'Nocciola', hex: 0xd9b48f },
  { id: 'cacao', name: 'Cacao', hex: 0x96786a },
  { id: 'ardesia', name: 'Ardesia', hex: 0x8a93a6 },
  // Pastelli.
  { id: 'pesca', name: 'Pesca', hex: 0xf7b7a3 },
  { id: 'rosa', name: 'Rosa', hex: 0xf4b6cf },
  { id: 'lilla', name: 'Lilla', hex: 0xcdbfec },
  { id: 'cielo', name: 'Cielo', hex: 0x9fc9eb },
  { id: 'menta', name: 'Menta', hex: 0xb4e0d0 },
  { id: 'salvia', name: 'Salvia', hex: 0xadcb9c },
  { id: 'limone', name: 'Limone', hex: 0xf9db8f },
] as const;

/** Il nome-codice di un colore della tavolozza (es. "salvia"). */
export type PaletteId = (typeof PALETTE)[number]['id'];

export interface PaletteColor {
  id: PaletteId;
  name: string;
  hex: number;
}

const BY_ID = new Map<PaletteId, PaletteColor>(PALETTE.map((c) => [c.id, c]));

export function paletteColor(id: PaletteId): PaletteColor {
  // Ogni PaletteId esiste per costruzione, il "!" è sicuro.
  return BY_ID.get(id)!;
}

/** Il valore numerico (0xRRGGBB) di un colore della tavolozza. */
export function paletteHex(id: PaletteId): number {
  return paletteColor(id).hex;
}

/** Il colore in formato CSS (#rrggbb), per l'interfaccia HTML. */
export function paletteCss(id: PaletteId): string {
  return `#${paletteHex(id).toString(16).padStart(6, '0')}`;
}

export function isPaletteId(value: string): value is PaletteId {
  return BY_ID.has(value as PaletteId);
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

export function tonesOf(id: PaletteId): Tones {
  const main = paletteHex(id);
  return {
    pale: lighter(main, 0.6),
    light: lighter(main, 0.3),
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
