// Le "parole" del costruttore modulare: cosa sono una base, uno slot, una
// scelta e un mobile descritto per intero. Solo tipi, niente grafica.
import type { PaletteId } from '../palette';
import type { Kit } from './kit';
import type { StyleRules } from './styles';
import type { Tones } from '../palette';
import type { Layer } from '../layers';
import type { WallBand } from '../walls';

/** I due stili trasversali. */
export type StyleId = 'moderno' | 'classico';

/**
 * I due slot colore di ogni mobile (sempre nomi della tavolozza):
 * - `fabric` (tessuto): la parte morbida e "principale" (coperta, imbottitura);
 * - `frame` (struttura): gambe, telaio, cornici.
 * Ogni base sceglie il nome che li spiega meglio nel pannello (es. per il
 * tavolo "Piano" e "Struttura", per la pianta "Pianta" e "Vaso").
 */
export type ColorSlotId = 'fabric' | 'frame';
export type FurnitureColors = Record<ColorSlotId, PaletteId>;

/**
 * Un mobile descritto per intero: è QUESTO che si salva e che l'annulla
 * ricorda. La geometria si ricostruisce sempre da qui.
 */
export interface FurnitureSpec {
  /** Quale base (es. "divano"). */
  base: string;
  /** Per ogni slot della base, l'opzione scelta (es. { posti: "3" }). */
  options: Record<string, string>;
  style: StyleId;
  colors: FurnitureColors;
}

/** Un'opzione di uno slot (es. "Sinistra" nello slot "Chaise longue"). */
export interface OptionDef {
  id: string;
  label: string;
  /**
   * Regola di compatibilità, scritta come dato: l'opzione si può scegliere solo
   * se gli altri slot hanno questi valori (es. { posti: "3" }).
   */
  onlyIf?: Record<string, string>;
  /**
   * Vero = quando la regola `onlyIf` non è rispettata, il pannello non la
   * mostra nemmeno spenta (es. le varianti degli altri strumenti musicali).
   */
  hideWhenOff?: boolean;
}

/** Uno slot: una "domanda" sul mobile con le sue risposte possibili. */
export interface SlotDef {
  id: string;
  label: string;
  options: OptionDef[];
  /** L'opzione di partenza. */
  default: string;
}

/** Quello che una base riceve per costruirsi. */
export interface BuildContext {
  kit: Kit;
  style: StyleRules;
  /** Tonalità dei due colori (vedi `tonesOf` in palette.ts). */
  fabric: Tones;
  frame: Tones;
  /** Le scelte, già controllate (ogni slot ha un'opzione valida). */
  options: Record<string, string>;
  /** Misura in celle dell'ingombro (rettangolo che contiene l'impronta). */
  width: number;
  depth: number;
}

/** Impronta di una base: le celle occupate, prima della rotazione. */
export interface Footprint {
  /** Misura del rettangolo che la contiene (lungo x e lungo z). */
  width: number;
  depth: number;
  /** Celle occupate, con x da 0 a width-1 e z da 0 a depth-1. */
  cells: { x: number; z: number }[];
}

/** Una base: un tipo di mobile con i suoi slot e il modo di costruirsi. */
export interface BaseDef {
  id: string;
  name: string;
  slots: SlotDef[];
  /** Quali slot colore usa e come si chiamano nel pannello. Il primo è quello del pennello. */
  colorSlots: { id: ColorSlotId; label: string }[];
  /** Falso = lo stile non cambia nulla (il pannello non lo mostra). */
  styled: boolean;
  /**
   * Solo per gli elementi a parete (porte, finestre, quadri, mensole...): si
   * aggancia a una parete invece di stare libero sul pavimento (le regole
   * sono in walls.ts). `blocksFloor` = tiene libere anche le celle del
   * pavimento davanti (la porta sì, la finestra e il quadro no; lo specchio
   * solo se è alto fino a terra): un valore fisso o una regola sulle scelte.
   * Il modello si costruisce con il "dietro" (z = -depth/2) contro il muro.
   */
  wall?: {
    blocksFloor: boolean | ((options: Record<string, string>) => boolean);
    /**
     * Le fasce di altezza del muro che occupa (vedi `WallBand` in walls.ts):
     * due elementi sullo stesso pezzo di muro si scontrano solo se hanno una
     * fascia in comune. Se manca, tutte e tre (porte, finestre alte...).
     */
    bands?: WallBand[] | ((options: Record<string, string>) => WallBand[]);
  };
  /**
   * Lo strato in cui sta, se non è quello normale dei mobili (regole in
   * layers.ts). Es. il tappeto sta nello strato "sotto": i mobili si posano
   * sopra di lui e lui sotto di loro.
   */
  layer?: Layer;
  /** Celle occupate in base alle scelte (es. la chaise longue fa una L). */
  footprint(options: Record<string, string>): Footprint;
  /** Costruisce il modello: centrato nell'origine, base a y = 0, davanti verso +z. */
  build(ctx: BuildContext): void;
}
