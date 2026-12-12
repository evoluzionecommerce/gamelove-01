// L'interfaccia sopra il gioco (HTML/CSS): barra del catalogo in basso (schede
// dei mobili, Deposito e tavolozza dei colori), barra di icone accanto al
// mobile selezionato, barra degli strumenti (mobile in mano, pennello),
// pannello "Modifica" a destra e istruzioni in alto a sinistra.
// Su schermo stretto (telefono, tablet in verticale) catalogo, Deposito,
// colori e pannello diventano "cassetti" che salgono dal basso, aperti da una
// barra di pulsanti in fondo; le istruzioni si aprono con "?".
// Non sa nulla della griglia: parla solo con `Placement`.
import * as THREE from 'three';
import { buildFurniture, furnitureBounds } from './furniture/builder';
import { LIGHT_PATCH } from './furniture/kit';
import { findBase } from './furniture/bases';
import { CATALOG_CATEGORIES, type CategoryIcon } from './furniture/catalog';
import { footprintOf, optionAllowed, specKey } from './furniture/spec';
import { STYLE_IDS, STYLES } from './furniture/styles';
import type { BaseDef, FurnitureSpec, OptionDef } from './furniture/types';
import { HOME_SHADE, PALETTE, SHADES, paletteColor, paletteCss, shadeOf, type HueId, type PaletteId, type Shade } from './palette';
import type { EditInfo, MeasureLabel, Placement, PlacementState } from './placement';
import type { Insets } from './view';
import { isWallItem } from './walls';
import { CELL_CM, MODULE_CM, ROOM_MAX_CELLS, ROOM_MIN_CELLS, roomD, roomW } from './constants';
import { euro, priceOf } from './scenarios/prices';
import { ICON_BRIEF_BODY, ICON_MENU, createBriefPanel, type BriefActions, type BriefPanel } from './scenarios/scenarioUI';

// ---------- Icone della barra delle azioni (disegnate da codice) ----------

const ICON_LINE = `fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`;
const icon = (body: string) => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">${body}</svg>`;

/** Schermo stretto: cassetti dal basso invece della barra fissa (stessa regola del CSS). */
const COMPACT_MEDIA = '(max-width: 820px), (max-height: 520px)';
/** Telefono in orizzontale: il pannello "Modifica" sta a destra invece che in basso (stessa regola del CSS). */
const SIDE_PANEL_MEDIA = '(max-height: 520px) and (orientation: landscape)';

const ACTION_ICONS = {
  rotate: icon(`<path d="M18.5 12a6.5 6.5 0 1 1-1.9-4.6" ${ICON_LINE}/><path d="M17.5 3.5v4.2h-4.2" ${ICON_LINE}/>`),
  move: icon(
    `<circle cx="12" cy="12" r="2.6" fill="${paletteCss('blu~1')}"/>` +
      `<path d="M12 3v6.5M12 14.5V21M3 12h6.5M14.5 12H21M9.5 5.5 12 3l2.5 2.5M9.5 18.5 12 21l2.5-2.5M5.5 9.5 3 12l2.5 2.5M18.5 9.5 21 12l-2.5 2.5" ${ICON_LINE}/>`,
  ),
  duplicate: icon(
    `<rect x="9" y="9" width="11" height="11" rx="2.5" fill="${paletteCss('verde~1')}" stroke="currentColor" stroke-width="2"/>` +
      `<path d="M15 9V6.5A2.5 2.5 0 0 0 12.5 4h-6A2.5 2.5 0 0 0 4 6.5v6A2.5 2.5 0 0 0 6.5 15H9" ${ICON_LINE}/>`,
  ),
  edit: icon(
    `<path d="M4.5 19.5 5.5 15 15.5 5a2.1 2.1 0 0 1 3 3L8.5 18z" fill="${paletteCss('giallo~1')}" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>` +
      `<path d="M13.5 7l3 3" ${ICON_LINE}/>`,
  ),
  store: icon(
    `<path d="M4 12h16v6.5A1.5 1.5 0 0 1 18.5 20h-13A1.5 1.5 0 0 1 4 18.5z" fill="${paletteCss('arancione~1')}" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>` +
      `<path d="M10 15.5h4M12 2.5v6.5M9.2 6.5 12 9.2l2.8-2.7" ${ICON_LINE}/>`,
  ),
  delete: icon(
    `<path d="M6.5 7.5 7.4 19a1.6 1.6 0 0 0 1.6 1.5h6a1.6 1.6 0 0 0 1.6-1.5l.9-11.5" fill="${paletteCss('rosso~1')}" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>` +
      `<path d="M4.5 7.5h15M9.5 7.5V5.2c0-.4.3-.7.7-.7h3.6c.4 0 .7.3.7.7v2.3M10.2 11v6M13.8 11v6" ${ICON_LINE}/>`,
  ),
};

/** Le voci del Deposito usano il tasto dopo l'ultima categoria del catalogo. */
const DEPOT_KEY = CATALOG_CATEGORIES.length + 1;

/** Dove si ricorda l'ultima categoria aperta del catalogo. */
const ROOM_KEY = 'gamelove-01:catalogo-categoria';

/** Le icone delle categorie del catalogo (stesso stile delle altre). */
const ROOM_ICONS: Record<CategoryIcon, string> = {
  sedute: icon(
    `<path d="M5.5 11V8.5A2.5 2.5 0 0 1 8 6h8a2.5 2.5 0 0 1 2.5 2.5V11" ${ICON_LINE}/>` +
      `<path d="M3.5 12a1.5 1.5 0 0 1 3 0v2.5h11V12a1.5 1.5 0 0 1 3 0v5a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1z" fill="${paletteCss('rosso~1')}" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>` +
      `<path d="M6 18v2M18 18v2" ${ICON_LINE}/>`,
  ),
  letti: icon(
    `<path d="M3.5 18.5V6M3.5 14h17v4.5" ${ICON_LINE}/>` +
      `<path d="M8.5 14v-3a1.5 1.5 0 0 1 1.5-1.5h8.5a2 2 0 0 1 2 2V14" fill="${paletteCss('blu~1')}" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>` +
      `<rect x="4.5" y="10" width="3.5" height="3" rx="1.2" fill="${paletteCss('neutro~0')}" stroke="currentColor" stroke-width="1.6"/>`,
  ),
  tavoli: icon(
    `<rect x="3" y="7.5" width="18" height="3.5" rx="1.2" fill="${paletteCss('arancione~1')}" stroke="currentColor" stroke-width="2"/>` +
      `<path d="M6 11v8.5M18 11v8.5M6 15h12" ${ICON_LINE}/>`,
  ),
  contenitori: icon(
    `<rect x="5" y="3.5" width="14" height="16" rx="1.8" fill="${paletteCss('verde~1')}" stroke="currentColor" stroke-width="2"/>` +
      `<path d="M5 9h14M5 14.5h14M10.5 6.3h3M10.5 11.8h3M10.5 17h3M7 19.5v1.5M17 19.5v1.5" ${ICON_LINE}/>`,
  ),
  luci: icon(
    `<path d="M8 3.5h8l2.5 7h-13z" fill="${paletteCss('giallo~1')}" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>` +
      `<path d="M12 10.5v9M8 20.5h8" ${ICON_LINE}/>`,
  ),
  decorazioni: icon(
    `<rect x="4" y="4" width="16" height="16" rx="2" fill="${paletteCss('neutro~0')}" stroke="currentColor" stroke-width="2"/>` +
      `<path d="M4.5 17 9.5 11.5l3.5 3.5 2-2 4.5 4.5" fill="${paletteCss('verde~2')}" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>` +
      `<circle cx="15.5" cy="8.5" r="1.8" fill="${paletteCss('giallo~1')}" stroke="currentColor" stroke-width="1.4"/>`,
  ),
  tv: icon(
    `<rect x="4" y="4.5" width="16" height="10" rx="1.8" fill="${paletteCss('viola~1')}" stroke="currentColor" stroke-width="2"/>` +
      `<path d="M12 14.5v4M8 19.5h8" ${ICON_LINE}/>`,
  ),
  casa: icon(
    `<path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" fill="${paletteCss('giallo~1')}" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>` +
      `<path d="M10 20v-5h4v5" ${ICON_LINE}/>`,
  ),
};

