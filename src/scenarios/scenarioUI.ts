// L'interfaccia della modalità Scenari: la schermata di scelta (Modalità
// libera o uno scenario), il pannello "Incarico" con le richieste del cliente
// che si spuntano da sole, e la consegna con le stelle.
// Sul telefono il pannello è un cassetto dal basso (come "Modifica"), su
// desktop sta in alto a destra.
import { euro } from './prices';
import type { Check, Evaluation } from './evaluate';
import { SCENARIOS, bestStars, type Scenario } from './scenarios';

const STAR_PATH = 'M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z';

/** Tre stelle, `n` piene. */
export function starsHtml(n: number, size = 18): string {
  return Array.from(
    { length: 3 },
    (_, i) =>
      `<svg class="star${i < n ? ' on' : ''}" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><path d="${STAR_PATH}" stroke-linejoin="round"/></svg>`,
  ).join('');
}

const esc = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Icona dell'incarico: un foglio con le spunte. */
export const ICON_BRIEF_BODY = `<rect x="5" y="3" width="14" height="18" rx="2.5" fill="#fff1cf" stroke="currentColor" stroke-width="1.8"/><path d="M8.5 9l1.5 1.5L13 7.5M8.5 15l1.5 1.5L13 13.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 9.5h1.5M15 15.5h1.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`;
/** Icona del menu: quattro quadratini. */
export const ICON_MENU = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="13" y="4" width="7" height="7" rx="2" fill="#fff1cf" stroke="currentColor" stroke-width="2"/><rect x="4" y="13" width="7" height="7" rx="2" fill="#fff1cf" stroke="currentColor" stroke-width="2"/><rect x="13" y="13" width="7" height="7" rx="2" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;

// ---------- Schermata di scelta della modalità ----------

export interface ModeScreen {
  /** Mostra la schermata; `current` = lo scenario in corso (o null per la libera, undefined all'avvio). */
  show(current?: string | null): void;
  hide(): void;
  shown(): boolean;
}

