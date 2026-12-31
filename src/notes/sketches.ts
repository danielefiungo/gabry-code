// I disegni che non sono circuiti: la legenda, i simboli degli schemi veri, e i componenti visti da dentro.
import * as draw from './parts';
import { COLOR, Pad, arc, bend, rect, type P } from './pencil';
import type { Drawing } from './plans';

const page = (w: number, h: number, f: (p: Pad) => void): Drawing => {
  const p = new Pad();
  f(p);
  return { w, h, ink: p.ink, balls: [] };
};
const word = { s: 16 };
/** una freccina che indica una cosa, con la punta in b */
function point(p: Pad, a: P, b: P) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u: P = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], look = { c: COLOR.pen, w: 1.5 };
  p.line(a, b, look);
  for (const s of [-1, 1]) p.line([b[0] - u[0] * 7 - s * u[1] * 4, b[1] - u[1] * 7 + s * u[0] * 4], b, look);
}
const triangle = (x: number, y: number): P[] => [[x - 16, y - 18], [x + 16, y], [x - 16, y + 18]];
const diodeSign = (p: Pad, x: number, y: number) =>
  p.line([x - 60, y], [x - 16, y]).line([x + 16, y], [x + 60, y]).fill(triangle(x, y), COLOR.gray, { o: 0.4 }).poly(triangle(x, y)).line([x + 16, y - 18], [x + 16, y + 18], { w: 3 });

export const SKETCHES = {
  legenda: () => page(300, 318, (p) => {
    const at = (i: number): P => [78 + (i % 2) * 148, 34 + Math.floor(i / 2) * 78];
    const [a, b, c, d, e, f, g, h] = Array.from({ length: 8 }, (_, i) => at(i));
    p.wire([a[0] - 40, a[1]], [a[0] + 40, a[1]], false).text('senza corrente: 0', a[0], a[1] + 28, word);
    p.wire([b[0] - 40, b[1]], [b[0] + 40, b[1]], true).text('con la corrente: 1', b[0], b[1] + 28, word);
    draw.bridge(p, c[0], c[1], 0, false, false, false);
    p.text('ponte staccato', c[0], c[1] + 31, word);
    draw.bridge(p, d[0], d[1], 0, true, true, false);
    p.text('ponte unito', d[0], d[1] + 31, word);
    draw.bulb(p, e[0], e[1], false);
    p.text('spenta: 0', e[0], e[1] + 43, word);
    draw.bulb(p, f[0], f[1], true);
    p.text('accesa: 1', f[0], f[1] + 43, word);
    draw.battery(p, g[0], g[1] + 6);
    draw.lever(p, h[0] - 18, h[1] + 6, 0);
    draw.lever(p, h[0] + 18, h[1] + 6, 1);
    p.text('le leve', h[0], h[1] + 47, word);
  }),
  AND: () => sign('AND'), OR: () => sign('OR'), NOT: () => sign('NOT'), NAND: () => sign('NAND'), XOR: () => sign('XOR'),

  diodoDentro: () => page(300, 122, (p) => {
    p.wire([40, 52], [86, 52], true).wire([214, 52], [260, 52], true);
    p.fill(rect(86, 26, 64, 52), COLOR.coral, { o: 0.5 }).fill(rect(150, 26, 64, 52), COLOR.sky, { o: 0.5 }).poly(rect(86, 26, 128, 52)).line([150, 26], [150, 78]);
    draw.arrow(p, 150, 52, 74);
    p.text('silicio', 118, 98, word).text('silicio', 182, 98, word).text('di un tipo', 118, 114, word).text('dell’altro', 182, 114, word);
  }),
  diodoFuori: () => page(300, 122, (p) => {
    draw.diode(p, 96, 44, false, false);
    p.text('com’è fuori', 78, 82, word);
    diodeSign(p, 224, 44);
    p.text('negli schemi', 226, 82, word);
    p.text('la fascia sta dove guarda la freccia', 150, 114, word);
    point(p, [124, 99], [114, 62]);
  }),

  ledDentro: () => page(300, 226, (p) => {
    const x = 140, dome = [...arc(x, 58, 34, 36, 180, 360), [x + 34, 112] as P, [x - 34, 112] as P];
    p.fill(dome, COLOR.red, { gap: 8, o: 0.32 }).curve(arc(x, 58, 34, 36, 180, 360)).line([x - 34, 58], [x - 34, 112]).line([x + 34, 58], [x + 34, 112]);
    p.poly(rect(x - 41, 112, 82, 9));
    // le due gambe: su una c'è la coppetta con il diodo, dall'altra parte il filino
    p.line([x + 13, 82], [x + 13, 176], { w: 3 }).line([x - 13, 72], [x - 13, 208], { w: 3 });
    p.poly([[x + 3, 72], [x + 7, 82], [x + 21, 82], [x + 25, 72]], {}, false).fill(rect(x + 10, 70, 8, 7), COLOR.yellow, { gap: 2, o: 1 }).poly(rect(x + 10, 70, 8, 7), { w: 1.4 });
    p.curve(bend([x - 13, 72], [x - 8, 54], [x + 8, 52], [x + 14, 69]), { w: 1.2 });
    p.text('plastica', 220, 34, { ...word, a: 'start' });
    point(p, [216, 30], [x + 29, 40]);
    p.text('il diodo', 220, 79, { ...word, a: 'start' });
    point(p, [216, 74], [x + 22, 74]);
    p.text('gamba corta', 196, 172, { ...word, a: 'start' });
    point(p, [192, 167], [x + 18, 164]);
    p.text('gamba lunga:', 92, 160, { ...word, a: 'end' }).text('la corrente', 92, 178, { ...word, a: 'end' }).text('entra da qui', 92, 196, { ...word, a: 'end' });
    point(p, [98, 184], [x - 18, 190]);
  }),
  ledSegno: () => page(300, 122, (p) => {
    diodeSign(p, 150, 72);
    p.fill(triangle(150, 72), COLOR.red, { o: 0.4 });
    for (const x of [150, 166]) {
      p.line([x, 48], [x + 18, 26], { c: COLOR.red, w: 2.2 }).poly([[x + 9, 27], [x + 18, 26], [x + 18, 36]], { c: COLOR.red, w: 2.2 }, false);
    }
  }),

  panino: () => sandwich('N', 'P', COLOR.sky, COLOR.coral),
  paninoStrano: () => sandwich('P', 'N', COLOR.coral, COLOR.sky),
  transistorFuori: () => page(300, 172, (p) => {
    // com'è fuori: un mezzo cilindretto con tre gambe
    const body: P[] = [[50, 72], [50, 34], ...bend([50, 34], [58, 16], [110, 16], [118, 34]), [118, 72]];
    p.fill(body, COLOR.gray, { gap: 3.4, o: 0.7 }).line([50, 34], [50, 72]).line([118, 34], [118, 72]).line([50, 72], [118, 72]).curve(bend([50, 34], [58, 16], [110, 16], [118, 34])).line([50, 34], [118, 34], { w: 1.4 });
    for (const x of [64, 84, 104]) p.line([x, 72], [x, 132], { w: 3 });
    p.text('tre gambe', 84, 158, word);
    sign3(p, 226, 78, false);
    p.text('negli schemi', 226, 158, word);
  }),
  transistorStrano: () => page(300, 172, (p) => {
    draw.transistor(p, 84, 72, { closed: true, live: false, command: false, naughty: true });
    p.line([84, 102], [84, 122]).text('nel gioco', 84, 158, word);
    sign3(p, 226, 78, true);
    p.text('negli schemi', 226, 158, word);
  }),
};

