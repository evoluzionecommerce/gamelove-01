// Gli stili: regole trasversali che cambiano l'ASPETTO dei pezzi, non quali
// pezzi ci sono. Ogni pezzo (parts.ts) legge queste regole e si disegna di
// conseguenza: così un nuovo stile è soprattutto una nuova riga di dati.
import type { StyleId } from './types';

export interface StyleRules {
  id: StyleId;
  name: string;
  /** Raggio degli spigoli delle parti rigide (telai, pannelli): piccolo = netto. */
  edge: number;
  /** Raggio delle parti morbide (cuscini, imbottiture). */
  soft: number;
  /** Gambe: "stick" = sottili e dritte, "turned" = tornite (a rocchetti). */
  leg: 'stick' | 'turned';
  /** Altezza delle gambe: il moderno sta più sollevato da terra. */
  legHeight: number;
  /** Imbottiture: lisce, oppure capitonné (trapuntate con bottoni). */
  tufted: boolean;
  /** Braccioli: squadrati o arrotondati "a rullo". */
  arm: 'square' | 'rolled';
  /** Pomelli e piccole decorazioni sulle cornici. */
  finials: boolean;
}

export const STYLES: Record<StyleId, StyleRules> = {
  moderno: {
    id: 'moderno',
    name: 'Moderno',
    edge: 0.015,
    soft: 0.045,
    leg: 'stick',
    legHeight: 0.16,
    tufted: false,
    arm: 'square',
    finials: false,
  },
  classico: {
    id: 'classico',
    name: 'Classico',
    edge: 0.05,
    soft: 0.085,
    leg: 'turned',
    legHeight: 0.12,
    tufted: true,
    arm: 'rolled',
    finials: true,
  },
};

export const STYLE_IDS = Object.keys(STYLES) as StyleId[];

export function isStyleId(value: unknown): value is StyleId {
  return typeof value === 'string' && value in STYLES;
}
