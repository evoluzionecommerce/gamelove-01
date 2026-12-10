// Interazione con dito, mouse e tastiera (mobile-first: tutto si fa col dito,
// mouse e tastiera sono comodità in più).
// Stato normale: cursore libero. Un tocco (o clic) su un mobile lo seleziona
// (la barra di icone accanto la disegna ui.ts, chiedendo qui dove sta:
// `selectionAnchor`). Sul mobile selezionato: ruota, sposta, duplica, modifica
// (pannello), riponi nel Deposito, elimina. Col mouse il mobile sotto il
// puntatore si illumina appena (solo un aiuto: non serve mai).
// Un mobile "in mano" (dal catalogo, dal Deposito, spostato o duplicato) è un
// fantasma semitrasparente:
// - col mouse segue il puntatore, clic = posa (come sempre);
// - col dito compare in un posto libero; lo trascini (il punto toccato resta
//   sotto il dito, senza salti) e lo posi quando alzi il dito. Un tocco
//   veloce sposta l'anteprima lì senza posarla; poi tocchi l'anteprima (o
//   "Posa") per confermare.
// Regola della vista: due dita = sposta e ingrandisci, sempre. Un dito
// trascina il mobile selezionato; partendo da qualsiasi altro punto (vuoto o
// mobile non selezionato) sposta la vista, ma solo se non hai niente in mano:
// con un mobile in mano un dito lavora sempre su di lui. Col mouse rotella,
// tasto centrale o spazio + trascina (o trascinando dal pavimento vuoto);
// trascinare un mobile col mouse lo sposta.
// Legge e modifica lo stato in `grid.ts`, poi aggiorna la grafica.
import * as THREE from 'three';
import { CELL_SIZE, COLORS, POP_DURATION, SUB, UNDER_TOP, cellToWorld, cellsToCm, roomD, roomHalfX, roomHalfZ, roomW, worldToCell } from './constants';
import { layerOf, nextPick } from './layers';
import { CONTACT_SHADOW, LIGHT_PATCH } from './furniture/kit';
import { buildFurniture, furnitureBounds } from './furniture/builder';
import { findPreset, presetForBase } from './furniture/presets';
import { baseOf, cloneSpec, normalizeSpec, sameSpec, specKey } from './furniture/spec';
import type { ColorSlotId, FurnitureSpec, StyleId } from './furniture/types';
import { Grid, SURFACES, nextRotation, placedFootprint, rotationAngle, type Cell, type PlacedItem, type Rotation, type Surface } from './grid';
import { backWalls, isBackWall, onViewQuarter, screenToRoom, viewQuarter } from './orbit';
import { paletteCss, type PaletteId } from './palette';
import type { Room } from './room';
import type { RoomDoc } from './roomDoc';
import type { View } from './view';
import { allSpots, clampSpot, isWallItem, otherWall, otherWallSpots, placementToSpot, spotToPlacement, wallAlongX, wallPointOnRay, wallSideOf } from './walls';

/** Cosa sta facendo il giocatore in questo momento. */
export type Tool =
  /** Cursore libero (con, forse, un mobile selezionato: vedi `selectedId`). */
  | { kind: 'idle' }
  /**
   * Un mobile in mano: com'è fatto e come è ruotato. Da dove viene: dal
   * catalogo (`presetId`), dal Deposito (`storageIndex`), dalla stanza perché
   * lo stai spostando (`movingFrom`, com'era prima) oppure è una copia (nessuno dei tre).
   */
  | {
      kind: 'holding';
      spec: FurnitureSpec;
      rotation: Rotation;
      presetId: string | null;
      storageIndex: number | null;
      movingFrom: PlacedItem | null;
    }
  /** Pennello: un clic su mobile, pavimento o parete lo colora con `color`. */
  | { kind: 'paint'; color: PaletteId };

/** Cosa serve al pannello "Modifica" del mobile selezionato. */
export interface EditInfo {
  /** Opzioni che non ci stanno dove si trova il mobile, scritte "slot=valore". */
  unfit: string[];
  /** Vero se il mobile è diverso dalla sua voce del catalogo. */
  customized: boolean;
  /** Vero se "Come da catalogo" ci sta dove si trova il mobile. */
  resetFits: boolean;
}

export interface PlacementState {
  tool: Tool['kind'];
  /** Il preset del catalogo in mano, se c'è. */
  presetId: string | null;
  /** Il mobile del Deposito in mano (la sua posizione nella lista), se c'è. */
  storageIndex: number | null;
  /** Com'è fatto il mobile in mano (null se non hai niente in mano). */
  held: FurnitureSpec | null;
  /** Vero se il mobile in mano era già posato e lo stiamo spostando. */
  moving: boolean;
  /** Vero se Shift+clic può posare altre copie del mobile in mano. */
  canRepeat: boolean;
  /** Il mobile selezionato (solo a cursore libero). */
  selected: FurnitureSpec | null;
  /** Pannello "Modifica" aperto sul mobile selezionato (null = chiuso). */
  editing: EditInfo | null;
  /** Quale dei due colori del mobile in modifica cambia la tavolozza. */
  colorSlot: ColorSlotId;
  /** Colore evidenziato nella tavolozza: quello dello slot attivo o del pennello. */
  color: PaletteId | null;
  /** I mobili nel Deposito, il più recente per primo. */
  storage: readonly FurnitureSpec[];
  /** Vero se l'ultimo comando è arrivato da un dito (o una penna): niente passaggio del mouse. */
  touch: boolean;
  /** "Più copie" acceso: dopo la posa resta in mano un'altra copia. */
  repeat: boolean;
  /** Vero se il mobile in mano si può posare dove si trova l'anteprima adesso. */
  canPlace: boolean;
  /** In quali direzioni le frecce spostano di 10 cm il mobile in mano o selezionato (null = nessun mobile). */
  nudge: { x: boolean; z: boolean } | null;
}

/** Una scritta delle distanze in cm, in pixel della finestra. */
export interface MeasureLabel {
  x: number;
  y: number;
  text: string;
}

/** Dove disegnare la barra di icone: in pixel della finestra. */
export interface SelectionAnchor {
  /** Centro orizzontale del mobile. */
  x: number;
  /** Bordo alto e basso del mobile sullo schermo. */
  top: number;
  bottom: number;
}

export interface Placement {
  /** Da chiamare a ogni fotogramma: fa avanzare le animazioni. */
  update(deltaSeconds: number): void;
  /** Prende in mano un preset del catalogo (se è già in mano, lo rimette giù). */
  selectPreset(id: string): void;
  /** Prende in mano un mobile del Deposito (esce dal Deposito solo quando lo posi). */
  takeFromStorage(index: number): void;

  // Azioni sul mobile in mano (barra degli strumenti e tastiera).
  /** Posa il mobile in mano dove si trova l'anteprima (se ci sta). */
  placeHeldNow(): void;
  rotateHeld(): void;
  /** Accende o spegne "Più copie". */
  toggleRepeat(): void;
  /** Rimette giù quello che hai in mano, posa il pennello o deseleziona (come Esc). */
  cancel(): void;

  // Azioni sul mobile selezionato (barra di icone e tastiera).
  rotateSelected(): void;
  moveSelected(): void;
  duplicateSelected(): void;
  /** Apre o chiude il pannello "Modifica". */
  toggleEdit(): void;
  storeSelected(): void;
  deleteSelected(): void;
  deselect(): void;

  // Pannello "Modifica": cambiano il mobile selezionato, dove si trova.
  setOption(slot: string, value: string): void;
  setStyle(style: StyleId): void;
  /** Sceglie quale dei due colori cambia la tavolozza. */
  setColorSlot(slot: ColorSlotId): void;
  /** Riporta il mobile com'è la sua voce del catalogo. */
  resetToPreset(): void;

  /**
   * Clic su un colore della tavolozza: col pannello aperto tinge il mobile in
   * modifica, con un mobile in mano tinge il suo colore principale, altrimenti
   * prende il pennello di quel colore (stesso colore = posa il pennello).
   */
  chooseColor(color: PaletteId): void;
  /** Prende o posa il pennello (con l'ultimo colore usato). */
  togglePaint(): void;
  /** Avvisa quando cambia lo strumento, la selezione o il Deposito. */
  onChange(listener: (state: PlacementState) => void): void;
  /**
   * Avvisa dopo ogni azione che può aver cambiato la stanza o il Deposito.
   * Serve al salvataggio e all'annulla/ripeti.
   */
  onRoomChange(listener: () => void): void;
  /**
   * Sostituisce la stanza con quella di un documento (caricamento, annulla,
   * ripeti, nuova stanza). I mobili rimasti uguali non si muovono, quelli nuovi
   * compaiono con il pop, quelli spariti svaniscono. Non chiama `onRoomChange`.
   */
  applyDoc(doc: RoomDoc): void;
  /** Se stai spostando un mobile, lo rimette al suo posto. Restituisce true se l'ha fatto. */
  putBackMoving(): boolean;
  /** Dove sta sullo schermo il mobile selezionato (null se non c'è o non si vede). */
  selectionAnchor(): SelectionAnchor | null;
  /** Ingombro nel mondo del mobile selezionato (per avvicinare la vista in Modifica). */
  selectionBox(): THREE.Box3 | null;
  /**
   * Sposta di 10 cm (una cella) il mobile in mano o quello selezionato: dx e
   * dz sono -1, 0 o 1 lungo gli assi del pavimento (x verso destra-giù sullo
   * schermo, z verso sinistra-giù).
   */
  nudge(dx: number, dz: number): void;
  /** Le scritte delle distanze dai muri (in cm), dove vanno sullo schermo adesso. */
  measures(): MeasureLabel[];
  /** Mostra (o nasconde) le misure della stanza lungo i due muri in fondo: servono mentre si cambiano. */
  showRoomSize(on: boolean): void;
}

type Anim =
  | { kind: 'pop' | 'vanish' | 'bump'; object: THREE.Object3D; elapsed: number }
  /** Scivola e gira da una posa all'altra (rotazione sul posto). */
  | { kind: 'slide'; object: THREE.Object3D; elapsed: number; from: THREE.Vector3; to: THREE.Vector3; fromAngle: number; toAngle: number }
  /** "No" con la testa: non c'è spazio per ruotare. */
  | { kind: 'nope'; object: THREE.Object3D; elapsed: number; angle: number };

