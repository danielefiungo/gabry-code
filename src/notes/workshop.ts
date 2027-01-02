// I circuiti da costruire davvero, disegnati: la spesa, lo schema e la breadboard. I buchi stanno in builds.ts.
import * as draw from './parts';
import { BUILDS, copper, places, type BuildId, type Hole, type Mount, type What } from './builds';
import { COLOR, Pad, arc, bend, rect, type P } from './pencil';

/** Quello che serve per disegnare un circuito vero: quali pulsanti sono premuti, quali LED sono accesi. */
export interface Real { down: boolean[]; lit: boolean[] }
export type Ball = { x: number; y: number; i: number; flat?: boolean };

const BROWN = '#8a5a34', GOLD = '#c9a227', SAND = '#ecd9ae', BLACK = '#3a3640';
const word = { s: 16 };

/** Una resistenza, con le sue fasce; a e b sono le punte delle gambe. */
function resistor(p: Pad, a: P, b: P, bands: string[], size = 1) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u: P = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], m: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const at = (k: number, s: number): P => [m[0] + u[0] * k * size - u[1] * s * size, m[1] + u[1] * k * size + u[0] * s * size], body = [at(-24, -8), at(24, -8), at(24, 8), at(-24, 8)];
  p.line(a, b, { w: 2.4 }).mask(body).fill(body, SAND, { gap: 3, w: 3.4, o: 0.9 });
  // le prime tre fasce stanno vicine, quella d'oro è più lontana: si legge da lì
  bands.forEach((c, i) => p.line(at([-17, -9, -1, 15][i], -7), at([-17, -9, -1, 15][i], 7), { c, w: 4.6 * size }));
  p.poly(body, { w: 1.6 });
}
export const BANDS = { '330': [COLOR.orange, COLOR.orange, BROWN, GOLD], '10.000': [BROWN, BLACK, COLOR.orange, GOLD] };

/** Il LED visto di lato, in piedi (a è la gamba a sinistra) oppure sdraiato con le gambe a sinistra (a è quella in alto). */
function led(p: Pad, x: number, y: number, on: boolean, { lying = false, a, b }: { lying?: boolean; a?: P; b?: P } = {}) {
  const at = (dx: number, dy: number): P => (lying ? [x - dy, y + dx] : [x + dx, y + dy]);
  const round = arc(0, -6, 13, 14, 180, 360).map(([dx, dy]) => at(dx, dy)), dome = [...round, at(13, 12), at(-13, 12)];
  // le gambe: prima scendono dritte, poi si aprono fino al loro posto
  p.poly([at(-6, 17), at(-6, 24), a ?? at(-6, 38)], { w: 2.4 }, false).poly([at(6, 17), at(6, 24), b ?? at(6, 30)], { w: 2.4 }, false);
  p.mask(dome).fill(dome, COLOR.red, { gap: on ? 3.6 : 6, o: on ? 0.85 : 0.35 }).curve(round).line(at(-13, -6), at(-13, 12)).line(at(13, -6), at(13, 12));
  const rim = [at(-17, 12), at(17, 12), at(17, 17), at(-17, 17)];
  p.mask(rim).poly(rim, { w: 1.6 });
  if (on) rays(p, ...at(0, -5), 21, 29, [-160, -120, -90, -60, -20].map((d) => d + (lying ? 90 : 0)));
}
function rays(p: Pad, x: number, y: number, from: number, to: number, angles: number[]) {
  for (const a of angles) {
    const [c, s] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)];
    p.line([x + from * c, y + from * s], [x + to * c, y + to * s], { c: COLOR.red, w: 2.4 });
  }
}
/** Tre pile in fila. */
function cells(p: Pad, x: number, y: number) {
  const o = rect(x - 24, y - 27, 48, 54);
  p.mask(o).poly(o, { w: 1.6 });
  for (const i of [-1, 0, 1]) p.fill(rect(x - 21, y + i * 17 - 7, 12, 14), COLOR.yellow, { gap: 3.4, o: 0.85 }).fill(rect(x - 9, y + i * 17 - 7, 30, 14), COLOR.gray, { gap: 3.4, o: 0.55 }).poly(rect(x - 21, y + i * 17 - 7, 42, 14), { w: 1.4 });
}
/** Un condensatore sdraiato, con la gamba lunga verso a; la striscia chiara sta dalla parte della corta. */
function can(p: Pad, x: number, y: number, k = 1, size = 1) {
  const at = (dx: number, dy: number): P => [x + dx * k * size, y + dy * size], body = [at(-22, -13), at(22, -13), at(22, 13), at(-22, 13)], stripe = [at(10, -13), at(18, -13), at(18, 13), at(10, 13)];
  p.mask(body).fill(body, COLOR.sky, { gap: 3.2, o: 0.85 }).mask(stripe).line(at(10, -13), at(10, 13), { w: 1.4 }).line(at(18, -13), at(18, 13), { w: 1.4 }).line(at(14, -5), at(14, 5), { w: 2.2 }).poly(body);
}

