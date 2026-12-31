// Gli schemi del quaderno. Ognuno è un circuito vero, provato con lo stesso simulatore del gioco:
// tabella, ponti e fili accesi vengono da lì, quindi il disegno non può dire una cosa diversa dalla tabella.
import { ROWS, currents, isGate, isTransistor, outputs, simulate, type Bit, type Circuit, type Piece } from '../game/circuit';
import * as draw from './parts';
import { COLOR, Pad, type Ink, type P } from './pencil';

export interface Lamp { id: string; at: P; name: string; look?: 'bell' | 'green' | 'red' }
export interface Plan {
  w: number;
  h: number;
  levers: 1 | 2;
  /** i ponti li muove una mano, e il comando non si disegna */
  hand?: boolean;
  /** la leva gira la freccia del primo pezzo: 1 = verso la lampada */
  flip?: boolean;
  /** up: la strada va dall'alto in basso; as: si disegna come una scatola sola; hide: sta dentro quella scatola */
  parts: [Piece, number, number, { up?: boolean; as?: 'XOR'; hide?: boolean }?][];
  battery?: P;
  /** dove stanno le leve, se sono disegnate una volta sola */
  A?: P;
  B?: P;
  /** "da>a", poi i punti dove il filo gira; ball: la leva ripetuta accanto al suo morsetto; hide: non si disegna */
  wires: [string, P[]?, { ball?: P; hide?: boolean }?][];
  lamps: Lamp[];
  /** fili solo disegnati: di chi è la corrente (niente = nessuna), i punti, e la leva da cui parte */
  extra?: { of?: string; path: P[]; ball?: P }[];
  /** la terra, dove finisce la corrente nei circuiti dei computer */
  ground?: P;
  /** i fili di mezzo con la lettera, che entrano anche nella tabella */
  tags?: [string, string, P][];
  words?: [string, number, number][];
  /** intestazioni delle leve nella tabella */
  heads?: string[];
}

function wiring(plan: Plan, levers: Bit[]): { circuit: Circuit; levers: Bit[] } {
  const parts = plan.parts.map(([type, x, y], i) => ({ id: `p${i + 1}`, type, x, y, turned: !!plan.flip && i === 0 && !levers[0] }));
  const wires = plan.wires.map(([w]) => ({ from: w.split('>')[0], to: w.split('>')[1] }));
  return { circuit: { parts, wires }, levers: plan.flip ? [1] : levers };
}

/** Che cosa risponde lo schema a una prova: prima i fili di mezzo, poi le lampade. */
export function answer(plan: Plan, levers: Bit[]): Bit[] {
  const { circuit, levers: l } = wiring(plan, levers), v = simulate(circuit, l).values;
  const out = outputs(circuit, l, plan.lamps.map((x) => x.id));
  if (!out) throw new Error('uno schema del quaderno non si decide');
  return [...(plan.tags ?? []).map(([id]) => v[id] as Bit), ...out];
}
export const rows = (plan: Plan) => ROWS[plan.levers];

export interface Drawing { w: number; h: number; ink: Ink[]; /** le leve da toccare; flat: il filo parte di lato */ balls: { x: number; y: number; i: number; flat?: boolean }[] }