const TOOL_ICONS = {
  rotate: ACTION_ICONS.rotate,
  copies: icon(
    `<rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2.5" fill="${paletteCss('verde~1')}" stroke="currentColor" stroke-width="2"/>` +
      `<path d="M14.25 11.5v6M11.25 14.5h6M15.5 8.5V6.5A2.5 2.5 0 0 0 13 4H6.5A2.5 2.5 0 0 0 4 6.5V13a2.5 2.5 0 0 0 2.5 2.5h2" ${ICON_LINE}/>`,
  ),
  place: icon(`<path d="M5 12.5 10 17.5 19.5 7" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`),
  cancel: icon(`<path d="M6.5 6.5l11 11M17.5 6.5l-11 11" ${ICON_LINE}/>`),
  palette: icon(
    `<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.2 0 1.8-.8 1.8-1.7 0-1.3-1-1.6-1-2.6 0-.9.7-1.5 1.7-1.5h2.2a3.8 3.8 0 0 0 3.8-3.8C20.5 6.8 16.7 3.5 12 3.5z" fill="${paletteCss('neutro~0')}" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>` +
      `<circle cx="7.8" cy="11" r="1.6" fill="${paletteCss('rosso~1')}"/><circle cx="10.5" cy="7.2" r="1.6" fill="${paletteCss('blu~1')}"/><circle cx="15" cy="7.4" r="1.6" fill="${paletteCss('verde~1')}"/><circle cx="8.6" cy="15.4" r="1.6" fill="${paletteCss('giallo~1')}"/>`,
  ),
  furniture: icon(
    `<path d="M5.5 11V8.5A2.5 2.5 0 0 1 8 6h8a2.5 2.5 0 0 1 2.5 2.5V11" ${ICON_LINE}/>` +
      `<path d="M3.5 12a1.5 1.5 0 0 1 3 0v2.5h11V12a1.5 1.5 0 0 1 3 0v5a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1z" fill="${paletteCss('arancione~1')}" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>` +
      `<path d="M6 18v2M18 18v2" ${ICON_LINE}/>`,
  ),
  depot: ACTION_ICONS.store,
};

export interface UI {
  /** Da chiamare a ogni fotogramma: la barra di icone segue il mobile selezionato. */
  frame(): void;
  /** Quanto spazio occupano le barre ai quattro lati: la stanza si sistema nel resto. */
  insets(): Insets;
  /** Avvisa quando quello spazio può essere cambiato (cassetti, pannello, misura della finestra). */
  onLayout(listener: () => void): void;
  /** Apre o chiude il pannello "Misure della stanza". */
  toggleRoomSize(): void;
  /** Il pannello "Incarico" della modalità Scenari. */
  brief: BriefPanel;
  /** Modalità Scenari accesa o spenta: il pulsante "Stanza" in fondo diventa "Incarico" (`badge` = richieste fatte). */
  setScenarioMode(on: boolean, badge?: string): void;
}

/** Cosa sa fare il pannello "Misure della stanza" (lo collega main.ts). */
export interface RoomSizeActions {
  /** Cambia le misure (in celle da 10 cm). Restituisce quanti mobili sono andati nel Deposito per farlo. */
  resize(width: number, depth: number): number;
  /** Il pannello si chiude: la serie di cambi di misura è finita (un passo solo per annulla). */
  end(): void;
  /** Ricomincia con una stanza vuota (sul telefono il pulsante sta qui, non nella barra in alto). */
  newRoom(): void;
  /** Torna alla schermata di scelta della modalità (sul telefono il pulsante sta qui). */
  menu(): void;
}

