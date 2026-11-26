// Punto di partenza: monta il palco, aggiunge la stanza e avvia il ciclo di disegno.
import './style.css';
import * as THREE from 'three';
import { createStage } from './scene';
import { createRoom } from './room';
import { Grid } from './grid';
import { createPlacement } from './placement';
import { MOD, confirmDialog, createMemoryBar, createUI } from './ui';
import { emptyRoomDoc, isPristine } from './roomDoc';
import { History } from './history';
import { createAutosave, loadRoom } from './storage';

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

// ---------- Memoria: salvataggio automatico e annulla/ripeti ----------

// La stanza salvata l'ultima volta (se c'è e si legge bene) torna com'era.
const saved = loadRoom();
if (saved) placement.applyDoc(saved);

const history = new History(grid.toDoc());
const memoryBar = createMemoryBar({ undo, redo, newRoom });
const autosave = createAutosave(() => memoryBar.flashSaved());
memoryBar.update(false, false);

/** Dopo ogni cambiamento: un passo nella cronologia e un salvataggio (con calma). */
function remember(): void {
  const doc = grid.toDoc();
  if (!history.record(doc)) return;
  autosave.schedule(doc);
  memoryBar.update(history.canUndo, history.canRedo);
}

function undo(): void {
  // A metà di uno spostamento, "annulla" vuol dire: rimettilo dov'era.
  if (placement.putBackMoving()) return;
  const doc = history.undo();
  if (!doc) return;
  placement.applyDoc(doc);
  autosave.schedule(doc);
  memoryBar.update(history.canUndo, history.canRedo);
}

function redo(): void {
  const doc = history.redo();
  if (!doc) return;
  placement.applyDoc(doc);
  autosave.schedule(doc);
  memoryBar.update(history.canUndo, history.canRedo);
}

async function newRoom(): Promise<void> {
  if (isPristine(grid.toDoc())) return; // è già vuota
  const ok = await confirmDialog({
    title: 'Ricominciare da capo?',
    text: `La stanza si svuota e torna ai colori di partenza. Se cambi idea, ${MOD}+Z la riporta indietro.`,
    yes: 'Nuova stanza',
    no: 'Tengo questa',
  });
  if (!ok) return;
  placement.applyDoc(emptyRoomDoc());
  remember();
}

placement.onRoomChange(remember);

// Ctrl+Z annulla, Ctrl+Shift+Z (o Ctrl+Y) ripete. Su Mac anche con Cmd.
window.addEventListener('keydown', (event) => {
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
  const key = event.key.toLowerCase();
  if (key === 'z') {
    event.preventDefault();
    if (event.shiftKey) redo();
    else undo();
  } else if (key === 'y') {
    event.preventDefault();
    redo();
  }
});

// Ciclo di disegno: aggiorna le animazioni e ridisegna la scena a ogni fotogramma.
const timer = new THREE.Timer();
renderer.setAnimationLoop((time) => {
  timer.update(time);
  placement.update(timer.getDelta());
  renderer.render(scene, camera);
});
