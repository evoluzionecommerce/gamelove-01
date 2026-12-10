// Il "documento stanza": tutta la stanza scritta come semplice testo (JSON).
// È quello che si salva nel browser e quello che l'annulla/ripeti si ricorda.
// Contiene SOLO ciò che serve a ricostruire la stanza: i mobili (com'è fatto
// ciascuno, posizione e rotazione), i colori di pavimento e pareti e la misura
// della griglia. Niente geometria, niente stato "di passaggio" (es. il mobile in mano).
import { DEFAULT_ROOM_COLORS, GRID_SIZE, SUB } from './constants';
import { isRotation, type RoomColors, type Rotation, type Surface } from './grid';
import { toPaletteId, type PaletteId } from './palette';
import { normalizeSpec } from './furniture/spec';
import type { FurnitureSpec } from './furniture/types';

/**
 * Versione del formato. Se un giorno cambiamo la forma del documento, si alza
 * questo numero e in `parseRoomDoc` si aggiunge la conversione dalla versione
 * vecchia: così le stanze già salvate non si perdono.
 * - Versione 1 (Fasi 4-5): ogni mobile = { catalogId, x, z, rotation, color }.
 * - Versione 2 (Fase 5b): ogni mobile = le sue scelte { base, options, style,
 *   colors: { fabric, frame } } più x, z, rotation.
 * - Versione 3 (Fase 5c): stessa forma della 2, ma tavolo, sedia, libreria e
 *   pianta sono diventati basi complete (con opzioni e due colori veri).
 *   Le stanze vecchie si convertono con `upgradeSimpleBase`.
 * - Versione 4 (Fase 5d): in più il Deposito (`storage`), i mobili riposti
 *   con tutte le loro scelte. Le stanze delle versioni 1-3 partono con il
 *   Deposito vuoto.
 * - Versione 5 (Fase 5o): la griglia è fine, una cella = 10 cm (un modulo da
 *   80 cm = 8 celle: vedi constants.ts). Stessa forma della 4, ma x, z e
 *   `gridSize` sono in celle da 10 cm. Le stanze delle versioni 1-4 si
 *   convertono moltiplicando la posizione per 8 (ogni mobile resta dov'era).
 * - Versione 6 (rotazione a 45°): `rotation` è in ottavi di giro (0-7) invece
 *   che in quarti (0-3). Le stanze di prima si convertono raddoppiandola.
 *   Con i quattro muri (stessa versione) `colors` ha in più `wallFrontLeft` e
 *   `wallFrontRight`: le stanze che non li hanno prendono i colori di partenza;
 *   le cose a parete possono avere anche le rotazioni 2 e 4 (muri davanti).
 */
export const ROOM_DOC_VERSION = 6;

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
  /** Il Deposito: i mobili riposti (il più recente per primo), solo le loro scelte. */
  storage: FurnitureSpec[];
}

/** Una stanza vuota con i colori di partenza. */
export function emptyRoomDoc(): RoomDoc {
  return { version: ROOM_DOC_VERSION, gridSize: GRID_SIZE, colors: { ...DEFAULT_ROOM_COLORS }, items: [], storage: [] };
}