export function createUI(placement: Placement, canvas: HTMLCanvasElement, roomSize: RoomSizeActions, briefActions: Omit<BriefActions, 'toggled'>): UI {
  const thumbnailer = createThumbnailer();
  const compactQuery = window.matchMedia(COMPACT_MEDIA);
  const sidePanelQuery = window.matchMedia(SIDE_PANEL_MEDIA);
  const layoutListeners: (() => void)[] = [];
  const notifyLayout = () => {
    for (const l of layoutListeners) l();
  };

  // ---------- Istruzioni ----------
  // Su schermo stretto restano chiuse dietro il pulsante "?" (un tocco le apre e chiude).
  const help = document.createElement('div');
  help.className = 'help';
  const helpToggle = document.createElement('button');
  helpToggle.className = 'help-toggle';
  helpToggle.textContent = '?';
  helpToggle.setAttribute('aria-label', 'Istruzioni');
  helpToggle.setAttribute('aria-expanded', 'false');
  const helpBody = document.createElement('div');
  helpBody.className = 'help-body';
  help.append(helpToggle, helpBody);
  const setHelpOpen = (open: boolean) => {
    help.classList.toggle('open', open);
    helpToggle.setAttribute('aria-expanded', String(open));
  };
  helpToggle.addEventListener('click', () => setHelpOpen(!help.classList.contains('open')));
  document.body.appendChild(help);

  // ---------- Barra del catalogo: categorie, e dentro i gruppi ----------
  // Primo livello: le categorie (più il Deposito), una fila di pulsanti. Secondo
  // livello: i gruppi della categoria aperta, ognuno col suo titoletto, dentro la
  // lista che scorre (di lato su desktop, in giù sul telefono).
  // C'è UN pulsante per voce del catalogo (così l'icona si disegna una volta);
  // aprendo una categoria i pulsanti vanno nei suoi gruppi.
  const bar = document.createElement('div');
  bar.className = 'catalog';
  const buttons = new Map<string, HTMLButtonElement>();

  const shop = document.createElement('div');
  shop.className = 'shop';
  const roomsRow = document.createElement('div');
  roomsRow.className = 'rooms';
  const shelf = document.createElement('div');
  shelf.className = 'shelf';
  const groupsBox = document.createElement('div');
  groupsBox.className = 'groups';
  const depot = document.createElement('div');
  depot.className = 'depot';
  shelf.append(groupsBox, depot);
  shop.append(roomsRow, shelf);
  bar.appendChild(shop);

  // Su desktop la lista scorre di lato: la rotella del mouse la fa scorrere.
  shelf.addEventListener(
    'wheel',
    (event) => {
      if (compactQuery.matches || event.deltaX !== 0 || shelf.scrollWidth <= shelf.clientWidth) return;
      shelf.scrollLeft += event.deltaY;
      event.preventDefault();
    },
    { passive: false },
  );

  const tabButtons: HTMLButtonElement[] = [];
  const depotIndex = CATALOG_CATEGORIES.length;
  const savedRoom = CATALOG_CATEGORIES.findIndex((r) => r.id === readSaved(ROOM_KEY));
  let openTab = -1;
  const showTab = (index: number) => {
    const changed = index !== openTab;
    openTab = index;
    tabButtons.forEach((t, i) => t.classList.toggle('open', i === index));
    depot.hidden = index !== depotIndex;
    groupsBox.hidden = index === depotIndex;
    const room = CATALOG_CATEGORIES[index];
    if (!room || !changed) return;
    writeSaved(ROOM_KEY, room.id);
    groupsBox.replaceChildren(
      ...room.groups.map((g) => {
        const section = document.createElement('section');
        section.className = 'group';
        const title = document.createElement('div');
        title.className = 'group-title';
        title.textContent = g.name;
        const items = document.createElement('div');
        items.className = 'group-items';
        items.append(...g.presets.map((p) => buttons.get(p.id)!));
        section.append(title, items);
        return section;
      }),
    );
    shelf.scrollTo({ left: 0, top: 0 });
  };
  /** La categoria da aprire per un preset: quella aperta se lo contiene, se no quella che lo ha (-1 se nessuna). */
  const tabOf = (presetId: string | null) => {
    if (CATALOG_CATEGORIES[openTab]?.presets.some((p) => p.id === presetId)) return openTab;
    return CATALOG_CATEGORIES.findIndex((r) => r.presets.some((p) => p.id === presetId));
  };

  const makeTab = (name: string, short: string, iconSvg: string, i: number) => {
    const t = document.createElement('button');
    t.className = 'room';
    t.title = `${name} - tasto ${i + 1}`;
    t.setAttribute('aria-label', name);
    t.innerHTML = `${iconSvg}<span class="room-name">${name}</span><span class="room-short">${short}</span><span class="tab-key">${i + 1}</span>`;
    t.addEventListener('click', () => showTab(i));
    roomsRow.appendChild(t);
    tabButtons.push(t);
    return t;
  };

  for (const room of CATALOG_CATEGORIES) {
    for (const preset of room.presets) {
      if (buttons.has(preset.id)) continue;
      const btn = makeItemButton(thumbnailer, preset.spec, preset.name);
      btn.title = preset.name;
      btn.addEventListener('click', () => {
        placement.selectPreset(preset.id);
        closeDrawer();
      });
      buttons.set(preset.id, btn);
    }
  }
  CATALOG_CATEGORIES.forEach((room, i) => makeTab(room.name, room.short, ROOM_ICONS[room.icon], i));
  const depotTab = makeTab('Deposito', 'Deposito', TOOL_ICONS.depot, depotIndex);
  depotTab.classList.add('depot-tab');
  depotTab.title = `Deposito: i mobili riposti - tasto ${DEPOT_KEY}`;
  const depotCount = document.createElement('span');
  depotCount.className = 'tab-count';
  depotTab.appendChild(depotCount);
  showTab(Math.max(0, savedRoom));

  /** Disegna le voci del Deposito (solo quando cambia il suo contenuto). */
  let depotDrawn = '';
  let depotButtons: HTMLButtonElement[] = [];
  let lastStorageCount = -1;
  const drawDepot = (storage: readonly FurnitureSpec[]) => {
    const key = storage.map(specKey).join(';');
    if (key === depotDrawn) return;
    depotDrawn = key;
    depot.replaceChildren();
    depotButtons = storage.map((spec, i) => {
      const btn = makeItemButton(thumbnailer, spec, findBase(spec.base)?.name ?? spec.base);
      btn.title = `${findBase(spec.base)?.name ?? ''}: riprendilo com'era`;
      btn.addEventListener('click', () => {
        placement.takeFromStorage(i);
        closeDrawer();
      });
      depot.appendChild(btn);
      return btn;
    });
    if (storage.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'depot-empty';
      empty.innerHTML = `<b>Il Deposito è vuoto</b><span>Seleziona un mobile nella stanza e usa <em>Riponi</em>: lo ritrovi qui, identico.</span>`;
      depot.appendChild(empty);
    }
    depotCount.textContent = storage.length > 0 ? String(storage.length) : '';
    dockCount.textContent = depotCount.textContent;
    // Un mobile appena riposto: la scheda fa un piccolo saltello.
    if (lastStorageCount >= 0 && storage.length > lastStorageCount) {
      for (const el of [depotTab, dockDepot]) {
        el.classList.remove('bump');
        void el.offsetWidth;
        el.classList.add('bump');
      }
    }
    lastStorageCount = storage.length;
  };

  bar.appendChild(divider());

  // ---------- Tavolozza dei colori ----------
  const colors = document.createElement('div');
  colors.className = 'colors';
  colors.innerHTML = `<div class="colors-head"><span class="colors-title">Colori</span><span class="colors-key">P</span></div>`;
  // Sul telefono il cassetto resta aperto dopo aver toccato una tinta (si
  // sceglie ancora il tono) e si chiude quando si lascia lo slider, oppure
  // toccando di nuovo la tinta già scelta (va bene la tinta piena).
  const picker = createColorPicker(
    'swatches',
    (color) => placement.chooseColor(color),
    (color) => {
      if (color && !compactQuery.matches) placement.chooseColor(color);
      else closeDrawer();
    },
  );
  const colorLabel = document.createElement('div');
  colorLabel.className = 'colors-label';
  colors.append(picker.el, colorLabel);
  bar.appendChild(colors);

  document.body.appendChild(bar);

  // ---------- Cassetti (solo schermo stretto) ----------
  // La barra del catalogo diventa un cassetto che sale dal basso: mostra i
  // mobili (con il Deposito) oppure i colori. Lo aprono i pulsanti in fondo.
  type Drawer = 'shop' | 'depot' | 'colors' | null;
  let drawer: Drawer = null;
  /** L'ultima categoria aperta (per tornarci da "Mobili" dopo il Deposito). */
  let lastShopTab = openTab;
  const dock = document.createElement('div');
  dock.className = 'dock';
  const makeDockButton = (iconSvg: string, label: string, which: Exclude<Drawer, null>) => {
    const btn = document.createElement('button');
    btn.className = 'dock-btn';
    btn.innerHTML = `${iconSvg}<span>${label}</span>`;
    btn.setAttribute('aria-label', label);
    btn.addEventListener('click', () => openDrawer(drawer === which ? null : which));
    dock.appendChild(btn);
    return btn;
  };
  const dockShop = makeDockButton(TOOL_ICONS.furniture, 'Mobili', 'shop');
  const dockDepot = makeDockButton(TOOL_ICONS.depot, 'Deposito', 'depot');
  const dockColors = makeDockButton(TOOL_ICONS.palette, 'Colori', 'colors');
  // "Stanza": misure della stanza e Nuova stanza (sul telefono non stanno nella barra in alto).
  const dockRoom = document.createElement('button');
  dockRoom.className = 'dock-btn dock-room';
  dockRoom.innerHTML = `${icon(ROOM_ICON_BODY)}<span>Stanza</span>`;
  dockRoom.setAttribute('aria-label', 'Stanza: misure e nuova stanza');
  // Negli Scenari le misure le decide il cliente: al loro posto c'è l'incarico.
  let scenarioMode = false;
  dockRoom.addEventListener('click', () => {
    const p = scenarioMode ? brief : roomPanel;
    if (p.shown()) p.close();
    else p.open();
  });
  dock.appendChild(dockRoom);
  const dockCount = document.createElement('span');
  dockCount.className = 'dock-count';
  dockDepot.appendChild(dockCount);
  document.body.appendChild(dock);

  /** Aprendo un cassetto si chiude il pannello delle misure (sul telefono stanno nello stesso posto). */
  let closeRoomPanel = () => {};
  function openDrawer(which: Drawer): void {
    drawer = which;
    if (which) {
      closeRoomPanel();
      brief.close();
    }
    if (which === 'shop') showTab(openTab === depotIndex ? lastShopTab : openTab);
    if (which === 'depot') {
      if (openTab !== depotIndex) lastShopTab = openTab;
      showTab(depotIndex);
    }
    bar.classList.toggle('open-shop', which === 'shop' || which === 'depot');
    bar.classList.toggle('open-colors', which === 'colors');
    dockShop.classList.toggle('active', which === 'shop');
    dockDepot.classList.toggle('active', which === 'depot');
    dockColors.classList.toggle('active', which === 'colors');
    document.body.classList.toggle('drawer-open', which !== null);
    if (which) setHelpOpen(false);
  }
  function closeDrawer(): void {
    if (drawer) openDrawer(null);
  }
  // Cambiando categoria dentro il cassetto, il pulsante giusto in fondo si accende.
  tabButtons.forEach((t, i) =>
    t.addEventListener('click', () => {
      if (i !== depotIndex) lastShopTab = i;
      if (drawer === 'shop' || drawer === 'depot') openDrawer(i === depotIndex ? 'depot' : 'shop');
    }),
  );
  // Un tocco sulla stanza chiude cassetti e istruzioni.
  canvas.addEventListener('pointerdown', () => {
    closeDrawer();
    if (compactQuery.matches) setHelpOpen(false);
  });

  // ---------- Barra degli strumenti: mobile in mano o pennello ----------
  const toolbar = createToolbar(placement, () => openDrawer(drawer === 'colors' ? null : 'colors'));

  // ---------- Barra di icone del mobile selezionato e pannello "Modifica" ----------
  const actions = createActionBar(placement);
  const panel = createCustomPanel(placement, thumbnailer);
  // ---------- Misure della stanza ----------
  const roomPanel = createRoomSizePanel(placement, roomSize, () => {
    dockRoom.classList.toggle('active', roomPanel.shown() || brief.shown());
    if (roomPanel.shown()) brief.close();
    closeDrawer();
    setHelpOpen(false);
    notifyLayout();
  });
  // ---------- Incarico del cliente (modalità Scenari) ----------
  const brief = createBriefPanel({
    ...briefActions,
    toggled() {
      dockRoom.classList.toggle('active', roomPanel.shown() || brief.shown());
      if (brief.shown()) {
        // Si legge l'incarico a mani libere: quello che hai in mano torna giù.
        placement.putBackMoving();
        placement.cancel();
        placement.deselect();
        roomPanel.close();
        closeDrawer();
        setHelpOpen(false);
      }
      notifyLayout();
    },
  });
  closeRoomPanel = () => roomPanel.close();
  // ---------- Spostamento fine (10 cm) e distanze dai muri in cm ----------
  const nudgePad = createNudgePad(placement);
  const measureLabels = createMeasureLabels();

  // Scorciatoie: 1-8 aprono una categoria e prendono la sua prima voce; premendo
  // di nuovo lo stesso numero si passa alla voce dopo. Il 9 fa lo stesso con
  // il Deposito. P il pennello.
  let heldPreset: string | null = null;
  let heldStored: number | null = null;
  let storageCount = 0;
  window.addEventListener('keydown', (event) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    const n = Number(event.key);
    if (Number.isInteger(n) && n >= 1 && n <= CATALOG_CATEGORIES.length) {
      const list = CATALOG_CATEGORIES[n - 1].presets;
      const here = openTab === n - 1 ? list.findIndex((p) => p.id === heldPreset) : -1;
      showTab(n - 1);
      closeDrawer();
      placement.selectPreset(list[(here + 1) % list.length].id);
    } else if (n === DEPOT_KEY) {
      showTab(depotIndex);
      closeDrawer();
      if (storageCount > 0) placement.takeFromStorage(heldStored === null ? 0 : (heldStored + 1) % storageCount);
    }
    if (event.key === 'p' || event.key === 'P') placement.togglePaint();
  });

  // ---------- Aggiornamento quando cambia lo strumento ----------
  let wasEditing = false;
  placement.onChange((state) => {
    // Aprendo il pannello "Modifica" i cassetti si chiudono (stanno nello stesso posto).
    if (state.editing && !wasEditing) {
      closeDrawer();
      roomPanel.close();
      brief.close();
    }
    wasEditing = !!state.editing;
    document.body.classList.toggle('has-tool', state.tool !== 'idle');
    toolbar.update(state);
    // Preso un mobile dal catalogo (anche con un tasto), si apre la sua categoria.
    if (state.presetId !== heldPreset) {
      heldPreset = state.presetId;
      const tab = tabOf(state.presetId);
      if (tab >= 0 && tab !== openTab) showTab(tab);
    }
    heldStored = state.storageIndex;
    storageCount = state.storage.length;
    drawDepot(state.storage);
    for (const [id, btn] of buttons) btn.classList.toggle('active', state.presetId === id);
    depotButtons.forEach((btn, i) => btn.classList.toggle('active', state.storageIndex === i));
    picker.update(state.color);
    colors.classList.toggle('painting', state.tool === 'paint');
    colorLabel.textContent = colorLabelText(state);
    actions.update(state);
    nudgePad.update(state);
    panel.update(state);
    helpBody.innerHTML = helpText(state);
    help.classList.toggle('touch', state.touch);
    notifyLayout();
  });

  // ---------- Spazio libero per la stanza ----------
  // Misura le zone sicure del telefono (notch, barra di sistema) con un
  // elemento invisibile che le usa come margini.
  const safeProbe = document.createElement('div');
  safeProbe.className = 'safe-probe';
  document.body.appendChild(safeProbe);
  let lastInsets: Insets = { top: 0, right: 0, bottom: 0, left: 0 };

  function insets(): Insets {
    const safe = getComputedStyle(safeProbe);
    const sl = parseFloat(safe.paddingLeft) || 0;
    const sr = parseFloat(safe.paddingRight) || 0;
    const H = window.innerHeight;
    const memory = document.querySelector<HTMLElement>('.memory');
    const top = Math.max(memory ? memory.getBoundingClientRect().bottom : 0, helpToggle.getBoundingClientRect().bottom) + 8;
    let bottom: number;
    let right = 12 + sr;
    if (compactQuery.matches) {
      bottom = dock.offsetHeight + 8;
      for (const p of [panel, roomPanel, brief]) {
        if (!p.shown()) continue;
        if (sidePanelQuery.matches) right = p.el.offsetWidth + 20 + sr;
        else bottom = Math.max(bottom, p.el.offsetHeight + 8);
      }
    } else {
      bottom = H - bar.getBoundingClientRect().top + 8;
    }
    lastInsets = { top, right, bottom, left: 12 + sl };
    return lastInsets;
  }

  const observer = new ResizeObserver(() => notifyLayout());
  for (const el of [bar, dock, panel.el, roomPanel.el, brief.el]) observer.observe(el);
  compactQuery.addEventListener('change', () => {
    closeDrawer();
    notifyLayout();
  });
  sidePanelQuery.addEventListener('change', notifyLayout);

  return {
    frame() {
      actions.position(placement.selectionAnchor(), lastInsets);
      nudgePad.position(lastInsets);
      measureLabels.draw(placement.measures());
    },
    insets,
    onLayout(listener) {
      layoutListeners.push(listener);
    },
    toggleRoomSize() {
      if (roomPanel.shown()) roomPanel.close();
      else roomPanel.open();
    },
    brief,
    setScenarioMode(on, badge = '') {
      if (on !== scenarioMode) {
        scenarioMode = on;
        roomPanel.close();
        if (!on) brief.close();
        document.body.classList.toggle('scenario', on);
        dockRoom.innerHTML = on
          ? `${icon(ICON_BRIEF_BODY)}<span>Incarico</span><span class="dock-count"></span>`
          : `${icon(ROOM_ICON_BODY)}<span>Stanza</span>`;
        dockRoom.setAttribute('aria-label', on ? 'Incarico: le richieste del cliente' : 'Stanza: misure e nuova stanza');
      }
      const count = dockRoom.querySelector('.dock-count');
      if (count) count.textContent = badge;
    },
  };
}

