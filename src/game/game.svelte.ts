import {
  ALL_GATES, GATES, LEVERS, ROWS, allWired, answers, cellsOf, currents, innerSources, inputsOf, ins, instant, isElectric, isGate, isLamp, isLever, isLogic, isMachine, isOutput, isTransistor, nameOf, outputs, outsOf, partOf, powered, read, rowKey, signalOrder,
  isTimed, simulate, still, turns, wireId, type Bit, type Circuit, type Gate, type LeverCount, type Machine, type Part, type Piece, type Run, type Values, type Wire,
} from './circuit';
import { judge, type Verdict } from './judge';
import { CHAPTERS, LEVELS, TRICKS, type ExploreLevel, type Level, type Output, type Question, type Round, type Scene, type Trick } from './levels';
import { PAGES, earned, type Page as NotePage } from '../notes/pages';
import { emptySave, loadSave, writeSave, type SaveData } from './save';
import { TWIN, TWIN_LAMP, type View } from './view';

export type Phase = 'try' | 'full' | 'ask' | 'right' | 'quiz' | 'ok';
export type Page = 'prove' | 'pezzi' | 'trucchi' | 'stelle';
export type GameEvent =
  | 'lever' | 'connect' | 'cut' | 'place' | 'remove' | 'pick' | 'right' | 'wrong' | 'star' | 'step' | 'off' | 'box' | 'open' | 'probe' | 'tap' | 'turn'
  /** un pezzo imparato: va a finire nel quaderno */
  | 'earn'
  /** una nota messa in un cassetto */
  | 'do' | 're' | 'mi'
  /** fine di un giro, di un livello, di un capitolo */
  | 'win' | 'level' | 'chapter';
export interface Action {
  id: string;
  label: string;
  main?: boolean;
  /** si preme da solo dopo questi millisecondi */
  wait?: number;
}
export interface Column {
  id: string;
  head: string;
  sub?: string;
  /** al posto delle cifre, il verso della freccia */
  arrow?: boolean;
}

/** good e bad rispondono a una mossa, info racconta qualcosa; calm accompagna senza farsi notare. */
export type Tone = 'good' | 'bad' | 'info' | 'calm';
/** Una risposta del gioco: che cosa è successo e, in fondo, la mossa da fare. */
export interface Note {
  /** cresce a ogni risposta: la stessa frase detta due volte è una risposta nuova */
  n: number;
  tone: Tone;
  text: string;
  move: string;
  /** la cosa da guardare sta in alto: la risposta, che di solito esce dalla scheda, si mette in basso per non coprirla */
  low?: boolean;
}
/** A chi tocca: quello che il gioco sta aspettando che si tocchi. */
export interface Turn {
  kind: 'levers' | 'parts' | 'beads' | 'pins' | 'tray' | 'cards' | 'action';
  /** leve, pezzi, fili di mezzo e morsetti con il loro nome; per action il pulsante */
  at: string[];
  /** qui c'è da pensare: il richiamo arriva solo se non succede niente */
  late?: boolean;
}

export interface StripCell {
  /** undefined = non ancora visto; null = la macchina non si decide */
  value: number | null | undefined;
  /** quello che deve fare */
  goal?: number;
  /** quello che deve fare, dove un numero non basta a dirlo */
  mark?: 'blink' | 'still' | 'run' | 'tune';
  /** un pulsante premuto e lasciato, tante volte */
  taps?: number;
  wrong?: boolean;
}
/** Una striscia del quaderno: il tempo va da sinistra a destra, una colonna per momento. */
export interface Strip {
  name: string;
  rows: { head: string; cells: StripCell[] }[];
  /** la colonna di questo momento */
  now: number | null;
  /** true = tutta giusta, false = c'è un errore, null = ancora da provare */
  right: boolean | null;
}

/** Una prova da scegliere: posizione delle leve, o valore di un filo. out si scopre toccandola. */
export interface Card {
  levers: Bit[];
  wire?: Bit;
  out: Bit | null;
  /** il numero che fa la macchina, dove si conta */
  count?: number;
}

const MYSTERY: Gate[] = ['AND', 'OR', 'NAND'];
const LEVEL_OF: Record<Exclude<Piece, 'FILO'>, string> = {
  AND: 'and', OR: 'or', NOT: 'not', NAND: 'nand', DIODO: 'diodo', LED: 'led', NPN: 'transistor', PNP: 'dispettoso', PIU: 'gommone',
  RICORDO: 'foto', FOTO: 'comodino', CAMBIA: 'pecore', OROLOGIO: 'dadoluce', CONTA: 'dadoluce', MEMORIA: 'finestre', CASSETTI: 'carillon',
};
/** La lampada dei livelli di scoperta. Nel diodo b è la freccia, nel transistor è il comando: servono tutti e due. */
const explored = (g: ExploreLevel['gate'], a: Bit, b: Bit): Bit => (g === 'FILO' ? a : isGate(g) ? GATES[g].f(a, b) : ((a & b) as Bit));
const twoLevers = (g: ExploreLevel['gate']) => g !== 'FILO' && (!isGate(g) || GATES[g].inputs === 2);
const lit = (v: number) => (v ? 'accesa' : 'spenta');
/** Gli oggetti con il nome che non vuole «la»: chi riceve la corrente, e dove arriva. */
const ARTICLES: Record<string, [string, string]> = {
  allarme: ['L’', 'all’'], sportello: ['Lo ', 'allo '], carillon: ['Il ', 'al '], dado: ['Il ', 'al '], sipario: ['Il ', 'al '], cartello: ['Il ', 'al '],
  forziere: ['Il ', 'al '], portone: ['Il ', 'al '], aria: ['L’', 'all’'], diario: ['Il ', 'al '],
  antifurto: ['L’', 'all’'], autolavaggio: ['L’', 'all’'], ascensore: ['L’', 'all’'], campanello: ['Il ', 'al '], drago: ['Il ', 'al '],
};
const the = (name: string) => (ARTICLES[name]?.[0] ?? 'La ') + name;
const toThe = (name: string) => (ARTICLES[name]?.[1] ?? 'alla ') + name;
const same = (a: string, b: Bit[]) => a === rowKey(b);
/** I quattro posti della MEMORIA, che sul banco sono finestre. */
const PLACES = ['in basso a sinistra', 'in basso a destra', 'in alto a sinistra', 'in alto a destra'];
/** Il tempo per leggere una frase con calma, a sette anni. */
export const reading = (s: string) => 900 + s.split(' ').length * 550;

/** Un esempio già montato: la macchina funziona, e le domande fanno vedere come. Il giro dopo è la stessa macchina, da completare. */
const isExample = (r: Round) => r.quiz?.[0].do === 'watch';
export const levelIndex = (id: string) => LEVELS.findIndex((l) => l.id === id);
/** I fili di mezzo proseguono dopo le leve: con A e B sono C, D, E…, con tre leve si parte da D. */
export const wireLetter = (id: string, levers = 2) => String.fromCharCode(64 + Math.max(2, levers) + Number(id.slice(1)));

export class Game {
  save: SaveData = $state(emptySave());
  screen: 'start' | 'map' | 'play' | 'notes' = $state('start');
  /** il fumetto che spiega l'obiettivo sta sopra il banco */
  comic = $state(false);
  cur = $state(0);
  round = $state(0);
  phase: Phase = $state('try');
  levers: Bit[] = $state([0]);
  parts: Part[] = $state([]);
  wires: Wire[] = $state([]);
  /** risultato visto per ogni riga già provata; null = la macchina non si decide */
  seen: Record<string, number | null> = $state({});
  /** nelle macchine che ricordano: com'è rimasto ogni pezzo dopo l'ultima mossa */
  private memory: Record<string, Bit> = $state.raw({});
  /** quello che la macchina ha fatto in ogni scena delle storie già provate, un bit per lampada */
  private told: Verdict[][] = $state.raw([]);
  /** la storia che si sta recitando, e a che scena è arrivata (-1 = sta per cominciare) */
  telling: { story: number; scene: number } | null = $state.raw(null);
  /** le ultime mosse di chi gioca, dove non ci sono storie */
  private diary: { levers: Bit[]; out: number | null }[] = $state.raw([]);
  /** l'orologio del banco, dove la macchina vive nel tempo */
  private clock: ReturnType<typeof setInterval> | undefined;
  /** il gioco è in secondo piano: il tempo della macchina si ferma */
  asleep = false;
  /** quando è stato premuto un pulsante: un tocco veloce deve vedersi lo stesso */
  private pressed = 0;
  /** chiude subito il colpo di prima, se il pulsante non è ancora tornato su */
  private lift: (() => void) | null = null;
  /** che cosa c'era nella MEMORIA quando è arrivata la domanda */
  private found: Bit[] = [];
  /** le biglie scese da quando la macchina è partita, se lo sportello è aperto, e da quanti battiti è fermo */
  private poured = $state(0);
  private gate = { open: false, idle: 0 };
  /** quanti cassetti sono già suonati di fila */
  private played = $state(0);
  /** quanti cassetti si sono già ascoltati, di fila */
  get heard() { return this.played; }
  probes: string[] = $state([]);
  page: Page = $state('prove');
  note: Note | null = $state.raw(null);
  private said = 0;
  /** la macchina com'è adesso è già stata bocciata */
  private failed = $state(false);
  hint = $state('');
  /** l'indizio è già stato letto: resta a disposizione, ma non chiama più */
  private hinted = $state(false);
  busy = $state(false);
  selected: string | null = $state(null);
  pending: string | null = $state(null);
  tables = $state(false);
  /** scatole misteriose di fila */
  streak = $state(0);
  /** di fila, con poche prove */
  clean = $state(0);
  /** le prove tra cui scegliere quelle in cui la lampada si accende */
  cards: Card[] = $state([]);
  asking = $state(false);
  /** la corrente è staccata: torna quando si sceglie una prova */
  hidden = $state(false);
  private missed = false;
  /** caccia al guasto: finora solo pezzi rotti toccati, nessuno sano */
  private sharp = true;
  private lastFault = '';
  /** pezzi provati su questo banco, e banchi riusciti con il primo pezzo */
  private placed = 0;
  private firsts = new Set<number>();
  /** le macchine lasciate a metà: chi esce dal livello e ci torna le ritrova */
  private drafts = new Map<string, Circuit>();
  /** chi preme durante un collaudo vuole vedere subito come va a finire */
  private hurry = false;
  private skip = () => {};
  /** la storia andata storta nell'ultimo collaudo, e quelle già viste finire bene */
  private slip: number | null = null;
  private rehearsed = new Set<number>();
  /** l'interno della scatola, mentre è chiusa */
  private opened: Circuit | null = $state(null);
  inside = $state(false);
  bookOpen = $state(true);
  peeked = $state(false);
  truth: Gate = $state('AND');
  private past: Gate[] = [];
  /** domande guidate */
  question = $state(0);
  solved = $state(false);
  /** mosse fatte in questa domanda; in un esempio, a che punto si è arrivati */
  private moves = $state(0);
  /** tutti i fili, mentre uno è staccato per prova */
  private whole: Wire[] | null = $state(null);
  /** il pulsante che si preme da solo */
  auto: { id: string; ms: number } | null = $state(null);
  private timer: ReturnType<typeof setTimeout> | undefined;
  autoplay = true;
  /** passo passo */
  slow: { at: number; order: string[] } | null = $state(null);
  newStars: string[] = $state([]);

  private stamp = $state(0);
  private run = 0;
  private history: string[] = $state([]);
  private listeners: ((e: GameEvent) => void)[] = [];
  /** durata di ogni prova del collaudo */
  pace = 750;

  constructor(private persist = true, private random: () => number = Math.random) {
    if (persist) this.save = loadSave();
  }

  on(f: (e: GameEvent) => void) {
    this.listeners.push(f);
  }
  private emit(e: GameEvent) {
    for (const f of this.listeners) f(e);
  }
  private say(tone: Tone, text: string, move = '', low = this.counting) {
    this.note = { n: ++this.said, tone, text, move, low };
  }
  store() {
    if (this.persist) writeSave($state.snapshot(this.save) as SaveData);
  }

