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

// Lo stato della stanza (solo dati: mobili e colori) e la sua grafica.
const grid = new Grid();
const room = createRoom({
  floor: grid.surfaceColor('floor'),
  wallLeft: grid.surfaceColor('wallLeft'),
  wallRight: grid.surfaceColor('wallRight'),
});
scene.add(room.group);

// L'interazione col mouse che legge e modifica lo stato.
const placement = createPlacement({
  scene,
  camera,
  canvas: renderer.domElement,
  room,
  grid,
});

// Barra del catalogo, tavolozza dei colori e istruzioni a schermo.
createUI(placement);

// Ciclo di disegno: aggiorna le animazioni e ridisegna la scena a ogni fotogramma.
const timer = new THREE.Timer();
renderer.setAnimationLoop((time) => {
  timer.update(time);
  placement.update(timer.getDelta());
  renderer.render(scene, camera);
});
