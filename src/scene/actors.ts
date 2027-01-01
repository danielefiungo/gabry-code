// Gli elementi del banco: leve, pezzi, morsetti, fili, ponti.
import * as THREE from 'three';
import { LEVERS, type Bit } from '../game/circuit';
import { LEVER_TINTS, type View } from '../game/view';
import { ROAD_Y, battery, legs, pieceBody, type Body } from './components';
import { C, Label, Tweens, ball, box, disc, dispose, ease, mat, mesh, metal, rod, signal } from './kit';
import type { Layout, XY } from './layout';
import type { Track } from './route';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const WIRE_Z = 0.36;

/** Un percorso lungo cui scorrono le perle di corrente. */
export interface Flow {
  length: number;
  /** le luci viaggiano a distanza fissa: dove due fili fanno la stessa strada si sovrappongono */
  even?: boolean;
  /** quanto sono grandi le luci, se non sono quelle solite */
  size?: number;
  at(t: number, out: THREE.Vector3): void;
}

export class Lever {
  group = new THREE.Group();
  private stick = new THREE.Group();
  private letter: Label;
  private name = new Label(2.1, 0.9, 46, 600, C.white);
  private angle = -0.85;
  constructor(i: number, private tw: Tweens) {
    const steel = metal('steel');
    this.group.add(box(0.95, 1.6, 0.24, metal('satin'), 0, 0, 0.12, 0.12), box(0.26, 1.05, 0.05, mat('#1a2c2e'), 0, 0, 0.245, 0.02));
    for (const [x, y] of [[-0.34, 0.65], [0.34, 0.65], [-0.34, -0.65], [0.34, -0.65]]) this.group.add(disc(0.065, 0.05, steel, x, y, 0.25, 12));
    this.stick.position.z = 0.16;
    this.stick.add(rod(V(0, 0, 0), V(0, 0, 0.95), 0.1, steel), ball(0.36, mat(LEVER_TINTS[i], { rough: 0.25 }), 0, 0, 1.02));
    this.letter = new Label(0.5, 0.5, 112).text(LEVERS[i]);
    this.name.position.set(0, -1.36, 0.05);
    this.group.add(this.stick, this.letter, this.name);
    this.pose(this.angle);
  }
  private pose(a: number) {
    this.angle = a;
    this.stick.rotation.x = -a;
    this.letter.position.set(0, Math.sin(a) * 1.02 - 0.1, 0.16 + Math.cos(a) * 1.02 + 0.38);
  }
  /** beside: il nome sta di fianco alla leva, a questa distanza, invece che sotto */
  set(on: Bit, label: string[], instant: boolean, beside = 0) {
    this.name.text((beside < 0 ? [...(label[0] ?? '')] : label).join('\n'));
    this.name.position.set(beside, beside ? 0 : label.length > 1 ? -1.36 : -1.16, 0.05);
    const from = this.angle, to = on ? 0.85 : -0.85;
    if (Math.abs(from - to) < 0.001) return;
    if (instant) this.pose(to);
    else this.tw.run(0.32, (k) => this.pose(from + (to - from) * k), { key: this, ease: ease.back });
  }
  /** «Muovimi»: la leva accenna il movimento e torna al suo posto. */
  wave(times: number) {
    const rest = this.angle > 0 ? 0.85 : -0.85;
    if (this.tw.calm) return;
    this.tw.run(0.5 * times, (k) => this.pose(rest - Math.sign(rest) * 0.62 * Math.abs(Math.sin(k * times * Math.PI))), { key: this, ease: (t) => t });
  }
  /** Dove sta il pomello, nella scena. */
  get knob() {
    return V(this.group.position.x, this.group.position.y + Math.sin(this.angle) * 1.02 * this.group.scale.y, 1.2);
  }
}

/** Un pulsante: resta giù finché non lo si lascia. Da fuori si usa come una leva. */
export class PushButton {
  group = new THREE.Group();
  private cap = new THREE.Group();
  private name = new Label(2.1, 0.9, 46, 600, C.white);
  private down = 0;
  constructor(i: number, private tw: Tweens) {
    const steel = metal('steel');
    this.group.add(box(1.16, 1.16, 0.24, metal('satin'), 0, 0, 0.12, 0.14), disc(0.49, 0.12, mat('#1a2c2e', { rough: 0.5 }), 0, 0, 0.26, 36));
    for (const x of [-0.45, 0.45]) for (const y of [-0.45, 0.45]) this.group.add(disc(0.06, 0.05, steel, x, y, 0.25, 12));
    const letter = new Label(0.5, 0.5, 112).text(LEVERS[i]);
    letter.position.z = 0.35;
    this.cap.add(mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.5, 36).rotateX(Math.PI / 2), mat(LEVER_TINTS[i], { rough: 0.25 }), 0, 0, 0.05), letter);
    this.group.add(this.cap, this.name);
    this.pose(0);
  }
  private pose(k: number) {
    this.down = k;
    this.cap.position.z = 0.56 - 0.3 * k;
  }
  set(on: Bit, label: string[], instant: boolean, beside = 0) {
    this.name.text((beside < 0 ? [...(label[0] ?? '')] : label).join('\n'));
    this.name.position.set(beside, beside ? 0 : label.length > 1 ? -1.16 : -0.94, 0.05);
    const from = this.down;
    if (from === on) return;
    if (instant) this.pose(on);
    else this.tw.run(0.12, (k) => this.pose(from + (on - from) * k), { key: this, ease: ease.out });
  }
  wave(times: number) {
    if (!this.tw.calm) this.tw.run(0.5 * times, (k) => this.pose(0.8 * Math.abs(Math.sin(k * times * Math.PI))), { key: this, ease: (t) => t });
  }
  get knob() {
    return V(this.group.position.x, this.group.position.y, 1);
  }
}

