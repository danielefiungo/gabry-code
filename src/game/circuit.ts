// Simulatore dei circuiti. Nessuna dipendenza dalla grafica.

export type Bit = 0 | 1;
export type Gate = 'AND' | 'OR' | 'NOT' | 'NAND';
export const ALL_GATES: Gate[] = ['AND', 'OR', 'NOT', 'NAND'];

export const GATES: Record<Gate, { inputs: 1 | 2; f: (a: Bit, b: Bit) => Bit; meaning: string }> = {
  AND: { inputs: 2, f: (a, b) => (a & b) as Bit, meaning: 'tutti e due' },
  OR: { inputs: 2, f: (a, b) => (a | b) as Bit, meaning: 'almeno uno' },
  NOT: { inputs: 1, f: (a) => (1 - a) as Bit, meaning: 'il contrario' },
  NAND: { inputs: 2, f: (a, b) => (1 - (a & b)) as Bit, meaning: 'il contrario di AND' },
};

/** Un pezzo sul banco. x e y vanno da 0 a 1 dentro l'area libera (y = 0 in alto). */
export interface Part {
  id: string;
  type: Gate | null;
  x: number;
  y: number;
  /** posto vuoto da riempire */
  slot?: boolean;
  /** scatola misteriosa: il tipo è nascosto */
  box?: boolean;
}

/**
 * Un filo va da un'uscita a un ingresso.
 * Uscite: "A", "B" (leve), "p1", "p2"… (pezzi). Ingressi: "p1:0", "p1:1", "L", "L1", "L2".
 */
export interface Wire {
  from: string;
  to: string;
}

export interface Circuit {
  parts: Part[];
  wires: Wire[];
}

/** null = valore non ancora noto (modalità passo passo). */
export type Values = Record<string, Bit | null>;

export const isOutput = (t: string) => /^(A|B|p\d+)$/.test(t);
export const isLamp = (t: string) => t[0] === 'L';
export const partOf = (t: string) => t.split(':')[0];

/** Il valore che arriva a un ingresso. Un ingresso scollegato vale 0. */
export function read(c: Circuit, v: Values, to: string): Bit | null {
  const w = c.wires.find((w) => w.to === to);
  if (!w) return 0;
  const x = v[w.from];
  return x === null ? null : (x ?? 0);
}

export function simulate(c: Circuit, levers: Bit[], init: Bit = 0): { values: Values; stable: boolean } {
  const v: Values = { A: levers[0] ?? 0, B: levers[1] ?? 0 };
  for (const p of c.parts) v[p.id] = p.type ? init : 0;
  let changed = true;
  for (let n = 0; changed && n < 80; n++) {
    changed = false;
    for (const p of c.parts) {
      if (!p.type) continue;
      const r = GATES[p.type].f(read(c, v, p.id + ':0') as Bit, read(c, v, p.id + ':1') as Bit);
      if (r !== v[p.id]) {
        v[p.id] = r;
        changed = true;
      }
    }
  }
  return { values: v, stable: !changed };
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
