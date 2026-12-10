// La stanza: pavimento con griglia e quattro muri. I due in fondo alla vista
// (orbit.ts) sono alti; i due davanti sono bassi come un muretto, così non
// coprono la stanza, e dove c'è una porta il muretto ha un varco.
// I colori arrivano dalla tavolozza unica (palette.ts) e si possono cambiare.
import * as THREE from 'three';
import {
  CELL_SIZE,
  FLOOR_THICKNESS,
  GRID_LINE_EVERY,
  WALL_HEIGHT,
  WALL_THICKNESS,
  onRoomSize,
  roomD,
  roomHalfX,
  roomHalfZ,
  roomW,
} from './constants';
import type { RoomColors, Surface } from './grid';
import type { WallSide } from './walls';
import { darker, lighter, paletteHex, type PaletteId } from './palette';

export interface Room {
  group: THREE.Group;
  /** Superficie del pavimento: il mouse la "punta" col raycast. */
  floor: THREE.Mesh;
  /**
   * Pavimento e muri che si vedono adesso, ognuno con `userData.surface` = quale
   * superficie è. È sempre lo stesso elenco: cambia dentro quando i muri cambiano.
   */
  surfaces: THREE.Mesh[];
  /** Ridipinge una superficie con un colore della tavolozza. */
  setColor(surface: Surface, color: PaletteId): void;
  /** Leggero bagliore quando il pennello ci passa sopra (0 = spento). */
  setGlow(surface: Surface, glow: number): void;
  /**
   * Quali muri sono bassi (quelli davanti alla vista) e dove le porte aprono
   * un varco (in unità del mondo lungo il muro). Ricostruisce solo se cambia qualcosa.
   */
  setCutaway(low: readonly WallSide[], openings: Partial<Record<WallSide, [number, number][]>>): void;
}

/** Quanta "luce propria" hanno le pareti (0 = nessuna). */
const WALL_SELF_LIGHT = 0.16;
/** Altezza dei muri davanti, bassi (un po' più del battiscopa: circa 19 cm). */
const LOW_WALL = 0.24;
const BOARD_H = 0.16;
const BOARD_T = 0.05;
const CAP_H = 0.07;
const CAP_T = WALL_THICKNESS + 0.08;

function flatMaterial(color: number): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness: 1, metalness: 0, flatShading: true });
}

/**
 * Com'è fatto ogni muro: lungo quale asse corre, da che parte della stanza sta
 * e se "possiede" gli angoli (right e frontLeft sono più lunghi dello spessore
 * a tutte e due le estremità e chiudono gli angoli; left e frontRight stanno in mezzo).
 */
const WALLS: { side: WallSide; surface: Exclude<Surface, 'floor'>; alongX: boolean; sign: -1 | 1; corners: boolean }[] = [
  { side: 'right', surface: 'wallRight', alongX: true, sign: -1, corners: true },
  { side: 'frontLeft', surface: 'wallFrontLeft', alongX: true, sign: 1, corners: true },
  { side: 'left', surface: 'wallLeft', alongX: false, sign: -1, corners: false },
  { side: 'frontRight', surface: 'wallFrontRight', alongX: false, sign: 1, corners: false },
];

interface WallParts {
  group: THREE.Group;
  wall: THREE.MeshStandardMaterial;
  baseboard: THREE.MeshStandardMaterial;
  cap: THREE.MeshStandardMaterial;
  tint: THREE.Color;
}

