// L'interfaccia sopra il gioco (HTML/CSS): barra del catalogo in basso con la
// tavolozza dei colori, pannello di personalizzazione a destra (per il mobile
// in mano) e istruzioni in alto a sinistra. Non sa nulla della griglia: parla
// solo con `Placement` (scegli un preset, un'opzione, la gomma, un colore).
import * as THREE from 'three';
import { buildFurniture } from './furniture/builder';
import { findBase } from './furniture/bases';
import { CATALOG_TABS, PRESETS, findPreset } from './furniture/presets';
import { footprintOf, optionAllowed, specKey } from './furniture/spec';
import { STYLE_IDS, STYLES } from './furniture/styles';
import type { BaseDef, FurnitureSpec, OptionDef } from './furniture/types';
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

  // ---------- Barra del catalogo: schede per categoria, sotto le loro voci ----------
  // Si vede una scheda alla volta. Le voci di tutte le schede esistono
  // sempre (così le icone restano pronte); si mostrano solo quelle della
  // scheda aperta.
  const bar = document.createElement('div');
  bar.className = 'catalog';
  const buttons = new Map<string, HTMLButtonElement>();
  /** Com'era il mobile quando è stata "fotografata" l'icona di ogni preset. */
  const thumbKeys = new Map<string, string>();

  const setThumb = (presetId: string, spec: FurnitureSpec) => {
    const btn = buttons.get(presetId);
    const key = specKey(spec);
    if (!btn || thumbKeys.get(presetId) === key) return;
    btn.querySelector('img')!.src = thumbnailer.render(spec);
    const { width, depth } = footprintOf(spec);
    btn.querySelector('.size')!.textContent = `${width}x${depth}`;
    thumbKeys.set(presetId, key);
  };

  const shop = document.createElement('div');
  shop.className = 'shop';
  const tabsRow = document.createElement('div');
  tabsRow.className = 'tabs';
  const shelf = document.createElement('div');
  shelf.className = 'shelf';
  shop.append(tabsRow, shelf);
  bar.appendChild(shop);

  const tabButtons: HTMLButtonElement[] = [];
  let openTab = 0;
  const showTab = (index: number) => {
    openTab = index;
    tabButtons.forEach((t, i) => t.classList.toggle('open', i === index));
    const visible = new Set(CATALOG_TABS[index].presets.map((p) => p.id));
    for (const [id, btn] of buttons) btn.hidden = !visible.has(id);
  };
  /** In quale scheda sta un preset (-1 se in nessuna). */
  const tabOf = (presetId: string | null) => CATALOG_TABS.findIndex((t) => t.presets.some((p) => p.id === presetId));

  CATALOG_TABS.forEach((tab, i) => {
    const t = document.createElement('button');
    t.className = 'tab';
    t.title = `${tab.name} - tasto ${i + 1}`;
    t.innerHTML = `<span class="tab-key">${i + 1}</span>${tab.name}`;
    t.addEventListener('click', () => showTab(i));
    tabsRow.appendChild(t);
    tabButtons.push(t);
    for (const preset of tab.presets) {
      const btn = document.createElement('button');
      btn.className = 'slot';
      btn.title = preset.name;
      btn.innerHTML = `
        <img alt="" draggable="false" />
        <span class="name">${preset.name}</span>
        <span class="size"></span>`;
      btn.addEventListener('click', () => placement.selectPreset(preset.id));
      shelf.appendChild(btn);
      buttons.set(preset.id, btn);
      setThumb(preset.id, preset.spec);
    }
  });
  showTab(0);

  bar.appendChild(divider());

  const eraser = document.createElement('button');
  eraser.className = 'slot eraser';
  eraser.title = 'Gomma: clic su un mobile per toglierlo (tasto G)';
  eraser.innerHTML = `<span class="key">G</span>${ERASER_ICON}<span class="name">Gomma</span><span class="size">&nbsp;</span>`;
  eraser.addEventListener('click', () => placement.toggleEraser());
  const tools = document.createElement('div');
  tools.className = 'group';
  tools.innerHTML = `<span class="group-label">Attrezzi</span><div class="group-slots"></div>`;
  tools.lastElementChild!.appendChild(eraser);
  bar.appendChild(tools);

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

  // ---------- Pannello di personalizzazione ----------
  const panel = createCustomPanel(placement, thumbnailer);

  // Scorciatoie: 1-5 aprono una scheda e prendono la sua prima voce; premendo
  // di nuovo lo stesso numero si passa alla voce dopo. G la gomma, P il pennello.
  let heldPreset: string | null = null;
  window.addEventListener('keydown', (event) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    const n = Number(event.key);
    if (Number.isInteger(n) && n >= 1 && n <= CATALOG_TABS.length) {
      const list = CATALOG_TABS[n - 1].presets;
      const here = list.findIndex((p) => p.id === heldPreset);
      showTab(n - 1);
      placement.selectPreset(list[(here + 1) % list.length].id);
    }
    if (event.key === 'g' || event.key === 'G') placement.toggleEraser();
    if (event.key === 'p' || event.key === 'P') placement.togglePaint();
  });

  // ---------- Aggiornamento quando cambia lo strumento ----------
  placement.onChange((state) => {
    // Preso un mobile dal catalogo (anche con un clic), si apre la sua scheda.
    if (state.presetId !== heldPreset) {
      heldPreset = state.presetId;
      const tab = tabOf(state.presetId);
      if (tab >= 0 && tab !== openTab) showTab(tab);
    }
    for (const [id, btn] of buttons) btn.classList.toggle('active', state.presetId === id);
    eraser.classList.toggle('active', state.tool === 'erase');
    for (const [id, sw] of swatches) sw.classList.toggle('active', state.color === id);
    colors.classList.toggle('painting', state.tool === 'paint');
    colorLabel.textContent = colorLabelText(state);
    // Le icone mostrano come uscirà ogni preset (con l'ultima personalizzazione).
    for (const preset of PRESETS) setThumb(preset.id, state.presetSpecs[preset.id] ?? preset.spec);
    panel.update(state);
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
  if (state.held && state.color) {
    const label = findBase(state.held.base)?.colorSlots.find((c) => c.id === state.colorSlot)?.label ?? 'Colore';
    return `${label}: ${paletteColor(state.color).name}`;
  }
  return 'Scegli un colore';
}

function helpText(state: PlacementState): string {
  const row = (key: string, text: string) => `<div class="row"><kbd>${key}</kbd><span>${text}</span></div>`;
  if (state.tool === 'holding') {
    return [
      `<div class="title">${state.moving ? 'Stai spostando un mobile' : 'Hai un mobile in mano'}</div>`,
      row('Clic', 'posa'),
      row('R', 'ruota'),
      row('Pannello', 'a destra: personalizzalo'),
      row('Colori', 'clic su un colore per tingerlo'),
      row('Esc', state.moving ? 'annulla, torna com\'era' : 'rimetti giù'),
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
    row(`1-${CATALOG_TABS.length}`, 'scegli una scheda; di nuovo: il mobile dopo'),
    row('Clic', 'su un mobile per spostarlo o personalizzarlo'),
    row('Clic destro', 'o Canc: elimina il mobile'),
    row('Colori', 'scegli un colore e dipingi mobili, pavimento e pareti'),
    row(`${MOD}+Z`, 'annulla, con Shift ripeti'),
  ].join('');
}

/**
 * "Fotografo" delle icone della barra: tiene acceso un piccolo disegnatore 3D
 * così può rifare l'icona di un mobile quando gli cambi colore.
 */
interface Thumbnailer {
  render(spec: FurnitureSpec): string;
}

function createThumbnailer(): Thumbnailer {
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
    render(spec) {
      const model = buildFurniture(spec);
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

// ---------- Pannello di personalizzazione (a destra) ----------
// Compare solo con un mobile in mano. Dall'alto: anteprima e nome, stile,
// uno slot per riga con le sue opzioni, i due colori (tessuto e struttura).
// Il pannello si ridisegna solo quando il mobile in mano cambia davvero.

function createCustomPanel(placement: Placement, thumbnailer: Thumbnailer): { update(state: PlacementState): void } {
  const el = document.createElement('div');
  el.className = 'custom';
  document.body.appendChild(el);
  let drawn = '';

  // Un solo ascoltatore per tutti i pulsanti: ognuno dice cosa fa nei suoi data-.
  el.addEventListener('click', (event) => {
    const btn = (event.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (!btn || btn.disabled) return;
    const { slot, value, style, color, reset } = btn.dataset;
    if (slot && value) placement.setOption(slot, value);
    else if (style) placement.setStyle(style as keyof typeof STYLES);
    else if (color) placement.setColorSlot(color as 'fabric' | 'frame');
    else if (reset !== undefined) placement.resetToPreset();
  });

  return {
    update(state) {
      const spec = state.held;
      const base = spec ? findBase(spec.base) : undefined;
      el.classList.toggle('show', !!base);
      if (!spec || !base) {
        drawn = '';
        return;
      }
      const key = `${specKey(spec)}|${state.colorSlot}|${state.presetId}|${state.customized}`;
      if (key === drawn) return;
      drawn = key;
      el.innerHTML = panelHtml(spec, base, state, thumbnailer.render(spec));
    },
  };
}

function panelHtml(spec: FurnitureSpec, base: BaseDef, state: PlacementState, preview: string): string {
  const preset = state.presetId ? findPreset(state.presetId) : undefined;
  const title = preset ? preset.name : base.name;
  const status = state.moving ? 'stai modificando questo' : state.customized ? 'personalizzato' : 'come da catalogo';
  // Il nome della base si ripete sotto solo se il titolo è un nome proprio (es. "Divano Oslo").
  const sub = title === base.name ? status : `${base.name} · ${status}`;
  const chip = (attrs: string, label: string, active: boolean, disabled = false, hint = '') =>
    `<button class="chip${active ? ' active' : ''}" ${attrs}${disabled ? ' disabled' : ''}${hint ? ` title="${hint}"` : ''}>${label}</button>`;
  const row = (label: string, chips: string) => `<div class="custom-row"><div class="custom-label">${label}</div><div class="chips">${chips}</div></div>`;

  const parts: string[] = [];
  parts.push(`
    <div class="custom-head">
      <img src="${preview}" alt="" draggable="false" />
      <div>
        <div class="custom-name">${title}</div>
        <div class="custom-sub">${sub}</div>
      </div>
    </div>`);
  if (base.styled) {
    parts.push(row('Stile', STYLE_IDS.map((id) => chip(`data-style="${id}"`, STYLES[id].name, spec.style === id)).join('')));
  }
  for (const slot of base.slots) {
    const chips = slot.options.map((o) => {
      const allowed = optionAllowed(o, spec.options);
      return chip(`data-slot="${slot.id}" data-value="${o.id}"`, o.label, spec.options[slot.id] === o.id, !allowed, allowed ? '' : onlyIfHint(base, o));
    });
    parts.push(row(slot.label, chips.join('')));
  }
  const colors = base.colorSlots.map((c) => {
    const id = spec.colors[c.id];
    const active = state.colorSlot === c.id;
    return `<button class="color-pick${active ? ' active' : ''}" data-color="${c.id}" title="${c.label}: poi scegli un colore nella barra">
        <span class="color-dot" style="background:${paletteCss(id)}"></span>
        <span><b>${c.label}</b><small>${paletteColor(id).name}</small></span>
      </button>`;
  });
  parts.push(`<div class="custom-row"><div class="custom-label">Colori</div><div class="color-picks">${colors.join('')}</div></div>`);
  if (base.colorSlots.length > 1) parts.push(`<div class="custom-note">Scegli quale, poi clic su un colore nella barra</div>`);
  if (state.customized && !state.moving) parts.push(`<button class="custom-reset" data-reset>Torna a ${title}</button>`);
  return parts.join('');
}

/** Spiega perché un'opzione è spenta, es. "Solo con 3 posti". */
function onlyIfHint(base: BaseDef, option: OptionDef): string {
  const needs = Object.entries(option.onlyIf ?? {}).map(([slotId, value]) => {
    const slot = base.slots.find((s) => s.id === slotId);
    return slot?.options.find((o) => o.id === value)?.label ?? value;
  });
  return `Solo con ${needs.join(' e ')}`;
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
