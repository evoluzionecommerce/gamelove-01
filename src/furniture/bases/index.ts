// L'elenco di tutte le basi. Per aggiungere una base: un file nuovo in questa
// cartella e una riga qui sotto (più la sua voce in presets.ts).
import type { BaseDef } from '../types';
import { armadio } from './armadio';
import { applique } from './applique';
import { comodino } from './comodino';
import { divano } from './divano';
import { finestra } from './finestra';
import { lampada } from './lampada';
import { mensola } from './mensola';
import { letto } from './letto';
import { libreria } from './libreria';
import { orologio } from './orologio';
import { pianta } from './pianta';
import { poltrona } from './poltrona';
import { porta } from './porta';
import { quadro } from './quadro';
import { scrivania } from './scrivania';
import { sedia } from './sedia';
import { specchio } from './specchio';
import { tappeto } from './tappeto';
import { tavolo } from './tavolo';

export const BASES: readonly BaseDef[] = [letto, comodino, divano, poltrona, sedia, tavolo, scrivania, libreria, armadio, pianta, lampada, tappeto, quadro, specchio, applique, orologio, mensola, porta, finestra];

const BY_ID = new Map(BASES.map((b) => [b.id, b]));

export function findBase(id: string): BaseDef | undefined {
  return BY_ID.get(id);
}
