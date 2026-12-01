// I preset: un mobile già configurato, con un nome. La barra del catalogo
// mostra UNA voce per base (`PRESETS`): si parte da lì e si personalizza tutto
// dal pannello. Le combinazioni con un nome proprio (`IDEAS`) restano scritte
// qui per un uso futuro (es. "ispirazioni" o combinazioni pronte), ma oggi
// non compaiono nella barra.
// Per aggiungerne uno basta una riga: base, scelte, stile e due colori.
// Le scelte non scritte prendono il valore di partenza della base.
// Nella barra le voci sono divise in schede (`CATEGORIES`); dentro una scheda
// l'ordine è quello di PRESETS.
import { findBase } from './bases';
import { normalizeSpec } from './spec';
import type { FurnitureSpec } from './types';

export interface Preset {
  id: string;
  name: string;
  spec: FurnitureSpec;
}

type PresetRow = { id: string; name: string } & Omit<FurnitureSpec, 'options'> & { options?: Record<string, string> };

/**
 * Le schede del catalogo, nell'ordine della barra. Ogni base dice in quale
 * scheda sta (`category`); il tasto 1 apre la prima scheda, il 2 la seconda...
 */
export const CATEGORIES = ['Dormire', 'Sedute', 'Tavoli', 'Contenitori', 'Decorazioni', 'Tecnologia', 'Struttura'] as const;

