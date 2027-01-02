// Tutti gli oggetti che una macchina può far funzionare, uno per ogni nome usato in game/levels.ts.
import type { ObjectKind } from '../game/levels';
import { MACHINES } from './machines';
import { MEMORIES } from './memories';
import { NUMBERS } from './numbers';
import { OBJECTS, type Make } from './objects';
import { ORDERS } from './orders';
import { PRACTICE } from './practice';
import { RIDES } from './rides';
import { TIME } from './time';

export const THINGS: Record<ObjectKind, Make> = { ...OBJECTS, ...RIDES, ...MACHINES, ...NUMBERS, ...MEMORIES, ...TIME, ...ORDERS, ...PRACTICE };

/** Oggetti alti anche quando dividono il posto con un altro: il nome va più in basso. */
export const TALL = new Set<ObjectKind>(['ghost', 'cans', 'crossing', 'washer', 'rocket', 'podiumA', 'podiumB', 'cake4', 'cake2', 'cake1']);

/** Oggetti larghi: sul banco grande, dove tutto è più grande, coprirebbero il morsetto che hanno a sinistra. */
export const BROAD = new Set<ObjectKind>(['dragon', 'carwash', 'lift', 'scales', 'museum', 'talent', 'photo', 'car', 'bedlamp', 'house', 'coffer', 'castle', 'bus', 'dryer', 'diary']);
