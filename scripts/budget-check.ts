// Il controllo dei budget di leggerezza (le regole sono in CLAUDE.md, "Leggerezza").
// Gira con `npm run budget` (e dentro `npm run build`): costruisce ogni mobile in
// tante varianti, prende la più pesante e si ferma con un errore se supera il budget.
// Poi riempie una stanza di prova e conta i comandi di disegno.
import * as THREE from 'three';
import { BASES } from '../src/furniture/bases';
import { buildFurniture } from '../src/furniture/builder';
import { normalizeSpec } from '../src/furniture/spec';
import { PRESETS, IDEAS } from '../src/furniture/presets';
import { STYLE_IDS } from '../src/furniture/styles';
import type { FurnitureSpec } from '../src/furniture/types';
import { BUDGET } from '../src/budget';

interface Weight {
  meshes: number;
  triangles: number;
  /** Comandi di disegno: uno per pezzo visibile, più uno per l'ombra se la fa. */
  calls: number;
}

function weigh(root: THREE.Object3D): Weight {
  const w: Weight = { meshes: 0, triangles: 0, calls: 0 };
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || !o.visible) return;
    const g = o.geometry as THREE.BufferGeometry;
    w.meshes++;
    w.triangles += (g.index ? g.index.count : g.attributes.position.count) / 3;
    w.calls += o.castShadow ? 2 : 1;
  });
  return w;
}

function dispose(root: THREE.Object3D): void {
  root.traverse((o) => {
    if (o instanceof THREE.Mesh) o.geometry.dispose();
  });
}

/** Quanto del budget usa un mobile (1 = tutto): conta il limite più vicino. */
function load(w: Weight): number {
  return Math.max(w.meshes / BUDGET.meshesPerItem, w.triangles / BUDGET.trianglesPerItem);
}

function weighSpec(spec: FurnitureSpec): Weight {
  const model = buildFurniture(spec);
  const w = weigh(model);
  dispose(model);
  return w;
}

/**
 * La variante più pesante di una base: si parte dalle scelte di partenza e, slot
 * per slot, si tiene l'opzione che pesa di più (due giri, per ogni stile).
 */
function heaviest(baseId: string): { spec: FurnitureSpec; weight: Weight } {
  const base = BASES.find((b) => b.id === baseId)!;
  let best: { spec: FurnitureSpec; weight: Weight } | null = null;
  for (const style of STYLE_IDS) {
    const make = (options: Record<string, string>) => normalizeSpec({ base: baseId, style, options, colors: { fabric: 'rosa', frame: 'nocciola' } });
    let current = make({})!;
    let currentLoad = load(weighSpec(current));
    for (let pass = 0; pass < 2; pass++) {
      for (const slot of base.slots) {
        for (const opt of slot.options) {
          const spec = make({ ...current.options, [slot.id]: opt.id });
          if (!spec) continue;
          const weight = weighSpec(spec);
          if (!best || load(weight) > load(best.weight)) best = { spec, weight };
          if (load(weight) > currentLoad) {
            current = spec;
            currentLoad = load(weight);
          }
        }
      }
    }
  }
  return best!;
}

const problems: string[] = [];
const rows: string[] = [];
for (const base of BASES) {
  const { spec, weight } = heaviest(base.id);
  const over = weight.meshes > BUDGET.meshesPerItem || weight.triangles > BUDGET.trianglesPerItem;
  rows.push(`${over ? 'TROPPO' : 'ok    '} ${base.id.padEnd(14)} pezzi ${String(weight.meshes).padStart(3)}  triangoli ${String(Math.round(weight.triangles)).padStart(6)}`);
  if (over) problems.push(`${base.id}: ${weight.meshes} pezzi e ${Math.round(weight.triangles)} triangoli nella variante ${JSON.stringify(spec.options)} (${spec.style})`);
}
for (const p of [...PRESETS, ...IDEAS]) {
  const w = weighSpec(p.spec);
  if (w.meshes > BUDGET.meshesPerItem || w.triangles > BUDGET.trianglesPerItem) problems.push(`voce "${p.name}": ${w.meshes} pezzi, ${Math.round(w.triangles)} triangoli`);
}

// La stanza piena di prova: le voci del catalogo a pavimento e a parete, a giro,
// fino a `BUDGET.testRoomItems` mobili. Più la stanza vuota (pavimento, pareti, griglia).
const ROOM_BASE_CALLS = 20;
let roomCalls = ROOM_BASE_CALLS;
let roomTriangles = 0;
for (let i = 0; i < BUDGET.testRoomItems; i++) {
  const w = weighSpec(PRESETS[i % PRESETS.length].spec);
  roomCalls += w.calls;
  roomTriangles += w.triangles;
}
if (roomCalls > BUDGET.callsTestRoom) problems.push(`stanza di prova con ${BUDGET.testRoomItems} mobili: ${roomCalls} comandi di disegno (budget ${BUDGET.callsTestRoom})`);
if (roomTriangles > BUDGET.trianglesTestRoom) problems.push(`stanza di prova con ${BUDGET.testRoomItems} mobili: ${Math.round(roomTriangles)} triangoli (budget ${BUDGET.trianglesTestRoom})`);

console.log(rows.join('\n'));
console.log(`\nStanza di prova: ${BUDGET.testRoomItems} mobili, ${roomCalls} comandi per disegno (budget ${BUDGET.callsTestRoom}), ${Math.round(roomTriangles / 1000)}k triangoli`);
console.log(`Budget per mobile: ${BUDGET.meshesPerItem} pezzi, ${BUDGET.trianglesPerItem} triangoli`);
if (problems.length) {
  console.error('\nBudget di leggerezza superato (vedi CLAUDE.md, "Leggerezza"):\n- ' + problems.join('\n- '));
  process.exitCode = 1;
} else {
  console.log('\nBudget di leggerezza rispettato.');
}
