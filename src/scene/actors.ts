// Gli elementi del banco: leve, pezzi, morsetti, fili, ponti.
import * as THREE from 'three';
import type { Bit, Gate } from '../game/circuit';
import type { View } from '../game/view';
import { C, GATE_COLOR, Label, Tweens, ball, box, disc, ease, gateBody, glowTexture, mat, mesh, rod, signal } from './kit';
import type { Layout, XY } from './layout';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const WIRE_Z = 0.36;
export const LEVER_COLORS = [C.leverA, C.leverB];

/** Un percorso lungo cui scorrono le perle di corrente. */
export interface Flow {
  length: number;
  at(t: number, out: THREE.Vector3): void;
}

export class Lever {
  group = new THREE.Group();
  private stick = new THREE.Group();
  private letter: Label;
  private name = new Label(2.1, 0.66, 50, 600);
  private angle = -0.85;
  constructor(i: number, private tw: Tweens) {
    const steel = mat(C.steel, { rough: 0.35, metal: 0.3 });
    this.group.add(box(0.95, 1.6, 0.24, steel, 0, 0, 0.12, 0.12), box(0.26, 1.05, 0.05, mat('#1a2c2e'), 0, 0, 0.245, 0.02));
    for (const [x, y] of [[-0.34, 0.65], [0.34, 0.65], [-0.34, -0.65], [0.34, -0.65]]) this.group.add(disc(0.065, 0.05, mat('#8d9a9b', { metal: 0.7, rough: 0.3 }), x, y, 0.25, 12));
    this.stick.position.z = 0.16;
    this.stick.add(rod(V(0, 0, 0), V(0, 0, 0.95), 0.1, mat('#77858a', { metal: 0.6, rough: 0.3 })), ball(0.36, mat(LEVER_COLORS[i], { rough: 0.25 }), 0, 0, 1.02));
    this.letter = new Label(0.5, 0.5, 112).text('AB'[i]);
    this.name.position.set(0, -1.28, 0.05);
    this.group.add(this.stick, this.letter, this.name);
    this.pose(this.angle);
  }
  private pose(a: number) {
    this.angle = a;
    this.stick.rotation.x = -a;
    this.letter.position.set(0, Math.sin(a) * 1.02 - 0.1, 0.16 + Math.cos(a) * 1.02 + 0.38);
  }
  set(on: Bit, label: string[], instant: boolean) {
    this.name.text(label.join('\n'));
    const from = this.angle, to = on ? 0.85 : -0.85;
    if (Math.abs(from - to) < 0.001) return;
    if (instant) this.pose(to);
    else this.tw.run(0.32, (k) => this.pose(from + (to - from) * k), { key: this, ease: ease.back });
  }
}

let slot: THREE.CanvasTexture | undefined;
function slotTexture() {
  if (slot) return slot;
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
  g.fillText('?', 200, 162);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return (slot = t);
}

