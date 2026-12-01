// L'elenco di tutte le basi. Per aggiungere una base: un file nuovo in questa
// cartella e una riga qui sotto (più la sua voce in presets.ts).
import type { BaseDef } from '../types';
import { armadio } from './armadio';
import { comodino } from './comodino';
import { divano } from './divano';
import { finestra } from './finestra';
import { lampada } from './lampada';
import { letto } from './letto';
import { libreria } from './libreria';
import { pianta } from './pianta';
import { poltrona } from './poltrona';
import { porta } from './porta';
import { scrivania } from './scrivania';
import { sedia } from './sedia';
import { tavolo } from './tavolo';

export const BASES: readonly BaseDef[] = [letto, comodino, divano, poltrona, sedia, tavolo, scrivania, libreria, armadio, pianta, lampada, porta, finestra];

const BY_ID = new Map(BASES.map((b) => [b.id, b]));

export function findBase(id: string): BaseDef | undefined {
  return BY_ID.get(id);
}
