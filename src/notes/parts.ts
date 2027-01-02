// I pezzi disegnati a matita. Le misure sono quelle dei fogli in plans.ts: un pezzo è largo più o meno 70.
import type { Gate, Machine } from '../game/circuit';
import { COLOR, arc, bend, rect, type P, type Pad } from './pencil';

export type Shape = Gate | 'XOR';
export const TINT: Record<Shape, string> = { AND: COLOR.coral, OR: COLOR.sky, NOT: COLOR.pink, NAND: COLOR.coral, XOR: COLOR.sky };
const LEVER = [COLOR.lilac, COLOR.green, COLOR.orange, COLOR.sky];

/** Sposta (e gira, se up: dall'alto in basso) i punti di un pezzo. right: il comando arriva da destra invece che da sinistra. */
const frame = (x: number, y: number, up = false, right = false) => (dx: number, dy: number): P => (up ? [x - (right ? -dy : dy), y + dx] : [x + dx, y + dy]);

/** I morsetti, rispetto al centro: gli stessi nomi del simulatore (0 e 1 entrano, 2 esce). */
export function port(kind: 'ponte' | 'transistor' | 'diodo' | Shape, k: 0 | 1 | 2, up = false): P {
  const at = frame(0, 0, up);
  if (kind === 'ponte') return k === 2 ? at(31, 0) : at(-31, 0);
  if (kind === 'transistor') return k === 2 ? at(36, -12) : k ? at(0, 30) : at(-36, -12);
  if (kind === 'diodo') return k === 2 ? at(34, 0) : at(-34, 0);
  if (kind === 'NOT') return k === 2 ? at(40, 0) : at(-28, 0);
  return k === 2 ? at(kind === 'NAND' ? 44 : 36, 0) : at(-33, k ? 12 : -12);
}

export function lever(p: Pad, x: number, y: number, i: number, r = 13) {
  const o = arc(x, y, r);
  p.mask(o).fill(o, LEVER[i], { o: 0.75 }).curve(o).text('ABCD'[i], x, y + 6, { s: 19, c: COLOR.pencil });
}
/** Un pulsante: la stessa pallina, sopra la sua base. */
export function button(p: Pad, x: number, y: number, i: number) {
  const base = rect(x - 16, y + 10, 32, 9);
  lever(p, x, y, i);
  p.mask(base).fill(base, COLOR.gray, { gap: 3.4, o: 0.7 }).poly(base, { w: 1.6 });
}

export function battery(p: Pad, x: number, y: number, word = true) {
  const body = rect(x - 14, y - 24, 28, 48);
  p.fill(rect(x - 14, y - 24, 28, 16), COLOR.yellow, { o: 0.8 }).fill(rect(x - 14, y - 8, 28, 32), COLOR.gray, { gap: 3.6, o: 0.55 }).poly(body);
  p.poly(rect(x - 5, y - 30, 10, 6)).line([x - 14, y - 8], [x + 14, y - 8]).text('+', x, y - 10, { s: 18, c: COLOR.pencil });
  if (word) p.text('pila', x, y + 41, { s: 15 });
}

/** la lampada, o una lucina colorata */
export function bulb(p: Pad, x: number, y: number, on: boolean, tint = COLOR.yellow) {
  const o = arc(x, y, 17, 17, 118, 422);
  if (on) {
    p.fill(arc(x, y, 16), tint, { o: 0.85 });
    for (let a = -200; a <= 20; a += 44) {
      const [c, s] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)];
      if (a > -190) p.line([x + 22 * c, y + 22 * s], [x + 30 * c, y + 30 * s], { c: tint === COLOR.yellow ? '#e0a000' : tint, w: 2.4 });
    }
  }
  p.curve(o).poly([[x - 8, y + 15], [x - 7, y + 25], [x + 7, y + 25], [x + 8, y + 15]], {}, false).line([x - 7, y + 20], [x + 7, y + 20]);
  p.poly([[x - 5, y + 13], [x - 6, y - 1], [x - 2, y - 7], [x + 2, y - 1], [x + 6, y - 7], [x + 5, y + 13]], { w: 1.2 }, false);
}

export function bell(p: Pad, x: number, y: number, on: boolean) {
  const o = [...bend([x - 17, y + 12], [x - 10, y + 4], [x - 14, y - 16], [x, y - 17]), ...bend([x, y - 17], [x + 14, y - 16], [x + 10, y + 4], [x + 17, y + 12])];
  if (on) {
    p.fill(o, COLOR.yellow, { o: 0.85 });
    for (const s of [-1, 1]) p.curve(arc(x, y, 25, 22, s < 0 ? 150 : -30, s < 0 ? 210 : 30), { c: '#e0a000', w: 2.2 });
  }
  p.curve(o).line([x - 17, y + 12], [x + 17, y + 12]).curve(arc(x, y + 16, 4)).curve(arc(x, y - 20, 3));
}

