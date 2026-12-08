// Il catalogo per tipo di prodotto (scelta D8 in REGIA.md, rivista: come IKEA
// e i feed dei negozi). Due livelli: prima la categoria (Sedute, Letti...),
// poi i gruppi col titoletto. È SOLO un elenco di riferimenti alle voci di
// presets.ts (per `id`) e ogni voce sta in UNA sola categoria. L'ordine qui è
// l'ordine della barra; il tasto 1 apre la prima categoria, il 2 la seconda...
// Per aggiungere un mobile: la sua voce in presets.ts, poi il suo `id` nel
// gruppo giusto qui sotto.
import { PRESETS, type Preset } from './presets';

/** Le icone delle categorie (disegnate in ui.ts). */
export type CategoryIcon = 'sedute' | 'letti' | 'tavoli' | 'contenitori' | 'luci' | 'decorazioni' | 'tv' | 'casa';

interface CategoryRow {
  id: string;
  name: string;
  /** Nome corto per i pulsanti piccoli del telefono (se manca, `name`). */
  short?: string;
  icon: CategoryIcon;
  /** Gruppi: titoletto e voci (id di presets.ts), nell'ordine della barra. */
  groups: { name: string; items: string[] }[];
  /**
   * Per i prodotti importati dai feed: le categorie Google Shopping
   * (google_product_category, in inglese) che finiscono qui. Vince la più
   * lunga che combacia con l'inizio del percorso, quindi
   * "Furniture > Tables > Nightstands" va in Letti e non in Tavoli.
   */
  feed: string[];
}

const CATEGORY_ROWS: CategoryRow[] = [
  {
    id: 'sedute',
    name: 'Sedute',
    icon: 'sedute',
    groups: [
      { name: 'Divani e poltrone', items: ['divano', 'poltrona', 'pouf'] },
      { name: 'Sedie e panche', items: ['sedia', 'panca', 'gaming'] },
    ],
    feed: ['Furniture > Sofas', 'Furniture > Chairs', 'Furniture > Benches', 'Furniture > Ottomans', 'Furniture > Office Furniture > Office Chairs'],
  },
  {
    id: 'letti',
    name: 'Letti',
    icon: 'letti',
    groups: [{ name: 'Letti e comodini', items: ['letto', 'comodino'] }],
    feed: ['Furniture > Beds & Accessories', 'Furniture > Tables > Nightstands'],
  },
  {
    id: 'tavoli',
    name: 'Tavoli e scrivanie',
    short: 'Tavoli',
    icon: 'tavoli',
    groups: [
      { name: 'Tavoli', items: ['tavolo', 'tavolino'] },
      { name: 'Scrivanie', items: ['scrivania', 'pc'] },
    ],
    feed: ['Furniture > Tables', 'Furniture > Office Furniture > Desks'],
  },
  {
    id: 'contenitori',
    name: 'Contenitori',
    short: 'Contenit.',
    icon: 'contenitori',
    groups: [
      { name: 'Armadi e cassettiere', items: ['armadio', 'cassettiera', 'appendiabiti'] },
      { name: 'Librerie e mobili TV', items: ['libreria', 'mobiletv'] },
      { name: 'A parete', items: ['mensola', 'attaccapanni'] },
    ],
    feed: ['Furniture > Cabinets & Storage', 'Furniture > Shelving', 'Furniture > Entertainment Centers & TV Stands'],
  },
  {
    id: 'luci',
    name: 'Illuminazione',
    short: 'Luci',
    icon: 'luci',
    groups: [{ name: 'Lampade', items: ['lampada', 'applique'] }],
    feed: ['Home & Garden > Lighting', 'Home & Garden > Lamps'],
  },
  {
    id: 'decorazioni',
    name: 'Decorazioni',
    short: 'Decori',
    icon: 'decorazioni',
    groups: [
      { name: 'A terra', items: ['pianta', 'tappeto'] },
      { name: 'A parete', items: ['quadro', 'specchio', 'orologio'] },
    ],
    feed: ['Home & Garden > Decor', 'Home & Garden > Plants'],
  },
  {
    id: 'tv',
    name: 'TV e musica',
    short: 'TV',
    icon: 'tv',
    groups: [
      { name: 'TV e casse', items: ['tv', 'casse', 'radio'] },
      { name: 'Strumenti musicali', items: ['strumento'] },
    ],
    feed: ['Electronics > Video', 'Electronics > Audio', 'Arts & Entertainment > Hobbies & Creative Arts > Musical Instruments'],
  },
  {
    id: 'casa',
    name: 'Casa e impianti',
    short: 'Casa',
    icon: 'casa',
    groups: [
      { name: 'Porte e finestre', items: ['porta', 'finestra'] },
      { name: 'Impianti', items: ['termosifone', 'split', 'domotica'] },
      { name: 'Pulizie', items: ['robot'] },
    ],
    feed: ['Hardware', 'Home & Garden > Household Appliances'],
  },
];

export interface CatalogGroup {
  name: string;
  presets: readonly Preset[];
}

export interface CatalogCategory {
  id: string;
  name: string;
  short: string;
  icon: CategoryIcon;
  groups: readonly CatalogGroup[];
  /** Tutte le voci della categoria, nell'ordine della barra. */
  presets: readonly Preset[];
  feed: readonly string[];
}

const BY_ID = new Map(PRESETS.map((p) => [p.id, p]));

function toCategory(row: CategoryRow): CatalogCategory {
  const groups = row.groups.map((g) => ({
    name: g.name,
    presets: g.items.map((id) => {
      const preset = BY_ID.get(id);
      if (!preset) throw new Error(`Catalogo, categoria "${row.id}": voce "${id}" sconosciuta`);
      return preset;
    }),
  }));
  const all = groups.flatMap((g) => g.presets);
  return { id: row.id, name: row.name, short: row.short ?? row.name, icon: row.icon, groups, presets: all, feed: row.feed };
}

/** Le categorie del catalogo, nell'ordine della barra. */
export const CATALOG_CATEGORIES: readonly CatalogCategory[] = CATEGORY_ROWS.map(toCategory);

// Ogni voce sta in una e una sola categoria: se no, meglio accorgersene subito.
for (const p of PRESETS) {
  const n = CATALOG_CATEGORIES.reduce((sum, c) => sum + c.presets.filter((q) => q === p).length, 0);
  if (n !== 1) throw new Error(`Preset "${p.id}": è in ${n} posti del catalogo, deve essere in uno solo`);
}

/**
 * La categoria per un prodotto del feed, dalla sua google_product_category
 * scritta per esteso (es. "Furniture > Sofas > Sectional Sofas"). Null se
 * nessuna categoria la accoglie.
 */
export function categoryForFeed(path: string): CatalogCategory | null {
  const norm = (s: string) => s.split('>').map((x) => x.trim().toLowerCase()).join(' > ');
  const p = norm(path);
  let best: CatalogCategory | null = null;
  let bestLen = -1;
  for (const c of CATALOG_CATEGORIES) {
    for (const f of c.feed) {
      const q = norm(f);
      if ((p === q || p.startsWith(q + ' > ')) && q.length > bestLen) {
        best = c;
        bestLen = q.length;
      }
    }
  }
  return best;
}
