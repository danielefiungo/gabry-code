// Simulatore dei circuiti. Nessuna dipendenza dalla grafica.

export type Bit = 0 | 1;
export type Gate = 'AND' | 'OR' | 'NOT' | 'NAND';
export const ALL_GATES: Gate[] = ['AND', 'OR', 'NOT', 'NAND'];
/** I componenti veri: la corrente li attraversa. NPN è il transistor, PNP quello dispettoso, FILO un ponticello. */
export type Comp = 'DIODO' | 'LED' | 'NPN' | 'PNP' | 'FILO';
export const ALL_COMPS: Comp[] = ['DIODO', 'LED', 'NPN', 'PNP'];
/**
 * Una macchina già costruita che torna come pezzo. PIU è «Uno più uno». Le altre hanno una memoria loro, tranne CASSETTI,
 * che ha dentro quello che ci si è messo: RICORDO è l'allarme del museo, FOTO la macchina fotografica, CAMBIA la lampada da comodino,
 * OROLOGIO la freccia dell'auto, CONTA il tornello, MEMORIA quattro posti in cui scrivere e rileggere.
 */
export type Machine = 'PIU' | 'RICORDO' | 'FOTO' | 'CAMBIA' | 'OROLOGIO' | 'CONTA' | 'MEMORIA' | 'CASSETTI';
export const ALL_MACHINES: Machine[] = ['PIU', 'RICORDO', 'FOTO', 'CAMBIA', 'OROLOGIO', 'CONTA', 'MEMORIA', 'CASSETTI'];
export type Piece = Gate | Comp | Machine;

export const GATES: Record<Gate, { inputs: 1 | 2; f: (a: Bit, b: Bit) => Bit; meaning: string }> = {
  AND: { inputs: 2, f: (a, b) => (a & b) as Bit, meaning: 'tutti e due' },
  OR: { inputs: 2, f: (a, b) => (a | b) as Bit, meaning: 'almeno uno' },
  NOT: { inputs: 1, f: (a) => (1 - a) as Bit, meaning: 'il contrario' },
  NAND: { inputs: 2, f: (a, b) => (1 - (a & b)) as Bit, meaning: 'il contrario di AND' },
};
/** name è la scritta sotto il disegno, where dice dove si incontra nella vita di tutti i giorni. */
export const COMPS: Record<Comp | Machine, { inputs: 1 | 2 | 3 | 4; name: string; meaning: string; where: string }> = {
  DIODO: { inputs: 1, name: 'diodo', meaning: 'la corrente va solo dove guarda la freccia', where: 'Lo trovi nei caricabatterie.' },
  LED: { inputs: 1, name: 'LED', meaning: 'un diodo che fa luce', where: 'Lo trovi nei semafori e nelle torce. Quello vero vuole vicino una resistenza.' },
  NPN: { inputs: 2, name: 'transistor', meaning: 'la corrente unisce il ponte', where: 'In un telefono ce ne sono miliardi.' },
  PNP: { inputs: 2, name: 'transistor dispettoso', meaning: 'la corrente stacca il ponte', where: 'Nei computer lavora in coppia con l’altro.' },
  FILO: { inputs: 1, name: 'filo', meaning: 'la corrente va e torna', where: '' },
  PIU: { inputs: 2, name: 'PIÙ', meaning: 'conta quanti 1 riceve', where: 'È la tua macchina «Uno più uno». Nei computer si chiama semisommatore.' },
  RICORDO: { inputs: 2, name: 'RICORDO', meaning: 'la matita scrive, la gomma cancella', where: 'È il tuo allarme del museo, chiuso in una scatola.' },
  FOTO: { inputs: 2, name: 'FOTO', meaning: 'ricorda quello che vede quando lasci lo scatto', where: 'Come la tua macchina fotografica, ma scatta solo nell’istante in cui lasci. Nei computer ce ne sono milioni.' },
  CAMBIA: { inputs: 1, name: 'CAMBIA', meaning: 'a ogni colpo cambia', where: 'È la tua lampada da comodino, chiusa in una scatola.' },
  OROLOGIO: { inputs: 1, name: 'OROLOGIO', meaning: 'finché riceve 1, batte il tempo', where: 'È la tua freccia dell’auto. In un computer batte miliardi di volte al secondo.' },
  CONTA: { inputs: 2, name: 'CONTA', meaning: 'conta i colpi, e la gomma lo riporta a zero', where: 'È il tuo tornello dello zoo, chiuso in una scatola.' },
  MEMORIA: { inputs: 4, name: 'MEMORIA', meaning: 'quattro posti in cui scrivere e rileggere', where: 'È la tua casa con due finestre, raddoppiata. In un telefono i posti sono miliardi.' },
  CASSETTI: { inputs: 3, name: 'CASSETTI', meaning: 'gli dici quale cassetto, e ti dà quello che c’è dentro', where: 'I programmi dei computer stanno in cassetti così.' },
};
export const isGate = (t: Piece | null | undefined): t is Gate => !!t && t in GATES;
/** Porte logiche e macchine: ricevono 0 e 1 e rispondono 0 e 1, senza corrente che le attraversa. */
export const isMachine = (t: Piece | null | undefined): t is Machine => ALL_MACHINES.includes(t as Machine);
export const isLogic = (t: Piece | null | undefined): t is Gate | Machine => isGate(t) || isMachine(t);
export const isTransistor = (t: Piece | null | undefined) => t === 'NPN' || t === 'PNP';
/** I pezzi con la freccia: toccandoli si girano. */
export const turns = (t: Piece | null | undefined) => t === 'DIODO' || t === 'LED';
export const inputsOf = (t: Piece) => (isGate(t) ? GATES[t] : COMPS[t]).inputs;
/** I numeri dei suoi ingressi: 0, 1… */
export const ins = (t: Piece) => Array.from({ length: inputsOf(t) }, (_, n) => n);
export const meaningOf = (t: Piece) => (isGate(t) ? GATES[t] : COMPS[t]).meaning;
/** Il nome da usare in una frase. */
export const nameOf = (t: Piece) => (isGate(t) ? t : COMPS[t].name);