export function createModeScreen(actions: { free(): void; scenario(id: string): void }): ModeScreen {
  const el = document.createElement('div');
  el.className = 'modes';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', 'Scegli come giocare');
  document.body.appendChild(el);
  let shown = false;

  el.addEventListener('click', (event) => {
    const btn = (event.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (!btn) return;
    if (btn.dataset.free !== undefined) actions.free();
    else if (btn.dataset.scenario) actions.scenario(btn.dataset.scenario);
  });

  // Mentre la schermata è aperta la tastiera non arriva al gioco.
  window.addEventListener(
    'keydown',
    (event) => {
      if (!shown) return;
      const t = event.target as HTMLElement | null;
      if (t && el.contains(t) && (event.key === 'Enter' || event.key === ' ' || event.key === 'Tab')) return;
      event.stopImmediatePropagation();
    },
    true,
  );

  function draw(current: string | null | undefined): void {
    const stars = bestStars();
    const total = SCENARIOS.reduce((sum, s) => sum + (stars[s.id] ?? 0), 0);
    const cards = SCENARIOS.map(
      (s) => `
      <button class="mode-card scenario-card${current === s.id ? ' current' : ''}" data-scenario="${s.id}">
        <span class="card-title">${esc(s.title)}</span>
        <span class="card-sub">${esc(s.client)}</span>
        <span class="card-meta">${s.width} x ${s.depth} cm · budget ${euro(s.budget)}</span>
        <span class="card-stars" aria-label="${stars[s.id] ?? 0} stelle su 3">${starsHtml(stars[s.id] ?? 0)}</span>
        ${current === s.id ? '<span class="card-badge">In corso</span>' : ''}
      </button>`,
    ).join('');
    el.innerHTML = `
      <div class="modes-box">
        <div class="modes-title">Arredatore di stanze</div>
        <div class="modes-sub">Come vuoi giocare?</div>
        <button class="mode-card free-card${current === null ? ' current' : ''}" data-free>
          <span class="card-title">Modalità libera</span>
          <span class="card-sub">La tua stanza, come vuoi tu: misure, mobili e colori senza limiti.</span>
          ${current === null ? '<span class="card-badge">In corso</span>' : ''}
        </button>
        <div class="modes-head">
          <span>Scenari</span>
          <span class="modes-total">${starsHtml(1, 14)} ${total} di ${SCENARIOS.length * 3}</span>
        </div>
        <div class="modes-note">Un cliente ti chiede una stanza: rispetta le sue richieste e il budget, poi consegna e guadagna fino a 3 stelle.</div>
        <div class="scenario-list">${cards}</div>
      </div>`;
  }

  return {
    show(current) {
      draw(current);
      shown = true;
      el.classList.add('show');
      document.body.classList.add('modes-open');
      el.querySelector<HTMLButtonElement>('.mode-card.current, .mode-card')?.focus({ preventScroll: true });
    },
    hide() {
      shown = false;
      el.classList.remove('show');
      document.body.classList.remove('modes-open');
      (document.activeElement as HTMLElement | null)?.blur?.();
    },
    shown: () => shown,
  };
}

// ---------- Pannello "Incarico" ----------

export interface BriefPanel {
  el: HTMLElement;
  open(): void;
  close(): void;
  shown(): boolean;
  /** Lo scenario in corso (null = modalità libera: il pannello si chiude). */
  setScenario(s: Scenario | null): void;
  /** Le richieste controllate sulla stanza di adesso. */
  update(e: Evaluation): void;
}

export interface BriefActions {
  deliver(): void;
  restart(): void;
  menu(): void;
  /** Il pannello si è aperto o chiuso (lo spazio libero per la stanza cambia). */
  toggled(): void;
}

export function createBriefPanel(actions: BriefActions): BriefPanel {
  const el = document.createElement('div');
  el.className = 'custom brief';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'Incarico del cliente');
  el.innerHTML = `
    <div class="custom-head">
      <div>
        <div class="custom-name brief-title"></div>
        <div class="custom-sub brief-client"></div>
      </div>
      <button class="custom-close" data-close title="Chiudi (Esc)" aria-label="Chiudi">×</button>
    </div>
    <div class="brief-story"></div>
    <div class="brief-budget"><div class="brief-budget-text"></div><div class="brief-bar"><span></span></div></div>
    <div class="custom-label">Richieste</div>
    <ul class="brief-list brief-needs"></ul>
    <div class="custom-label">Per le stelle in più</div>
    <ul class="brief-list brief-bonus"></ul>
    <button class="brief-deliver"><span class="brief-deliver-stars"></span><span>Consegna al cliente</span></button>
    <div class="brief-more">
      <button class="custom-reset" data-restart>Ricomincia</button>
      <button class="custom-reset" data-menu>Menu</button>
    </div>`;
  document.body.appendChild(el);
  const q = <T extends HTMLElement>(sel: string) => el.querySelector<T>(sel)!;
  let shown = false;

  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && shown) {
      event.stopImmediatePropagation();
      close();
    }
  };
  function open(): void {
    if (shown || !el.dataset.id) return;
    shown = true;
    el.classList.add('show');
    window.addEventListener('keydown', onKey, true);
    actions.toggled();
  }
  function close(): void {
    if (!shown) return;
    shown = false;
    el.classList.remove('show');
    window.removeEventListener('keydown', onKey, true);
    actions.toggled();
  }
  q('[data-close]').addEventListener('click', close);
  q('.brief-deliver').addEventListener('click', actions.deliver);
  q('[data-restart]').addEventListener('click', actions.restart);
  q('[data-menu]').addEventListener('click', actions.menu);

  let budget = 0;
  const item = (c: Check) =>
    `<li class="${c.ok ? 'ok' : ''}"><span class="tick" aria-label="${c.ok ? 'fatto' : 'da fare'}"></span><span>${esc(c.label)}${c.detail ? `<small>${esc(c.detail)}</small>` : ''}</span></li>`;

  return {
    el,
    open,
    close,
    shown: () => shown,
    setScenario(s) {
      if (!s) {
        close();
        delete el.dataset.id;
        return;
      }
      el.dataset.id = s.id;
      budget = s.budget;
      q('.brief-title').textContent = s.title;
      q('.brief-client').textContent = `${s.client} · stanza ${s.width} x ${s.depth} cm`;
      q('.brief-story').textContent = `“${s.story}”`;
    },
    update(e) {
      q('.brief-needs').innerHTML = e.needs.map(item).join('');
      q('.brief-bonus').innerHTML = e.bonus.map(item).join('');
      const over = e.spent > budget;
      q('.brief-budget-text').innerHTML = `Spesa <b>${euro(e.spent)}</b> su ${euro(budget)}`;
      q('.brief-budget').classList.toggle('over', over);
      q<HTMLSpanElement>('.brief-bar span').style.width = `${Math.min(100, (e.spent / Math.max(budget, 1)) * 100)}%`;
      q('.brief-deliver-stars').innerHTML = starsHtml(e.stars, 16);
      q('.brief-deliver').classList.toggle('ready', e.stars > 0);
    },
  };
}

