// Il "palco": renderer, telecamera isometrica, luci e ridimensionamento finestra.
import * as THREE from 'three';
import { COLORS, GRID_SIZE } from './constants';

/** Quanto mondo 3D si vede in verticale: più alto = stanza più piccola a schermo. */
const VIEW_HEIGHT = GRID_SIZE * 1.45;

export interface Stage {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.OrthographicCamera;
}

export function createStage(container: HTMLElement): Stage {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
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

  const resize = () => {
    const w = container.clientWidth;
    const h = container.clientHeight;
    const aspect = w / h;
    camera.left = (-VIEW_HEIGHT * aspect) / 2;
    camera.right = (VIEW_HEIGHT * aspect) / 2;
    camera.top = VIEW_HEIGHT / 2;
    camera.bottom = -VIEW_HEIGHT / 2;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  resize();
  window.addEventListener('resize', resize);

  return { renderer, scene, camera };
}

function addLights(scene: THREE.Scene): void {
  // Luce "cielo/terra": illumina tutto in modo morbido, senza ombre.
  scene.add(new THREE.HemisphereLight(COLORS.skyLight, COLORS.groundLight, 2.2));

  // Luce tipo "sole" che entra dal lato aperto della stanza e fa ombre leggere.
  const sun = new THREE.DirectionalLight(COLORS.sunLight, 1.4);
  sun.position.set(6, 10, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 4;
  sun.shadow.bias = -0.0005;
  const s = GRID_SIZE;
  sun.shadow.camera.left = -s;
  sun.shadow.camera.right = s;
  sun.shadow.camera.top = s;
  sun.shadow.camera.bottom = -s;
  scene.add(sun);
}