/** L'anello che si allarga intorno a quello che si può toccare. */
let ringMap: THREE.CanvasTexture | null = null;
export function ping(at: THREE.Vector3, size: number) {
  if (!ringMap) {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d')!;
    // bordo scuro: si vede anche sulla plastica chiara
    for (const [w, color] of [[34, C.ink], [20, C.on]] as const) {
      g.lineWidth = w;
      g.strokeStyle = color;
      g.beginPath();
      g.arc(128, 128, 106, 0, Math.PI * 2);
      g.stroke();
    }
    ringMap = new THREE.CanvasTexture(c);
    ringMap.colorSpace = THREE.SRGBColorSpace;
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.MeshBasicMaterial({ map: ringMap, transparent: true, depthTest: false, toneMapped: false }));
  m.position.copy(at);
  m.scale.setScalar(size);
  m.renderOrder = 7;
  return m;
}

/** Il tratteggio dei posti da riempire, con o senza punto di domanda. */
const slots = new Map<string, THREE.CanvasTexture>();
function slotTexture(mark: string) {
  const known = slots.get(mark);
  if (known) return known;
  const c = document.createElement('canvas');
  c.width = 400;
  c.height = 300;
  const g = c.getContext('2d')!;
  g.fillStyle = 'rgba(8,42,47,.85)';
  g.strokeStyle = C.on;
  g.lineWidth = 12;
  g.setLineDash([34, 22]);
  g.beginPath();
  g.roundRect(12, 12, 376, 276, 44);
  g.fill();
  g.stroke();
  g.font = '800 170px Lexend, sans-serif';
  g.fillStyle = C.on;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(mark, 200, 162);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  slots.set(mark, t);
  return t;
}
function slotPlane(mark: string) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 1.54), new THREE.MeshBasicMaterial({ map: slotTexture(mark), transparent: true, toneMapped: false }));
  m.position.z = 0.09;
  return m;
}
const LED_COLORS = ['#ff5a4d', '#4fd672', '#4aa8ff'];

export class PartActor {
  group = new THREE.Group();
  private body: THREE.Object3D | null = null;
  private live: Body | null = null;
  private stubs: { mesh: THREE.Mesh; out: boolean; n: number }[] = [];
  private halo: THREE.Mesh;
  private kind = '';
  private at: XY = [0, 0];
  constructor(private tw: Tweens) {
    this.halo = mesh(new THREE.TorusGeometry(1.22, 0.06, 10, 48), mat('#ffffff', { glow: 0.6 }), 0, 0, 0.1);
    this.halo.castShadow = false;
    this.halo.scale.set(1, 0.86, 1);
    this.halo.visible = false;
    this.group.add(this.halo);
  }
  set(p: View['parts'][number], l: Layout, instant: boolean) {
    const s = l.scaleOf(p.id);
    const kind = (p.type ?? (p.box ? 'box' : 'slot')) + (p.rev || '');
    if (kind !== this.kind) {
      const first = !this.kind;
      const old = this.body;
      this.kind = kind;
      // i LED del citofono hanno il colore della loro leva
      const colors = l.view.levers.length > 1 ? LEVER_TINTS : LED_COLORS, n = Number(p.id.slice(1)) - 1;
      this.live = p.type ? pieceBody(p.type, this.tw, colors[n % colors.length]) : null;
      this.body = this.live?.group ?? (p.box ? crate() : slotPlane('?'));
      if (p.type === 'FILO') this.body.add(slotPlane(''));
      const b = this.body;
      this.group.add(b);
      for (const x of this.stubs) this.group.remove(x.mesh);
      this.stubs = legs(p.type, l.inputs(p) === 2, l.bridge(p)).map(({ out, n, y, x }) => {
        const side = out ? 1 : -1;
        return { out, n, mesh: rod(V(side * 1.16, y, WIRE_Z), V(side * x, y, WIRE_Z), 0.075, signal(0)) };
      });
      for (const x of this.stubs) this.group.add(x.mesh);
      if (old) {
        if (p.box && p.type) this.tw.run(0.35, (k) => old.scale.setScalar(1 + k * 0.5 - Math.max(0, k - 0.4) * 2.4), { end: () => this.group.remove(old) });
        else this.group.remove(old);
      }
      if (!instant) {
        const rest = b.position.z;
        this.tw.run(first ? 0.4 : 0.5, (k) => {
          b.position.z = rest + (1 - k) * 2.6;
          b.scale.setScalar(0.6 + 0.4 * k);
        }, { key: b, ease: ease.bounce });
      }
    }
    this.live?.set(p, instant);
    for (const x of this.stubs) x.mesh.material = signal(x.out ? p.outs[x.n] : p.inputs[x.n]);
    this.halo.visible = p.active || p.selected;
    this.halo.material = p.active ? mat('#ffffff', { glow: 0.6 }) : mat(C.on, { glow: 0.5 });
    this.group.scale.setScalar(s);
    this.move(l.part(p), 0, instant);
  }
  move(to: XY, lift: number, instant: boolean) {
    const from: XY = [this.group.position.x, this.group.position.y], z = this.group.position.z;
    if (instant || (this.at[0] === to[0] && this.at[1] === to[1] && z === lift)) this.group.position.set(to[0], to[1], lift);
    else this.tw.run(0.2, (k) => this.group.position.set(from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k, z + (lift - z) * k), { key: this.group });
    this.at = to;
  }
}