export function sketch(plan: Plan, levers: Bit[]): Drawing {
  const p = new Pad(), balls: Drawing['balls'] = [], { circuit, levers: on } = wiring(plan, levers);
  const run = simulate(circuit, on), flow = currents(circuit, on, run), v = run.values;
  const ball = (i: number, at: P, next: P) => {
    if (!balls.some((b) => b.x === at[0] && b.y === at[1])) balls.push({ x: at[0], y: at[1], i, flat: next[1] === at[1] });
    const l = Math.hypot(next[0] - at[0], next[1] - at[1]) || 1;
    return [at[0] + ((next[0] - at[0]) * 13) / l, at[1] + ((next[1] - at[1]) * 13) / l] as P;
  };
  const kind = (i: number) => {
    const [t, , , o] = plan.parts[i];
    return o?.as ?? (isGate(t) ? t : isTransistor(t) ? (plan.hand ? 'ponte' : 'transistor') : 'diodo');
  };
  const pin = (t: string): P => {
    const lamp = plan.lamps.find((l) => l.id === t);
    if (lamp) return [lamp.at[0] - 17, lamp.at[1]];
    if (t === 'P') return [plan.battery![0] + 14, plan.battery![1]];
    if (t === 'A' || t === 'B') return plan[t]!;
    const [id, k] = t.split(':'), i = Number(id.slice(1)) - 1, [, x, y, o] = plan.parts[i];
    const [dx, dy] = draw.port(kind(i), k === undefined ? 2 : (Number(k) as 0 | 1), o?.up);
    return [x + dx, y + dy];
  };

  // i fili, un pezzetto alla volta: dove due fili fanno la stessa strada il tratto si disegna una volta sola
  const bits = new Map<string, { a: P; b: P; on: boolean }>(), knots = new Map<string, number>();
  const lay = (path: P[], live: boolean) => {
    for (let i = 1; i < path.length; i++) {
      const [a, b] = [path[i - 1], path[i]];
      if (a[0] === b[0] && a[1] === b[1]) continue;
      const key = [a, b].map(String).sort().join('/'), old = bits.get(key);
      if (old) old.on ||= live;
      else {
        bits.set(key, { a, b, on: live });
        for (const e of [a, b]) knots.set(String(e), (knots.get(String(e)) ?? 0) + 1);
      }
    }
  };
  plan.wires.forEach(([w, via = [], o], i) => {
    if (o?.hide || (plan.hand && w.endsWith(':1'))) return;
    const [from, to] = w.split('>'), end = pin(to), lead = from === 'A' || from === 'B';
    const start = lead ? ball(from === 'A' ? 0 : 1, o?.ball ?? pin(from), via[0] ?? end) : pin(from);
    lay([start, ...via, end], !!flow.wires[i].value);
  });
  for (const { of, path, ball: at } of plan.extra ?? []) lay(at ? [ball(of === 'A' ? 0 : 1, at, path[0]), ...path] : path, !!of && v[of] === 1);
  for (const { a, b, on } of bits.values()) p.wire(a, b, on);
  for (const [k, many] of knots) if (many > 2) p.dot(...(k.split(',').map(Number) as P), 3.4);

  if (plan.battery) draw.battery(p, ...plan.battery);
  if (plan.ground) {
    draw.ground(p, ...plan.ground);
    p.text('terra', plan.ground[0] + 38, plan.ground[1] + 12, { s: 15 });
  }
  plan.parts.forEach(([t, x, y, o], i) => {
    if (o?.hide) return;
    const id = `p${i + 1}`, k = kind(i), naughty = t === 'PNP', closed = run.state[id] === 1;
    // la corrente arriva all'ingresso, e se il ponte è unito passa
    const fed = circuit.wires.some((w, n) => w.to === id + ':0' && flow.wires[n].value === 1);
    if (k === 'ponte') {
      const who = plan.wires.find(([w]) => w.endsWith(id + ':1'))![0][0] === 'A' ? 0 : 1;
      draw.bridge(p, x, y, who, closed, closed && fed, naughty);
      p.text(`${'AB'[who]} = ${levers[who]}`, x, y + 31, { s: 16 });
      balls.push({ x: x - (closed ? 0 : 3), y: y - (closed ? 1 : 16), i: who });
    } else if (k === 'transistor') draw.transistor(p, x, y, { closed, live: fed, command: v[id + ':1'] === 1, naughty, up: o?.up });
    else if (k === 'diodo') {
      draw.diode(p, x, y, !!circuit.parts[i].turned, fed && !circuit.parts[i].turned, t === 'LED');
      if (plan.flip) balls.push({ x, y, i: 0 });
    } else draw.gate(p, x, y, k);
  });
  if (!plan.hand && !plan.flip)
    for (const b of balls) {
      draw.lever(p, b.x, b.y, b.i);
      // la cifra sta dove non passa il filo
      const [x, y] = !b.flat ? [b.x + 21, b.y + 6] : b.x > 32 ? [b.x - 21, b.y + 6] : [b.x, b.y + 30];
      p.text(String(levers[b.i]), x, y, { s: 17 });
    }
  for (const { id, at: [x, y], look, name } of plan.lamps) {
    const lit = v[id] === 1;
    if (look === 'bell') draw.bell(p, x, y, lit);
    else draw.bulb(p, x, y, lit, look === 'red' ? COLOR.red : look === 'green' ? COLOR.green : undefined);
    p.text(name, x, y + 41, { s: 15 });
  }
  for (const [, letter, at] of plan.tags ?? []) draw.tag(p, ...at, letter);
  for (const [t, x, y] of plan.words ?? []) p.text(t, x, y, { s: 15 });
  return { w: plan.w, h: plan.h, ink: p.ink, balls };
}

