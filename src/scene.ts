// Il "palco": renderer, telecamera isometrica e luci. Quanto si vede della
// stanza (misura della finestra, zoom, spostamento) lo decide `view.ts`.
import * as THREE from 'three';
import { COLORS } from './constants';
import { BUDGET } from './budget';

/**
 * Schermo piccolo o col dito (telefoni, tablet): ombre un po' più leggere,
 * così il gioco resta fluido anche su schede video meno potenti.
 */
export const LIGHT_MODE =
  window.matchMedia('(pointer: coarse)').matches || Math.min(window.screen.width, window.screen.height) < 600;

export interface Stage {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.OrthographicCamera;
  /** Il sole e la luce di riempimento: girano con la vista (view.ts), così ogni lato si vede uguale. */
  lights: THREE.Group;
}

export function createStage(container: HTMLElement): Stage {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, BUDGET.maxPixelRatio));
  // Niente ombre proiettate (scelta di Alessio, 2026-12-08): sotto ogni mobile
  // c'è solo un velo d'ombra leggero e sfumato (kit.ts). Più pulito e più leggero.
  renderer.shadowMap.enabled = false;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COLORS.background);

  // Camera ortografica = nessuna prospettiva. Messa sulla diagonale (1,1,1)
  // e puntata al centro dà la classica vista isometrica.
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  const distance = 20;
  camera.position.set(distance, distance, distance);
  camera.lookAt(0, 0.6, 0);

  const lights = addLights(scene);

  renderer.setSize(container.clientWidth, container.clientHeight);

  return { renderer, scene, camera, lights };
}

function addLights(scene: THREE.Scene): THREE.Group {
  // Luce "cielo/terra": illumina tutto in modo morbido, senza ombre.
  scene.add(new THREE.HemisphereLight(COLORS.skyLight, COLORS.groundLight, 1.55));

  // Luce calda tipo "sole del pomeriggio" che entra dal lato aperto della
  // stanza: dà il chiaroscuro ai lati dei mobili (niente ombre proiettate).
  const sun = new THREE.DirectionalLight(COLORS.sunLight, 2.3);
  sun.position.set(7, 9, 2.5);
  // Sole e riempimento girano insieme alla vista: stanno in un gruppo.
  const turning = new THREE.Group();
  turning.add(sun, sun.target);
  scene.add(turning);

  // Una luce di riempimento leggera da sinistra, così il lato in ombra dei mobili non diventa grigio.
  const fill = new THREE.DirectionalLight(COLORS.fillLight, 0.6);
  fill.position.set(-3, 6, 9);
  turning.add(fill, fill.target);
  return turning;
}