export function crate() {
  const g = new THREE.Group();
  const w = mat('#b9793a', { rough: 0.7 }), d = mat('#7a4a1f', { rough: 0.7 });
  g.add(box(1.72, 1.5, 0.85, w, 0, 0, 0.5, 0.07));
  for (const y of [-0.66, 0.66]) g.add(box(1.8, 0.2, 0.93, d, 0, y, 0.5, 0.04));
  for (const x of [-0.78, 0.78]) g.add(box(0.2, 1.56, 0.93, d, x, 0, 0.5, 0.04));
  const q = new Label(1.1, 1.1, 118).text('?', C.on);
  q.position.set(0, 0, 0.99);
  g.add(q);
  return g;
}

export class Pin {
  group = new THREE.Group();
  private cap: THREE.Mesh;
  private digit = new Label(0.4, 0.4, 108);
  private ring: THREE.Mesh;
  constructor() {
    this.cap = disc(0.215, 0.1, signal(0), 0, 0, WIRE_Z + 0.1);
    this.digit.position.z = WIRE_Z + 0.17;
    this.digit.material.depthTest = false; // la cifra si legge anche sotto l'attacco del filo
    this.digit.renderOrder = 3;
    this.ring = mesh(new THREE.TorusGeometry(0.42, 0.055, 10, 32), mat(C.on, { glow: 0.7 }), 0, 0, WIRE_Z);
    this.ring.castShadow = false;
    this.ring.visible = false;
    this.group.add(disc(0.29, 0.36, metal('satin'), 0, 0, 0.24), this.cap, this.digit, this.ring);
  }
  set(at: XY, v: Bit | null, digits: boolean, hot: boolean) {
    this.group.position.set(at[0], at[1], 0);
    this.cap.material = signal(v);
    this.digit.text(digits ? (v === null ? '?' : String(v)) : '', v ? C.ink : '#ffffff');
    this.ring.visible = hot;
  }
}
/** Al posto del filo di una leva: la bandierina con la sua lettera, e un pezzetto di filo che dice se porta corrente. */
export class Flag {
  group = new THREE.Group();
  private body = new THREE.Group();
  private tail: THREE.Mesh;
  private name = new Label(0.62, 0.62, 118);
  constructor(letter: string, tw: Tweens, instant: boolean) {
    const tip = new THREE.Shape([[-0.36, 0.32], [0.24, 0.32], [0.5, 0], [0.24, -0.32], [-0.36, -0.32]].map(([x, y]) => new THREE.Vector2(x, y)));
    const cloth = mesh(new THREE.ExtrudeGeometry(tip, { depth: 0.12, bevelSize: 0.04, bevelThickness: 0.03, bevelSegments: 3 }), mat(LEVER_TINTS[LEVERS.indexOf(letter)], { rough: 0.45 }), 0, 0, -0.03);
    this.name.text(letter).position.set(-0.04, 0, 0.15);
    this.tail = rod(V(0.4, 0, 0.03), V(0.9, 0, 0.03), 0.1, signal(0));
    this.body.add(cloth, this.name, this.tail);
    this.group.add(this.body);
    // nasce dal morsetto a cui è attaccata
    if (!instant) tw.run(0.35, (k) => {
      this.body.scale.setScalar(Math.max(0.001, k));
      this.body.position.set(0.8 * (1 - k), 0, 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), this.body.rotation.z);
    }, { ease: ease.back });
  }
  /** up: sta sotto il morsetto e guarda in su, dove di fianco non c'è posto */
  set(at: XY, scale: number, lift: number, v: Bit | null, up = false) {
    this.body.rotation.z = up ? Math.PI / 2 : 0;
    this.name.rotation.z = -this.body.rotation.z;
    this.group.position.set(at[0], at[1], lift);
    this.group.scale.set(scale, scale, 1);
    this.tail.material = signal(v);
  }
}
function chip(letter: string) {
  const g = new THREE.Group();
  const l = new Label(0.38, 0.38, 104).text(letter);
  l.position.z = 0.06;
  g.add(disc(0.235, 0.1, mat('#ffffff', { rough: 0.3 })), l);
  return g;
}

