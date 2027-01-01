import { LEVERS, inputsOf, isLamp, isLever, isOutput, isTransistor, outsOf, partOf, wireId } from '../game/circuit';
import { TWIN, TWIN_LAMP, type View } from '../game/view';
import { route, type Track } from './route';

export type XY = [number, number];
export const BENCH_H = 8.4;
/** I telefoni, in verticale e in orizzontale: le stesse misure delle regole in fondo a Play.svelte. */
export const PHONE = '(max-width: 599px) and (min-height: 521px), (max-height: 520px) and (orientation: landscape)';
/** Altezza delle strisce + e −, sopra e sotto la zona di lavoro. */
export const RAIL = 0.7;
/** Altezza della striscia dei comandi, quando sta sopra la zona di lavoro. */
const BAND = 2.55;
const PIN_X = 1.16;
const PIN_Y = 0.4;
/** Le altezze dei morsetti su un lato di un pezzo, dall'alto in basso. */
export const rowsOf = (n: number): number[] => ({ 1: [0], 2: [PIN_Y, -PIN_Y], 3: [0.64, 0, -0.64], 4: [0.93, 0.31, -0.31, -0.93] })[n] ?? [];
/** I morsetti di leve e lampade stanno appena fuori dalla zona di lavoro: lo spazio dentro serve ai fili. */
const OUT = 0.2;

/** Dove stanno le cose sul banco, in unità della scena. L'asse y va verso l'alto. */
export class Layout {
  W = 14;
  H = BENCH_H;
  LW = 2.4;
  RW = 3.1;
  view!: View;
  phone = false;
  /** quanto manca a ogni pezzo per arrivare al suo posto, mentre si riordina */
  shift = new Map<string, XY>();

  /**
   * Sul telefono, dove ci sono tanti fili, leve e lampade stanno in una striscia in alto e la zona di lavoro prende tutta la larghezza.
   * I fili delle leve non si stendono: al loro posto c'è una bandierina con la lettera.
   */
  get band() { return this.phone && !!this.view?.wide; }

  resize(aspect: number, phone = false) {
    this.phone = phone;
    if (this.band) {
      this.W = 9.6;
      this.H = Math.min(13, Math.max(BENCH_H, this.W / (aspect * 0.98)));
      this.LW = this.RW = 0.3;
      return;
    }
    this.H = BENCH_H;
    this.W = Math.min(15.6, Math.max(9.6, this.H * aspect * 0.98));
    const k = (this.W - 9.6) / 6;
    this.LW = 1.95 + 0.5 * k;
    this.RW = 2.35 + 0.8 * k;
    // dove si costruisce da zero lo spazio è dei pezzi: leve e lampade si fanno più in là
    if (this.narrow && this.view?.loose && this.view.lamps.every((l) => l.kind === 'bulb')) {
      this.LW *= 0.8;
      this.RW *= 0.77;
    }
  }
  get left() { return -this.W / 2 + this.LW; }
  get right() { return this.W / 2 - this.RW; }
  /** La zona di lavoro, dall'alto in basso. */
  get top() { return this.H / 2 - (this.band ? BAND : RAIL); }
  get bottom() { return (this.band ? 0.28 : RAIL) - this.H / 2; }
  get narrow() { return this.W < 12; }
  fromTop(f: number) { return this.H / 2 - f * this.H; }