export function createRoom(colors: RoomColors): Room {
  const group = new THREE.Group();
  const floorParts = createFloor();
  const gridLines = createGridLines();
  group.add(floorParts.mesh, gridLines);

  const walls = {} as Record<WallSide, WallParts>;
  for (const def of WALLS) {
    const parts: WallParts = {
      group: new THREE.Group(),
      wall: flatMaterial(0xffffff),
      baseboard: flatMaterial(0xffffff),
      cap: flatMaterial(0xffffff),
      tint: new THREE.Color(0),
    };
    parts.group.name = `wall-${def.side}`;
    walls[def.side] = parts;
    group.add(parts.group);
  }
  const bySurface = (surface: Surface) => walls[WALLS.find((w) => w.surface === surface)!.side];

  const surfaces: THREE.Mesh[] = [floorParts.mesh];
  let cutawayKey = '';
  let lastCutaway: { low: readonly WallSide[]; openings: Partial<Record<WallSide, [number, number][]>> } = { low: [], openings: {} };

  const setCutaway = (low: readonly WallSide[], openings: Partial<Record<WallSide, [number, number][]>>) => {
    const key = JSON.stringify([roomW(), roomD(), [...low].sort(), WALLS.map((w) => (low.includes(w.side) ? openings[w.side] ?? [] : []))]);
    lastCutaway = { low: [...low], openings };
    if (key === cutawayKey) return;
    cutawayKey = key;
    surfaces.length = 0;
    surfaces.push(floorParts.mesh);
    for (const def of WALLS) {
      const parts = walls[def.side];
      for (const child of [...parts.group.children]) {
        (child as THREE.Mesh).geometry.dispose();
        parts.group.remove(child);
      }
      const isLow = low.includes(def.side);
      const lowNeighbours = WALLS.filter((w) => w.alongX !== def.alongX && low.includes(w.side)).map((w) => w.sign);
      buildWall(def, parts, isLow, isLow ? openings[def.side] ?? [] : [], lowNeighbours);
      for (const child of parts.group.children) surfaces.push(child as THREE.Mesh);
    }
  };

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
      const parts = bySurface(surface);
      const shown = lighter(hex, 0.32);
      parts.wall.color.setHex(shown);
      parts.tint.setHex(shown).multiplyScalar(WALL_SELF_LIGHT);
      applyEmissive(surface);
      // Battiscopa e bordo in alto: lo stesso colore, molto schiarito (come una cornice bianca "tinta").
      parts.baseboard.color.setHex(lighter(hex, 0.6));
      parts.cap.color.setHex(lighter(hex, 0.5));
    }
  };

  /** "Luce propria" di base delle pareti e bagliore del pennello, sommati. */
  const glows: Record<Surface, number> = { floor: 0, wallLeft: 0, wallRight: 0, wallFrontLeft: 0, wallFrontRight: 0 };
  const applyEmissive = (surface: Surface) => {
    if (surface === 'floor') {
      floorParts.top.emissive.setHex(glows.floor);
      return;
    }
    const parts = bySurface(surface);
    parts.wall.emissive.copy(parts.tint).add(new THREE.Color(glows[surface]));
  };

  const setGlow = (surface: Surface, glow: number) => {
    glows[surface] = glow;
    applyEmissive(surface);
  };

  for (const surface of Object.keys(colors) as Surface[]) setColor(surface, colors[surface]);

  // La stanza cambia misura: pavimento, righe e muri si rifanno (colori e materiali restano).
  onRoomSize(() => {
    floorParts.mesh.geometry.dispose();
    floorParts.mesh.geometry = floorGeometry();
    gridLines.geometry.dispose();
    gridLines.geometry = gridLinesGeometry();
    setCutaway(lastCutaway.low, lastCutaway.openings);
  });
  // Di partenza: i due muri davanti della vista di partenza bassi (main.ts lo
  // ripete con la vista vera e le porte).
  setCutaway(['frontLeft', 'frontRight'], {});

  return { group, floor: floorParts.mesh, surfaces, setColor, setGlow, setCutaway };
}

/**
 * Disegna un muro: alto (fino al bordo in alto) o basso (muretto), a pezzi
 * se ci sono varchi (porte sui muri bassi). Ogni pezzo ha il muro, il
 * battiscopa all'interno e il bordo in cima, che fa vedere lo spessore.
 * Cliccandoli col pennello si dipinge il loro muro.
 * `lowNeighbours`: da quale estremità (-1, +1) il muro che "possiede" l'angolo è basso.
 */