  // ---------- dove siamo ----------
  level: Level = $derived(LEVELS[this.cur]);
  def: Round | null = $derived(this.level.kind === 'build' ? this.level.rounds[this.round] : this.level.kind === 'explore' && this.round ? this.level.use! : null);
  /** Dopo l'esplorazione il pezzo si mette al lavoro: da lì in poi il banco si comporta come quelli da costruire. */
  mode: Level['kind'] = $derived(this.def ? 'build' : this.level.kind);
  leverCount: LeverCount = $derived(this.def ? this.def.levers : this.level.kind === 'explore' ? (twoLevers(this.level.gate) ? 2 : 1) : 2);
  /** le righe del quaderno: un modo di mettere le leve, oppure un posto della MEMORIA */
  rows = $derived(ROWS[this.def?.store ? 2 : this.leverCount]);
  free = $derived(this.level.kind === 'free');
  /** i pezzi si aggiungono, si spostano e si tolgono */
  loose = $derived(this.free || !!this.def?.loose);
  /** più posti da riempire con pezzi diversi: toccandone uno il pezzo torna nella cassetta */
  private swaps = $derived(this.phase === 'try' && this.parts.filter((p) => p.slot).length > 1 && !this.def?.tray?.some(turns));
  /** banco con tanti fili: sul telefono si allarga */
  wide = $derived(this.loose || !!this.def?.wide);
  /** il banco libero parte con una lampada sola; dalla seconda tappa conta */
  counting = $derived(this.free && this.round > 0);
  /** banchi con valori sui morsetti, palline sui fili e passo passo */
  detailed = $derived(this.free || (!!this.def && !this.def.plain));
  editable = $derived(!this.busy && !this.slow && ((this.free && this.phase !== 'ask') || (!!this.def?.editable && this.phase === 'try')));
  /** Esplorando il diodo, la seconda "leva" è il suo verso: si cambia toccandolo. */
  private byHand = $derived(this.mode === 'explore' && this.level.kind === 'explore' && this.level.gate === 'DIODO');
  circuit: Circuit = $derived({
    parts: this.byHand ? this.parts.map((p) => ({ ...p, turned: !this.levers[1] })) : this.parts,
    wires: this.wires,
    ...(this.def?.weak && { weak: true }),
  });
  /** la lampada non dipende solo dalle leve, ma anche da quello che è successo prima: un filo può tornare indietro */
  recalls = $derived(!!this.def?.stories || !!this.def?.memory);
  /** il tempo passa anche se nessuno tocca niente */
  alive = $derived(!!this.def?.beat);
  /** solo porte logiche, e il tempo: a ogni battito ognuna risponde a quello che ha ricevuto nel battito prima */
  private raw = $derived(this.alive && this.parts.every((p) => isGate(p.type)));
  /** che cosa c'è nella pagina delle prove */
  sheet: 'stories' | 'sums' | 'tune' | 'table' = $derived(this.def?.compose ? 'tune' : this.recalls && !this.def?.store ? 'stories' : this.def?.adds ? 'sums' : 'table');
  /** i cassetti con le note, da guardare o da riempire */
  drawers: number[] | null = $derived(this.parts.find((p) => p.type === 'CASSETTI')?.notes ?? null);
  /** il banco dei componenti veri */
  electric = $derived(isElectric(this.circuit));
  private many: Output[] | null = $derived(this.def?.lamps ?? null);
  lamps = $derived(this.many ? this.many.map((l) => l.id) : this.counting ? ['L1', 'L2'] : this.free ? ['L2'] : ['L']);
  inner = $derived(this.detailed && !this.def?.bare ? innerSources({ parts: this.parts, wires: this.whole ?? this.wires }) : []);
  canUndo = $derived(this.history.length > 0);

  stars(id: string) {
    const l = LEVELS[levelIndex(id)];
    return l.stars.map((_, i) => !!this.save.stars[id]?.[i]);
  }
  hasStar = (id: string, i: number) => !!this.save.stars[id]?.[i];
  // chi ha finito il tornello prima che arrivassero le pecorelle CAMBIA lo conosce già
  knows = (g: Piece) => g !== 'FILO' && (this.hasStar(LEVEL_OF[g], 0) || (g === 'CAMBIA' && this.hasStar('tornello', 0)) || this.here(g));
  /** Una macchina che è sul banco: mentre la si usa bisogna poter leggere che cosa fa. Gli altri pezzi invece si scoprono giocando. */
  here = (g: Piece) => isMachine(g) && this.parts.some((p) => p.type === g);
  hasTrick = (t: Trick) => this.hasStar(t.level, t.star);
  gateLevel = (g: Piece) => (g === 'FILO' ? 0 : levelIndex(LEVEL_OF[g]));

  /** Quanti banchi ha il livello: con l'oggetto o la seconda tappa sono due. */
  private rounds = $derived(this.level.kind === 'build' ? this.level.rounds.length : this.free || (this.level.kind === 'explore' && this.level.use) ? 2 : 1);
  private get lastRound() {
    return this.round === this.rounds - 1;
  }
  /** Una festa grande quanto quello che è finito. */
  private party() {
    this.emit(!this.lastRound ? 'win' : CHAPTERS.some((c) => c.to === this.cur + 1) ? 'chapter' : 'level');
  }

  /** Tra poco il pulsante si preme da solo; chi tocca il banco nel frattempo resta quanto vuole. */
  private later(id: string, ms: number) {
    this.stay();
    if (!this.autoplay) return;
    this.auto = { id, ms };
    this.timer = setTimeout(() => this.act(id), ms);
  }
  stay() {
    clearTimeout(this.timer);
    this.auto = null;
  }

  // ---------- il premio: una pagina nuova degli Appunti ----------
  /** il foglio del premio è aperto */
  prize = $state(false);
  /** la pagina da cui si aprono gli Appunti, e se ci si è arrivati dal premio: allora da lì si torna a giocare */
  noteAt = $state(0);
  onward = $state(false);
  /** Una pagina con il premio, o con un invito, resta nuova finché non la si apre: il premio aspetta anche chi la stella ce l'ha già. */
  isNew = (p: NotePage) => !!(p.prize || p.invite) && earned(p).every((l) => this.hasStar(...l)) && !this.save.read?.includes(p.id);
  /** Il premio di questo banco, appena è finito. Nei livelli «scopri» arriva in fondo, quando il pezzo ha già lavorato. */
  gift: NotePage | undefined = $derived.by(() => {
    if (this.phase !== 'ok') return;
    return PAGES.find((p) => {
      const [id, star] = earned(p).at(-1) ?? [];
      return p.prize && id === this.level.id && (this.level.kind === 'explore' || star === (this.def?.star ?? this.round)) && this.isNew(p);
    });
  });
  /** La pagina degli Appunti che racconta proprio questo banco: non è un premio, si può sempre rileggere. */
  lesson: NotePage | undefined = $derived.by(() => {
    if (this.phase !== 'ok') return;
    return PAGES.find((p) => p.invite && p.lock![0] === this.level.id && p.lock![1] === (this.def?.star ?? this.round) && this.hasStar(...p.lock!));
  });
  /** Il pulsante che porta avanti, quando il banco è finito. */
  onwardLabel = $derived(!this.lastRound ? 'Avanti' : this.cur === LEVELS.length - 1 ? 'Torna ai livelli' : CHAPTERS.some((c) => c.to === this.cur + 1) ? 'Capitolo dopo' : 'Livello dopo');
  openNotes(at = 0, onward = false) {
    this.leave();
    this.noteAt = at;
    this.onward = onward;
    this.screen = 'notes';
  }
  /** Le pagine che si hanno davanti non sono più nuove. */
  markRead(pages: NotePage[]) {
    const fresh = [...new Set(pages.filter(this.isNew).map((p) => p.id))];
    if (!fresh.length) return;
    this.save.read = [...(this.save.read ?? []), ...fresh];
    this.store();
  }
  /** Dal premio, o dalla sua pagina, si va avanti a giocare. */
  goOn() {
    if (this.lastRound && this.cur === LEVELS.length - 1) this.leave();
    else this.next();
  }

  private win(i: number) {
    const l = this.level;
    if (this.hasStar(l.id, i)) return;
    const s = l.stars.map((_, k) => this.save.stars[l.id]?.[k] ?? 0);
    s[i] = 1;
    this.save.stars[l.id] = s;
    this.newStars.push(l.stars[i]);
    this.store();
    this.emit('star');
  }

  // ---------- inizio di un livello ----------
  start(level: number, round = 0) {
    this.run++;
    this.stay();
    if (level !== this.cur || !round) this.firsts.clear();
    this.placed = 0;
    this.cur = level;
    this.round = round;
    this.save.level = level;
    this.phase = 'try';
    this.seen = {};
    this.memory = {};
    this.telling = this.slip = null;
    this.rehearsed.clear();
    this.diary = [];
    this.zero();
    this.probes = [];
    this.page = 'prove';
    this.note = null;
    this.hint = '';
    this.busy = this.inside = this.solved = this.peeked = this.failed = this.hinted = false;
    this.bookOpen = true;
    this.selected = this.pending = null;
    this.streak = this.clean = this.question = 0;
    this.asking = this.hidden = false;
    this.cards = [];
    this.whole = this.opened = null;
    this.sharp = true;
    this.slow = null;
    this.history = [];
    this.newStars = [];
    this.prize = false;
    this.stamp++;
    const l = LEVELS[level];
    if (l.kind === 'mystery') this.newMystery();
    else if (l.kind === 'free') {
      this.levers = [0, 0];
      this.parts = $state.snapshot(this.save.bench.parts) as Part[];
      this.wires = $state.snapshot(this.save.bench.wires) as Wire[];
      // la prima tappa si salta se è già riuscita, o se sul banco c'è una macchina più avanti
      if (this.hasStar(l.id, 0) || this.wires.some((w) => w.to === 'L1')) this.round = 1;
    } else if (this.def) {
      const r = this.def;
      this.levers = Array<Bit>(r.levers).fill(0);
      const { parts, wires } = this.drafts.get(this.desk) ?? this.asGiven(r);
      this.parts = parts;
      this.wires = wires;
      this.probes = [...(r.probes ?? [])];
      if (r.faults) this.breakOne(r.faults);
      this.blank();
    } else if (l.kind === 'explore') {
      const two = twoLevers(l.gate);
      this.levers = two ? [0, 0] : [0];
      this.parts = l.gate === 'FILO' ? [] : [{ id: 'p1', type: l.gate, x: 0.5, y: 0.5 }];
      this.wires = l.gate === 'FILO' ? [] : [{ from: 'A', to: 'p1:0' }, ...(two && l.gate !== 'DIODO' ? [{ from: 'B', to: 'p1:1' }] : []), { from: 'p1', to: 'L' }];
    }
    // chi ha già la stella l'obiettivo lo conosce: il fumetto si riapre dalla scheda
    this.comic = !!this.def?.comic && !this.hasStar(l.id, this.def.star);
    this.screen = 'play';
    this.look();
    this.wind();
    // qui non c'è una tabella da riempire: si comincia subito dalle domande
    if (this.def?.quiz && (this.recalls || this.def.tally || isExample(this.def))) {
      this.phase = 'quiz';
      this.askQuestion(0);
    }
  }

  /** Il banco come lo si trova la prima volta. */
  private asGiven(r: Round): Circuit {
    return {
      parts: r.parts.map(([type, x, y, turned], i) => ({ id: 'p' + (i + 1), type, x, y, slot: !type || type === 'FILO', ...(turned && { turned }), ...(type === 'CASSETTI' && { notes: [...((r.compose && this.save.tune) || r.notes!)] }) })),
      wires: r.wires.map(([from, to]) => ({ from, to })),
    };
  }
  /** Il banco è ancora come lo si è trovato. */
  private get untouched() {
    const key = (c: Circuit) => JSON.stringify([c.parts.map((p) => [p.type, !!p.turned, p.x, p.y]), c.wires.map((w) => w.from + '>' + w.to)]);
    return key(this.asGiven(this.def!)) === key({ parts: this.parts, wires: this.wires });
  }
  /** Tutto il livello da capo, dalla prima prova. Le stelle prese restano. */
  restartLevel() {
    for (const k of [...this.drafts.keys()]) if (k.startsWith(this.cur + '/')) this.drafts.delete(k);
    this.start(this.cur);
    if (this.free && this.parts.length) this.act('clear'); // la macchina di chi gioca si può riavere con «Annulla»
  }
  private get desk() {
    return `${this.cur}/${this.round}`;
  }

  /** Un guasto a caso, mai lo stesso due volte di seguito. All'inizio non si vede: per trovarlo bisogna muovere le leve. */
  private breakOne(list: [number, Bit, (0 | 1)?][]) {
    const bag = list.filter((f) => `${this.cur}/${this.round}/${f}` !== this.lastFault);
    const f = bag[Math.floor(this.random() * bag.length)];
    this.lastFault = `${this.cur}/${this.round}/${f}`;
    Object.assign(this.parts[f[0]], { stuck: f[1], leg: f[2] ?? 0 });
    for (const r of this.rows) {
      this.levers = [...r];
      const { does, should } = this.readings(this.parts[f[0]]);
      if (does === should) break;
    }
  }

  private newMystery() {
    // mai la stessa scatola tre volte di seguito
    const bag = MYSTERY.filter((g) => !(this.past.length === 2 && this.past.every((p) => p === g)));
    this.truth = bag[Math.floor(this.random() * bag.length)];
    this.past = [...this.past, this.truth].slice(-2);
    const u: Bit = this.random() < 0.5 ? 1 : 0;
    this.levers = [u, u];
    this.seen = {};
    this.phase = 'try';
    this.note = null;
    this.parts = [{ id: 'p1', type: null, box: true, x: 0.5, y: 0.5 }];
    this.wires = [{ from: 'A', to: 'p1:0' }, { from: 'B', to: 'p1:1' }, { from: 'p1', to: 'L' }];
    this.stamp++;
  }

  // ---------- comportamento ----------
  /** Quello che fa davvero la macchina con queste leve. */
  result(l: Bit[]): number | null {
    const lv = this.level;
    if (this.mode === 'explore' && lv.kind === 'explore') return explored(lv.gate, l[0], l[1] ?? 0);
    if (lv.kind === 'mystery') return GATES[this.truth].f(l[0], l[1]);
    if (this.recalls) {
      const run = this.react(l);
      return run.stable ? this.lamps.reduce((n, id, i) => n + (read(this.circuit, run.values, id)! << i), 0) : null;
    }
    const o = outputs(this.circuit, l, this.lamps);
    return o && o.reduce((n: number, x, i) => n + (x << i), 0); // con più lampade, un bit ciascuna
  }
  /** Quello che dovrebbe fare, se c'è una richiesta. */
  wanted(l: Bit[]): number | null {
    if (this.free) return this.counting ? l[0] + l[1] : l[0] & l[1];
    const w = this.def?.want, row = this.rows.findIndex((r) => rowKey(r) === rowKey(l));
    if (this.many) return this.many.reduce((n, o, i) => n + ((o.want?.[row] ?? 0) << i), 0);
    if (!w) return null;
    return Array.isArray(w) ? w[row] : GATES[w].f(l[0], l[1] ?? 0);
  }
  /** Il numero che fanno le lampade accese, dove ognuna ha un valore; altrimenti il risultato com'è. */
  private sum(o: number | null) {
    const w = this.def?.tally?.weights;
    return w && o !== null ? w.reduce((n, x, i) => n + (o >> i & 1 ? x : 0), 0) : o;
  }
  private fits = (o: number | null | undefined, w: number | null) => o !== undefined && this.sum(o) === this.sum(w);
  private get hasGoal() {
    return this.free || (this.def?.tally ? !!this.def.tally.want : !!this.many) || !!this.def?.want || !!this.def?.stories;
  }
  /** I pezzi ci sono tutti e, sul banco dei componenti, lavorano tutti. */
  private get complete() {
    return this.parts.every((p) => p.type) && (!this.electric || allWired(this.circuit));
  }

