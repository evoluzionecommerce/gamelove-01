// Annulla / Ripeti con "istantanee": dopo ogni azione ci si ricorda una copia
// dell'intera stanza (il documento, come testo). Annullare = tornare alla copia
// precedente. Per stanze piccole è semplice e non sbaglia mai.
import type { RoomDoc } from './roomDoc';

/** Quanti passi indietro si possono fare al massimo. */
const MAX_STEPS = 100;

export class History {
  private past: string[] = [];
  private future: string[] = [];
  private present: string;

  constructor(initial: RoomDoc) {
    this.present = JSON.stringify(initial);
  }

  /** Registra lo stato dopo un'azione. Restituisce false se non è cambiato nulla. */
  record(doc: RoomDoc): boolean {
    const next = JSON.stringify(doc);
    if (next === this.present) return false;
    this.past.push(this.present);
    if (this.past.length > MAX_STEPS) this.past.shift();
    this.future = [];
    this.present = next;
    return true;
  }

  /**
   * Corregge l'ultimo passo invece di aggiungerne uno (es. le misure della
   * stanza cambiate a colpi di + e −: un passo solo per tutta la serie).
   * Se così si torna allo stato di prima del passo, il passo sparisce:
   * restituisce 'erased' (il prossimo cambiamento sarà un passo nuovo).
   */
  amend(doc: RoomDoc): 'same' | 'amended' | 'erased' {
    const next = JSON.stringify(doc);
    if (next === this.present) return 'same';
    this.future = [];
    if (this.past[this.past.length - 1] === next) {
      this.past.pop();
      this.present = next;
      return 'erased';
    }
    this.present = next;
    return 'amended';
  }

  /** Torna indietro di un passo: restituisce la stanza da mostrare (o null se non c'è). */
  undo(): RoomDoc | null {
    const prev = this.past.pop();
    if (prev === undefined) return null;
    this.future.push(this.present);
    this.present = prev;
    return JSON.parse(prev) as RoomDoc;
  }

  /** Rifà il passo appena annullato. */
  redo(): RoomDoc | null {
    const next = this.future.pop();
    if (next === undefined) return null;
    this.past.push(this.present);
    this.present = next;
    return JSON.parse(next) as RoomDoc;
  }

  get canUndo(): boolean {
    return this.past.length > 0;
  }

  get canRedo(): boolean {
    return this.future.length > 0;
  }
}