/** Pallina sul filo di mezzo: mostra il valore e, toccandola, lo porta nel quaderno. */
export class Bead {
  group = new THREE.Group();
  private core: THREE.Mesh;
  private digit = new Label(0.56, 0.56, 112);
  private halo: THREE.Mesh;
  private stem: THREE.Mesh;
  private on = false;
  constructor(letter: string) {
    this.core = ball(0.37, signal(0), 0, 0, 0);
    this.halo = mesh(new THREE.TorusGeometry(0.42, 0.05, 10, 36), mat('#ffffff', { rough: 0.3 }), 0, 0, 0);
    this.digit.position.set(0, -0.12, 0.4);
    this.digit.renderOrder = 4;
    const c = chip(letter);
    c.position.set(0.38, 0.34, 0.24);
    this.stem = mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 8), mat('#ffffff', { rough: 0.3 }), 0, 0, 0);
    this.group.add(this.core, this.halo, this.digit, c, this.stem);
  }
  /** `tip` è il punto del filo che la pallina misura: se è lontano li unisce un gambo, come il puntale di un tester. */
  set(at: THREE.Vector3, v: Bit | null, on: boolean, tip: THREE.Vector3 | null = null) {
    this.group.position.copy(at);
    const to = tip?.clone().sub(at).divideScalar(this.group.scale.x), len = to?.length() ?? 0;
    this.stem.visible = len > 0.5;
    if (to && len > 0.5) {
      this.stem.position.copy(to).multiplyScalar(0.5);
      this.stem.scale.y = len;
      this.stem.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.normalize());
    }
    this.on = on;
    this.core.material = signal(v);
    this.halo.material = on ? mat(C.on, { glow: 0.5 }) : mat('#ffffff', { rough: 0.3 });
    this.digit.text(v === null ? '?' : String(v), v ? C.ink : '#ffffff');
  }
  tick(t: number, calm: boolean) {
    this.halo.scale.setScalar(this.on || calm ? 1 : 1.08 + Math.sin(t * 4) * 0.1);
  }
}

/** Altezza di un filo appoggiato sulla breadboard. */
const FLAT_Z = 0.17;
/** La strada di un filo appoggiato: spigoli smussati, attacchi che salgono ai morsetti, un ponticello dove ne scavalca un altro. */
class Strip extends THREE.Curve<THREE.Vector3> {
  private p: THREE.Vector3[] = [];
  private d: number[] = [0];
  constructor(track: Track, za: number, zb: number) {
    super();
    const { pts, hops } = track, flat: XY[] = [pts[0]];
    const to = (x: number, y: number) => {
      const [u, v] = flat[flat.length - 1], n = Math.ceil(Math.hypot(x - u, y - v) / 0.05);
      for (let i = 1; i <= n; i++) flat.push([u + ((x - u) * i) / n, v + ((y - v) * i) / n]);
    };
    for (let i = 1; i < pts.length - 1; i++) {
      const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]], la = Math.hypot(b[0] - a[0], b[1] - a[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]);
      const r = Math.min(0.17, la / 2, lc / 2), u = [(a[0] - b[0]) / la, (a[1] - b[1]) / la], w = [(c[0] - b[0]) / lc, (c[1] - b[1]) / lc];
      to(b[0] + u[0] * r, b[1] + u[1] * r);
      for (let k = 1; k <= 6; k++) {
        const q = (k / 6) * (Math.PI / 2), s = r * (1 - Math.sin(q)), t = r * (1 - Math.cos(q));
        flat.push([b[0] + u[0] * s + w[0] * t, b[1] + u[1] * s + w[1] * t]);
      }
    }
    to(...pts[pts.length - 1]);
    for (let i = 1; i < flat.length; i++) this.d.push(this.d[i - 1] + Math.hypot(flat[i][0] - flat[i - 1][0], flat[i][1] - flat[i - 1][1]));
    const L = this.d[flat.length - 1], ramp = Math.min(0.46, L * 0.4), down = (d: number) => 1 - ease.inOut(Math.max(0, Math.min(1, (d - 0.1) / (ramp - 0.1))));
    this.p = flat.map(([x, y], i) => {
      let z = FLAT_Z + Math.max((za - FLAT_Z) * down(this.d[i]), (zb - FLAT_Z) * down(L - this.d[i]));
      for (const h of hops) {
        const e = Math.hypot(x - h[0], y - h[1]) / 0.34;
        if (e < 1) z = Math.max(z, FLAT_Z + 0.34 * Math.cos((e * Math.PI) / 2) ** 1.4);
      }
      return V(x, y, z);
    });
    for (let i = 1; i < flat.length; i++) this.d[i] = this.d[i - 1] + this.p[i].distanceTo(this.p[i - 1]);
  }
  getPoint(t: number, out = new THREE.Vector3()) {
    const d = t * this.d[this.d.length - 1];
    let lo = 1, hi = this.d.length - 1;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (this.d[m] < d) lo = m + 1;
      else hi = m;
    }
    return out.lerpVectors(this.p[lo - 1], this.p[lo], (d - this.d[lo - 1]) / (this.d[lo] - this.d[lo - 1] || 1));
  }
  getPointAt(t: number, out?: THREE.Vector3) { return this.getPoint(t, out); }
  getLength() { return this.d[this.d.length - 1]; }
}

