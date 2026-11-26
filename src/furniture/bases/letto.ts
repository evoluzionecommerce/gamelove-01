// Base "Letto": dimensione, testata, copriletto, cuscini.
// La struttura (gambe, telaio, cornice della testata) prende il colore
// "struttura"; testata imbottita e copriletto il colore "tessuto".
import { NEUTRALS } from '../../palette';
import { MARGIN } from '../kit';
import { bolster, fourLegs, headboard, pad, pillow, slab } from '../parts';
import type { BaseDef } from '../types';

/** Per ogni dimensione: celle occupate in larghezza e larghezza vera del letto. */
const SIZES: Record<string, { cells: number; width: number }> = {
  singolo: { cells: 1, width: 1 - MARGIN * 2 },
  piazzaemezza: { cells: 2, width: 1.46 },
  matrimoniale: { cells: 2, width: 2 - MARGIN * 2 },
};
const LENGTH = 3; // celle in profondità, per tutte le dimensioni

const HEADBOARD_HEIGHT: Record<string, number> = { nessuna: 0, bassa: 0.78, alta: 1.15 };

export const letto: BaseDef = {
  id: 'letto',
  name: 'Letto',
  category: 'Dormire',
  styled: true,
  colorSlots: [
    { id: 'fabric', label: 'Tessuto' },
    { id: 'frame', label: 'Struttura' },
  ],
  slots: [
    {
      id: 'dimensione',
      label: 'Dimensione',
      default: 'matrimoniale',
      options: [
        { id: 'singolo', label: 'Singolo' },
        { id: 'piazzaemezza', label: 'Una piazza e mezza' },
        { id: 'matrimoniale', label: 'Matrimoniale' },
      ],
    },
    {
      id: 'testata',
      label: 'Testata',
      default: 'alta',
      options: [
        { id: 'nessuna', label: 'Nessuna' },
        { id: 'bassa', label: 'Bassa' },
        { id: 'alta', label: 'Alta' },
      ],
    },
    {
      id: 'copriletto',
      label: 'Copriletto',
      default: 'piumone',
      options: [
        { id: 'piumone', label: 'Piumone' },
        { id: 'trapunta', label: 'Trapunta' },
        { id: 'lenzuolo', label: 'Solo lenzuolo' },
      ],
    },
    {
      id: 'cuscini',
      label: 'Cuscini',
      default: 'semplici',
      options: [
        { id: 'semplici', label: 'Semplici' },
        { id: 'decorativi', label: 'Con decorativi' },
        { id: 'nessuno', label: 'Nessuno' },
      ],
    },
  ],

  footprint(o) {
    const w = SIZES[o.dimensione].cells;
    const cells = [];
    for (let x = 0; x < w; x++) for (let z = 0; z < LENGTH; z++) cells.push({ x, z });
    return { width: w, depth: LENGTH, cells };
  },

  build({ kit, style: s, fabric, frame, options: o }) {
    const W = SIZES[o.dimensione].width;
    const D = LENGTH - MARGIN * 2;
    const back = -D / 2;
    const hasHead = o.testata !== 'nessuna';
    const legH = s.legHeight * 0.75;

    // Telaio su quattro gambe; il materasso ci sta sopra.
    const frameTop = legH + 0.18;
    fourLegs(kit, s, W, D, 0.1, legH, frame.dark);
    slab(kit, s, W, 0.18, D - (hasHead ? 0.12 : 0), frame.main, 0, legH, hasHead ? 0.06 : 0);
    if (hasHead) headboard(kit, s, W, HEADBOARD_HEIGHT[o.testata], frame, fabric, back);
    else slab(kit, s, W, 0.14, 0.06, frame.main, 0, frameTop, back + 0.03); // bordino al posto della testata
    // Classico: pediera bassa con due pomelli.
    if (s.finials) {
      slab(kit, s, W, 0.5, 0.08, frame.main, 0, 0, D / 2 - 0.04);
      for (const sx of [-1, 1]) kit.ball(0.045, frame.dark, sx * (W / 2 - 0.05), 0.54, D / 2 - 0.04);
    }

    const mattressD = D - 0.3;
    const mattressZ = back + 0.15 + mattressD / 2 + (s.finials ? -0.02 : 0.06);
    pad(kit, s, W - 0.08, 0.22, mattressD, NEUTRALS.fabric, 0, frameTop, mattressZ);
    const top = frameTop + 0.22; // quota del materasso
    const headZ = mattressZ - mattressD / 2; // filo del materasso verso la testata
    const footZ = mattressZ + mattressD / 2;

    // Cuscini da letto (crema), uno per persona.
    if (o.cuscini !== 'nessuno') {
      const count = o.dimensione === 'matrimoniale' ? 2 : 1;
      const pw = (W - 0.18) / count - (count > 1 ? 0.06 : 0);
      for (let i = 0; i < count; i++) {
        const px = count === 1 ? 0 : (i === 0 ? -1 : 1) * (pw / 2 + 0.04);
        const p = kit.rbox(pw, 0.14, 0.38, NEUTRALS.fabricSoft, px, top - 0.02, headZ + 0.28, s.soft + 0.02);
        p.rotation.x = -0.25;
      }
    }
    if (o.cuscini === 'decorativi') {
      // Cuscinetti del colore del tessuto davanti ai cuscini (e un rullo nel classico).
      const count = o.dimensione === 'singolo' ? 1 : 2;
      for (let i = 0; i < count; i++) {
        const px = count === 1 ? 0 : (i === 0 ? -1 : 1) * W * 0.2;
        pillow(kit, s, 0.32, fabric.light, fabric.deep, px, top + 0.04, headZ + 0.55, 0.35, (i - 0.5) * 0.2);
      }
      if (s.tufted) bolster(kit, Math.min(0.7, W - 0.3), 0.07, fabric.pale, fabric.dark, 0, top, headZ + 0.72);
    }

    // Copriletto: copre la parte verso i piedi.
    if (o.copriletto === 'piumone') {
      const bd = mattressD * 0.64;
      const bz = footZ + 0.04 - bd / 2;
      pad(kit, s, W - 0.04, 0.2, bd, fabric.main, 0, top - 0.08, bz); // gonfio, scende sui fianchi
      kit.rbox(W - 0.02, 0.1, 0.22, fabric.light, 0, top + 0.06, bz - bd / 2 + 0.11, 0.05); // risvolto
      kit.rbox(W - 0.02, 0.06, 0.32, fabric.pale, 0, top + 0.12, footZ - 0.3, 0.03); // copertina piegata
    } else if (o.copriletto === 'trapunta') {
      // Sottile, scende fino al telaio su tre lati; cuciture a righe.
      const bd = mattressD * 0.74;
      const bz = footZ + 0.05 - bd / 2;
      kit.rbox(W + 0.03, 0.27, bd, fabric.main, 0, top - 0.24, bz, 0.025);
      const stripes = Math.round(bd / 0.28);
      for (let i = 1; i < stripes; i++) {
        kit.rbox(W + 0.035, 0.012, 0.025, fabric.dark, 0, top + 0.025, bz - bd / 2 + (bd / stripes) * i, 0.005);
      }
      kit.rbox(W + 0.035, 0.04, 0.14, fabric.light, 0, top + 0.01, bz - bd / 2 + 0.07, 0.015); // bordo rimboccato
    } else {
      // Solo il lenzuolo, rimboccato con il risvolto.
      const bd = mattressD * 0.6;
      const bz = footZ + 0.02 - bd / 2;
      kit.rbox(W - 0.05, 0.05, bd, fabric.pale, 0, top - 0.02, bz, 0.02);
      kit.rbox(W - 0.04, 0.04, 0.16, fabric.light, 0, top + 0.02, bz - bd / 2 + 0.08, 0.015);
    }
  },
};
