// Le protezioni del ciclo di disegno (limiti in budget.ts, regole in CLAUDE.md):
// - tetto di fps: sugli schermi da 120 Hz non si disegna più di 60 volte al secondo;
// - nitidezza che si adatta: se i disegni diventano lenti (meno di `BUDGET.minFps`
//   al secondo), la nitidezza cala un poco, fino a `minPixelRatio`. Torna piena
//   quando cambia la misura della finestra (es. girando il telefono).
// Si misura quanto tarda il fotogramma dopo un disegno: da fermo non si disegna
// e non si misura niente.
import * as THREE from 'three';
import { BUDGET } from './budget';

export interface Quality {
  /** All'inizio di ogni giro del ciclo. Vero se si può disegnare (tetto di fps). */
  tick(now: number): boolean;
  /** Dopo ogni disegno. */
  drawn(now: number): void;
  /** Nitidezza piena di nuovo (es. la finestra cambia misura). */
  reset(): void;
}

/** Quanti disegni guardare prima di decidere. */
const SAMPLE = 30;

export function createQuality(renderer: THREE.WebGLRenderer, onPixelRatio: () => void): Quality {
  const minGap = 1000 / BUDGET.maxFps - 2; // un filo di tolleranza: il ritmo dello schermo non è preciso
  const slow = 1000 / BUDGET.minFps;
  const full = Math.min(window.devicePixelRatio, BUDGET.maxPixelRatio);
  let ratio = full;
  let lastDraw = -Infinity;
  let drewAt: number | null = null;
  let samples = 0;
  let total = 0;

  const apply = (next: number) => {
    ratio = next;
    renderer.setPixelRatio(ratio);
    onPixelRatio();
  };
  if (renderer.getPixelRatio() !== full) apply(full);

  return {
    tick(now) {
      if (drewAt !== null) {
        // Quanto è durato il fotogramma col disegno (fino al giro dopo).
        total += Math.min(now - drewAt, 250); // una pausa lunga (app in secondo piano) non conta troppo
        samples++;
        drewAt = null;
        if (samples >= SAMPLE) {
          const avg = total / samples;
          samples = 0;
          total = 0;
          if (avg > slow && ratio > BUDGET.minPixelRatio) {
            apply(Math.max(BUDGET.minPixelRatio, Math.round((ratio - 0.25) * 100) / 100));
          }
        }
      }
      return now - lastDraw >= minGap;
    },
    drawn(now) {
      lastDraw = now;
      drewAt = now;
    },
    reset() {
      samples = 0;
      total = 0;
      if (ratio !== full) apply(full);
    },
  };
}
