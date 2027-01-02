// I disegni che non sono circuiti: la legenda, i simboli degli schemi veri, e i componenti visti da dentro.
import * as draw from './parts';
import { COLOR, Pad, arc, bend, rect, type P } from './pencil';
import { simulate, type Bit, type Circuit, type State } from '../game/circuit';
import { LEVELS } from '../game/levels';
import type { Drawing } from './plans';
import { shopping } from './workshop';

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
  legenda: () => page(300, 390, (p) => {
    const at = (i: number): P => [78 + (i % 2) * 148, 34 + Math.floor(i / 2) * 78];
    const [a, b, c, d, e, f, g, h, j, k] = Array.from({ length: 10 }, (_, i) => at(i));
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
    for (const [x, y] of [j, k]) p.line([x - 40, y + 10], [x + 40, y + 10], { w: 2.1 }).line([x, y - 8], [x, y + 28], { w: 2.1 });
    p.dot(j[0], j[1] + 10, 3.4).text('fili uniti', j[0], j[1] + 46, word).text('fili separati', k[0], k[1] + 46, word);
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

  // ---------- i numeri ----------
  posti: () => page(300, 176, (p) => {
    const write = (y: number, worth: string[], digits: string, sum: string) => {
      worth.forEach((w, i) => {
        const x = 62 + i * 88;
        if (digits[i] === '1' && worth[0] === '4') p.fill(rect(x - 22, y + 2, 44, 32), COLOR.yellow, { gap: 5, o: 0.6 });
        p.poly(rect(x - 24, y, 48, 36)).text(digits[i], x, y + 27, { s: 25, c: COLOR.pencil }).text(w, x, y - 7, word);
      });
      p.text(sum, 150, y + 56, word);
    };
    write(22, ['100', '10', '1'], '253', '200 + 50 + 3');
    write(112, ['4', '2', '1'], '101', '4 + 0 + 1 = cinque');
  }),
  /** le leve delle candeline diventano cifre */
  binario: () => page(300, 156, (p) => {
    [1, 0, 1].forEach((v, i) => {
      const x = 62 + i * 88;
      // la leva sta su o giù, nella sua fessura
      p.fill(rect(x - 11, 6, 22, 54), COLOR.gray, { gap: 3.8, o: 0.45 }).poly(rect(x - 11, 6, 22, 54), { w: 1.5 });
      draw.lever(p, x, v ? 18 : 48, i);
      if (v) p.fill(rect(x - 22, 76, 44, 40), COLOR.yellow, { gap: 5, o: 0.6 });
      p.poly(rect(x - 24, 74, 48, 44)).text(String(v), x, 106, { s: 30, c: COLOR.pencil });
    });
    p.text('4 + 0 + 1 = cinque', 150, 147, { s: 19 });
  }),
  /** il tredici, un posto alla volta: ci sta o non ci sta? */
  scomponi: () => page(300, 206, (p) => {
    const at = [40, 112, 190, 262], { first, steps } = split(13);
    ['posto', 'ci sta?', 'scrivo', 'resta'].forEach((t, i) => p.text(t, at[i], 16, word));
    p.text(String(first), at[3], 44, { s: 21, c: COLOR.pencil });
    steps.forEach(({ worth, digit, left }, i) => {
      const y = 74 + i * 31;
      if (digit) p.fill(rect(at[2] - 15, y - 19, 30, 25), COLOR.yellow, { gap: 5, o: 0.6 });
      p.poly(rect(at[2] - 16, y - 20, 32, 27), { w: 1.5 });
      [String(worth), digit ? 'sì' : 'no', String(digit), String(left)].forEach((t, k) => p.text(t, at[k], y, { s: 21, c: k === 1 ? (digit ? COLOR.pen : COLOR.red) : COLOR.pencil }));
    });
    p.text(`tredici si scrive ${steps.map((x) => x.digit).join(' ')}`, 150, 200, { s: 18 });
  }),
  /** la mano destra, con il palmo verso chi guarda: ogni dito vale il doppio di quello alla sua destra */
  mano: () => page(300, 206, (p) => {
    const up = [0, 0, 1, 1, 0], tops = [70, 52, 42, 54], skin = { o: 0.22, gap: 5 };
    const palm: P[] = [[92, 112], [204, 112], [204, 160], ...bend([204, 160], [200, 180], [188, 186], [176, 186]), [120, 186], ...bend([120, 186], [104, 186], [94, 176], [92, 160])];
    p.fill(palm, COLOR.orange, skin).curve([...palm, palm[0]]);
    [0, 1, 2, 3].forEach((i) => {
      const x = 106 + i * 28, y = up[i] ? tops[i] : 96, o: P[] = [[x - 12, 114], ...arc(x, y + 12, 12, 12, 180, 360), [x + 12, 114]];
      if (up[i]) p.fill(o, COLOR.yellow, { gap: 5, o: 0.6 });
      else p.fill(o, COLOR.orange, skin);
      p.curve(o).text(String(16 >> i), x, y - 8, { s: 19, c: up[i] ? COLOR.red : COLOR.gray });
    });
    // il pollice è piegato sul palmo
    const thumb: P[] = [[206, 136], [176, 130], ...arc(172, 141, 11, 11, 290, 90), [206, 158]];
    p.fill(thumb, COLOR.orange, skin).curve(thumb).text('1', 220, 152, { s: 19, c: COLOR.gray });
    p.text('4 + 2 = sei', 148, 204, { s: 18 });
  }),
  /** le carte che indovinano il numero: in ognuna ci sono i numeri che hanno un 1 in quel posto */
  carte: () => page(440, 132, (p) => {
    cards().forEach((list, i) => {
      const x = 8 + i * 109, o = rect(x, 6, 98, 120);
      p.fill(o, [COLOR.lilac, COLOR.green, COLOR.orange, COLOR.sky][i], { o: 0.16, gap: 6 }).poly(o);
      list.forEach((v, k) => p.text(String(v), x + (k % 2 ? 72 : 26), 31 + Math.floor(k / 2) * 28, { s: k ? 18 : 23, c: k ? COLOR.pencil : COLOR.red }));
    });
  }),
  facce: () => page(440, 92, (p) => {
    for (let n = 0; n < 8; n++) {
      const x = 32 + n * 53.6, [a, b, c] = [n >> 2 & 1, n >> 1 & 1, n & 1], d = 11;
      p.fill(rect(x - 21, 8, 42, 42), COLOR.gray, { o: 0.2 }).poly(rect(x - 21, 8, 42, 42));
      // le quattro luci del dado: due coppie di angoli, i due di lato, quello in mezzo
      const pips: P[] = [...(a ? [[-1, -1], [1, 1]] : []), ...(a | b ? [[1, -1], [-1, 1]] : []), ...(a & b ? [[-1, 0], [1, 0]] : []), ...(c ? [[0, 0]] : [])] as P[];
      for (const [i, k] of pips) p.fill(arc(x + i * d, 29 + k * d, 4), COLOR.red, { gap: 2, w: 2.6, o: 0.95 });
      p.text(`${a}${b}${c}`, x, 76, { s: 19 });
    }
  }),
  colonne: () => page(300, 190, (p) => {
    const sum = (x: number, a: string, b: string, out: string, carry: (string | null)[], say: string) => {
      const col = (k: number) => x - k * 25;
      carry.forEach((c, k) => c && p.curve(arc(col(k), 21, 9.5), { c: COLOR.red, w: 1.6 }).text(c, col(k), 27, { s: 17, c: COLOR.red }));
      [[a, 58], [b, 86], [out, 124]].forEach(([t, y]) => [...(t as string)].reverse().forEach((c, k) => p.text(c, col(k), y as number, { s: 25, c: COLOR.pencil })));
      p.text('+', col(2) - 12, 86, { s: 22, c: COLOR.pencil }).line([col(2) - 20, 97], [x + 14, 97], { w: 2.2 });
      p.text(say, x - 26, 152, word);
    };
    sum(106, '27', '15', '42', [null, '1'], '27 + 15 = 42');
    sum(244, '11', '11', '110', [null, '1', '1'], '3 + 3 = 6');
    p.text('con dieci cifre', 80, 176, { ...word, c: COLOR.red }).text('con 0 e 1', 218, 176, { ...word, c: COLOR.red });
  }),

  regole: () => page(300, 190, (p) => {
    [['0 + 0', '0', ''], ['0 + 1', '1', ''], ['1 + 1', '10', 'due'], ['1 + 1 + 1', '11', 'tre']].forEach(([a, b, c], i) => {
      const y = 34 + i * 42;
      p.text(a, 118, y, { s: 23, a: 'end', c: COLOR.pencil }).text('=', 140, y, { s: 23, c: COLOR.pencil });
      // l'ultima cifra si scrive qui, quella prima è il riporto
      [...b].reverse().forEach((d, k) => {
        p.text(d, 186 - k * 21, y, { s: 23, c: k ? COLOR.red : COLOR.pencil });
        if (k) p.curve(arc(186 - k * 21, y - 8, 11), { c: COLOR.red, w: 1.6 });
      });
      if (c) p.text(c, 214, y, { ...word, a: 'start' });
    });
  }),

  /** le regole corte di Boole */
  boole: () => page(300, 176, (p) => {
    BOOLE.forEach(([a, b], i) => {
      const x = i % 2 ? 158 : 6, y = 24 + Math.floor(i / 2) * 42;
      p.text(a, x + 88, y, { s: 17, a: 'end', c: COLOR.pencil }).text('=', x + 102, y, { s: 17 }).text(b, x + 120, y, { s: 19, c: COLOR.red });
    });
    p.line([148, 6], [148, 160], { w: 1.2, c: COLOR.gray });
  }),

  // ---------- il tempo ----------
  contraddice: () => page(300, 148, (p) => {
    draw.lever(p, 30, 84, 0);
    const pts: P[] = [[205, 72], [205, 24], [22, 24]];
    // l'istante in cui esce 1 e torna 0
    p.wire([43, 84], [103, 84], true).wire([172, 72], [205, 72], true).wire([205, 72], [245, 72], true).wire([205, 72], pts[1], true).wire(pts[1], [166, 24], true).dot(205, 72, 3.4);
    p.text('1', 30, 114, { s: 17 });
    draw.gate(p, 136, 72, 'AND');
    // il NOT sta sulla strada del ritorno, e guarda indietro
    const back: P[] = [[166, 4], [122, 24], [166, 44]];
    p.fill(back, COLOR.pink).poly(back).text('NOT', 152, 29, { s: 13, c: COLOR.pencil });
    p.mask(arc(115, 24, 5.5)).curve(arc(115, 24, 5.5)).line([109, 24], [76, 24]).line([76, 24], [76, 60]).line([76, 60], [103, 60]);
    draw.bulb(p, 262, 72, true, COLOR.orange);
    p.text('freccia', 262, 113, { s: 15 });
    p.text('esce 1, torna 0. Esce 0, torna 1…', 136, 138, word);
  }),
  orologio: () => page(440, 84, (p) => {
    p.wire([109, 42], [162, 42], true).wire([238, 42], [318, 42], true);
    draw.lever(p, 96, 42, 0);
    p.text('1', 75, 48, { s: 17 });
    draw.box(p, 200, 42, 'OROLOGIO');
    draw.bulb(p, 335, 42, true, COLOR.orange);
  }),
  ondaOrologio: () => waves(['leva', 'esce'], clock()),
  /** la macchina che si spegne da sola: il filo che vale 4 torna alle due gomme */
  asciugamani: () => page(450, 214, (p) => {
    // com'è mentre conta: il ricordo è acceso, l'orologio batte, e il filo che vale 4 è ancora spento
    p.wire([45, 62], [62, 62], false).wire([146, 74], [170, 74], true).wire([170, 74], [170, 24], true).wire([170, 24], [369, 24], true).wire([170, 74], [196, 74], true).dot(170, 74, 3.4);
    p.wire([272, 74], [290, 74], true).wire([290, 74], [290, 112], true).wire([290, 112], [180, 112], true).wire([180, 112], [180, 140], true).wire([180, 140], [194, 140], true);
    const four: P[] = [[278, 128], [310, 128], [310, 202], [180, 202], [180, 164], [194, 164]];
    for (let i = 1; i < four.length; i++) p.wire(four[i - 1], four[i], false);
    p.wire([180, 202], [40, 202], false).wire([40, 202], [40, 86], false).wire([40, 86], [62, 86], false).dot(180, 202, 3.4);
    draw.button(p, 32, 62, 0);
    draw.box(p, 104, 74, 'RICORDO');
    draw.box(p, 234, 74, 'OROLOGIO');
    draw.box(p, 236, 152, 'CONTA');
    draw.bulb(p, 386, 24, true);
    p.text('aria', 412, 30, { s: 16, a: 'start' }).text('cancella', 110, 194, word).text('vale 4', 318, 160, { s: 16, a: 'start' });
  }),
  ondaAria: () => waves(['colpo', 'aria', 'battiti'], air(), ['', '1', '2', '3', '4']),
  /** i pezzi da comprare per il NOT vero */
  spesaNot: () => page(300, 232, shopping(3, [['pile'], ['BC557'], ['LED']], [['pulsante'], ['330'], ['10.000']])),
  spesaAndOr: () => page(398, 118, shopping(4, [['pile'], ['pulsante', 2], ['LED'], ['330']])),
  spesaNand: () => page(300, 232, shopping(3, [['pile'], ['BC557', 2], ['LED']], [['pulsante', 2], ['330'], ['10.000', 2]])),
  spesaAllarme: () => page(398, 232, shopping(4, [['pile'], ['BC547'], ['BC557'], ['LED']], [['pulsante', 2], ['330'], ['10.000', 4]])),
  spesaLuci: () => page(300, 232, shopping(3, [['pile'], ['BC547', 2], ['LED', 2]], [['100 µF', 2], ['330', 2], ['10.000', 2]])),
  ondaConta: () => waves(['colpi', 'vale 1', 'vale 2', 'vale 4'], counted(), ['1', '2', '3', '4', '5', '6', '7', '0']),

  // ---------- gli ordini ----------
  /** un numero sceglie un cassetto fra quattro, e quello si apre */
  indirizzi: () => page(300, 148, (p) => {
    four((x, i) => {
      const open = i === 2, y = open ? 74 : 66;
      if (open) p.poly(rect(x - 27, 62, 54, 12), { w: 1.5 });
      p.fill(rect(x - 30, y, 60, 42), open ? COLOR.yellow : '#c08a4e', { o: open ? 0.6 : 0.32 }).poly(rect(x - 30, y, 60, 42)).curve(arc(x, y + 21, 4.5), { w: 1.6 });
    })(p);
  }),
  /** lo stesso indirizzo, ma dentro c'è una cifra che si può riscrivere */
  ram: () => page(300, 148, (p) => {
    four((x, i) => {
      const on = '0110'[i] === '1';
      if (on) p.fill(rect(x - 28, 68, 56, 38), COLOR.yellow, { gap: 5, o: 0.6 });
      p.poly(rect(x - 30, 66, 60, 42), { w: i === 2 ? 3 : 1.7 }).text(on ? '1' : '0', x, 96, { s: 27, c: COLOR.pencil });
    })(p);
  }),
  cento: () => page(300, 142, (p) => {
    [['1', '2'], ['2', '4'], ['3', '8'], ['10', '1024']].forEach(([a, b], i) => {
      const y = 24 + i * 33;
      p.text(a === '1' ? '1 leva' : `${a} leve`, 104, y + 6, { s: 18, a: 'end' }).text(`${b} cassetti`, 178, y + 6, { s: 18, a: 'start' });
      draw.arrow(p, 141, y, 40);
    });
  }),
  immagine: () => page(300, 150, (p) => {
    const rows = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'], k = 19;
    rows.forEach((r, j) => [...r].forEach((v, i) => {
      p.text(v, 14 + i * k, 30 + j * k, { s: 17, c: v === '1' ? COLOR.red : COLOR.gray });
      if (v === '1') p.fill(rect(164 + i * 18.5, 14 + j * k, 18, k), COLOR.red, { gap: 4, o: 0.75 });
    }));
    p.poly(rect(164, 14, 7 * 18.5, 6 * k), { w: 1.6 }).text('in memoria', 70, 146, word).text('sullo schermo', 229, 146, word);
  }),
  carillon: () => page(440, 128, (p) => {
    const y = 48;
    p.line([42, y], [64, y]).line([140, y - 12], [172, y - 12]).line([140, y], [140, y - 12]);
    draw.lever(p, 26, y, 0);
    for (const k of [0, 1, 2]) {
      const dy = (k - 1) * 24;
      p.line([256, y + dy], [284, y + dy]).line([380, y + dy], [400, y + dy]);
    }
    draw.box(p, 102, y, 'OROLOGIO');
    draw.box(p, 214, y, 'CONTA');
    draw.box(p, 332, y, 'CASSETTI');
    ['Do', 'Re', 'Mi'].forEach((n, k) => p.text(n, 405, y + (k - 1) * 24 + 6, { s: 17, a: 'start', c: COLOR.pencil }));
    p.text('batte il tempo', 102, 112, word).text('dice quale', 214, 112, word).text('dà l’ordine', 332, 112, word);
  }),
  ordini: () => orders(8),
  /** solo i primi, per il foglio del premio */
  programma: () => orders(4),
  scatole: () => page(440, 222, (p) => {
    const step = (a: P, b: P) => point(p, a, b);
    draw.transistor(p, 46, 44, { closed: true, live: false, command: false, naughty: false });
    draw.gate(p, 148, 44, 'AND');
    draw.box(p, 262, 44, 'RICORDO');
    draw.box(p, 386, 44, 'FOTO');
    draw.box(p, 386, 146, 'CAMBIA');
    draw.box(p, 270, 146, 'CONTA');
    draw.box(p, 132, 146, 'MEMORIA');
    step([86, 44], [110, 44]);
    step([188, 44], [214, 44]);
    step([308, 44], [345, 44]);
    step([386, 76], [386, 117]);
    step([344, 146], [316, 146]);
    // dalla FOTO nasce anche la memoria
    p.curve(bend([356, 76], [320, 96], [240, 82], [180, 112]), { c: COLOR.pen, w: 1.5 });
    step([190, 106], [178, 114]);
    const pc = rect(4, 124, 70, 44);
    p.fill(pc, COLOR.yellow, { o: 0.55 }).poly(pc, { w: 2.4 }).text('computer', 39, 151, { s: 16, c: COLOR.pencil });
    step([88, 146], [80, 146]);
    // anche chi conta serve al computer: dice quale ordine tocca
    p.curve(bend([262, 186], [230, 224], [60, 226], [41, 182]), { c: COLOR.pen, w: 1.5 });
    step([43, 188], [40, 175]);
  }),
  /** un comando solo: un ponte si unisce e l'altro si stacca */
  coppia: () => page(300, 150, (p) => {
    for (const [x, closed, naughty, t] of [[76, true, false, 'si unisce'], [224, false, true, 'si stacca']] as const) {
      draw.transistor(p, x, 40, { closed, live: closed, command: true, naughty });
      p.wire([x, 70], [x, 92], true).wire([x, 92], [150, 92], true).text(t, x, 116, word);
    }
    p.dot(150, 92, 3.4).wire([150, 92], [150, 112], true);
    draw.lever(p, 150, 124, 0);
  }),
  transistorStrano: () => page(300, 172, (p) => {
    draw.transistor(p, 84, 72, { closed: true, live: false, command: false, naughty: true });
    p.line([84, 102], [84, 122]).text('nel gioco', 84, 158, word);
    sign3(p, 226, 78, true);
    p.text('negli schemi', 226, 158, word);
  }),
};

/** Dal numero alle cifre: si parte dal posto più grande, e si toglie ogni posto che ci sta. */
export const split = (first: number) => {
  let left = first;
  return { first, steps: [8, 4, 2, 1].map((worth) => {
    const digit = left >= worth ? 1 : 0;
    left -= digit * worth;
    return { worth, digit, left };
  }) };
};
/** Le quattro carte, con i numeri da 1 a 15. */
export const cards = () => [1, 2, 4, 8].map((k) => Array.from({ length: 15 }, (_, i) => i + 1).filter((v) => v & k));
/** Che cosa succede se un ingresso è sempre 0, sempre 1, uguale all'altro o il suo contrario. */
export const BOOLE: [string, string][] = [
  ['A AND 0', '0'], ['A OR 0', 'A'], ['A AND 1', 'A'], ['A OR 1', '1'], ['A AND A', 'A'], ['A OR A', 'A'], ['A AND NOT A', '0'], ['A OR NOT A', '1'],
];

/** «Fra Martino», com'è scritto nei cassetti del livello. */
const tune = () => {
  const l = LEVELS.find((x) => x.id === 'carillon')!;
  return (l.kind === 'build' && l.rounds[0].notes) || [];
};
/** I cassetti del carillon: l'indirizzo, e l'ordine che c'è dentro. */
const orders = (many: number) => page(300, many === 8 ? 236 : 152, (p) => {
  const names = { 4: 'Do', 2: 'Re', 1: 'Mi' } as Record<number, string>;
  p.text('indirizzo', 92, 18, word).text('ordine', 204, 18, word);
  tune().slice(0, many).forEach((n, i) => {
    const y = 28 + i * 25.5;
    p.text([4, 2, 1].map((k) => (i & k ? 1 : 0)).join(' '), 92, y + 18, { s: 18 });
    p.fill(rect(160, y + 1, 88, 22), '#c08a4e', { o: 0.32 }).poly(rect(160, y + 1, 88, 22), { w: 1.5 }).text(names[n], 204, y + 18, { s: 18, c: COLOR.pencil });
  });
  if (many < 8) p.text('…', 92, 146, { s: 18 }).text('…', 204, 146, { s: 18 });
});
/** Quattro posti in fila con il loro indirizzo sotto. Sopra, il numero che indica il terzo. */
const four = (place: (x: number, i: number) => void) => (p: Pad) => {
  for (const i of [0, 1, 2, 3]) {
    const x = 42 + i * 72;
    place(x, i);
    p.text(`${i >> 1} ${i & 1}`, x, 136, { s: 19 });
  }
  p.fill(rect(162, 2, 48, 30), COLOR.yellow, { gap: 5, o: 0.5 }).poly(rect(162, 2, 48, 30), { w: 1.6 }).text('1 0', 186, 24, { s: 22, c: COLOR.red });
  point(p, [186, 36], [186, 58]);
};
type Step = [levers: Bit[], beat?: boolean];
/** Che cosa dicono questi fili, un istante dopo l'altro. */
function film(circuit: Circuit, steps: Step[], wires: string[]): Bit[][] {
  let state: State = simulate(circuit, [0]).state;
  const shots = steps.map(([levers, beat]) => {
    const run = simulate(circuit, levers, state, !!beat);
    state = run.state;
    return run.values;
  });
  return wires.map((w) => shots.map((v) => v[w] as Bit));
}
const part = (id: string, type: 'OROLOGIO' | 'CAMBIA' | 'RICORDO' | 'CONTA') => ({ id, type, x: 0, y: 0 });
/** La leva resta su per dieci battiti. */
export const clock = () => film({ parts: [part('p1', 'OROLOGIO')], wires: [{ from: 'A', to: 'p1:0' }] }, [[[0]], [[0]], ...Array.from({ length: 10 }, (): Step => [[1], true]), [[0]], [[0]]], ['A', 'p1']);
/** Otto colpi, contati da tre CAMBIA in fila. */
export const counted = () =>
  film(
    { parts: [part('p1', 'CAMBIA'), part('p2', 'CAMBIA'), part('p3', 'CAMBIA')], wires: [{ from: 'A', to: 'p1:0' }, { from: 'p1', to: 'p2:0' }, { from: 'p2', to: 'p3:0' }] },
    [...Array.from({ length: 8 }, (): Step[] => [[[1]], [[0]]]).flat(), [[0]]], ['A', 'p1', 'p2', 'p3'],
  );
/** L'asciugamani: un colpo di pulsante, e poi i battiti fino a quello che lo spegne. */
export const air = () =>
  film(
    {
      parts: [part('p1', 'RICORDO'), part('p2', 'OROLOGIO'), part('p3', 'CONTA')],
      wires: [{ from: 'A', to: 'p1:0' }, { from: 'p1', to: 'p2:0' }, { from: 'p2', to: 'p3:0' }, { from: 'p3', to: 'p1:1' }, { from: 'p3', to: 'p3:1' }],
    },
    [[[0]], [[1]], ...Array.from({ length: 11 }, (): Step => [[0], true])], ['A', 'p1', 'p2'],
  );
/** Il disegno del tempo: una riga per filo, in alto è 1 e in basso è 0. Sotto, i numeri che si leggono dopo ogni colpo. */
function waves(names: string[], rows: Bit[][], under: string[] = []) {
  const left = 62, w = 440, k = (w - left - 8) / rows[0].length, top = 12, step = 42;
  return page(w, top + rows.length * step + (under.length ? 20 : 0), (p) => {
    rows.forEach((r, j) => {
      const y = (v: Bit) => top + j * step + (v ? 0 : 24);
      p.text(names[j], left - 12, y(0) - 4, { ...word, a: 'end' });
      r.forEach((v, i) => {
        const x = left + i * k;
        if (i && r[i - 1] !== v) p.line([x, y(r[i - 1])], [x, y(v)]);
        if (r[i - 1] === v) return;
        let n = i;
        while (r[n + 1] === v) n++;
        p.wire([x, y(v)], [left + (n + 1) * k, y(v)], v === 1);
      });
    });
    under.forEach((t, i) => p.text(t, left + (2 * i + 2) * k, top + rows.length * step + 10, { s: 19, c: COLOR.red }));
  });
}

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
