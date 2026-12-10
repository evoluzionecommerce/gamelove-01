// Lo stato della griglia: quali celle sono occupate e da cosa.
// Qui ci sono SOLO dati, niente disegno: la grafica legge questo stato
// ma non lo decide.
import { DEFAULT_ROOM_COLORS, roomD, roomW, setRoomCells } from './constants';
import type { PaletteId } from './palette';
import { ROOM_DOC_VERSION, type RoomDoc } from './roomDoc';
import { cellFootprint, cloneSpec, normalizeSpec, rotateFootprint } from './furniture/spec';
import type { FurnitureSpec } from './furniture/types';
import { isWallCellInside, wallCells, wallSideOf, type WallBand, type WallSide } from './walls';
import { findBase } from './furniture/bases';
import { layerCells, type Layer } from './layers';

export interface Cell {
  x: number;
  z: number;
  /**
   * Solo per porte e finestre: questa non è una cella del pavimento ma il
   * pezzo di muro dietro la cella (x, z), sulla parete indicata (vedi walls.ts).
   */
  wall?: WallSide;
  /** Per le celle di muro: la fascia di altezza (bassa, media, alta; vedi walls.ts). */
  band?: WallBand;
  /**
   * Solo per i mobili di uno strato a parte (il tappeto): la cella è dello
   * strato indicato e non si scontra con i mobili normali (vedi layers.ts).
   */
  layer?: Layer;
}

/**
 * Rotazione in ottavi di giro (scatti di 45°): 0 = come da catalogo, 1 = 45°,
 * 2 = 90°, ... 7 = 315°. I valori dispari sono i mobili in diagonale: la loro
 * impronta sulla griglia da 10 cm è "a scaletta" (vedi `rotateFootprint`).
 */
export type Rotation = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

export function isRotation(value: unknown): value is Rotation {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < 8;
}

/** L'angolo del modello 3D per una rotazione (gira nello stesso verso dell'impronta). */
export function rotationAngle(rotation: Rotation): number {
  return (-Math.PI / 4) * rotation;
}

/** Il pulsante Ruota: 45° in più. */
export function nextRotation(rotation: Rotation): Rotation {
  return ((rotation + 1) % 8) as Rotation;
}

/** Un mobile posato nella stanza. */
export interface PlacedItem {
  id: number;
  /** Com'è fatto: base, scelte, stile e i due colori (vedi furniture/types.ts). */
  spec: FurnitureSpec;
  /** Cella in alto a sinistra del rettangolo che contiene l'impronta. */
  origin: Cell;
  rotation: Rotation;
  /** Tutte le celle che occupa (anche a L: non per forza un rettangolo). */
  cells: Cell[];
}

/**
 * Le superfici della stanza che si possono colorare: il pavimento e i quattro
 * muri (con i nomi della vista di partenza, vedi `WallSide` in walls.ts).
 */
export type Surface = 'floor' | 'wallLeft' | 'wallRight' | 'wallFrontLeft' | 'wallFrontRight';
export const SURFACES: readonly Surface[] = ['floor', 'wallLeft', 'wallRight', 'wallFrontLeft', 'wallFrontRight'];

/** Colore di pavimento e pareti (nomi della tavolozza). */
export type RoomColors = Record<Surface, PaletteId>;

export type NewItem = Omit<PlacedItem, 'id'>;

/**
 * Dove sta un mobile ruotato: misura del rettangolo che lo contiene (w x d)
 * e celle occupate, già spostate a partire da `origin`. Gli elementi a
 * parete occupano celle di muro (e la porta anche il pavimento davanti): vedi
 * walls.ts. Il tappeto occupa celle del suo strato: vedi layers.ts.
 */
export function placedFootprint(spec: FurnitureSpec, rotation: Rotation, origin: Cell): { w: number; d: number; cells: Cell[] } {
  const fp = rotateFootprint(cellFootprint(spec), rotation);
  const cells = fp.cells.map((c) => ({ x: origin.x + c.x, z: origin.z + c.z }));
  return {
    w: fp.width,
    d: fp.depth,
    cells: findBase(spec.base)?.wall ? wallCells(spec, rotation, cells) : layerCells(spec, cells),
  };
}

