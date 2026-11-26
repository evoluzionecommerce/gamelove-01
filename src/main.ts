// Punto di partenza: monta il palco, aggiunge la stanza e avvia il ciclo di disegno.
import './style.css';
import * as THREE from 'three';
import { createStage } from './scene';
import { createRoom } from './room';
import { Grid } from './grid';
import { createPlacement } from './placement';
import { createUI } from './ui';

const container = document.querySelector<HTMLDivElement>('#app');
if (!container) throw new Error('Manca il contenitore #app in index.html');

const { renderer, scene, camera } = createStage(container);
const room = createRoom();
scene.add(room.group);

// Lo stato della griglia (solo dati) e l'interazione col mouse che lo usa.
const grid = new Grid();
const placement = createPlacement({
  scene,
  camera,
  canvas: renderer.domElement,
  floor: room.floor,
  grid,
});

// Barra del catalogo e istruzioni a schermo.
createUI(placement);

// Ciclo di disegno: aggiorna le animazioni e ridisegna la scena a ogni fotogramma.
const timer = new THREE.Timer();
renderer.setAnimationLoop((time) => {
  timer.update(time);
  placement.update(timer.getDelta());
  renderer.render(scene, camera);
});
