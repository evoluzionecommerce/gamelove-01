// Il catalogo per stanze (scelta D8 in REGIA.md): due livelli, prima la stanza
// poi il tipo. È SOLO un elenco di riferimenti alle voci di presets.ts (per
// `id`): un mobile che serve in più stanze si scrive in ognuna, ma il mobile
// è uno solo. L'ordine qui è l'ordine della barra; il tasto 1 apre la prima
// stanza, il 2 la seconda...
// Per aggiungere un mobile: la sua voce in presets.ts, poi il suo `id` nei
// gruppi delle stanze dove serve.
import { PRESETS, type Preset } from './presets';

/** Le icone delle stanze (disegnate in ui.ts). */
export type RoomIcon = 'soggiorno' | 'camera' | 'cucina' | 'bagno' | 'studio' | 'decorazioni' | 'casa';

interface RoomRow {
  id: string;
  name: string;
  /** Nome corto per i pulsanti piccoli del telefono (se manca, `name`). */
  short?: string;
  icon: RoomIcon;
  /** Gruppi per tipo: titoletto e voci (id di presets.ts), nell'ordine della barra. */
  groups: { name: string; items: string[] }[];
  /** Riga in fondo per le stanze che si riempiranno più avanti. */
  comingSoon?: string;
}

const ROOM_ROWS: RoomRow[] = [
  {
    id: 'soggiorno',
    name: 'Soggiorno',
    icon: 'soggiorno',
    groups: [
      { name: 'Sedute', items: ['divano', 'poltrona', 'pouf', 'panca', 'sedia'] },
      { name: 'Tavoli', items: ['tavolino', 'tavolo'] },
      { name: 'Contenitori', items: ['libreria', 'cassettiera', 'armadio'] },
      { name: 'TV e musica', items: ['tv', 'mobiletv', 'casse', 'radio'] },
      { name: 'Luci e piante', items: ['lampada', 'pianta', 'tappeto'] },
    ],
  },
  {
    id: 'camera',
    name: 'Camera',
    icon: 'camera',
    groups: [
      { name: 'Letti', items: ['letto', 'comodino'] },
      { name: 'Contenitori', items: ['armadio', 'cassettiera', 'libreria'] },
      { name: 'Sedute', items: ['poltrona', 'pouf', 'panca', 'sedia'] },
      { name: 'Vestiti', items: ['appendiabiti', 'attaccapanni', 'specchio'] },
      { name: 'Luci', items: ['lampada', 'applique', 'tappeto'] },
    ],
  },
  {
    id: 'cucina',
    name: 'Cucina',
    icon: 'cucina',
    groups: [{ name: 'Tavoli e sedie', items: ['tavolo', 'sedia', 'panca'] }],
    comingSoon: 'Mobili della cucina ed elettrodomestici: in arrivo',
  },
  {
    id: 'bagno',
    name: 'Bagno',
    icon: 'bagno',
    groups: [
      { name: 'Specchi e mensole', items: ['specchio', 'mensola', 'applique', 'pianta'] },
      { name: 'Caldo', items: ['termosifone'] },
    ],
    comingSoon: 'Sanitari, doccia, vasca e lavabo: in arrivo',
  },
  {
    id: 'studio',
    name: 'Studio e svago',
    short: 'Studio',
    icon: 'studio',
    groups: [
      { name: 'Scrivanie', items: ['pc', 'scrivania', 'sedia'] },
      { name: 'Giochi', items: ['gaming', 'mobiletv', 'tv'] },
      { name: 'Musica', items: ['strumento', 'radio', 'casse'] },
      { name: 'Contenitori', items: ['libreria', 'cassettiera', 'mensola'] },
    ],
  },
  {
    id: 'decorazioni',
    name: 'Decorazioni',
    icon: 'decorazioni',
    groups: [
      { name: 'A terra', items: ['tappeto', 'pianta', 'lampada'] },
      { name: 'A parete', items: ['quadro', 'specchio', 'applique', 'orologio', 'mensola'] },
    ],
  },
  {
    id: 'casa',
    name: 'Casa',
    icon: 'casa',
    groups: [
      { name: 'Porte e finestre', items: ['porta', 'finestra'] },
      { name: 'Ingresso', items: ['appendiabiti', 'attaccapanni', 'panca'] },
      { name: 'Impianti', items: ['split', 'termosifone', 'domotica'] },
      { name: 'Pulizie', items: ['robot'] },
    ],
  },
];

export interface CatalogGroup {
  name: string;
  presets: readonly Preset[];
}

export interface CatalogRoom {
  id: string;
  name: string;
  short: string;
  icon: RoomIcon;
  groups: readonly CatalogGroup[];
  comingSoon?: string;
  /** Tutte le voci della stanza, nell'ordine della barra (senza doppioni). */
  presets: readonly Preset[];
}

const BY_ID = new Map(PRESETS.map((p) => [p.id, p]));

function toRoom(row: RoomRow): CatalogRoom {
  const groups = row.groups.map((g) => ({
    name: g.name,
    presets: g.items.map((id) => {
      const preset = BY_ID.get(id);
      if (!preset) throw new Error(`Catalogo, stanza "${row.id}": voce "${id}" sconosciuta`);
      return preset;
    }),
  }));
  const all = groups.flatMap((g) => g.presets);
  // Dentro una stanza una voce compare una volta sola (in un solo gruppo).
  if (new Set(all).size !== all.length) throw new Error(`Catalogo, stanza "${row.id}": una voce è ripetuta`);
  return { id: row.id, name: row.name, short: row.short ?? row.name, icon: row.icon, groups, comingSoon: row.comingSoon, presets: all };
}

/** Le stanze del catalogo, nell'ordine della barra. */
export const CATALOG_ROOMS: readonly CatalogRoom[] = ROOM_ROWS.map(toRoom);

// Ogni voce deve stare in almeno una stanza: se ne manca una, meglio accorgersene subito.
for (const p of PRESETS) {
  if (!CATALOG_ROOMS.some((r) => r.presets.includes(p))) throw new Error(`Preset "${p.id}": non è in nessuna stanza del catalogo`);
}
