import { describe, expect, it } from 'vitest';
import { GATES, type Bit, type Gate } from '../src/game/circuit';
import { LEVELS, levelIndex } from '../src/game/game.svelte';
import { CHAPTERS } from '../src/game/levels';
import { PAGES, RECAP, opening, upTo, type Lock } from '../src/notes/pages';
import { PLANS, answer, rows, sketch, type Plan } from '../src/notes/plans';
import { SKETCHES, clock, counted } from '../src/notes/sketches';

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

const value = (bits: Bit[]) => bits.reduce<number>((n, b) => 2 * n + b, 0);
/** le mosse, con ogni colpo di pulsante aperto in due: giù e su */
const after = (id: keyof typeof PLANS, moves: Bit[][]) => answer(PLANS[id], moves[moves.length - 1], moves.slice(0, -1));

describe('le macchine dei capitoli nuovi', () => {
  it('numeri e somme', () => {
    for (const r of rows(PLANS.luci)) expect(value(answer(PLANS.luci, r))).toBe(value(r));
    for (const id of ['piu', 'tre'] as const) for (const r of rows(PLANS[id])) expect(value(answer(PLANS[id], r)), id + r).toBe(r.filter(Boolean).length);
    for (const [a, b, c, d] of rows(PLANS.calcolatrice)) expect(value(answer(PLANS.calcolatrice, [a, b, c, d]))).toBe(2 * a + b + 2 * c + d);
  });
  it('un indirizzo apre un cassetto solo', () => {
    rows(PLANS.cassetti).forEach((r, i) => expect(answer(PLANS.cassetti, r)).toEqual([0, 1, 2, 3].map((k) => (k === i ? 1 : 0))));
  });
  it('le storie finiscono come nei livelli', () => {
    const told = Object.fromEntries(PAGES.flatMap((p) => p.blocks.flatMap((b) => (b.table?.story ? [[p.id, b.table.story.map((_, i) => after(b.table!.cols[0][1], upTo(b.table!.story!, i)).join(''))]] : []))));
    expect(told).toEqual({ ricordo: ['1', '1', '0', '0'], FOTO: ['0', '1', '1', '0'], MEMORIA: ['10', '10', '11', '01'] });
  });
  it('la scatola e la macchina che c’è dentro fanno la stessa cosa', () => {
    const story = (id: string) => PAGES.find((p) => p.id === id)!.blocks.find((b) => b.table?.story)!.table!.story!;
    for (const [id, box, inside] of [['ricordo', 'ricordo', 'museo'], ['FOTO', 'foto', 'fotoDentro']] as const)
      story(id).forEach((_, i) => expect(after(box, upTo(story(id), i)), id + i).toEqual(after(inside, upTo(story(id), i))));
  });
  it('l’allarme con un filo solo non smette più', () => {
    expect([[[0]], [[1]], [[1], [0]], [[1], [0], [1], [0]]].map((m) => after('indietro', m as Bit[][])[0])).toEqual([0, 1, 1, 1]);
  });
  it('ogni colpo conta uno, e dopo il sette si torna a zero', () => {
    const taps = (n: number) => [[0], ...Array.from({ length: n }, () => [[1], [0]]).flat()] as Bit[][];
    expect(Array.from({ length: 10 }, (_, n) => value(after('tornello', taps(n))))).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 0, 1]);
    expect([0, 1, 2, 3].map((n) => after('comodino', taps(n))[0])).toEqual([0, 1, 0, 1]);
  });
  it('i disegni del tempo', () => {
    const [lever, out] = clock();
    expect(out.join('')).toBe('00' + '10'.repeat(5) + '00');
    expect(lever.join('')).toBe('00' + '1'.repeat(10) + '00');
    const [, one, two, four] = counted();
    // dopo ogni colpo, cioè negli istanti in cui il pulsante è stato lasciato
    expect([0, 1, 2, 3, 4, 5, 6, 7].map((n) => value([four[2 * n + 1], two[2 * n + 1], one[2 * n + 1]]))).toEqual([1, 2, 3, 4, 5, 6, 7, 0]);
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
  it('ogni capitolo dopo il razzo ha almeno una pagina', () => {
    const from = PAGES.flatMap((p) => (p.lock ? [levelIndex(p.lock[0])] : []));
    for (const c of CHAPTERS.slice(8)) expect(from.some((i) => i >= c.from && i < c.to), c.name).toBe(true);
  });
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
    for (const p of PAGES) for (const b of p.blocks) if (b.table) {
      const now = opening(p), last = now[now.length - 1];
      expect(last.length, p.id).toBeGreaterThanOrEqual(b.table.levers);
      if (b.table.story) expect(now, p.id).toEqual(upTo(b.table.story, p.scene!));
    }
  });
});
