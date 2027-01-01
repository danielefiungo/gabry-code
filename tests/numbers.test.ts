import { describe, expect, it } from 'vitest';
import { LEVERS, ROWS, rowKey, simulate, type Bit, type Circuit, type LeverCount } from '../src/game/circuit';
import { Game, LEVELS, levelIndex } from '../src/game/game.svelte';
import { CHAPTERS } from '../src/game/levels';
import { Layout } from '../src/scene/layout';

const start = (id: string, round = 0) => {
  const g = new Game(false);
  g.pace = 0;
  g.autoplay = false;
  g.start(levelIndex(id), round);
  return g;
};
/** Aspetta la fine della prova in corso, anche se il computer è lento. */
const tick = async (g: Game) => {
  do await new Promise((r) => setTimeout(r, 20));
  while (g.busy);
};
const wire = (g: Game, list: string) => list.split(' ').forEach((w) => g.connect(...(w.split('>') as [string, string])));
const test = async (g: Game) => {
  g.act('test');
  await tick(g);
  return g.phase === 'ok';
};
const col = (g: Game, id: string) => g.rows.map((r) => g.cell(g.columns.find((c) => c.id === id)!, r));
const JUDGES = 'A>p1:0 B>p1:1 A>p2:0 B>p2:1 p2>p3:0 C>p3:1 p1>p4:0 p3>p4:1 p4>L';

describe('tre leve', () => {
  it('le prove sono in ordine di numero, e una o due leve danno le stesse di prima', () => {
    expect(ROWS[2].map(rowKey)).toEqual(['00', '01', '10', '11']);
    for (const n of [1, 2, 3, 4] as LeverCount[]) expect(ROWS[n].map((r) => parseInt(rowKey(r), 2))).toEqual(Array.from({ length: 2 ** n }, (_, i) => i));
  });
  it('ogni leva manda la corrente al suo filo', () => {
    const c: Circuit = { parts: [], wires: LEVERS.map((t, i) => ({ from: t, to: 'L' + (i + 1) })) };
    for (const r of ROWS[4]) expect(LEVERS.map((_, i) => simulate(c, r).values['L' + (i + 1)])).toEqual(r);
  });
  it('le leve si dicono per nome, e le palline prendono le lettere dopo', () => {
    const g = start('giudici');
    expect([[0, 0, 0], [0, 1, 0], [1, 0, 1], [1, 1, 1]].map((r) => g.describe(r as Bit[]))).toEqual(['tutte le leve giù', 'solo la leva B su', 'le leve A e C su', 'tutte le leve su']);
    wire(g, JUDGES);
    expect(g.view.probes.map((p) => p.letter)).toEqual(['D', 'E', 'F']);
    g.act('slow');
    expect(g.message).toContain('la leva A dà 0, la leva B dà 0, la leva C dà 0');
  });
});

describe('le candeline', () => {
  it('si comincia dalle domande: il numero giusto si fa in un modo solo', () => {
    const g = start('torta');
    expect([g.phase, g.columns.map((c) => c.head), g.canSlow]).toEqual(['quiz', ['A', 'B', 'C', 'accese'], false]);
    g.flip(0);
    expect([g.solved, g.view.levers.map((l) => l.on), g.message]).toEqual([false, [1, 0, 0], 'Oggi qualcuno compie 5 anni. Muovi le leve e accendi 5 candeline.']);
    g.flip(2);
    expect([g.solved, g.message]).toEqual([true, 'Cinque candeline! 4 e 1 fanno 5.']);
    expect(col(g, 'out')).toEqual([0, undefined, undefined, undefined, 4, 5, undefined, undefined]);
    g.act('question');
    for (const i of [0, 1]) g.flip(i); // da 5 a 3
    expect(g.solved).toBe(true);
    g.act('question');
    g.flip(0);
    g.act('question');
    expect([g.phase, g.stars('torta'), g.page]).toEqual(['ok', [true, false], 'prove']);
  });
  it('a corrente staccata si legge il numero dalle leve', () => {
    const g = start('torta', 1);
    expect([g.asking, g.hidden, g.boxLabel, g.view.lamps.map((l) => l.value)]).toEqual([true, true, 'Tocca la prova giusta', [null, null, null]]);
    const at = (k: string) => g.cards.findIndex((c) => rowKey(c.levers) === k);
    g.choose(at('101'));
    expect([g.solved, g.message, g.cards[at('101')].count]).toEqual([false, 'Qui fa 5. Tocca un’altra prova.', 5]);
    g.choose(at('110'));
    expect([g.solved, g.cards.map((c) => c.count).sort()]).toEqual([true, [3, 5, 6]]);
    g.act('question');
    g.choose(at('100'));
    g.act('question');
    expect([g.phase, g.stars('torta')]).toEqual(['ok', [false, true]]);
  });
  it('ogni domanda ha una risposta sola tra le prove', () => {
    const l = LEVELS[levelIndex('torta')];
    if (l.kind !== 'build') throw new Error();
    for (const r of l.rounds) for (const q of r.quiz!) {
      if (q.do !== 'count') throw new Error();
      const makes = (v: Bit[]) => r.tally!.weights.reduce((n, w, i) => n + w * v[i], 0);
      expect((q.cards ?? ROWS[3].map((levers) => ({ levers }))).filter((c) => makes(c.levers) === q.count).length, q.text).toBe(1);
    }
  });
});