  private look() {
    if (this.recalls) {
      this.settle();
      return this.store();
    }
    if (this.phase === 'ask' || this.whole) return;
    if (this.slow) this.slow.at = 0;
    this.seen[rowKey(this.levers)] = this.result(this.levers);
    const full = this.rows.every((r) => rowKey(r) in this.seen);
    if (full && !this.slow && !this.busy && this.phase === 'try') {
      if (this.mode === 'explore') {
        this.phase = 'full';
        this.win(0);
        const l = this.level as ExploreLevel;
        // il quaderno è pieno: chi non tocca niente passa alla domanda
        this.later('close', 1500 + reading(l.full)); // prima si vede la stella
        this.say('good', l.full, l.gate === 'FILO' ? 'Ora mettiti alla prova.' : isGate(l.gate) ? `Ora chiudi ${this.leverCount === 1 ? 'il ponte' : 'i ponti'} in una scatola.` : 'Ora scopri come si chiama.');
      } else if (this.def?.quiz) {
        if (this.def.starFull !== undefined) this.win(this.def.starFull);
        this.phase = 'quiz';
        const at = this.def.quiz[0].levers;
        // se la domanda sposta le leve, prima si guarda con calma l'ultima prova
        if (!at || same(rowKey(at), this.levers)) this.askQuestion(0);
        else {
          this.question = -1;
          this.solved = true;
          this.say('good', 'Quaderno pieno!');
          this.later('question', 2600);
        }
      } else if (this.hasGoal && !this.free && !this.def?.faults && this.complete && this.rows.every((r) => this.fits(this.seen[rowKey(r)], this.wanted(r)))) this.succeed();
    }
    this.store();
  }

  /** Che cosa fa la macchina con queste leve, partendo da com'è adesso. */
  private react(l: Bit[]): Run {
    return this.raw ? still(this.circuit, l, this.memory) : simulate(this.circuit, l, this.memory);
  }
  /** La macchina che ricorda risponde alle leve partendo da com'era rimasta. */
  private settle() {
    const { state, stable } = this.react(this.levers);
    this.memory = state;
    this.pour();
    this.jot(stable);
  }
  /** Le ultime mosse, dove non ci sono storie: una colonna ogni volta che cambia qualcosa. */
  private jot(stable = true) {
    if (!this.def?.memory || this.def.stories || this.def.store || this.def.compose) return;
    const out = stable ? this.result(this.levers) : null, last = this.diary.at(-1);
    if (!last || last.out !== out || rowKey(last.levers) !== rowKey(this.levers)) this.diary = [...this.diary, { levers: [...this.levers], out }].slice(-6);
  }
  /** Un battito: gli orologi cambiano, e il resto della macchina gli va dietro. */
  beat() {
    if (!this.alive) return;
    const was = this.drawer;
    this.memory = this.raw ? instant(this.circuit, this.levers, this.memory) : simulate(this.circuit, this.levers, this.memory, true).state;
    this.pour();
    this.jot();
    this.follow();
    if (!this.def!.compose || this.phase !== 'try') return;
    // la propria musica va ascoltata tutta, dal primo all'ultimo cassetto
    this.played = !this.levers[0] ? 0 : this.played + Number(this.drawer !== was);
    if (this.played >= 8 && this.filled >= 4) {
      this.succeed();
      this.store();
    }
  }
  /** L'orologio del banco gira da solo; quando si recita una storia i battiti li conta lei. */
  private wind() {
    clearInterval(this.clock);
    if (this.alive && this.autoplay) this.clock = setInterval(() => this.comic || this.telling || this.asleep || this.beat(), this.def!.beat);
  }
  /** Il cassetto aperto adesso. */
  private get drawer() {
    const p = this.parts.find((p) => p.type === 'CASSETTI'), v = p && this.react(this.levers).values;
    return v ? [0, 1, 2].reduce((n, k) => 2 * n + (v[`${p.id}:${k}`] ?? 0), 0) : 0;
  }
  /** In quanti cassetti c'è almeno una nota. */
  filled = $derived((this.drawers ?? []).filter(Boolean).length);
  /** Mette una nota in un cassetto, o la toglie: 4 la prima, 2 la seconda, 1 la terza. */
  setNote(step: number, note: number) {
    const p = this.parts.find((p) => p.type === 'CASSETTI');
    if (!p?.notes || !this.def?.compose || this.busy) return;
    p.notes[step] ^= note;
    this.save.tune = [...p.notes];
    this.note = null;
    this.emit(p.notes[step] & note ? ({ 4: 'do', 2: 're', 1: 'mi' } as const)[note]! : 'tap');
    this.look();
  }
  /** Ogni volta che lo sportello si apre scende una biglia. */
  private pour() {
    if (this.def?.object !== 'marbles') return;
    const open = this.result(this.levers) === 1;
    if (open && !this.gate.open) this.poured++;
    this.gate = { open, idle: open ? 0 : this.gate.idle + 1 };
  }
  private zero() {
    this.poured = this.played = 0;
    this.gate = { open: false, idle: 0 };
  }
  /** Leve giù e macchina a riposo: così comincia ogni storia. */
  private rest() {
    this.levers = this.levers.map(() => 0 as Bit);
    const c = this.circuit, wake = ([0, 1] as Bit[]).map((init) => simulate(c, this.levers, init));
    // certe macchine giuste, appena arriva la corrente, possono svegliarsi accese: si sceglie il risveglio con le lampade spente
    this.memory = (wake.find((r) => r.stable && this.lamps.every((id) => !read(c, r.values, id))) ?? wake[0]).state;
    this.zero();
  }
  /** Le storie da recitare per il collaudo: chi ha appena sbagliato rivede subito quella che non andava. */
  private get playlist() {
    const all = this.def!.stories!.map((_, i) => i);
    return this.slip === null ? all : [this.slip, ...all.filter((i) => i !== this.slip)];
  }
  private blank() {
    this.told = this.def?.stories?.map(() => []) ?? [];
  }
  /** Quello che deve fare la macchina in una scena, un bit per lampada. */
  private due = (s: Scene) => s.want.reduce((n: number, x, i) => n + (x << i), 0);
  /** Una storia è riuscita se è stata recitata fino in fondo, sempre giusta. */
  private right(i: number): boolean | null {
    const t = this.told[i] ?? [];
    if (t.some((v) => !v.ok)) return false;
    return t.length === this.def!.stories![i].scenes.length || null;
  }

  private succeed(note?: string) {
    this.phase = 'ok';
    this.hint = '';
    this.selected = this.pending = null;
    this.drafts.delete(this.desk);
    if (this.detailed) {
      this.probes = [...this.inner];
      this.page = 'prove';
    }
    if (this.level.kind === 'free') {
      if (this.counting) {
        this.win(1);
        if (this.parts.length <= 4) this.win(2);
        if (this.parts.every((p) => p.type === 'NAND')) this.win(3);
      } else this.win(0);
      this.say('good', this.counting ? 'Uno più uno fa due! Questa macchina l’hai costruita tu.' : this.level.first.done, this.forward());
    } else {
      this.win(this.def!.star);
      if (this.level.id === 'oggetti' && this.placed === 1 && this.firsts.add(this.round).size === this.rounds) this.win(4);
      this.say('good', note ?? this.def!.done ?? ['Funziona! Tutte le prove sono giuste.', 'Ce l’hai fatta! Il quaderno torna tutto.', 'Perfetto, fa proprio quello che serve.'][(this.cur + this.round) % 3], this.forward());
    }
    this.party();
  }
  /** La mossa che porta avanti, detta con il pulsante che si vede. */
  private forward() {
    const label = this.buttons().find((a) => a.main)?.label ?? '';
    const go = { Avanti: 'Vai avanti', Rimontala: 'Ora rimontala', 'Ora tocca a te': 'Adesso completala tu', 'Livello dopo': 'Vai al livello dopo', 'Capitolo dopo': 'Vai al capitolo dopo', 'Mettilo al lavoro': 'Ora mettilo al lavoro', 'Apri il premio': 'C’è un premio per te: aprilo' }[label];
    return go ? go + (this.def?.inside ? ', oppure chiudi la scatola e riprovala.' : '.') : '';
  }

  // ---------- gesti del giocatore ----------
  flip(i: number) {
    if (this.button(i)) {
      this.press(i);
      return this.release(i);
    }
    if (i < this.levers.length) this.setRow(this.levers.map((x, k) => (k === i ? 1 - x : x)) as Bit[]);
  }
  private button = (i: number) => !!this.def?.buttons?.includes(i);
  /** Il dito è arrivato: una leva si muove, un pulsante resta giù finché non lo si lascia. */
  press(i: number) {
    if (!this.button(i)) return this.flip(i);
    this.lift?.(); // il colpo di prima si chiude subito: chi batte veloce non deve perderne nessuno
    if (this.busy || this.levers[i]) return;
    this.pressed = performance.now();
    if (this.gate.idle > 3) this.poured = 0; // le biglie di prima sono già in tasca
    this.setRow(this.levers.map((x, k) => (k === i ? 1 : x)) as Bit[]);
  }
  release(i: number) {
    if (!this.button(i) || !this.levers[i]) return;
    const run = this.run, up = () => {
      clearTimeout(late);
      this.lift = null;
      if (run === this.run && !this.busy && this.levers[i]) this.setRow(this.levers.map((x, k) => (k === i ? 0 : x)) as Bit[]);
    };
    const wait = this.pace * 0.3 - (performance.now() - this.pressed);
    let late: ReturnType<typeof setTimeout> | undefined;
    if (wait <= 0) return up();
    this.lift = up;
    late = setTimeout(up, wait);
  }
  setRow(row: Bit[]) {
    if (this.busy) return;
    this.stay();
    const up = this.levers.some((x, i) => x && !row[i] && this.button(i)), was = this.cells;
    this.levers = [...row, ...this.levers.slice(row.length)]; // nel quaderno della MEMORIA una riga dice solo quale posto
    if (!up) this.emit('lever');
    const q = this.quiz;
    // muovere le leve non basta per spiare; dopo un errore, invece, si può curiosare
    if (this.asking) return void (this.hidden = !this.missed);
    if (this.phase === 'try' || (this.phase === 'quiz' && !this.solved)) this.note = null;
    this.steady();
    this.look();
    this.comment();
    this.follow();
    if (q?.do === 'both' && !this.solved && ++this.moves >= (q.moves ?? 2)) this.solve(q);
    if (q?.do === 'store' && !this.solved && up) same(rowKey(q.cells), this.cells) ? this.solve(q) : this.wrote(q, was);
    if (q?.do === 'count' && !this.solved && this.sum(this.result(this.levers)) === q.count) this.solve(q);
  }

  /** Nell'esempio si guarda una situazione dopo l'altra: questa è quella che tocca? */
  private follow() {
    const q = this.quiz;
    if (q?.do !== 'watch' || this.solved) return;
    const [levers, out] = q.steps[this.moves];
    if (same(levers, this.levers) && this.sum(this.result(this.levers)) === out && ++this.moves === q.steps.length) this.solve(q);
  }

  /** Una finestra scritta, e il disegno non è ancora quello giusto: si dice che cosa è successo, e come si rimedia. */
  private wrote(q: { cells: Bit[]; copy?: boolean }, was: Bit[]) {
    const k = 2 * this.levers[0] + this.levers[1], now = this.cells[k], dark = (v: Bit) => (v ? 'accesa' : 'buia'), fix = (v: Bit) => (v ? 'alza C' : 'abbassa C') + ' e premi D.';
    const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
    /** in basso: di sopra coprirebbe proprio la leva da muovere */
    const say = (tone: Note['tone'], text: string, move = '') => this.say(tone, text, move, true);
    if (now !== q.cells[k]) {
      if (now === was[k]) return say('info', `La finestra ${PLACES[k]} è ancora ${dark(now)}.`, cap(fix(q.cells[k])));
      say('bad', `La finestra ${PLACES[k]} ${now ? 'non doveva accendersi' : 'doveva restare accesa'}.`, cap(fix(q.cells[k])));
      return this.emit('wrong');
    }
    // una finestra giusta rovinata prima: da sola non torna a posto, e chi gioca può non essersene accorto
    const spoiled = this.cells.findIndex((v, i) => v !== q.cells[i] && this.found[i] === q.cells[i]);
    if (spoiled >= 0) return say('info', `Questa è giusta. Ma la finestra ${PLACES[spoiled]} ${this.cells[spoiled] ? 'non doveva accendersi' : 'doveva restare accesa'}.`, `Sceglila con A e B, ${fix(q.cells[spoiled])}`);
    if (q.copy) return say('calm', 'Questa finestra è giusta. Guarda le altre nel quaderno.');
    if (now !== was[k]) return say('calm', `La finestra ${PLACES[k]} adesso è a posto.`);
    say('info', `Hai scritto ${now ? 'luce' : 'buio'} nella finestra ${PLACES[k]}, ma lo era già.`, 'Scegli la finestra con A e B, e la luce con C.');
  }

