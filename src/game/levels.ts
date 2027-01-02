import { GATES, ROWS, type Bit, type Gate, type LeverCount, type Piece } from './circuit';

export type ObjectKind =
  | 'bulb' | 'fridge' | 'safe' | 'bell' | 'park' | 'stairs' | 'door' | 'belts' | 'sprinkler' | 'train'
  | 'alarm' | 'cat' | 'tree' | 'fan' | 'lamppost' | 'ledA' | 'ledB' | 'green' | 'red'
  // luna park
  | 'wheel' | 'ghost' | 'lantern' | 'cans' | 'retry' | 'tent' | 'horses' | 'dragon'
  // grandi macchine
  | 'crossing' | 'carwash' | 'lift' | 'washer' | 'tap' | 'scales' | 'rocket'
  // numeri di luce
  | 'cake4' | 'cake2' | 'cake1' | 'pips0' | 'pips1' | 'pips2' | 'pips3' | 'die' | 'talent'
  // la macchina che somma
  | 'dots4' | 'dots2' | 'dots1' | 'dinghy' | 'calculator'
  // macchine che ricordano
  | 'museum' | 'podiumA' | 'podiumB' | 'photo'
  // il tempo
  | 'car' | 'bedlamp' | 'turnstile' | 'glowdie' | 'marbles'
  // gli esempi da guardare e poi completare
  | 'coffer' | 'castle' | 'birthday' | 'bus' | 'sheep' | 'dryer' | 'diary'
  // la macchina che obbedisce
  | 'chest' | 'tagDot' | 'tagBox' | 'tagTri' | 'tagHeart' | 'cottage' | 'roomUp' | 'roomDown' | 'house' | 'musicbox' | 'bellDo' | 'bellRe' | 'bellMi';

/** Le domande guidate: si risponde sempre con le mani sul banco. */
export type Question = {
  text: string;
  /** leve da preparare quando arriva la domanda */
  levers?: Bit[];
  right: string;
  wrong?: string;
} & (
  /** una cosa impossibile: dopo qualche mossa di leva (due, se non è detto) si scopre che non si può */
  | { do: 'both'; moves?: number }
  /** un esempio da far succedere: come devono stare le leve e quello che si vede, una situazione dopo l'altra */
  | { do: 'watch'; steps: [levers: string, out: number][] }
  /** un pezzo da mettere accanto alla macchina: due lampade gemelle, stesse leve */
  | { do: 'twin'; answer: Gate }
  /** la pallina di un filo da toccare, o il filo che ferma la corrente */
  | { do: 'probe' | 'touch'; wire: string }
  /** un filo di mezzo da staccare, uno qualsiasi */
  | { do: 'cut' }
  /** la corrente è staccata: si tocca la prova in cui la lampada si accende */
  | { do: 'cards'; cards: { levers: Bit[]; wire: Bit }[] }
  /** un numero da fare con le leve; con cards la corrente è staccata, e si tocca la prova che lo fa */
  | { do: 'count'; count: number; cards?: { levers: Bit[] }[] }
  /** quello che deve esserci nei quattro posti della MEMORIA; copy: è un disegno da copiare, e sta nel quaderno */
  | { do: 'store'; cells: Bit[]; copy?: boolean }
);

/** Una macchina con più uscite: ognuna ha il suo compito. at è l'altezza sul banco, da 0 (in alto) a 1. */
export interface Output {
  id: string;
  kind: ObjectKind;
  name: string;
  /** intestazione nel quaderno, se il nome è lungo */
  head?: string;
  /** la scritta sul banco, se il nome è lungo: sul telefono due oggetti vicini si coprono le targhette */
  label?: string;
  /** assente dove ci sono le storie: lì quello che deve fare è scritto scena per scena */
  want?: Bit[];
  at: number;
  size: number;
}

/** Un momento di una storia: che cosa succede, come sono le leve e che cosa deve fare ogni lampada. */
export interface Scene {
  says: string;
  /** che cosa fa la macchina, per il fumetto */
  then?: string;
  levers: Bit[];
  /** quello che si deve vedere alla fine; dove c'è look serve solo a disegnare la vignetta */
  want: Bit[];
  /** un pulsante premuto e lasciato durante la scena, e quante volte */
  taps?: [lever: number, times: number];
  /** quello che si deve vedere già mentre il pulsante è giù */
  held?: Bit[];
  /** quanti battiti dura, dove il tempo passa */
  beats?: number;
  look?: Look;
}
/** Quello che si deve vedere durante una scena: lampeggia, resta fermo, i numeri corrono in fila, scendono tante biglie, suona i cassetti in ordine. */
export type Look = 'blink' | 'still' | 'tune' | { run: number } | { balls: number };
/**
 * Dove la macchina ricorda, provare tutte le leve non basta: conta che cosa è successo prima.
 * Ogni storia comincia con le leve giù e la macchina a riposo; da una scena all'altra si muove una leva sola.
 */
export interface Story {
  name: string;
  /** l'indizio per chi sbaglia proprio questa, se quello del livello non basta */
  hint?: string;
  scenes: Scene[];
}

/** Una vignetta: come sono le leve, che cosa succede, che cosa fa la macchina; con una MEMORIA, anche che cosa c'è nei suoi posti. */
export type Frame = [levers: string, says: string, then: string, cells?: string];

export interface Round {
  title?: string;
  intro: string;
  levers: LeverCount;
  leverNames?: string[][];
  object?: ObjectKind;
  lampName?: string;
  /** tipo, posizione, e se la freccia parte girata al contrario */
  parts: [Piece | null, number, number, boolean?][];
  /** dove stanno i pezzi sul telefono in orizzontale, se sono troppi per stare in colonna */
  low?: [number, number][];
  /** il quaderno ha già tante colonne: niente palline con la lettera sui fili */
  bare?: boolean;
  wires: [string, string][];
  /** comportamento richiesto; assente nelle macchine da esplorare */
  want?: Gate | Bit[];
  /** più lampade: ognuna ha la sua richiesta, al posto di want */
  lamps?: Output[];
  /**
   * La macchina fa un numero: quanto vale ogni lampada, nell'ordine di lamps. Conta il totale, non quale lampada lo fa.
   * want e out sono le intestazioni nel quaderno; senza want non c'è un compito, solo un numero da leggere.
   */
  tally?: { weights: number[]; want?: string; out: string };
  /** un oggetto solo che raccoglie tutte le lampade: accanto ai morsetti restano delle tesserine */
  show?: ObjectKind;
  /** le leve fanno due numeri da sommare, A e B il primo, C e D il secondo: nel quaderno c'è la tabella delle addizioni */
  adds?: boolean;
  /** le prove di una macchina che ricorda, al posto della tabella */
  stories?: Story[];
  /** che cosa dire a chi ha fatto un giro che cambia idea di continuo */
  spin?: string;
  /** l'obiettivo spiegato a vignette, quando si apre il livello: quali storie, oppure le leve ("10" = A su e B giù) e le parole di ogni vignetta */
  comic?: number[] | Frame[];
  /** quali leve sono pulsanti: tornano giù appena si lasciano */
  buttons?: number[];
  /** la macchina vive nel tempo: quanti millisecondi dura un battito */
  beat?: number;
  /** nel quaderno ci sono i quattro posti della MEMORIA, al posto delle prove */
  store?: boolean;
  /** che cosa c'è nei CASSETTI: 4 la prima nota, 2 la seconda, 1 la terza */
  notes?: number[];
  /** i cassetti li riempie chi gioca, e la sua musica resta */
  compose?: boolean;
  /** la macchina ricorda, ma non ci sono storie da provare: nel quaderno vanno le mosse di chi gioca */
  memory?: boolean;
  /** sul banco c'è la pila: da lì parte la strada dei transistor */
  battery?: boolean;
  /** leve e porte logiche danno una corrente troppo piccola per l'oggetto */
  weak?: boolean;
  /** i pezzi tra cui scegliere, se non sono quelli soliti */
  tray?: Piece[];
  /** banco vuoto: i pezzi si aggiungono, si spostano e si tolgono */
  loose?: boolean;
  /** tanti fili: sul telefono leve e lampada vanno in alto e il banco è tutto dei pezzi (dove si costruisce da zero succede sempre) */
  wide?: boolean;
  /** la scatola di cui si sta montando l'interno */
  inside?: Gate;
  /** un pezzo è guasto: quale (dal primo, 0), su quale valore è rimasto bloccato e, nel PIÙ, quale uscita (0 vale due, 1 vale uno). Ne esce uno a caso */
  faults?: [number, Bit, (0 | 1)?][];
  hint?: string;
  /** messaggio al posto del solito "Funziona!" */
  done?: string;
  trick?: string;
  editable?: boolean;
  /** un oggetto e un posto vuoto: niente cifre sui morsetti né passo passo */
  plain?: boolean;
  /** fili di mezzo già nel quaderno all'inizio */
  probes?: string[];
  quiz?: Question[];
  /** stella che si prende riempiendo il quaderno / finendo il giro */
  starFull?: number;
  star: number;
}

interface Base {
  id: string;
  title: string;
  stars: string[];
  /** il componente che si impara qui, per la mappa */
  piece?: Piece;
}
export interface ExploreLevel extends Base {
  kind: 'explore';
  gate: Gate | 'FILO' | 'DIODO' | 'NPN';
  compare?: Gate;
  intro: string;
  full: string;
  /** come si chiama: si legge mentre si risponde, quindi non dice quando si accende */
  named?: string;
  /** che cosa si è capito, detto dopo la risposta giusta */
  found: string;
  /** la domanda, se non è «quando si accende la lampada?» in tutte le prove; con bridge si chiede del ponte e non della lampada */
  ask?: { text: string; rows?: Bit[][]; bridge?: boolean };
  /** che cosa guardare quando si riapre la scatola */
  peek?: string;
  /** il pezzo appena scoperto, messo subito al lavoro */
  use?: Round;
}
export interface MysteryLevel extends Base {
  kind: 'mystery';
  intro: string;
}
export interface BuildLevel extends Base {
  kind: 'build';
  rounds: Round[];
  /** giro da aprire toccando ogni stella */
  starRound: number[];
}
export interface FreeLevel extends Base {
  kind: 'free';
  /** prima tappa: solo la lampada che vale 2 */
  first: { intro: string; hint: string; done: string };
  /** seconda tappa: arriva la lampada che vale 1 */
  intro: string;
  hint: string;
  /** quando il conto è già riuscito */
  again: string;
}
export type Level = ExploreLevel | MysteryLevel | BuildLevel | FreeLevel;

/** Le vignette, una fila per storia. Che cosa si accende non è scritto lì: si legge dal compito della macchina, così i due non si contraddicono. */
export function comicOf(r: Round): Scene[][] {
  const list = r.comic ?? [];
  // delle storie si disegnano solo le scene che dicono anche che cosa fa la macchina: sul telefono più di quattro non ci stanno
  if (r.stories) return (list as number[]).map((i) => r.stories![i].scenes.filter((x) => x.then));
  const at = (want: Gate | Bit[], levers: Bit[]): Bit => (typeof want === 'string' ? GATES[want].f(levers[0], levers[1] ?? 0) : want[parseInt(levers.join(''), 2)]);
  const bits = (s: string) => [...s].map(Number) as Bit[];
  return [(list as Frame[]).map(([l, says, then, cells]) => {
    const levers = bits(l);
    return { says, then, levers, want: cells ? bits(cells) : r.lamps ? r.lamps.map((o) => at(o.want!, levers)) : [at(r.want!, levers)] };
  })];
}

const EXPLORE_STARS = ['Riempi tutto il quaderno', 'Trova quando si accende', 'Senza errori e a quaderno chiuso'];

/** Una macchina con un solo posto vuoto in mezzo. */
const oneSlot = (levers: 1 | 2): Pick<Round, 'levers' | 'plain' | 'parts' | 'wires'> => ({
  levers, plain: true, parts: [[null, 0.5, 0.5]],
  wires: levers === 1 ? [['A', 'p1:0'], ['p1', 'L']] : [['A', 'p1:0'], ['B', 'p1:1'], ['p1', 'L']],
});

const STAIRS: Pick<Round, 'levers' | 'wide' | 'leverNames' | 'object' | 'lampName'> = {
  levers: 2,
  wide: true,
  leverNames: [['sotto'], ['sopra']],
  object: 'stairs',
  lampName: 'luce',
};

const INTERCOM: Pick<Round, 'levers' | 'leverNames'> = { levers: 2, leverNames: [['pulsante', 'cancello'], ['pulsante', 'porta']] };

/** Tre torte già collegate alle loro leve: insieme fanno un numero. */
const CAKES: Pick<Round, 'levers' | 'leverNames' | 'parts' | 'wires' | 'lamps' | 'tally'> = {
  levers: 3, leverNames: [['vale 4'], ['vale 2'], ['vale 1']], parts: [], wires: [['A', 'L1'], ['B', 'L2'], ['C', 'L3']],
  tally: { weights: [4, 2, 1], out: 'accese' },
  lamps: [
    { id: 'L1', kind: 'cake4', name: '4 candeline', label: '', at: 0.17, size: 0.66 },
    { id: 'L2', kind: 'cake2', name: '2 candeline', label: '', at: 0.46, size: 0.66 },
    { id: 'L3', kind: 'cake1', name: '1 candelina', label: '', at: 0.75, size: 0.66 },
  ],
};

/** Le lampade che scrivono un numero: ognuna si accende quando nel totale c'è il suo valore. */
const NUMBER_LAMPS = (values: (1 | 2 | 4)[], rows: Bit[][], total: (l: Bit[]) => number): Output[] =>
  values.map((v, i) => ({
    id: 'L' + (i + 1), kind: `dots${v}` as const, name: `${v === 1 ? 'un puntino' : v === 2 ? 'due puntini' : 'quattro puntini'}`, label: '',
    want: rows.map((l) => (total(l) & v ? 1 : 0)), at: values.length === 2 ? [0.25, 0.68][i] : [0.17, 0.46, 0.75][i], size: 1,
  }));
const aboard = (l: Bit[]) => l.reduce((n: number, x) => n + x, 0);
/** Il gommone conta chi sale, una leva per ciascuno. */
const DINGHY = (levers: 2 | 3): Pick<Round, 'levers' | 'show' | 'lampName' | 'tally' | 'lamps' | 'editable' | 'wide'> => ({
  levers, editable: true, wide: true, show: 'dinghy', lampName: 'cartello', tally: { weights: [2, 1], want: 'a bordo', out: 'dice' }, lamps: NUMBER_LAMPS([2, 1], ROWS[levers], aboard),
});
/** La calcolatrice: gli uno si contano in basso, i due in alto, e il riporto sale. */
const CALCULATOR: Pick<Round, 'levers' | 'show' | 'lampName' | 'tally' | 'lamps' | 'adds' | 'wide' | 'leverNames' | 'parts'> = {
  levers: 4, adds: true, wide: true, show: 'calculator', lampName: 'calcolatrice', tally: { weights: [4, 2, 1], want: 'deve fare', out: 'fa' },
  lamps: NUMBER_LAMPS([4, 2, 1], ROWS[4], ([a, b, c, d]) => 2 * a + b + 2 * c + d),
  leverNames: [['●●'], ['●'], ['●●'], ['●']],
  parts: [['PIU', 0, 0.96], ['PIU', 0, 0.4], ['PIU', 0.56, 0.72], ['OR', 1, 0.16]],
};
/** I fili della calcolatrice: prima quelli già montati, poi quelli che mette chi gioca. */
const TWOS: [string, string][] = [['A', 'p2:0'], ['C', 'p2:1'], ['p2.u', 'p3:0'], ['p2', 'p4:0'], ['p3', 'p4:1']];
const ONES: [string, string][] = [['B', 'p1:0'], ['D', 'p1:1'], ['p1.u', 'L3'], ['p1', 'p3:1'], ['p3.u', 'L2'], ['p4', 'L1']];

/** Due palette e due luci. Sul telefono L2 sta a sinistra di L1: così le luci sono nello stesso ordine delle leve. */
const PODIUM: Pick<Round, 'levers' | 'editable' | 'leverNames'> = { levers: 2, editable: true, leverNames: [['paletta', 'viola'], ['paletta', 'verde']] };
const PODIUM_LAMPS: Output[] = [
  { id: 'L2', kind: 'podiumA', name: 'luce viola', head: 'viola', label: 'viola', at: 0.25, size: 0.8 },
  { id: 'L1', kind: 'podiumB', name: 'luce verde', head: 'verde', label: 'verde', at: 0.72, size: 0.8 },
];