/** Vero se la stanza è vuota e con i colori di partenza (non c'è niente da perdere). */
export function isPristine(doc: RoomDoc): boolean {
  const d = DEFAULT_ROOM_COLORS;
  return (
    doc.items.length === 0 &&
    doc.storage.length === 0 &&
    (Object.keys(d) as Surface[]).every((s) => doc.colors[s] === d[s])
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

/**
 * Fino alla versione 2 tavolo, sedia, libreria e pianta erano basi "semplici":
 * nessuna opzione e un solo colore (il "tessuto"; la struttura restava
 * nocciola senza usarla). Queste sono le scelte che li fanno sembrare come
 * prima, e il colore della struttura che corrisponde al loro vecchio aspetto
 * ("fabric" = lo stesso colore del tessuto, perché la libreria era tutta di
 * un colore).
 */
const SIMPLE_BASES_V2: Record<string, { options: Record<string, string>; frame: PaletteId | 'fabric' }> = {
  tavolo: { options: { forma: 'quadrato', gambe: 'quattro', piano: 'spesso', centrotavola: 'vaso' }, frame: 'arancione~1' },
  sedia: { options: { schienale: 'listelli', seduta: 'cuscino', braccioli: 'no' }, frame: 'arancione~1' },
  libreria: { options: { larghezza: '2', altezza: 'alta', contenuto: 'libri', ante: 'nessuna' }, frame: 'fabric' },
  pianta: { options: { tipo: 'foglie', vaso: 'tondo', altezza: 'media' }, frame: 'arancione~1' },
};

/** Porta un mobile delle versioni 1-2 alle basi della versione 3 (gli altri restano com'erano). */
function upgradeSimpleBase(spec: FurnitureSpec): FurnitureSpec {
  const old = SIMPLE_BASES_V2[spec.base];
  if (!old) return spec;
  const frame = old.frame === 'fabric' ? spec.colors.fabric : old.frame;
  return { ...spec, style: 'moderno', options: { ...old.options }, colors: { fabric: spec.colors.fabric, frame } };
}

/** Converte un mobile della versione 1 nelle scelte della versione 2. */
function specFromV1(raw: Record<string, unknown>): FurnitureSpec | null {
  const { catalogId, color } = raw;
  const fabric = typeof color === 'string' ? toPaletteId(color) : null;
  if (typeof catalogId !== 'string' || !fabric) return null;
  const old = V1_ITEMS[catalogId];
  if (!old) return null;
  return { ...old, options: { ...old.options }, colors: { fabric, frame: 'arancione~1' } };
}

/** Legge le scelte di un mobile delle versioni 2-4 (i dettagli li controlla normalizeSpec). */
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
 * se è rovinato o di una versione sconosciuta restituisce null. I documenti
 * delle versioni 1-3 vengono convertiti. I singoli mobili o colori non validi
 * vengono scartati senza buttare via tutta la stanza.
 */
export function parseRoomDoc(data: unknown): RoomDoc | null {
  if (!isObject(data)) return null;
  const version = data.version;
  if (version !== 1 && version !== 2 && version !== 3 && version !== 4 && version !== 5 && version !== ROOM_DOC_VERSION) return null;
  const readSpec = version === 1 ? specFromV1 : specFromV2;
  const upgrade = version >= 3 ? (spec: FurnitureSpec) => spec : upgradeSimpleBase;
  // Prima della versione 5 la posizione era in moduli da 80 cm: ora in celle da 10 cm.
  const scale = version >= 5 ? 1 : SUB;
  // Prima della versione 6 la rotazione era in quarti di giro: ora in ottavi.
  const turn = version >= 6 ? 1 : 2;
  const gridSize = isWholeNumber(data.gridSize) && data.gridSize > 0 ? data.gridSize * scale : GRID_SIZE;

  const colors: RoomColors = { ...DEFAULT_ROOM_COLORS };
  if (isObject(data.colors)) {
    for (const surface of Object.keys(colors) as Surface[]) {
      const c = data.colors[surface];
      // Anche i nomi della tavolozza di prima (es. "salvia"): diventano il colore nuovo più vicino.
      const id = typeof c === 'string' ? toPaletteId(c) : null;
      if (id) colors[surface] = id;
    }
  }

  const items: RoomDocItem[] = [];
  if (Array.isArray(data.items)) {
    for (const raw of data.items) {
      if (!isObject(raw)) continue;
      const { x, z, rotation } = raw;
      if (!isWholeNumber(x) || !isWholeNumber(z)) continue;
      const r = typeof rotation === 'number' ? rotation * turn : NaN;
      if (!isRotation(r)) continue;
      const read = readSpec(raw);
      const spec = read && normalizeSpec(upgrade(read));
      if (!spec) continue;
      items.push({ ...spec, x: x * scale, z: z * scale, rotation: r });
    }
  }

  // Il Deposito esiste dalla versione 4: prima si parte vuoti.
  const storage: FurnitureSpec[] = [];
  if (version >= 4 && Array.isArray(data.storage)) {
    for (const raw of data.storage) {
      if (!isObject(raw)) continue;
      const read = specFromV2(raw);
      const spec = read && normalizeSpec(read);
      if (spec) storage.push(spec);
    }
  }

  return { version: ROOM_DOC_VERSION, gridSize, colors, items, storage };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isWholeNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value);
}
