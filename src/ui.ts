// L'interfaccia sopra il gioco (HTML/CSS): barra del catalogo in basso
// e istruzioni in alto a sinistra. Non sa nulla della griglia: parla solo
// con `Placement` (scegli un mobile, accendi la gomma, cosa sta succedendo).
import * as THREE from 'three';
import { CATALOG, type CatalogEntry } from './catalog';
import { buildModel } from './models';
import type { Placement, PlacementState } from './placement';

const ERASER_ICON = `
<svg viewBox="0 0 48 48" width="56" height="56" aria-hidden="true">
  <g transform="rotate(-35 24 24)">
    <rect x="9" y="16" width="30" height="16" rx="4" fill="#f4b6cf"/>
    <rect x="9" y="16" width="11" height="16" rx="4" fill="#9fc9eb"/>
    <rect x="17" y="16" width="3" height="16" fill="#9fc9eb"/>
  </g>
  <path d="M10 40 H38" stroke="#c9b8a6" stroke-width="2.5" stroke-linecap="round"/>
</svg>`;

export function createUI(placement: Placement): void {
  const thumbs = renderThumbnails(CATALOG);

  // ---------- Istruzioni ----------
  const help = document.createElement('div');
  help.className = 'help';
  document.body.appendChild(help);

  // ---------- Barra del catalogo ----------
  const bar = document.createElement('div');
  bar.className = 'catalog';
  const buttons = new Map<string, HTMLButtonElement>();

  CATALOG.forEach((entry, i) => {
    const btn = document.createElement('button');
    btn.className = 'slot';
    btn.title = `${entry.name} (${entry.width}x${entry.depth}) - tasto ${i + 1}`;
    btn.innerHTML = `
      <span class="key">${i + 1}</span>
      <img src="${thumbs.get(entry.id) ?? ''}" alt="" draggable="false" />
      <span class="name">${entry.name}</span>
      <span class="size">${entry.width}x${entry.depth}</span>`;
    btn.addEventListener('click', () => placement.selectEntry(entry.id));
    bar.appendChild(btn);
    buttons.set(entry.id, btn);
  });

  const divider = document.createElement('span');
  divider.className = 'divider';
  bar.appendChild(divider);

  const eraser = document.createElement('button');
  eraser.className = 'slot eraser';
  eraser.title = 'Gomma: clic su un mobile per toglierlo (tasto G)';
  eraser.innerHTML = `<span class="key">G</span>${ERASER_ICON}<span class="name">Gomma</span><span class="size">&nbsp;</span>`;
  eraser.addEventListener('click', () => placement.toggleEraser());
  bar.appendChild(eraser);

  document.body.appendChild(bar);

  // Scorciatoie: 1-6 scelgono dal catalogo, G accende la gomma.
  window.addEventListener('keydown', (event) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    const n = Number(event.key);
    if (Number.isInteger(n) && n >= 1 && n <= CATALOG.length) placement.selectEntry(CATALOG[n - 1].id);
    if (event.key === 'g' || event.key === 'G') placement.toggleEraser();
  });

  // ---------- Aggiornamento quando cambia lo strumento ----------
  placement.onChange((state) => {
    for (const [id, btn] of buttons) btn.classList.toggle('active', state.entryId === id);
    eraser.classList.toggle('active', state.tool === 'erase');
    help.innerHTML = helpText(state);
  });
}

function helpText(state: PlacementState): string {
  const row = (key: string, text: string) => `<div class="row"><kbd>${key}</kbd><span>${text}</span></div>`;
  if (state.tool === 'holding') {
    return [
      `<div class="title">${state.moving ? 'Stai spostando un mobile' : 'Hai un mobile in mano'}</div>`,
      row('Clic', 'posa'),
      row('R', 'ruota'),
      row('Esc', state.moving ? 'annulla, torna al suo posto' : 'rimetti giù'),
    ].join('');
  }
  if (state.tool === 'erase') {
    return [
      '<div class="title">Gomma</div>',
      row('Clic', 'su un mobile per toglierlo'),
      row('Esc', 'smetti di cancellare'),
    ].join('');
  }
  return [
    '<div class="title">Arreda la stanza</div>',
    row('1-6', 'scegli un mobile dalla barra'),
    row('Clic', 'su un mobile per spostarlo'),
    row('Clic destro', 'o Canc: elimina il mobile'),
  ].join('');
}

/** Fotografa ogni mobile una volta sola, per le icone della barra. */
function renderThumbnails(entries: readonly CatalogEntry[]): Map<string, string> {
  const size = 128;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(size, size);

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xfff6ec, 0xd8c8b4, 2.4));
  const sun = new THREE.DirectionalLight(0xffffff, 1.3);
  sun.position.set(4, 8, 3);
  scene.add(sun);

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  const result = new Map<string, string>();

  for (const entry of entries) {
    const model = buildModel(entry.model, entry.width, entry.depth, entry.color);
    scene.add(model);
    // Inquadra il modello: centro e raggio della sfera che lo contiene.
    const sphere = new THREE.Box3().setFromObject(model).getBoundingSphere(new THREE.Sphere());
    const r = sphere.radius * 0.92;
    camera.left = -r;
    camera.right = r;
    camera.top = r;
    camera.bottom = -r;
    camera.position.copy(sphere.center).add(new THREE.Vector3(10, 10, 10));
    camera.lookAt(sphere.center);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    result.set(entry.id, renderer.domElement.toDataURL('image/png'));
    scene.remove(model);
    model.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      }
    });
  }

  renderer.dispose();
  renderer.forceContextLoss();
  return result;
}