// ---------- la spesa ----------
const GOODS: Record<Exclude<What, 'filo'>, { says: [string, string, ...string[]]; draw: (p: Pad, x: number, y: number) => void }> = {
  pile: { says: ['3 pile stilo', 'nel portapile'], draw: (p, x, y) => cells(p, x, y) },
  BC557: { says: ['transistor', 'BC557'], draw: (p, x, y) => chip(p, x, y, 'BC557') },
  BC547: { says: ['transistor', 'BC547'], draw: (p, x, y) => chip(p, x, y, 'BC547') },
  LED: { says: ['LED rosso', ''], draw: (p, x, y) => led(p, x, y - 8, false) },
  pulsante: {
    says: ['pulsante', 'a quattro gambe'],
    draw: (p, x, y) => {
      push(p, x, y, false);
      for (const dx of [-18, 18]) for (const k of [-1, 1]) p.line([x + dx, y + k * 17], [x + dx, y + k * 24], { w: 2.4 });
    },
  },
  '330': { says: ['330 ohm', 'arancione', 'arancione', 'marrone'], draw: (p, x, y) => resistor(p, [x - 34, y], [x + 34, y], BANDS['330']) },
  '10.000': { says: ['10.000 ohm', 'marrone', 'nero', 'arancione'], draw: (p, x, y) => resistor(p, [x - 34, y], [x + 34, y], BANDS['10.000']) },
  '100 µF': {
    says: ['condensatore', '100 µF'],
    draw: (p, x, y) => {
      p.poly([[x - 22, y - 5], [x - 40, y - 5]], { w: 2.4 }, false).poly([[x - 22, y + 6], [x - 32, y + 6]], { w: 2.4 }, false);
      can(p, x, y);
    },
  },
};
function chip(p: Pad, x: number, y: number, name: string) {
  const body = rect(x - 17, y - 26, 34, 30);
  for (const k of [-1, 0, 1]) p.poly([[x + k * 9, y + 4], [x + k * 9, y + 10], [x + k * 12, y + 30]], { w: 2.4 }, false);
  p.fill(body, COLOR.gray, { gap: 3.2, o: 0.75 }).poly(body).text(name, x, y - 6, { s: 12.5, c: COLOR.pencil });
}
/** La spesa, in file da tante colonne: con quanti ne servono, se ne serve più di uno. */
export const shopping = (columns: number, ...rows: [What, number?][][]) => (p: Pad) => rows.forEach((row, r) => row.forEach(([what, many = 1], i) => {
  const x = 52 + (i + (columns - row.length) / 2) * 98, y = 38 + r * 113, { says, draw: art } = GOODS[what as Exclude<What, 'filo'>];
  art(p, x, y);
  if (many > 1) p.text(`${many} ×`, x - 48, y - 17, { s: 19, c: COLOR.red, a: 'start' });
  // le fasce si leggono una per riga
  says.forEach((t, k) => p.text(t, x, y + (what === 'pulsante' ? 43 : what === 'pile' || what === 'LED' || what.startsWith('BC') ? 50 : 27) + k * 16.5, word));
}));
/** Il pulsante visto da sopra. */
function push(p: Pad, x: number, y: number, pressed: boolean) {
  const o = rect(x - 24, y - 17, 48, 34);
  p.mask(o).fill(o, COLOR.gray, { gap: 3.8, o: 0.5 }).poly(o);
  draw.lever(p, x, y, 0, pressed ? 10 : 12);
}

