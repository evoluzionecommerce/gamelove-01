// Interazione col mouse e la tastiera: tenere un mobile "in mano" (anteprima
// fantasma), ruotarlo, posarlo, riprenderlo, eliminarlo.
// Legge e modifica lo stato in `grid.ts`, poi aggiorna la grafica di conseguenza.
import * as THREE from 'three';
import { CELL_SIZE, COLORS, GRID_SIZE, POP_DURATION, ROOM_HALF, cellToWorld } from './constants';
import { findEntry, type CatalogEntry } from './catalog';
import { buildModel } from './models';
import { Grid, footprintCells, footprintSize, type Cell, type PlacedItem, type Rotation } from './grid';

/** Cosa sta facendo il giocatore in questo momento. */
export type Tool =
  | { kind: 'idle' }
  | { kind: 'holding'; entry: CatalogEntry; rotation: Rotation; movingFrom: PlacedItem | null }
  | { kind: 'erase' };

export interface PlacementState {
  tool: Tool['kind'];
  /** Il mobile in mano (id del catalogo), se c'è. */
  entryId: string | null;
  /** Vero se il mobile in mano era già posato e lo stiamo spostando. */
  moving: boolean;
}

export interface Placement {
  /** Da chiamare a ogni fotogramma: fa avanzare le animazioni. */
  update(deltaSeconds: number): void;
  /** Prende in mano un mobile del catalogo (se è già in mano, lo rimette giù). */
  selectEntry(id: string): void;
  /** Accende o spegne la gomma. */
  toggleEraser(): void;
  /** Avvisa quando cambia lo strumento (per aggiornare la barra e le istruzioni). */
  onChange(listener: (state: PlacementState) => void): void;
}

interface Anim {
  object: THREE.Object3D;
  elapsed: number;
  kind: 'pop' | 'vanish';
}

const VANISH_DURATION = 0.16;
/** Colori dell'evidenziazione al passaggio del mouse (si sommano al colore del mobile). */
const HOVER_GLOW = 0x4a4028;
const ERASE_GLOW = 0x9a2020;

