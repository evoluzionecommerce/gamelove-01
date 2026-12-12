// I prezzi dei mobili, per la modalità Scenari (il budget del cliente).
// Ogni base ha il prezzo della sua voce del catalogo; un mobile più grande
// costa di più (in proporzione alla superficie, ma meno che in proporzione:
// un letto matrimoniale non costa il doppio di un singolo). Qualche scelta
// cambia il prezzo da sola (lo strumento, la TV sul mobile TV).
// Porte e finestre non si pagano: fanno parte della stanza.
import { presetForBase } from '../furniture/presets';
import { cellFootprint } from '../furniture/spec';
import type { FurnitureSpec } from '../furniture/types';

/** Prezzo in euro della voce del catalogo di ogni base. */
const BASE_PRICE: Record<string, number> = {
  letto: 600,
  comodino: 90,
  divano: 800,
  poltrona: 300,
  sedia: 70,
  tavolo: 250,
  scrivania: 220,
  libreria: 180,
  armadio: 450,
  pianta: 40,
  lampada: 80,
  tappeto: 120,
  quadro: 60,
  specchio: 90,
  applique: 50,
  orologio: 30,
  mensola: 40,
  tv: 500,
  mobiletv: 200,
  casse: 150,
  radio: 250,
  robot: 300,
  domotica: 120,
  porta: 0,
  finestra: 0,
  panca: 120,
  pouf: 60,
  tavolino: 110,
  appendiabiti: 50,
  attaccapanni: 40,
  cassettiera: 160,
  pc: 900,
  gaming: 280,
  strumento: 0, // dipende dallo strumento: vedi EXTRAS
  split: 600,
  termosifone: 150,
};

/** Scelte che aggiungono un prezzo fisso (non cambia con la misura). */
const EXTRAS: Record<string, (o: Record<string, string>) => number> = {
  strumento: (o) => ({ pianoforte: 1400, chitarra: 200, batteria: 700, leggio: 30 })[o.tipo] ?? 0,
  mobiletv: (o) => ({ tv: 500, soundbar: 650, console: 800 })[o.sopra] ?? 0,
};

/** Quanto costa un mobile così com'è, in euro (arrotondato a 10 €). */
export function priceOf(spec: FurnitureSpec): number {
  const base = BASE_PRICE[spec.base] ?? 100;
  let price = 0;
  if (base > 0) {
    const ref = presetForBase(spec.base)?.spec;
    const area = cellFootprint(spec).cells.length;
    const refArea = ref ? cellFootprint(ref).cells.length : area;
    price = base * Math.pow(area / Math.max(refArea, 1), 0.6);
  }
  price += EXTRAS[spec.base]?.(spec.options) ?? 0;
  return Math.round(price / 10) * 10;
}

/** "1.500 €" */
export function euro(value: number): string {
  return `${String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} €`;
}
