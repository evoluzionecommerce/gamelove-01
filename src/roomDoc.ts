// Il "documento stanza": tutta la stanza scritta come semplice testo (JSON).
// È quello che si salva nel browser e quello che l'annulla/ripeti si ricorda.
// Contiene SOLO ciò che serve a ricostruire la stanza: i mobili (com'è fatto
// ciascuno, posizione e rotazione), i colori di pavimento e pareti e la misura
// della griglia. Niente geometria, niente stato "di passaggio" (es. il mobile in mano).
import { DEFAULT_ROOM_COLORS, GRID_SIZE } from './constants';
import type { RoomColors, Rotation, Surface } from './grid';
import { isPaletteId, type PaletteId } from './palette';
import { normalizeSpec } from './furniture/spec';
import type { FurnitureSpec } from './furniture/types';

/**
 * Versione del formato. Se un giorno cambiamo la forma del documento, si alza
 * questo numero e in `parseRoomDoc` si aggiunge la conversione dalla versione
 * vecchia: così le stanze già salvate non si perdono.
 * - Versione 1 (Fasi 4-5): ogni mobile = { catalogId, x, z, rotation, color }.
 * - Versione 2 (Fase 5b): ogni mobile = le sue scelte { base, options, style,
 *   colors: { fabric, frame } } più x, z, rotation.
 */
export const ROOM_DOC_VERSION = 2;

/** Un mobile nel documento: com'è fatto, più dove sta. */
export interface RoomDocItem extends FurnitureSpec {
  /** Cella in alto a sinistra del rettangolo che contiene l'impronta. */
  x: number;
  z: number;
  rotation: Rotation;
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
 * Come erano fatti i mobili della versione 1: il vecchio catalogo aveva un
 * mobile fisso per ogni id, che ora corrisponde a una base con queste scelte
 * (le più vicine all'aspetto di prima). Il vecchio colore diventa il "tessuto".
 */
const V1_ITEMS: Record<string, Omit<FurnitureSpec, 'colors'>> = {
  letto: { base: 'letto', style: 'classico', options: { dimensione: 'matrimoniale', testata: 'alta', copriletto: 'piumone', cuscini: 'semplici' } },
  divano: { base: 'divano', style: 'moderno', options: { posti: '3', chaise: 'nessuna', braccioli: 'larghi', cuscini: 'due' } },
  tavolo: { base: 'tavolo', style: 'moderno', options: {} },
  sedia: { base: 'sedia', style: 'moderno', options: {} },
  pianta: { base: 'pianta', style: 'moderno', options: {} },
  libreria: { base: 'libreria', style: 'moderno', options: {} },
};

/** Converte un mobile della versione 1 nelle scelte della versione 2. */
function specFromV1(raw: Record<string, unknown>): FurnitureSpec | null {
  const { catalogId, color } = raw;
  if (typeof catalogId !== 'string' || typeof color !== 'string' || !isPaletteId(color)) return null;
  const old = V1_ITEMS[catalogId];
  if (!old) return null;
  return { ...old, options: { ...old.options }, colors: { fabric: color, frame: 'nocciola' } };
}

/** Legge le scelte di un mobile della versione 2 (i dettagli li controlla normalizeSpec). */
function specFromV2(raw: Record<string, unknown>): FurnitureSpec | null {
  const { base, options, style, colors } = raw;
  if (typeof base !== 'string' || !isObject(colors)) return null;
  const opts: Record<string, string> = {};
  if (isObject(options)) {
    for (const [k, v] of Object.entries(options)) if (typeof v === 'string') opts[k] = v;
  }
  return {
    base,
    options: opts,
    style: style as FurnitureSpec['style'],
    colors: { fabric: colors.fabric as PaletteId, frame: colors.frame as PaletteId },
  };
}

/**
 * Controlla un documento arrivato "da fuori" (dal salvataggio del browser):
 * se è rovinato o di una versione sconosciuta restituisce null. Un documento
 * della versione 1 viene convertito. I singoli mobili o colori non validi
 * vengono scartati senza buttare via tutta la stanza.
 */
export function parseRoomDoc(data: unknown): RoomDoc | null {
  if (!isObject(data)) return null;
  if (data.version !== 1 && data.version !== ROOM_DOC_VERSION) return null;
  const readSpec = data.version === 1 ? specFromV1 : specFromV2;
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
      const { x, z, rotation } = raw;
      if (!isWholeNumber(x) || !isWholeNumber(z)) continue;
      if (rotation !== 0 && rotation !== 1 && rotation !== 2 && rotation !== 3) continue;
      const read = readSpec(raw);
      const spec = read && normalizeSpec(read);
      if (!spec) continue;
      items.push({ ...spec, x, z, rotation });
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
