// La modalità Scenari: un cliente chiede una stanza con certe cose dentro,
// un budget e una stanza di misure date. Qui ci sono SOLO dati (gli scenari)
// e la stanza da cui si parte; il controllo delle richieste è in evaluate.ts.
//
// Per aggiungere uno scenario basta una voce in SCENARIOS:
// - `needs`: le richieste da rispettare per consegnare (1 stella). Il budget
//   e "si arriva a ogni mobile dalla porta" valgono sempre, non si scrivono.
// - `bonus`: due richieste in più, ognuna vale una stella (fino a 3).
import { CELL_CM, DEFAULT_ROOM_COLORS } from '../constants';
import { ROOM_DOC_VERSION, type RoomDoc } from '../roomDoc';
import { presetForBase } from '../furniture/presets';
import { cloneSpec } from '../furniture/spec';
import { spotToPlacement, type WallSide } from '../walls';

/** Un mobile che va bene per una richiesta: la base, e se serve certe scelte o la tinta del primo colore. */
export interface Match {
  base: string;
  /** Per ogni slot, le scelte che vanno bene (es. { dimensione: ['singolo', 'piazzaemezza'] }). */
  options?: Record<string, string[]>;
  /** La tinta del primo colore (il tessuto), es. "blu" (tutti i suoi toni). */
  hue?: string;
}

/** Una richiesta del cliente. */
export type Need =
  /** Almeno `min` mobili (di solito 1) che vanno bene per uno dei `any`. */
  | { kind: 'item'; label: string; any: Match[]; min?: number }
  /** Spendere al massimo `max` euro. */
  | { kind: 'budget'; label: string; max: number };

export interface Scenario {
  id: string;
  /** Titolo dello scenario. */
  title: string;
  /** Il cliente, in poche parole (es. "Giulia, studentessa"). */
  client: string;
  /** La sua richiesta, come la direbbe lui. */
  story: string;
  /** Misure della stanza in cm (larghezza lungo x, profondità lungo z). */
  width: number;
  depth: number;
  /** Il budget: oltre non si consegna. */
  budget: number;
  /** Dove sono la porta e la finestra (muro e distanza dall'angolo, in cm). */
  door: { side: WallSide; at: number };
  window?: { side: WallSide; at: number };
  /** Le richieste da rispettare tutte per consegnare. */
  needs: Need[];
  /** Le due richieste in più: una stella ciascuna. */
  bonus: [Need, Need];
  /** Cosa dice il cliente alla consegna, con 1, 2 o 3 stelle. */
  thanks: [string, string, string];
}

