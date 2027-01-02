// Le pagine del quaderno degli appunti. Una pagina, o un suo riquadro, si apre quando si prende la stella che la insegna:
// prima dice solo a che livello si scopre, così non toglie la sorpresa. Chi vuole può aprirle tutte (vedi Notes.svelte).
import type { Bit, Piece } from '../game/circuit';
import type { PLANS } from './plans';
import type { SKETCHES } from './sketches';

export type PlanId = keyof typeof PLANS;
/** livello e stella */
export type Lock = [string, number];
/** Una riga di una storia: che cosa succede, e le leve. tap è il pulsante che prende un colpo. */
export interface Move { says: string; levers: Bit[]; tap?: number }
export interface Table {
  levers: 1 | 2 | 3;
  /** dove la macchina ricorda: le righe sono in ordine di tempo, e ognuna comincia da dove è finita quella prima */
  story?: Move[];
  /** intestazioni delle leve; con arrow la leva è una freccia */
  heads?: string[];
  arrow?: boolean;
  /** di ogni colonna: il titolo, lo schema da cui viene, e quale delle sue risposte */
  cols: [string, PlanId, number][];
  /** una colonna scritta a parole */
  words?: [string, string[]];
}
export interface Block {
  title?: string;
  plan?: PlanId;
  sketch?: keyof typeof SKETCHES;
  table?: Table;
  /** la macchina raccontata a parole, un passo dopo l'altro */
  steps?: string[];
  note?: string;
  lock?: Lock;
  /** occupa tutta la larghezza */
  wide?: boolean;
  /** è alto: di fianco ci stanno tanti riquadri, uno sotto l'altro */
  tall?: 2;
  /** il riquadro delle curiosità, incollato come un biglietto */
  curio?: boolean;
  /** un avviso di sicurezza, bordato di rosso */
  careful?: boolean;
  /** se non funziona: quello che si vede, e che cosa guardare */
  trouble?: [string, string][];
}
/** Il premio: prima si scopre una cosa giocando, poi si viene a sapere come si chiama. */
export interface Prize {
  title: string;
  /** un disegno a matita, oppure uno schema dopo queste mosse: l'ultima è come sono le leve */
  art: keyof typeof SKETCHES | [PlanId, ...Bit[][]];
  note: string;
  /** si legge dopo «Nella vita vera:» */
  real: string;
  /** la stella che lo porta, se la pagina si era già aperta prima: il nome vero arriva quando la macchina è finita */
  lock?: Lock;
}
export interface Page {
  id: string;
  title: string;
  /** scritto piccolo di fianco al titolo */
  sub?: string;
  lock?: Lock;
  /** la frase da ricordare, evidenziata */
  rule?: string;
  /** la figurina del pezzo, attaccata con lo scotch */
  photo?: Piece;
  /** le leve quando si apre la pagina, e nella stampa */
  start?: Bit[];
  /** nelle macchine che ricordano, le mosse già fatte prima di start; oppure la riga della storia a cui si è arrivati */
  past?: Bit[][];
  scene?: number;
  /** le leve che sono pulsanti */
  buttons?: number[];
  blocks: Block[];
  /** il foglio che compare quando si prende la stella della pagina: dice il nome vero di quello che si è scoperto */
  prize?: Prize;
  /** senza premio: il pulsante che porta qui, sul banco che apre la pagina */
  invite?: string;
  /** tante cose in una pagina: sulla carta si scrive più piccolo, se no non ci sta */
  dense?: boolean;
  /** un circuito da costruire davvero, su due pagine affiancate: la 1 dice che cos'è, la 2 come si monta */
  build?: 1 | 2;
  /** che cosa si tocca in un circuito da costruire, e che cosa succede */
  touch?: string;
  /** in fondo alla pagina, e la stella che serve per capirlo se non basta quella della pagina */
  real?: string;
  late?: Lock;
}

/** Le stelle che servono per avere il premio di una pagina. L'ultima è quella che lo porta. */
export const earned = (p: Page): Lock[] => [p.lock, p.prize?.lock].filter((l) => !!l);

/** Le mosse di una storia fino a questa riga: prima si spostano le leve, poi un colpo è premere e lasciare. */
export const upTo = (story: Move[], row: number): Bit[][] =>
  story.slice(0, row + 1)
    .flatMap(({ levers, tap }) => (tap === undefined ? [levers] : [levers, levers.map((v, i) => (i === tap ? 1 : v)), levers]))
    .filter((l, i, all) => !i || l.join() !== all[i - 1].join());
/** A che riga della storia si è arrivati con queste mosse; -1 se sono mosse di testa propria. */
export const rowOf = (story: Move[], moves: Bit[][]) => story.findIndex((_, i) => upTo(story, i).join('/') === moves.join('/'));
/** Le mosse già fatte quando si apre una pagina: l'ultima è come sono le leve. */
export const opening = (p: Page): Bit[][] => {
  const story = p.blocks.find((b) => b.table?.story)?.table!.story;
  return story && p.scene !== undefined ? upTo(story, p.scene) : [...(p.past ?? []), p.start ?? [0, 0]];
};

const lamp = (plan: PlanId, levers: 1 | 2 = 2): Table => ({ levers, cols: [['lampada', plan, 0]] });
const DRAWN = 'Negli schemi si disegna così';
const TRUTH = 'La tabella di verità';
/** le pagine che rileggono un livello: la macchina, i passi a parole e una curiosità */
const EXAMPLE = 'un esempio, un passo alla volta';
const AGAIN = 'Rileggi i passi';

