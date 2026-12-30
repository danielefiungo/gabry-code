import {
  ALL_GATES, GATES, ROWS, innerSources, isLamp, isOutput, outputs, partOf, read, rowKey, signalOrder, simulate,
  type Bit, type Circuit, type Gate, type Part, type Values, type Wire,
} from './circuit';
import { CHAPTERS, LEVELS, TRICKS, type Level, type Question, type Round, type Trick } from './levels';
import { emptySave, loadSave, writeSave, type SaveData } from './save';
import { TWIN, TWIN_LAMP, type View } from './view';

export type Phase = 'try' | 'full' | 'named' | 'ask' | 'right' | 'quiz' | 'ok';
export type Page = 'prove' | 'pezzi' | 'trucchi' | 'stelle';
export type GameEvent =
  | 'lever' | 'connect' | 'cut' | 'place' | 'remove' | 'pick' | 'right' | 'wrong' | 'star' | 'step' | 'off' | 'box' | 'open' | 'probe' | 'tap'
  /** un pezzo imparato: va a finire nel quaderno */
  | 'earn'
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
}

/** Una prova da scegliere: posizione delle leve, o valore di un filo. out si scopre toccandola. */
export interface Card {
  levers: Bit[];
  wire?: Bit;
  out: Bit | null;
}

const MYSTERY: Gate[] = ['AND', 'OR', 'NAND'];
const LEVEL_OF: Record<Gate, string> = { AND: 'and', OR: 'or', NOT: 'not', NAND: 'nand' };
const lit = (v: number) => (v ? 'accesa' : 'spenta');
const same = (a: string, b: Bit[]) => a === rowKey(b);
/** Il tempo per leggere una frase con calma, a sette anni. */
const reading = (s: string) => 900 + s.split(' ').length * 550;

export const levelIndex = (id: string) => LEVELS.findIndex((l) => l.id === id);
/** Le leve sono A e B, i fili di mezzo proseguono con C, D, E… */
export const wireLetter = (id: string) => String.fromCharCode(66 + Number(id.slice(1)));

export class Game {
  save: SaveData = $state(emptySave());
  screen: 'start' | 'map' | 'play' = $state('start');
  cur = $state(0);
  round = $state(0);
  phase: Phase = $state('try');
  levers: Bit[] = $state([0]);
  parts: Part[] = $state([]);
  wires: Wire[] = $state([]);
  /** risultato visto per ogni riga già provata; null = la macchina non si decide */
  seen: Record<string, number | null> = $state({});
  probes: string[] = $state([]);
  page: Page = $state('prove');
  note = $state('');
  hint = $state('');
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
  inside = $state(false);
  bookOpen = $state(true);
  peeked = $state(false);
  truth: Gate = $state('AND');
  private past: Gate[] = [];
  /** domande guidate */
  question = $state(0);
  solved = $state(false);
  private moves = 0;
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
  store() {
    if (this.persist) writeSave($state.snapshot(this.save) as SaveData);
  }

  // ---------- dove siamo ----------
  level: Level = $derived(LEVELS[this.cur]);
  def: Round | null = $derived(this.level.kind === 'build' ? this.level.rounds[this.round] : this.level.kind === 'explore' && this.round ? this.level.use! : null);
  /** Dopo l'esplorazione il pezzo si mette al lavoro: da lì in poi il banco si comporta come quelli da costruire. */
  mode: Level['kind'] = $derived(this.def ? 'build' : this.level.kind);
  leverCount: 1 | 2 = $derived(this.def ? this.def.levers : this.level.kind === 'explore' ? (this.level.gate === 'FILO' ? 1 : GATES[this.level.gate].inputs) : 2);
  rows = $derived(ROWS[this.leverCount]);
  free = $derived(this.level.kind === 'free');
  /** il banco libero parte con una lampada sola; dalla seconda tappa conta */
  counting = $derived(this.free && this.round > 0);
  /** banchi con valori sui morsetti, palline sui fili e passo passo */
  detailed = $derived(this.free || (!!this.def && !this.def.plain));
  editable = $derived(!this.busy && !this.slow && ((this.free && this.phase !== 'ask') || (!!this.def?.editable && this.phase === 'try')));
  circuit: Circuit = $derived({ parts: this.parts, wires: this.wires });
  lamps = $derived(this.counting ? ['L1', 'L2'] : this.free ? ['L2'] : ['L']);
  inner = $derived(this.detailed ? innerSources({ parts: this.parts, wires: this.whole ?? this.wires }) : []);
  canUndo = $derived(this.history.length > 0);

