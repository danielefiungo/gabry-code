// Le pagine del quaderno degli appunti. Una pagina, o un suo riquadro, si apre quando si prende la stella che la insegna:
// prima dice solo a che livello si scopre, così non toglie la sorpresa. Chi vuole può aprirle tutte (vedi Notes.svelte).
import type { Bit, Piece } from '../game/circuit';
import type { PLANS } from './plans';
import type { SKETCHES } from './sketches';

export type PlanId = keyof typeof PLANS;
/** livello e stella */
export type Lock = [string, number];
export interface Table {
  levers: 1 | 2;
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
  note?: string;
  lock?: Lock;
  /** occupa tutta la larghezza */
  wide?: boolean;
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
  blocks: Block[];
  /** tante cose in una pagina: sulla carta si scrive più piccolo, se no non ci sta */
  dense?: boolean;
  /** in fondo alla pagina */
  real?: string;
}

const lamp = (plan: PlanId, levers: 1 | 2 = 2): Table => ({ levers, cols: [['lampada', plan, 0]] });
const DRAWN = 'Negli schemi si disegna così';
const TRUTH = 'La tabella di verità';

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
    rule: 'Si accende solo se A e B sono su tutte e due.',
    blocks: [
      { title: TRUTH, table: lamp('andDentro') },
      { title: DRAWN, sketch: 'AND' },
      { title: 'Con i ponti', plan: 'andPonti', note: 'Due ponti in fila. Se uno solo è staccato, la corrente si ferma lì.' },
      { title: 'Dentro, con i transistor', plan: 'andDentro', lock: ['dentro', 0], note: 'Due transistor in fila. Sono ponti che nessuno tocca: li unisce la corrente di A e di B.' },
    ],
    real: 'il forno a microonde parte se lo sportello è chiuso e premi il tasto.',
  },
  {
    id: 'OR', title: 'OR', sub: 'in inglese vuol dire «oppure»', lock: ['or', 0], photo: 'OR', start: [0, 1],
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
    id: 'NAND', title: 'NAND', sub: 'NOT più AND', lock: ['nand', 0], photo: 'NAND', start: [0, 1],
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
    rule: 'È un ponte senza mani: lo unisce una corrente piccola, quella del comando.',
    blocks: [
      { title: TRUTH, table: { levers: 1, heads: ['comando'], cols: [['lampada', 'comando', 0]] } },
      { title: 'Come funziona', plan: 'comando', note: 'Una corrente piccola ne comanda una grande.' },
      { title: 'Com’è dentro', sketch: 'panino', note: 'Tre strati di silicio, come un panino. Se nello strato in mezzo entra un po’ di corrente, quella grande attraversa tutto il panino.' },
      { title: 'Come lo riconosci', sketch: 'transistorFuori', note: 'Una gamba è il comando, le altre due sono la strada. Il suo nome vero è NPN, come gli strati.' },
    ],
    real: 'in un telefono ce ne sono miliardi.',
  },
  {
    id: 'PNP', title: 'Il transistor dispettoso', lock: ['dispettoso', 0], photo: 'PNP', start: [0, 0], dense: true,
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
    rule: 'Con i NAND si costruiscono tutti gli altri pezzi.',
    blocks: [
      { title: 'Un NOT', plan: 'notNand', note: 'Unisci i due ingressi: il NAND si traveste da NOT.' },
      { title: 'Un AND', plan: 'andNand', lock: ['travestito', 3], note: 'NAND più NOT: rovesciare due volte è come non rovesciare.' },
      { title: 'Un OR', plan: 'orNand', lock: ['tuttonand', 1], note: 'Prima rovescia A e B, poi mettili in un NAND.' },
      { title: 'Le tabelle', lock: ['tuttonand', 1], table: { levers: 2, cols: [['NOT A', 'notNand', 0], ['AND', 'andNand', 0], ['OR', 'orNand', 0]] } },
    ],
  },
  {
    id: 'scale', title: 'La luce delle scale', lock: ['scale', 1], start: [1, 0],
    rule: 'Si accende quando è su una leva sola.',
    blocks: [
      { title: 'La macchina', plan: 'scale', wide: true, note: 'Il filo C dice «almeno una», il filo D dice «non tutte e due». L’ultimo AND li mette insieme.' },
      { title: TRUTH, table: { levers: 2, cols: [['C', 'scale', 0], ['D', 'scale', 1], ['luce', 'scale', 2]] } },
      { title: 'Una scatola sola', sketch: 'XOR', note: 'Negli schemi questa macchina ha un segno suo. Si chiama XOR: «o l’una o l’altra, ma non tutte e due».' },
      { title: 'Le due uguali', lock: ['uguali', 0], wide: true, note: 'Se in fondo metti un NOT fa il contrario: si accende quando le leve sono uguali, tutte su o tutte giù.' },
    ],
  },
  {
    id: 'somma', title: 'Uno più uno', lock: ['somma', 1], start: [1, 1],
    rule: 'Conta quante leve sono su.',
    blocks: [
      { title: 'La macchina', plan: 'somma', wide: true, note: 'La lampada che vale 2 vuole tutte e due le leve: è un AND. Quella che vale 1 ne vuole una sola: è la luce delle scale.' },
      { title: TRUTH, wide: true, table: { levers: 2, cols: [['vale 2', 'somma', 0], ['vale 1', 'somma', 1]], words: ['in tutto', ['zero', 'uno', 'uno', 'due']] } },
    ],
    real: 'i computer fanno le addizioni con tante macchine come questa, una dopo l’altra.',
  },
  {
    id: 'veri', title: 'Nei computer veri', lock: ['dispettoso', 2], start: [0, 1],
    rule: 'I transistor lavorano in coppia: quando uno si unisce, l’altro si stacca.',
    blocks: [
      { title: 'Il NOT vero', plan: 'notVero', note: 'L’uscita è sempre attaccata a qualcosa: alla pila, e vale 1, oppure a terra, e vale 0.' },
      { title: 'Il NAND vero', plan: 'nandVero', note: 'Due dispettosi affiancati in alto, due normali in fila in basso.' },
      { title: 'Le tabelle', table: { levers: 2, cols: [['NOT A', 'notVero', 0], ['NAND', 'nandVero', 0]] } },
      { title: 'E l’AND?', note: 'È un NAND con un NOT in fondo: sei transistor. Al NAND ne bastano quattro, e per questo piace tanto a chi costruisce i computer.' },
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