  /** Sul banco di «Uno più uno» ogni prova ha il suo commento, finché non arrivano i cartellini: da lì in poi lo dicono loro. */
  private comment() {
    if (!this.free || this.phase !== 'try' || this.slow || !this.parts.length || !this.wires.length) return;
    const o = this.result(this.levers), w = this.wanted(this.levers)!;
    if (o === null) return this.say('calm', 'Un filo torna indietro e la macchina non riesce a decidersi.');
    if (!this.counting) this.say('calm', o === w ? 'Con queste leve è giusto. E con le altre?' : `Con queste leve la lampada deve stare ${lit(w)}.`);
  }

  /** Appena qualcosa cambia, dell'indizio resta la parte che vale sempre. */
  private steady() {
    const l = this.level;
    if (this.hint) this.hint = this.def?.hint ?? (l.kind !== 'free' ? '' : this.counting ? l.hint : l.first.hint);
  }

  private remember() {
    this.history.push(JSON.stringify({ parts: this.parts, wires: this.wires }));
    if (this.history.length > 60) this.history.shift();
  }
  private edited() {
    this.phase = 'try';
    this.seen = {};
    this.blank();
    this.note = null;
    this.steady();
    this.failed = false;
    this.selected = this.pending = null;
    const ids = new Set(this.parts.map((p) => p.id));
    this.probes = this.probes.filter((p) => ids.has(p));
    this.keep();
    if (this.alive || isTimed(this.circuit)) {
      // con un filo in più o in meno la macchina riparte da zero: i conti di prima non dicono più niente
      this.memory = {};
      this.zero();
    }
    this.look();
  }
  /** Quello che c'è adesso nei posti della MEMORIA. */
  private cells: Bit[] = $derived.by(() => {
    const p = this.def?.store && this.parts.find((p) => p.type === 'MEMORIA');
    return p ? cellsOf(p.id, this.memory) : [];
  });

  /** Il banco libero va nel salvataggio, gli altri si ricordano finché il gioco è aperto. */
  private keep() {
    const now = { parts: $state.snapshot(this.parts) as Part[], wires: $state.snapshot(this.wires) as Wire[] };
    if (this.free) this.save.bench = now;
    else if (this.def?.editable) this.drafts.set(this.desk, now);
  }

  connect(a: string, b: string) {
    if (!this.editable || isOutput(a) === isOutput(b)) return;
    const [from, to] = isOutput(a) ? [a, b] : [b, a];
    if (this.wires.some((w) => w.from === from && w.to === to)) return void (this.pending = null);
    this.remember();
    // con i componenti veri due fili possono incontrarsi sullo stesso morsetto; agli ingressi delle porte logiche no
    const meet = this.electric && !isLogic(this.parts.find((p) => p.id === partOf(to))?.type);
    this.wires = [...this.wires.filter((w) => meet || w.to !== to), { from, to }];
    this.emit('connect');
    this.edited();
  }
  /** Il filo si indica con «da>a». */
  disconnect(id: string) {
    if (!this.editable || !this.wires.some((w) => wireId(w) === id)) return;
    this.remember();
    this.wires = this.wires.filter((w) => wireId(w) !== id);
    this.emit('cut');
    this.edited();
  }
  /** Tocco su un morsetto: due tocchi collegano, come alternativa al trascinamento. */
  tapPin(t: string) {
    if (!this.editable) return;
    this.selected = null;
    if (this.pending && this.pending !== t && isOutput(this.pending) !== isOutput(t)) return this.connect(this.pending, t);
    this.pending = this.pending === t ? null : t;
    this.note = null;
    this.emit('tap');
  }
  select(id: string | null) {
    this.pending = null;
    this.selected = this.selected === id ? null : id;
  }
  removeSelected() {
    if (!this.selected) return;
    if (this.selected[0] === 'p') this.removePart(this.selected);
    else this.disconnect(this.selected.slice(1));
  }

  /** Un pezzo scelto dalla cassetta: riempie il posto vuoto, oppure va sul banco libero. */
  place(type: Piece, at?: { x: number; y: number }) {
    if (this.busy || this.slow) return;
    if (this.level.kind === 'mystery') return isGate(type) ? this.guess(type) : undefined;
    if (this.quiz?.do === 'twin') return isGate(type) ? void this.compare(type) : undefined;
    if (this.loose) {
      if (!this.editable) return;
      this.remember();
      const n = Math.max(0, ...this.parts.map((p) => Number(p.id.slice(1)))) + 1;
      this.parts.push({ id: 'p' + n, type, ...(at ?? this.freeSpot()) });
    } else {
      if (this.phase !== 'try') return;
      const slots = this.parts.filter((p) => p.slot), empty = slots.filter((p) => !p.type || p.type === 'FILO');
      const far = (p: Part) => Math.hypot(p.x - at!.x, p.y - at!.y);
      const slot = at ? slots.reduce((a, b) => (far(b) < far(a) ? b : a)) : (empty[0] ?? slots[0]);
      if (!slot || slot.type === type) return;
      slot.type = type;
      this.placed++;
      // il primo diodo arriva al contrario: così si scopre che va girato
      if (turns(type)) slot.turned = empty.length === slots.length;
    }
    this.emit('place');
    this.edited();
  }
  /** Un pezzo toccato: se ha la freccia si gira, se c'è un guasto da trovare è una risposta. */
  tapPart(id: string) {
    const p = this.parts.find((p) => p.id === id);
    if (!p || this.busy || this.slow) return;
    if (this.byHand) return this.flip(1);
    if (this.phase !== 'try') return;
    if (this.def?.faults) return this.accuse(p);
    if (this.swaps && p.slot && p.type) {
      p.type = null;
      this.emit('remove');
      return this.edited();
    }
    if (!turns(p.type)) return;
    this.remember();
    p.turned = !p.turned;
    this.emit('turn');
    this.edited();
  }
  /** Che cosa riceve un pezzo con queste leve, che cosa fa e che cosa dovrebbe fare. */
  private readings(p: Part) {
    const v = simulate(this.circuit, this.levers).values;
    const a = read(this.circuit, v, p.id + ':0') as Bit, b = read(this.circuit, v, p.id + ':1') as Bit;
    // il PIÙ risponde con un numero: l'uscita con due puntini vale due
    const sum = (x: Bit[]) => (x.length > 1 ? 2 * x[0] + x[1] : x[0]);
    return { a, b, does: sum(outsOf(p).map((id) => v[id] as Bit)), should: sum(answers(p.type as Gate | Machine, a, b)) };
  }
  /** Il pezzo è rotto davvero, ma con le leve messe così si vede? */
  private accuse(p: Part) {
    this.stay();
    this.hint = this.def!.hint!;
    const type = nameOf(p.type!), { a, b, does, should } = this.readings(p), counts = p.type === 'PIU';
    const gets = inputsOf(p.type!) === 1 ? `${a}` : `${a} e ${b}`;
    if (does === should) {
      if (p.stuck === undefined) this.sharp = false;
      this.say('bad', `Con queste leve il pezzo ${type} non sbaglia: riceve ${gets} e ${counts ? 'conta' : 'fa'} ${does}, come deve.`, 'Cambia le leve, o guarda un altro pezzo.', p.y < 0.4);
      return this.emit('wrong');
    }
    p.stuck = undefined;
    p.rev = (p.rev ?? 0) + 1;
    this.seen = {};
    for (const r of this.rows) this.seen[rowKey(r)] = this.result(r);
    if (this.sharp && this.level.id === 'guasto') this.win(3);
    this.emit('place');
    this.succeed(`Trovato! Il pezzo ${type} riceve ${gets} e ${counts ? 'contava' : 'faceva'} ${does}. Doveva ${counts ? 'contare' : 'fare'} ${should}. Ora ce n’è uno nuovo.`);
    this.store();
  }
  private freeSpot() {
    // prima due pezzi a sinistra, uno in mezzo, due a destra; poi le file si riempiono sfalsate, così i fili passano in mezzo
    const spots = [[0, 0.1], [0, 0.9], [0.5, 0.5], [1, 0.1], [1, 0.9], [0, 0.36], [0.5, 0.23], [0, 0.64], [0.5, 0.77], [1, 0.36], [1, 0.64]].map(([x, y]) => ({ x, y }));
    const wide = this.parts.length < 4 ? 0.55 : 0.4; // da cinque in su i pezzi sono più piccoli: ce ne stanno tre in fila
    const clear = spots.find((s) => this.parts.every((p) => Math.abs(p.x - s.x) > wide || Math.abs(p.y - s.y) > 0.24));
    if (clear) return clear;
    const room = (s: { x: number; y: number }) => Math.min(...this.parts.map((p) => Math.hypot((p.x - s.x) * 5, (p.y - s.y) * 6)));
    return spots.reduce((a, b) => (room(b) > room(a) ? b : a));
  }
  movePart(id: string, x: number, y: number) {
    const p = this.parts.find((p) => p.id === id);
    if (!p || !this.loose) return;
    p.x = x;
    p.y = y;
    this.keep();
    this.store();
  }
  /** Il banco ha fatto posto a pezzi che si coprivano: non è una mossa di chi gioca, quindi Annulla non la vede. */
  spread(at: Map<string, { x: number; y: number }>) {
    if (!this.loose) return;
    for (const p of this.parts) Object.assign(p, at.get(p.id));
    this.keep();
    this.store();
  }
  /** «Riordina»: i pezzi cambiano posto, i collegamenti no, quindi le prove già fatte valgono ancora. */
  arrange(at: Map<string, { x: number; y: number }>) {
    if (!this.loose || !this.editable) return;
    this.selected = this.pending = null;
    if (!this.parts.some((p) => at.has(p.id) && Math.hypot(at.get(p.id)!.x - p.x, at.get(p.id)!.y - p.y) > 0.02)) return this.say('calm', 'I pezzi sono già in ordine.');
    this.remember();
    for (const p of this.parts) Object.assign(p, at.get(p.id));
    this.emit('place');
    this.keep();
    this.store();
  }
  removePart(id: string) {
    if (!this.loose || !this.editable) return;
    this.remember();
    this.parts = this.parts.filter((p) => p.id !== id);
    this.wires = this.wires.filter((w) => w.from !== id && partOf(w.to) !== id);
    this.emit('remove');
    this.edited();
  }
  undo() {
    if (this.busy || !this.editable) return;
    const h = this.history.pop();
    if (!h) return;
    const c = JSON.parse(h) as Circuit, what = (c: Circuit) => JSON.stringify([c.parts.map((p) => [p.id, p.type, p.turned]), c.wires]);
    const moved = what(c) === what(this); // cambia solo il posto dei pezzi: la macchina è la stessa
    this.parts = c.parts;
    this.wires = c.wires;
    this.emit('cut');
    if (!moved) return this.edited();
    this.selected = this.pending = null;
    this.keep();
    this.store();
  }

  probe(id: string) {
    if (this.busy || this.slow || !this.inner.includes(id)) return;
    const q = this.quiz;
    if (q && !this.solved && (q.do === 'touch' || q.do === 'cut')) return this.touch(id);
    this.probes = this.probes.includes(id) ? this.probes.filter((p) => p !== id) : [...this.probes, id];
    this.page = 'prove';
    this.emit('probe');
    this.checkProbe();
  }

  // ---------- domande guidate ----------
  private get quiz(): Question | undefined {
    return this.phase === 'quiz' ? this.def?.quiz?.[this.question] : undefined;
  }
  private askQuestion(i: number) {
    this.question = i;
    this.solved = this.asking = this.hidden = false;
    this.cards = [];
    this.note = null;
    this.selected = null;
    this.moves = 0;
    this.wires = this.whole ?? this.wires;
    this.whole = null;
    this.setTwin(false);
    const q = this.quiz;
    if (!q) {
      this.phase = 'ok';
      this.win(this.def!.star);
      this.say('good', this.def!.trick!, this.forward());
      if (TRICKS.some((t) => t.level === this.level.id && t.star === this.def!.star)) this.page = 'trucchi';
      return this.party();
    }
    if (q.levers) this.levers = [...q.levers];
    if (this.recalls) this.settle();
    this.found = this.cells;
    if (q.do === 'twin') this.setTwin(null);
    if (q.do === 'cards' || q.do === 'count' && q.cards) this.deal(q.cards!);
    this.checkProbe();
  }
  private solve(q: Question) {
    this.solved = true;
    this.say('good', q.right);
    this.emit('right');
    this.later('question', reading(q.right));
    this.store();
  }
  private checkProbe() {
    const q = this.quiz;
    if (q?.do === 'probe' && !this.solved && this.probes.includes(q.wire)) this.solve(q);
  }
  /** Un filo di mezzo toccato come risposta. */
  touch(from: string) {
    const q = this.quiz;
    if (!q || this.solved || this.busy || this.slow || (q.do !== 'touch' && q.do !== 'cut')) return;
    if (rowKey(this.levers) !== rowKey(q.levers!)) {
      this.levers = [...q.levers!];
      if (this.recalls) this.settle();
      this.say('info', 'Ho rimesso le leve al loro posto.', 'Adesso tocca il filo.');
      return this.emit('lever');
    }
    if (!this.inner.includes(from)) {
      this.say('info', 'Quello è l’ultimo filo.', 'Tocca uno di quelli con la pallina.');
      return this.emit('tap');
    }
    if (q.do === 'cut') {
      this.whole = this.wires;
      this.wires = this.wires.filter((w) => w.from !== from || isLamp(w.to));
      if (this.recalls) this.settle();
      this.emit('cut');
      return this.solve(q);
    }
    if (from === q.wire) return this.solve(q);
    this.selected = 'w' + wireId(this.wires.find((w) => w.from === from)!); // il filo acceso si illumina: di lì la corrente passa
    this.say('bad', q.wrong!, '', this.parts.find((p) => p.id === from)!.y < 0.4);
    this.emit('wrong');
  }

