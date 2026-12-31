// Simulatore dei circuiti. Nessuna dipendenza dalla grafica.

export type Bit = 0 | 1;
export type Gate = 'AND' | 'OR' | 'NOT' | 'NAND';
export const ALL_GATES: Gate[] = ['AND', 'OR', 'NOT', 'NAND'];
/** I componenti veri: la corrente li attraversa. NPN è il transistor, PNP quello dispettoso, FILO un ponticello. */
export type Comp = 'DIODO' | 'LED' | 'NPN' | 'PNP' | 'FILO';
export const ALL_COMPS: Comp[] = ['DIODO', 'LED', 'NPN', 'PNP'];
export type Piece = Gate | Comp;

export const GATES: Record<Gate, { inputs: 1 | 2; f: (a: Bit, b: Bit) => Bit; meaning: string }> = {
  AND: { inputs: 2, f: (a, b) => (a & b) as Bit, meaning: 'tutti e due' },
  OR: { inputs: 2, f: (a, b) => (a | b) as Bit, meaning: 'almeno uno' },
  NOT: { inputs: 1, f: (a) => (1 - a) as Bit, meaning: 'il contrario' },
  NAND: { inputs: 2, f: (a, b) => (1 - (a & b)) as Bit, meaning: 'il contrario di AND' },
};
/** name è la scritta sotto il disegno, where dice dove si incontra nella vita di tutti i giorni. */
export const COMPS: Record<Comp, { inputs: 1 | 2; name: string; meaning: string; where: string }> = {
  DIODO: { inputs: 1, name: 'diodo', meaning: 'la corrente va solo dove guarda la freccia', where: 'Lo trovi nei caricabatterie.' },
  LED: { inputs: 1, name: 'LED', meaning: 'un diodo che fa luce', where: 'Lo trovi nei semafori e nelle torce. Quello vero vuole vicino una resistenza.' },
  NPN: { inputs: 2, name: 'transistor', meaning: 'la corrente unisce il ponte', where: 'In un telefono ce ne sono miliardi.' },
  PNP: { inputs: 2, name: 'transistor dispettoso', meaning: 'la corrente stacca il ponte', where: 'Nei computer lavora in coppia con l’altro.' },
  FILO: { inputs: 1, name: 'filo', meaning: 'la corrente va e torna', where: '' },
};
export const isGate = (t: Piece | null | undefined): t is Gate => !!t && t in GATES;
export const isTransistor = (t: Piece | null | undefined) => t === 'NPN' || t === 'PNP';
/** I pezzi con la freccia: toccandoli si girano. */
export const turns = (t: Piece | null | undefined) => t === 'DIODO' || t === 'LED';
export const inputsOf = (t: Piece) => (isGate(t) ? GATES[t] : COMPS[t]).inputs;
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
  /** quante volte è stato sostituito */
  rev?: number;
}

/**
 * Un filo va da un'uscita a un ingresso.
 * Uscite: "A", "B" (leve), "P" (pila), "p1", "p2"… (pezzi). Ingressi: "p1:0", "p1:1", "L", "L1", "L2".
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

export const isOutput = (t: string) => /^(A|B|P|p\d+)$/.test(t);
export const isLamp = (t: string) => t[0] === 'L';
export const partOf = (t: string) => t.split(':')[0];
export const wireId = (w: Wire) => w.from + '>' + w.to;
/** Il banco dei componenti veri: qui più fili possono arrivare allo stesso morsetto. */
export const isElectric = (c: { parts: { type: Piece | null }[] }) => c.parts.some((p) => p.type && !isGate(p.type));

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
const sources = (levers: Bit[]) => ['P', ...(levers[0] ? ['A'] : []), ...(levers[1] ? ['B'] : [])];
/** Le porte logiche accese: anche da loro parte corrente. */
const gatesOn = (c: Circuit, state: Record<string, Bit>) => c.parts.filter((p) => isGate(p.type) && state[p.id]).map((p) => p.id);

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

export interface Run {
  values: Values;
  stable: boolean;
  /** uscita di ogni porta logica, oppure ponte chiuso di ogni transistor */
  state: Record<string, Bit>;
}

export function simulate(c: Circuit, levers: Bit[], init: Bit = 0): Run {
  const state: Record<string, Bit> = {}, on = sources(levers);
  for (const p of c.parts) state[p.id] = p.type ? init : 0;
  const flood = () => spread(c, [...on, ...gatesOn(c, state)], state);
  let live = flood(), changed = true;
  const at = (t: string) => (live.has(t) ? 1 : 0) as Bit;
  for (let n = 0; changed && n < 80; n++) {
    changed = false;
    for (const p of c.parts) {
      if (!p.type || !(isGate(p.type) || isTransistor(p.type))) continue;
      const a = at(p.id + ':0'), b = at(p.id + ':1');
      const r = p.stuck ?? (isGate(p.type) ? GATES[p.type].f(a, b) : p.type === 'NPN' ? b : ((1 - b) as Bit));
      if (r !== state[p.id]) {
        state[p.id] = r;
        live = flood();
        changed = true;
      }
    }
  }
  const strong = c.weak ? spread(c, ['P'], state) : live;
  const values: Values = { A: levers[0] ?? 0, B: levers[1] ?? 0, P: 1 };
  for (const w of c.wires) values[w.to] = isLamp(w.to) ? (strong.has(w.to) ? 1 : 0) : at(w.to);
  // un transistor vale quello che fa passare lui, non quello che gli torna indietro
  for (const p of c.parts) values[p.id] = isGate(p.type) || !p.type ? state[p.id] : isTransistor(p.type) ? ((state[p.id] & at(p.id + ':0')) as Bit) : at(p.id);
  return { values, stable: !changed, state };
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
  c.parts.every((p) => p.type && c.wires.some((w) => w.from === p.id) && [0, 1].slice(0, inputsOf(p.type)).every((n) => c.wires.some((w) => w.to === `${p.id}:${n}`)));

/** I pezzi che danno il loro valore a un altro pezzo: sono i "fili di mezzo". */
export const innerSources = (c: Circuit) =>
  c.parts.filter((p) => c.wires.some((w) => w.from === p.id && !isLamp(w.to))).map((p) => p.id);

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
        const k = visit(w.from);
        if (k === null) return null;
        d = Math.max(d, k);
      }
    depth.set(id, d + 1);
    return d + 1;
  };
  const ends = c.wires.filter((w) => isLamp(w.to));
  if (!ends.length) return null;
  for (const w of ends) if (w.from[0] === 'p' && visit(w.from) === null) return null;
  return [...depth.keys()].sort((a, b) => depth.get(a)! - depth.get(b)! || a.localeCompare(b));
}

export const ROWS: Record<1 | 2, Bit[][]> = {
  1: [[0], [1]],
  2: [
    [0, 0],
    [0, 1],
    [1, 0],
    [1, 1],
  ],
};
export const rowKey = (r: Bit[]) => r.join('');