/** Il ponte con la sua manopola: lo muove una mano. */
export function bridge(p: Pad, x: number, y: number, i: number, closed: boolean, live: boolean, naughty: boolean) {
  const plate = rect(x - 38, y - 9, 76, 20), end: P = closed ? [x + 31, y] : [x + 22, y - 30];
  p.fill(plate, naughty ? COLOR.pink : COLOR.gray, { o: naughty ? 0.5 : 0.28 }).poly(plate, { w: 1.5 });
  p.wire([x - 31, y], end, live).line([x - 31, y - 2.4], [end[0], end[1] - 2.4]);
  p.dot(x - 31, y, 4).dot(x + 31, y, 4);
  if (naughty) white(p, x - 31, y, 6.5);
  lever(p, x + (closed ? 0 : -3), y - (closed ? 1 : 16), i);
}
const white = (p: Pad, x: number, y: number, r: number) => p.mask(arc(x, y, r)).curve(arc(x, y, r));

/** Il ponte senza mani: la strada passa in alto, lo stantuffo del comando arriva da sotto. */
export function transistor(p: Pad, x: number, y: number, s: { closed: boolean; live: boolean; command: boolean; naughty: boolean; up?: boolean; right?: boolean }) {
  const at = frame(x, y, s.up, s.right), body = [at(-34, -30), at(34, -30), at(34, 28), at(-34, 28)];
  p.fill(body, s.naughty ? COLOR.pink : COLOR.gray, { o: s.naughty ? 0.5 : 0.28 }).poly(body);
  p.wire(at(-36, -12), at(-20, -12), s.live || s.closed && s.live).wire(at(20, -12), at(36, -12), s.closed && s.live);
  const end = s.closed ? at(20, -12) : at(13, -27);
  p.wire(at(-20, -12), end, s.closed && s.live);
  const a = s.closed ? -14.4 : -29.4;
  p.line(at(-20, -14.4), at(s.closed ? 20 : 13, a));
  for (const dx of [-20, 20]) p.dot(...at(dx, -12), 3.6);
  // lo stantuffo spinge la lama, oppure la lascia andare
  const head = s.closed ? -8 : 4;
  p.wire(at(0, 30), at(0, head), s.command).line(at(-8, head), at(8, head), { w: 2.8 });
  if (s.naughty) white(p, ...at(0, 21), 6.5);
}

/** Il diodo com'è fuori: un cilindretto con la fascia, e la freccia disegnata sopra. */
export function diode(p: Pad, x: number, y: number, back: boolean, live: boolean, led = false) {
  const k = back ? -1 : 1, body = rect(x - 24, y - 13, 48, 26);
  p.wire([x - 34, y], [x - 24, y], live).wire([x + 24, y], [x + 34, y], live);
  if (led && live) for (const [dx, dy] of [[-16, -22], [0, -25], [16, -22]]) p.line([x + dx, y + dy], [x + dx * 1.3, y + dy - 9], { c: COLOR.red, w: 2.4 });
  p.fill(body, led ? COLOR.red : COLOR.gray, { gap: led && !live ? 7 : 3.8, o: led ? (live ? 0.8 : 0.3) : 0.55 }).poly(body);
  p.fill(rect(x + k * 16 - 3, y - 13, 6, 26), '#ffffff', { gap: 2.4, o: 1 }).line([x + k * 13, y - 13], [x + k * 13, y + 13]).line([x + k * 19, y - 13], [x + k * 19, y + 13]);
  arrow(p, x - k * 5, y, k * 22);
}
export function arrow(p: Pad, x: number, y: number, len: number, look = { c: COLOR.pencil, w: 2.4 }) {
  const e = x + len / 2, k = Math.sign(len);
  p.line([x - len / 2, y], [e, y], look).poly([[e - k * 7, y - 6], [e, y], [e - k * 7, y + 6]], look, false);
}

/** La scatola di una porta logica, della forma che ha nel gioco e negli schemi veri. */
export function gate(p: Pad, x: number, y: number, t: Shape, word = true, k = 1) {
  const q = (dx: number, dy: number): P => [x + dx * k, y + dy * k];
  let o: P[];
  if (t === 'NOT') {
    o = [q(-28, -23), q(26, 0), q(-28, 23)];
    p.fill(o, TINT[t]).poly(o);
  } else {
    if (t === 'AND' || t === 'NAND') o = [q(-33, -24), ...arc(...q(8, 0), 25 * k, 24 * k, -90, 90), q(-33, 24)];
    else {
      const back = bend(q(-36, 24), q(-24, 10), q(-24, -10), q(-36, -24));
      o = [...bend(q(-36, -24), q(0, -26), q(22, -18), q(36, 0)), ...bend(q(36, 0), q(22, 18), q(0, 26), q(-36, 24)), ...back];
      p.curve(back);
      if (t === 'XOR') p.curve(back.map(([a, b]): P => [a - 8 * k, b]));
    }
    p.fill(o, TINT[t]);
    if (t === 'AND' || t === 'NAND') p.line(q(-33, -24), q(-33, 24)).curve(o);
    else p.curve(o.slice(0, 13)).curve(o.slice(13, 26));
  }
  if (t === 'NOT' || t === 'NAND') white(p, ...q(t === 'NOT' ? 33 : 38.5, 0), 5.5 * k);
  if (word) p.text(t, ...q(t === 'NOT' ? -11 : t === 'NAND' ? -3 : -2, t === 'NOT' ? 5 : 6), { s: (t === 'NOT' ? 14 : 18) * Math.min(k, 1.35), c: COLOR.pencil });
}

