import type { Bit, Gate } from './circuit';

export type ObjectKind = 'bulb' | 'fridge' | 'safe' | 'bell' | 'park' | 'stairs';

export interface Question {
  text: string;
  /** leve da preparare quando arriva la domanda */
  levers?: Bit[];
  choices: string[];
  answer?: number;
  /** la domanda si risolve toccando la pallina di questo filo */
  touch?: string;
  right: string;
  wrong?: string;
}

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
  intro: string;
}
export type Level = ExploreLevel | MysteryLevel | BuildLevel | FreeLevel;

const EXPLORE_STARS = ['Riempi tutto il quaderno', 'Indovina tre volte di fila', 'Tre di fila senza aprire il quaderno'];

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
    id: 'and', kind: 'explore', gate: 'AND', title: 'Due ponti in fila', stars: EXPLORE_STARS,
    intro: 'Adesso i ponti sono due. Prova tutti i modi di mettere le leve e riempi il quaderno.',
    full: 'Quaderno pieno! La lampada si accende in un caso solo. Lo vedi?',
    named: 'Questa scatola si chiama AND. In inglese vuol dire «e»: servono A e B.',
  },
  {
    id: 'or', kind: 'explore', gate: 'OR', title: 'Due strade', stars: EXPLORE_STARS,
    intro: 'Qui la corrente può passare da due strade. Quando si accende la lampada?',
    full: 'Quaderno pieno! La lampada resta spenta in un caso solo. Lo vedi?',
    named: 'Questa scatola si chiama OR. In inglese vuol dire «oppure»: basta A oppure B. Vanno bene anche tutti e due.',
  },
  {
    id: 'not', kind: 'explore', gate: 'NOT', title: 'Il ponte dispettoso', stars: EXPLORE_STARS,
    intro: 'Questo ponte ha una pallina bianca e fa il dispettoso. Prova la leva.',
    full: 'Fa sempre il contrario della leva!',
    named: 'Questa scatola si chiama NOT. In inglese vuol dire «non». La pallina bianca vuol dire «al contrario».',
  },
  {
    id: 'nand', kind: 'explore', gate: 'NAND', compare: 'AND', title: 'Due ponti dispettosi', stars: EXPLORE_STARS,
    intro: 'Due strade e due ponti dispettosi. Come si fa a spegnere la lampada?',
    full: 'Guarda la colonna di AND nel quaderno: qui ogni riga è al contrario!',
    named: 'Questa scatola si chiama NAND: NOT più AND. Ha la forma di AND, con la pallina del contrario.',
  },
  {
    id: 'mistero', kind: 'mystery', title: 'La scatola misteriosa',
    stars: ['Scopri una scatola', 'Tre scatole di fila', 'Tre di fila, con due prove al massimo'],
    intro: 'Che pezzo c’è qui dentro? Muovi le leve, poi tocca il pezzo giusto.',
  },
  {
    id: 'manca', kind: 'build', title: 'Manca un pezzo', starRound: [0, 1, 2, 3],
    stars: ['La luce del frigo', 'La cassaforte', 'Il campanello', 'Il parcheggio'],
    rounds: [
      {
        intro: 'La luce del frigo deve spegnersi quando la porta è chiusa. Che pezzo manca?',
        levers: 1, leverNames: [['porta', 'chiusa']], object: 'fridge', lampName: 'luce', star: 0,
        parts: [[null, 0.5, 0.5]], wires: [['A', 'p1:0'], ['p1', 'L']], want: 'NOT',
        hint: 'Quando la porta è aperta, la leva è giù: 0. E la luce deve essere 1.',
      },
      {
        intro: 'La cassaforte si apre solo con tutte e due le chiavi. Che pezzo manca?',
        levers: 2, leverNames: [['chiave', 'viola'], ['chiave', 'verde']], object: 'safe', lampName: 'cassaforte', star: 1,
        parts: [[null, 0.5, 0.5]], wires: [['A', 'p1:0'], ['B', 'p1:1'], ['p1', 'L']], want: 'AND',
        hint: 'Con una chiave sola deve restare chiusa. Quale scatola si accende in un caso solo?',
      },
      {
        intro: 'Una casa, due pulsanti. Il campanello suona se qualcuno ne preme almeno uno.',
        levers: 2, leverNames: [['pulsante', 'cancello'], ['pulsante', 'porta']], object: 'bell', lampName: 'campanello', star: 2,
        parts: [[null, 0.5, 0.5]], wires: [['A', 'p1:0'], ['B', 'p1:1'], ['p1', 'L']], want: 'OR',
        hint: 'Deve stare zitto in un caso solo: quando nessuno preme.',
      },
      {
        intro: 'Il cartello LIBERO si spegne solo quando tutti e due i posti sono pieni.',
        levers: 2, leverNames: [['auto nel', 'posto 1'], ['auto nel', 'posto 2']], object: 'park', lampName: 'parcheggio', star: 3,
        parts: [[null, 0.5, 0.5]], wires: [['A', 'p1:0'], ['B', 'p1:1'], ['p1', 'L']], want: 'NAND',
        hint: 'Con zero auto il cartello è già acceso. Quale scatola con due ingressi parte accesa?',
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
            text: 'Guarda i fili C e D. Possono essere diversi tra loro?', choices: ['Sì', 'No, sono sempre uguali'], answer: 1,
            right: 'Giusto: partono dalla stessa leva, quindi vanno sempre insieme.',
            wrong: 'Muovi la leva e guardali bene. Quando si accende uno, che cosa fa l’altro?',
          },
          {
            text: 'Quale pezzo ha la stessa tabella di questa macchina?', choices: ['AND', 'OR', 'NOT'], answer: 2,
            right: 'Sì! Leva giù, lampada accesa. Leva su, lampada spenta.',
            wrong: 'Confronta le tabelle: apri la pagina «Pezzi» del quaderno.',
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
            text: 'Sul filo di mezzo c’è una pallina con la lettera C. Toccala!', touch: 'p1', choices: [],
            right: 'Adesso nel quaderno c’è anche la colonna del filo C.',
          },
          {
            text: 'Confronta il filo C con la lampada, riga per riga. Come sono?', choices: ['Uguali', 'Sempre opposti'], answer: 1,
            right: 'Sì! Il secondo NAND è travestito da NOT: rovescia quello che riceve.',
            wrong: 'Scegli una riga. Se il filo C fa 0, la lampada che cosa fa?',
          },
          {
            text: 'Allora tutta la macchina insieme si comporta come quale pezzo?', choices: ['AND', 'OR', 'NOT'], answer: 0,
            right: 'Sì! Il contrario del contrario di AND è di nuovo AND.',
            wrong: 'Confronta la colonna della lampada con le tabelle nella pagina «Pezzi».',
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
            text: 'Con tutte e due le leve su la luce è spenta. Quale filo la ferma?', levers: [1, 1], choices: ['Filo C', 'Filo D'], answer: 1,
            right: 'Sì! Il NAND si spegne proprio quando sono su tutte e due.',
            wrong: 'Il filo C è acceso, quindi non è lui. Quale filo che entra nell’AND è spento?',
          },
          {
            text: 'Con tutte e due le leve giù la luce è spenta. Adesso quale filo la ferma?', levers: [0, 0], choices: ['Filo C', 'Filo D'], answer: 0,
            right: 'Sì! L’OR si spegne quando non c’è nessuna leva su.',
            wrong: 'Il filo D è acceso, quindi non è lui. Guarda l’altro.',
          },
          {
            text: 'Con una leva sola su la luce si accende. Perché?', levers: [1, 0],
            choices: ['I fili C e D sono accesi tutti e due', 'Basta un filo acceso'], answer: 0,
            right: 'Esatto: l’ultimo pezzo è un AND, e AND li vuole tutti e due.',
            wrong: 'L’ultimo pezzo è un AND. A un AND basta un filo solo?',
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
    stars: ['Funziona in tutte le prove', 'Usa al massimo 4 pezzi', 'Usa solo pezzi NAND'],
    intro: 'Costruisci una macchina che conta quante leve sono su. Una lampada vale 1, l’altra vale 2.',
  },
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
