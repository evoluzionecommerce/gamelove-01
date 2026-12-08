// Il "palco": renderer, telecamera isometrica e luci. Quanto si vede della
// stanza (misura della finestra, zoom, spostamento) lo decide `view.ts`.
import * as THREE from 'three';
import { COLORS, ROOM_UNITS } from './constants';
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
}

export function createStage(container: HTMLElement): Stage {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, BUDGET.maxPixelRatio));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COLORS.background);

  // Camera ortografica = nessuna prospettiva. Messa sulla diagonale (1,1,1)
  // e puntata al centro dà la classica vista isometrica.
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  const distance = 20;
  camera.position.set(distance, distance, distance);
  camera.lookAt(0, 0.6, 0);

  addLights(scene);

  renderer.setSize(container.clientWidth, container.clientHeight);

  return { renderer, scene, camera };
}

function addLights(scene: THREE.Scene): void {
  // Luce "cielo/terra": illumina tutto in modo morbido, senza ombre.
  scene.add(new THREE.HemisphereLight(COLORS.skyLight, COLORS.groundLight, 1.55));

  // Luce calda tipo "sole del pomeriggio" che entra dal lato aperto della
  // stanza: fa ombre morbide (bordi sfumati) sul pavimento e sulle pareti.
  const sun = new THREE.DirectionalLight(COLORS.sunLight, 2.3);
  // Un po' di lato (non alle spalle della telecamera), così le ombre si vedono accanto ai mobili.
  sun.position.set(7, 9, 2.5);
  sun.castShadow = true;
  const mapSize = LIGHT_MODE ? 1024 : 2048;
  sun.shadow.mapSize.set(mapSize, mapSize);
  sun.shadow.radius = LIGHT_MODE ? 4 : 6; // sfumatura dei bordi dell'ombra
  sun.shadow.blurSamples = LIGHT_MODE ? 8 : 16;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  // La "scatola" dell'ombra abbraccia solo la stanza: ombre più nitide e dettagliate.
  const s = ROOM_UNITS * 0.78;
  sun.shadow.camera.left = -s;
  sun.shadow.camera.right = s;
  sun.shadow.camera.top = s;
  sun.shadow.camera.bottom = -s;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 30;
  scene.add(sun);

  // Una luce di riempimento leggera da sinistra, così il lato in ombra dei mobili non diventa grigio.
  const fill = new THREE.DirectionalLight(COLORS.fillLight, 0.6);
  fill.position.set(-3, 6, 9);
  scene.add(fill);
}
