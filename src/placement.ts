// Interazione col mouse e la tastiera: tenere un mobile "in mano" (anteprima
// fantasma), ruotarlo, posarlo, riprenderlo, eliminarlo, colorarlo col pennello.
// Legge e modifica lo stato in `grid.ts`, poi aggiorna la grafica di conseguenza.
import * as THREE from 'three';
import { CELL_SIZE, COLORS, GRID_SIZE, POP_DURATION, ROOM_HALF, cellToWorld } from './constants';
import { CONTACT_SHADOW } from './furniture/kit';
import { buildFurniture } from './furniture/builder';
import { PRESETS, findPreset } from './furniture/presets';
import { baseOf, cloneSpec, normalizeSpec, sameSpec, specKey } from './furniture/spec';
import type { ColorSlotId, FurnitureSpec, StyleId } from './furniture/types';
import { Grid, placedFootprint, type Cell, type PlacedItem, type Rotation, type Surface } from './grid';
import { paletteCss, type PaletteId } from './palette';
import type { Room } from './room';
import type { RoomDoc } from './roomDoc';

/** Cosa sta facendo il giocatore in questo momento. */
export type Tool =
  | { kind: 'idle' }
  /**
   * Un mobile in mano: com'è fatto (`spec`), da quale preset del catalogo
   * viene (null se l'hai ripreso dalla stanza), come è ruotato e, se lo stai
   * spostando, com'era prima di prenderlo.
   */
  | { kind: 'holding'; spec: FurnitureSpec; presetId: string | null; rotation: Rotation; movingFrom: PlacedItem | null }
  | { kind: 'erase' }
  /** Pennello: un clic su mobile, pavimento o parete lo colora con `color`. */
  | { kind: 'paint'; color: PaletteId };

export interface PlacementState {
  tool: Tool['kind'];
  /** Il preset del catalogo in mano, se c'è. */
  presetId: string | null;
  /** Com'è fatto il mobile in mano (null se non hai niente in mano). */
  held: FurnitureSpec | null;
  /** Vero se il mobile in mano è diverso dal preset di partenza. */
  customized: boolean;
  /** Vero se il mobile in mano era già posato e lo stiamo spostando. */
  moving: boolean;
  /** Quale dei due colori del mobile in mano cambia la tavolozza. */
  colorSlot: ColorSlotId;
  /** Colore evidenziato nella tavolozza: quello dello slot attivo o del pennello. */
  color: PaletteId | null;
  /** Com'esce ogni preset del catalogo (l'ultima personalizzazione). */
  presetSpecs: Readonly<Record<string, FurnitureSpec>>;
}

