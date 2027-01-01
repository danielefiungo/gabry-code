import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Game, LEVELS, levelIndex, type Turn } from '../src/game/game.svelte';
import { ARRIVE, Cues, GLOW, IDLE, PATIENCE, STAR, THEN, type Shown } from '../src/ui/cues.svelte';

const game = () => {
  const g = new Game(false);
  g.pace = 0;
  g.autoplay = false;
  return g;
};
const at = (g: Game, id: string, round = 0) => g.start(levelIndex(id), round);
const fillAll = (g: Game) => g.rows.forEach((r) => g.setRow(r));
/** Aspetta la fine della prova in corso, anche se il computer è lento. */
const tick = async (g: Game) => {
  do await new Promise((r) => setTimeout(r, 20));
  while (g.busy);
};
const wire = (g: Game, list: string) => list.split(' ').forEach((w) => g.connect(...(w.split('>') as [string, string])));

describe('obiettivo e risposta', () => {
  it('l’obiettivo resta scritto mentre il gioco risponde', async () => {
    const g = game();
    at(g, 'inventa');
    const goal = g.task;
    g.place('AND');
    wire(g, 'A>p1:0 B>p1:1 p1>L');
    g.act('test');
    await tick(g);
    expect(g.bubble).toMatchObject({ tone: 'bad', move: 'Cambia qualcosa e riprova.' });
    expect(g.task).toBe(goal);
    g.flip(0);
    expect(g.bubble).toBeNull();
  });
  it('gli obiettivi dicono che cosa fare: nessuno finisce con una domanda', () => {
    for (const l of LEVELS) {
      const rounds = l.kind === 'build' ? l.rounds : l.kind === 'explore' && l.use ? [l.use] : [];
      const texts = [
        ...rounds.flatMap((r) => [r.intro, r.done ?? '', r.trick ?? '', ...(r.quiz ?? []).flatMap((q) => [q.text, q.right, q.wrong ?? ''])]),
        ...(l.kind === 'free' ? [l.intro, l.again, l.first.intro, l.first.done] : [l.kind === 'build' ? '' : l.intro]),
        ...(l.kind === 'explore' ? [l.full, l.named ?? '', l.found, l.ask?.text ?? ''] : []),
      ];
      for (const t of texts) expect(t.trim().endsWith('?'), t).toBe(false);
    }
  });
  it('la risposta finale nomina la mossa che porta avanti', async () => {
    const g = game();
    at(g, 'and');
    fillAll(g);
    expect(g.bubble).toMatchObject({ tone: 'good', move: 'Ora chiudi i ponti in una scatola.' });
    at(g, 'dentro');
    wire(g, 'A>p1:1 B>p2:1');
    g.act('test');
    await tick(g);
    expect(g.bubble!.move).toBe('Vai avanti, oppure chiudi la scatola e riprovala.');
  });
  it('la risposta su una luce in alto si mette in basso', async () => {
    const g = game();
    at(g, 'diodo', 1);
    g.place('DIODO', { x: 0.5, y: 0.67 }); // resta il filo da A: la corrente torna a «luce A»
    g.tapPart('p2');
    g.act('test');
    await tick(g);
    expect([g.bubble!.text.includes('luce A'), g.bubble!.low]).toEqual([true, true]);
  });
});

describe('a chi tocca', () => {
  const kind = (g: Game) => g.turn && `${g.turn.kind} ${g.turn.at}`.trim();
  it('esplorando indica la leva della prova che manca', () => {
    const g = game();
    at(g, 'and');
    expect(kind(g)).toBe('levers B');
    g.flip(1);
    expect(kind(g)).toBe('levers A');
    g.flip(0);
    expect(kind(g)).toBe('levers B');
    g.flip(1);
    expect(kind(g)).toBe('action close');
    g.act('close');
    expect(kind(g)).toBe('cards');
  });
  it('con il diodo indica anche il pezzo da girare', () => {
    const g = game(), seen = new Set<string | null>();
    at(g, 'diodo');
    for (let i = 0; i < 3; i++) {
      seen.add(kind(g));
      if (g.turn!.kind === 'parts') g.tapPart('p1');
      else g.flip(0);
    }
    expect([...seen].sort()).toEqual(['levers A', 'parts p1']);
    expect(kind(g)).toBe('action close');
  });
  it('costruendo: prima il pezzo, poi i fili che mancano, poi il collaudo', async () => {
    const g = game();
    at(g, 'and', 1);
    expect(kind(g)).toBe('tray');
    g.place('OR');
    expect(kind(g)).toBe('action test');
    g.act('test');
    expect(g.turn).toBeNull(); // durante il collaudo nessun richiamo
    await tick(g);
    expect(g.turn).toEqual({ kind: 'action', at: ['hint'], late: true });
    at(g, 'tuttonand');
    expect(kind(g)).toBe('pins L,p1,p2,p2:0,p2:1');
    wire(g, 'p1>p2:0 p1>p2:1 p2>L');
    expect(kind(g)).toBe('action test');
  });
  it('non svela le risposte', () => {
    const g = game();
    at(g, 'guasto');
    fillAll(g);
    expect(g.turn).toEqual({ kind: 'parts', at: ['p1', 'p2'], late: true }); // tutti i pezzi, non quello rotto
    at(g, 'scale');
    fillAll(g);
    expect(kind(g)).toBe('beads p1,p2'); // tutti i fili di mezzo
    at(g, 'mistero');
    g.flip(0);
    expect(g.turn).toEqual({ kind: 'tray', at: [], late: true });
  });
  it('in ogni giro, appena arriva, c’è qualcosa da indicare', () => {
    const g = game();
    LEVELS.forEach((l, i) => {
      const n = l.kind === 'build' ? l.rounds.length : l.kind === 'explore' && l.use ? 2 : 1;
      for (let r = 0; r < n; r++) {
        g.start(i, r);
        expect(g.turn, `${l.id} ${r}`).not.toBeNull();
      }
    });
  });
});

