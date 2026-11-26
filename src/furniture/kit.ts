// La "cassetta degli attrezzi" con cui si costruisce ogni mobile: mattoncini
// geometrici (box smussati, cilindri, foglie) e il velo d'ombra sul pavimento.
// I pezzi (parts.ts) e le basi usano solo questi mattoncini.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/** Nome del "velo d'ombra" sotto ogni mobile (il fantasma lo nasconde). */
export const CONTACT_SHADOW = 'contact-shadow';

/**
 * Raccoglie i pezzi di un mobile. Tiene un materiale per colore, condiviso
 * dai pezzi dello stesso mobile (meno lavoro per la scheda video). Ogni
 * mobile ha comunque i suoi materiali, così l'evidenziazione di uno non
 * tocca gli altri.
 */
export class Kit {
  readonly parts: THREE.Object3D[] = [];
  /** Veli d'ombra aggiunti dalla base (se nessuno, il costruttore ne mette uno sotto tutto). */
  shadows = 0;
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

  /** Pallina (pomelli, bottoni del capitonné). */
  ball(r: number, color: number, x: number, y: number, z: number, segments = 8): THREE.Mesh {
    return this.add(new THREE.SphereGeometry(r, segments, Math.max(4, segments - 2)), color, x, y, z);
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

  /**
   * Rullo: un cilindro sdraiato, centrato in (x, y, z), lungo l'asse `axis`
   * (braccioli "a rullo", cuscini a cilindro).
   */
  roll(r: number, length: number, color: number, x: number, y: number, z: number, axis: 'x' | 'z'): THREE.Mesh {
    const mesh = this.add(new THREE.CylinderGeometry(r, r, length, 12), color, x, y, z);
    if (axis === 'z') mesh.rotation.x = Math.PI / 2;
    else mesh.rotation.z = Math.PI / 2;
    return mesh;
  }

  /**
   * Tubo: un cilindro sottile dal punto `a` al punto `b`, in qualsiasi
   * direzione (aste ad arco, gambe di un treppiede).
   */
  tube(r: number, color: number, a: [number, number, number], b: [number, number, number], segments = 8): THREE.Mesh {
    const from = new THREE.Vector3(...a);
    const to = new THREE.Vector3(...b);
    const mid = from.clone().add(to).multiplyScalar(0.5);
    const mesh = this.add(new THREE.CylinderGeometry(r, r, from.distanceTo(to), segments), color, mid.x, mid.y, mid.z);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(from).normalize());
    return mesh;
  }

  /** Velo d'ombra sul pavimento: un rettangolo w x d centrato in (x, z). */
  shadow(w: number, d: number, x = 0, z = 0): void {
    const mesh = contactShadow(w, d);
    mesh.position.x = x;
    mesh.position.z = z;
    this.parts.push(mesh);
    this.shadows++;
  }
}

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

/** Margine tra il mobile e il bordo delle sue celle, per lasciare respiro. */
export const MARGIN = 0.07;
