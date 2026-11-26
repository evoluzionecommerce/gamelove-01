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
    row(`${MOD}+Z`, 'annulla, con Shift ripeti'),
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

// ---------- Barra della memoria (in alto a destra) ----------

export interface MemoryBarActions {
  undo(): void;
  redo(): void;
  newRoom(): void;
}

export interface MemoryBar {
  /** Accende o spegne i pulsanti in base a cosa si può fare. */
  update(canUndo: boolean, canRedo: boolean): void;
  /** Mostra per un attimo la scritta "Salvato". */
  flashSaved(): void;
}

const IS_MAC = /Mac|iPhone|iPad/.test(navigator.platform);
/** Il tasto delle scorciatoie: Cmd su Mac, Ctrl altrove. */
export const MOD = IS_MAC ? 'Cmd' : 'Ctrl';

const ICON_UNDO = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M9 7 4 12l5 5M4 12h10a6 6 0 0 1 0 12h-2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 -3)"/></svg>`;
const ICON_REDO = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="m15 7 5 5-5 5M20 12H10a6 6 0 0 0 0 12h2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 -3)"/></svg>`;
const ICON_NEW = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M7 3h7l5 5v13H7z M14 3v5h5 M13 11v6 M10 14h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" transform="translate(-1 0)"/></svg>`;

export function createMemoryBar(actions: MemoryBarActions): MemoryBar {
  const bar = document.createElement('div');
  bar.className = 'memory';

  const makeButton = (icon: string, label: string, title: string, onClick: () => void) => {
    const btn = document.createElement('button');
    btn.className = 'mem-btn';
    btn.title = title;
    btn.setAttribute('aria-label', label);
    btn.innerHTML = `${icon}<span>${label}</span>`;
    btn.addEventListener('click', onClick);
    bar.appendChild(btn);
    return btn;
  };

  const undoBtn = makeButton(ICON_UNDO, 'Annulla', `Annulla (${MOD}+Z)`, actions.undo);
  const redoBtn = makeButton(ICON_REDO, 'Ripeti', `Ripeti (${MOD}+Shift+Z)`, actions.redo);
  const sep = document.createElement('span');
  sep.className = 'mem-sep';
  bar.appendChild(sep);
  makeButton(ICON_NEW, 'Nuova stanza', 'Ricomincia con una stanza vuota', actions.newRoom);

  const saved = document.createElement('div');
  saved.className = 'saved';
  saved.textContent = 'Salvato';

  document.body.append(bar, saved);

  let hideTimer: ReturnType<typeof setTimeout> | undefined;
  return {
    update(canUndo, canRedo) {
      undoBtn.disabled = !canUndo;
      redoBtn.disabled = !canRedo;
    },
    flashSaved() {
      saved.classList.add('show');
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => saved.classList.remove('show'), 1200);
    },
  };
}

/**
 * Finestrella di conferma gentile. Restituisce una promessa: true = sì.
 * Mentre è aperta, la tastiera parla solo con lei (Invio = sì, Esc = no).
 */
export function confirmDialog(opts: { title: string; text: string; yes: string; no: string }): Promise<boolean> {
  return new Promise((resolve) => {
    const backdrop = document.createElement('div');
    backdrop.className = 'dialog-backdrop';
    backdrop.innerHTML = `
      <div class="dialog" role="dialog" aria-modal="true">
        <div class="dialog-title"></div>
        <div class="dialog-text"></div>
        <div class="dialog-buttons">
          <button class="dialog-no"></button>
          <button class="dialog-yes"></button>
        </div>
      </div>`;
    backdrop.querySelector('.dialog-title')!.textContent = opts.title;
    backdrop.querySelector('.dialog-text')!.textContent = opts.text;
    const yesBtn = backdrop.querySelector<HTMLButtonElement>('.dialog-yes')!;
    const noBtn = backdrop.querySelector<HTMLButtonElement>('.dialog-no')!;
    yesBtn.textContent = opts.yes;
    noBtn.textContent = opts.no;

    const close = (answer: boolean) => {
      window.removeEventListener('keydown', onKey, true);
      backdrop.classList.remove('show');
      setTimeout(() => backdrop.remove(), 160);
      resolve(answer);
    };
    const onKey = (event: KeyboardEvent) => {
      event.stopImmediatePropagation();
      if (event.key === 'Escape') close(false);
      else if (event.key === 'Enter') {
        event.preventDefault();
        close(true);
      }
    };

    yesBtn.addEventListener('click', () => close(true));
    noBtn.addEventListener('click', () => close(false));
    backdrop.addEventListener('pointerdown', (event) => {
      if (event.target === backdrop) close(false);
    });
    window.addEventListener('keydown', onKey, true);

    document.body.appendChild(backdrop);
    requestAnimationFrame(() => backdrop.classList.add('show'));
    yesBtn.focus();
  });
}
