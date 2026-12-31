import { describe, expect, it } from 'vitest';
import { GATES, type Bit, type Gate } from '../src/game/circuit';
import { LEVELS, levelIndex } from '../src/game/game.svelte';
import { PAGES, RECAP, type Lock } from '../src/notes/pages';
import { PLANS, answer, rows, sketch, type Plan } from '../src/notes/plans';
import { SKETCHES } from '../src/notes/sketches';

const plans = Object.entries(PLANS) as [keyof typeof PLANS, Plan][];
const column = (id: keyof typeof PLANS, k = 0) => rows(PLANS[id]).map((r) => answer(PLANS[id], r)[k]);
const truth = (g: Gate) => (GATES[g].inputs === 1 ? [[0], [1]] : [[0, 0], [0, 1], [1, 0], [1, 1]]).map(([a, b]) => GATES[g].f(a as Bit, (b ?? 0) as Bit));

describe('gli schemi del quaderno dicono il vero', () => {
  it.each([
    ['AND', ['andPonti', 'andDentro', 'andNand']],
    ['OR', ['orPonti', 'orDentro', 'orNand', 'citofono']],
    ['NOT', ['notPonti', 'notDentro', 'dispettoso', 'notNand', 'notVero']],
    ['NAND', ['nandPonti', 'nandDentro', 'nandVero']],
  ] as [Gate, (keyof typeof PLANS)[]][])('%s, in tutti i modi in cui è disegnato', (g, ids) => {
    for (const id of ids) expect(column(id), id).toEqual(truth(g));
  });
  it('gli altri', () => {
    for (const id of ['ponte', 'diodo', 'comando'] as const) expect(column(id), id).toEqual([0, 1]);
    expect([column('semaforo', 0), column('semaforo', 1)]).toEqual([[0, 1], [1, 0]]);
    expect([column('scale', 0), column('scale', 1), column('scale', 2)]).toEqual([truth('OR'), truth('NAND'), [0, 1, 1, 0]]);
    expect(rows(PLANS.somma).map((r) => { const [two, one] = answer(PLANS.somma, r); return two * 2 + one; })).toEqual([0, 1, 1, 2]);
  });
  it('nei circuiti dei computer l’uscita è attaccata alla pila oppure a terra, mai a tutte e due', () => {
    // la strada verso terra è fatta dai transistor normali in fila: è unita quando l'uscita è 0
    for (const r of rows(PLANS.nandVero)) expect(answer(PLANS.nandVero, r)[0]).toBe(r[0] && r[1] ? 0 : 1);
  });
});

describe('i disegni', () => {
  it('ogni tratto è un numero vero e sta nel foglio', () => {
    const all = [...plans.flatMap(([id, p]) => rows(p).map((r) => [id, sketch(p, r)] as const)), ...Object.entries(SKETCHES).map(([id, f]) => [id, f()] as const)];
    for (const [id, d] of all) {
      expect(d.ink.length, id).toBeGreaterThan(4);
      for (const i of d.ink) {
        const nums = 'd' in i ? (i.d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number) : [i.x, i.y];
        if ('d' in i) expect(i.d, id).not.toMatch(/NaN|Infinity/);
        nums.forEach((v, k) => {
          expect(v, id).toBeGreaterThan(-8);
          expect(v, id).toBeLessThan((k % 2 ? d.h : d.w) + 8);
        });
      }
    }
  });
  it('se si muove una leva, quello che non cambia resta fermo', () => {
    const lines = (r: Bit[]) => sketch(PLANS.orDentro, r).ink.flatMap((i) => ('d' in i ? [i.d] : []));
    const before = lines([0, 0]), after = new Set(lines([1, 0]));
    expect(before.filter((d) => after.has(d)).length).toBeGreaterThan(before.length * 0.75);
  });
  it('ogni leva dello schema si può toccare', () => {
    for (const [id, p] of plans) expect(new Set(sketch(p, rows(p)[0]).balls.map((b) => b.i)).size, id).toBe(p.levers);
  });
});

describe('le pagine', () => {
  const locks = [...PAGES.flatMap((p) => [p.lock, ...p.blocks.map((b) => b.lock)]), ...RECAP.map((r) => r.lock)].filter((l): l is Lock => !!l);
  it('ogni pagina chiusa si apre con una stella che esiste', () => {
    for (const [id, star] of locks) expect(LEVELS[levelIndex(id)]?.stars[star], id + star).toBeTruthy();
  });
  it('un riquadro non si apre prima della sua pagina', () => {
    for (const p of PAGES) for (const b of p.blocks) if (p.lock && b.lock) expect(levelIndex(b.lock[0]), p.id).toBeGreaterThanOrEqual(levelIndex(p.lock[0]));
  });
  it('sono in numero pari, per il quaderno aperto su due pagine', () => {
    expect(PAGES.length % 2).toBe(0);
    expect(new Set(PAGES.map((p) => p.id)).size).toBe(PAGES.length);
  });
  it('la riga cerchiata all’inizio c’è nella tabella', () => {
    for (const p of PAGES) for (const b of p.blocks) if (b.table) expect(p.start?.length, p.id).toBe(2);
  });
});