// ---------- lo schema ----------
/** Il giro intero della corrente: dal più della pila, attraverso transistor, resistenza e LED, e di nuovo alla pila. */
export function notOnPaper(p: Pad, { down: [pressed], lit: [lit] }: Real): Ball[] {
  const [pile, a, cmd, road] = [34, 100, 134, 204], top = 26, mid = 82, low = 240;
  p.wire([pile, 100], [pile, top], true).wire([pile, top], [a, top], true).wire([a, top], [road, top], lit).wire([road, top], [road, 46], lit);
  p.wire([a, top], [a, mid - 13], true).wire([a + 13, mid], [cmd, mid], pressed).wire([cmd, mid], [162, mid], pressed);
  p.wire([cmd, mid], [cmd, 128], pressed).wire([cmd, 196], [cmd, low], pressed);
  p.wire([road, 118], [road, 128], lit).wire([road, 184], [road, 194], lit).wire([road, 194], [226, 194], lit);
  p.wire([226, 206], [216, 206], lit).wire([216, 206], [216, low], lit).wire([216, low], [cmd, low], lit).wire([cmd, low], [pile, low], lit || pressed).wire([pile, low], [pile, 154], lit || pressed);
  p.dot(a, top, 3.4).dot(cmd, mid, 3.4).dot(cmd, low, 3.4);
  draw.battery(p, pile, 130, false);
  p.text('3 pile', 72, 146, { s: 15 });
  draw.transistor(p, 192, mid, { closed: !pressed, live: true, command: pressed, naughty: true, up: true });
  p.text('BC557', 252, 86, { s: 15 });
  resistor(p, [road, 126], [road, 186], BANDS['330']);
  p.text('330', 218, 160, { s: 15, a: 'start' });
  resistor(p, [cmd, 126], [cmd, 198], BANDS['10.000']);
  p.text('10.000', 148, 166, { s: 15, a: 'start' });
  led(p, 262, 200, lit, { lying: true, a: [226, 194], b: [226, 206] });
  p.text('LED', 248, 178, { s: 15 });
  draw.button(p, a, mid, 0);
  p.text(pressed ? 'premuto' : 'libero', 92, 118, { s: 15 });
  return [{ x: a, y: mid, i: 0 }];
}

/** Un pezzo di strada con la resistenza sopra. */
function ohm(p: Pad, a: P, b: P, value: '330' | '10.000', label: P, side: 'start' | 'middle' | 'end' = 'start') {
  resistor(p, a, b, BANDS[value], 0.92);
  p.text(value, ...label, { s: 15, a: side });
}
/** Un filo che gira: acceso o spento tutto insieme. */
const road = (p: Pad, on: boolean, ...pts: P[]) => pts.slice(1).forEach((b, i) => p.wire(pts[i], b, on));
/** Il LED sdraiato di fianco alla strada: la corrente entra in alto (a) ed esce in basso. */
function lamp(p: Pad, x: number, y: number, on: boolean, name = 'LED') {
  led(p, x + 36, y + 6, on, { lying: true, a: [x, y], b: [x, y + 12] });
  p.text(name, x + 30, y - 16, { s: 15 });
}
function pack(p: Pad, x: number, y: number) {
  draw.battery(p, x, y, false);
  p.text('3 pile', x + 38, y + 16, { s: 15 });
}
const PALE = { s: 15, c: COLOR.gray };

