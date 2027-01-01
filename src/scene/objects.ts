// Gli oggetti che la macchina fa funzionare, e i mattoncini per costruirli. Quelli del luna park e le grandi macchine hanno il loro file.
// Qui: lampada, frigo, cassaforte, campanello, parcheggio, scale, porta, cinture, irrigatore, trenino,
// antifurto, gattaiola, albero, ventola, lampione, lucine e semaforo.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Bit } from '../game/circuit';
import type { ObjectKind } from '../game/levels';
import { halo, lens } from './components';
import { C, Label, ball, box, disc, ease, glowTexture, mat, mesh, metal, type Tweens } from './kit';

export interface Thing {
  group: THREE.Group;
  /** count: le biglie scese, dove si contano. all: tutte le lampade della macchina, per l'oggetto che le raccoglie (vedi `show` in game/levels.ts) */
  set(value: Bit | null, levers: Bit[], instant: boolean, all?: (Bit | null)[], count?: number): void;
  tick?(dt: number, time: number): void;
}

let glow: THREE.Texture;
export class Light {
  group = new THREE.Group();
  private sprite: THREE.Sprite;
  private lamp: THREE.PointLight;
  constructor(private size: number, private power: number, z = 1) {
    glow ??= glowTexture();
    this.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, opacity: 0 }));
    this.sprite.renderOrder = -1; // l'alone sta dietro al vetro
    this.sprite.scale.setScalar(size);
    this.sprite.position.z = z;
    this.lamp = new THREE.PointLight('#ffcf70', 0, 9, 1.6);
    this.lamp.position.z = z + 0.8;
    this.group.add(this.sprite, this.lamp);
  }
  level(k: number) {
    this.sprite.material.opacity = 0.62 * k;
    this.sprite.scale.setScalar(this.size * (0.7 + 0.3 * k));
    this.lamp.intensity = this.power * k;
  }
}

/** Vetro, filamento e attacco a vite. */
export function bulbShape(glass: THREE.Material, wire: THREE.Material) {
  const g = new THREE.Group();
  const pts = [[0, 1.02], [0.3, 0.97], [0.58, 0.78], [0.72, 0.45], [0.7, 0.12], [0.52, -0.22], [0.34, -0.48], [0.3, -0.62]].map(([x, y]) => new THREE.Vector2(x, y));
  const fil = new THREE.CatmullRomCurve3([[-0.14, -0.5], [-0.2, 0.1], [-0.07, 0.3], [0.07, 0.1], [0.2, 0.3], [0.14, -0.5]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
  g.add(mesh(new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(36), 36), glass), mesh(new THREE.TubeGeometry(fil, 40, 0.03, 8), wire));
  for (let i = 0; i < 3; i++) {
    const r = mesh(new THREE.TorusGeometry(0.3 - i * 0.02, 0.075, 10, 28), metal('steel'), 0, -0.68 - i * 0.14);
    r.rotation.x = Math.PI / 2;
    g.add(r);
  }
  g.add(mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.42, 24), metal('steel'), 0, -0.86));
  return g;
}

function bulb(tw: Tweens): Thing {
  const group = new THREE.Group();
  const off = new THREE.Color('#dcebe8'), on = new THREE.Color('#6b4c00'), black = new THREE.Color('#000'), hotc = new THREE.Color('#ffd94f');
  const glass = new THREE.MeshStandardMaterial({ color: off, roughness: 0.12, metalness: 0, transparent: true, opacity: 0.8 });
  const fm = new THREE.MeshStandardMaterial({ color: '#7b5a3a' });
  const shape = bulbShape(glass, fm);
  shape.position.z = 0.72;
  group.add(shape, box(0.9, 0.34, 0.5, mat(C.woodDark), 0, -1.1, 0.25));
  const light = new Light(5.4, 13, 1.1);
  light.group.position.y = 0.35;
  group.add(light.group);
  let now = 0;
  return {
    group,
    set(v, _l, instant) {
      const to = v ? 1 : 0, from = now;
      if (to === from && !instant) return;
      now = to;
      const f = (k: number) => {
        const x = from + (to - from) * k;
        glass.color.lerpColors(off, on, x);
        glass.emissive.lerpColors(black, hotc, x);
        glass.emissiveIntensity = 1.1 * x;
        glass.opacity = 0.72 + 0.23 * x;
        fm.emissive.lerpColors(black, new THREE.Color('#ff7a00'), x);
        light.level(Math.max(0, x));
      };
      if (instant) f(1);
      else tw.run(to ? 0.38 : 0.25, f, { key: group, ease: to ? ease.back : ease.out });
    },
  };
}

function fridge(tw: Tweens): Thing {
  const group = new THREE.Group();
  const w = mat('#eaf1ef', { rough: 0.3 });
  group.add(box(1.75, 2.7, 0.16, w, 0, 0.1, 0.1), box(0.14, 2.7, 0.9, w, -0.82, 0.1, 0.5), box(0.14, 2.7, 0.9, w, 0.82, 0.1, 0.5), box(1.75, 0.14, 0.9, w, 0, 1.4, 0.5), box(1.75, 0.14, 0.9, w, 0, -1.2, 0.5));
  const back = new THREE.MeshStandardMaterial({ color: '#33474b', roughness: 0.8 });
  group.add(mesh(new THREE.PlaneGeometry(1.5, 2.5), back, 0, 0.1, 0.2));
  for (const y of [0.45, -0.4]) group.add(box(1.5, 0.05, 0.6, mat('#a9c0c0'), 0, y, 0.45, 0.02));
  group.add(ball(0.2, mat(C.coral), -0.4, 0.68, 0.5), box(0.26, 0.5, 0.26, mat('#ffffff'), 0.25, 0.74, 0.5, 0.04), box(0.62, 0.24, 0.3, mat(C.sky), -0.1, -0.24, 0.5), ball(0.17, mat(C.leverB), 0.35, -0.85, 0.5), ball(0.17, mat(C.leverB), 0.02, -0.85, 0.5));
  const hinge = new THREE.Group();
  hinge.position.set(0.88, 0.1, 0.98);
  hinge.add(box(1.75, 2.7, 0.16, w, -0.875, 0, 0), box(0.09, 0.8, 0.12, mat('#8fa3a3', { metal: 0.6, rough: 0.3 }), -1.55, 0.3, 0.14, 0.04), box(1.6, 0.03, 0.02, mat('#b9c9c7'), -0.875, 0.55, 0.085, 0.01));
  group.add(hinge);
  const light = new Light(3.6, 14, 0.9);
  group.add(light.group);
  let door = 0, on = 0;
  const cold = new THREE.Color('#33474b'), warm = new THREE.Color('#ffe68a');
  return {
    group,
    set(v, levers, instant) {
      const closed = levers[0] ? 1 : 0, d0 = door, o0 = on, o1 = v ? 1 : 0;
      door = closed;
      on = o1;
      tw.run(instant ? 0.001 : 0.45, (k) => {
        const d = d0 + (closed - d0) * k, o = o0 + (o1 - o0) * k;
        hinge.rotation.y = (1 - d) * 1.95;
        back.color.lerpColors(cold, warm, o);
        back.emissive.lerpColors(new THREE.Color('#000'), new THREE.Color('#ffb52e'), o * 0.8);
        light.level(o * (0.35 + 0.65 * (1 - d)));
      }, { key: group });
    },
  };
}

