import type { Layout, XY } from './layout';

export type Spot = { x: number; y: number };
const RUNS = 16, STEPS = 2000, FINALISTS = 8;

/**
 * «Riordina»: rimette i pezzi in colonne sfalsate, da sinistra verso destra, con i fili più corti e meno incroci possibile.
 * Prova tante disposizioni con una stima veloce, poi stende davvero i fili delle migliori e tiene la più pulita.
 * Guarda solo i collegamenti che ci sono: non sa se la macchina è giusta.
 */
export function tidy(l: Layout): Map<string, Spot> {
  const v = l.view, ids = v.parts.map((p) => p.id), slots = grid(l);
  if (!ids.length) return new Map();
  const spots = slots.map((q) => l.part(q)), wires = v.wires.filter((w) => !l.flagged(w));
  const pins = new Map([...new Set(wires.flatMap((w) => [w.from, w.to]))].map((t) => {
    const i = ids.indexOf(t.split(':')[0]);
    return [t, { i, at: i < 0 ? l.pin(t) : l.pin(t, [0, 0]) }];
  }));
  const ends = wires.map((w) => ({ a: pins.get(w.from)!, b: pins.get(w.to)!, net: w.from }));
  /** dove sta ogni pezzo, e quanto è ingarbugliato il risultato */
  const cost = (pos: number[]) => {
    const at = (p: { i: number; at: XY }): XY => (p.i < 0 ? p.at : [spots[pos[p.i]][0] + p.at[0], spots[pos[p.i]][1] + p.at[1]]);
    const seg = ends.map(({ a, b, net }) => ({ a: at(a), b: at(b), net }));
    let c = 0;
    for (const { a, b } of seg) {
      const dx = b[0] - a[0], dy = Math.abs(b[1] - a[1]);
      c += Math.abs(dx) + dy + (dx < 0.5 ? 3.5 + (dy < 0.6 ? 3 : 0) : 0); // un filo che torna indietro deve girare intorno
    }
    for (let i = 0; i < seg.length; i++) for (let j = 0; j < i; j++) if (seg[i].net !== seg[j].net && cross(seg[i], seg[j])) c += 4;
    return c;
  };
  // sempre la stessa sequenza: la stessa macchina si riordina sempre nello stesso modo
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const found = new Map<string, number>();
  for (let run = 0; run < RUNS; run++) {
    const order = slots.map((_, i) => ({ i, k: random() })).sort((a, b) => a.k - b.k).map((x) => x.i), pos = order.slice(0, ids.length);
    let c = cost(pos), best = c, keep = [...pos];
    for (let step = 0, heat = 6; step < STEPS; step++, heat *= 0.997) {
      const a = Math.floor(random() * ids.length), to = Math.floor(random() * slots.length), b = pos.indexOf(to), was = pos[a];
      if (a === b) continue;
      pos[a] = to;
      if (b >= 0) pos[b] = was;
      const n = cost(pos);
      if (n < c || random() < Math.exp((c - n) / heat)) {
        c = n;
        if (c < best) [best, keep] = [c, [...pos]];
      } else {
        pos[a] = was;
        if (b >= 0) pos[b] = to;
      }
    }
    found.set(keep.join(), best);
  }
  const view = l.view, shift = l.shift;
  l.shift = new Map();
  let win = new Map<string, Spot>(), least = Infinity;
  for (const [key] of [...found].sort((a, b) => a[1] - b[1]).slice(0, FINALISTS)) {
    const at = spread(key.split(',').map((i) => slots[Number(i)]));
    l.view = { ...view, parts: view.parts.map((p, i) => ({ ...p, ...at[i] })) };
    let c = 0;
    for (const t of l.tracks(view.wires).values()) c += t.hops.length * 2.5 + t.pts.reduce((n, p, i) => n + (i ? Math.abs(p[0] - t.pts[i - 1][0]) + Math.abs(p[1] - t.pts[i - 1][1]) : 0), 0);
    if (c < least) {
      least = c;
      win = new Map(ids.map((id, i) => [id, at[i]]));
    }
  }
  l.view = view;
  l.shift = shift;
  return win;
}

/** I posti: colonne sfalsate di mezza fila, così i fili passano tra un pezzo e l'altro. */
function grid(l: Layout): Spot[] {
  const [x0, y0] = l.part({ x: 0, y: 0 }), [x1, y1] = l.part({ x: 1, y: 1 }), s = l.partScale;
  const cols = Math.max(2, Math.min(4, 1 + Math.floor((x1 - x0) / (2.32 * s + 0.6))));
  const free = (rows: number) => rows * cols - Math.floor(cols / 2);
  let rows = Math.max(2, 1 + Math.floor((y0 - y1) / (1.5 * s)));
  while (free(rows) < l.view.parts.length + 2) rows++;
  const out: Spot[] = [];
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows - (c % 2); r++) out.push({ x: c / (cols - 1), y: (r + (c % 2) / 2) / (rows - 1) });
  return out;
}
/** Le file usate si distendono fino a riempire il banco, senza allontanarsi troppo. */
function spread(at: Spot[]): Spot[] {
  const ys = at.map((p) => p.y), lo = Math.min(...ys), far = Math.max(...ys) - lo;
  if (!far) return at.map((p) => ({ x: p.x, y: 0.4 }));
  const k = Math.min(1.6, 1 / far);
  return at.map((p) => ({ x: p.x, y: (p.y - lo) * k }));
}
type Line = { a: XY; b: XY };
function cross(p: Line, q: Line) {
  const side = (a: XY, b: XY, c: XY) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  return side(p.a, p.b, q.a) * side(p.a, p.b, q.b) < 0 && side(q.a, q.b, p.a) * side(q.a, q.b, p.b) < 0;
}