/** Un pezzo sul banco. x e y vanno da 0 a 1 dentro l'area libera (y = 0 in alto). */
export interface Part {
  id: string;
  type: Piece | null;
  x: number;
  y: number;
  /** posto da riempire, vuoto o con un ponticello */
  slot?: boolean;
  /** scatola misteriosa: il tipo è nascosto */
  box?: boolean;
  /** diodo o LED con la freccia verso sinistra */
  turned?: boolean;
  /** pezzo guasto: la sua uscita non cambia mai */
  stuck?: Bit;
  /** nei pezzi con due uscite, quale è guasta */
  leg?: 0 | 1;
  /** quante volte è stato sostituito */
  rev?: number;
  /** che cosa c'è in ogni cassetto: una nota per uscita, la prima vale 4 */
  notes?: number[];
}

/**
 * Un filo va da un'uscita a un ingresso.
 * Uscite: "A", "B"… (leve), "P" (pila), "p1", "p2"… (pezzi). Ingressi: "p1:0", "p1:1", "L", "L1", "L2".
 * Nel PIÙ "p1" è l'uscita che vale due e "p1.u" quella che vale uno. In CONTA e CASSETTI sono tre: "p1", "p1.d" e "p1.u".
 * Nei transistor ":0" è la strada e ":1" il comando. Nei diodi ":0" è il morsetto di sinistra.
 */
export interface Wire {
  from: string;
  to: string;
}

export interface Circuit {
  parts: Part[];
  wires: Wire[];
  /** leve e porte logiche danno una corrente piccola: comanda un transistor, ma non accende niente */
  weak?: boolean;
}

/** null = valore non ancora noto (modalità passo passo). */
export type Values = Record<string, Bit | null>;

