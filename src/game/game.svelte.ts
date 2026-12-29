import {
  ALL_GATES, GATES, ROWS, innerSources, isLamp, isOutput, outputs, partOf, read, rowKey, signalOrder, simulate,
  type Bit, type Circuit, type Gate, type Part, type Values, type Wire,
} from './circuit';
import { LEVELS, TRICKS, type BuildLevel, type Level, type Question, type Round, type Trick } from './levels';
import { emptySave, loadSave, writeSave, type SaveData } from './save';
import type { View } from './view';

export type Phase = 'try' | 'full' | 'named' | 'ask' | 'right' | 'quiz' | 'ok';
export type Page = 'prove' | 'pezzi' | 'trucchi' | 'stelle';
export type GameEvent =
  | 'lever' | 'connect' | 'cut' | 'place' | 'remove' | 'pick' | 'right' | 'wrong' | 'star' | 'win' | 'step' | 'cover' | 'box' | 'open' | 'probe' | 'tap';
export interface Action {
  id: string;
  label: string;
  main?: boolean;
}
export interface Column {
  id: string;
  head: string;
  sub?: string;
}

const MYSTERY: Gate[] = ['AND', 'OR', 'NAND'];
const LEVEL_OF: Record<Gate, string> = { AND: 'and', OR: 'or', NOT: 'not', NAND: 'nand' };
const lit = (v: number) => (v ? 'accesa' : 'spenta');
const same = (a: string, b: Bit[]) => a === rowKey(b);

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
  /** previsioni e scatole misteriose */
  streak = $state(0);
  clean = $state(0);
  answer: Bit | null = $state(null);
  inside = $state(false);
  bookOpen = $state(true);
  peeked = $state(false);
  truth: Gate = $state('AND');
  private past: Gate[] = [];
  /** domande guidate */
  question = $state(0);
  solved = $state(false);
  /** passo passo */
  slow: { at: number; order: string[] } | null = $state(null);
  newStars: string[] = $state([]);

  private stamp = $state(0);
  private run = 0;
  private asked: string[] = [];
  private lastAsked = '';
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
  def: Round | null = $derived(this.level.kind === 'build' ? this.level.rounds[this.round] : null);
  leverCount: 1 | 2 = $derived(
    this.level.kind === 'build' ? this.def!.levers : this.level.kind === 'explore' ? (this.level.gate === 'FILO' ? 1 : GATES[this.level.gate].inputs) : 2,
  );
  rows = $derived(ROWS[this.leverCount]);
  free = $derived(this.level.kind === 'free');
  /** banchi con valori sui morsetti, palline sui fili e passo passo */
  detailed = $derived(this.level.kind === 'free' || (this.level.kind === 'build' && this.level.id !== 'manca'));
  editable = $derived(!this.busy && !this.slow && ((this.free && this.phase !== 'ask') || (!!this.def?.editable && this.phase === 'try')));
  circuit: Circuit = $derived({ parts: this.parts, wires: this.wires });
  lamps = $derived(this.free ? ['L1', 'L2'] : ['L']);
  inner = $derived(this.detailed ? innerSources(this.circuit) : []);
  canUndo = $derived(this.history.length > 0);

  stars(id: string) {
    const l = LEVELS[levelIndex(id)];
    return l.stars.map((_, i) => !!this.save.stars[id]?.[i]);
  }
  hasStar = (id: string, i: number) => !!this.save.stars[id]?.[i];
  knows = (g: Gate) => this.hasStar(LEVEL_OF[g], 0);
  hasTrick = (t: Trick) => this.hasStar(t.level, t.star);
  gateLevel = (g: Gate) => levelIndex(LEVEL_OF[g]);

  private win(i: number) {
    const l = this.level;
    if (this.hasStar(l.id, i)) return;
    const s = l.stars.map((_, k) => this.save.stars[l.id]?.[k] ?? 0);
    s[i] = 1;
    this.save.stars[l.id] = s;
    this.newStars.push(l.stars[i]);
    this.emit('star');
  }

  // ---------- inizio di un livello ----------
  start(level: number, round = 0) {
    this.run++;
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
    this.answer = null;
    this.slow = null;
    this.asked = [];
    this.history = [];
    this.newStars = [];
    this.stamp++;
    const l = LEVELS[level];
    if (l.kind === 'mystery') this.newMystery();
    else if (l.kind === 'free') {
      this.levers = [0, 0];
      this.parts = $state.snapshot(this.save.bench.parts) as Part[];
      this.wires = $state.snapshot(this.save.bench.wires) as Wire[];
    } else if (l.kind === 'build') {
      const r = l.rounds[round];
      this.levers = r.levers === 1 ? [0] : [0, 0];
      this.parts = r.parts.map(([type, x, y], i) => ({ id: 'p' + (i + 1), type, x, y, slot: !type }));
      this.wires = r.wires.map(([from, to]) => ({ from, to }));
      this.probes = [...(r.probes ?? [])];
    } else {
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
    if (lv.kind === 'explore') return lv.gate === 'FILO' ? l[0] : GATES[lv.gate].f(l[0], l[1] ?? 0);
    if (lv.kind === 'mystery') return GATES[this.truth].f(l[0], l[1]);
    const o = outputs(this.circuit, l, this.lamps);
    return o && (this.free ? o[0] + 2 * o[1] : o[0]);
  }
  /** Quello che dovrebbe fare, se c'è una richiesta. */
  wanted(l: Bit[]): number | null {
    if (this.free) return l[0] + l[1];
    const w = this.def?.want;
    if (!w) return null;
    return Array.isArray(w) ? w[this.rows.findIndex((r) => rowKey(r) === rowKey(l))] : GATES[w].f(l[0], l[1] ?? 0);
  }
  private get hasGoal() {
    return this.free || !!this.def?.want;
  }

  private look() {
    if (this.phase === 'ask') return;
    if (this.slow) this.slow.at = 0;
    this.seen[rowKey(this.levers)] = this.result(this.levers);
    const full = this.rows.every((r) => rowKey(r) in this.seen);
    if (full && !this.slow && !this.busy && this.phase === 'try') {
      if (this.level.kind === 'explore') {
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
    if (this.free) {
      this.win(0);
      if (this.parts.length <= 4) this.win(1);
      if (this.parts.length && this.parts.every((p) => p.type === 'NAND')) this.win(2);
      this.note = 'Uno più uno fa due! Questa macchina l’hai costruita tu.';
    } else {
      this.win(this.def!.star);
      this.note = this.def!.done ?? ['Funziona! Tutte le prove sono giuste.', 'Ce l’hai fatta! Il quaderno torna tutto.', 'Perfetto, fa proprio quello che serve.'][(this.cur + this.round) % 3];
    }
    this.emit('win');
  }

  // ---------- gesti del giocatore ----------
  flip(i: number) {
    if (this.busy || this.phase === 'ask' || this.phase === 'right' || i >= this.levers.length) return;
    this.levers[i] = (1 - this.levers[i]) as Bit;
    this.afterLevers();
  }
  setRow(row: Bit[]) {
    if (this.busy || this.phase === 'ask' || this.phase === 'right') return;
    this.levers = [...row];
    this.afterLevers();
  }
  private afterLevers() {
    this.emit('lever');
    if (this.phase !== 'ok' && !this.solved) this.note = '';
    this.hint = '';
    this.look();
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
    if (this.busy || this.slow) return;
    this.probes = this.probes.includes(id) ? this.probes.filter((p) => p !== id) : [...this.probes, id];
    this.page = 'prove';
    this.emit('probe');
    this.checkTouch();
  }

  // ---------- domande guidate ----------
  private get quiz(): Question | undefined {
    return this.phase === 'quiz' ? this.def?.quiz?.[this.question] : undefined;
  }
  private askQuestion(i: number) {
    this.question = i;
    this.solved = false;
    this.note = '';
    const q = this.def!.quiz![i];
    if (!q) {
      this.phase = 'ok';
      this.win(this.def!.star);
      this.note = this.def!.trick!;
      this.page = 'trucchi';
      this.emit('win');
      return;
    }
    if (q.levers) this.levers = [...q.levers];
    this.checkTouch();
  }
  private checkTouch() {
    const q = this.quiz;
    if (q?.touch && !this.solved && this.probes.includes(q.touch)) {
      this.solved = true;
      this.note = q.right;
      this.emit('right');
    }
  }
  private choose(i: number) {
    const q = this.quiz;
    if (!q) return;
    this.solved = i === q.answer;
    this.note = this.solved ? q.right : q.wrong!;
    this.emit(this.solved ? 'right' : 'wrong');
  }

  // ---------- previsioni ----------
  private ask() {
    if (!this.asked.length) this.asked = this.rows.map(rowKey).sort(() => this.random() - 0.5);
    let q = this.asked.pop()!;
    if (q === this.lastAsked && this.asked.length) {
      this.asked.unshift(q);
      q = this.asked.pop()!;
    }
    this.lastAsked = q;
    this.levers = [...q].map(Number) as Bit[];
    this.phase = 'ask';
    this.answer = null;
    this.inside = this.bookOpen = this.peeked = false;
    this.note = '';
    this.emit('cover');
  }
  private reply(a: Bit) {
    const o = this.result(this.levers)!;
    const ok = a === o;
    this.answer = a;
    this.streak = ok ? this.streak + 1 : 0;
    this.clean = ok && !this.peeked ? this.clean + 1 : 0;
    this.inside = !ok;
    this.note = ok
      ? this.streak >= 3 ? 'Tre di fila! Questo pezzo non ha più segreti.' : `Esatto, è ${lit(o)}.`
      : `Questa volta è ${lit(o)}. Guarda i ponti: ${o ? 'da dove passa la corrente?' : 'dove si ferma la corrente?'}`;
    this.emit(ok ? 'right' : 'wrong');
    if (this.streak >= 3) this.win(1);
    if (this.clean >= 3) this.win(2);
    if (this.streak === 3) this.emit('win');
    this.store();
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
    if (this.streak === 3) this.emit('win');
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
      await new Promise((f) => setTimeout(f, this.pace));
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
    } else if (this.free) {
      this.note = `Con ${this.describe(r)} la macchina dice ${o}. Deve dire ${w}.`;
      const lamp = (o & 1) !== (w & 1) ? 1 : 2;
      this.hint = `Guarda la lampada che vale ${lamp}: qui è ${o & lamp ? 'accesa, ma dovrebbe restare spenta. Segui il filo acceso all’indietro: da dove arriva?' : 'spenta, ma dovrebbe accendersi. In quali prove ti serve accesa?'}`;
    } else {
      this.note = `Con ${this.describe(r)} la macchina fa ${o}. Deve fare ${w}.`;
      this.hint = this.def!.hint!;
    }
    this.emit('wrong');
  }

  // ---------- passo passo ----------
  private startSlow() {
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
      if (this.free) return `Lampada da 1: ${read(this.circuit, v, 'L1') ? 'accesa' : 'spenta'}. Lampada da 2: ${read(this.circuit, v, 'L2') ? 'accesa' : 'spenta'}. La macchina dice ${this.result(this.levers)}.`;
      const o = read(this.circuit, v, 'L');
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
    if (l.kind === 'explore') return { full: l.full, named: l.named ?? '', ask: 'Ho coperto la lampada. Secondo te è accesa o spenta?' }[this.phase as string] ?? l.intro;
    if (this.quiz) return this.quiz.text;
    if (this.pending) return 'Ora tocca il morsetto dove deve arrivare il filo.';
    if (l.kind === 'build') return this.def!.intro;
    if (l.kind === 'free' && this.parts.length) {
      const o = this.seen[rowKey(this.levers)];
      if (o === null) return 'Un filo torna indietro e la macchina non riesce a decidersi.';
      if (o !== undefined && this.wires.length) return o === this.wanted(this.levers) ? 'Qui il numero è giusto. E con le altre leve?' : `Leve su: ${this.wanted(this.levers)}. La macchina dice ${o}.`;
    }
    return l.intro;
  });

  actions: Action[] = $derived.by(() => {
    const l = this.level;
    const last = this.cur === LEVELS.length - 1;
    const next: Action = { id: 'next', label: 'Livello dopo', main: true };
    const tables: Action = { id: 'tables', label: this.tables ? 'Nascondi le tabelle' : 'Mostra le tabelle' };
    if (this.slow) return this.slow.at > this.slow.order.length ? [{ id: 'slow-end', label: 'Fine', main: true }, { id: 'slow-restart', label: 'Da capo' }] : [{ id: 'slow-next', label: 'Avanti', main: true }, { id: 'slow-end', label: 'Fine' }];
    if (l.kind === 'explore') {
      if (this.phase === 'full') return [{ id: 'close', label: l.gate === 'FILO' ? 'Copri la lampada' : 'Chiudi la scatola', main: true }];
      if (this.phase === 'named') return [{ id: 'ask', label: 'Copri la lampada', main: true }, { id: 'inside', label: this.inside ? 'Chiudi la scatola' : 'Guarda dentro' }];
      if (this.phase === 'ask') {
        if (this.answer === null) return [{ id: 'yes', label: 'Accesa', main: true }, { id: 'no', label: 'Spenta' }];
        return this.streak >= 3 ? [next, { id: 'again', label: 'Ancora' }] : [{ id: 'ask', label: 'Un’altra', main: true }];
      }
      return [];
    }
    if (l.kind === 'mystery') {
      if (this.phase === 'right') return this.streak >= 3 ? [next, { id: 'mystery-again', label: 'Ancora' }] : [{ id: 'mystery', label: 'Prossima scatola', main: true }];
      return [tables];
    }
    if (this.phase === 'quiz') return this.solved ? [{ id: 'question', label: 'Avanti', main: true }] : (this.quiz?.choices ?? []).map((label, i) => ({ id: 'choice-' + i, label }));
    if (this.phase === 'ok') {
      if (l.kind === 'free') return [{ id: 'clear', label: 'Cerca un’altra soluzione', main: true }];
      if (this.round < l.rounds.length - 1) return [{ id: 'next', label: l.rounds[this.round + 1].want && this.def!.quiz ? 'Rimontala' : 'Avanti', main: true }];
      return last ? [] : [next];
    }
    if (this.def?.quiz) return [];
    return [
      { id: 'test', label: this.busy ? 'Collaudo…' : 'Collauda', main: true },
      ...(this.hint ? [{ id: 'hint', label: 'Un indizio' }] : []),
      ...(l.kind === 'build' && !this.def!.editable ? [tables] : []),
      ...(this.def?.editable ? [{ id: 'restart', label: 'Ricomincia' }] : []),
    ];
  });

  act(id: string) {
    if (this.busy) return;
    const q = /^choice-(\d)$/.exec(id);
    if (q) return this.choose(Number(q[1]));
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
      case 'again':
        this.streak = this.clean = 0;
        return this.ask();
      case 'yes': return this.reply(1);
      case 'no': return this.reply(0);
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
        this.checkTouch();
        this.look();
        return this.emit('tap');
      case 'next': return this.next();
    }
  }
  next() {
    const l = this.level;
    if (l.kind === 'build' && this.round < l.rounds.length - 1) return this.start(this.cur, this.round + 1);
    if (this.cur < LEVELS.length - 1) this.start(this.cur + 1);
  }
  openStar(i: number) {
    if (this.level.kind === 'build') this.start(this.cur, (this.level as BuildLevel).starRound[i]);
  }
  openBook() {
    this.bookOpen = !this.bookOpen;
    if (this.bookOpen && this.answer === null) this.peeked = true;
    this.emit('tap');
  }
  bookHidden = $derived(this.phase === 'ask' && !this.bookOpen);
  canSlow = $derived(this.detailed && !this.busy && !this.slow && this.wires.length > 0);
  tray: Gate[] = $derived(
    this.level.kind === 'mystery' ? (this.phase === 'try' ? MYSTERY : []) : this.free ? ALL_GATES : this.parts.some((p) => p.slot) ? ALL_GATES : [],
  );

  describe(l: Bit[]) {
    if (l.length === 1) return l[0] ? 'la leva su' : 'la leva giù';
    return ['tutte e due le leve giù', 'solo la leva B su', 'solo la leva A su', 'tutte e due le leve su'][l[0] * 2 + l[1]];
  }

  // ---------- quaderno ----------
  columns: Column[] = $derived.by(() => {
    const l = this.level;
    const c: Column[] = [{ id: 'A', head: 'A' }];
    if (this.leverCount === 2) c.push({ id: 'B', head: 'B' });
    if (l.kind === 'explore' && l.compare) c.push({ id: 'cmp', head: l.compare });
    for (const b of this.def?.badgeColumns ?? []) c.push({ id: 'src:' + b.source, head: 'filo ' + b.name });
    for (const id of this.inner) if (this.probes.includes(id)) c.push({ id: 'src:' + id, head: 'filo ' + wireLetter(id), sub: this.parts.find((p) => p.id === id)?.type ?? '' });
    if (this.hasGoal) c.push({ id: 'want', head: this.free ? 'leve su' : 'deve fare' });
    c.push({ id: 'out', head: this.free ? 'dice' : this.hasGoal ? 'fa' : l.kind === 'explore' && l.compare ? 'questo' : (this.def?.lampName ?? 'lampada') });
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
    if (col.id === 'out') return now && this.dark ? undefined : this.seen[key];
    const src = col.id.slice(4);
    if (now && this.known && !this.known.has(src)) return undefined;
    return simulate(this.circuit, row).values[src];
  }
  get stepColumn() {
    return this.slow && this.slow.at ? 'src:' + this.slow.order[this.slow.at - 1] : null;
  }

  // ---------- cosa deve disegnare la scena ----------
  view: View = $derived.by(() => {
    const l = this.level;
    const open = l.kind === 'explore' && (l.gate === 'FILO' || this.phase === 'try' || this.phase === 'full' || this.inside);
    const covered = this.phase === 'ask' && this.answer === null;
    const c = this.circuit;
    const v: Values = simulate(c, this.levers).values;
    if (l.kind === 'mystery') v.p1 = this.result(this.levers) as Bit;
    if (covered) for (const p of this.parts) v[p.id] = null;
    if (this.known) for (const p of this.parts) if (!this.known.has(p.id)) v[p.id] = null;
    const fresh = this.slow ? (this.slow.at ? [this.slow.order[this.slow.at - 1]] : ['A', 'B']) : [];
    const lampValue = (id: string): Bit | null => {
      if (covered || this.dark) return null;
      if (l.kind === 'explore') return this.result(this.levers) as Bit;
      return read(c, v, id);
    };
    const names = this.def?.leverNames;
    return {
      key: `${this.cur}/${this.round}/${this.stamp}`,
      scene: open ? 'bridges' : 'bench',
      gate: l.kind === 'explore' ? l.gate : null,
      levers: this.levers.map((on, i) => ({ on, label: names?.[i] ?? [] })),
      lamps: this.free
        ? [1, 2].map((n) => ({ id: 'L' + n, kind: 'bulb' as const, value: lampValue('L' + n), covered: false, label: 'vale ' + n }))
        : [{ id: 'L', kind: this.def?.object ?? 'bulb', value: lampValue('L'), covered, label: this.def?.lampName ?? 'lampada' }],
      parts: this.parts.map((p) => ({
        id: p.id, type: p.type, box: !!p.box, x: p.x, y: p.y,
        inputs: [read(c, v, p.id + ':0'), read(c, v, p.id + ':1')], out: v[p.id],
        active: !!this.slow && this.slow.order[this.slow.at - 1] === p.id, selected: this.selected === p.id,
      })),
      wires: this.wires.map((w) => ({ ...w, value: v[w.from], travel: fresh.includes(w.from), selected: this.selected === 'w' + w.to })),
      probes: this.inner.map((id) => ({ id, letter: wireLetter(id), value: v[id], on: this.probes.includes(id) })),
      badges: this.def?.badges ?? {},
      digits: this.detailed,
      editable: this.editable,
      free: this.free,
      pending: this.pending,
      plates: this.free ? { up: this.levers[0] + this.levers[1], says: this.dark ? null : this.result(this.levers) } : null,
    };
  });
}

export { TRICKS, LEVELS };