const VANISH_DURATION = 0.16;
const SLIDE_DURATION = 0.22;
const NOPE_DURATION = 0.3;
/** Saltello del mobile in mano quando scatta di cella o ruota. */
const GHOST_HOP_DURATION = 0.16;
const GHOST_HOP_HEIGHT = 0.12;
/** Piccolo "saltello" quando un mobile cambia colore o forma. */
const BUMP_DURATION = 0.24;
/** Luce leggera al passaggio del mouse; un po' più forte sul mobile selezionato. */
const HOVER_GLOW = 0x262014;
const SELECT_GLOW = 0x4a4028;
/** Bagliore leggero su pavimento e pareti quando ci passa sopra il pennello. */
const SURFACE_GLOW = 0x2a2418;

export function createPlacement(opts: {
  scene: THREE.Scene;
  camera: THREE.Camera;
  canvas: HTMLCanvasElement;
  room: Room;
  grid: Grid;
  view: View;
}): Placement {
  const { scene, camera, canvas, room, grid, view } = opts;
  const floor = room.floor;

  const itemsGroup = new THREE.Group();
  itemsGroup.name = 'items';
  scene.add(itemsGroup);

  /** Riquadri colorati sotto il fantasma o sotto il mobile selezionato, uno per cella. */
  const tiles = new THREE.Group();
  tiles.name = 'footprint';
  scene.add(tiles);
  /** La griglia fine (10 cm) sotto il mobile in mano o selezionato. */
  const fineGrid = new THREE.LineSegments(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false }),
  );
  fineGrid.name = 'fine-grid';
  fineGrid.visible = false;
  scene.add(fineGrid);
  /** Le linee delle distanze dai muri (le scritte in cm le disegna ui.ts: vedi `measures`). */
  const measureLines = new THREE.LineSegments(
    new THREE.BufferGeometry(),
    new THREE.LineDashedMaterial({ color: 0x6b5a4b, dashSize: 0.08, gapSize: 0.06, transparent: true, opacity: 0.8, depthTest: false }),
  );
  measureLines.name = 'measures';
  measureLines.renderOrder = 20;
  measureLines.visible = false;
  scene.add(measureLines);

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const meshes = new Map<number, THREE.Group>();
  const anims: Anim[] = [];
  const listeners: ((s: PlacementState) => void)[] = [];
  const roomListeners: (() => void)[] = [];

  let tool: Tool = { kind: 'idle' };
  /** Il mobile selezionato (ha senso solo a cursore libero). */
  let selectedId: number | null = null;
  /** Pannello "Modifica" aperto sul mobile selezionato. */
  let editing = false;
  let ghost: THREE.Group | null = null;
  /** Firma del mobile da cui è stato costruito il fantasma (per riusarlo). */
  let ghostKey: string | null = null;
  /** Dove il fantasma "vuole" andare: ci arriva scivolando (vedi update). */
  const ghostGoal = { position: new THREE.Vector3(), angle: 0 };
  /** Vero = il prossimo movimento del fantasma è un salto secco (appena comparso). */
  let ghostSnap = true;
  /** Tempo del saltello del fantasma (scatto di cella o rotazione); <0 = fermo. */
  let ghostHop = -1;
  /** Ultima posizione del mouse sul canvas (null = mouse fuori). */
  let lastPointer: { x: number; y: number } | null = null;
  /** Mobile posato sotto il mouse. */
  let hoveredItemId: number | null = null;
  /** Pavimento o parete sotto il pennello. */
  let hoveredSurface: Surface | null = null;
  /** Quale colore del mobile in modifica cambia la tavolozza. */
  let colorSlot: ColorSlotId = 'fabric';
  /** Ultimo colore usato col pennello. */
  let brushColor: PaletteId = 'arancione~1';
  /** Dove il fantasma si poserebbe adesso, se il clic fosse valido. */
  let target: { origin: Cell; cells: Cell[]; valid: boolean } | null = null;
  /**
   * La cella d'origine dell'anteprima del mobile in mano. Col dito la decidono
   * trascinamento e tocchi; col mouse segue il puntatore e resta dov'era
   * quando il puntatore esce (per esempio sulla barra degli strumenti).
   */
  let holdOrigin: Cell | null = null;
  /** Col mouse, trascinando un mobile: distanza (in celle) tra il puntatore e il centro del mobile. */
  const grab = { x: 0, z: 0 };
  /** Vero se l'ultimo comando è arrivato da un dito o da una penna. */
  let inputTouch = false;
  /** "Più copie" acceso. */
  let repeat = false;
  let lastCanPlace = false;

  // ---------- Stato e notifiche ----------

  function selectedItem(): PlacedItem | undefined {
    return tool.kind === 'idle' && selectedId !== null ? grid.getItem(selectedId) : undefined;
  }

  function editInfo(item: PlacedItem): EditInfo {
    const base = baseOf(item.spec);
    const unfit: string[] = [];
    for (const slot of base.slots) {
      for (const o of slot.options) {
        const spec = normalizeSpec({ ...item.spec, options: { ...item.spec.options, [slot.id]: o.id } });
        if (spec && !fitsInPlace(item, spec)) unfit.push(`${slot.id}=${o.id}`);
      }
    }
    const preset = presetForBase(item.spec.base);
    return {
      unfit,
      customized: !!preset && !sameSpec(preset.spec, item.spec),
      resetFits: !!preset && fitsInPlace(item, preset.spec),
    };
  }

  function currentState(): PlacementState {
    const held = tool.kind === 'holding' ? tool : null;
    const sel = selectedItem();
    const editingSpec = sel && editing ? sel.spec : null;
    return {
      tool: tool.kind,
      presetId: held?.presetId ?? null,
      storageIndex: held?.storageIndex ?? null,
      held: held ? cloneSpec(held.spec) : null,
      moving: !!held?.movingFrom,
      canRepeat: !!held && !held.movingFrom && held.storageIndex === null,
      selected: sel ? cloneSpec(sel.spec) : null,
      editing: sel && editing ? editInfo(sel) : null,
      colorSlot,
      color: editingSpec
        ? editingSpec.colors[colorSlot]
        : held
          ? held.spec.colors[baseOf(held.spec).colorSlots[0].id]
          : tool.kind === 'paint'
            ? tool.color
            : null,
      storage: grid.storedItems(),
      touch: inputTouch,
      repeat: !!held && repeat,
      canPlace: !!held && !!target?.valid,
      nudge: nudgeAxes(),
    };
  }

  function emit(): void {
    const state = currentState();
    for (const l of listeners) l(state);
  }

  function roomChanged(): void {
    for (const l of roomListeners) l();
  }

  function setTool(next: Tool): void {
    tool = next;
    if (next.kind !== 'idle') {
      selectedId = null;
      editing = false;
    }
    hoveredItemId = null;
    setHoveredSurface(null);
    refresh();
    emit();
  }

  /** Seleziona un mobile (null = nessuno). Il pannello resta aperto se c'era, sul nuovo mobile. */
  function select(id: number | null): void {
    if (id === null) editing = false;
    if (selectedId === id) return;
    selectedId = id;
    const item = id !== null ? grid.getItem(id) : undefined;
    if (item) fixColorSlot(item.spec);
    refresh();
    emit();
  }

  // ---------- Mouse -> mondo ----------

  function setRayAt(x: number, y: number): void {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((x - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((y - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
  }

  function setPointerRay(): boolean {
    if (!lastPointer) return false;
    setRayAt(lastPointer.x, lastPointer.y);
    return true;
  }

  /** Punto del pavimento (anche fuori dalla stanza) sotto un punto dello schermo, in "unità cella". */
  function groundPointAt(x: number, y: number): { x: number; z: number } | null {
    setRayAt(x, y);
    const hit = raycaster.ray.intersectPlane(groundPlane, new THREE.Vector3());
    if (!hit) return null;
    return { x: (hit.x + roomHalfX()) / CELL_SIZE, z: (hit.z + roomHalfZ()) / CELL_SIZE };
  }

  /** Vero se il punto dello schermo tocca l'anteprima del mobile in mano (il modello o le sue celle). */
  function touchesGhost(x: number, y: number): boolean {
    if (!ghost || !ghost.visible || !target) return false;
    setRayAt(x, y);
    if (raycaster.intersectObject(ghost, true).length > 0) return true;
    const p = groundPointAt(x, y);
    if (!p) return false;
    const cx = Math.floor(p.x);
    const cz = Math.floor(p.z);
    return target.cells.some((c) => !c.wall && c.x === cx && c.z === cz);
  }

  /**
   * Il posto libero più vicino a `start` dove il mobile ci sta (per l'anteprima
   * col dito, che non ha un puntatore da seguire). Se non c'è, resta `start`.
   * Porte e finestre cercano solo lungo le pareti (e la parete decide la rotazione).
   */
  function freeSpotNear(spec: FurnitureSpec, rotation: Rotation, start: Cell): { origin: Cell; rotation: Rotation } {
    if (isWallItem(spec)) {
      let best: { origin: Cell; rotation: Rotation } | null = null;
      let bestDist = Infinity;
      for (const spot of allSpots(spec)) {
        const placed = spotToPlacement(spec, spot);
        const dist = (placed.origin.x - start.x) ** 2 + (placed.origin.z - start.z) ** 2;
        if (dist < bestDist && grid.canPlace(placedFootprint(spec, placed.rotation, placed.origin).cells)) {
          best = placed;
          bestDist = dist;
        }
      }
      return best ?? spotToPlacement(spec, clampSpot(spec, backWalls()[0], start.x));
    }
    return { origin: freeFloorSpotNear(spec, rotation, start), rotation };
  }

  function freeFloorSpotNear(spec: FurnitureSpec, rotation: Rotation, start: Cell): Cell {
    // Le celle sono tante (10 cm): si provano i posti dal più vicino al più
    // lontano e ci si ferma al primo dove il mobile entra.
    const { w, d } = placedFootprint(spec, rotation, { x: 0, z: 0 });
    const spots: { x: number; z: number; dist: number }[] = [];
    for (let x = 0; x <= roomW() - w; x++) {
      for (let z = 0; z <= roomD() - d; z++) spots.push({ x, z, dist: (x - start.x) ** 2 + (z - start.z) ** 2 });
    }
    spots.sort((a, b) => a.dist - b.dist);
    for (const spot of spots) {
      const cell = { x: spot.x, z: spot.z };
      if (grid.canPlace(placedFootprint(spec, rotation, cell).cells)) return cell;
    }
    return start;
  }

  /** Il mobile posato sotto il mouse, se c'è (il pavimento lo "copre" se sta davanti). */
  function itemUnderPointer(): number | null {
    return itemsUnderPointer()[0] ?? null;
  }

  /**
   * Tutti i mobili posati sotto il mouse, dal più vicino all'occhio (es.
   * [divano, tappeto]); il pavimento copre quello che sta dietro di lui.
   * Serve a `nextPick` (layers.ts): toccando di nuovo si prende quello sotto.
   */
  function itemsUnderPointer(): number[] {
    if (!setPointerRay()) return [];
    const hits = raycaster.intersectObjects([floor, ...itemsGroup.children], true);
    const stack: number[] = [];
    for (const hit of hits) {
      let obj: THREE.Object3D | null = hit.object;
      while (obj && obj.userData.itemId === undefined) obj = obj.parent;
      if (obj) {
        const id = obj.userData.itemId as number;
        if (meshes.has(id) && obj.visible && !obj.userData.vanishing && !stack.includes(id)) stack.push(id);
      }
      if (hit.object === floor) {
        // Gli oggetti piccoli (il robot, una radio) sono difficili da centrare
        // col dito: toccare la loro cella li prende anche se si manca il
        // disegno. Vengono prima di un tappeto che sta sotto di loro.
        const cell = worldToCell(hit.point.x, hit.point.z);
        const owner = cell ? grid.itemAt(cell) : undefined;
        if (owner && meshes.has(owner.id) && !isWallItem(owner.spec) && !stack.includes(owner.id)) {
          const under = stack.findIndex((id) => {
            const item = grid.getItem(id);
            return !!item && !!layerOf(item.spec);
          });
          stack.splice(under < 0 ? stack.length : under, 0, owner.id);
        }
        break;
      }
    }
    return stack;
  }

  /** Cosa colorerebbe il pennello adesso: un mobile, il pavimento o una parete. */
  function paintTargetUnderPointer(): { item: number } | { surface: Surface } | null {
    if (!setPointerRay()) return null;
    const hits = raycaster.intersectObjects([...room.surfaces, ...itemsGroup.children], true);
    for (const hit of hits) {
      let obj: THREE.Object3D | null = hit.object;
      while (obj && obj.userData.itemId === undefined) obj = obj.parent;
      if (obj) {
        const id = obj.userData.itemId as number;
        if (meshes.has(id) && obj.visible && !obj.userData.vanishing) return { item: id };
        continue;
      }
      const surface = hit.object.userData.surface as Surface | undefined;
      if (surface) return { surface };
    }
    return null;
  }

  // ---------- Grafica ----------

  /** Centro dell'impronta nel mondo, data la cella d'origine e la misura. */
  function footprintCenter(origin: Cell, w: number, d: number): THREE.Vector3 {
    const first = cellToWorld(origin.x, origin.z);
    return new THREE.Vector3(first.x + ((w - 1) / 2) * CELL_SIZE, 0, first.z + ((d - 1) / 2) * CELL_SIZE);
  }

  /** Rimette il modello di un mobile posato al suo posto (dopo che la stanza ha cambiato misura). */
  function placeItemMesh(mesh: THREE.Object3D, item: PlacedItem): void {
    const { w, d } = placedFootprint(item.spec, item.rotation, item.origin);
    mesh.position.copy(footprintCenter(item.origin, w, d));
    mesh.visible = shownOnWall(item);
  }

  function addItemMesh(item: PlacedItem, anim: 'pop' | 'bump' = 'pop'): void {
    const { w, d } = placedFootprint(item.spec, item.rotation, item.origin);
    const group = buildFurniture(item.spec);
    group.position.copy(footprintCenter(item.origin, w, d));
    group.rotation.y = rotationAngle(item.rotation);
    group.userData.itemId = item.id;
    group.visible = shownOnWall(item);
    if (anim === 'pop') group.scale.setScalar(0.001);
    itemsGroup.add(group);
    meshes.set(item.id, group);
    anims.push({ object: group, elapsed: 0, kind: anim });
  }

  /** Le cose appese ai due muri davanti (bassi) non si vedono: si gira la vista per arredarli. */
  function shownOnWall(item: PlacedItem): boolean {
    if (!isWallItem(item.spec)) return true;
    const side = wallSideOf(item.rotation);
    return !side || isBackWall(side);
  }

  /**
   * La vista ha girato (a metà del giro, vedi view.ts): le cose appese ai muri
   * davanti spariscono, quelle dei muri in fondo ricompaiono; il mobile
   * selezionato, se sparisce, si lascia; quello in mano, se è appeso a un muro
   * che ora sta davanti, passa sul muro in fondo allo stesso punto.
   */
  onViewQuarter(() => {
    for (const item of grid.allItems()) {
      const mesh = meshes.get(item.id);
      if (mesh) mesh.visible = shownOnWall(item);
    }
    const sel = selectedItem();
    if (sel && !shownOnWall(sel)) select(null);
    if (tool.kind === 'holding' && isWallItem(tool.spec) && holdOrigin) {
      const spot = placementToSpot(holdOrigin, tool.rotation);
      if (spot && !isBackWall(spot.side)) {
        const next = spotToPlacement(tool.spec, otherWall(tool.spec, spot));
        holdOrigin = next.origin;
        tool = { ...tool, rotation: next.rotation };
      }
    }
    refresh();
    emit();
  });

  function removeItemMesh(id: number, animated: boolean): void {
    const group = meshes.get(id);
    if (!group) return;
    meshes.delete(id);
    if (animated) {
      group.userData.vanishing = true;
      setGlow(group, 0);
      anims.push({ object: group, elapsed: 0, kind: 'vanish' });
    } else {
      itemsGroup.remove(group);
      disposeObject(group);
    }
  }

  function setGlow(group: THREE.Object3D, color: number): void {
    group.traverse((o) => {
      if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshStandardMaterial) {
        // Alcuni pezzi (il vetro) hanno già una luce propria: il bagliore si aggiunge.
        const base = (o.material.userData.baseEmissive as number | undefined) ?? 0;
        o.material.emissive.setHex(base).add(new THREE.Color(color));
      }
    });
  }

  /** Accende la luce giusta su ogni mobile: selezionato, sotto il mouse o niente. */
  function applyGlows(): void {
    for (const [id, mesh] of meshes) {
      let glow = 0;
      if (tool.kind === 'idle' && id === selectedId) glow = SELECT_GLOW;
      else if (id === hoveredItemId) glow = tool.kind === 'paint' ? SELECT_GLOW : HOVER_GLOW;
      if (mesh.userData.glow !== glow) {
        setGlow(mesh, glow);
        mesh.userData.glow = glow;
      }
    }
  }

  function setHoveredSurface(surface: Surface | null): void {
    if (hoveredSurface === surface) return;
    if (hoveredSurface) room.setGlow(hoveredSurface, 0);
    hoveredSurface = surface;
    if (surface) room.setGlow(surface, SURFACE_GLOW);
  }

  /** Crea (o riusa) il fantasma del mobile in mano: stesso modello, semitrasparente. */
  function ensureGhost(spec: FurnitureSpec): THREE.Group {
    const key = specKey(spec);
    if (ghost && ghostKey === key) return ghost;
    if (ghost) {
      scene.remove(ghost);
      disposeObject(ghost);
    }
    const hadGhost = ghost !== null && ghost.visible;
    const keep = ghost ? { position: ghost.position.clone(), angle: ghost.rotation.y } : null;
    ghost = buildFurniture(spec);
    ghost.traverse((o) => {
      if (o.name === CONTACT_SHADOW || o.name === LIGHT_PATCH) o.visible = false;
      if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshStandardMaterial) {
        o.castShadow = false;
        o.receiveShadow = false;
        o.material.transparent = true;
        o.material.opacity = 0.6;
        o.userData.baseColor = o.material.color.getHex();
      }
    });
    ghost.name = 'ghost';
    ghost.visible = false;
    ghost.userData.wall = isWallItem(spec);
    ghostKey = key;
    if (hadGhost && keep) {
      // Stesso mobile appena ritinto: riparte da dove era, con un saltello.
      ghost.position.copy(keep.position);
      ghost.rotation.y = keep.angle;
      ghost.visible = true;
      ghostHop = 0;
    } else {
      ghostSnap = true; // un fantasma nuovo compare subito al suo posto
    }
    scene.add(ghost);
    return ghost;
  }

  function tintGhost(valid: boolean): void {
    if (!ghost) return;
    const red = new THREE.Color(COLORS.highlightBusy);
    // Un oggetto a parete sopra un posto occupato starebbe nascosto dietro
    // quello che c'è già (sono sullo stesso muro): rosso, si disegna davanti a tutto.
    const onTop = !valid && ghost.userData.wall === true;
    ghost.traverse((o) => {
      if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshStandardMaterial) {
        o.material.color.setHex(o.userData.baseColor as number);
        if (!valid) o.material.color.lerp(red, 0.65);
        o.material.depthTest = !onTop;
        o.renderOrder = onTop ? 10 : 0;
      }
    });
  }

  /** Dà al fantasma la nuova meta; se cambia cella o rotazione fa un saltello. */
  function moveGhostTo(g: THREE.Group, position: THREE.Vector3, angle: number): void {
    const goalAngle = nearestAngle(g.rotation.y, angle);
    const changed = !ghostGoal.position.equals(position) || Math.abs(ghostGoal.angle - goalAngle) > 1e-6;
    ghostGoal.position.copy(position);
    ghostGoal.angle = goalAngle;
    if (ghostSnap || !g.visible) {
      g.position.copy(position);
      g.rotation.y = goalAngle;
      ghostSnap = false;
    } else if (changed) {
      ghostHop = 0;
    }
    g.visible = true;
  }

  /**
   * Riquadri sulle celle del pavimento (le celle di muro di porte e finestre
   * non si colorano). Le celle da 10 cm sono tante: si uniscono in pochi
   * rettangoli (uno per un mobile semplice, due per una L), e sotto si
   * disegna la griglia fine da 10 cm (vedi `showFineGrid`).
   */
  function showTiles(allCells: Cell[], color: number, opacity: number): void {
    const rects = mergeCells(allCells.filter((c) => !c.wall));
    while (tiles.children.length < rects.length) tiles.add(createTile());
    tiles.children.forEach((tile, i) => {
      const r = rects[i];
      tile.visible = r !== undefined;
      if (!r) return;
      const first = cellToWorld(r.x, r.z);
      const inset = 0.04;
      tile.position.set(first.x + ((r.w - 1) / 2) * CELL_SIZE, tile.position.y, first.z + ((r.d - 1) / 2) * CELL_SIZE);
      tile.scale.set(Math.max(r.w * CELL_SIZE - inset, 0.01), 1, Math.max(r.d * CELL_SIZE - inset, 0.01));
      const mat = (tile as THREE.Mesh).material as THREE.MeshBasicMaterial;
      mat.color.setHex(color);
      mat.opacity = opacity;
    });
    tiles.visible = true;
    showFineGrid(rects);
  }

  /** Righe ogni 10 cm sopra i riquadri: si vede il passo con cui si sposta il mobile. */
  function showFineGrid(rects: { x: number; z: number; w: number; d: number }[]): void {
    const pts: number[] = [];
    const y = UNDER_TOP + 0.004;
    const wx = (c: number) => c * CELL_SIZE - roomHalfX();
    const wz = (c: number) => c * CELL_SIZE - roomHalfZ();
    for (const r of rects) {
      for (let i = 1; i < r.w; i++) pts.push(wx(r.x + i), y, wz(r.z), wx(r.x + i), y, wz(r.z + r.d));
      for (let j = 1; j < r.d; j++) pts.push(wx(r.x), y, wz(r.z + j), wx(r.x + r.w), y, wz(r.z + j));
    }
    fineGrid.geometry.dispose();
    fineGrid.geometry = new THREE.BufferGeometry();
    fineGrid.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    fineGrid.visible = pts.length > 0;
  }

  function hideTiles(): void {
    tiles.visible = false;
    fineGrid.visible = false;
  }

  /** Ricalcola anteprima, evidenziazioni, distanze e cursore in base a mouse e strumento. */
  function refresh(): void {
    refreshScene();
    updateMeasures();
  }

  // ---------- Distanze dai muri, in cm ----------

  /** Le distanze di adesso: segmenti sul pavimento (in celle) con la scritta. */
  let measureList: { a: { x: number; z: number }; b: { x: number; z: number }; cm: number }[] = [];
  /** Vero mentre si cambiano le misure della stanza: si vedono lungo i muri in fondo. */
  let roomSizeShown = false;

  /**
   * Dove sta il mobile di cui mostrare le distanze: quello in mano (dove si
   * poserebbe) o quello selezionato. Null = nessuno.
   */
  function measuredBox(): { origin: Cell; w: number; d: number; spec: FurnitureSpec; rotation: Rotation } | null {
    if (tool.kind === 'holding' && target) {
      const { w, d } = placedFootprint(tool.spec, tool.rotation, { x: 0, z: 0 });
      return { origin: target.origin, w, d, spec: tool.spec, rotation: tool.rotation };
    }
    const sel = selectedItem();
    if (sel && !editing) {
      const { w, d } = placedFootprint(sel.spec, sel.rotation, sel.origin);
      return { origin: sel.origin, w, d, spec: sel.spec, rotation: sel.rotation };
    }
    return null;
  }

  /**
   * Le distanze in cm tra il mobile e i muri (sinistro e destro) e i bordi
   * aperti della stanza. Per porte, finestre e cose appese: solo lungo il
   * loro muro, dall'angolo e dalla fine della parete.
   */
  function updateMeasures(): void {
    measureList = [];
    const box = measuredBox();
    if (box) {
      const { origin: o, w, d } = box;
      const W = roomW();
      const D = roomD();
      const inside = o.x >= 0 && o.z >= 0 && o.x + w <= W && o.z + d <= D;
      const add = (a: { x: number; z: number }, b: { x: number; z: number }, cells: number) => {
        if (cells > 0) measureList.push({ a, b, cm: cellsToCm(cells) });
      };
      if (inside && isWallItem(box.spec)) {
        const side = placementToSpot(o, box.rotation)?.side;
        // Appena davanti al muro (i muri davanti stanno dalla parte dell'ultima riga o colonna).
        const far = side === 'frontLeft' || side === 'frontRight';
        if (side && wallAlongX(side)) {
          const inset = far ? D - 0.6 : 0.6;
          add({ x: 0, z: inset }, { x: o.x, z: inset }, o.x);
          add({ x: o.x + w, z: inset }, { x: W, z: inset }, W - o.x - w);
        } else if (side) {
          const inset = far ? W - 0.6 : 0.6;
          add({ x: inset, z: 0 }, { x: inset, z: o.z }, o.z);
          add({ x: inset, z: o.z + d }, { x: inset, z: D }, D - o.z - d);
        }
      } else if (inside) {
        const xc = o.x + w / 2;
        const zc = o.z + d / 2;
        add({ x: 0, z: zc }, { x: o.x, z: zc }, o.x);
        add({ x: xc, z: 0 }, { x: xc, z: o.z }, o.z);
        add({ x: o.x + w, z: zc }, { x: W, z: zc }, W - o.x - w);
        add({ x: xc, z: o.z + d }, { x: xc, z: D }, D - o.z - d);
      }
    }
    if (roomSizeShown) {
      // Le misure della stanza, appena davanti ai due muri in fondo alla vista.
      const W = roomW();
      const D = roomD();
      for (const side of backWalls()) {
        const far = side === 'frontLeft' || side === 'frontRight';
        if (wallAlongX(side)) {
          const z = far ? D - 1.2 : 1.2;
          measureList.push({ a: { x: 0, z }, b: { x: W, z }, cm: cellsToCm(W) });
        } else {
          const x = far ? W - 1.2 : 1.2;
          measureList.push({ a: { x, z: 0 }, b: { x, z: D }, cm: cellsToCm(D) });
        }
      }
    }
    const pts: number[] = [];
    const y = UNDER_TOP + 0.01;
    const wx = (c: number) => c * CELL_SIZE - roomHalfX();
    const wz = (c: number) => c * CELL_SIZE - roomHalfZ();
    for (const m of measureList) pts.push(wx(m.a.x), y, wz(m.a.z), wx(m.b.x), y, wz(m.b.z));
    measureLines.geometry.dispose();
    measureLines.geometry = new THREE.BufferGeometry();
    measureLines.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    measureLines.computeLineDistances();
    measureLines.visible = pts.length > 0;
  }

  // ---------- Spostamento fine: 10 cm alla volta ----------

  /**
   * In quali direzioni si può spostare di 10 cm (porte e cose appese: solo
   * lungo il muro). Le direzioni sono "dello schermo" (come le frecce le
   * intendono nella vista di partenza): con la vista girata di un quarto
   * (o tre) x e z si scambiano.
   */
  function nudgeAxes(): { x: boolean; z: boolean } | null {
    const sel = selectedItem();
    const box = tool.kind === 'holding' ? tool : sel && !editing ? sel : null;
    if (!box) return null;
    if (!isWallItem(box.spec)) return { x: true, z: true };
    const side = wallSideOf(box.rotation);
    const alongX = !!side && wallAlongX(side);
    const swap = viewQuarter() % 2 === 1;
    return { x: alongX !== swap, z: !!side && alongX === swap };
  }

  /** Sposta di una cella (10 cm) il mobile in mano o quello selezionato; dx e dz sono "dello schermo". */
  function nudge(sx: number, sz: number): void {
    const axes = nudgeAxes();
    if (!axes || (sx !== 0 && !axes.x) || (sz !== 0 && !axes.z)) return;
    const { x: dx, z: dz } = screenToRoom(sx, sz);
    if (tool.kind === 'holding') {
      if (!holdOrigin) return;
      holdOrigin = { x: holdOrigin.x + dx, z: holdOrigin.z + dz };
      if (isWallItem(tool.spec)) {
        const spot = placementToSpot(holdOrigin, tool.rotation);
        if (spot) holdOrigin = spotToPlacement(tool.spec, clampSpot(tool.spec, spot.side, spot.offset)).origin;
      }
      refresh();
      return;
    }
    const item = selectedItem();
    if (!item) return;
    const mesh = meshes.get(item.id);
    const moved = grid.moveItem(item.id, { x: item.origin.x + dx, z: item.origin.z + dz }, item.rotation);
    if (!moved) {
      if (mesh) anims.push({ kind: 'nope', object: mesh, elapsed: 0, angle: rotationAngle(item.rotation) });
      return;
    }
    if (mesh) {
      const { w, d } = placedFootprint(moved.spec, moved.rotation, moved.origin);
      mesh.position.copy(footprintCenter(moved.origin, w, d));
    }
    roomChanged();
    refresh();
    emit();
  }

  function refreshScene(): void {
    target = null;
    if (tool.kind === 'paint') {
      if (ghost) ghost.visible = false;
      hideTiles();
      const t = paintTargetUnderPointer();
      hoveredItemId = t && 'item' in t ? t.item : null;
      applyGlows();
      setHoveredSurface(t && 'surface' in t ? t.surface : null);
      canvas.style.cursor = t ? brushCursor(tool.color) : 'default';
      return;
    }
    setHoveredSurface(null);
    if (tool.kind === 'holding') {
      hoveredItemId = null;
      applyGlows();
      const g = ensureGhost(tool.spec);
      // Col mouse il centro dell'impronta segue il puntatore e "scatta" sulle
      // celle; se il puntatore esce, l'anteprima resta dov'era. Col dito la
      // posizione la decidono trascinamento e tocchi (vedi gli eventi).
      if (!inputTouch && lastPointer) aimHeldAt(lastPointer.x, lastPointer.y);
      const { w, d } = placedFootprint(tool.spec, tool.rotation, { x: 0, z: 0 });
      const origin = holdOrigin;
      const tooFar =
        !origin ||
        origin.x + w < -2 * SUB ||
        origin.z + d < -2 * SUB ||
        origin.x > roomW() + 2 * SUB ||
        origin.z > roomD() + 2 * SUB;
      if (!origin || tooFar) {
        g.visible = false;
        ghostSnap = true;
        hideTiles();
        canvas.style.cursor = 'default';
        notifyCanPlace();
        return;
      }
      const { cells } = placedFootprint(tool.spec, tool.rotation, origin);
      const valid = grid.canPlace(cells);
      target = { origin, cells, valid };
      moveGhostTo(g, footprintCenter(origin, w, d), rotationAngle(tool.rotation));
      tintGhost(valid);
      showTiles(cells, valid ? COLORS.highlightFree : COLORS.highlightBusy, 0.6);
      canvas.style.cursor = valid ? 'pointer' : 'not-allowed';
      notifyCanPlace();
      return;
    }

    // Cursore libero: si illumina il mobile sotto il mouse; sotto quello
    // selezionato si vedono le sue celle.
    if (ghost) ghost.visible = false;
    hoveredItemId = itemUnderPointer();
    applyGlows();
    const sel = selectedItem();
    if (sel) showTiles(sel.cells, COLORS.highlightFree, 0.45);
    else hideTiles();
    canvas.style.cursor = hoveredItemId !== null ? 'pointer' : 'default';
  }

  /** La barra degli strumenti accende "Posa" solo se il mobile ci sta: avvisa quando cambia. */
  function notifyCanPlace(): void {
    const now = tool.kind === 'holding' && !!target?.valid;
    if (now === lastCanPlace) return;
    lastCanPlace = now;
    emit();
  }

  // ---------- Azioni ----------

  /** Vero se il mobile `item`, fatto come `spec`, ci sta dove si trova adesso. */
  function fitsInPlace(item: PlacedItem, spec: FurnitureSpec): boolean {
    return grid.canPlaceIgnoring(placedFootprint(spec, item.rotation, item.origin).cells, item.id);
  }

  /**
   * Posa il mobile in mano. Di solito poi si torna al cursore libero con il
   * mobile appena posato selezionato; con Shift (`repeat`) si resta con una
   * copia in mano (solo dal catalogo o per le copie).
   */
  function placeHeld(repeat: boolean): void {
    if (tool.kind !== 'holding' || !target || !target.valid) return;
    const item = grid.place({
      spec: tool.spec,
      origin: target.origin,
      rotation: tool.rotation,
      cells: target.cells,
    });
    if (!item) return;
    if (tool.storageIndex !== null) grid.takeStored(tool.storageIndex);
    addItemMesh(item);
    roomChanged();
    if (repeat && !tool.movingFrom && tool.storageIndex === null) {
      // Col dito l'anteprima della copia dopo si sposta nel posto libero più vicino.
      if (inputTouch) {
        const spot = freeSpotNear(tool.spec, tool.rotation, target.origin);
        holdOrigin = spot.origin;
        tool = { ...tool, rotation: spot.rotation };
        ghostSnap = true;
      }
      refresh();
      return;
    }
    setTool({ kind: 'idle' });
    select(item.id);
  }

  /** Esc (o clic destro): rimette giù quello che hai in mano, posa il pennello o deseleziona. */
  function cancel(): void {
    if (tool.kind === 'holding' && tool.movingFrom) {
      const { id: _old, ...spec } = tool.movingFrom;
      const item = grid.place(spec);
      if (item) addItemMesh(item, 'bump');
      roomChanged();
      setTool({ kind: 'idle' });
      if (item) select(item.id);
      return;
    }
    if (tool.kind !== 'idle') setTool({ kind: 'idle' });
    else select(null);
  }

  /** Prende in mano un mobile (non ancora posato): toglie la selezione. */
  function hold(
    spec: FurnitureSpec,
    rotation: Rotation,
    from: Partial<Pick<Extract<Tool, { kind: 'holding' }>, 'presetId' | 'storageIndex' | 'movingFrom'>>,
    near?: Cell,
  ): void {
    repeat = false;
    grab.x = 0;
    grab.z = 0;
    // Dove compare l'anteprima: dov'era il mobile (Sposta); col dito, che non
    // ha un puntatore da seguire, nel posto libero più vicino al centro della
    // stanza (o al mobile copiato); col mouse appena il puntatore entra.
    holdOrigin = null;
    if (from.movingFrom) holdOrigin = { ...from.movingFrom.origin };
    else if (inputTouch) {
      const spot = freeSpotNear(spec, rotation, near ?? { x: Math.floor(roomW() / 2) - SUB, z: Math.floor(roomD() / 2) - SUB });
      holdOrigin = spot.origin;
      rotation = spot.rotation;
    }
    ghostSnap = true;
    setTool({
      kind: 'holding',
      spec: cloneSpec(spec),
      rotation,
      presetId: from.presetId ?? null,
      storageIndex: from.storageIndex ?? null,
      movingFrom: from.movingFrom ?? null,
    });
  }

  function rotateSelected(): void {
    const item = selectedItem();
    if (!item) return;
    const mesh = meshes.get(item.id);
    // Porte e finestre non girano: passano sull'altra parete, allo stesso punto.
    // Se lì è occupato, si prova accanto (il posto libero più vicino su quella parete).
    const spot = isWallItem(item.spec) ? placementToSpot(item.origin, item.rotation) : null;
    const swaps = spot ? otherWallSpots(item.spec, spot).map((s) => spotToPlacement(item.spec, s)) : null;
    const rotation = swaps ? swaps[0].rotation : nextRotation(item.rotation);
    const old = placedFootprint(item.spec, item.rotation, item.origin);
    const next = placedFootprint(item.spec, rotation, { x: 0, z: 0 });
    // Si prova a girarlo intorno al suo centro; se non c'è spazio, tenendo
    // ferma la cella d'origine; se ancora niente, fa "no" con la testa.
    const cx = item.origin.x + old.w / 2;
    const cz = item.origin.z + old.d / 2;
    const candidates: Cell[] = swaps
      ? swaps.map((p) => p.origin)
      : [
          { x: Math.round(cx - next.w / 2), z: Math.round(cz - next.d / 2) },
          { x: Math.floor(cx - next.w / 2), z: Math.floor(cz - next.d / 2) },
          { x: Math.ceil(cx - next.w / 2), z: Math.ceil(cz - next.d / 2) },
          { ...item.origin },
        ];
    for (const origin of candidates) {
      const moved = grid.moveItem(item.id, origin, rotation);
      if (!moved) continue;
      if (mesh) {
        const to = footprintCenter(origin, next.w, next.d);
        const toAngle = nearestAngle(mesh.rotation.y, rotationAngle(rotation));
        anims.push({ kind: 'slide', object: mesh, elapsed: 0, from: mesh.position.clone(), to, fromAngle: mesh.rotation.y, toAngle });
      }
      roomChanged();
      refresh();
      emit();
      return;
    }
    if (mesh) anims.push({ kind: 'nope', object: mesh, elapsed: 0, angle: rotationAngle(item.rotation) });
  }

  function moveSelected(): void {
    const item = selectedItem();
    if (!item) return;
    grid.remove(item.id);
    removeItemMesh(item.id, false);
    hold(item.spec, item.rotation, { movingFrom: item });
  }

  function duplicateSelected(): void {
    const item = selectedItem();
    if (!item) return;
    hold(item.spec, item.rotation, {}, item.origin);
  }

  function storeSelected(): void {
    const item = selectedItem();
    if (!item) return;
    grid.remove(item.id);
    grid.store(item.spec);
    removeItemMesh(item.id, true);
    selectedId = null;
    editing = false;
    roomChanged();
    refresh();
    emit();
  }

  function deleteSelected(): void {
    const item = selectedItem();
    if (!item) return;
    grid.remove(item.id);
    removeItemMesh(item.id, true);
    selectedId = null;
    editing = false;
    roomChanged();
    refresh();
    emit();
  }

  /** Pennello su un mobile posato: cambia il suo colore principale con un saltello. */
  function paintItem(id: number, color: PaletteId): void {
    const current = grid.getItem(id);
    if (!current) return;
    const slot = baseOf(current.spec).colorSlots[0].id;
    if (current.spec.colors[slot] === color) return;
    const spec = cloneSpec(current.spec);
    spec.colors[slot] = color;
    const item = grid.updateSpec(id, spec);
    if (!item) return;
    removeItemMesh(id, false);
    addItemMesh(item, 'bump');
    roomChanged();
    refresh();
  }

  function paintSurface(surface: Surface, color: PaletteId): void {
    if (grid.surfaceColor(surface) === color) return;
    grid.setSurfaceColor(surface, color);
    room.setColor(surface, color);
    roomChanged();
  }

  function applyDoc(doc: RoomDoc): void {
    // Un mobile che stavi spostando, o che avevi preso dal Deposito, non
    // rientra: la stanza (e il Deposito) vengono comunque sostituiti.
    const dropHeld = tool.kind === 'holding' && (tool.movingFrom !== null || tool.storageIndex !== null);
    if (dropHeld) tool = { kind: 'idle' };
    hoveredItemId = null;
    setHoveredSurface(null);
    // La selezione sopravvive se il mobile è ancora lì (stessa base, posto e rotazione).
    const sel = selectedItem();
    const selKey = sel ? itemKey(sel) : null;
    selectedId = null;

    // I mobili di adesso, riconosciuti da tipo + posizione + rotazione.
    const before = new Map<string, PlacedItem>();
    for (const item of grid.allItems()) before.set(itemKey(item), item);

    const sizeBefore = `${roomW()}x${roomD()}`;
    const loaded = grid.loadDoc(doc);
    // La stanza ha cambiato misura: tutto si sposta nel mondo 3D (il centro
    // della stanza resta nell'origine) e le cose appese ai muri davanti
    // seguono il loro muro: si riconoscono anche solo da com'è fatto il mobile.
    const resized = sizeBefore !== `${roomW()}x${roomD()}`;
    const pending: PlacedItem[] = [];
    for (const item of loaded) {
      const key = itemKey(item);
      if (key === selKey) selectedId = item.id;
      const old = before.get(key);
      const mesh = old ? meshes.get(old.id) : undefined;
      if (!old || !mesh) {
        if (resized) pending.push(item);
        else addItemMesh(item, 'pop');
        continue;
      }
      before.delete(key);
      meshes.delete(old.id);
      if (sameSpec(old.spec, item.spec)) {
        // Stesso mobile, stesso posto: si tiene il modello che c'è già.
        mesh.userData.itemId = item.id;
        meshes.set(item.id, mesh);
        if (resized) placeItemMesh(mesh, item);
      } else {
        itemsGroup.remove(mesh);
        disposeObject(mesh);
        addItemMesh(item, 'bump');
      }
    }
    for (const item of pending) {
      const old = [...before.values()].find((o) => o.rotation === item.rotation && sameSpec(o.spec, item.spec) && meshes.has(o.id));
      if (!old) {
        addItemMesh(item, 'pop');
        continue;
      }
      before.delete(itemKey(old));
      const mesh = meshes.get(old.id)!;
      meshes.delete(old.id);
      mesh.userData.itemId = item.id;
      meshes.set(item.id, mesh);
      placeItemMesh(mesh, item);
    }
    for (const old of before.values()) removeItemMesh(old.id, true);
    if (selectedId === null) editing = false;

    for (const surface of SURFACES) {
      room.setColor(surface, grid.surfaceColor(surface));
    }

    if (dropHeld) setTool({ kind: 'idle' });
    else {
      refresh();
      emit();
    }
  }

  /** Ogni base sceglie i suoi slot colore: se quello attivo non c'è, si torna al primo. */
  function fixColorSlot(spec: FurnitureSpec): void {
    const slots = baseOf(spec).colorSlots;
    if (!slots.some((c) => c.id === colorSlot)) colorSlot = slots[0].id;
  }

  /**
   * Cambia il mobile in modifica dove si trova (dal pannello o dalla
   * tavolozza). Le scelte vengono ricontrollate (compatibilità tra opzioni);
   * se la nuova forma non ci sta, non succede niente (il pannello spegne
   * apposta quelle opzioni).
   */
  function editSelected(change: (spec: FurnitureSpec) => void): void {
    const item = selectedItem();
    if (!item || !editing) return;
    const draft = cloneSpec(item.spec);
    change(draft);
    const spec = normalizeSpec(draft);
    if (!spec || sameSpec(spec, item.spec)) return;
    const updated = grid.updateSpec(item.id, spec);
    if (!updated) return;
    fixColorSlot(spec);
    removeItemMesh(item.id, false);
    addItemMesh(updated, 'bump');
    roomChanged();
    refresh();
    emit();
  }

  /** Ruota il mobile in mano (l'anteprima gira intorno al suo centro). */
  function rotateHeld(): void {
    if (tool.kind !== 'holding') return;
    if (isWallItem(tool.spec)) {
      // Porte e finestre: si passa sull'altra parete, allo stesso punto.
      const spot = holdOrigin ? placementToSpot(holdOrigin, tool.rotation) : null;
      const next = spotToPlacement(tool.spec, otherWall(tool.spec, spot ?? { side: backWalls()[0], offset: 0 }));
      if (holdOrigin) holdOrigin = next.origin;
      tool = { ...tool, rotation: next.rotation };
      refresh();
      return;
    }
    const rotation = nextRotation(tool.rotation);
    if (holdOrigin) {
      const old = placedFootprint(tool.spec, tool.rotation, { x: 0, z: 0 });
      const next = placedFootprint(tool.spec, rotation, { x: 0, z: 0 });
      holdOrigin = {
        x: Math.round(holdOrigin.x + old.w / 2 - next.w / 2),
        z: Math.round(holdOrigin.z + old.d / 2 - next.d / 2),
      };
    }
    tool = { ...tool, rotation };
    refresh();
  }

  // ---------- Eventi: dito, mouse, gesti della vista ----------

  /** Quanto deve muoversi il dito (o il mouse) perché un tocco diventi un trascinamento. */
  const DRAG_THRESHOLD = { touch: 10, mouse: 5 };

  /** Le dita (o il mouse) appoggiate sul canvas adesso. */
  const pointers = new Map<number, { x: number; y: number }>();
  type Gesture =
    | { kind: 'none' }
    /** Un dito (o il mouse) giù, non ancora mosso: può diventare un tocco o un trascinamento. */
    | { kind: 'press'; id: number; x: number; y: number; touch: boolean; onSelected: boolean; again?: boolean }
    /** Trascini il mobile in mano. */
    | { kind: 'drag'; id: number; touch: boolean }
    /** Sposti la vista con un dito o col mouse. */
    | { kind: 'pan'; id: number; x: number; y: number }
    /** Due dita: sposti e ingrandisci la vista. */
    | { kind: 'pinch'; dist: number; mid: { x: number; y: number } }
    /** Dopo le due dita: si aspetta che tutte le dita si alzino. */
    | { kind: 'wait' };
  let gesture: Gesture = { kind: 'none' };
  /** Spazio tenuto premuto: col mouse trascini la vista. */
  let spaceHeld = false;

  function setInputTouch(touch: boolean): void {
    if (inputTouch === touch) return;
    inputTouch = touch;
    if (touch) {
      // Col dito non c'è passaggio del mouse: niente evidenziazioni "in sospeso".
      lastPointer = null;
      refresh();
    }
    emit();
  }

  /** Due dita: distanza e punto di mezzo. */
  function pinchInfo(): { dist: number; mid: { x: number; y: number } } {
    const [a, b] = [...pointers.values()];
    return { dist: Math.hypot(a.x - b.x, a.y - b.y), mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
  }

  /**
   * Distanza tra il punto dello schermo (x, y) e il centro di un mobile fatto
   * come `spec`, posato in `origin` con `rotation`: tenendola per tutto il
   * trascinamento, il punto preso resta sotto il dito (niente salti).
   * Per porte e finestre conta solo la distanza lungo la parete (in `grab.x`).
   */
  function grabOffset(spec: FurnitureSpec, rotation: Rotation, origin: Cell, x: number, y: number): { x: number; z: number } {
    const { w, d } = placedFootprint(spec, rotation, { x: 0, z: 0 });
    if (isWallItem(spec)) {
      const spot = placementToSpot(origin, rotation);
      setRayAt(x, y);
      const p = wallPointOnRay(raycaster.ray);
      if (!spot || p.side !== spot.side) return { x: 0, z: 0 };
      return { x: spot.offset + Math.max(w, d) / 2 - p.along, z: 0 };
    }
    const p = groundPointAt(x, y);
    if (!p) return { x: 0, z: 0 };
    return { x: origin.x + w / 2 - p.x, z: origin.z + d / 2 - p.z };
  }

  /** Inizio di un trascinamento col dito: il punto dell'anteprima sotto il dito resta sotto il dito. */
  function startTouchDrag(x: number, y: number): void {
    if (tool.kind !== 'holding' || !holdOrigin) return;
    Object.assign(grab, grabOffset(tool.spec, tool.rotation, holdOrigin, x, y));
  }

  /**
   * Porta l'anteprima del mobile in mano sotto il punto dello schermo (x, y),
   * tenendo la distanza `grab`. Porte e finestre scorrono lungo la parete più
   * vicina (e la parete decide da che parte guardano: vedi walls.ts).
   */
  function aimHeldAt(x: number, y: number): void {
    if (tool.kind !== 'holding') return;
    if (isWallItem(tool.spec)) {
      setRayAt(x, y);
      const p = wallPointOnRay(raycaster.ray);
      const len = footprintLength(tool.spec);
      const placed = spotToPlacement(tool.spec, clampSpot(tool.spec, p.side, p.along + grab.x - len / 2));
      holdOrigin = placed.origin;
      if (placed.rotation !== tool.rotation) tool = { ...tool, rotation: placed.rotation };
      return;
    }
    const p = groundPointAt(x, y);
    if (!p) return;
    const { w, d } = placedFootprint(tool.spec, tool.rotation, { x: 0, z: 0 });
    holdOrigin = { x: Math.round(p.x + grab.x - w / 2), z: Math.round(p.z + grab.z - d / 2) };
  }

  /** Il dito trascina l'anteprima, tenendo la stessa distanza dal dito di quando è partito. */
  function dragGhostTo(x: number, y: number): void {
    aimHeldAt(x, y);
    refresh();
  }

  /** Un tocco veloce del dito (senza trascinare). */
  function tap(x: number, y: number): void {
    if (tool.kind === 'holding') {
      // Sull'anteprima = posa; altrove = l'anteprima va lì (si conferma dopo).
      if (touchesGhost(x, y)) {
        placeHeld(repeat);
        return;
      }
      grab.x = 0;
      grab.z = 0;
      aimHeldAt(x, y);
      refresh();
      return;
    }
    lastPointer = { x, y };
    refresh();
    if (tool.kind === 'paint') {
      const color = tool.color;
      if (hoveredItemId !== null) paintItem(hoveredItemId, color);
      else if (hoveredSurface) paintSurface(hoveredSurface, color);
    } else {
      // Tocco sul vuoto = deseleziona; di nuovo sul selezionato = quello sotto (il tappeto).
      select(nextPick(itemsUnderPointer(), selectedId));
    }
  }

  // Anche un tocco sull'interfaccia (catalogo, barre) dice se si sta usando il dito:
  // così un mobile preso dal catalogo col dito compare già in un posto libero.
  window.addEventListener('pointerdown', (event) => setInputTouch(event.pointerType !== 'mouse'), true);

  canvas.addEventListener('pointerdown', (event) => {
    const touch = event.pointerType !== 'mouse';
    setInputTouch(touch);
    try {
      canvas.setPointerCapture(event.pointerId); // il dito resta "nostro" anche se esce dal canvas
    } catch {
      /* puntatore già sparito: niente di grave */
    }
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

    // Due dita: sempre la vista. Quello che faceva il primo dito si ferma lì
    // (un mobile trascinato resta dov'è, ancora in mano).
    if (pointers.size >= 2) {
      if (pointers.size === 2) gesture = { kind: 'pinch', ...pinchInfo() };
      lastPointer = null;
      refresh();
      return;
    }

    if (!touch) {
      lastPointer = { x: event.clientX, y: event.clientY };
      // Tasto centrale, oppure spazio + tasto sinistro: si trascina la vista.
      if (event.button === 1 || (event.button === 0 && spaceHeld)) {
        event.preventDefault();
        gesture = { kind: 'pan', id: event.pointerId, x: event.clientX, y: event.clientY };
        return;
      }
      refresh();
      if (event.button === 2) {
        cancel();
        return;
      }
      if (event.button !== 0) return;
      // Il mouse agisce subito, come sempre.
      if (tool.kind === 'paint') {
        const color = tool.color;
        if (hoveredItemId !== null) paintItem(hoveredItemId, color);
        else if (hoveredSurface) paintSurface(hoveredSurface, color);
      } else if (tool.kind === 'holding') {
        placeHeld(event.shiftKey || repeat);
        return;
      }
      // Col mouse si può trascinare subito qualsiasi mobile (il clic lo seleziona).
      // Un clic sul mobile già selezionato, se non diventa un trascinamento,
      // prende quello che c'è sotto (es. il tappeto): vedi `nextPick`.
      const again = tool.kind === 'idle' && hoveredItemId !== null && hoveredItemId === selectedId;
      if (tool.kind === 'idle' && !again) select(hoveredItemId); // clic sul pavimento vuoto = deseleziona
      const onSelected = tool.kind === 'idle' && hoveredItemId !== null;
      gesture = { kind: 'press', id: event.pointerId, x: event.clientX, y: event.clientY, touch: false, onSelected, again };
      return;
    }

    // Dito: si decide quando si alza (tocco) o quando si muove (trascinamento).
    // Intanto si illumina quello che sta sotto, come conferma.
    let onSelected = false;
    if (tool.kind !== 'holding') {
      lastPointer = { x: event.clientX, y: event.clientY };
      refresh();
      onSelected = tool.kind === 'idle' && hoveredItemId !== null && hoveredItemId === selectedId;
    }
    gesture = { kind: 'press', id: event.pointerId, x: event.clientX, y: event.clientY, touch: true, onSelected };
  });

  canvas.addEventListener('pointermove', (event) => {
    const touch = event.pointerType !== 'mouse';
    if (!touch && pointers.size === 0) setInputTouch(false);
    const known = pointers.get(event.pointerId);
    if (known) {
      known.x = event.clientX;
      known.y = event.clientY;
    }

    if (gesture.kind === 'pinch') {
      if (pointers.size < 2) return;
      const now = pinchInfo();
      const rect = canvas.getBoundingClientRect();
      if (gesture.dist > 0 && now.dist > 0) view.zoomAt(now.mid.x - rect.left, now.mid.y - rect.top, now.dist / gesture.dist);
      view.panBy(now.mid.x - gesture.mid.x, now.mid.y - gesture.mid.y);
      gesture = { kind: 'pinch', ...now };
      return;
    }
    if (gesture.kind === 'wait') return;
    if (gesture.kind === 'pan' && gesture.id === event.pointerId) {
      view.panBy(event.clientX - gesture.x, event.clientY - gesture.y);
      gesture = { ...gesture, x: event.clientX, y: event.clientY };
      return;
    }

    if (gesture.kind === 'press' && gesture.id === event.pointerId) {
      const far = Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) > DRAG_THRESHOLD[gesture.touch ? 'touch' : 'mouse'];
      if (far) {
        const start = gesture;
        if (tool.kind === 'holding' && start.touch) {
          startTouchDrag(start.x, start.y);
          gesture = { kind: 'drag', id: start.id, touch: true };
        } else if (tool.kind === 'idle' && start.onSelected) {
          // Trascini il mobile selezionato: lo prendi in mano e lo porti.
          const item = selectedItem();
          const savedGrab = item && !start.touch ? grabOffset(item.spec, item.rotation, item.origin, start.x, start.y) : { ...grab };
          moveSelected();
          if (!start.touch) Object.assign(grab, savedGrab);
          else startTouchDrag(start.x, start.y);
          gesture = { kind: 'drag', id: start.id, touch: start.touch };
        } else {
          // Dal vuoto, senza niente in mano: si sposta la vista.
          gesture = { kind: 'pan', id: start.id, x: event.clientX, y: event.clientY };
          view.panBy(event.clientX - start.x, event.clientY - start.y);
          if (start.touch) {
            lastPointer = null;
            refresh();
          }
          return;
        }
      }
    }

    if (gesture.kind === 'drag' && gesture.id === event.pointerId && gesture.touch) {
      dragGhostTo(event.clientX, event.clientY);
      return;
    }
    if (!touch) {
      // Mouse: passaggio sopra le cose (e mobile in mano che segue il puntatore).
      lastPointer = { x: event.clientX, y: event.clientY };
      refresh();
    }
  });

  function endPointer(event: PointerEvent, cancelled: boolean): void {
    if (!pointers.has(event.pointerId)) return;
    pointers.delete(event.pointerId);
    const g = gesture;
    if (g.kind === 'pinch' || g.kind === 'wait') {
      gesture = pointers.size === 0 ? { kind: 'none' } : { kind: 'wait' };
    } else {
      gesture = { kind: 'none' };
      if (!cancelled && g.kind === 'press' && g.id === event.pointerId && g.touch) {
        tap(g.x, g.y);
      } else if (!cancelled && g.kind === 'press' && g.id === event.pointerId && g.again && tool.kind === 'idle') {
        // Clic (senza trascinare) sul mobile già selezionato: si passa a quello sotto.
        select(nextPick(itemsUnderPointer(), selectedId));
      } else if (!cancelled && g.kind === 'drag' && g.id === event.pointerId) {
        // Alzato il dito (o il mouse) dopo aver trascinato: si posa, se ci sta.
        // Se non ci sta resta in mano, dov'è (rossa): la sposti o rimetti giù.
        if (tool.kind === 'holding' && target?.valid) placeHeld(repeat);
        grab.x = 0;
        grab.z = 0;
      }
    }
    if (event.pointerType !== 'mouse') {
      lastPointer = null;
      refresh();
    }
  }

  canvas.addEventListener('pointerup', (event) => endPointer(event, false));
  canvas.addEventListener('pointercancel', (event) => endPointer(event, true));

  canvas.addEventListener('pointerleave', (event) => {
    if (event.pointerType !== 'mouse' || pointers.size > 0) return;
    lastPointer = null;
    refresh();
  });

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  // Niente zoom della pagina col gesto di Safari sul canvas (il resto della pagina resta libero).
  canvas.addEventListener('gesturestart', (event) => event.preventDefault());

  // Rotella (e pizzico sul trackpad, che arriva come rotella con Ctrl): zoom intorno al puntatore.
  canvas.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1;
      const delta = event.deltaY * unit;
      const factor = Math.exp(-delta * (event.ctrlKey ? 0.01 : 0.0015));
      const rect = canvas.getBoundingClientRect();
      view.zoomAt(event.clientX - rect.left, event.clientY - rect.top, factor);
    },
    { passive: false },
  );

  // La vista è cambiata: col mouse cambia cosa c'è sotto il puntatore.
  view.onChange(() => {
    if (lastPointer && !inputTouch) refresh();
  });

  /** Vero se il tasto arriva mentre si scrive o si usa un pulsante (lì lo spazio "preme"). */
  const typingTarget = (event: KeyboardEvent) => {
    const el = event.target as HTMLElement | null;
    return !!el && el !== document.body && el !== canvas && el.tagName !== 'HTML';
  };

  window.addEventListener('keyup', (event) => {
    if (event.key === ' ') {
      spaceHeld = false;
      canvas.style.removeProperty('cursor');
      refresh();
    }
  });
  window.addEventListener('blur', () => {
    spaceHeld = false;
  });

  window.addEventListener('keydown', (event) => {
    if (event.altKey) return;
    if (event.key === ' ' && !typingTarget(event)) {
      event.preventDefault();
      if (!spaceHeld) {
        spaceHeld = true;
        canvas.style.cursor = 'grab';
      }
      return;
    }
    if (event.ctrlKey || event.metaKey) {
      // Ctrl/Cmd+D duplica (e non aggiunge la pagina ai preferiti). Ctrl+Z è dell'annulla (main.ts).
      if (event.key.toLowerCase() === 'd') {
        event.preventDefault();
        if (!event.repeat) duplicateSelected();
      }
      return;
    }
    const key = event.key.toLowerCase();
    if (event.repeat && key !== 'r' && !key.startsWith('arrow')) return;
    switch (key) {
      case 'r':
        if (tool.kind === 'holding') rotateHeld();
        else rotateSelected();
        break;
      case 'm':
        moveSelected();
        break;
      case 'e':
        if (selectedItem()) toggleEdit();
        break;
      case 'escape':
        cancel();
        break;
      case 'arrowright':
      case 'arrowleft':
      case 'arrowup':
      case 'arrowdown':
        if (typingTarget(event)) break;
        event.preventDefault();
        nudge(key === 'arrowright' ? 1 : key === 'arrowleft' ? -1 : 0, key === 'arrowdown' ? 1 : key === 'arrowup' ? -1 : 0);
        break;
      case 'delete':
      case 'backspace':
        deleteSelected();
        break;
    }
  });

  function toggleEdit(): void {
    const item = selectedItem();
    if (!item) return;
    editing = !editing;
    fixColorSlot(item.spec);
    emit();
  }

  return {
    update(dt) {
      if (ghost && ghost.visible) {
        // Il fantasma scivola verso la meta (veloce, ma si vede il movimento).
        const k = 1 - Math.exp(-dt * 22);
        ghost.position.x += (ghostGoal.position.x - ghost.position.x) * k;
        ghost.position.z += (ghostGoal.position.z - ghost.position.z) * k;
        ghost.rotation.y += (ghostGoal.angle - ghost.rotation.y) * k;
        ghost.position.y = 0;
        if (ghostHop >= 0) {
          ghostHop += dt;
          const t = Math.min(ghostHop / GHOST_HOP_DURATION, 1);
          ghost.position.y = GHOST_HOP_HEIGHT * Math.sin(Math.PI * t);
          if (t >= 1) ghostHop = -1;
        }
      }
      for (let i = anims.length - 1; i >= 0; i--) {
        const a = anims[i];
        a.elapsed += dt;
        if (a.kind === 'pop') {
          const t = Math.min(a.elapsed / POP_DURATION, 1);
          a.object.scale.setScalar(Math.max(easeOutBack(t), 0.001));
          if (t >= 1) {
            a.object.scale.setScalar(1);
            anims.splice(i, 1);
          }
        } else if (a.kind === 'bump') {
          const t = Math.min(a.elapsed / BUMP_DURATION, 1);
          a.object.scale.setScalar(1 + 0.1 * Math.sin(Math.PI * t));
          if (t >= 1) {
            a.object.scale.setScalar(1);
            anims.splice(i, 1);
          }
        } else if (a.kind === 'slide') {
          const t = Math.min(a.elapsed / SLIDE_DURATION, 1);
          const e = 1 - Math.pow(1 - t, 3);
          a.object.position.lerpVectors(a.from, a.to, e);
          a.object.position.y = 0.1 * Math.sin(Math.PI * t);
          a.object.rotation.y = a.fromAngle + (a.toAngle - a.fromAngle) * e;
          if (t >= 1) anims.splice(i, 1);
        } else if (a.kind === 'nope') {
          const t = Math.min(a.elapsed / NOPE_DURATION, 1);
          a.object.rotation.y = a.angle + 0.12 * Math.sin(t * Math.PI * 4) * (1 - t);
          if (t >= 1) {
            a.object.rotation.y = a.angle;
            anims.splice(i, 1);
          }
        } else {
          const t = Math.min(a.elapsed / VANISH_DURATION, 1);
          a.object.scale.setScalar(Math.max(1 - t * t, 0.001));
          if (t >= 1) {
            itemsGroup.remove(a.object);
            disposeObject(a.object);
            anims.splice(i, 1);
          }
        }
      }
    },

    selectPreset(id) {
      const preset = findPreset(id);
      if (!preset) return;
      const wasSame = tool.kind === 'holding' && tool.presetId === id;
      cancel(); // se stavi spostando un mobile, torna al suo posto
      if (wasSame) return;
      hold(preset.spec, 0, { presetId: id });
    },

    placeHeldNow() {
      placeHeld(repeat);
    },

    rotateHeld,

    toggleRepeat() {
      if (tool.kind !== 'holding' || tool.movingFrom || tool.storageIndex !== null) return;
      repeat = !repeat;
      emit();
    },

    cancel,

    takeFromStorage(index) {
      const spec = grid.storedItems()[index];
      if (!spec) return;
      const wasSame = tool.kind === 'holding' && tool.storageIndex === index;
      cancel();
      if (wasSame) return;
      hold(spec, 0, { storageIndex: index });
    },

    rotateSelected,
    moveSelected,
    duplicateSelected,
    toggleEdit,
    storeSelected,
    deleteSelected,
    deselect: () => select(null),

    setOption(slot, value) {
      editSelected((spec) => {
        spec.options[slot] = value;
      });
    },

    setStyle(style) {
      editSelected((spec) => {
        spec.style = style;
      });
    },

    setColorSlot(slot) {
      const item = selectedItem();
      if (!item || colorSlot === slot) return;
      if (!baseOf(item.spec).colorSlots.some((c) => c.id === slot)) return;
      colorSlot = slot;
      emit();
    },

    resetToPreset() {
      const item = selectedItem();
      const preset = item ? presetForBase(item.spec.base) : undefined;
      if (preset) editSelected((spec) => Object.assign(spec, cloneSpec(preset.spec)));
    },

    chooseColor(color) {
      if (selectedItem() && editing) {
        // Il mobile in modifica cambia il colore scelto nel pannello.
        editSelected((spec) => {
          spec.colors[colorSlot] = color;
        });
      } else if (tool.kind === 'holding') {
        // Il mobile in mano cambia il suo colore principale.
        const slot = baseOf(tool.spec).colorSlots[0].id;
        const spec = cloneSpec(tool.spec);
        spec.colors[slot] = color;
        tool = { ...tool, spec };
        refresh();
        emit();
      } else if (tool.kind === 'paint' && tool.color === color) {
        setTool({ kind: 'idle' });
      } else {
        brushColor = color;
        setTool({ kind: 'paint', color });
      }
    },

    togglePaint() {
      const wasPaint = tool.kind === 'paint';
      cancel();
      if (!wasPaint) setTool({ kind: 'paint', color: brushColor });
    },

    onChange(listener) {
      listeners.push(listener);
      listener(currentState());
    },

    onRoomChange(listener) {
      roomListeners.push(listener);
    },

    applyDoc,

    putBackMoving() {
      if (tool.kind !== 'holding' || !tool.movingFrom) return false;
      cancel();
      return true;
    },

    selectionBox() {
      const item = selectedItem();
      const mesh = item ? meshes.get(item.id) : undefined;
      if (!mesh) return null;
      const box = furnitureBounds(mesh);
      return box.isEmpty() ? null : box;
    },

    nudge,

    showRoomSize(on) {
      roomSizeShown = on;
      updateMeasures();
    },

    measures() {
      if (measureList.length === 0) return [];
      const rect = canvas.getBoundingClientRect();
      const v = new THREE.Vector3();
      return measureList.map((m) => {
        v.set(((m.a.x + m.b.x) / 2) * CELL_SIZE - roomHalfX(), UNDER_TOP, ((m.a.z + m.b.z) / 2) * CELL_SIZE - roomHalfZ());
        v.project(camera);
        return {
          x: rect.left + ((v.x + 1) / 2) * rect.width,
          y: rect.top + ((1 - v.y) / 2) * rect.height,
          text: `${m.cm} cm`,
        };
      });
    },

    selectionAnchor() {
      const item = selectedItem();
      const mesh = item ? meshes.get(item.id) : undefined;
      if (!mesh) return null;
      const box = furnitureBounds(mesh);
      if (box.isEmpty()) return null;
      const rect = canvas.getBoundingClientRect();
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      const v = new THREE.Vector3();
      for (let i = 0; i < 8; i++) {
        v.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z);
        v.project(camera);
        const sx = rect.left + ((v.x + 1) / 2) * rect.width;
        const sy = rect.top + ((1 - v.y) / 2) * rect.height;
        minX = Math.min(minX, sx);
        maxX = Math.max(maxX, sx);
        minY = Math.min(minY, sy);
        maxY = Math.max(maxY, sy);
      }
      return { x: (minX + maxX) / 2, top: minY, bottom: maxY };
    },
  };
}

