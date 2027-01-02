// I circuiti da costruire davvero: dove va ogni gamba sulla breadboard. Da qui partono il disegno (workshop.ts) e i test, che
// calcolano le correnti vere e controllano che le istruzioni nominino gli stessi buchi.
// Valori e piedini vengono dai datasheet: BC547 e BC557, con la faccia piatta davanti, mostrano C B E (onsemi, Diotec, Philips); nel
// pulsante 6×6 le quattro gambe sono unite a due a due da una parte all'altra del solco (Omron B3F).

export type Hole = `${'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g' | 'h' | 'i' | 'j'}${number}` | '+' | '-';
export type What = 'pulsante' | 'BC557' | 'BC547' | '330' | '10.000' | 'LED' | '100 µF' | 'filo' | 'pile';
export interface Mount {
  what: What;
  /** le gambe con il loro nome; E B C, oppure lunga e corta */
  legs: [string, Hole][];
  /** quale pulsante (A, B) o quale LED, dove ce n'è più di uno */
  as?: number;
  /** nel disegno, a che colonna arriva la gamba infilata in una fila + o – */
  rail?: number;
}
const button = (as: number, left: number): Mount => ({ what: 'pulsante', as, legs: [['1', `e${left}`], ['1', `f${left}`], ['2', `e${left + 2}`], ['2', `f${left + 2}`]] });
/** con la faccia piatta verso il solco, da sinistra si leggono E B C */
const transistor = (what: 'BC557' | 'BC547', left: number): Mount => ({ what, legs: [['E', `g${left}`], ['B', `g${left + 1}`], ['C', `g${left + 2}`]] });
const two = (what: What, a: Hole, b: Hole, rail?: number): Mount => ({ what, legs: [['1', a], ['2', b]], ...(rail && { rail }) });
const led = (long: Hole, short: Hole, as = 0): Mount => ({ what: 'LED', as, legs: [['lunga', long], ['corta', short]] });
const cap = (long: Hole, short: Hole): Mount => ({ what: '100 µF', legs: [['lunga', long], ['corta', short]] });
const PILE: Mount = { what: 'pile', legs: [['+', '+'], ['-', '-']] };

export const BUILDS = {
  /** due pulsanti in fila: la corrente li deve attraversare tutti e due */
  and: [button(0, 2), button(1, 6), two('330', 'i8', 'i12'), led('g12', 'g13'), two('filo', 'j2', '+'), two('filo', 'h4', 'h6'), two('filo', 'j13', '-'), PILE],
  /** gli stessi pezzi con un filo spostato e uno in più: due strade */
  or: [button(0, 2), button(1, 6), two('330', 'i8', 'i12'), led('g12', 'g13'), two('filo', 'j2', '+'), two('filo', 'h4', 'h8'), two('filo', 'j6', '+'), two('filo', 'j13', '-'), PILE],
  not: [button(0, 2), transistor('BC557', 6), two('10.000', 'j7', '-', 10), two('330', 'i8', 'i13'), led('g13', 'g14'), two('filo', 'i4', 'i7'), two('filo', 'j2', '+'), two('filo', 'j6', '+'), two('filo', 'j14', '-'), PILE],
  nand: [
    button(0, 2), transistor('BC557', 3), button(1, 8), transistor('BC557', 9), two('10.000', 'j4', '-', 7), two('10.000', 'j10', '-', 13), two('330', 'h11', 'h15'), led('g15', 'g16'),
    two('filo', 'i5', 'i11'), two('filo', 'j2', '+'), two('filo', 'j3', '+'), two('filo', 'j8', '+'), two('filo', 'j9', '+'), two('filo', 'j16', '-'), PILE,
  ],
  /** A accende, B cancella. La resistenza in alto è il filo che torna indietro: può passare da lì perché le gambe del pulsante uniscono le due metà */
  allarme: [
    button(1, 2), transistor('BC547', 3), transistor('BC557', 8), button(0, 10), two('10.000', 'c4', 'c10'), two('10.000', 'i5', 'i9'), two('10.000', 'j4', '-', 7), two('10.000', 'j9', '+', 11),
    two('330', 'i10', 'i14'), led('g14', 'g15'), two('filo', 'j2', '-'), two('filo', 'j3', '-'), two('filo', 'j8', '+'), two('filo', 'j12', '+'), two('filo', 'j15', '-'), PILE,
  ],
  /** due NOT che si spengono a turno, ognuno attraverso il condensatore dell'altro */
  lampeggio: [
    transistor('BC547', 5), transistor('BC547', 10), led('g2', 'g3', 0), led('g17', 'g16', 1), two('330', 'i3', 'i7'), two('330', 'i12', 'i16'), two('10.000', 'j6', '+', 9), two('10.000', 'j11', '+', 14),
    cap('f7', 'f11'), cap('f12', 'f6'), two('filo', 'j2', '+'), two('filo', 'j17', '+'), two('filo', 'j5', '-'), two('filo', 'j10', '-'), PILE,
  ],
} satisfies Record<string, Mount[]>;
export type BuildId = keyof typeof BUILDS;

/** I buchi uniti sotto: mezza colonna, oppure una fila intera. */
export const joined = (h: Hole) => (h.length === 1 ? h : (h[0] < 'f' ? 'su' : 'giù') + h.slice(1));
/** Il rame tutto insieme: anche i fili, e le gambe di un pulsante a due a due, uniscono le mezze colonne. Due buchi con lo stesso nome si toccano. */
export function copper(mounts: Mount[]): (h: Hole) => string {
  const up = new Map<string, string>(), root = (k: string): string => (up.has(k) ? root(up.get(k)!) : k);
  const join = (a: Hole, b: Hole) => root(joined(a)) !== root(joined(b)) && up.set(root(joined(a)), root(joined(b)));
  for (const { what, legs } of mounts) {
    if (what === 'filo') join(legs[0][1], legs[1][1]);
    if (what === 'pulsante') for (const k of ['1', '2']) join(...(legs.filter(([n]) => n === k).map(([, h]) => h) as [Hole, Hole]));
  }
  return (h) => root(joined(h));
}
/** I buchi occupati, file + e – comprese: ogni gamba infilata lì ha la sua colonna. */
export const places = (mounts: Mount[]) => mounts.flatMap((m) => m.legs.map(([, h], i) => (h.length > 1 ? h : h + (m.rail ?? (m.what === 'pile' ? 1 : m.legs[1 - i][1].slice(1))))));
