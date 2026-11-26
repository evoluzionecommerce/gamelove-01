// Punto di partenza: monta il palco, aggiunge la stanza e avvia il ciclo di disegno.
import './style.css';
import { createStage } from './scene';
import { createRoom } from './room';

const container = document.querySelector<HTMLDivElement>('#app');
if (!container) throw new Error('Manca il contenitore #app in index.html');

const { renderer, scene, camera } = createStage(container);
const room = createRoom();
scene.add(room.group);

// Ciclo di disegno: ridisegna la scena a ogni fotogramma.
// Dalla Fase 1 qui dentro aggiorneremo anche l'evidenziazione della cella.
renderer.setAnimationLoop(() => {
  renderer.render(scene, camera);
});