/** Due pulsanti uno dopo l'altro. */
export function andOnPaper(p: Pad, { down: [a, b], lit: [lit] }: Real): Ball[] {
  const top = 46, low = 190, x = 236;
  road(p, true, [30, 82], [30, top], [65, top]);
  road(p, a, [127, top], [147, top]);
  road(p, lit, [209, top], [x, top], [x, 64]);
  road(p, lit, [x, 124], [x, 140], [256, 140]);
  road(p, lit, [256, 152], [248, 152], [248, low], [30, low], [30, 136]);
  pack(p, 30, 112);
  ohm(p, [x, 62], [x, 126], '330', [x + 14, 98]);
  lamp(p, 256, 140, lit);
  return [hand(p, 96, top, 0, a, true), hand(p, 178, top, 1, b, a)];
}
/** Due pulsanti affiancati: due strade che si ritrovano. */
export function orOnPaper(p: Pad, { down: [a, b], lit: [lit] }: Real): Ball[] {
  const top = 46, low = 190, x = 236;
  road(p, true, [30, 82], [30, top], [105, top]);
  road(p, true, [84, top], [84, 120], [105, 120]);
  road(p, a, [167, top], [196, top]);
  road(p, b, [167, 120], [196, 120], [196, top]);
  road(p, lit, [196, top], [x, top], [x, 64]);
  road(p, lit, [x, 124], [x, 140], [256, 140]);
  road(p, lit, [256, 152], [248, 152], [248, low], [30, low], [30, 136]);
  p.dot(84, top, 3.4).dot(196, top, 3.4);
  draw.battery(p, 30, 112, false);
  p.text('3 pile', 68, 148, { s: 15 });
  ohm(p, [x, 62], [x, 126], '330', [x + 14, 98]);
  lamp(p, 256, 140, lit);
  return [hand(p, 136, top, 0, a, true), hand(p, 136, 120, 1, b, true)];
}
/** Il pulsante disegnato come il ponte del gioco. */
function hand(p: Pad, x: number, y: number, i: number, closed: boolean, fed: boolean): Ball {
  draw.bridge(p, x, y, i, closed, closed && fed, false);
  return { x: x - (closed ? 0 : 3), y: y - (closed ? 1 : 16), i };
}
/** Un comando: il pulsante lo accende, la resistenza lo riporta a zero. k: da che parte sta il transistor. */
function order(p: Pad, x: number, k: 1 | -1, [top, mid, low]: number[], i: number, on: boolean): Ball {
  const b = x - 34 * k;
  road(p, true, [b, top], [b, mid - 13]);
  road(p, on, [b + 13 * k, mid], [x + 28 * k, mid]);
  road(p, on, [x, mid], [x, 126]);
  road(p, on, [x, 190], [x, low]);
  ohm(p, [x, 124], [x, 192], '10.000', [x + 13 * k, 162], k > 0 ? 'start' : 'end');
  p.dot(x, mid, 3.4).dot(x, low, 3.4);
  draw.button(p, b, mid, i);
  return { x: b, y: mid, i };
}
/** Due transistor dispettosi affiancati, ognuno con il suo pulsante. */
export function nandOnPaper(p: Pad, { down: [a, b], lit: [lit] }: Real): Ball[] {
  const H = [12, 68, 222], [top, mid, low] = H, [x1, x2, m] = [196, 290, 243];
  road(p, true, [30, 98], [30, top], [394, top]);
  for (const x of [x1, x2]) road(p, true, [x, top], [x, 32]);
  road(p, !a, [x1, 104], [x1, 113], [m, 113]);
  road(p, !b, [x2, 104], [x2, 113], [m, 113]);
  road(p, lit, [m, 113], [m, 124]);
  road(p, lit, [m, 176], [m, 189], [262, 189]);
  road(p, lit, [262, 201], [254, 201], [254, low]);
  // il ritorno alle pile: passa anche la poca corrente dei comandi
  road(p, b, [360, low], [254, low]);
  road(p, lit || b, [254, low], [126, low]);
  road(p, lit || a || b, [126, low], [30, low], [30, 152]);
  const balls = [order(p, 126, 1, H, 0, a), order(p, 360, -1, H, 1, b)];
  for (const x of [x1, x2]) p.dot(x, top, 3.4);
  p.dot(92, top, 3.4).dot(m, 113, 3.4).dot(254, low, 3.4);
  pack(p, 30, 128);
  draw.transistor(p, x1 - 12, mid, { closed: !a, live: true, command: a, naughty: true, up: true });
  draw.transistor(p, x2 + 12, mid, { closed: !b, live: true, command: b, naughty: true, up: true, right: true });
  p.text('due', m, 58, { s: 15 }).text('BC557', m, 75, { s: 15 });
  ohm(p, [m, 120], [m, 180], '330', [m - 13, 156], 'end');
  lamp(p, 262, 189, lit);
  return balls;
}
/** Due NOT in fila, e una resistenza che riporta indietro quello che esce. */
export function alarmOnPaper(p: Pad, { down: [, b], lit: [lit] }: Real): Ball[] {
  const top = 16, low = 252, x = lit && !b, w = !x, [l, r, mid, node] = [214, 300, 84, 194];
  road(p, true, [30, 110], [30, top], [352, top], [352, 71]);
  road(p, true, [l, top], [l, 22]);
  road(p, true, [r, top], [r, 48]);
  // il comando del BC557: in alto lo tiene su una resistenza, in basso lo porta a zero il BC547
  road(p, w, [l, 80], [l, mid], [258, mid]);
  road(p, w, [l, mid], [l, 94]);
  road(p, w, [l, 152], [l, 158]);
  road(p, false, [l, 230], [l, low]);
  // quello che esce: al LED, e indietro
  road(p, x, [r, 120], [r, 132]);
  road(p, lit, [r, 132], [352, 132]);
  road(p, lit, [339, mid], [330, mid], [330, 132]);
  road(p, lit, [404, 132], [420, 132]);
  road(p, lit, [420, 144], [410, 144], [410, low], [30, low], [30, 164]);
  road(p, x, [r, 188], [r, 200]);
  road(p, x, [256, node], [331, node]);
  road(p, false, [344, node + 13], [344, low]);
  for (const at of [[l, top], [r, top], [l, mid], [r, 132], [330, 132], [r, node], [l, low], [r, low], [344, low]] as P[]) p.dot(...at, 3.4);
  pack(p, 30, 140);
  ohm(p, [l, 20], [l, 82], '10.000', [l - 13, 56], 'end');
  ohm(p, [l, 92], [l, 154], '10.000', [l - 13, 128], 'end');
  ohm(p, [r, 130], [r, 190], '10.000', [r + 13, 168]);
  ohm(p, [r, 198], [r, low], '10.000', [r - 13, 246], 'end');
  ohm(p, [350, 132], [406, 132], '330', [378, 157], 'middle');
  draw.transistor(p, r - 12, mid, { closed: x, live: true, command: w, naughty: true, up: true });
  p.text('BC557', 272, 43, { s: 15 });
  draw.transistor(p, l + 12, node, { closed: x, live: w, command: x, naughty: false, up: true, right: true });
  p.text('BC547', 168, node + 5, { s: 15 });
  lamp(p, 420, 132, lit);
  draw.button(p, 352, mid, 0);
  draw.button(p, 344, node, 1);
  p.text('accende', 374, mid + 6, { s: 15, a: 'start' }).text('spegne', 364, node + 6, { s: 15, a: 'start' });
  return [{ x: 352, y: mid, i: 0 }, { x: 344, y: node, i: 1 }];
}
/** Due NOT che si parlano attraverso due condensatori. Qui la leva è il turno. */
export function blinkOnPaper(p: Pad, { lit }: Real): Ball[] {
  const top = 12, low = 252, k = 140, mid = 200, x = [100, 372], n = [212, 260], [one, two] = lit;
  road(p, true, [30, 112], [30, top], [x[1], top]);
  road(p, true, [30, 166], [30, low], [x[1], low]);
  // ogni comando parte dal condensatore dell'altro e attraversa in mezzo
  road(p, two, [n[0], 80], [n[0], k + 12], [n[1], mid], [x[1] - 42, mid]);
  road(p, one, [n[1], 80], [n[1], k + 12], [n[0], mid], [x[0] + 42, mid]);
  const balls = x.map((c, i): Ball => {
    const on = lit[i], s = i ? -1 : 1;
    road(p, true, [c, top], [c, 28], [c + 10, 28]);
    road(p, on, [c + 10, 40], [c, 40], [c, 60]);
    road(p, on, [c, 114], [c, 164]);
    road(p, on, [c, mid + 36], [c, low]);
    road(p, on, [c, k], [c + 34 * s, k]);
    road(p, lit[1 - i], [c + 78 * s, k], [n[i], k]);
    road(p, true, [n[i], top], [n[i], 18]);
    ohm(p, [c, 56], [c, 118], '330', [c - 13 * s, 94], i ? 'start' : 'end');
    ohm(p, [n[i], 20], [n[i], 82], '10.000', [n[i] - 13 * s, 100], i ? 'start' : 'end');
    p.line([c + 34 * s, k], [c + 78 * s, k], { w: 2.4 });
    can(p, c + 56 * s, k, s);
    p.text('100 µF', c + 66 * s, k + 32, { s: 15 });
    for (const at of [[c, top], [n[i], top], [c, k], [n[i], k], [c, low]] as P[]) if (at[0] !== x[1] || at[1] === k) p.dot(...at, 3.4);
    draw.transistor(p, c + 12 * s, mid, { closed: on, live: on, command: on, naughty: false, up: true, right: !i });
    p.text('BC547', c + 72 * s, mid + 30, { s: 15 });
    led(p, c + 46, 34, on, { lying: true, a: [c + 10, 28], b: [c + 10, 40] });
    return { x: c + 46, y: 34, i: 0 };
  });
  pack(p, 30, 142);
  return balls;
}

