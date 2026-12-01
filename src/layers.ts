// Gli strati della stanza, tutte le regole qui. Di solito un mobile occupa
// le sue celle del pavimento e nessun altro ci può stare. Alcune basi stanno
// invece in uno strato a parte (`BaseDef.layer`): le loro celle hanno lo
// strato scritto sopra (`Cell.layer` in grid.ts), quindi non si scontrano con
// quelle dei mobili ma solo con quelle dello stesso strato.
// - "under" (sotto): il tappeto. I mobili si posano sopra di lui, lui si posa
//   anche sotto mobili già posati; due tappeti non si sovrappongono.
// Un nuovo strato (es. gli oggetti appoggiati sopra i mobili) è una parola
// in più in `Layer` e, se serve, una sua regola qui.
// Niente disegno qui: il tappeto si costruisce in furniture/bases/tappeto.ts.
import { findBase } from './furniture/bases';
import type { FurnitureSpec } from './furniture/types';

export type Layer = 'under';

// Lo spessore dello strato "sotto" (quanto è alto un tappeto) è `UNDER_TOP`
// in constants.ts: veli d'ombra e celle illuminate stanno appena più su.

/** Lo strato di un mobile (undefined = quello normale). */
export function layerOf(spec: FurnitureSpec): Layer | undefined {
  return findBase(spec.base)?.layer;
}

/** Le celle di un mobile con il suo strato scritto sopra (se ne ha uno). */
export function layerCells<C extends { x: number; z: number }>(spec: FurnitureSpec, cells: C[]): (C & { layer?: Layer })[] {
  const layer = layerOf(spec);
  return layer ? cells.map((c) => ({ ...c, layer })) : cells;
}

/**
 * Cosa prende un tocco quando sotto il dito ci sono più cose una sopra
 * l'altra (`stack`, dalla più vicina all'occhio: es. [divano, tappeto]).
 * Di solito la prima; se si tocca di nuovo quella già selezionata, la
 * successiva (e dall'ultima si torna alla prima): così un tappeto tutto
 * coperto si prende toccando due volte il mobile che ci sta sopra.
 */
export function nextPick(stack: number[], selected: number | null): number | null {
  if (stack.length === 0) return null;
  const at = selected === null ? -1 : stack.indexOf(selected);
  return at < 0 ? stack[0] : stack[(at + 1) % stack.length];
}
