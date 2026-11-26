// Il "documento stanza": tutta la stanza scritta come semplice testo (JSON).
// È quello che si salva nel browser e quello che l'annulla/ripeti si ricorda.
// Contiene SOLO ciò che serve a ricostruire la stanza: i mobili (tipo,
// posizione, rotazione, colore), i colori di pavimento e pareti e la misura
// della griglia. Niente Three.js, niente stato "di passaggio" (es. il mobile in mano).
import { findEntry } from './catalog';
import { DEFAULT_ROOM_COLORS, GRID_SIZE } from './constants';
import type { RoomColors, Rotation, Surface } from './grid';
import { isPaletteId, type PaletteId } from './palette';

/**
 * Versione del formato. Se un giorno cambiamo la forma del documento, si alza
 * questo numero e in `parseRoomDoc` si aggiunge la conversione dalla versione
 * vecchia: così le stanze già salvate non si perdono.
 */
export const ROOM_DOC_VERSION = 1;

export interface RoomDocItem {
  /** Quale mobile del catalogo (es. "letto"). */
  catalogId: string;
  /** Cella in alto a sinistra dell'impronta. */
  x: number;
  z: number;
  rotation: Rotation;
  color: PaletteId;
}

export interface RoomDoc {
  version: typeof ROOM_DOC_VERSION;
  gridSize: number;
  colors: RoomColors;
  items: RoomDocItem[];
}

/** Una stanza vuota con i colori di partenza. */
export function emptyRoomDoc(): RoomDoc {
  return { version: ROOM_DOC_VERSION, gridSize: GRID_SIZE, colors: { ...DEFAULT_ROOM_COLORS }, items: [] };
}

/** Vero se la stanza è vuota e con i colori di partenza (non c'è niente da perdere). */
export function isPristine(doc: RoomDoc): boolean {
  const d = DEFAULT_ROOM_COLORS;
  return (
    doc.items.length === 0 &&
    doc.colors.floor === d.floor &&
    doc.colors.wallLeft === d.wallLeft &&
    doc.colors.wallRight === d.wallRight
  );
}

/**
 * Controlla un documento arrivato "da fuori" (dal salvataggio del browser):
 * se è rovinato o di una versione sconosciuta restituisce null. I singoli
 * mobili o colori non validi vengono scartati senza buttare via tutta la stanza.
 */
export function parseRoomDoc(data: unknown): RoomDoc | null {
  if (!isObject(data)) return null;
  if (data.version !== ROOM_DOC_VERSION) return null; // qui, in futuro, le conversioni
  const gridSize = isWholeNumber(data.gridSize) && data.gridSize > 0 ? data.gridSize : GRID_SIZE;

  const colors: RoomColors = { ...DEFAULT_ROOM_COLORS };
  if (isObject(data.colors)) {
    for (const surface of Object.keys(colors) as Surface[]) {
      const c = data.colors[surface];
      if (typeof c === 'string' && isPaletteId(c)) colors[surface] = c;
    }
  }

  const items: RoomDocItem[] = [];
  if (Array.isArray(data.items)) {
    for (const raw of data.items) {
      if (!isObject(raw)) continue;
      const { catalogId, x, z, rotation, color } = raw;
      if (typeof catalogId !== 'string' || !findEntry(catalogId)) continue;
      if (!isWholeNumber(x) || !isWholeNumber(z)) continue;
      if (rotation !== 0 && rotation !== 1 && rotation !== 2 && rotation !== 3) continue;
      if (typeof color !== 'string' || !isPaletteId(color)) continue;
      items.push({ catalogId, x, z, rotation, color });
    }
  }

  return { version: ROOM_DOC_VERSION, gridSize, colors, items };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isWholeNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value);
}
