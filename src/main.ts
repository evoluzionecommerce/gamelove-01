// Punto di partenza: monta il palco, aggiunge la stanza e avvia il ciclo di disegno.
import './style.css';
import * as THREE from 'three';
import { createStage } from './scene';
import { createView } from './view';
import { createLook } from './look';
import { createRoom } from './room';
import { Grid, SURFACES, resizeDoc, type RoomColors } from './grid';
import { createPlacement } from './placement';
import { confirmDialog, createMemoryBar, createUI } from './ui';
import { emptyRoomDoc, isPristine, type RoomDoc } from './roomDoc';
import { History } from './history';
import { KEY as FREE_KEY, createAutosave, loadRoom, scenarioKey } from './storage';
import { DEFAULT_ROOM_CELLS } from './constants';
import { findScenario, saveStars, scenarioStartDoc, type Scenario } from './scenarios/scenarios';
import { evaluate } from './scenarios/evaluate';
import { createModeScreen, showDelivery } from './scenarios/scenarioUI';
import { createRedrawGate } from './redraw';
import { createPerfMeter, PERF_ON } from './perf';
import { createQuality } from './quality';
import { backWalls, onViewQuarter } from './orbit';
import { WALL_SIDES, doorOpenings } from './walls';

const container = document.querySelector<HTMLDivElement>('#app');
if (!container) throw new Error('Manca il contenitore #app in index.html');

const { renderer, scene, camera, lights } = createStage(container);
const redraw = createRedrawGate(renderer, scene);
// Tetto di fps e nitidezza che si adatta (quality.ts, limiti in budget.ts).
const quality = createQuality(renderer, () => redraw.invalidate());
// Quanto si vede della stanza: entra sempre intera, poi zoom e spostamento coi gesti.
const view = createView(camera, container, lights);

// Modo "Guarda" (prova): telecamera bassa con la prospettiva. Tornando a costruire
// la stanza si risistema nello spazio libero (le barre tornano visibili).
const look = createLook(container, () => requestAnimationFrame(onResize));

// Lo stato della stanza (solo dati: mobili e colori) e la sua grafica.
const grid = new Grid();
const room = createRoom(Object.fromEntries(SURFACES.map((s) => [s, grid.surfaceColor(s)])) as RoomColors);
scene.add(room.group);

// L'interazione col mouse che legge e modifica lo stato.
const placement = createPlacement({
  scene,
  camera,
  canvas: renderer.domElement,
  room,
  grid,
  view,
});

// Barra del catalogo, tavolozza dei colori, barra di icone, pannello e istruzioni.
const ui = createUI(
  placement,
  renderer.domElement,
  { resize: resizeRoom, end: endResize, newRoom: () => void newRoom(), menu: () => openMenu() },
  { deliver: () => void deliver(), restart: () => void newRoom(), menu: () => openMenu() },
);

// Lo spazio libero per la stanza: lo schermo meno le barre dell'interfaccia.
ui.onLayout(() => view.setInsets(ui.insets()));
let lastWidth = container.clientWidth;
const onResize = () => {
  redraw.invalidate(); // cambiare misura svuota il disegno: va rifatto
  // Cambia la larghezza (es. il telefono si gira): si riprova con la nitidezza piena.
  if (container.clientWidth !== lastWidth) quality.reset();
  lastWidth = container.clientWidth;
  renderer.setSize(container.clientWidth, container.clientHeight);
  view.resize();
  view.setInsets(ui.insets());
  look.resize();
};
window.addEventListener('resize', onResize);

// ---------- Memoria: salvataggio automatico e annulla/ripeti ----------

// ---------- Modalità: libera (la stanza di sempre) o uno scenario ----------
// Ogni modalità ha la sua stanza salvata: la libera quella di sempre, ogni
// scenario la sua. All'avvio si riapre l'ultima, sotto la schermata di scelta.
const MODE_KEY = 'gamelove-01:modalita';
/** Lo scenario in corso (null = modalità libera). */
let scenario: Scenario | null = null;
try {
  scenario = findScenario(localStorage.getItem(MODE_KEY) ?? '') ?? null;
} catch {
  // niente memoria del browser: si parte dalla libera
}
const roomKey = () => (scenario ? scenarioKey(scenario.id) : FREE_KEY);
/** La stanza da cui si parte quando non c'è niente di salvato. */
function startDoc(): RoomDoc {
  if (scenario) return scenarioStartDoc(scenario);
  return { ...emptyRoomDoc(), width: DEFAULT_ROOM_CELLS, depth: DEFAULT_ROOM_CELLS };
}

// La stanza salvata l'ultima volta (se c'è e si legge bene) torna com'era.
placement.applyDoc(loadRoom(roomKey()) ?? startDoc());

let history = new History(grid.toDoc());