/** Una voce per base: la configurazione di partenza della barra. */
const CATALOG_ROWS: PresetRow[] = [
  // Dormire
  { id: 'letto', name: 'Letto', base: 'letto', style: 'moderno', colors: { fabric: 'cielo', frame: 'nocciola' }, options: { dimensione: 'matrimoniale', testata: 'alta', copriletto: 'piumone', cuscini: 'semplici' } },
  { id: 'comodino', name: 'Comodino', base: 'comodino', style: 'moderno', colors: { fabric: 'crema', frame: 'nocciola' }, options: { frontale: 'due', base: 'gambe', sopra: 'lampada' } },
  // Sedute
  { id: 'divano', name: 'Divano', base: 'divano', style: 'moderno', colors: { fabric: 'rosa', frame: 'nocciola' }, options: { posti: '3', chaise: 'nessuna', braccioli: 'larghi', cuscini: 'due' } },
  { id: 'poltrona', name: 'Poltrona', base: 'poltrona', style: 'moderno', colors: { fabric: 'limone', frame: 'nocciola' }, options: { schienale: 'alto', braccioli: 'larghi', base: 'gambe', cuscino: 'cuscino' } },
  { id: 'sedia', name: 'Sedia', base: 'sedia', style: 'moderno', colors: { fabric: 'menta', frame: 'nocciola' }, options: { schienale: 'listelli', seduta: 'cuscino', braccioli: 'no' } },
  // Tavoli
  { id: 'tavolo', name: 'Tavolo', base: 'tavolo', style: 'moderno', colors: { fabric: 'nocciola', frame: 'nocciola' }, options: { forma: 'quadrato', gambe: 'quattro', piano: 'spesso', centrotavola: 'vaso' } },
  { id: 'scrivania', name: 'Scrivania', base: 'scrivania', style: 'moderno', colors: { fabric: 'sabbia', frame: 'nocciola' }, options: { larghezza: '2', cassettiera: 'destra', gambe: 'quattro', sopra: 'lampada' } },
  // Contenitori
  { id: 'libreria', name: 'Libreria', base: 'libreria', style: 'moderno', colors: { fabric: 'lilla', frame: 'crema' }, options: { larghezza: '2', altezza: 'alta', contenuto: 'libri', ante: 'nessuna' } },
  { id: 'armadio', name: 'Armadio', base: 'armadio', style: 'moderno', colors: { fabric: 'menta', frame: 'crema' }, options: { larghezza: '2', ante: 'battenti', cassetti: 'nessuno', altezza: 'media' } },
  // Decorazioni
  { id: 'pianta', name: 'Pianta', base: 'pianta', style: 'moderno', colors: { fabric: 'salvia', frame: 'pesca' }, options: { tipo: 'foglie', vaso: 'tondo', altezza: 'media' } },
  { id: 'lampada', name: 'Lampada', base: 'lampada', style: 'moderno', colors: { fabric: 'pesca', frame: 'cacao' }, options: { tipo: 'dritta', paralume: 'cono', altezza: 'alta' } },
  { id: 'tappeto', name: 'Tappeto', base: 'tappeto', style: 'moderno', colors: { fabric: 'cielo', frame: 'crema' }, options: { misura: '2x3', forma: 'rettangolare', motivo: 'bordo', frange: 'si' } },
  // Decorazioni a parete (si agganciano ai muri come porte e finestre: vedi walls.ts)
  { id: 'quadro', name: 'Quadro', base: 'quadro', style: 'moderno', colors: { fabric: 'menta', frame: 'nocciola' }, options: { misura: 'verticale', cornice: 'sottile', soggetto: 'paesaggio' } },
  { id: 'specchio', name: 'Specchio', base: 'specchio', style: 'moderno', colors: { fabric: 'cielo', frame: 'limone' }, options: { misura: 'grande', forma: 'arco', cornice: 'sottile' } },
  { id: 'applique', name: 'Applique', base: 'applique', style: 'moderno', colors: { fabric: 'pesca', frame: 'cacao' }, options: { paralume: 'cono', braccio: 'dritto', luci: 'una' } },
  { id: 'orologio', name: 'Orologio', base: 'orologio', style: 'moderno', colors: { fabric: 'crema', frame: 'ardesia' }, options: { forma: 'tondo', segni: 'tacche', misura: 'piccolo', pendolo: 'no' } },
  { id: 'mensola', name: 'Mensola', base: 'mensola', style: 'moderno', colors: { fabric: 'rosa', frame: 'nocciola' }, options: { lunghezza: '2', ripiani: 'uno', sostegni: 'staffe', sopra: 'misto' } },
  // Tecnologia (TV e domotica si agganciano ai muri: vedi walls.ts)
  { id: 'tv', name: 'TV', base: 'tv', style: 'moderno', colors: { fabric: 'cielo', frame: 'ardesia' }, options: { misura: 'media', cornice: 'sottile', schermo: 'paesaggio', sotto: 'niente' } },
  { id: 'mobiletv', name: 'Mobile TV', base: 'mobiletv', style: 'moderno', colors: { fabric: 'salvia', frame: 'nocciola' }, options: { larghezza: '2', frontale: 'ante', base: 'gambe', sopra: 'tv' } },
  { id: 'casse', name: 'Casse', base: 'casse', style: 'moderno', colors: { fabric: 'ardesia', frame: 'nocciola' }, options: { tipo: 'colonna', griglia: 'si', quante: 'una' } },
  { id: 'radio', name: 'Giradischi', base: 'radio', style: 'classico', colors: { fabric: 'pesca', frame: 'nocciola' }, options: { apparecchio: 'giradischi', mobiletto: 'gambe', dischi: 'fila' } },
  { id: 'robot', name: 'Robot', base: 'robot', style: 'moderno', colors: { fabric: 'crema', frame: 'ardesia' }, options: { forma: 'tondo', sopra: 'torretta', basetta: 'si' } },
  { id: 'domotica', name: 'Domotica', base: 'domotica', style: 'moderno', colors: { fabric: 'cielo', frame: 'crema' }, options: { tipo: 'termostato', bordo: 'sottile', luce: 'accesa' } },
  // Struttura (si agganciano alle pareti: vedi walls.ts)
  { id: 'porta', name: 'Porta', base: 'porta', style: 'moderno', colors: { fabric: 'crema', frame: 'nocciola' }, options: { larghezza: '1', anta: 'pannelli', maniglia: 'leva', apertura: 'chiusa' } },
  { id: 'finestra', name: 'Finestra', base: 'finestra', style: 'moderno', colors: { fabric: 'pesca', frame: 'crema' }, options: { larghezza: '2', ante: 'due', davanzale: 'si', tende: 'laterali' } },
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

/** La voce del catalogo di una base (serve a "Come da catalogo" nel pannello). */
export function presetForBase(base: string): Preset | undefined {
  return PRESETS.find((p) => p.spec.base === base);
}

/** Le schede del catalogo con le loro voci, nell'ordine della barra. */
export const CATALOG_TABS: readonly { name: string; presets: readonly Preset[] }[] = CATEGORIES.map((name) => ({
  name,
  presets: PRESETS.filter((p) => findBase(p.spec.base)?.category === name),
}));

// Ogni voce deve stare in una scheda: se una base ha una categoria sconosciuta, meglio accorgersene subito.
for (const p of PRESETS) {
  if (!CATALOG_TABS.some((t) => t.presets.includes(p))) throw new Error(`Preset "${p.id}": categoria sconosciuta`);
}
