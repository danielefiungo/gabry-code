// Un banco di prova per i circuiti da costruire davvero: parte dai buchi della breadboard e calcola tensioni e correnti, come farebbe un
// tester. I transistor seguono il modello di Ebers e Moll, LED e giunzioni la curva del diodo. Serve ai test, nel gioco non c'è.
import { copper, type Hole, type Mount } from '../src/notes/builds';

export interface Trial {
  /** i pulsanti premuti in questo momento (secondi) */
  press?: (t: number) => number[];
  seconds?: number;
  /** le pile, quanto amplificano i transistor (dritti e girati), e la tensione del LED a 8 mA */
  volts?: number; gain?: number; back?: number; led?: number;
  /** un pezzo impreciso: quanto si allontana dal valore scritto */
  ohm?: number; farad?: number;
}
export interface Reading { t: number; /** milliampere in ogni LED */ led: number[]; /** milliampere presi dalle pile */ drain: number; /** la corrente più forte in una base */ base: number; /** la tensione più alta al contrario tra base ed emettitore */ reverse: number }

const VT = 0.02585, IS = 2e-14, exp = (x: number) => Math.exp(Math.min(x, 80));
function solve(A: number[][], b: number[]) {
  const n = b.length;
  for (let c = 0; c < n; c++) {
    let r = c;
    for (let i = c + 1; i < n; i++) if (Math.abs(A[i][c]) > Math.abs(A[r][c])) r = i;
    [A[c], A[r]] = [A[r], A[c]];
    [b[c], b[r]] = [b[r], b[c]];
    for (let i = c + 1; i < n; i++) {
      const f = A[i][c] / A[c][c];
      if (!f) continue;
      for (let k = c; k < n; k++) A[i][k] -= f * A[c][k];
      b[i] -= f * b[c];
    }
  }
  for (let c = n - 1; c >= 0; c--) {
    for (let k = c + 1; k < n; k++) b[c] -= A[c][k] * b[k];
    b[c] /= A[c][c];
  }
  return b;
}
/** una giunzione non fa salti troppo lunghi, se no il calcolo non si ferma mai */
const calm = (now: number, old: number, nvt: number) => (now > 0.5 && Math.abs(now - old) > 2 * nvt ? (old > 0 ? old + nvt * Math.sign(now - old) * Math.log(1 + Math.abs(now - old) / nvt) : nvt * Math.log(Math.max(now, 1e-3) / nvt)) : now);