// ---------- gli schemi ----------
const LAMP = (x: number, y: number, name = 'lampada'): Lamp[] => [{ id: 'L', at: [x, y], name }];
type Bridge = 'NPN' | 'PNP';

const single = (t: Bridge, hand: boolean): Plan =>
  hand
    ? { w: 300, h: 108, levers: 1, hand, parts: [[t, 148, 52]], battery: [28, 52], lamps: LAMP(268, 52), wires: [['P>p1:0'], ['A>p1:1'], ['p1>L']] }
    : { w: 300, h: 158, levers: 1, parts: [[t, 150, 67]], battery: [28, 55], lamps: LAMP(268, 55), wires: [['P>p1:0'], ['A>p1:1', [], { ball: [150, 136] }], ['p1>L']] };
const inRow = (t: Bridge, hand: boolean): Plan => ({
  ...single(t, hand), levers: 2,
  parts: hand ? [[t, 104, 52], [t, 192, 52]] : [[t, 102, 67], [t, 192, 67]],
  wires: [['P>p1:0'], ['p1>p2:0'], ['p2>L'], ['A>p1:1', [], { ball: [102, 136] }], ['B>p2:1', [], { ball: [192, 136] }]],
});
const sideBySide = (t: Bridge, hand: boolean): Plan => {
  const [a, b, top, low, mid] = hand ? [52, 152, 52, 152, 102] : [67, 194, 55, 182, 118.5];
  return {
    w: 300, h: hand ? 192 : 282, levers: 2, hand, battery: [28, mid], lamps: LAMP(268, mid), parts: [[t, 148, a], [t, 148, b]],
    wires: [
      ['P>p1:0', [[74, mid], [74, top]]], ['P>p2:0', [[74, mid], [74, low]]], ['p1>L', [[222, top], [222, mid]]], ['p2>L', [[222, low], [222, mid]]],
      ['A>p1:1', [], { ball: [148, a + 58] }], ['B>p2:1', [], { ball: [148, b + 62] }],
    ],
  };
};

