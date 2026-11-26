// La stanza: pavimento con griglia e due pareti sui lati posteriori.
import * as THREE from 'three';
import {
  CELL_SIZE,
  COLORS,
  FLOOR_THICKNESS,
  GRID_SIZE,
  ROOM_HALF,
  WALL_HEIGHT,
  WALL_THICKNESS,
} from './constants';

export interface Room {
  group: THREE.Group;
  /** Superficie del pavimento: in Fase 1 il mouse "punterà" questa. */
  floor: THREE.Mesh;
}

function flatMaterial(color: number): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness: 1, metalness: 0, flatShading: true });
}

export function createRoom(): Room {
  const group = new THREE.Group();
  const floor = createFloor();
  group.add(floor, createGridLines(), ...createWalls());
  return { group, floor };
}

function createFloor(): THREE.Mesh {
  const size = GRID_SIZE * CELL_SIZE;
  const geometry = new THREE.BoxGeometry(size, FLOOR_THICKNESS, size);
  // Una lastra: faccia di sopra chiara, bordi un po' più scuri.
  // Ordine facce del box: +x, -x, +y, -y, +z, -z
  const top = flatMaterial(COLORS.floor);
  const side = flatMaterial(COLORS.floorSide);
  const floor = new THREE.Mesh(geometry, [side, side, top, side, side, side]);
  // La faccia superiore sta esattamente a y = 0.
  floor.position.y = -FLOOR_THICKNESS / 2;
  floor.receiveShadow = true;
  floor.name = 'floor';
  return floor;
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
    color: COLORS.gridLine,
    transparent: true,
    opacity: 0.7,
  });
  const lines = new THREE.LineSegments(geometry, material);
  lines.name = 'grid';
  return lines;
}

function createWalls(): THREE.Mesh[] {
  const length = GRID_SIZE * CELL_SIZE;
  const totalHeight = WALL_HEIGHT + FLOOR_THICKNESS;
  const centerY = totalHeight / 2 - FLOOR_THICKNESS;

  // Parete di fondo (lungo l'asse x, dietro la riga z = 0).
  // È più lunga dello spessore per chiudere bene l'angolo.
  const back = new THREE.Mesh(
    new THREE.BoxGeometry(length + WALL_THICKNESS, totalHeight, WALL_THICKNESS),
    flatMaterial(COLORS.wallBack),
  );
  back.position.set(-WALL_THICKNESS / 2, centerY, -ROOM_HALF - WALL_THICKNESS / 2);

  // Parete sinistra (lungo l'asse z, dietro la colonna x = 0).
  const left = new THREE.Mesh(
    new THREE.BoxGeometry(WALL_THICKNESS, totalHeight, length),
    flatMaterial(COLORS.wallLeft),
  );
  left.position.set(-ROOM_HALF - WALL_THICKNESS / 2, centerY, 0);

  for (const wall of [back, left]) {
    wall.castShadow = true;
    wall.receiveShadow = true;
  }
  back.name = 'wall-back';
  left.name = 'wall-left';
  return [back, left];
}