export const SCENARIOS: readonly Scenario[] = [
  {
    id: 'giulia',
    title: 'La prima stanza di Giulia',
    client: 'Giulia, studentessa',
    story:
      'Mi trasferisco in città per l’università e ho una stanza piccolina. Mi servono un letto, un posto dove studiare e un armadio o una cassettiera per i vestiti. Sono una studentessa: niente spese pazze!',
    width: 300,
    depth: 350,
    budget: 1500,
    door: { side: 'left', at: 200 },
    window: { side: 'right', at: 110 },
    needs: [
      { kind: 'item', label: 'Un letto singolo o da una piazza e mezza', any: [{ base: 'letto', options: { dimensione: ['singolo', 'piazzaemezza'] } }] },
      { kind: 'item', label: 'Una scrivania (o una postazione PC)', any: [{ base: 'scrivania' }, { base: 'pc' }] },
      { kind: 'item', label: 'Una sedia per studiare', any: [{ base: 'sedia' }, { base: 'gaming' }] },
      { kind: 'item', label: 'Un armadio o una cassettiera', any: [{ base: 'armadio' }, { base: 'cassettiera' }] },
    ],
    bonus: [
      { kind: 'budget', label: 'Spendi al massimo 1.100 €', max: 1100 },
      { kind: 'item', label: 'Un tappeto: la mattina il pavimento è freddo', any: [{ base: 'tappeto' }] },
    ],
    thanks: [
      'Ci posso vivere, grazie! Magari un giorno la sistemo meglio.',
      'Che bella, è proprio come la volevo!',
      'Perfetta! La faccio vedere a tutte le mie amiche.',
    ],
  },
  {
    id: 'rossi',
    title: 'Il soggiorno dei Rossi',
    client: 'Anna e Luca, famiglia con due bimbi',
    story:
      'La sera guardiamo i film tutti insieme: ci serve un divano grande da 3 posti, la TV e un tavolino davanti. Anna adora il blu e in casa vorremmo un po’ di verde.',
    width: 500,
    depth: 450,
    budget: 2800,
    door: { side: 'right', at: 380 },
    window: { side: 'left', at: 160 },
    needs: [
      { kind: 'item', label: 'Un divano da 3 posti', any: [{ base: 'divano', options: { posti: ['3'] } }] },
      { kind: 'item', label: 'La TV (a parete o sul mobile TV)', any: [{ base: 'tv' }, { base: 'mobiletv', options: { sopra: ['tv', 'soundbar', 'console'] } }] },
      { kind: 'item', label: 'Un tavolino da salotto', any: [{ base: 'tavolino' }] },
    ],
    bonus: [
      { kind: 'item', label: 'Il divano blu, il colore di Anna', any: [{ base: 'divano', hue: 'blu' }] },
      { kind: 'item', label: 'Almeno due piante in vaso', any: [{ base: 'pianta' }], min: 2 },
    ],
    thanks: [
      'Va bene, stasera ci guardiamo un film.',
      'Bellissimo, i bimbi sono già sul divano!',
      'È il soggiorno dei nostri sogni, grazie davvero!',
    ],
  },
  {
    id: 'marco',
    title: 'Lo studio di Marco',
    client: 'Marco, musicista e streamer',
    story:
      'Suono e faccio dirette online. Nel mio studio servono uno strumento musicale, una postazione PC con una poltrona gaming e delle casse. La stanza è stretta, quindi occhio ai passaggi!',
    width: 350,
    depth: 300,
    budget: 3000,
    door: { side: 'right', at: 30 },
    window: { side: 'left', at: 100 },
    needs: [
      { kind: 'item', label: 'Uno strumento musicale', any: [{ base: 'strumento', options: { tipo: ['pianoforte', 'chitarra', 'batteria'] } }] },
      { kind: 'item', label: 'Una postazione PC', any: [{ base: 'pc' }] },
      { kind: 'item', label: 'Una poltrona gaming', any: [{ base: 'gaming' }] },
      { kind: 'item', label: 'Le casse', any: [{ base: 'casse' }] },
    ],
    bonus: [
      { kind: 'item', label: 'Un tappeto che attutisce il suono', any: [{ base: 'tappeto' }] },
      { kind: 'item', label: 'Una libreria o una mensola per i dischi', any: [{ base: 'libreria' }, { base: 'mensola' }] },
    ],
    thanks: [
      'Ok, posso cominciare a suonare.',
      'Suona benissimo qui dentro!',
      'Lo studio perfetto: stasera lo mostro in diretta!',
    ],
  },
];

export function findScenario(id: string): Scenario | undefined {
  return SCENARIOS.find((s) => s.id === id);
}

/** La stanza da cui parte lo scenario: vuota, con la porta e la finestra al loro posto. */
export function scenarioStartDoc(s: Scenario): RoomDoc {
  const items: RoomDoc['items'] = [];
  const add = (base: string, at: { side: WallSide; at: number } | undefined) => {
    const spec = presetForBase(base)?.spec;
    if (!spec || !at) return;
    const { origin, rotation } = spotToPlacement(spec, { side: at.side, offset: Math.round(at.at / CELL_CM) });
    items.push({ ...cloneSpec(spec), x: origin.x, z: origin.z, rotation });
  };
  add('porta', s.door);
  add('finestra', s.window);
  return {
    version: ROOM_DOC_VERSION,
    width: Math.round(s.width / CELL_CM),
    depth: Math.round(s.depth / CELL_CM),
    colors: { ...DEFAULT_ROOM_COLORS },
    items,
    storage: [],
  };
}

// ---------- Le stelle guadagnate (le migliori di ogni scenario), ricordate nel browser ----------

const STARS_KEY = 'gamelove-01:stelle';

export function bestStars(): Record<string, number> {
  try {
    const raw = JSON.parse(localStorage.getItem(STARS_KEY) ?? '{}') as unknown;
    if (raw && typeof raw === 'object') return raw as Record<string, number>;
  } catch {
    // niente memoria: nessuna stella
  }
  return {};
}

/** Ricorda le stelle di uno scenario, se sono più di prima. Restituisce true se è un record. */
export function saveStars(id: string, stars: number): boolean {
  const all = bestStars();
  if ((all[id] ?? 0) >= stars) return false;
  all[id] = stars;
  try {
    localStorage.setItem(STARS_KEY, JSON.stringify(all));
  } catch {
    // pazienza: vale finché la pagina è aperta
  }
  return true;
}
