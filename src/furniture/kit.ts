// La "cassetta degli attrezzi" con cui si costruisce ogni mobile: mattoncini
// geometrici (box smussati, cilindri, foglie) e il velo d'ombra sul pavimento.
// I pezzi (parts.ts) e le basi usano solo questi mattoncini.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { UNDER_TOP } from '../constants';

/** Nome del "velo d'ombra" sotto ogni mobile (il fantasma lo nasconde). */
export const CONTACT_SHADOW = 'contact-shadow';
/** Nome della chiazza di luce di una finestra sul pavimento (il fantasma la nasconde). */
export const LIGHT_PATCH = 'light-patch';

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
   * (braccioli "a rullo", cuscini a cilindro; lungo z e corto è un disco
   * appeso: quadranti, specchi tondi).
   */
  roll(r: number, length: number, color: number, x: number, y: number, z: number, axis: 'x' | 'z', segments = 12): THREE.Mesh {
    const mesh = this.add(new THREE.CylinderGeometry(r, r, length, segments), color, x, y, z);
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

  /**
   * Vetro: una lastra w x h (base a quota `y`) che brilla un poco di luce
   * propria, così una finestra contro il muro in ombra sembra illuminata da fuori.
   * La luce propria resta anche quando il mobile si illumina (vedi `baseEmissive`).
   */
  glass(w: number, h: number, t: number, color: number, x: number, y: number, z: number): THREE.Mesh {
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0, flatShading: true });
    const glow = new THREE.Color(color).multiplyScalar(0.35);
    mat.emissive.copy(glow);
    mat.userData.baseEmissive = glow.getHex();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, t), mat);
    mesh.position.set(x, y + h / 2, z);
    mesh.receiveShadow = true;
    this.parts.push(mesh);
    return mesh;
  }

  /**
   * Mezzo disco piatto (colline nei quadri, specchi ad arco): raggio `r`,
   * spessore `t` verso +z, il lato dritto in basso a quota `y`, centrato in x.
   */
  halfDisc(r: number, t: number, color: number, x: number, y: number, z: number, segments = 16): THREE.Mesh {
    const geo = new THREE.CylinderGeometry(r, r, t, segments, 1, false, Math.PI / 2, Math.PI);
    geo.rotateX(Math.PI / 2); // l'asse va lungo z, la metà piena verso l'alto
    return this.add(geo, color, x, y, z);
  }

  /**
   * I pezzi disegnati da `draw` brillano di luce propria (paralumi accesi,
   * vetri degli specchi): ognuno ha il suo materiale, con una luce pari a
   * `amount` del suo colore, che resta anche quando il mobile si illumina
   * (vedi `baseEmissive`). Niente luci vere: non pesa sul telefono.
   */
  lit(amount: number, draw: () => void): void {
    const start = this.parts.length;
    draw();
    for (const part of this.parts.slice(start)) {
      part.traverse((o) => {
        if (!(o instanceof THREE.Mesh) || !(o.material instanceof THREE.MeshStandardMaterial)) return;
        const mat = o.material.clone();
        const glow = mat.color.clone().multiplyScalar(amount);
        mat.emissive.copy(glow);
        mat.userData.baseEmissive = glow.getHex();
        o.material = mat;
        o.castShadow = false;
      });
    }
  }

  /**
   * Alone di luce sul muro intorno a un'applique accesa: un cerchio sfumato
   * di raggio `r` centrato in (x, y), appoggiato al muro a `z`. Come la luce
   * della finestra: un solo cerchio trasparente, il fantasma e le icone lo nascondono.
   * `color` e `opacity` cambiano la luce (es. l'alone colorato di una TV accesa).
   */
  wallGlow(r: number, x: number, y: number, z: number, color = 0xfff1cf, opacity = 0.7): void {
    const geo = new THREE.PlaneGeometry(r * 2, r * 2);
    const mat = new THREE.MeshBasicMaterial({
      map: getGlowTexture(),
      color,
      transparent: true,
      opacity,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.name = LIGHT_PATCH;
    mesh.userData.noBounds = true;
    mesh.raycast = () => {};
    this.parts.push(mesh);
  }

  /**
   * Raccoglie i pezzi disegnati da `draw` in un gruppo con il perno in
   * (x, y, z), girato di `turn` radianti intorno all'asse verticale: serve
   * per le ante aperte (il perno è il cardine). Dentro `draw` le misure
   * partono dal perno.
   */
  pivot(x: number, y: number, z: number, turn: number, draw: () => void): void {
    const start = this.parts.length;
    draw();
    const group = new THREE.Group();
    group.add(...this.parts.splice(start));
    group.position.set(x, y, z);
    group.rotation.y = turn;
    this.parts.push(group);
  }

  /**
   * Raccoglie in un gruppo i pezzi disegnati dall'indice `start` in poi
   * (`kit.parts.length` prima di disegnarli), con il perno in (x, y, z) e
   * girato di `turn` intorno all'asse verticale. I pezzi erano già disegnati
   * con le misure che partono dal perno. Restituisce il gruppo, così si può
   * anche inclinare (schienali, chitarre, monitor girati verso il centro).
   */
  gather(start: number, x: number, y: number, z: number, turn = 0): THREE.Group {
    const group = new THREE.Group();
    group.add(...this.parts.splice(start));
    group.position.set(x, y, z);
    group.rotation.y = turn;
    this.parts.push(group);
    return group;
  }

  /**
   * Chiazza di luce sul pavimento davanti a una finestra: un rettangolo largo
   * `w` che parte dal muro (`z0`) e si allunga di `d` verso la stanza,
   * sfumando. Costa pochissimo (un solo rettangolo trasparente, niente luci vere).
   * `color` e `opacity` cambiano la luce (es. il riflesso colorato di una TV accesa).
   */
  lightPatch(w: number, d: number, x: number, z0: number, color = 0xfff4d8, opacity = 0.55): void {
    const geo = new THREE.PlaneGeometry(w, d);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      map: getLightTexture(),
      color,
      transparent: true,
      opacity,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, UNDER_TOP + 0.005, z0 + d / 2); // sopra un eventuale tappeto
    mesh.renderOrder = -1;
    mesh.name = LIGHT_PATCH;
    mesh.userData.noBounds = true; // non conta per la misura del mobile (barra di icone, icone del catalogo)
    mesh.raycast = () => {};
    this.parts.push(mesh);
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

let lightTexture: THREE.CanvasTexture | null = null;

/** Luce che entra dalla finestra: piena vicino al muro (in alto), sfuma verso la stanza e ai lati. */
function getLightTexture(): THREE.CanvasTexture {
  if (lightTexture) return lightTexture;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.filter = 'blur(10px)';
  const fade = ctx.createLinearGradient(0, 0, 0, size);
  fade.addColorStop(0, 'rgba(255,255,255,0.95)');
  fade.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = fade;
  ctx.fillRect(18, 0, size - 36, size - 10);
  lightTexture = new THREE.CanvasTexture(canvas);
  lightTexture.colorSpace = THREE.SRGBColorSpace;
  return lightTexture;
}

let glowTexture: THREE.CanvasTexture | null = null;

/** Alone tondo: chiaro al centro, trasparente ai bordi. */
function getGlowTexture(): THREE.CanvasTexture {
  if (glowTexture) return glowTexture;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const fade = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  fade.addColorStop(0, 'rgba(255,255,255,0.9)');
  fade.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, size, size);
  glowTexture = new THREE.CanvasTexture(canvas);
  glowTexture.colorSpace = THREE.SRGBColorSpace;
  return glowTexture;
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
  mesh.position.y = UNDER_TOP + 0.004; // sopra un eventuale tappeto
  mesh.renderOrder = -1;
  mesh.name = CONTACT_SHADOW;
  mesh.raycast = () => {}; // il mouse lo ignora: conta solo il mobile vero
  return mesh;
}

/** Margine tra il mobile e il bordo delle sue celle, per lasciare respiro. */
export const MARGIN = 0.07;
