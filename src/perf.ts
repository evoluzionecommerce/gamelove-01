// Contatore nascosto per misurare il gioco sul telefono vero: si accende
// aggiungendo `?prova` al link (es. .../gamelove-01/?prova). Mostra, aggiornati
// ogni mezzo secondo:
// - fps: quanti disegni al secondo mentre qualcosa si muove (da fermo il gioco
//   non ridisegna, quindi conta solo quando tocchi o trascini);
// - ms: quanto lavora il processore per preparare un disegno (la scheda video
//   lavora dopo, quindi il numero vero da guardare è fps);
// - comandi: quante volte per disegno si chiede alla scheda video di disegnare
//   un pezzo (il costo che pesa di più su un telefono);
// - pezzi e triangoli: quanto è grande la scena;
// - ombra: quante volte al secondo si è ricalcolata l'ombra.
import * as THREE from 'three';

export const PERF_ON = new URLSearchParams(window.location.search).has('prova');

export interface PerfMeter {
  /** Da chiamare dopo ogni disegno, con la sua durata in ms e se ha ricalcolato l'ombra. */
  drawn(ms: number, shadow: boolean): void;
}

export function createPerfMeter(renderer: THREE.WebGLRenderer, scene: THREE.Scene): PerfMeter {
  const el = document.createElement('div');
  el.className = 'perf-meter';
  el.setAttribute('aria-hidden', 'true');
  document.body.appendChild(el);

  let draws = 0;
  let shadowDraws = 0;
  let totalMs = 0;
  let calls = 0;
  let triangles = 0;
  let windowStart = performance.now();
  let lastFps = 0;

  const show = () => {
    const now = performance.now();
    const seconds = (now - windowStart) / 1000;
    let meshes = 0;
    scene.traverse((o) => {
      if (o instanceof THREE.Mesh) meshes++;
    });
    if (draws > 0) lastFps = draws / seconds;
    const ms = draws > 0 ? totalMs / draws : 0;
    el.textContent = [
      `fps ${draws > 0 ? lastFps.toFixed(0) : 'fermo'}`,
      `ms ${ms.toFixed(1)}`,
      `comandi ${calls}`,
      `pezzi ${meshes}`,
      `triangoli ${Math.round(triangles / 1000)}k`,
      `ombra ${(shadowDraws / seconds).toFixed(0)}/s`,
      `px ${renderer.getPixelRatio()}`,
    ].join('\n');
    draws = 0;
    shadowDraws = 0;
    totalMs = 0;
    windowStart = now;
  };
  setInterval(show, 500);
  show();

  return {
    drawn(ms, shadow) {
      draws++;
      totalMs += ms;
      if (shadow) shadowDraws++;
      calls = renderer.info.render.calls;
      triangles = renderer.info.render.triangles;
    },
  };
}