/** Le leve, dall'alto in basso. */
export const LEVERS = ['A', 'B', 'C', 'D'];
export const isLever = (t: string) => LEVERS.includes(t);
export const isOutput = (t: string) => isLever(t) || /^(P|p\d+(\.[du])?)$/.test(t);
export const isLamp = (t: string) => t[0] === 'L';
export const partOf = (t: string) => t.split(/[:.]/)[0];
/** Le uscite di un pezzo, dall'alto in basso. */
export const outsOf = (p: { id: string; type: Piece | null }) => (p.type === 'PIU' ? [p.id, p.id + '.u'] : p.type === 'CONTA' || p.type === 'CASSETTI' ? [p.id, p.id + '.d', p.id + '.u'] : [p.id]);
/** Che cosa risponde un pezzo che non ricorda niente, un valore per uscita. */
export const answers = (t: Gate | Machine, a: Bit, b: Bit): Bit[] => (isGate(t) ? [GATES[t].f(a, b)] : [(a & b) as Bit, (a ^ b) as Bit]);
export const wireId = (w: Wire) => w.from + '>' + w.to;
/** Il banco dei componenti veri: qui più fili possono arrivare allo stesso morsetto. */
export const isElectric = (c: { parts: { type: Piece | null }[] }) => c.parts.some((p) => p.type && !isLogic(p.type));

/** Il valore che arriva a un ingresso. Un ingresso scollegato vale 0. */
export function read(c: Circuit, v: Values, to: string): Bit | null {
  const list = c.wires.filter((w) => w.to === to);
  if (!list.length) return 0;
  return list.some((w) => v[w.from] === null) ? null : (v[to] ?? 0);
}

/** I passaggi dentro un pezzo, da un morsetto all'altro. on: il ponte del transistor è chiuso. */
function roads(p: Part, on: Bit): [string, string][] {
  const a = p.id + ':0', b = p.id;
  if (p.type === 'FILO') return [[a, b], [b, a]];
  if (turns(p.type)) return [p.turned ? [b, a] : [a, b]];
  return isTransistor(p.type) && on ? [[a, b]] : [];
}
const sources = (levers: Bit[]) => ['P', ...LEVERS.filter((_, i) => levers[i])];
/** Le porte logiche accese: anche da loro parte corrente. */
const gatesOn = (c: Circuit, state: Record<string, Bit>) => c.parts.filter((p) => isLogic(p.type)).flatMap(outsOf).filter((id) => state[id]);

/**
 * I morsetti raggiunti dalla corrente. Lungo i fili va in tutti e due i versi: se due fili si incontrano può tornare indietro.
 * state: uscita di ogni porta logica, oppure ponte chiuso di ogni transistor.
 */
function spread(c: Circuit, from: string[], state: Record<string, Bit>): Set<string> {
  const live = new Set(from);
  const links = [...c.wires.flatMap((w): [string, string][] => [[w.from, w.to], [w.to, w.from]]), ...c.parts.flatMap((p) => roads(p, state[p.id]))];
  for (let more = true; more; ) {
    more = false;
    for (const [a, b] of links)
      if (live.has(a) && !live.has(b)) {
        live.add(b);
        more = true;
      }
  }
  return live;
}

/**
 * Le uscite da cui parte la corrente grande: la pila, e i ponti che la fanno proseguire. Contano i fili e non le leve: un ponte staccato la ferma, ma la strada resta sua.
 * Da una leva e da una porta logica esce sempre quella piccola.
 */
export function powered(c: Circuit): string[] {
  const reach = spread(c, ['P'], Object.fromEntries(c.parts.map((p) => [p.id, 1])));
  return ['P', ...c.parts.filter((p) => p.type && !isLogic(p.type) && reach.has(p.id)).map((p) => p.id)];
}

export interface Run {
  /** null dove la macchina cambia idea di continuo: una cifra ferma direbbe il falso */
  values: Values;
  stable: boolean;
  /** uscita di ogni porta logica, oppure ponte chiuso di ogni transistor */
  state: Record<string, Bit>;
}

