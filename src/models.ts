// Le forme dei mobili, costruite interamente da codice (stile low-poly "cozy").
// Ogni forma si adatta alla misura (width x depth celle) ed è centrata
// nell'origine con la base a y = 0. Il "davanti" del mobile guarda verso +z.
//
// Mattoncini usati:
// - `rbox`: un box con gli spigoli smussati (bordi arrotondati, poche facce);
// - `cylinder`: cilindro o tronco di cono (gambe, vasi);
// - `leaf`: una foglia appiattita, già inclinata verso l'esterno.
// I colori seguono la regola unica scritta in palette.ts (tonesOf / NEUTRALS).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { NEUTRALS, darker, lighter, paletteHex, tonesOf, type PaletteId, type Tones } from './palette';

export type ModelKind = 'bed' | 'sofa' | 'table' | 'chair' | 'plant' | 'bookshelf';

/** Margine tra il mobile e il bordo delle sue celle, per lasciare respiro. */
const MARGIN = 0.07;

/** Colori dei libri: decorazioni fisse, sempre dalla tavolozza. */
const BOOKS: readonly PaletteId[] = ['pesca', 'menta', 'limone', 'cielo', 'rosa', 'lilla', 'crema', 'salvia', 'ardesia'];

/** Nome del "velo d'ombra" sotto ogni mobile (il fantasma lo nasconde). */
export const CONTACT_SHADOW = 'contact-shadow';

/**
 * Costruisce i pezzi di un mobile. Tiene un materiale per colore, condiviso
 * dai pezzi dello stesso mobile (meno lavoro per la scheda video). Ogni
 * mobile ha comunque i suoi materiali, così l'evidenziazione di uno non
 * tocca gli altri.
 */
class Kit {
  readonly parts: THREE.Object3D[] = [];
  private materials = new Map<number, THREE.MeshStandardMaterial>();

  material(color: number): THREE.MeshStandardMaterial {
    let m = this.materials.get(color);
    if (!m) {
      m = new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, flatShading: true });
      this.materials.set(color, m);
    }
    return m;
  }

  add(geometry: THREE.BufferGeometry, color: number, x: number, y: number, z: number): THREE.Mesh {
    const mesh = new THREE.Mesh(geometry, this.material(color));
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.parts.push(mesh);
    return mesh;
  }

  /** Box smussato con la base a quota `y`. `r` = raggio degli spigoli. */
  rbox(w: number, h: number, d: number, color: number, x: number, y: number, z: number, r = 0.03): THREE.Mesh {
    const radius = Math.min(r, Math.min(w, h, d) / 2 - 0.001);
    const geo = radius > 0.004 ? new RoundedBoxGeometry(w, h, d, 2, radius) : new THREE.BoxGeometry(w, h, d);
    return this.add(geo, color, x, y + h / 2, z);
  }

  /** Cilindro (o tronco di cono) con la base a quota `y`. */
  cylinder(rTop: number, rBottom: number, h: number, color: number, x: number, y: number, z: number, segments = 10): THREE.Mesh {
    return this.add(new THREE.CylinderGeometry(rTop, rBottom, h, segments), color, x, y + h / 2, z);
  }

  /**
   * Foglia: un ovale appiattito lungo `length`, che parte dal punto (x, y, z),
   * si piega verso l'esterno di `tilt` radianti e guarda nella direzione `turn`.
   */
  leaf(length: number, width: number, color: number, x: number, y: number, z: number, tilt: number, turn: number): THREE.Mesh {
    const geo = new THREE.SphereGeometry(1, 6, 4);
    geo.scale(width / 2, length / 2, width / 5);
    geo.translate(0, length / 2, 0); // la base della foglia sull'origine
    geo.rotateX(tilt);
    geo.rotateY(turn);
    return this.add(geo, color, x, y, z);
  }
}

/** Costruisce il modello di un mobile. Restituisce un gruppo nuovo (materiali propri). */
export function buildModel(kind: ModelKind, width: number, depth: number, color: PaletteId): THREE.Group {
  const W = width - MARGIN * 2;
  const D = depth - MARGIN * 2;
  const kit = new Kit();
  BUILDERS[kind](kit, W, D, tonesOf(color));
  const group = new THREE.Group();
  group.add(...kit.parts, contactShadow(width, depth));
  return group;
}