export class Grid {
  /** Cella -> id dell'oggetto che la occupa. */
  private occupancy = new Map<string, number>();
  private items = new Map<number, PlacedItem>();
  private nextId = 1;
  /** Colori di pavimento e pareti: fanno parte dello stato come i mobili. */
  private roomColors: RoomColors = { ...DEFAULT_ROOM_COLORS };
  /** Il Deposito: mobili riposti, il più recente per primo (solo le scelte, niente posizione). */
  private stored: FurnitureSpec[] = [];

  private static key(cell: Cell): string {
    const at = `${cell.x},${cell.z}`;
    if (cell.wall) return `${cell.wall}:${cell.band ?? ''}:${at}`;
    return cell.layer ? `${cell.layer}:${at}` : at;
  }

  /** Vero se la cella esiste: nel pavimento, oppure (per le celle di muro) lungo la sua parete. */
  isInside(cell: Cell): boolean {
    if (cell.wall) return isWallCellInside(cell);
    return cell.x >= 0 && cell.z >= 0 && cell.x < roomW() && cell.z < roomD();
  }

  isFree(cell: Cell): boolean {
    return this.isInside(cell) && !this.occupancy.has(Grid.key(cell));
  }

  /** Vero se tutte le celle indicate sono dentro la stanza e libere. */
  canPlace(cells: Cell[]): boolean {
    return cells.length > 0 && cells.every((c) => this.isFree(c));
  }

  /** Come canPlace, ma le celle del mobile `id` contano come libere (serve per ruotarlo o modificarlo dov'è). */
  canPlaceIgnoring(cells: Cell[], id: number): boolean {
    return (
      cells.length > 0 &&
      cells.every((c) => this.isInside(c) && (this.occupancy.get(Grid.key(c)) ?? id) === id)
    );
  }

