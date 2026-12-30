import { inputsOf, isLamp, isTransistor, partOf } from '../game/circuit';
import { TWIN, TWIN_LAMP, type View } from '../game/view';

export type XY = [number, number];
export const BENCH_H = 8.4;
const PIN_X = 1.16;
const PIN_Y = 0.4;
/** I morsetti di leve e lampade stanno appena fuori dalla zona di lavoro: lo spazio dentro serve ai fili. */
const OUT = 0.2;

/** Dove stanno le cose sul banco, in unità della scena. L'asse y va verso l'alto. */
export class Layout {
  W = 14;
  H = BENCH_H;
  LW = 2.4;
  RW = 3.1;
  view!: View;

  resize(aspect: number) {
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
  get narrow() { return this.W < 12; }
  fromTop(f: number) { return this.H / 2 - f * this.H; }

  get partScale() {
    if (this.view.loose) return (this.narrow ? 0.75 : 0.9) * this.crowd;
    if (this.view.parts.filter((p) => p.id !== TWIN).length === 1) return this.narrow ? 1.2 : 1.4;
    if (this.fan) return this.narrow ? 0.8 : 1;
    return this.narrow ? 0.86 : 1.04;
  }
  /** Sul banco libero i pezzi sono grandi finché sono pochi: da cinque in su si stringono per lasciare posto ai fili. */
  get crowd() {
    return this.view.loose ? [1, 0.92, 0.85, 0.78, 0.74][Math.max(0, Math.min(4, this.view.parts.length - 4))] : 1;
  }
  /** Le palline con la lettera si stringono più dei pezzi: devono stare tra uno e l'altro. */
  get bead() {
    return this.crowd ** 1.7;
  }
  /** Il pezzo di confronto è più piccolo degli altri: deve stare tra la macchina e il bordo. */
  scaleOf(id: string) {
    return id === TWIN ? (this.narrow ? 0.8 : 0.92) : this.partScale;
  }
  /** Due leve e due colonne di pezzi: davanti alla prima i fili di A e di B si incrociano, e ci vuole un corridoio. */
  private get fan() {
    const v = this.view;
    return !v.loose && v.levers.length === 2 && v.parts.some((p) => p.x === 0) && v.parts.some((p) => p.x === 1);
  }
  /** Distanza dei pezzi dal bordo sinistro e da quello destro della zona di lavoro. */
  private get margins(): [number, number] {
    const w = this.right - this.left, half = PIN_X * this.partScale;
    const both = (l: number, r = l): [number, number] => [half + l, half + r];
    if (this.view.loose) return this.narrow ? both(0.82, 0.5) : both(1.05, 0.8);
    const free = w - 4 * half;
    if (this.fan) return both(Math.min(1.6, (free + 2 * OUT) * 0.66) - OUT, Math.min(1.15, Math.max(0.45, (free + 2 * OUT) * 0.24)) - OUT);
    return both(Math.max(0.34, Math.min(1.15, free / 3)));
  }
  lever(i: number): XY {
    const f = this.view.levers.length === 1 ? 0.47 : this.view.loose ? [0.2, this.view.free ? 0.52 : 0.6][i] : [0.25, 0.68][i];
    return [this.left - this.LW * 0.52, this.fromTop(f)];
  }
  lamp(id: string): XY {
    const at = this.view.lamps.find((l) => l.id === id)?.at;
    return [this.W / 2 - this.RW * 0.48, this.fromTop(at ?? (id === 'L1' ? 0.17 : id === 'L2' ? 0.5 : id === TWIN_LAMP ? 0.875 : 0.47))];
  }
  part(p: { x: number; y: number }): XY {
    const [m, n] = this.margins;
    return [this.left + m + p.x * (this.right - this.left - m - n), this.H / 2 - 1.05 - p.y * (this.H - 2.1)];
  }
  /** Dalla scena alle coordinate 0–1 del banco. */
  norm([x, y]: XY) {
    const [m, n] = this.margins;
    const c = (v: number) => Math.max(0, Math.min(1, v));
    return { x: c((x - this.left - m) / (this.right - this.left - m - n)), y: c((this.H / 2 - 1.05 - y) / (this.H - 2.1)) };
  }
  inside([x, y]: XY) {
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
    return p.type ? inputsOf(p.type) : this.view.levers.length;
  }
  pin(t: string, at?: XY): XY {
    if (t === 'A' || t === 'B') return [this.left - OUT, this.lever(t === 'A' ? 0 : 1)[1]];
    if (t === 'P') return [this.battery[0] + 1.05, this.battery[1]];
    if (isLamp(t)) return [this.right + OUT, this.lamp(t)[1]];
    const p = this.view.parts.find((p) => p.id === partOf(t));
    if (!p) return [0, 0];
    const [x, y] = at ?? this.part(p);
    const s = this.scaleOf(p.id);
    const n = t.split(':')[1];
    if (n === undefined) return [x + PIN_X * s, y + (this.bridge(p) ? PIN_Y * s : 0)];
    return [x - PIN_X * s, y + (this.inputs(p) === 1 && n === '0' ? 0 : (n === '0' ? 1 : -1) * PIN_Y * s)];
  }
  pins(): string[] {
    return [
      ...this.view.levers.map((_, i) => 'AB'[i]),
      ...(this.view.battery ? ['P'] : []),
      ...this.view.lamps.map((l) => l.id),
      ...this.view.parts.flatMap((p) => [p.id, p.id + ':0', ...(this.inputs(p) === 2 ? [p.id + ':1'] : [])]),
    ];
  }
}