function safe(tw: Tweens): Thing {
  const group = new THREE.Group();
  const s = mat('#70868e', { rough: 0.4, metal: 0.35 }), dk = mat('#3d4e54', { rough: 0.5, metal: 0.3 });
  group.add(box(2.1, 2, 0.14, dk, 0, 0.1, 0.1), box(0.2, 2, 0.95, s, -0.95, 0.1, 0.5), box(0.2, 2, 0.95, s, 0.95, 0.1, 0.5), box(2.1, 0.2, 0.95, s, 0, 1, 0.5), box(2.1, 0.2, 0.95, s, 0, -0.8, 0.5));
  for (const x of [-0.7, 0.7]) group.add(box(0.35, 0.2, 0.6, dk, x, -1, 0.35));
  const gold = mat('#ffc62e', { rough: 0.25, metal: 0.55, glow: 0.18 });
  for (const [x, y] of [[-0.42, -0.55], [0.1, -0.55], [0.6, -0.55], [-0.16, -0.27], [0.36, -0.27], [0.1, 0.01]]) group.add(box(0.46, 0.24, 0.5, gold, x - 0.09, y, 0.45, 0.05));
  const hinge = new THREE.Group();
  hinge.position.set(-0.95, 0.1, 1.02);
  hinge.add(box(1.85, 1.75, 0.18, mat('#9db0b6', { rough: 0.35, metal: 0.4 }), 0.95, 0, 0));
  const wheel = new THREE.Group();
  wheel.position.set(0.95, 0, 0.2);
  const ring = mesh(new THREE.TorusGeometry(0.38, 0.06, 12, 32), dk);
  wheel.add(ring, box(0.86, 0.09, 0.09, dk), box(0.09, 0.86, 0.09, dk), disc(0.12, 0.16, mat(C.brass, { metal: 0.6, rough: 0.3 })));
  hinge.add(wheel);
  group.add(hinge);
  const light = new Light(3, 9, 0.8);
  group.add(light.group);
  let now = 0;
  return {
    group,
    set(v, _l, instant) {
      const from = now, to = v ? 1 : 0;
      now = to;
      if (from === to && !instant) return;
      tw.run(instant ? 0.001 : 0.75, (k) => {
        const x = from + (to - from) * k;
        wheel.rotation.z = -Math.min(1, x * 2) * 3;
        hinge.rotation.y = -Math.max(0, x * 2 - 1) * 1.9;
        light.level(Math.max(0, x * 2 - 1) * 0.6);
      }, { key: group, ease: ease.inOut });
    },
  };
}

function bell(tw: Tweens): Thing {
  const group = new THREE.Group();
  const swing = new THREE.Group();
  swing.position.set(0, 1.05, 0.75);
  const pts = [[0.08, 0], [0.3, -0.08], [0.46, -0.32], [0.54, -0.8], [0.66, -1.25], [0.92, -1.55], [0.88, -1.62], [0.6, -1.5]].map(([x, y]) => new THREE.Vector2(x, y));
  const brass = new THREE.MeshStandardMaterial({ color: '#7f95a3', roughness: 0.28, metalness: 0.65, side: THREE.DoubleSide, emissive: '#ffb300', emissiveIntensity: 0 });
  swing.add(mesh(new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(40), 40), brass), ball(0.17, mat('#7a5320', { rough: 0.4, metal: 0.4 }), 0, -1.72, 0));
  group.add(swing, box(1.7, 0.24, 0.6, mat(C.woodDark), 0, 1.22, 0.45), box(0.2, 0.7, 0.4, mat(C.woodDark), 0, 1.2, 0.2));
  const waves = [0, 1].map((i) => {
    const m = new THREE.MeshBasicMaterial({ color: C.coral, transparent: true, opacity: 0 });
    const w = new THREE.Group();
    for (const s of [0, Math.PI]) {
      const a = new THREE.Mesh(new THREE.TorusGeometry(1.05 + i * 0.3, 0.05, 8, 20, 0.9), m);
      a.rotation.z = s - 0.45;
      w.add(a);
    }
    w.position.set(0, 0, 0.8);
    group.add(w);
    return m;
  });
  let on = false, amp = 0;
  return {
    group,
    set(v, _l, instant) {
      on = !!v;
      if (instant) amp = on ? 1 : 0;
      brass.color.set(on ? C.brass : '#7f95a3'); // zitta è d'acciaio, quando suona diventa d'oro
      brass.emissiveIntensity = on ? 0.25 : 0;
    },
    tick(dt, t) {
      if (tw.calm) {
        swing.rotation.z = on ? 0.2 : 0;
        waves.forEach((m) => (m.opacity = on ? 0.9 : 0));
        return;
      }
      amp += ((on ? 1 : 0) - amp) * Math.min(1, dt * 5);
      swing.rotation.z = Math.sin(t * 15) * 0.26 * amp;
      waves.forEach((m, i) => (m.opacity = amp * (0.55 + 0.45 * Math.sin(t * 15 - i * 1.4))));
    },
  };
}

function park(tw: Tweens): Thing {
  const group = new THREE.Group();
  const sign = new THREE.MeshStandardMaterial({ color: '#22383c', roughness: 0.5 });
  group.add(box(2.5, 0.82, 0.24, mat(C.ink), 0, 1.35, 0.3), mesh(new THREE.PlaneGeometry(2.3, 0.64), sign, 0, 1.35, 0.43));
  const txt = new Label(2.1, 0.56, 92);
  txt.position.set(0, 1.35, 0.45);
  group.add(txt, box(2.5, 2.1, 0.12, mat('#56666b', { rough: 0.9 }), 0, -0.3, 0.1));
  for (const x of [-1.14, 0, 1.14]) group.add(box(0.06, 1.9, 0.03, mat('#ffffff'), x, -0.3, 0.17, 0.01));
  const cars = [C.leverA, C.leverB].map((c, i) => {
    const g = new THREE.Group();
    const m = mat(c, { rough: 0.3 }), glassy = mat('#1d3034', { rough: 0.15 });
    g.add(box(0.72, 1.36, 0.36, m, 0, 0, 0.36, 0.16), box(0.6, 0.72, 0.3, m, 0, -0.08, 0.62, 0.12), box(0.5, 0.14, 0.2, glassy, 0, 0.3, 0.62, 0.05), box(0.5, 0.12, 0.2, glassy, 0, -0.43, 0.62, 0.05));
    for (const [x, y] of [[-0.36, 0.42], [0.36, 0.42], [-0.36, -0.42], [0.36, -0.42]]) g.add(box(0.12, 0.32, 0.28, mat('#22292b'), x, y, 0.28, 0.05));
    for (const x of [-0.22, 0.22]) g.add(ball(0.07, mat('#fff3b0', { glow: 0.5 }), x, 0.67, 0.38));
    g.position.x = i ? 0.57 : -0.57;
    group.add(g);
    return g;
  });
  const light = new Light(3.4, 8, 0.9);
  light.group.position.y = 1.35;
  group.add(light.group);
  const inn = [0, 0];
  return {
    group,
    set(v, levers, instant) {
      sign.color.set(v ? C.on : '#22383c');
      sign.emissive.set(v ? '#ffb300' : '#000');
      sign.emissiveIntensity = 0.45;
      txt.text('LIBERO', v ? C.ink : '#4f6d72');
      light.level(v ? 0.55 : 0);
      cars.forEach((c, i) => {
        const from = inn[i], to = levers[i] ? 1 : 0;
        inn[i] = to;
        if (from === to && !instant) return;
        tw.run(instant ? 0.001 : 0.6, (k) => {
          const x = from + (to - from) * k;
          c.position.y = -0.3 - (1 - x) * 2.2;
          c.scale.setScalar(Math.max(0.001, Math.min(1, x * 1.6)));
        }, { key: c, ease: ease.inOut });
      });
    },
  };
}

function stairs(tw: Tweens): Thing {
  const b = bulb(tw);
  b.group.scale.setScalar(0.82);
  b.group.position.y = 0.75;
  const group = new THREE.Group();
  group.add(b.group);
  for (let i = 0; i < 4; i++) group.add(box(0.56, 0.26 * (i + 1), 0.9, mat(i % 2 ? '#c98d4f' : '#dba566'), -0.84 + i * 0.56, -1.55 + 0.13 * (i + 1), 0.5, 0.04));
  return { group, set: b.set };
}

// ---------- mattoncini comuni ai quattro oggetti con i personaggi ----------
/** Sferetta leggera: occhi, fiori, orsetti. */
export const dot = (r: number, m: THREE.Material, x = 0, y = 0, z = 0) => mesh(new THREE.SphereGeometry(r, 16, 12), m, x, y, z);

/** Fonde i pezzi fermi con lo stesso materiale: meno disegni da fare sui tablet. */
export function weld<T extends THREE.Object3D>(g: T): T {
  g.updateMatrixWorld(true);
  const inv = g.matrixWorld.clone().invert(), by = new Map<THREE.Material, THREE.BufferGeometry[]>();
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const geo: THREE.BufferGeometry = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
    by.set(o.material, [...(by.get(o.material) ?? []), geo.applyMatrix4(inv.clone().multiply(o.matrixWorld))]);
  });
  g.clear();
  for (const [m, list] of by) g.add(mesh(mergeGeometries(list), m));
  return g;
}

