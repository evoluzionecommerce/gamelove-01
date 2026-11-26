// La stanza: pavimento con griglia e due pareti sui lati posteriori.
// I colori arrivano dalla tavolozza unica (palette.ts) e si possono cambiare.
import * as THREE from 'three';
import {
  CELL_SIZE,
  FLOOR_THICKNESS,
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

function flatMaterial(color: number): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness: 1, metalness: 0, flatShading: true });
}

export function createRoom(colors: RoomColors): Room {
  const group = new THREE.Group();
  const floorParts = createFloor();
  const gridLines = createGridLines();
  const walls = createWalls();
  group.add(floorParts.mesh, gridLines, walls.left, walls.right);

  const setColor = (surface: Surface, color: PaletteId) => {
    const hex = paletteHex(color);
    if (surface === 'floor') {
      // Bordi della lastra e linee della griglia: tonalità più scure del pavimento.
      floorParts.top.color.setHex(hex);
      floorParts.side.color.setHex(darker(hex, 0.22));
      (gridLines.material as THREE.LineBasicMaterial).color.setHex(darker(hex, 0.45));
    } else {
      // Le pareti stanno in ombra: col colore pieno sembrerebbero grigie,
      // quindi si mostrano un po' schiarite (resta sempre lo stesso colore della tavolozza).
      const wall = surface === 'wallLeft' ? walls.left : walls.right;
      (wall.material as THREE.MeshStandardMaterial).color.setHex(lighter(hex, 0.35));
    }
  };

  const setGlow = (surface: Surface, glow: number) => {
    const mat =
      surface === 'floor'
        ? floorParts.top
        : ((surface === 'wallLeft' ? walls.left : walls.right).material as THREE.MeshStandardMaterial);
    mat.emissive.setHex(glow);
  };

  for (const surface of Object.keys(colors) as Surface[]) setColor(surface, colors[surface]);

  return { group, floor: floorParts.mesh, surfaces: [floorParts.mesh, walls.left, walls.right], setColor, setGlow };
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
  for (let i = 0; i <= GRID_SIZE; i++) {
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
