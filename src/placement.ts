// Interazione col mouse: evidenzia la cella puntata e posa cubi al clic.
// Legge e modifica lo stato in `grid.ts`, poi aggiorna la grafica di conseguenza.
import * as THREE from 'three';
import { CELL_SIZE, COLORS, CUBE_SIZE, ITEM_COLORS, POP_DURATION, cellToWorld, worldToCell } from './constants';
import { Grid, type Cell, type PlacedItem } from './grid';

export interface Placement {
  /** Da chiamare a ogni fotogramma: fa avanzare le animazioni. */
  update(deltaSeconds: number): void;
}

interface Popping {
  mesh: THREE.Mesh;
  elapsed: number;
}

export function createPlacement(opts: {
  scene: THREE.Scene;
  camera: THREE.Camera;
  canvas: HTMLCanvasElement;
  floor: THREE.Mesh;
  grid: Grid;
}): Placement {
  const { scene, camera, canvas, floor, grid } = opts;

  const highlight = createHighlight();
  scene.add(highlight);

  const itemsGroup = new THREE.Group();
  itemsGroup.name = 'items';
  scene.add(itemsGroup);

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const popping: Popping[] = [];
  let hovered: Cell | null = null;
  let colorIndex = 0;

  /** Da coordinate del mouse alla cella puntata (o null se fuori dal pavimento). */
  function cellUnderPointer(event: PointerEvent): Cell | null {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    // Il raggio colpisce pavimento e cubi: se il primo colpito è un cubo,
    // la cella è la sua (così puntare un cubo la segnala come occupata).
    const hits = raycaster.intersectObjects([floor, ...itemsGroup.children], false);
    const hit = hits[0];
    if (!hit) return null;

    const cell = hit.object.userData.cell as Cell | undefined;
    if (cell) return cell;

    // Sul pavimento conta solo la faccia di sopra, non i bordi laterali.
    if (!hit.face || hit.face.normal.y < 0.5) return null;
    return worldToCell(hit.point.x, hit.point.z);
  }

  function refreshHighlight(): void {
    if (!hovered) {
      highlight.visible = false;
      canvas.style.cursor = 'default';
      return;
    }
    const free = grid.isFree(hovered);
    const pos = cellToWorld(hovered.x, hovered.z);
    highlight.position.set(pos.x, highlight.position.y, pos.z);
    (highlight.material as THREE.MeshBasicMaterial).color.setHex(
      free ? COLORS.highlightFree : COLORS.highlightBusy,
    );
    highlight.visible = true;
    canvas.style.cursor = free ? 'pointer' : 'not-allowed';
  }

  function addCubeMesh(item: PlacedItem): void {
    const cell = item.cells[0];
    const pos = cellToWorld(cell.x, cell.z);
    // Il "perno" del cubo è alla base, così il pop cresce dal pavimento verso l'alto.
    const geometry = new THREE.BoxGeometry(CUBE_SIZE, CUBE_SIZE, CUBE_SIZE);
    geometry.translate(0, CUBE_SIZE / 2, 0);
    const material = new THREE.MeshStandardMaterial({
      color: item.color,
      roughness: 0.9,
      metalness: 0,
      flatShading: true,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(pos.x, 0, pos.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.cell = { ...cell };
    mesh.userData.itemId = item.id;
    mesh.scale.setScalar(0.001);
    itemsGroup.add(mesh);
    popping.push({ mesh, elapsed: 0 });
  }

  canvas.addEventListener('pointermove', (event) => {
    hovered = cellUnderPointer(event);
    refreshHighlight();
  });

  canvas.addEventListener('pointerleave', () => {
    hovered = null;
    refreshHighlight();
  });

  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return; // solo tasto sinistro
    const cell = cellUnderPointer(event);
    if (!cell) return;
    const color = ITEM_COLORS[colorIndex % ITEM_COLORS.length];
    const item = grid.place([cell], color);
    if (item) {
      colorIndex++;
      addCubeMesh(item);
    }
    hovered = cell;
    refreshHighlight();
  });

  return {
    update(dt) {
      for (let i = popping.length - 1; i >= 0; i--) {
        const p = popping[i];
        p.elapsed += dt;
        const t = Math.min(p.elapsed / POP_DURATION, 1);
        p.mesh.scale.setScalar(Math.max(easeOutBack(t), 0.001));
        if (t >= 1) {
          p.mesh.scale.setScalar(1);
          popping.splice(i, 1);
        }
      }
    },
  };
}

/** Riquadro colorato appoggiato sulla cella, appena sopra il pavimento. */
function createHighlight(): THREE.Mesh {
  const size = CELL_SIZE * 0.96;
  const geometry = new THREE.PlaneGeometry(size, size);
  geometry.rotateX(-Math.PI / 2);
  const material = new THREE.MeshBasicMaterial({
    color: COLORS.highlightFree,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.y = 0.004; // sopra le linee della griglia
  mesh.visible = false;
  mesh.name = 'highlight';
  return mesh;
}

/** Curva "a molla": supera un po' la misura finale e poi torna, effetto pop. */
function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}