/** Va da 0 a 1 e ritorno ripartendo sempre da dove si trova, anche a metà animazione. */
export function slider(tw: Tweens, dur: number, f: (x: number) => void, e = ease.inOut) {
  const key = {};
  let x = 0, to = 0;
  f(0);
  return (on: unknown, instant: boolean) => {
    const goal = on ? 1 : 0;
    if (goal === to && !instant) return;
    const from = instant ? goal : x;
    to = goal;
    tw.run(instant ? 0.001 : dur, (k) => f((x = from + (goal - from) * k)), { key, ease: e });
  };
}

/** Omino di legno alto circa 1, con i piedi a y=0. */
export function doll(color: string, hair: string) {
  const g = new THREE.Group(), ink = mat(C.ink, { rough: 0.3 });
  const pts = [[0.001, 0], [0.2, 0.005], [0.26, 0.07], [0.27, 0.2], [0.22, 0.42], [0.13, 0.62], [0.001, 0.68]].map(([x, y]) => new THREE.Vector2(x, y));
  g.add(mesh(new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(16), 20), mat(color, { rough: 0.35 })), dot(0.235, mat('#f6d3a8'), 0, 0.8, 0));
  const cap = mesh(new THREE.SphereGeometry(0.255, 18, 10, 0, Math.PI * 2, 0, 1.45), mat(hair, { rough: 0.7 }), 0, 0.82, -0.01);
  cap.rotation.x = -0.5;
  g.add(cap, dot(0.034, ink, -0.085, 0.79, 0.222), dot(0.034, ink, 0.085, 0.79, 0.222));
  for (const x of [-0.145, 0.145]) g.add(dot(0.035, mat(C.coral), x, 0.725, 0.178));
  return weld(g);
}