  /** Posa un mobile. Restituisce l'oggetto creato, oppure null se non c'è posto. */
  place(spec: NewItem): PlacedItem | null {
    if (!this.canPlace(spec.cells)) return null;
    const item: PlacedItem = {
      ...spec,
      id: this.nextId++,
      spec: cloneSpec(spec.spec),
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

  /**
   * Cambia com'è fatto un mobile posato (colori, opzioni, stile), solo se la
   * nuova impronta ci sta ancora. Restituisce il mobile aggiornato, oppure
   * undefined se non esiste o se non c'è posto.
   */
  updateSpec(id: number, spec: FurnitureSpec): PlacedItem | undefined {
    const item = this.items.get(id);
    if (!item) return undefined;
    const { cells } = placedFootprint(spec, item.rotation, item.origin);
    for (const c of item.cells) this.occupancy.delete(Grid.key(c));
    if (!this.canPlace(cells)) {
      for (const c of item.cells) this.occupancy.set(Grid.key(c), id);
      return undefined;
    }
    item.spec = cloneSpec(spec);
    item.cells = cells;
    for (const c of cells) this.occupancy.set(Grid.key(c), id);
    return item;
  }

  /**
   * Sposta e/o ruota un mobile posato senza toglierlo (es. ruotarlo sul posto),
   * solo se nella nuova posizione c'è spazio. Restituisce il mobile aggiornato.
   */
  moveItem(id: number, origin: Cell, rotation: Rotation): PlacedItem | undefined {
    const item = this.items.get(id);
    if (!item) return undefined;
    const { cells } = placedFootprint(item.spec, rotation, origin);
    if (!this.canPlaceIgnoring(cells, id)) return undefined;
    for (const c of item.cells) this.occupancy.delete(Grid.key(c));
    item.origin = { ...origin };
    item.rotation = rotation;
    item.cells = cells;
    for (const c of cells) this.occupancy.set(Grid.key(c), id);
    return item;
  }

  // ---------- Deposito ----------

  /** Mette un mobile nel Deposito (in cima alla lista). */
  store(spec: FurnitureSpec): void {
    this.stored.unshift(cloneSpec(spec));
  }

  /** Toglie dal Deposito il mobile in posizione `index` e lo restituisce. */
  takeStored(index: number): FurnitureSpec | undefined {
    const [spec] = this.stored.splice(index, 1);
    return spec;
  }

  storedItems(): FurnitureSpec[] {
    return this.stored.map(cloneSpec);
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
      .map((it) => ({ ...cloneSpec(it.spec), x: it.origin.x, z: it.origin.z, rotation: it.rotation }))
      .sort((a, b) => a.z - b.z || a.x - b.x);
    return { version: ROOM_DOC_VERSION, width: roomW(), depth: roomD(), colors: { ...this.roomColors }, items, storage: this.storedItems() };
  }

  /**
   * Sostituisce tutta la stanza con quella del documento (anche le misure
   * della stanza). I mobili che non entrano (fuori dalla stanza o
   * sovrapposti) vengono saltati. Restituisce i mobili posati.
   */
  loadDoc(doc: RoomDoc): PlacedItem[] {
    setRoomCells(doc.width, doc.depth);
    this.occupancy.clear();
    this.items.clear();
    this.roomColors = { ...doc.colors };
    this.stored = [];
    for (const raw of doc.storage ?? []) {
      const spec = normalizeSpec(raw);
      if (spec) this.stored.push(spec);
    }
    const placed: PlacedItem[] = [];
    for (const it of doc.items) {
      const spec = normalizeSpec(it);
      if (!spec) continue;
      const origin = { x: it.x, z: it.z };
      const item = this.place({
        spec,
        origin,
        rotation: it.rotation,
        cells: placedFootprint(spec, it.rotation, origin).cells,
      });
      if (item) placed.push(item);
    }
    return placed;
  }
}

/**
 * La stessa stanza con altre misure (in celle): `doc` è la stanza com'era
 * prima di cominciare a cambiare misura, così tornando indietro coi pulsanti
 * i mobili ritornano dov'erano.
 * - Si allungano o accorciano i lati davanti (la cella 0, 0 resta nell'angolo
 *   tra i due muri in fondo della vista di partenza): porte, finestre e cose
 *   appese ai muri davanti seguono il loro muro.
 * - Un mobile che non entra più viene spinto dentro quanto basta (una cosa
 *   appesa scorre lungo il suo muro); se anche così non c'è posto, va nel
 *   Deposito (`stored` dice quanti).
 * Le misure della stanza restano quelle di adesso: quelle nuove arrivano
 * caricando il documento (`loadDoc`).
 */
export function resizeDoc(doc: RoomDoc, width: number, depth: number): { doc: RoomDoc; stored: number } {
  const dw = width - doc.width;
  const dd = depth - doc.depth;
  const before = { w: roomW(), d: roomD() };
  // Per provare i posti servono le misure nuove (senza ridisegnare niente).
  setRoomCells(width, depth, false);
  const test = new Grid();
  const items: RoomDoc['items'] = [];
  const stored: FurnitureSpec[] = [];
  // Prima le cose a parete (hanno un posto solo lungo il loro muro), poi i mobili più grandi.
  const order = [...doc.items].sort((a, b) => {
    const wa = findBase(a.base)?.wall ? 1 : 0;
    const wb = findBase(b.base)?.wall ? 1 : 0;
    if (wa !== wb) return wb - wa;
    const fa = cellFootprint(a);
    const fb = cellFootprint(b);
    return fb.width * fb.depth - fa.width * fa.depth;
  });
  for (const it of order) {
    const spec = normalizeSpec(it);
    if (!spec) continue;
    const side = findBase(spec.base)?.wall ? wallSideOf(it.rotation) : null;
    const origin = { x: it.x, z: it.z };
    // Le cose appese ai muri davanti seguono il loro muro.
    if (side === 'frontLeft') origin.z += dd;
    if (side === 'frontRight') origin.x += dw;
    const tryAt = (o: Cell) => test.place({ spec, origin: o, rotation: it.rotation, cells: placedFootprint(spec, it.rotation, o).cells });
    let placed = tryAt(origin);
    if (!placed) {
      // Spinto dentro quanto basta.
      const { w, d } = placedFootprint(spec, it.rotation, origin);
      const inside = {
        x: Math.min(Math.max(origin.x, 0), Math.max(width - w, 0)),
        z: Math.min(Math.max(origin.z, 0), Math.max(depth - d, 0)),
      };
      if (inside.x !== origin.x || inside.z !== origin.z) placed = tryAt(inside);
    }
    if (placed) items.push({ ...cloneSpec(spec), x: placed.origin.x, z: placed.origin.z, rotation: placed.rotation });
    else stored.push(spec);
  }
  items.sort((a, b) => a.z - b.z || a.x - b.x);
  const size = { width: roomW(), depth: roomD() };
  setRoomCells(before.w, before.d, false);
  return {
    doc: { ...doc, ...size, items, storage: [...stored, ...doc.storage.map(cloneSpec)] },
    stored: stored.length,
  };
}