// i circuiti da costruire davvero dicono più volte le stesse cose
const PILES = 'Mai la presa di casa, e mai un filo da + a –: le pile scottano. Alla fine toglile.';
const COPPER = 'Sotto, i cinque buchi di una colonna sono uniti. Il solco la divide in due. Le file + e – sono unite per lungo.';
const SOLDER = 'Quando funziona, si salda';
const SOLDERING = 'Togli le pile e rimetti i pezzi negli stessi buchi di una basetta millefori fatta come la breadboard. Si fa come nella pagina «Monta il tuo NOT»: il saldatore lo accende un adulto, che resta vicino. Occhiali, finestra aperta, stagno senza piombo, e alla fine si lavano le mani.';
const BUTTONS = 'un pulsante: il LED risponde', LIGHTS = 'un LED: passa il turno all’altro';
export const PAGES: Page[] = [
  { id: 'indice', title: 'Quaderno degli appunti', blocks: [] },
  {
    id: 'zero', title: 'Zero e uno', rule: 'Se la corrente c’è scrivo 1. Se non c’è scrivo 0.', start: [1, 0],
    blocks: [
      { title: 'I disegni che uso', sketch: 'legenda' },
      { title: TRUTH, table: lamp('ponte', 1), note: 'Ogni riga è una prova. A sinistra c’è la leva: 1 è su, 0 è giù. A destra c’è quello che fa la lampada.' },
      { title: 'La macchina più semplice', plan: 'ponte', note: 'Un ponte solo. Se la leva è su il ponte si unisce, e la corrente va dalla pila alla lampada.', wide: true },
    ],
  },
  {
    id: 'AND', title: 'AND', sub: 'in inglese vuol dire «e»', lock: ['and', 0], photo: 'AND', start: [1, 1],
    prize: { title: 'Hai scoperto la porta AND!', art: 'AND', note: 'Le scatole così si chiamano porte logiche. Questa si accende solo se A e B sono su tutte e due.', real: 'il forno a microonde parte se lo sportello è chiuso e premi il tasto.' },
    rule: 'Si accende solo se A e B sono su tutte e due.',
    blocks: [
      { title: TRUTH, table: lamp('andDentro') },
      { title: DRAWN, sketch: 'AND', note: 'Le scatole come questa si chiamano porte logiche.' },
      { title: 'Con i ponti', plan: 'andPonti', note: 'Due ponti in fila. Se uno solo è staccato, la corrente si ferma lì.' },
      { title: 'Dentro, con i transistor', plan: 'andDentro', lock: ['dentro', 0], note: 'Due transistor in fila. Sono ponti che nessuno tocca: li unisce la corrente di A e di B.' },
    ],
    real: 'il forno a microonde parte se lo sportello è chiuso e premi il tasto.',
  },
  {
    id: 'OR', title: 'OR', sub: 'in inglese vuol dire «oppure»', lock: ['or', 0], photo: 'OR', start: [0, 1],
    prize: { title: 'Hai scoperto la porta OR!', art: 'OR', note: 'A questa porta logica basta una leva su: A, oppure B. Vanno bene anche tutte e due.', real: 'la lucina dentro l’auto si accende se apri una portiera oppure l’altra.' },
    rule: 'Si accende se è su almeno una leva: A, oppure B, oppure tutte e due.',
    blocks: [
      { title: TRUTH, table: lamp('orDentro') },
      { title: DRAWN, sketch: 'OR' },
      { title: 'Con i ponti', plan: 'orPonti', note: 'Due strade. Alla corrente basta un ponte unito.' },
      { title: 'Dentro, con i transistor', plan: 'orDentro', lock: ['dentro', 1], note: 'Due transistor affiancati, uno per strada.' },
    ],
    real: 'la lucina dentro l’auto si accende se apri una portiera oppure l’altra.',
  },
  {
    id: 'NOT', title: 'NOT', sub: 'in inglese vuol dire «non»', lock: ['not', 0], photo: 'NOT', start: [0, 0],
    prize: { title: 'Hai scoperto la porta NOT!', art: 'NOT', note: 'È la porta logica dispettosa: fa sempre il contrario della leva.', real: 'il tasto «muto» del televisore: quando è acceso, l’audio è spento.' },
    rule: 'Fa sempre il contrario della leva.',
    blocks: [
      { title: TRUTH, table: lamp('notDentro', 1) },
      { title: DRAWN, sketch: 'NOT', note: 'La pallina bianca vuol dire «al contrario».' },
      { title: 'Con i ponti', plan: 'notPonti', note: 'Un ponte dispettoso: se la leva è su, si stacca.' },
      { title: 'Dentro, con i transistor', plan: 'notDentro', lock: ['dispettoso', 0], note: 'Un transistor dispettoso. Se al comando non arriva niente, il suo ponte resta unito.' },
    ],
    real: 'il tasto «muto» del televisore: quando è acceso, l’audio è spento.',
  },
  {
    id: 'corrente', title: 'Da dove viene la corrente?', sub: 'una domanda furba sul NOT', lock: ['not', 3], start: [0], invite: 'Da dove viene la corrente?',
    rule: 'La leva dà solo l’ordine. La corrente ce la mette la pila.',
    blocks: [
      { title: 'La cosa strana', plan: 'notFuori', note: 'La leva è giù, e alla scatola non arriva niente. Eppure la lampada è accesa!' },
      { title: 'Apriamo la scatola', plan: 'notPonti', note: 'Dentro c’è una pila. Negli schemi non si disegna, per non riempire il foglio, ma c’è sempre: anche in AND, OR e NAND.' },
      {
        title: 'Un passo alla volta', wide: true,
        steps: [
          'La leva è giù: alla scatola arriva 0, cioè nessuna corrente.',
          'Il ponte dispettoso si stacca solo se arriva un 1. Qui non arriva, e allora resta unito.',
          'La corrente parte dalla pila, attraversa il ponte e accende la lampada. Ecco da dove viene!',
          'Alza la leva: arriva l’ordine, il ponte si stacca, e la corrente della pila resta ferma lì.',
        ],
      },
      { title: 'Come un rubinetto', note: 'Quando apri il rubinetto non sei tu a fare l’acqua: era già nel tubo. Anche la leva fa così, decide solo se passa oppure no.' },
      { title: 'Lo sapevi?', curio: true, note: 'Ogni chip ha almeno due gambe apposta per l’alimentazione: una va alla pila, l’altra a terra. Se le stacchi non funziona più niente, neanche il NOT.' },
    ],
  },
  {
    id: 'NAND', title: 'NAND', sub: 'NOT più AND', lock: ['nand', 0], photo: 'NAND', start: [0, 1],
    prize: { title: 'Hai scoperto la porta NAND!', art: 'NAND', note: 'È un AND rovesciato: questa porta logica si spegne solo se A e B sono su tutte e due.', real: 'le memorie dei telefoni e delle chiavette si chiamano proprio «memorie NAND».' },
    rule: 'Si spegne solo se A e B sono su tutte e due: è il contrario di AND.',
    blocks: [
      { title: TRUTH, table: lamp('nandDentro') },
      { title: DRAWN, sketch: 'NAND' },
      { title: 'Con i ponti', plan: 'nandPonti', note: 'Due strade, due ponti dispettosi. Per fermare la corrente bisogna staccarli tutti e due.' },
      { title: 'Dentro, con i transistor', plan: 'nandDentro', lock: ['dispettoso', 1], note: 'Due transistor dispettosi affiancati.' },
    ],
    real: 'le memorie dei telefoni e delle chiavette si chiamano proprio «memorie NAND».',
  },
  {
    id: 'DIODO', title: 'Il diodo', lock: ['diodo', 0], photo: 'DIODO', start: [1, 0],
    prize: { title: 'Hai scoperto il diodo!', art: 'diodoFuori', note: 'È una strada a senso unico: la corrente va solo dove guarda la freccia.', real: 'lo trovi nei caricabatterie.' },
    rule: 'È una strada a senso unico: la corrente va solo dove guarda la freccia.',
    blocks: [
      { title: TRUTH, table: { levers: 1, heads: ['freccia'], arrow: true, cols: [['lampada', 'diodo', 0]] } },
      { title: 'Prova a girarlo', plan: 'diodo', note: 'Con la freccia verso la lampada la corrente passa. Al contrario si ferma.' },
      { title: 'Com’è dentro', sketch: 'diodoDentro', note: 'Due pezzetti di silicio attaccati. La corrente va dal primo al secondo, ma non torna indietro. Il silicio si ricava dalla sabbia!' },
      { title: 'Come lo riconosci', sketch: 'diodoFuori' },
    ],
    real: 'lo trovi nei caricabatterie.',
  },
  {
    id: 'LED', title: 'Il LED', lock: ['led', 0], photo: 'LED', start: [0, 1],
    prize: { title: 'Hai scoperto il LED!', art: 'ledDentro', note: 'È un diodo che fa luce, ma solo se la corrente passa nel verso giusto.', real: 'sono LED le luci di semafori, torce e televisori.' },
    rule: 'È un diodo che fa luce, quando la corrente passa nel verso giusto.',
    blocks: [
      { title: 'Com’è dentro', sketch: 'ledDentro', note: 'La luce viene da un diodo piccolissimo, come un granello di sabbia.' },
      { title: DRAWN, sketch: 'ledSegno', note: 'È il segno del diodo, più due frecce: la luce che esce. In una fila di LED, se uno è al contrario si spengono tutti.' },
      { title: 'Due lavori in uno', plan: 'citofono', lock: ['led', 1], note: 'Ogni LED dice chi ha suonato, e non lascia tornare indietro la corrente.' },
      { title: TRUTH, lock: ['led', 1], table: { levers: 2, cols: [['campanello', 'citofono', 0]] } },
    ],
    real: 'semafori, torce, televisori. Un LED vero vuole vicino una resistenza, che lascia passare poca corrente: se no si brucia.',
  },
  {
    id: 'NPN', title: 'Il transistor', lock: ['transistor', 0], photo: 'NPN', start: [1, 0],
    prize: { title: 'Hai scoperto il transistor!', art: 'transistorFuori', note: 'È un ponte senza mani: una corrente piccola ne comanda una grande.', real: 'in un telefono ce ne sono miliardi, così piccoli che non si vedono.' },
    rule: 'È un ponte senza mani: lo unisce una corrente piccola, quella del comando.',
    blocks: [
      { title: TRUTH, table: { levers: 1, heads: ['comando'], cols: [['lampada', 'comando', 0]] } },
      { title: 'Come funziona', plan: 'comando', note: 'Una corrente piccola ne comanda una grande.' },
      { title: 'Com’è dentro', sketch: 'panino', note: 'Tre strati di silicio, come un panino. Se nello strato in mezzo entra un po’ di corrente, quella grande attraversa tutto il panino.' },
      { title: 'Come lo riconosci', sketch: 'transistorFuori', note: 'Una gamba è il comando, le altre due sono la strada. Il suo nome vero è NPN, come gli strati.' },
    ],
    real: 'in un telefono ce ne sono miliardi. Nell’amplificatore di una radio o di una chitarra fanno anche le vie di mezzo: poco comando, poca corrente; più comando, più corrente.',
  },
  {
    id: 'PNP', title: 'Il transistor dispettoso', lock: ['dispettoso', 0], photo: 'PNP', start: [0, 0], dense: true,
    prize: { title: 'Hai scoperto il transistor PNP!', art: 'transistorStrano', note: 'È quello dispettoso: la corrente del comando stacca il ponte invece di unirlo.', real: 'in molti amplificatori lavora in coppia con l’altro, e fa suonare le casse.' },
    rule: 'Fa il contrario dell’altro: la corrente del comando stacca il ponte.',
    blocks: [
      { title: TRUTH, table: { levers: 1, heads: ['comando'], cols: [['lampada', 'dispettoso', 0]] } },
      { title: 'Come funziona', plan: 'dispettoso' },
      { title: 'Com’è dentro', sketch: 'paninoStrano', note: 'Lo stesso panino con gli strati scambiati. Il suo nome vero è PNP.' },
      { title: 'Come lo riconosci', sketch: 'transistorStrano', note: 'Qui la freccia guarda dentro. In quello normale guarda fuori.' },
      { title: 'In coppia: il semaforo', plan: 'semaforo', lock: ['dispettoso', 2], wide: true, note: 'Un comando solo per tutti e due: quando un ponte si unisce, l’altro si stacca.' },
    ],
  },
  {
    id: 'nand-soli', title: 'Tutto con i NAND', lock: ['travestito', 1], start: [0, 1],
    prize: { title: 'Hai scoperto la porta universale!', art: ['orNand', [0, 1]], lock: ['tuttonand', 1], note: 'Con i NAND hai fatto un NOT, un AND e un OR. È universale: sa fare tutte le altre porte.', real: 'con i NAND da soli si può costruire un computer intero.' },
    rule: 'Con i NAND si costruiscono tutti gli altri pezzi.',
    blocks: [
      { title: 'Un NOT', plan: 'notNand', note: 'Unisci i due ingressi: il NAND si traveste da NOT.' },
      { title: 'Un AND', plan: 'andNand', lock: ['travestito', 3], note: 'NAND più NOT: rovesciare due volte è come non rovesciare.' },
      { title: 'Un OR', plan: 'orNand', lock: ['tuttonand', 1], note: 'Prima rovescia A e B, poi mettili in un NAND.' },
      { title: 'Le tabelle', lock: ['tuttonand', 1], table: { levers: 2, cols: [['NOT A', 'notNand', 0], ['AND', 'andNand', 0], ['OR', 'orNand', 0]] } },
    ],
    real: 'NAND si chiama porta universale: con i NAND da soli si può costruire un computer intero.', late: ['tuttonand', 1],
  },
  {
    id: 'scale', title: 'La luce delle scale', lock: ['scale', 1], start: [1, 0],
    prize: { title: 'Hai scoperto la porta XOR!', art: 'XOR', lock: ['scale', 2], note: 'La luce delle scale è una porta logica: si accende con una leva sola, mai con tutte e due.', real: 'i computer la usano per scrivere i messaggi segreti.' },
    rule: 'Si accende quando è su una leva sola.',
    blocks: [
      { title: 'La macchina', plan: 'scale', wide: true, note: 'Il filo C dice «almeno una», il filo D dice «non tutte e due». L’ultimo AND li mette insieme.' },
      { title: TRUTH, table: { levers: 2, cols: [['C', 'scale', 0], ['D', 'scale', 1], ['luce', 'scale', 2]] } },
      { title: 'Una scatola sola', sketch: 'XOR', note: 'Negli schemi questa macchina ha un segno suo. Si chiama XOR: «o l’una o l’altra, ma non tutte e due».' },
      { title: 'Le due uguali', lock: ['uguali', 0], wide: true, note: 'Se in fondo metti un NOT fa il contrario: si accende quando le leve sono uguali, tutte su o tutte giù.' },
    ],
    real: 'i computer usano XOR per scrivere i messaggi segreti.',
  },
  {
    id: 'somma', title: 'Uno più uno', lock: ['somma', 1], start: [1, 1],
    prize: { title: 'Hai costruito una macchina che somma!', art: ['somma', [1, 1]], note: 'Uno più uno fa due, e lo dicono due lampade: una vale 2, l’altra vale 1.', real: 'i computer fanno le addizioni con tante macchine come questa, una dopo l’altra.' },
    rule: 'Conta quante leve sono su.',
    blocks: [
      { title: 'La macchina', plan: 'somma', wide: true, note: 'La lampada che vale 2 vuole tutte e due le leve: è un AND. Quella che vale 1 ne vuole una sola: è la luce delle scale.' },
      { title: TRUTH, wide: true, table: { levers: 2, cols: [['vale 2', 'somma', 0], ['vale 1', 'somma', 1]], words: ['in tutto', ['zero', 'uno', 'uno', 'due']] } },
    ],
    real: 'i computer fanno le addizioni con tante macchine come questa, una dopo l’altra.',
  },
  {
    id: 'veri', title: 'Nei computer veri', sub: 'questa tecnica si chiama CMOS', lock: ['dispettoso', 2], start: [0, 1],
    prize: { title: 'Hai scoperto come sono fatti i chip!', art: 'coppia', note: 'Due transistor in coppia: quando uno si unisce, l’altro si stacca. Così non si spreca corrente.', real: 'sono fatti così quasi tutti i chip. Questa tecnica si chiama CMOS.' },
    rule: 'I transistor lavorano in coppia: quando uno si unisce, l’altro si stacca.',
    blocks: [
      { title: 'Il NOT vero', plan: 'notVero', note: 'L’uscita è sempre attaccata a qualcosa: alla pila, e vale 1, oppure a terra, e vale 0.' },
      { title: 'Il NAND vero', plan: 'nandVero', note: 'Due dispettosi affiancati in alto, due normali in fila in basso.' },
      { title: 'Le tabelle', table: { levers: 2, cols: [['NOT A', 'notVero', 0], ['NAND', 'nandVero', 0]] } },
      { title: 'E l’AND?', note: 'È un NAND con un NOT in fondo: sei transistor. Al NAND ne bastano quattro, e per questo piace tanto a chi costruisce i computer.' },
    ],
  },
  // ---------- le tecniche ----------
  {
    id: 'tabella', title: 'Dalla tabella alla macchina', lock: ['inventa', 1], start: [1, 0, 1], dense: true,
    prize: { title: 'Hai scoperto il metodo degli inventori!', art: ['metodo', [1, 0]], note: 'Parti dalla tabella: ogni riga con 1 diventa un AND, poi un OR li unisce. Funziona sempre!', real: 'chi progetta i chip scrive la tabella, e un programma la trasforma in una macchina.' },
    rule: 'Ogni riga con 1 diventa un AND. Poi un OR li mette insieme.',
    blocks: [
      { title: 'Primo: cerca gli 1', table: { levers: 2, cols: [['X', 'metodo', 0], ['Y', 'metodo', 1], ['luce', 'metodo', 2]] }, note: 'La luce delle scale ha due righe con 1. Le altre non servono.' },
      { title: 'Secondo: un AND per riga', note: 'Un AND riconosce una riga sola. Dove c’è 1 il filo va dritto, dove c’è 0 passa prima da un NOT. Guarda le colonne X e Y: in ognuna c’è un 1 solo.' },
      { title: 'Terzo: un OR li unisce', plan: 'metodo', wide: true, note: 'Questa macchina ha cinque pezzi, la tua ne aveva tre. Il metodo non trova la più piccola, ma ne trova sempre una giusta.' },
      { title: 'Con tre leve', plan: 'unaRiga', wide: true, note: 'Questa aspetta 1\u00a00\u00a01. Gli AND sono due, uno dopo l’altro.' },
      { title: 'Ci sono quasi tutti 1?', wide: true, note: 'Costruisci la macchina contraria, che ha pochi 1, e in fondo metti un NOT.' },
    ],
  },
  {
    id: 'boole', title: 'Le regole di Boole', sub: 'George Boole era un maestro inglese. Le scrisse quasi duecento anni fa!', lock: ['uguali', 0], start: [1, 1, 0], dense: true,
    prize: { title: 'Hai scoperto le regole di Boole!', art: ['doppioNot', [1]], note: 'Rovesciare due volte è come non rovesciare. George Boole scrisse regole così quasi duecento anni fa.', real: 'i computer funzionano con le sue regole, fatte solo di 0 e 1.' },
    rule: 'Due macchine diverse possono fare la stessa cosa: scegli la più piccola.',
    blocks: [
      { title: 'Il contrario del contrario', plan: 'doppioNot', note: 'Due NOT in fila si possono togliere.' },
      { title: 'Le regole corte', sketch: 'boole', note: 'Quando resta A basta un filo: quel pezzo non serve.' },
      { title: 'Il NOT cambia posto', plan: 'nonTutte', note: 'Dire «non sono su tutte e due» è come dire «almeno una è giù». Se il NOT si sposta dall’uscita agli ingressi, l’AND diventa un OR.' },
      { title: 'Un pezzo in meno', plan: 'raccogli', note: 'A è il casco, B la bici, C il monopattino. «Casco e bici, oppure casco e monopattino» è come dire «casco, e poi bici o monopattino».' },
    ],
    real: 'i programmi che disegnano i chip usano queste regole per togliere i pezzi inutili.',
  },
  // ---------- i numeri e le somme ----------
  {
    id: 'numeri', title: 'I numeri binari', sub: 'si scrivono solo con 0 e 1', dense: true, lock: ['torta', 1], start: [1, 0, 1],
    prize: { title: 'Hai scoperto i numeri binari!', art: 'binario', note: 'Se la leva è su scrivi 1, se è giù scrivi 0. Così 1\u00a00\u00a01 è cinque, come le candeline!', real: 'i computer scrivono così tutti i numeri.' },
    rule: 'Ogni posto vale il doppio di quello alla sua destra: 4, 2, 1.',
    blocks: [
      { title: 'Da zero a sette', table: { levers: 3, heads: ['4', '2', '1'], cols: [], words: ['in tutto', ['zero', 'uno', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette']] } },
      { title: 'Le leve', plan: 'luci', note: 'Somma solo i valori delle lampade accese. Ogni numero si fa in un modo solo.' },
      { title: 'Come i numeri di tutti i giorni', sketch: 'posti', note: 'Lì ogni posto vale dieci volte quello alla sua destra, qui vale il doppio.' },
      { title: 'Una cifra, un bit', note: 'Ogni 0 o 1 si chiama bit. Con tre bit arrivi a 7, con quattro a 15, con otto a 255.' },
      { title: 'Un numero diventa un disegno', sketch: 'facce', lock: ['dado', 0], wide: true, note: 'Tre fili portano il numero, e il dado accende i puntini giusti.' },
    ],
  },
  {
    id: 'segreto', title: 'Il numero segreto', sub: EXAMPLE, dense: true, lock: ['segreto', 1], start: [1, 0, 1], invite: AGAIN,
    rule: 'Chi deve stare su va dritto nell’AND. Chi deve stare giù passa prima dal NOT.',
    blocks: [
      { title: 'Si apre solo con il 5', plan: 'cinque', note: '5 è 4 più 1, cioè 1\u00a00\u00a01: nel NOT ci va B.' },
      { title: 'Si apre solo con il 3', plan: 'tre3', note: '3 è 2 più 1, cioè 0\u00a01\u00a01: nel NOT ci va A. I pezzi sono gli stessi.' },
      {
        title: 'Un passo alla volta',
        steps: [
          'Scrivi il numero con le leve. Per il 5 servono il 4 e l’1: A e C su, B giù.',
          'A e C devono stare su, e vanno dritte in un AND, che le vuole tutte e due.',
          'B deve stare giù. Passa da un NOT, e il suo 0 diventa 1.',
          'L’ultimo AND mette insieme le due risposte: il forziere si apre solo se ogni leva è al posto giusto.',
        ],
      },
      { title: TRUTH, table: { levers: 3, cols: [['con il 5', 'cinque', 0], ['con il 3', 'tre3', 0]] } },
      { title: 'Lo sapevi?', curio: true, wide: true, note: 'Con tre leve i numeri segreti sono solo otto, e un ladro li prova tutti in fretta. Con dieci leve sono 1024, con venti più di un milione!' },
    ],
  },
  {
    id: 'dita', title: 'Dal numero alle leve', lock: ['dado', 0], dense: true,
    prize: { title: 'Ora sai contare fino a 31 con una mano!', art: 'mano', note: 'Ogni dito vale il doppio di quello vicino: 1, 2, 4, 8, 16. Il segno della vittoria fa 6!', real: 'i computer contano così, ma al posto delle dita hanno i fili.' },
    rule: 'Comincia dal posto più grande. Ci sta? Scrivi 1 e toglilo. Non ci sta? Scrivi 0.',
    blocks: [
      { title: 'Come si scrive tredici', sketch: 'scomponi', note: 'Otto ci sta, e resta cinque. Quattro ci sta, e resta uno. Due non ci sta. Uno ci sta.' },
      { title: 'Conta con le dita', sketch: 'mano', note: 'Ogni dito è un posto: su scrivi 1, giù scrivi 0. Con una mano arrivi a 31, con due mani a 1023!' },
      { title: 'Le carte indovine', sketch: 'carte', wide: true, note: 'Chiedi a qualcuno di pensare un numero da 1 a 15 e di indicare le carte dove lo vede. Somma i numeri rossi di quelle carte: è il suo! Ogni carta è un posto, e contiene i numeri che lì hanno un 1.' },
      { title: 'Pari o dispari?', note: 'Guarda l’ultima cifra: se è 0 il numero è pari, se è 1 è dispari.' },
      { title: 'Raddoppia con uno zero', note: 'Aggiungi uno 0 in fondo, e il numero raddoppia: 1\u00a01 è tre, 1\u00a01\u00a00 è sei.' },
    ],
    real: 'anche le lettere sono numeri: per un computer la A è 65, cioè 0\u00a01\u00a00\u00a00\u00a00\u00a00\u00a00\u00a01.',
  },
  {
    id: 'PIU', title: 'PIÙ', sub: 'una macchina in scatola', lock: ['gommone', 0], photo: 'PIU', start: [1, 1, 1],
    prize: { title: 'Hai scoperto il sommatore!', art: ['tre', [1, 1, 1]], lock: ['gommone', 1], note: 'Con due PIÙ e un OR conti fino a tre. È la macchina che serve per fare tutte le somme.', real: 'dentro un computer ce ne sono tanti, uno accanto all’altro.' },
    rule: 'Conta quanti 1 riceve, e lo scrive con due fili.',
    blocks: [
      { title: 'Il pezzo', plan: 'piu', note: 'Dentro c’è la tua macchina «Uno più uno». I puntini dicono quanto vale ogni filo.' },
      { title: 'La tabella', table: { levers: 2, cols: [['vale 2', 'piu', 0], ['vale 1', 'piu', 1]] } },
      { title: 'Contare fino a tre', plan: 'tre', lock: ['gommone', 1], wide: true, note: 'Il primo PIÙ conta A e B. Il secondo aggiunge C. L’OR raccoglie i due fili che valgono 2: non si accendono mai insieme.' },
    ],
    real: 'nei computer PIÙ si chiama semisommatore. Quello che conta fino a tre si chiama sommatore completo.', late: ['gommone', 1],
  },
  {
    id: 'compleanno', title: 'Un anno in più', sub: EXAMPLE, dense: true, lock: ['compleanno', 1], start: [0, 1, 1], invite: AGAIN,
    rule: 'Si comincia dal posto più piccolo. Quello che non ci sta passa al posto dopo.',
    blocks: [
      { title: 'La macchina', plan: 'piuUno', wide: true, note: 'A e B dicono quanti anni aveva, C ne aggiunge uno. Il filo D porta il riporto da un PIÙ all’altro.' },
      {
        title: 'Un passo alla volta',
        steps: [
          'Il PIÙ in basso conta B e C.',
          'Se fanno uno, si accende la lampada che vale 1, e non c’è riporto.',
          'Se fanno due, quella lampada resta spenta e parte il riporto: il filo D diventa 1.',
          'Il PIÙ in alto conta A e il riporto. Dice lui se si accendono le lampade che valgono 2 e 4.',
        ],
      },
      { title: TRUTH, table: { levers: 3, cols: [['D', 'piuUno', 0]], words: ['candeline', ['zero', 'una', 'una', 'due', 'due', 'tre', 'tre', 'quattro']] } },
      { title: 'Tre più uno, in colonna', note: 'Tre si scrive 1\u00a01. Uno più uno fa due: scrivo 0 e porto 1. Di nuovo uno più uno: scrivo 0 e porto 1. Viene 1\u00a00\u00a00, cioè quattro.' },
      { title: 'Lo sapevi?', curio: true, note: 'Anche 99 più 1 fa così: il riporto viaggia di posto in posto, e viene 100. Nei computer il riporto attraversa 64 posti.' },
    ],
  },
  {
    id: 'calcolatrice', title: 'La calcolatrice', dense: true, lock: ['calcolatrice', 0], start: [1, 1, 1, 1],
    prize: { title: 'Hai costruito una calcolatrice vera!', art: 'colonne', note: 'Somma una colonna alla volta e passa il riporto, come fai tu sul quaderno.', real: 'un computer fa lo stesso con 64 colonne, in meno di un miliardesimo di secondo.' },
    rule: 'Si somma una colonna alla volta. Quello che non ci sta passa a sinistra: è il riporto.',
    blocks: [
      { title: 'Le somme in colonna', sketch: 'colonne', note: 'Il riporto è la cifra cerchiata. Con dieci cifre parte quando arrivi a dieci, con 0 e 1 quando arrivi a due.' },
      { title: 'Le regole sono quattro', sketch: 'regole', note: 'La cifra cerchiata non ci sta nella colonna: passa a quella a sinistra.' },
      { title: 'La macchina', plan: 'calcolatrice', wide: true, note: 'A e B sono il primo numero, C e D il secondo. A e C valgono 2, B e D valgono 1. Il PIÙ in basso somma la colonna di destra, B e D. Se fa due, passa il riporto al PIÙ in mezzo.' },
    ],
    real: 'un computer fa lo stesso con 64 colonne, in meno di un miliardesimo di secondo.',
  },
  {
    id: 'castello', title: 'Il portone del castello', sub: EXAMPLE, dense: true, lock: ['castello', 1], start: [1, 1, 0], invite: AGAIN,
    rule: '«Insieme» diventa un AND. «Oppure» diventa un OR.',
    blocks: [
      { title: 'Di giorno', plan: 'giorno', note: 'A e B sono le guardie, C è la regina. Le due guardie insieme, oppure la regina.' },
      { title: 'Di notte', plan: 'notte', note: 'Almeno una guardia, e insieme la regina.' },
      {
        title: 'Dalla frase alla macchina',
        steps: [
          'Scrivi la frase con calma: «le due guardie insieme, oppure la regina».',
          'Cerca il pezzetto che sta per conto suo: «le due guardie insieme». È un AND, e ci vanno A e B.',
          'Poi c’è «oppure»: è un OR. Ci vanno la risposta dell’AND e la regina.',
          'Prova le leve una riga alla volta, e controlla che la macchina dica la stessa cosa della frase.',
        ],
      },
      { title: TRUTH, table: { levers: 3, cols: [['giorno', 'giorno', 0], ['notte', 'notte', 0]] } },
      { title: 'Lo sapevi?', curio: true, wide: true, note: 'L’ordine conta anche quando parli. «Gelato e panna, oppure torta» non è come «gelato, e poi panna oppure torta»: con la seconda il gelato c’è sempre!' },
    ],
  },
  {
    id: 'furbe', title: 'Macchine furbe', lock: ['bilancia', 0], start: [1, 1, 0], past: [[1, 0, 0]], dense: true,
    prize: { title: 'Hai scoperto il voto di maggioranza!', art: ['giudici', [1, 0, 1]], lock: ['giudici', 0], note: 'Votano in tre, e vince chi ha più voti. La macchina lo capisce con quattro pezzi.', real: 'sugli aerei votano tre computer: se uno sbaglia, vincono gli altri due.' },
    rule: 'Prima di aggiungere un pezzo, guarda se quelli che hai possono fare due lavori.',
    blocks: [
      { title: 'La bilancia', plan: 'bilancia', note: 'Fa come la luce delle scale, ma con due transistor invece di tre scatole. Ogni leva fa due lavori: manda la corrente su una strada e stacca l’altra.' },
      { title: 'Chi fa prima?', plan: 'primo', lock: ['primo', 1], note: 'Ogni luce, quando è accesa, ferma l’altra. Qui A è arrivata prima: B ha alzato la leva, ma resta al buio. È una memoria anche questa!' },
      { title: 'I tre giudici', plan: 'giudici', lock: ['giudici', 0], wide: true, note: 'In alto: A e B dicono sì insieme, e hanno già vinto. In basso: dice sì almeno uno dei due, e allora decide C.' },
    ],
    real: 'sugli aerei votano tre computer: se uno sbaglia, vincono gli altri due.', late: ['giudici', 0],
  },
  // ---------- la memoria ----------
  {
    id: 'ricordo', title: 'Il filo che torna indietro', dense: true, lock: ['indietro', 1], start: [0, 0], past: [[1, 0]], scene: 1,
    prize: { title: 'Hai scoperto la memoria!', art: ['indietro', [1], [0]], note: 'Quello che esce rientra, e così la macchina ricorda che cosa è successo prima.', real: 'nel chip di un computer ci sono milioni di fili che tornano indietro così.' },
    rule: 'Se quello che esce rientra, la macchina ricorda.',
    blocks: [
      { title: 'L’allarme che ricorda', plan: 'indietro', note: 'All’OR basta un 1. Quando suona se lo manda da solo: la leva torna giù, ma qui nessuno può più spegnerlo.' },
      { title: 'Scrivi e cancella', plan: 'museo', lock: ['museo', 0], wide: true, note: 'Il filo che torna passa da un AND. Quando B è su, il NOT fa 0, l’AND si spegne e il ricordo sparisce.' },
      {
        title: 'Una storia, non una tabella', lock: ['museo', 0], wide: true, note: 'Nella seconda riga e nella quarta le leve sono uguali, ma l’allarme no: conta anche quello che è successo prima.',
        table: {
          levers: 2, cols: [['allarme', 'museo', 0]],
          story: [{ says: 'Arriva il ladro', levers: [1, 0] }, { says: 'Il ladro scappa', levers: [0, 0] }, { says: 'Il guardiano preme', levers: [0, 1] }, { says: 'Il guardiano lascia', levers: [0, 0] }],
        },
      },
      // sui fogli larghi sale accanto a «L’allarme che ricorda»; sul telefono viene dopo la macchina che c'è dentro
      { title: 'In scatola', plan: 'ricordo', lock: ['foto', 0], note: 'È l’allarme del museo in una scatola: la matita scrive, la gomma cancella. Se arrivano insieme vince la gomma.' },
    ],
    real: 'la macchina che scrive e cancella si chiama latch: in inglese vuol dire «chiavistello».', late: ['museo', 0],
  },
  {
    id: 'fermata', title: 'La prossima fermata', sub: EXAMPLE, dense: true, lock: ['fermata', 1], buttons: [0], scene: 0, invite: AGAIN,
    rule: 'Il ricordo fa un giro. Finché il giro è unito, la macchina non dimentica.',
    blocks: [
      { title: 'La macchina', plan: 'fermata', wide: true, note: 'A è il pulsante di chi vuole scendere, B dice che le porte sono aperte.' },
      {
        title: 'Un passo alla volta', wide: true,
        steps: [
          'Qualcuno preme A: l’OR fa 1, l’AND anche, e il cartello si accende.',
          'Quell’1 torna indietro e rientra nell’OR. Adesso A può tornare giù: l’OR riceve 1 lo stesso, e il giro continua.',
          'Si aprono le porte. B fa 1, il NOT fa 0, e l’AND si spegne: il giro è interrotto.',
          'Le porte si chiudono. Nel giro non c’è più niente, e il cartello resta spento finché qualcuno non preme di nuovo.',
        ],
      },
      {
        title: 'Una storia', wide: true,
        table: {
          levers: 2, cols: [['cartello', 'fermata', 0]],
          story: [{ says: 'Qualcuno preme', levers: [0, 0], tap: 0 }, { says: 'Le porte si aprono', levers: [0, 1] }, { says: 'Le porte si chiudono', levers: [0, 0] }, { says: 'Preme qualcun altro', levers: [0, 0], tap: 0 }],
        },
      },
      { title: 'Lo sapevi?', curio: true, wide: true, note: 'Se va via la corrente il giro si ferma, e il ricordo sparisce. Per questo i compiti si salvano prima di spegnere il computer!' },
    ],
  },
  {
    id: 'FOTO', title: 'FOTO', sub: 'una memoria che scatta', dense: true, lock: ['foto', 1], photo: 'FOTO', buttons: [1], scene: 2,
    prize: { title: 'Hai scoperto il flip-flop!', art: ['foto', [1, 0], [1, 1], [1, 0], [0, 0]], note: 'È il nome vero di FOTO. Il gatto è andato via, ma lei lo ricorda fino al prossimo clic.', real: 'in un computer ce ne sono milioni, e scattano tutti insieme.' },
    rule: 'Copia quello che vede quando scatti, e poi lo ricorda.',
    blocks: [
      {
        title: 'Una storia', wide: true,
        table: {
          levers: 2, cols: [['foto', 'foto', 0]],
          story: [{ says: 'Arriva il gatto', levers: [1, 0] }, { says: 'Clic!', levers: [1, 0], tap: 1 }, { says: 'Il gatto va via', levers: [0, 0] }, { says: 'Clic!', levers: [0, 0], tap: 1 }],
        },
        note: 'A dice se c’è il gatto. Il puntino nero è un colpo di pulsante. Tra un clic e l’altro la foto non cambia.',
      },
      { title: 'Il pezzo', plan: 'foto', note: 'L’occhio guarda, il pulsante scatta.' },
      { title: 'Perché è utile', note: 'Con un pulsante solo scattano mille FOTO tutte insieme: così un computer tiene fermi i numeri mentre lavora.' },
      { title: 'La tua macchina fotografica', plan: 'fotoDentro', wide: true, note: 'Scatto con il gatto: la matita scrive. Scatto senza gatto: la gomma cancella. La scatola FOTO fa lo stesso, ma copia solo nell’attimo in cui lasci.' },
    ],
    real: 'la scatola FOTO si chiama flip-flop. In un computer ce ne sono milioni.',
  },
  // ---------- il tempo ----------
  {
    id: 'orologio', title: 'L’orologio', lock: ['freccia', 0],
    prize: { title: 'Hai scoperto il clock!', art: 'contraddice', note: 'In inglese vuol dire «orologio»: è la macchina che si contraddice, e così batte il tempo.', real: 'quello di un telefono batte miliardi di volte al secondo.' },
    rule: 'Una macchina che si contraddice non sta mai ferma: batte il tempo.',
    blocks: [
      { title: 'La macchina che si contraddice', sketch: 'contraddice', note: 'Il filo torna indietro, come nella memoria. Però passa da un NOT, e torna sempre il contrario.' },
      { title: 'Quanto corre', note: 'La freccia di un’auto batte una o due volte al secondo. Il cristallo dentro un orologio da polso, 32.768 volte. Un telefono, miliardi di volte.' },
      { title: 'Il disegno del tempo', sketch: 'ondaOrologio', wide: true, note: 'Si legge da sinistra a destra. Quando la riga è in alto vale 1, quando è in basso vale 0. La macchina batte solo finché la leva è su.' },
      { title: 'In scatola', sketch: 'orologio', lock: ['dadoluce', 0], wide: true, note: 'OROLOGIO è la freccia dell’auto in una scatola: finché riceve 1, batte il tempo.' },
    ],
    real: 'nei computer si chiama clock. A ogni battito tutti i pezzi fanno un passo insieme, come chi balla a tempo.',
  },
  {
    id: 'CONTA', title: 'Contare i colpi', lock: ['comodino', 0], photo: 'CAMBIA', buttons: [0], start: [0], past: [[1], [0], [1], [0], [1]],
    prize: { title: 'Hai scoperto il contatore!', art: 'ondaConta', lock: ['tornello', 0], note: 'Tre CAMBIA in fila contano i colpi con i numeri binari, da 0 a 7. Poi ricominciano.', real: 'un orologio da polso conta 32.768 battiti, e la lancetta fa un passo.' },
    rule: 'CAMBIA si accende a un colpo e si spegne a quello dopo.',
    blocks: [
      { title: 'Dentro CAMBIA', plan: 'comodino', note: 'Il NOT mostra a FOTO il contrario di quello che ricorda. Così a ogni clic cambia.' },
      { title: 'Tre in fila contano fino a sette', plan: 'tornello', lock: ['tornello', 0], wide: true, note: 'Quando uno si spegne dà un colpo al vicino: è il riporto.' },
      { title: 'Il disegno del tempo', sketch: 'ondaConta', lock: ['tornello', 0], wide: true, note: 'In rosso, il numero che si legge. Ogni riga va a metà velocità di quella sopra.' },
      // sui fogli larghi sale accanto a «Dentro CAMBIA»
      { title: 'Il pezzo CONTA', lock: ['dadoluce', 1], note: 'Sono tre CAMBIA in una scatola, con una gomma che riporta tutto a 0. Da solo conta fino a 7. Nel dado a sei facce un AND aspetta il 6, cioè 1\u00a01\u00a00: usa la gomma, e si ricomincia da 0.' },
    ],
    real: 'in un orologio da polso quindici CAMBIA in fila riducono 32.768 battiti a uno.', late: ['tornello', 0],
    dense: true,
  },
  {
    id: 'pecore', title: 'Le pecorelle', sub: EXAMPLE, dense: true, lock: ['pecore', 1], buttons: [0], scene: 1, invite: AGAIN,
    rule: 'Quando uno si spegne, dà un colpo al vicino.',
    blocks: [
      { title: 'La macchina', plan: 'pecore', wide: true, note: 'Ogni CAMBIA aspetta un colpo. Al primo lo dà il pulsante, al secondo lo dà il primo.' },
      {
        title: 'Un passo alla volta', wide: true,
        steps: [
          'Prima pecora: il primo CAMBIA si accende, e vale 1. La luna dice 1.',
          'Seconda pecora: il primo si spegne. Spegnendosi dà un colpo al vicino, che si accende e vale 2. La luna dice 2.',
          'Terza pecora: si riaccende il primo, e il vicino non si muove. 2 più 1: la luna dice 3.',
          'Quarta pecora: il primo si spegne e dà un altro colpo, e si spegne anche il vicino. Si torna a 0.',
        ],
      },
      {
        title: 'Una storia', wide: true,
        table: {
          levers: 1, cols: [['vale 2', 'pecore', 0], ['vale 1', 'pecore', 1]], words: ['la luna dice', ['uno', 'due', 'tre', 'zero']],
          story: [{ says: 'Una pecora', levers: [0], tap: 0 }, { says: 'Un’altra', levers: [0], tap: 0 }, { says: 'Un’altra ancora', levers: [0], tap: 0 }, { says: 'E ancora una', levers: [0], tap: 0 }],
        },
      },
      { title: 'Lo sapevi?', curio: true, wide: true, note: 'Anche l’orologio di casa finisce i numeri e ricomincia: dopo le 23:59 viene 0:00. Con due CAMBIA si ricomincia dopo il 3, con tre dopo il 7.' },
    ],
  },
  {
    id: 'asciugamani', title: 'L’asciugamani', sub: EXAMPLE, dense: true, lock: ['asciugamani', 1], invite: AGAIN,
    rule: 'Accendi, conta, cancella: così una macchina si ferma da sola.',
    blocks: [
      { title: 'La macchina', sketch: 'asciugamani', wide: true },
      {
        title: 'Un passo alla volta', wide: true,
        steps: [
          'Un colpo di pulsante arriva alla matita di RICORDO: si accende, e resta acceso anche se lasci.',
          'Finché RICORDO fa 1 l’aria esce, e OROLOGIO batte.',
          'CONTA conta i battiti, uno dopo l’altro.',
          'Al quarto battito si accende il filo che vale 4. Arriva a tutte e due le gomme: una spegne RICORDO, l’altra riporta CONTA a 0.',
          'L’aria si ferma, l’orologio anche. La macchina è pronta per un altro colpo.',
        ],
      },
      { title: 'Il disegno del tempo', sketch: 'ondaAria', wide: true, note: 'In rosso, i battiti contati. Al quarto l’aria si spegne.' },
      { title: 'Lo sapevi?', curio: true, wide: true, note: 'Fanno così anche il forno a microonde, la lavatrice e il semaforo: contano i battiti, e al numero giusto cambiano. Un minuto è solo un numero più grande.' },
    ],
  },
  // ---------- gli indirizzi e il programma ----------
  {
    id: 'indirizzo', title: 'L’indirizzo', dense: true, lock: ['cassetti', 0], start: [1, 0],
    prize: { title: 'Hai scoperto gli indirizzi!', art: 'indirizzi', note: 'Un numero binario dice quale cassetto aprire: uno solo fra tutti.', real: 'un computer trova così ogni cosa che ha in memoria, come il postino con le case.' },
    rule: 'Un numero dice quale cassetto aprire: è il suo indirizzo.',
    blocks: [
      { title: 'La macchina', plan: 'cassetti', wide: true, note: 'Ogni AND aspetta un indirizzo solo. Dove serve uno 0, il NOT lo fa diventare 1. I puntini uniscono i fili.' },
      { title: TRUTH, wide: true, table: { levers: 2, cols: [['cerchio', 'cassetti', 0], ['quadrato', 'cassetti', 1], ['triangolo', 'cassetti', 2], ['cuore', 'cassetti', 3]] }, note: 'In ogni riga si apre un cassetto solo. A vale 2 e B vale 1: il triangolo è il cassetto due.' },
      { title: 'Ogni leva raddoppia', sketch: 'cento' },
      { title: 'Come il postino', note: 'Non bussa a tutte le porte: legge l’indirizzo e va dritto a quella giusta. Così trovare un cassetto fra mille è veloce quasi come trovarne uno fra quattro.' },
    ],
    real: 'con 32 fili si sceglie un cassetto fra più di quattro miliardi.',
  },
  {
    id: 'MEMORIA', title: 'La memoria', lock: ['finestre', 0], photo: 'MEMORIA', buttons: [2], scene: 2,
    prize: { title: 'Hai scoperto la RAM!', art: 'ram', note: 'La memoria di un computer si chiama RAM: un indirizzo dice dove scrivere, e quel posto ricorda.', real: 'se un telefono ha tanta RAM, tiene aperti più giochi insieme.' },
    rule: 'L’indirizzo dice dove, la luce dice che cosa, il pulsante scrive.',
    blocks: [
      { title: 'Due finestre', plan: 'dueFinestre', wide: true, note: 'A è l’indirizzo, B è la luce, C scrive. Scatta solo la FOTO della finestra scelta: l’altra non si accorge di niente.' },
      {
        title: 'Una storia', wide: true,
        table: {
          levers: 3, cols: [['alto', 'dueFinestre', 0], ['basso', 'dueFinestre', 1]],
          story: [{ says: 'Luce in alto', levers: [1, 1, 0], tap: 2 }, { says: 'Vado in basso', levers: [0, 1, 0] }, { says: 'Luce in basso', levers: [0, 1, 0], tap: 2 }, { says: 'Buio in alto', levers: [1, 0, 0], tap: 2 }],
        },
      },
      { title: 'Le immagini sono numeri', sketch: 'immagine', lock: ['finestre', 2], note: 'Ogni quadretto si chiama pixel e ha il suo indirizzo: con 1 è acceso, con 0 è spento.' },
      { title: 'Il pezzo MEMORIA', lock: ['finestre', 1], note: 'Ha quattro finestre: A e B dicono dove, C è la luce, D scrive. Nei computer si chiama RAM: senza corrente dimentica tutto. Per le foto e i giochi c’è un’altra memoria, la «memoria NAND», che ricorda anche da spenta.' },
    ],
    dense: true,
  },
  {
    id: 'diario', title: 'Il diario segreto', sub: EXAMPLE, dense: true, lock: ['diario', 1], buttons: [2], scene: 2, invite: AGAIN,
    rule: 'Un AND fa la guardia: lo scatto passa solo se c’è il permesso.',
    blocks: [
      { title: 'La macchina', plan: 'diario', wide: true, note: 'A è la chiave, B è il cuore da scrivere, C è lo scatto.' },
      {
        title: 'Un passo alla volta', wide: true,
        steps: [
          'B dice che cosa scrivere: 1 è il cuore, 0 è la pagina vuota. Arriva dritto all’occhio di FOTO.',
          'C è lo scatto, ma non arriva dritto: prima trova un AND, che guarda se c’è la chiave.',
          'Senza chiave l’AND resta spento. FOTO non sente niente, e sul diario non cambia niente.',
          'Con la chiave il colpo passa, e FOTO copia B.',
          'Togli la chiave: quello che hai scritto resta lì, e nessuno lo può cambiare.',
        ],
      },
      {
        title: 'Una storia', wide: true,
        table: {
          levers: 3, cols: [['diario', 'diario', 0]],
          story: [{ says: 'Scrivo senza chiave', levers: [0, 1, 0], tap: 2 }, { says: 'Metto la chiave', levers: [1, 1, 0] }, { says: 'Scrivo con la chiave', levers: [1, 1, 0], tap: 2 }, { says: 'Abbasso tutto', levers: [0, 0, 0] }],
        },
      },
      { title: 'Lo sapevi?', curio: true, wide: true, note: 'Nella memoria di un computer ci sono miliardi di diari così. L’indirizzo fa da chiave: si scrive in un posto solo, e gli altri restano come sono.' },
    ],
  },
  {
    id: 'programma', title: 'Il programma', lock: ['carillon', 1], photo: 'CASSETTI',
    prize: { title: 'Hai scoperto come lavora un computer!', art: 'programma', note: 'Apre un cassetto alla volta, legge l’ordine e lo esegue. Tutti gli ordini insieme sono il programma.', real: 'anche questo gioco è un programma: milioni di ordini, uno dopo l’altro.' },
    rule: 'Nei cassetti ci sono gli ordini. La macchina li apre in fila e li esegue.',
    blocks: [
      { title: 'Il carillon', sketch: 'carillon', wide: true, note: 'OROLOGIO batte, CONTA passa al numero dopo, e quel numero è l’indirizzo del cassetto da aprire.' },
      { title: '«Fra Martino»', sketch: 'ordini' },
      { title: 'Come lavora un computer', note: 'Prende l’ordine dal cassetto, lo esegue, passa al cassetto dopo. E ricomincia, miliardi di volte al secondo. Se cambi gli ordini cambia quello che fa: la macchina resta la stessa.' },
      { title: 'Una scatola dentro l’altra', sketch: 'scatole', wide: true, note: 'Ogni macchina finita diventa un pezzo di quella dopo. Si parte da un ponte e si arriva a un computer.' },
    ],
    real: 'anche questo gioco è un programma: milioni di ordini, uno dopo l’altro.',
    dense: true,
  },
  {
    id: 'and-or-veri', title: 'AND e OR veri', sub: 'da costruire sul tavolo, con un adulto', build: 1, touch: BUTTONS, dense: true, lock: ['led', 1], start: [1, 0], invite: 'Costruisci AND e OR',
    rule: 'In fila servono tutti e due. Affiancati, ne basta uno.',
    blocks: [
      { title: 'Che cosa serve', sketch: 'spesaAndOr', wide: true, note: 'E una breadboard con quattro fili. Qui non si salda niente! Le fasce dicono quanto vale una resistenza: si leggono tenendo l’oro a destra. Quelle azzurre ne hanno cinque: guarda la bustina.' },
      { title: 'AND: uno dopo l’altro', plan: 'andSchema', note: 'La corrente deve attraversare A, poi B, e tornare alle pile.' },
      { title: 'OR: uno accanto all’altro', plan: 'orSchema', note: 'Due strade: la corrente passa da A, oppure da B.' },
      { title: TRUTH, tall: 2, table: { levers: 2, cols: [['AND', 'andSchema', 0], ['OR', 'orSchema', 0]] }, note: '1 vuol dire premuto, oppure acceso.' },
      { title: 'Il pulsante è un ponte', note: 'Finché lo premi è unito. Quando lo lasci, una molla lo riapre.' },
      { title: 'A che serve la resistenza', note: 'Fa passare poca corrente. Senza, il LED si brucia in un attimo.' },
      { title: 'Solo pile!', careful: true, wide: true, note: PILES },
    ],
  },
  {
    id: 'and-or-montati', title: 'Monta AND e OR', build: 2, touch: BUTTONS, dense: true, lock: ['led', 1], start: [1, 0],
    blocks: [
      { title: 'Prima l’AND', plan: 'andMontato', wide: true, note: COPPER },
      {
        title: 'Un pezzo alla volta', wide: true,
        steps: [
          'I pulsanti scavalcano il solco: A in e2, f2, e4, f4, e B in e6, f6, e8, f8.',
          'La resistenza da 330 va da i8 a i12.',
          'Il LED va in g12 e g13: la gamba lunga in g12.',
          'I fili: da j2 a +, da h4 a h6, da j13 a –.',
          'Le pile per ultime: rosso a +, nero a –. Premi A e B insieme: il LED si accende!',
        ],
      },
      { title: 'E adesso diventa un OR', plan: 'orMontato' },
      {
        title: 'Basta spostare un filo',
        steps: [
          'Togli le pile.',
          'Il filo che parte da h4 non va più in h6: infilalo in h8.',
          'Aggiungi un filo da j6 a +.',
          'Rimetti le pile: adesso basta un pulsante, A oppure B.',
        ],
      },
      {
        title: 'Se qualcosa non va', wide: true,
        trouble: [
          ['Resta spento', 'forse il LED è girato, o lo sono le pile. Poi ricontrolla ogni buco.'],
          ['Nell’AND basta A', 'il filo che parte da h4 è finito in h8. Deve stare in h6.'],
          ['Nell’OR funziona solo A', 'manca il filo da j6 a +.'],
        ],
      },
    ],
  },
  {
    id: 'not-vero', title: 'Un NOT vero', sub: 'da costruire sul tavolo, con un adulto', build: 1, dense: true, lock: ['dispettoso', 0], start: [0], invite: 'Costruiscilo davvero',
    rule: 'Il pulsante dà solo l’ordine. La luce ce la mettono le pile.',
    blocks: [
      { title: 'Che cosa serve', sketch: 'spesaNot', note: 'E una breadboard con quattro fili. Le fasce dicono quanto vale una resistenza: si leggono tenendo l’oro a destra. Quelle azzurre ne hanno cinque: guarda la bustina.' },
      { title: 'Lo schema', plan: 'notSchema' },
      {
        title: 'Un passo alla volta', wide: true,
        steps: [
          'Nessuno preme: al transistor dispettoso non arriva niente, e il suo ponte resta unito.',
          'La corrente parte dalle pile, attraversa il ponte e accende il LED. Poi torna alle pile.',
          'Premi: arriva l’ordine, il ponte si stacca e il LED si spegne. È un NOT!',
        ],
      },
      { title: TRUTH, table: { levers: 1, heads: ['pulsante'], cols: [['LED', 'notSchema', 0]] }, note: '1 vuol dire premuto, oppure acceso.' },
      { title: 'A che servono le resistenze', note: 'Quella da 330 fa passare poca corrente, se no il LED si brucia. Quella da 10.000 rimette il comando a zero quando lasci il pulsante.' },
      { title: 'Il filo che nel gioco non si vede', wide: true, note: 'Nel gioco la corrente arriva alla lampada e basta, così il disegno è più semplice. Davvero deve sempre tornare alle pile: se il giro non si chiude, non si accende niente.' },
      { title: 'Solo pile!', careful: true, wide: true, note: PILES },
    ],
  },
  {
    id: 'not-montato', title: 'Monta il tuo NOT', build: 2, dense: true, lock: ['dispettoso', 0], start: [0],
    blocks: [
      { title: 'Prima sulla breadboard, senza saldare', plan: 'notMontato', wide: true, note: COPPER },
      {
        title: 'Un pezzo alla volta',
        steps: [
          'Il pulsante scavalca il solco: e2, f2, e4, f4.',
          'Il transistor va in g6, g7, g8: allarga piano le gambe. La faccia piatta guarda il solco.',
          'La resistenza da 10.000 va da j7 alla fila –.',
          'La resistenza da 330 va da i8 a i13.',
          'Il LED va in g13 e g14: la gamba lunga in g13.',
          'I fili: da i4 a i7, da j2 a +, da j6 a +, da j14 a –.',
          'Le pile per ultime: rosso a +, nero a –. Il LED si accende. Ora premi!',
        ],
      },
      {
        title: 'Se qualcosa non va',
        trouble: [
          ['Resta spento', 'forse il LED è girato, o lo sono le pile. Poi ricontrolla ogni buco.'],
          ['Fa poca luce', 'forse il transistor è girato, o le due resistenze sono scambiate.'],
          ['Si accende solo se premi', 'è un BC547, il transistor normale. Serve il BC557.'],
        ],
      },
      { title: 'Il saldatore scotta!', careful: true, wide: true, note: 'La punta supera i 300 gradi: lo accende un adulto, che resta vicino. Si posa solo nel suo supporto. Occhiali, finestra aperta, stagno senza piombo, e alla fine si lavano le mani.' },
      {
        title: 'E adesso si salda', wide: true,
        steps: [
          'Togli le pile. Rimetti i pezzi negli stessi buchi di una basetta millefori fatta come la breadboard.',
          'Da sotto, scalda insieme la gamba e il suo anello di rame. Conta fino a due, poi tocca con lo stagno.',
          'La goccia giusta è liscia, come una montagnola. Se è una pallina, scaldala ancora.',
          'Taglia le gambe che avanzano, tenendole ferme. Rimetti le pile e prova.',
        ],
      },
    ],
  },
  {
    id: 'nand-vero', title: 'Un NAND vero', sub: 'da costruire sul tavolo, con un adulto', build: 1, touch: BUTTONS, dense: true, lock: ['dispettoso', 1], start: [0, 1], invite: 'Costruiscilo davvero',
    rule: 'Due ponti dispettosi affiancati: il LED si spegne solo se li stacchi tutti e due.',
    blocks: [
      { title: 'Che cosa serve', sketch: 'spesaNand', note: 'E una breadboard con sei fili.' },
      { title: TRUTH, table: { levers: 2, cols: [['LED', 'nandSchema', 0]] }, note: '1 vuol dire premuto, oppure acceso.' },
      { title: 'Lo schema', plan: 'nandSchema', wide: true },
      {
        title: 'Un passo alla volta', wide: true,
        steps: [
          'Nessuno preme: i due ponti sono uniti, e il LED è acceso.',
          'Premi un pulsante: il suo ponte si stacca, ma la corrente passa dall’altro. Il LED resta acceso.',
          'Premi anche il secondo: si stacca l’ultimo ponte, e il LED si spegne. È un NAND!',
        ],
      },
      { title: 'Sono due NOT', note: 'È il NOT di due pagine fa, montato due volte: i due ponti lavorano affiancati.' },
      { title: 'Prova anche', note: 'Premi sempre A e B insieme, come se fossero un pulsante solo: il NAND si traveste da NOT.' },
      { title: 'Solo pile!', careful: true, wide: true, note: PILES },
    ],
  },
  {
    id: 'nand-montato', title: 'Monta il tuo NAND', build: 2, touch: BUTTONS, dense: true, lock: ['dispettoso', 1], start: [0, 1],
    blocks: [
      { title: 'Prima sulla breadboard, senza saldare', plan: 'nandMontato', wide: true, note: COPPER },
      {
        title: 'Un pezzo alla volta', wide: true,
        steps: [
          'I pulsanti scavalcano il solco: A in e2, f2, e4, f4, e B in e8, f8, e10, f10.',
          'I transistor vanno in g3, g4, g5 e in g9, g10, g11. Le facce piatte guardano il solco.',
          'Le resistenze da 10.000 vanno da j4 alla fila –, e da j10 alla fila –.',
          'La resistenza da 330 va da h11 a h15.',
          'Il LED va in g15 e g16: la gamba lunga in g15.',
          'I fili: da i5 a i11, da j16 a –, e da j2, j3, j8 e j9 alla fila +.',
          'Le pile per ultime: rosso a +, nero a –. Il LED si accende. Premi A e B insieme: si spegne!',
        ],
      },
      {
        title: 'Se qualcosa non va', wide: true,
        trouble: [
          ['Resta spento', 'forse il LED è girato, o lo sono le pile. Poi ricontrolla ogni buco.'],
          ['Fa poca luce', 'forse un transistor è girato, o hai scambiato le resistenze.'],
          ['Si spegne con un pulsante solo', 'manca il filo da i5 a i11, oppure una resistenza da 10.000.'],
          ['Resta acceso anche se premi A e B', 'uno dei due è un BC547. Servono due BC557.'],
        ],
      },
      { title: SOLDER, careful: true, wide: true, note: SOLDERING },
    ],
  },
  {
    id: 'allarme-vero', title: 'Un allarme vero', sub: 'da costruire sul tavolo, con un adulto', build: 1, touch: BUTTONS, dense: true, lock: ['museo', 0], scene: 1, invite: 'Costruiscilo davvero',
    rule: 'Premi e lascia: il LED se lo ricorda.',
    blocks: [
      { title: 'Che cosa serve', sketch: 'spesaAllarme', note: 'E una breadboard con cinque fili.' },
      {
        title: 'Una storia', note: 'Nelle righe 2 e 4 nessuno preme, ma il LED è diverso: conta quello che è successo prima.',
        table: {
          levers: 2, cols: [['LED', 'allarmeSchema', 0]],
          story: [{ says: 'Premi A', levers: [1, 0] }, { says: 'Lasci A', levers: [0, 0] }, { says: 'Premi B', levers: [0, 1] }, { says: 'Lasci B', levers: [0, 0] }],
        },
      },
      { title: 'Lo schema', plan: 'allarmeSchema', wide: true },
      {
        title: 'Un passo alla volta', wide: true,
        steps: [
          'Premi A: il LED si accende. Un po’ di corrente torna indietro, fino al comando del BC547.',
          'Il BC547 si unisce, e porta a zero il comando del BC557. Lui è dispettoso: si unisce anche lui.',
          'Lascia A: adesso la corrente passa dal BC557, e il giro continua da solo. Il LED resta acceso!',
          'Premi B: il comando del BC547 va a zero, e il giro si interrompe. Il LED si spegne.',
        ],
      },
      { title: 'Sono due NOT in fila', wide: true, note: 'Rovesciare due volte è come non rovesciare: quello che torna è uguale a quello che esce.' },
      { title: 'Solo pile!', careful: true, wide: true, note: PILES },
    ],
  },
  {
    id: 'allarme-montato', title: 'Monta il tuo allarme', build: 2, touch: BUTTONS, dense: true, lock: ['museo', 0], start: [0, 0], past: [[1, 0]],
    blocks: [
      { title: 'Prima sulla breadboard, senza saldare', plan: 'allarmeMontato', wide: true, note: COPPER },
      {
        title: 'Un pezzo alla volta', wide: true,
        steps: [
          'I pulsanti scavalcano il solco: B in e2, f2, e4, f4, e A in e10, f10, e12, f12.',
          'Il BC547 va in g3, g4, g5 e il BC557 in g8, g9, g10. Le facce piatte guardano il solco.',
          'Il filo che torna indietro è una resistenza da 10.000: va da c4 a c10.',
          'Le altre tre da 10.000 vanno da i5 a i9, da j4 alla fila –, e da j9 alla fila +.',
          'La resistenza da 330 va da i10 a i14. Il LED va in g14 e g15: la gamba lunga in g14.',
          'I fili: da j8 e j12 alla fila +, e da j2, j3 e j15 alla fila –.',
          'Le pile per ultime: rosso a +, nero a –. Se il LED è già acceso, premi B. Poi premi A e lascia: se lo ricorda!',
        ],
      },
      {
        title: 'Se qualcosa non va', wide: true,
        trouble: [
          ['Resta spento anche mentre premi A', 'forse il LED è girato, o lo sono le pile.'],
          ['Quando lasci A si spegne, o quasi', 'hai scambiato i due transistor, o il BC557 è girato, o manca la resistenza da c4 a c10.'],
          ['Fa sempre poca luce', 'al posto della resistenza da 330 ce n’è una da 10.000.'],
        ],
      },
      { title: SOLDER, careful: true, wide: true, note: SOLDERING },
    ],
  },
  {
    id: 'luci-vere', title: 'Due luci che lampeggiano', sub: 'da costruire sul tavolo, con un adulto', build: 1, touch: LIGHTS, dense: true, lock: ['freccia', 0], start: [0], invite: 'Costruiscilo davvero',
    rule: 'Due NOT che si spengono a vicenda: una luce per volta.',
    blocks: [
      { title: 'Che cosa serve', sketch: 'spesaLuci', tall: 2, note: 'E una breadboard con quattro fili. La striscia del condensatore sta dalla parte della gamba corta.' },
      { title: 'Il turno', table: { levers: 1, heads: ['turno'], cols: [['primo LED', 'luciSchema', 0], ['secondo LED', 'luciSchema', 1]] }, note: 'Nessuno preme niente: il turno cambia da solo, all’incirca ogni mezzo secondo.' },
      { title: 'Prova anche', note: 'Con due condensatori da 47 µF, che sono secchielli più piccoli, le luci corrono il doppio.' },
      { title: 'Lo schema', plan: 'luciSchema', wide: true },
      {
        title: 'Un passo alla volta', wide: true,
        steps: [
          'Un transistor si unisce: accende il suo LED, e tiene staccato l’altro.',
          'Il condensatore è come un secchiello: la resistenza da 10.000 lo riempie piano piano.',
          'Quando è pieno si unisce l’altro transistor: il suo LED si accende, e il primo si spegne.',
          'Adesso si riempie l’altro secchiello, e si ricomincia: batte il tempo, come la freccia dell’auto.',
        ],
      },
      { title: 'Solo pile!', careful: true, wide: true, note: PILES },
    ],
  },
  {
    id: 'luci-montate', title: 'Monta le tue due luci', build: 2, touch: LIGHTS, dense: true, lock: ['freccia', 0], start: [0],
    blocks: [
      { title: 'Prima sulla breadboard, senza saldare', plan: 'luciMontate', wide: true, note: COPPER },
      {
        title: 'Un pezzo alla volta', wide: true,
        steps: [
          'I transistor vanno in g5, g6, g7 e in g10, g11, g12. Le facce piatte guardano il solco.',
          'Un LED va in g2 e g3: la gamba lunga in g2. L’altro va in g16 e g17: la gamba lunga in g17.',
          'Le resistenze da 330 vanno da i3 a i7, e da i12 a i16.',
          'Le resistenze da 10.000 vanno da j6 alla fila +, e da j11 alla fila +.',
          'Un condensatore ha la gamba lunga in f7 e la corta in f11. L’altro ha la lunga in f12 e la corta in f6. Le gambe non si devono toccare fra loro.',
          'I fili: da j2 e j17 alla fila +, e da j5 e j10 alla fila –.',
          'Le pile per ultime: rosso a +, nero a –. Le due luci si danno il cambio!',
        ],
      },
      {
        title: 'Se qualcosa non va', wide: true,
        trouble: [
          ['Tutto spento', 'forse le pile sono girate, o i transistor sono dei BC557. Servono due BC547.'],
          ['Accese tutte e due, ferme', 'un condensatore non è nei suoi buchi.'],
          ['Una accesa e una spenta, ferme', 'il LED spento è girato, o manca una resistenza da 10.000.'],
          ['Una fa solo un lampo', 'un transistor è girato.'],
        ],
      },
      { title: SOLDER, careful: true, wide: true, note: SOLDERING },
    ],
  },
  { id: 'ripasso', title: 'Ripasso', lock: ['and', 0], dense: true, blocks: [] },
  { id: 'invenzione', title: 'La mia invenzione', blocks: [] },
];

/** La pagina «Ripasso»: il pezzo, la frase corta e la tabella. */
export const RECAP: { sketch: keyof typeof SKETCHES; short: string; table: Table; lock: Lock }[] = [
  { sketch: 'AND', short: 'tutte e due', table: lamp('andDentro'), lock: ['and', 0] },
  { sketch: 'OR', short: 'almeno una', table: lamp('orDentro'), lock: ['or', 0] },
  { sketch: 'NAND', short: 'il contrario di AND', table: lamp('nandDentro'), lock: ['nand', 0] },
  { sketch: 'XOR', short: 'una sola: la luce delle scale', table: { levers: 2, cols: [['lampada', 'scale', 2]] }, lock: ['scale', 1] },
  { sketch: 'NOT', short: 'il contrario', table: lamp('notDentro', 1), lock: ['not', 0] },
];