/** Un gatto seduto, alto poco più di 1, con le zampe a y=0. */
export function kitten() {
  const fur = mat('#e8923c', { rough: 0.85 }), pale = mat('#fbe3c2', { rough: 0.9 }), ink = mat(C.ink, { rough: 0.3 });
  const kitty = new THREE.Group(), body = dot(0.33, fur, 0, 0.32, 0);
  body.scale.set(0.95, 1.12, 0.85);
  kitty.add(body, dot(0.2, pale, 0, 0.3, 0.16), dot(0.29, fur, 0, 0.84, 0.06), dot(0.11, pale, 0, 0.77, 0.28), dot(0.035, mat(C.pink), 0, 0.82, 0.38), dot(0.04, ink, -0.11, 0.89, 0.31), dot(0.04, ink, 0.11, 0.89, 0.31));
  for (const s of [-1, 1]) {
    const ear = mesh(new THREE.ConeGeometry(0.1, 0.2, 10), fur, s * 0.17, 1.11, 0.04);
    ear.rotation.z = -s * 0.25;
    kitty.add(ear, dot(0.1, pale, s * 0.14, 0.05, 0.24));
  }
  const tail = new THREE.CatmullRomCurve3([[-0.2, 0.12, -0.08], [-0.5, 0.12, 0], [-0.6, 0.36, 0], [-0.5, 0.58, 0]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  kitty.add(mesh(new THREE.TubeGeometry(tail, 24, 0.065, 8), fur), dot(0.065, pale, -0.5, 0.58, 0));
  return weld(kitty);
}

const dropGeo = new THREE.SphereGeometry(1, 7, 5); // condivisa: dispose() non tocca le InstancedMesh
/** Gocce a ciclo continuo. Quando si chiude l'acqua quelle già in volo finiscono di cadere. */
export class Drops {
  mesh: THREE.InstancedMesh;
  private t = 0;
  private on = false;
  private since = -1e9;
  private until = -1e9;
  /** `place` mette la goccia i di età a (da 0 a 1) in p e nella scala s. */
  constructor(private tw: Tweens, private n: number, private life: number, color: string, private place: (i: number, a: number, p: THREE.Vector3, s: THREE.Vector3) => void) {
    this.mesh = new THREE.InstancedMesh(dropGeo, new THREE.MeshStandardMaterial({ color, roughness: 0.15, emissive: color, emissiveIntensity: 0.35 }), n);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
  }
  set(on: boolean, instant: boolean) {
    if (instant) {
      this.since = -1e9;
      this.until = -1e9;
    } else if (on !== this.on) this[on ? 'since' : 'until'] = this.t;
    this.on = on;
    this.tick(0);
  }
  tick(dt: number) {
    const calm = this.tw.calm;
    if (!calm) this.t += dt;
    let c = 0;
    for (let i = 0; i < this.n; i++) {
      const a = (this.t / this.life + i * 0.618034) % 1, born = this.t - a * this.life;
      if (!(this.on && (calm || born >= this.since)) && (calm || born > this.until)) continue;
      this.place(i, a, pos, scl);
      this.mesh.setMatrixAt(c++, m4.compose(pos, q0, scl));
    }
    if (c || this.mesh.count) this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.count = c;
  }
}
const pos = new THREE.Vector3(), scl = new THREE.Vector3(), q0 = new THREE.Quaternion(), m4 = new THREE.Matrix4();

/** Porta scorrevole di un negozio: un cliente fuori (A) e uno dentro (B). */
function door(tw: Tweens): Thing {
  const group = new THREE.Group();
  const wall = mat('#3f8f9b', { rough: 0.6 }), trim = mat(C.white, { rough: 0.4 }), stone = mat('#a9b3b1', { rough: 0.9 });
  const room = new THREE.MeshStandardMaterial({ color: '#33474b', roughness: 0.8 });
  group.add(box(2.4, 2.5, 0.36, wall, 0, 0, 0.18), mesh(new THREE.PlaneGeometry(1.9, 2.15), room, 0, -0.05, 0.38));
  for (const s of [-1, 1]) group.add(box(0.1, 2.5, 0.7, wall, s * 1.17, 0, 0.4), box(0.5, 2.5, 0.1, wall, s * 0.97, 0, 0.76, 0.04), box(0.07, 2.12, 0.14, trim, s * 0.74, -0.04, 0.77, 0.03));
  group.add(box(2.44, 0.34, 0.7, wall, 0, 1.12, 0.46), box(1.55, 0.08, 0.14, trim, 0, 0.98, 0.77, 0.03));
  // scaffale con la merce, gradino e marciapiede
  group.add(box(1.8, 0.06, 0.16, mat(C.woodDark), 0, 0.3, 0.45, 0.02), dot(0.13, mat(C.coral), -0.45, 0.46, 0.46), box(0.2, 0.3, 0.12, mat(C.sky), -0.12, 0.48, 0.46, 0.03), dot(0.13, mat(C.pink), 0.2, 0.46, 0.46), box(0.22, 0.22, 0.12, mat(C.brass), 0.5, 0.44, 0.46, 0.03));
  group.add(box(1.5, 0.2, 0.86, stone, 0, -1.19, 0.44, 0.04), box(2.5, 0.16, 1.15, mat('#b9c2c0', { rough: 0.9 }), 0, -1.46, 0.58, 0.05));
  // tenda a strisce
  const awning = new THREE.Group();
  awning.position.set(0, 1.36, 0.8);
  awning.rotation.x = -0.5;
  for (let i = 0; i < 7; i++) {
    const m = i % 2 ? trim : mat(C.coral, { rough: 0.5 }), x = (i - 3) * 0.366;
    awning.add(box(0.366, 0.44, 0.07, m, x, -0.2, 0, 0.02), disc(0.183, 0.07, m, x, -0.42, 0, 20));
  }
  group.add(awning);
  weld(group);
  // ante di vetro
  const glass = new THREE.MeshStandardMaterial({ color: '#c9f0fa', roughness: 0.08, transparent: true, opacity: 0.34, depthWrite: false });
  const steel = mat('#dfe8e8', { rough: 0.3, metal: 0.4 });
  const leaves = [-1, 1].map((s) => {
    const g = new THREE.Group();
    const pane = mesh(new THREE.PlaneGeometry(0.68, 2), glass);
    pane.castShadow = false;
    g.add(box(0.07, 2.04, 0.07, steel, -0.325, 0, 0, 0.02), box(0.07, 2.04, 0.07, steel, 0.325, 0, 0, 0.02), box(0.7, 0.08, 0.07, steel, 0, 0.98, 0, 0.02), box(0.7, 0.12, 0.07, steel, 0, -0.96, 0, 0.02), box(0.05, 0.5, 0.06, mat(C.coral), -s * 0.24, -0.1, 0.05, 0.02));
    weld(g).add(pane);
    g.position.set(s * 0.36, -0.06, 0.66);
    group.add(g);
    return g;
  });
  const light = new Light(2.8, 4, 0.4);
  group.add(light.group);
  const cold = new THREE.Color('#33474b'), warm = new THREE.Color('#ffe19a'), black = new THREE.Color('#000'), hot = new THREE.Color('#ffb52e');
  const open = slider(tw, 0.6, (x) => {
    leaves.forEach((l, i) => (l.position.x = (i ? 1 : -1) * (0.36 + 0.46 * x)));
    room.color.lerpColors(cold, warm, x);
    room.emissive.lerpColors(black, hot, x * 0.7);
    light.level(x * 0.55);
  });
  // da dove parte e dove si ferma ciascun omino
  const walk = [
    { d: doll(C.leverA, '#5a3a24'), a: [-1, -1.38, 1.2], b: [-0.42, -1.38, 0.98], turn: 0.45 },
    { d: doll(C.leverB, '#c9772c'), a: [0.75, -1.08, 0.47], b: [0.3, -1.08, 0.49], turn: -0.2 },
  ].map(({ d, a, b, turn }) => {
    group.add(d);
    return slider(tw, 0.6, (x) => {
      d.visible = x > 0.01;
      d.position.set(a[0] + (b[0] - a[0]) * x, a[1] + Math.abs(Math.sin(x * Math.PI * 3)) * 0.09, a[2] + (b[2] - a[2]) * x);
      d.rotation.set(0, turn, Math.sin(x * Math.PI * 3) * 0.1);
      d.scale.setScalar(Math.max(0.001, Math.min(1, x * 1.5)) * 0.95);
      d.scale.z *= 0.62;
    });
  });
  return {
    group,
    set(v, levers, instant) {
      open(v, instant);
      walk.forEach((w, i) => w(levers[i], instant));
    },
  };
}

/** Spia delle cinture: due seggiolini con un orsetto ciascuno. */
function belts(tw: Tweens): Thing {
  const group = new THREE.Group();
  const sign = new THREE.MeshStandardMaterial({ color: '#22383c', roughness: 0.5 }), lamp = new THREE.MeshStandardMaterial({ color: '#5a3a33', roughness: 0.3 });
  group.add(box(2.5, 0.78, 0.24, mat(C.ink), 0, 1.33, 0.3), mesh(new THREE.PlaneGeometry(2.3, 0.6), sign, 0, 1.33, 0.43), disc(0.25, 0.12, lamp, -0.85, 1.33, 0.46));
  const mark = new Label(0.4, 0.4, 110).text('!', C.ink), txt = new Label(1.5, 0.5, 100);
  mark.position.set(-0.85, 1.33, 0.53);
  txt.position.set(0.28, 1.33, 0.45);
  group.add(mark, txt);
  const strap = mat('#2c3a40', { rough: 0.7 }), fur = mat('#b9793f', { rough: 0.9 }), pale = mat('#f0d2a4', { rough: 0.9 }), ink = mat(C.ink, { rough: 0.3 }), up = new THREE.Vector3(0, 1, 0);
  const fasten = [C.leverA, C.leverB].map((c, i) => {
    const s = i ? -1 : 1; // il secondo seggiolino è allo specchio
    const g = new THREE.Group(), m = mat(c, { rough: 0.5 }), pad = mat(i ? '#4f9f6d' : '#7f5fc0', { rough: 0.8 });
    g.position.x = -s * 0.62;
    g.add(box(1.06, 1.95, 0.3, m, 0, -0.38, 0.25, 0.14), box(0.7, 1.5, 0.08, pad, 0, -0.35, 0.42, 0.04), box(0.17, 1.25, 0.42, m, -0.46, -0.65, 0.42, 0.08), box(0.17, 1.25, 0.42, m, 0.46, -0.65, 0.42, 0.08), box(1.06, 0.34, 0.6, m, 0, -1.3, 0.45, 0.12));
    const body = dot(0.31, fur, 0, -0.75, 0.55);
    body.scale.set(1, 1.1, 0.7);
    g.add(body, dot(0.28, fur, 0, -0.1, 0.6), dot(0.12, pale, 0, -0.16, 0.82), dot(0.045, ink, 0, -0.11, 0.93), dot(0.036, ink, -0.11, -0.02, 0.84), dot(0.036, ink, 0.11, -0.02, 0.84));
    for (const x of [-1, 1]) g.add(dot(0.1, fur, x * 0.21, 0.14, 0.58), dot(0.14, fur, x * 0.2, -1.08, 0.72), dot(0.075, pale, x * 0.2, -1.08, 0.82));
    weld(g);
    // cintura a tre punti: la linguetta va dal fianco alla fibbia
    const shoulder = new THREE.Vector3(-s * 0.45, -0.2, 0.68), hip = new THREE.Vector3(-s * 0.45, -1.14, 0.74), loose = new THREE.Vector3(-s * 0.47, -0.72, 0.8), buckle = new THREE.Vector3(s * 0.34, -0.99, 0.88);
    const band = [shoulder, hip].map((from) => {
      const b = mesh(new THREE.BoxGeometry(0.13, 1, 0.035), strap);
      g.add(b);
      return { b, from };
    });
    const tongue = box(0.2, 0.2, 0.14, mat('#e4ecec', { rough: 0.25, metal: 0.5 }), 0, 0, 0, 0.03);
    g.add(tongue, dot(0.1, strap, shoulder.x, shoulder.y, shoulder.z), box(0.2, 0.3, 0.16, mat(C.coral, { rough: 0.4 }), buckle.x + s * 0.06, buckle.y - 0.1, 0.78, 0.05));
    group.add(g);
    const d = new THREE.Vector3();
    return slider(tw, 0.5, (x) => {
      tongue.position.lerpVectors(loose, buckle, x);
      tongue.position.z += Math.sin(Math.min(1, x) * Math.PI) * 0.3;
      tongue.rotation.z = -s * 0.7 * x;
      for (const { b, from } of band) {
        d.subVectors(tongue.position, from);
        b.position.copy(from).addScaledVector(d, 0.5);
        b.scale.y = d.length();
        b.quaternion.setFromUnitVectors(up, d.normalize());
      }
    });
  });
  const light = new Light(2.6, 3, 0.9);
  light.group.position.set(-0.85, 1.33, 0);
  group.add(light.group);
  const off = new THREE.Color('#5a3a33'), on = new THREE.Color('#ff4413'), black = new THREE.Color('#000');
  let k = 0;
  const glowTo = slider(tw, 0.25, (x) => {
    k = x;
    lamp.color.lerpColors(off, on, x);
    lamp.emissive.lerpColors(black, on, x * 0.55);
    light.level(x * 0.5);
  }, ease.out);
  return {
    group,
    set(v, levers, instant) {
      glowTo(v, instant);
      txt.text('CINTURE', v ? '#ffb347' : '#4f6d72');
      fasten.forEach((f, i) => f(levers[i], instant));
    },
    tick(_dt, t) {
      if (k) light.level(k * (tw.calm ? 0.5 : 0.45 + 0.15 * Math.sin(t * 5)));
    },
  };
}

/** Irrigatore in giardino: con la nuvola (A) non serve più. */
function sprinkler(tw: Tweens): Thing {
  const group = new THREE.Group();
  const sky = new THREE.MeshStandardMaterial({ color: '#a9def2', roughness: 0.8 });
  const grass = mat('#6dbb55', { rough: 0.9 }), dark = mat('#4e9a3e', { rough: 0.9 });
  // il fondale è spesso abbastanza da nascondere il filo che arriva da sinistra
  group.add(box(2.5, 2.8, 0.4, sky, 0, 0.05, 0.2, 0.16), box(2.5, 0.5, 0.86, grass, 0, -1.3, 0.43, 0.14));
  for (let i = 0; i < 11; i++) {
    const b = mesh(new THREE.ConeGeometry(0.06, 0.24, 6), i % 2 ? dark : grass, -1.1 + i * 0.22, -1, 0.66 + (i % 3) * 0.04);
    b.rotation.z = (i % 3 - 1) * 0.25;
    group.add(b);
  }
  const sun = new THREE.Group();
  sun.position.set(-0.72, 0.98, 0.44);
  sun.add(disc(0.24, 0.1, mat('#ffcf3f', { glow: 0.35 })));
  for (let i = 0; i < 8; i++) {
    const r = box(0.06, 0.14, 0.05, mat('#ffcf3f', { glow: 0.35 }), -Math.sin((i * Math.PI) / 4) * 0.36, Math.cos((i * Math.PI) / 4) * 0.36, 0, 0.02);
    r.rotation.z = (i * Math.PI) / 4;
    sun.add(r);
  }
  group.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 12), mat('#8a979b', { rough: 0.3, metal: 0.7 }), 0, -0.88, 0.74), sun);
  weld(group);
  const flowers = [[-0.92, 0.5, C.pink], [0.96, 0.58, C.coral], [0.66, 0.34, C.white]].map(([x, h, c]) => {
    const f = new THREE.Group(), y = h as number;
    f.position.set(x as number, -1.08, 0.7);
    f.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, y, 8), dark, 0, y / 2, 0), dot(0.075, mat(C.brass), 0, y, 0.05));
    for (let i = 0; i < 5; i++) f.add(dot(0.078, mat(c as string), Math.sin(i * 1.257) * 0.11, y + Math.cos(i * 1.257) * 0.11, 0));
    group.add(weld(f));
    return f;
  });
  // irrigatore: colonnina e testa girevole con quattro ugelli
  const steel = mat('#8a979b', { rough: 0.3, metal: 0.7 }), red = mat(C.coral, { rough: 0.35 });
  const head = new THREE.Group();
  head.position.set(0, -0.6, 0.74);
  head.add(mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.2, 18), red), dot(0.1, red, 0, 0.12, 0));
  for (let i = 0; i < 4; i++) {
    const n = mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.26, 8), steel, Math.cos((i * Math.PI) / 2) * 0.2, 0.05, -Math.sin((i * Math.PI) / 2) * 0.2);
    n.rotation.set(0, (i * Math.PI) / 2, -0.95, 'YXZ');
    head.add(n);
  }
  group.add(weld(head));
  const W = 1.5, LIFE = 0.85;
  let rot = 0.4, speed = 0;
  const jets = new Drops(tw, 92, LIFE, '#2489dc', (i, a, p, s) => {
    const f = rot - W * a * LIFE + ((i % 4) * Math.PI) / 2, r = 0.26 + a * 0.9;
    p.set(Math.cos(f) * r, -0.45 + 2.9 * a - 3.4 * a * a, 0.76 - Math.sin(f) * r * 0.3);
    s.setScalar(0.034 + 0.03 * a);
  });
  // nuvola e pioggia
  const cloud = new THREE.Group(), grey = mat('#b9c7d0', { rough: 0.9 });
  for (const [x, y, r] of [[-0.5, -0.04, 0.26], [-0.18, 0.12, 0.34], [0.22, 0.08, 0.3], [0.54, -0.05, 0.23], [0, -0.1, 0.28]]) cloud.add(dot(r, grey, x, y, 0));
  weld(cloud);
  const rain = new Drops(tw, 34, 0.7, '#2a5fc8', (i, a, p, s) => {
    p.set(((i * 9) % 34) / 20 - 1.1 + Math.sin(i * 5) * 0.05, 0.6 - a * 1.63, 0.64 + ((i * 0.57) % 1) * 0.25);
    s.set(0.038, 0.1, 0.038);
  });
  group.add(jets.mesh, rain.mesh, cloud);
  const clear = new THREE.Color('#a9def2'), storm = new THREE.Color('#7f97a6');
  const cover = slider(tw, 0.6, (x) => {
    cloud.visible = x > 0.01;
    cloud.position.set(1.15 - 1.5 * x, 0.88, 0.7);
    cloud.scale.setScalar(Math.max(0.001, x * 1.1));
    cloud.scale.z *= 0.7;
    sky.color.lerpColors(clear, storm, x);
    rain.set(x > 0.7, false); // piove solo quando la nuvola è arrivata
  });
  let on = false;
  return {
    group,
    set(v, levers, instant) {
      on = !!v;
      if (instant) speed = on ? 1 : 0;
      cover(levers[0], instant);
      if (instant) rain.set(!!levers[0], true);
      jets.set(on, instant);
    },
    tick(dt, t) {
      if (!tw.calm) {
        speed += ((on ? 1 : 0) - speed) * Math.min(1, dt * 5);
        rot = (rot + W * speed * dt) % (Math.PI * 2);
        flowers.forEach((f, i) => (f.rotation.z = Math.sin(t * 1.8 + i * 2) * 0.06));
      }
      head.rotation.y = rot;
      jets.tick(dt);
      rain.tick(dt);
    },
  };
}

