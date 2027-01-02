// Gli schemi del quaderno. Ognuno è un circuito vero, provato con lo stesso simulatore del gioco:
// tabella, ponti e fili accesi vengono da lì, quindi il disegno non può dire una cosa diversa dalla tabella.
import { LEVERS, ROWS, currents, isGate, isLever, isMachine, isTransistor, simulate, type Bit, type Circuit, type Piece, type Run } from '../game/circuit';
import * as draw from './parts';
import { COLOR, Pad, type Ink, type P } from './pencil';
import { alarmOnBoard, alarmOnPaper, andOnBoard, andOnPaper, blinkOnBoard, blinkOnPaper, nandOnBoard, nandOnPaper, notOnBoard, notOnPaper, orOnBoard, orOnPaper, type Ball, type Real } from './workshop';

export interface Lamp { id: string; at: P; name: string; look?: 'bell' | 'green' | 'red'; /** il nome sta di fianco, non sotto */ side?: boolean }
export interface Plan {
  w: number;
  h: number;
  levers: 1 | 2 | 3 | 4;
  /** le leve che sono pulsanti */
  buttons?: number[];
  /** la macchina ricorda: la risposta dipende anche dalle mosse di prima */
  memory?: boolean;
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
  C?: P;
  D?: P;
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
  /** un circuito da costruire davvero: si disegna a modo suo, ma se il LED è acceso lo dice sempre il simulatore */
  real?: (p: Pad, now: Real) => Ball[];
}

function wiring(plan: Plan, levers: Bit[]): { circuit: Circuit; levers: Bit[] } {
  const parts = plan.parts.map(([type, x, y], i) => ({ id: `p${i + 1}`, type, x, y, turned: !!plan.flip && i === 0 && !levers[0] }));
  const wires = plan.wires.map(([w]) => ({ from: w.split('>')[0], to: w.split('>')[1] }));
  return { circuit: { parts, wires }, levers: plan.flip ? [1] : levers };
}

/** Lo schema dopo le mosse di prima (past) e con le leve messe così. Se non ricorda niente, contano solo le leve. */
function play(plan: Plan, levers: Bit[], past: Bit[][]): { circuit: Circuit; levers: Bit[]; run: Run } {
  const now = wiring(plan, levers.slice(0, plan.levers)), { circuit } = now;
  if (!plan.memory) return { ...now, run: simulate(circuit, now.levers) };
  let run = simulate(circuit, ROWS[plan.levers][0]);
  for (const l of [...past, levers]) run = simulate(circuit, l.slice(0, plan.levers), run.state);
  return { ...now, run };
}
/** Che cosa risponde lo schema a una prova: prima i fili di mezzo, poi le lampade. */
export function answer(plan: Plan, levers: Bit[], past: Bit[][] = []): Bit[] {
  const { values } = play(plan, levers, past).run, out = [...(plan.tags ?? []).map(([id]) => id), ...plan.lamps.map((l) => l.id)].map((id) => values[id] ?? null);
  if (out.includes(null)) throw new Error('uno schema del quaderno non si decide');
  return out as Bit[];
}
export const rows = (plan: Plan) => ROWS[plan.levers];

export interface Drawing { w: number; h: number; ink: Ink[]; /** le leve da toccare; flat: il filo parte di lato */ balls: { x: number; y: number; i: number; flat?: boolean }[] }