/** L'allarme con un OR solo. */
const THIEF: Pick<Round, 'levers' | 'leverNames' | 'object' | 'lampName' | 'parts'> = {
  levers: 1, leverNames: [['c’è il', 'ladro']], object: 'museum', lampName: 'allarme', parts: [['OR', 0.5, 0.5]],
};

/** I contatori scrivono il numero con tre fili, dal più grande al più piccolo. */
const COUNTED = (at?: number[]): Output[] => NUMBER_LAMPS([4, 2, 1], [], () => 0).map((o, i) => ({ ...o, want: undefined, at: at?.[i] ?? o.at }));
const num = (n: number) => [n >> 2 & 1, n >> 1 & 1, n & 1] as Bit[];
/** Chi passa dal tornello: un colpo a testa. */
const pass = (says: string, n: number, total: number, then?: string): Scene => ({ says, then, levers: [0], taps: [0, n], want: num(total) });
/** Il dado che corre finché si tiene premuto. */
const THROW = (faces: number): Pick<Round, 'levers' | 'buttons' | 'beat' | 'leverNames' | 'show' | 'lampName' | 'tally' | 'lamps' | 'wide' | 'editable' | 'stories'> => ({
  levers: 1, buttons: [0], beat: 160, leverNames: [['tieni', 'premuto']], show: 'glowdie', lampName: 'dado', tally: { weights: [4, 2, 1], want: 'deve fare', out: 'fa' }, lamps: COUNTED(), wide: true, editable: true,
  stories: [{
    name: 'Un lancio',
    scenes: [
      { says: 'Tieni premuto il pulsante', then: `I numeri corrono in fila, da 0 a ${faces - 1}.`, levers: [1], want: num(faces - 1), beats: 2 * faces + 2, look: { run: faces } },
      { says: 'Lascia il pulsante', then: 'Il dado resta fermo su un numero.', levers: [0], want: num(3), beats: 6, look: 'still' },
    ],
  }],
});
/** Le finestre della casa: A sceglie il piano, B il lato, C la luce, e il pulsante D scrive. */
const WINDOWS: Pick<Round, 'levers' | 'buttons' | 'leverNames' | 'parts' | 'wires' | 'object' | 'lampName' | 'wide' | 'store' | 'memory' | 'intro'> = {
  levers: 4, buttons: [3], leverNames: [['↕'], ['↔'], ['☀'], ['✎']], parts: [['MEMORIA', 0.5, 0.5]], wires: [['A', 'p1:0'], ['B', 'p1:1'], ['C', 'p1:2'], ['D', 'p1:3'], ['p1', 'L']],
  object: 'house', lampName: 'finestra', wide: true, store: true, memory: true, intro: '', // si comincia subito dalle domande
};
/** «Fra Martino»: do re mi do, due volte. */
const BELLS = [4, 2, 1, 4, 4, 2, 1, 4];
const MUSIC: Pick<Round, 'levers' | 'beat' | 'leverNames' | 'show' | 'lampName' | 'lamps' | 'wide' | 'notes' | 'parts'> = {
  levers: 1, beat: 230, leverNames: [['gira']], show: 'musicbox', lampName: 'carillon', wide: true, notes: BELLS,
  parts: [['OROLOGIO', 0, 0.06], ['CONTA', 0.3, 0.9], ['CASSETTI', 1, 0.45]],
  lamps: (['Do', 'Re', 'Mi'] as const).map((n, i) => ({ id: 'L' + (i + 1), kind: `bell${n}` as const, name: `campana del ${n.toLowerCase()}`, label: '', at: [0.17, 0.46, 0.75][i], size: 1 })),
};

// ---------- gli esempi ----------
// Prima di ogni idea difficile c'è una macchina già montata: le domande la fanno funzionare un passo alla volta.
// Il giro dopo sul banco c'è la stessa macchina (o quasi), con qualche filo in meno: quei fili li mette chi gioca.
/** Il forziere si apre con un numero solo. */
const COFFER: Pick<Round, 'levers' | 'wide' | 'leverNames' | 'object' | 'lampName' | 'parts'> = {
  levers: 3, wide: true, leverNames: [['vale 4'], ['vale 2'], ['vale 1']], object: 'coffer', lampName: 'forziere', parts: [['AND', 0, 0.1], ['NOT', 0, 0.9], ['AND', 1, 0.34]],
};
/** Il portone del castello: due guardie e la regina. */
const CASTLE: Pick<Round, 'levers' | 'wide' | 'leverNames' | 'object' | 'lampName'> = {
  levers: 3, wide: true, leverNames: [['guardia'], ['guardia'], ['regina']], object: 'castle', lampName: 'portone',
};
const older = ([a, b, c]: Bit[]) => 2 * a + b + c;
/** La torta: A e B dicono gli anni, C ne aggiunge uno. */
const BIRTHDAY: Pick<Round, 'levers' | 'wide' | 'leverNames' | 'show' | 'lampName' | 'lamps' | 'parts'> = {
  levers: 3, wide: true, leverNames: [['vale 2'], ['vale 1'], ['+ 1']], show: 'birthday', lampName: 'torta', lamps: NUMBER_LAMPS([4, 2, 1], ROWS[3], older), parts: [['PIU', 0, 0.9], ['PIU', 1, 0.2]],
};
/** «Fermata prenotata»: il pulsante accende il cartello, le porte aperte lo spengono. */
const BUS: Pick<Round, 'levers' | 'buttons' | 'wide' | 'leverNames' | 'object' | 'lampName' | 'parts'> = {
  levers: 2, buttons: [0], wide: true, leverNames: [['qualcuno', 'prenota'], ['porte', 'aperte']], object: 'bus', lampName: 'cartello', parts: [['OR', 0, 0.2], ['NOT', 0, 0.86], ['AND', 1, 0.5]],
};
/** Le pecorelle che saltano lo steccato, contate dalla luna. */
const SHEEP: Pick<Round, 'levers' | 'buttons' | 'wide' | 'leverNames' | 'show' | 'lampName' | 'lamps' | 'parts'> = {
  levers: 1, buttons: [0], wide: true, leverNames: [['salta', 'una']], show: 'sheep', lampName: 'luna', lamps: NUMBER_LAMPS([2, 1], [], () => 0).map((o) => ({ ...o, want: undefined })), parts: [['CAMBIA', 0, 0.86], ['CAMBIA', 1, 0.2]],
};
const jump = (says: string, n: number, total: number, then?: string): Scene => ({ says, then, levers: [0], taps: [0, n], want: [total >> 1, total & 1] as Bit[] });
/** L'asciugamani: un colpo lo accende, e dopo quattro battiti di CONTA si spegne da solo. */
const DRYER: Pick<Round, 'levers' | 'buttons' | 'beat' | 'wide' | 'leverNames' | 'object' | 'lampName' | 'parts'> = {
  levers: 1, buttons: [0], beat: 330, wide: true, leverNames: [['pulsante']], object: 'dryer', lampName: 'aria', parts: [['RICORDO', 0, 0.12], ['OROLOGIO', 1, 0.2], ['CONTA', 0.5, 0.92]],
};
/** Il diario con la chiave: si scrive solo se A è su. */
const DIARY: Pick<Round, 'levers' | 'buttons' | 'wide' | 'leverNames' | 'object' | 'lampName' | 'parts'> = {
  levers: 3, buttons: [2], wide: true, leverNames: [['chiave'], ['cuore'], ['scrivi']], object: 'diary', lampName: 'diario', parts: [['AND', 0, 0.8], ['FOTO', 1, 0.36]],
};

/** Due transistor uno sopra l'altro, e la pila. */
const twoRoads = (a: Piece, b: Piece): Pick<Round, 'battery' | 'editable' | 'parts' | 'wires'> => ({
  battery: true, editable: true, parts: [[a, 0.5, 0.2], [b, 0.5, 0.86]], wires: [],
});