type Builder = (kit: Kit, W: number, D: number, c: Tones) => void;

/** Quattro gambe agli angoli di un rettangolo w x d. */
function legs(kit: Kit, w: number, d: number, inset: number, h: number, rTop: number, rBottom: number, color: number): void {
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      kit.cylinder(rTop, rBottom, h, color, sx * (w / 2 - inset), 0, sz * (d / 2 - inset), 8);
    }
  }
}

const BUILDERS: Record<ModelKind, Builder> = {
  bed(kit, W, D, c) {
    const { wood, woodDark, fabric, fabricSoft } = NEUTRALS;
    const back = -D / 2;
    legs(kit, W, D, 0.1, 0.1, 0.05, 0.04, woodDark);
    kit.rbox(W, 0.2, D, wood, 0, 0.1, 0, 0.04); // struttura
    // Testiera imbottita: telaio di legno con un pannello morbido del colore scelto.
    kit.rbox(W, 1.08, 0.14, wood, 0, 0, back + 0.07, 0.06);
    kit.rbox(W - 0.22, 0.56, 0.08, c.dark, 0, 0.42, back + 0.16, 0.04);
    for (const sx of [-1, 1]) kit.cylinder(0.05, 0.05, 0.08, woodDark, sx * (W / 2 - 0.07), 1.08, back + 0.07, 8); // pomelli
    kit.rbox(W, 0.52, 0.1, wood, 0, 0, D / 2 - 0.05, 0.05); // pediera
    kit.rbox(W - 0.1, 0.24, D - 0.28, fabric, 0, 0.28, 0.02, 0.08); // materasso
    // Due cuscini paffuti, un po' inclinati contro la testiera.
    const pillowW = W / 2 - 0.14;
    for (const side of [-1, 1]) {
      const p = kit.rbox(pillowW, 0.14, 0.4, fabricSoft, side * (W / 4 - 0.01), 0.5, back + 0.44, 0.065);
      p.rotation.x = -0.25;
      p.rotation.z = side * 0.03;
    }
    // Piumone: copre i due terzi verso i piedi e scende un po' sui fianchi.
    const blanketD = (D - 0.28) * 0.64;
    const blanketZ = D / 2 - 0.12 - blanketD / 2;
    kit.rbox(W - 0.04, 0.2, blanketD, c.main, 0, 0.36, blanketZ, 0.06);
    kit.rbox(W - 0.02, 0.1, 0.22, c.light, 0, 0.5, blanketZ - blanketD / 2 + 0.11, 0.05); // risvolto
    // Una copertina piegata ai piedi.
    kit.rbox(W - 0.02, 0.06, 0.32, c.pale, 0, 0.56, D / 2 - 0.42, 0.03);
  },

  sofa(kit, W, D, c) {
    const legH = 0.1;
    legs(kit, W, D, 0.12, legH, 0.035, 0.025, NEUTRALS.woodDark);
    kit.rbox(W, 0.28, D - 0.04, c.main, 0, legH, 0, 0.07); // base
    kit.rbox(W, 0.66, 0.26, c.main, 0, legH, -D / 2 + 0.14, 0.1); // schienale
    const armW = 0.22;
    for (const side of [-1, 1]) {
      kit.rbox(armW, 0.52, D, c.dark, side * (W / 2 - armW / 2), legH, 0, 0.1); // braccioli
    }
    // Un cuscino di seduta e uno di schienale per ogni posto (circa uno per cella).
    const seats = Math.max(1, Math.round(W));
    const seatSpan = W - armW * 2 - 0.02;
    const cushionW = seatSpan / seats - 0.03;
    for (let i = 0; i < seats; i++) {
      const x = -seatSpan / 2 + (seatSpan / seats) * (i + 0.5);
      kit.rbox(cushionW, 0.14, D - 0.34, c.light, x, legH + 0.26, 0.1, 0.06);
      const bc = kit.rbox(cushionW, 0.4, 0.16, c.light, x, legH + 0.34, -D / 2 + 0.33, 0.07);
      bc.rotation.x = -0.12;
    }
    // Un cuscinetto decorativo, appoggiato storto in un angolo.
    const pillow = kit.rbox(0.3, 0.3, 0.1, c.pale, -W / 2 + armW + 0.24, legH + 0.42, -D / 2 + 0.46, 0.05);
    pillow.rotation.set(-0.3, 0.35, 0.12);
  },

  table(kit, W, D, c) {
    const legH = 0.64;
    kit.rbox(W, 0.09, D, c.main, 0, legH, 0, 0.04); // piano
    kit.rbox(W - 0.24, 0.1, D - 0.24, c.dark, 0, legH - 0.1, 0, 0.02); // fascia sotto il piano
    legs(kit, W, D, 0.17, legH, 0.055, 0.035, NEUTRALS.woodDark);
    // Centrotavola: un vasetto con un rametto.
    const top = legH + 0.09;
    kit.cylinder(0.08, 0.06, 0.16, NEUTRALS.fabric, 0, top, 0, 8);
    kit.leaf(0.24, 0.1, paletteHex('salvia'), 0, top + 0.12, 0, 0.4, 0.3);
    kit.leaf(0.22, 0.09, paletteHex('salvia'), 0, top + 0.12, 0, 0.5, 2.6);
    kit.leaf(0.2, 0.08, paletteHex('salvia'), 0, top + 0.12, 0, 0.45, 4.4);
  },

  chair(kit, W, D, c) {
    const { woodDark } = NEUTRALS;
    const seatW = Math.min(W, 0.64);
    const seatD = Math.min(D, 0.6);
    const seatY = 0.42;
    legs(kit, seatW, seatD, 0.07, seatY, 0.035, 0.028, woodDark);
    kit.rbox(seatW, 0.07, seatD, c.main, 0, seatY, 0, 0.03); // seduta
    kit.rbox(seatW - 0.1, 0.05, seatD - 0.12, c.light, 0, seatY + 0.07, 0.03, 0.025); // cuscinetto
    // Schienale: due montanti, tre listelli verticali e un traverso in alto.
    const backZ = -seatD / 2 + 0.05;
    const backH = 0.58;
    for (const sx of [-1, 1]) kit.rbox(0.07, backH, 0.07, woodDark, sx * (seatW / 2 - 0.07), seatY + 0.07, backZ, 0.025);
    const slatSpan = seatW - 0.28;
    for (let i = 0; i < 3; i++) {
      kit.rbox(0.06, backH - 0.16, 0.04, c.dark, -slatSpan / 2 + (slatSpan / 2) * i, seatY + 0.1, backZ, 0.015);
    }
    kit.rbox(seatW, 0.13, 0.08, c.main, 0, seatY + backH - 0.04, backZ, 0.035); // traverso
  },

  plant(kit, _W, _D, c) {
    const { pot, soil } = NEUTRALS;
    kit.cylinder(0.23, 0.17, 0.36, pot, 0, 0, 0, 12); // vaso
    kit.cylinder(0.235, 0.22, 0.05, darker(pot, 0.15), 0, 0.18, 0, 12); // fascia decorativa
    kit.cylinder(0.27, 0.26, 0.07, lighter(pot, 0.25), 0, 0.33, 0, 12); // bordo
    kit.cylinder(0.22, 0.22, 0.02, soil, 0, 0.385, 0, 12); // terra
    // Foglie a spirale: le esterne basse e aperte, le interne alte e dritte.
    const tones = [c.main, c.light, c.dark];
    const count = 11;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1); // 0 = esterna, 1 = interna
      const turn = i * 2.4; // angolo "aureo": foglie ben distribuite
      const length = 0.55 + 0.35 * t;
      const tilt = 1.0 - 0.75 * t;
      kit.leaf(length, 0.22 - 0.05 * t, tones[i % 3], 0, 0.38, 0, tilt, turn);
    }
  },

  bookshelf(kit, W, D, c) {
    const H = 1.8;
    const depth = Math.min(D, 0.55);
    const z = -D / 2 + depth / 2; // appoggiata sul lato posteriore della cella
    const t = 0.07; // spessore delle tavole
    kit.rbox(W - 0.04, H - 0.04, 0.04, c.deep, 0, 0.02, z - depth / 2 + 0.03, 0.01); // fondo
    for (const side of [-1, 1]) kit.rbox(t, H, depth, c.main, side * (W / 2 - t / 2), 0, z, 0.025); // fianchi
    kit.rbox(W + 0.04, t, depth + 0.04, c.main, 0, H - t, z + 0.01, 0.03); // cappello sporgente
    kit.rbox(W, 0.12, depth, c.dark, 0, 0, z, 0.025); // zoccolo
    const shelves = [0.12, 0.68, 1.24];
    for (const y of shelves.slice(1)) kit.rbox(W - t * 2, 0.05, depth - 0.04, c.light, 0, y, z, 0.015);

    // Libri: altezze e colori "casuali" ma sempre uguali, qualcuno inclinato.
    let seed = 7;
    const rand = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };
    const inner = W - t * 2 - 0.04;
    const bookD = depth - 0.14;
    shelves.forEach((y, row) => {
      const baseY = row === 0 ? y : y + 0.05;
      let x = -inner / 2;
      const end = inner / 2 - (0.2 + rand() * 0.25); // lascia spazio in fondo
      while (x < end) {
        const bw = 0.06 + rand() * 0.06;
        const bh = 0.3 + rand() * 0.16;
        const col = paletteHex(BOOKS[Math.floor(rand() * BOOKS.length)]);
        kit.rbox(bw, bh, bookD, col, x + bw / 2, baseY, z + 0.03, 0.012);
        x += bw + 0.008;
      }
      // Nello spazio rimasto: un libro appoggiato storto, o una pila sdraiata.
      if (row === 1) {
        const lean = kit.rbox(0.08, 0.4, bookD, paletteHex('limone'), x + 0.12, baseY, z + 0.03, 0.012);
        lean.rotation.z = -0.35;
      } else {
        for (let k = 0; k < 3; k++) {
          const col = paletteHex(BOOKS[(row * 3 + k) % BOOKS.length]);
          kit.rbox(0.26 - k * 0.03, 0.05, bookD - 0.04, col, (end + inner / 2) / 2 + 0.04, baseY + k * 0.05, z + 0.03, 0.01);
        }
      }
    });
    // Sul cappello: un vasetto con una piantina.
    const topY = H;
    kit.cylinder(0.08, 0.06, 0.14, NEUTRALS.pot, W / 2 - 0.22, topY, z, 8);
    for (let i = 0; i < 4; i++) kit.leaf(0.2, 0.09, paletteHex('salvia'), W / 2 - 0.22, topY + 0.12, z, 0.6, i * 1.6);
  },
};