/** Quante celle è lungo un mobile (il lato lungo dell'impronta: per porte e finestre, lungo la parete). */
function footprintLength(spec: FurnitureSpec): number {
  const { w, d } = placedFootprint(spec, 0, { x: 0, z: 0 });
  return Math.max(w, d);
}

/** "Carta d'identità" di un mobile posato: base e posizione, senza scelte né colori (vedi applyDoc). */
function itemKey(item: PlacedItem): string {
  return `${item.spec.base}@${item.origin.x},${item.origin.z}r${item.rotation}`;
}

/** L'angolo uguale ad `angle` (a giri interi di distanza) più vicino a `from`: si gira sempre per la via breve. */
function nearestAngle(from: number, angle: number): number {
  const turns = Math.round((from - angle) / (Math.PI * 2));
  return angle + turns * Math.PI * 2;
}

const cursorCache = new Map<PaletteId, string>();

/** Cursore a forma di pennello, con la punta del colore scelto. */
function brushCursor(color: PaletteId): string {
  let cursor = cursorCache.get(color);
  if (!cursor) {
    const line = `stroke='#6b5a4b' stroke-width='1.5'`;
    const svg =
      `<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'>` +
      `<g transform='rotate(45 16 16)'>` +
      `<rect x='13' y='2' width='6' height='13' rx='3' fill='${paletteCss('arancione~1')}' ${line}/>` +
      `<rect x='12' y='15' width='8' height='4' fill='${paletteCss('neutro~0')}' ${line}/>` +
      `<path d='M12 19 h8 v4 q-4 6 -8 0z' fill='${paletteCss(color)}' ${line}/>` +
      `</g></svg>`;
    cursor = `url("data:image/svg+xml,${encodeURIComponent(svg)}") 8 24, pointer`;
    cursorCache.set(color, cursor);
  }
  return cursor;
}