export const LEVELS: Level[] = [
  {
    id: 'ponte', kind: 'explore', gate: 'FILO', title: 'Il ponte', stars: EXPLORE_STARS,
    intro: 'La corrente parte dalla pila e vuole arrivare alla lampada. Alza la leva A.',
    full: 'Quaderno pieno! Se la corrente arriva scriviamo 1, se non arriva scriviamo 0.',
    found: 'Giusto! Il ponte non ha più segreti.',
  },
  {
    id: 'and', kind: 'explore', gate: 'AND', title: 'Due ponti in fila', stars: [...EXPLORE_STARS, 'La cassaforte'],
    intro: 'Adesso i ponti sono due. Prova tutti i modi di mettere le leve e riempi il quaderno.',
    full: 'Quaderno pieno! La lampada si accende in un caso solo.',
    named: 'Questa scatola si chiama AND: in inglese vuol dire «e». Dentro ci sono i ponti e la pila.',
    found: 'Si accende solo così: servono A e B. AND adesso è tuo!',
    use: {
      ...oneSlot(2), title: 'La cassaforte', star: 3, want: 'AND',
      intro: 'La cassaforte si apre solo con tutte e due le chiavi. Metti AND nel posto vuoto, poi prova tutto.',
      leverNames: [['chiave', 'viola'], ['chiave', 'verde']], object: 'safe', lampName: 'cassaforte',
      hint: 'Con una chiave sola deve restare chiusa. Quale scatola si accende in un caso solo?',
    },
  },
  {
    id: 'or', kind: 'explore', gate: 'OR', title: 'Due strade', stars: [...EXPLORE_STARS, 'Il campanello'],
    intro: 'Qui la corrente può passare da due strade. Prova tutte le leve e scopri quando si accende la lampada.',
    full: 'Quaderno pieno! La lampada resta spenta in un caso solo.',
    named: 'Questa scatola si chiama OR: in inglese vuol dire «oppure».',
    found: 'Le hai trovate tutte: basta A oppure B, e vanno bene anche tutti e due. OR adesso è tuo!',
    use: {
      ...oneSlot(2), title: 'Il campanello', star: 3, want: 'OR',
      intro: 'Una casa, due pulsanti. Il campanello suona se qualcuno ne preme almeno uno. Metti il pezzo giusto e prova tutto.',
      leverNames: [['pulsante', 'cancello'], ['pulsante', 'porta']], object: 'bell', lampName: 'campanello',
      hint: 'Deve stare zitto in un caso solo: quando nessuno preme.',
    },
  },
  {
    id: 'not', kind: 'explore', gate: 'NOT', title: 'Il ponte dispettoso', stars: [...EXPLORE_STARS, 'La luce del frigo'],
    intro: 'Questo ponte ha una pallina bianca e fa il dispettoso. Prova la leva.',
    full: 'Quaderno pieno! Fa sempre il contrario della leva.',
    named: 'Questa scatola si chiama NOT: in inglese vuol dire «non». La pila è rimasta dentro.',
    found: 'Si accende solo così: la pallina bianca vuol dire «al contrario». NOT adesso è tuo!',
    peek: 'Ecco la pila! Con la leva giù il ponte resta unito, e la sua corrente accende la lampada.',
    use: {
      ...oneSlot(1), title: 'La luce del frigo', star: 3, want: 'NOT',
      intro: 'La luce del frigo deve spegnersi quando la porta è chiusa. Metti il pezzo che serve e prova tutto.',
      leverNames: [['porta', 'chiusa']], object: 'fridge', lampName: 'luce',
      hint: 'Quando la porta è aperta, la leva è giù: 0. E la luce deve essere 1.',
      done: 'Funziona! Dentro NOT c’è una pila: la porta dà solo l’ordine, la corrente della luce arriva da lì.',
    },
  },
  {
    id: 'nand', kind: 'explore', gate: 'NAND', compare: 'AND', title: 'Due ponti dispettosi', stars: [...EXPLORE_STARS, 'Il parcheggio'],
    intro: 'Due strade e due ponti dispettosi. Prova tutte le leve e scopri come si spegne la lampada.',
    full: 'Quaderno pieno! Guarda la colonna di AND: qui ogni riga è al contrario.',
    named: 'Questa scatola si chiama NAND: NOT più AND.',
    found: 'Le hai trovate tutte: fa il contrario di AND, e per questo ha la pallina bianca. NAND adesso è tuo!',
    use: {
      ...oneSlot(2), title: 'Il parcheggio', star: 3, want: 'NAND',
      intro: 'Il cartello LIBERO si spegne solo quando tutti e due i posti sono pieni. Metti il pezzo giusto e prova tutto.',
      leverNames: [['auto nel', 'posto 1'], ['auto nel', 'posto 2']], object: 'park', lampName: 'parcheggio',
      hint: 'Con zero auto il cartello è già acceso. Quale scatola con due ingressi parte accesa?',
    },
  },
  {
    id: 'mistero', kind: 'mystery', title: 'La scatola misteriosa',
    stars: ['Scopri una scatola', 'Tre scatole di fila', 'Tre di fila, con due prove al massimo'],
    intro: 'Che pezzo c’è qui dentro? Muovi le leve, poi tocca il pezzo giusto.',
  },
  {
    id: 'oggetti', kind: 'build', title: 'Manca un pezzo', starRound: [0, 1, 2, 3, 0],
    stars: ['La porta automatica', 'Le cinture', 'L’irrigatore', 'Il trenino', 'Quattro al primo colpo'],
    rounds: [
      {
        ...oneSlot(2), star: 0, want: 'OR',
        intro: 'La porta si apre se arriva qualcuno, da fuori o da dentro. Metti il pezzo che manca e prova tutto.',
        leverNames: [['qualcuno', 'fuori'], ['qualcuno', 'dentro']], object: 'door', lampName: 'porta',
        hint: 'Deve restare chiusa in un caso solo: quando non c’è nessuno.',
      },
      {
        ...oneSlot(2), star: 1, want: 'NAND',
        intro: 'La lucina delle cinture si spegne solo quando sono allacciate tutte e due. Metti il pezzo che manca.',
        leverNames: [['cintura 1', 'allacciata'], ['cintura 2', 'allacciata']], object: 'belts', lampName: 'lucina',
        hint: 'Se nessuno ha la cintura, la lucina è già accesa. Quale scatola con due ingressi parte accesa?',
      },
      {
        ...oneSlot(1), star: 2, want: 'NOT',
        intro: 'L’irrigatore bagna i fiori quando non piove. Se piove si ferma. Metti il pezzo che manca.',
        leverNames: [['piove']], object: 'sprinkler', lampName: 'irrigatore',
        hint: 'Leva giù vuol dire che non piove: 0. E l’acqua deve uscire: 1.',
      },
      {
        ...oneSlot(2), star: 3, want: 'AND',
        intro: 'Il trenino parte solo quando tutte e due le sbarre di sicurezza sono giù. Metti il pezzo che manca.',
        leverNames: [['sbarra 1', 'chiusa'], ['sbarra 2', 'chiusa']], object: 'train', lampName: 'trenino',
        hint: 'Con una sbarra sola non deve partire. Quale scatola si accende in un caso solo?',
      },
    ],
  },
  {
    id: 'diodo', kind: 'explore', gate: 'DIODO', title: 'Strada a senso unico', stars: [...EXPLORE_STARS, 'Il citofono'],
    intro: 'Sulla strada c’è un pezzo con una freccia. Alza la leva A, poi tocca il pezzo: si gira!',
    full: 'Quaderno pieno! La lampada si accende in un caso solo.',
    named: 'Questo pezzo si chiama DIODO.',
    ask: { text: 'La leva è su. Da che parte deve guardare la freccia per accendere la lampada? Tocca la prova giusta.', rows: [[1, 0], [1, 1]] },
    found: 'È una strada a senso unico: la corrente va solo dove guarda la freccia. Il diodo adesso è tuo!',
    use: {
      ...INTERCOM, title: 'Il citofono', star: 3, plain: true, tray: ['DIODO'],
      comic: [
          ['10', 'Suonano al cancello', 'Il campanello suona e si accende solo la luce A.'],
          ['01', 'Suonano alla porta', 'Il campanello suona e si accende solo la luce B.'],
        ],
        intro: 'Ogni pulsante deve accendere solo la sua lucina, invece si accendono tutte e due! Metti i diodi al posto dei fili e prova tutto.',
      parts: [['FILO', 0.5, 0.33], ['FILO', 0.5, 0.67]],
      wires: [['A', 'L1'], ['A', 'p1:0'], ['p1', 'L'], ['B', 'p2:0'], ['p2', 'L'], ['B', 'L2']],
      lamps: [
        { id: 'L1', kind: 'ledA', name: 'luce A', want: [0, 0, 1, 1], at: 0.145, size: 0.66 },
        { id: 'L', kind: 'bell', name: 'campanello', head: 'suona', want: [0, 1, 1, 1], at: 0.47, size: 0.72 },
        { id: 'L2', kind: 'ledB', name: 'luce B', want: [0, 1, 0, 1], at: 0.83, size: 0.66 },
      ],
      done: 'Funziona! I diodi lasciano andare la corrente al campanello, ma non la lasciano tornare indietro.',
      hint: 'Dal campanello la corrente torna indietro fino all’altra lucina. Metti un diodo al posto di ogni filo. Se la freccia guarda dalla parte sbagliata, toccalo.',
    },
  },
  {
    id: 'led', kind: 'build', title: 'Il diodo che fa luce', piece: 'LED', starRound: [0, 1],
    stars: ['Le luci dell’albero', 'Due lavori in uno'],
    rounds: [
      {
        title: 'Le luci dell’albero', levers: 1, star: 0, plain: true, want: [0, 1],
        intro: 'Un LED è un diodo che fa luce. Qui ce ne sono tre in fila, ma uno è girato al contrario. Alza la leva, trovalo e toccalo.',
        parts: [['LED', 0, 0.12], ['LED', 0.5, 0.5, true], ['LED', 1, 0.88]],
        wires: [['A', 'p1:0'], ['p1', 'p2:0'], ['p2', 'p3:0'], ['p3', 'L']], object: 'tree', lampName: 'albero',
        done: 'Tutto acceso! In fila ne basta uno al contrario, e si spengono tutti.',
        hint: 'Alza la leva e segui il filo acceso: dove si ferma la corrente?',
      },
      {
        ...INTERCOM, title: 'Due lavori in uno', star: 1, plain: true, editable: true, want: 'OR',
        intro: 'Rifai il citofono con due pezzi soli: ogni pulsante va al suo LED, e i LED al campanello. Tira i fili da un morsetto rotondo a un altro.',
        parts: [['LED', 0.5, 0.14], ['LED', 0.5, 0.86, true]], wires: [], object: 'bell', lampName: 'campanello',
        done: 'Ogni LED fa due lavori: ti dice chi ha suonato e non lascia tornare indietro la corrente.',
        hint: 'Al campanello possono arrivare due fili. Se un pulsante non lo fa suonare, guarda la freccia del suo LED. Per togliere un filo toccalo, poi tocca la ×.',
      },
    ],
  },
  // ---------- Al luna park: porte logiche, diodi e LED ----------
  {
    id: 'ruota', kind: 'build', title: 'La ruota panoramica', starRound: [0], stars: ['Fai girare la ruota'],
    rounds: [
      {
        levers: 2, star: 0, want: [1, 0, 0, 0],
        intro: 'La ruota sta ferma se qualcuno sale, e sta ferma se c’è vento. Se no, gira! Metti i due pezzi che mancano e prova tutto.',
        parts: [[null, 0, 0.28], [null, 1, 0.6]], wires: [['A', 'p1:0'], ['B', 'p1:1'], ['p1', 'p2:0'], ['p1', 'p2:1'], ['p2', 'L']],
        leverNames: [['qualcuno', 'sale'], ['c’è', 'vento']], object: 'wheel', lampName: 'ruota',
        done: 'Gira! Il primo pezzo si accorge se c’è un motivo per stare fermi, il secondo fa il contrario.',
        hint: 'I motivi per fermarsi sono due, e ne basta uno. Prima trova il pezzo che si accende con almeno un motivo, poi rovescialo.',
      },
    ],
  },
  {
    id: 'fantasma', kind: 'build', title: 'Il castello stregato', starRound: [0], stars: ['Un diodo al posto giusto'],
    rounds: [
      {
        levers: 2, star: 0, plain: true, tray: ['DIODO'],
        comic: [
          ['10', 'Qualcuno apre la porta', 'Spunta il fantasma e si accende la lanterna.'],
          ['01', 'Il custode preme il pulsante', 'Si accende solo la lanterna.'],
        ],
        intro: 'Il pulsante del custode deve accendere solo la lanterna, ma spunta anche il fantasma! Metti un diodo dove serve e prova tutto.',
        parts: [['FILO', 0.5, 0.36], ['FILO', 0.5, 0.84]],
        wires: [['A', 'L1'], ['A', 'p1:0'], ['p1', 'L2'], ['B', 'p2:0'], ['p2', 'L2']],
        leverNames: [['porta', 'aperta'], ['pulsante', 'custode']],
        lamps: [
          { id: 'L1', kind: 'ghost', name: 'fantasma', want: [0, 0, 1, 1], at: 0.25, size: 0.8 },
          { id: 'L2', kind: 'lantern', name: 'lanterna', want: [0, 1, 1, 1], at: 0.72, size: 0.76 },
        ],
        done: 'Che paura! Il diodo lascia andare la corrente alla lanterna, ma non la lascia tornare dal fantasma.',
        hint: 'Alza solo la leva B: dalla lanterna la corrente torna indietro fino al fantasma. Il diodo va su quella strada, con la freccia verso la lanterna. Se è girato male, toccalo.',
      },
    ],
  },
  {
    id: 'barattoli', kind: 'build', title: 'Il tiro ai barattoli', starRound: [0], stars: ['Premio o riprova'],
    rounds: [
      {
        levers: 2, star: 0, editable: true,
        comic: [
          ['00', 'I barattoli sono in piedi', 'Si accende RIPROVA.'],
          ['10', 'Ne cade uno solo', 'Si accende ancora RIPROVA.'],
          ['11', 'Cadono tutti e due', 'Esce il premio!'],
        ],
        intro: 'Se cadono tutti e due i barattoli esce il premio, se no si accende RIPROVA. Collega i due pezzi e prova tutto.',
        parts: [['NAND', 0, 0.62], ['NOT', 1, 0.22]], wires: [],
        leverNames: [['cade il', 'primo'], ['cade il', 'secondo']],
        lamps: [
          { id: 'L1', kind: 'cans', name: 'premio', want: [0, 0, 0, 1], at: 0.25, size: 0.8 },
          { id: 'L2', kind: 'retry', name: 'riprova', want: [1, 1, 1, 0], at: 0.72, size: 0.8 },
        ],
        done: 'Centro! Lo stesso filo fa due lavori: accende RIPROVA e, rovesciato dal NOT, dà il premio.',
        hint: 'Il NAND si spegne solo quando cadono tutti e due: per RIPROVA va già bene. Dal suo morsetto possono partire due fili.',
      },
    ],
  },
  {
    id: 'tendone', kind: 'build', title: 'Il tendone del circo', starRound: [0], stars: ['Accendi il circo'],
    rounds: [
      {
        levers: 2, star: 0, plain: true, want: 'OR',
        intro: 'Il tendone si illumina quando entra il clown, oppure il mago. Ma qualche LED è girato al contrario! Alza una leva alla volta e tocca i LED da girare.',
        parts: [['LED', 0, 0.16], ['LED', 0, 0.8, true], ['LED', 1, 0.16, true], ['LED', 1, 0.8]],
        wires: [['A', 'p1:0'], ['p1', 'p3:0'], ['p3', 'L'], ['B', 'p2:0'], ['p2', 'p4:0'], ['p4', 'L']],
        leverNames: [['entra', 'il clown'], ['entra', 'il mago']], object: 'tent', lampName: 'tendone',
        done: 'Che spettacolo! Su ogni strada i LED guardano tutti verso il tendone.',
        hint: 'Alza solo la leva A e segui la sua strada: dove si ferma la corrente? Poi fai lo stesso con la leva B.',
      },
    ],
  },
  {
    id: 'cavalli', kind: 'build', title: 'La giostra dei cavalli', starRound: [0], stars: ['Ripara la giostra'],
    rounds: [
      {
        levers: 2, star: 0, want: 'NAND',
        comic: [
          ['00', 'I bambini sono a cavallo', 'La giostra gira.'],
          ['10', 'Il primo scende', 'La giostra gira ancora.'],
          ['11', 'Scende anche il secondo', 'La giostra si ferma.'],
        ],
        intro: 'La giostra gira finché c’è un bambino a cavallo, ma un pezzo è rotto. Muovi le leve finché lo vedi sbagliare, poi toccalo.',
        parts: [['AND', 0, 0.28], ['NOT', 1, 0.6]], wires: [['A', 'p1:0'], ['B', 'p1:1'], ['p1', 'p2:0'], ['p2', 'L']],
        probes: ['p1'], faults: [[0, 0], [0, 1], [1, 0], [1, 1]],
        leverNames: [['il primo', 'è sceso'], ['il secondo', 'è sceso']], object: 'horses', lampName: 'giostra',
        hint: 'Guarda le cifre di un pezzo alla volta: l’AND si accende solo con due 1, il NOT fa sempre il contrario.',
      },
    ],
  },
  {
    id: 'drago', kind: 'build', title: 'Il drago sputafuoco', starRound: [0], stars: ['La fiamma del drago'],
    rounds: [
      {
        levers: 2, star: 0, editable: true, want: [0, 0, 1, 0],
        comic: [
          ['10', 'Gli fai il solletico', 'Il drago sputa fuoco!'],
          ['01', 'Il drago dorme', 'Niente fuoco.'],
          ['11', 'Gli fai il solletico mentre dorme', 'Niente fuoco.'],
        ],
        intro: 'Se gli fai il solletico il drago sputa fuoco, ma se dorme no. Collega i tre pezzi e prova tutto.',
        parts: [['NOT', 0, 0.86], ['AND', 0.5, 0.5], ['LED', 1, 0.14]], wires: [],
        leverNames: [['fai il', 'solletico'], ['il drago', 'dorme']], object: 'dragon', lampName: 'drago',
        done: 'Fiamma! La scatola decide e il LED dà l’allarme: porte logiche e componenti lavorano insieme.',
        hint: 'La fiamma vuole A su e B giù, ma l’AND vuole due 1. Rovescia prima la leva B. Poi dall’AND la corrente passa nel LED e arriva al drago.',
      },
    ],
  },
  {
    id: 'travestito', kind: 'build', title: 'Il travestimento', starRound: [0, 0, 1, 2],
    stars: ['Prova la macchina', 'Scopri il trucco', 'Rimontala', 'Scopri il doppio contrario'],
    rounds: [
      {
        intro: 'Questa macchina funziona già. Muovi la leva e guarda che cosa succede ai fili.',
        levers: 1, starFull: 0, star: 1,
        parts: [['NAND', 0.5, 0.5]], wires: [['A', 'p1:0'], ['A', 'p1:1'], ['p1', 'L']],
        trick: 'Trucco scoperto! Se unisci i due ingressi, un NAND si traveste da NOT.',
        quiz: [
          {
            do: 'both', text: 'Nel NAND entrano due fili. Muovi la leva e prova ad accenderne uno solo.',
            right: 'Non si può! Partono tutti e due dalla stessa leva.',
          },
          {
            do: 'twin', answer: 'NOT', text: 'Quale pezzo fa la stessa cosa? Mettilo qui sotto e confronta le lampade.',
            right: 'Sempre uguali! Questa macchina fa come un NOT.',
          },
        ],
      },
      {
        intro: 'I fili sono staccati, e il NAND deve tornare a fare come un NOT. Tira un filo da un morsetto rotondo a un altro, poi prova tutto.',
        levers: 1, editable: true, star: 2, parts: [['NAND', 0.5, 0.5]], wires: [], want: 'NOT',
        hint: 'Il NAND ha due ingressi e tu hai una leva sola. Dallo stesso morsetto possono partire più fili. Se vuoi togliere un filo, toccalo e poi tocca la ×.',
      },
      {
        title: 'Il doppio contrario',
        intro: 'Dopo il primo NAND ce n’è un altro, travestito da NOT. Prova tutte le leve.',
        levers: 2, star: 3, parts: [['NAND', 0, 0.28], ['NAND', 1, 0.6]],
        wires: [['A', 'p1:0'], ['B', 'p1:1'], ['p1', 'p2:0'], ['p1', 'p2:1'], ['p2', 'L']],
        trick: 'Trucco scoperto! Se rovesci due volte torni come prima: NAND più NOT fa AND.',
        quiz: [
          {
            do: 'probe', wire: 'p1', text: 'Sul filo di mezzo c’è una pallina con la lettera C. Toccala!',
            right: 'Adesso nel quaderno c’è anche il filo C.',
          },
          {
            do: 'cards', cards: [{ levers: [0, 1], wire: 1 }, { levers: [1, 1], wire: 0 }],
            text: 'Guarda solo il filo C. Quando si accende la lampada: con C acceso o con C spento? Tocca la prova giusta.',
            right: 'Sì! La lampada fa sempre il contrario del filo C.',
            wrong: 'Filo C acceso, lampada spenta. Prova l’altra.',
          },
          {
            do: 'twin', answer: 'AND', text: 'Tutta la macchina fa come un pezzo solo. Quale? Mettilo qui sotto e confronta.',
            right: 'Sempre uguali! Tutta la macchina fa come un AND.',
          },
        ],
      },
    ],
  },
  {
    id: 'tuttonand', kind: 'build', title: 'Tutto con i NAND', starRound: [0, 1],
    stars: ['Un AND fatto di NAND', 'Un OR fatto di NAND'],
    rounds: [
      {
        intro: 'Con due NAND puoi costruire un AND. Il primo è già collegato alle leve: collega l’altro e prova tutto.',
        levers: 2, wide: true, editable: true, star: 0, parts: [['NAND', 0, 0.28], ['NAND', 1, 0.6]], wires: [['A', 'p1:0'], ['B', 'p1:1']], want: 'AND',
        done: 'Funziona! Nel quaderno guarda il filo di mezzo e l’ultima colonna: sono opposti.',
        hint: 'Il primo NAND dà il contrario di quello che vuoi. Nella pagina «Trucchi» c’è un modo per rovesciare un filo.',
      },
      {
        intro: 'Questa è tosta: tre NAND che insieme fanno un OR. Il primo è già collegato alla leva A: collega gli altri e prova tutto.',
        levers: 2, wide: true, editable: true, star: 1, parts: [['NAND', 0, 0.1], ['NAND', 0, 0.9], ['NAND', 1, 0.5]], wires: [['A', 'p1:0'], ['A', 'p1:1']], want: 'OR',
        done: 'Trucco scoperto! Nel quaderno, i fili C e D sono A e B rovesciati.',
        hint: 'Il NAND si accende quando almeno un ingresso è spento. E se prima rovesci A e B?',
      },
    ],
  },
  {
    id: 'scale', kind: 'build', title: 'La luce delle scale', starRound: [0, 0, 1],
    stars: ['Prova la macchina', 'Scopri il trucco', 'Rimontala'],
    rounds: [
      {
        ...STAIRS,
        intro: 'Un interruttore sotto le scale e uno sopra. La macchina funziona già: prova tutte le leve e scopri come fa.',
        starFull: 0, star: 1, parts: [['OR', 0, 0.1], ['NAND', 0, 0.9], ['AND', 1, 0.5]],
        wires: [['A', 'p1:0'], ['B', 'p1:1'], ['A', 'p2:0'], ['B', 'p2:1'], ['p1', 'p3:0'], ['p2', 'p3:1'], ['p3', 'L']],
        probes: ['p1', 'p2'],
        trick: 'Trucco scoperto! OR dice «almeno uno», NAND dice «non tutti e due». AND li mette insieme: una leva sola.',
        quiz: [
          {
            do: 'touch', wire: 'p2', levers: [1, 1], text: 'Con tutte e due le leve su la luce è spenta. Tocca il filo che la ferma.',
            right: 'Sì! Il NAND si spegne quando sono su tutte e due.',
            wrong: 'Il filo C è acceso: da lì la corrente passa. Cerca quello spento.',
          },
          {
            do: 'touch', wire: 'p1', levers: [0, 0], text: 'Adesso le leve sono tutte e due giù. Quale filo ferma la luce? Toccalo.',
            right: 'Sì! L’OR si spegne quando nessuna leva è su.',
            wrong: 'Il filo D è acceso: da lì la corrente passa. Cerca quello spento.',
          },
          {
            do: 'cut', levers: [1, 0], text: 'Con una leva sola la luce è accesa. Se stacchi il filo C o il filo D, che cosa farà? Toccane uno.',
            right: 'Si è spenta! L’ultimo AND li vuole accesi tutti e due.',
          },
        ],
      },
      {
        ...STAIRS,
        intro: 'Si sono staccati tutti i fili! La luce deve accendersi quando è su una leva sola. Ricollega i pezzi e prova tutto.',
        editable: true, star: 2, parts: [['OR', 0, 0.1], ['NAND', 0, 0.9], ['AND', 1, 0.5]], wires: [], want: [0, 1, 1, 0],
        hint: 'Ogni leva serve a due pezzi. Poi l’AND mette insieme le due risposte.',
      },
    ],
  },
  {
    id: 'guasto', kind: 'build', title: 'Caccia al guasto', starRound: [0, 1, 2, 0],
    stars: ['Ripara la macchina', 'Ripara la luce delle scale', 'Ripara i tre NAND', 'Trova un guasto al primo tocco'],
    rounds: [
      {
        intro: 'Doveva fare come un AND, ma un pezzo è rotto. Muovi le leve finché ne vedi uno che sbaglia, poi toccalo.',
        levers: 2, wide: true, star: 0, want: 'AND', parts: [['NAND', 0, 0.28], ['NAND', 1, 0.6]],
        wires: [['A', 'p1:0'], ['B', 'p1:1'], ['p1', 'p2:0'], ['p1', 'p2:1'], ['p2', 'L']],
        probes: ['p1'], faults: [[0, 0], [0, 1], [1, 0], [1, 1]],
        hint: 'Guarda le cifre di un pezzo alla volta: che cosa riceve, e che cosa fa? Il NAND si spegne solo con due 1.',
      },
      {
        ...STAIRS, title: 'La luce delle scale fa i capricci',
        intro: 'La luce deve accendersi quando è su una leva sola, ma un pezzo è rotto. Muovi le leve finché lo vedi sbagliare, poi toccalo.',
        star: 1, want: [0, 1, 1, 0], parts: [['OR', 0, 0.1], ['NAND', 0, 0.9], ['AND', 1, 0.5]],
        wires: [['A', 'p1:0'], ['B', 'p1:1'], ['A', 'p2:0'], ['B', 'p2:1'], ['p1', 'p3:0'], ['p2', 'p3:1'], ['p3', 'L']],
        probes: ['p1', 'p2'], faults: [[0, 1], [1, 1], [0, 0], [1, 0]],
        hint: 'Cerca nel quaderno la riga sbagliata e metti le leve così. Poi segui i fili all’indietro, partendo dalla luce.',
      },
      {
        title: 'Tre NAND, un guasto',
        intro: 'Doveva fare come un OR, ma uno dei tre NAND è rotto. Muovi le leve finché lo vedi sbagliare, poi toccalo.',
        levers: 2, wide: true, star: 2, want: 'OR', parts: [['NAND', 0, 0.1], ['NAND', 0, 0.9], ['NAND', 1, 0.5]],
        wires: [['A', 'p1:0'], ['A', 'p1:1'], ['B', 'p2:0'], ['B', 'p2:1'], ['p1', 'p3:0'], ['p2', 'p3:1'], ['p3', 'L']],
        probes: ['p1', 'p2'], faults: [[0, 1], [1, 1], [2, 1], [0, 0], [1, 0]],
        hint: 'I primi due sono travestiti da NOT: devono fare il contrario della loro leva. Se lo fanno sempre, guarda il terzo: si spegne solo con due 1.',
      },
    ],
  },
  {
    id: 'inventa', kind: 'build', title: 'Inventa la macchina', starRound: [0, 1],
    stars: ['L’antifurto', 'La gattaiola'],
    rounds: [
      {
        title: 'L’antifurto', levers: 2, loose: true, editable: true, star: 0, want: [0, 0, 1, 0], parts: [], wires: [], tray: ['AND', 'OR', 'NOT'],
        intro: 'L’antifurto suona se la finestra è aperta e in casa non c’è nessuno. Scegli i pezzi e collegali.',
        leverNames: [['finestra', 'aperta'], ['qualcuno', 'in casa']], object: 'alarm', lampName: 'antifurto',
        done: 'Funziona! «A sì, B no»: un NOT rovescia B e l’AND mette insieme le due cose.',
        hint: 'Suona in un caso solo: A su e B giù. L’AND però vuole due 1. Che cosa puoi rovesciare prima?',
      },
      {
        title: 'La gattaiola', levers: 2, loose: true, editable: true, star: 1, want: [1, 0, 1, 1], parts: [], wires: [], tray: ['AND', 'OR', 'NOT'],
        comic: [
          ['00', 'È giorno', 'La porticina è aperta per tutti.'],
          ['11', 'È notte, e il gatto ha il collarino', 'La porticina si apre.'],
          ['01', 'È notte, e il gatto non ha il collarino', 'La porticina resta chiusa.'],
        ],
        intro: 'Di giorno la porticina è aperta per tutti. Di notte si apre solo per chi ha il collarino. Scegli i pezzi e collegali.',
        leverNames: [['ha il', 'collarino'], ['è notte']], object: 'cat', lampName: 'porticina',
        done: 'Funziona! Il gatto passa se ha il collarino, oppure se non è notte.',
        hint: 'Resta chiusa in un caso solo: di notte, senza collarino. Anche l’OR sta spento in un caso solo. Quale leva va rovesciata?',
      },
    ],
  },
  {
    id: 'somma', kind: 'free', title: 'Uno più uno',
    stars: ['La lampada che vale 2', 'Uno più uno fa due', 'Usa al massimo 4 pezzi', 'Usa solo pezzi NAND'],
    first: {
      intro: 'La macchina deve contare quante leve sono su. La lampada che vale 2 si accende quando sono su tutte e due. Scegli i pezzi e collegali.',
      hint: 'Deve accendersi in un caso solo: tutte e due le leve su. Quale pezzo fa così?',
      done: 'Giusto! Due leve su, e si accende la lampada che vale 2.',
    },
    intro: 'Questa macchina la conosci già! Collega la lampada che vale 1: si accende con una leva sola su.',
    hint: 'È la luce delle scale! Nella pagina «Trucchi» del quaderno vedi come è fatta.',
    again: 'La tua macchina conta le leve su: uno più uno fa due! Prova a rifarla con 4 pezzi, oppure solo con i NAND.',
  },
  {
    id: 'uguali', kind: 'build', title: 'Le due uguali', starRound: [0], stars: ['Le due uguali'],
    rounds: [
      {
        levers: 2, loose: true, editable: true, star: 0, want: [1, 0, 0, 1], parts: [], wires: [], tray: ['AND', 'OR', 'NOT', 'NAND'],
        intro: 'Sfida! La lampada si accende quando le due leve sono uguali, tutte su o tutte giù. Scegli i pezzi e collegali.',
        done: 'Ce l’hai fatta! È la luce delle scale rovesciata: si accende quando le leve sono uguali.',
        hint: 'La luce delle scale fa proprio il contrario: la trovi nella pagina «Trucchi». Come si rovescia una macchina intera?',
      },
    ],
  },
  {
    id: 'transistor', kind: 'explore', gate: 'NPN', title: 'Il ponte senza mani', stars: [...EXPLORE_STARS, 'La ventola'],
    intro: 'Il secondo ponte non ha la manopola: nessuno può toccarlo. Prova le due leve e scopri chi lo muove.',
    full: 'Quaderno pieno! Il secondo ponte si muove davvero senza mani.',
    named: 'Questo pezzo si chiama TRANSISTOR.',
    ask: { text: 'Lascia stare la lampada e pensa solo al ponte senza mani. Tocca tutte le prove in cui si unisce.', bridge: true },
    found: 'Le hai trovate tutte: la leva B manda una corrente piccola, e il ponte si unisce. Il transistor adesso è tuo!',
    use: {
      title: 'La ventola', star: 3, levers: 1, battery: true, weak: true, editable: true, want: [0, 1], parts: [['NPN', 0.5, 0.5]], wires: [],
      intro: 'Quando fa caldo il termometro manda una corrente piccola, che non basta per la ventola. Quella grande è nella pila! Collega pila, transistor e ventola, poi prova tutto.',
      leverNames: [['fa caldo']], object: 'fan', lampName: 'ventola',
      done: 'Una corrente piccola ne comanda una grande: è il lavoro preferito dei transistor.',
      hint: 'La corrente grande va dalla pila alla ventola passando sul ponte. Quella piccola entra in basso, dove c’è scritto «comando».',
    },
  },
  {
    id: 'dentro', kind: 'build', title: 'Apri le scatole', starRound: [0, 1],
    stars: ['Dentro la scatola AND', 'Dentro la scatola OR'],
    rounds: [
      {
        title: 'Dentro la scatola AND', levers: 2, star: 0, battery: true, editable: true, inside: 'AND', want: 'AND',
        intro: 'La scatola AND è aperta! La strada dalla pila alla lampada c’è già. Collega le leve ai comandi dei due transistor.',
        parts: [['NPN', 0, 0.34], ['NPN', 1, 0.72]], wires: [['P', 'p1:0'], ['p1', 'p2:0'], ['p2', 'L']],
        done: 'Due transistor in fila: ecco che cosa c’è dentro un AND!',
        hint: 'Il comando è il morsetto in basso di ogni transistor. Una leva per ciascuno.',
      },
      {
        ...twoRoads('NPN', 'NPN'), title: 'Dentro la scatola OR', levers: 2, star: 1, inside: 'OR', want: 'OR',
        intro: 'La scatola OR è tutta da montare: si accende quando è su almeno una leva. Collega i transistor: ricordati le due strade.',
        done: 'Due transistor affiancati, due strade: ecco che cosa c’è dentro un OR!',
        hint: 'Ogni transistor fa da solo una strada, dalla pila alla lampada. Dalla pila possono partire due fili, e alla lampada possono arrivarne due.',
      },
    ],
  },
  {
    id: 'dispettoso', kind: 'build', title: 'Il transistor dispettoso', piece: 'PNP', starRound: [0, 1, 2],
    stars: ['Il lampione', 'Dentro la scatola NAND', 'Il semaforo'],
    rounds: [
      {
        title: 'Il lampione', levers: 1, star: 0, plain: true, battery: true, want: 'NOT', tray: ['NPN', 'PNP'],
        intro: 'Il lampione si accende quando non c’è il sole. C’è un transistor nuovo, rosa: provali tutti e due e tieni quello giusto.',
        parts: [[null, 0.5, 0.5]], wires: [['P', 'p1:0'], ['A', 'p1:1'], ['p1', 'L']],
        leverNames: [['c’è il sole']], object: 'lamppost', lampName: 'lampione',
        done: 'Qui la corrente stacca il ponte invece di unirlo. Con un transistor dispettoso hai fatto un NOT!',
        hint: 'La pallina bianca vuol dire «al contrario». Quale ponte resta unito quando al comando non arriva niente?',
      },
      {
        ...twoRoads('PNP', 'PNP'), title: 'Dentro la scatola NAND', levers: 2, star: 1, inside: 'NAND', want: 'NAND',
        intro: 'La scatola NAND si spegne solo quando A e B sono su. Collega i due transistor dispettosi e prova tutto.',
        done: 'Un NAND fatto di transistor! E con i NAND hai già costruito un AND e un OR. Adesso sai di che cosa sono fatti.',
        hint: 'Servono due strade, come nell’OR. Ogni ponte si stacca quando la sua leva è su.',
      },
      {
        ...twoRoads('NPN', 'PNP'), title: 'Il semaforo', levers: 1, star: 2,
        intro: 'Una leva sola per due luci: verde quando è su, rossa quando è giù. Collega i transistor: mai due luci insieme!',
        leverNames: [['via libera']],
        lamps: [
          { id: 'L1', kind: 'green', name: 'verde', want: [0, 1], at: 0.25, size: 0.95 },
          { id: 'L2', kind: 'red', name: 'rosso', want: [1, 0], at: 0.72, size: 0.95 },
        ],
        done: 'Quando un ponte si unisce, l’altro si stacca. Nei computer i transistor lavorano proprio così, in coppia.',
        hint: 'La stessa leva può comandare tutti e due i transistor. Quale ponte è unito quando la leva è giù?',
      },
    ],
  },
  // ---------- Le grandi macchine: transistor, pila e tutto il resto ----------
  {
    id: 'passaggio', kind: 'build', title: 'Il passaggio a livello', starRound: [0], stars: ['La sbarra e la luce'],
    rounds: [
      {
        levers: 1, star: 0, plain: true, battery: true, tray: ['NPN', 'PNP'],
        comic: [
          ['0', 'Non c’è nessun treno', 'La sbarra è su.'],
          ['1', 'Arriva il treno', 'La sbarra scende e si accende la luce rossa.'],
        ],
        intro: 'Quando arriva il treno la sbarra scende e si accende la luce rossa. Metti ogni transistor al suo posto e prova tutto.',
        parts: [[null, 0.5, 0.2], [null, 0.5, 0.86]],
        wires: [['P', 'p1:0'], ['A', 'p1:1'], ['p1', 'L1'], ['P', 'p2:0'], ['A', 'p2:1'], ['p2', 'L2']],
        leverNames: [['arriva', 'il treno']],
        lamps: [
          { id: 'L1', kind: 'crossing', name: 'sbarra su', want: [1, 0], at: 0.25, size: 0.8 },
          { id: 'L2', kind: 'red', name: 'luce rossa', want: [0, 1], at: 0.74, size: 0.85 },
        ],
        done: 'Strada sicura! Un comando solo muove i due transistor: quando un ponte si unisce, l’altro si stacca.',
        hint: 'Senza treno la sbarra sta su: lì serve il ponte che è già unito quando al comando non arriva niente.',
      },
    ],
  },
  {
    id: 'autolavaggio', kind: 'build', title: 'L’autolavaggio', starRound: [0], stars: ['Auto pulita, sedili asciutti'],
    rounds: [
      {
        levers: 2, star: 0, battery: true, editable: true, want: [0, 0, 1, 0],
        comic: [
          ['00', 'L’auto è ancora fuori', 'Le spazzole stanno ferme.'],
          ['10', 'L’auto entra con il finestrino chiuso', 'Le spazzole partono.'],
          ['11', 'Ma se il finestrino è aperto', 'Le spazzole stanno ferme.'],
        ],
        intro: 'Si lava solo con il finestrino chiuso! La corrente va dalla pila alle spazzole attraverso i due transistor. Collega tutto e prova.',
        parts: [['NPN', 0, 0.34], ['PNP', 1, 0.72]], wires: [],
        leverNames: [['auto', 'dentro'], ['finestrino', 'aperto']], object: 'carwash', lampName: 'autolavaggio',
        done: 'Auto pulita e sedili asciutti! La leva A unisce un ponte, la leva B stacca l’altro.',
        hint: 'Il finestrino aperto deve staccare la strada: quale dei due ponti si stacca quando arriva corrente al comando? Quello rosa, con la pallina bianca.',
      },
    ],
  },
  {
    id: 'ascensore', kind: 'build', title: 'L’ascensore', starRound: [0], stars: ['La scatola decide'],
    rounds: [
      {
        levers: 2, star: 0, battery: true, weak: true, editable: true, want: 'AND',
        comic: [
          ['10', 'La porta è chiusa, ma nessuno chiama', 'L’ascensore sta fermo.'],
          ['01', 'Qualcuno chiama, ma la porta è aperta', 'L’ascensore sta fermo.'],
          ['11', 'La porta è chiusa e qualcuno chiama', 'L’ascensore sale.'],
        ],
        intro: 'L’ascensore sale a porta chiusa, se qualcuno chiama. Il segnale dell’AND è debole: collega pila e transistor e fallo diventare forte.',
        parts: [['AND', 0, 0.74], ['NPN', 1, 0.28]], wires: [],
        leverNames: [['porta', 'chiusa'], ['qualcuno', 'chiama']], object: 'lift', lampName: 'ascensore',
        done: 'Trucco scoperto! Il segnale debole dell’AND muove un ascensore: la forza viene dalla pila, il transistor la comanda. Si chiama amplificare.',
        hint: 'La corrente grande va dalla pila all’ascensore, passando sul ponte. La risposta dell’AND deve arrivare al comando del transistor.',
      },
    ],
  },
  {
    id: 'lavatrice', kind: 'build', title: 'La lavatrice', starRound: [0], stars: ['Bucato pronto'],
    rounds: [
      {
        levers: 2, loose: true, editable: true, star: 0, parts: [], wires: [], tray: ['AND', 'OR', 'NOT'],
        comic: [
          ['00', 'Lo sportello è aperto', 'Sta tutto fermo.'],
          ['10', 'Lo sportello è chiuso, ma manca l’acqua', 'Si apre il rubinetto.'],
          ['11', 'Adesso l’acqua c’è', 'Gira il cestello.'],
        ],
        intro: 'A sportello chiuso arriva l’acqua, e poi gira il cestello. Con lo sportello aperto sta tutto fermo. Scegli i pezzi e collegali.',
        leverNames: [['sportello', 'chiuso'], ['c’è', 'l’acqua']],
        lamps: [
          { id: 'L1', kind: 'washer', name: 'cestello', want: [0, 0, 0, 1], at: 0.25, size: 0.82 },
          { id: 'L2', kind: 'tap', name: 'rubinetto', want: [0, 0, 1, 0], at: 0.72, size: 0.8 },
        ],
        done: 'Bucato pronto! La leva dell’acqua sceglie chi lavora: il rubinetto oppure il cestello.',
        hint: 'Comincia dal cestello: vuole tutte e due le leve su. Il rubinetto invece vuole A su e B giù: quale leva va rovesciata?',
      },
    ],
  },
  {
    id: 'bilancia', kind: 'build', title: 'La bilancia', starRound: [0], stars: ['Due transistor bastano'],
    rounds: [
      {
        levers: 2, editable: true, star: 0, want: [0, 1, 1, 0],
        comic: [
          ['00', 'La bilancia è vuota', 'La lucina è spenta.'],
          ['10', 'C’è una mela sola', 'Si accende la lucina.'],
          ['11', 'Ci sono due mele', 'La lucina si spegne.'],
        ],
        intro: 'La lucina si accende quando c’è una mela sola. La pila non serve: la corrente parte dalle leve. Collega i transistor e prova tutto.',
        parts: [['PNP', 0.5, 0.2], ['PNP', 0.5, 0.86]], wires: [],
        leverNames: [['mela a', 'sinistra'], ['mela a', 'destra']], object: 'scales', lampName: 'lucina',
        done: 'Trucco scoperto! Ogni leva fa due lavori: manda la corrente su una strada e stacca l’altra.',
        hint: 'La corrente non parte per forza dalla pila: può partire anche da una leva. Se A passa sul primo ponte, chi deve poterlo staccare?',
      },
    ],
  },
  {
    id: 'razzo', kind: 'build', title: 'Il razzo', starRound: [0], stars: ['Decollo!'],
    rounds: [
      {
        levers: 2, star: 0, battery: true, weak: true, editable: true,
        comic: [
          ['00', 'Nessuno preme', 'È accesa la luce rossa.'],
          ['10', 'Preme un astronauta solo', 'Resta accesa la luce rossa.'],
          ['11', 'Premono tutti e due', 'Il razzo parte!'],
        ],
        intro: 'Il razzo parte solo se premono tutti e due, se no resta accesa la luce rossa. Serve anche la pila! Collega i tre pezzi e prova tutto.',
        parts: [['AND', 0, 0.62], ['NPN', 1, 0.2], ['PNP', 1, 0.86]], wires: [],
        leverNames: [['preme il', 'primo'], ['preme il', 'secondo']],
        lamps: [
          { id: 'L1', kind: 'rocket', name: 'razzo', want: [0, 0, 0, 1], at: 0.25, size: 0.8 },
          { id: 'L2', kind: 'red', name: 'luce rossa', want: [1, 1, 1, 0], at: 0.74, size: 0.85 },
        ],
        done: 'Decollo! Una scatola che decide, due transistor in coppia e una pila: hai usato tutto quello che sai.',
        hint: 'La risposta dell’AND può comandare tutti e due i transistor. Dalla pila partono due strade: una per il razzo, una per la luce rossa.',
      },
    ],
  },
  // ---------- Numeri di luce: tre leve, otto numeri ----------
  {
    id: 'torta', kind: 'build', title: 'Le candeline', starRound: [0, 1], stars: ['Buon compleanno', 'A colpo d’occhio'],
    rounds: [
      {
        ...CAKES, star: 0,
        intro: '', // si comincia subito dalle domande
        trick: 'Con 4, 2 e 1 hai fatto 5, 3 e 7. Ogni leva vale il doppio di quella sotto!',
        quiz: [
          { do: 'count', count: 5, text: 'Oggi qualcuno compie 5 anni. Muovi le leve e accendi 5 candeline.', right: 'Cinque candeline! 4 e 1 fanno 5.' },
          { do: 'count', count: 3, text: 'Questa torta è per chi compie 3 anni. Accendi 3 candeline.', right: 'Tre candeline! 2 e 1 fanno 3.' },
          { do: 'count', count: 7, text: 'E chi compie 7 anni? Accendi 7 candeline.', right: 'Sette candeline! 4, 2 e 1 fanno 7: sono tutte accese.' },
        ],
      },
      {
        ...CAKES, title: 'A colpo d’occhio', star: 1,
        intro: '',
        trick: 'Trucco scoperto! Con tre leve si fanno tutti i numeri da 0 a 7, e ognuno in un modo solo.',
        quiz: [
          {
            do: 'count', count: 6, text: 'La corrente è staccata. Leggi le leve e tocca la prova che accende 6 candeline.', right: 'Giusto! 4 e 2 fanno 6.',
            cards: [{ levers: [1, 1, 0] }, { levers: [0, 1, 1] }, { levers: [1, 0, 1] }],
          },
          {
            do: 'count', count: 4, text: 'Ancora una, a corrente staccata. Tocca la prova che accende 4 candeline.', right: 'Giusto! Una leva sola fa 4: è quella che vale di più.',
            cards: [{ levers: [1, 0, 0] }, { levers: [0, 1, 1] }, { levers: [1, 1, 1] }],
          },
        ],
      },
    ],
  },
  {
    id: 'segreto', kind: 'build', title: 'Il numero segreto', starRound: [0, 1], stars: ['Si apre con il 5', 'Un numero nuovo'],
    rounds: [
      {
        ...COFFER, star: 0,
        intro: '', // gli esempi cominciano subito dalle domande
        wires: [['A', 'p1:0'], ['C', 'p1:1'], ['B', 'p2:0'], ['p1', 'p3:0'], ['p2', 'p3:1'], ['p3', 'L']],
        trick: 'Ecco il metodo: le leve che devono stare su vanno dritte in un AND. Quella che deve stare giù passa prima da un NOT.',
        quiz: [
          { do: 'watch', steps: [['101', 1]], text: 'Questo forziere si apre con un numero solo: il 5. Fai 5 con le leve.', right: 'Aperto! 4 e 1 fanno 5: A e C sono su, B è giù.' },
          {
            do: 'touch', wire: 'p2', levers: [1, 1, 1], text: 'Adesso le leve sono tutte su: fanno 7. Tocca la pallina del filo che tiene chiuso il forziere.',
            right: 'Sì! B deve stare giù. Se è su, il NOT fa 0 e ferma tutto.', wrong: 'Quel filo è acceso: da lì la corrente passa. Cerca quello spento.',
          },
          {
            do: 'touch', wire: 'p1', levers: [1, 0, 0], text: 'Qui è su solo A, e fa 4. Tocca il filo che tiene chiuso il forziere.',
            right: 'Sì! Il primo AND vuole A e C, tutte e due su. Manca C.', wrong: 'Quel filo è acceso: B è giù, e al NOT va bene così. Cerca quello spento.',
          },
        ],
      },
      {
        ...COFFER, title: 'Un numero nuovo', star: 1, editable: true, want: [0, 0, 0, 1, 0, 0, 0, 0],
        comic: [
          ['101', 'Fai 5, il numero di prima', 'Il forziere resta chiuso.'],
          ['011', 'Fai 3, il numero nuovo', 'Il forziere si apre!'],
          ['111', 'Fai 7', 'Resta chiuso: è troppo.'],
        ],
        intro: 'Il numero è cambiato: adesso il forziere si apre solo con il 3. Metti i tre fili che mancano e prova tutto.',
        wires: [['p1', 'p3:0'], ['p2', 'p3:1'], ['p3', 'L']],
        done: 'Aperto! La macchina è la stessa: per cambiare numero basta cambiare i fili delle leve.',
        hint: 'Quali leve stanno su per fare 3? Quelle vanno nel primo AND. Quella che deve stare giù va nel NOT.',
      },
    ],
  },
  {
    id: 'dado', kind: 'build', title: 'Il dado', starRound: [0], stars: ['Un numero diventa un disegno'],
    rounds: [
      {
        levers: 3, star: 0, wide: true, editable: true,
        comic: [
          ['010', 'È su la leva che vale 2', 'Il dado fa due puntini.'],
          ['100', 'È su la leva che vale 4', 'Il dado fa quattro puntini.'],
          ['110', 'Sono su tutte e due: 4 e 2', 'Il dado fa sei puntini.'],
          ['111', 'Sono su tutte: 4, 2 e 1', 'Il dado fa sette puntini.'],
        ],
        intro: 'Il dado deve fare tanti puntini quanto valgono le leve su. Usa l’OR e l’AND, poi prova tutto.',
        parts: [['OR', 0.35, 0.12], ['AND', 0.35, 0.9]], wires: [['A', 'L1'], ['C', 'L4']],
        leverNames: [['vale 4'], ['vale 2'], ['vale 1']], show: 'die', lampName: 'dado', tally: { weights: [2, 2, 2, 1], want: 'deve fare', out: 'fa' },
        lamps: [
          { id: 'L1', kind: 'pips0', name: 'due angoli', label: '', want: [0, 0, 0, 0, 1, 1, 1, 1], at: 0.17, size: 1 },
          { id: 'L2', kind: 'pips1', name: 'gli altri due angoli', label: '', want: [0, 0, 1, 1, 1, 1, 1, 1], at: 0.39, size: 1 },
          { id: 'L3', kind: 'pips2', name: 'i due di lato', label: '', want: [0, 0, 0, 0, 0, 0, 1, 1], at: 0.61, size: 1 },
          { id: 'L4', kind: 'pips3', name: 'quello in mezzo', label: '', want: [0, 1, 0, 1, 0, 1, 0, 1], at: 0.83, size: 1 },
        ],
        done: 'Tre fili portano un numero, e il dado lo trasforma in un disegno. Le cifre di un orologio digitale funzionano così!',
        hint: 'Con la leva che vale 2 si accende una coppia di puntini, con quella che vale 4 due coppie, con tutte e due tre coppie. Quale coppia serve in tutti e due i casi? E quale solo quando sono su insieme?',
      },
    ],
  },
  // ---------- La macchina che somma ----------
  {
    id: 'castello', kind: 'build', title: 'Il portone del castello', starRound: [0, 1], stars: ['Di giorno', 'Di notte'],
    rounds: [
      {
        ...CASTLE, star: 0,
        intro: '',
        parts: [['AND', 0, 0.16], ['OR', 1, 0.6]], wires: [['A', 'p1:0'], ['B', 'p1:1'], ['p1', 'p2:0'], ['C', 'p2:1'], ['p2', 'L']],
        trick: 'Ecco come si legge una macchina: AND vuol dire «insieme», OR vuol dire «oppure». Le due guardie insieme, oppure la regina.',
        quiz: [
          { do: 'watch', steps: [['110', 1]], text: 'Di giorno il portone si apre se le due guardie dicono sì insieme, oppure se arriva la regina. Alza le due guardie.', right: 'Aperto! L’AND le vuole tutte e due, e ci sono.' },
          { do: 'watch', steps: [['001', 1]], text: 'Adesso abbassa le guardie e fai arrivare la regina.', right: 'Aperto lo stesso! All’OR basta un filo acceso: questo arriva dalla regina.' },
          {
            do: 'cut', levers: [1, 1, 0], text: 'Ci sono di nuovo le guardie, senza la regina. Tocca la pallina D e stacca il filo che esce dall’AND.',
            right: 'Si è chiuso! Le guardie dicono sì, ma all’OR il loro sì non arriva più.',
          },
        ],
      },
      {
        ...CASTLE, title: 'Di notte', star: 1, editable: true, want: [0, 0, 0, 1, 0, 1, 0, 1],
        comic: [
          ['001', 'Arriva la regina da sola', 'Il portone resta chiuso.'],
          ['101', 'C’è anche una guardia', 'Il portone si apre!'],
          ['110', 'Due guardie, senza regina', 'Il portone resta chiuso.'],
        ],
        intro: 'Di notte il portone si apre solo per la regina, e solo se con lei c’è almeno una guardia. Metti i tre fili che mancano e prova tutto.',
        parts: [['OR', 0, 0.16], ['AND', 1, 0.6]], wires: [['A', 'p1:0'], ['p2', 'L']],
        done: 'Buonanotte, castello! I pezzi sono gli stessi, ma in un altro ordine: e la macchina dice un’altra cosa.',
        hint: 'Comincia da «almeno una guardia»: quale pezzo lo dice? Poi la sua risposta e la regina ci vogliono insieme.',
      },
    ],
  },
  {
    id: 'giudici', kind: 'build', title: 'I tre giudici', starRound: [0], stars: ['Vince la maggioranza'],
    rounds: [
      {
        levers: 3, star: 0, wide: true, editable: true, want: [0, 0, 0, 1, 0, 1, 1, 1],
        comic: [
          ['001', 'Dice sì un giudice solo', 'Il sipario resta chiuso.'],
          ['101', 'Dicono sì in due', 'Il sipario si apre!'],
          ['011', 'Dicono sì altri due', 'Il sipario si apre!'],
          ['111', 'Dicono sì tutti e tre', 'Il sipario si apre!'],
        ],
        intro: 'Il sipario si apre con almeno due sì, non importa di quali giudici. Collega i pezzi e prova tutto.',
        parts: [['AND', 0, 0.04], ['OR', 0, 0.62], ['AND', 0.56, 0.96], ['OR', 1, 0.34]], wires: [],
        leverNames: [['primo'], ['secondo'], ['terzo']], object: 'talent', lampName: 'sipario',
        done: 'Che spettacolo! La macchina conta i sì e decide la maggioranza. Tra poco questa idea servirà per fare le somme.',
        hint: 'Comincia dai primi due giudici. Se dicono sì insieme basta così. Se dice sì uno solo dei due, serve anche il terzo.',
      },
    ],
  },
  {
    id: 'gommone', kind: 'build', title: 'Il gommone', starRound: [0, 1], stars: ['La macchina in scatola', 'Tre a bordo'], piece: 'PIU',
    rounds: [
      {
        ...DINGHY(2), title: 'La macchina in scatola', star: 0,
        comic: [
          ['10', 'Sale uno', 'Il cartello dice 1.'],
          ['11', 'Salgono in due', 'Il cartello dice 2.'],
        ],
        intro: 'Il pezzo PIÙ è «Uno più uno» chiuso in una scatola. Il cartello deve contare chi sale sul gommone. Collega i fili e prova tutto.',
        parts: [['PIU', 0.5, 0.5]], wires: [],
        done: 'Conta giusto! Una macchina intera adesso è un pezzo solo, e puoi usarlo quante volte vuoi.',
        hint: 'I puntini dicono quanto vale un filo: uno, oppure due. Guarda quelli sul PIÙ e quelli vicino al gommone.',
      },
      {
        ...DINGHY(3), title: 'Tre a bordo', star: 1,
        comic: [
          ['001', 'Sale uno', 'Il cartello dice 1.'],
          ['101', 'Salgono in due', 'Il cartello dice 2.'],
          ['111', 'Salgono in tre', 'Il cartello dice 3.'],
        ],
        intro: 'Adesso sul gommone salgono in tre, e il cartello deve contarli tutti. Usa i due PIÙ e l’OR, poi prova tutto.',
        parts: [['PIU', 0, 0.1], ['PIU', 0.4, 0.9], ['OR', 1, 0.36]], wires: [['A', 'p1:0'], ['B', 'p1:1']],
        done: 'Tre a bordo, si parte! Due PIÙ e un OR contano fino a tre. Con questa macchina si fanno le somme.',
        hint: 'Il primo PIÙ conta A e B. Il suo filo da un puntino va contato insieme a C: chi può farlo? I fili da due puntini sono due, e non si accendono mai insieme.',
      },
    ],
  },
  {
    id: 'compleanno', kind: 'build', title: 'Un anno in più', starRound: [0, 1], stars: ['Il riporto che viaggia', 'Tanti auguri'],
    rounds: [
      {
        ...BIRTHDAY, star: 0, tally: { weights: [4, 2, 1], out: 'accese' },
        intro: '',
        wires: [['B', 'p1:0'], ['C', 'p1:1'], ['A', 'p2:0'], ['p1.u', 'L3'], ['p1', 'p2:1'], ['p2.u', 'L2'], ['p2', 'L1']],
        trick: 'Ecco come si aggiunge uno: si comincia dal posto più piccolo, e quello che non ci sta passa al posto dopo. È il riporto.',
        quiz: [
          { do: 'watch', steps: [['011', 2]], text: 'A e B dicono quanti anni ha, C ne aggiunge uno. Aveva 1 anno e oggi è il compleanno: alza B e C.', right: 'Uno più uno fa 2! Il primo PIÙ ha passato il riporto al secondo.' },
          { do: 'cut', levers: [0, 1, 1], text: 'Il filo D porta il riporto da un PIÙ all’altro. Tocca la sua pallina per staccarlo, e guarda la torta.', right: 'Si è spenta! Senza riporto il 2 va perso.' },
          { do: 'watch', steps: [['111', 4]], text: 'Il filo è tornato al suo posto. Adesso aveva 3 anni, e ne compie uno in più: alza tutte le leve.', right: 'Tre più uno fa 4! Il riporto è passato due volte, come quando da 99 si arriva a 100.' },
        ],
      },
      {
        ...BIRTHDAY, title: 'Tanti auguri', star: 1, editable: true, tally: { weights: [4, 2, 1], want: 'anni', out: 'accese' },
        comic: [
          ['100', 'Ha 2 anni, e non è il compleanno', 'Le candeline sono 2.'],
          ['101', 'Aveva 2 anni, e oggi è il compleanno', 'Le candeline sono 3.'],
          ['111', 'Aveva 3 anni, e oggi è il compleanno', 'Le candeline sono 4.'],
        ],
        intro: 'Se C è giù, le candeline sono gli anni di A e B. Se C è su, sono una in più. Metti i fili che mancano e prova tutto.',
        wires: [['B', 'p1:0'], ['C', 'p1:1'], ['A', 'p2:0']],
        done: 'Tanti auguri! Hai fatto passare il riporto da un PIÙ all’altro. La calcolatrice fa proprio così.',
        hint: 'Parti dal primo PIÙ, quello in basso. Se fa 1, si accende la candelina da uno. Se fa 2, quel 2 è il riporto: chi può contarlo insieme ad A?',
      },
    ],
  },
  {
    id: 'calcolatrice', kind: 'build', title: 'La calcolatrice', starRound: [0], stars: ['Tre più tre'],
    rounds: [
      {
        ...CALCULATOR, star: 0, editable: true, wires: TWOS,
        comic: [
          ['1001', 'A vale due e D vale uno', 'Due più uno fa 3.'],
          ['0101', 'B e D valgono uno', 'Uno più uno fa 2.'],
          ['0111', 'B fa uno, C e D fanno tre', 'Uno più tre fa 4.'],
          ['1111', 'Sono su tutte', 'Tre più tre fa 6.'],
        ],
        intro: 'La calcolatrice somma due numeri: A e B fanno il primo, C e D il secondo. Metti i fili che mancano e prova tutto.',
        done: 'Hai costruito una calcolatrice! Quando gli uno sono due, il filo da due puntini passa al PIÙ vicino. È il riporto, come nelle somme in colonna.',
        hint: 'Parti dal PIÙ in basso, che è vuoto: deve contare le due leve da un puntino. Se ne trova due, il suo filo da due puntini va contato insieme agli altri due.',
      },
    ],
  },
  {
    id: 'matta', kind: 'build', title: 'La calcolatrice matta', starRound: [0], stars: ['Riparata!'],
    rounds: [
      {
        ...CALCULATOR, star: 0, wires: [...TWOS, ...ONES],
        intro: 'La calcolatrice sbaglia i conti, perché un pezzo è rotto. Muovi le leve finché trovi un conto sbagliato, poi tocca il pezzo che sbaglia.',
        faults: [[0, 0, 0], [0, 0, 1], [1, 0, 0], [1, 0, 1], [2, 0, 0], [2, 0, 1], [3, 0], [0, 1, 0], [1, 1, 1]],
        hint: 'Lascia le leve sul conto sbagliato e guarda i pezzi uno alla volta. Un PIÙ conta quanti 1 riceve: le sue uscite dicono lo stesso numero?',
      },
    ],
  },
  // ---------- La macchina che ricorda: un filo che torna indietro ----------
  {
    id: 'indietro', kind: 'build', title: 'Il filo che torna indietro', starRound: [0, 1], stars: ['L’allarme che ricorda', 'Fallo smettere'],
    rounds: [
      {
        ...THIEF, star: 0, editable: true,
        comic: [0],
        intro: 'Il ladro scappa e l’allarme smette subito. Deve suonare ancora! Tira un filo fino al morsetto vuoto dell’OR e prova tutto.',
        wires: [['A', 'p1:0'], ['p1', 'L']],
        stories: [
          {
            name: 'Il ladro scappa',
            scenes: [
              { says: 'È notte e non c’è nessuno', then: 'L’allarme è zitto.', levers: [0], want: [0] },
              { says: 'Arriva il ladro', then: 'L’allarme suona.', levers: [1], want: [1] },
              { says: 'Il ladro scappa', then: 'L’allarme suona ancora!', levers: [0], want: [1] },
            ],
          },
        ],
        done: 'Quello che esce dall’OR rientra dall’altra parte e lo tiene acceso. La macchina si ricorda del ladro!',
        hint: 'All’OR basta un 1 per restare acceso. Quando il ladro scappa la leva non glielo manda più. Chi altro può mandarglielo?',
      },
      {
        ...THIEF, title: 'Fallo smettere', star: 1, memory: true,
        intro: '', // si comincia subito dalle domande
        wires: [['A', 'p1:0'], ['p1', 'p1:1'], ['p1', 'L']],
        trick: 'Trucco scoperto! Un filo che torna indietro è una memoria: tiene a mente quello che è successo.',
        quiz: [
          {
            do: 'both', moves: 4, text: 'Alza la leva A: arriva il ladro. Poi muovila ancora e prova a far smettere l’allarme.',
            right: 'Non si può! La leva sa solo accenderlo.',
          },
          {
            do: 'cut', levers: [0], text: 'È il filo che torna indietro a tenerlo acceso. Tocca la pallina C per staccare quel filo.',
            right: 'Silenzio! Senza quel filo la macchina ha dimenticato tutto.',
          },
        ],
      },
    ],
  },
  {
    id: 'museo', kind: 'build', title: 'L’allarme del museo', starRound: [0], stars: ['Accendi e cancella'],
    rounds: [
      {
        levers: 2, wide: true, editable: true, star: 0,
        comic: [1],
        intro: 'Il ladro fa partire l’allarme. Solo il guardiano può fermarlo! Usa anche il NOT e l’AND, poi prova tutto.',
        parts: [['OR', 0, 0.2], ['NOT', 0, 0.86], ['AND', 1, 0.5]], wires: [['A', 'p1:0'], ['p1', 'p1:1'], ['p1', 'L']], // si parte dall'allarme del livello prima
        leverNames: [['c’è il', 'ladro'], ['pulsante', 'guardiano']], object: 'museum', lampName: 'allarme',
        stories: [
          {
            name: 'Il ladro scappa', hint: 'L’allarme si è dimenticato del ladro. Per ricordare serve un filo che torna indietro, fino all’OR.',
            scenes: [
              { says: 'Arriva il ladro', levers: [1, 0], want: [1] },
              { says: 'Il ladro scappa', levers: [0, 0], want: [1] },
            ],
          },
          {
            name: 'Arriva il guardiano',
            scenes: [
              { says: 'Arriva il ladro', then: 'L’allarme suona.', levers: [1, 0], want: [1] },
              { says: 'Il ladro scappa', then: 'L’allarme suona ancora!', levers: [0, 0], want: [1] },
              { says: 'Il guardiano preme il pulsante', then: 'L’allarme smette.', levers: [0, 1], want: [0] },
              { says: 'Il guardiano lascia il pulsante', then: 'L’allarme resta zitto.', levers: [0, 0], want: [0] },
            ],
          },
          {
            name: 'Il guardiano si sbaglia',
            scenes: [
              { says: 'Il guardiano preme, ma non c’è nessuno', levers: [0, 1], want: [0] },
              { says: 'Lascia il pulsante', levers: [0, 0], want: [0] },
              { says: 'Arriva il ladro', levers: [1, 0], want: [1] },
              { says: 'Il ladro scappa', levers: [0, 0], want: [1] },
            ],
          },
        ],
        done: 'Museo al sicuro! La leva A scrive il ricordo e la leva B lo cancella. Anche nei computer ci sono memorie così.',
        hint: 'Il filo che torna indietro serve ancora, ma prima deve passare dall’AND: è lì che il guardiano può fermarlo. L’AND però si ferma con uno 0, e il pulsante premuto dà 1.',
        spin: 'Il NOT serve al pulsante del guardiano: tienilo fuori dal giro.',
      },
    ],
  },
  {
    id: 'fermata', kind: 'build', title: 'La prossima fermata', starRound: [0, 1], stars: ['Il giro del ricordo', 'Fermata prenotata'],
    rounds: [
      {
        ...BUS, star: 0, memory: true,
        intro: '',
        wires: [['A', 'p1:0'], ['p3', 'p1:1'], ['B', 'p2:0'], ['p1', 'p3:0'], ['p2', 'p3:1'], ['p3', 'L']],
        trick: 'Ecco il giro del ricordo: l’OR lo comincia, il filo che torna lo tiene acceso, il NOT e l’AND lo cancellano.',
        quiz: [
          { do: 'watch', steps: [['10', 1], ['00', 1]], text: 'Su questo autobus qualcuno vuole scendere. Premi il pulsante A e lascialo, poi guarda il cartello.', right: 'Il pulsante è tornato su, ma il cartello resta acceso: la macchina si ricorda.' },
          {
            do: 'touch', wire: 'p3', levers: [0, 0], text: 'Nessuno preme più. Tocca la pallina del filo che torna indietro e tiene acceso il cartello.',
            right: 'Sì! Quello che esce dall’AND rientra nell’OR, e il giro ricomincia.', wrong: 'Quel filo va avanti, verso il cartello. Cerca quello che torna all’OR.',
          },
          { do: 'watch', steps: [['01', 0], ['00', 0]], text: 'L’autobus si ferma: apri le porte con B, poi richiudile.', right: 'Con le porte aperte il NOT fa 0, e l’AND si spegne. Il ricordo non c’è più.' },
        ],
      },
      {
        ...BUS, title: 'Fermata prenotata', star: 1, editable: true, comic: [0],
        intro: 'Il cartello si accende quando qualcuno preme, e si spegne solo quando si aprono le porte. Metti i tre fili che mancano e prova tutto.',
        wires: [['A', 'p1:0'], ['B', 'p2:0'], ['p3', 'L']],
        stories: [
          {
            name: 'Qualcuno deve scendere',
            scenes: [
              { says: 'Qualcuno preme il pulsante e lo lascia', then: 'Il cartello resta acceso.', levers: [0, 0], taps: [0, 1], held: [1], want: [1] },
              { says: 'L’autobus si ferma e apre le porte', then: 'Il cartello si spegne.', levers: [0, 1], want: [0] },
              { says: 'Le porte si chiudono', then: 'Il cartello resta spento.', levers: [0, 0], want: [0] },
            ],
          },
          {
            name: 'Nessuno deve scendere',
            scenes: [
              { says: 'L’autobus apre le porte', levers: [0, 1], want: [0] },
              { says: 'Le porte si chiudono', levers: [0, 0], want: [0] },
              { says: 'Adesso qualcuno preme', levers: [0, 0], taps: [0, 1], held: [1], want: [1] },
            ],
          },
        ],
        done: 'Fermata prenotata! È la stessa macchina del museo: uno scrive il ricordo, l’altro lo cancella.',
        hint: 'L’OR e il NOT danno le loro risposte all’AND. E quello che esce dall’AND deve tornare all’OR, se no il cartello si dimentica.',
        spin: 'Il NOT serve alle porte: tienilo fuori dal giro.',
      },
    ],
  },
  {
    id: 'primo', kind: 'build', title: 'Chi fa prima?', starRound: [0, 1], stars: ['Verde ferma viola', 'Il pulsante dei quiz'],
    rounds: [
      {
        ...PODIUM, title: 'Verde ferma viola', star: 0, wide: true,
        comic: [
          ['10', 'Viola alza la paletta', 'Si accende la sua luce.'],
          ['01', 'Verde alza la paletta', 'Si accende la sua luce.'],
          ['11', 'La alzano tutti e due', 'Si accende solo la luce verde.'],
        ],
        intro: 'Se verde alza la paletta, la luce viola deve restare spenta. Usa il NOT e l’AND, poi prova tutto.',
        parts: [['NOT', 0, 0.86], ['AND', 1, 0.3]], wires: [['B', 'L1']],
        lamps: PODIUM_LAMPS.map((o, i) => ({ ...o, want: ([[0, 0, 1, 0], [0, 1, 0, 1]] as Bit[][])[i] })),
        done: 'Verde ferma viola! Però così verde vince sempre, anche quando arriva dopo.',
        hint: 'La luce viola vuole due cose: la sua leva su e quella verde giù. L’AND però vuole due 1: che cosa devi rovesciare?',
      },
      {
        ...PODIUM, title: 'Il pulsante dei quiz', star: 1, loose: true, tray: ['AND', 'OR', 'NOT'],
        comic: [0, 1],
        intro: 'Adesso vince sempre verde. Deve vincere chi arriva primo! Aggiungi i pezzi che servono e prova tutto.',
        parts: [['NOT', 0.2, 0.42], ['AND', 0.75, 0.16]], wires: [['A', 'p2:0'], ['B', 'p1:0'], ['p1', 'p2:1'], ['p2', 'L2'], ['B', 'L1']],
        lamps: PODIUM_LAMPS,
        // ognuna delle due storie passa da tutte le situazioni: chi vince, chi resta al buio, chi abbassa la paletta e lascia il posto all'altro
        stories: [
          {
            name: 'Prima viola',
            scenes: [
              { says: 'Viola alza la paletta', then: 'Si accende la sua luce.', levers: [1, 0], want: [1, 0] },
              { says: 'Poi la alza anche verde', then: 'Troppo tardi: verde resta al buio.', levers: [1, 1], want: [1, 0] },
              { says: 'Viola la abbassa: ora tocca a verde', levers: [0, 1], want: [0, 1] },
              { says: 'La abbassa anche verde', levers: [0, 0], want: [0, 0] },
            ],
          },
          {
            name: 'Prima verde',
            scenes: [
              { says: 'Verde alza la paletta', then: 'Si accende la sua luce.', levers: [0, 1], want: [0, 1] },
              { says: 'Poi la alza anche viola', then: 'Troppo tardi: viola resta al buio.', levers: [1, 1], want: [0, 1] },
              { says: 'Verde la abbassa: ora tocca a viola', levers: [1, 0], want: [1, 0] },
              { says: 'La abbassa anche viola', levers: [0, 0], want: [0, 0] },
            ],
          },
        ],
        done: 'Quando le palette sono alzate tutte e due, resta accesa solo la luce di chi è arrivato primo. La macchina se lo ricorda! Adesso giocateci in due.',
        hint: 'La luce viola si accende se la sua leva è su e la luce verde non è già accesa. E la luce verde? Ognuna deve poter fermare l’altra.',
        spin: 'Il giro giusto passa da tutte e due le luci: ognuna ferma l’altra.',
      },
    ],
  },
  {
    id: 'foto', kind: 'build', title: 'La fotografia', starRound: [0, 1], stars: ['Il ricordo in scatola', 'Clic!'], piece: 'RICORDO',
    rounds: [
      {
        levers: 2, editable: true, star: 0, title: 'Il ricordo in scatola', comic: [0],
        intro: 'RICORDO è il tuo allarme del museo in una scatola: la matita scrive, la gomma cancella. Collega i fili e prova tutto.',
        parts: [['RICORDO', 0.5, 0.5]], wires: [], leverNames: [['c’è il', 'ladro'], ['pulsante', 'guardiano']], object: 'museum', lampName: 'allarme',
        stories: [{
          name: 'Ladro e guardiano',
          scenes: [
            { says: 'Arriva il ladro', then: 'L’allarme suona.', levers: [1, 0], want: [1] },
            { says: 'Il ladro scappa', then: 'L’allarme suona ancora!', levers: [0, 0], want: [1] },
            { says: 'Il guardiano preme il pulsante', then: 'L’allarme smette.', levers: [0, 1], want: [0] },
            { says: 'Il guardiano lascia il pulsante', then: 'L’allarme resta zitto.', levers: [0, 0], want: [0] },
          ],
        }],
        done: 'Tre pezzi e il filo che torna indietro adesso stanno in una scatola sola. Puoi usarla quante volte vuoi!',
        hint: 'Chi fa suonare l’allarme scrive il ricordo. Chi lo fa smettere lo cancella.',
      },
      {
        levers: 2, buttons: [1], wide: true, editable: true, star: 1, title: 'Clic!', comic: [0],
        intro: 'Quando premi lo scatto, la foto copia quello che c’è davanti. Poi non cambia più! Collega i pezzi e prova tutto.',
        parts: [['NOT', 0, 0.4], ['AND', 0.5, 0.1], ['AND', 0.5, 1], ['RICORDO', 1, 0.7]], low: [[0, 0.7], [0.5, 0.2], [0.5, 1], [1, 0.6]], wires: [['p4', 'L']], leverNames: [['c’è il', 'gatto'], ['scatto']], object: 'photo', lampName: 'foto',
        stories: [{
          name: 'Un gatto in posa',
          scenes: [
            { says: 'Arriva il gatto', then: 'La foto è ancora vuota.', levers: [1, 0], want: [0] },
            { says: 'Premi lo scatto', then: 'Nella foto c’è il gatto.', levers: [1, 0], taps: [1, 1], held: [1], want: [1] },
            { says: 'Il gatto va via', then: 'Nella foto c’è ancora!', levers: [0, 0], want: [1] },
            { says: 'Premi di nuovo lo scatto', then: 'La foto nuova è vuota.', levers: [0, 0], taps: [1, 1], held: [0], want: [0] },
          ],
        }, {
          name: 'Nessuno in posa',
          scenes: [
            { says: 'Premi lo scatto', levers: [0, 0], taps: [1, 1], held: [0], want: [0] },
            { says: 'Arriva il gatto', levers: [1, 0], want: [0] },
          ],
        }],
        done: 'Clic! La foto copia solo quando lo dici tu, e poi ricorda. I computer tengono a mente ogni cosa così, uno scatto alla volta.',
        hint: 'Scatto con il gatto: la matita scrive. Scatto senza gatto: la gomma cancella. Ogni volta servono due cose insieme.',
        spin: 'Qui nessun filo deve tornare indietro: a ricordare ci pensa RICORDO.',
      },
    ],
  },
  // ---------- Il tempo: la macchina si muove anche se nessuno la tocca ----------
  {
    id: 'freccia', kind: 'build', title: 'La freccia dell’auto', starRound: [0], stars: ['Lampeggia da sola'],
    rounds: [
      {
        levers: 1, beat: 260, wide: true, editable: true, star: 0, comic: [0],
        intro: 'Con la leva su, la freccia dell’auto deve lampeggiare da sola. Collega il NOT e l’AND, poi prova tutto.',
        parts: [['AND', 1, 0.3], ['NOT', 0, 0.86]], wires: [['A', 'p1:0']], leverNames: [['freccia']], object: 'car', lampName: 'freccia',
        stories: [{
          name: 'Si gira!',
          scenes: [
            { says: 'L’auto va dritta', then: 'La freccia è spenta.', levers: [0], want: [0], beats: 6 },
            { says: 'Chi guida alza la leva', then: 'La freccia lampeggia da sola.', levers: [1], want: [1], beats: 14, look: 'blink' },
            { says: 'L’auto ha girato e la leva torna giù', then: 'La freccia si spegne.', levers: [0], want: [0], beats: 8 },
          ],
        }],
        done: 'Tic tac! Il NOT dice sempre il contrario, così la macchina cambia idea a ogni giro. Dentro ogni computer batte un orologio.',
        hint: 'La macchina deve contraddirsi: quando esce 1 deve rientrare 0, e quando esce 0 deve rientrare 1. Chi sa dire il contrario?',
      },
    ],
  },
  {
    id: 'comodino', kind: 'build', title: 'La lampada da comodino', starRound: [0], stars: ['Un pulsante solo'], piece: 'FOTO',
    rounds: [
      {
        levers: 1, buttons: [0], wide: true, editable: true, star: 0, comic: [0],
        intro: 'Un colpo di pulsante accende la lampada, un altro la spegne. FOTO copia quello che vede quando lasci. Collega i pezzi e prova tutto.',
        parts: [['FOTO', 1, 0.3], ['NOT', 0, 0.86]], wires: [['p1', 'L']], leverNames: [['pulsante']], object: 'bedlamp', lampName: 'lampada',
        stories: [{
          name: 'Buonanotte',
          scenes: [
            { says: 'Premi il pulsante e lascialo', then: 'La lampada si accende.', levers: [0], taps: [0, 1], want: [1] },
            { says: 'Un altro colpo', then: 'La lampada si spegne.', levers: [0], taps: [0, 1], want: [0] },
            { says: 'Ancora un colpo', then: 'Si accende di nuovo.', levers: [0], taps: [0, 1], want: [1] },
          ],
        }],
        done: 'Accesa, spenta, accesa! A ogni scatto FOTO vede il contrario di quello che ricorda. Questa macchina adesso diventa il pezzo CAMBIA.',
        hint: 'Il pulsante fa scattare FOTO. Ma che cosa deve vedere FOTO, per cambiare ogni volta? Il contrario di quello che ricorda.',
      },
    ],
  },
  {
    id: 'pecore', kind: 'build', title: 'Le pecorelle', starRound: [0, 1], stars: ['Un colpo al vicino', 'Conta fino a tre'], piece: 'CAMBIA',
    rounds: [
      {
        ...SHEEP, star: 0, memory: true, tally: { weights: [2, 1], out: 'dice' },
        intro: '',
        wires: [['A', 'p1:0'], ['p1', 'p2:0'], ['p1', 'L2'], ['p2', 'L1']],
        trick: 'Ecco come si conta: il primo CAMBIA cambia a ogni colpo. Il secondo solo quando il primo si spegne, cioè una volta su due.',
        quiz: [
          { do: 'watch', steps: [['0', 1]], text: 'CAMBIA è la tua lampada da comodino, chiusa in una scatola. Premi il pulsante: salta una pecora, e la luna la conta.', right: 'Una! Il primo CAMBIA si è acceso, e vale un puntino.' },
          { do: 'watch', steps: [['0', 2]], text: 'Fai saltare un’altra pecora, e guarda tutti e due i CAMBIA.', right: 'Due! Il primo si è spento, e spegnendosi ha dato un colpo al secondo.' },
          { do: 'watch', steps: [['0', 3], ['0', 0]], text: 'Falla arrivare a 3. Poi ancora una pecora, e guarda che cosa dice la luna.', right: 'Dopo il 3 torna a 0! Con due CAMBIA i numeri sono quattro: 0, 1, 2 e 3.' },
        ],
      },
      {
        ...SHEEP, title: 'Conta fino a tre', star: 1, editable: true, tally: { weights: [2, 1], want: 'saltate', out: 'dice' }, comic: [0],
        intro: 'Si sono staccati dei fili. La luna deve contare le pecore che saltano, fino a 3. Rimettili e prova tutto.',
        wires: [['A', 'p1:0']],
        stories: [
          { name: 'Una alla volta', scenes: [jump('Salta la prima pecora', 1, 1, 'La luna dice 1.'), jump('Salta la seconda', 1, 2, 'La luna dice 2.'), jump('Salta la terza', 1, 3, 'La luna dice 3.')] },
          { name: 'Tre di fila', scenes: [jump('Saltano tre pecore di fila', 3, 3)] },
        ],
        done: 'Buonanotte! Un CAMBIA conta fino a 1, due fino a 3. Chissà dove si arriva con tre.',
        hint: 'Guarda i puntini vicino alla luna. Quello da uno cambia a ogni pecora. Quello da due cambia quando il primo si spegne: chi gli dà il colpo?',
      },
    ],
  },
  {
    id: 'tornello', kind: 'build', title: 'Il tornello dello zoo', starRound: [0], stars: ['Sette visitatori'],
    rounds: [
      {
        levers: 1, buttons: [0], wide: true, editable: true, star: 0, comic: [0],
        intro: 'A ogni colpo passa un visitatore, e il cartello deve contarli tutti, fino a 7. Collega i tre pezzi CAMBIA e prova tutto.',
        parts: [['CAMBIA', 0, 0.9], ['CAMBIA', 0.5, 0.5], ['CAMBIA', 1, 0.1]], wires: [['A', 'p1:0']],
        leverNames: [['passa', 'uno']], show: 'turnstile', lampName: 'cartello', tally: { weights: [4, 2, 1], want: 'passati', out: 'dice' }, lamps: COUNTED(),
        stories: [
          { name: 'Uno alla volta', scenes: [pass('Passa il primo visitatore', 1, 1, 'Il cartello dice 1.'), pass('Passa il secondo', 1, 2, 'Il cartello dice 2.'), pass('Passa il terzo', 1, 3, 'Il cartello dice 3.')] },
          { name: 'Arriva una classe', scenes: [pass('Passano in quattro', 4, 4), pass('Ne passano altri tre', 3, 7)] },
        ],
        done: 'Tre pezzi uguali in fila contano fino a 7! Chi torna a 0 dà un colpo al vicino: è il riporto, come nella calcolatrice.',
        hint: 'Il primo CAMBIA cambia a ogni visitatore: vale un puntino. Quello da due puntini deve cambiare solo quando il primo torna a 0. Chi può dargli il colpo?',
      },
    ],
  },
  {
    id: 'dadoluce', kind: 'build', title: 'Il dado elettronico', starRound: [0, 1], stars: ['Tieni premuto', 'Sei facce'], piece: 'OROLOGIO',
    rounds: [
      {
        ...THROW(8), title: 'Tieni premuto', star: 0, comic: [0],
        intro: 'Finché tieni premuto i numeri corrono. Quando lasci, il dado si ferma. Collega OROLOGIO e CONTA, poi prova tutto.',
        parts: [['OROLOGIO', 0, 0.2], ['CONTA', 1, 0.6]], wires: [],
        done: 'Che lancio! OROLOGIO batte, CONTA conta i colpi, e nessuno sa su che numero si ferma.',
        hint: 'OROLOGIO batte solo finché riceve 1. I suoi colpi vanno contati: entrano dalla parte della freccia, non da quella della gomma.',
      },
      {
        ...THROW(6), title: 'Sei facce', star: 1, comic: [0],
        intro: 'Questo dado ha sei facce, da 0 a 5: quando arriva il 6 deve ricominciare da 0. Usa l’AND e prova tutto.',
        parts: [['OROLOGIO', 0, 0.06], ['CONTA', 1, 0.3], ['AND', 0.25, 0.94]], wires: [['A', 'p1:0'], ['p1', 'p2:0'], ['p2', 'L1'], ['p2.d', 'L2'], ['p2.u', 'L3']],
        done: 'Sei facce, da 0 a 5: i computer cominciano a contare da zero. Con la gomma, CONTA ricomincia quando vuoi tu.',
        hint: 'Come si scrive 6 con i fili da quattro, due e un puntino? Quando quei fili sono accesi insieme, qualcuno deve usare la gomma.',
      },
    ],
  },
  {
    id: 'asciugamani', kind: 'build', title: 'L’asciugamani', starRound: [0, 1], stars: ['Si spegne da solo', 'Aria calda'],
    rounds: [
      {
        ...DRYER, star: 0, memory: true,
        intro: '',
        wires: [['A', 'p1:0'], ['p1', 'p2:0'], ['p1', 'L'], ['p2', 'p3:0'], ['p3', 'p1:1'], ['p3', 'p3:1']],
        trick: 'Ecco come fa una macchina a fermarsi da sola: RICORDO la tiene accesa, OROLOGIO batte, e CONTA a un certo punto cancella il ricordo.',
        quiz: [
          { do: 'watch', steps: [['0', 1], ['0', 0]], text: 'Premi il pulsante e lascialo. Poi non toccare più niente, e guarda.', right: 'Si è acceso con un colpo solo, e si è spento da solo! Dentro qualcuno ha contato.' },
          {
            do: 'touch', wire: 'p3', levers: [0], text: 'Per spegnerlo bisogna usare la gomma di RICORDO. Tocca la pallina del filo che ci arriva.',
            right: 'Sì! Quando CONTA arriva a 4, quel filo cancella il ricordo.', wrong: 'Quel filo serve a far andare avanti la macchina. Cerca quello che arriva alla gomma di RICORDO.',
          },
        ],
      },
      {
        ...DRYER, title: 'Aria calda', star: 1, editable: true, comic: [0],
        intro: 'Un colpo di pulsante deve accendere l’aria, e dopo un po’ deve spegnersi da sola. Metti i tre fili che mancano e prova tutto.',
        wires: [['A', 'p1:0'], ['p1', 'L'], ['p2', 'p3:0']],
        stories: [{
          name: 'Mani bagnate',
          scenes: [
            { says: 'Premi il pulsante e lascialo', then: 'L’aria si accende e resta accesa.', levers: [0], taps: [0, 1], held: [1], want: [1] },
            { says: 'Aspetta un po’', then: 'Si spegne da sola.', levers: [0], want: [0], beats: 18 },
            { says: 'Premi un’altra volta', then: 'L’aria si accende di nuovo.', levers: [0], taps: [0, 1], held: [1], want: [1] },
            { says: 'Aspetta ancora', levers: [0], want: [0], beats: 18 },
          ],
        }],
        done: 'Mani asciutte! Accendi, conta, cancella: il distributore di biglie funziona con la stessa idea.',
        hint: 'OROLOGIO batte solo se riceve 1: chi glielo manda finché l’aria è accesa? Poi guarda CONTA: il filo da quattro puntini deve usare tutte e due le gomme, così la volta dopo si ricomincia da 0.',
      },
    ],
  },
  {
    id: 'biglie', kind: 'build', title: 'Il distributore', starRound: [0], stars: ['Tre biglie, e poi basta'],
    rounds: [
      {
        levers: 1, buttons: [0], beat: 420, wide: true, editable: true, star: 0, comic: [0],
        intro: 'Un colpo di pulsante deve far scendere tre biglie. Poi lo sportello aspetta un altro colpo. Collega i pezzi e prova tutto.',
        parts: [['RICORDO', 0, 0.04], ['OROLOGIO', 1, 0.14], ['CONTA', 0.42, 0.52], ['AND', 1, 0.96]], wires: [['p2', 'p3:0'], ['p3.d', 'p4:0'], ['p3.u', 'p4:1']],
        leverNames: [['pulsante']], object: 'marbles', lampName: 'sportello',
        stories: [{
          name: 'Tre biglie a testa',
          scenes: [
            { says: 'Premi il pulsante', then: 'Scendono tre biglie, poi lo sportello si ferma.', levers: [0], taps: [0, 1], want: [0], beats: 14, look: { balls: 3 } },
            { says: 'Premi un’altra volta', then: 'Ne scendono altre tre.', levers: [0], taps: [0, 1], want: [0], beats: 14, look: { balls: 3 } },
            { says: 'Aspetta un po’', then: 'Non scende più niente.', levers: [0], want: [0], beats: 6, look: { balls: 0 } },
          ],
        }],
        done: 'Ricorda, batte il tempo, conta e si ferma da sola: in questa macchina c’è tutto quello che hai imparato!',
        hint: 'Il pulsante scrive un ricordo, e finché c’è il ricordo OROLOGIO batte. L’AND si accende quando le biglie sono tre: deve usare tutte e due le gomme, così la macchina è pronta per ricominciare.',
      },
    ],
  },
  // ---------- La macchina che obbedisce: indirizzi, memoria e programma ----------
  {
    id: 'cassetti', kind: 'build', title: 'I quattro cassetti', starRound: [0], stars: ['Ognuno ha il suo indirizzo'],
    rounds: [
      {
        levers: 2, wide: true, editable: true, star: 0, show: 'chest', lampName: 'cassettiera',
        comic: [
          ['00', 'Sono giù tutte e due', 'Si apre il cassetto con il cerchio.'],
          ['01', 'È su solo B', 'Si apre quello con il quadrato.'],
          ['10', 'È su solo A', 'Si apre quello con il triangolo.'],
          ['11', 'Sono su tutte e due', 'Si apre quello con il cuore.'],
        ],
        intro: 'Ogni modo di mettere le leve deve aprire un cassetto solo. Collega i due AND che mancano e prova tutto.',
        parts: [['NOT', 0, 0.18], ['NOT', 0, 0.5], ['AND', 1, 0.02], ['AND', 1, 0.34], ['AND', 1, 0.66], ['AND', 1, 0.98]], bare: true,
        low: [[0, 0.3], [0, 0.7], [0.5, 0], [1, 0.18], [1, 0.84], [0.5, 1]],
        wires: [['A', 'p1:0'], ['B', 'p2:0'], ['p1', 'p3:0'], ['p2', 'p3:1'], ['p1', 'p4:0'], ['B', 'p4:1'], ['p3', 'L1'], ['p4', 'L2']],
        lamps: ([['tagDot', 'cerchio', '●'], ['tagBox', 'quadrato', '■'], ['tagTri', 'triangolo', '▲'], ['tagHeart', 'cuore', '♥']] as const).map(([kind, name, head], i) => ({
          id: 'L' + (i + 1), kind, name, head, label: '', want: [0, 1, 2, 3].map((k) => (k === i ? 1 : 0)), at: [0.17, 0.39, 0.61, 0.83][i], size: 1,
        })),
        done: 'Due leve e quattro cassetti: ogni cassetto ha il suo indirizzo. Con dieci leve potresti sceglierne uno fra mille!',
        hint: 'Il cuore vuole A su e B su. Il triangolo vuole A su e B giù: quando B è giù, quale filo vale 1?',
      },
    ],
  },
  {
    id: 'diario', kind: 'build', title: 'Il diario segreto', starRound: [0, 1], stars: ['Serve la chiave', 'Solo per te'],
    rounds: [
      {
        ...DIARY, star: 0, memory: true,
        intro: '',
        wires: [['A', 'p1:0'], ['C', 'p1:1'], ['B', 'p2:0'], ['p1', 'p2:1'], ['p2', 'L']],
        trick: 'Ecco il trucco: un AND davanti allo scatto fa la guardia. Il colpo passa solo se c’è anche la chiave.',
        quiz: [
          { do: 'watch', steps: [['011', 0], ['010', 0]], text: 'In questo diario si scrive un cuore. Alza B, che è il cuore, poi premi C e lascialo.', right: 'Non ha scritto niente! Senza chiave il colpo si ferma all’AND.' },
          { do: 'watch', steps: [['111', 0], ['110', 1]], text: 'Adesso metti la chiave: alza A, e premi ancora C.', right: 'Scritto! Il colpo è arrivato a FOTO, che ha copiato il cuore.' },
          { do: 'watch', steps: [['000', 1]], text: 'Abbassa il cuore e togli la chiave: guarda se il diario se ne dimentica.', right: 'Il cuore è ancora lì! FOTO ricorda, e senza chiave nessuno lo può cancellare.' },
        ],
      },
      {
        ...DIARY, title: 'Solo per te', star: 1, editable: true, comic: [0],
        intro: 'Nel diario si deve poter scrivere solo con la chiave. Metti i tre fili che mancano e prova tutto.',
        wires: [['B', 'p2:0'], ['p2', 'L']],
        stories: [
          {
            name: 'Un cuore nel diario',
            scenes: [
              { says: 'Metti la chiave', levers: [1, 0, 0], want: [0] },
              { says: 'Alza il cuore', then: 'Il diario è ancora vuoto.', levers: [1, 1, 0], want: [0] },
              { says: 'Premi C e lascialo', then: 'Nel diario c’è il cuore.', levers: [1, 1, 0], taps: [2, 1], want: [1] },
              { says: 'Togli la chiave', then: 'Il cuore resta scritto.', levers: [0, 1, 0], want: [1] },
            ],
          },
          {
            name: 'Qualcuno senza chiave',
            scenes: [
              { says: 'Qualcuno alza il cuore', levers: [0, 1, 0], want: [0] },
              { says: 'Preme C, ma la chiave non c’è', levers: [0, 1, 0], taps: [2, 1], want: [0] },
              { says: 'Arriva la chiave', levers: [1, 1, 0], want: [0] },
              { says: 'Adesso preme C', levers: [1, 1, 0], taps: [2, 1], want: [1] },
            ],
          },
        ],
        done: 'Il tuo segreto è al sicuro! Scrivere solo dove c’è il permesso: le memorie grandi fanno tutte così.',
        hint: 'Lo scatto di FOTO non deve arrivare dritto dal pulsante: prima passa dall’AND, che controlla la chiave.',
      },
    ],
  },
  {
    id: 'finestre', kind: 'build', title: 'Le quattro finestre', starRound: [0, 1, 2], stars: ['Due finestre', 'Luce in finestra', 'Il disegno di luci'], piece: 'MEMORIA',
    rounds: [
      {
        levers: 3, buttons: [2], wide: true, editable: true, star: 0, title: 'Due finestre', comic: [0], show: 'cottage', lampName: 'casetta',
        intro: 'Il pulsante C scrive la luce B, ma solo nella finestra scelta da A. Collega i pezzi e prova tutto.',
        leverNames: [['↕'], ['☀'], ['✎']],
        parts: [['NOT', 0, 0.5], ['AND', 0.42, 0.06], ['AND', 0.42, 1], ['FOTO', 0.96, 0.35], ['FOTO', 0.96, 0.69]],
        low: [[0, 0.8], [0.5, 0.3], [0.5, 1], [1, 0.1], [1, 0.8]],
        wires: [['A', 'p1:0'], ['B', 'p4:0'], ['B', 'p5:0'], ['p4', 'L1'], ['p5', 'L2']],
        lamps: [
          { id: 'L1', kind: 'roomUp', name: 'finestra in alto', head: 'in alto', label: '', at: 0.25, size: 1 },
          { id: 'L2', kind: 'roomDown', name: 'finestra in basso', head: 'in basso', label: '', at: 0.68, size: 1 },
        ],
        stories: [
          {
            name: 'Una luce alla volta',
            scenes: [
              { says: 'Scegli la finestra in alto', levers: [1, 0, 0], want: [0, 0] },
              { says: 'Alza la luce', then: 'Non si accende ancora niente.', levers: [1, 1, 0], want: [0, 0] },
              { says: 'Premi C e lascialo', then: 'Si accende solo la finestra in alto.', levers: [1, 1, 0], taps: [2, 1], want: [1, 0] },
              { says: 'Scegli la finestra in basso', then: 'Quella in alto resta accesa.', levers: [0, 1, 0], want: [1, 0] },
              { says: 'Premi C un’altra volta', then: 'Si accende anche quella in basso.', levers: [0, 1, 0], taps: [2, 1], want: [1, 1] },
            ],
          },
          {
            name: 'Buio in alto',
            scenes: [
              { says: 'Alza la luce', levers: [0, 1, 0], want: [0, 0] },
              { says: 'Premi C e lascialo', levers: [0, 1, 0], taps: [2, 1], want: [0, 1] },
              { says: 'Abbassa la luce', levers: [0, 0, 0], want: [0, 1] },
              { says: 'Scegli la finestra in alto', levers: [1, 0, 0], want: [0, 1] },
              { says: 'Scrivi il buio: premi C', levers: [1, 0, 0], taps: [2, 1], want: [0, 1] },
            ],
          },
        ],
        done: 'Hai costruito una memoria! Ogni finestra ricorda la sua luce, e la leva A dice in quale scrivere. Con quattro finestre diventa il pezzo MEMORIA.',
        hint: 'Un AND per ogni finestra, come con i cassetti: si accende se premi C e la finestra è quella scelta. Poi fa scattare la sua FOTO.',
      },
      {
        ...WINDOWS, title: 'Luce in finestra', star: 1,
        comic: [
          ['1000', 'Scegli la finestra con A e B', 'La cornice si sposta lì.', '0000'],
          ['1010', 'Alza C, che è la luce', 'Non si accende ancora niente.', '0000'],
          ['1011', 'Premi D e lascialo', 'La luce è scritta in quella finestra.', '0010'],
          ['0010', 'Scegline un’altra', 'Quella di prima resta accesa.', '0010'],
        ],
        trick: 'Due leve dicono dove, una dice che cosa, e il pulsante scrive. Ogni finestra ricorda la sua luce anche quando ne scegli un’altra.',
        quiz: [
          { do: 'store', cells: [0, 0, 0, 1], text: 'A e B scelgono la finestra, C è la luce, e il pulsante D scrive. Accendi la finestra in alto a destra.', right: 'Luce! La finestra si ricorda che cosa le hai scritto.' },
          { do: 'store', cells: [1, 0, 0, 1], text: 'Quella resta accesa da sola. Adesso accendi anche la finestra in basso a sinistra.', right: 'Due finestre accese, e nessuna ha dimenticato niente.' },
          { do: 'store', cells: [1, 0, 0, 0], text: 'Chi sta in alto a destra va a dormire. Spegni la sua finestra, e lascia accesa l’altra.', right: 'Giusto! Anche «buio» si scrive: con la luce C giù.' },
        ],
      },
      {
        ...WINDOWS, title: 'Il disegno di luci', star: 2,
        trick: 'Hai scritto e riscritto un disegno nella memoria. Le immagini sullo schermo sono fatte così: milioni di finestrelle che si chiamano pixel, ognuna con il suo indirizzo.',
        quiz: [
          { do: 'store', copy: true, cells: [1, 0, 0, 1], text: 'Nel quaderno c’è un disegno da copiare: 1 è luce, 0 è buio. Scrivi il disegno nelle quattro finestre.', right: 'Disegno copiato! Due luci di traverso.' },
          { do: 'store', copy: true, cells: [0, 1, 0, 1], text: 'Il disegno è cambiato. Guarda nel quaderno e riscrivi solo le finestre sbagliate.', right: 'Perfetto! Hai cambiato solo quelle che servivano.' },
        ],
      },
    ],
  },
  {
    id: 'carillon', kind: 'build', title: 'Il carillon', starRound: [0, 1], stars: ['Fra Martino', 'La tua musica'], piece: 'CASSETTI',
    rounds: [
      {
        ...MUSIC, title: 'Fra Martino', star: 0, editable: true, comic: [0],
        intro: 'In ogni cassetto c’è una nota. La macchina deve aprirli in fila e suonarli. Collega i pezzi e prova tutto.',
        wires: [['A', 'p1:0'], ['p3', 'L1'], ['p3.d', 'L2'], ['p3.u', 'L3']],
        stories: [{
          name: 'Il primo giro',
          scenes: [
            { says: 'Alza la leva', then: 'I cassetti si aprono in fila e suonano.', levers: [1], want: [0, 1, 0], beats: 17, look: 'tune' },
            { says: 'Abbassa la leva', then: 'La musica si ferma.', levers: [0], want: [1, 0, 0], beats: 5, look: 'still' },
          ],
        }],
        done: 'La riconosci? È «Fra Martino»! OROLOGIO batte, CONTA dice quale cassetto, e CASSETTI dà la nota.',
        hint: 'CONTA deve contare i colpi di OROLOGIO, e dire a CASSETTI quale aprire. I puntini dicono quale filo va con quale.',
      },
      {
        ...MUSIC, title: 'La tua musica', star: 1, compose: true, memory: true, notes: Array(8).fill(0),
        intro: 'Adesso la musica la scrivi tu. Metti le note in almeno quattro cassetti, poi alza la leva e ascolta fino in fondo.',
        wires: [['A', 'p1:0'], ['p1', 'p2:0'], ['p2', 'p3:0'], ['p2.d', 'p3:1'], ['p2.u', 'p3:2'], ['p3', 'L1'], ['p3.d', 'L2'], ['p3.u', 'L3']],
        done: 'Hai scritto un programma! Nei cassetti ci sono gli ordini, e la macchina li esegue uno alla volta. Ogni computer del mondo fa così.',
      },
    ],
  },
];

