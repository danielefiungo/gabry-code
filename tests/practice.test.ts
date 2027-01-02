import { describe, expect, it } from 'vitest';
import type { Bit } from '../src/game/circuit';
import { Game, LEVELS, levelIndex } from '../src/game/game.svelte';
import { CHAPTERS, type BuildLevel, type Round } from '../src/game/levels';

// Gli esempi: una macchina già montata da guardare, e la stessa da completare.
const IDS = ['segreto', 'castello', 'compleanno', 'fermata', 'pecore', 'asciugamani', 'diario'] as const;
type Id = (typeof IDS)[number];
/** i fili che mancano: servono solo ai test */
const MISSING: Record<Id, string> = {
  segreto: 'B>p1:0 C>p1:1 A>p2:0', castello: 'B>p1:1 p1>p2:0 C>p2:1', compleanno: 'p1.u>L3 p1>p2:1 p2.u>L2 p2>L1',
  fermata: 'p1>p3:0 p2>p3:1 p3>p1:1', pecore: 'p1>p2:0 p1>L2 p2>L1', asciugamani: 'p1>p2:0 p3>p1:1 p3>p3:1', diario: 'A>p1:0 C>p1:1 p1>p2:1',
};
const roundsOf = (id: Id) => (LEVELS[levelIndex(id)] as BuildLevel).rounds;
const start = (id: Id, round = 0) => {
  const g = new Game(false, () => 0.5);
  g.pace = 0;
  g.autoplay = false;
  g.start(levelIndex(id), round);
  return g;
};
const test = async (g: Game) => {
  g.act('test');
  do await new Promise((r) => setTimeout(r, 20));
  while (g.busy);
  return g.phase === 'ok';
};
const wire = (g: Game, list: string) => list.split(' ').forEach((w) => g.connect(...(w.split('>') as [string, string])));
/** Le mosse che rispondono a una domanda: quelle che indica il gioco, aspettando quando c'è solo da guardare. */
function answer(g: Game, q: NonNullable<Round['quiz']>[number]) {
  for (let n = 0; n < 60 && !g.solved; n++) {
    if (q.do === 'touch') g.probe(q.wire);
    else if (q.do === 'cut') g.probe('p1');
    else if (!g.turn) g.beat();
    else g.flip('ABCD'.indexOf(g.turn.at[0]));
  }
  expect(g.solved, q.text).toBe(true);
}

describe('l’esempio', () => {
  it.each(IDS)('%s: si comincia dalle domande, e seguendo le mosse indicate si arriva in fondo', (id) => {
    const g = start(id), [r] = roundsOf(id);
    for (const q of r.quiz!) {
      expect([g.phase, g.task]).toEqual(['quiz', q.text]);
      answer(g, q);
      expect(g.bubble!.text).toBe(q.right);
      g.act('question');
    }
    expect([g.phase, g.hasStar(id, 0), g.hasStar(id, 1), g.bubble!.text]).toEqual(['ok', true, false, r.trick]);
    expect([g.actions[0].label, g.task]).toEqual(['Ora tocca a te', 'Fatto! Adesso completala tu.']);
    g.act('next');
    expect([g.level.id, g.round, g.phase]).toEqual([id, 1, 'try']);
  });
  it('la macchina dell’esempio fa quello che dicono le parole', () => {
    const says = (id: Id, rows: string[]) => {
      const g = start(id);
      return rows.map((r) => (g.setRow([...r].map(Number) as Bit[]), g.view.lamps.map((l) => l.value).join(''))).join(' ');
    };
    const all = Array.from({ length: 8 }, (_, i) => i.toString(2).padStart(3, '0'));
    expect(says('segreto', all)).toBe('0 0 0 0 0 1 0 0');
    expect(says('castello', all)).toBe('0 1 0 1 0 1 1 1');
    expect(says('compleanno', all)).toBe('000 001 001 010 010 011 011 100');
  });
  it('dove la macchina ricorda nel quaderno restano le ultime mosse, anche quando si muove da sola', () => {
    const g = start('pecore');
    for (let n = 0; n < 2; n++) g.flip(0);
    expect(g.strips[0].rows.map((r) => [r.head, r.cells.map((c) => c.value).join('')])).toEqual([['A', '01010'], ['dice', '00112']]);
    const h = start('asciugamani');
    h.flip(0);
    for (let n = 0; n < 12; n++) h.beat();
    expect(h.strips[0].rows.at(-1)!.cells.map((c) => c.value).join('')).toBe('0110');
  });
  it('le palline da toccare si vedono anche dove la macchina ricorda, ma solo mentre servono', () => {
    const g = start('fermata');
    expect(g.view.probes).toEqual([]);
    g.flip(0);
    g.act('question');
    expect(g.view.probes.map((p) => p.letter + p.value)).toEqual(['C1', 'D1', 'E1']);
    g.probe('p1');
    expect([g.solved, g.bubble!.tone]).toEqual([false, 'bad']);
    g.probe('p3');
    expect(g.solved).toBe(true);
  });
  it('senza la chiave il colpo non conta, e il richiamo indica la leva giusta', () => {
    const g = start('diario');
    g.flip(2); // senza cuore: non è ancora la situazione da guardare
    expect([g.solved, g.turn]).toEqual([false, { kind: 'levers', at: ['B'] }]);
    g.flip(1);
    g.press(2);
    expect(g.turn).toEqual({ kind: 'levers', at: ['C'] });
  });
});

