// La matita del quaderno: linee un po' storte, ripassate due volte, e pastelli a zig-zag. Dà solo tratti SVG, niente filtri:
// così la stampa e il PDF restano nitidi. Ogni tratto trema sempre nello stesso modo: se cambia una leva il resto del disegno sta fermo.

export type P = [number, number];
export type Ink =
  /** un tratto; con w = 0 è una macchia piena, del colore della carta */
  | { d: string; c: string; w: number; o: number }
  | { t: string; x: number; y: number; s: number; c: string; a: 'start' | 'middle' | 'end' };

export const COLOR = {
  pencil: '#4a4550', pen: '#26418f', red: '#d8452f', yellow: '#ffc81f', lilac: '#a47fe6', green: '#5fc184', pink: '#f48fb1', coral: '#f0643f', sky: '#4fb0e6', orange: '#f3953f', gray: '#8d8893', paper: '#fffdf6',
};

/** Numeri a caso ma sempre gli stessi, a partire da una scritta. */
function dice(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const n = (v: number) => String(Math.round(v * 10) / 10);
const dist = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Punti a distanza regolare lungo una spezzata. */
function spaced(pts: P[], step: number): P[] {
  const out: P[] = [pts[0]];
  let left = step;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], l = dist(a, b);
    let at = left;
    for (; at < l; at += step) out.push([a[0] + ((b[0] - a[0]) * at) / l, a[1] + ((b[1] - a[1]) * at) / l]);
    left = at - l;
  }
  if (dist(out[out.length - 1], pts[pts.length - 1]) < step * 0.4 && out.length > 1) out.pop();
  out.push(pts[pts.length - 1]);
  return out;
}

/** Una mano che non va proprio dritta. */
function shaky(pts: P[], seed: string, amp: number): string {
  const r = dice(seed), a = r() * 6.3, b = r() * 6.3, c = r() * 6.3, e = r() * 6.3;
  const long = pts.reduce((l, p, i) => (i ? l + dist(pts[i - 1], p) : 0), 0), round = pts.length > 2;
  amp *= Math.min(1, long / 60); // le cose piccole tremano meno, se no non si riconoscono
  const q = spaced(pts, round ? Math.min(13, long / 9) : 13).map(([x, y], i): P => [
    x + amp * (0.6 * Math.sin(i * 0.9 + a) + 0.7 * Math.sin(i * 0.33 + b)),
    y + amp * (0.6 * Math.sin(i * 0.8 + c) + 0.7 * Math.sin(i * 0.29 + e)),
  ]);
  let d = `M${n(q[0][0])} ${n(q[0][1])}`;
  for (let i = 1; i < q.length - 1; i++) d += `Q${n(q[i][0])} ${n(q[i][1])} ${n((q[i][0] + q[i + 1][0]) / 2)} ${n((q[i][1] + q[i + 1][1]) / 2)}`;
  const z = q[q.length - 1];
  return d + `L${n(z[0])} ${n(z[1])}`;
}

export const arc = (x: number, y: number, rx: number, ry = rx, from = 0, to = 360): P[] => {
  const k = Math.max(6, Math.ceil((Math.abs(to - from) * Math.max(rx, ry)) / 340));
  return Array.from({ length: k + 1 }, (_, i): P => {
    const a = ((from + ((to - from) * i) / k) * Math.PI) / 180;
    return [x + rx * Math.cos(a), y + ry * Math.sin(a)];
  });
};
export const bend = (a: P, b: P, c: P, d: P): P[] =>
  Array.from({ length: 13 }, (_, i): P => {
    const t = i / 12, u = 1 - t;
    return [0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]) as P;
  });