// ---------- La consegna ----------

/**
 * Mostra cosa pensa il cliente. Se manca una richiesta lo dice (niente
 * stelle); se no le stelle guadagnate. Restituisce 'menu' (altri scenari)
 * oppure 'stay' (si continua a sistemare la stanza).
 */
export function showDelivery(s: Scenario, e: Evaluation, record: boolean): Promise<'menu' | 'stay'> {
  return new Promise((resolve) => {
    const backdrop = document.createElement('div');
    backdrop.className = 'dialog-backdrop';
    const missing = [...e.needs, ...e.bonus].filter((c) => !c.ok);
    const list = (checks: Check[]) =>
      `<ul class="brief-list">${checks.map((c) => `<li><span class="tick"></span><span>${esc(c.label)}${c.detail ? `<small>${esc(c.detail)}</small>` : ''}</span></li>`).join('')}</ul>`;
    const body =
      e.stars === 0
        ? `<div class="dialog-title">Non ancora…</div>
           <div class="dialog-text">${esc(s.client.split(',')[0])} guarda la stanza: “Manca ancora qualcosa di quello che ti ho chiesto.”</div>
           ${list(e.needs.filter((c) => !c.ok))}`
        : `<div class="delivery-stars">${starsHtml(e.stars, 40)}</div>
           <div class="dialog-title">${e.stars === 3 ? 'Tre stelle!' : e.stars === 2 ? 'Due stelle' : 'Una stella'}${record ? ' <span class="record">nuovo record</span>' : ''}</div>
           <div class="dialog-text">“${esc(s.thanks[e.stars - 1])}”</div>
           ${missing.length > 0 ? `<div class="custom-label">Per le altre stelle</div>${list(missing)}` : ''}`;
    backdrop.innerHTML = `
      <div class="dialog delivery" role="dialog" aria-modal="true">
        ${body}
        <div class="dialog-buttons">
          <button class="dialog-no" data-answer="stay">${e.stars === 0 ? 'Torno a lavorare' : 'Sistemo ancora'}</button>
          <button class="dialog-yes" data-answer="menu">Altri scenari</button>
        </div>
      </div>`;
    const close = (answer: 'menu' | 'stay') => {
      window.removeEventListener('keydown', onKey, true);
      backdrop.classList.remove('show');
      setTimeout(() => backdrop.remove(), 160);
      resolve(answer);
    };
    const onKey = (event: KeyboardEvent) => {
      event.stopImmediatePropagation();
      if (event.key === 'Escape') close('stay');
      else if (event.key === 'Enter') {
        event.preventDefault();
        close(e.stars === 0 ? 'stay' : 'menu');
      }
    };
    backdrop.addEventListener('click', (event) => {
      const btn = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-answer]');
      if (btn) close(btn.dataset.answer as 'menu' | 'stay');
    });
    backdrop.addEventListener('pointerdown', (event) => {
      if (event.target === backdrop) close('stay');
    });
    window.addEventListener('keydown', onKey, true);
    document.body.appendChild(backdrop);
    requestAnimationFrame(() => backdrop.classList.add('show'));
    backdrop.querySelector<HTMLButtonElement>(e.stars === 0 ? '.dialog-no' : '.dialog-yes')?.focus();
  });
}
