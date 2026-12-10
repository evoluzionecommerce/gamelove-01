// I preset: un mobile già configurato, con un nome. La barra del catalogo
// mostra UNA voce per base (`PRESETS`): si parte da lì e si personalizza tutto
// dal pannello. Le combinazioni con un nome proprio (`IDEAS`) restano scritte
// qui per un uso futuro (es. "ispirazioni" o combinazioni pronte), ma oggi
// non compaiono nella barra.
// Per aggiungerne uno basta una riga: base, scelte, stile e due colori.
// Le scelte non scritte prendono il valore di partenza della base.
// Come le voci sono divise nella barra (stanze e gruppi) lo dice catalog.ts.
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
  // Dormire
  { id: 'letto', name: 'Letto', base: 'letto', style: 'moderno', colors: { fabric: 'blu~1', frame: 'arancione~1' }, options: { dimensione: 'matrimoniale', testata: 'alta', copriletto: 'piumone', cuscini: 'semplici' } },
  { id: 'comodino', name: 'Comodino', base: 'comodino', style: 'moderno', colors: { fabric: 'neutro~0', frame: 'arancione~1' }, options: { frontale: 'due', base: 'gambe', sopra: 'lampada' } },
  // Sedute
  { id: 'divano', name: 'Divano', base: 'divano', style: 'moderno', colors: { fabric: 'rosso~1', frame: 'arancione~1' }, options: { posti: '3', chaise: 'nessuna', braccioli: 'larghi', cuscini: 'due' } },
  { id: 'poltrona', name: 'Poltrona', base: 'poltrona', style: 'moderno', colors: { fabric: 'giallo~1', frame: 'arancione~1' }, options: { schienale: 'alto', braccioli: 'larghi', base: 'gambe', cuscino: 'cuscino' } },
  { id: 'sedia', name: 'Sedia', base: 'sedia', style: 'moderno', colors: { fabric: 'verde~1', frame: 'arancione~1' }, options: { schienale: 'listelli', seduta: 'cuscino', braccioli: 'no' } },
  // Tavoli
  { id: 'tavolo', name: 'Tavolo', base: 'tavolo', style: 'moderno', colors: { fabric: 'arancione~1', frame: 'arancione~1' }, options: { forma: 'quadrato', gambe: 'quattro', piano: 'spesso', centrotavola: 'vaso' } },
  { id: 'scrivania', name: 'Scrivania', base: 'scrivania', style: 'moderno', colors: { fabric: 'arancione~0', frame: 'arancione~1' }, options: { larghezza: '2', cassettiera: 'destra', gambe: 'quattro', sopra: 'lampada' } },
  // Contenitori
  { id: 'libreria', name: 'Libreria', base: 'libreria', style: 'moderno', colors: { fabric: 'viola~1', frame: 'neutro~0' }, options: { larghezza: '2', altezza: 'alta', contenuto: 'libri', ante: 'nessuna' } },
  { id: 'armadio', name: 'Armadio', base: 'armadio', style: 'moderno', colors: { fabric: 'verde~1', frame: 'neutro~0' }, options: { larghezza: '2', ante: 'battenti', cassetti: 'nessuno', altezza: 'media' } },
  // Decorazioni
  { id: 'pianta', name: 'Pianta', base: 'pianta', style: 'moderno', colors: { fabric: 'verde~2', frame: 'arancione~1' }, options: { tipo: 'foglie', vaso: 'tondo', altezza: 'media' } },
  { id: 'lampada', name: 'Lampada', base: 'lampada', style: 'moderno', colors: { fabric: 'arancione~1', frame: 'neutro~4' }, options: { tipo: 'dritta', paralume: 'cono', altezza: 'alta' } },
  { id: 'tappeto', name: 'Tappeto', base: 'tappeto', style: 'moderno', colors: { fabric: 'blu~1', frame: 'neutro~0' }, options: { misura: '2x3', forma: 'rettangolare', motivo: 'bordo', frange: 'si' } },
  // Decorazioni a parete (si agganciano ai muri come porte e finestre: vedi walls.ts)
  { id: 'quadro', name: 'Quadro', base: 'quadro', style: 'moderno', colors: { fabric: 'verde~1', frame: 'arancione~1' }, options: { misura: 'verticale', cornice: 'sottile', soggetto: 'paesaggio' } },
  { id: 'specchio', name: 'Specchio', base: 'specchio', style: 'moderno', colors: { fabric: 'blu~1', frame: 'giallo~1' }, options: { misura: 'grande', forma: 'arco', cornice: 'sottile' } },
  { id: 'applique', name: 'Applique', base: 'applique', style: 'moderno', colors: { fabric: 'arancione~1', frame: 'neutro~4' }, options: { paralume: 'cono', braccio: 'dritto', luci: 'una' } },
  { id: 'orologio', name: 'Orologio', base: 'orologio', style: 'moderno', colors: { fabric: 'neutro~0', frame: 'neutro' }, options: { forma: 'tondo', segni: 'tacche', misura: 'piccolo', pendolo: 'no' } },
  { id: 'mensola', name: 'Mensola', base: 'mensola', style: 'moderno', colors: { fabric: 'rosso~1', frame: 'arancione~1' }, options: { lunghezza: '2', ripiani: 'uno', sostegni: 'staffe', sopra: 'misto' } },
  // Tecnologia (TV e domotica si agganciano ai muri: vedi walls.ts)
  { id: 'tv', name: 'TV', base: 'tv', style: 'moderno', colors: { fabric: 'blu~1', frame: 'neutro' }, options: { misura: 'media', cornice: 'sottile', schermo: 'paesaggio', sotto: 'niente' } },
  { id: 'mobiletv', name: 'Mobile TV', base: 'mobiletv', style: 'moderno', colors: { fabric: 'verde~2', frame: 'arancione~1' }, options: { larghezza: '2', frontale: 'ante', base: 'gambe', sopra: 'tv' } },
  { id: 'casse', name: 'Casse', base: 'casse', style: 'moderno', colors: { fabric: 'neutro', frame: 'arancione~1' }, options: { tipo: 'colonna', griglia: 'si', quante: 'una' } },
  { id: 'radio', name: 'Giradischi', base: 'radio', style: 'classico', colors: { fabric: 'arancione~1', frame: 'arancione~1' }, options: { apparecchio: 'giradischi', mobiletto: 'gambe', dischi: 'fila' } },
  { id: 'robot', name: 'Robot', base: 'robot', style: 'moderno', colors: { fabric: 'neutro~0', frame: 'neutro' }, options: { forma: 'tondo', sopra: 'torretta', basetta: 'si' } },
  { id: 'domotica', name: 'Domotica', base: 'domotica', style: 'moderno', colors: { fabric: 'blu~1', frame: 'neutro~0' }, options: { tipo: 'termostato', bordo: 'sottile', luce: 'accesa' } },
  // Fase 5j: oggetti semplici
  { id: 'panca', name: 'Panca', base: 'panca', style: 'moderno', colors: { fabric: 'arancione~1', frame: 'arancione~1' }, options: { schienale: 'no', sotto: 'cesti', cuscino: 'lungo' } },
  { id: 'pouf', name: 'Pouf', base: 'pouf', style: 'moderno', colors: { fabric: 'verde~2', frame: 'arancione~1' }, options: { forma: 'tondo', tipo: 'morbido', piedini: 'no' } },
  { id: 'tavolino', name: 'Tavolino', base: 'tavolino', style: 'moderno', colors: { fabric: 'neutro~0', frame: 'arancione~1' }, options: { forma: 'rettangolare', ripiano: 'si', sopra: 'libri' } },
  { id: 'cassettiera', name: 'Cassettiera', base: 'cassettiera', style: 'moderno', colors: { fabric: 'blu~1', frame: 'neutro~0' }, options: { larghezza: '1', cassetti: 'quattro', base: 'gambe', sopra: 'pianta' } },
  { id: 'appendiabiti', name: 'Appendiabiti', base: 'appendiabiti', style: 'moderno', colors: { fabric: 'rosso~1', frame: 'arancione~1' }, options: { forma: 'stelo', appeso: 'misto', piede: 'croce' } },
  { id: 'attaccapanni', name: 'Attaccapanni', base: 'attaccapanni', style: 'moderno', colors: { fabric: 'giallo~1', frame: 'arancione~1' }, options: { lunghezza: '1', mensola: 'si', appeso: 'misto' } },
  { id: 'pc', name: 'Postazione PC', base: 'pc', style: 'moderno', colors: { fabric: 'neutro~0', frame: 'neutro' }, options: { monitor: 'uno', computer: 'terra', accessori: 'casse', gambe: 'pannelli' } },
  { id: 'gaming', name: 'Poltrona gaming', base: 'gaming', style: 'moderno', colors: { fabric: 'neutro', frame: 'viola~1' }, options: { schienale: 'alto', base: 'ruote', braccioli: 'si', cuscini: 'entrambi' } },
  { id: 'strumento', name: 'Strumenti', base: 'strumento', style: 'classico', colors: { fabric: 'rosso~1', frame: 'neutro~4' }, options: { tipo: 'pianoforte', variante: 'aperto', accanto: 'sgabello' } },
  { id: 'split', name: 'Split', base: 'split', style: 'moderno', colors: { fabric: 'blu~1', frame: 'neutro~0' }, options: { misura: 'piccolo', alette: 'chiuse', lucina: 'accesa', tubo: 'nascosto' } },
  { id: 'termosifone', name: 'Termosifone', base: 'termosifone', style: 'classico', colors: { fabric: 'verde~1', frame: 'neutro~0' }, options: { elementi: '10', forma: 'colonne', valvola: 'destra', asciugamano: 'no' } },
  // Struttura (si agganciano alle pareti: vedi walls.ts)
  { id: 'porta', name: 'Porta', base: 'porta', style: 'moderno', colors: { fabric: 'neutro~0', frame: 'arancione~1' }, options: { larghezza: '1', anta: 'pannelli', maniglia: 'leva', apertura: 'chiusa' } },
  { id: 'finestra', name: 'Finestra', base: 'finestra', style: 'moderno', colors: { fabric: 'arancione~1', frame: 'neutro~0' }, options: { larghezza: '2', ante: 'due', davanzale: 'si', tende: 'laterali' } },
];

/** Combinazioni con un nome proprio: per ora non sono nella barra (uso futuro). */
const IDEA_ROWS: PresetRow[] = [
  { id: 'letto-brezza', name: 'Letto Brezza', base: 'letto', style: 'moderno', colors: { fabric: 'blu~1', frame: 'arancione~0' }, options: { dimensione: 'piazzaemezza', testata: 'bassa', copriletto: 'trapunta' } },
  { id: 'letto-vienna', name: 'Letto Vienna', base: 'letto', style: 'classico', colors: { fabric: 'rosso~1', frame: 'neutro~4' }, options: { dimensione: 'matrimoniale', testata: 'alta', cuscini: 'decorativi' } },
  { id: 'divano-oslo', name: 'Divano Oslo', base: 'divano', style: 'moderno', colors: { fabric: 'neutro', frame: 'arancione~1' }, options: { posti: '3', chaise: 'destra', braccioli: 'sottili' } },
  { id: 'divano-firenze', name: 'Divano Firenze', base: 'divano', style: 'classico', colors: { fabric: 'verde~2', frame: 'neutro~4' }, options: { posti: '2', braccioli: 'larghi', cuscini: 'due' } },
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
