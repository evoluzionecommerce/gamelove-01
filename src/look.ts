// Modo "Guarda" (prova): una seconda telecamera, con la prospettiva, più bassa e
// più dentro la stanza, per ammirarla come la vedrebbe una persona.
// - Il modo Costruisci (isometrico, `view.ts`) resta com'è: qui non si posa niente.
// - Un dito (o il mouse) gira intorno alla stanza, due dita avvicinano e spostano,
//   la rotella avvicina. La telecamera resta sempre dal lato aperto della stanza
//   (davanti alle due pareti), quindi le pareti non coprono mai la vista.
// - Mentre si guarda, tutta l'interfaccia di costruzione si nasconde
//   (classe `looking` sul body, vedi style.css) e resta solo "Costruisci".
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { roomHalfX, roomHalfZ } from './constants';
import { viewQuarter } from './orbit';

export interface Look {
  /** Vero mentre si è nel modo Guarda. */
  readonly active: boolean;
  /** La telecamera da usare per disegnare mentre si guarda. */
  readonly camera: THREE.PerspectiveCamera;
  enter(): void;
  exit(): void;
  /** Da chiamare a ogni fotogramma. */
  update(deltaSeconds: number): void;
  /** Da chiamare quando cambia la misura della finestra. */
  resize(): void;
}

/** Il punto della stanza che la telecamera guarda: un po' sopra il pavimento, al centro. */
const TARGET = new THREE.Vector3(0, 0.9, 0);
/** Durata del "volo" dalla vista alta a quella bassa, in secondi. */
const FLY_TIME = 1.1;

export function createLook(container: HTMLElement, onExit: () => void): Look {
  const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 120);

  // Un velo trasparente sopra il disegno: raccoglie i gesti del modo Guarda,
  // così il modo Costruisci (che ascolta il disegno) non li riceve.
  const layer = document.createElement('div');
  layer.className = 'look';
  const surface = document.createElement('div');
  surface.className = 'look-surface';
  const back = document.createElement('button');
  back.className = 'look-back';
  back.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="m14 6-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Costruisci</span>`;
  back.addEventListener('click', () => exit());
  const hint = document.createElement('div');
  hint.className = 'look-hint';
  layer.append(surface, back, hint);
  document.body.appendChild(layer);

  const controls = new OrbitControls(camera, surface);
  controls.enabled = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.rotateSpeed = 0.7;
  controls.minDistance = 2.5;
  controls.maxDistance = 26;
  // Dall'alto (ma non a picco) fino quasi ad altezza d'occhi, mai sotto il pavimento.
  controls.minPolarAngle = THREE.MathUtils.degToRad(25);
  controls.maxPolarAngle = THREE.MathUtils.degToRad(84);
  // Sempre dal lato dei muri bassi: nella vista di partenza tra la direzione +z
  // (0°) e la direzione +x (90°); con la vista girata, un quarto in più per volta.
  /** L'angolo (in gradi, tra -180 e 180) del centro del lato da cui si guarda. */
  const sideCenter = () => ((((45 + 90 * viewQuarter()) % 360) + 540) % 360) - 180;
  controls.screenSpacePanning = false; // spostando si scivola sul pavimento
  controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
  // Il punto guardato resta dentro la stanza.
  controls.addEventListener('change', () => {
    const t = controls.target;
    t.x = THREE.MathUtils.clamp(t.x, -roomHalfX() + 0.3, roomHalfX() - 0.3);
    t.z = THREE.MathUtils.clamp(t.z, -roomHalfZ() + 0.3, roomHalfZ() - 0.3);
    t.y = THREE.MathUtils.clamp(t.y, 0.3, 2.4);
  });

  let active = false;
  /** Il volo d'ingresso: da dove parte e dove arriva (null = finito). */
  let fly: { t: number; from: THREE.Spherical; to: THREE.Spherical } | null = null;
  let hintTimer: ReturnType<typeof setTimeout> | undefined;

  /** Distanza a cui la stanza entra quasi tutta nello schermo, con questa forma della finestra. */
  function fitDistance(): number {
    const halfV = THREE.MathUtils.degToRad(camera.fov / 2);
    const halfH = Math.atan(Math.tan(halfV) * camera.aspect);
    const need = Math.max(roomHalfX(), roomHalfZ()) * 1.25;
    return THREE.MathUtils.clamp(need / Math.tan(Math.min(halfV, halfH)), 9, 24);
  }

  function resize(): void {
    const w = Math.max(container.clientWidth, 1);
    const h = Math.max(container.clientHeight, 1);
    camera.aspect = w / h;
    // In verticale lo schermo è stretto: un obiettivo un po' più largo.
    camera.fov = camera.aspect < 1 ? 58 : 45;
    camera.updateProjectionMatrix();
  }

  function place(s: THREE.Spherical): void {
    camera.position.setFromSpherical(s).add(TARGET);
    camera.lookAt(TARGET);
  }

  function enter(): void {
    if (active) return;
    active = true;
    resize();
    document.body.classList.add('looking');
    const d = fitDistance();
    // Parte da dove sta l'isometrica (in alto sulla diagonale) e scende.
    const c = sideCenter();
    controls.minAzimuthAngle = THREE.MathUtils.degToRad(c - 41);
    controls.maxAzimuthAngle = THREE.MathUtils.degToRad(c + 41);
    const from = new THREE.Spherical(d * 1.5, Math.acos(1 / Math.sqrt(3)), THREE.MathUtils.degToRad(c));
    const to = new THREE.Spherical(d, THREE.MathUtils.degToRad(70), THREE.MathUtils.degToRad(c - 7));
    fly = { t: 0, from, to };
    controls.enabled = false;
    controls.target.copy(TARGET);
    place(from);
    hint.textContent = matchMedia('(pointer: coarse)').matches
      ? 'Trascina per girare, pizzica per avvicinarti'
      : 'Trascina per girare, rotella per avvicinarti, tasto destro per spostarti';
    hint.classList.add('show');
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => hint.classList.remove('show'), 4500);
  }

  function exit(): void {
    if (!active) return;
    active = false;
    fly = null;
    controls.enabled = false;
    document.body.classList.remove('looking');
    hint.classList.remove('show');
    onExit();
  }

  // Mentre si guarda, la tastiera non comanda il modo Costruisci; Esc torna indietro.
  window.addEventListener(
    'keydown',
    (event) => {
      if (!active) return;
      event.stopImmediatePropagation();
      if (event.key === 'Escape') {
        event.preventDefault();
        exit();
      }
    },
    true,
  );

  return {
    get active() {
      return active;
    },
    camera,
    enter,
    exit,
    resize,
    update(dt) {
      if (!active) return;
      if (fly) {
        fly.t = Math.min(fly.t + dt / FLY_TIME, 1);
        const k = fly.t * fly.t * (3 - 2 * fly.t); // parte e arriva piano
        const s = new THREE.Spherical(
          THREE.MathUtils.lerp(fly.from.radius, fly.to.radius, k),
          THREE.MathUtils.lerp(fly.from.phi, fly.to.phi, k),
          THREE.MathUtils.lerp(fly.from.theta, fly.to.theta, k),
        );
        place(s);
        if (fly.t >= 1) {
          fly = null;
          controls.enabled = true;
          controls.update();
        }
        return;
      }
      controls.update(dt);
    },
  };
}
