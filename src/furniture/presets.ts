// I preset: un mobile già configurato, con un nome. La barra del catalogo
// mostra UNA voce per base (`PRESETS`): si parte da lì e si personalizza tutto
// dal pannello. Le combinazioni con un nome proprio (`IDEAS`) restano scritte
// qui per un uso futuro (es. "ispirazioni" o combinazioni pronte), ma oggi
// non compaiono nella barra.
// Per aggiungerne uno basta una riga: base, scelte, stile e due colori.
// Le scelte non scritte prendono il valore di partenza della base.
// L'ordine di PRESETS è quello della barra: tenere vicine le basi della stessa categoria.
import { findBase } from './bases';
import { normalizeSpec } from './spec';
import type { FurnitureSpec } from './types';

export interface Preset {
  id: string;
  name: string;
  spec: FurnitureSpec;
}

type PresetRow = { id: string; name: string } & Omit<FurnitureSpec, 'options'> & { options?: Record<string, string> };

/** Una voce per base: la configurazione di partenza della barra. */
const CATALOG_ROWS: PresetRow[] = [
  { id: 'letto', name: 'Letto', base: 'letto', style: 'moderno', colors: { fabric: 'cielo', frame: 'nocciola' }, options: { dimensione: 'matrimoniale', testata: 'alta', copriletto: 'piumone', cuscini: 'semplici' } },
  { id: 'divano', name: 'Divano', base: 'divano', style: 'moderno', colors: { fabric: 'rosa', frame: 'nocciola' }, options: { posti: '3', chaise: 'nessuna', braccioli: 'larghi', cuscini: 'due' } },
  { id: 'tavolo', name: 'Tavolo', base: 'tavolo', style: 'moderno', colors: { fabric: 'nocciola', frame: 'nocciola' } },
  { id: 'sedia', name: 'Sedia', base: 'sedia', style: 'moderno', colors: { fabric: 'menta', frame: 'nocciola' } },
  { id: 'libreria', name: 'Libreria', base: 'libreria', style: 'moderno', colors: { fabric: 'lilla', frame: 'nocciola' } },
  { id: 'pianta', name: 'Pianta', base: 'pianta', style: 'moderno', colors: { fabric: 'salvia', frame: 'nocciola' } },
];

/** Combinazioni con un nome proprio: per ora non sono nella barra (uso futuro). */
const IDEA_ROWS: PresetRow[] = [
  { id: 'letto-brezza', name: 'Letto Brezza', base: 'letto', style: 'moderno', colors: { fabric: 'cielo', frame: 'sabbia' }, options: { dimensione: 'piazzaemezza', testata: 'bassa', copriletto: 'trapunta' } },
  { id: 'letto-vienna', name: 'Letto Vienna', base: 'letto', style: 'classico', colors: { fabric: 'rosa', frame: 'cacao' }, options: { dimensione: 'matrimoniale', testata: 'alta', cuscini: 'decorativi' } },
  { id: 'divano-oslo', name: 'Divano Oslo', base: 'divano', style: 'moderno', colors: { fabric: 'ardesia', frame: 'nocciola' }, options: { posti: '3', chaise: 'destra', braccioli: 'sottili' } },
  { id: 'divano-firenze', name: 'Divano Firenze', base: 'divano', style: 'classico', colors: { fabric: 'salvia', frame: 'cacao' }, options: { posti: '2', braccioli: 'larghi', cuscini: 'due' } },
];

function toPreset({ id, name, ...spec }: PresetRow): Preset {
  const full = normalizeSpec({ ...spec, options: spec.options ?? {} });
  if (!full) throw new Error(`Preset "${id}": base sconosciuta`);
  return { id, name, spec: full };
}

/** La barra del catalogo: una voce per base. */
export const PRESETS: readonly Preset[] = CATALOG_ROWS.map(toPreset);

/** Le combinazioni con nome, pronte per un uso futuro. */
export const IDEAS: readonly Preset[] = IDEA_ROWS.map(toPreset);

export function findPreset(id: string): Preset | undefined {
  return PRESETS.find((p) => p.id === id);
}

/** Etichetta del catalogo di un preset (la categoria della sua base). */
export function presetCategory(preset: Preset): string {
  return findBase(preset.spec.base)?.category ?? '';
}
