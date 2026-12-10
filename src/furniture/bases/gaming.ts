// Base "Poltrona gaming": schienale, base, braccioli, cuscini.
// Colori: "rivestimento" = seduta e schienale; "strisce" = le fasce colorate
// ai lati e i cuscini (nel classico i bottoni e le cuciture).
// Moderno: il sedile "da corsa" con le ali e le strisce. Classico: una
// poltroncina da scrivania capitonné, con la base di legno.
import { lighter, paletteHex } from '../../palette';
import { MARGIN } from '../kit';
import { pad, slab, upholstery } from '../parts';
import type { BaseDef } from '../types';

export const gaming: BaseDef = {
  id: 'gaming',
  name: 'Poltrona gaming',
  styled: true,
  colorSlots: [
    { id: 'fabric', label: 'Rivestimento' },
    { id: 'frame', label: 'Strisce' },
  ],
  slots: [
    {
      id: 'schienale',
      label: 'Schienale',
      default: 'alto',
      options: [
        { id: 'alto', label: 'Alto' },
        { id: 'medio', label: 'Medio' },
      ],
    },
    {
      id: 'base',
      label: 'Base',
      default: 'ruote',
      options: [
        { id: 'ruote', label: 'Con le ruote' },
        { id: 'terra', label: 'A dondolo, a terra' },
      ],
    },
    {
      id: 'braccioli',
      label: 'Braccioli',
      default: 'si',
      options: [
        { id: 'si', label: 'Con braccioli' },
        { id: 'no', label: 'Senza' },
      ],
    },
    {
      id: 'cuscini',
      label: 'Cuscini',
      default: 'entrambi',
      options: [
        { id: 'nessuno', label: 'Nessuno' },
        { id: 'lombare', label: 'Schiena' },
        { id: 'entrambi', label: 'Schiena e testa' },
      ],
    },
  ],

  footprint: () => ({ width: 1, depth: 1, cells: [{ x: 0, z: 0 }] }),

  build({ kit, style: s, fabric, frame, options: o }) {
    const seatW = 1 - MARGIN * 2 - 0.24;
    const seatD = 0.56;
    const rolling = o.base === 'ruote';
    const metal = s.finials ? paletteHex('arancione~1') : lighter(paletteHex('neutro'), 0.1);
    const wheel = s.finials ? paletteHex('giallo~1') : paletteHex('neutro');
    let seatY: number;

    if (rolling) {
      // Base a cinque razze con le ruote, pistone e piatto sotto la seduta.
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const ex = Math.sin(a) * 0.3;
        const ez = Math.cos(a) * 0.3;
        kit.tube(s.finials ? 0.03 : 0.024, metal, [0, 0.1, 0], [ex, 0.07, ez]);
        kit.ball(0.04, wheel, ex, 0.04, ez, 8);
      }
      kit.cylinder(0.05, 0.06, 0.06, metal, 0, 0.07, 0, 10);
      kit.cylinder(0.028, 0.028, 0.24, s.finials ? metal : paletteHex('neutro'), 0, 0.12, 0, 10);
      seatY = 0.42;
      slab(kit, s, 0.3, 0.04, 0.3, paletteHex('neutro'), 0, seatY - 0.05, 0);
    } else {
      // A dondolo: la seduta poggia su una base curva, bassa.
      // Due pattini curvi (mezzi dischi schiacciati) ai lati.
      for (const sx of [-1, 1]) {
        const runner = kit.halfDisc(0.36, 0.06, metal, 0, 0, 0, 16);
        runner.rotation.y = Math.PI / 2;
        runner.scale.y = 0.45;
        runner.position.set(sx * (seatW / 2 - 0.08), 0, 0.02);
      }
      seatY = 0.16;
    }

    // Seduta, con i "fianchi" rialzati (moderno) o il cuscino capitonné (classico).
    pad(kit, s, seatW, 0.1, seatD, fabric.main, 0, seatY, 0.02);
    if (!s.finials) {
      for (const sx of [-1, 1]) {
        pad(kit, s, 0.1, 0.07, seatD - 0.02, frame.main, sx * (seatW / 2 - 0.05), seatY + 0.08, 0.02);
      }
    } else kit.ball(0.02, frame.deep, 0, seatY + 0.1, 0.04, 6);

    // Schienale: un po' inclinato all'indietro, con le ali in alto (moderno).
    const backH = o.schienale === 'alto' ? 0.86 : 0.58;
    const backZ = -seatD / 2 + 0.06;
    const backY = seatY + 0.08;
    const start = kit.parts.length;
    if (s.finials) {
      upholstery(kit, s, seatW - 0.02, backH, 0.12, fabric, 0, 0, 0);
      slab(kit, s, seatW + 0.02, 0.05, 0.13, paletteHex('arancione~1'), 0, backH - 0.02, 0); // bordo in legno
    } else {
      pad(kit, s, seatW - 0.06, backH, 0.12, fabric.main, 0, 0, 0);
      for (const sx of [-1, 1]) pad(kit, s, 0.09, backH - 0.08, 0.14, frame.main, sx * (seatW / 2 - 0.06), 0.02, 0.02);
      if (o.schienale === 'alto') {
        for (const sx of [-1, 1]) pad(kit, s, 0.12, 0.16, 0.12, fabric.main, sx * (seatW / 2 - 0.02), backH - 0.36, 0.01); // le ali
        kit.rbox(0.06, 0.12, 0.01, frame.main, 0, backH - 0.22, 0.065, 0.005); // il "buco" per le cinture
      }
    }
    // Cuscini sulla schiena e sotto la testa.
    if (o.cuscini !== 'nessuno') pad(kit, s, seatW * 0.5, 0.14, 0.08, frame.light, 0, 0.12, 0.09);
    if (o.cuscini === 'entrambi') pad(kit, s, seatW * 0.42, 0.11, 0.07, frame.light, 0, backH - 0.17, 0.09);
    // Tutto lo schienale inclinato all'indietro intorno alla sua base.
    kit.gather(start, 0, backY, backZ).rotation.x = -0.14;

    // Braccioli.
    if (o.braccioli === 'si') {
      const armY = seatY + 0.26;
      for (const sx of [-1, 1]) {
        const ax = sx * (seatW / 2 + 0.03);
        slab(kit, s, 0.05, armY - seatY, 0.05, s.finials ? paletteHex('arancione~1') : paletteHex('neutro'), ax, seatY, 0.02);
        pad(kit, s, 0.08, 0.045, 0.3, s.finials ? paletteHex('arancione~1') : frame.dark, ax, armY, 0.04);
      }
    }
  },
};