export function sketch(plan: Plan, levers: Bit[], past: Bit[][] = []): Drawing {
  const p = new Pad(), balls: Drawing['balls'] = [], { circuit, levers: on, run } = play(plan, levers, past);
  const flow = currents(circuit, on, run), v = run.values;
  if (plan.real) return { w: plan.w, h: plan.h, balls: plan.real(p, { down: on.map((x) => x === 1), lit: plan.lamps.map((l) => v[l.id] === 1) }), ink: p.ink };
  const ball = (i: number, at: P, next: P) => {
    if (!balls.some((b) => b.x === at[0] && b.y === at[1])) balls.push({ x: at[0], y: at[1], i, flat: next[1] === at[1] });
    const l = Math.hypot(next[0] - at[0], next[1] - at[1]) || 1;
    return [at[0] + ((next[0] - at[0]) * 13) / l, at[1] + ((next[1] - at[1]) * 13) / l] as P;
  };
  const kind = (i: number) => {
    const [t, , , o] = plan.parts[i];
    if (isMachine(t)) throw new Error('una scatola non ha la forma di una porta');
    return o?.as ?? (isGate(t) ? t : isTransistor(t) ? (plan.hand ? 'ponte' : 'transistor') : 'diodo');
  };
  const pin = (t: string): P => {
    const lamp = plan.lamps.find((l) => l.id === t);
    if (lamp) return [lamp.at[0] - 17, lamp.at[1]];
    if (t === 'P') return [plan.battery![0] + 14, plan.battery![1]];
    if (isLever(t)) return plan[t as 'A']!;
    const [id, k] = t.split(':'), [name, leg] = id.split('.'), i = Number(name.slice(1)) - 1, [type, x, y, o] = plan.parts[i];
    if (isMachine(type)) {
      // in un pezzo con più uscite la prima non ha nome, .u è l'ultima
      const [dx, dy] = k !== undefined ? draw.slot(type, Number(k)) : draw.slot(type, leg === 'u' ? (type === 'PIU' ? 1 : 2) : leg === 'd' ? 1 : 0, true);
      return [x + dx, y + dy];
    }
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
    const [from, to] = w.split('>'), end = pin(to), lead = isLever(from);
    const start = lead ? ball(LEVERS.indexOf(from), o?.ball ?? pin(from), via[0] ?? end) : pin(from);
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
    if (isMachine(t)) return draw.box(p, x, y, t);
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
      if (plan.buttons?.includes(b.i)) {
        draw.button(p, b.x, b.y, b.i);
        continue;
      }
      draw.lever(p, b.x, b.y, b.i);
      // la cifra sta dove non passa il filo
      const [x, y] = !b.flat ? [b.x + 21, b.y + 6] : b.x > 32 ? [b.x - 21, b.y + 6] : [b.x, b.y + 30];
      p.text(String(levers[b.i]), x, y, { s: 17 });
    }
  for (const { id, at: [x, y], look, name, side } of plan.lamps) {
    const lit = v[id] === 1;
    if (look === 'bell') draw.bell(p, x, y, lit);
    else draw.bulb(p, x, y, lit, look === 'red' ? COLOR.red : look === 'green' ? COLOR.green : undefined);
    if (side) p.text(name, x + 33, y + 5, { s: 15, a: 'start' });
    else p.text(name, x, y + 41, { s: 15 });
  }
  for (const [, letter, at] of plan.tags ?? []) draw.tag(p, ...at, letter);
  for (const [t, x, y] of plan.words ?? []) p.text(t, x, y, { s: 15 });
  return { w: plan.w, h: plan.h, ink: p.ink, balls };
}