/** I capitoli della mappa: il primo livello e quello dopo l'ultimo. */
export const CHAPTERS = [
  { name: 'Scopri i pezzi', from: 0, to: 5 },
  { name: 'Fai il detective', from: 5, to: 7 },
  { name: 'A senso unico', from: 7, to: 9 },
  { name: 'Al luna park', from: 9, to: 15 },
  { name: 'Smonta e rimonta', from: 15, to: 18 },
  { name: 'Ripara e costruisci', from: 18, to: 22 },
  { name: 'Dentro le scatole', from: 22, to: 25 },
  { name: 'Le grandi macchine', from: 25, to: 31 },
  { name: 'Numeri di luce', from: 31, to: 34 },
  { name: 'La macchina che somma', from: 34, to: 40 },
  { name: 'La macchina che ricorda', from: 40, to: 45 },
  { name: 'Il tempo', from: 45, to: 52 },
  { name: 'La macchina che obbedisce', from: 52, to: 56 },
];

export interface Trick {
  name: string;
  text: string;
  level: string;
  star: number;
  parts: [Piece, number, number][];
  /** da: leva, pila (P) o indice del pezzo; a: indice del pezzo e ingresso, oppure lampada */
  wires: [string | number, number | 'L', number?][];
}

export const TRICKS: Trick[] = [
  {
    name: 'Il diodo tra due fili', text: 'Quando due fili si incontrano, un diodo su ciascuno non lascia tornare indietro la corrente.', level: 'diodo', star: 3,
    parts: [['DIODO', 150, 30], ['DIODO', 150, 92]], wires: [['A', 0, 0], ['B', 1, 0], [0, 'L'], [1, 'L']],
  },
  {
    name: 'Il travestimento', text: 'Unisci i due ingressi: il NAND diventa un NOT.', level: 'travestito', star: 1,
    parts: [['NAND', 150, 60]], wires: [['A', 0, 0], ['A', 0, 1], [0, 'L']],
  },
  {
    name: 'Il doppio contrario', text: 'Rovesciare due volte è come non rovesciare: NAND più NOT fa AND.', level: 'travestito', star: 3,
    parts: [['NAND', 90, 60], ['NAND', 210, 60]], wires: [['A', 0, 0], ['B', 0, 1], [0, 1, 0], [0, 1, 1], [1, 'L']],
  },
  {
    name: 'Gli ingressi rovesciati', text: 'Rovescia A e B prima del NAND: ottieni un OR.', level: 'tuttonand', star: 1,
    parts: [['NAND', 90, 30], ['NAND', 90, 92], ['NAND', 210, 60]],
    wires: [['A', 0, 0], ['A', 0, 1], ['B', 1, 0], ['B', 1, 1], [0, 2, 0], [1, 2, 1], [2, 'L']],
  },
  {
    name: 'Due controlli insieme', text: 'OR vuole almeno uno, NAND non tutti e due. L’AND li unisce: una leva sola.', level: 'scale', star: 1,
    parts: [['OR', 90, 30], ['NAND', 90, 92], ['AND', 210, 60]],
    wires: [['A', 0, 0], ['B', 0, 1], ['A', 1, 0], ['B', 1, 1], [0, 2, 0], [1, 2, 1], [2, 'L']],
  },
  {
    name: 'Dentro un AND', text: 'Due transistor in fila: la corrente passa solo se i ponti sono uniti tutti e due.', level: 'dentro', star: 0,
    parts: [['NPN', 110, 46], ['NPN', 214, 46]], wires: [['P', 0, 0], ['A', 0, 1], [0, 1, 0], ['B', 1, 1], [1, 'L']],
  },
  {
    name: 'Dentro un OR', text: 'Due transistor affiancati: alla corrente basta un ponte unito.', level: 'dentro', star: 1,
    parts: [['NPN', 160, 32], ['NPN', 160, 90]], wires: [['P', 0, 0], ['P', 1, 0], ['A', 0, 1], ['B', 1, 1], [0, 'L'], [1, 'L']],
  },
  {
    name: 'Dentro un NAND', text: 'Come l’OR, ma con i transistor dispettosi: si spegne solo quando si staccano tutti e due.', level: 'dispettoso', star: 1,
    parts: [['PNP', 160, 32], ['PNP', 160, 90]], wires: [['P', 0, 0], ['P', 1, 0], ['A', 0, 1], ['B', 1, 1], [0, 'L'], [1, 'L']],
  },
  {
    name: 'La scatola decide', text: 'La porta logica dà una corrente piccola: comanda un transistor, che lascia passare quella grande.', level: 'ascensore', star: 0,
    parts: [['AND', 104, 82], ['NPN', 210, 42]], wires: [['P', 1, 0], ['A', 0, 0], ['B', 0, 1], [0, 1, 1], [1, 'L']],
  },
  {
    name: 'Ogni leva fa due lavori', text: 'Una leva manda la corrente sulla sua strada e stacca il ponte dell’altra: si accende con una leva sola.', level: 'bilancia', star: 0,
    parts: [['PNP', 160, 32], ['PNP', 160, 90]], wires: [['A', 0, 0], ['B', 0, 1], ['B', 1, 0], ['A', 1, 1], [0, 'L'], [1, 'L']],
  },
  {
    name: 'Il filo che ricorda', text: 'Quello che esce rientra: basta un attimo di corrente e l’OR resta acceso.', level: 'indietro', star: 1,
    parts: [['OR', 150, 52]], wires: [['A', 0, 0], [0, 0, 1], [0, 'L']],
  },
  {
    name: 'Accendi e cancella', text: 'La leva A scrive un ricordo, la leva B lo cancella: il filo che torna indietro passa da un AND.', level: 'museo', star: 0,
    parts: [['OR', 100, 40], ['NOT', 100, 96], ['AND', 206, 60]], wires: [['A', 0, 0], ['B', 1, 0], [0, 2, 0], [1, 2, 1], [2, 0, 1], [2, 'L']],
  },
  {
    name: 'La macchina che si contraddice', text: 'Quello che esce rientra al contrario: la macchina cambia idea di continuo, e fa tic tac.', level: 'freccia', star: 0,
    parts: [['AND', 190, 46], ['NOT', 100, 96]], wires: [['A', 0, 0], [0, 1, 0], [1, 0, 1], [0, 'L']],
  },
  {
    name: 'Il contrario di prima', text: 'FOTO vede sempre il contrario di quello che ricorda: a ogni colpo cambia.', level: 'comodino', star: 0,
    parts: [['FOTO', 190, 46], ['NOT', 100, 92]], wires: [['A', 0, 1], [0, 1, 0], [1, 0, 0], [0, 'L']],
  },
];
