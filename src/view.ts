// La "vista": quanto è grande la stanza sullo schermo e quale pezzo si vede.
// - Telecamera adattiva: con lo zoom a 1 la stanza entra sempre intera nello
//   spazio libero dello schermo (tolte le barre dell'interfaccia: `setInsets`),
//   in qualsiasi forma di finestra, stretta o larga.
// - Zoom e spostamento: li chiedono i gesti (due dita, rotella, trascinamento)
//   con `zoomAt` e `panBy`; `center` riporta la stanza intera con un'animazione.
// - Girare: `turn` porta la telecamera di un quarto di giro intorno alla
//   stanza (orbit.ts), con un'animazione; a metà giro cambiano i muri in fondo.
//   Le luci girano con lei, così ogni lato della stanza si vede uguale.
// Per zoom e spostamento la telecamera non si muove: cambia solo il "riquadro"
// che inquadra (camera ortografica), quindi la vista isometrica resta identica.
import * as THREE from 'three';
import { FLOOR_THICKNESS, WALL_HEIGHT, WALL_THICKNESS, onRoomSize, roomHalfX, roomHalfZ } from './constants';
import { quarterAngle, quarterOf, setViewQuarter, viewQuarter } from './orbit';

/** Spazio occupato dall'interfaccia ai quattro lati dello schermo, in pixel. */
export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface View {
  /** Da chiamare a ogni fotogramma: anima centratura e cambi di spazio libero. */
  update(deltaSeconds: number): void;
  /** Da chiamare quando cambia la misura della finestra. */
  resize(): void;
  /** Lo spazio libero dello schermo cambia (barre, cassetti, pannelli): la stanza si adatta piano. */
  setInsets(insets: Insets): void;
  /** Sposta la vista di tanti pixel quanti ne ha fatti il dito (o il mouse). */
  panBy(dx: number, dy: number): void;
  /** Ingrandisce (factor > 1) o rimpicciolisce tenendo fermo il punto dello schermo (x, y). */
  zoomAt(x: number, y: number, factor: number): void;
  /** Ingrandisce o rimpicciolisce intorno al centro dello spazio libero, con un'animazione. */
  zoomBy(factor: number): void;
  /** Rimette la stanza intera al centro, con un'animazione. */
  center(): void;
  /** Avvicina la vista a un oggetto (scatola nel mondo): lo mette al centro dello
   *  spazio libero, grande. La prima volta ricorda la vista di prima. */
  focus(box: THREE.Box3): void;
  /** Torna alla vista di prima di `focus`, con un'animazione (se c'era un `focus`). */
  unfocus(): void;
  /** Vero se la vista è già quella "intera e centrata". */
  isCentered(): boolean;
  /** Gira la vista di un quarto intorno alla stanza: 1 = verso destra, -1 = verso sinistra. */
  turn(direction: 1 | -1): void;
  /** Avvisa quando la vista è cambiata (serve a ricalcolare cosa c'è sotto il mouse). */
  onChange(listener: () => void): void;
}

/** Limiti dello zoom: 1 = stanza intera. */
const MIN_ZOOM = 0.85;
const MAX_ZOOM = 4;
/** Un filo di aria intorno alla stanza quando entra intera. */
const FIT_MARGIN = 1.06;
/** Con `focus` lo zoom va al massimo (come col pizzico), ma l'oggetto non supera questa parte dello spazio libero. */
const FOCUS_FILL = 0.95;
/** Durata di un quarto di giro, in secondi. */
const TURN_TIME = 0.5;