export const rect = (x: number, y: number, w: number, h: number): P[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

interface Look { c?: string; w?: number }

/** Il foglio su cui si disegna. */
export class Pad {
  ink: Ink[] = [];

  /** un tratto solo, dritto o curvo */
  curve(pts: P[], { c = COLOR.pencil, w = 1.9 }: Look = {}) {
    const seed = pts[0].map(n) + '|' + pts[pts.length - 1].map(n) + pts.length;
    this.ink.push({ d: shaky(pts, seed, 0.75), c, w, o: 0.95 }, { d: shaky(pts, seed + 'bis', 1.15), c, w: w * 0.6, o: 0.45 });
    return this;
  }
  line(a: P, b: P, look?: Look) {
    return this.curve([a, b], look);
  }
  /** una figura con gli angoli: ogni lato è un tratto a sé, e sporge un pochino */
  poly(pts: P[], look?: Look, closed = true) {
    pts.forEach((a, i) => {
      if (i === pts.length - 1 && !closed) return;
      const b = pts[(i + 1) % pts.length], k = 1.4 / (dist(a, b) || 1);
      this.line([a[0] - (b[0] - a[0]) * k, a[1] - (b[1] - a[1]) * k], [b[0] + (b[0] - a[0]) * k, b[1] + (b[1] - a[1]) * k], look);
    });
    return this;
  }
  /** pastello: avanti e indietro dentro la figura */
  fill(pts: P[], c: string, { gap = 4.4, w = 3.4, o = 0.62, lean = -0.75 } = {}) {
    const cos = Math.cos(lean), sin = Math.sin(lean), r = dice(c + pts[0].map(n) + pts.length);
    const turned = pts.map(([x, y]): P => [x * cos + y * sin, y * cos - x * sin]);
    const ys = turned.map((p) => p[1]), top = Math.min(...ys), end = Math.max(...ys);
    let d = '', flip = false;
    for (let y = top + gap * 0.6; y < end - gap * 0.2; y += gap * (0.85 + r() * 0.3)) {
      const cuts = turned.flatMap((a, i) => {
        const b = turned[(i + 1) % turned.length];
        return a[1] <= y !== b[1] <= y ? [a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0])] : [];
      }).sort((a, b) => a - b);
      if (cuts.length < 2) continue;
      const row = [cuts[0] + 1 + r() * 1.5, cuts[cuts.length - 1] - 1 - r() * 1.5];
      if (row[1] <= row[0]) continue;
      if (flip) row.reverse();
      for (const x of row) d += `${d ? 'L' : 'M'}${n(x * cos - y * sin)} ${n(x * sin + y * cos)}`;
      flip = !flip;
    }
    if (d) this.ink.push({ d, c, w, o });
    return this;
  }
  /** cancella con la gomma quello che c'è sotto */
  mask(pts: P[]) {
    this.ink.push({ d: 'M' + pts.map((q) => q.map(n).join(' ')).join('L') + 'Z', c: COLOR.paper, w: 0, o: 1 });
    return this;
  }
  text(t: string, x: number, y: number, { s = 17, c = COLOR.pen, a = 'middle' as 'start' | 'middle' | 'end' } = {}) {
    this.ink.push({ t, x, y, s, c, a });
    return this;
  }
  /** un pezzo di filo: se c'è corrente è ripassato con l'evidenziatore */
  wire(a: P, b: P, on: boolean) {
    if (on) this.ink.push({ d: shaky([a, b], 'giallo' + a.map(n) + b.map(n), 0.7), c: COLOR.yellow, w: 8.5, o: 0.75 });
    return this.line(a, b, { w: 2.1 });
  }
  /** un puntino tondo, piccolo */
  spot(x: number, y: number, r = 2.3) {
    this.ink.push({ d: `M${n(x)} ${n(y)}L${n(x + 0.1)} ${n(y)}`, c: COLOR.pencil, w: r * 2, o: 1 });
    return this;
  }
  dot(x: number, y: number, r = 2.6) {
    this.ink.push({ d: `M${n(x - r / 2)} ${n(y)}L${n(x + r / 2)} ${n(y)}`, c: COLOR.pencil, w: r * 2, o: 1 });
    return this;
  }
}