  /** Il pezzo di confronto: false lo toglie, null lascia il posto vuoto. */
  private setTwin(type: Gate | null | false) {
    const parts = this.parts.filter((p) => p.id !== TWIN), wires = this.wires.filter((w) => w.from !== TWIN && partOf(w.to) !== TWIN);
    if (type === false) {
      if (parts.length !== this.parts.length) [this.parts, this.wires] = [parts, wires];
      return;
    }
    const inputs = type ? GATES[type].inputs : this.leverCount;
    this.parts = [...parts, { id: TWIN, type, x: 0.5, y: 1, slot: true }];
    this.wires = [...wires, ...[0, 1].slice(0, inputs).map((n) => ({ from: this.leverCount === 1 ? 'A' : LEVERS[n], to: `${TWIN}:${n}` })), { from: TWIN, to: TWIN_LAMP }];
  }
  twin = $derived(this.parts.some((p) => p.id === TWIN));
  /** Le stesse leve muovono la macchina e il pezzo messo accanto: le lampade vanno sempre insieme? */
  private async compare(type: Gate) {
    const q = this.quiz;
    if (q?.do !== 'twin' || this.solved) return;
    this.busy = true;
    this.hurry = false;
    const me = ++this.run;
    this.setTwin(type);
    this.emit('place');
    this.say('calm', `Provo tutte le leve con ${type} accanto…`);
    await this.pause(0.8);
    for (const r of this.rows) {
      if (me !== this.run) return;
      this.levers = [...r];
      this.emit('lever');
      await this.pause(1);
      if (me !== this.run) return;
      if (this.result(r) !== outputs(this.circuit, r, [TWIN_LAMP])![0]) {
        this.say('bad', `Con ${this.describe(r)} una lampada è accesa e l’altra no. ${type} non è uguale.`, 'Prova un altro pezzo.');
        this.emit('wrong');
        await this.pause(1.6);
        if (me !== this.run) return;
        this.busy = false;
        return this.setTwin(null);
      }
    }
    this.busy = false;
    this.solve(q);
  }
  private pause(k: number) {
    return new Promise<void>((f) => {
      const t = setTimeout(f, this.pace * k * (this.hurry ? 0.2 : 1));
      this.skip = () => {
        clearTimeout(t);
        f();
      };
    });
  }

  // ---------- previsioni ----------
  /** La scatola è chiusa e la corrente staccata: in quali prove si accenderà la lampada? */
  private ask() {
    const l = this.level as ExploreLevel, naming = this.phase === 'full' && !!l.named;
    this.phase = 'ask';
    this.inside = this.bookOpen = this.peeked = false;
    this.note = null;
    if (this.leverCount === 1) this.levers = [0]; // con il ponte alzato non si vede la risposta
    if (this.level.kind === 'explore' && !isGate(this.level.gate)) this.levers = this.levers.map(() => 0 as Bit);
    this.deal((l.ask?.rows ?? this.rows).map((levers) => ({ levers })));
    if (naming) {
      this.emit('box');
      this.say('info', l.named!);
    }
  }
  private deal(cards: { levers: Bit[]; wire?: Bit }[]) {
    this.cards = cards.map((c) => ({ ...c, out: null, at: this.random() })).sort((a, b) => a.at - b.at);
    this.asking = this.hidden = true;
    this.missed = false;
    this.emit('off');
  }
  /** Nella domanda si parla del ponte mosso dalla corrente, e non della lampada. */
  about: 'ponte' | 'lampada' = $derived(this.level.kind === 'explore' && !this.round && this.level.ask?.bridge ? 'ponte' : 'lampada');
  /** La prova è una di quelle giuste? */
  answer = (l: Bit[]) => (this.quiz?.do === 'count' ? Number(this.sum(this.result(l)) === this.quiz.count) : this.about === 'ponte' ? l[1] : this.result(l)) as Bit;
  /** Si tocca una prova e la macchina la fa davvero: le leve si muovono e la lampada risponde. */
  choose(i: number) {
    const c = this.cards[i], q = this.quiz;
    if (!c || this.busy || this.slow) return;
    this.stay();
    const again = c.out !== null || !this.asking;
    this.levers = [...c.levers];
    this.hidden = false;
    c.out = this.answer(c.levers);
    if (this.def?.tally) {
      c.count = this.sum(this.result(c.levers))!;
      this.look();
    }
    this.emit('lever');
    if (again) return;
    if (!c.out) {
      this.missed = true;
      this.inside = !q; // la scatola si apre e si vede dove si ferma la corrente
      if (q) this.say('bad', q.wrong ?? `Qui fa ${c.count}.`, q.wrong ? '' : 'Tocca un’altra prova.');
      else if (this.about === 'ponte') this.say('bad', 'Qui il ponte senza mani resta staccato. Guarda il filo che lo muove: arriva corrente?', 'Poi tocca un’altra prova.');
      else this.say('bad', `Qui resta spenta. Guarda ${this.byHand ? 'la strada' : this.leverCount === 1 ? 'il ponte' : 'i ponti'}: dove si ferma la corrente?`, 'Poi tocca un’altra prova.');
      return this.emit('wrong');
    }
    if (this.cards.some((k) => k.out === null && this.answer(k.levers))) {
      this.say('good', `Sì, si ${this.about === 'ponte' ? 'unisce' : 'accende'}! Ma non è l’unica prova giusta.`, 'Cercane un’altra.');
      return this.emit('right');
    }
    this.asking = false;
    for (const k of this.cards) {
      k.out = this.answer(k.levers);
      if (this.def?.tally) k.count = this.sum(this.result(k.levers))!;
    }
    if (q) return this.solve(q);
    this.win(1);
    if (!this.missed && !this.peeked) this.win(2);
    this.inside = false;
    this.bookOpen = true;
    this.say('good', (this.level as ExploreLevel).found, this.forward());
    this.emit('earn');
    this.party();
  }

  // ---------- scatola misteriosa ----------
  /** La risposta vale solo se le prove fatte escludono gli altri pezzi. */
  private guess(g: Gate) {
    if (this.phase !== 'try') return;
    const tried = this.rows.filter((r) => rowKey(r) in this.seen);
    const fits = (x: Gate) => tried.every((r) => GATES[x].f(r[0], r[1]) === this.seen[rowKey(r)]);
    if (!fits(g)) {
      const r = tried.find((r) => GATES[g].f(r[0], r[1]) !== this.seen[rowKey(r)])!;
      this.streak = this.clean = 0;
      this.say('bad', `Non può essere ${g}: con ${this.describe(r)} la lampada sarebbe ${lit(GATES[g].f(r[0], r[1]))}. Qui invece è ${lit(this.seen[rowKey(r)]!)}.`, 'Prova un altro pezzo.');
      return this.emit('wrong');
    }
    const others = MYSTERY.filter((x) => x !== g && fits(x));
    if (others.length) {
      this.say('info', `Potrebbe essere. Ma finora anche ${others.join(' e ')} farebbe così.`, 'Muovi le leve finché non hai più dubbi.');
      return this.emit('tap');
    }
    this.phase = 'right';
    this.streak++;
    this.clean = tried.length <= 2 ? this.clean + 1 : 0;
    this.parts[0].type = g;
    const found = `Scoperto: è ${g}! ${tried.length === 1 ? 'Ti è bastata una prova.' : `Ti sono bastate ${tried.length} prove.`}`;
    this.say('good', found, this.streak >= 3 ? this.forward() : '');
    this.emit('open');
    this.win(0);
    if (this.streak >= 3) this.win(1);
    if (this.clean >= 3) this.win(2);
    if (this.streak === 3) this.party();
    else {
      this.later('mystery', reading(found));
    }
    this.store();
  }

