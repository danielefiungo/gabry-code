// Tutti gli oggetti che una macchina può far funzionare, uno per ogni nome usato in game/levels.ts.
import type { ObjectKind } from '../game/levels';
import { MACHINES } from './machines';
import { OBJECTS, type Make } from './objects';
import { RIDES } from './rides';

export const THINGS: Record<ObjectKind, Make> = { ...OBJECTS, ...RIDES, ...MACHINES };

/** Oggetti alti anche quando dividono il posto con un altro: il nome va più in basso. */
export const TALL = new Set<ObjectKind>(['ghost', 'cans', 'crossing', 'washer', 'rocket']);

/** Oggetti larghi: sul banco grande, dove tutto è più grande, coprirebbero il morsetto che hanno a sinistra. */
export const BROAD = new Set<ObjectKind>(['dragon', 'carwash', 'lift', 'scales']);
