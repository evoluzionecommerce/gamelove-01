// Il costruttore generico: da "base + scelte + stile + 2 colori" al gruppo 3D.
// Non sa nulla di letti o divani: chiede alla base di costruirsi passandole
// la cassetta degli attrezzi, le regole dello stile e le tonalità dei colori.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { tonesOf } from '../palette';
import { Kit } from './kit';
import { baseOf, footprintOf } from './spec';
import { STYLES } from './styles';
import type { FurnitureSpec } from './types';

/** Costruisce il modello di un mobile. Restituisce un gruppo nuovo (materiali propri). */
export function buildFurniture(spec: FurnitureSpec): THREE.Group {
  const base = baseOf(spec);
  const { width, depth } = footprintOf(spec);
  const kit = new Kit();
  base.build({
    kit,
    style: STYLES[spec.style],
    fabric: tonesOf(spec.colors.fabric),
    frame: tonesOf(spec.colors.frame),
    options: spec.options,
    width,
    depth,
  });
  // Se la base non ha messo i suoi veli d'ombra, uno sotto tutto l'ingombro
  // (non per gli elementi a parete, che stanno sul muro, né per il tappeto,
  // che è già lui il pavimento).
  if (kit.shadows === 0 && !base.wall && !base.layer) {
    // Il velo segue il mobile vero (non le celle): gli oggetti piccoli e quasi
    // quadrati (lampada, pouf, pianta, sedia) hanno un'ombra tonda e raccolta.
    const box = new THREE.Box3();
    for (const p of kit.parts) box.expandByObject(p);
    const w = Math.min(box.max.x - box.min.x, width);
    const d = Math.min(box.max.z - box.min.z, depth);
    const round = Math.max(w, d) <= 1 && Math.abs(w - d) < 0.2 * Math.max(w, d);
    kit.shadow(w, d, (box.min.x + box.max.x) / 2, (box.min.z + box.max.z) / 2, round);
  }
  const group = new THREE.Group();
  group.add(...kit.parts);
  mergeParts(group);
  return group;
}

/**
 * Leggerezza (vedi CLAUDE.md): i pezzi "normali" dello stesso colore diventano
 * un pezzo solo. A schermo non cambia niente, ma la scheda video riceve un
 * comando per colore invece di uno per pezzo (un divano passa da ~20 a ~6).
 * Restano a sé i pezzi speciali: veli d'ombra, luci finte, vetri, pezzi che
 * brillano con un materiale tutto loro (finiscono comunque insieme se lo condividono).
 */
function mergeParts(root: THREE.Group): void {
  root.updateMatrixWorld(true);
  const byMaterial = new Map<THREE.Material, THREE.Mesh[]>();
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || Array.isArray(o.material)) return;
    const plain =
      o.castShadow &&
      o.receiveShadow &&
      o.name === '' &&
      o.renderOrder === 0 &&
      o.raycast === THREE.Mesh.prototype.raycast &&
      Object.keys(o.userData).length === 0 &&
      !o.material.transparent;
    if (!plain) return;
    const list = byMaterial.get(o.material) ?? [];
    list.push(o);
    byMaterial.set(o.material, list);
  });
  for (const [material, meshes] of byMaterial) {
    if (meshes.length < 2) continue;
    const indexed = meshes.every((m) => m.geometry.index !== null);
    const geos = meshes.map((m) => {
      let g = m.geometry.clone().applyMatrix4(m.matrixWorld);
      if (!indexed && g.index) g = g.toNonIndexed();
      for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
      if (!g.attributes.normal) g.computeVertexNormals();
      return g;
    });
    const merged = mergeGeometries(geos);
    for (const g of geos) g.dispose();
    if (!merged) continue; // pezzi incompatibili: restano separati
    for (const m of meshes) {
      m.removeFromParent();
      m.geometry.dispose();
    }
    const mesh = new THREE.Mesh(merged, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
  // I gruppi rimasti vuoti (ante, schienali raccolti) non servono più.
  for (;;) {
    const empty: THREE.Object3D[] = [];
    root.traverse((o) => {
      if (o !== root && !(o instanceof THREE.Mesh) && o.children.length === 0) empty.push(o);
    });
    if (empty.length === 0) break;
    for (const o of empty) o.removeFromParent();
  }
}

/**
 * L'ingombro di un mobile nel mondo, senza le parti "di contorno" che non sono
 * il mobile (es. la luce della finestra sul pavimento, `userData.noBounds`).
 */
export function furnitureBounds(model: THREE.Object3D): THREE.Box3 {
  model.updateWorldMatrix(true, true);
  const box = new THREE.Box3();
  model.traverse((o) => {
    if (o.userData.noBounds) return;
    if (o instanceof THREE.Mesh && !isInsideNoBounds(o, model)) box.expandByObject(o, false);
  });
  return box;
}

function isInsideNoBounds(o: THREE.Object3D, root: THREE.Object3D): boolean {
  for (let p: THREE.Object3D | null = o; p && p !== root; p = p.parent) if (p.userData.noBounds) return true;
  return false;
}