/** Riquadro colorato appoggiato sul pavimento (lato 1, si allunga con `scale`). */
function createTile(): THREE.Mesh {
  const geometry = new THREE.PlaneGeometry(1, 1);
  geometry.rotateX(-Math.PI / 2);
  const material = new THREE.MeshBasicMaterial({
    color: COLORS.highlightFree,
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.y = UNDER_TOP + 0.002; // sopra le linee della griglia e sopra un eventuale tappeto
  return mesh;
}

/**
 * Unisce celle in rettangoli: si prende la prima cella libera (in ordine di
 * riga), si allunga lungo x finché ci sono celle, poi lungo z finché tutta la
 * striscia c'è. Per un rettangolo pieno viene un rettangolo solo.
 */
function mergeCells(cells: Cell[]): { x: number; z: number; w: number; d: number }[] {
  const left = new Set(cells.map((c) => `${c.x},${c.z}`));
  const sorted = [...cells].sort((a, b) => a.z - b.z || a.x - b.x);
  const rects: { x: number; z: number; w: number; d: number }[] = [];
  const has = (x: number, z: number) => left.has(`${x},${z}`);
  for (const c of sorted) {
    if (!has(c.x, c.z)) continue;
    let w = 1;
    while (has(c.x + w, c.z)) w++;
    let d = 1;
    while (Array.from({ length: w }, (_, i) => has(c.x + i, c.z + d)).every(Boolean)) d++;
    for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) left.delete(`${c.x + i},${c.z + j}`);
    rects.push({ x: c.x, z: c.z, w, d });
  }
  return rects;
}

/** Libera la memoria della scheda video usata da un oggetto e dai suoi figli. */
function disposeObject(root: THREE.Object3D): void {
  root.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose();
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) m.dispose();
    }
  });
}

/** Curva "a molla": supera un po' la misura finale e poi torna, effetto pop. */
function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}
