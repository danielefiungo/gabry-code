import { describe, expect, it } from 'vitest';
import { GATES, ROWS, innerSources, outputs, signalOrder, type Circuit, type Gate } from '../src/game/circuit';
import { Game, LEVELS, levelIndex } from '../src/game/game.svelte';

const halfAdder4: Circuit = {
  parts: [
    { id: 'p1', type: 'OR', x: 0, y: 0 }, { id: 'p2', type: 'AND', x: 0, y: 1 },
    { id: 'p3', type: 'NOT', x: 0.5, y: 0.5 }, { id: 'p4', type: 'AND', x: 1, y: 0 },
  ],
  wires: [['A', 'p1:0'], ['B', 'p1:1'], ['A', 'p2:0'], ['B', 'p2:1'], ['p2', 'p3:0'], ['p1', 'p4:0'], ['p3', 'p4:1'], ['p4', 'L1'], ['p2', 'L2']].map(([from, to]) => ({ from, to })),
};

describe('simulatore', () => {
  it('rispetta le tabelle di verità', () => {
    const t = (g: Gate) => ROWS[2].map((r) => GATES[g].f(r[0], r[1])).join('');
    expect([t('AND'), t('OR'), t('NAND')]).toEqual(['0001', '0111', '1110']);
    expect([GATES.NOT.f(0, 0), GATES.NOT.f(1, 0)]).toEqual([1, 0]);
  });
  it('somma uno più uno con quattro pezzi', () => {
    expect(ROWS[2].map((r) => outputs(halfAdder4, r, ['L1', 'L2'])!.join(''))).toEqual(['00', '10', '10', '01']);
    expect(signalOrder(halfAdder4)).toEqual(['p1', 'p2', 'p3', 'p4']);
    expect(innerSources(halfAdder4)).toEqual(['p1', 'p2', 'p3']);
  });
  it('riconosce i circuiti che non si decidono', () => {
    const loop: Circuit = { parts: [{ id: 'p1', type: 'NOT', x: 0, y: 0 }], wires: [{ from: 'p1', to: 'p1:0' }, { from: 'p1', to: 'L' }] };
    expect(outputs(loop, [0], ['L'])).toBeNull();
    expect(signalOrder(loop)).toBeNull();
    // memoria: è stabile, ma il risultato dipende dal passato
    const latch: Circuit = { parts: [{ id: 'p1', type: 'OR', x: 0, y: 0 }], wires: [{ from: 'A', to: 'p1:0' }, { from: 'p1', to: 'p1:1' }, { from: 'p1', to: 'L' }] };
    expect(outputs(latch, [0], ['L'])).toBeNull();
  });
});

const game = () => {
  const g = new Game(false);
  g.pace = 0;
  return g;
};
const tick = () => new Promise((r) => setTimeout(r, 40));
const ids = (g: Game) => g.actions.map((a) => a.id);
const fillAll = (g: Game) => g.rows.forEach((r) => g.setRow(r));