/** Ottovolante: il trenino parte solo con le due sbarre (A e B) abbassate. */
function train(tw: Tweens): Thing {
  const group = new THREE.Group();
  /** Giro della morte schiacciato, percorso in senso orario partendo dal basso. */
  const ring = (a: number, b: number) => Array.from({ length: 40 }, (_, i) => {
    const t = -Math.PI / 2 - (i / 40) * Math.PI * 2, p = (v: number) => Math.sign(v) * Math.abs(v) ** 0.92;
    return new THREE.Vector3(p(Math.cos(t)) * a, p(Math.sin(t)) * b, 0);
  });
  const path = new THREE.CatmullRomCurve3(ring(1.04, 1.1), true);
  const steel = mat('#eef2f4', { rough: 0.3, metal: 0.3 }), wood = mat(C.wood), post = mat('#5468a8', { rough: 0.8 });
  group.add(box(2.5, 2.9, 0.4, mat('#2b3f73', { rough: 0.7 }), 0, 0.07, 0.2, 0.14));
  // sullo sfondo, le gobbe dipinte dell'ottovolante
  const hill = (x: number) => -0.25 + 0.5 * Math.cos(x * 3.4 + 1.1) + 0.12 * x;
  const hills = new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => new THREE.Vector3(-1.08 + i * 0.18, hill(-1.08 + i * 0.18), 0.4)));
  group.add(mesh(new THREE.TubeGeometry(hills, 40, 0.04, 6), post));
  for (let i = 0; i < 9; i++) {
    const x = -1.04 + i * 0.26, h = hill(x) + 1.3;
    group.add(mesh(new THREE.BoxGeometry(0.035, h, 0.02), post, x, -1.3 + h / 2, 0.4));
  }
  for (const [x, y] of [[-0.75, 1.2], [-0.2, 0.9], [0.35, 1.25], [0.62, 0.72], [-0.5, 0.62]]) group.add(disc(0.03, 0.02, steel, x, y, 0.4, 8));
  // binari: il cerchio della morte appoggiato su un tratto diritto
  for (const z of [0.5, 0.94]) {
    const r = mesh(new THREE.CylinderGeometry(0.036, 0.036, 2.44, 8), steel, 0, -1.1, z);
    r.rotation.z = Math.PI / 2;
    group.add(r, mesh(new THREE.TubeGeometry(path, 72, 0.036, 7, true), steel, 0, 0, z));
  }
  const tie = (p: THREE.Vector3, a: number) => {
    const t = mesh(new THREE.BoxGeometry(0.08, 0.045, 0.52), wood, p.x, p.y, 0.71);
    t.rotation.z = a;
    group.add(t);
  };
  for (let i = 0; i < 20; i++) {
    const t = path.getTangentAt((i + 0.5) / 20);
    tie(path.getPointAt((i + 0.5) / 20), Math.atan2(t.y, t.x));
  }
  for (const x of [-1.12, -0.8, 0.8, 1.12]) tie(pos.set(x, -1.1, 0), 0);
  group.add(box(2.5, 0.2, 0.8, mat('#c98d4f', { rough: 0.7 }), 0, -1.42, 0.6, 0.05));
  weld(group);
  // lampadine da luna park tutto intorno
  const bm = new THREE.MeshStandardMaterial({ color: '#8b7a66', roughness: 0.3 }), bulbs = new THREE.InstancedMesh(dropGeo, bm, 26);
  for (let i = 0; i < 26; i++) {
    const side = i < 8 ? -1 : i < 16 ? 1 : 0, k = i - 16;
    bulbs.setMatrixAt(i, m4.compose(pos.set(side ? side * 1.15 : -0.96 + k * 0.2133, side ? -1.0 + (i % 8) * 0.345 : 1.4, 0.42), q0, scl.setScalar(0.058)));
  }
  group.add(bulbs);

  const cars = [C.leverA, C.leverB].map((c, i) => {
    const g = new THREE.Group(), m = mat(c, { rough: 0.3 }), red = mat(C.coral, { rough: 0.35 });
    g.add(box(0.7, 0.26, 0.42, m, 0, 0.26, 0, 0.1), box(0.14, 0.48, 0.42, m, 0.28, 0.42, 0, 0.06), box(0.2, 0.2, 0.42, m, -0.27, 0.38, 0, 0.08));
    for (const x of [-0.2, 0.2]) g.add(disc(0.09, 0.5, mat('#22292b'), x, 0.11, 0, 14));
    const kid = doll(i ? C.sky : C.pink, i ? '#5a3a24' : '#c9772c');
    kid.scale.setScalar(0.58);
    kid.position.set(0.05, 0.18, 0);
    const bar = new THREE.Group();
    bar.position.set(-0.27, 0.46, 0);
    for (const z of [-0.2, 0.24]) bar.add(box(0.44, 0.065, 0.05, red, 0.2, 0, z, 0.02));
    bar.add(box(0.08, 0.08, 0.5, red, 0.42, 0, 0.02, 0.03), dot(0.06, red, 0, 0, 0.24));
    g.add(kid);
    weld(g).add(weld(bar));
    g.scale.setScalar(0.94);
    group.add(g);
    return { g, lower: slider(tw, 0.45, (x) => (bar.rotation.z = (i ? 1.2 : 1.7) * (1 - x) + 0.05), ease.back) };
  });
  const light = new Light(4, 4, 0.4);
  group.add(light.group);
  const dim = new THREE.Color('#8b7a66'), lit = new THREE.Color('#fff0b0'), black = new THREE.Color('#000'), hot = new THREE.Color('#ffb52e');
  const lights = slider(tw, 0.3, (x) => {
    bm.color.lerpColors(dim, lit, x);
    bm.emissive.lerpColors(black, hot, x);
    light.level(x * 0.3);
  }, ease.out);

  const len = path.getLength();
  let on = false, u = 0, speed = 0, stop = 0; // u è in giri: agli interi il treno è in stazione
  const place = () => cars.forEach(({ g }, i) => {
    const s = (((u + ((i ? -0.4 : 0.4) / len)) % 1) + 1) % 1, t = path.getTangentAt(s, scl);
    path.getPointAt(s, g.position).setZ(0.71);
    g.rotation.z = Math.atan2(-t.y, -t.x);
  });
  place();
  return {
    group,
    set(v, levers, instant) {
      if (on && !v) stop = Math.round(u + speed * 0.35); // la stazione più comoda, anche tornando indietro
      on = !!v;
      if (instant || tw.calm) {
        u = stop = on && tw.calm ? 0.34 : 0;
        speed = 0;
        place();
      }
      lights(v, instant);
      cars.forEach((c, i) => c.lower(levers[i], instant));
    },
    tick(dt) {
      if (tw.calm || (!on && !speed && u === stop)) return;
      if (on) {
        speed += (0.42 - 0.12 * Math.sin(u * Math.PI) ** 2 - speed) * Math.min(1, dt * 2.5);
      } else {
        speed += (-20 * (u - stop) - 9 * speed) * dt;
        if (Math.abs(u - stop) < 0.0015 && Math.abs(speed) < 0.01) u = stop = speed = 0;
      }
      u += speed * dt;
      place();
    },
  };
}

