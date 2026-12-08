// Disegnare solo quando serve. Il ciclo di disegno gira sempre, ma prima di
// ridisegnare guarda se nella scena è cambiato qualcosa rispetto all'ultima
// volta: posizione e forma dei pezzi, cosa si vede, colori, telecamera, misura
// dello schermo. Se tutto è uguale il telefono riposa (meno calore, meno batteria).
// Allo stesso modo l'ombra si ricalcola solo quando cambia un pezzo che fa
// ombra: spostare la vista o cambiare un colore non la tocca.
// Non serve avvisare da fuori: chi cambia la scena (mobili, animazioni, vista,
// pannelli) non deve ricordarsi di chiedere un nuovo disegno.
import * as THREE from 'three';

/** Un'impronta della scena: un elenco di numeri che cambia se cambia qualcosa che si vede. */
class Fingerprint {
  private prev: number[] = [];
  private cur: number[] = [];

  begin(): void {
    this.cur.length = 0;
  }

  push(n: number): void {
    this.cur.push(n);
  }

  pushMatrix(m: THREE.Matrix4): void {
    for (const e of m.elements) this.cur.push(e);
  }

  pushColor(c: THREE.Color): void {
    this.cur.push(c.r, c.g, c.b);
  }

  /** Vero se l'impronta è diversa dalla volta prima. */
  end(): boolean {
    const a = this.prev;
    const b = this.cur;
    let changed = a.length !== b.length;
    if (!changed) {
      for (let i = 0; i < a.length; i++) {
        if (a[i] !== b[i]) {
          changed = true;
          break;
        }
      }
    }
    this.prev = b;
    this.cur = a;
    return changed;
  }
}

function pushMaterial(fp: Fingerprint, m: THREE.Material): void {
  fp.push(m.id);
  fp.push(m.version);
  fp.push(m.opacity);
  fp.push(m.visible ? 1 : 0);
  const anyM = m as THREE.Material & { color?: THREE.Color; emissive?: THREE.Color; emissiveIntensity?: number };
  if (anyM.color) fp.pushColor(anyM.color);
  if (anyM.emissive) fp.pushColor(anyM.emissive);
  if (anyM.emissiveIntensity !== undefined) fp.push(anyM.emissiveIntensity);
}

export interface RedrawGate {
  /**
   * Da chiamare a ogni giro del ciclo, prima di `render`. Vero = qualcosa è
   * cambiato e va ridisegnato. Intanto decide anche se ricalcolare l'ombra.
   */
  check(camera: THREE.Camera): boolean;
  /** Ridisegna per forza al prossimo giro (es. la pagina torna visibile). */
  invalidate(): void;
}

export function createRedrawGate(renderer: THREE.WebGLRenderer, scene: THREE.Scene): RedrawGate {
  const view = new Fingerprint();
  const shadows = new Fingerprint();
  const size = new THREE.Vector2();
  let forced = true;
  // L'ombra la ricalcoliamo noi, solo quando serve.
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;

  return {
    check(camera) {
      scene.updateMatrixWorld();
      camera.updateMatrixWorld();
      view.begin();
      shadows.begin();

      renderer.getDrawingBufferSize(size);
      view.push(size.x);
      view.push(size.y);
      view.push(camera.id);
      view.pushMatrix(camera.matrixWorld);
      if (camera instanceof THREE.OrthographicCamera || camera instanceof THREE.PerspectiveCamera) {
        view.pushMatrix(camera.projectionMatrix);
      }
      if (scene.background instanceof THREE.Color) view.pushColor(scene.background);

      // Solo quello che si vede: un oggetto nascosto (o dentro un gruppo nascosto) non conta.
      scene.traverseVisible((o) => {
        view.push(o.id);
        view.pushMatrix(o.matrixWorld);
        if (o instanceof THREE.Light) {
          view.pushColor(o.color);
          view.push(o.intensity);
        }
        const withMat = o as THREE.Object3D & { geometry?: THREE.BufferGeometry; material?: THREE.Material | THREE.Material[] };
        if (withMat.geometry) view.push(withMat.geometry.id);
        const mat = withMat.material;
        if (mat) {
          if (Array.isArray(mat)) for (const m of mat) pushMaterial(view, m);
          else pushMaterial(view, mat);
        }
        if (o.castShadow && withMat.geometry) {
          shadows.push(o.id);
          shadows.push(withMat.geometry.id);
          shadows.pushMatrix(o.matrixWorld);
        }
      });

      const shadowChanged = shadows.end();
      const viewChanged = view.end();
      if (shadowChanged || forced) renderer.shadowMap.needsUpdate = true;
      const draw = viewChanged || shadowChanged || forced;
      forced = false;
      return draw;
    },
    invalidate() {
      forced = true;
    },
  };
}
