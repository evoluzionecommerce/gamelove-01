// Il costruttore generico: da "base + scelte + stile + 2 colori" al gruppo 3D.
// Non sa nulla di letti o divani: chiede alla base di costruirsi passandole
// la cassetta degli attrezzi, le regole dello stile e le tonalità dei colori.
import * as THREE from 'three';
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
  if (kit.shadows === 0 && !base.wall && !base.layer) kit.shadow(width, depth);
  const group = new THREE.Group();
  group.add(...kit.parts);
  return group;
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