// ---------- la breadboard ----------
const STEP = 26, LEFT = 92;
const ROW: Record<string, number> = { a: 38, b: 55, c: 72, d: 89, e: 106, f: 140, g: 157, h: 174, i: 191, j: 208, '+': 237, '-': 254 };
const columnX = (c: number) => LEFT + (c - 1) * STEP;
/** Il posto di un buco, oppure di una fila con la sua colonna («+7»): per la corrente è tutta unita, la colonna serve al disegno. */
const spot = (h: string): P => [columnX(Number(h.slice(1))), ROW[h[0]]];

/** Un filo con le punte, un po' curvo come sta davvero. */
function jumper(p: Pad, a: P, b: P, c: string, sag = 0) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n: P = [(-(b[1] - a[1]) / l) * sag, ((b[0] - a[0]) / l) * sag];
  p.curve(bend(a, [a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], b), { c, w: 4.2 }).dot(...a, 3).dot(...b, 3);
}
/** Come si disegna ogni pezzo, con le punte delle gambe già al loro posto. */
const ART: Record<What, (p: Pad, legs: P[], m: Mount, now: Real) => void> = {
  filo: (p, [a, b], m) => jumper(p, a, b, m.legs[1][1] === '+' ? COLOR.red : m.legs[1][1] === '-' ? BLACK : COLOR.green, m.legs[1][1].length > 1 ? 9 : 0),
  '330': (p, [a, b]) => resistor(p, a, b, BANDS['330'], 0.92),
  '10.000': (p, [a, b]) => resistor(p, a, b, BANDS['10.000'], 0.92),
  pulsante: (p, legs, m, { down }) => {
    const [e, f, e2] = legs, x = (e[0] + e2[0]) / 2, y = (e[1] + f[1]) / 2, box = rect(x - 31, y - 13, 62, 26);
    for (const [a, b] of legs) p.line([a, b], [a, y], { w: 2.6 });
    p.mask(box).fill(box, COLOR.gray, { gap: 3.8, o: 0.5 }).poly(box);
    draw.lever(p, x, y, m.as!, down[m.as!] ? 10 : 12);
  },
  // il transistor: la faccia piatta è dalla parte del solco
  BC557: (p, legs) => half(p, legs, COLOR.pink),
  BC547: (p, legs) => half(p, legs, COLOR.gray),
  LED: (p, [long, short], m, { lit }) => {
    const left = long[0] < short[0];
    led(p, (long[0] + short[0]) / 2, 104, lit[m.as!], { a: left ? long : short, b: left ? short : long });
  },
  // i condensatori stanno sopra la metà alta, uno dentro l'altro: quello più largo sta più in alto
  '100 µF': (p, [long, short]) => {
    const x = (long[0] + short[0]) / 2, k = long[0] < short[0] ? 1 : -1, y = Math.abs(long[0] - short[0]) > 4 * STEP ? 52 : 98;
    for (const [[a, b], s] of [[long, -k], [short, k]] as [P, number][]) p.poly([[x + s * 20, y], [a - s * 9, y], [a, y + 9], [a, b]], { w: 2.6 }, false);
    can(p, x, y, k);
  },
  pile: (p) => {
    cells(p, 28, 180);
    p.text('3 pile', 28, 145, { s: 15 });
    jumper(p, [44, 207], spot('+1'), COLOR.red, 8);
    jumper(p, [14, 207], spot('-1'), BLACK, 14);
  },
};
function half(p: Pad, [e, b, c]: P[], tint: string) {
  const o = [[e[0] - 11, e[1] - 11] as P, [c[0] + 11, c[1] - 11] as P, ...arc(b[0], b[1] - 11, 37, 31, 0, 180)];
  p.mask(o).fill(o, tint, { gap: 3, o: 0.7 }).curve(o.slice(2)).line(o[0], o[1], { w: 3 });
  [e, b, c].forEach(([x, y], i) => p.text('EBC'[i], x, y + 5, { s: 14, c: COLOR.pencil }));
}
/** Prima i fili, che stanno bassi, poi i pezzi, e per ultimi quelli che passano sopra agli altri. */
const LAYERS: What[][] = [['filo'], ['10.000', '330'], ['pulsante', 'BC557', 'BC547'], ['100 µF'], ['LED', 'pile']];

