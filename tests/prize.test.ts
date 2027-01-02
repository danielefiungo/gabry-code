import { describe, expect, it, vi } from 'vitest';
import { rowKey } from '../src/game/circuit';
import { Game, LEVELS, levelIndex } from '../src/game/game.svelte';
import { PAGES } from '../src/notes/pages';
import { PLANS } from '../src/notes/plans';
import { SKETCHES } from '../src/notes/sketches';

const numeri = PAGES.findIndex((p) => p.id === 'numeri');
/** «Le candeline» fino all'ultima domanda */
function torta(g = new Game(false)) {
  g.start(levelIndex('torta'), 1);
  for (const k of ['110', '100']) {
    g.choose(g.cards.findIndex((c) => rowKey(c.levers) === k));
    g.act('question');
  }
  return g;
}
const main = (g: Game) => g.actions.find((a) => a.main);

describe('il premio', () => {
  it('arriva con la stella, e porta alla pagina degli Appunti e poi avanti', () => {
    const g = torta();
    expect([g.phase, main(g)?.id, main(g)?.label, g.task, g.prize]).toEqual(['ok', 'prize', 'Apri il premio', 'Fatto! C’è un premio per te: aprilo.', false]);
    g.act('prize');
    expect([g.prize, g.turn, g.onwardLabel]).toEqual([true, null, 'Livello dopo']);
    g.openNotes(numeri, true);
    expect([g.screen, g.noteAt, g.onward, g.prize]).toEqual(['notes', numeri, true, false]);
    g.markRead([PAGES[numeri]]);
    g.goOn();
    expect([g.screen, g.level.id, g.prize]).toEqual(['play', 'segreto', false]);
  });
  it('chi non apre la pagina va avanti lo stesso, e la trova segnata come nuova', () => {
    const g = torta();
    g.act('prize');
    g.goOn();
    expect([g.level.id, PAGES.filter(g.isNew).map((p) => p.id)]).toEqual(['segreto', ['numeri']]);
    g.openNotes();
    expect([g.noteAt, g.onward]).toEqual([0, false]);
    g.markRead([PAGES[0]]);
    expect(PAGES.some(g.isNew)).toBe(true);
    g.markRead([PAGES[numeri]]);
    expect(PAGES.some(g.isNew)).toBe(false);
  });
  it('aspetta anche chi la stella ce l’ha già; dopo aver aperto la pagina non torna', () => {
    const g = new Game(false);
    g.save.stars.torta = [1, 1];
    expect(main(torta(g))?.id).toBe('prize');
    g.markRead([PAGES[numeri]]);
    expect([main(g)?.id, main(torta(g))?.label]).toEqual(['next', 'Livello dopo']);
  });
  it('non arriva prima della stella della pagina', () => {
    const g = new Game(false);
    g.start(levelIndex('torta'));
    for (const taps of [[0, 2], [0, 1], [0]]) {
      for (const i of taps) g.flip(i);
      g.act('question');
    }
    expect([g.phase, g.gift, main(g)?.label]).toEqual(['ok', undefined, 'Avanti']);
    expect(PAGES.some(g.isNew)).toBe(false);
  });
  it('una pagina segreta non si segna come letta', () => {
    const g = new Game(false);
    g.markRead(PAGES);
    expect(g.save.read).toBeUndefined();
  });
  it('ogni premio ha un disegno, parole corte, e una stella che si prende dopo quella della pagina', () => {
    const all = PAGES.filter((p) => p.prize);
    expect(all.map((p) => p.id)).toEqual(PAGES.filter((p) => p.lock && p.id !== 'ripasso' && !p.invite && !p.build).map((p) => p.id));
    expect(new Set(all.map((p) => p.prize!.title)).size).toBe(all.length);
    for (const p of all) {
      const { art, note, real, title, lock } = p.prize!;
      if (typeof art === 'string') expect(SKETCHES[art], p.id).toBeTypeOf('function');
      else expect(art.slice(1).every((l) => l.length === PLANS[art[0]].levers), p.id).toBe(true);
      expect(Math.max(note.length, real.length), p.id).toBeLessThanOrEqual(110);
      expect(title.length, p.id).toBeLessThanOrEqual(40);
      if (lock) expect(levelIndex(lock[0]) * 10 + lock[1], p.id).toBeGreaterThan(levelIndex(p.lock![0]) * 10 + p.lock![1]);
    }
  });
  it('arriva al banco giusto, e a nessun altro', () => {
    const where = (g: Game) => LEVELS.flatMap((l, i) => {
      const rounds = l.kind === 'build' ? l.rounds.length : l.kind === 'free' || (l.kind === 'explore' && l.use) ? 2 : 0;
      return Array.from({ length: rounds }, (_, r) => {
        g.start(i, r);
        g.round = r;
        g.phase = l.kind === 'explore' && !r ? 'ask' : 'ok';
        return g.gift ? [`${l.id} ${r + 1}`, g.gift.id] : [];
      }).filter((x) => x.length);
    });
    const g = new Game(false);
    expect(where(g)).toEqual([]);
    for (const l of LEVELS) g.save.stars[l.id] = l.stars.map(() => 1);
    expect(where(g)).toEqual([
      ['and 2', 'AND'], ['or 2', 'OR'], ['not 2', 'NOT'], ['nand 2', 'NAND'], ['diodo 2', 'DIODO'], ['led 1', 'LED'],
      // non prima che la macchina sia rimontata: la pagina mostra i fili
      ['tuttonand 2', 'nand-soli'], ['scale 2', 'scale'], ['inventa 2', 'tabella'], ['somma 2', 'somma'], ['uguali 1', 'boole'], ['transistor 2', 'NPN'], ['dispettoso 1', 'PNP'], ['dispettoso 3', 'veri'],
      ['torta 2', 'numeri'], ['dado 1', 'dita'], ['giudici 1', 'furbe'], ['gommone 2', 'PIU'], ['calcolatrice 1', 'calcolatrice'], ['indietro 2', 'ricordo'], ['foto 2', 'FOTO'], ['freccia 1', 'orologio'],
      ['tornello 1', 'CONTA'], ['cassetti 1', 'indirizzo'], ['finestre 1', 'MEMORIA'], ['carillon 2', 'programma'],
    ]);
    g.markRead(PAGES);
    expect(where(g)).toEqual([]);
  });
  it('la pagina che rilegge un livello si apre dal suo banco, e poi si va avanti', () => {
    const g = new Game(false), at = (id: string, r: number) => (g.start(levelIndex(id), r), (g.round = r), (g.phase = 'ok'), g.actions.map((a) => a.label));
    const castello = PAGES.findIndex((p) => p.id === 'castello');
    expect(at('castello', 1)).toEqual(['Livello dopo']); // senza la stella la pagina è ancora segreta
    g.save.stars.castello = [1, 1];
    expect(at('castello', 0)).toEqual(['Ora tocca a te']);
    expect(at('castello', 1)).toEqual(['Livello dopo', 'Rileggi i passi']);
    expect(PAGES.filter(g.isNew).map((p) => p.id)).toEqual(['castello']);
    g.act('notes');
    expect([g.screen, g.noteAt, g.onward]).toEqual(['notes', castello, true]);
    g.markRead([PAGES[castello]]);
    g.goOn();
    expect([g.screen, g.level.id, PAGES.some(g.isNew)]).toEqual(['play', 'giudici', false]);
    // non è un premio: il pulsante resta anche dopo averla letta
    expect(at('castello', 1)).toEqual(['Livello dopo', 'Rileggi i passi']);
    // al frigo ci sono il premio e la domanda sulla pila
    g.save.stars.not = [1, 1, 1, 1];
    expect(at('not', 1)).toEqual(['Apri il premio', 'Da dove viene la corrente?']);
  });
  it('nei livelli «scopri» arriva in fondo, dopo che il pezzo ha lavorato', async () => {
    const g = new Game(false);
    g.pace = 0;
    g.start(levelIndex('and'));
    for (const i of [0, 1, 0]) g.flip(i);
    expect([g.phase, main(g)?.id, PAGES.filter(g.isNew).map((p) => p.id)]).toEqual(['full', 'close', ['AND']]);
    g.act('close');
    g.choose(g.cards.findIndex((c) => rowKey(c.levers) === '11'));
    expect([g.asking, main(g)?.label]).toEqual([false, 'Mettilo al lavoro']);
    g.act('next');
    g.place('AND');
    g.act('test');
    await vi.waitFor(() => expect(g.phase).toBe('ok'));
    expect([g.phase, main(g)?.id, g.onwardLabel]).toEqual(['ok', 'prize', 'Livello dopo']);
    g.act('prize');
    g.goOn();
    expect(g.level.id).toBe('or');
  });
  it('con i livelli fatti in un altro ordine non porta mai a una pagina ancora segreta', () => {
    const g = new Game(false), at = (id: string, r = 0) => (g.start(levelIndex(id), r), (g.phase = 'ok'), g.gift?.id);
    g.save.stars.tornello = [1];
    expect([at('tornello'), PAGES.some(g.isNew)]).toEqual([undefined, false]); // la pagina è ancora segreta
    g.save.stars.comodino = [1];
    expect([at('comodino'), PAGES.some(g.isNew), at('tornello')]).toEqual([undefined, true, 'CONTA']); // la mappa lo dice, e il premio aspetta al suo posto
  });
  it('dopo l’ultimo livello dal premio si torna alla mappa', () => {
    const g = new Game(false);
    g.save.stars.carillon = [1, 1];
    g.start(levelIndex('carillon'), 1);
    g.phase = 'ok';
    expect([main(g)?.id, g.task, g.onwardLabel]).toEqual(['prize', 'Fatto! C’è un premio per te: aprilo.', 'Torna ai livelli']);
    g.openNotes(PAGES.indexOf(g.gift!), true);
    g.goOn();
    expect(g.screen).toBe('map');
  });
});