  get partScale(): number {
    if (this.band && !this.view.loose) return [1, 0.8, 0.8, 0.7][Math.max(0, Math.min(3, this.view.parts.length - 3))]; // pochi pezzi, ognuno al suo posto: possono essere grandi
    if (this.band) return [0.84, 0.8, 0.76, 0.72, 0.69, 0.66][Math.max(0, Math.min(5, this.view.parts.length - 4))];
    if (this.view.loose) return (this.narrow ? 0.75 : 0.9) * this.crowd;
    if (this.view.parts.filter((p) => p.id !== TWIN).length === 1) return this.narrow ? 1.2 : 1.4;
    const many = this.view.parts.length > 5 ? 0.88 : 1;
    if (this.fan) return (this.narrow ? 0.8 : 1) * many;
    return (this.narrow ? 0.86 : 1.04) * many;
  }
  /** Sul banco libero i pezzi sono grandi finché sono pochi: da cinque in su si stringono per lasciare posto ai fili. */
  get crowd() {
    if (this.band) return Math.min(1, this.partScale / 0.75);
    return this.view.loose ? [1, 0.92, 0.85, 0.78, 0.74][Math.max(0, Math.min(4, this.view.parts.length - 4))] : 1;
  }
  /** Le palline con la lettera si stringono più dei pezzi: devono stare tra uno e l'altro. */
  get bead() {
    return this.crowd ** 1.7 * (this.band ? 0.82 : 1);
  }
  /** Il pezzo di confronto è più piccolo degli altri: deve stare tra la macchina e il bordo. */
  scaleOf(id: string) {
    return id === TWIN ? (this.narrow ? 0.8 : 0.92) : this.partScale;
  }
  /** Più leve e due colonne di pezzi: davanti alla prima i fili di A e di B si incrociano, e ci vuole un corridoio. */
  private get fan() {
    const v = this.view;
    return !v.loose && v.levers.length > 1 && v.parts.some((p) => p.x === 0) && v.parts.some((p) => p.x === 1);
  }
  /** Distanza dei pezzi dal bordo sinistro e da quello destro della zona di lavoro. */
  private get margins(): [number, number] {
    const w = this.right - this.left, half = PIN_X * this.partScale;
    const both = (l: number, r = l): [number, number] => [half + l, half + r];
    if (this.band) return both(this.view.loose ? 0.95 : 1.35, 0.55); // a sinistra ci sta la bandierina
    if (this.view.loose) return this.narrow ? both(0.82, 0.5) : both(1.05, 0.8);
    const free = w - 4 * half;
    if (this.fan) return both(Math.min(1.6, (free + 2 * OUT) * 0.66) - OUT, Math.min(1.15, Math.max(0.45, (free + 2 * OUT) * 0.24)) - OUT);
    return both(Math.max(0.34, Math.min(1.15, free / 3)));
  }
  /** Le leve con un nome lo portano di fianco: nella striscia sotto non c'è posto. */
  get named() { return this.view.levers.some((l) => l.label.length); }
  lever(i: number): XY {
    const n = this.view.levers.length;
    if (this.band) return [0.85 - this.W / 2 + i * this.pace + (n > 3 && i > 1 ? 0.3 : 0), this.H / 2 - 1.18]; // con quattro leve i numeri sono due, uno ogni due leve
    const f = n === 1 ? 0.47 : n === 3 ? [0.17, 0.46, 0.75][i] : n === 4 ? [0.15, 0.355, 0.605, 0.81][i] : this.view.loose ? [0.2, this.view.free ? 0.52 : 0.6][i] : [0.25, 0.68][i];
    return [this.left - this.LW * 0.52, this.fromTop(f)];
  }
  /** Da una leva all'altra, nella striscia in alto. */
  private get pace() {
    if (this.view.levers.length < 3) return this.named ? 2.95 : 1.3;
    return !this.named || this.view.levers.length > 3 ? 1.2 : this.view.lamps.length > 1 ? 1.75 : 2.15;
  }
  /** Dove sta il nome della leva: nella striscia di fianco, a metà strada dalla prossima. 0 = sotto. Con quattro leve sono puntini, e stanno a sinistra. */
  get beside() {
    if (this.view.levers.length > 3) return this.band ? -0.8 : -0.95;
    if (!this.band) return 0;
    return this.view.levers.length < 3 ? 1.5 : this.pace / 2 / this.leverScale;
  }
  /** Con tre o quattro leve ognuna è un po' più piccola: devono starci anche i nomi. */
  get leverScale() {
    const n = this.view.levers.length;
    if (this.band) return n > 2 ? 0.78 : 0.86;
    return (this.narrow ? 0.98 : 1.08) * (n > 3 ? 0.68 : n > 2 ? 0.84 : 1);
  }
  lamp(id: string): XY {
    const v = this.view;
    if (this.band && (v.show || v.lamps.length > 2)) return [this.W / 2 - 0.62 - (v.lamps.length - 1 - v.lamps.findIndex((l) => l.id === id)) * 0.98, this.H / 2 - 1.98];
    if (v.show) return [this.right + (this.narrow ? 0.84 : 0.92), this.fromTop(v.lamps.find((l) => l.id === id)!.at!)];
    if (this.band) return [this.W / 2 - (id === 'L1' ? 0.95 : id === 'L2' ? 2.55 : 1.3), this.H / 2 - 0.88];
    const at = this.view.lamps.find((l) => l.id === id)?.at;
    return [this.W / 2 - this.RW * 0.48, this.fromTop(at ?? (id === 'L1' ? 0.17 : id === 'L2' ? 0.5 : id === TWIN_LAMP ? 0.875 : 0.47))];
  }
  /** L'oggetto che raccoglie tutte le lampade, e quanto è grande. */
  get showcase(): { at: XY; scale: number } {
    if (this.band && this.view.levers.length > 3) return { at: [1.14, this.H / 2 - 1.24], scale: 0.62 }; // tra le leve, che lì non hanno il nome di fianco, e le tesserine
    if (this.band) return { at: [this.W / 2 - 0.62 - (this.view.lamps.length - 1) * 0.49, this.H / 2 - 0.82], scale: 0.5 };
    // con due lampade in mezzo non c'è nessuna tesserina: l'oggetto può allargarsi
    const wide = this.RW - (this.view.lamps.length < 3 ? 0.5 : this.view.lamps.length < 4 ? 1.3 : 1.22);
    return { at: [this.W / 2 - 0.12 - wide / 2, 0], scale: wide / 2.6 };
  }
  part(p: { id?: string; x: number; y: number }): XY {
    const [m, n] = this.margins, [a, b] = this.rows, [dx, dy] = this.shift.get(p.id ?? '') ?? [0, 0];
    const low = this.band && this.H < 9 && this.view.low?.[this.view.parts.findIndex((q) => q.id === p.id)], [x, y] = low || [p.x, p.y];
    return [this.left + m + x * (this.right - this.left - m - n) + dx, a - y * (a - b) + dy];
  }
  /** La prima e l'ultima fila di pezzi. Nella striscia alta, sopra la prima passano i fili delle lampade. */
  private get rows(): [number, number] {
    if (this.band && !this.view.loose) return [this.top - 1.2, this.bottom + 1.9]; // in basso c'è posto per i messaggi
    return this.band ? [this.top - 1.35, this.bottom + 0.75] : [this.H / 2 - 1.05, 1.05 - this.H / 2];
  }
  /** Dalla scena alle coordinate 0–1 del banco. */
  norm([x, y]: XY) {
    const [m, n] = this.margins, [a, b] = this.rows;
    const c = (v: number) => Math.max(0, Math.min(1, v));
    return { x: c((x - this.left - m) / (this.right - this.left - m - n)), y: c((a - y) / (a - b)) };
  }
  inside([x, y]: XY) {
    if (this.band) return Math.abs(x) < this.W / 2 + 0.3 && Math.abs(y) < this.H / 2; // chi arriva fin sulla striscia torna in prima fila
    return x > this.left && x < this.right && Math.abs(y) < this.H / 2;
  }
  /** La pila sdraiata in alto a sinistra: la punta tocca il suo morsetto. */
  get battery(): XY {
    return [this.left + 0.66, this.fromTop(0.14)];
  }
  /** Un transistor, o il posto vuoto che lo aspetta: la strada in alto, il comando in basso. */
  bridge(p: View['parts'][number]) {
    return isTransistor(p.type) || (!p.type && this.view.battery);
  }
  /** Quanti ingressi mostra un pezzo: il posto vuoto ne ha quanti le leve. */
  inputs(p: View['parts'][number]) {
    if (this.bridge(p) || p.box) return 2;
    return p.type ? inputsOf(p.type) : Math.min(2, this.view.levers.length);
  }
  /** Mezza altezza di un pezzo: chi ha più di due morsetti per lato è più alto. */
  private tall(p: View['parts'][number]) {
    return p.type === 'CONTA' || p.type === 'CASSETTI' ? 1.05 : p.type === 'MEMORIA' ? 1.25 : 0.72;
  }
  /** Il pezzo sotto il dito. Il corpo serve sempre a spostarlo; i morsetti si prendono da fuori, dove c'è posto per il dito. */
  grab([x, y]: XY): string | null {
    const s = this.partScale;
    let best: string | null = null, least = Infinity;
    for (const p of this.view.parts) {
      const [a, b] = this.part(p), dx = x - a, dy = Math.abs(y - b), d = Math.hypot(dx, dy);
      if (dx > -0.78 * s && dx < 0.84 * s && dy < Math.max(0.62, 0.8 * s) && d < least) {
        least = d;
        best = p.id;
      }
    }
    return best;
  }
  /** Il posto di ogni pezzo, anche mentre sta ancora scivolando per arrivarci. */
  private get homes(): XY[] {
    return this.view.parts.map(({ x, y }) => this.part({ x, y }));
  }
  /** Sotto questa distanza, in altezza, due pezzi si coprono i morsetti e le bandierine; con tanti pezzi ci si accontenta. */
  private get near() {
    return this.view.parts.length < 9 ? 1.45 : 1.2;
  }
  /** Dove si posa un pezzo lasciato qui: se c'è già qualcosa, nel posto libero più vicino. */
  settle(at: XY, id = '', others = this.homes.filter((_, i) => this.view.parts[i].id !== id)): XY {
    const s = this.partScale, a = this.part({ x: 0, y: 0 }), b = this.part({ x: 1, y: 1 });
    const on = ([x, y]: XY): XY => [Math.max(a[0], Math.min(b[0], x)), Math.max(b[1], Math.min(a[1], y))];
    const here = on(at);
    for (const [wide, tall] of [[2.3, this.near + 0.1], [2.1, 1.25]]) // se il banco è pieno ci si stringe un po'
      for (let r = 0; r < 7; r += 0.12)
        for (let n = 0; n < (r ? 16 : 1); n++) {
          const q = on([here[0] + r * Math.cos((n * Math.PI) / 8), here[1] + r * Math.sin((n * Math.PI) / 8)]);
          if (others.every((o) => Math.abs(o[0] - q[0]) > wide * s || Math.abs(o[1] - q[1]) > tall * s)) return q;
        }
    return here;
  }
  /** Sul telefono: i pezzi finiti uno sull'altro, perché se n'è aggiunto uno o si è girato lo schermo, e il posto libero più vicino. */
  apart(): Map<string, { x: number; y: number }> {
    const out = new Map<string, { x: number; y: number }>(), s = this.partScale, now = this.homes;
    if (!this.band || !this.view.loose) return out;
    this.view.parts.forEach((p, i) => {
      const [x, y] = now[i];
      if (!now.some((o, j) => j < i && Math.abs(o[0] - x) < 2 * s && Math.abs(o[1] - y) < this.near * s)) return;
      const at = this.settle([x, y], p.id, now.filter((_, j) => j !== i));
      if (Math.hypot(at[0] - x, at[1] - y) < 0.05) return; // non c'è posto: resta dov'è
      now[i] = at;
      out.set(p.id, this.norm(at));
    });
    return out;
  }
  /** Un filo che parte da una leva, dove le leve hanno le bandierine. */
  flagged(w: { from: string }) {
    return this.band && isLever(w.from);
  }
  /** Il centro della bandierina, attaccata al morsetto. */
  flag(to: string): XY {
    const [x, y] = this.pin(to);
    return this.below(to) ? [x, y - 0.8] : [x - 0.82 * this.partScale, y];
  }
  /** Con più di due lampade in fila la bandierina sta sotto il morsetto: di fianco c'è quello vicino. */
  below(to: string) {
    return this.band && isLamp(to) && this.view.lamps.length > 2;
  }
  /** Le strade dei fili appoggiati sulla breadboard. */
  tracks(wires: { from: string; to: string }[]): Map<string, Track> {
    const k = this.crowd, s = this.partScale, laid = wires.filter((w) => !this.flagged(w));
    if (!laid.length) return new Map();
    return route(laid.map((w) => ({ id: wireId(w), net: w.from, a: this.pin(w.from), b: this.pin(w.to) })), {
      boxes: [
        ...this.view.parts.map((p) => ({ x: this.part(p)[0], y: this.part(p)[1], w: 1.02 * this.scaleOf(p.id), h: this.tall(p) * this.scaleOf(p.id) })),
        ...wires.filter((w) => this.flagged(w)).map((w) => ({ x: this.flag(w.to)[0] - 0.1 * s, y: this.flag(w.to)[1], w: 0.42 * s, h: 0.3 * s })),
      ],
      pins: this.pins().map((t) => ({ x: this.pin(t)[0], y: this.pin(t)[1], r: 0.4 * (t[0] === 'p' ? k : 1), dir: t === 'P' || isOutput(t) ? 1 : -1 })),
      left: this.left - OUT, right: this.right + OUT, lane: 0.29, stub: 0.4 * k,
      bottom: this.band ? this.bottom + 0.25 : 0.45 - this.H / 2, top: this.band ? this.top - 0.3 : this.H / 2 - 0.45,
    });
  }
  pin(t: string, at?: XY): XY {
    if (this.band && isLever(t)) return [this.lever(LEVERS.indexOf(t))[0], this.top - 0.3];
    if (this.band && isLamp(t)) return [this.lamp(t)[0], this.top - 0.3];
    if (isLever(t)) return [this.left - OUT, this.lever(LEVERS.indexOf(t))[1]];
    if (t === 'P') return [this.battery[0] + 1.05, this.battery[1]];
    if (isLamp(t)) return [this.right + OUT, this.lamp(t)[1]];
    const p = this.view.parts.find((p) => p.id === partOf(t));
    if (!p) return [0, 0];
    const [x, y] = at ?? this.part(p);
    const s = this.scaleOf(p.id);
    const n = t.split(':')[1];
    const outs = outsOf(p);
    if (n === undefined) return [x + PIN_X * s, y + (this.bridge(p) ? PIN_Y : rowsOf(outs.length)[outs.indexOf(t)]) * s];
    return [x - PIN_X * s, y + rowsOf(this.inputs(p))[Number(n)] * s];
  }
  pins(): string[] {
    return [
      ...this.view.levers.map((_, i) => LEVERS[i]),
      ...(this.view.battery ? ['P'] : []),
      ...this.view.lamps.map((l) => l.id),
      ...this.view.parts.flatMap((p) => [...outsOf(p), ...rowsOf(this.inputs(p)).map((_, n) => `${p.id}:${n}`)]),
    ];
  }
}
