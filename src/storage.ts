// Salvataggio automatico nel browser (localStorage).
// Ogni lettura e scrittura è protetta: se il browser blocca il salvataggio,
// o se quello salvato è rovinato, il gioco continua senza rompersi.
import { parseRoomDoc, type RoomDoc } from './roomDoc';

const KEY = 'gamelove-01:stanza';
/** Qui finisce un salvataggio che non riusciamo a leggere, invece di cancellarlo. */
const BACKUP_KEY = 'gamelove-01:stanza-illeggibile';
/** Attesa dopo l'ultima modifica prima di salvare (tante modifiche di fila = un solo salvataggio). */
const SAVE_DELAY_MS = 400;

/** Legge la stanza salvata. null = niente salvataggio (o illeggibile): si parte da una stanza vuota. */
export function loadRoom(): RoomDoc | null {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
    if (raw === null) return null;
    const doc = parseRoomDoc(JSON.parse(raw));
    if (doc) return doc;
  } catch {
    // testo rovinato o browser che blocca l'accesso: si va avanti
  }
  if (raw !== null) {
    console.warn('Salvataggio della stanza non leggibile: si parte da una stanza vuota.');
    try {
      localStorage.setItem(BACKUP_KEY, raw);
    } catch {
      // pazienza
    }
  }
  return null;
}

/**
 * Salvataggio "con un attimo di pazienza": `schedule` aspetta un momento e
 * scrive solo l'ultima versione. `onSaved` avvisa quando la scrittura è riuscita.
 */
export function createAutosave(onSaved: () => void): { schedule(doc: RoomDoc): void; flush(): void } {
  let pending: RoomDoc | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const flush = () => {
    clearTimeout(timer);
    if (!pending) return;
    const doc = pending;
    pending = null;
    try {
      localStorage.setItem(KEY, JSON.stringify(doc));
      onSaved();
    } catch (err) {
      console.warn('Non riesco a salvare la stanza nel browser.', err);
    }
  };

  // Se chiudi o ricarichi la pagina proprio dopo una modifica, si salva subito.
  window.addEventListener('pagehide', flush);

  return {
    schedule(doc) {
      pending = doc;
      clearTimeout(timer);
      timer = setTimeout(flush, SAVE_DELAY_MS);
    },
    flush,
  };
}