function buildWall(
  def: (typeof WALLS)[number],
  parts: WallParts,
  low: boolean,
  openings: [number, number][],
  lowNeighbours: number[],
): void {
  // Metà della lunghezza del muro (H) e metà della stanza di traverso (A): il muro sta a ±A.
  const H = def.alongX ? roomHalfX() : roomHalfZ();
  const A = def.alongX ? roomHalfZ() : roomHalfX();
  const T = WALL_THICKNESS;
  const height = low ? LOW_WALL : WALL_HEIGHT;
  const across = def.sign * (A + T / 2);
  // Da dove a dove va il muro lungo il suo asse.
  const start = def.corners ? -H - T : -H;
  const end = def.corners ? H + T : H;
  // I pezzi: tutto il muro meno i varchi.
  const spans: [number, number][] = [];
  let from = start;
  for (const [a, b] of [...openings].sort((p, q) => p[0] - q[0])) {
    if (a > from) spans.push([from, a]);
    from = Math.max(from, b);
  }
  if (end > from) spans.push([from, end]);

  const add = (material: THREE.Material, along0: number, along1: number, y0: number, y1: number, c0: number, c1: number) => {
    const len = along1 - along0;
    if (len <= 1e-4) return;
    const geo = def.alongX ? new THREE.BoxGeometry(len, y1 - y0, c1 - c0) : new THREE.BoxGeometry(c1 - c0, y1 - y0, len);
    const mesh = new THREE.Mesh(geo, material);
    const a = (along0 + along1) / 2;
    const c = (c0 + c1) / 2;
    if (def.alongX) mesh.position.set(a, (y0 + y1) / 2, c);
    else mesh.position.set(c, (y0 + y1) / 2, a);
    mesh.userData.surface = def.surface;
    parts.group.add(mesh);
  };

  // Il lato interno del muro (verso il centro della stanza) e il battiscopa davanti a lui.
  const inner = def.sign * A;
  const boardC: [number, number] = def.sign < 0 ? [inner, inner + BOARD_T] : [inner - BOARD_T, inner];
  const capC: [number, number] = [across - CAP_T / 2, across + CAP_T / 2];
  for (const [a, b] of spans) {
    add(parts.wall, a, b, -FLOOR_THICKNESS, height, across - T / 2, across + T / 2);
    add(parts.baseboard, Math.max(a, -H), Math.min(b, H), 0, BOARD_H, boardC[0], boardC[1]);
    // Il bordo in cima sporge un filo; sui muri in mezzo agli angoli si ferma
    // prima dell'angolo, dove c'è già il bordo del muro che lo chiude (se è alto anche lui).
    let c0 = a;
    let c1 = b;
    if (def.corners) {
      if (a <= start) c0 = a - (CAP_T - T) / 2;
      if (b >= end) c1 = b + (CAP_T - T) / 2;
    } else if (!low) {
      if (a <= start && !lowNeighbours.includes(-1)) c0 = a + (CAP_T - T) / 2;
      if (b >= end && !lowNeighbours.includes(1)) c1 = b - (CAP_T - T) / 2;
    }
    add(parts.cap, c0, c1, height, height + CAP_H, capC[0], capC[1]);
  }
}

function createFloor(): { mesh: THREE.Mesh; top: THREE.MeshStandardMaterial; side: THREE.MeshStandardMaterial } {
  const geometry = floorGeometry();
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

/** La lastra del pavimento, grande quanto la stanza. */
function floorGeometry(): THREE.BoxGeometry {
  return new THREE.BoxGeometry(roomW() * CELL_SIZE, FLOOR_THICKNESS, roomD() * CELL_SIZE);
}

/**
 * Una riga ogni 50 cm, contando dall'angolo delle pareti (le celle da 10 cm
 * sono troppo fitte per disegnarle tutte: si vedono sotto il mobile in mano).
 * Vicino ai lati davanti l'ultima striscia può essere più stretta (es. 640 cm: 40 cm).
 */
function gridLinesGeometry(): THREE.BufferGeometry {
  const points: THREE.Vector3[] = [];
  const y = 0.002; // appena sopra il pavimento, per non "sfarfallare"
  const hx = roomHalfX();
  const hz = roomHalfZ();
  for (const i of range(roomW())) {
    const p = i * CELL_SIZE - hx;
    points.push(new THREE.Vector3(p, y, -hz), new THREE.Vector3(p, y, hz));
  }
  for (const j of range(roomD())) {
    const p = j * CELL_SIZE - hz;
    points.push(new THREE.Vector3(-hx, y, p), new THREE.Vector3(hx, y, p));
  }
  return new THREE.BufferGeometry().setFromPoints(points);
}

/** 0, 5, 10, ... fino a prima di `size` (una riga ogni 50 cm). */
function range(size: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < size; i += GRID_LINE_EVERY) out.push(i);
  return out;
}

function createGridLines(): THREE.LineSegments {
  const geometry = gridLinesGeometry();
  const material = new THREE.LineBasicMaterial({
    color: 0xffffff, // il colore vero lo decide il pavimento (setColor)
    transparent: true,
    opacity: 0.7,
  });
  const lines = new THREE.LineSegments(geometry, material);
  lines.name = 'grid';
  return lines;
}