  // ---------- collaudo ----------
  /** C'è tutto quello che serve per provare la macchina? Se no, dice che cosa manca. */
  private ready(): boolean {
    if (!this.complete) {
      const empty = this.parts.some((p) => !p.type);
      if (empty) this.say('bad', 'C’è ancora un posto vuoto.', 'Scegli un pezzo dalla cassetta.');
      else this.say('bad', 'C’è un pezzo che non lavora.', 'Porta un filo a tutti i suoi morsetti.');
      if (!empty) this.hint = this.def?.hint ?? '';
      this.emit('wrong');
      return false;
    }
    const dead = this.lamps.find((id) => !this.wires.some((w) => w.to === id));
    if (dead) {
      if (!this.parts.length) this.say('bad', 'Il banco è ancora vuoto.', 'Prendi un pezzo dalla cassetta.');
      else this.say('bad', `Nessun filo arriva ${this.many ? `a «${this.many.find((o) => o.id === dead)!.name}»` : this.counting ? `alla lampada che vale ${dead[1]}` : toThe(this.def?.lampName ?? 'lampada')}.`, 'Porta un filo fin lì.');
      this.emit('wrong');
      return false;
    }
    return true;
  }
  private async test() {
    if (!this.ready()) return;
    if (this.def?.stories) return this.recite(this.playlist);
    this.busy = true;
    this.hurry = false;
    const me = ++this.run;
    this.selected = this.pending = null;
    this.seen = {};
    this.hint = '';
    for (const r of this.rows) {
      this.levers = [...r];
      const o = this.result(r);
      this.seen[rowKey(r)] = o;
      this.say('calm', `Provo con ${this.describe(r)}…`);
      this.emit('lever');
      await this.pause(this.rows.length > 8 ? 0.55 : 1);
      if (me !== this.run) return;
      if (!this.fits(o, this.wanted(r))) {
        this.busy = false;
        this.fail(r, o);
        return;
      }
    }
    this.busy = false;
    this.succeed();
    this.store();
  }
  /** Una storia toccata nel quaderno: la macchina la recita. */
  tell(i: number) {
    if (this.busy || !this.def?.stories?.[i] || (this.phase !== 'try' && this.phase !== 'ok')) return;
    this.stay();
    this.selected = this.pending = null;
    if (this.ready()) void this.recite([i]);
  }
  /** Recita le storie una dopo l'altra, ognuna da capo. Si ferma alla prima scena che non va: il banco resta com'è, per guardarlo. */
  private async recite(list: number[]) {
    const stories = this.def!.stories!, me = ++this.run;
    this.busy = true;
    this.hurry = false;
    this.selected = this.pending = null;
    if (list.length > 1) this.blank();
    for (const i of list) {
      // nel collaudo le storie già viste finire bene vanno più svelte
      const pace = list.length > 1 && this.rehearsed.has(i) ? 0.55 : 1;
      this.told = this.told.map((t, n) => (n === i ? [] : t));
      this.telling = { story: i, scene: -1 };
      this.rest();
      this.say('calm', `«${stories[i].name}»`);
      await this.pause(1.4 * pace);
      if (me !== this.run) return;
      for (const [k, s] of stories[i].scenes.entries()) {
        this.telling = { story: i, scene: k };
        this.say('calm', `${s.says}…`);
        const v = await this.enact(s, pace, (v) => this.write(i, k, v));
        if (me !== this.run) return;
        if (!v.ok) {
          this.busy = false;
          this.telling = null;
          this.slip = i;
          this.stray(s, v, stories[i].hint);
          return this.store();
        }
      }
      this.rehearsed.add(i);
      if (this.slip === i) this.slip = null;
    }
    this.busy = false;
    this.telling = null;
    if (this.phase === 'ok') this.say('good', this.def!.done!, this.forward());
    else if (stories.every((_, i) => this.right(i))) this.succeed();
    else {
      this.say('good', `La storia «${stories[list[0]].name}» torna.`, 'Ora prova tutto.');
      this.emit('right');
    }
    this.store();
  }
  private write(i: number, k: number, v: Verdict) {
    this.told = this.told.map((t, n) => (n === i ? [...t.slice(0, k), v] : t));
  }
  /** Una scena: si muovono le leve, passa il tempo che deve passare, e si guarda che cosa ha fatto la macchina. */
  private async enact(s: Scene, pace: number, show: (v: Verdict) => void): Promise<Verdict> {
    const me = this.run, before = this.result(this.levers), trail: (number | null)[] = [], doors: number[] = [], r = this.def!;
    const verdict = () => judge(s, trail, { num: (o) => this.sum(o), due: this.due(s), before, who: the(r.lampName ?? 'lampada').toLowerCase(), notes: r.notes, ...(r.notes && { doors }) });
    /** quello che si vede adesso */
    const film = () => {
      trail.push(this.result(this.levers));
      doors.push(this.drawer);
    };
    const move = (l: Bit[]) => {
      this.levers = [...l];
      this.settle();
      film();
    };
    this.zero();
    for (let n = 0; n < (s.taps?.[1] ?? 0); n++) {
      this.emit('lever');
      move(s.levers.map((x, i) => (i === s.taps![0] ? 1 : x)) as Bit[]);
      await this.pause(0.5 * pace);
      if (me !== this.run) return verdict();
      move(s.levers);
      if (n < s.taps![1] - 1) await this.pause(0.55 * pace);
      if (me !== this.run) return verdict();
    }
    if (!s.taps) {
      this.emit('lever');
      move(s.levers);
    }
    if (!s.beats) {
      show(verdict());
      await this.pause((s.taps ? 1.5 : 2.1) * pace); // il tempo di leggere la scena e di guardare che cosa succede
      return verdict();
    }
    // un lancio non dura mai uguale: se no il dado si fermerebbe sempre sullo stesso numero
    const beats = s.beats + (typeof s.look === 'object' && 'run' in s.look ? Math.floor(this.random() * 2 * s.look.run) : 0);
    for (let n = 0; n < beats; n++) {
      await this.pause(r.beat! / 750 * (pace < 1 ? 0.8 : 1));
      if (me !== this.run) return verdict();
      this.beat();
      film();
    }
    show(verdict());
    await this.pause(0.7 * pace);
    return verdict();
  }
  /** La scena in cui la macchina ha sbagliato. */
  private stray(s: Scene, v: Verdict, hint = this.def!.hint!) {
    const o = v.value;
    this.failed = true;
    this.hinted = false;
    this.hint = hint;
    if (o === null) {
      this.say('bad', `«${s.says}»: qui la macchina cambia idea di continuo e non si ferma mai.`, 'Cambia un filo e riprova.');
      this.hint = 'Segui il filo che torna indietro: a ogni giro il NOT lo rovescia. ' + (this.def!.spin ?? '');
    } else if (v.wrong) this.say('bad', `«${s.says}»: ${v.wrong}`, 'Cambia qualcosa e riprova.');
    else if (this.def!.tally) {
      const says = this.def!.tally.out === 'dice';
      this.say('bad', `«${s.says}»: qui ${the(this.def!.lampName!).toLowerCase()} ${says ? 'dice' : 'fa'} ${this.sum(o)}. Deve ${says ? 'dire' : 'fare'} ${this.sum(this.due(s))}.`, 'Cambia qualcosa e riprova.');
    } else {
      const i = s.want.findIndex((w, i) => w !== ((o >> i) & 1)), lamp = this.many?.[i];
      this.say('bad', `«${s.says}»: qui ${the(lamp?.name ?? this.def!.lampName!).toLowerCase()} fa ${1 - s.want[i]}. Deve fare ${s.want[i]}.`, 'Cambia qualcosa e riprova.', !!lamp && lamp.at < 0.4);
    }
    this.emit('wrong');
  }
  private fail(r: Bit[], o: number | null) {
    const w = this.wanted(r)!;
    const again = this.swaps ? 'Tocca un pezzo per toglierlo, poi provane un altro.' : this.def?.plain && !this.many && this.parts.length === 1 ? 'Prova un altro pezzo.' : 'Cambia qualcosa e riprova.';
    /** una corrente troppo piccola è arrivata dove ne serve una grande */
    const flow = this.def?.weak ? currents(this.circuit, r).wires : [], starved = this.lamps.find((id, i) => (w >> i) & 1 && !(((o ?? 0) >> i) & 1) && this.wires.some((x, k) => x.to === id && flow[k]?.value));
    this.failed = true;
    this.hinted = false;
    if (o === null && this.parts.some((p) => isTransistor(p.type))) {
      this.say('bad', `Con ${this.describe(r)} la corrente torna indietro fino al comando, e il ponte non sa che cosa fare.`, 'Togli un filo e riprova.');
      this.hint = 'C’è un filo di troppo: al comando deve arrivare solo la leva.';
    } else if (o === null) {
      this.say('bad', `Con ${this.describe(r)} la macchina non riesce a decidersi.`, 'Cambia un filo e riprova.');
      this.hint = 'Segui i fili con il dito. Ce n’è uno che torna indietro?';
    } else if (this.counting && this.level.kind === 'free') {
      this.say('bad', `Con ${this.describe(r)} la macchina dice ${o}. Deve dire ${w}.`, again);
      const lamp = (o & 1) !== (w & 1) ? 1 : 2;
      this.hint = lamp === 1 && !this.hasStar('somma', 1) ? this.level.hint : `Guarda la lampada che vale ${lamp}: qui è ${o & lamp ? 'accesa, ma dovrebbe restare spenta. Segui il filo acceso all’indietro: da dove arriva?' : 'spenta, ma dovrebbe accendersi. In quali prove ti serve accesa?'}`;
    } else if (starved) {
      const name = this.many?.find((l) => l.id === starved)?.name;
      this.say('bad', this.level.id === 'transistor' ? 'La corrente del termometro arriva alla ventola, ma è troppo piccola per farla girare.' : `La corrente arriva ${name ? `a «${name}»` : toThe(this.def!.lampName!)}, ma è troppo piccola. Ci vuole quella della pila.`, again);
      this.hint = this.def!.hint!;
    } else if (this.def?.tally) {
      const says = this.def.tally.out === 'dice'; // un cartello non fa: dice
      this.say('bad', `Con ${this.describe(r)} ${the(this.def.lampName!).toLowerCase()} ${says ? 'dice' : 'fa'} ${this.sum(o)}. Deve ${says ? 'dire' : 'fare'} ${this.sum(w)}.`, again);
      this.hint = this.def.hint!;
    } else if (this.many) {
      const i = this.many.findIndex((_, i) => ((o ^ w) >> i) & 1), on = (o >> i) & 1;
      this.say('bad', `Guarda «${this.many[i].name}»: con ${this.describe(r)} fa ${on}. Deve fare ${1 - on}.`, again, this.many[i].at < 0.4);
      this.hint = this.def!.hint!;
    } else {
      this.say('bad', `Con ${this.describe(r)} la macchina fa ${o}. Deve fare ${w}.`, again);
      this.hint = this.level.kind === 'free' ? this.level.first.hint : this.def!.hint!;
    }
    this.emit('wrong');
  }

  // ---------- passo passo ----------
  private startSlow() {
    this.stay();
    const order = signalOrder(this.circuit);
    this.selected = this.pending = null;
    if (!order) {
      if (this.wires.some((w) => isLamp(w.to))) this.say('bad', 'Un filo torna indietro: così il segnale gira in tondo.', 'Cambia quel filo.');
      else this.say('bad', 'Il segnale non arriva alla lampada.', 'Prima porta un filo fin lì.');
      return this.emit('wrong');
    }
    this.slow = { at: 0, order };
    this.step(0);
  }
  private step(at: number) {
    const s = this.slow!;
    s.at = at;
    this.page = 'prove';
    const id = s.order[at - 1];
    this.probes = [...this.probes, ...this.inner.filter((x) => partOf(x) === id && !this.probes.includes(x))];
    this.emit('step');
  }
  /** Le sorgenti il cui valore è già arrivato, in modalità passo passo. */
  private known = $derived(this.slow ? new Set([...LEVERS, ...this.slow.order.slice(0, this.slow.at).flatMap((id) => [id, id + '.u'])]) : null);
  dark = $derived(!!this.slow && this.slow.at <= this.slow.order.length);

  private slowText(): string {
    const { at, order } = this.slow!;
    if (!at) return `Si parte: ${this.levers.map((v, i) => `la leva ${LEVERS[i]} dà ${v}`).join(', ')}.`;
    const v = simulate(this.circuit, this.levers).values;
    if (at > order.length) {
      if (this.counting) return `Lampada da 1: ${read(this.circuit, v, 'L1') ? 'accesa' : 'spenta'}. Lampada da 2: ${read(this.circuit, v, 'L2') ? 'accesa' : 'spenta'}. La macchina dice ${this.result(this.levers)}.`;
      if (this.many) return `Ecco che cosa arriva in fondo: ${this.many.map((l) => `«${l.name}» riceve ${read(this.circuit, v, l.id)}`).join(', ')}.`;
      const o = read(this.circuit, v, this.lamps[0]), name = the(this.def?.lampName ?? 'lampada');
      if (this.def?.object && this.def.object !== 'stairs') return `${name} riceve ${o}.`;
      return `${name} riceve ${o}: ${o ? 'si accende' : 'resta spenta'}.`;
    }
    const id = order[at - 1];
    const type = this.parts.find((p) => p.id === id)!.type as Gate; // il passo passo c'è solo con le porte logiche
    const x = read(this.circuit, v, id + ':0');
    const y = read(this.circuit, v, id + ':1');
    const o = v[id]!;
    if (this.parts.find((p) => p.id === id)!.type === 'PIU') {
      const n = 2 * o + v[id + '.u']!;
      return `PIÙ riceve ${x} e ${y} e conta ${n}: ${['non si accende niente', 'si accende l’uscita con un puntino', 'si accende l’uscita con due puntini'][n]}.`;
    }
    if (type === 'NOT') return `NOT riceve ${x} e lo rovescia: fa ${o}.`;
    const src = (n: number) => this.wires.find((w) => w.to === `${id}:${n}`)?.from;
    if (type === 'NAND' && src(0) && src(0) === src(1)) return `Questo NAND è travestito da NOT: riceve ${x} e lo rovescia. Fa ${o}.`;
    const why = {
      AND: ['Per accendersi li vuole accesi tutti e due.', 'Sono accesi tutti e due.'],
      OR: ['Non ce n’è nessuno acceso.', 'Ce n’è almeno uno acceso.'],
      NAND: ['Sono accesi tutti e due, quindi si spegne.', 'Non sono accesi tutti e due, quindi si accende.'],
    }[type];
    return `${type} riceve ${x} e ${y}: fa ${o}. ${why[o]}`;
  }

  // ---------- testi e pulsanti ----------
  title = $derived(this.def?.title ?? this.level.title);
  /** L'obiettivo: che cosa c'è da fare adesso. Resta scritto anche mentre il gioco risponde. */
  task: string = $derived.by(() => {
    const l = this.level;
    if (this.slow) return this.dark ? 'Un passo alla volta: tocca «Avanti» e segui la corrente.' : 'La corrente è arrivata in fondo. Tocca «Fine».';
    if (this.phase === 'ask') {
      if (this.asking) return (l.kind === 'explore' && l.ask?.text) || `Quando si accende la lampada? ${this.leverCount === 1 ? 'Tocca la prova giusta.' : 'Tocca tutte le prove giuste.'}`;
      return l.kind === 'explore' && l.use ? 'Il pezzo è tuo. Adesso mettilo al lavoro!' : 'Fatto! Vai al livello dopo.';
    }
    if (this.phase === 'right') return this.streak >= 3 ? 'Tre scatole di fila! Vai avanti, oppure continua.' : 'Arriva un’altra scatola.';
    if (this.phase === 'ok') {
      if (!this.gift && this.lastRound && this.cur === LEVELS.length - 1) return 'Hai finito l’ultimo livello! Dalla mappa puoi tornare dove vuoi.';
      if (!this.gift && this.counting) return 'Vai al livello dopo, oppure cerca un’altra soluzione.';
      return `Fatto! ${this.forward()}`;
    }
    if (this.phase === 'quiz' && !this.quiz) return 'Il quaderno è pieno. Tocca «Avanti» e scopri il trucco.';
    if (this.quiz) return this.solved ? `${['probe', 'cut', 'both', 'watch'].includes(this.quiz.do) ? 'Ecco!' : 'Giusto!'} Tocca «Avanti».` : this.quiz.text;
    if (this.mode === 'explore' && l.kind === 'explore') {
      if (this.phase === 'full') return l.gate === 'FILO' ? 'Mettiti alla prova: sai già quando si accende?' : isGate(l.gate) ? `Chiudi ${this.leverCount === 1 ? 'il ponte' : 'i ponti'} in una scatola e scopri come si chiama.` : 'Scopri come si chiama questo pezzo.';
      return l.intro;
    }
    if (this.def) return this.def.intro;
    if (l.kind === 'free') return !this.counting ? l.first.intro : this.hasStar(l.id, 1) ? l.again : l.intro;
    return l.kind === 'mystery' ? l.intro : '';
  });
  /** Il lavoro scritto sulla scheda è finito: ci va il timbro. */
  finished = $derived(this.phase === 'ok' || (this.phase === 'ask' && !this.asking) || (this.phase === 'right' && this.streak >= 3));
  /** Che cosa si fa con le cose nella cassetta. */
  boxLabel: string = $derived.by(() => {
    if (this.cards.length) return this.asking ? (this.cards.length < 3 ? 'Tocca una prova' : this.quiz ? 'Tocca la prova giusta' : 'Tocca le prove giuste') : 'Le prove';
    if (this.level.kind === 'mystery') return 'Che pezzo è?';
    if (this.twin) return 'Quale fa la stessa cosa?';
    if (this.def?.compose) return 'Scrivi le note';
    return this.loose ? 'Prendi i pezzi che vuoi' : this.tray.length > 1 ? 'Scegli un pezzo' : 'Prendi il pezzo';
  });
  /** La cassetta prima o poi serve: il suo posto resta libero, così il banco non cambia misura a metà livello. */
  boxed: boolean = $derived(!this.def || !!(this.def.loose || (this.def.quiz && !this.def.store) || this.def.tray || this.def.compose) || this.parts.some((p) => p.slot));
  /** Quello che il gioco sta dicendo vicino al banco. */
  bubble: Note | null = $derived.by(() => {
    if (this.slow) return { n: 0, tone: 'info', text: this.slowText(), move: '' };
    return this.note ?? (this.pending ? { n: 0, tone: 'calm', text: 'Ora tocca il morsetto dove deve arrivare il filo.', move: '' } : null);
  });
  /** Tutto in una frase: la risposta, se c'è, oppure l'obiettivo. */
  message: string = $derived(this.bubble ? `${this.bubble.text} ${this.bubble.move}`.trim() : this.task);

