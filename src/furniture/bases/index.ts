// L'elenco di tutte le basi. Per aggiungere una base: un file nuovo in questa
// cartella e una riga qui sotto.
import type { BaseDef } from '../types';
import { divano } from './divano';
import { letto } from './letto';
import { libreria, pianta, sedia, tavolo } from './semplici';

export const BASES: readonly BaseDef[] = [letto, divano, tavolo, sedia, pianta, libreria];

const BY_ID = new Map(BASES.map((b) => [b.id, b]));

export function findBase(id: string): BaseDef | undefined {
  return BY_ID.get(id);
}