// ---------- i pezzi che ricordano ----------
/** Quelli da cui il tempo passa: con loro sul banco il simulatore lavora a istanti. */
const TIMED: Piece[] = ['RICORDO', 'FOTO', 'CAMBIA', 'OROLOGIO', 'CONTA', 'MEMORIA'];
export const isTimed = (c: Circuit) => c.parts.some((p) => TIMED.includes(p.type!) || p.type === 'CASSETTI');
export type State = Record<string, Bit>;
/** Quello che c'è nei quattro posti di una MEMORIA. */
export const cellsOf = (id: string, s: State): Bit[] => [0, 1, 2, 3].map((k) => s[`${id}#${k}`] ?? 0);
const number = (bits: Bit[]) => bits.reduce((n: number, x) => 2 * n + x, 0);
const bits = (n: number) => [4, 2, 1].map((k) => (n & k ? 1 : 0) as Bit);

/** Quanto vale un morsetto, con i pezzi in questo stato. */
const sense = (c: Circuit, levers: Bit[], s: State) => (t: string): Bit => {
  const w = c.wires.find((w) => w.to === t);
  return !w ? 0 : w.from === 'P' ? 1 : isLever(w.from) ? (levers[LEVERS.indexOf(w.from)] ?? 0) : (s[w.from] ?? 0);
};
/**
 * Un istante: tutti i pezzi guardano insieme quello che ricevono, poi rispondono insieme. Così l'ordine dei pezzi non conta.
 * beat: gli orologi battono. wake: arriva la corrente, e i pezzi che ricordano partono da zero senza contare niente.
 */
export function instant(c: Circuit, levers: Bit[], s: State, { beat = false, wake = false } = {}): State {
  const at = sense(c, levers, s), next: State = {};
  for (const p of c.parts) {
    if (!p.type) continue;
    const [a, b, d, w] = [0, 1, 2, 3].map((n) => at(`${p.id}:${n}`)), outs = outsOf(p), now = outs.map((id) => s[id] ?? 0), was = `${p.id}#was`;
    const edge = (x: Bit) => {
      next[was] = x;
      return !wake && s[was] === 1 && !x; // tutto succede quando si lascia: da 1 a 0
    };
    const say = (v: Bit[]) => outs.forEach((id, k) => (next[id] = v[k]));
    if (isGate(p.type) || p.type === 'PIU') say(answers(p.type, a, b));
    else if (p.type === 'CASSETTI') say(bits(p.notes?.[number([a, b, d])] ?? 0));
    else if (p.type === 'FOTO') say(edge(b) ? [a] : now);
    else if (p.type === 'CAMBIA') say(edge(a) ? [(1 - now[0]) as Bit] : now);
    else if (p.type === 'CONTA') say(edge(a) && !b ? bits((number(now) + 1) % 8) : b && !wake ? [0, 0, 0] : now);
    else if (p.type === 'RICORDO') say(wake ? now : [((now[0] | a) & (1 - b)) as Bit]);
    else if (p.type === 'OROLOGIO') say([(a && !wake ? (beat ? 1 - now[0] : now[0]) : 0) as Bit]);
    else if (p.type === 'MEMORIA') {
      const cells = cellsOf(p.id, s), k = 2 * a + b;
      if (edge(w)) cells[k] = d; // scrive quando si lascia, come le FOTO che ci sono dentro
      cells.forEach((v, i) => (next[`${p.id}#${i}`] = v));
      say([cells[k]]);
    }
  }
  return next;
}
/** I valori dei morsetti con i pezzi in questo stato. */
export function still(c: Circuit, levers: Bit[], state: State): Run {
  const at = sense(c, levers, state), values: Values = { P: 1, ...Object.fromEntries(LEVERS.map((t, i) => [t, levers[i] ?? 0])) };
  for (const w of c.wires) values[w.to] = at(w.to);
  for (const p of c.parts) for (const id of outsOf(p)) values[id] = state[id] ?? 0;
  return { values, stable: true, state };
}
/** Istante dopo istante, finché più niente cambia. */
function settle(c: Circuit, levers: Bit[], init: Bit | State, beat: boolean): Run {
  let s: State = typeof init === 'object' && Object.keys(init).length ? init : {}, first = beat;
  const same = (a: State, b: State) => Object.keys(b).every((k) => (a[k] ?? 0) === b[k]);
  const run = (wake: boolean) => {
    for (let n = 0; n < 60; n++) {
      const next = instant(c, levers, s, { beat: first, wake });
      first = false;
      const done = same(s, next);
      s = next;
      if (done) return true;
    }
    return false;
  };
  if (!Object.keys(s).length) {
    first = false;
    run(true);
  }
  const stable = run(false), out = still(c, levers, s);
  if (stable) return out;
  const restless = new Set<string>();
  for (let n = 0; n < 12; n++) {
    const next = instant(c, levers, s);
    for (const id of c.parts.flatMap(outsOf)) if (next[id] !== s[id]) restless.add(id);
    s = next;
  }
  for (const id of restless) out.values[id] = null;
  return { ...out, stable: false };
}