/** Un circuito montato, visto da sopra. Il rame dove c'è corrente è giallo, come i fili del gioco: hot dice quali pezzi, con un buco per ognuno. */
function onBoard(id: BuildId, columns: number, hot: (now: Real) => Hole[], words: (p: Pad) => void) {
  const mounts: Mount[] = BUILDS[id];
  return (p: Pad, now: Real): Ball[] => {
    const right = columnX(columns), net = copper(mounts), on = new Set((['+', ...hot(now)] as Hole[]).map(net));
    p.poly(rect(LEFT - 34, 6, right - LEFT + 66, 262), { c: COLOR.gray });
    const back = (h: Hole, [a, b]: P, [c, d]: P) => p.ink.push({ d: `M${a} ${b}L${c} ${d}`, c: on.has(net(h)) ? COLOR.yellow : COLOR.gray, w: 11, o: on.has(net(h)) ? 0.6 : 0.14 });
    for (let c = 1; c <= columns; c++) {
      back(`a${c}`, spot(`a${c}`), spot(`e${c}`));
      back(`f${c}`, spot(`f${c}`), spot(`j${c}`));
    }
    for (const r of ['+', '-'] as const) {
      back(r, spot(r + 1), spot(r + columns));
      p.text(r === '+' ? '+' : '–', right + 19, ROW[r] + 6, { s: 22, c: r === '+' ? COLOR.red : COLOR.pen });
    }
    const holes = Object.values(ROW).flatMap((y) => Array.from({ length: columns }, (_, i) => `M${columnX(i + 1)} ${y}L${columnX(i + 1) + 0.1} ${y}`)).join('');
    p.ink.push({ d: holes, c: COLOR.pencil, w: 5, o: 0.55 });
    for (const r of 'abcdefghij') p.text(r, LEFT - 20, ROW[r] + 5, { s: 15, c: COLOR.gray });
    const used = new Set(places(mounts).filter((h) => !'+-'.includes(h[0])).map((h) => Number(h.slice(1))));
    for (let c = 1; c <= columns; c++) p.text(String(c), columnX(c), 24, { s: 15, c: used.has(c) ? COLOR.pen : COLOR.gray });
    for (const layer of LAYERS) for (const m of mounts) if (layer.includes(m.what)) ART[m.what](p, places([m]).map(spot), m, now);
    words(p);
    // si toccano i pulsanti; dove non ce ne sono, i LED
    const touch = mounts.filter((m) => m.what === 'pulsante');
    if (touch.length) return touch.map((m) => ({ x: (spot(m.legs[0][1])[0] + spot(m.legs[2][1])[0]) / 2, y: (ROW.e + ROW.f) / 2, i: m.as! }));
    return mounts.filter((m) => m.what === 'LED').map((m) => ({ x: (spot(m.legs[0][1])[0] + spot(m.legs[1][1])[0]) / 2, y: 104, i: 0 }));
  };
}
const say = (p: Pad, t: string, x: number, y: number, a?: P, b?: P) => {
  p.text(t, x, y, { s: 15 });
  if (a && b) pointer(p, a, b);
};
const groove = (p: Pad, x: number) => p.text('solco', x, 128, PALE);

