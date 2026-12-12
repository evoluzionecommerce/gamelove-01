// Il controllo delle richieste di uno scenario: legge il documento stanza
// (solo dati) e dice quali richieste sono rispettate e quante stelle valgono.
// Si chiama solo quando la stanza cambia (mai a ogni fotogramma).
//
// I passaggi: una persona è un quadrato di 50 x 50 cm (5 x 5 celle) che
// cammina dalla porta. Un mobile "si raggiunge" se la persona riesce ad
// arrivargli accanto. Tappeti e cose appese al muro non fermano nessuno.
import { roomD, roomW } from '../constants';
import { placedFootprint, type Cell } from '../grid';
import { findBase } from '../furniture/bases';
import type { FurnitureSpec } from '../furniture/types';
import type { RoomDoc } from '../roomDoc';
import { euro, priceOf } from './prices';
import type { Match, Need, Scenario } from './scenarios';

export interface Check {
  label: string;
  ok: boolean;
  /** Una spiegazione breve (es. "Non si arriva a: Letto"). */
  detail?: string;
}

export interface Evaluation {
  /** Quanto costano i mobili nella stanza (il Deposito non si paga). */
  spent: number;
  needs: Check[];
  bonus: Check[];
  /** 0 = non si può ancora consegnare; 1-3 alla consegna. */
  stars: number;
}

/** Larghezza della persona che cammina, in celle (50 cm). */
const PERSON = 5;
/** Le basi che non serve raggiungere (decorazioni che stanno bene anche in un angolo). */
const NO_REACH = new Set(['pianta', 'lampada', 'tappeto', 'robot', 'casse', 'appendiabiti']);

export function evaluate(s: Scenario, doc: RoomDoc): Evaluation {
  const spent = doc.items.reduce((sum, it) => sum + priceOf(it), 0);
  const needs: Check[] = s.needs.map((n) => checkNeed(n, doc, spent));
  needs.push(checkNeed({ kind: 'budget', label: `Spendi al massimo ${euro(s.budget)}`, max: s.budget }, doc, spent));
  needs.push(checkReach(doc));
  const bonus = s.bonus.map((n) => checkNeed(n, doc, spent));
  const stars = needs.every((c) => c.ok) ? 1 + bonus.filter((c) => c.ok).length : 0;
  return { spent, needs, bonus, stars };
}

function matches(spec: FurnitureSpec, m: Match): boolean {
  if (spec.base !== m.base) return false;
  if (m.hue && spec.colors.fabric.split('~')[0] !== m.hue) return false;
  return Object.entries(m.options ?? {}).every(([slot, ok]) => ok.includes(spec.options[slot]));
}

function checkNeed(n: Need, doc: RoomDoc, spent: number): Check {
  if (n.kind === 'budget') {
    const ok = spent <= n.max;
    return { label: n.label, ok, detail: ok ? `Spesi ${euro(spent)}` : `Spesi ${euro(spent)}: ${euro(spent - n.max)} di troppo` };
  }
  const min = n.min ?? 1;
  const count = doc.items.filter((it) => n.any.some((m) => matches(it, m))).length;
  return { label: n.label, ok: count >= min, detail: min > 1 ? `${Math.min(count, min)} di ${min}` : undefined };
}

/**
 * "Dalla porta si arriva a ogni mobile": la persona parte dal pavimento
 * davanti a una porta e cammina dove c'è almeno 50 cm di spazio.
 */
function checkReach(doc: RoomDoc): Check {
  const label = 'Dalla porta si arriva a ogni mobile (passaggi di almeno 50 cm)';
  const W = roomW();
  const D = roomD();
  const blocked = new Uint8Array(W * D);
  const doorCells: Cell[] = [];
  const targets: { name: string; cells: Cell[] }[] = [];
  for (const it of doc.items) {
    const base = findBase(it.base);
    if (!base) continue;
    const cells = placedFootprint(it, it.rotation, { x: it.x, z: it.z }).cells;
    if (it.base === 'porta') doorCells.push(...cells.filter((c) => !c.wall));
    if (base.wall || base.layer) continue; // appesi al muro o tappeti: ci si cammina sopra o sotto
    for (const c of cells) if (c.x >= 0 && c.z >= 0 && c.x < W && c.z < D) blocked[c.z * W + c.x] = 1;
    if (!NO_REACH.has(it.base)) targets.push({ name: base.name, cells });
  }
  if (doorCells.length === 0) return { label, ok: false, detail: 'Manca la porta' };

  // Somme cumulate: in un attimo si sa se un quadrato 5 x 5 è tutto libero.
  const S = new Int32Array((W + 1) * (D + 1));
  for (let z = 0; z < D; z++) {
    for (let x = 0; x < W; x++) {
      S[(z + 1) * (W + 1) + x + 1] = blocked[z * W + x] + S[z * (W + 1) + x + 1] + S[(z + 1) * (W + 1) + x] - S[z * (W + 1) + x];
    }
  }
  const r = Math.floor(PERSON / 2);
  /** La persona può stare con il centro in (x, z)? */
  const fits = (x: number, z: number) => {
    const x0 = x - r;
    const z0 = z - r;
    const x1 = x0 + PERSON;
    const z1 = z0 + PERSON;
    if (x0 < 0 || z0 < 0 || x1 > W || z1 > D) return false;
    return S[z1 * (W + 1) + x1] - S[z0 * (W + 1) + x1] - S[z1 * (W + 1) + x0] + S[z0 * (W + 1) + x0] === 0;
  };

  // Si cammina a passi di 10 cm partendo dal pavimento davanti alla porta.
  const reached = new Uint8Array(W * D);
  const queue: number[] = [];
  for (const c of doorCells) {
    if (fits(c.x, c.z) && !reached[c.z * W + c.x]) {
      reached[c.z * W + c.x] = 1;
      queue.push(c.z * W + c.x);
    }
  }
  for (let i = 0; i < queue.length; i++) {
    const x = queue[i] % W;
    const z = (queue[i] - x) / W;
    for (const [nx, nz] of [
      [x + 1, z],
      [x - 1, z],
      [x, z + 1],
      [x, z - 1],
    ]) {
      if (nx < 0 || nz < 0 || nx >= W || nz >= D || reached[nz * W + nx] || !fits(nx, nz)) continue;
      reached[nz * W + nx] = 1;
      queue.push(nz * W + nx);
    }
  }
  if (queue.length === 0) return { label, ok: false, detail: 'Davanti alla porta non c’è spazio per entrare' };

  // Un mobile si raggiunge se la persona gli arriva accanto (a 10 cm dal suo corpo).
  const near = r + 1;
  const touched = (cells: Cell[]) =>
    cells.some((c) => {
      for (let dz = -near; dz <= near; dz++) {
        for (let dx = -near; dx <= near; dx++) {
          const x = c.x + dx;
          const z = c.z + dz;
          if (x >= 0 && z >= 0 && x < W && z < D && reached[z * W + x]) return true;
        }
      }
      return false;
    });
  const missing = targets.filter((t) => !touched(t.cells)).map((t) => t.name);
  if (missing.length === 0) return { label, ok: true };
  const names = [...new Set(missing)];
  return { label, ok: false, detail: `Non si arriva a: ${names.join(', ')}` };
}