export function createView(camera: THREE.OrthographicCamera, container: HTMLElement, lights?: THREE.Object3D): View {
  // Ingombro della stanza come lo vede la telecamera (x a destra, y in alto).
  // Contano il pavimento (con il suo spessore, e i muri tutto intorno) e la
  // cima dei muri. Si ricalcola quando la telecamera gira (la stanza può essere
  // rettangolare: da un altro lato ha un'altra forma) e quando cambia misura.
  const roomCenter = new THREE.Vector2();
  const roomSize = new THREE.Vector2(1, 1);
  function measureRoom(): void {
    const inv = camera.matrixWorldInverse;
    // L'angolo più vicino alla telecamera: lì i muri sono bassi e lo spessore dei muri non si vede.
    const nx = Math.sign(camera.position.x) || 1;
    const nz = Math.sign(camera.position.z) || 1;
    const room = new THREE.Box2();
    const v = new THREE.Vector3();
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const x = sx * (roomHalfX() + (sx === nx ? 0 : WALL_THICKNESS));
        const z = sz * (roomHalfZ() + (sz === nz ? 0 : WALL_THICKNESS));
        const ys = sx === nx && sz === nz ? [-FLOOR_THICKNESS, 0] : [-FLOOR_THICKNESS, 0, WALL_HEIGHT + 0.1];
        for (const y of ys) {
          v.set(x, y, z).applyMatrix4(inv);
          room.expandByPoint(new THREE.Vector2(v.x, v.y));
        }
      }
    }
    room.getCenter(roomCenter);
    room.getSize(roomSize);
  }

  // ---------- Il giro intorno alla stanza ----------
  const Y = new THREE.Vector3(0, 1, 0);
  const LOOK_AT = new THREE.Vector3(0, 0.6, 0);
  const startOffset = camera.position.clone().sub(LOOK_AT);
  let angle = quarterAngle(viewQuarter());
  /** Il giro in corso (null = fermo). L'angolo di arrivo può superare un giro intero: conta solo il quarto. */
  let spin: { from: number; to: number; t: number } | null = null;
  function placeCamera(): void {
    camera.position.copy(startOffset).applyAxisAngle(Y, angle).add(LOOK_AT);
    camera.lookAt(LOOK_AT);
    camera.updateMatrixWorld();
    if (lights) lights.rotation.y = angle;
    measureRoom();
  }
  placeCamera();

  let width = 1;
  let height = 1;
  /** Zoom e spostamento attuali (lo spostamento è in unità della telecamera, dal centro della stanza). */
  let zoom = 1;
  const pan = new THREE.Vector2();
  /** Meta dell'animazione di centratura/zoom (null = nessuna animazione). */
  let goal: { zoom: number; pan: THREE.Vector2 } | null = null;
  const insets: Insets = { top: 0, right: 0, bottom: 0, left: 0 };
  const insetsGoal: Insets = { ...insets };
  let firstInsets = true;
  const listeners: (() => void)[] = [];

  /** La vista prima di `focus` (null = nessun focus in corso). */
  let beforeFocus: { zoom: number; pan: THREE.Vector2 } | null = null;
  /** L'oggetto inquadrato da `focus`: se lo spazio libero cambia (il cassetto cresce,
   *  il telefono gira) l'inquadratura si ricalcola. Null dopo un gesto a mano. */
  let focusBox: THREE.Box3 | null = null;

  /** Zoom e spostamento che mettono `box` grande al centro dello spazio libero "di arrivo". */
  function focusGoal(box: THREE.Box3): { zoom: number; pan: THREE.Vector2 } {
    // Ingombro dell'oggetto come lo vede la telecamera.
    const b = new THREE.Box2();
    const p = new THREE.Vector3();
    for (let i = 0; i < 8; i++) {
      p.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z);
      p.applyMatrix4(camera.matrixWorldInverse);
      b.expandByPoint(new THREE.Vector2(p.x, p.y));
    }
    const size = b.getSize(new THREE.Vector2());
    // Si misura con lo spazio libero "di arrivo" (i cassetti si aprono mentre la vista si muove).
    const availW = Math.max(width - insetsGoal.left - insetsGoal.right, 60);
    const availH = Math.max(height - insetsGoal.top - insetsGoal.bottom, 60);
    const upp = Math.max(size.x / (availW * FOCUS_FILL), size.y / (availH * FOCUS_FILL), 1e-6);
    const z = THREE.MathUtils.clamp(fitScale(insetsGoal) / upp, 1, MAX_ZOOM);
    // Con lo spostamento uguale a (oggetto - centro stanza) l'oggetto sta al centro dello spazio libero.
    const np = b.getCenter(new THREE.Vector2()).sub(roomCenter);
    clampPan(np);
    return { zoom: z, pan: np };
  }

  /** Quante unità della telecamera fa un pixel, con lo zoom a 1. */
  function fitScale(ins: Insets = insets): number {
    const availW = Math.max(width - ins.left - ins.right, 60);
    const availH = Math.max(height - ins.top - ins.bottom, 60);
    return Math.max(roomSize.x / availW, roomSize.y / availH) * FIT_MARGIN;
  }

  /** Il punto (in unità della telecamera) al centro dello schermo, con lo spostamento a zero. */
  function fitCenter(upp: number): THREE.Vector2 {
    const ax = insets.left + (width - insets.left - insets.right) / 2;
    const ay = insets.top + (height - insets.top - insets.bottom) / 2;
    return new THREE.Vector2(roomCenter.x + (width / 2 - ax) * upp, roomCenter.y - (height / 2 - ay) * upp);
  }

  function apply(): void {
    const upp = fitScale() / zoom;
    const c = fitCenter(upp).add(pan);
    camera.left = c.x - (width / 2) * upp;
    camera.right = c.x + (width / 2) * upp;
    camera.top = c.y + (height / 2) * upp;
    camera.bottom = c.y - (height / 2) * upp;
    camera.updateProjectionMatrix();
    for (const l of listeners) l();
  }

  /** La stanza non può uscire del tutto dalla vista: il centro dello spazio libero resta sopra la stanza. */
  function clampPan(p: THREE.Vector2): void {
    p.x = THREE.MathUtils.clamp(p.x, -roomSize.x / 2, roomSize.x / 2);
    p.y = THREE.MathUtils.clamp(p.y, -roomSize.y / 2, roomSize.y / 2);
  }

  /** Zoom intorno a un punto dello schermo: quel punto della stanza resta sotto il dito. */
  function zoomAround(x: number, y: number, factor: number, z: number, p: THREE.Vector2): { zoom: number; pan: THREE.Vector2 } {
    const s = fitScale();
    const upp = s / z;
    const c = fitCenter(upp).add(p);
    const wx = c.x + (x - width / 2) * upp;
    const wy = c.y - (y - height / 2) * upp;
    const nz = THREE.MathUtils.clamp(z * factor, MIN_ZOOM, MAX_ZOOM);
    const nupp = s / nz;
    const nc = fitCenter(nupp);
    const np = new THREE.Vector2(wx - (x - width / 2) * nupp - nc.x, wy + (y - height / 2) * nupp - nc.y);
    clampPan(np);
    return { zoom: nz, pan: np };
  }

  function resize(): void {
    width = Math.max(container.clientWidth, 1);
    height = Math.max(container.clientHeight, 1);
    apply();
    if (focusBox) goal = focusGoal(focusBox);
  }

  // La stanza cambia misura: entra di nuovo intera (zoom e spostamento restano).
  onRoomSize(() => {
    measureRoom();
    clampPan(pan);
    apply();
    if (focusBox) goal = focusGoal(focusBox);
  });

  return {
    update(dt) {
      let changed = false;
      if (spin) {
        spin.t = Math.min(spin.t + dt / TURN_TIME, 1);
        const k = spin.t * spin.t * (3 - 2 * spin.t); // parte e arriva piano
        angle = THREE.MathUtils.lerp(spin.from, spin.to, k);
        placeCamera();
        if (spin.t >= 1) {
          spin = null;
          if (focusBox) goal = focusGoal(focusBox);
        }
        // A metà giro i muri in fondo diventano quelli nuovi (e le cose appese con loro).
        setViewQuarter(quarterOf(angle));
        changed = true;
      }
      const k = 1 - Math.exp(-dt * 12);
      for (const side of ['top', 'right', 'bottom', 'left'] as const) {
        const d = insetsGoal[side] - insets[side];
        if (Math.abs(d) > 0.5) {
          insets[side] += d * k;
          changed = true;
        } else if (d !== 0) {
          insets[side] = insetsGoal[side];
          changed = true;
        }
      }
      if (goal) {
        zoom += (goal.zoom - zoom) * k;
        pan.lerp(goal.pan, k);
        if (Math.abs(goal.zoom - zoom) < 0.002 && pan.distanceTo(goal.pan) < 0.002) {
          zoom = goal.zoom;
          pan.copy(goal.pan);
          goal = null;
        }
        changed = true;
      }
      if (changed) apply();
    },

    resize,

    setInsets(next) {
      Object.assign(insetsGoal, next);
      if (firstInsets) {
        // La prima volta niente animazione: la stanza parte già al suo posto.
        firstInsets = false;
        Object.assign(insets, next);
        apply();
      }
      if (focusBox) goal = focusGoal(focusBox);
    },

    panBy(dx, dy) {
      goal = null;
      focusBox = null;
      const upp = fitScale() / zoom;
      pan.x -= dx * upp;
      pan.y += dy * upp;
      clampPan(pan);
      apply();
    },

    zoomAt(x, y, factor) {
      goal = null;
      focusBox = null;
      const next = zoomAround(x, y, factor, zoom, pan);
      zoom = next.zoom;
      pan.copy(next.pan);
      apply();
    },

    zoomBy(factor) {
      focusBox = null;
      const from = goal ?? { zoom, pan };
      const ax = insets.left + (width - insets.left - insets.right) / 2;
      const ay = insets.top + (height - insets.top - insets.bottom) / 2;
      goal = zoomAround(ax, ay, factor, from.zoom, from.pan.clone());
    },

    center() {
      beforeFocus = null;
      focusBox = null;
      goal = { zoom: 1, pan: new THREE.Vector2() };
    },

    focus(box) {
      if (box.isEmpty()) return;
      if (!beforeFocus) beforeFocus = goal ? { zoom: goal.zoom, pan: goal.pan.clone() } : { zoom, pan: pan.clone() };
      focusBox = box.clone();
      goal = focusGoal(focusBox);
    },

    unfocus() {
      focusBox = null;
      if (!beforeFocus) return;
      goal = beforeFocus;
      beforeFocus = null;
    },

    isCentered() {
      const z = goal ? goal.zoom : zoom;
      const p = goal ? goal.pan : pan;
      return Math.abs(z - 1) < 0.01 && p.length() < 0.01;
    },

    turn(direction) {
      const to = (spin ? spin.to : angle) + direction * (Math.PI / 2);
      spin = { from: angle, to, t: 0 };
      if (focusBox) goal = focusGoal(focusBox);
    },

    onChange(listener) {
      listeners.push(listener);
    },
  };
}