/** Casa con l'antifurto: una finestra che si apre (A) e qualcuno in casa (B). */
function alarm(tw: Tweens): Thing {
  const group = new THREE.Group();
  const wall = mat('#f0dcb4', { rough: 0.8 }), trim = mat(C.white, { rough: 0.4 }), roof = mat('#b5523c', { rough: 0.7 }), stone = mat('#a9b3b1', { rough: 0.9 });
  const top = new THREE.Shape([[-1.32, 0], [1.32, 0], [0.62, 0.72], [-0.62, 0.72]].map(([x, y]) => new THREE.Vector2(x, y)));
  const tiles = mesh(new THREE.ExtrudeGeometry(top, { depth: 0.7, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }), roof, 0, 0.42, 0.02);
  group.add(box(2.24, 1.9, 0.56, wall, 0, -0.48, 0.28, 0.05), tiles, box(2.5, 0.16, 1.05, stone, 0, -1.47, 0.5, 0.05));
  const dark = new THREE.MeshStandardMaterial({ color: '#2a3a44', roughness: 0.8 }), room = new THREE.MeshStandardMaterial({ color: '#2a3a44', roughness: 0.8 });
  for (const x of [-0.55, 0.55]) group.add(box(0.98, 0.09, 0.2, trim, x, -0.98, 0.64, 0.03), box(0.9, 1.02, 0.05, trim, x, -0.44, 0.57, 0.02));
  weld(group);
  group.add(mesh(new THREE.PlaneGeometry(0.74, 0.86), dark, -0.55, -0.44, 0.6), mesh(new THREE.PlaneGeometry(0.74, 0.86), room, 0.55, -0.44, 0.6));
  group.add(box(0.05, 0.86, 0.04, trim, 0.55, -0.44, 0.86, 0.01), box(0.76, 0.05, 0.04, trim, 0.55, -0.3, 0.86, 0.01));
  // le due ante della finestra di sinistra
  const glass = new THREE.MeshStandardMaterial({ color: '#bfe6f2', roughness: 0.1, transparent: true, opacity: 0.55, depthWrite: false });
  const panes = [-1, 1].map((s) => {
    const g = new THREE.Group(), frame = new THREE.Group();
    for (const x of [0.03, 0.34]) frame.add(box(0.06, 0.88, 0.05, trim, -s * x, 0, 0, 0.01));
    for (const y of [-0.41, 0.41]) frame.add(box(0.37, 0.06, 0.05, trim, -s * 0.185, y, 0, 0.01));
    const pane = mesh(new THREE.PlaneGeometry(0.3, 0.8), glass, -s * 0.185, 0, 0);
    pane.castShadow = false;
    g.add(weld(frame), pane);
    g.position.set(-0.55 + s * 0.37, -0.44, 0.64);
    group.add(g);
    return g;
  });
  const someone = doll(C.leverB, '#5a3a24');
  group.add(someone);
  const siren = new THREE.Group(), red = new THREE.MeshStandardMaterial({ color: '#8f2f24', roughness: 0.2 });
  siren.position.set(0, 1.18, 0.42);
  siren.add(box(0.62, 0.14, 0.5, mat('#3c4448', { rough: 0.5 }), 0, 0, 0, 0.04), mesh(new THREE.SphereGeometry(0.25, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), red, 0, 0.06, 0));
  const glow = halo('#ff4a30', 3.4, 0.6, true);
  siren.add(glow);
  group.add(siren);
  const wave = new THREE.MeshBasicMaterial({ color: '#ff6a4a', transparent: true, opacity: 0 });
  for (const s of [0, Math.PI])
    for (const i of [0, 1]) {
      const a = new THREE.Mesh(new THREE.TorusGeometry(0.52 + i * 0.24, 0.045, 8, 18, 0.9), wave);
      a.position.set(0, 1.26, 0.5);
      a.rotation.z = s - 0.45;
      group.add(a);
    }
  const open = slider(tw, 0.5, (x) => panes.forEach((p, i) => (p.rotation.y = (i ? 1 : -1) * 1.9 * x)));
  const cold = new THREE.Color('#2a3a44'), warm = new THREE.Color('#ffd98a'), black = new THREE.Color('#000'), hot = new THREE.Color('#ffb52e');
  const home = slider(tw, 0.5, (x) => {
    room.color.lerpColors(cold, warm, x);
    room.emissive.lerpColors(black, hot, x * 0.5);
    someone.visible = x > 0.01;
    someone.position.set(0.55, -0.92 - (1 - x) * 0.5, 0.68);
    someone.scale.set(0.72, 0.72 * Math.max(0.01, x), 0.4);
  });
  let on = false;
  const shine = (k: number) => {
    red.color.set(k > 0.02 ? '#ff4a30' : '#8f2f24');
    red.emissive.set('#ff2a10');
    red.emissiveIntensity = k;
    glow.visible = k > 0.02;
    glow.material.opacity = 0.8 * k;
    wave.opacity = k * 0.9;
  };
  return {
    group,
    set(v, levers, instant) {
      on = !!v;
      open(levers[0], instant);
      home(levers[1], instant);
      shine(on ? 0.8 : 0);
    },
    tick(_dt, t) {
      if (on && !tw.calm) shine(0.55 + 0.45 * Math.sin(t * 7));
    },
  };
}

