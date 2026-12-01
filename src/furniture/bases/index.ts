// L'elenco di tutte le basi. Per aggiungere una base: un file nuovo in questa
// cartella e una riga qui sotto (più la sua voce in presets.ts).
import type { BaseDef } from '../types';
import { armadio } from './armadio';
import { casse } from './casse';
import { applique } from './applique';
import { comodino } from './comodino';
import { divano } from './divano';
import { domotica } from './domotica';
import { finestra } from './finestra';
import { lampada } from './lampada';
import { mensola } from './mensola';
import { mobiletv } from './mobiletv';
import { letto } from './letto';
import { libreria } from './libreria';
import { orologio } from './orologio';
import { pianta } from './pianta';
import { poltrona } from './poltrona';
import { porta } from './porta';
import { quadro } from './quadro';
import { radio } from './radio';
import { robot } from './robot';
import { scrivania } from './scrivania';
import { sedia } from './sedia';
import { specchio } from './specchio';
import { tappeto } from './tappeto';
import { tavolo } from './tavolo';
import { tv } from './tv';

export const BASES: readonly BaseDef[] = [letto, comodino, divano, poltrona, sedia, tavolo, scrivania, libreria, armadio, pianta, lampada, tappeto, quadro, specchio, applique, orologio, mensola, tv, mobiletv, casse, radio, robot, domotica, porta, finestra];

const BY_ID = new Map(BASES.map((b) => [b.id, b]));

export function findBase(id: string): BaseDef | undefined {
  return BY_ID.get(id);
}
