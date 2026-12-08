// La stanza: pavimento con griglia e due pareti sui lati posteriori.
// I colori arrivano dalla tavolozza unica (palette.ts) e si possono cambiare.
import * as THREE from 'three';
import {
  CELL_SIZE,
  FLOOR_THICKNESS,
  GRID_LINE_EVERY,
  GRID_SIZE,
  ROOM_HALF,
  WALL_HEIGHT,
  WALL_THICKNESS,
} from './constants';
import type { RoomColors, Surface } from './grid';
import { darker, lighter, paletteHex, type PaletteId } from './palette';

export interface Room {
  group: THREE.Group;
  /** Superficie del pavimento: il mouse la "punta" col raycast. */
  floor: THREE.Mesh;
  /** Pavimento e pareti, ognuno con `userData.surface` = quale superficie è. */
  surfaces: THREE.Mesh[];
  /** Ridipinge una superficie con un colore della tavolozza. */
  setColor(surface: Surface, color: PaletteId): void;
  /** Leggero bagliore quando il pennello ci passa sopra (0 = spento). */
  setGlow(surface: Surface, glow: number): void;
}

/** Quanta "luce propria" hanno le pareti (0 = nessuna). */
const WALL_SELF_LIGHT = 0.16;

function flatMaterial(color: number): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness: 1, metalness: 0, flatShading: true });
}

export function createRoom(colors: RoomColors): Room {
  const group = new THREE.Group();
  const floorParts = createFloor();
  const gridLines = createGridLines();
  const walls = createWalls();
  group.add(floorParts.mesh, gridLines, walls.left, walls.right);
  const trims = { wallLeft: createTrims('wallLeft'), wallRight: createTrims('wallRight') };
  group.add(trims.wallLeft.group, trims.wallRight.group);

  const setColor = (surface: Surface, color: PaletteId) => {
    const hex = paletteHex(color);
    if (surface === 'floor') {
      // Bordi della lastra e linee della griglia: tonalità più scure del pavimento.
      floorParts.top.color.setHex(hex);
      floorParts.side.color.setHex(darker(hex, 0.22));
      (gridLines.material as THREE.LineBasicMaterial).color.setHex(darker(hex, 0.45));
    } else {
      // Le pareti stanno in ombra: col colore pieno sembrerebbero grigie,
      // quindi si mostrano un po' schiarite e con un filo di "luce propria"
      // dello stesso colore (resta sempre il colore della tavolozza).
      const wall = surface === 'wallLeft' ? walls.left : walls.right;
      const shown = lighter(hex, 0.32);
      (wall.material as THREE.MeshStandardMaterial).color.setHex(shown);
      wallTint[surface].setHex(shown).multiplyScalar(WALL_SELF_LIGHT);
      applyEmissive(surface);
      // Battiscopa e bordo in alto: lo stesso colore, molto schiarito (come una cornice bianca "tinta").
      trims[surface].baseboard.color.setHex(lighter(hex, 0.6));
      trims[surface].cap.color.setHex(lighter(hex, 0.5));
    }
  };

  /** "Luce propria" di base delle pareti e bagliore del pennello, sommati. */
  const wallTint = { wallLeft: new THREE.Color(0), wallRight: new THREE.Color(0) };
  const glows: Record<Surface, number> = { floor: 0, wallLeft: 0, wallRight: 0 };
  const applyEmissive = (surface: Surface) => {
    if (surface === 'floor') {
      floorParts.top.emissive.setHex(glows.floor);
      return;
    }
    const mat = (surface === 'wallLeft' ? walls.left : walls.right).material as THREE.MeshStandardMaterial;
    mat.emissive.copy(wallTint[surface]).add(new THREE.Color(glows[surface]));
  };

  const setGlow = (surface: Surface, glow: number) => {
    glows[surface] = glow;
    applyEmissive(surface);
  };

  for (const surface of Object.keys(colors) as Surface[]) setColor(surface, colors[surface]);

  const surfaces = [floorParts.mesh, walls.left, walls.right, ...trims.wallLeft.group.children, ...trims.wallRight.group.children];
  return { group, floor: floorParts.mesh, surfaces: surfaces as THREE.Mesh[], setColor, setGlow };
}

function createFloor(): { mesh: THREE.Mesh; top: THREE.MeshStandardMaterial; side: THREE.MeshStandardMaterial } {
  const size = GRID_SIZE * CELL_SIZE;
  const geometry = new THREE.BoxGeometry(size, FLOOR_THICKNESS, size);
  // Una lastra: faccia di sopra chiara, bordi un po' più scuri.
  // Ordine facce del box: +x, -x, +y, -y, +z, -z
  const top = flatMaterial(0xffffff);
  const side = flatMaterial(0xffffff);
  const floor = new THREE.Mesh(geometry, [side, side, top, side, side, side]);
  // La faccia superiore sta esattamente a y = 0.
  floor.position.y = -FLOOR_THICKNESS / 2;
  floor.receiveShadow = true;
  floor.name = 'floor';
  floor.userData.surface = 'floor';
  return { mesh: floor, top, side };
}