// ---------- Quattro muri: i due davanti sono bassi, con un varco dove c'è una porta ----------
/** Il verso del giro che fa girare la stanza a sinistra o a destra sullo schermo. */
const TURN_LEFT = -1;
const TURN_RIGHT = 1;
function updateWalls(): void {
  const back = backWalls();
  room.setCutaway(
    WALL_SIDES.filter((side) => !back.includes(side)),
    doorOpenings(grid.allItems()),
  );
}
updateWalls();
onViewQuarter(updateWalls);
const memoryBar = createMemoryBar({
  undo,
  redo,
  newRoom,
  center: () => view.center(),
  zoomIn: () => view.zoomBy(1.4),
  zoomOut: () => view.zoomBy(1 / 1.4),
  turnLeft: () => view.turn(TURN_LEFT),
  turnRight: () => view.turn(TURN_RIGHT),
  roomSize: () => ui.toggleRoomSize(),
  menu: () => openMenu(),
  brief: () => {
    if (ui.brief.shown()) ui.brief.close();
    else ui.brief.open();
  },
  look: () => {
    // Si guarda a mani libere: quello che hai in mano torna giù, niente selezione.
    placement.putBackMoving();
    placement.cancel();
    placement.deselect();
    look.enter();
  },
});
const autosave = createAutosave(() => memoryBar.flashSaved(), roomKey);
memoryBar.update(false, false);
onResize(); // ora che tutte le barre ci sono, la stanza si sistema nello spazio libero

/** Dopo ogni cambiamento: un passo nella cronologia e un salvataggio (con calma). */
function remember(): void {
  endResize();
  updateWalls();
  const doc = grid.toDoc();
  if (!history.record(doc)) return;
  checkBrief(doc);
  autosave.schedule(doc);
  memoryBar.update(history.canUndo, history.canRedo);
}

function undo(): void {
  // A metà di uno spostamento, "annulla" vuol dire: rimettilo dov'era.
  if (placement.putBackMoving()) return;
  endResize();
  const doc = history.undo();
  if (!doc) return;
  placement.applyDoc(doc);
  updateWalls();
  checkBrief(grid.toDoc());
  autosave.schedule(doc);
  memoryBar.update(history.canUndo, history.canRedo);
}

function redo(): void {
  endResize();
  const doc = history.redo();
  if (!doc) return;
  placement.applyDoc(doc);
  updateWalls();
  checkBrief(grid.toDoc());
  autosave.schedule(doc);
  memoryBar.update(history.canUndo, history.canRedo);
}

async function newRoom(): Promise<void> {
  if (scenario) {
    // Negli Scenari si ricomincia dalla stanza del cliente (porta e finestra al loro posto).
    const start = scenarioStartDoc(scenario);
    const now = grid.toDoc();
    if (now.items.length === start.items.length && now.storage.length === 0 && isPristine({ ...now, items: [] })) return;
    const ok = await confirmDialog({
      title: 'Ricominciare lo scenario?',
      text: 'La stanza torna vuota come all’inizio, con la porta e la finestra al loro posto. Se cambi idea, Annulla la riporta indietro.',
      yes: 'Ricomincia',
      no: 'Tengo questa',
    });
    if (!ok) return;
    ui.brief.close();
    placement.applyDoc(start);
    remember();
    return;
  }
  if (isPristine(grid.toDoc())) return; // è già vuota
  const ok = await confirmDialog({
    title: 'Ricominciare da capo?',
    text: 'La stanza e il Deposito si svuotano e i colori tornano quelli di partenza. Se cambi idea, Annulla la riporta indietro.',
    yes: 'Nuova stanza',
    no: 'Tengo questa',
  });
  if (!ok) return;
  placement.applyDoc(emptyRoomDoc());
  remember();
}

// ---------- Scenari: incarico, controllo delle richieste e consegna ----------

/** Ricontrolla le richieste del cliente sulla stanza di adesso (solo negli Scenari). */
function checkBrief(doc: RoomDoc): void {
  if (!scenario) return;
  const e = evaluate(scenario, doc);
  ui.brief.update(e);
  const done = e.needs.filter((c) => c.ok).length;
  const badge = `${done}/${e.needs.length}`;
  ui.setScenarioMode(true, badge);
  memoryBar.setBriefBadge(badge);
}

async function deliver(): Promise<void> {
  if (!scenario) return;
  placement.putBackMoving();
  placement.cancel();
  const e = evaluate(scenario, grid.toDoc());
  const record = e.stars > 0 && saveStars(scenario.id, e.stars);
  const answer = await showDelivery(scenario, e, record);
  if (answer === 'menu') openMenu();
}