/** Gattaiola: il gatto con il collarino (A), il giorno e la notte (B). */
function cat(tw: Tweens): Thing {
  const group = new THREE.Group();
  const wood = mat('#9a6236', { rough: 0.7 }), plank = mat('#855129', { rough: 0.7 }), trim = mat(C.white, { rough: 0.4 }), stone = mat('#a9b3b1', { rough: 0.9 });
  const sky = new THREE.MeshStandardMaterial({ color: '#a9def2', roughness: 0.8 });
  group.add(box(2.5, 0.2, 1.3, stone, 0, -1.45, 0.62, 0.05), box(1.5, 2.6, 0.3, wood, 0.42, -0.05, 0.2, 0.05));
  for (const x of [-0.02, 0.42, 0.86]) group.add(box(0.04, 2.5, 0.02, plank, x, -0.05, 0.355, 0.005));
  for (const [w, h, x, y] of [[0.12, 2.75, -0.38, 0], [0.12, 2.75, 1.22, 0], [1.72, 0.12, 0.42, 1.32]]) group.add(box(w, h, 0.42, trim, x, y, 0.24, 0.03));
  group.add(ball(0.08, mat(C.brass, { metal: 0.6, rough: 0.3 }), 0.98, 0.1, 0.45), box(1.06, 1.0, 0.08, trim, 0.42, -0.84, 0.38, 0.03));
  weld(group);
  // la finestrella in alto fa vedere se è giorno o notte
  group.add(box(0.98, 0.78, 0.06, trim, 0.42, 0.72, 0.37, 0.02), mesh(new THREE.PlaneGeometry(0.84, 0.64), sky, 0.42, 0.72, 0.41));
  const sun = disc(0.17, 0.05, mat('#ffcf3f', { glow: 0.5 }), 0, 0, 0.44), moon = new THREE.Group();
  const crescent = new THREE.Shape();
  crescent.absarc(0, 0, 0.18, -1.2, Math.PI * 2 - 3.4, false);
  crescent.absarc(0.1, 0.05, 0.15, Math.PI * 2 - 3.55, -1.0, true);
  moon.add(mesh(new THREE.ShapeGeometry(crescent), mat('#fff3c4', { glow: 0.5 })));
  for (const [x, y] of [[-0.27, 0.15], [0.3, -0.14], [0.25, 0.2]]) moon.add(disc(0.025, 0.02, mat('#fff3c4', { glow: 0.5 }), x, y, 0, 8));
  group.add(sun, moon);
  const inside = new THREE.MeshStandardMaterial({ color: '#33262a', roughness: 0.9 });
  group.add(mesh(new THREE.PlaneGeometry(0.86, 0.84), inside, 0.42, -0.84, 0.43));
  const flap = new THREE.Group();
  flap.position.set(0.42, -0.43, 0.46);
  flap.add(box(0.84, 0.82, 0.06, mat(C.coral, { rough: 0.45 }), 0, -0.41, 0, 0.03));
  const paw = mat(C.white, { rough: 0.5 });
  flap.add(disc(0.11, 0.03, paw, 0, -0.5, 0.04), ...[-0.15, -0.05, 0.05, 0.15].map((x) => disc(0.045, 0.03, paw, x, -0.32 - Math.abs(x) * 0.5, 0.04, 14)));
  group.add(flap);
  const kitty = kitten(); // seduto davanti alla porta
  const collar = new THREE.Group(), band = mesh(new THREE.TorusGeometry(0.21, 0.05, 10, 28), mat(C.leverA, { rough: 0.35 }));
  band.rotation.x = Math.PI / 2 - 0.25;
  collar.add(band, dot(0.075, mat('#ffc62e', { rough: 0.25, metal: 0.4 }), 0, -0.09, 0.24));
  collar.position.set(0, 0.62, 0.05);
  kitty.add(collar);
  group.add(kitty);
  const light = new Light(2.4, 5, 0.5);
  light.group.position.set(0.42, -0.84, 0);
  group.add(light.group);
  const day = new THREE.Color('#a9def2'), dusk = new THREE.Color('#26345f'), cold = new THREE.Color('#33262a'), warm = new THREE.Color('#ffe19a'), black = new THREE.Color('#000'), hot = new THREE.Color('#ffb52e');
  const night = slider(tw, 0.5, (x) => {
    sky.color.lerpColors(day, dusk, x);
    sun.position.set(0.42, 0.74 - x * 0.7, 0.44);
    moon.position.set(0.42, 0.72 + (1 - x) * 0.7, 0.43);
    sun.visible = x < 0.5;
    moon.visible = x >= 0.5;
    sun.scale.setScalar(Math.max(0.01, 1 - x * 2));
    moon.scale.setScalar(Math.max(0.01, x * 2 - 1));
  });
  const wear = slider(tw, 0.4, (x) => {
    collar.visible = x > 0.01;
    collar.scale.setScalar(Math.max(0.001, x));
  }, ease.back);
  const open = slider(tw, 0.55, (x) => {
    flap.rotation.x = -1.75 * x;
    inside.color.lerpColors(cold, warm, x);
    inside.emissive.lerpColors(black, hot, x * 0.6);
    light.level(x * 0.4);
    // il gatto si avvicina quando può passare
    kitty.position.set(-0.72 + 0.3 * x, -1.35 + Math.abs(Math.sin(x * Math.PI * 2)) * 0.12, 0.95);
    kitty.rotation.y = 0.25 + 0.35 * x;
  });
  return {
    group,
    set(v, levers, instant) {
      open(v, instant);
      wear(levers[0], instant);
      night(levers[1], instant);
    },
  };
}

/** Stella a cinque punte, spessa. */
export function star(r: number, m: THREE.Material, x = 0, y = 0, z = 0) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2, q = i % 2 ? r * 0.43 : r;
    s.lineTo(Math.cos(a) * q, Math.sin(a) * q);
  }
  return mesh(new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }), m, x, y, z);
}

/** L'albero: la stella in punta si accende quando la corrente arriva in fondo alla fila. */
function tree(tw: Tweens): Thing {
  const group = new THREE.Group(), green = mat('#3f8f52', { rough: 0.85 }), pot = mat(C.coral, { rough: 0.5 });
  for (const [y, r, h] of [[-0.62, 1.06, 1.0], [0.0, 0.84, 0.95], [0.58, 0.6, 0.85]]) group.add(mesh(new THREE.ConeGeometry(r, h, 28), green, 0, y, 0.75));
  group.add(mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.4, 14), mat('#7a4a1f', { rough: 0.8 }), 0, -1.2, 0.75), mesh(new THREE.CylinderGeometry(0.4, 0.3, 0.36, 20), pot, 0, -1.42, 0.75));
  weld(group);
  const spots = [[-0.55, -0.9, 1.45], [0.12, -0.86, 1.68], [0.62, -0.72, 1.38], [-0.3, -0.3, 1.5], [0.36, -0.2, 1.42], [-0.12, 0.32, 1.32], [0.2, 0.62, 1.16]];
  const tints = ['#ff5a4d', '#4aa8ff', '#ffd52e'];
  const balls = spots.map(([x, y, z], i) => {
    const b = dot(0.1, lens(tints[i % 3], false), x, y, z);
    group.add(b);
    return b;
  });
  const gold = new THREE.MeshStandardMaterial({ color: '#8d7a45', roughness: 0.3, emissive: '#ffb300', emissiveIntensity: 0 });
  group.add(star(0.35, gold, 0, 1.2, 0.72));
  const light = new Light(3.6, 8, 0.9);
  light.group.position.y = 1.2;
  group.add(light.group);
  const off = new THREE.Color('#8d7a45'), on = new THREE.Color(C.on);
  const shine = slider(tw, 0.35, (x) => {
    gold.color.lerpColors(off, on, x);
    gold.emissiveIntensity = 0.8 * x;
    light.level(x * 0.7);
  }, ease.out);
  return {
    group,
    set(v, _l, instant) {
      shine(v, instant);
      balls.forEach((b, i) => (b.material = lens(tints[i % 3], !!v)));
    },
  };
}