export const PLANS = {
  ponte: single('NPN', true),
  andPonti: inRow('NPN', true), andDentro: inRow('NPN', false),
  orPonti: sideBySide('NPN', true), orDentro: sideBySide('NPN', false),
  notPonti: single('PNP', true), notDentro: single('PNP', false),
  nandPonti: sideBySide('PNP', true), nandDentro: sideBySide('PNP', false),
  diodo: { w: 300, h: 108, levers: 1, flip: true, heads: ['freccia'], parts: [['DIODO', 148, 52]], battery: [28, 52], lamps: LAMP(268, 52), wires: [['P>p1:0'], ['p1>L']] },
  citofono: {
    w: 300, h: 178, levers: 2, parts: [['LED', 128, 48], ['LED', 128, 130]], A: [24, 48], B: [24, 130],
    lamps: [{ id: 'L', at: [262, 89], name: 'campanello', look: 'bell' }],
    wires: [['A>p1:0'], ['B>p2:0'], ['p1>L', [[205, 48], [205, 89]]], ['p2>L', [[205, 130], [205, 89]]]],
  },
  comando: { ...single('NPN', false), heads: ['comando'], words: [['comando', 196, 122]] },
  dispettoso: { ...single('PNP', false), heads: ['comando'], words: [['comando', 196, 122]] },
  semaforo: {
    w: 300, h: 266, levers: 1, battery: [28, 112], parts: [['NPN', 148, 67], ['PNP', 148, 182]],
    lamps: [{ id: 'L1', at: [262, 55], name: 'verde', look: 'green' }, { id: 'L2', at: [262, 170], name: 'rosso', look: 'red' }],
    wires: [['P>p1:0', [[74, 112], [74, 55]]], ['P>p2:0', [[74, 112], [74, 170]]], ['p1>L1'], ['p2>L2'], ['A>p1:1', [], { ball: [148, 122] }], ['A>p2:1', [], { ball: [148, 242] }]],
  },
  notNand: { w: 340, h: 104, levers: 1, A: [24, 46], parts: [['NAND', 160, 46]], lamps: LAMP(308, 46), wires: [['A>p1:0', [[82, 46], [82, 34]]], ['A>p1:1', [[82, 46], [82, 58]]], ['p1>L']] },
  andNand: {
    w: 340, h: 130, levers: 2, A: [24, 30], B: [24, 88], parts: [['NAND', 106, 58], ['NAND', 224, 58]], lamps: LAMP(312, 58),
    wires: [['A>p1:0', [[50, 30], [50, 46]]], ['B>p1:1', [[50, 88], [50, 70]]], ['p1>p2:0', [[170, 58], [170, 46]]], ['p1>p2:1', [[170, 58], [170, 70]]], ['p2>L']],
  },
  orNand: {
    w: 340, h: 184, levers: 2, A: [24, 42], B: [24, 134], parts: [['NAND', 108, 42], ['NAND', 108, 134], ['NAND', 226, 88]], lamps: LAMP(312, 88),
    wires: [
      ['A>p1:0', [[54, 42], [54, 30]]], ['A>p1:1', [[54, 42], [54, 54]]], ['B>p2:0', [[54, 134], [54, 122]]], ['B>p2:1', [[54, 134], [54, 146]]],
      ['p1>p3:0', [[172, 42], [172, 76]]], ['p2>p3:1', [[172, 134], [172, 100]]], ['p3>L'],
    ],
  },
  scale: {
    w: 420, h: 206, levers: 2, parts: [['OR', 140, 50], ['NAND', 140, 150], ['AND', 290, 100]], lamps: LAMP(386, 100, 'luce'),
    tags: [['p1', 'C', [205, 50]], ['p2', 'D', [212, 150]]],
    wires: [
      ['A>p1:0', [[78, 30], [78, 38]], { ball: [40, 30] }], ['B>p1:1', [[78, 70], [78, 62]], { ball: [40, 70] }],
      ['A>p2:0', [[78, 130], [78, 138]], { ball: [40, 130] }], ['B>p2:1', [[78, 170], [78, 162]], { ball: [40, 170] }],
      ['p1>p3:0', [[234, 50], [234, 88]]], ['p2>p3:1', [[234, 150], [234, 112]]], ['p3>L'],
    ],
  },
  somma: {
    w: 420, h: 218, levers: 2,
    parts: [['AND', 190, 52], ['OR', 0, 0, { hide: true }], ['NAND', 0, 0, { hide: true }], ['AND', 190, 154, { as: 'XOR' }]],
    lamps: [{ id: 'L1', at: [330, 52], name: 'vale 2' }, { id: 'L2', at: [330, 154], name: 'vale 1' }],
    wires: [
      ['A>p1:0', [[128, 32], [128, 40]], { ball: [84, 32] }], ['B>p1:1', [[128, 72], [128, 64]], { ball: [84, 72] }], ['p1>L1'],
      ...['A>p2:0', 'B>p2:1', 'A>p3:0', 'B>p3:1', 'p2>p4:0', 'p3>p4:1'].map((w): Plan['wires'][number] => [w, [], { hide: true }]), ['p4>L2'],
    ],
    extra: [{ of: 'A', ball: [84, 134], path: [[128, 134], [128, 142], [157, 142]] }, { of: 'B', ball: [84, 174], path: [[128, 174], [128, 166], [157, 166]] }],
  },
  notVero: {
    w: 300, h: 288, levers: 1, battery: [28, 32], parts: [['PNP', 142, 92, { up: true }], ['NPN', 142, 200, { up: true }]], lamps: LAMP(264, 146, 'uscita'), ground: [154, 256],
    wires: [['P>p1:0', [[154, 32]]], ['p1>L', [[154, 146]]], ['p1>p2:0', [[154, 146]]], ['A>p1:1', [], { ball: [64, 92] }], ['A>p2:1', [], { ball: [64, 200] }]],
    extra: [{ path: [[154, 236], [154, 256]] }],
  },
  nandVero: {
    w: 340, h: 408, levers: 2, battery: [24, 32], lamps: LAMP(308, 164, 'uscita'), ground: [172, 376],
    parts: [['PNP', 100, 106, { up: true }], ['PNP', 220, 106, { up: true }], ['NPN', 160, 220, { up: true }], ['NPN', 160, 320, { up: true }]],
    wires: [
      ['P>p1:0', [[112, 32]]], ['P>p2:0', [[112, 32], [232, 32]]],
      ['p1>L', [[112, 164], [172, 164], [232, 164]]], ['p2>L', [[232, 164]]], ['p1>p3:0', [[112, 164], [172, 164]]], ['p2>p3:0', [[232, 164], [172, 164]]], ['p3>p4:0'],
      ['A>p1:1', [], { ball: [34, 106] }], ['B>p2:1', [], { ball: [158, 106] }], ['A>p3:1', [], { ball: [84, 220] }], ['B>p4:1', [], { ball: [84, 320] }],
    ],
    extra: [{ path: [[172, 356], [172, 376]] }],
  },
} satisfies Record<string, Plan>;