/** Passa a un'altra modalità: si salva quella di adesso e si apre la stanza dell'altra. */
function switchMode(next: Scenario | null): void {
  modeScreen.hide();
  if (next?.id === scenario?.id) return;
  placement.putBackMoving();
  placement.cancel();
  placement.deselect();
  endResize();
  autosave.flush();
  scenario = next;
  try {
    localStorage.setItem(MODE_KEY, next ? next.id : 'libera');
  } catch {
    // pazienza
  }
  applyMode();
  placement.applyDoc(loadRoom(roomKey()) ?? startDoc());
  updateWalls();
  history = new History(grid.toDoc());
  memoryBar.update(false, false);
  checkBrief(grid.toDoc());
  view.center();
  // Si comincia leggendo cosa chiede il cliente.
  if (next) ui.brief.open();
}

/** Interfaccia della modalità: pulsanti "Incarico" o "Stanza", prezzi nel catalogo. */
function applyMode(): void {
  ui.brief.setScenario(scenario);
  ui.setScenarioMode(!!scenario);
  memoryBar.setScenario(!!scenario);
}

function openMenu(): void {
  placement.putBackMoving();
  placement.cancel();
  placement.deselect();
  ui.brief.close();
  modeScreen.show(scenario ? scenario.id : null);
}

const modeScreen = createModeScreen({
  free: () => switchMode(null),
  scenario: (id) => switchMode(findScenario(id) ?? null),
});
applyMode();
checkBrief(grid.toDoc());
modeScreen.show(scenario ? scenario.id : null);

placement.onRoomChange(remember);

// ---------- Misure della stanza (pannello in ui.ts) ----------
// Una serie di + e − (o di misure scritte) parte sempre dalla stanza com'era
// all'inizio della serie: se un mobile non entra va nel Deposito, ma
// allargando di nuovo torna al suo posto. Per annulla la serie è un passo solo.
let resizeBase: RoomDoc | null = null;
let resizeRecorded = false;

function resizeRoom(width: number, depth: number): number {
  if (!resizeBase) {
    placement.putBackMoving();
    placement.cancel();
    placement.deselect();
    resizeBase = grid.toDoc();
    resizeRecorded = false;
  }
  const { doc, stored } = resizeDoc(resizeBase, width, depth);
  placement.applyDoc(doc);
  updateWalls();
  const now = grid.toDoc();
  if (!resizeRecorded) resizeRecorded = history.record(now);
  else if (history.amend(now) === 'erased') resizeRecorded = false;
  autosave.schedule(now);
  memoryBar.update(history.canUndo, history.canRedo);
  return stored;
}

function endResize(): void {
  resizeBase = null;
  resizeRecorded = false;
}

// Q e W girano la stanza (come i pulsanti nella barra della vista).
window.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.repeat || look.active) return;
  const t = event.target as HTMLElement | null;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
  const key = event.key.toLowerCase();
  if (key === 'q') view.turn(TURN_LEFT);
  else if (key === 'w') view.turn(TURN_RIGHT);
});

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

// In Modifica la vista si avvicina al mobile (e lo segue se cambia forma o si passa
// a un altro mobile); chiuso il pannello torna com'era. Zoom e spostamento a mano
// restano liberi: si rifà il focus solo quando il mobile cambia.
let editing = false;
placement.onChange((state) => (editing = !!state.editing));
let focusKey = '';
function followEditing(): void {
  const box = editing ? placement.selectionBox() : null;
  if (!box) {
    if (focusKey) view.unfocus();
    focusKey = '';
    return;
  }
  const r = (n: number) => Math.round(n * 10);
  const key = [box.min.x, box.min.y, box.min.z, box.max.x, box.max.y, box.max.z].map(r).join(',');
  if (key !== focusKey) view.focus(box);
  focusKey = key;
}

// Ciclo di disegno: aggiorna le animazioni a ogni fotogramma, ma ridisegna la
// scena solo se qualcosa è cambiato (redraw.ts): da fermo il telefono riposa.
const timer = new THREE.Timer();
const perf = PERF_ON ? createPerfMeter(renderer, scene) : null;
let mayDraw = true;
function draw(cam: THREE.Camera): void {
  // Prima il tetto di fps: se si salta il giro, la scena non viene confrontata
  // e il cambiamento si disegna al giro dopo.
  if (!mayDraw || !redraw.check(cam)) return;
  const shadow = renderer.shadowMap.needsUpdate;
  const start = performance.now();
  renderer.render(scene, cam);
  quality.drawn(start);
  perf?.drawn(performance.now() - start, shadow);
}
renderer.setAnimationLoop((time) => {
  timer.update(time);
  mayDraw = quality.tick(performance.now());
  const dt = timer.getDelta();
  if (look.active) {
    look.update(dt);
    placement.update(dt);
    draw(look.camera);
    return;
  }
  followEditing();
  view.update(dt);
  placement.update(dt);
  draw(camera);
  ui.frame();
});
// Tornando sulla pagina (cambio di app sul telefono) si ridisegna comunque.
document.addEventListener('visibilitychange', () => redraw.invalidate());