/** Lo spessore dei fili: quello solito, e dove conta quanta corrente passa quello della piccola e della grande. */
const WIRE_R = 0.1, THIN_R = 0.055, THICK_R = 0.155;
export class WireActor implements Flow {
  group = new THREE.Group();
  curve: THREE.Curve<THREE.Vector3> = new THREE.CubicBezierCurve3();
  length = 1;
  even = false;
  /** distanza della guaina dall'arrivo */
  private sleeveAt = 0.68;
  value: Bit | null = 0;
  travelling = false;
  /** la corrente torna indietro */
  back = false;
  private base: THREE.Mesh;
  private over: THREE.Mesh | null = null;
  private sleeve: THREE.Mesh | null = null;
  private key = '';
  private radius = WIRE_R;
  constructor(private tw: Tweens) {
    this.base = mesh(new THREE.BufferGeometry(), signal(0));
    this.group.add(this.base);
  }
  get size() { return Math.min(1.4, this.radius / WIRE_R); }
  /** big: qui corre la corrente grande, quella piccola, oppure non conta. Da chiamare prima di `shape` e `track`. */
  gauge(big: boolean | null) {
    const r = big === null ? WIRE_R : big ? THICK_R : THIN_R;
    if (r === this.radius) return;
    this.radius = r;
    this.key = ''; // va ridisegnato anche se la strada è la stessa
  }
  shape(a: XY, b: XY, za = WIRE_Z, zb = WIRE_Z) {
    const k = [...a, ...b, za, zb].map((n) => n.toFixed(2)).join();
    if (k === this.key) return;
    this.key = k;
    const dx = Math.abs(b[0] - a[0]), dy = b[1] - a[1], far = Math.hypot(dx, dy);
    // chi sale quasi in verticale si sposta di lato: due fili vicini non corrono uno sull'altro
    const side = dx < 0.7 && dy > 1.5 ? 0.95 : 0;
    // chi va lontano in su o in giù tira dritto: dove due fili si incrociano si deve vedere una X
    const h = b[0] - a[0] >= 0.8 && Math.abs(dy) > dx * 1.8 ? 0.3 : Math.max(0.75, dx * 0.5);
    const lift = Math.min(1.35, 0.35 + far * 0.16) + (dy > 1.5 ? 0.45 : 0); // all'incrocio chi sale passa sopra
    this.curve = new THREE.CubicBezierCurve3(V(a[0], a[1], za), V(a[0] + h + side, a[1], za + lift), V(b[0] - h + side, b[1], zb + lift), V(b[0], b[1], zb));
    this.even = false;
    this.sleeveAt = 0.68;
    this.lay();
  }
  /** Il filo appoggiato sulla breadboard, lungo la strada trovata da `route`. */
  track(t: Track, za = WIRE_Z, zb = WIRE_Z) {
    const k = [...t.pts, 0, ...t.hops, za, zb].flat().map((n) => n.toFixed(2)).join();
    if (k === this.key) return;
    this.key = k;
    this.curve = new Strip(t, za, zb);
    this.even = true;
    // la guaina sta sull'ultimo tratto dritto abbastanza lungo, non su uno spigolo
    let d = 0;
    this.sleeveAt = 0.4;
    for (let i = t.pts.length - 1; i > 0; i--) {
      const s = Math.abs(t.pts[i][0] - t.pts[i - 1][0]) + Math.abs(t.pts[i][1] - t.pts[i - 1][1]), clear = d ? 0.17 : 0.4;
      if (s > clear + 0.55) {
        this.sleeveAt = d + clear;
        break;
      }
      d += s;
    }
    this.lay();
  }
  private tube(r: number) {
    return new THREE.TubeGeometry(this.curve, this.even ? Math.max(24, Math.ceil(this.length / 0.06)) : 44, r, 10);
  }
  private lay() {
    this.length = this.curve.getLength();
    this.base.geometry.dispose();
    this.base.geometry = this.tube(this.radius);
    this.wrap();
    if (this.over) {
      this.group.remove(this.over);
      this.over = null;
      this.travelling = false;
    }
  }
  /** Una guaina del colore della leva da cui parte il filo, vicino all'arrivo: dice da dove viene. */
  mark(color: string | null) {
    if (!color === !this.sleeve) return;
    if (this.sleeve) dispose(this.sleeve);
    this.sleeve = color ? mesh(new THREE.BufferGeometry(), mat(color, { rough: 0.45 })) : null;
    if (this.sleeve) this.group.add(this.sleeve);
    this.wrap();
  }
  private wrap() {
    if (!this.sleeve) return;
    const at = (d: number) => this.curve.getPointAt(Math.max(0, 1 - d / this.length)), e = this.sleeveAt;
    this.sleeve.geometry.dispose();
    this.sleeve.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([e + 0.36, e + 0.24, e + 0.12, e].map(at)), 10, Math.max(0.125, this.radius * 1.65), 12);
  }
  set(v: Bit | null, travel: boolean, selected: boolean) {
    const arriving = travel && this.value === null && v !== null;
    this.value = v;
    if (arriving && !this.tw.calm) {
      this.travelling = true;
      this.base.material = signal(null);
      const o = (this.over = mesh(this.tube(this.radius * 1.18), signal(v)));
      this.group.add(o);
      const n = o.geometry.index!.count;
      this.tw.run(0.75, (k) => o.geometry.setDrawRange(0, Math.floor((n * k) / 60) * 60), {
        key: this, ease: ease.inOut,
        end: () => {
          this.travelling = false;
          this.base.material = signal(this.value);
          this.group.remove(o);
          this.over = null;
        },
      });
    } else if (!this.travelling || v === null) this.base.material = selected ? mat('#ffffff', { glow: 0.35 }) : signal(v);
  }
  at(t: number, out: THREE.Vector3) {
    this.curve.getPointAt(this.back ? 1 - t : t, out);
    out.z += this.radius * 0.9;
  }
  distance(p: XY) {
    let d = Infinity;
    for (const q of this.curve.getPoints(this.even ? Math.ceil(this.length / 0.15) : 24)) d = Math.min(d, Math.hypot(q.x - p[0], q.y - p[1]));
    return d;
  }
}