describe('tocca a te', () => {
  it.each(IDS)('%s: con i fili che mancano funziona, e senza uno qualsiasi no', async (id) => {
    const g = start(id, 1);
    wire(g, MISSING[id]);
    expect(await test(g), g.message).toBe(true);
    expect(g.hasStar(id, 1)).toBe(true);
    for (const w of MISSING[id].split(' ')) {
      const h = start(id, 1);
      const rest = MISSING[id].split(' ').filter((x) => x !== w).join(' ');
      if (rest) wire(h, rest);
      expect(await test(h), `${id} senza ${w}`).toBe(false);
    }
  });
  it('sul banco c’è la macchina dell’esempio con dei fili in meno; dove cambia, cambia il compito', () => {
    for (const id of IDS) {
      const [a, b] = roundsOf(id), kinds = (r: Round) => r.parts.map((p) => p[0]).sort();
      expect(kinds(b), id).toEqual(kinds(a));
      expect(b.wires.length, id).toBeLessThan(a.wires.length);
      const given = new Set(a.wires.map(String));
      if (id !== 'segreto' && id !== 'castello') expect([...b.wires.map(String), ...MISSING[id].split(' ').map((w) => w.split('>').join(','))].sort(), id).toEqual([...given].sort());
    }
  });
  it('il numero di prima non apre più il forziere', async () => {
    const g = start('segreto', 1);
    wire(g, 'A>p1:0 C>p1:1 B>p2:0');
    expect(await test(g)).toBe(false);
    expect(g.message).toContain('Con le leve B e C su la macchina fa 0. Deve fare 1.');
  });
  it('l’asciugamani che non si spegne, e quello che si accende una volta sola', async () => {
    const g = start('asciugamani', 1);
    wire(g, 'p1>p2:0');
    expect(await test(g)).toBe(false);
    expect(g.message).toContain('«Aspetta un po’»: qui l’aria fa 1. Deve fare 0.');
    wire(g, 'p3>p1:1');
    expect(await test(g)).toBe(false);
    expect(g.message).toContain('«Premi un’altra volta»');
  });
  it('senza AND si scrive anche senza chiave', async () => {
    const g = start('diario', 1);
    wire(g, 'C>p2:1');
    expect(await test(g)).toBe(false);
    expect(g.message).toContain('«Preme C, ma la chiave non c’è»: qui il diario fa 1. Deve fare 0.');
  });
});

it('ogni esempio sta nel capitolo della sua idea, subito prima di chi la usa', () => {
  const at = (id: string) => levelIndex(id), chapter = (id: string) => CHAPTERS.findIndex((c) => at(id) >= c.from && at(id) < c.to);
  for (const [id, next] of [['segreto', 'dado'], ['castello', 'giudici'], ['compleanno', 'calcolatrice'], ['fermata', 'primo'], ['pecore', 'tornello'], ['asciugamani', 'biglie'], ['diario', 'finestre']])
    expect([at(next) - at(id), chapter(id)], id).toEqual([1, chapter(next)]);
});
it('CAMBIA si conosce dalle pecorelle; chi aveva già finito il tornello non lo perde', () => {
  const g = new Game(false);
  g.start(levelIndex('ponte'));
  expect(g.knows('CAMBIA')).toBe(false);
  g.save.stars.pecore = [1];
  expect(g.knows('CAMBIA')).toBe(true);
  g.save.stars = { tornello: [1] };
  expect(g.knows('CAMBIA')).toBe(true);
});
