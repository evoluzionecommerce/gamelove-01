// Base "Divano": posti, chaise longue, braccioli, cuscini decorativi.
// La chaise longue allunga in avanti un posto laterale: l'impronta diventa
// una L. "Sinistra" e "destra" sono viste da davanti (guardando il divano).
// Gambe e telaio prendono il colore "struttura", tutto il resto il "tessuto".
import { MARGIN } from '../kit';
import { arm, bolster, fourLegs, leg, pad, pillow, slab, upholstery } from '../parts';
import type { BaseDef } from '../types';

const ARM_WIDTH: Record<string, number> = { larghi: 0.24, sottili: 0.12, nessuno: 0 };

export const divano: BaseDef = {
  id: 'divano',
  name: 'Divano',
  category: 'Soggiorno',
  styled: true,
  colorSlots: [
    { id: 'fabric', label: 'Tessuto' },
    { id: 'frame', label: 'Struttura' },
  ],
  slots: [
    {
      id: 'posti',
      label: 'Posti',
      default: '3',
      options: [
        { id: '2', label: '2 posti' },
        { id: '3', label: '3 posti' },
      ],
    },
    {
      id: 'chaise',
      label: 'Chaise longue',
      default: 'nessuna',
      options: [
        { id: 'nessuna', label: 'Nessuna' },
        { id: 'sinistra', label: 'A sinistra', onlyIf: { posti: '3' } },
        { id: 'destra', label: 'A destra', onlyIf: { posti: '3' } },
      ],
    },
    {
      id: 'braccioli',
      label: 'Braccioli',
      default: 'larghi',
      options: [
        { id: 'larghi', label: 'Larghi' },
        { id: 'sottili', label: 'Sottili' },
        { id: 'nessuno', label: 'Nessuno' },
      ],
    },
    {
      id: 'cuscini',
      label: 'Cuscini',
      default: 'due',
      options: [
        { id: 'nessuno', label: 'Nessuno' },
        { id: 'due', label: 'Due' },
        { id: 'tanti', label: 'Tanti' },
      ],
    },
  ],

  footprint(o) {
    const seats = Number(o.posti);
    const cells = [];
    for (let x = 0; x < seats; x++) cells.push({ x, z: 0 });
    if (o.chaise === 'sinistra') cells.push({ x: 0, z: 1 });
    if (o.chaise === 'destra') cells.push({ x: seats - 1, z: 1 });
    return { width: seats, depth: o.chaise === 'nessuna' ? 1 : 2, cells };
  },

  build({ kit, style: s, fabric, frame, options: o, width, depth }) {
    const seats = Number(o.posti);
    const W = width - MARGIN * 2;
    const Dall = depth - MARGIN * 2; // profondità totale (con la chaise)
    const Ds = 1 - MARGIN * 2; // profondità della fila di sedute
    const back = -Dall / 2;
    const zc = back + Ds / 2; // centro della fila di sedute
    const chaise = o.chaise === 'nessuna' ? 0 : o.chaise === 'sinistra' ? -1 : 1;
    const armW = ARM_WIDTH[o.braccioli];
    const legH = s.legHeight * 0.7;
    const baseY = legH + 0.05;

    // La colonna della chaise (in x) e quanto è lunga (in z).
    const chaiseW = 1 - MARGIN - 0.01;
    const chaiseX = chaise * (W / 2 - chaiseW / 2);

    // Telaio sottile color struttura, poi la seduta imbottita sopra.
    slab(kit, s, W, 0.05, Ds, frame.main, 0, legH, zc);
    fourLegs(kit, s, W, Ds, 0.1, legH, frame.dark, 0, zc);
    pad(kit, s, W, 0.26, Ds - 0.02, fabric.main, 0, baseY, zc);
    if (chaise) {
      const len = Dall - Ds + 0.1;
      const cz = Dall / 2 - len / 2;
      slab(kit, s, chaiseW, 0.05, len, frame.main, chaiseX, legH, cz);
      for (const sx of [-1, 1]) leg(kit, s, chaiseX + sx * (chaiseW / 2 - 0.1), Dall / 2 - 0.1, legH, frame.dark);
      pad(kit, s, chaiseW, 0.26, len, fabric.main, chaiseX, baseY, cz);
      kit.shadow(chaiseW, len, chaiseX, cz);
    }
    kit.shadow(W, Ds, 0, zc);

    // Schienale: nel classico è capitonné e senza cuscini sciolti davanti.
    const backT = 0.24;
    const backH = s.tufted ? 0.62 : 0.66;
    upholstery(kit, s, W, backH, backT, fabric, 0, baseY, back + backT / 2 + 0.01);

    // Braccioli: dal lato della chaise arrivano fino in fondo alla chaise.
    if (armW > 0) {
      for (const side of [-1, 1]) {
        const long = side === chaise;
        const d = long ? Dall : Ds;
        const armZ = long ? 0 : zc;
        arm(kit, s, armW, 0.5, d, fabric.dark, side * (W / 2 - armW / 2), baseY - 0.02, armZ);
      }
    }

    // Cuscini di seduta (e di schienale nel moderno), uno per posto.
    const span = W - armW * 2 - 0.02;
    const step = span / seats;
    const cushionW = step - 0.03;
    const seatTop = baseY + 0.26;
    const frontZ = zc + Ds / 2 - 0.03;
    const seatBack = back + backT + (s.tufted ? 0.02 : 0.15);
    for (let i = 0; i < seats; i++) {
      const x = -span / 2 + step * (i + 0.5);
      const isChaise = chaise !== 0 && i === (chaise < 0 ? 0 : seats - 1);
      const front = isChaise ? Dall / 2 - 0.04 : frontZ;
      pad(kit, s, cushionW, 0.13, front - seatBack, fabric.light, x, seatTop - 0.02, (front + seatBack) / 2);
      if (!s.tufted) {
        const bc = pad(kit, s, cushionW, 0.4, 0.16, fabric.light, x, seatTop + 0.04, back + backT + 0.07);
        bc.rotation.x = -0.12;
      }
    }

    // Cuscini decorativi: due agli angoli, oppure uno per posto più uno.
    if (o.cuscini !== 'nessuno') {
      const leanZ = seatBack + 0.1;
      const xs = o.cuscini === 'due'
        ? [-span / 2 + 0.22, span / 2 - 0.22]
        : Array.from({ length: seats + 1 }, (_, i) => -span / 2 + 0.2 + ((span - 0.4) / seats) * i);
      const tones = [fabric.pale, frame.light, fabric.deep];
      xs.forEach((x, i) => {
        pillow(kit, s, 0.3, tones[i % tones.length], fabric.dark, x, seatTop + 0.05, leanZ, 0.3, (x < 0 ? 1 : -1) * 0.25);
      });
      // Classico: un rullo appoggiato a ogni bracciolo.
      if (s.tufted && armW > 0) {
        for (const side of [-1, 1]) {
          const bz = side === chaise ? 0 : zc + 0.08;
          const bx = side * (span / 2 - 0.08);
          bolster(kit, 0.34, 0.075, fabric.pale, fabric.dark, bx, seatTop, bz, 'z'); // parallelo al bracciolo
        }
      }
    }
  },
};