// ---------- i ponti ----------
class Road implements Flow {
  group = new THREE.Group();
  length = 0;
  lit = false;
  private pieces: THREE.Mesh[] = [];
  constructor(private pts: THREE.Vector3[]) {
    const m = signal(0);
    pts.forEach((p, i) => {
      if (i) {
        this.pieces.push(rod(pts[i - 1], p, 0.15, m));
        this.length += pts[i - 1].distanceTo(p);
      }
      this.pieces.push(ball(0.15, m, p.x, p.y, p.z));
    });
    this.group.add(...this.pieces);
  }
  set(v: boolean) {
    this.lit = v;
    for (const p of this.pieces) p.material = signal(v ? 1 : 0);
  }
  at(t: number, out: THREE.Vector3) {
    let d = t * this.length;
    for (let i = 1; i < this.pts.length; i++) {
      const s = this.pts[i - 1].distanceTo(this.pts[i]);
      if (d <= s || i === this.pts.length - 1) {
        out.copy(this.pts[i - 1]).lerp(this.pts[i], Math.min(1, d / s));
        break;
      }
      d -= s;
    }
    out.z += 0.13;
  }
}

const RAIL = 0.46, PIVOT = 0.6, OPEN = -1.05;
/** Un interruttore a coltello: due lame di rame scavalcano il vuoto. Giù la corrente passa, su si ferma. */
class Drawbridge {
  group = new THREE.Group();
  private blades = new THREE.Group();
  private letter: Label;
  private glow: THREE.Mesh[];
  private spark: THREE.Mesh;
  private angle: number;
  private live = false;
  /** w: dal centro a ciascun morsetto */
  constructor(n: number, x: number, y: number, private w: number, inverted: boolean, private tw: Tweens, closed: boolean) {
    const copper = metal('copper'), steel = metal('steel'), dark = mat('#1d1a1c');
    this.group.position.set(x, y, 0);
    this.group.add(box(w * 2 + 0.92, 1.74, 0.18, mat('#3a2f33', { rough: 0.32 }), 0, 0, 0.1, 0.08));
    for (const s of [-1, 1]) {
      this.group.add(box(0.42, 1.34, 0.08, copper, s * w, 0, 0.22, 0.03), disc(0.21, 0.34, steel, s * w, 0, 0.38));
      for (const r of [-1, 1]) {
        // due molle stringono la lama
        for (const d of [-1, 1]) this.group.add(box(0.22, 0.05, 0.4, steel, s * w, r * RAIL + d * 0.105, 0.42, 0.02));
        this.group.add(disc(0.075, 0.05, steel, s * (w + 0.33), r * 0.73, 0.2, 16), box(0.11, 0.022, 0.02, dark, s * (w + 0.33), r * 0.73, 0.222, 0.005));
      }
    }
    const pin = RAIL + 0.19;
    this.group.add(rod(V(-w, -pin, PIVOT), V(-w, pin, PIVOT), 0.055, steel));
    this.blades.position.set(-w, 0, PIVOT);
    for (const r of [-1, 1]) this.blades.add(box(w * 2 + 0.34, 0.145, 0.2, copper, w, r * RAIL, 0, 0.065));
    this.blades.add(rod(V(w, -RAIL, 0.02), V(w, RAIL, 0.02), 0.07, steel), rod(V(w, 0, 0), V(w, 0, 0.3), 0.08, steel), ball(0.33, mat(LEVER_TINTS[n], { rough: 0.25 }), w, 0, 0.42));
    this.glow = [-1, 1].map((r) => box(w * 2, 0.06, 0.03, mat(C.on, { glow: 0.7 }), w, r * RAIL, 0.105, 0.01));
    for (const g of this.glow) g.castShadow = false;
    this.blades.add(...this.glow);
    this.letter = new Label(0.48, 0.48, 112).text(LEVERS[n]);
    this.group.add(this.blades, this.letter);
    // la pallina del contrario sta sul filo che entra: lì la manopola non la copre mai
    if (inverted) this.group.add(ball(0.26, mat('#ffffff', { rough: 0.2 }), -w - 0.52, 0, 0.5));
    // la corrente è arrivata fin qui e non può andare avanti
    this.spark = mesh(new THREE.TorusGeometry(0.56, 0.045, 10, 44), mat(C.on, { glow: 0.7 }), -w, 0, 0.62);
    this.spark.castShadow = false;
    this.group.add(this.spark);
    this.pose((this.angle = closed ? 0 : OPEN));
    this.show(false, false);
  }
  private pose(a: number) {
    this.blades.rotation.y = a;
    // la lettera segue la manopola ma resta girata verso chi guarda
    const { w } = this, c = Math.cos(a), s = Math.sin(a);
    this.letter.position.set(-w + w * c + 0.42 * s, -0.1, PIVOT - w * s + 0.42 * c + 0.34);
  }
  private show(on: boolean, stuck: boolean) {
    for (const g of this.glow) g.visible = on;
    this.spark.visible = stuck;
  }
  set(closed: boolean, live: boolean, instant: boolean) {
    const from = this.angle, to = closed ? 0 : OPEN;
    this.live = closed && live;
    this.show(this.live, !closed && live);
    if (from === to) return;
    this.angle = to;
    if (instant) this.pose(to);
    else this.tw.run(closed ? 0.42 : 0.36, (k) => this.pose(from + (to - from) * k), { key: this, ease: closed ? ease.bounce : ease.back });
  }
  /** La corrente corre sulle due lame, quando sono giù. */
  flows(): Flow[] {
    if (!this.live || Math.abs(this.blades.rotation.y) > 0.01) return [];
    const { x, y } = this.group.position, { w } = this;
    return [-1, 1].map((r) => ({ length: w * 2, at: (t, out) => void out.set(x - w + t * w * 2, y + r * RAIL, PIVOT + 0.17) }));
  }
  tick(t: number) {
    this.spark.scale.setScalar(1.04 + Math.sin(t * 5) * 0.08);
  }
}

