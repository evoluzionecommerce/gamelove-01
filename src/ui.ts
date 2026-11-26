// L'interfaccia sopra il gioco (HTML/CSS): barra del catalogo in basso con la
// tavolozza dei colori, e istruzioni in alto a sinistra. Non sa nulla della
// griglia: parla solo con `Placement` (scegli un mobile, la gomma, un colore).
import * as THREE from 'three';
import { CATALOG, type CatalogEntry } from './catalog';
import { buildModel } from './models';
import { PALETTE, paletteColor, paletteCss, type PaletteId } from './palette';
import type { Placement, PlacementState } from './placement';

const ERASER_ICON = `
<svg viewBox="0 0 48 48" width="56" height="56" aria-hidden="true">
  <g transform="rotate(-35 24 24)">
    <rect x="9" y="16" width="30" height="16" rx="4" fill="${paletteCss('rosa')}"/>
    <rect x="9" y="16" width="11" height="16" rx="4" fill="${paletteCss('cielo')}"/>
    <rect x="17" y="16" width="3" height="16" fill="${paletteCss('cielo')}"/>
  </g>
  <path d="M10 40 H38" stroke="#c9b8a6" stroke-width="2.5" stroke-linecap="round"/>
</svg>`;

export function createUI(placement: Placement): void {
  const thumbnailer = createThumbnailer();

  // ---------- Istruzioni ----------
  const help = document.createElement('div');
  help.className = 'help';
  document.body.appendChild(help);

  // ---------- Barra del catalogo ----------
  const bar = document.createElement('div');
  bar.className = 'catalog';
  const buttons = new Map<string, HTMLButtonElement>();
  /** Con che colore è stata "fotografata" l'icona di ogni mobile. */
  const thumbColors = new Map<string, PaletteId>();

  const setThumb = (entry: CatalogEntry, color: PaletteId) => {
    const img = buttons.get(entry.id)?.querySelector('img');
    if (!img || thumbColors.get(entry.id) === color) return;
    img.src = thumbnailer.render(entry, color);
    thumbColors.set(entry.id, color);
  };

  CATALOG.forEach((entry, i) => {
    const btn = document.createElement('button');
    btn.className = 'slot';
    btn.title = `${entry.name} (${entry.width}x${entry.depth}) - tasto ${i + 1}`;
    btn.innerHTML = `
      <span class="key">${i + 1}</span>
      <img alt="" draggable="false" />
      <span class="name">${entry.name}</span>
      <span class="size">${entry.width}x${entry.depth}</span>`;
    btn.addEventListener('click', () => placement.selectEntry(entry.id));
    bar.appendChild(btn);
    buttons.set(entry.id, btn);
    setThumb(entry, entry.color);
  });

  bar.appendChild(divider());

  const eraser = document.createElement('button');
  eraser.className = 'slot eraser';
  eraser.title = 'Gomma: clic su un mobile per toglierlo (tasto G)';
  eraser.innerHTML = `<span class="key">G</span>${ERASER_ICON}<span class="name">Gomma</span><span class="size">&nbsp;</span>`;
  eraser.addEventListener('click', () => placement.toggleEraser());
  bar.appendChild(eraser);

  bar.appendChild(divider());

  // ---------- Tavolozza dei colori ----------
  const colors = document.createElement('div');
  colors.className = 'colors';
  colors.innerHTML = `<div class="colors-head"><span class="colors-title">Colori</span><span class="colors-key">P</span></div>`;
  const swatchesBox = document.createElement('div');
  swatchesBox.className = 'swatches';
  const swatches = new Map<PaletteId, HTMLButtonElement>();
  for (const c of PALETTE) {
    const sw = document.createElement('button');
    sw.className = 'swatch';
    sw.style.setProperty('--swatch', paletteCss(c.id));
    sw.title = c.name;
    sw.setAttribute('aria-label', c.name);
    sw.addEventListener('click', () => placement.chooseColor(c.id));
    swatchesBox.appendChild(sw);
    swatches.set(c.id, sw);
  }
  const colorLabel = document.createElement('div');
  colorLabel.className = 'colors-label';
  colors.append(swatchesBox, colorLabel);
  bar.appendChild(colors);

  document.body.appendChild(bar);

  // Scorciatoie: 1-6 scelgono dal catalogo, G la gomma, P il pennello.
  window.addEventListener('keydown', (event) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    const n = Number(event.key);
    if (Number.isInteger(n) && n >= 1 && n <= CATALOG.length) placement.selectEntry(CATALOG[n - 1].id);
    if (event.key === 'g' || event.key === 'G') placement.toggleEraser();
    if (event.key === 'p' || event.key === 'P') placement.togglePaint();
  });

  // ---------- Aggiornamento quando cambia lo strumento ----------
  placement.onChange((state) => {
    for (const [id, btn] of buttons) btn.classList.toggle('active', state.entryId === id);
    eraser.classList.toggle('active', state.tool === 'erase');
    for (const [id, sw] of swatches) sw.classList.toggle('active', state.color === id);
    colors.classList.toggle('painting', state.tool === 'paint');
    colorLabel.textContent = colorLabelText(state);
    // Le icone mostrano il colore con cui uscirà ogni mobile.
    for (const entry of CATALOG) setThumb(entry, state.entryColors[entry.id] ?? entry.color);
    help.innerHTML = helpText(state);
  });
}

function divider(): HTMLSpanElement {
  const el = document.createElement('span');
  el.className = 'divider';
  return el;
}

function colorLabelText(state: PlacementState): string {
  if (state.tool === 'paint' && state.color) return `Pennello: ${paletteColor(state.color).name}`;
  if (state.tool === 'holding' && state.color) return `Mobile: ${paletteColor(state.color).name}`;
  return 'Scegli un colore';
}

function helpText(state: PlacementState): string {
  const row = (key: string, text: string) => `<div class="row"><kbd>${key}</kbd><span>${text}</span></div>`;
  if (state.tool === 'holding') {
    return [
      `<div class="title">${state.moving ? 'Stai spostando un mobile' : 'Hai un mobile in mano'}</div>`,
      row('Clic', 'posa'),
      row('R', 'ruota'),
      row('Colori', 'clic su un colore per tingerlo'),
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
  if (state.tool === 'paint' && state.color) {
    const c = state.color;
    return [
      `<div class="title">Pennello <span class="dot" style="background:${paletteCss(c)}"></span> ${paletteColor(c).name}</div>`,
      row('Clic', 'su un mobile, il pavimento o una parete'),
      row('Colori', 'clic su un altro colore per cambiarlo'),
      row('Esc', 'o clic destro: posa il pennello'),
    ].join('');
  }
  return [
    '<div class="title">Arreda la stanza</div>',
    row('1-6', 'scegli un mobile dalla barra'),
    row('Clic', 'su un mobile per spostarlo'),
    row('Clic destro', 'o Canc: elimina il mobile'),
    row('Colori', 'scegli un colore e dipingi mobili, pavimento e pareti'),
  ].join('');
}

/**
 * "Fotografo" delle icone della barra: tiene acceso un piccolo disegnatore 3D
 * così può rifare l'icona di un mobile quando gli cambi colore.
 */
function createThumbnailer(): { render(entry: CatalogEntry, color: PaletteId): string } {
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

  return {
    render(entry, color) {
      const model = buildModel(entry.model, entry.width, entry.depth, color);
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
      const url = renderer.domElement.toDataURL('image/png');
      scene.remove(model);
      model.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          (o.material as THREE.Material).dispose();
        }
      });
      return url;
    },
  };
}
