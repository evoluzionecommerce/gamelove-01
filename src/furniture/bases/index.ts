// L'elenco di tutte le basi. Per aggiungere una base: un file nuovo in questa
// cartella e una riga qui sotto (più la sua voce in presets.ts e il suo posto
// nelle stanze di catalog.ts).
import type { BaseDef } from '../types';
import { appendiabiti } from './appendiabiti';
import { armadio } from './armadio';
import { attaccapanni } from './attaccapanni';
import { cassettiera } from './cassettiera';
import { casse } from './casse';
import { applique } from './applique';
import { comodino } from './comodino';
import { divano } from './divano';
import { domotica } from './domotica';
import { finestra } from './finestra';
import { gaming } from './gaming';
import { lampada } from './lampada';
import { mensola } from './mensola';
import { mobiletv } from './mobiletv';
import { letto } from './letto';
import { libreria } from './libreria';
import { orologio } from './orologio';
import { panca } from './panca';
import { pc } from './pc';
import { pianta } from './pianta';
import { poltrona } from './poltrona';
import { pouf } from './pouf';
import { porta } from './porta';
import { quadro } from './quadro';
import { radio } from './radio';
import { robot } from './robot';
import { scrivania } from './scrivania';
import { sedia } from './sedia';
import { specchio } from './specchio';
import { split } from './split';
import { strumento } from './strumento';
import { tappeto } from './tappeto';
import { tavolino } from './tavolino';
import { tavolo } from './tavolo';
import { termosifone } from './termosifone';
import { tv } from './tv';

export const BASES: readonly BaseDef[] = [letto, comodino, divano, poltrona, sedia, tavolo, scrivania, libreria, armadio, pianta, lampada, tappeto, quadro, specchio, applique, orologio, mensola, tv, mobiletv, casse, radio, robot, domotica, porta, finestra,
  panca, pouf, tavolino, appendiabiti, attaccapanni, cassettiera, pc, gaming, strumento, split, termosifone];

const BY_ID = new Map(BASES.map((b) => [b.id, b]));

export function findBase(id: string): BaseDef | undefined {
  return BY_ID.get(id);
}