describe('livelli', () => {
  it('ogni livello di scoperta si completa con tre stelle', () => {
    LEVELS.forEach((l, i) => {
      if (l.kind !== 'explore') return;
      const g = game();
      g.start(i);
      fillAll(g);
      expect(g.phase).toBe('full');
      g.act('close');
      if (l.gate !== 'FILO') g.act('ask');
      for (let n = 0; n < 3; n++) {
        expect(g.view.lamps[0].value).toBeNull(); // la risposta non trapela dalla scena
        g.act(g.result(g.levers) ? 'yes' : 'no');
        if (n < 2) g.act('ask');
      }
      expect(g.stars(l.id)).toEqual([true, true, true]);
      expect(ids(g)[0]).toBe('next');
    });
  });

  it('sbirciare il quaderno toglie solo la terza stella', () => {
    const g = game();
    g.start(levelIndex('and'));
    fillAll(g);
    g.act('close');
    g.act('ask');
    for (let n = 0; n < 3; n++) {
      if (n === 1) g.openBook();
      g.act(g.result(g.levers) ? 'yes' : 'no');
      if (n < 2) g.act('ask');
    }
    expect(g.stars('and')).toEqual([true, true, false]);
  });

  it('la scatola misteriosa non si vince tirando a caso', () => {
    for (let seed = 0; seed < 40; seed++) {
      const g = game();
      g.start(levelIndex('mistero'));
      const fits = () => (['AND', 'OR', 'NAND'] as Gate[]).filter((x) => g.rows.every((r) => !(r.join('') in g.seen) || GATES[x].f(r[0], r[1]) === g.seen[r.join('')]));
      if (fits().length > 1) {
        g.place(fits()[0]);
        expect(g.phase).toBe('try');
        g.setRow([1, 0]);
      }
      expect(fits()).toEqual([g.truth]);
      g.place(g.truth);
      expect(g.phase).toBe('right');
    }
  });

  it('la stessa scatola misteriosa non esce mai tre volte di seguito', () => {
    const g = new Game(false, () => 0.99);
    const seen: Gate[] = [];
    for (let i = 0; i < 9; i++) {
      g.start(levelIndex('mistero'));
      seen.push(g.truth);
    }
    expect(seen.some((x, i) => x === seen[i + 1] && x === seen[i + 2])).toBe(false);
  });

  it('nel livello del pezzo mancante una sola scelta è giusta', async () => {
    const i = levelIndex('manca');
    for (const [round, good] of (['NOT', 'AND', 'OR', 'NAND'] as Gate[]).entries())
      for (const gate of ['AND', 'OR', 'NOT', 'NAND'] as Gate[]) {
        const g = game();
        g.start(i, round);
        g.place(gate);
        g.act('test');
        await tick();
        expect(g.phase === 'ok', `${round} ${gate}`).toBe(gate === good);
      }
  });

  const wire = (g: Game, list: string) => list.split(' ').forEach((w) => g.connect(...(w.split('>') as [string, string])));
  it('smonta e rimonta: travestimento e doppio contrario', async () => {
    const g = game();
    g.start(levelIndex('travestito'));
    fillAll(g);
    expect(g.phase).toBe('quiz');
    g.act('choice-0');
    expect(g.solved).toBe(false);
    ['choice-1', 'question', 'choice-2', 'question'].forEach((a) => g.act(a));
    expect(g.page).toBe('trucchi');
    g.act('next');
    wire(g, 'A>p1:0 A>p1:1 p1>L');
    g.act('test');
    await tick();
    g.act('next');
    fillAll(g);
    g.probe('p1');
    ['question', 'choice-1', 'question', 'choice-0', 'question'].forEach((a) => g.act(a));
    expect(g.stars('travestito')).toEqual([true, true, true, true]);
    const c = g.columns.find((c) => c.id === 'src:p1')!;
    expect(g.rows.map((r) => g.cell(c, r))).toEqual([1, 1, 1, 0]);
  });

  it('passo passo svela un valore alla volta', () => {
    const g = game();
    g.start(levelIndex('travestito'), 2);
    g.setRow([1, 1]);
    g.act('slow');
    expect(g.view.parts.map((p) => p.out)).toEqual([null, null]);
    g.act('slow-next');
    expect(g.view.parts.map((p) => p.out)).toEqual([0, null]);
    expect(g.message).toContain('NAND riceve 1 e 1: fa 0');
    expect(g.probes).toEqual(['p1']);
    g.act('slow-next');
    expect(g.view.lamps[0].value).toBeNull();
    g.act('slow-next');
    expect(g.view.lamps[0].value).toBe(1);
  });

  it('tutto con i NAND e la luce delle scale', async () => {
    const g = game();
    g.start(levelIndex('tuttonand'));
    wire(g, 'p1>p2:0 p1>p2:1 p2>L');
    g.act('test');
    await tick();
    g.act('next');
    wire(g, 'A>p1:0 A>p1:1 B>p2:0 B>p2:1 p1>p3:0 p2>p3:1 p3>L');
    g.act('test');
    await tick();
    expect(g.stars('tuttonand')).toEqual([true, true]);
    g.start(levelIndex('scale'));
    fillAll(g);
    ['choice-1', 'question', 'choice-0', 'question', 'choice-0', 'question', 'next'].forEach((a) => g.act(a));
    wire(g, 'A>p1:0 B>p1:1 A>p2:0 B>p2:1 p1>p3:0 p2>p3:1 p3>L');
    g.act('test');
    await tick();
    expect(g.stars('scale')).toEqual([true, true, true]);
  });

  it('uno più uno: il primo tentativo dice 3, e servono due macchine per tre stelle', async () => {
    const g = game();
    g.start(levelIndex('somma'));
    g.place('OR');
    g.place('AND');
    wire(g, 'A>p1:0 B>p1:1 A>p2:0 B>p2:1 p1>L1 p2>L2');
    g.act('test');
    await tick();
    expect(g.message).toContain('dice 3. Deve dire 2');
    g.act('clear');
    (['OR', 'AND', 'NOT', 'AND'] as Gate[]).forEach((x) => g.place(x));
    wire(g, 'A>p1:0 B>p1:1 A>p2:0 B>p2:1 p2>p3:0 p1>p4:0 p3>p4:1 p4>L1 p2>L2');
    g.act('test');
    await tick();
    expect(g.stars('somma')).toEqual([true, true, false]);
    g.act('clear');
    for (let i = 0; i < 5; i++) g.place('NAND');
    wire(g, 'A>p1:0 B>p1:1 A>p2:0 p1>p2:1 p1>p3:0 B>p3:1 p2>p4:0 p3>p4:1 p1>p5:0 p1>p5:1 p4>L1 p5>L2');
    g.act('test');
    await tick();
    expect(g.stars('somma')).toEqual([true, true, true]);
    g.undo();
    expect(g.wires.length).toBe(11);
  });

  it('ogni domanda ha una risposta e ogni richiesta un indizio', () => {
    for (const l of LEVELS)
      if (l.kind === 'build') {
        expect(l.starRound.length).toBe(l.stars.length);
        for (const r of l.rounds) {
          if (r.want) expect(r.hint, r.intro).toBeTruthy();
          for (const q of r.quiz ?? []) expect(q.touch ?? q.choices[q.answer!], q.text).toBeTruthy();
        }
      }
  });
});
