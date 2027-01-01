import { describe, expect, it } from 'vitest';
import { ROWS, outsOf, partOf, rowKey, simulate, type Bit, type Circuit } from '../src/game/circuit';
import { Game, LEVELS, levelIndex } from '../src/game/game.svelte';
import { Layout } from '../src/scene/layout';

const start = (id: string, round = 0, random = Math.random) => {
  const g = new Game(false, random);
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
const BOX = 'A>p1:0 B>p1:1 p1>L1 p1.u>L2';
const THREE = 'p1.u>p2:0 C>p2:1 p1>p3:0 p2>p3:1 p2.u>L2 p3>L1';
const SUM = 'B>p1:0 D>p1:1 p1.u>L3 p1>p3:1 p3.u>L2 p4>L1';

describe('il pezzo PIÙ', () => {
  it('conta gli 1 che riceve, su due uscite', () => {
    const c: Circuit = { parts: [{ id: 'p1', type: 'PIU', x: 0, y: 0 }], wires: [{ from: 'A', to: 'p1:0' }, { from: 'B', to: 'p1:1' }, { from: 'p1', to: 'L1' }, { from: 'p1.u', to: 'L2' }] };
    expect(ROWS[2].map((r) => simulate(c, r).values).map((v) => [v.L1, v.L2])).toEqual([[0, 0], [0, 1], [0, 1], [1, 0]]);
    expect([outsOf(c.parts[0]), partOf('p1.u'), partOf('p1:1')]).toEqual([['p1', 'p1.u'], 'p1', 'p1']);
  });
  it('sul banco ha quattro morsetti, tutti in posti diversi', () => {
    const g = start('gommone'), y = new Layout();
    y.view = g.view;
    y.resize(1.5);
    const at = ['p1:0', 'p1:1', 'p1', 'p1.u'].map((t) => y.pin(t));
    expect(new Set(at.map(String)).size).toBe(4);
    expect([at[0][1] > at[1][1], at[2][1] > at[3][1], at[2][0] === at[3][0]]).toEqual([true, true, true]);
  });
  it('nel quaderno resta un segreto finché non arriva sul banco', async () => {
    const g = start('giudici');
    expect([g.knows('PIU'), g.gateLevel('PIU')]).toEqual([false, levelIndex('gommone')]);
    g.start(levelIndex('gommone'));
    expect([g.knows('PIU'), g.here('PIU'), g.knows('CONTA')]).toEqual([true, true, false]); // mentre lo si usa si deve poter leggere che cosa fa
    g.start(levelIndex('and'));
    expect([g.here('AND'), g.knows('AND'), g.knows('PIU')]).toEqual([false, false, false]); // qui il pezzo è proprio la cosa da scoprire
    g.start(levelIndex('gommone'));
    wire(g, BOX);
    expect(await test(g)).toBe(true);
    expect(g.knows('PIU')).toBe(true);
  });
});

describe('il gommone', () => {
  it('con le uscite scambiate il cartello sbaglia', async () => {
    const g = start('gommone');
    wire(g, 'A>p1:0 B>p1:1 p1>L2 p1.u>L1');
    expect(await test(g)).toBe(false);
    expect(g.message).toContain('Con solo la leva B su il cartello dice 2. Deve dire 1.');
  });
  it('conta fino a tre', async () => {
    const g = start('gommone', 1);
    wire(g, THREE);
    expect(await test(g)).toBe(true);
    expect(col(g, 'out')).toEqual([0, 1, 1, 2, 1, 2, 2, 3]);
  });
  it('ogni filo di mezzo ha la sua lettera, dopo le leve', () => {
    const g = start('gommone', 1);
    wire(g, THREE);
    expect(g.view.probes.map((p) => [p.id, p.letter])).toEqual([['p1', 'D'], ['p1.u', 'E'], ['p2', 'F']]);
    g.probe('p1.u');
    expect(g.columns.at(-3)).toEqual({ id: 'src:p1.u', head: 'filo E', sub: 'PIÙ' });
    expect(col(g, 'src:p1.u').filter((x) => x !== undefined)).toEqual([0]);
  });
  it('passo passo racconta quanti ne conta, e scopre le due uscite insieme', () => {
    const g = start('gommone', 1);
    wire(g, THREE);
    g.setRow([1, 1, 1]);
    g.act('slow');
    expect(g.view.parts[0].out).toBe(null);
    g.act('slow-next');
    expect(g.message).toBe('PIÙ riceve 1 e 1 e conta 2: si accende l’uscita con due puntini.');
    expect([g.view.parts[0].out, g.view.parts[0].outs[1], g.view.parts[1].out]).toEqual([1, 0, null]);
    g.act('slow-next');
    expect(g.message).toContain('PIÙ riceve 0 e 1 e conta 1');
  });
});

describe('la calcolatrice', () => {
  it('somma due numeri fino a 3 + 3', async () => {
    const g = start('calcolatrice');
    wire(g, SUM);
    expect(await test(g)).toBe(true);
    expect(col(g, 'out')).toEqual([0, 1, 2, 3, 1, 2, 3, 4, 2, 3, 4, 5, 3, 4, 5, 6]);
    expect([g.view.probes, g.describe([1, 0, 1, 1])]).toEqual([[], '2 + 3']);
  });
  it('se manca il riporto lo dice con il conto', async () => {
    const g = start('calcolatrice');
    wire(g, SUM.replace(' p1>p3:1', ''));
    expect(await test(g)).toBe(false);
    expect(g.message).toContain('Con 1 + 1 la calcolatrice fa 0. Deve fare 2.');
  });
});

describe('la calcolatrice matta', () => {
  const faults = (LEVELS[levelIndex('matta')] as { rounds: { faults?: [number, Bit, (0 | 1)?][] }[] }).rounds[0].faults!;
  it('all’inizio il pezzo rotto non si vede; ogni guasto sbaglia almeno un conto, e si ripara', () => {
    faults.forEach((f, i) => {
      const g = start('matta', 0, () => i / faults.length), id = 'p' + (f[0] + 1);
      const wrong = ROWS[4].filter((r) => g.result(r) !== g.wanted(r));
      expect(wrong.length, String(f)).toBeGreaterThan(0);
      g.tapPart(id);
      expect([String(f), g.phase, g.message.includes('non sbaglia')]).toEqual([String(f), 'try', true]);
      // su un conto sbagliato il pezzo rotto si riconosce sempre dalle sue cifre
      g.setRow(wrong[0]);
      g.tapPart(id);
      expect([String(f), g.phase]).toEqual([String(f), 'ok']);
      expect(col(g, 'out')).toEqual(ROWS[4].map((r) => 2 * r[0] + r[1] + 2 * r[2] + r[3]));
    });
  });
  it('un pezzo sano non viene accusato, e il gioco dice che cosa ha contato', () => {
    const g = start('matta', 0, () => 0); // il primo PIÙ non conta più due
    g.setRow([0, 1, 0, 1]);
    expect(g.turn?.kind).toBe('parts');
    g.tapPart('p2');
    expect(g.message).toContain('il pezzo PIÙ non sbaglia: riceve 0 e 0 e conta 0, come deve.');
    g.tapPart('p1');
    expect(g.message).toContain('Il pezzo PIÙ riceve 1 e 1 e contava 0. Doveva contare 2.');
    expect(g.stars('matta')).toEqual([true]);
  });
});

it('ogni numero sul banco è scritto dalle lampade con gli stessi puntini', () => {
  for (const id of ['gommone', 'calcolatrice', 'matta']) {
    const l = LEVELS[levelIndex(id)];
    if (l.kind !== 'build') throw new Error();
    for (const r of l.rounds) {
      expect(r.lamps!.map((o) => Number(o.kind.slice(4)))).toEqual(r.tally!.weights);
      ROWS[r.levers].forEach((row, k) => {
        const total = r.adds ? 2 * row[0] + row[1] + 2 * row[2] + row[3] : row.reduce((n: number, x) => n + x, 0);
        expect(r.lamps!.reduce((n, o, i) => n + o.want![k] * r.tally!.weights[i], 0), id + rowKey(row)).toBe(total);
      });
    }
  }
});