describe('il dado', () => {
  it('conta il numero di puntini, non quale coppia si accende', async () => {
    for (const w of ['A>p1:0 B>p1:1 A>p2:0 B>p2:1 p1>L2 p2>L3', 'A>p1:0 B>p1:1 A>p2:0 B>p2:1 p1>L3 p2>L2', 'A>p1:0 B>p1:1 A>p2:0 B>p2:1 A>L3 p1>L1 p2>L2']) {
      const g = start('dado');
      wire(g, w);
      expect(await test(g), w).toBe(true);
      expect([col(g, 'want'), col(g, 'out')]).toEqual([[0, 1, 2, 3, 4, 5, 6, 7], [0, 1, 2, 3, 4, 5, 6, 7]]);
    }
  });
  it('se il numero è sbagliato dice quanto fa e quanto deve fare', async () => {
    const g = start('dado');
    expect(await test(g)).toBe(false);
    expect(g.message).toContain('Porta un filo fin lì');
    wire(g, 'A>p1:0 B>p1:1 A>p2:0 B>p2:1 p1>L2 B>L3');
    expect(await test(g)).toBe(false);
    expect(g.message).toContain('Con solo la leva B su il dado fa 4. Deve fare 2.');
    wire(g, 'p2>L3 A>L4 C>L1'); // scambiati: la leva che vale 1 accende una coppia
    expect(await test(g)).toBe(false);
    expect(g.message).toContain('Con solo la leva C su il dado fa 2. Deve fare 1.');
  });
});

describe('i tre giudici', () => {
  it('bastano due sì, di chiunque', async () => {
    const g = start('giudici');
    wire(g, JUDGES);
    expect(await test(g)).toBe(true);
    expect(col(g, 'out')).toEqual([0, 0, 0, 1, 0, 1, 1, 1]);
  });
  it('se conta solo il terzo giudice non basta', async () => {
    const g = start('giudici');
    wire(g, JUDGES.replace('p2>p3:0', 'C>p3:0'));
    expect(await test(g)).toBe(false);
    expect(g.message).toContain('Con solo la leva C su la macchina fa 1. Deve fare 0.');
  });
});

it('con tre leve i nomi stanno su una riga, e su ogni schermo i morsetti restano staccati', () => {
  for (const l of LEVELS) if (l.kind === 'build') for (const [i, r] of l.rounds.entries()) {
    if (r.levers < 3) continue;
    expect((r.leverNames ?? []).every((n) => n.length === 1), l.id).toBe(true);
    const g = start(l.id, i), y = new Layout();
    y.view = g.view;
    for (const [aspect, phone] of [[0.72, true], [0.9, true], [1.25, true], [1.55, true], [1.15, false], [1.35, false], [1.6, false], [1.85, false]] as const) {
      y.resize(aspect, phone);
      const pins = y.pins().map((t) => y.pin(t));
      pins.forEach((a, m) => pins.slice(m + 1).forEach((b) => expect(Math.hypot(a[0] - b[0], a[1] - b[1]), `${l.id} ${aspect}`).toBeGreaterThan(0.6)));
    }
  }
});
it('i capitoli coprono tutti i livelli, uno dopo l’altro', () => {
  expect(CHAPTERS.map((c) => c.from)).toEqual([0, ...CHAPTERS.slice(0, -1).map((c) => c.to)]);
  expect(CHAPTERS.at(-1)!.to).toBe(LEVELS.length);
  expect(CHAPTERS.slice(-5).map((c) => c.name)).toEqual(['Numeri di luce', 'La macchina che somma', 'La macchina che ricorda', 'Il tempo', 'La macchina che obbedisce']);
});
