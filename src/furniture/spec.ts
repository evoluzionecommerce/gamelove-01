// Regole generiche sulle "descrizioni" dei mobili (FurnitureSpec), valide per
// ogni base: controllo delle scelte, compatibilità tra opzioni, impronta sulla
// griglia (anche ruotata) e una "firma" per riconoscere due mobili uguali.
// Niente disegno qui: la grafica sta in builder.ts.
import { SUB } from '../constants';
import { toPaletteId } from '../palette';
import { findBase } from './bases';
import { isStyleId } from './styles';
import type { BaseDef, Footprint, FurnitureSpec, OptionDef, StyleId } from './types';

/** Stile di ripiego (e quello delle basi senza stile, così il salvataggio ha sempre un valore). */
const NEUTRAL_STYLE: StyleId = 'moderno';

/** Vero se l'opzione è compatibile con le altre scelte (regola `onlyIf`). */
export function optionAllowed(option: OptionDef, options: Record<string, string>): boolean {
  if (!option.onlyIf) return true;
  return Object.entries(option.onlyIf).every(([slot, value]) => options[slot] === value);
}

/**
 * Rende valida una descrizione: base esistente, ogni slot con un'opzione
 * esistente e compatibile, stile e colori validi. Restituisce null solo se la
 * base non esiste. Serve sia al caricamento sia dopo ogni cambio nel pannello
 * (es. passando a 2 posti la chaise longue torna "nessuna").
 */
export function normalizeSpec(raw: FurnitureSpec): FurnitureSpec | null {
  const base = findBase(raw.base);
  if (!base) return null;
  const options: Record<string, string> = {};
  // Prima i valori richiesti (o quelli di partenza), poi il controllo di
  // compatibilità, slot per slot nell'ordine in cui sono scritti.
  for (const slot of base.slots) {
    const wanted = raw.options?.[slot.id];
    options[slot.id] = slot.options.some((o) => o.id === wanted) ? wanted : slot.default;
  }
  for (const slot of base.slots) {
    const current = slot.options.find((o) => o.id === options[slot.id]);
    if (current && optionAllowed(current, options)) continue;
    const fallback = [slot.options.find((o) => o.id === slot.default), ...slot.options].find(
      (o) => o && optionAllowed(o, options),
    );
    options[slot.id] = fallback?.id ?? slot.default;
  }
  const style = base.styled && isStyleId(raw.style) ? raw.style : NEUTRAL_STYLE;
  // Anche i nomi della tavolozza di prima (es. "salvia"): diventano il colore nuovo più vicino.
  const fabric = toPaletteId(raw.colors?.fabric ?? '') ?? 'neutro~0';
  const frame = toPaletteId(raw.colors?.frame ?? '') ?? 'arancione~1';
  return { base: base.id, options, style, colors: { fabric, frame } };
}

export function baseOf(spec: FurnitureSpec): BaseDef {
  const base = findBase(spec.base);
  if (!base) throw new Error(`Base sconosciuta: ${spec.base}`);
  return base;
}

/**
 * Impronta della base con queste scelte, prima della rotazione, in MODULI
 * (1 modulo = 80 cm = 1 unità del mondo): è la misura con cui le basi si
 * disegnano. Per la griglia serve `cellFootprint`.
 */
export function footprintOf(spec: FurnitureSpec): Footprint {
  return baseOf(spec).footprint(spec.options);
}

const cellCache = new Map<string, Footprint>();

/**
 * La stessa impronta in CELLE della griglia (10 cm): ogni modulo diventa un
 * quadrato di SUB x SUB celle (vedi constants.ts). Si ricorda il risultato,
 * perché la ricerca di un posto libero la chiede molte volte.
 */
export function cellFootprint(spec: FurnitureSpec): Footprint {
  const key = `${spec.base}|${Object.keys(spec.options)
    .sort()
    .map((k) => `${k}=${spec.options[k]}`)
    .join(',')}`;
  let fp = cellCache.get(key);
  if (!fp) {
    const m = footprintOf(spec);
    const cells: { x: number; z: number }[] = [];
    for (const c of m.cells) {
      for (let dx = 0; dx < SUB; dx++) for (let dz = 0; dz < SUB; dz++) cells.push({ x: c.x * SUB + dx, z: c.z * SUB + dz });
    }
    fp = { width: m.width * SUB, depth: m.depth * SUB, cells };
    cellCache.set(key, fp);
  }
  return fp;
}

