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
  /** nelle macchine che ricordano, le mosse già fatte prima di start; oppure la riga della storia a cui si è arrivati */
  past?: Bit[][];
  scene?: number;
  /** le leve che sono pulsanti */
  buttons?: number[];
  blocks: Block[];
  /** tante cose in una pagina: sulla carta si scrive più piccolo, se no non ci sta */
  dense?: boolean;
  /** in fondo alla pagina */
  real?: string;
}

/** Le mosse di una storia fino a questa riga: prima si spostano le leve, poi un colpo è premere e lasciare. */
export const upTo = (story: Move[], row: number): Bit[][] =>
  story.slice(0, row + 1)
    .flatMap(({ levers, tap }) => (tap === undefined ? [levers] : [levers, levers.map((v, i) => (i === tap ? 1 : v)), levers]))
    .filter((l, i, all) => !i || l.join() !== all[i - 1].join());
/** Le mosse già fatte quando si apre una pagina: l'ultima è come sono le leve. */
export const opening = (p: Page): Bit[][] => {
  const story = p.blocks.find((b) => b.table?.story)?.table!.story;
  return story && p.scene !== undefined ? upTo(story, p.scene) : [...(p.past ?? []), p.start ?? [0, 0]];
};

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
    real: 'in un telefono ce ne sono miliardi. Nell’amplificatore di una radio o di una chitarra fanno anche le vie di mezzo: poco comando, poca corrente; più comando, più corrente.',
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
  // ---------- i numeri e le somme ----------
  {
    id: 'numeri', title: 'I numeri con 0 e 1', sub: 'si chiama sistema binario', dense: true, lock: ['torta', 0], start: [1, 0, 1],
    rule: 'Ogni posto vale il doppio di quello alla sua destra: 4, 2, 1.',
    blocks: [
      { title: 'Da zero a sette', table: { levers: 3, heads: ['4', '2', '1'], cols: [], words: ['in tutto', ['zero', 'uno', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette']] } },
      { title: 'Le leve', plan: 'luci', note: 'Somma solo i valori delle lampade accese. Ogni numero si fa in un modo solo.' },
      { title: 'Come i numeri di tutti i giorni', sketch: 'posti', note: 'Lì ogni posto vale dieci volte quello vicino, qui vale il doppio.' },
      { title: 'Una cifra, un bit', note: 'Ogni 0 o 1 si chiama bit. Con tre bit arrivi a 7, con quattro a 15, con otto a 255.' },
      { title: 'Un numero diventa un disegno', sketch: 'facce', lock: ['dado', 0], wide: true, note: 'Tre fili portano il numero, e il dado accende i puntini giusti.' },
    ],
  },
  {
    id: 'PIU', title: 'PIÙ', sub: 'una macchina in scatola', lock: ['gommone', 0], photo: 'PIU', start: [1, 1, 0],
    rule: 'Conta quanti 1 riceve, e lo scrive con due fili.',
    blocks: [
      { title: 'Il pezzo', plan: 'piu', note: 'Dentro c’è la tua macchina «Uno più uno». I puntini dicono quanto vale ogni filo.' },
      { title: 'La tabella', table: { levers: 2, cols: [['vale 2', 'piu', 0], ['vale 1', 'piu', 1]] } },
      { title: 'Contare fino a tre', plan: 'tre', lock: ['gommone', 1], wide: true, note: 'Il primo PIÙ conta A e B. Il secondo aggiunge C. L’OR raccoglie i due fili che valgono 2: non si accendono mai insieme.' },
    ],
    real: 'nei computer PIÙ si chiama semisommatore. Quello che conta fino a tre si chiama sommatore completo.',
  },
  {
    id: 'calcolatrice', title: 'La calcolatrice', dense: true, lock: ['calcolatrice', 0], start: [1, 1, 1, 1],
    rule: 'Si somma una colonna alla volta. Quello che non ci sta passa a sinistra: è il riporto.',
    blocks: [
      { title: 'Le somme in colonna', sketch: 'colonne', note: 'Il riporto è la cifra cerchiata. Con dieci cifre parte quando arrivi a dieci, con 0 e 1 quando arrivi a due.' },
      { title: 'Le regole sono quattro', sketch: 'regole', note: 'La cifra cerchiata non ci sta nella colonna: passa a quella a sinistra.' },
      { title: 'La macchina', plan: 'calcolatrice', wide: true, note: 'A e B sono il primo numero, C e D il secondo. A e C valgono 2, B e D valgono 1. Il PIÙ in basso somma la prima colonna e passa il riporto a quello in mezzo.' },
    ],
    real: 'un computer fa lo stesso con 64 colonne, in meno di un miliardesimo di secondo.',
  },
  // ---------- la memoria ----------
  {
    id: 'ricordo', title: 'Il filo che torna indietro', dense: true, lock: ['indietro', 0], start: [0, 0], past: [[1, 0]], scene: 1,
    rule: 'Se quello che esce rientra, la macchina ricorda.',
    blocks: [
      { title: 'L’allarme che ricorda', plan: 'indietro', note: 'All’OR basta un 1. Dopo il primo se lo manda da solo: la leva torna giù, ma l’allarme non si spegne più.' },
      { title: 'In scatola', plan: 'ricordo', lock: ['foto', 0], note: 'RICORDO: la matita scrive, la gomma cancella. Se arrivano insieme vince la gomma.' },
      { title: 'Scrivi e cancella', plan: 'museo', lock: ['museo', 0], wide: true, note: 'Il filo che torna passa da un AND. Quando B è su, il NOT fa 0, l’AND si spegne e il ricordo sparisce.' },
      {
        title: 'Una storia, non una tabella', lock: ['museo', 0], wide: true, note: 'Nella seconda riga e nella quarta le leve sono uguali, ma l’allarme no: conta anche quello che è successo prima.',
        table: {
          levers: 2, cols: [['allarme', 'museo', 0]],
          story: [{ says: 'Arriva il ladro', levers: [1, 0] }, { says: 'Il ladro scappa', levers: [0, 0] }, { says: 'Il guardiano preme', levers: [0, 1] }, { says: 'Il guardiano lascia', levers: [0, 0] }],
        },
      },
    ],
  },
  {
    id: 'FOTO', title: 'FOTO', sub: 'una memoria che scatta', dense: true, lock: ['foto', 1], photo: 'FOTO', buttons: [1], scene: 2,
    rule: 'Copia quello che vede quando lasci lo scatto, e poi lo ricorda.',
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
      { title: 'Perché è utile', note: 'Con uno scatto solo si fermano mille FOTO tutte insieme: così un computer tiene fermi i numeri mentre lavora.' },
      { title: 'La tua macchina fotografica', plan: 'fotoDentro', wide: true, note: 'Scatto con il gatto: la matita scrive. Scatto senza gatto: la gomma cancella.' },
    ],
    real: 'si chiama flip-flop. In un computer ce ne sono milioni.',
  },
  // ---------- il tempo ----------
  {
    id: 'orologio', title: 'L’orologio', lock: ['freccia', 0],
    rule: 'Una macchina che si contraddice non sta mai ferma: batte il tempo.',
    blocks: [
      { title: 'La macchina che si contraddice', sketch: 'contraddice', note: 'Il filo torna indietro passando da un NOT. Se non ci fosse il NOT sarebbe una memoria.' },
      { title: 'Quanto corre', note: 'La freccia di un’auto batte una o due volte al secondo. L’orologio da polso 32.768 volte. Un telefono, miliardi di volte.' },
      { title: 'Il disegno del tempo', sketch: 'ondaOrologio', wide: true, note: 'Si legge da sinistra a destra. Quando la riga è in alto vale 1, quando è in basso vale 0. La macchina batte solo finché la leva è su.' },
    ],
    real: 'a ogni battito tutti i pezzi di un computer fanno un passo insieme, come chi balla a tempo.',
  },
  {
    id: 'CONTA', title: 'Contare i colpi', lock: ['comodino', 0], photo: 'CAMBIA', buttons: [0], start: [0], past: [[1], [0], [1], [0], [1]],
    rule: 'CAMBIA si accende a un colpo e si spegne a quello dopo.',
    blocks: [
      { title: 'Dentro CAMBIA', plan: 'comodino', note: 'Il NOT mostra a FOTO il contrario di quello che ricorda. Così a ogni clic cambia.' },
      { title: 'Tre in fila contano fino a sette', plan: 'tornello', lock: ['tornello', 0], wide: true, note: 'Quando uno si spegne dà un colpo al vicino: è il riporto.' },
      { title: 'Il disegno del tempo', sketch: 'ondaConta', lock: ['tornello', 0], wide: true, note: 'Ogni riga va a metà velocità di quella sopra.' },
      // sui fogli larghi sale accanto a «Dentro CAMBIA»
      { title: 'Il pezzo CONTA', lock: ['dadoluce', 1], note: 'Sono tre CAMBIA in una scatola, con una gomma che riporta tutto a 0. Il 6 si scrive 1 1 0: un AND sui fili che valgono 4 e 2 se ne accorge, usa la gomma e si ricomincia.' },
    ],
    real: 'in un orologio da polso quindici CAMBIA in fila riducono 32.768 battiti a uno.',
    dense: true,
  },
  // ---------- gli indirizzi e il programma ----------
  {
    id: 'indirizzo', title: 'L’indirizzo', dense: true, lock: ['cassetti', 0], start: [1, 0],
    rule: 'Un numero dice quale cassetto aprire: è il suo indirizzo.',
    blocks: [
      { title: 'La macchina', plan: 'cassetti', wide: true, note: 'Ogni AND aspetta un indirizzo solo. Dove serve uno 0, il NOT lo fa diventare 1.' },
      { title: TRUTH, wide: true, table: { levers: 2, cols: [['cerchio', 'cassetti', 0], ['quadrato', 'cassetti', 1], ['triangolo', 'cassetti', 2], ['cuore', 'cassetti', 3]] }, note: 'In ogni riga si apre un cassetto solo.' },
      { title: 'Ogni leva raddoppia', sketch: 'cento' },
      { title: 'Come il postino', note: 'Non bussa a tutte le porte: legge l’indirizzo e va dritto a quella giusta. Così trovare un cassetto fra mille è veloce quasi come trovarne uno fra quattro.' },
    ],
    real: 'con 32 fili si sceglie un cassetto fra più di quattro miliardi.',
  },
  {
    id: 'MEMORIA', title: 'La memoria', lock: ['finestre', 0], photo: 'MEMORIA', buttons: [2], scene: 2,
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
      { title: 'Le immagini sono numeri', sketch: 'immagine', lock: ['finestre', 2], note: 'Ogni quadretto ha il suo indirizzo: 1 è acceso, 0 è spento.' },
      { title: 'E se va via la corrente?', note: 'Questa memoria dimentica tutto. Per le foto e i giochi il telefono ne ha un’altra, fatta di NAND, che ricorda anche da spenta.' },
    ],
    dense: true,
  },
  {
    id: 'programma', title: 'Il programma', lock: ['carillon', 0], photo: 'CASSETTI',
    rule: 'Nei cassetti ci sono gli ordini. La macchina li apre in fila e li esegue.',
    blocks: [
      { title: 'Il carillon', sketch: 'carillon', wide: true, note: 'OROLOGIO batte, CONTA passa al numero dopo, e quel numero è l’indirizzo del cassetto da aprire.' },
      { title: '«Fra Martino»', sketch: 'ordini' },
      { title: 'Come lavora un computer', note: 'Prende l’ordine dal cassetto, lo esegue, passa al cassetto dopo. E ricomincia, miliardi di volte al secondo. Se cambi gli ordini cambia quello che fa: la macchina resta la stessa.' },
      { title: 'Una scatola dentro l’altra', sketch: 'scatole', wide: true, note: 'Ogni macchina finita diventa un pezzo di quella dopo. Si parte da un ponte e si arriva a un computer.' },
    ],
    dense: true,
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
