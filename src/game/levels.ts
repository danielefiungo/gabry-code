import type { Bit, Gate } from './circuit';

export type ObjectKind = 'bulb' | 'fridge' | 'safe' | 'bell' | 'park' | 'stairs' | 'door' | 'belts' | 'sprinkler' | 'train';

/** Le domande guidate: si risponde sempre con le mani sul banco. */
export type Question = {
  text: string;
  /** leve da preparare quando arriva la domanda */
  levers?: Bit[];
  right: string;
  wrong?: string;
} & (
  /** una cosa impossibile: dopo qualche mossa di leva si scopre che non si può */
  | { do: 'both' }
  /** un pezzo da mettere accanto alla macchina: due lampade gemelle, stesse leve */
  | { do: 'twin'; answer: Gate }
  /** la pallina di un filo da toccare, o il filo che ferma la corrente */
  | { do: 'probe' | 'touch'; wire: string }
  /** un filo di mezzo da staccare, uno qualsiasi */
  | { do: 'cut' }
  /** la corrente è staccata: si tocca la prova in cui la lampada si accende */
  | { do: 'cards'; cards: { levers: Bit[]; wire: Bit }[] }
);

export interface Round {
  title?: string;
  intro: string;
  levers: 1 | 2;
  leverNames?: string[][];
  object?: ObjectKind;
  lampName?: string;
  parts: [Gate | null, number, number][];
  wires: [string, string][];
  /** comportamento richiesto; assente nelle macchine da esplorare */
  want?: Gate | Bit[];
  hint?: string;
  /** messaggio al posto del solito "Funziona!" */
  done?: string;
  trick?: string;
  editable?: boolean;
  /** un oggetto e un posto vuoto: niente cifre sui morsetti né passo passo */
  plain?: boolean;
  /** etichette fisse sugli ingressi e colonne relative */
  badges?: Record<string, string>;
  badgeColumns?: { name: string; source: string }[];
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
}
export interface ExploreLevel extends Base {
  kind: 'explore';
  gate: Gate | 'FILO';
  compare?: Gate;
  intro: string;
  full: string;
  named?: string;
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

const EXPLORE_STARS = ['Riempi tutto il quaderno', 'Trova quando si accende', 'Senza errori e a quaderno chiuso'];

/** Una macchina con un solo posto vuoto in mezzo. */
const oneSlot = (levers: 1 | 2): Pick<Round, 'levers' | 'plain' | 'parts' | 'wires'> => ({
  levers, plain: true, parts: [[null, 0.5, 0.5]],
  wires: levers === 1 ? [['A', 'p1:0'], ['p1', 'L']] : [['A', 'p1:0'], ['B', 'p1:1'], ['p1', 'L']],
});

const STAIRS: Pick<Round, 'levers' | 'leverNames' | 'object' | 'lampName'> = {
  levers: 2,
  leverNames: [['sotto'], ['sopra']],
  object: 'stairs',
  lampName: 'luce',
};

export const LEVELS: Level[] = [
  {
    id: 'ponte', kind: 'explore', gate: 'FILO', title: 'Il ponte', stars: EXPLORE_STARS,
    intro: 'La corrente parte dalla pila e vuole arrivare alla lampada. Alza la leva A.',
    full: 'Se la corrente arriva scriviamo 1. Se non arriva scriviamo 0. Il quaderno è pieno!',
  },
  {
    id: 'and', kind: 'explore', gate: 'AND', title: 'Due ponti in fila', stars: [...EXPLORE_STARS, 'La cassaforte'],
    intro: 'Adesso i ponti sono due. Prova tutti i modi di mettere le leve e riempi il quaderno.',
    full: 'Quaderno pieno! La lampada si accende in un caso solo. Lo vedi?',
    named: 'Questa scatola si chiama AND. In inglese vuol dire «e»: servono A e B.',
    use: {
      ...oneSlot(2), title: 'La cassaforte', star: 3, want: 'AND',
      intro: 'La cassaforte si apre solo con tutte e due le chiavi. Metti il pezzo che serve, poi collauda.',
      leverNames: [['chiave', 'viola'], ['chiave', 'verde']], object: 'safe', lampName: 'cassaforte',
      hint: 'Con una chiave sola deve restare chiusa. Quale scatola si accende in un caso solo?',
    },
  },
  {
    id: 'or', kind: 'explore', gate: 'OR', title: 'Due strade', stars: [...EXPLORE_STARS, 'Il campanello'],
    intro: 'Qui la corrente può passare da due strade. Quando si accende la lampada?',
    full: 'Quaderno pieno! La lampada resta spenta in un caso solo. Lo vedi?',
    named: 'Questa scatola si chiama OR. In inglese vuol dire «oppure»: basta A oppure B. Vanno bene anche tutti e due.',
    use: {
      ...oneSlot(2), title: 'Il campanello', star: 3, want: 'OR',
      intro: 'Una casa, due pulsanti. Il campanello suona se qualcuno ne preme almeno uno.',
      leverNames: [['pulsante', 'cancello'], ['pulsante', 'porta']], object: 'bell', lampName: 'campanello',
      hint: 'Deve stare zitto in un caso solo: quando nessuno preme.',
    },
  },
  {
    id: 'not', kind: 'explore', gate: 'NOT', title: 'Il ponte dispettoso', stars: [...EXPLORE_STARS, 'La luce del frigo'],
    intro: 'Questo ponte ha una pallina bianca e fa il dispettoso. Prova la leva.',
    full: 'Fa sempre il contrario della leva!',
    named: 'Questa scatola si chiama NOT. In inglese vuol dire «non». La pallina bianca vuol dire «al contrario».',
    use: {
      ...oneSlot(1), title: 'La luce del frigo', star: 3, want: 'NOT',
      intro: 'La luce del frigo deve spegnersi quando la porta è chiusa. Che pezzo serve?',
      leverNames: [['porta', 'chiusa']], object: 'fridge', lampName: 'luce',
      hint: 'Quando la porta è aperta, la leva è giù: 0. E la luce deve essere 1.',
    },
  },
  {
    id: 'nand', kind: 'explore', gate: 'NAND', compare: 'AND', title: 'Due ponti dispettosi', stars: [...EXPLORE_STARS, 'Il parcheggio'],
    intro: 'Due strade e due ponti dispettosi. Come si fa a spegnere la lampada?',
    full: 'Guarda la colonna di AND nel quaderno: qui ogni riga è al contrario!',
    named: 'Questa scatola si chiama NAND: NOT più AND. Ha la forma di AND, con la pallina del contrario.',
    use: {
      ...oneSlot(2), title: 'Il parcheggio', star: 3, want: 'NAND',
      intro: 'Il cartello LIBERO si spegne solo quando tutti e due i posti sono pieni.',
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
    id: 'oggetti', kind: 'build', title: 'Manca un pezzo', starRound: [0, 1, 2, 3],
    stars: ['La porta automatica', 'Le cinture', 'L’irrigatore', 'Il trenino'],
    rounds: [
      {
        ...oneSlot(2), star: 0, want: 'OR',
        intro: 'La porta si apre se arriva qualcuno, da fuori o da dentro. Che pezzo manca?',
        leverNames: [['qualcuno', 'fuori'], ['qualcuno', 'dentro']], object: 'door', lampName: 'porta',
        hint: 'Deve restare chiusa in un caso solo: quando non c’è nessuno.',
      },
      {
        ...oneSlot(2), star: 1, want: 'NAND',
        intro: 'La spia delle cinture si spegne solo quando sono allacciate tutte e due.',
        leverNames: [['cintura 1', 'allacciata'], ['cintura 2', 'allacciata']], object: 'belts', lampName: 'spia',
        hint: 'Se nessuno ha la cintura, la spia è già accesa. Quale scatola con due ingressi parte accesa?',
      },
      {
        ...oneSlot(1), star: 2, want: 'NOT',
        intro: 'L’irrigatore bagna i fiori quando non piove. Se piove si ferma.',
        leverNames: [['piove']], object: 'sprinkler', lampName: 'irrigatore',
        hint: 'Leva giù vuol dire che non piove: 0. E l’acqua deve uscire: 1.',
      },
      {
        ...oneSlot(2), star: 3, want: 'AND',
        intro: 'Il trenino parte solo quando tutte e due le sbarre di sicurezza sono giù.',
        leverNames: [['sbarra 1', 'chiusa'], ['sbarra 2', 'chiusa']], object: 'train', lampName: 'trenino',
        hint: 'Con una sbarra sola non deve partire. Quale scatola si accende in un caso solo?',
      },
    ],
  },
  {
    id: 'travestito', kind: 'build', title: 'Smonta e rimonta: il travestimento', starRound: [0, 0, 1, 2],
    stars: ['Prova la macchina', 'Scopri il trucco', 'Rimontala', 'Scopri il doppio contrario'],
    rounds: [
      {
        intro: 'Questa macchina funziona già. Muovi la leva e guarda che cosa succede ai fili.',
        levers: 1, starFull: 0, star: 1,
        parts: [['NAND', 0.5, 0.5]], wires: [['A', 'p1:0'], ['A', 'p1:1'], ['p1', 'L']],
        badges: { 'p1:0': 'C', 'p1:1': 'D' },
        badgeColumns: [{ name: 'C', source: 'A' }, { name: 'D', source: 'A' }],
        trick: 'Trucco scoperto! Se unisci i due ingressi, un NAND si traveste da NOT.',
        quiz: [
          {
            do: 'both', text: 'Prova ad accendere il filo C e a tenere spento il filo D.',
            right: 'Non si può! Partono tutti e due dalla stessa leva.',
          },
          {
            do: 'twin', answer: 'NOT', text: 'Quale pezzo fa la stessa cosa? Mettilo qui sotto e confronta le lampade.',
            right: 'Sempre uguali! Questa macchina fa come un NOT.',
          },
        ],
      },
      {
        intro: 'Ho staccato tutti i fili. Sai rimontare il travestimento?',
        levers: 1, editable: true, star: 2, parts: [['NAND', 0.5, 0.5]], wires: [], want: 'NOT',
        hint: 'Il NAND ha due ingressi e tu hai una leva sola. Quanti fili possono partire dallo stesso morsetto?',
      },
      {
        title: 'Smonta: il doppio contrario',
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
            text: 'Guarda solo il filo C. Quando si accende la lampada: con C acceso o con C spento?',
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
        intro: 'Con due NAND puoi costruire un AND. Il primo è già collegato alle leve.',
        levers: 2, editable: true, star: 0, parts: [['NAND', 0, 0.28], ['NAND', 1, 0.6]], wires: [['A', 'p1:0'], ['B', 'p1:1']], want: 'AND',
        done: 'Funziona! Nel quaderno guarda il filo di mezzo e l’ultima colonna: sono opposti.',
        hint: 'Il primo NAND dà il contrario di quello che vuoi. Nella pagina «Trucchi» c’è un modo per rovesciare un filo.',
      },
      {
        intro: 'Questa è tosta: tre NAND che insieme fanno un OR.',
        levers: 2, editable: true, star: 1, parts: [['NAND', 0, 0.1], ['NAND', 0, 0.9], ['NAND', 1, 0.5]], wires: [], want: 'OR',
        done: 'Trucco scoperto! Nel quaderno, i fili C e D sono A e B rovesciati.',
        hint: 'Il NAND si accende quando almeno un ingresso è spento. E se prima rovesci A e B?',
      },
    ],
  },
  {
    id: 'scale', kind: 'build', title: 'Smonta e rimonta: la luce delle scale', starRound: [0, 0, 1],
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
        intro: 'Si sono staccati tutti i fili! Rimonta la luce delle scale.',
        editable: true, star: 2, parts: [['OR', 0, 0.1], ['NAND', 0, 0.9], ['AND', 1, 0.5]], wires: [], want: [0, 1, 1, 0],
        hint: 'Ogni leva serve a due pezzi. Poi l’AND mette insieme le due risposte.',
      },
    ],
  },
  {
    id: 'somma', kind: 'free', title: 'Uno più uno',
    stars: ['La lampada che vale 2', 'Uno più uno fa due', 'Usa al massimo 4 pezzi', 'Usa solo pezzi NAND'],
    first: {
      intro: 'Costruisci una macchina che conta le leve su. Comincia dalla lampada che vale 2: si accende quando le leve su sono due.',
      hint: 'Deve accendersi in un caso solo: tutte e due le leve su. Quale pezzo fa così?',
      done: 'Giusto! Due leve su, e si accende la lampada che vale 2.',
    },
    intro: 'Ora la lampada che vale 1: si accende con una leva sola su. Questa macchina la conosci già!',
    hint: 'È la luce delle scale! Nella pagina «Trucchi» del quaderno vedi come è fatta.',
    again: 'Uno più uno fa due! Sai rifarla con 4 pezzi, oppure solo con i NAND?',
  },
];

/** I capitoli della mappa: il primo livello e quello dopo l'ultimo. */
export const CHAPTERS = [
  { name: 'Scopri i pezzi', from: 0, to: 5 },
  { name: 'Fai il detective', from: 5, to: 6 },
  { name: 'Completa e smonta', from: 6, to: 10 },
  { name: 'Costruisci', from: 10, to: 11 },
];

export interface Trick {
  name: string;
  text: string;
  level: string;
  star: number;
  parts: [Gate, number, number][];
  /** da: leva o indice del pezzo; a: indice del pezzo e ingresso, oppure lampada */
  wires: [string | number, number | 'L', number?][];
}

export const TRICKS: Trick[] = [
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
];
