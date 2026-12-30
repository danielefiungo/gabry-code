import { describe, expect, it } from 'vitest';
import { route, type Board, type Lead, type Track } from '../src/scene/route';

type XY = [number, number];
const board = (boxes: [number, number][] = [], leads: Lead[] = []): Board => ({
  boxes: boxes.map(([x, y]) => ({ x, y, w: 0.8, h: 0.55 })),
  pins: leads.flatMap((l) => [{ x: l.a[0], y: l.a[1], r: 0.35, dir: 1 as const }, { x: l.b[0], y: l.b[1], r: 0.35, dir: -1 as const }]),
  left: -4, right: 4, bottom: -3.5, top: 3.5, lane: 0.29, stub: 0.4,
});
const lead = (net: string, a: XY, b: XY, n = 0): Lead => ({ id: `${net}>${n}`, net, a, b });
const sides = (t: Track) => t.pts.slice(1).map((p, i) => ({ a: t.pts[i], b: p, flat: t.pts[i][1] === p[1] }));
/** quanto corrono insieme due fili */
const shared = (p: Track, q: Track) => {
  let sum = 0;
  for (const s of sides(p)) for (const t of sides(q)) {
    if (s.flat !== t.flat) continue;
    const k = s.flat ? 0 : 1, at = 1 - k;
    if (Math.abs(s.a[at] - t.a[at]) > 0.17) continue;
    sum += Math.max(0, Math.min(Math.max(s.a[k], s.b[k]), Math.max(t.a[k], t.b[k])) - Math.max(Math.min(s.a[k], s.b[k]), Math.min(t.a[k], t.b[k])));
  }
  return sum;
};

describe('fili appoggiati sulla breadboard', () => {
  it('solo angoli retti, dal morsetto giusto a quello giusto', () => {
    const l = [lead('A', [-4, 2], [2, -1])], t = route(l, board([], l)).get('A>0')!;
    expect(t.pts[0]).toEqual([-4, 2]);
    expect(t.pts[t.pts.length - 1]).toEqual([2, -1]);
    for (const s of sides(t)) expect(s.a[0] === s.b[0] || s.a[1] === s.b[1]).toBe(true);
    expect(sides(t)[0].flat && sides(t).at(-1)!.flat).toBe(true);
    expect(t.pts).toHaveLength(4);
  });
  it('gira intorno ai pezzi', () => {
    const l = [lead('A', [-4, 0], [4, 0])], t = route(l, board([[0, 0]], l)).get('A>0')!;
    for (const s of sides(t)) expect(Math.max(s.a[0], s.b[0]) > -0.8 && Math.min(s.a[0], s.b[0]) < 0.8 && Math.min(Math.abs(s.a[1]), Math.abs(s.b[1])) < 0.55).toBe(false);
  });
  it('due correnti diverse non corrono mai una sull’altra, e all’incrocio uno scavalca', () => {
    const l = [lead('A', [-4, 2], [1, -2]), lead('B', [-4, -2], [1, 2])], r = route(l, board([], l));
    expect(shared(r.get('A>0')!, r.get('B>0')!)).toBe(0);
    expect(r.get('A>0')!.hops.length + r.get('B>0')!.hops.length).toBe(1);
  });
  it('i fili dello stesso morsetto fanno un tratto insieme e non si scavalcano', () => {
    const l = [lead('A', [-4, 0], [2, 1], 0), lead('A', [-4, 0], [2, -1], 1)], r = route(l, board([], l));
    expect(shared(r.get('A>0')!, r.get('A>1')!)).toBeGreaterThan(1);
    expect([...r.values()].every((t) => !t.hops.length)).toBe(true);
  });
});