export function ground(p: Pad, x: number, y: number) {
  for (const i of [0, 1, 2]) p.line([x - 15 + i * 5, y + i * 6], [x + 15 - i * 5, y + i * 6], { w: 2.2 });
}

/** Una lettera su un filo di mezzo, come le palline del gioco. */
export function tag(p: Pad, x: number, y: number, t: string) {
  p.mask(arc(x, y, 10)).curve(arc(x, y, 10), { w: 1.5 }).text(t, x, y + 5, { s: 15, c: COLOR.pencil });
}

// ---------- le macchine chiuse in una scatola ----------
type Mark = (p: Pad, x: number, y: number) => void;
const dots = (n: 1 | 2 | 4): Mark => (p, x, y) => (n === 1 ? [[0, 0]] : n === 2 ? [[-3.5, 0], [3.5, 0]] : [[-3.5, -3.5], [3.5, -3.5], [-3.5, 3.5], [3.5, 3.5]]).forEach(([a, b]) => p.spot(x + a, y + b));
const pencil: Mark = (p, x, y) => p.poly([[x - 6, y + 6], [x - 4, y + 1], [x + 4, y - 7], [x + 7, y - 4], [x - 1, y + 4]], { w: 1.3 });
const rubber: Mark = (p, x, y) => {
  const o: P[] = [[x - 7, y + 5], [x - 2, y - 5], [x + 8, y - 5], [x + 3, y + 5]];
  p.mask(o).poly(o, { w: 1.3 });
};
const eye: Mark = (p, x, y) => p.curve(arc(x, y, 7, 4.6), { w: 1.3 }).dot(x, y, 2);
const click: Mark = (p, x, y) => p.line([x, y - 7], [x, y + 1], { w: 1.6 }).poly([[x - 4, y - 3], [x, y + 1], [x + 4, y - 3]], { w: 1.6 }, false).line([x - 6, y + 5], [x + 6, y + 5], { w: 1.6 });
/** I segni sono gli stessi che ha la scatola nel gioco: la matita scrive, la gomma cancella, i puntini dicono quanto vale un filo. */
const BOXES: Record<Machine, { name: string; tint: string; w: number; h: number; ins: (Mark | null)[]; outs: (Mark | null)[] }> = {
  PIU: { name: 'PIÙ', tint: COLOR.lilac, w: 36, h: 27, ins: [null, null], outs: [dots(2), dots(1)] },
  RICORDO: { name: 'RICORDO', tint: '#c4567f', w: 42, h: 27, ins: [pencil, rubber], outs: [null] },
  FOTO: { name: 'FOTO', tint: '#6d83b5', w: 36, h: 27, ins: [eye, click], outs: [null] },
  CAMBIA: { name: 'CAMBIA', tint: '#4fb38a', w: 38, h: 23, ins: [click], outs: [null] },
  OROLOGIO: { name: 'OROLOGIO', tint: COLOR.orange, w: 38, h: 23, ins: [null], outs: [null] },
  CONTA: { name: 'CONTA', tint: '#7c8cf0', w: 42, h: 38, ins: [click, rubber], outs: [dots(4), dots(2), dots(1)] },
  MEMORIA: { name: 'MEMORIA', tint: '#5b95d6', w: 42, h: 50, ins: [null, null, null, null], outs: [null] },
  CASSETTI: { name: 'CASSETTI', tint: '#c08a4e', w: 48, h: 38, ins: [dots(4), dots(2), dots(1)], outs: [null, null, null] },
};
const row = (many: number, k: number) => (k - (many - 1) / 2) * 24;
/** I morsetti di una scatola: k è l'ingresso, oppure l'uscita contando dall'alto. */
export const slot = (t: Machine, k: number, out = false): P => {
  const b = BOXES[t];
  return out ? [b.w, row(b.outs.length, k)] : [-b.w, row(b.ins.length, k)];
};
export function box(p: Pad, x: number, y: number, t: Machine) {
  const { name, tint, w, h, ins, outs } = BOXES[t], o = rect(x - w, y - h, 2 * w, 2 * h), left = ins.some(Boolean), right = outs.some(Boolean);
  p.mask(o).fill(o, tint, { o: 0.5 }).poly(o);
  ins.forEach((m, k) => m?.(p, x - w + 12, y + row(ins.length, k)));
  outs.forEach((m, k) => m?.(p, x + w - 10, y + row(outs.length, k)));
  // tra due file di segni il nome è stretto
  p.text(name, x + (left ? (right ? 2.5 : 8.5) : right ? -6 : 0), y + 5.5, { s: name.length < 5 ? 18 : left ? (right ? 14.5 : 15.5) : 16, c: COLOR.pencil });
}