// ---------- Pannello "Misure della stanza" ----------
// Larghezza e profondità in cm, a passi di 10 cm: − e + (tenendo premuto
// continua), oppure si scrive il numero. Qualche misura pronta per fare
// prima. Intanto lungo i muri in fondo si vedono le misure (placement.ts).
// Sul telefono è un cassetto dal basso, su desktop sta in alto a destra
// (come il pannello "Modifica", di cui prende l'aspetto).

interface RoomSizePanel {
  el: HTMLElement;
  open(): void;
  close(): void;
  shown(): boolean;
}

/** Misure pronte, in cm (larghezza x profondità). */
const ROOM_PRESETS: { label: string; w: number; d: number }[] = [
  { label: 'Piccola', w: 300, d: 350 },
  { label: 'Media', w: 400, d: 450 },
  { label: 'Grande', w: 500, d: 600 },
  { label: 'Iniziale', w: 640, d: 640 },
];

function createRoomSizePanel(placement: Placement, actions: RoomSizeActions, onToggle: () => void): RoomSizePanel {
  const el = document.createElement('div');
  el.className = 'custom room-size';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'Misure della stanza');
  const minCm = ROOM_MIN_CELLS * CELL_CM;
  const maxCm = ROOM_MAX_CELLS * CELL_CM;
  el.innerHTML = `
    <div class="custom-head">
      <div>
        <div class="custom-name">Misure della stanza</div>
        <div class="custom-sub">Da ${minCm} a ${maxCm} cm, a passi di 10 cm</div>
      </div>
      <button class="custom-close" data-close title="Chiudi (Esc)" aria-label="Chiudi">×</button>
    </div>
    <div class="size-rows"></div>
    <div class="custom-row">
      <div class="custom-label">Misure pronte</div>
      <div class="chips size-presets"></div>
    </div>
    <div class="custom-note size-note"></div>
    <button class="custom-reset size-new">Nuova stanza: ricomincia da capo</button>
    <button class="custom-reset size-menu">Cambia modalità: libera o scenari</button>`;
  const rows = el.querySelector<HTMLDivElement>('.size-rows')!;
  const presets = el.querySelector<HTMLDivElement>('.size-presets')!;
  const note = el.querySelector<HTMLDivElement>('.size-note')!;
  const DEFAULT_NOTE = 'Se un mobile non entra più, finisce nel Deposito. Annulla rimette tutto com’era.';

  let shown = false;
  /** Mobili finiti nel Deposito in questa serie di cambi (per dirlo). */
  let storedNow = 0;

  const size = () => ({ w: roomW(), d: roomD() });
  function apply(w: number, d: number): void {
    if (w === roomW() && d === roomD()) return;
    storedNow = actions.resize(w, d);
    refresh();
  }

  // Una riga per lato: − , il numero (si può scrivere), cm, +.
  const fields: { input: HTMLInputElement; get(): number }[] = [];
  const sides: { label: string; axis: 'w' | 'd' }[] = [
    { label: 'Larghezza', axis: 'w' },
    { label: 'Profondità', axis: 'd' },
  ];
  for (const { label, axis } of sides) {
    const row = document.createElement('div');
    row.className = 'custom-row size-row';
    row.innerHTML = `
      <div class="custom-label">${label}</div>
      <div class="size-ctrl">
        <button class="size-step" data-step="-1" aria-label="${label}: 10 cm in meno" title="10 cm in meno">−</button>
        <label class="size-value"><input type="text" inputmode="numeric" pattern="[0-9]*" maxlength="4" aria-label="${label} in cm"><span>cm</span></label>
        <button class="size-step" data-step="1" aria-label="${label}: 10 cm in più" title="10 cm in più">+</button>
      </div>`;
    rows.appendChild(row);
    const input = row.querySelector('input')!;
    const get = () => (axis === 'w' ? roomW() : roomD());
    fields.push({ input, get });
    const step = (dir: number) => {
      const s = size();
      const next = Math.min(Math.max(get() + dir, ROOM_MIN_CELLS), ROOM_MAX_CELLS);
      apply(axis === 'w' ? next : s.w, axis === 'd' ? next : s.d);
    };
    let timer: number | undefined;
    const stop = () => {
      window.clearTimeout(timer);
      window.clearInterval(timer);
      timer = undefined;
    };
    for (const btn of row.querySelectorAll<HTMLButtonElement>('.size-step')) {
      const dir = Number(btn.dataset.step);
      // Tenendo premuto: un passo subito, poi dopo un attimo tanti passi di fila.
      btn.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        stop();
        step(dir);
        timer = window.setTimeout(() => {
          timer = window.setInterval(() => step(dir), 80);
        }, 380);
      });
      for (const ev of ['pointerup', 'pointerleave', 'pointercancel'] as const) btn.addEventListener(ev, stop);
      btn.addEventListener('click', (event) => {
        if (event.detail === 0) step(dir); // da tastiera
      });
    }
    // Scrivendo il numero: vale quando si conferma (Invio) o si esce dalla casella.
    const commit = () => {
      const cm = Number(input.value.replace(/[^0-9]/g, ''));
      if (!input.value.trim() || !Number.isFinite(cm)) {
        refresh();
        return;
      }
      const cells = Math.min(Math.max(Math.round(cm / CELL_CM), ROOM_MIN_CELLS), ROOM_MAX_CELLS);
      const s = size();
      apply(axis === 'w' ? cells : s.w, axis === 'd' ? cells : s.d);
      refresh();
    };
    input.addEventListener('change', commit);
    input.addEventListener('blur', commit);
    input.addEventListener('focus', () => input.select());
    input.addEventListener('keydown', (event) => {
      // La tastiera qui scrive il numero: niente scorciatoie del gioco.
      event.stopPropagation();
      if (event.key === 'Enter') {
        commit();
        input.blur();
      } else if (event.key === 'Escape') {
        refresh();
        input.blur();
      }
    });
  }

  const presetButtons = ROOM_PRESETS.map((p) => {
    const btn = document.createElement('button');
    btn.className = 'chip';
    btn.innerHTML = `${p.label}<small>${p.w}×${p.d}</small>`;
    btn.title = `${p.label}: ${p.w} x ${p.d} cm`;
    btn.addEventListener('click', () => apply(p.w / CELL_CM, p.d / CELL_CM));
    presets.appendChild(btn);
    return { btn, w: p.w / CELL_CM, d: p.d / CELL_CM };
  });

  function refresh(): void {
    for (const f of fields) {
      if (document.activeElement !== f.input) f.input.value = String(f.get() * CELL_CM);
    }
    for (const b of el.querySelectorAll<HTMLButtonElement>('.size-step')) {
      const get = fields[[...rows.children].indexOf(b.closest('.size-row')!)].get;
      const dir = Number(b.dataset.step);
      b.disabled = dir < 0 ? get() <= ROOM_MIN_CELLS : get() >= ROOM_MAX_CELLS;
    }
    for (const p of presetButtons) p.btn.classList.toggle('active', p.w === roomW() && p.d === roomD());
    note.textContent =
      storedNow > 0
        ? `${storedNow === 1 ? 'Un mobile non entrava: è' : `${storedNow} mobili non entravano: sono`} nel Deposito. Allargando di nuovo torna${storedNow === 1 ? '' : 'no'} al ${storedNow === 1 ? 'suo' : 'loro'} posto.`
        : DEFAULT_NOTE;
  }

  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && shown) {
      event.stopImmediatePropagation();
      close();
    }
  };

  function open(): void {
    if (shown) return;
    // Si cambia la stanza a mani libere: quello che hai in mano torna giù, niente selezione.
    placement.putBackMoving();
    placement.cancel();
    placement.deselect();
    shown = true;
    storedNow = 0;
    refresh();
    el.classList.add('show');
    document.body.classList.add('room-size-open');
    placement.showRoomSize(true);
    window.addEventListener('keydown', onKey, true);
    onToggle();
  }

  function close(): void {
    if (!shown) return;
    shown = false;
    (document.activeElement as HTMLElement | null)?.blur?.();
    el.classList.remove('show');
    document.body.classList.remove('room-size-open');
    placement.showRoomSize(false);
    window.removeEventListener('keydown', onKey, true);
    actions.end();
    onToggle();
  }

  el.querySelector('[data-close]')!.addEventListener('click', close);
  el.querySelector('.size-new')!.addEventListener('click', () => {
    close();
    actions.newRoom();
  });
  el.querySelector('.size-menu')!.addEventListener('click', () => {
    close();
    actions.menu();
  });
  document.body.appendChild(el);
  return { el, open, close, shown: () => shown };
}