// ---------- gli schemi ----------
const LAMP = (x: number, y: number, name = 'lampada'): Lamp[] => [{ id: 'L', at: [x, y], name }];
/** un NOT vero, con un transistor solo: sulla carta e sulla breadboard è lo stesso circuito */
/** Un circuito vero: le misure, come si disegna, e di che cosa è fatto per il simulatore. */
const realPlan = (parts: Piece[], wires: string[], more: Partial<Plan> = {}) => (w: number, h: number, real: Plan['real']): Plan => ({
  w, h, real, levers: 2, parts: parts.map((t) => [t, 0, 0]), battery: [0, 0], lamps: [{ id: 'L', at: [0, 0], name: 'LED' }], wires: wires.map((x) => [x]), ...more,
});
const realNot = realPlan(['PNP'], ['P>p1:0', 'A>p1:1', 'p1>L'], { levers: 1, heads: ['pulsante'] });
// un pulsante è un ponte che si unisce quando lo si preme, come un transistor con il suo comando
const realAnd = realPlan(['NPN', 'NPN'], ['P>p1:0', 'A>p1:1', 'p1>p2:0', 'B>p2:1', 'p2>L']);
const realOr = realPlan(['NPN', 'NPN'], ['P>p1:0', 'A>p1:1', 'P>p2:0', 'B>p2:1', 'p1>L', 'p2>L']);
const realNand = realPlan(['PNP', 'PNP'], ['P>p1:0', 'A>p1:1', 'P>p2:0', 'B>p2:1', 'p1>L', 'p2>L']);
// quello che esce torna indietro se B non è premuto; il LED è acceso se c'è il ricordo, oppure finché si preme A
const realAlarm = realPlan(['OR', 'PNP'], ['A>p1:0', 'p2>p1:1', 'p1>p2:0', 'B>p2:1', 'p1>L'], { memory: true });
// la leva è il turno: 0 il primo LED, 1 il secondo
const realBlink = realPlan(['PNP', 'NPN'], ['P>p1:0', 'A>p1:1', 'P>p2:0', 'A>p2:1', 'p1>L', 'p2>M'], { levers: 1, heads: ['turno'], lamps: [{ id: 'L', at: [0, 0], name: 'primo LED' }, { id: 'M', at: [0, 0], name: 'secondo LED' }] });
/** le lampade che scrivono un numero, con il valore scritto di fianco */
const worth = (name: string, id: string) => (at: P, as = id): Lamp => ({ id: as, at, name, side: true });
const four = worth('vale 4', 'L1'), two = worth('vale 2', 'L2'), one = worth('vale 1', 'L2');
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

  // ---------- le tecniche ----------
  /** la luce delle scale costruita riga per riga: ogni AND ne riconosce una */
  metodo: {
    w: 450, h: 208, levers: 2, parts: [['NOT', 104, 64], ['AND', 206, 52], ['NOT', 104, 138], ['AND', 206, 150], ['OR', 332, 101]], lamps: LAMP(416, 101, 'luce'),
    tags: [['p2', 'X', [262, 52]], ['p4', 'Y', [262, 150]]], words: [['aspetta 1 0', 206, 18], ['aspetta 0 1', 206, 194]],
    wires: [
      ['A>p2:0', [[152, 18], [152, 40]], { ball: [36, 18] }], ['B>p1:0', [], { ball: [36, 64] }], ['p1>p2:1'],
      ['A>p3:0', [], { ball: [36, 138] }], ['p3>p4:0'], ['B>p4:1', [[152, 184], [152, 162]], { ball: [36, 184] }],
      ['p2>p5:0', [[284, 52], [284, 89]]], ['p4>p5:1', [[284, 150], [284, 113]]], ['p5>L'],
    ],
  },
  /** con tre leve: si accende solo con 1 0 1 */
  unaRiga: {
    w: 450, h: 138, levers: 3, A: [36, 26], B: [36, 68], C: [36, 118], parts: [['NOT', 104, 68], ['AND', 206, 56], ['AND', 322, 68]], lamps: LAMP(416, 68),
    wires: [['A>p2:0', [[152, 26], [152, 44]]], ['B>p1:0'], ['p1>p2:1'], ['p2>p3:0'], ['C>p3:1', [[266, 118], [266, 80]]], ['p3>L']],
  },
  /** nelle regole di Boole ogni schema ha due macchine e due lampade, che vanno sempre d'accordo */
  doppioNot: {
    w: 300, h: 158, levers: 1, parts: [['NOT', 104, 36], ['NOT', 184, 36]],
    lamps: [{ id: 'L1', at: [266, 36], name: 'due NOT' }, { id: 'L2', at: [266, 110], name: 'nessun NOT' }],
    wires: [['A>p1:0', [], { ball: [36, 36] }], ['p1>p2:0'], ['p2>L1'], ['A>L2', [], { ball: [36, 110] }]],
  },
  nonTutte: {
    w: 306, h: 212, levers: 2, parts: [['NOT', 92, 32], ['NOT', 92, 82], ['OR', 190, 57], ['NAND', 190, 162]],
    lamps: [{ id: 'L1', at: [260, 57], name: 'almeno una giù' }, { id: 'L2', at: [260, 162], name: 'non tutte e due' }],
    wires: [
      ['A>p1:0', [], { ball: [36, 32] }], ['B>p2:0', [], { ball: [36, 82] }], ['p1>p3:0', [[147, 32], [147, 45]]], ['p2>p3:1', [[147, 82], [147, 69]]], ['p3>L1'],
      ['A>p4:0', [[147, 138], [147, 150]], { ball: [36, 138] }], ['B>p4:1', [[147, 186], [147, 174]], { ball: [36, 186] }], ['p4>L2'],
    ],
  },
  raccogli: {
    w: 306, h: 270, levers: 3, parts: [['AND', 112, 38], ['AND', 112, 112], ['OR', 198, 75], ['OR', 112, 228], ['AND', 198, 216]],
    lamps: [{ id: 'L1', at: [264, 75], name: 'tre pezzi' }, { id: 'L2', at: [264, 216], name: 'due pezzi' }],
    wires: [
      ['A>p1:0', [], { ball: [36, 26] }], ['B>p1:1', [[62, 59], [62, 50]], { ball: [36, 59] }], ['A>p2:0', [[62, 91], [62, 100]], { ball: [36, 91] }], ['C>p2:1', [], { ball: [36, 124] }],
      ['p1>p3:0', [[156, 38], [156, 63]]], ['p2>p3:1', [[156, 112], [156, 87]]], ['p3>L1'],
      ['A>p5:0', [[156, 174], [156, 204]], { ball: [36, 174] }], ['B>p4:0', [[62, 207], [62, 216]], { ball: [36, 207] }], ['C>p4:1', [], { ball: [36, 240] }], ['p4>p5:1'], ['p5>L2'],
    ],
  },
  /** ogni leva manda la corrente su una strada e stacca l'altra */
  bilancia: {
    w: 300, h: 266, levers: 2, parts: [['PNP', 148, 67], ['PNP', 148, 182]], lamps: LAMP(262, 112, 'lucina'),
    wires: [
      ['A>p1:0', [], { ball: [48, 55] }], ['B>p1:1', [], { ball: [148, 122] }], ['B>p2:0', [], { ball: [48, 170] }], ['A>p2:1', [], { ball: [148, 242] }],
      ['p1>L', [[220, 55], [220, 112]]], ['p2>L', [[220, 170], [220, 112]]],
    ],
  },
  giudici: {
    w: 460, h: 226, levers: 3, parts: [['AND', 146, 48], ['OR', 146, 140], ['AND', 258, 152], ['OR', 346, 94]], lamps: LAMP(424, 94, 'sipario'),
    wires: [
      ['A>p1:0', [[92, 26], [92, 36]], { ball: [48, 26] }], ['B>p1:1', [[92, 70], [92, 60]], { ball: [48, 70] }],
      ['A>p2:0', [[92, 118], [92, 128]], { ball: [48, 118] }], ['B>p2:1', [[92, 162], [92, 152]], { ball: [48, 162] }],
      ['p2>p3:0'], ['C>p3:1', [[206, 204], [206, 164]], { ball: [48, 204] }], ['p1>p4:0', [[300, 48], [300, 82]]], ['p3>p4:1', [[300, 152], [300, 106]]], ['p4>L'],
    ],
  },
  /** ognuna delle due luci ferma l'altra */
  primo: {
    w: 320, h: 238, levers: 2, memory: true, A: [36, 24], B: [36, 210], parts: [['NOT', 92, 68], ['AND', 180, 56], ['NOT', 92, 166], ['AND', 180, 178]],
    lamps: [{ id: 'L1', at: [286, 56], name: 'luce di A' }, { id: 'L2', at: [286, 178], name: 'luce di B' }],
    wires: [
      ['A>p2:0', [[138, 24], [138, 44]]], ['B>p4:1', [[138, 210], [138, 190]]], ['p1>p2:1'], ['p3>p4:0'], ['p2>L1', [[232, 56]]], ['p4>L2', [[248, 178]]],
      ['p2>p3:0', [[232, 56], [232, 106], [40, 106], [40, 166]]], ['p4>p1:0', [[248, 178], [248, 128], [54, 128], [54, 68]]],
    ],
  },

  // ---------- i numeri e le somme ----------
  luci: { w: 300, h: 190, levers: 3, A: [60, 32], B: [60, 95], C: [60, 158], parts: [], lamps: [four([180, 32]), two([180, 95]), one([180, 158], 'L3')], wires: [['A>L1'], ['B>L2'], ['C>L3']] },
  piu: {
    w: 320, h: 130, levers: 2, A: [36, 40], B: [36, 92], parts: [['PIU', 136, 66]], lamps: [two([226, 30], 'L1'), one([226, 100], 'L2')],
    wires: [['A>p1:0', [[70, 40], [70, 54]]], ['B>p1:1', [[70, 92], [70, 78]]], ['p1>L1', [[188, 54], [188, 30]]], ['p1.u>L2', [[188, 78], [188, 100]]]],
  },
  tre: {
    w: 440, h: 222, levers: 3, A: [36, 42], B: [36, 92], C: [36, 184], parts: [['PIU', 124, 66], ['PIU', 226, 160], ['OR', 318, 66]],
    lamps: [{ id: 'L1', at: [404, 66], name: 'vale 2' }, { id: 'L2', at: [404, 172], name: 'vale 1' }],
    wires: [
      ['A>p1:0', [[62, 42], [62, 54]]], ['B>p1:1', [[62, 92], [62, 78]]], ['p1>p3:0'], ['p1.u>p2:0', [[174, 78], [174, 148]]], ['C>p2:1', [[160, 184], [160, 172]]],
      ['p2>p3:1', [[274, 148], [274, 78]]], ['p3>L1'], ['p2.u>L2'],
    ],
  },
  calcolatrice: {
    w: 460, h: 306, levers: 4, A: [36, 52], B: [36, 206], C: [36, 104], D: [36, 258],
    parts: [['PIU', 118, 232], ['PIU', 118, 78], ['PIU', 234, 152], ['OR', 344, 78]],
    lamps: [{ id: 'L1', at: [426, 78], name: 'vale 4' }, { id: 'L2', at: [426, 164], name: 'vale 2' }, { id: 'L3', at: [426, 244], name: 'vale 1' }],
    wires: [
      ['A>p2:0', [[62, 52], [62, 66]]], ['C>p2:1', [[62, 104], [62, 90]]], ['B>p1:0', [[62, 206], [62, 220]]], ['D>p1:1', [[62, 258], [62, 244]]],
      ['p2>p4:0'], ['p2.u>p3:0', [[176, 90], [176, 140]]], ['p1>p3:1', [[176, 220], [176, 164]]], ['p3>p4:1', [[290, 140], [290, 90]]],
      ['p4>L1'], ['p3.u>L2'], ['p1.u>L3'],
    ],
  },

  // ---------- le macchine che ricordano ----------
  indietro: {
    w: 300, h: 126, levers: 1, memory: true, A: [36, 86], parts: [['OR', 146, 74]], lamps: [{ id: 'L', at: [262, 74], name: 'allarme', look: 'bell' }],
    wires: [['A>p1:1'], ['p1>L', [[212, 74]]], ['p1>p1:0', [[212, 74], [212, 24], [86, 24], [86, 62]]]],
  },
  museo: {
    w: 420, h: 196, levers: 2, memory: true, A: [36, 84], B: [36, 160], parts: [['OR', 132, 72], ['NOT', 132, 160], ['AND', 266, 84]],
    lamps: [{ id: 'L', at: [380, 84], name: 'allarme', look: 'bell' }],
    wires: [['A>p1:1'], ['B>p2:0'], ['p1>p3:0'], ['p2>p3:1', [[206, 160], [206, 96]]], ['p3>L', [[334, 84]]], ['p3>p1:0', [[334, 84], [334, 22], [74, 22], [74, 60]]]],
  },
  ricordo: {
    w: 300, h: 124, levers: 2, memory: true, A: [36, 36], B: [36, 90], parts: [['RICORDO', 142, 63]], lamps: [{ id: 'L', at: [256, 63], name: 'allarme', look: 'bell' }],
    wires: [['A>p1:0', [[66, 36], [66, 51]]], ['B>p1:1', [[66, 90], [66, 75]]], ['p1>L']],
  },
  foto: {
    w: 300, h: 124, levers: 2, memory: true, buttons: [1], A: [36, 36], B: [36, 90], parts: [['FOTO', 142, 63]], lamps: LAMP(256, 63, 'foto'),
    wires: [['A>p1:0', [[66, 36], [66, 51]]], ['B>p1:1', [[66, 90], [66, 75]]], ['p1>L']],
  },
  fotoDentro: {
    w: 430, h: 206, levers: 2, memory: true, buttons: [1], parts: [['NOT', 104, 138], ['AND', 206, 52], ['AND', 206, 150], ['RICORDO', 312, 101]], lamps: LAMP(402, 101, 'foto'),
    wires: [
      ['A>p2:0', [[124, 28], [124, 40]], { ball: [36, 28] }], ['B>p2:1', [[124, 72], [124, 64]], { ball: [36, 72] }],
      ['A>p1:0', [], { ball: [36, 138] }], ['p1>p3:0'], ['B>p3:1', [[124, 184], [124, 162]], { ball: [36, 184] }],
      ['p2>p4:0', [[256, 52], [256, 89]]], ['p3>p4:1', [[256, 150], [256, 113]]], ['p4>L'],
    ],
  },

  // ---------- il tempo ----------
  comodino: {
    w: 300, h: 158, levers: 1, memory: true, buttons: [0], A: [36, 126], parts: [['FOTO', 176, 90], ['NOT', 88, 78]], lamps: LAMP(266, 90),
    wires: [['p2>p1:0'], ['A>p1:1', [[134, 126], [134, 102]]], ['p1>L', [[228, 90]]], ['p1>p2:0', [[228, 90], [228, 24], [38, 24], [38, 78]]]],
  },
  tornello: {
    w: 460, h: 202, levers: 1, memory: true, buttons: [0], A: [36, 168], parts: [['CAMBIA', 104, 168], ['CAMBIA', 212, 100], ['CAMBIA', 320, 32]],
    lamps: [four([396, 32]), two([396, 100]), one([396, 168], 'L3')],
    wires: [['A>p1:0'], ['p1>L3', [[158, 168]]], ['p1>p2:0', [[158, 168], [158, 100]]], ['p2>L2', [[266, 100]]], ['p2>p3:0', [[266, 100], [266, 32]]], ['p3>L1']],
  },

  // ---------- gli indirizzi ----------
  cassetti: {
    w: 440, h: 292, levers: 2, A: [36, 64], B: [36, 218],
    parts: [['NOT', 112, 64], ['NOT', 112, 218], ['AND', 282, 42], ['AND', 282, 110], ['AND', 282, 178], ['AND', 282, 246]],
    lamps: (['cerchio', 'quadrato', 'triangolo', 'cuore'] as const).map((name, i) => ({ id: `L${i + 1}`, at: [352, 42 + i * 68] as P, name, side: true })),
    wires: [
      ['A>p1:0', [[60, 64]]], ['B>p2:0', [[72, 218]]],
      ['p1>p3:0', [[176, 64], [176, 30]]], ['p1>p4:0', [[176, 64], [176, 98]]],
      ['p2>p3:1', [[206, 218], [206, 190], [206, 54]]], ['B>p4:1', [[72, 218], [72, 122]]],
      ['A>p5:0', [[60, 64], [60, 166]]], ['p2>p5:1', [[206, 218], [206, 190]]],
      ['A>p6:0', [[60, 64], [60, 166], [60, 246], [232, 246], [232, 234]]], ['B>p6:1', [[72, 218], [72, 258]]],
      ['p3>L1'], ['p4>L2'], ['p5>L3'], ['p6>L4'],
    ],
  },
  dueFinestre: {
    w: 440, h: 262, levers: 3, memory: true, buttons: [2], parts: [['NOT', 98, 176], ['AND', 190, 64], ['AND', 190, 188], ['FOTO', 300, 52], ['FOTO', 300, 176]],
    lamps: [{ id: 'L1', at: [400, 52], name: 'in alto' }, { id: 'L2', at: [400, 176], name: 'in basso' }],
    wires: [
      ['A>p2:0', [[122, 40], [122, 52]], { ball: [36, 40] }], ['C>p2:1', [[122, 86], [122, 76]], { ball: [36, 86] }], ['p2>p4:1'], ['B>p4:0', [[250, 18], [250, 40]], { ball: [214, 18] }],
      ['A>p1:0', [], { ball: [36, 176] }], ['p1>p3:0'], ['C>p3:1', [[122, 224], [122, 200]], { ball: [36, 224] }], ['p3>p5:1'], ['B>p5:0', [[250, 142], [250, 164]], { ball: [214, 142] }],
      ['p4>L1'], ['p5>L2'],
    ],
  },

  // ---------- gli esempi, un passo alla volta ----------
  /** la scatola da fuori: la pila non si vede, ed è proprio questa la domanda */
  notFuori: { w: 300, h: 104, levers: 1, A: [36, 46], parts: [['NOT', 146, 46]], lamps: LAMP(262, 46), wires: [['A>p1:0'], ['p1>L']] },
  /** si apre solo con il 5: su A e C, giù B */
  cinque: {
    w: 306, h: 176, levers: 3, A: [36, 24], B: [36, 132], C: [36, 74], parts: [['AND', 112, 49], ['NOT', 112, 132], ['AND', 206, 88]], lamps: LAMP(274, 88, 'forziere'),
    words: [['vale 4', 36, 51], ['vale 1', 36, 101], ['vale 2', 36, 159]],
    wires: [['A>p1:0', [[68, 24], [68, 37]]], ['C>p1:1', [[68, 74], [68, 61]]], ['B>p2:0'], ['p1>p3:0', [[162, 49], [162, 76]]], ['p2>p3:1', [[162, 132], [162, 100]]], ['p3>L']],
  },
  /** la stessa macchina, con le leve su altri fili: si apre solo con il 3 */
  tre3: {
    w: 306, h: 176, levers: 3, A: [36, 132], B: [36, 24], C: [36, 74], parts: [['AND', 112, 49], ['NOT', 112, 132], ['AND', 206, 88]], lamps: LAMP(274, 88, 'forziere'),
    words: [['vale 2', 36, 51], ['vale 1', 36, 101], ['vale 4', 36, 159]],
    wires: [['B>p1:0', [[68, 24], [68, 37]]], ['C>p1:1', [[68, 74], [68, 61]]], ['A>p2:0'], ['p1>p3:0', [[162, 49], [162, 76]]], ['p2>p3:1', [[162, 132], [162, 100]]], ['p3>L']],
  },
  giorno: {
    w: 306, h: 150, levers: 3, A: [36, 26], B: [36, 74], C: [36, 122], parts: [['AND', 106, 50], ['OR', 196, 86]], lamps: LAMP(268, 86, 'portone'),
    wires: [['A>p1:0', [[64, 26], [64, 38]]], ['B>p1:1', [[64, 74], [64, 62]]], ['p1>p2:0', [[152, 50], [152, 74]]], ['C>p2:1', [[152, 122], [152, 98]]], ['p2>L']],
  },
  notte: {
    w: 306, h: 150, levers: 3, A: [36, 26], B: [36, 74], C: [36, 122], parts: [['OR', 106, 50], ['AND', 196, 86]], lamps: LAMP(268, 86, 'portone'),
    wires: [['A>p1:0', [[64, 26], [64, 38]]], ['B>p1:1', [[64, 74], [64, 62]]], ['p1>p2:0', [[152, 50], [152, 74]]], ['C>p2:1', [[152, 122], [152, 98]]], ['p2>L']],
  },
  /** A e B dicono un numero, C ne aggiunge uno */
  piuUno: {
    w: 440, h: 206, levers: 3, A: [36, 58], B: [36, 124], C: [36, 180], parts: [['PIU', 124, 152], ['PIU', 242, 70]], lamps: [four([346, 32]), two([346, 96]), one([346, 164], 'L3')],
    tags: [['p1', 'D', [184, 112]]],
    wires: [
      ['B>p1:0', [[62, 124], [62, 140]]], ['C>p1:1', [[62, 180], [62, 164]]], ['A>p2:0'], ['p1>p2:1', [[184, 140], [184, 82]]], ['p1.u>L3'],
      ['p2>L1', [[300, 58], [300, 32]]], ['p2.u>L2', [[300, 82], [300, 96]]],
    ],
  },
  fermata: {
    w: 420, h: 196, levers: 2, memory: true, buttons: [0], A: [36, 84], B: [36, 160], parts: [['OR', 132, 72], ['NOT', 132, 160], ['AND', 266, 84]], lamps: LAMP(380, 84, 'cartello'),
    wires: [['A>p1:1'], ['B>p2:0'], ['p1>p3:0'], ['p2>p3:1', [[206, 160], [206, 96]]], ['p3>L', [[334, 84]]], ['p3>p1:0', [[334, 84], [334, 22], [74, 22], [74, 60]]]],
  },
  pecore: {
    w: 370, h: 134, levers: 1, memory: true, buttons: [0], A: [36, 100], parts: [['CAMBIA', 104, 100], ['CAMBIA', 212, 32]], lamps: [two([296, 32], 'L1'), one([296, 100])],
    wires: [['A>p1:0'], ['p1>L2', [[158, 100]]], ['p1>p2:0', [[158, 100], [158, 32]]], ['p2>L1']],
  },
  /** l'AND fa la guardia davanti allo scatto */
  diario: {
    w: 400, h: 172, levers: 3, memory: true, buttons: [2], A: [36, 92], B: [36, 28], C: [36, 142], parts: [['AND', 140, 104], ['FOTO', 250, 92]], lamps: LAMP(354, 92, 'diario'),
    words: [['chiave', 36, 65], ['cuore', 78, 20]],
    wires: [['A>p1:0'], ['C>p1:1', [[80, 142], [80, 116]]], ['p1>p2:1'], ['B>p2:0', [[196, 28], [196, 80]]], ['p2>L']],
  },

  // ---------- da costruire davvero ----------
  notSchema: realNot(306, 256, notOnPaper),
  notMontato: realNot(468, 274, notOnBoard),
  andSchema: realAnd(330, 204, andOnPaper),
  andMontato: realAnd(468, 274, andOnBoard),
  orSchema: realOr(330, 204, orOnPaper),
  orMontato: realOr(468, 274, orOnBoard),
  nandSchema: realNand(430, 232, nandOnPaper),
  nandMontato: realNand(520, 274, nandOnBoard),
  allarmeSchema: realAlarm(494, 262, alarmOnPaper),
  allarmeMontato: realAlarm(520, 274, alarmOnBoard),
  luciSchema: realBlink(462, 264, blinkOnPaper),
  luciMontate: realBlink(546, 274, blinkOnBoard),
} satisfies Record<string, Plan>;
