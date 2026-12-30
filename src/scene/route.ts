import type { XY } from './layout';

/** Un filo da stendere: parte da `a` verso destra e arriva in `b` da sinistra. I fili con la stessa `net` portano la stessa corrente. */
export interface Lead { id: string; net: string; a: XY; b: XY }
/** La strada di un filo: gli spigoli, e i punti dove scavalca un altro filo. */
export interface Track { pts: XY[]; hops: XY[] }
export interface Board {
  /** pezzi: centro e mezze misure */
  boxes: { x: number; y: number; w: number; h: number }[];
  /** morsetti: `dir` è il lato da cui esce il filo */
  pins: { x: number; y: number; r: number; dir: 1 | -1 }[];
  left: number; right: number; bottom: number; top: number;
  /** distanza giusta tra due fili vicini */
  lane: number;
  /** quanto si allontana un filo dal morsetto prima di girare */
  stub: number;
}

const BEND = 0.45, CROSS = 2.4, BLOCK = 30;
/** Le direzioni: destra, su, sinistra, giù. */
const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];

/** Le righe della griglia: quelle dei morsetti ci sono sempre, in mezzo se ne aggiungono altre a distanza di filo. */
function lines(fixed: number[], from: number, to: number, step: number) {
  const s = [...fixed, from, to].filter((v) => v >= from - 1e-6 && v <= to + 1e-6).sort((a, b) => a - b), out: number[] = [];
  for (const v of s) {
    const last = out[out.length - 1];
    if (last === undefined) out.push(v);
    else if (v - last > 0.004) {
      const n = Math.ceil((v - last) / step - 0.05);
      for (let i = 1; i < n; i++) out.push(last + ((v - last) * i) / n);
      out.push(v);
    }
  }
  return out;
}
const near = (list: number[], v: number) => list.reduce((b, x, i) => (Math.abs(x - v) < Math.abs(list[b] - v) ? i : b), 0);

/**
 * Stende i fili ad angolo retto, come su un circuito stampato: strade corte, poche curve, intorno ai pezzi e ai morsetti.
 * Due correnti diverse non corrono mai una sull'altra: si affiancano, o si incrociano ad angolo retto.
 */