/**
 * Un pulsante della barra con l'icona "fotografata" del mobile, il nome e la
 * misura in cm (per gli elementi a parete, dove la profondità non conta, solo
 * la larghezza).
 */
function makeItemButton(thumbnailer: Thumbnailer, spec: FurnitureSpec, name: string): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.className = 'slot';
  // Misura in cm (un modulo = 80 cm); per le cose a parete conta solo la larghezza.
  const { width, depth } = footprintOf(spec);
  const size = isWallItem(spec) ? `${width * MODULE_CM} cm` : `${width * MODULE_CM}x${depth * MODULE_CM}`;
  // Il prezzo si vede solo negli Scenari (body.scenario, vedi style.css).
  btn.innerHTML = `<img alt="" draggable="false" /><span class="name"></span><span class="size">${size}</span><span class="price">${euro(priceOf(spec))}</span>`;
  btn.querySelector('img')!.src = thumbnailer.render(spec);
  btn.querySelector('.name')!.textContent = name;
  return btn;
}

/** Legge un valore ricordato dal browser (niente se non si può). */
function readSaved(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeSaved(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Senza memoria del browser si ricorda solo finché la pagina è aperta.
  }
}

function divider(): HTMLSpanElement {
  const el = document.createElement('span');
  el.className = 'divider';
  return el;
}

function colorLabelText(state: PlacementState): string {
  if (state.tool === 'paint' && state.color) return `Pennello: ${paletteColor(state.color).name}`;
  const spec = state.editing ? state.selected : state.held;
  if (spec && state.color) {
    const slots = findBase(spec.base)?.colorSlots ?? [];
    const slot = state.editing ? slots.find((c) => c.id === state.colorSlot) : slots[0];
    return `${slot?.label ?? 'Colore'}: ${paletteColor(state.color).name}`;
  }
  return 'Scegli un colore';
}

function helpText(state: PlacementState): string {
  return state.touch ? touchHelpText(state) : mouseHelpText(state);
}

const helpRow = (key: string, text: string) => `<div class="row"><kbd>${key}</kbd><span>${text}</span></div>`;

/** Istruzioni per chi usa il dito: niente tasti, solo tocchi e pulsanti. */
function touchHelpText(state: PlacementState): string {
  const row = helpRow;
  if (state.tool === 'holding') {
    return [
      `<div class="title">${state.moving ? 'Stai spostando un mobile' : 'Hai un mobile in mano'}</div>`,
      row('Trascina', 'l\'anteprima segue il dito; alzi il dito = posa'),
      row('Tocco', 'su un punto: l\'anteprima va lì'),
      row('Tocco', 'sull\'anteprima (o Posa): conferma'),
      row('Barra', 'in basso: ruota, colore, più copie, rimetti giù'),
      row('Frecce', 'sposta di 10 cm alla volta (tieni premuto per continuare)'),
      row('2 dita', 'sposta e ingrandisci la vista'),
    ].join('');
  }
  if (state.tool === 'paint' && state.color) {
    const c = state.color;
    return [
      `<div class="title">Pennello <span class="dot" style="background:${paletteCss(c)}"></span> ${paletteColor(c).name}</div>`,
      row('Tocco', 'su un mobile, il pavimento o una parete'),
      row('Barra', 'in basso: cambia colore o posa il pennello'),
    ].join('');
  }
  if (state.selected) {
    const name = findBase(state.selected.base)?.name ?? 'Mobile';
    return [
      `<div class="title">Mobile selezionato: ${name}</div>`,
      row('Icone', 'ruota, sposta, duplica, modifica, riponi, elimina'),
      row('Trascina', 'il mobile per spostarlo'),
      row('Frecce', 'sposta di 10 cm alla volta'),
      row('Tocco', 'di nuovo: prendi quello sotto (il tappeto)'),
      row('Tocco', 'sul vuoto: deseleziona'),
    ].join('');
  }
  return [
    '<div class="title">Arreda la stanza</div>',
    row('Mobili', 'in basso: scegline uno e posalo'),
    row('Tocco', 'su un mobile per selezionarlo'),
    row('Colori', 'dipingi mobili, pavimento e pareti'),
    row('2 dita', 'sposta e ingrandisci la vista; un dito sul vuoto la sposta'),
    row('Gira', 'le due frecce tonde in alto girano la stanza: vedi e arredi gli altri muri'),
  ].join('');
}