  // ---------- a chi tocca ----------
  /** La leva da muovere per arrivare alla prova mancante più vicina. */
  private untried(): Turn | null {
    const [moves] = this.rows
      .filter((r) => !(rowKey(r) in this.seen))
      .map((r) => r.flatMap((x, i) => (x === this.levers[i] ? [] : [i])))
      .sort((a, b) => a.length - b.length);
    if (!moves) return null;
    if (this.byHand) return moves[0] ? { kind: 'parts', at: ['p1'] } : { kind: 'levers', at: ['A'] };
    return { kind: 'levers', at: moves.map((i) => LEVERS[i]) };
  }
  /** I morsetti senza nemmeno un filo. */
  private bare() {
    const used = new Set(this.wires.flatMap((w) => [w.from, w.to]));
    // di CONTA non servono sempre tutte le uscite, né la gomma
    const pins = this.parts.flatMap((p) => (!p.type ? [] : p.type === 'CONTA' ? [p.id + ':0'] : [p.id, ...ins(p.type).map((n) => `${p.id}:${n}`)]));
    return LEVERS.slice(0, this.leverCount).concat(this.def?.battery ? ['P'] : [], this.lamps, pins).filter((t) => !used.has(t));
  }
  turn: Turn | null = $derived.by(() => {
    if (this.busy || this.auto || this.prize) return null;
    const press = (id = this.actions.find((a) => a.main)?.id): Turn | null => (id ? { kind: 'action', at: [id] } : null);
    if (this.asking) return { kind: 'cards', at: [] };
    if (this.slow || this.solved || (this.phase !== 'try' && this.phase !== 'quiz')) return press();
    const q = this.quiz;
    if (q) {
      if (q.do === 'twin') return { kind: 'tray', at: [] };
      if (q.do === 'both') return { kind: 'levers', at: ['A'] };
      if (q.do === 'watch') {
        const [goal] = q.steps[this.moves], move = LEVERS.filter((_, i) => i < this.leverCount && Number(goal[i]) !== this.levers[i]);
        // prima le leve, poi il pulsante. Se sono già a posto manca un colpo, oppure basta aspettare
        const still = move.filter((t) => !this.button(LEVERS.indexOf(t)));
        return move.length ? { kind: 'levers', at: still.length ? still : move } : this.alive && this.moves ? null : { kind: 'levers', at: LEVERS.filter((_, i) => this.button(i)) };
      }
      if (q.do === 'store') return { kind: 'levers', at: LEVERS.slice(0, this.leverCount), late: true };
      if (q.do === 'count') return { kind: 'levers', at: LEVERS.slice(0, this.leverCount) }; // tutte: quali servono lo trova chi gioca
      return { kind: 'beads', at: q.do === 'probe' ? [q.wire] : this.inner };
    }
    // con la scatola misteriosa la prova che basta non si suggerisce
    if (this.level.kind === 'mystery') return Object.keys(this.seen).length < 2 ? { kind: 'levers', at: ['A', 'B'] } : { kind: 'tray', at: [], late: true };
    if (this.mode === 'explore' || this.def?.quiz) return this.untried();
    if (this.def?.compose) return this.filled < 4 ? { kind: 'tray', at: [] } : this.levers[0] ? null : { kind: 'levers', at: ['A'] };
    const parts: Turn = { kind: 'parts', at: this.parts.map((p) => p.id), late: true };
    // con sedici conti non si aspetta di averli visti tutti: basta il primo sbagliato
    if (this.def?.adds && this.def.faults && this.rows.some((r) => !this.fits(this.seen[rowKey(r)] ?? this.wanted(r), this.wanted(r)))) return parts;
    if (this.def?.faults) return this.untried() ?? parts;
    const slots = this.parts.filter((p) => p.slot);
    if (this.failed) return this.hint && !this.hinted ? { ...press('hint')!, late: true } : this.swaps ? { ...parts, at: slots.map((p) => p.id) } : slots.length ? { kind: 'tray', at: [], late: true } : null;
    if (slots.some((p) => !p.type || p.type === 'FILO') || (this.loose && !this.parts.length)) return { kind: 'tray', at: [] };
    const bare = this.bare();
    if (bare.length) return { kind: 'pins', at: bare, late: !!this.pending };
    // pezzi da girare e basta: con la leva giù non si vede quale sbaglia
    if (!slots.length && !this.editable && this.parts.some((p) => turns(p.type))) return this.levers[0] ? parts : { kind: 'levers', at: ['A'] };
    return press('test');
  });

  actions: Action[] = $derived(this.buttons().map((a) => (this.auto?.id === a.id ? { ...a, wait: this.auto.ms } : a)));
  private buttons(): Action[] {
    const l = this.level;
    const last = this.cur === LEVELS.length - 1;
    const next: Action = { id: 'next', label: CHAPTERS.some((c) => c.to === this.cur + 1) ? 'Capitolo dopo' : 'Livello dopo', main: true };
    const prize: Action = { id: 'prize', label: 'Apri il premio', main: true };
    const tables: Action = { id: 'tables', label: this.tables ? 'Nascondi le tabelle' : 'Mostra le tabelle' };
    if (this.slow) return this.slow.at > this.slow.order.length ? [{ id: 'slow-end', label: 'Fine', main: true }, { id: 'slow-restart', label: 'Da capo' }] : [{ id: 'slow-next', label: 'Avanti', main: true }, { id: 'slow-end', label: 'Fine' }];
    if (this.mode === 'explore' && l.kind === 'explore') {
      if (this.phase === 'full') return [{ id: 'close', label: l.gate === 'FILO' ? 'Mettiti alla prova' : isGate(l.gate) ? 'Chiudi in una scatola' : 'Come si chiama?', main: true }];
      return this.phase === 'ask' && !this.asking ? [
        l.use ? { ...next, label: 'Mettilo al lavoro' } : next,
        ...(isGate(l.gate) ? [{ id: 'inside', label: this.inside ? 'Chiudi la scatola' : 'Guarda dentro' }] : []),
        { id: 'ask', label: 'Ancora' },
      ] : [];
    }
    if (l.kind === 'mystery') {
      if (this.phase === 'right') return this.streak >= 3 ? [next, { id: 'mystery-again', label: 'Ancora' }] : [{ id: 'mystery', label: 'Prossima scatola', main: true }];
      return [tables];
    }
    if (this.phase === 'quiz') return this.solved ? [{ id: 'question', label: 'Avanti', main: true }] : [];
    if (this.phase === 'ok') {
      if (this.counting) return [this.gift ? prize : next, { id: 'clear', label: 'Un’altra soluzione' }];
      const more: Action[] = [
        ...(this.def?.inside ? [{ id: 'pack', label: this.opened ? 'Riapri la scatola' : 'Chiudi la scatola' }] : []),
        ...(this.def?.faults ? [{ id: 'restart', label: 'Un altro guasto' }] : []),
        ...(this.lesson ? [{ id: 'notes', label: this.lesson.invite! }] : []),
      ];
      if (this.gift) return [prize, ...more];
      if (!this.lastRound) return [{ id: 'next', label: this.def && isExample(this.def) ? 'Ora tocca a te' : this.def?.quiz && l.kind === 'build' && l.rounds[this.round + 1].want ? 'Rimontala' : 'Avanti', main: true }, ...more];
      return last ? more : [next, ...more];
    }
    if (this.def?.faults) return this.hint ? [{ id: 'hint', label: 'Un indizio' }] : [];
    if (this.def?.quiz || this.def?.compose) return [];
    return [
      { id: 'test', label: this.busy ? 'Sto provando…' : 'Prova tutto', main: true },
      ...(this.hint ? [{ id: 'hint', label: 'Un indizio' }] : []),
      ...(this.def && !this.def.editable && !this.electric && !this.def.battery ? [tables] : []),
      // senza niente da cancellare «Ricomincia» non farebbe nulla: chi non ricorda che cosa c'è da fare torna alla prima prova
      ...(this.def?.editable ? [this.round && this.untouched ? { id: 'first', label: 'Dall’inizio' } : { id: 'restart', label: 'Ricomincia' }] : []),
    ];
  }

  act(id: string) {
    this.stay();
    if (this.busy) {
      if (id !== 'test') return;
      this.hurry = true;
      return this.skip();
    }
    switch (id) {
      case 'inside':
        this.inside = !this.inside;
        if (this.level.kind === 'explore' && this.level.peek) {
          if (this.inside) this.say('info', this.level.peek);
          else this.note = null;
        }
        return this.emit('box');
      case 'close':
      case 'ask': return this.ask();
      case 'mystery-again':
        this.streak = this.clean = 0;
      // falls through
      case 'mystery':
        this.newMystery();
        return this.look();
      case 'notes': return this.openNotes(PAGES.indexOf(this.lesson!), true);
      case 'question': return this.askQuestion(this.question + 1);
      case 'test': return void this.test();
      case 'hint':
        this.say('info', this.hint);
        this.hinted = true;
        return this.emit('tap');
      case 'tables':
        this.tables = !this.tables;
        return this.emit('tap');
      case 'restart': {
        if (!this.def?.editable) return this.start(this.cur, this.round);
        // si può sempre tornare indietro con «Annulla»
        this.remember();
        const { parts, wires } = this.asGiven(this.def);
        this.parts = parts;
        this.wires = wires;
        this.emit('remove');
        return this.edited();
      }
      case 'first': return this.restartLevel();
      case 'clear':
        this.remember();
        this.parts = [];
        this.wires = [];
        this.emit('remove');
        return this.edited();
      case 'pack': return this.pack();
      case 'slow': return this.startSlow();
      case 'slow-next': return this.step(this.slow!.at + 1);
      case 'slow-restart': return this.step(0);
      case 'slow-end':
        this.slow = null;
        this.checkProbe();
        this.look();
        return this.emit('tap');
      case 'next': return this.next();
      case 'prize':
        this.prize = true;
        return this.emit('open');
    }
  }
  /** La scatola si chiude sui suoi transistor: fuori fa le stesse cose di prima. */
  private pack() {
    if (this.opened) {
      this.parts = this.opened.parts;
      this.wires = this.opened.wires;
      this.opened = null;
      this.say('good', this.def!.done!, this.forward());
    } else {
      this.opened = { parts: this.parts, wires: this.wires };
      this.parts = [{ id: 'p9', type: this.def!.inside!, x: 0.5, y: 0.5 }];
      this.wires = [{ from: 'A', to: 'p9:0' }, { from: 'B', to: 'p9:1' }, { from: 'p9', to: 'L' }];
      this.say('info', `Da fuori è un ${this.def!.inside} come gli altri. Dentro lavorano la pila e i tuoi due transistor.`, 'Muovi le leve!');
    }
    this.emit('box');
  }
  next() {
    if (this.free && !this.counting) return this.secondLamp();
    if (!this.lastRound) return this.start(this.cur, this.round + 1);
    if (this.cur < LEVELS.length - 1) this.start(this.cur + 1);
  }
  /** Sul banco libero la macchina resta dov'è e arriva la lampada che vale 1. */
  private secondLamp() {
    this.round = 1;
    this.phase = 'try';
    this.seen = {};
    this.note = null;
    this.failed = false;
    this.look();
    this.emit('place');
  }
  /** Chi esce dal livello ferma anche i collaudi e i passaggi automatici. */
  leave() {
    this.run++;
    clearInterval(this.clock);
    this.busy = this.prize = false;
    this.stay();
    this.screen = 'map';
  }
  /** Da dove riprende un livello aperto dalla mappa: il primo banco a cui manca la stella. */
  resume(level: number): number {
    const l = LEVELS[level], has = (i: number) => this.hasStar(l.id, i);
    if (l.kind === 'build') return l.starRound[l.stars.findIndex((_, i) => !has(i))] ?? 0;
    return l.kind === 'explore' && l.use && has(1) && !has(3) ? 1 : 0;
  }
  /** Il banco dove si prende una stella; null se la stella non porta da nessuna parte. */
  starRound(i: number): number | null {
    const l = this.level;
    if (l.kind === 'build') return l.starRound[i];
    if (l.kind !== 'explore' || !l.use) return null;
    return i < 3 ? 0 : this.hasStar(l.id, 0) ? 1 : null;
  }
  openStar(i: number) {
    const r = this.starRound(i);
    if (r !== null) this.start(this.cur, r);
  }
  openBook() {
    this.bookOpen = !this.bookOpen;
    if (this.bookOpen && this.asking) this.peeked = true;
    this.emit('tap');
  }
  bookHidden = $derived(this.phase === 'ask' && !this.bookOpen);
  /** il passo passo racconta le porte logiche: niente transistor, niente fili che girano in tondo, e niente aiuti con i guasti */
  stepped = $derived(this.detailed && !this.recalls && !this.electric && !this.def?.battery && !this.def?.faults && this.parts.every((p) => p.type));
  canSlow = $derived(this.stepped && !this.busy && !this.slow && this.wires.length > 0 && this.parts.length > 0 && !this.asking && !this.whole && !this.twin);
  tray: Piece[] = $derived.by(() => {
    const l = this.level;
    if (this.def?.tray) return this.phase === 'try' ? this.def.tray : [];
    if (l.kind === 'mystery') return this.phase === 'try' ? MYSTERY : [];
    if (this.free) return ALL_GATES;
    if (this.twin) return this.solved ? [] : ['AND', 'OR', 'NOT'];
    if (!this.parts.some((p) => p.slot)) return [];
    // dopo l'esplorazione ci sono solo i pezzi incontrati fin lì
    return l.kind === 'explore' ? ALL_GATES.filter((_, i) => i <= ALL_GATES.indexOf(l.gate as Gate)) : ALL_GATES;
  });