/** init: come sono i pezzi prima di cominciare. Nelle macchine che ricordano è com'erano rimasti dopo l'ultima mossa. beat: gli orologi battono. */
export function simulate(c: Circuit, levers: Bit[], init: Bit | State = 0, beat = false): Run {
  if (isTimed(c)) return settle(c, levers, init, beat);
  const state: State = {}, on = sources(levers);
  for (const p of c.parts) for (const id of outsOf(p)) state[id] = p.type ? (typeof init === 'object' ? (init[id] ?? 0) : init) : 0;
  const flood = () => spread(c, [...on, ...gatesOn(c, state)], state);
  let live = flood();
  const at = (t: string) => (live.has(t) ? 1 : 0) as Bit;
  /** Un giro su tutti i pezzi: dice chi ha cambiato idea. */
  const round = () => {
    const moved: string[] = [];
    for (const p of c.parts) {
      if (!p.type || !(isLogic(p.type) || isTransistor(p.type))) continue;
      const a = at(p.id + ':0'), b = at(p.id + ':1');
      const says = isLogic(p.type) ? answers(p.type, a, b) : [p.type === 'NPN' ? b : ((1 - b) as Bit)];
      outsOf(p).forEach((id, k) => {
        const r = p.stuck !== undefined && k === (p.leg ?? 0) ? p.stuck : says[k];
        if (r === state[id]) return;
        state[id] = r;
        live = flood();
        moved.push(id);
      });
    }
    return moved;
  };
  let moved = round();
  for (let n = 1; moved.length && n < 80; n++) moved = round();
  const stable = !moved.length, restless = new Set(moved);
  if (!stable) for (const _ of c.parts) for (const id of round()) restless.add(id);
  const strong = c.weak ? spread(c, ['P'], state) : live;
  const values: Values = { P: 1, ...Object.fromEntries(LEVERS.map((t, i) => [t, levers[i] ?? 0])) };
  for (const w of c.wires) values[w.to] = isLamp(w.to) ? (strong.has(w.to) ? 1 : 0) : at(w.to);
  // un transistor vale quello che fa passare lui, non quello che gli torna indietro
  for (const p of c.parts) if (isLogic(p.type) || !p.type) for (const id of outsOf(p)) values[id] = state[id];
    else values[p.id] = isTransistor(p.type) ? ((state[p.id] & at(p.id + ':0')) as Bit) : at(p.id);
  for (const id of restless) values[id] = null;
  return { values, stable, state };
}

/** Un filo acceso, e se la corrente lo percorre al contrario. */
export interface Current {
  value: Bit;
  back: boolean;
}
/**
 * Dove scorre la corrente sul banco dei componenti: segue ogni strada da una sorgente a una lampada.
 * Un filo è acceso anche quando la corrente ci arriva e non può andare avanti.
 */