/** Istruzioni per mouse e tastiera (tutto si può fare anche coi pulsanti). */
function mouseHelpText(state: PlacementState): string {
  const row = helpRow;
  if (state.tool === 'holding') {
    const title = state.moving
      ? 'Stai spostando un mobile'
      : state.storageIndex !== null
        ? 'Hai in mano un mobile del Deposito'
        : 'Hai un mobile in mano';
    return [
      `<div class="title">${title}</div>`,
      row('Clic', 'posa'),
      state.canRepeat ? row('Shift+clic', 'posa e continua con un altro (o "Più copie")') : '',
      row('R', state.held && isWallItem(state.held) ? 'passa sull\'altra parete in fondo' : 'ruota di 45°'),
      row('Colori', 'clic su un colore per tingerlo'),
      row('Frecce', 'sposta di 10 cm (anche coi pulsanti in basso a destra)'),
      row('Esc', state.moving ? 'annulla, torna dov\'era' : 'rimetti giù'),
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
  if (state.selected) {
    const name = findBase(state.selected.base)?.name ?? 'Mobile';
    return [
      `<div class="title">Mobile selezionato: ${name}</div>`,
      row('R', isWallItem(state.selected) ? 'passa sull\'altra parete' : 'ruota di 45°'),
      row('M', 'sposta'),
      row(`${MOD}+D`, 'duplica'),
      row('E', state.editing ? 'chiudi il pannello' : 'modifica parti, stile e colori'),
      row('Canc', 'elimina'),
      row('Frecce', 'sposta di 10 cm'),
      row('Trascina', 'il mobile per spostarlo'),
      row('Clic', 'di nuovo: prendi quello sotto (il tappeto)'),
      row('Esc', 'o clic sul pavimento: deseleziona'),
    ].join('');
  }
  return [
    '<div class="title">Arreda la stanza</div>',
    row(`1-${CATALOG_CATEGORIES.length}`, 'scegli una categoria; di nuovo: il mobile dopo'),
    row(String(DEPOT_KEY), 'il Deposito, i mobili riposti'),
    row('Clic', 'su un mobile per selezionarlo'),
    row('Colori', 'scegli un colore e dipingi mobili, pavimento e pareti'),
    row(`${MOD}+Z`, 'annulla, con Shift ripeti'),
    row('Rotella', 'zoom; spazio o tasto centrale + trascina: sposta la vista'),
    row('Q / W', 'gira la stanza: vedi e arredi gli altri muri'),
  ].join('');
}

// ---------- Barra di icone accanto al mobile selezionato ----------
// Compare SOLO quando selezioni un mobile posato. Sta sopra il mobile senza
// coprirlo (sotto, se sopra non c'è spazio) e lo segue sullo schermo.

function createActionBar(placement: Placement): {
  update(state: PlacementState): void;
  position(anchor: ReturnType<Placement['selectionAnchor']>, insets: Insets): void;
} {
  const el = document.createElement('div');
  el.className = 'actions';
  // [icona, nome nel fumetto, nome corto sotto l'icona (col dito), tasto, azione]
  const items: [keyof typeof ACTION_ICONS, string, string, string, () => void][] = [
    ['rotate', 'Ruota', 'Ruota', 'R', placement.rotateSelected],
    ['move', 'Sposta', 'Sposta', 'M', placement.moveSelected],
    ['duplicate', 'Duplica', 'Duplica', `${MOD}+D`, placement.duplicateSelected],
    ['edit', 'Modifica', 'Modifica', 'E', placement.toggleEdit],
    ['store', 'Riponi nel Deposito', 'Riponi', '', placement.storeSelected],
    ['delete', 'Elimina', 'Elimina', 'Canc', placement.deleteSelected],
  ];
  const btns = new Map<string, HTMLButtonElement>();
  for (const [id, label, short, key, run] of items) {
    if (id === 'delete') {
      const sep = document.createElement('span');
      sep.className = 'act-sep';
      el.appendChild(sep);
    }
    const btn = document.createElement('button');
    btn.className = `act act-${id}`;
    btn.dataset.tip = key ? `${label}  ·  ${key}` : label;
    btn.setAttribute('aria-label', label);
    btn.innerHTML = `${ACTION_ICONS[id]}<span class="act-label">${short}</span>`;
    btn.addEventListener('click', () => run());
    el.appendChild(btn);
    btns.set(id, btn);
  }
  document.body.appendChild(el);

  let shown = false;
  return {
    update(state) {
      // Mentre modifichi la barra sparisce: resta solo il mobile e il pannello.
      const next = state.tool === 'idle' && !!state.selected && !state.editing;
      if (next && !shown) {
        // Ricompare con un piccolo "pop".
        el.classList.remove('show');
        void el.offsetWidth;
      }
      shown = next;
      el.classList.toggle('show', next);
      el.classList.toggle('touch', state.touch);
      btns.get('edit')!.classList.toggle('active', !!state.editing);
      setRotateLabel(btns.get('rotate')!, !!state.selected && isWallItem(state.selected), 'R');
    },
    position(anchor, insets) {
      if (!shown || !anchor) {
        el.style.visibility = shown ? 'hidden' : '';
        return;
      }
      el.style.visibility = '';
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const gap = 8;
      // Sopra il mobile; se lì c'è una barra, sotto; sempre dentro lo spazio libero.
      const minTop = Math.max(insets.top - 4, 8);
      const maxTop = window.innerHeight - insets.bottom - h + 4;
      let top = anchor.top - h - gap;
      const below = top < minTop;
      el.classList.toggle('below', below);
      if (below) top = anchor.bottom + gap;
      top = Math.min(Math.max(top, minTop), Math.max(maxTop, minTop));
      const left = Math.min(Math.max(anchor.x - w / 2, 8 + insets.left - 12), window.innerWidth - w - 8 - (insets.right - 12));
      el.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
    },
  };
}

// ---------- Frecce per spostare di 10 cm ----------
// Quattro frecce nelle direzioni del pavimento (in isometrico vanno in
// diagonale): spostano di 10 cm il mobile in mano o quello selezionato.
// Tenendo premuto si continua. Su desktop anche con le frecce della tastiera.
// Stanno in un angolo fisso, sopra le barre, così non coprono il mobile.

function createNudgePad(placement: Placement): {
  update(state: PlacementState): void;
  position(insets: Insets): void;
} {
  const el = document.createElement('div');
  el.className = 'nudge';
  el.setAttribute('role', 'group');
  el.setAttribute('aria-label', 'Sposta di 10 cm');
  const arrow = (deg: number) =>
    `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><g transform="rotate(${deg} 12 12)"><path d="M12 19V5M6 11l6-6 6 6" ${ICON_LINE}/></g></svg>`;
  // [classe, gradi della freccia, dx, dz, nome]: sullo schermo x va in basso a destra, z in basso a sinistra.
  const dirs: [string, number, number, number, string][] = [
    ['nw', -45, -1, 0, 'Verso il muro sinistro'],
    ['ne', 45, 0, -1, 'Verso il muro destro'],
    ['sw', -135, 0, 1, 'In avanti a sinistra'],
    ['se', 135, 1, 0, 'In avanti a destra'],
  ];
  const btns: { btn: HTMLButtonElement; dx: number; dz: number }[] = [];
  let timer: number | undefined;
  const stop = () => {
    window.clearTimeout(timer);
    window.clearInterval(timer);
    timer = undefined;
  };
  for (const [cls, deg, dx, dz, label] of dirs) {
    const btn = document.createElement('button');
    btn.className = `nudge-btn nudge-${cls}`;
    btn.innerHTML = arrow(deg);
    btn.title = `${label} di 10 cm`;
    btn.setAttribute('aria-label', `${label} di 10 cm`);
    // Tenendo premuto: un passo subito, poi dopo un attimo tanti passi di fila.
    btn.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      stop();
      placement.nudge(dx, dz);
      timer = window.setTimeout(() => {
        timer = window.setInterval(() => placement.nudge(dx, dz), 90);
      }, 380);
    });
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel'] as const) btn.addEventListener(ev, stop);
    // Da tastiera (Invio o spazio sul pulsante) arriva solo il clic.
    btn.addEventListener('click', (event) => {
      if (event.detail === 0) placement.nudge(dx, dz);
    });
    el.appendChild(btn);
    btns.push({ btn, dx, dz });
  }
  const caption = document.createElement('span');
  caption.className = 'nudge-cap';
  caption.textContent = '10 cm';
  el.appendChild(caption);
  document.body.appendChild(el);

  return {
    update(state) {
      const axes = state.nudge;
      // Durante la modifica (pannello aperto) e col pennello le frecce non servono.
      const show = !!axes && !state.editing;
      el.classList.toggle('show', show);
      if (!show) stop();
      for (const { btn, dx, dz } of btns) btn.disabled = !axes || (dx !== 0 && !axes.x) || (dz !== 0 && !axes.z);
    },
    position(insets) {
      el.style.right = `${Math.round(insets.right)}px`;
      el.style.bottom = `${Math.round(insets.bottom)}px`;
    },
  };
}

// ---------- Scritte delle distanze in cm ----------
// Le linee tratteggiate le disegna placement.ts sul pavimento; qui solo le
// scritte, che seguono la vista (zoom e spostamento) a ogni fotogramma.

function createMeasureLabels(): { draw(labels: MeasureLabel[]): void } {
  const layer = document.createElement('div');
  layer.className = 'measure-layer';
  document.body.appendChild(layer);
  const pool: HTMLSpanElement[] = [];
  return {
    draw(labels) {
      while (pool.length < labels.length) {
        const span = document.createElement('span');
        span.className = 'measure';
        layer.appendChild(span);
        pool.push(span);
      }
      pool.forEach((span, i) => {
        const l = labels[i];
        span.hidden = !l;
        if (!l) return;
        if (span.textContent !== l.text) span.textContent = l.text;
        span.style.transform = `translate(${Math.round(l.x)}px, ${Math.round(l.y)}px) translate(-50%, -50%)`;
      });
    },
  };
}

/**
 * Porte e finestre non ruotano: lo stesso pulsante le passa sull'altra parete,
 * quindi cambia nome. Aggiorna l'etichetta (sotto l'icona) e il fumetto.
 */
function setRotateLabel(btn: HTMLButtonElement, wall: boolean, key: string): void {
  const label = wall ? 'Cambia parete' : 'Ruota di 45°';
  const short = wall ? 'Parete' : 'Ruota';
  const span = btn.querySelector<HTMLSpanElement>('.act-label, .tool-label');
  if (span && span.textContent !== short) span.textContent = short;
  btn.setAttribute('aria-label', label);
  if (btn.dataset.tip !== undefined) btn.dataset.tip = `${label}  ·  ${key}`;
  else btn.title = `${label} (${key})`;
}

// ---------- Barra degli strumenti (mobile in mano o pennello) ----------
// Ogni cosa che da tastiera si fa con R, Shift, Esc o clic destro ha qui un
// pulsante. Sugli schermi larghi sta in alto al centro; su quelli stretti
// prende il posto della barra in fondo.