// ---------- Velo d'ombra sotto i mobili ----------
// Una macchia scura sfumata appoggiata sul pavimento, sotto ogni mobile: fa
// sembrare il mobile "appoggiato" (un'occlusione ambientale finta, costa niente).

let shadowTexture: THREE.CanvasTexture | null = null;

function getShadowTexture(): THREE.CanvasTexture {
  if (shadowTexture) return shadowTexture;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  // Rettangolo arrotondato molto sfumato: scuro al centro, trasparente ai bordi.
  ctx.filter = 'blur(14px)';
  ctx.fillStyle = 'rgba(70, 50, 35, 1)';
  const pad = 26;
  ctx.beginPath();
  ctx.roundRect(pad, pad, size - pad * 2, size - pad * 2, 18);
  ctx.fill();
  shadowTexture = new THREE.CanvasTexture(canvas);
  shadowTexture.colorSpace = THREE.SRGBColorSpace;
  return shadowTexture;
}

function contactShadow(width: number, depth: number): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(width * 1.15, depth * 1.15);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: getShadowTexture(),
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.006;
  mesh.renderOrder = -1;
  mesh.name = CONTACT_SHADOW;
  mesh.raycast = () => {}; // il mouse lo ignora: conta solo il mobile vero
  return mesh;
}