/** Ventola da tavolo e termometro: quando fa caldo (A) il rosso sale. */
function fan(tw: Tweens): Thing {
  const group = new THREE.Group(), steel = metal('satin'), shell = mat(C.sky, { rough: 0.35 });
  group.add(mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.2, 32), shell, 0.2, -1.4, 0.6), mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.9, 16), steel, 0.2, -0.9, 0.6), disc(0.3, 0.4, shell, 0.2, 0.25, 0.6));
  for (const [q, z] of [[0.98, 0.72], [0.98, 1.06], [0.66, 1.12], [0.34, 1.14]]) group.add(mesh(new THREE.TorusGeometry(q, 0.028, 8, 48), steel, 0.2, 0.25, z));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, b = box(0.03, 0.9, 0.03, steel, 0.2 - Math.sin(a) * 0.53, 0.25 + Math.cos(a) * 0.53, 1.1, 0.01);
    b.rotation.z = a;
    group.add(b);
  }
  // il termometro, di fianco
  group.add(box(0.36, 1.5, 0.12, mat(C.white, { rough: 0.5 }), -1.08, 0.1, 0.3, 0.06), box(0.09, 1.0, 0.03, mat('#cdd6d4'), -1.08, 0.24, 0.37, 0.01));
  weld(group);
  const heat = mat('#e8412c', { glow: 0.25 }), column = box(0.09, 1, 0.04, heat, -1.08, 0, 0.385, 0.01);
  group.add(column, disc(0.11, 0.05, heat, -1.08, -0.38, 0.39, 20));
  const blades = new THREE.Group(), blue = mat('#e4f3fa', { rough: 0.4 });
  for (let i = 0; i < 4; i++) {
    const p = mesh(new THREE.SphereGeometry(0.36, 18, 12), blue);
    p.scale.set(0.62, 1.15, 0.12);
    p.position.set(-Math.sin((i * Math.PI) / 2) * 0.46, Math.cos((i * Math.PI) / 2) * 0.46, 0);
    p.rotation.set(0, 0.45, (i * Math.PI) / 2, 'ZYX');
    blades.add(p);
  }
  blades.add(disc(0.17, 0.2, mat(C.coral, { rough: 0.35 }), 0, 0, 0.03));
  weld(blades).position.set(0.2, 0.25, 0.92);
  group.add(blades);
  const warm = slider(tw, 0.5, (x) => {
    const h = 0.2 + 0.72 * x;
    column.scale.y = h;
    column.position.y = -0.27 + h / 2;
  });
  let on = false, speed = 0;
  return {
    group,
    set(v, levers, instant) {
      on = !!v;
      if (instant) speed = on ? 1 : 0;
      warm(levers[0], instant);
    },
    tick(dt) {
      if (tw.calm) return void (blades.rotation.z = on ? 0.6 : 0);
      speed += ((on ? 1 : 0) - speed) * Math.min(1, dt * 2.2);
      blades.rotation.z -= speed * dt * 13;
    },
  };
}

/** Il lampione della strada: con il sole (A) resta spento. */
function lamppost(tw: Tweens): Thing {
  const group = new THREE.Group(), iron = mat('#2f3b40', { rough: 0.45, metal: 0.3 });
  const sky = new THREE.MeshStandardMaterial({ color: '#26345f', roughness: 0.8 }), hill = new THREE.MeshStandardMaterial({ color: '#2f5a48', roughness: 0.9 });
  group.add(box(2.5, 2.9, 0.3, sky, 0, 0.05, 0.15, 0.14));
  const slope = new THREE.Shape();
  slope.moveTo(-1.24, -1.36);
  slope.lineTo(1.24, -1.36);
  slope.lineTo(1.24, -0.72);
  slope.quadraticCurveTo(0.35, -0.3, -1.24, -1.05);
  group.add(mesh(new THREE.ExtrudeGeometry(slope, { depth: 0.08, bevelEnabled: false }), hill, 0, 0, 0.3), box(2.5, 0.2, 0.9, mat('#8a9290', { rough: 0.9 }), 0, -1.4, 0.45, 0.05));
  const post = new THREE.Group();
  post.position.set(0.45, 0, 0.72);
  post.add(mesh(new THREE.CylinderGeometry(0.06, 0.09, 2.0, 16), iron, 0, -0.36, 0), mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.2, 16), iron, 0, -1.24, 0), mesh(new THREE.CylinderGeometry(0.2, 0.12, 0.08, 16), iron, 0, 0.62, 0), mesh(new THREE.ConeGeometry(0.36, 0.22, 20), iron, 0, 1.24, 0), dot(0.05, iron, 0, 1.38, 0));
  group.add(weld(post));
  const glass = new THREE.MeshStandardMaterial({ color: '#b9c9cc', roughness: 0.15 });
  group.add(mesh(new THREE.CylinderGeometry(0.3, 0.19, 0.5, 20), glass, 0.45, 0.89, 0.72));
  const light = new Light(4.2, 11, 0.9);
  light.group.position.set(0.45, 0.89, 0);
  const sun = new THREE.Group(), yellow = mat('#ffcf3f', { glow: 0.45 });
  sun.add(disc(0.28, 0.08, yellow));
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4, q = box(0.07, 0.16, 0.05, yellow, -Math.sin(a) * 0.43, Math.cos(a) * 0.43, 0, 0.02);
    q.rotation.z = a;
    sun.add(q);
  }
  const night = new THREE.Group();
  for (const [x, y, q] of [[-0.9, 1.1, 0.035], [-0.35, 0.7, 0.025], [-0.75, 0.3, 0.03], [0.05, 1.2, 0.03], [1.0, 0.3, 0.03]]) night.add(disc(q, 0.02, mat('#fff3c4', { glow: 0.6 }), x, y, 0.32, 8));
  group.add(light.group, weld(sun), night);
  const dark = new THREE.Color('#26345f'), day = new THREE.Color('#a9def2'), dim = new THREE.Color('#2f5a48'), lawn = new THREE.Color('#6dbb55');
  const rise = slider(tw, 0.6, (x) => {
    sky.color.lerpColors(dark, day, x);
    hill.color.lerpColors(dim, lawn, x);
    sun.visible = x > 0.02;
    sun.position.set(-0.62, 0.1 + 0.75 * x, 0.36);
    sun.scale.setScalar(Math.max(0.001, x));
    night.visible = x < 0.5;
  });
  const off = new THREE.Color('#b9c9cc'), on = new THREE.Color('#fff0b0'), black = new THREE.Color('#000'), hot = new THREE.Color('#ffc53d');
  const shine = slider(tw, 0.35, (x) => {
    glass.color.lerpColors(off, on, x);
    glass.emissive.lerpColors(black, hot, x);
    light.level(x * 0.8);
  }, ease.out);
  return {
    group,
    set(v, levers, instant) {
      rise(levers[0], instant);
      shine(v, instant);
    },
  };
}

/** Un LED grande, in piedi sul suo zoccolo. */
const bigLed = (color: string): Make => () => {
  const group = new THREE.Group(), steel = metal('steel');
  const dome = mesh(new THREE.CapsuleGeometry(0.5, 0.45, 12, 28), lens(color, false), 0, 0.18, 0.72), rim = mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.18, 32), lens(color, false), 0, -0.36, 0.72);
  for (const x of [-0.18, 0.18]) group.add(mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.5, 10), steel, x, -0.66, 0.72));
  const glow = halo(color, 4.4, 0.03);
  group.add(box(1.2, 0.26, 0.6, mat('#2b272d', { rough: 0.5 }), 0, -0.92, 0.42, 0.06), dome, rim, glow);
  return {
    group,
    set(v) {
      dome.material = rim.material = lens(color, !!v);
      glow.visible = !!v;
    },
  };
};

/** Una luce del semaforo, con la sua visiera. */
const signalLight = (color: string): Make => () => {
  const group = new THREE.Group(), shell = mat('#22282b', { rough: 0.5 });
  const face = disc(0.62, 0.14, lens(color, false), 0, 0, 0.56, 40), glow = halo(color, 5.2, 0.03);
  const visor = mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.5, 36, 1, true, Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: '#22282b', roughness: 0.5, side: THREE.DoubleSide }), 0, 0, 0.74);
  visor.rotation.x = Math.PI / 2;
  group.add(box(1.8, 1.8, 0.5, shell, 0, 0, 0.25, 0.2), mesh(new THREE.TorusGeometry(0.66, 0.05, 10, 40), shell, 0, 0, 0.56), face, visor, glow);
  return {
    group,
    set(v) {
      face.material = lens(color, !!v);
      glow.visible = !!v;
    },
  };
};

export type Make = (tw: Tweens) => Thing;
export const OBJECTS = {
  bulb, fridge, safe, bell, park, stairs, door, belts, sprinkler, train, alarm, cat, tree, fan, lamppost,
  ledA: bigLed(C.leverA), ledB: bigLed(C.leverB), green: signalLight('#3ddc6a'), red: signalLight('#ff4a3a'),
} satisfies Partial<Record<ObjectKind, Make>>;