const when = (on: boolean, ...holes: Hole[]) => (on ? holes : []);

export const notOnBoard = onBoard('not', 14, ({ down: [a], lit: [l] }) => ['-', ...when(a, 'j4'), ...when(l, 'j8', 'j13')], (p) => {
  groove(p, 206);
  say(p, 'faccia piatta', 304, 128, [264, 126], [252, 142]);
  say(p, 'gamba lunga', 346, 153, [385, 153], [398, 156]);
});
export const andOnBoard = onBoard('and', 14, ({ down: [a], lit: [l] }) => [...when(a, 'j4'), ...when(l, 'j8', 'j12', '-')], (p) => {
  groove(p, 326);
  say(p, 'gamba lunga', 318, 158, [357, 157], [370, 157]);
});
export const orOnBoard = onBoard('or', 14, ({ lit: [l] }) => when(l, 'j8', 'j12', '-'), (p) => {
  groove(p, 326);
  say(p, 'gamba lunga', 318, 158, [357, 157], [370, 157]);
});
export const nandOnBoard = onBoard('nand', 16, ({ down: [a, b], lit: [l] }) => ['-', ...when(a, 'j4'), ...when(b, 'j10'), ...when(l, 'j5', 'j15')], (p) => {
  groove(p, 222);
  say(p, 'gamba lunga', 404, 153, [443, 153], [449, 156]);
});
export const alarmOnBoard = onBoard('allarme', 16, ({ down: [, b], lit: [l] }) => [...when(l, 'j10', 'j14', '-'), ...(l && !b ? when(true, 'j4') : when(true, 'j5', 'j9'))], (p) => {
  groove(p, 248);
  p.text('il filo che torna indietro', 248, 58, { s: 15 });
  say(p, 'gamba lunga', 382, 173, [421, 168], [427, 161]);
});
export const blinkOnBoard = onBoard('lampeggio', 17, ({ lit: [one, two] }) => ['-', ...when(one, 'j3', 'j7', 'j6'), ...when(two, 'j16', 'j12', 'j11')], (p) => {
  groove(p, 430);
  say(p, 'gamba lunga', 142, 181, [120, 170], [119, 163]);
  say(p, 'gamba lunga', 476, 181, [506, 170], [507, 163]);
  say(p, 'gamba corta', 238, 45);
});
function pointer(p: Pad, a: P, b: P) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u: P = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], look = { c: COLOR.pen, w: 1.5 };
  p.line(a, b, look);
  for (const s of [-1, 1]) p.line([b[0] - u[0] * 6 - s * u[1] * 4, b[1] - u[1] * 6 + s * u[0] * 4], b, look);
}