function createToolbar(placement: Placement, toggleColors: () => void): { update(state: PlacementState): void } {
  const el = document.createElement('div');
  el.className = 'toolbar';
  const make = (iconSvg: string, label: string, title: string, run: () => void, extra = '') => {
    const btn = document.createElement('button');
    btn.className = `tool-btn ${extra}`.trim();
    btn.innerHTML = `${iconSvg}<span>${label}</span>`;
    btn.title = title;
    btn.setAttribute('aria-label', label);
    btn.addEventListener('click', run);
    el.appendChild(btn);
    return btn;
  };
  const brush = document.createElement('button');
  brush.className = 'tool-btn tool-brush';
  brush.addEventListener('click', toggleColors);
  el.appendChild(brush);
  const rotate = make(TOOL_ICONS.rotate, 'Ruota', 'Ruota di 45° (R)', placement.rotateHeld);
  rotate.querySelector('span')!.classList.add('tool-label');
  const color = make(TOOL_ICONS.palette, 'Colore', 'Cambia colore', toggleColors, 'compact-only');
  const copies = make(TOOL_ICONS.copies, 'Più copie', 'Dopo la posa resta in mano un\'altra copia (o Shift+clic)', placement.toggleRepeat);
  const place = make(TOOL_ICONS.place, 'Posa', 'Posa qui', placement.placeHeldNow, 'tool-place');
  const cancel = make(TOOL_ICONS.cancel, 'Annulla', 'Rimetti giù (Esc)', placement.cancel, 'tool-cancel');
  document.body.appendChild(el);

  return {
    update(state) {
      const holding = state.tool === 'holding';
      const painting = state.tool === 'paint';
      el.classList.toggle('show', holding || painting);
      brush.hidden = !painting;
      rotate.hidden = !holding;
      if (holding) setRotateLabel(rotate, !!state.held && isWallItem(state.held), 'R');
      color.hidden = !holding;
      copies.hidden = !holding || !state.canRepeat;
      copies.classList.toggle('active', state.repeat);
      copies.setAttribute('aria-pressed', String(state.repeat));
      place.hidden = !holding;
      place.disabled = !state.canPlace;
      if (painting && state.color) {
        brush.innerHTML = `<span class="tool-dot" style="background:${paletteCss(state.color)}"></span><span>${paletteColor(state.color).name}</span>`;
        brush.title = 'Pennello: tocca per cambiare colore';
      }
      const cancelLabel = painting ? 'Posa pennello' : state.moving ? 'Rimetti' : 'Annulla';
      cancel.querySelector('span')!.textContent = cancelLabel;
      cancel.title = painting ? 'Posa il pennello (Esc)' : state.moving ? 'Rimetti dov\'era (Esc)' : 'Rimetti giù (Esc)';
    },
  };
}

/**
 * "Fotografo" delle icone della barra: tiene acceso un piccolo disegnatore 3D
 * così può fare l'icona di qualsiasi mobile. Le foto già fatte si ricordano.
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
  const cache = new Map<string, string>();

  return {
    render(spec) {
      const key = specKey(spec);
      const cached = cache.get(key);
      if (cached) return cached;
      const model = buildFurniture(spec);
      model.traverse((o) => {
        if (o.name === LIGHT_PATCH) o.visible = false; // la luce della finestra sul pavimento non va nell'icona
      });
      scene.add(model);
      // Inquadra il modello: centro e raggio della sfera che lo contiene.
      const sphere = furnitureBounds(model).getBoundingSphere(new THREE.Sphere());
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
      cache.set(key, url);
      return url;
    },
  };
}

// ---------- Tavolozza: le tinte e lo slider dei toni ----------
// I pallini mostrano sempre le tinte piene e non cambiano mai: toccandone uno
// si prende la tinta piena e lo slider torna in mezzo. Lo slider (dal chiaro
// allo scuro) cambia il tono del colore che si sta usando (mobile in modifica
// o in mano, pennello), così si vede subito sul mobile; la sua pista mostra i
// toni della tinta in uso e il pomello il colore scelto.
// Scegliendo un colore da fuori (un altro mobile) lo slider va sul suo tono.

function createColorPicker(
  gridClass: string,
  onPick: (color: PaletteId) => void,
  /** Scelta finita: lasciato lo slider (null) o toccata di nuovo la tinta già scelta. */
  onDone: (again: PaletteId | null) => void = () => {},
): { el: HTMLDivElement; update(current: PaletteId | null): void } {
  const el = document.createElement('div');
  el.className = 'color-picker';
  const grid = document.createElement('div');
  grid.className = gridClass;
  const swatches = new Map<HueId, HTMLButtonElement>();
  for (const c of PALETTE) {
    const sw = document.createElement('button');
    sw.className = 'swatch';
    sw.style.setProperty('--swatch', paletteCss(c.id));
    sw.title = c.name;
    sw.setAttribute('aria-label', c.name);
    sw.addEventListener('click', () => {
      if (current === c.id) {
        onDone(c.id);
        return;
      }
      shade = HOME_SHADE;
      hue = c.id;
      onPick(c.id);
    });
    grid.appendChild(sw);
    swatches.set(c.id, sw);
  }
  const row = document.createElement('label');
  row.className = 'shade-row';
  row.innerHTML = `<span class="shade-end light" aria-hidden="true"></span>`;
  const slider = document.createElement('input');
  slider.type = 'range';
  slider.className = 'shade';
  slider.min = '0';
  slider.max = String(SHADES - 1);
  slider.step = '1';
  slider.setAttribute('aria-label', 'Tono: più chiaro o più scuro');
  row.appendChild(slider);
  row.insertAdjacentHTML('beforeend', `<span class="shade-end dark" aria-hidden="true"></span>`);
  el.append(grid, row);

  let shade: Shade = HOME_SHADE;
  /** La tinta di cui lo slider mostra i toni (quella in uso, o l'ultima toccata). */
  let hue: HueId = 'verde';
  let current: PaletteId | null = null;
  let synced: PaletteId | null | undefined;

  const draw = () => {
    const currentHue = current ? paletteColor(current).hue : null;
    for (const [id, sw] of swatches) sw.classList.toggle('active', currentHue === id);
    // La pista dello slider: i 7 toni della tinta, a strisce.
    const stops: string[] = [];
    for (let i = 0; i < SHADES; i++) {
      const css = paletteCss(shadeOf(hue, i as Shade));
      stops.push(`${css} ${(i * 100) / SHADES}% ${((i + 1) * 100) / SHADES}%`);
    }
    slider.style.setProperty('--track', `linear-gradient(90deg, ${stops.join(', ')})`);
    slider.style.setProperty('--thumb', paletteCss(shadeOf(hue, shade)));
    slider.value = String(shade);
  };

  slider.addEventListener('input', () => {
    shade = Number(slider.value) as Shade;
    if (current) {
      const next = shadeOf(paletteColor(current).hue, shade);
      current = next;
      synced = next;
      onPick(next);
    }
    draw();
  });
  // Lasciato lo slider: il tono è scelto.
  slider.addEventListener('change', () => {
    if (current) onDone(null);
  });

  draw();
  return {
    el,
    update(color) {
      current = color;
      if (color !== synced) {
        synced = color;
        if (color) {
          const c = paletteColor(color);
          shade = c.shade;
          hue = c.hue;
        }
      }
      draw();
    },
  };
}

// ---------- Pannello "Modifica" (a destra) ----------
// Compare solo quando premi Modifica su un mobile selezionato e resta aperto
// finché lo chiudi, deselezioni o fai altro. Dall'alto: anteprima e nome,
// stile, uno slot per riga con le sue opzioni, i due colori. Ogni cambio si
// vede subito sul mobile, dove si trova. Le opzioni che non ci stanno in quel
// punto sono spente. Si ridisegna solo quando qualcosa cambia davvero.