export function measure(mounts: Mount[], { press = () => [], seconds = 0, volts = 4.5, gain = 250, back = 5, led = 1.95, ohm = 1, farad = 1 }: Trial = {}): Reading[] {
  // ogni pezzo di rame è un nodo, e il meno delle pile è lo zero
  const of = (m: Mount, name: string) => m.legs.find(([n]) => n === name)![1], net = copper(mounts), zero = net('-');
  const index = new Map([...new Set(mounts.flatMap((m) => m.legs.map(([, h]) => net(h))))].filter((k) => k !== zero).map((k, i) => [k, i])), node = (h: Hole) => index.get(net(h)) ?? -1;
  const n = index.size, LN = 1.9 * VT, LI = 8e-3 / exp(led / LN), most = 1e-3;
  const caps = mounts.filter((m) => m.what === '100 µF').map((m) => ({ a: node(of(m, 'lunga')), b: node(of(m, 'corta')), v: 0 }));
  const junction = new Map<string, number>();
  let v = Array<number>(n).fill(0);
  const out: Reading[] = [], at = (i: number, x = v) => (i < 0 ? 0 : x[i]);

  // nel tempo si va di millesimo in millesimo. Quando un transistor scatta tutto cambia in un attimo: se il calcolo rimbalza, il passo
  // si accorcia. Ogni nodo ha un condensatorino da 10 nF verso il meno, che non conta niente ma rende lo scatto un movimento vero
  let t = 0, dt = seconds ? most : 0, before = v;
  const stray = 1e-8;
  while (t <= seconds + 1e-9) {
    const down = press(t);
    let now: Reading = { t, led: [], drain: 0, base: 0, reverse: 0 };
    let done = false;
    for (let tries = 0; tries < (dt ? 40 : 400) && !done; tries++) {
      const A = Array.from({ length: n }, () => Array<number>(n).fill(0)), b = Array<number>(n).fill(0);
      const add = (i: number, j: number, g: number) => i >= 0 && j >= 0 && (A[i][j] += g), feed = (i: number, c: number) => i >= 0 && (b[i] += c);
      const wire = (i: number, j: number, g: number) => { add(i, i, g); add(j, j, g); add(i, j, -g); add(j, i, -g); };
      for (let i = 0; i < n; i++) {
        A[i][i] += 1e-10 + (dt && stray / dt);
        if (dt) b[i] += (stray / dt) * before[i];
      }
      now = { t, led: [], drain: 0, base: 0, reverse: 0 };
      let moved = 0;
      const limit = (key: string, x: number, nvt: number) => {
        const old = junction.get(key) ?? 0, y = calm(x, old, nvt);
        junction.set(key, y);
        moved = Math.max(moved, Math.abs(y - x));
        return y;
      };
      mounts.forEach((m, k) => {
        if (m.what === 'pile') {
          const p = node('+');
          add(p, p, 2);
          feed(p, 2 * volts);
          now.drain = 2 * (volts - at(p)) * 1e3;
        } else if (m.what === 'pulsante') {
          if (down.includes(m.as!)) wire(node(of(m, '1')), node(of(m, '2')), 10);
        } else if (m.what === '330' || m.what === '10.000') wire(node(m.legs[0][1]), node(m.legs[1][1]), 1 / (Number(m.what.replace('.', '')) * ohm));
        else if (m.what === 'LED') {
          const a = node(of(m, 'lunga')), c = node(of(m, 'corta')), x = limit(k + 'd', at(a) - at(c), LN), i = LI * (exp(x / LN) - 1), g = (LI / LN) * exp(x / LN) + 1e-12;
          wire(a, c, g);
          feed(a, -(i - g * x));
          feed(c, i - g * x);
          now.led[m.as ?? 0] = i * 1e3;
        } else if (m.what === 'BC547' || m.what === 'BC557') {
          // s gira i segni del transistor dispettoso
          const s = m.what === 'BC547' ? 1 : -1, [E, B, C] = ['E', 'B', 'C'].map((x) => node(of(m, x)));
          const be = limit(k + 'e', s * (at(B) - at(E)), VT), bc = limit(k + 'c', s * (at(B) - at(C)), VT);
          const f = IS * (exp(be / VT) - 1), r = IS * (exp(bc / VT) - 1), gf = (IS / VT) * exp(be / VT) + 1e-12, gr = (IS / VT) * exp(bc / VT) + 1e-12;
          const ic = f - r * (1 + 1 / back), ib = f / gain + r / back;
          const row = (i: number, dE: number, dC: number, cur: number) => {
            add(i, B, dE + dC);
            add(i, E, -dE);
            add(i, C, -dC);
            feed(i, -s * (cur - dE * be - dC * bc));
          };
          row(C, gf, -gr * (1 + 1 / back), ic);
          row(B, gf / gain, gr / back, ib);
          row(E, -gf * (1 + 1 / gain), gr, -(ic + ib));
          now.base = Math.max(now.base, Math.abs(ib) * 1e3);
          now.reverse = Math.max(now.reverse, -s * (at(B) - at(E)));
        }
      });
      if (dt) for (const c of caps) {
        const g = (100e-6 * farad) / dt;
        wire(c.a, c.b, g);
        feed(c.a, g * c.v);
        feed(c.b, -g * c.v);
      }
      const next = solve(A, b), far = Math.max(...next.map((x, i) => Math.abs(x - v[i])));
      v = next;
      done = far < 1e-7 && moved < 1e-7;
    }
    if (!done) {
      if (dt < 1e-8) throw new Error('il calcolo non si ferma');
      dt /= 4;
      v = before;
      continue;
    }
    for (const c of caps) c.v = at(c.a) - at(c.b);
    before = v;
    out.push(now);
    if (!dt) break;
    t += dt;
    dt = Math.min(most, dt * 2);
  }
  return out;
}
