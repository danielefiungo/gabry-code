import { inputsOf, isLamp, isTransistor, partOf } from '../game/circuit';
import { TWIN, TWIN_LAMP, type View } from '../game/view';

export type XY = [number, number];
export const BENCH_H = 8.4;
const PIN_X = 1.16;
const PIN_Y = 0.4;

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
  }
  get left() { return -this.W / 2 + this.LW; }
  get right() { return this.W / 2 - this.RW; }
  get narrow() { return this.W < 12; }
  fromTop(f: number) { return this.H / 2 - f * this.H; }

  get partScale() {
    if (this.view.loose) return this.narrow ? 0.8 : 0.92;
    if (this.view.parts.filter((p) => p.id !== TWIN).length === 1) return this.narrow ? 1.2 : 1.4;
    return this.narrow ? 0.86 : 1.04;
  }
  /** Il pezzo di confronto è più piccolo degli altri: deve stare tra la macchina e il bordo. */
  scaleOf(id: string) {
    return id === TWIN ? (this.narrow ? 0.8 : 0.92) : this.partScale;
  }
  /** Distanza dei pezzi dal bordo del pannello: sui banchi già montati gli spazi tra i morsetti sono tutti uguali. */
  private get margin() {
    const s = this.partScale;
    const gap = this.view.loose ? (this.narrow ? 0.5 : 0.8) : (this.right - this.left - 4 * PIN_X * s) / 3;
    return PIN_X * s + Math.max(0.34, Math.min(1.15, gap));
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
    const m = this.margin;
    return [this.left + m + p.x * (this.right - this.left - 2 * m), this.H / 2 - 1.05 - p.y * (this.H - 2.1)];
  }
  /** Dalla scena alle coordinate 0–1 del banco. */
  norm([x, y]: XY) {
    const m = this.margin;
    const c = (v: number) => Math.max(0, Math.min(1, v));
    return { x: c((x - this.left - m) / (this.right - this.left - 2 * m)), y: c((this.H / 2 - 1.05 - y) / (this.H - 2.1)) };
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
    if (t === 'A' || t === 'B') return [this.left, this.lever(t === 'A' ? 0 : 1)[1]];
    if (t === 'P') return [this.battery[0] + 1.05, this.battery[1]];
    if (isLamp(t)) return [this.right, this.lamp(t)[1]];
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