function createCustomPanel(
  placement: Placement,
  thumbnailer: Thumbnailer,
): { el: HTMLDivElement; update(state: PlacementState): void; shown(): boolean } {
  const el = document.createElement('div');
  el.className = 'custom';
  // Tre parti: sopra e sotto si ridisegnano, la tavolozza in mezzo resta la
  // stessa (così lo slider dei toni non si interrompe sotto il dito).
  const top = document.createElement('div');
  const bottom = document.createElement('div');
  const picker = createColorPicker(
    'panel-swatches',
    (color) => placement.chooseColor(color),
  );
  picker.el.classList.add('panel-picker');
  el.append(top, picker.el, bottom);
  document.body.appendChild(el);
  let drawn = '';

  // Un solo ascoltatore per tutti i pulsanti: ognuno dice cosa fa nei suoi data-.
  el.addEventListener('click', (event) => {
    const btn = (event.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (!btn || btn.disabled) return;
    const { slot, value, style, color, reset, close } = btn.dataset;
    if (slot && value) placement.setOption(slot, value);
    else if (style) placement.setStyle(style as keyof typeof STYLES);
    else if (color) placement.setColorSlot(color as 'fabric' | 'frame');
    else if (reset !== undefined) placement.resetToPreset();
    else if (close !== undefined) placement.toggleEdit();
  });

  return {
    el,
    shown: () => el.classList.contains('show'),
    update(state) {
      const spec = state.editing ? state.selected : null;
      const base = spec ? findBase(spec.base) : undefined;
      el.classList.toggle('show', !!base);
      if (!spec || !base || !state.editing) {
        drawn = '';
        return;
      }
      const info = state.editing;
      const key = `${specKey(spec)}|${state.colorSlot}|${info.unfit.join(',')}|${info.customized}|${info.resetFits}`;
      picker.update(spec.colors[state.colorSlot]);
      if (key === drawn) return;
      drawn = key;
      const html = panelHtml(spec, base, info, state, thumbnailer.render(spec));
      top.innerHTML = html.top;
      bottom.innerHTML = html.bottom;
    },
  };
}

function panelHtml(
  spec: FurnitureSpec,
  base: BaseDef,
  info: EditInfo,
  state: PlacementState,
  preview: string,
): { top: string; bottom: string } {
  const chip = (attrs: string, label: string, active: boolean, disabled = false, hint = '') =>
    `<button class="chip${active ? ' active' : ''}" ${attrs}${disabled ? ' disabled' : ''}${hint ? ` title="${hint}"` : ''}>${label}</button>`;
  const row = (label: string, chips: string) => `<div class="custom-row"><div class="custom-label">${label}</div><div class="chips">${chips}</div></div>`;

  const parts: string[] = [];
  parts.push(`
    <div class="custom-head">
      <img src="${preview}" alt="" draggable="false" />
      <div>
        <div class="custom-name">${base.name}</div>
        <div class="custom-sub">${info.customized ? 'personalizzato' : 'come da catalogo'}<span class="price"> · ${euro(priceOf(spec))}</span></div>
      </div>
      <button class="custom-close" data-close title="Chiudi (E)" aria-label="Chiudi">×</button>
    </div>`);
  if (base.styled) {
    parts.push(row('Stile', STYLE_IDS.map((id) => chip(`data-style="${id}"`, STYLES[id].name, spec.style === id)).join('')));
  }
  for (const slot of base.slots) {
    // Le opzioni segnate `hideWhenOff` non si mostrano proprio quando non si possono scegliere.
    const shown = slot.options.filter((o) => !o.hideWhenOff || optionAllowed(o, spec.options));
    const chips = shown.map((o) => {
      const allowed = optionAllowed(o, spec.options);
      const fits = !info.unfit.includes(`${slot.id}=${o.id}`);
      const active = spec.options[slot.id] === o.id;
      const hint = !allowed ? onlyIfHint(base, o) : !fits ? 'Qui non c\'è spazio: prima spostalo' : '';
      return chip(`data-slot="${slot.id}" data-value="${o.id}"`, o.label, active, !active && (!allowed || !fits), hint);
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
  // Su schermo stretto qui in mezzo c'è la tavolozza (la barra dei colori è in un cassetto).
  const top = parts.join('');
  parts.length = 0;
  if (base.colorSlots.length > 1) {
    parts.push(
      `<div class="custom-note"><span class="wide-only">Scegli quale, poi clic su un colore nella barra</span><span class="compact-only">Scegli quale, poi tocca un colore qui sopra</span></div>`,
    );
  }
  if (info.customized) {
    const hint = info.resetFits ? '' : ' title="Qui non c\'è spazio: prima spostalo"';
    parts.push(`<button class="custom-reset" data-reset${info.resetFits ? '' : ' disabled'}${hint}>Come da catalogo</button>`);
  }
  return { top, bottom: parts.join('') };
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
  /** Vista: stanza intera al centro, ingrandisci, rimpicciolisci. */
  center(): void;
  zoomIn(): void;
  zoomOut(): void;
  /** Gira la vista di un quarto intorno alla stanza (per vedere e arredare gli altri muri). */
  turnLeft(): void;
  turnRight(): void;
  /** Apre o chiude il pannello con le misure della stanza. */
  roomSize(): void;
  /** Passa al modo "Guarda": telecamera bassa, con la prospettiva. */
  look(): void;
  /** Torna alla schermata di scelta della modalità. */
  menu(): void;
  /** Apre o chiude l'incarico del cliente (solo negli Scenari). */
  brief(): void;
}

export interface MemoryBar {
  /** Accende o spegne i pulsanti in base a cosa si può fare. */
  update(canUndo: boolean, canRedo: boolean): void;
  /** Mostra per un attimo la scritta "Salvato". */
  flashSaved(): void;
  /** Negli Scenari: quante richieste sono fatte (es. "3/6"), accanto a "Incarico". */
  setBriefBadge(text: string): void;
  /** Negli Scenari "Nuova stanza" diventa "Ricomincia" (lo scenario da capo). */
  setScenario(on: boolean): void;
}

const IS_MAC = /Mac|iPhone|iPad/.test(navigator.platform);
/** Il tasto delle scorciatoie: Cmd su Mac, Ctrl altrove. */
export const MOD = IS_MAC ? 'Cmd' : 'Ctrl';

const ICON_UNDO = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M9 7 4 12l5 5M4 12h10a6 6 0 0 1 0 12h-2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 -3)"/></svg>`;
const ICON_REDO = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="m15 7 5 5-5 5M20 12H10a6 6 0 0 0 0 12h2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 -3)"/></svg>`;
/** Girare la vista: una freccia che gira intorno a un rombo (la stanza vista dall'alto). */
const ICON_TURN_LEFT = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 9.2l3.4 2.8-3.4 2.8-3.4-2.8z" fill="${paletteCss('blu~1')}" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M19.5 12a7.5 7.5 0 0 1-13 5.1M4.5 12a7.5 7.5 0 0 1 13-5.1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M6.6 20.4l-.3-3.5 3.4.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ICON_TURN_RIGHT = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" style="transform:scaleX(-1)"><path d="M12 9.2l3.4 2.8-3.4 2.8-3.4-2.8z" fill="${paletteCss('blu~1')}" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M19.5 12a7.5 7.5 0 0 1-13 5.1M4.5 12a7.5 7.5 0 0 1 13-5.1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M6.6 20.4l-.3-3.5 3.4.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ICON_CENTER = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 8.2l3.6 2v3.8L12 16l-3.6-2v-3.8z" fill="${paletteCss('blu~1')}" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>`;
const ICON_ZOOM_IN = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.5 15.5 20 20M10.5 7.8v5.4M7.8 10.5h5.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
const ICON_ZOOM_OUT = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.5 15.5 20 20M7.8 10.5h5.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
const ICON_LOOK = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="12" r="3.2" fill="${paletteCss('blu~1')}" stroke="currentColor" stroke-width="1.8"/></svg>`;
/** Misure della stanza: il pavimento visto dall'alto con le frecce delle misure. */
const ROOM_ICON_BODY = `<rect x="7" y="7" width="13" height="13" rx="1.5" fill="${paletteCss('blu~1')}" stroke="currentColor" stroke-width="1.8"/><path d="M7 3.5h13M7 2v3M20 2v3M3.5 7v13M2 7h3M2 20h3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`;
const ICON_ROOM_SIZE = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">${ROOM_ICON_BODY}</svg>`;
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

  // Il menu (scelta della modalità): sul telefono sta nel pannello "Stanza" o "Incarico".
  makeButton(ICON_MENU, 'Menu', 'Torna al menu: modalità libera o scenari', actions.menu).classList.add('mem-menu');
  const sep0 = document.createElement('span');
  sep0.className = 'mem-sep';
  bar.appendChild(sep0);
  const undoBtn = makeButton(ICON_UNDO, 'Annulla', `Annulla (${MOD}+Z)`, actions.undo);
  const redoBtn = makeButton(ICON_REDO, 'Ripeti', `Ripeti (${MOD}+Shift+Z)`, actions.redo);
  const sep = document.createElement('span');
  sep.className = 'mem-sep';
  bar.appendChild(sep);
  // Sul telefono "Nuova stanza" sta nel pannello delle misure (in alto non c'è posto per tutti).
  const newBtn = makeButton(ICON_NEW, 'Nuova stanza', 'Ricomincia con una stanza vuota', actions.newRoom);
  newBtn.classList.add('mem-new');
  makeButton(ICON_ROOM_SIZE, 'Misure', 'Misure della stanza: larghezza e profondità in cm', actions.roomSize).classList.add('mem-size');
  // Negli Scenari al posto delle misure (le decide il cliente) c'è l'incarico.
  const briefBtn = makeButton(`<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">${ICON_BRIEF_BODY}</svg>`, 'Incarico', 'Le richieste del cliente e la consegna', actions.brief);
  briefBtn.classList.add('mem-brief');
  const briefBadge = document.createElement('span');
  briefBadge.className = 'mem-badge';
  briefBtn.appendChild(briefBadge);
  const sep2 = document.createElement('span');
  sep2.className = 'mem-sep';
  bar.appendChild(sep2);
  // Vista: sul telefono si zooma col pizzico, quindi + e - restano solo sugli schermi larghi.
  makeButton(ICON_ZOOM_OUT, 'Rimpicciolisci', 'Rimpicciolisci (rotella)', actions.zoomOut).classList.add('mem-icon', 'wide-only');
  makeButton(ICON_ZOOM_IN, 'Ingrandisci', 'Ingrandisci (rotella)', actions.zoomIn).classList.add('mem-icon', 'wide-only');
  makeButton(ICON_CENTER, 'Centra', 'Centra la stanza: la rivedi tutta', actions.center).classList.add('mem-icon');
  makeButton(ICON_TURN_LEFT, 'Gira a sinistra', 'Gira la stanza a sinistra (Q): vedi e arredi gli altri muri', actions.turnLeft).classList.add('mem-icon');
  makeButton(ICON_TURN_RIGHT, 'Gira a destra', 'Gira la stanza a destra (W): vedi e arredi gli altri muri', actions.turnRight).classList.add('mem-icon');
  const sep3 = document.createElement('span');
  sep3.className = 'mem-sep';
  bar.appendChild(sep3);
  makeButton(ICON_LOOK, 'Guarda', 'Guarda la stanza da vicino, con la prospettiva', actions.look).classList.add('mem-look');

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
    setBriefBadge(text) {
      briefBadge.textContent = text;
    },
    setScenario(on) {
      newBtn.querySelector('span')!.textContent = on ? 'Ricomincia' : 'Nuova stanza';
      newBtn.title = on ? 'Ricomincia lo scenario dalla stanza vuota' : 'Ricomincia con una stanza vuota';
      newBtn.setAttribute('aria-label', on ? 'Ricomincia' : 'Nuova stanza');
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