function createGridLines(): THREE.LineSegments {
  const points: THREE.Vector3[] = [];
  const y = 0.002; // appena sopra il pavimento, per non "sfarfallare"
  // Una riga ogni 50 cm, contando dall'angolo delle pareti (le celle da 10 cm
  // sono troppo fitte per disegnarle tutte: si vedono sotto il mobile in mano).
  for (let i = 0; i <= GRID_SIZE; i += GRID_LINE_EVERY) {
    const p = i * CELL_SIZE - ROOM_HALF;
    points.push(new THREE.Vector3(p, y, -ROOM_HALF), new THREE.Vector3(p, y, ROOM_HALF));
    points.push(new THREE.Vector3(-ROOM_HALF, y, p), new THREE.Vector3(ROOM_HALF, y, p));
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({
    color: 0xffffff, // il colore vero lo decide il pavimento (setColor)
    transparent: true,
    opacity: 0.7,
  });
  const lines = new THREE.LineSegments(geometry, material);
  lines.name = 'grid';
  return lines;
}

function createWalls(): { left: THREE.Mesh; right: THREE.Mesh } {
  const length = GRID_SIZE * CELL_SIZE;
  const totalHeight = WALL_HEIGHT + FLOOR_THICKNESS;
  const centerY = totalHeight / 2 - FLOOR_THICKNESS;

  // Parete DESTRA a schermo (lungo l'asse x, dietro la riga z = 0).
  // È più lunga dello spessore per chiudere bene l'angolo.
  const right = new THREE.Mesh(
    new THREE.BoxGeometry(length + WALL_THICKNESS, totalHeight, WALL_THICKNESS),
    flatMaterial(0xffffff),
  );
  right.position.set(-WALL_THICKNESS / 2, centerY, -ROOM_HALF - WALL_THICKNESS / 2);

  // Parete SINISTRA a schermo (lungo l'asse z, dietro la colonna x = 0).
  const left = new THREE.Mesh(
    new THREE.BoxGeometry(WALL_THICKNESS, totalHeight, length),
    flatMaterial(0xffffff),
  );
  left.position.set(-ROOM_HALF - WALL_THICKNESS / 2, centerY, 0);

  for (const wall of [right, left]) {
    wall.castShadow = true;
    wall.receiveShadow = true;
  }
  right.name = 'wall-right';
  right.userData.surface = 'wallRight';
  left.name = 'wall-left';
  left.userData.surface = 'wallLeft';
  return { left, right };
}

/**
 * Rifiniture di una parete: battiscopa lungo il pavimento e bordo sopra la
 * parete (fa vedere lo spessore del muro). Cliccandole col pennello si
 * dipinge la loro parete.
 */
function createTrims(surface: 'wallLeft' | 'wallRight'): {
  group: THREE.Group;
  baseboard: THREE.MeshStandardMaterial;
  cap: THREE.MeshStandardMaterial;
} {
  const length = GRID_SIZE * CELL_SIZE;
  const baseboard = flatMaterial(0xffffff);
  const cap = flatMaterial(0xffffff);
  const group = new THREE.Group();

  const boardH = 0.16;
  const boardT = 0.05;
  const capH = 0.07;
  const capT = WALL_THICKNESS + 0.08;
  const isRight = surface === 'wallRight';
  // Lungo la parete: la destra corre lungo x, la sinistra lungo z.
  const board = new THREE.Mesh(
    isRight ? new THREE.BoxGeometry(length, boardH, boardT) : new THREE.BoxGeometry(boardT, boardH, length),
    baseboard,
  );
  const top = new THREE.Mesh(
    isRight
      ? new THREE.BoxGeometry(length + capT, capH, capT)
      : new THREE.BoxGeometry(capT, capH, length), // l'angolo lo copre già il bordo della parete destra
    cap,
  );
  const wallMid = -ROOM_HALF - WALL_THICKNESS / 2;
  if (isRight) {
    board.position.set(0, boardH / 2, -ROOM_HALF + boardT / 2);
    top.position.set(-capT / 2 + 0.04, WALL_HEIGHT + capH / 2, wallMid);
  } else {
    board.position.set(-ROOM_HALF + boardT / 2, boardH / 2, 0);
    top.position.set(wallMid, WALL_HEIGHT + capH / 2, (capT - WALL_THICKNESS) / 2);
  }
  for (const m of [board, top]) {
    m.castShadow = true;
    m.receiveShadow = true;
    m.userData.surface = surface;
    group.add(m);
  }
  return { group, baseboard, cap };
}
