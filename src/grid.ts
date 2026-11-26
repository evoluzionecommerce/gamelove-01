// Lo stato della griglia: quali celle sono occupate e da cosa.
// Qui ci sono SOLO dati, niente Three.js: la grafica legge questo stato
// ma non lo decide.
import { findEntry } from './catalog';
import { DEFAULT_ROOM_COLORS, GRID_SIZE } from './constants';
import type { PaletteId } from './palette';
import { ROOM_DOC_VERSION, type RoomDoc } from './roomDoc';

export interface Cell {
  x: number;
  z: number;
}

/** Rotazione in quarti di giro: 0 = come da catalogo, 1 = 90°, 2 = 180°, 3 = 270°. */
export type Rotation = 0 | 1 | 2 | 3;

/** Un mobile posato nella stanza. */
export interface PlacedItem {
  id: number;
  /** Quale mobile del catalogo è (es. "letto"). */
  catalogId: string;
  /** Cella in alto a sinistra dell'impronta (x e z più piccoli). */
  origin: Cell;
  rotation: Rotation;
  /** Tutte le celle che occupa. */
  cells: Cell[];
  /** Colore principale: il nome nella tavolozza (es. "salvia"), non il valore. */
  color: PaletteId;
}

/** Le superfici della stanza che si possono colorare. */
export type Surface = 'floor' | 'wallLeft' | 'wallRight';

/** Colore di pavimento e pareti (nomi della tavolozza). */
export type RoomColors = Record<Surface, PaletteId>;

export type NewItem = Omit<PlacedItem, 'id'>;

/** Larghezza (x) e profondità (z) dell'impronta, dopo la rotazione. */
export function footprintSize(width: number, depth: number, rotation: Rotation): { w: number; d: number } {
  return rotation % 2 === 0 ? { w: width, d: depth } : { w: depth, d: width };
}

/** Elenco delle celle coperte da un mobile w x d a partire da `origin`. */
export function footprintCells(origin: Cell, w: number, d: number): Cell[] {
  const cells: Cell[] = [];
  for (let dx = 0; dx < w; dx++) {
    for (let dz = 0; dz < d; dz++) cells.push({ x: origin.x + dx, z: origin.z + dz });
  }
  return cells;
}

export class Grid {
  readonly size: number;
  /** Cella -> id dell'oggetto che la occupa. */
  private occupancy = new Map<string, number>();
  private items = new Map<number, PlacedItem>();
  private nextId = 1;
  /** Colori di pavimento e pareti: fanno parte dello stato come i mobili. */
  private roomColors: RoomColors = { ...DEFAULT_ROOM_COLORS };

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

  /** Posa un mobile. Restituisce l'oggetto creato, oppure null se non c'è posto. */
  place(spec: NewItem): PlacedItem | null {
    if (!this.canPlace(spec.cells)) return null;
    const item: PlacedItem = {
      ...spec,
      id: this.nextId++,
      origin: { ...spec.origin },
      cells: spec.cells.map((c) => ({ ...c })),
    };
    this.items.set(item.id, item);
    for (const c of item.cells) this.occupancy.set(Grid.key(c), item.id);
    return item;
  }

  /** Toglie un mobile e libera le sue celle. Restituisce quello tolto, se c'era. */
  remove(id: number): PlacedItem | undefined {
    const item = this.items.get(id);
    if (!item) return undefined;
    for (const c of item.cells) this.occupancy.delete(Grid.key(c));
    this.items.delete(id);
    return item;
  }

  /** L'oggetto che occupa una cella, se c'è. */
  itemAt(cell: Cell): PlacedItem | undefined {
    const id = this.occupancy.get(Grid.key(cell));
    return id === undefined ? undefined : this.items.get(id);
  }

  /** Cambia il colore di un mobile posato. Restituisce il mobile aggiornato. */
  recolor(id: number, color: PaletteId): PlacedItem | undefined {
    const item = this.items.get(id);
    if (item) item.color = color;
    return item;
  }

  surfaceColor(surface: Surface): PaletteId {
    return this.roomColors[surface];
  }

  setSurfaceColor(surface: Surface, color: PaletteId): void {
    this.roomColors[surface] = color;
  }

  getItem(id: number): PlacedItem | undefined {
    return this.items.get(id);
  }

  allItems(): PlacedItem[] {
    return [...this.items.values()];
  }

  // ---------- Documento stanza (salvataggio e annulla/ripeti) ----------

  /**
   * Scrive la stanza come documento. I mobili sono in ordine di posizione
   * (non di posa), così la stessa stanza dà sempre lo stesso testo.
   */
  toDoc(): RoomDoc {
    const items = this.allItems()
      .map((it) => ({ catalogId: it.catalogId, x: it.origin.x, z: it.origin.z, rotation: it.rotation, color: it.color }))
      .sort((a, b) => a.z - b.z || a.x - b.x);
    return { version: ROOM_DOC_VERSION, gridSize: this.size, colors: { ...this.roomColors }, items };
  }

  /**
   * Sostituisce tutta la stanza con quella del documento. I mobili che non
   * entrano (fuori dalla stanza o sovrapposti) vengono saltati.
   * Restituisce i mobili posati.
   */
  loadDoc(doc: RoomDoc): PlacedItem[] {
    this.occupancy.clear();
    this.items.clear();
    this.roomColors = { ...doc.colors };
    const placed: PlacedItem[] = [];
    for (const it of doc.items) {
      const entry = findEntry(it.catalogId);
      if (!entry) continue;
      const origin = { x: it.x, z: it.z };
      const { w, d } = footprintSize(entry.width, entry.depth, it.rotation);
      const item = this.place({
        catalogId: it.catalogId,
        origin,
        rotation: it.rotation,
        cells: footprintCells(origin, w, d),
        color: it.color,
      });
      if (item) placed.push(item);
    }
    return placed;
  }
}
