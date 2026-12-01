// Base "Radio e giradischi": un mobiletto con sopra la radio o il giradischi.
// Slot: apparecchio, mobiletto, dischi.
// Colori: "apparecchio" = la radio (o l'etichetta del disco) e i frontali;
// "mobiletto" = il legno del mobiletto (e della radio "a cappella" e del
// giradischi classico). Appoggiato sul lato posteriore della cella.
import { cabinetBase, cabinetTop, front, handle, slab } from '../parts';
import { radio as radioSet, records, turntable } from '../tech';
import type { BaseDef } from '../types';

export const radio: BaseDef = {
  id: 'radio',
  name: 'Radio e giradischi',
  category: 'Tecnologia',
  styled: true,
  colorSlots: [
    { id: 'fabric', label: 'Apparecchio' },
    { id: 'frame', label: 'Mobiletto' },
  ],
  slots: [
    {
      id: 'apparecchio',
      label: 'Sopra',
      default: 'giradischi',
      options: [
        { id: 'radio', label: 'Radio' },
        { id: 'giradischi', label: 'Giradischi' },
      ],
    },
    {
      id: 'mobiletto',
      label: 'Mobiletto',
      default: 'gambe',
      options: [
        { id: 'gambe', label: 'Su gambe' },
        { id: 'zoccolo', label: 'Zoccolo' },
      ],
    },
    {
      id: 'dischi',
      label: 'Dischi',
      default: 'fila',
      options: [
        { id: 'nessuno', label: 'Anta chiusa' },
        { id: 'fila', label: 'In fila' },
        { id: 'pila', label: 'In pila' },
      ],
    },
  ],

  footprint: () => ({ width: 1, depth: 1, cells: [{ x: 0, z: 0 }] }),

  build({ kit, style: s, fabric, frame, options: o }) {
    const w = 0.74;
    const d = 0.44;
    const z = -0.43 + d / 2;
    const zFace = z + d / 2;
    const H = 0.56;

    // Nel classico le gambe sono più alte: un mobiletto d'epoca.
    const y0 = cabinetBase(kit, s, o.mobiletto as 'gambe' | 'zoccolo', w, d, z, frame.dark, s.finials ? 1.6 : 1.3);
    const topY = H - (s.finials ? 0.08 : 0.04);
    const t = 0.04;
    for (const sx of [-1, 1]) slab(kit, s, t, topY - y0, d, frame.main, sx * (w / 2 - t / 2), y0, z);
    slab(kit, s, w - t * 2, 0.03, d, frame.main, 0, y0, z);
    kit.rbox(w - t * 2, topY - y0, 0.02, frame.deep, 0, y0, z - d / 2 + 0.01, 0.004);
    const top = cabinetTop(kit, s, w, d, topY, z, frame);
    kit.shadow(w, d, 0, z);

    // Il vano: chiuso da due ante, oppure aperto con i dischi.
    const inner = w - t * 2;
    const fy0 = y0 + 0.03;
    const fh = topY - y0 - 0.05;
    if (o.dischi === 'nessuno') {
      const fw = inner / 2 - 0.015;
      for (const sx of [-1, 1]) {
        front(kit, s, fw, fh, fabric, sx * (fw / 2 + 0.01), fy0, zFace);
        handle(kit, s, sx * 0.05, fy0 + fh * 0.55, zFace, frame.deep, true);
      }
    } else {
      const size = Math.min(0.3, fh - 0.02);
      records(kit, o.dischi as 'fila' | 'pila', -inner / 2 + 0.03, inner / 2 - 0.03, fy0, z + 0.02, size);
    }

    // Sopra.
    if (o.apparecchio === 'radio') radioSet(kit, s, 0, top, z + 0.03, fabric, frame);
    else turntable(kit, s, 0.02, top, z + 0.01, fabric, frame);
  },
};