  /** La lettera di un filo. Dove c'è un PIÙ, che di fili ne ha due, si contano le uscite in fila. */
  letter(id: string) {
    const outs = this.parts.flatMap(outsOf);
    return outs.length === this.parts.length ? wireLetter(id, this.leverCount) : wireLetter('p' + (outs.indexOf(id) + 1), this.leverCount);
  }
  /** I due numeri di una somma: A e B fanno il primo, C e D il secondo. */
  addends = (l: Bit[]) => [2 * l[0] + l[1], 2 * l[2] + l[3]];
  describe(l: Bit[]) {
    if (this.def?.adds) return this.addends(l).join(' + ');
    if (this.byHand) return `la leva ${l[0] ? 'su' : 'giù'} e la freccia verso ${l[1] ? 'la lampada' : 'la pila'}`;
    if (l.length === 1) return l[0] ? 'la leva su' : 'la leva giù';
    const up = LEVERS.filter((_, i) => l[i]), all = l.length === 2 ? 'tutte e due le leve' : 'tutte le leve';
    if (!up.length || up.length === l.length) return `${all} ${up.length ? 'su' : 'giù'}`;
    return up.length === 1 ? `solo la leva ${up[0]} su` : `le leve ${up.slice(0, -1).join(', ')} e ${up.at(-1)} su`;
  }

  // ---------- quaderno ----------
  /** Le macchine che ricordano non hanno una tabella: nel quaderno c'è una striscia per storia, oppure quella delle ultime mosse. */
  strips: Strip[] = $derived.by(() => {
    if (!this.recalls) return [];
    const levers = (list: { levers: Bit[]; taps?: [number, number] }[]): Strip['rows'] => LEVERS.slice(0, this.leverCount).map((head, n) => ({ head, cells: list.map((s) => ({ value: s.levers[n], ...(s.taps?.[0] === n && { taps: s.taps[1] }) })) }));
    const names = this.many?.map((o) => o.head ?? o.name) ?? [this.def!.lampName ?? 'lampada'];
    const bit = (o: number | null | undefined, n: number) => (o == null ? o : (o >> n) & 1);
    const tally = this.def!.tally, one = tally || this.def!.notes;
    if (!this.def!.stories) {
      const said = tally ? [{ head: tally.out, cells: this.diary.map((d) => ({ value: this.sum(d.out) })) }] : names.map((head, n) => ({ head, cells: this.diary.map((d) => ({ value: bit(d.out, n) })) }));
      return [{ name: 'Le tue mosse', rows: [...levers(this.diary), ...said], now: this.diary.length - 1, right: null }];
    }
    /** dove le lampade fanno un numero, o una musica, c'è una riga sola */
    const whole = (x: Scene, v: Verdict | undefined): StripCell => {
      const mark = typeof x.look === 'string' ? x.look : x.look && 'run' in x.look ? 'run' as const : undefined;
      const goal = mark ? undefined : typeof x.look === 'object' && 'balls' in x.look ? x.look.balls : this.sum(this.due(x))!;
      return { value: v && (typeof x.look === 'object' && 'balls' in x.look ? v.value : this.sum(v.value)), goal, mark, wrong: v && !v.ok };
    };
    return this.def!.stories.map((s, i) => ({
      name: s.name, right: this.right(i), now: this.telling?.story === i ? this.telling.scene : null,
      rows: [...levers(s.scenes), ...(one || names.length === 1 ? [tally?.out ?? (this.def!.notes ? 'musica' : this.def!.object === 'marbles' ? 'biglie' : names[0])] : names).map((head, n) => ({
        head, cells: s.scenes.map((x, k): StripCell => {
          const v = this.told[i]?.[k], value = bit(v?.value, n);
          return one || names.length === 1 ? whole(x, v) : { value, goal: x.want[n], wrong: value !== undefined && value !== x.want[n] };
        }),
      }))],
    }));
  });
  /** La striscia da tenere in vista dove ce ne sta una sola: quella recitata, se no quella sbagliata, se no la prima da provare. */
  strip: number = $derived(Math.max(0, this.telling?.story ?? [false, null].map((r) => this.strips.findIndex((s) => s.right === r)).find((i) => i >= 0) ?? 0));
  columns: Column[] = $derived.by(() => {
    const l = this.level, compare = this.mode === 'explore' && l.kind === 'explore' ? l.compare : undefined;
    const c: Column[] = [{ id: 'A', head: 'A' }];
    for (const id of LEVERS.slice(1, this.leverCount)) c.push(this.byHand ? { id, head: 'freccia', arrow: true } : { id, head: id });
    if (compare) c.push({ id: 'cmp', head: compare });
    if (this.def?.store) return [c[0], { id: 'B', head: 'B' }, ...(this.quiz?.do === 'store' && this.quiz.copy ? [{ id: 'want', head: 'deve' }] : []), { id: 'out', head: 'ricorda' }];
    for (const id of this.inner) if (this.probes.includes(id)) c.push({ id: 'src:' + id, head: 'filo ' + this.letter(id), sub: this.electric ? '' : nameOf(this.parts.find((p) => p.id === partOf(id))!.type!) });
    const tally = this.def?.tally;
    if (tally) return [...c, ...(tally.want ? [{ id: 'want', head: tally.want }] : []), { id: 'out', head: tally.out }];
    if (this.many) return [...c, ...this.many.map((o, i) => ({ id: 'lamp:' + i, head: o.head ?? o.name }))];
    if (this.hasGoal) c.push({ id: 'want', head: this.counting ? 'leve su' : 'deve fare' });
    c.push({ id: 'out', head: this.counting ? 'dice' : this.hasGoal ? 'fa' : compare ? 'questo' : (this.def?.lampName ?? 'lampada') });
    return c;
  });
  /** undefined = riga non ancora provata */
  cell(col: Column, row: Bit[]): number | null | undefined {
    if (isLever(col.id)) return row[LEVERS.indexOf(col.id)];
    if (this.def?.store) return (col.id === 'want' && this.quiz?.do === 'store' ? this.quiz.cells : this.cells)[2 * row[0] + row[1]];
    if (col.id === 'want') return this.sum(this.wanted(row));
    if (col.id === 'cmp') return GATES[(this.level as { compare: Gate }).compare].f(row[0], row[1]);
    const key = rowKey(row);
    const now = same(key, this.levers);
    if (!(key in this.seen)) return undefined;
    if (col.id.startsWith('lamp:')) return this.seen[key] === null ? null : (this.seen[key]! >> Number(col.id.slice(5))) & 1;
    if (col.id === 'out') return (now && this.dark) || (this.asking && this.quiz) ? undefined : this.sum(this.seen[key]);
    const src = col.id.slice(4);
    if (now && this.known && !this.known.has(src)) return undefined;
    return simulate({ ...this.circuit, wires: this.whole ?? this.wires }, row).values[src];
  }
  /** Il valore giusto per una casella del quaderno, se c'è una richiesta. */
  goal(col: Column, row: Bit[]): number | null {
    if (this.def?.store) return null;
    if (col.id === 'out') return this.hasGoal ? this.sum(this.wanted(row)) : null;
    return col.id.startsWith('lamp:') ? (this.wanted(row)! >> Number(col.id.slice(5))) & 1 : null;
  }
  /** La riga del quaderno che si sta guardando sul banco. */
  isNow = (row: Bit[]) => row.every((x, i) => x === this.levers[i]);
  /** La colonna del filo a cui è arrivato il passo passo. */
  stepping = (c: Column) => !!this.slow?.at && c.id.startsWith('src:') && partOf(c.id.slice(4)) === this.slow.order[this.slow.at - 1];

  // ---------- cosa deve disegnare la scena ----------
  view: View = $derived.by(() => {
    const l = this.level, gate = this.mode === 'explore' && l.kind === 'explore' ? l.gate : null, q = this.quiz;
    const open = !!gate && (gate === 'FILO' || this.phase === 'try' || this.phase === 'full' || this.inside);
    const c = this.circuit;
    const run = (this.recalls ? this.react(this.levers) : simulate(c, this.levers)), v: Values = run.values, flow = this.electric ? currents(c, this.levers, run) : null;
    if (l.kind === 'mystery') v.p1 = v.L = this.result(this.levers) as Bit; // il circuito non sa che pezzo c'è nella scatola
    if (this.hidden) for (const w of this.wires) if (isLamp(w.to)) v[w.from] = null; // il pezzo che accende la lampada non fa la spia
    if (this.known) for (const p of this.parts) if (!this.known.has(p.id)) for (const id of outsOf(p)) v[id] = null;
    const fresh = this.slow ? (this.slow.at ? [this.slow.order[this.slow.at - 1]] : LEVERS) : [];
    // sul banco dei componenti un morsetto è acceso quando lo è uno dei suoi fili
    const pin = (t: string, out: boolean): Bit | null => {
      const list = flow ? this.wires.flatMap((w, i) => ((out ? w.from : w.to) === t ? [v[w.from] === null ? null : flow.wires[i].value] : [])) : [];
      return !flow || (out && !list.length) ? (out ? v[t] : read(c, v, t)) : list.includes(null) ? null : list.includes(1) ? 1 : 0;
    };
    const lampValue = (id: string): Bit | null => {
      if (this.hidden || this.dark) return null;
      if (gate) return this.result(this.levers) as Bit;
      if (this.recalls && !run.stable) return null;
      return read(c, v, id);
    };
    const names = this.def?.leverNames;
    /** un posto con due fili dallo stesso morsetto: se il pezzo ha un ingresso solo ne basta uno */
    const spare = (w: Wire) => {
      const p = w.to.endsWith(':1') && c.parts.find((p) => p.id === partOf(w.to));
      return !!p && !!p.type && inputsOf(p.type) === 1 && c.wires.some((x) => x.to === p.id + ':0' && x.from === w.from);
    };
    return {
      key: `${this.cur}/${this.free ? 0 : this.round}/${this.stamp}`,
      scene: open ? 'bridges' : 'bench',
      gate,
      levers: this.levers.slice(0, this.byHand ? 1 : 4).map((on, i) => ({ on, label: names?.[i] ?? [], button: this.button(i) })),
      lamps: this.many
        ? this.many.map((o) => ({ id: o.id, kind: o.kind, value: lampValue(o.id), label: o.label ?? o.name, at: o.at, size: o.size }))
        : this.free
        ? this.lamps.map((id) => ({ id, kind: 'bulb' as const, value: lampValue(id), label: 'vale ' + id[1] }))
        : [
          { id: 'L', kind: this.def?.object ?? 'bulb', value: lampValue('L'), label: this.def?.lampName ?? 'lampada' },
          ...(this.twin ? [{ id: TWIN_LAMP, kind: 'bulb' as const, value: lampValue(TWIN_LAMP), label: '' }] : []),
        ],
      show: this.def?.show ?? null,
      count: this.poured,
      cells: this.def?.store ? this.cells : null,
      step: this.drawers ? this.drawer : null,
      quiet: !!this.drawers,
      timed: this.alive,
      low: this.def?.low ?? null,
      parts: c.parts.map((p) => ({
        id: p.id, type: p.type, box: !!p.box, x: p.x, y: p.y,
        inputs: [0, 1, 2, 3].slice(0, Math.max(2, p.type ? inputsOf(p.type) : 2)).map((n) => pin(`${p.id}:${n}`, false)), out: pin(p.id, true), outs: outsOf(p).map((id) => pin(id, true)),
        cells: p.type === 'MEMORIA' ? cellsOf(p.id, this.memory) : (p.notes ?? []),
        active: !!this.slow && this.slow.order[this.slow.at - 1] === p.id, selected: this.selected === p.id,
        turned: !!p.turned, closed: isTransistor(p.type) && !this.hidden ? run.state[p.id] : null, lit: !this.hidden && !!flow?.parts.has(p.id), rev: p.rev ?? 0,
      })),
      wires: this.wires.map((w, i) => ({
        ...w, value: flow && v[w.from] !== null ? flow.wires[i].value : v[w.from], back: !!flow?.wires[i].back,
        travel: fresh.includes(partOf(w.from)), selected: this.selected === 'w' + wireId(w),
      })).filter((w) => !spare(w)),
      // dove la macchina ricorda le palline servono solo alle domande: i fili di mezzo non hanno una colonna nel quaderno
      probes: ((this.recalls && q?.do !== 'cut' && q?.do !== 'touch') || this.def?.adds ? [] : this.inner).filter((id) => this.wires.some((w) => w.from === id && !isLamp(w.to))).map((id) => ({ id, letter: this.letter(id), value: v[id], on: this.probes.includes(id) })),
      big: this.def?.weak ? powered(c) : null,
      digits: this.detailed,
      hidden: this.hidden,
      editable: this.editable,
      touch: !!q && !this.solved && (q.do === 'touch' || q.do === 'cut'),
      tap: !this.busy && (this.byHand || (this.phase === 'try' && (!!this.def?.faults || this.parts.some((p) => turns(p.type)) || (this.swaps && this.parts.some((p) => p.slot && p.type))))),
      battery: !!this.def?.battery && !this.opened,
      frame: this.def?.inside && !this.opened ? this.def.inside : null,
      free: this.free,
      loose: this.loose,
      wide: this.wide,
      hand: !this.busy && !this.slow,
      pending: this.pending,
      plates: this.counting ? { up: this.levers[0] + this.levers[1], says: this.dark ? null : this.result(this.levers) } : null,
    };
  });
}

export { TRICKS, LEVELS };