export class Bridges {
  group = new THREE.Group();
  private roads: Road[] = [];
  private bridges: Drawbridge[] = [];
  private spots: XY[] = [];
  private inverted: boolean;
  /** al posto del secondo ponte: il diodo da girare o il transistor */
  private piece: Body | null = null;
  constructor(private gate: NonNullable<View['gate']>, l: Layout, tw: Tweens, levers: Bit[]) {
    this.inverted = gate === 'NOT' || gate === 'NAND';
    const y = l.lamp('L')[1], z = 0.42, x0 = l.left + 0.95, x1 = l.right, w = x1 - x0, g = gate === 'AND' ? Math.min(0.74, w * 0.13) : 0.74;
    const road = (...p: XY[]) => {
      const r = new Road(p.map(([a, b]) => V(a, b, z)));
      this.roads.push(r);
      this.group.add(r.group);
    };
    const bridge = (n: number, x: number, by: number) => {
      const b = new Drawbridge(n, x, by, g, this.inverted, tw, this.closed(levers[n]));
      this.bridges.push(b);
      this.spots.push([x, by]);
      this.group.add(b.group);
    };
    if (gate === 'DIODO' || gate === 'NPN') {
      const a = x0 + w * 0.26, b = x0 + w * 0.75, k = Math.min(1.55, w * 0.27), h = 0.7 * k, side = Math.min(0.74, w * 0.13);
      road([x0, y], [a - side, y]);
      road([a + side, y], [b - h, y]);
      road([b + h, y], [x1, y]);
      const d = new Drawbridge(0, a, y, side, false, tw, this.closed(levers[0]));
      this.bridges.push(d);
      this.group.add(d.group);
      this.spots.push([a, y]);
      this.piece = pieceBody(gate, tw);
      this.piece.group.scale.setScalar(k);
      if (gate === 'DIODO') {
        this.piece.group.position.set(b, y, 0);
        this.spots.push([b, y]);
      } else {
        // la leva B non arriva al ponte: ci arriva la sua corrente
        const c = y - ROAD_Y * k, by = c - ROAD_Y * k, [lx, ly] = l.lever(1);
        this.piece.group.position.set(b, c, 0);
        road([lx + 0.6, ly], [b - h - 0.5, ly], [b - h - 0.5, by], [b - h, by]);
      }
      this.group.add(this.piece.group);
    } else if (gate === 'AND') {
      const a = x0 + w * 0.28, b = x0 + w * 0.76;
      road([x0, y], [a - g, y]);
      road([a + g, y], [b - g, y]);
      road([b + g, y], [x1, y]);
      bridge(0, a, y);
      bridge(1, b, y);
    } else if (gate === 'OR' || gate === 'NAND') {
      const s = x0 + 0.25, j = x1 - 0.5, m = (s + j) / 2, up = l.lever(0)[1], dn = l.lever(1)[1];
      road([x0, y], [s, y]);
      road([s, y], [s, up], [m - g, up]);
      road([s, y], [s, dn], [m - g, dn]);
      road([m + g, up], [j, up], [j, y]);
      road([m + g, dn], [j, dn], [j, y]);
      road([j, y], [x1, y]);
      bridge(0, m, up);
      bridge(1, m, dn);
    } else {
      const m = x0 + w * 0.52;
      road([x0, y], [m - g, y]);
      road([m + g, y], [x1, y]);
      bridge(0, m, y);
    }
    const bat = battery();
    bat.position.set(l.left + 0.52, y, 0.45);
    this.group.add(bat);
  }
  /** Dove sta il ponte, o il pezzo al posto del secondo ponte. */
  spot(i: number): XY {
    return this.spots[i] ?? this.spots[0];
  }
  private closed(lever: Bit) {
    return this.inverted ? !lever : !!lever;
  }
  set(v: View, instant: boolean) {
    const levers = v.levers.map((l) => l.on), p = v.parts[0];
    if (this.piece) {
      const a = !!levers[0], b = this.gate === 'DIODO' ? !p.turned : !!levers[1];
      const lit = [true, a, a && b && !v.hidden, b];
      this.roads.forEach((r, i) => r.set(lit[i]));
      this.bridges[0].set(a, true, instant);
      return this.piece.set({ turned: p.turned, closed: b ? 1 : 0, inputs: [a ? 1 : 0, b ? 1 : 0], out: a && b ? 1 : 0, outs: [a && b ? 1 : 0], cells: [], lit: a && b }, instant);
    }
    const hidden = v.hidden, a = this.closed(levers[0]), b = levers.length > 1 && this.closed(levers[1]);
    const lit = this.gate === 'AND' ? [true, a, a && b] : this.gate === 'OR' || this.gate === 'NAND' ? [true, true, true, a, b, a || b] : [true, a];
    if (hidden) lit[lit.length - 1] = false;
    this.roads.forEach((r, i) => r.set(lit[i]));
    this.bridges[0].set(a, true, instant);
    this.bridges[1]?.set(b, this.gate === 'AND' ? a : true, instant);
  }
  flows(): Flow[] {
    return [...this.roads.filter((r) => r.lit), ...this.bridges.flatMap((b) => b.flows())];
  }
  hit([x, y]: XY) {
    return this.spots.findIndex(([a, b]) => Math.abs(x - a) < 1.15 && Math.abs(y - b) < 1.05);
  }
  tick(t: number) {
    for (const b of this.bridges) b.tick(t);
  }
}

/** Cartellino con un numero che gira quando cambia. */
export class Plate {
  group = new THREE.Group();
  private face: THREE.Mesh;
  private num: Label;
  private value = '';
  constructor(title: string, w: number, private tw: Tweens) {
    this.face = box(w, 1.55, 0.2, mat(C.white, { rough: 0.6 }), 0, 0, 0.2, 0.12);
    const t = new Label(w * 0.94, 0.34, 74, 600).text(title);
    t.position.set(0, 0.52, 0.32);
    this.num = new Label(1.1, 1.1, 118);
    this.num.position.set(0, -0.2, 0.32);
    this.group.add(this.face, t, this.num);
  }
  set(n: number | null, wrong: boolean, instant: boolean) {
    const s = n === null ? '?' : String(n);
    this.face.material = wrong ? mat(C.coral, { rough: 0.5 }) : mat(C.white, { rough: 0.6 });
    if (s === this.value) return;
    this.value = s;
    if (instant) return void this.num.text(s);
    this.tw.run(0.3, (k) => {
      this.num.scale.y = Math.max(0.02, Math.abs(1 - 2 * k));
      if (k >= 0.5) this.num.text(s);
    }, { key: this, ease: (t) => t });
  }
}