export function route(leads: Lead[], b: Board): Map<string, Track> {
  const xs = lines(leads.flatMap((l) => [l.a[0], l.b[0], l.a[0] + b.stub, l.b[0] - b.stub, (l.a[0] + l.b[0]) / 2]), b.left, b.right, b.lane);
  const ys = lines(leads.flatMap((l) => [l.a[1], l.b[1]]), b.bottom, b.top, b.lane);
  const nx = xs.length, ny = ys.length, N = nx * ny;
  // quanto costa ogni tratto: H verso destra, V verso l'alto
  const H = new Float64Array(N), V = new Float64Array(N);
  const dist = (x0: number, x1: number, y0: number, y1: number, p: { x: number; y: number }) =>
    Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(y0 - p.y, 0, p.y - y1));
  const cost = (x0: number, x1: number, y0: number, y1: number, flat: boolean) => {
    let c = 1;
    for (const o of b.boxes) {
      const gx = Math.max(x0 - o.x - o.w, o.x - o.w - x1), gy = Math.max(y0 - o.y - o.h, o.y - o.h - y1), g = Math.max(gx, gy);
      if (g < -1e-6) c += BLOCK;
      else if (g < 0.12) c += 1;
    }
    for (const p of b.pins) {
      if (flat && Math.abs(y0 - p.y) < 1e-3 && (x0 + x1 - 2 * p.x) * p.dir > 0) continue; // il filo che esce dal suo morsetto
      const d = dist(x0, x1, y0, y1, p);
      if (d < p.r) c += 22 * (1 - d / p.r) ** 1.5;
    }
    return c;
  };
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const n = j * nx + i;
      H[n] = i < nx - 1 ? (xs[i + 1] - xs[i]) * cost(xs[i], xs[i + 1], ys[j], ys[j], true) : Infinity;
      V[n] = j < ny - 1 ? (ys[j + 1] - ys[j]) * cost(xs[i], xs[i], ys[j], ys[j + 1], false) : Infinity;
    }

  let paths = new Map<string, number[]>();
  const net = new Map(leads.map((l) => [l.id, l.net]));
  const g = new Float64Array(N * 4), from = new Int32Array(N * 4), done = new Uint8Array(N * 4);
  let spent = 0;
  const search = (l: Lead) => {
    // gli altri fili già stesi: dove passano, e dove girano
    const h = Float64Array.from(H), v = Float64Array.from(V), passH = new Uint8Array(N), passV = new Uint8Array(N), own = new Uint8Array(N);
    const mates: (() => void)[] = [];
    for (const [id, path] of paths) {
      if (id === l.id) continue;
      const mate = net.get(id) === l.net;
      for (let k = 1; k < path.length; k++) {
        const p = Math.min(path[k - 1], path[k]), flat = Math.abs(path[k] - path[k - 1]) === 1, i = p % nx, j = (p - i) / nx;
        if (mate) {
          mates.push(() => ((flat ? h : v)[p] = Math.min((flat ? h : v)[p], (flat ? xs[i + 1] - xs[i] : ys[j + 1] - ys[j]) * 0.4)));
          own[path[k - 1]] = own[path[k]] = 1;
        } else if (flat) passH[path[k - 1]] = passH[path[k]] = 1;
        else passV[path[k - 1]] = passV[path[k]] = 1;
        // affiancato va bene, troppo vicino no
        const pos = flat ? ys : xs, at = flat ? j : i, len = flat ? xs[i + 1] - xs[i] : ys[j + 1] - ys[j], step = flat ? nx : 1, e = flat ? h : v;
        for (const s of [-1, 1])
          for (let m = s < 0 ? at : at + 1; m >= 0 && m < pos.length; m += s) {
            const d = Math.abs(pos[m] - pos[at]) / (b.lane * 0.95);
            if (d >= 1) break;
            e[p + (m - at) * step] += len * (mate ? 3 : 0.5 + BLOCK * (1 - d) ** 1.5);
          }
      }
    }
    for (const m of mates) m();
    const start = near(ys, l.a[1]) * nx + near(xs, l.a[0]), end = near(ys, l.b[1]) * nx + near(xs, l.b[0]);
    g.fill(Infinity);
    done.fill(0);
    const heap = new Heap(), S = start * 4;
    g[S] = 0;
    from[S] = -1;
    heap.push(S, 0);
    let goal = -1;
    while (heap.size) {
      const s = heap.pop();
      if (done[s]) continue;
      done[s] = 1;
      const n = s >> 2, dir = s & 3;
      if (n === end) {
        goal = s;
        break;
      }
      const i = n % nx, j = (n - i) / nx;
      for (let d = 0; d < 4; d++) {
        if ((d + 2) % 4 === dir) continue;
        const ii = i + DX[d], jj = j + DY[d];
        if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) continue;
        const m = jj * nx + ii, flat = d % 2 === 0;
        let c = flat ? h[Math.min(n, m)] : v[Math.min(n, m)];
        if (d !== dir) c += n === start ? 6 : BEND;
        // si incrocia solo tirando dritto, mai girando sopra un altro filo
        const x = passH[n] || passV[n];
        if (x && n !== start) c += d !== dir || (passH[n] && passV[n]) || (flat ? passH[n] : passV[n]) ? BLOCK / 3 : own[n] ? CROSS / 2 : CROSS;
        if (m === end && d !== 0) c += 6; // si arriva da sinistra
        const t = m * 4 + d;
        if (g[s] + c < g[t]) {
          g[t] = g[s] + c;
          from[t] = s;
          heap.push(t, g[t]);
        }
      }
    }
    spent += g[goal];
    const path: number[] = [];
    for (let s = goal; s >= 0; s = from[s]) path.push(s >> 2);
    return path.reverse();
  };
  // ognuno si rifà la strada conoscendo quella degli altri; chi parte per primo conta, quindi si provano più ordini e si tiene il migliore
  const far = (l: Lead) => Math.abs(l.a[0] - l.b[0]) + Math.abs(l.a[1] - l.b[1]);
  const short = [...leads].sort((p, q) => far(p) - far(q));
  const orders = [short, [...short].reverse(), [...leads].sort((p, q) => p.a[0] - q.a[0] || q.b[1] - p.b[1]), [...leads].sort((p, q) => p.a[0] - q.a[0] || p.b[1] - q.b[1])];
  let best = paths, least = Infinity;
  for (const order of leads.length > 1 ? orders : [short]) {
    paths = new Map();
    for (let turn = 0; turn < 3; turn++) {
      spent = 0;
      for (const l of order) paths.set(l.id, search(l));
    }
    if (spent < least - 1e-6) {
      least = spent;
      best = paths;
    }
  }
  paths = best;

  const out = new Map<string, Track>();
  for (const l of leads) {
    const pts = paths.get(l.id)!.map((n): XY => [xs[n % nx], ys[Math.floor(n / nx)]]);
    out.set(l.id, { pts: pts.filter((p, i) => !i || i === pts.length - 1 || (pts[i - 1][0] - p[0]) * (p[1] - pts[i + 1][1]) !== (pts[i - 1][1] - p[1]) * (p[0] - pts[i + 1][0])), hops: [] });
  }
  // all'incrocio scavalca chi va in orizzontale: visto dall'alto il ponticello si nota
  for (const l of leads)
    for (const o of leads) {
      if (o.net === l.net) continue;
      const p = out.get(l.id)!, q = out.get(o.id)!.pts;
      for (let i = 1; i < p.pts.length; i++)
        for (let k = 1; k < q.length; k++) {
          const [a, c] = [p.pts[i - 1], p.pts[i]], [d, e] = [q[k - 1], q[k]];
          if (a[1] !== c[1] || d[0] !== e[0]) continue;
          if ((d[0] - a[0]) * (d[0] - c[0]) < -1e-6 && (a[1] - d[1]) * (a[1] - e[1]) < -1e-6 && !p.hops.some((x) => x[0] === d[0] && x[1] === a[1])) p.hops.push([d[0], a[1]]);
        }
    }
  return out;
}

/** Una coda che restituisce sempre lo stato meno costoso. */
class Heap {
  private s: number[] = [];
  private c: number[] = [];
  get size() { return this.s.length; }
  push(s: number, c: number) {
    let i = this.s.length;
    while (i) {
      const p = (i - 1) >> 1;
      if (this.c[p] <= c) break;
      this.s[i] = this.s[p];
      this.c[i] = this.c[p];
      i = p;
    }
    this.s[i] = s;
    this.c[i] = c;
  }
  pop() {
    const top = this.s[0], s = this.s.pop()!, c = this.c.pop()!, n = this.s.length;
    if (n) {
      let i = 0;
      for (;;) {
        let k = 2 * i + 1;
        if (k >= n) break;
        if (k + 1 < n && this.c[k + 1] < this.c[k]) k++;
        if (this.c[k] >= c) break;
        this.s[i] = this.s[k];
        this.c[i] = this.c[k];
        i = k;
      }
      this.s[i] = s;
      this.c[i] = c;
    }
    return top;
  }
}