/** Una porta grande, con i nomi dei suoi fili. */
function sign(t: draw.Shape) {
  return page(300, 104, (p) => {
    const k = 1.6, x = 146, y = 52, [ox] = draw.port(t, 2);
    for (const i of t === 'NOT' ? ([0] as const) : ([0, 1] as const)) {
      const [dx, dy] = draw.port(t, i);
      draw.lever(p, 40, y + dy * k * (t === 'NOT' ? 1 : 1.25), i);
      p.line([53, y + dy * k * (t === 'NOT' ? 1 : 1.25)], [x + dx * k, y + dy * k * (t === 'NOT' ? 1 : 1.25)]);
    }
    p.line([x + ox * k, y], [x + ox * k + 44, y]);
    draw.gate(p, x, y, t, true, k);
  });
}

/** Il simbolo vero del transistor: la freccina entra o esce, e distingue i due tipi. */
function sign3(p: Pad, x: number, y: number, pnp: boolean) {
  p.curve(arc(x, y, 34)).line([x - 60, y], [x - 12, y]).line([x - 12, y - 20], [x - 12, y + 20], { w: 3.2 });
  const top: [P, P] = [[x - 12, y - 9], [x + 14, y - 28]], low: [P, P] = [[x - 12, y + 9], [x + 14, y + 28]];
  p.line(...top).line(...low).line([x + 14, y - 28], [x + 14, y - 58]).line([x + 14, y + 28], [x + 14, y + 58]);
  // la freccia sta sempre sull'emettitore: nell'NPN in basso e guarda fuori, nel PNP in alto e guarda dentro
  const [a, b] = pnp ? [top[1], top[0]] : low, l = Math.hypot(b[0] - a[0], b[1] - a[1]), u: P = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  const tip: P = [a[0] + u[0] * l * 0.72, a[1] + u[1] * l * 0.72];
  for (const s of [-1, 1]) p.line([tip[0] - u[0] * 10 - s * u[1] * 6, tip[1] - u[1] * 10 + s * u[0] * 6], tip, { w: 2.4 });
}

function sandwich(bread: string, filling: string, a: string, b: string) {
  return page(300, 172, (p) => {
    const x = 150, w = 92;
    p.wire([x, 8], [x, 30], true).wire([x, 134], [x, 158], true);
    for (const [y, h, c, t] of [[30, 40, a, bread], [70, 24, b, filling], [94, 40, a, bread]] as const)
      p.fill(rect(x - w / 2, y, w, h), c, { o: 0.5 }).poly(rect(x - w / 2, y, w, h)).text(t, x, y + h / 2 + 6, { s: 19, c: COLOR.pencil });
    p.wire([60, 82], [x - w / 2, 82], false).text('comando', 54, 74, word);
    p.text('strada', x + 34, 156, word);
  });
}