describe('una cosa alla volta', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());
  const setup = () => {
    const log: string[] = [];
    const cues = new Cues({ say: () => log.push('suono'), flash: () => log.push('obiettivo'), call: (t, strong) => log.push(`${t.kind} ${strong ? 'forte' : 'piano'}`) });
    let now: Shown = { bench: 'a', stars: [], bubble: null, task: 'Muovi le leve.', turn: { kind: 'levers', at: ['A'] } };
    const show = (s: Partial<Shown> = {}) => {
      now = { ...now, stars: [], ...s };
      cues.watch(now);
    };
    const wait = (ms: number) => {
      vi.advanceTimersByTime(ms);
      return log.splice(0);
    };
    return { cues, show, wait };
  };
  const press: Turn = { kind: 'action', at: ['close'] };
  const good = { n: 1, tone: 'good' as const, text: 'Quaderno pieno!', move: 'Ora chiudi la scatola.' };

  it('stella, risposta, obiettivo, richiamo', () => {
    const { cues, show, wait } = setup();
    show();
    expect(wait(ARRIVE)).toEqual(['obiettivo']);
    expect(wait(GLOW)).toEqual(['levers piano']);
    show({ stars: ['Una stella'], bubble: good, task: 'Chiudi la scatola.', turn: press });
    expect([cues.stars, cues.bubble]).toEqual([['Una stella'], null]);
    expect(wait(STAR)).toEqual(['suono']);
    expect([cues.stars, cues.bubble]).toEqual([[], good]);
    expect(wait(THEN)).toEqual(['obiettivo']);
    expect(wait(GLOW)).toEqual(['action piano']);
  });
  it('se nessuno si muove il richiamo torna, più forte; un tocco lo rimanda', () => {
    const { cues, show, wait } = setup();
    show();
    wait(ARRIVE + GLOW);
    expect(wait(IDLE)).toEqual(['levers forte']);
    vi.advanceTimersByTime(IDLE - 100);
    cues.touched();
    expect(wait(IDLE - 100)).toEqual([]);
    expect(wait(100)).toEqual(['levers forte']);
    cues.stop();
    expect(wait(60_000)).toEqual([]);
  });
  it('i messaggi di passaggio non fanno rumore e non muovono niente', () => {
    const { cues, show, wait } = setup();
    show();
    wait(ARRIVE + GLOW);
    show({ bubble: { n: 2, tone: 'calm', text: 'Provo con la leva su…', move: '' }, turn: null });
    expect(cues.bubble!.tone).toBe('calm');
    expect(wait(60_000)).toEqual([]);
  });
  it('dove c’è da pensare il richiamo arriva solo dopo un po’', () => {
    const { show, wait } = setup();
    show();
    wait(ARRIVE + GLOW);
    show({ bubble: { ...good, tone: 'bad' }, turn: { kind: 'action', at: ['hint'], late: true } });
    expect(wait(IDLE - 1)).toEqual([]);
    expect(wait(PATIENCE - IDLE + 1)).toEqual(['action forte']);
  });
  it('cambiando banco quello che doveva ancora arrivare si perde', () => {
    const { cues, show, wait } = setup();
    show();
    wait(ARRIVE + GLOW);
    show({ stars: ['Una stella'], bubble: good, turn: press });
    show({ bench: 'b', bubble: null, task: 'Un altro banco.', turn: { kind: 'tray', at: [] } });
    expect(wait(STAR + GLOW)).toEqual(['obiettivo', 'tray piano']);
    expect(cues.bubble).toBeNull();
  });
});
