// Lo stato della griglia: quali celle sono occupate e da cosa.
// Qui ci sono SOLO dati, niente Three.js: la grafica legge questo stato
// ma non lo decide. Così in Fase 2 (oggetti multi-cella, rotazione,
// eliminazione) basta allargare queste funzioni senza toccare la scena.
import { GRID_SIZE } from './constants';

export interface Cell {
  x: number;
  z: number;
}

/** Un oggetto posato. Per ora è sempre un cubo su una sola cella. */
export interface PlacedItem {
  id: number;
  /** Le celle che occupa (in Fase 2 potranno essere più di una). */
  cells: Cell[];
  color: number;
}

export class Grid {
  readonly size: number;
  /** Cella -> id dell'oggetto che la occupa. */
  private occupancy = new Map<string, number>();
  private items = new Map<number, PlacedItem>();
  private nextId = 1;

  constructor(size: number = GRID_SIZE) {
    this.size = size;
  }

  private static key(cell: Cell): string {
    return `${cell.x},${cell.z}`;
  }

  isInside(cell: Cell): boolean {
    return cell.x >= 0 && cell.z >= 0 && cell.x < this.size && cell.z < this.size;
  }

  isFree(cell: Cell): boolean {
    return this.isInside(cell) && !this.occupancy.has(Grid.key(cell));
  }

  /** Vero se tutte le celle indicate sono dentro la stanza e libere. */
  canPlace(cells: Cell[]): boolean {
    return cells.length > 0 && cells.every((c) => this.isFree(c));
  }

  /** Posa un oggetto. Restituisce l'oggetto creato, oppure null se non c'è posto. */
  place(cells: Cell[], color: number): PlacedItem | null {
    if (!this.canPlace(cells)) return null;
    const item: PlacedItem = { id: this.nextId++, cells: cells.map((c) => ({ ...c })), color };
    this.items.set(item.id, item);
    for (const c of item.cells) this.occupancy.set(Grid.key(c), item.id);
    return item;
  }

  /** L'oggetto che occupa una cella, se c'è. */
  itemAt(cell: Cell): PlacedItem | undefined {
    const id = this.occupancy.get(Grid.key(cell));
    return id === undefined ? undefined : this.items.get(id);
  }

  allItems(): PlacedItem[] {
    return [...this.items.values()];
  }
}