/**
 * Impronta ruotata di `rotation` ottavi di giro (scatti di 45°), nello stesso
 * verso del modello 3D (vedi `rotationAngle` in grid.ts). Prima i quarti di
 * giro interi: la cella (x, z) di un rettangolo largo w e profondo d va in
 * (d - 1 - z, x), e w e d si scambiano. Poi, se avanza mezzo quarto, il
 * mobile va in diagonale: vedi `diagonalFootprint`.
 */
export function rotateFootprint(fp: Footprint, rotation: number): Footprint {
  // La stessa impronta (cellFootprint la ricorda) ruotata allo stesso modo: si
  // ricorda il risultato, perché la ricerca di un posto libero la chiede tante volte.
  let byRotation = rotatedCache.get(fp);
  if (!byRotation) rotatedCache.set(fp, (byRotation = new Map()));
  const known = byRotation.get(rotation);
  if (known) return known;
  const result = rotateUncached(fp, rotation);
  byRotation.set(rotation, result);
  return result;
}

function rotateUncached(fp: Footprint, rotation: number): Footprint {
  let { width, depth, cells } = fp;
  for (let i = 0; i < Math.floor(rotation / 2); i++) {
    const d = depth;
    cells = cells.map((c) => ({ x: d - 1 - c.z, z: c.x }));
    [width, depth] = [depth, width];
  }
  const fpq = { width, depth, cells };
  return rotation % 2 === 1 ? diagonalFootprint(fpq) : fpq;
}

const rotatedCache = new WeakMap<Footprint, Map<number, Footprint>>();

/**
 * L'impronta girata di altri 45° intorno al suo centro: un mobile in diagonale
 * occupa le celle da 10 cm il cui centro cade dentro la sua forma (una
 * "scaletta"). Il rettangolo che la contiene ha lo stesso centro, così il
 * modello 3D (che gira intorno al centro) ci sta dentro preciso.
 */
function diagonalFootprint(fp: Footprint): Footprint {
  const s = Math.SQRT1_2;
  const cx = fp.width / 2;
  const cz = fp.depth / 2;
  const inside = new Set(fp.cells.map((c) => `${c.x},${c.z}`));
  // Quanto si allarga la forma girata: gli angoli delle celle, girati.
  let ex = 0;
  let ez = 0;
  for (const c of fp.cells) {
    for (const [px, pz] of [
      [c.x, c.z],
      [c.x + 1, c.z],
      [c.x, c.z + 1],
      [c.x + 1, c.z + 1],
    ]) {
      const x = px - cx;
      const z = pz - cz;
      // Stesso verso del modello: x' = x cos(-45°) + z sin(-45°), z' = -x sin(-45°) + z cos(-45°).
      ex = Math.max(ex, Math.abs((x - z) * s));
      ez = Math.max(ez, Math.abs((x + z) * s));
    }
  }
  // Misura intera con la stessa "parità" della forma di partenza, così il
  // centro resta su una riga o al centro di una cella come prima.
  const size = (extent: number, original: number) => {
    let n = Math.floor(extent * 2 + 1e-6);
    if ((n - original) % 2 !== 0) n++;
    return Math.max(n, 1);
  };
  const width = size(ex, fp.width);
  const depth = size(ez, fp.depth);
  const cells: { x: number; z: number }[] = [];
  for (let i = 0; i < width; i++) {
    for (let j = 0; j < depth; j++) {
      // Centro della cella, riportato indietro di 45° nella forma di partenza.
      const x = i + 0.5 - width / 2;
      const z = j + 0.5 - depth / 2;
      const qx = (x + z) * s + cx;
      const qz = (-x + z) * s + cz;
      if (inside.has(`${Math.floor(qx)},${Math.floor(qz)}`)) cells.push({ x: i, z: j });
    }
  }
  return { width, depth, cells };
}

/** Firma testuale di un mobile: due mobili con la stessa firma sono identici. */
export function specKey(spec: FurnitureSpec): string {
  const opts = Object.keys(spec.options)
    .sort()
    .map((k) => `${k}=${spec.options[k]}`)
    .join(',');
  return `${spec.base}|${opts}|${spec.style}|${spec.colors.fabric}/${spec.colors.frame}`;
}

export function sameSpec(a: FurnitureSpec, b: FurnitureSpec): boolean {
  return specKey(a) === specKey(b);
}

export function cloneSpec(spec: FurnitureSpec): FurnitureSpec {
  return { ...spec, options: { ...spec.options }, colors: { ...spec.colors } };
}
