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
  // Se la base non ha messo i suoi veli d'ombra, uno sotto tutto l'ingombro.
  if (kit.shadows === 0) kit.shadow(width, depth);
  const group = new THREE.Group();
  group.add(...kit.parts);
  return group;
}
