import type { Bit, Gate, Piece } from './circuit';

export type ObjectKind =
  | 'bulb' | 'fridge' | 'safe' | 'bell' | 'park' | 'stairs' | 'door' | 'belts' | 'sprinkler' | 'train'
  | 'alarm' | 'cat' | 'tree' | 'fan' | 'lamppost' | 'ledA' | 'ledB' | 'green' | 'red'
  // luna park
  | 'wheel' | 'ghost' | 'lantern' | 'cans' | 'retry' | 'tent' | 'horses' | 'dragon'
  // grandi macchine
  | 'crossing' | 'carwash' | 'lift' | 'washer' | 'tap' | 'scales' | 'rocket';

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

/** Una macchina con più uscite: ognuna ha il suo compito. at è l'altezza sul banco, da 0 (in alto) a 1. */
export interface Output {
  id: string;
  kind: ObjectKind;
  name: string;
  /** intestazione nel quaderno, se il nome è lungo */
  head?: string;
  want: Bit[];
  at: number;
  size: number;
}

export interface Round {
  title?: string;
  intro: string;
  levers: 1 | 2;
  leverNames?: string[][];
  object?: ObjectKind;
  lampName?: string;
  /** tipo, posizione, e se la freccia parte girata al contrario */
  parts: [Piece | null, number, number, boolean?][];
  wires: [string, string][];
  /** comportamento richiesto; assente nelle macchine da esplorare */
  want?: Gate | Bit[];
  /** più lampade: ognuna ha la sua richiesta, al posto di want */
  lamps?: Output[];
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
  /** un pezzo è guasto: quale (dal primo, 0) e su quale valore è rimasto bloccato. Ne esce uno a caso */
  faults?: [number, Bit][];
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

const STAIRS: Pick<Round, 'levers' | 'wide' | 'leverNames' | 'object' | 'lampName'> = {
  levers: 2,
  wide: true,
  leverNames: [['sotto'], ['sopra']],
  object: 'stairs',
  lampName: 'luce',
};

const INTERCOM: Pick<Round, 'levers' | 'leverNames'> = { levers: 2, leverNames: [['pulsante', 'cancello'], ['pulsante', 'porta']] };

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
    use: {
      ...oneSlot(1), title: 'La luce del frigo', star: 3, want: 'NOT',
      intro: 'La luce del frigo deve spegnersi quando la porta è chiusa. Metti il pezzo che serve e prova tutto.',
      leverNames: [['porta', 'chiusa']], object: 'fridge', lampName: 'luce',
      hint: 'Quando la porta è aperta, la leva è giù: 0. E la luce deve essere 1.',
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
        intro: 'La spia delle cinture si spegne solo quando sono allacciate tutte e due. Metti il pezzo che manca.',
        leverNames: [['cintura 1', 'allacciata'], ['cintura 2', 'allacciata']], object: 'belts', lampName: 'spia',
        hint: 'Se nessuno ha la cintura, la spia è già accesa. Quale scatola con due ingressi parte accesa?',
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
      intro: 'Ogni pulsante ha la sua lucina, così si sa chi suona. Ma si accendono sempre tutte e due! Aggiusta i fili con i diodi e prova tutto.',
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
        intro: 'La ruota gira solo se nessuno sta salendo e non c’è vento. Mancano due pezzi: mettili al loro posto e prova tutto.',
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
        intro: 'Chi apre la porta fa spuntare il fantasma e accende la lanterna. Il custode vuole accendere solo la lanterna, ma spunta anche il fantasma! Metti un diodo dove serve e prova tutto.',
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
        intro: 'La giostra gira finché c’è almeno un bambino a cavallo. Ma un pezzo è rotto! Muovi le leve finché ne vedi uno che sbaglia, poi toccalo.',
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
        intro: 'Il drago sputa fuoco se gli fai il solletico, ma non mentre dorme. L’ultimo pezzo è un LED: avvisa tutti quando arriva la fiamma. Collega i tre pezzi e prova tutto.',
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
        intro: 'Deve accendersi con una leva sola su, ma un pezzo è rotto. Muovi le leve finché lo vedi sbagliare, poi toccalo.',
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
        intro: 'Suona se la finestra è aperta e in casa non c’è nessuno. Scegli tu i pezzi e collegali.',
        leverNames: [['finestra', 'aperta'], ['qualcuno', 'in casa']], object: 'alarm', lampName: 'antifurto',
        done: 'Funziona! «A sì, B no»: un NOT rovescia B e l’AND mette insieme le due cose.',
        hint: 'Suona in un caso solo: A su e B giù. L’AND però vuole due 1. Che cosa puoi rovesciare prima?',
      },
      {
        title: 'La gattaiola', levers: 2, loose: true, editable: true, star: 1, want: [1, 0, 1, 1], parts: [], wires: [], tray: ['AND', 'OR', 'NOT'],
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
      intro: 'Costruisci una macchina che conta le leve su. Comincia dalla lampada che vale 2: si accende quando le leve su sono due.',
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
      intro: 'Quando fa caldo il termometro manda una corrente piccola: da sola non muove la ventola. Usa la pila e il transistor.',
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
        intro: 'Si accende quando non c’è il sole. C’è un transistor nuovo, rosa e con la pallina bianca: provali tutti e due.',
        parts: [[null, 0.5, 0.5]], wires: [['P', 'p1:0'], ['A', 'p1:1'], ['p1', 'L']],
        leverNames: [['c’è il sole']], object: 'lamppost', lampName: 'lampione',
        done: 'Qui la corrente stacca il ponte invece di unirlo. Con un transistor dispettoso hai fatto un NOT!',
        hint: 'La pallina bianca vuol dire «al contrario». Quale ponte resta unito quando al comando non arriva niente?',
      },
      {
        ...twoRoads('PNP', 'PNP'), title: 'Dentro la scatola NAND', levers: 2, star: 1, inside: 'NAND', want: 'NAND',
        intro: 'La scatola NAND si spegne solo quando A e B sono su. Collega i due transistor dispettosi, come in una scatola che hai già aperto.',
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
        intro: 'Quando arriva il treno la sbarra va giù e si accende la luce rossa. Poi la sbarra torna su. Metti ogni transistor al suo posto e prova tutto.',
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
        intro: 'Le spazzole partono se c’è un’auto, ma non se ha il finestrino aperto! La strada è una sola: dalla pila, attraverso i due transistor. Collega tutto e prova.',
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
        intro: 'L’ascensore sale se la porta è chiusa e qualcuno chiama. Ma il motore è grande, e la scatola AND dà una corrente piccola! Usa anche la pila e il transistor: collega tutto e prova.',
        parts: [['AND', 0, 0.74], ['NPN', 1, 0.28]], wires: [],
        leverNames: [['porta', 'chiusa'], ['qualcuno', 'chiama']], object: 'lift', lampName: 'ascensore',
        done: 'Trucco scoperto! La scatola decide e il transistor fa la fatica: tanti motori funzionano così.',
        hint: 'La corrente grande va dalla pila all’ascensore, passando sul ponte. La risposta dell’AND deve arrivare al comando del transistor.',
      },
    ],
  },
  {
    id: 'lavatrice', kind: 'build', title: 'La lavatrice', starRound: [0], stars: ['Bucato pronto'],
    rounds: [
      {
        levers: 2, loose: true, editable: true, star: 0, parts: [], wires: [], tray: ['AND', 'OR', 'NOT'],
        intro: 'Con lo sportello aperto sta tutto fermo. Quando è chiuso: se manca l’acqua si apre il rubinetto, se l’acqua c’è gira il cestello. Scegli i pezzi e collegali.',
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
        intro: 'La spia si accende quando c’è una mela sola. Funziona come la luce delle scale, ma questa volta bastano due transistor, e la pila non serve! Collega tutto e prova.',
        parts: [['PNP', 0.5, 0.2], ['PNP', 0.5, 0.86]], wires: [],
        leverNames: [['mela a', 'sinistra'], ['mela a', 'destra']], object: 'scales', lampName: 'spia',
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
        intro: 'Il razzo parte solo se premono tutti e due gli astronauti. Fino a quel momento resta accesa la luce rossa. Ci vuole la corrente della pila! Collega i tre pezzi e prova tutto.',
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
];
