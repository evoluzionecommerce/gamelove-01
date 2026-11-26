// Il catalogo dei mobili: SOLO dati.
// Per aggiungere un mobile basta una riga qui sotto. `model` dice quale forma
// usare (vedi models.ts): le forme si adattano alla misura, quindi per esempio
// un "divanetto" 2x1 è solo { ..., width: 2, depth: 1, model: 'sofa' }.
import type { ModelKind } from './models';
import type { PaletteId } from './palette';

export interface CatalogEntry {
  id: string;
  /** Nome mostrato nella barra. */
  name: string;
  /** Celle lungo x (larghezza) e lungo z (profondità), prima della rotazione. */
  width: number;
  depth: number;
  /** Colore principale di partenza (un nome della tavolozza). Si cambia in gioco. */
  color: PaletteId;
  model: ModelKind;
}

export const CATALOG: readonly CatalogEntry[] = [
  { id: 'letto', name: 'Letto', width: 2, depth: 3, color: 'cielo', model: 'bed' },
  { id: 'divano', name: 'Divano', width: 3, depth: 1, color: 'rosa', model: 'sofa' },
  { id: 'tavolo', name: 'Tavolo', width: 2, depth: 2, color: 'nocciola', model: 'table' },
  { id: 'sedia', name: 'Sedia', width: 1, depth: 1, color: 'menta', model: 'chair' },
  { id: 'pianta', name: 'Pianta', width: 1, depth: 1, color: 'salvia', model: 'plant' },
  { id: 'libreria', name: 'Libreria', width: 2, depth: 1, color: 'lilla', model: 'bookshelf' },
];

export function findEntry(id: string): CatalogEntry | undefined {
  return CATALOG.find((e) => e.id === id);
}