export class PartActor {
  group = new THREE.Group();
  private body: THREE.Object3D | null = null;
  private stubs: { mesh: THREE.Mesh; n: number }[] = [];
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
    const kind = p.type ?? (p.box ? 'box' : 'slot');
    if (kind !== this.kind) {
      const first = !this.kind;
      const old = this.body;
      this.kind = kind;
      this.body = p.type ? gateBody(p.type) : p.box ? crate() : new THREE.Mesh(new THREE.PlaneGeometry(2.05, 1.54), new THREE.MeshBasicMaterial({ map: slotTexture(), transparent: true, toneMapped: false }));
      if (kind === 'slot') this.body.position.z = 0.09;
      const b = this.body;
      this.group.add(b);
      for (const x of this.stubs) this.group.remove(x.mesh);
      const one = l.inputs(p) === 1;
      const back = kind === 'OR' ? -0.62 : -0.76;
      this.stubs = (one ? [[0, 0]] : [[0, 0.4], [1, -0.4]]).map(([n, y]) => ({ n, mesh: rod(V(-1.16, y, WIRE_Z), V(back, y, WIRE_Z), 0.075, signal(0)) }));
      this.stubs.push({ n: 2, mesh: rod(V(0.7, 0, WIRE_Z), V(1.16, 0, WIRE_Z), 0.075, signal(0)) });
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
    for (const x of this.stubs) x.mesh.material = signal(x.n === 2 ? p.out : p.inputs[x.n]);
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

function crate() {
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
  private badge: THREE.Group | null = null;
  private ring: THREE.Mesh;
  constructor() {
    this.cap = disc(0.215, 0.1, signal(0), 0, 0, WIRE_Z + 0.1);
    this.digit.position.z = WIRE_Z + 0.17;
    this.digit.material.depthTest = false; // la cifra si legge anche sotto l'attacco del filo
    this.digit.renderOrder = 3;
    this.ring = mesh(new THREE.TorusGeometry(0.42, 0.055, 10, 32), mat(C.on, { glow: 0.7 }), 0, 0, WIRE_Z);
    this.ring.castShadow = false;
    this.ring.visible = false;
    this.group.add(disc(0.29, 0.36, mat(C.brass, { metal: 0.55, rough: 0.3 }), 0, 0, 0.24), this.cap, this.digit, this.ring);
  }
  set(at: XY, v: Bit | null, digits: boolean, hot: boolean, badge?: string, badgeUp = true) {
    this.group.position.set(at[0], at[1], 0);
    this.cap.material = signal(v);
    this.digit.text(digits ? (v === null ? '?' : String(v)) : '', v ? C.ink : '#ffffff');
    this.ring.visible = hot;
    if (badge && !this.badge) {
      this.badge = chip(badge);
      this.badge.position.set(-0.42, badgeUp ? 0.42 : -0.42, 0.5);
      this.group.add(this.badge);
    }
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
  private on = false;
  constructor(letter: string) {
    this.core = ball(0.37, signal(0), 0, 0, 0);
    this.halo = mesh(new THREE.TorusGeometry(0.42, 0.05, 10, 36), mat('#ffffff', { rough: 0.3 }), 0, 0, 0);
    this.digit.position.set(0, -0.12, 0.4);
    this.digit.renderOrder = 4;
    const c = chip(letter);
    c.position.set(0.38, 0.34, 0.24);
    this.group.add(this.core, this.halo, this.digit, c);
  }
  set(at: THREE.Vector3, v: Bit | null, on: boolean) {
    this.group.position.copy(at);
    this.on = on;
    this.core.material = signal(v);
    this.halo.material = on ? mat(C.on, { glow: 0.5 }) : mat('#ffffff', { rough: 0.3 });
    this.digit.text(v === null ? '?' : String(v), v ? C.ink : '#ffffff');
  }
  tick(t: number, calm: boolean) {
    this.halo.scale.setScalar(this.on || calm ? 1 : 1.08 + Math.sin(t * 4) * 0.1);
  }
}

export class WireActor implements Flow {
  group = new THREE.Group();
  curve = new THREE.CubicBezierCurve3();
  length = 1;
  value: Bit | null = 0;
  travelling = false;
  private base: THREE.Mesh;
  private over: THREE.Mesh | null = null;
  private key = '';
  constructor(private tw: Tweens, private radius = 0.1) {
    this.base = mesh(new THREE.BufferGeometry(), signal(0));
    this.group.add(this.base);
  }
  shape(a: XY, b: XY, za = WIRE_Z, zb = WIRE_Z) {
    const k = [...a, ...b, za, zb].map((n) => n.toFixed(2)).join();
    if (k === this.key) return;
    this.key = k;
    const h = Math.max(0.75, Math.abs(b[0] - a[0]) * 0.5), far = Math.hypot(b[0] - a[0], b[1] - a[1]), lift = Math.min(1.35, 0.35 + far * 0.16);
    this.curve = new THREE.CubicBezierCurve3(V(a[0], a[1], za), V(a[0] + h, a[1], za + lift), V(b[0] - h, b[1], zb + lift), V(b[0], b[1], zb));
    this.length = this.curve.getLength();
    this.base.geometry.dispose();
    this.base.geometry = new THREE.TubeGeometry(this.curve, 44, this.radius, 10);
    if (this.over) {
      this.group.remove(this.over);
      this.over = null;
      this.travelling = false;
    }
  }
  set(v: Bit | null, travel: boolean, selected: boolean) {
    const arriving = travel && this.value === null && v !== null;
    this.value = v;
    if (arriving && !this.tw.calm) {
      this.travelling = true;
      this.base.material = signal(null);
      const o = (this.over = mesh(new THREE.TubeGeometry(this.curve, 44, this.radius * 1.18, 10), signal(v)));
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
    this.curve.getPointAt(t, out);
    out.z += this.radius * 0.9;
  }
  distance(p: XY) {
    let d = Infinity;
    for (const q of this.curve.getPoints(24)) d = Math.min(d, Math.hypot(q.x - p[0], q.y - p[1]));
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

/** Una piastra colorata che scavalca il vuoto tra due morsetti: giù la corrente passa, su si ferma. */
class Drawbridge {
  group = new THREE.Group();
  private hinge = new THREE.Group();
  private glow: THREE.Mesh;
  private spark: THREE.Mesh;
  private angle: number;
  /** w: dal centro a ciascun morsetto */
  constructor(n: number, x: number, y: number, w: number, inverted: boolean, private tw: Tweens, closed: boolean) {
    const brass = mat(C.brass, { metal: 0.55, rough: 0.3 });
    this.group.position.set(x, y, 0);
    this.group.add(box(w * 2 + 0.72, 1.24, 0.1, mat('#0f4a51', { rough: 0.6 }), 0, 0, 0.08, 0.05), box(w * 2 - 0.52, 1, 0.02, mat('#041b1e', { rough: 0.9 }), 0, 0, 0.135, 0.01));
    for (const s of [-1, 1]) this.group.add(disc(0.27, 0.5, brass, s * w, 0, 0.3));
    this.hinge.position.set(-w, 0, 0.66);
    const long = w * 2 + 0.36;
    this.hinge.add(box(long, 0.78, 0.16, mat(LEVER_COLORS[n], { rough: 0.35 }), w, 0, 0.04, 0.08));
    const l = new Label(0.56, 0.56, 112).text('AB'[n]);
    l.position.set(w, -0.08, 0.13);
    this.glow = box(long - 0.3, 0.12, 0.05, mat(C.on, { glow: 0.6 }), w, 0.27, 0.12, 0.02);
    this.glow.castShadow = false;
    this.hinge.add(l, this.glow);
    this.group.add(this.hinge);
    if (inverted) this.group.add(ball(0.26, mat('#ffffff', { rough: 0.2 }), -w, 0, 0.8));
    // la corrente è arrivata fin qui e non può andare avanti
    this.spark = mesh(new THREE.TorusGeometry(0.36, 0.055, 10, 36), mat(C.on, { glow: 0.7 }), -w, 0, 0.6);
    this.spark.castShadow = false;
    this.group.add(this.spark);
    this.angle = closed ? 0 : -1.05;
    this.hinge.rotation.y = this.angle;
    this.glow.visible = this.spark.visible = false;
  }
  set(closed: boolean, live: boolean, instant: boolean) {
    const from = this.angle, to = closed ? 0 : -1.05;
    this.glow.visible = closed && live;
    this.spark.visible = !closed && live;
    if (from === to) return;
    this.angle = to;
    if (instant) this.hinge.rotation.y = to;
    else this.tw.run(closed ? 0.42 : 0.36, (k) => (this.hinge.rotation.y = from + (to - from) * k), { key: this, ease: closed ? ease.bounce : ease.back });
  }
  tick(t: number) {
    this.spark.scale.setScalar(1.06 + Math.sin(t * 5) * 0.12);
  }
}

export class Bridges {
  group = new THREE.Group();
  private roads: Road[] = [];
  private bridges: Drawbridge[] = [];
  private spots: XY[] = [];
  private inverted: boolean;
  constructor(private gate: Gate | 'FILO', l: Layout, tw: Tweens, levers: Bit[]) {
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
    if (gate === 'AND') {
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
    const bat = new THREE.Group();
    bat.position.set(l.left + 0.52, y, 0.45);
    const body = mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.15, 28), mat(C.ink, { rough: 0.35 }), 0, -0.18, 0);
    const top = mesh(new THREE.CylinderGeometry(0.425, 0.425, 0.42, 28), mat(C.on, { rough: 0.35 }), 0, 0.6, 0);
    const tip = mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.16, 20), mat(C.brass, { metal: 0.6, rough: 0.3 }), 0, 0.88, 0);
    const t = new Label(0.78, 0.36, 78).text('pila', '#ffffff');
    t.position.set(0, -0.2, 0.44);
    const plus = new Label(0.4, 0.4, 120).text('+');
    plus.position.set(0, 0.6, 0.44);
    bat.add(body, top, tip, t, plus);
    this.group.add(bat);
  }
  private closed(lever: Bit) {
    return this.inverted ? !lever : !!lever;
  }
  set(levers: Bit[], hidden: boolean, instant: boolean) {
    const a = this.closed(levers[0]), b = levers.length > 1 && this.closed(levers[1]);
    const lit = this.gate === 'AND' ? [true, a, a && b] : this.gate === 'OR' || this.gate === 'NAND' ? [true, true, true, a, b, a || b] : [true, a];
    if (hidden) lit[lit.length - 1] = false;
    this.roads.forEach((r, i) => r.set(lit[i]));
    this.bridges[0].set(a, true, instant);
    this.bridges[1]?.set(b, this.gate === 'AND' ? a : true, instant);
  }
  flows(): Flow[] {
    return this.roads.filter((r) => r.lit);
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

export const gateColor = (g: Gate) => GATE_COLOR[g];

// ---------- le lucine ----------
const BULB = new THREE.SphereGeometry(0.15, 16, 12); // condivise: dispose() non tocca la forma delle InstancedMesh
const HALO = new THREE.PlaneGeometry(1.15, 1.15);
/** Un colore per livello: quello del pezzo che si impara, quando c'è. Il giallo no, è la corrente. */
const LEVEL_COLORS = [C.leverB, C.coral, C.sky, C.pink, C.coral, C.leverA, C.leverB, C.pink, C.coral, C.sky, C.leverA];
const COLD = new THREE.MeshStandardMaterial({ roughness: 0.2 }), WARM = new THREE.MeshBasicMaterial({ toneMapped: false });
let halo: THREE.MeshBasicMaterial | undefined;

/** Una lucina per ogni stella, in fila lungo il bordo del banco. */
export class Lights {
  group = new THREE.Group();
  private spots: { at: XY; level: number }[] = [];
  private lit: boolean[];
  private born = new Set<number>();
  private cold: THREE.InstancedMesh;
  private warm: THREE.InstancedMesh;
  private glow: THREE.InstancedMesh;
  constructor(stars: boolean[][], W: number, H: number, private tw: Tweens) {
    const inset = 0.28, a = W / 2 - inset, b = H / 2 - inset, r = 0.2, path = new THREE.Path();
    path.moveTo(-a + r, b).lineTo(a - r, b).absarc(a - r, b - r, r, Math.PI / 2, 0, true).lineTo(a, -b + r).absarc(a - r, -b + r, r, 0, -Math.PI / 2, true);
    path.lineTo(-a + r, -b).absarc(-a + r, -b + r, r, -Math.PI / 2, -Math.PI, true).lineTo(-a, b - r).absarc(-a + r, b - r, r, Math.PI, Math.PI / 2, true);
    // tra un livello e l'altro lo spazio è un po' più largo
    const n = stars.flat().length, GAP = 0.7, total = n + stars.length * GAP;
    let k = 0;
    stars.forEach((s, level) => {
      k += GAP;
      for (const _ of s) {
        const p = path.getPointAt(k++ / total);
        this.spots.push({ at: [p.x, p.y], level });
      }
    });
    const cord = new THREE.CatmullRomCurve3(path.getSpacedPoints(120).slice(1).map((p) => V(p.x, p.y, 0.03)), true);
    const c = mesh(new THREE.TubeGeometry(cord, 240, 0.035, 6, true), mat('#4a3340', { rough: 0.6 }));
    c.castShadow = false;
    halo ??= new THREE.MeshBasicMaterial({ map: glowTexture('255,255,255'), transparent: true, depthWrite: false, toneMapped: false });
    this.cold = new THREE.InstancedMesh(BULB, COLD, n);
    this.warm = new THREE.InstancedMesh(BULB, WARM, n);
    this.glow = new THREE.InstancedMesh(HALO, halo, n);
    this.cold.castShadow = true;
    this.group.add(c, this.cold, this.warm, this.glow);
    this.lit = stars.flat();
    this.spots.forEach((s, i) => {
      const color = new THREE.Color(LEVEL_COLORS[s.level]);
      this.warm.setColorAt(i, color.clone().lerp(new THREE.Color('#fff'), 0.18));
      this.glow.setColorAt(i, color);
      this.put(this.cold, i, 1);
      this.show(i, this.lit[i] ? 1 : 0, 1);
    });
  }
  /** Le lucine del livello in corso si riconoscono anche da spente. */
  mark(level: number) {
    const dark = new THREE.Color('#a58a78');
    this.spots.forEach((s, i) => this.cold.setColorAt(i, s.level === level ? new THREE.Color(LEVEL_COLORS[level]).lerp(new THREE.Color('#7d6066'), 0.6) : dark));
    this.cold.instanceColor!.needsUpdate = true;
  }
  set(stars: boolean[][]) {
    let wait = 0.35;
    stars.flat().forEach((on, i) => {
      if (on === this.lit[i]) return;
      this.lit[i] = on;
      if (!on) return this.show(i, 0, 1);
      this.born.add(i);
      this.tw.run(0.9, (k) => this.show(i, Math.min(1, k * 2.4), 1 + 3.2 * (1 - k)), { delay: wait, end: () => this.born.delete(i) });
      wait += 0.25;
    });
  }
  private put(m: THREE.InstancedMesh, i: number, s: number, z = 0.13) {
    const [x, y] = this.spots[i].at;
    m.setMatrixAt(i, M.makeScale(s, s, s).setPosition(x, y, z));
    m.instanceMatrix.needsUpdate = true;
  }
  private show(i: number, on: number, wide: number) {
    this.put(this.warm, i, on * 1.12);
    this.put(this.glow, i, on * wide, 0.05);
  }
  /** Alla festa le luci accese si rincorrono. */
  chase(t: number, force: number) {
    this.lit.forEach((on, i) => on && !this.born.has(i) && this.show(i, 1, 1 + force * 0.9 * (1 + Math.sin(t * 9 - i * 0.7))));
  }
}
const M = new THREE.Matrix4();