  stars(id: string) {
    const l = LEVELS[levelIndex(id)];
    return l.stars.map((_, i) => !!this.save.stars[id]?.[i]);
  }
  hasStar = (id: string, i: number) => !!this.save.stars[id]?.[i];
  knows = (g: Gate) => this.hasStar(LEVEL_OF[g], 0);
  hasTrick = (t: Trick) => this.hasStar(t.level, t.star);
  gateLevel = (g: Gate) => levelIndex(LEVEL_OF[g]);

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
    this.cur = level;
    this.round = round;
    this.save.level = level;
    this.phase = 'try';
    this.seen = {};
    this.probes = [];
    this.page = 'prove';
    this.note = this.hint = '';
    this.busy = this.inside = this.solved = this.peeked = false;
    this.bookOpen = true;
    this.selected = this.pending = null;
    this.streak = this.clean = this.question = 0;
    this.asking = this.hidden = false;
    this.cards = [];
    this.whole = null;
    this.slow = null;
    this.history = [];
    this.newStars = [];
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
      this.levers = r.levers === 1 ? [0] : [0, 0];
      this.parts = r.parts.map(([type, x, y], i) => ({ id: 'p' + (i + 1), type, x, y, slot: !type }));
      this.wires = r.wires.map(([from, to]) => ({ from, to }));
      this.probes = [...(r.probes ?? [])];
    } else if (l.kind === 'explore') {
      const two = l.gate !== 'FILO' && GATES[l.gate].inputs === 2;
      this.levers = two ? [0, 0] : [0];
      this.parts = l.gate === 'FILO' ? [] : [{ id: 'p1', type: l.gate, x: 0.5, y: 0.5 }];
      this.wires = l.gate === 'FILO' ? [] : [{ from: 'A', to: 'p1:0' }, ...(two ? [{ from: 'B', to: 'p1:1' }] : []), { from: 'p1', to: 'L' }];
    }
    this.screen = 'play';
    this.look();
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
    this.note = '';
    this.parts = [{ id: 'p1', type: null, box: true, x: 0.5, y: 0.5 }];
    this.wires = [{ from: 'A', to: 'p1:0' }, { from: 'B', to: 'p1:1' }, { from: 'p1', to: 'L' }];
    this.stamp++;
  }

  // ---------- comportamento ----------
  /** Quello che fa davvero la macchina con queste leve. */
  result(l: Bit[]): number | null {
    const lv = this.level;
    if (this.mode === 'explore' && lv.kind === 'explore') return lv.gate === 'FILO' ? l[0] : GATES[lv.gate].f(l[0], l[1] ?? 0);
    if (lv.kind === 'mystery') return GATES[this.truth].f(l[0], l[1]);
    const o = outputs(this.circuit, l, this.lamps);
    return o && (this.counting ? o[0] + 2 * o[1] : o[0]);
  }
  /** Quello che dovrebbe fare, se c'è una richiesta. */
  wanted(l: Bit[]): number | null {
    if (this.free) return this.counting ? l[0] + l[1] : l[0] & l[1];
    const w = this.def?.want;
    if (!w) return null;
    return Array.isArray(w) ? w[this.rows.findIndex((r) => rowKey(r) === rowKey(l))] : GATES[w].f(l[0], l[1] ?? 0);
  }
  private get hasGoal() {
    return this.free || !!this.def?.want;
  }

  private look() {
    if (this.phase === 'ask' || this.whole) return;
    if (this.slow) this.slow.at = 0;
    this.seen[rowKey(this.levers)] = this.result(this.levers);
    const full = this.rows.every((r) => rowKey(r) in this.seen);
    if (full && !this.slow && !this.busy && this.phase === 'try') {
      if (this.mode === 'explore') {
        this.phase = 'full';
        this.win(0);
      } else if (this.def?.quiz) {
        if (this.def.starFull !== undefined) this.win(this.def.starFull);
        this.phase = 'quiz';
        this.askQuestion(0);
      } else if (this.def?.want && this.parts.every((p) => p.type) && this.rows.every((r) => this.seen[rowKey(r)] === this.wanted(r))) this.succeed();
    }
    this.store();
  }

  private succeed() {
    this.phase = 'ok';
    this.hint = '';
    this.selected = this.pending = null;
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
      this.note = this.counting ? 'Uno più uno fa due! Questa macchina l’hai costruita tu.' : this.level.first.done;
    } else {
      this.win(this.def!.star);
      this.note = this.def!.done ?? ['Funziona! Tutte le prove sono giuste.', 'Ce l’hai fatta! Il quaderno torna tutto.', 'Perfetto, fa proprio quello che serve.'][(this.cur + this.round) % 3];
    }
    this.party();
  }

  // ---------- gesti del giocatore ----------
  flip(i: number) {
    if (i < this.levers.length) this.setRow(this.levers.map((x, k) => (k === i ? 1 - x : x)) as Bit[]);
  }
  setRow(row: Bit[]) {
    if (this.busy) return;
    this.stay();
    this.levers = [...row];
    this.emit('lever');
    const q = this.quiz;
    // muovere le leve non basta per spiare; dopo un errore, invece, si può curiosare
    if (this.asking) return void (this.hidden = !this.missed);
    if (this.phase !== 'ok' && this.phase !== 'ask' && this.phase !== 'right' && !this.solved) this.note = '';
    this.hint = '';
    this.look();
    if (q?.do === 'both' && !this.solved && ++this.moves >= 2) this.solve(q);
  }

  private remember() {
    this.history.push(JSON.stringify({ parts: this.parts, wires: this.wires }));
    if (this.history.length > 60) this.history.shift();
  }
  private edited() {
    this.phase = 'try';
    this.seen = {};
    this.note = this.hint = '';
    this.selected = this.pending = null;
    const ids = new Set(this.parts.map((p) => p.id));
    this.probes = this.probes.filter((p) => ids.has(p));
    if (this.free) this.save.bench = { parts: $state.snapshot(this.parts) as Part[], wires: $state.snapshot(this.wires) as Wire[] };
    this.look();
  }

  connect(a: string, b: string) {
    if (!this.editable || isOutput(a) === isOutput(b)) return;
    const [from, to] = isOutput(a) ? [a, b] : [b, a];
    this.remember();
    this.wires = [...this.wires.filter((w) => w.to !== to), { from, to }];
    this.emit('connect');
    this.edited();
  }
  disconnect(to: string) {
    if (!this.editable || !this.wires.some((w) => w.to === to)) return;
    this.remember();
    this.wires = this.wires.filter((w) => w.to !== to);
    this.emit('cut');
    this.edited();
  }
  /** Tocco su un morsetto: due tocchi collegano, come alternativa al trascinamento. */
  tapPin(t: string) {
    if (!this.editable) return;
    this.selected = null;
    if (this.pending && this.pending !== t && isOutput(this.pending) !== isOutput(t)) return this.connect(this.pending, t);
    this.pending = this.pending === t ? null : t;
    this.note = '';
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
  place(type: Gate, at?: { x: number; y: number }) {
    if (this.busy || this.slow) return;
    if (this.level.kind === 'mystery') return this.guess(type);
    if (this.quiz?.do === 'twin') return void this.compare(type);
    if (this.free) {
      this.remember();
      const n = Math.max(0, ...this.parts.map((p) => Number(p.id.slice(1)))) + 1;
      this.parts.push({ id: 'p' + n, type, ...(at ?? this.freeSpot()) });
    } else {
      const slot = this.parts.find((p) => p.slot);
      if (!slot || this.phase !== 'try') return;
      slot.type = type;
    }
    this.emit('place');
    this.edited();
  }
  private freeSpot() {
    // prima due pezzi a sinistra, uno in mezzo, due a destra; poi il punto più lontano dagli altri
    const spots = [[0, 0.1], [0, 0.9], [0.5, 0.5], [1, 0.1], [1, 0.9], [0, 0.5], [1, 0.5], [0.5, 0.05], [0.5, 0.95]].map(([x, y]) => ({ x, y }));
    const clear = spots.find((s) => this.parts.every((p) => Math.abs(p.x - s.x) > 0.55 || Math.abs(p.y - s.y) > 0.28));
    if (clear) return clear;
    const room = (s: { x: number; y: number }) => Math.min(...this.parts.map((p) => Math.hypot((p.x - s.x) * 5, (p.y - s.y) * 6)));
    return spots.reduce((a, b) => (room(b) > room(a) ? b : a));
  }
  movePart(id: string, x: number, y: number) {
    const p = this.parts.find((p) => p.id === id);
    if (!p || !this.free) return;
    p.x = x;
    p.y = y;
    this.save.bench = { parts: $state.snapshot(this.parts) as Part[], wires: $state.snapshot(this.wires) as Wire[] };
    this.store();
  }
  removePart(id: string) {
    if (!this.free || !this.editable) return;
    this.remember();
    this.parts = this.parts.filter((p) => p.id !== id);
    this.wires = this.wires.filter((w) => w.from !== id && partOf(w.to) !== id);
    this.emit('remove');
    this.edited();
  }
  undo() {
    const h = this.history.pop();
    if (!h || this.busy) return;
    const c = JSON.parse(h) as Circuit;
    this.parts = c.parts;
    this.wires = c.wires;
    this.emit('cut');
    this.edited();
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
    this.note = '';
    this.selected = null;
    this.moves = 0;
    this.wires = this.whole ?? this.wires;
    this.whole = null;
    this.setTwin(false);
    const q = this.quiz;
    if (!q) {
      this.phase = 'ok';
      this.win(this.def!.star);
      this.note = this.def!.trick!;
      this.page = 'trucchi';
      return this.party();
    }
    if (q.levers) this.levers = [...q.levers];
    if (q.do === 'twin') this.setTwin(null);
    if (q.do === 'cards') this.deal(q.cards);
    this.checkProbe();
  }
  private solve(q: Question) {
    this.solved = true;
    this.note = q.right;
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
      this.note = 'Ho rimesso le leve al loro posto. Adesso tocca il filo.';
      return this.emit('lever');
    }
    if (!this.inner.includes(from)) {
      this.note = 'Quello è l’ultimo filo. Guarda quelli con la pallina.';
      return this.emit('tap');
    }
    if (q.do === 'cut') {
      this.whole = this.wires;
      this.wires = this.wires.filter((w) => w.from !== from);
      this.emit('cut');
      return this.solve(q);
    }
    if (from === q.wire) return this.solve(q);
    this.selected = 'w' + this.wires.find((w) => w.from === from)!.to; // il filo acceso si illumina: di lì la corrente passa
    this.note = q.wrong!;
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
    this.wires = [...wires, ...[0, 1].slice(0, inputs).map((n) => ({ from: this.leverCount === 1 ? 'A' : 'AB'[n], to: `${TWIN}:${n}` })), { from: TWIN, to: TWIN_LAMP }];
  }
  twin = $derived(this.parts.some((p) => p.id === TWIN));
  /** Le stesse leve muovono la macchina e il pezzo messo accanto: le lampade vanno sempre insieme? */
  private async compare(type: Gate) {
    const q = this.quiz;
    if (q?.do !== 'twin' || this.solved) return;
    this.busy = true;
    const me = ++this.run;
    this.setTwin(type);
    this.emit('place');
    this.note = `Provo tutte le leve con ${type} accanto…`;
    await this.pause(0.8);
    for (const r of this.rows) {
      if (me !== this.run) return;
      this.levers = [...r];
      this.emit('lever');
      await this.pause(1);
      if (me !== this.run) return;
      if (this.result(r) !== outputs(this.circuit, r, [TWIN_LAMP])![0]) {
        this.note = `Con ${this.describe(r)} una lampada è accesa e l’altra no. ${type} non è uguale: prova un altro pezzo.`;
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
    return new Promise((f) => setTimeout(f, this.pace * k));
  }

  // ---------- previsioni ----------
  /** La scatola è chiusa e la corrente staccata: in quali prove si accenderà la lampada? */
  private ask() {
    this.phase = 'ask';
    this.inside = this.bookOpen = this.peeked = false;
    this.note = '';
    if (this.leverCount === 1) this.levers = [0]; // con il ponte alzato non si vede la risposta
    this.deal(this.rows.map((levers) => ({ levers })));
  }
  private deal(cards: { levers: Bit[]; wire?: Bit }[]) {
    this.cards = cards.map((c) => ({ ...c, out: null, at: this.random() })).sort((a, b) => a.at - b.at);
    this.asking = this.hidden = true;
    this.missed = false;
    this.emit('off');
  }
  /** Si tocca una prova e la macchina la fa davvero: le leve si muovono e la lampada risponde. */
  choose(i: number) {
    const c = this.cards[i], q = this.quiz;
    if (!c || this.busy || this.slow) return;
    this.stay();
    const again = c.out !== null || !this.asking;
    this.levers = [...c.levers];
    this.hidden = false;
    c.out = this.result(c.levers) as Bit;
    this.emit('lever');
    if (again) return;
    if (!c.out) {
      this.missed = true;
      this.inside = !q; // la scatola si apre e si vede dove si ferma la corrente
      this.note = q ? q.wrong! : `Qui resta spenta. Guarda ${this.leverCount === 1 ? 'il ponte' : 'i ponti'}: dove si ferma la corrente?`;
      return this.emit('wrong');
    }
    if (this.cards.some((k) => k.out === null && this.result(k.levers))) {
      this.note = 'Sì, si accende! Ma non è l’unica prova giusta.';
      return this.emit('right');
    }
    this.asking = false;
    for (const k of this.cards) k.out = this.result(k.levers) as Bit;
    if (q) return this.solve(q);
    this.win(1);
    if (!this.missed && !this.peeked) this.win(2);
    this.inside = false;
    this.bookOpen = true;
    const l = this.level, n = this.cards.filter((k) => k.out).length;
    this.note = l.kind === 'explore' && l.use ? `${n === 1 ? 'Si accende solo così' : 'Le hai trovate tutte'}: ${l.gate} adesso è tuo!` : 'Giusto! Il ponte non ha più segreti.';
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
      this.note = `Non può essere ${g}: con ${this.describe(r)} la lampada sarebbe ${lit(GATES[g].f(r[0], r[1]))}. Qui invece è ${lit(this.seen[rowKey(r)]!)}.`;
      return this.emit('wrong');
    }
    const others = MYSTERY.filter((x) => x !== g && fits(x));
    if (others.length) {
      this.note = `Potrebbe essere. Ma finora anche ${others.join(' e ')} farebbe così. Quale prova ti toglie il dubbio?`;
      return this.emit('tap');
    }
    this.phase = 'right';
    this.streak++;
    this.clean = tried.length <= 2 ? this.clean + 1 : 0;
    this.parts[0].type = g;
    this.note = `Scoperto: è ${g}! ${tried.length === 1 ? 'Ti è bastata una prova.' : `Ti sono bastate ${tried.length} prove.`}`;
    this.emit('open');
    this.win(0);
    if (this.streak >= 3) this.win(1);
    if (this.clean >= 3) this.win(2);
    if (this.streak === 3) this.party();
    else {
      this.later('mystery', reading(this.note));
    }
    this.store();
  }

  // ---------- collaudo ----------
  private async test() {
    if (this.parts.some((p) => !p.type)) {
      this.note = 'C’è ancora un posto vuoto. Scegli un pezzo qui sotto.';
      return this.emit('wrong');
    }
    this.busy = true;
    const me = ++this.run;
    this.selected = this.pending = null;
    this.seen = {};
    this.hint = '';
    for (const r of this.rows) {
      this.levers = [...r];
      const o = this.result(r);
      this.seen[rowKey(r)] = o;
      this.note = `Provo con ${this.describe(r)}…`;
      this.emit('lever');
      await this.pause(1);
      if (me !== this.run) return;
      if (o !== this.wanted(r)) {
        this.busy = false;
        this.fail(r, o);
        return;
      }
    }
    this.busy = false;
    this.succeed();
    this.store();
  }
  private fail(r: Bit[], o: number | null) {
    const w = this.wanted(r)!;
    if (o === null) {
      this.note = `Con ${this.describe(r)} la macchina non riesce a decidersi.`;
      this.hint = 'Segui i fili con il dito. Ce n’è uno che torna indietro?';
    } else if (this.counting && this.level.kind === 'free') {
      this.note = `Con ${this.describe(r)} la macchina dice ${o}. Deve dire ${w}.`;
      const lamp = (o & 1) !== (w & 1) ? 1 : 2;
      this.hint = lamp === 1 && !this.hasStar('somma', 1) ? this.level.hint : `Guarda la lampada che vale ${lamp}: qui è ${o & lamp ? 'accesa, ma dovrebbe restare spenta. Segui il filo acceso all’indietro: da dove arriva?' : 'spenta, ma dovrebbe accendersi. In quali prove ti serve accesa?'}`;
    } else {
      this.note = `Con ${this.describe(r)} la macchina fa ${o}. Deve fare ${w}.`;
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
      this.note = this.wires.some((w) => isLamp(w.to)) ? 'Un filo torna indietro: così il segnale gira in tondo.' : 'Prima porta un filo fino alla lampada.';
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
    if (id && this.inner.includes(id) && !this.probes.includes(id)) this.probes = [...this.probes, id];
    this.emit('step');
  }
  /** Le sorgenti il cui valore è già arrivato, in modalità passo passo. */
  private known = $derived(this.slow ? new Set(['A', 'B', ...this.slow.order.slice(0, this.slow.at)]) : null);
  dark = $derived(!!this.slow && this.slow.at <= this.slow.order.length);

  private slowText(): string {
    const { at, order } = this.slow!;
    const [a, b] = this.levers;
    if (!at) return this.leverCount === 1 ? `Si parte: la leva A dà ${a}.` : `Si parte: la leva A dà ${a}, la leva B dà ${b}.`;
    const v = simulate(this.circuit, this.levers).values;
    if (at > order.length) {
      if (this.counting) return `Lampada da 1: ${read(this.circuit, v, 'L1') ? 'accesa' : 'spenta'}. Lampada da 2: ${read(this.circuit, v, 'L2') ? 'accesa' : 'spenta'}. La macchina dice ${this.result(this.levers)}.`;
      const o = read(this.circuit, v, this.lamps[0]);
      return `La ${this.def?.lampName ?? 'lampada'} riceve ${o}: ${o ? 'si accende' : 'resta spenta'}.`;
    }
    const id = order[at - 1];
    const type = this.parts.find((p) => p.id === id)!.type!;
    const x = read(this.circuit, v, id + ':0');
    const y = read(this.circuit, v, id + ':1');
    const o = v[id]!;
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
  message: string = $derived.by(() => {
    if (this.slow) return this.slowText();
    if (this.note) return this.note;
    const l = this.level;
    if (this.phase === 'ask') return `Quando si accende la lampada? ${this.leverCount === 1 ? 'Tocca la prova giusta.' : 'Tocca tutte le prove giuste.'}`;
    if (this.mode === 'explore' && l.kind === 'explore') return { full: l.full, named: l.named ?? '' }[this.phase as string] ?? l.intro;
    if (this.quiz) return this.quiz.text;
    if (this.pending) return 'Ora tocca il morsetto dove deve arrivare il filo.';
    if (this.def) return this.def.intro;
    if (l.kind !== 'free') return l.kind === 'mystery' ? l.intro : '';
    if (this.parts.length) {
      const o = this.seen[rowKey(this.levers)];
      if (o === null) return 'Un filo torna indietro e la macchina non riesce a decidersi.';
      const w = this.wanted(this.levers)!;
      if (o !== undefined && this.wires.length) {
        if (!this.counting) return o === w ? 'Con queste leve è giusto. E con le altre?' : `Con queste leve la lampada deve stare ${lit(w)}.`;
        return o === w ? 'Qui il numero è giusto. E con le altre leve?' : `Leve su: ${w}. La macchina dice ${o}.`;
      }
    }
    return !this.counting ? l.first.intro : this.hasStar(l.id, 1) ? l.again : l.intro;
  });

  actions: Action[] = $derived(this.buttons().map((a) => (this.auto?.id === a.id ? { ...a, wait: this.auto.ms } : a)));
  private buttons(): Action[] {
    const l = this.level;
    const last = this.cur === LEVELS.length - 1;
    const next: Action = { id: 'next', label: 'Livello dopo', main: true };
    const tables: Action = { id: 'tables', label: this.tables ? 'Nascondi le tabelle' : 'Mostra le tabelle' };
    if (this.slow) return this.slow.at > this.slow.order.length ? [{ id: 'slow-end', label: 'Fine', main: true }, { id: 'slow-restart', label: 'Da capo' }] : [{ id: 'slow-next', label: 'Avanti', main: true }, { id: 'slow-end', label: 'Fine' }];
    if (this.mode === 'explore' && l.kind === 'explore') {
      if (this.phase === 'full') return [{ id: 'close', label: l.gate === 'FILO' ? 'Mettiti alla prova' : 'Chiudi la scatola', main: true }];
      if (this.phase === 'named') return [{ id: 'ask', label: 'Mettiti alla prova', main: true }, { id: 'inside', label: this.inside ? 'Chiudi la scatola' : 'Guarda dentro' }];
      return this.phase === 'ask' && !this.asking ? [l.use ? { ...next, label: 'Mettilo al lavoro' } : next, { id: 'ask', label: 'Ancora' }] : [];
    }
    if (l.kind === 'mystery') {
      if (this.phase === 'right') return this.streak >= 3 ? [next, { id: 'mystery-again', label: 'Ancora' }] : [{ id: 'mystery', label: 'Prossima scatola', main: true }];
      return [tables];
    }
    if (this.phase === 'quiz') return this.solved ? [{ id: 'question', label: 'Avanti', main: true }] : [];
    if (this.phase === 'ok') {
      if (this.counting) return [{ id: 'clear', label: 'Cerca un’altra soluzione', main: true }];
      if (!this.lastRound) return [{ id: 'next', label: this.def?.quiz && l.kind === 'build' && l.rounds[this.round + 1].want ? 'Rimontala' : 'Avanti', main: true }];
      return last ? [] : [next];
    }
    if (this.def?.quiz) return [];
    return [
      { id: 'test', label: this.busy ? 'Collaudo…' : 'Collauda', main: true },
      ...(this.hint ? [{ id: 'hint', label: 'Un indizio' }] : []),
      ...(this.def && !this.def.editable ? [tables] : []),
      ...(this.def?.editable ? [{ id: 'restart', label: 'Ricomincia' }] : []),
    ];
  }

  act(id: string) {
    this.stay();
    if (this.busy) return;
    switch (id) {
      case 'close':
        if (this.level.kind === 'explore' && this.level.gate === 'FILO') return this.ask();
        this.phase = 'named';
        this.inside = false;
        return this.emit('box');
      case 'inside':
        this.inside = !this.inside;
        return this.emit('box');
      case 'ask': return this.ask();
      case 'mystery-again':
        this.streak = this.clean = 0;
      // falls through
      case 'mystery':
        this.newMystery();
        return this.look();
      case 'question': return this.askQuestion(this.question + 1);
      case 'test': return void this.test();
      case 'hint':
        this.note = this.hint;
        this.hint = '';
        return this.emit('tap');
      case 'tables':
        this.tables = !this.tables;
        return this.emit('tap');
      case 'restart': return this.start(this.cur, this.round);
      case 'clear':
        this.remember();
        this.parts = [];
        this.wires = [];
        this.emit('remove');
        return this.edited();
      case 'slow': return this.startSlow();
      case 'slow-next': return this.step(this.slow!.at + 1);
      case 'slow-restart': return this.step(0);
      case 'slow-end':
        this.slow = null;
        this.checkProbe();
        this.look();
        return this.emit('tap');
      case 'next': return this.next();
    }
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
    this.look();
    if (this.level.kind === 'free') this.note = this.level.intro;
    this.emit('place');
  }
  /** Chi esce dal livello ferma anche i collaudi e i passaggi automatici. */
  leave() {
    this.run++;
    this.busy = false;
    this.stay();
    this.screen = 'map';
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
  canSlow = $derived(this.detailed && !this.busy && !this.slow && this.wires.length > 0 && !this.asking && !this.whole && !this.twin);
  tray: Gate[] = $derived.by(() => {
    const l = this.level;
    if (l.kind === 'mystery') return this.phase === 'try' ? MYSTERY : [];
    if (this.free) return ALL_GATES;
    if (this.twin) return this.solved ? [] : ['AND', 'OR', 'NOT'];
    if (!this.parts.some((p) => p.slot)) return [];
    // dopo l'esplorazione ci sono solo i pezzi incontrati fin lì
    return l.kind === 'explore' ? ALL_GATES.filter((_, i) => i <= ALL_GATES.indexOf(l.gate as Gate)) : ALL_GATES;
  });

  describe(l: Bit[]) {
    if (l.length === 1) return l[0] ? 'la leva su' : 'la leva giù';
    return ['tutte e due le leve giù', 'solo la leva B su', 'solo la leva A su', 'tutte e due le leve su'][l[0] * 2 + l[1]];
  }

  // ---------- quaderno ----------
  columns: Column[] = $derived.by(() => {
    const l = this.level, compare = this.mode === 'explore' && l.kind === 'explore' ? l.compare : undefined;
    const c: Column[] = [{ id: 'A', head: 'A' }];
    if (this.leverCount === 2) c.push({ id: 'B', head: 'B' });
    if (compare) c.push({ id: 'cmp', head: compare });
    for (const b of this.def?.badgeColumns ?? []) c.push({ id: 'src:' + b.source, head: 'filo ' + b.name });
    for (const id of this.inner) if (this.probes.includes(id)) c.push({ id: 'src:' + id, head: 'filo ' + wireLetter(id), sub: this.parts.find((p) => p.id === id)?.type ?? '' });
    if (this.hasGoal) c.push({ id: 'want', head: this.counting ? 'leve su' : 'deve fare' });
    c.push({ id: 'out', head: this.counting ? 'dice' : this.hasGoal ? 'fa' : compare ? 'questo' : (this.def?.lampName ?? 'lampada') });
    return c;
  });
  /** undefined = riga non ancora provata */
  cell(col: Column, row: Bit[]): number | null | undefined {
    if (col.id === 'A') return row[0];
    if (col.id === 'B') return row[1];
    if (col.id === 'want') return this.wanted(row);
    if (col.id === 'cmp') return GATES[(this.level as { compare: Gate }).compare].f(row[0], row[1]);
    const key = rowKey(row);
    const now = same(key, this.levers);
    if (!(key in this.seen)) return undefined;
    if (col.id === 'out') return (now && this.dark) || (this.asking && this.quiz) ? undefined : this.seen[key];
    const src = col.id.slice(4);
    if (now && this.known && !this.known.has(src)) return undefined;
    return simulate({ parts: this.parts, wires: this.whole ?? this.wires }, row).values[src];
  }
  get stepColumn() {
    return this.slow && this.slow.at ? 'src:' + this.slow.order[this.slow.at - 1] : null;
  }

  // ---------- cosa deve disegnare la scena ----------
  view: View = $derived.by(() => {
    const l = this.level, gate = this.mode === 'explore' && l.kind === 'explore' ? l.gate : null, q = this.quiz;
    const open = !!gate && (gate === 'FILO' || this.phase === 'try' || this.phase === 'full' || this.inside);
    const c = this.circuit;
    const v: Values = simulate(c, this.levers).values;
    if (l.kind === 'mystery') v.p1 = this.result(this.levers) as Bit;
    if (this.hidden) for (const w of this.wires) if (isLamp(w.to)) v[w.from] = null; // il pezzo che accende la lampada non fa la spia
    if (this.known) for (const p of this.parts) if (!this.known.has(p.id)) v[p.id] = null;
    const fresh = this.slow ? (this.slow.at ? [this.slow.order[this.slow.at - 1]] : ['A', 'B']) : [];
    const lampValue = (id: string): Bit | null => {
      if (this.hidden || this.dark) return null;
      if (gate) return this.result(this.levers) as Bit;
      return read(c, v, id);
    };
    const names = this.def?.leverNames;
    return {
      key: `${this.cur}/${this.free ? 0 : this.round}/${this.stamp}`,
      scene: open ? 'bridges' : 'bench',
      gate,
      levers: this.levers.map((on, i) => ({ on, label: names?.[i] ?? [] })),
      lamps: this.free
        ? this.lamps.map((id) => ({ id, kind: 'bulb' as const, value: lampValue(id), label: 'vale ' + id[1] }))
        : [
          { id: 'L', kind: this.def?.object ?? 'bulb', value: lampValue('L'), label: this.def?.lampName ?? 'lampada' },
          ...(this.twin ? [{ id: TWIN_LAMP, kind: 'bulb' as const, value: lampValue(TWIN_LAMP), label: '' }] : []),
        ],
      parts: this.parts.map((p) => ({
        id: p.id, type: p.type, box: !!p.box, x: p.x, y: p.y,
        inputs: [read(c, v, p.id + ':0'), read(c, v, p.id + ':1')], out: v[p.id],
        active: !!this.slow && this.slow.order[this.slow.at - 1] === p.id, selected: this.selected === p.id,
      })),
      wires: this.wires.map((w) => ({ ...w, value: v[w.from], travel: fresh.includes(w.from), selected: this.selected === 'w' + w.to })),
      probes: this.inner.filter((id) => this.wires.some((w) => w.from === id && !isLamp(w.to))).map((id) => ({ id, letter: wireLetter(id), value: v[id], on: this.probes.includes(id) })),
      badges: this.def?.badges ?? {},
      digits: this.detailed,
      hidden: this.hidden,
      editable: this.editable,
      touch: !!q && !this.solved && (q.do === 'touch' || q.do === 'cut'),
      free: this.free,
      pending: this.pending,
      plates: this.counting ? { up: this.levers[0] + this.levers[1], says: this.dark ? null : this.result(this.levers) } : null,
    };
  });
}

export { TRICKS, LEVELS };
