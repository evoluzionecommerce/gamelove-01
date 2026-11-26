// Il catalogo dei mobili: SOLO dati.
// Per aggiungere un mobile basta una riga qui sotto. `model` dice quale forma
// usare (vedi models.ts): le forme si adattano alla misura, quindi per esempio
// un "divanetto" 2x1 è solo { ..., width: 2, depth: 1, model: 'sofa' }.
import type { ModelKind } from './models';

export interface CatalogEntry {
  id: string;
  /** Nome mostrato nella barra. */
  name: string;
  /** Celle lungo x (larghezza) e lungo z (profondità), prima della rotazione. */
  width: number;
  depth: number;
  /** Colore principale (in Fase 3 diventerà personalizzabile). */
  color: number;
  model: ModelKind;
}

export const CATALOG: readonly CatalogEntry[] = [
  { id: 'letto', name: 'Letto', width: 2, depth: 3, color: 0x9fc9eb, model: 'bed' },
  { id: 'divano', name: 'Divano', width: 3, depth: 1, color: 0xf4b6cf, model: 'sofa' },
  { id: 'tavolo', name: 'Tavolo', width: 2, depth: 2, color: 0xe8cba8, model: 'table' },
  { id: 'sedia', name: 'Sedia', width: 1, depth: 1, color: 0xa8d8c8, model: 'chair' },
  { id: 'pianta', name: 'Pianta', width: 1, depth: 1, color: 0x9ccf9a, model: 'plant' },
  { id: 'libreria', name: 'Libreria', width: 2, depth: 1, color: 0xc5b8e8, model: 'bookshelf' },
];

export function findEntry(id: string): CatalogEntry | undefined {
  return CATALOG.find((e) => e.id === id);
}