export function createPlacement(opts: {
  scene: THREE.Scene;
  camera: THREE.Camera;
  canvas: HTMLCanvasElement;
  floor: THREE.Mesh;
  grid: Grid;
}): Placement {
  const { scene, camera, canvas, floor, grid } = opts;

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

  let tool: Tool = { kind: 'idle' };
  let ghost: THREE.Group | null = null;
  let ghostEntryId: string | null = null;
  /** Ultima posizione del mouse sul canvas (null = mouse fuori). */
  let lastPointer: { x: number; y: number } | null = null;
  /** Mobile posato sotto il mouse (quando non abbiamo niente in mano). */
  let hoveredItemId: number | null = null;
  /** Dove il fantasma si poserebbe adesso, se il clic fosse valido. */
  let target: { origin: Cell; cells: Cell[]; valid: boolean } | null = null;

  // ---------- Stato e notifiche ----------

  function emit(): void {
    const state: PlacementState = {
      tool: tool.kind,
      entryId: tool.kind === 'holding' ? tool.entry.id : null,
      moving: tool.kind === 'holding' && tool.movingFrom !== null,
    };
    for (const l of listeners) l(state);
  }

  function setTool(next: Tool): void {
    tool = next;
    setHovered(null);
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

  // ---------- Grafica ----------

  /** Centro dell'impronta nel mondo, data la cella d'origine e la misura. */
  function footprintCenter(origin: Cell, w: number, d: number): THREE.Vector3 {
    const first = cellToWorld(origin.x, origin.z);
    return new THREE.Vector3(first.x + ((w - 1) / 2) * CELL_SIZE, 0, first.z + ((d - 1) / 2) * CELL_SIZE);
  }

  function addItemMesh(item: PlacedItem): void {
    const entry = findEntry(item.catalogId);
    if (!entry) return;
    const { w, d } = footprintSize(entry.width, entry.depth, item.rotation);
    const group = buildModel(entry.model, entry.width, entry.depth, item.color);
    group.position.copy(footprintCenter(item.origin, w, d));
    group.rotation.y = (-Math.PI / 2) * item.rotation;
    group.userData.itemId = item.id;
    group.scale.setScalar(0.001);
    itemsGroup.add(group);
    meshes.set(item.id, group);
    anims.push({ object: group, elapsed: 0, kind: 'pop' });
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

  /** Crea (o riusa) il fantasma del mobile in mano: stesso modello, semitrasparente. */
  function ensureGhost(entry: CatalogEntry): THREE.Group {
    if (ghost && ghostEntryId === entry.id) return ghost;
    if (ghost) {
      scene.remove(ghost);
      disposeObject(ghost);
    }
    ghost = buildModel(entry.model, entry.width, entry.depth, entry.color);
    ghost.traverse((o) => {
      if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshStandardMaterial) {
        o.castShadow = false;
        o.receiveShadow = false;
        o.material.transparent = true;
        o.material.opacity = 0.6;
        o.userData.baseColor = o.material.color.getHex();
      }
    });
    ghost.name = 'ghost';
    ghostEntryId = entry.id;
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
    if (tool.kind === 'holding') {
      setHovered(null);
      const g = ensureGhost(tool.entry);
      const p = groundPointInCells();
      const { w, d } = footprintSize(tool.entry.width, tool.entry.depth, tool.rotation);
      // Il centro dell'impronta segue il mouse e "scatta" sulle celle.
      const origin = p ? { x: Math.round(p.x - w / 2), z: Math.round(p.z - d / 2) } : null;
      const tooFar =
        !origin ||
        origin.x + w < -2 ||
        origin.z + d < -2 ||
        origin.x > GRID_SIZE + 2 ||
        origin.z > GRID_SIZE + 2;
      if (!origin || tooFar) {
        g.visible = false;
        tiles.visible = false;
        canvas.style.cursor = 'default';
        return;
      }
      const cells = footprintCells(origin, w, d);
      const valid = grid.canPlace(cells);
      target = { origin, cells, valid };
      g.position.copy(footprintCenter(origin, w, d));
      g.rotation.y = (-Math.PI / 2) * tool.rotation;
      g.visible = true;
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
      catalogId: tool.entry.id,
      origin: target.origin,
      rotation: tool.rotation,
      cells: target.cells,
      color: tool.movingFrom?.color ?? tool.entry.color,
    });
    if (!item) return;
    addItemMesh(item);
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
    }
    if (tool.kind !== 'idle') setTool({ kind: 'idle' });
  }

  function pickUp(id: number): void {
    const item = grid.remove(id);
    if (!item) return;
    const entry = findEntry(item.catalogId);
    removeItemMesh(id, false);
    if (!entry) return;
    setTool({ kind: 'holding', entry, rotation: item.rotation, movingFrom: item });
  }

  function erase(id: number): void {
    if (!grid.remove(id)) return;
    if (hoveredItemId === id) hoveredItemId = null;
    removeItemMesh(id, true);
    refresh();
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
      if (tool.kind === 'holding') placeHeld();
      else if (hoveredItemId !== null) {
        if (tool.kind === 'erase') erase(hoveredItemId);
        else pickUp(hoveredItemId);
      }
    } else if (event.button === 2) {
      if (tool.kind === 'holding') cancel();
      else if (hoveredItemId !== null) erase(hoveredItemId);
    }
  });

  window.addEventListener('keydown', (event) => {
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

    selectEntry(id) {
      const entry = findEntry(id);
      if (!entry) return;
      const wasSame = tool.kind === 'holding' && tool.entry.id === id && !tool.movingFrom;
      cancel(); // se stavi spostando un mobile, torna al suo posto
      if (!wasSame) setTool({ kind: 'holding', entry, rotation: 0, movingFrom: null });
    },

    toggleEraser() {
      const wasErase = tool.kind === 'erase';
      cancel();
      if (!wasErase) setTool({ kind: 'erase' });
    },

    onChange(listener) {
      listeners.push(listener);
      listener({ tool: tool.kind, entryId: null, moving: false });
    },
  };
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
