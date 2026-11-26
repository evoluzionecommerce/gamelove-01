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
