// Quale musica per quale momento. La canzone cambia solo da un capitolo all'altro: passare dalla mappa non la interrompe.
// Quello che succede sul banco tocca soltanto il ritmo, e la melodia va avanti: se cambia troppo spesso, distrae.
import type { Game } from '../game/game.svelte';
import { CHAPTERS } from '../game/levels';
import type { SongId } from './songs';

/** play si gioca, think c'è una domanda, test la macchina fa le prove */
export type Mood = 'play' | 'think' | 'test';

/** La prima canzone è quella del capitolo; le altre arrivano solo se ci si resta a lungo. */
export const CHAPTER: Record<string, SongId[]> = {
  'Scopri i pezzi': ['officina', 'curiosi', 'cantiere'],
  'Fai il detective': ['detective', 'curiosi', 'attrezzi'],
  'A senso unico': ['lucine', 'cantiere', 'curiosi'],
  'Al luna park': ['giostra', 'curiosi', 'officina'],
  'Smonta e rimonta': ['attrezzi', 'detective', 'lucine'],
  'Ripara e costruisci': ['cantiere', 'attrezzi', 'officina', 'curiosi'],
  'Dentro le scatole': ['lucine', 'detective', 'attrezzi'],
  'Le grandi macchine': ['avventura', 'giostra', 'attrezzi', 'lucine'],
  'Numeri di luce': ['lucine', 'officina', 'curiosi'],
  'La macchina che somma': ['attrezzi', 'cantiere', 'detective'],
  'La macchina che ricorda': ['detective', 'lucine', 'giostra'],
  'Il tempo': ['curiosi', 'giostra', 'officina'],
  'La macchina che obbedisce': ['avventura', 'attrezzi', 'cantiere', 'curiosi'],
};
/** Quello che si sente dal titolo in poi, finché non si apre un livello. */
export const HOME = CHAPTER['Scopri i pezzi'];

export const playlist = (level: number): SongId[] => CHAPTER[CHAPTERS.find((c) => level >= c.from && level < c.to)?.name ?? ''] ?? HOME;

export function moodOf(g: Pick<Game, 'screen' | 'busy' | 'asking' | 'phase'>): Mood {
  if (g.screen !== 'play') return 'play';
  return g.busy ? 'test' : g.asking || g.phase === 'quiz' ? 'think' : 'play';
}