export function currents(c: Circuit, levers: Bit[], run: Run = simulate(c, levers)): { wires: Current[]; parts: Set<string> } {
  const on = [...sources(levers), ...gatesOn(c, run.state)], forward = new Set<number>(), back = new Set<number>(), parts = new Set<string>();
  type Step = { to: string; done: () => void };
  const steps = new Map<string, Step[]>();
  const add = (a: string, to: string, done: () => void) => steps.set(a, [...(steps.get(a) ?? []), { to, done }]);
  c.wires.forEach((w, i) => {
    add(w.from, w.to, () => forward.add(i));
    add(w.to, w.from, () => back.add(i));
  });
  for (const p of c.parts) for (const [a, b] of roads(p, run.state[p.id])) add(a, b, () => parts.add(p.id));
  const walk = (at: string, seen: Set<string>, path: Step[]) => {
    if (isLamp(at)) for (const s of path) s.done();
    for (const s of steps.get(at) ?? []) if (!seen.has(s.to) && !on.includes(s.to)) walk(s.to, new Set(seen).add(s.to), [...path, s]);
  };
  for (const s of on) if (s === 'P' || !c.weak) walk(s, new Set([s]), []);
  const wires = c.wires.map((w, i): Current => {
    if (forward.has(i)) return { value: 1, back: false };
    if (back.has(i)) return { value: 1, back: true };
    return { value: spread({ ...c, wires: c.wires.filter((_, k) => k !== i) }, on, run.state).has(w.from) ? 1 : 0, back: false };
  });
  return { wires, parts };
}

/** Valori alle uscite della macchina, oppure null se il circuito non si decide. */
export function outputs(c: Circuit, levers: Bit[], lamps: string[]): Bit[] | null {
  const a = simulate(c, levers, 0);
  const b = simulate(c, levers, 1);
  if (!a.stable || !b.stable) return null;
  const x = lamps.map((l) => read(c, a.values, l) as Bit);
  const y = lamps.map((l) => read(c, b.values, l) as Bit);
  return x.every((k, i) => k === y[i]) ? x : null;
}

/** Ogni pezzo ha un filo su tutti i suoi morsetti. */
export const allWired = (c: Circuit) =>
  c.parts.every((p) => p.type && c.wires.some((w) => w.from === p.id) && ins(p.type).every((n) => c.wires.some((w) => w.to === `${p.id}:${n}`)));

/** I pezzi che danno il loro valore a un altro pezzo: sono i "fili di mezzo". */
export const innerSources = (c: Circuit) =>
  c.parts.flatMap(outsOf).filter((id) => c.wires.some((w) => w.from === id && !isLamp(w.to)));

/**
 * L'ordine in cui il segnale attraversa i pezzi fino alle lampade.
 * null se nessuna lampada è collegata o se un filo torna indietro.
 */
export function signalOrder(c: Circuit): string[] | null {
  const depth = new Map<string, number>();
  const visiting = new Set<string>();
  const visit = (id: string): number | null => {
    if (depth.has(id)) return depth.get(id)!;
    if (visiting.has(id)) return null;
    visiting.add(id);
    let d = 0;
    for (const w of c.wires)
      if (partOf(w.to) === id && w.from[0] === 'p') {
        const k = visit(partOf(w.from));
        if (k === null) return null;
        d = Math.max(d, k);
      }
    depth.set(id, d + 1);
    return d + 1;
  };
  const ends = c.wires.filter((w) => isLamp(w.to));
  if (!ends.length) return null;
  for (const w of ends) if (w.from[0] === 'p' && visit(partOf(w.from)) === null) return null;
  return [...depth.keys()].sort((a, b) => depth.get(a)! - depth.get(b)! || a.localeCompare(b));
}

export type LeverCount = 1 | 2 | 3 | 4;
/** Tutti i modi di mettere le leve, nell'ordine dei numeri: 00, 01, 10, 11. */
const ways = (n: LeverCount) => Array.from({ length: 2 ** n }, (_, i) => [...i.toString(2).padStart(n, '0')].map(Number) as Bit[]);
export const ROWS: Record<LeverCount, Bit[][]> = { 1: ways(1), 2: ways(2), 3: ways(3), 4: ways(4) };
export const rowKey = (r: Bit[]) => r.join('');