export interface Placement {
  /** Da chiamare a ogni fotogramma: fa avanzare le animazioni. */
  update(deltaSeconds: number): void;
  /** Prende in mano un preset del catalogo (se è già in mano, lo rimette giù). */
  selectPreset(id: string): void;
  /** Pannello: cambia l'opzione di uno slot del mobile in mano. */
  setOption(slot: string, value: string): void;
  /** Pannello: cambia lo stile del mobile in mano. */
  setStyle(style: StyleId): void;
  /** Pannello: sceglie quale dei due colori cambia la tavolozza. */
  setColorSlot(slot: ColorSlotId): void;
  /** Pannello: riporta il mobile in mano com'era il suo preset. */
  resetToPreset(): void;
  /** Accende o spegne la gomma. */
  toggleEraser(): void;
  /**
   * Clic su un colore della tavolozza: con un mobile in mano lo tinge,
   * altrimenti prende il pennello di quel colore (stesso colore = posa il pennello).
   */
  chooseColor(color: PaletteId): void;
  /** Prende o posa il pennello (con l'ultimo colore usato). */
  togglePaint(): void;
  /** Avvisa quando cambia lo strumento (per aggiornare la barra e le istruzioni). */
  onChange(listener: (state: PlacementState) => void): void;
  /**
   * Avvisa dopo ogni azione che può aver cambiato la stanza (posa, spostamento,
   * eliminazione, colore). Serve al salvataggio e all'annulla/ripeti.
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
}

interface Anim {
  object: THREE.Object3D;
  elapsed: number;
  kind: 'pop' | 'vanish' | 'bump';
}

const VANISH_DURATION = 0.16;
/** Saltello del mobile in mano quando scatta di cella o ruota. */
const GHOST_HOP_DURATION = 0.16;
const GHOST_HOP_HEIGHT = 0.12;
/** Piccolo "saltello" quando un mobile cambia colore. */
const BUMP_DURATION = 0.24;
/** Colori dell'evidenziazione al passaggio del mouse (si sommano al colore del mobile). */
const HOVER_GLOW = 0x4a4028;
const ERASE_GLOW = 0x9a2020;
/** Bagliore leggero su pavimento e pareti quando ci passa sopra il pennello. */
const SURFACE_GLOW = 0x2a2418;

export function createPlacement(opts: {
  scene: THREE.Scene;
  camera: THREE.Camera;
  canvas: HTMLCanvasElement;
  room: Room;
  grid: Grid;
}): Placement {
  const { scene, camera, canvas, room, grid } = opts;
  const floor = room.floor;

  const itemsGroup = new THREE.Group();
  itemsGroup.name = 'items';
  scene.add(itemsGroup);

  /** Riquadri colorati sotto il fantasma, uno per cella. */
  const tiles = new THREE.Group();
  tiles.name = 'footprint';
  scene.add(tiles);

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const meshes = new Map<number, THREE.Group>();
  const anims: Anim[] = [];
  const listeners: ((s: PlacementState) => void)[] = [];
  const roomListeners: (() => void)[] = [];

  let tool: Tool = { kind: 'idle' };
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
  /** Mobile posato sotto il mouse (quando non abbiamo niente in mano). */
  let hoveredItemId: number | null = null;
  /** Pavimento o parete sotto il pennello. */
  let hoveredSurface: Surface | null = null;
  /** Ultima personalizzazione di ogni preset del catalogo (dura finché la pagina è aperta). */
  const presetSpecs: Record<string, FurnitureSpec> = Object.fromEntries(PRESETS.map((p) => [p.id, cloneSpec(p.spec)]));
  /** Quale colore del mobile in mano cambia la tavolozza. */
  let colorSlot: ColorSlotId = 'fabric';
  /** Ultimo colore usato col pennello. */
  let brushColor: PaletteId = 'pesca';
  /** Dove il fantasma si poserebbe adesso, se il clic fosse valido. */
  let target: { origin: Cell; cells: Cell[]; valid: boolean } | null = null;

  // ---------- Stato e notifiche ----------

  function currentState(): PlacementState {
    const held = tool.kind === 'holding' ? tool : null;
    const preset = held?.presetId ? findPreset(held.presetId) : undefined;
    return {
      tool: tool.kind,
      presetId: held?.presetId ?? null,
      held: held ? cloneSpec(held.spec) : null,
      customized: !!preset && !!held && !sameSpec(preset.spec, held.spec),
      moving: !!held?.movingFrom,
      colorSlot,
      color: held ? held.spec.colors[colorSlot] : tool.kind === 'paint' ? tool.color : null,
      presetSpecs: { ...presetSpecs },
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
    setHovered(null);
    setHoveredSurface(null);
    refresh();
    emit();
  }

  // ---------- Mouse -> mondo ----------

  function setPointerRay(): boolean {
    if (!lastPointer) return false;
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((lastPointer.x - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((lastPointer.y - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    return true;
  }

  /** Punto del pavimento (anche fuori dalla stanza) sotto il mouse, in "unità cella". */
  function groundPointInCells(): { x: number; z: number } | null {
    if (!setPointerRay()) return null;
    const hit = raycaster.ray.intersectPlane(groundPlane, new THREE.Vector3());
    if (!hit) return null;
    return { x: (hit.x + ROOM_HALF) / CELL_SIZE, z: (hit.z + ROOM_HALF) / CELL_SIZE };
  }

  /** Il mobile posato sotto il mouse, se c'è (il pavimento lo "copre" se sta davanti). */
  function itemUnderPointer(): number | null {
    if (!setPointerRay()) return null;
    const hits = raycaster.intersectObjects([floor, ...itemsGroup.children], true);
    for (const hit of hits) {
      let obj: THREE.Object3D | null = hit.object;
      while (obj && obj.userData.itemId === undefined) obj = obj.parent;
      if (obj) {
        const id = obj.userData.itemId as number;
        if (meshes.has(id) && !obj.userData.vanishing) return id;
      }
      if (hit.object === floor) return null;
    }
    return null;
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
        if (meshes.has(id) && !obj.userData.vanishing) return { item: id };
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

  function addItemMesh(item: PlacedItem, anim: 'pop' | 'bump' = 'pop'): void {
    const { w, d } = placedFootprint(item.spec, item.rotation, item.origin);
    const group = buildFurniture(item.spec);
    group.position.copy(footprintCenter(item.origin, w, d));
    group.rotation.y = (-Math.PI / 2) * item.rotation;
    group.userData.itemId = item.id;
    if (anim === 'pop') group.scale.setScalar(0.001);
    itemsGroup.add(group);
    meshes.set(item.id, group);
    anims.push({ object: group, elapsed: 0, kind: anim });
  }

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
        o.material.emissive.setHex(color);
      }
    });
  }

  function setHovered(id: number | null): void {
    if (hoveredItemId === id) return;
    if (hoveredItemId !== null) {
      const old = meshes.get(hoveredItemId);
      if (old) setGlow(old, 0);
    }
    hoveredItemId = id;
    if (id !== null) {
      const mesh = meshes.get(id);
      if (mesh) setGlow(mesh, tool.kind === 'erase' ? ERASE_GLOW : HOVER_GLOW);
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
      if (o.name === CONTACT_SHADOW) o.visible = false;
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
    ghostKey = key;
    if (hadGhost && keep) {
      // Stesso mobile appena personalizzato: riparte da dove era, con un saltello.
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
    ghost.traverse((o) => {
      if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshStandardMaterial) {
        o.material.color.setHex(o.userData.baseColor as number);
        if (!valid) o.material.color.lerp(red, 0.65);
      }
    });
  }

  /** Dà al fantasma la nuova meta; se cambia cella o rotazione fa un saltello. */
  function moveGhostTo(g: THREE.Group, position: THREE.Vector3, angle: number): void {
    // Si ruota sempre per la via breve (es. da 270° a 0° fa un quarto di giro, non tre).
    const turns = Math.round((g.rotation.y - angle) / (Math.PI * 2));
    const goalAngle = angle + turns * Math.PI * 2;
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

  function showTiles(cells: Cell[], valid: boolean): void {
    while (tiles.children.length < cells.length) tiles.add(createTile());
    tiles.children.forEach((tile, i) => {
      const cell = cells[i];
      tile.visible = cell !== undefined;
      if (!cell) return;
      const pos = cellToWorld(cell.x, cell.z);
      tile.position.set(pos.x, tile.position.y, pos.z);
      const mat = (tile as THREE.Mesh).material as THREE.MeshBasicMaterial;
      mat.color.setHex(valid ? COLORS.highlightFree : COLORS.highlightBusy);
    });
    tiles.visible = true;
  }

  /** Ricalcola anteprima, evidenziazioni e cursore in base a mouse e strumento. */
  function refresh(): void {
    target = null;
    if (tool.kind === 'paint') {
      if (ghost) ghost.visible = false;
      tiles.visible = false;
      const t = paintTargetUnderPointer();
      setHovered(t && 'item' in t ? t.item : null);
      setHoveredSurface(t && 'surface' in t ? t.surface : null);
      canvas.style.cursor = t ? brushCursor(tool.color) : 'default';
      return;
    }
    setHoveredSurface(null);
    if (tool.kind === 'holding') {
      setHovered(null);
      const g = ensureGhost(tool.spec);
      const p = groundPointInCells();
      const { w, d } = placedFootprint(tool.spec, tool.rotation, { x: 0, z: 0 });
      // Il centro dell'impronta segue il mouse e "scatta" sulle celle. Se il
      // mouse è fuori (per esempio sul pannello) e stai spostando un mobile,
      // l'anteprima resta al suo posto di prima: vedi le modifiche lì.
      const origin = p
        ? { x: Math.round(p.x - w / 2), z: Math.round(p.z - d / 2) }
        : tool.movingFrom
          ? { ...tool.movingFrom.origin }
          : null;
      const tooFar =
        !origin ||
        origin.x + w < -2 ||
        origin.z + d < -2 ||
        origin.x > GRID_SIZE + 2 ||
        origin.z > GRID_SIZE + 2;
      if (!origin || tooFar) {
        g.visible = false;
        ghostSnap = true;
        tiles.visible = false;
        canvas.style.cursor = 'default';
        return;
      }
      const { cells } = placedFootprint(tool.spec, tool.rotation, origin);
      const valid = grid.canPlace(cells);
      target = { origin, cells, valid };
      moveGhostTo(g, footprintCenter(origin, w, d), (-Math.PI / 2) * tool.rotation);
      tintGhost(valid);
      showTiles(cells, valid);
      canvas.style.cursor = valid ? 'pointer' : 'not-allowed';
      return;
    }

    // Niente in mano: si evidenzia il mobile sotto il mouse.
    if (ghost) ghost.visible = false;
    tiles.visible = false;
    const id = itemUnderPointer();
    setHovered(id);
    if (id === null) canvas.style.cursor = 'default';
    else canvas.style.cursor = tool.kind === 'erase' ? 'pointer' : 'grab';
  }

  // ---------- Azioni ----------

  function placeHeld(): void {
    if (tool.kind !== 'holding' || !target || !target.valid) return;
    const item = grid.place({
      spec: tool.spec,
      origin: target.origin,
      rotation: tool.rotation,
      cells: target.cells,
    });
    if (!item) return;
    addItemMesh(item);
    roomChanged();
    // Dopo uno spostamento si torna a mani libere; dal catalogo si può
    // continuare a posare lo stesso mobile.
    if (tool.movingFrom) setTool({ kind: 'idle' });
    else refresh();
  }

  /** Esc: rimette giù quello che hai in mano (se lo stavi spostando, torna al suo posto). */
  function cancel(): void {
    if (tool.kind === 'holding' && tool.movingFrom) {
      const { id: _old, ...spec } = tool.movingFrom;
      const item = grid.place(spec);
      if (item) addItemMesh(item);
      roomChanged();
    }
    if (tool.kind !== 'idle') setTool({ kind: 'idle' });
  }

  function pickUp(id: number): void {
    const item = grid.remove(id);
    if (!item) return;
    removeItemMesh(id, false);
    holdSpec(item.spec);
    setTool({ kind: 'holding', spec: cloneSpec(item.spec), presetId: null, rotation: item.rotation, movingFrom: item });
  }

  function erase(id: number): void {
    if (!grid.remove(id)) return;
    if (hoveredItemId === id) hoveredItemId = null;
    removeItemMesh(id, true);
    roomChanged();
    refresh();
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
    setHovered(null);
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
    // Un mobile che stavi spostando non rientra: la stanza viene comunque sostituita.
    const wasMoving = tool.kind === 'holding' && tool.movingFrom !== null;
    if (wasMoving) tool = { kind: 'idle' };
    setHovered(null);
    setHoveredSurface(null);

    // I mobili di adesso, riconosciuti da tipo + posizione + rotazione.
    const before = new Map<string, PlacedItem>();
    for (const item of grid.allItems()) before.set(itemKey(item), item);

    for (const item of grid.loadDoc(doc)) {
      const key = itemKey(item);
      const old = before.get(key);
      const mesh = old ? meshes.get(old.id) : undefined;
      if (!old || !mesh) {
        addItemMesh(item, 'pop');
        continue;
      }
      before.delete(key);
      meshes.delete(old.id);
      if (sameSpec(old.spec, item.spec)) {
        // Stesso mobile, stesso posto: si tiene il modello che c'è già.
        mesh.userData.itemId = item.id;
        meshes.set(item.id, mesh);
      } else {
        itemsGroup.remove(mesh);
        disposeObject(mesh);
        addItemMesh(item, 'bump');
      }
    }
    for (const old of before.values()) removeItemMesh(old.id, true);

    for (const surface of ['floor', 'wallLeft', 'wallRight'] as const) {
      room.setColor(surface, grid.surfaceColor(surface));
    }

    if (wasMoving) setTool({ kind: 'idle' });
    else refresh();
  }

  /** Ogni base sceglie i suoi slot colore: se quello attivo non c'è, si torna al primo. */
  function holdSpec(spec: FurnitureSpec): void {
    const slots = baseOf(spec).colorSlots;
    if (!slots.some((c) => c.id === colorSlot)) colorSlot = slots[0].id;
  }

  /**
   * Cambia il mobile in mano (dal pannello o dalla tavolozza). Le scelte
   * vengono ricontrollate (compatibilità tra opzioni) e, se viene dal
   * catalogo, il catalogo se lo ricorda per la prossima volta.
   */
  function editHeld(change: (spec: FurnitureSpec) => void): void {
    if (tool.kind !== 'holding') return;
    const draft = cloneSpec(tool.spec);
    change(draft);
    const spec = normalizeSpec(draft);
    if (!spec || sameSpec(spec, tool.spec)) return;
    tool = { ...tool, spec };
    holdSpec(spec);
    if (tool.presetId) presetSpecs[tool.presetId] = cloneSpec(spec);
    refresh();
    emit();
  }

  function rotate(): void {
    if (tool.kind !== 'holding') return;
    tool = { ...tool, rotation: ((tool.rotation + 1) % 4) as Rotation };
    refresh();
  }

  // ---------- Eventi ----------

  canvas.addEventListener('pointermove', (event) => {
    lastPointer = { x: event.clientX, y: event.clientY };
    refresh();
  });

  canvas.addEventListener('pointerleave', () => {
    lastPointer = null;
    refresh();
  });

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  canvas.addEventListener('pointerdown', (event) => {
    lastPointer = { x: event.clientX, y: event.clientY };
    refresh();
    if (event.button === 0) {
      if (tool.kind === 'paint') {
        const color = tool.color;
        if (hoveredItemId !== null) paintItem(hoveredItemId, color);
        else if (hoveredSurface) paintSurface(hoveredSurface, color);
      } else if (tool.kind === 'holding') placeHeld();
      else if (hoveredItemId !== null) {
        if (tool.kind === 'erase') erase(hoveredItemId);
        else pickUp(hoveredItemId);
      }
    } else if (event.button === 2) {
      if (tool.kind === 'holding' || tool.kind === 'paint') cancel();
      else if (hoveredItemId !== null) erase(hoveredItemId);
    }
  });

  window.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return; // es. Ctrl+Z è dell'annulla
    if (event.repeat && event.key !== 'r' && event.key !== 'R') return;
    switch (event.key) {
      case 'r':
      case 'R':
        rotate();
        break;
      case 'Escape':
        cancel();
        break;
      case 'Delete':
      case 'Backspace':
        if (tool.kind !== 'holding' && hoveredItemId !== null) erase(hoveredItemId);
        break;
    }
  });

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
      const spec = presetSpecs[id];
      if (!spec) return;
      const wasSame = tool.kind === 'holding' && tool.presetId === id && !tool.movingFrom;
      cancel(); // se stavi spostando un mobile, torna al suo posto
      if (wasSame) return;
      holdSpec(spec);
      setTool({ kind: 'holding', spec: cloneSpec(spec), presetId: id, rotation: 0, movingFrom: null });
    },

    setOption(slot, value) {
      editHeld((spec) => {
        spec.options[slot] = value;
      });
    },

    setStyle(style) {
      editHeld((spec) => {
        spec.style = style;
      });
    },

    setColorSlot(slot) {
      if (tool.kind !== 'holding' || colorSlot === slot) return;
      if (!baseOf(tool.spec).colorSlots.some((c) => c.id === slot)) return;
      colorSlot = slot;
      emit();
    },

    resetToPreset() {
      if (tool.kind !== 'holding' || !tool.presetId) return;
      const preset = findPreset(tool.presetId);
      if (preset) editHeld((spec) => Object.assign(spec, cloneSpec(preset.spec)));
    },

    toggleEraser() {
      const wasErase = tool.kind === 'erase';
      cancel();
      if (!wasErase) setTool({ kind: 'erase' });
    },

    chooseColor(color) {
      if (tool.kind === 'holding') {
        // Il mobile in mano cambia il colore dello slot attivo (tessuto o struttura).
        editHeld((spec) => {
          spec.colors[colorSlot] = color;
        });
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
  };
}

/** "Carta d'identità" di un mobile posato: base e posizione, senza scelte né colori (vedi applyDoc). */
function itemKey(item: PlacedItem): string {
  return `${item.spec.base}@${item.origin.x},${item.origin.z}r${item.rotation}`;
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
      `<rect x='13' y='2' width='6' height='13' rx='3' fill='${paletteCss('nocciola')}' ${line}/>` +
      `<rect x='12' y='15' width='8' height='4' fill='${paletteCss('crema')}' ${line}/>` +
      `<path d='M12 19 h8 v4 q-4 6 -8 0z' fill='${paletteCss(color)}' ${line}/>` +
      `</g></svg>`;
    cursor = `url("data:image/svg+xml,${encodeURIComponent(svg)}") 8 24, pointer`;
    cursorCache.set(color, cursor);
  }
  return cursor;
}

/** Riquadro colorato appoggiato su una cella, appena sopra il pavimento. */
function createTile(): THREE.Mesh {
  const size = CELL_SIZE * 0.94;
  const geometry = new THREE.PlaneGeometry(size, size);
  geometry.rotateX(-Math.PI / 2);
  const material = new THREE.MeshBasicMaterial({
    color: COLORS.highlightFree,
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.y = 0.004; // sopra le linee della griglia
  return mesh;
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
