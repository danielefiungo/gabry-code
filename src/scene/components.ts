// I componenti veri: diodo, LED, transistor, ponticello e pila. Le misure sono quelle delle porte logiche di kit.ts.
import * as THREE from 'three';
import { inputsOf, isGate, isMachine, isTransistor, outsOf, type Bit, type Piece } from '../game/circuit';
import type { View } from '../game/view';
import { HEIGHT, machineBody } from './boxes';
import { C, Label, Tweens, ball, box, disc, ease, gateBody, glowTexture, mat, mesh, metal, rod, signal } from './kit';
import { rowsOf } from './layout';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const BLACK = '#1f1b21';
/** Altezza della strada e del comando dentro un transistor, dal centro del pezzo. */
export const ROAD_Y = 0.4;

export type PartState = Pick<View['parts'][number], 'inputs' | 'out' | 'outs' | 'cells' | 'turned' | 'closed' | 'lit'>;
/** Un pezzo disegnato, con le sue parti che si muovono. */
export interface Body {
  group: THREE.Group;
  set(s: PartState, instant: boolean): void;
}

/** Freccia piatta verso destra, larga w e alta h, centrata. */
function arrow(w: number, h: number) {
  const s = new THREE.Shape(), a = w / 2, b = h / 2;
  s.moveTo(-a, b * 0.36);
  s.lineTo(0, b * 0.36);
  s.lineTo(0, b);
  s.lineTo(a, 0);
  s.lineTo(0, -b);
  s.lineTo(0, -b * 0.36);
  s.lineTo(-a, -b * 0.36);
  s.closePath();
  const m = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }), mat('#ffffff'));
  m.castShadow = false;
  return m;
}

/** Mezzo giro sul posto, sollevandosi un po'. */
function turner(g: THREE.Group, tw: Tweens) {
  let angle: number | null = null;
  return (turned: boolean, instant: boolean) => {
    const from = angle ?? 0, to = turned ? Math.PI : 0;
    if (angle === to) return;
    const first = angle === null;
    angle = to;
    const pose = (k: number) => {
      g.rotation.z = from + (to - from) * k;
      g.position.z = Math.sin(Math.min(1, Math.max(0, k)) * Math.PI) * 0.7;
    };
    if (instant || first) pose(1);
    else tw.run(0.42, pose, { key: g, ease: ease.inOut });
  };
}

/** Il cilindretto nero con la fascia: la freccia è stampata sopra. */
function diode(tw: Tweens): Body {
  const group = new THREE.Group(), spin = new THREE.Group();
  const tube = (r: number, w: number, x: number, m: THREE.Material) => {
    const o = mesh(new THREE.CylinderGeometry(r, r, w, 32), m, x, 0, 0.42);
    o.rotation.z = Math.PI / 2;
    return o;
  };
  const sign = arrow(0.78, 0.56);
  sign.position.set(-0.17, 0, 0.83);
  spin.add(tube(0.4, 1.3, 0, mat('#1b181c', { rough: 0.35 })), tube(0.408, 0.17, 0.42, mat('#d5dadb', { rough: 0.3 })), tube(0.16, 1.52, 0, metal('steel')), sign);
  group.add(spin);
  const turn = turner(spin, tw);
  return {
    group,
    set(s, instant) {
      turn(s.turned, instant);
      sign.material = s.lit ? signal(1) : mat('#ffffff');
    },
  };
}

const lenses = new Map<string, THREE.MeshStandardMaterial>();
/** Plastica colorata: spenta è scura e un po' trasparente, accesa brilla. */
export function lens(color: string, on: boolean) {
  const k = color + on;
  let m = lenses.get(k);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(on ? 0.5 : 0.14), roughness: on ? 0.14 : 0.5, transparent: !on, opacity: on ? 1 : 0.96 });
    if (on) {
      m.emissive = new THREE.Color(color);
      m.emissiveIntensity = 0.75;
    }
    lenses.set(k, m);
  }
  return m;
}
let white: THREE.Texture | undefined;
/** Luce colorata: di solito si posa sul banco, intorno a quello che è acceso; in aria (float) guarda chi gioca. */
export function halo(color: string, size: number, z: number, float = false) {
  white ??= glowTexture('255,255,255', '255,255,255');
  const look = { map: white, color, transparent: true, depthWrite: false, opacity: 0.6 };
  const s = float ? new THREE.Sprite(new THREE.SpriteMaterial({ ...look, depthTest: false, blending: THREE.AdditiveBlending })) : new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ ...look, toneMapped: false }));
  s.scale.setScalar(size);
  s.position.z = z;
  s.visible = false;
  return s;
}

function led(tw: Tweens, color: string): Body {
  const group = new THREE.Group(), spin = new THREE.Group();
  const dome = mesh(new THREE.SphereGeometry(0.4, 28, 20), lens(color, false), 0, 0, 0.36);
  dome.scale.z = 1.15;
  const ring = disc(0.47, 0.16, lens(color, false), 0, 0, 0.26), glow = halo(color, 3.6, 0.1);
  const signs = [-0.6, 0.6].map((x) => {
    const a = arrow(0.26, 0.4);
    a.position.set(x, 0, 0.185);
    return a;
  });
  // la fascia chiara sta dalla parte dove guarda la freccia, come nel diodo
  spin.add(box(1.6, 1.16, 0.16, mat(BLACK, { rough: 0.42 }), 0, 0, 0.1, 0.07), box(0.06, 1.0, 0.03, mat('#d5dadb', { rough: 0.3 }), 0.76, 0, 0.18, 0.01), dome, ring, ...signs);
  group.add(glow, spin);
  const turn = turner(spin, tw);
  return {
    group,
    set(s, instant) {
      turn(s.turned, instant);
      dome.material = ring.material = lens(color, s.lit);
      for (const a of signs) a.material = s.lit ? signal(1) : mat('#ffffff');
      glow.visible = s.lit;
    },
  };
}

const OPEN = -0.62, PIVOT_X = -0.46, PUSH_X = 0.12;
/**
 * Un ponte senza manopola. La strada passa in alto; la corrente del comando, in basso, muove uno stantuffo che spinge la lama.
 * In quello dispettoso (pnp) lo stantuffo è già su e la corrente lo tira giù: è rosa come il NOT, l'altro pezzo che fa al contrario,
 * e la sua pallina bianca sta dentro il corpo, perché sul bordo la coprirebbe il morsetto.
 */
export function transistor(tw: Tweens, pnp: boolean): Body {
  const group = new THREE.Group(), blade = new THREE.Group(), steel = metal('steel');
  group.add(box(1.56, 1.56, 0.36, mat(pnp ? C.pink : BLACK, { rough: 0.42 }), 0, 0, 0.2, 0.16), box(1.3, 1.02, 0.03, mat('#4b4350', { rough: 0.6 }), 0, 0.14, 0.385, 0.01));
  for (const x of [PIVOT_X, -PIVOT_X]) group.add(disc(0.13, 0.12, steel, x, ROAD_Y, 0.45));
  const copper = box(1.04, 0.15, 0.1, metal('copper'), 0.46, 0, 0, 0.04), hot = box(0.98, 0.07, 0.03, signal(1), 0.46, 0, 0.055, 0.01);
  hot.castShadow = false;
  blade.position.set(PIVOT_X, ROAD_Y, 0.55);
  blade.add(copper, hot, disc(0.07, 0.16, steel, 0, 0, 0.02, 16));
  // il comando: entra da sinistra e arriva sotto lo stantuffo
  const track = rod(V(-0.78, -ROAD_Y, 0.41), V(PUSH_X, -ROAD_Y, 0.41), 0.06, signal(0));
  const piston = mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 14), signal(0)), head = box(0.3, 0.09, 0.14, steel, PUSH_X, 0, 0.47, 0.03);
  const word = new Label(1.16, 0.25, pnp ? 92 : 104, 600).text('comando', pnp ? C.ink : '#ffffff');
  word.position.set(pnp ? 0.19 : 0.02, -0.64, 0.4);
  group.add(blade, track, ball(0.06, signal(0), PUSH_X, -ROAD_Y, 0.41), piston, head, word);
  if (pnp) group.add(disc(0.24, 0.06, mat(C.ink, { rough: 0.5 }), -0.52, -ROAD_Y, 0.41), ball(0.2, mat('#ffffff', { rough: 0.2, glow: 0.2 }), -0.52, -ROAD_Y, 0.48));
  // mentre si risponde alle domande il ponte è coperto
  const lid = new THREE.Group(), q = new Label(0.9, 0.9, 118).text('?', C.on);
  q.position.z = 0.09;
  lid.add(box(1.36, 1.1, 0.16, mat('#37303b', { rough: 0.5 }), 0, 0, 0, 0.06), q);
  lid.position.set(0, 0.14, 0.62);
  group.add(lid);
  let angle: number | null = null;
  const pose = (a: number) => {
    blade.rotation.z = a;
    const top = ROAD_Y - 0.1 + Math.tan(a) * (PUSH_X - PIVOT_X), h = top + ROAD_Y;
    piston.scale.y = h;
    piston.position.set(PUSH_X, -ROAD_Y + h / 2, 0.44);
    head.position.y = top;
  };
  return {
    group,
    set(s, instant) {
      const m = signal(s.inputs[1]);
      track.material = piston.material = m;
      lid.visible = s.closed === null;
      hot.visible = !!s.closed && s.out === 1;
      const from = angle ?? OPEN, to = s.closed ? 0 : OPEN, first = angle === null;
      if (angle === to) return;
      angle = to;
      if (instant || first) pose(to);
      else tw.run(0.34, (k) => pose(from + (to - from) * k), { key: blade, ease: to ? ease.out : ease.back });
    },
  };
}

/** «Uno più uno» chiuso in una scatola. I puntini accanto alle uscite dicono quanto valgono, come sul dado. */
function plus(): Body {
  const group = new THREE.Group(), face = mat('#f7efdc', { rough: 0.45 }), dark = mat(C.ink, { rough: 0.4 }), lit = mat(C.on, { rough: 0.35, glow: 0.5 });
  const word = new Label(0.86, 0.4, 96).text('PIÙ', '#ffffff');
  word.position.set(-0.2, 0, 0.62);
  group.add(box(1.6, 1.46, 0.5, mat('#7c5cc4', { rough: 0.4 }), 0, 0, 0.32, 0.12), box(0.44, 1.18, 0.06, face, 0.52, 0, 0.57, 0.05), word);
  const pip = (x: number, y: number) => {
    const d = disc(0.085, 0.05, dark, x, y, 0.615, 20);
    group.add(d);
    return d;
  };
  const two = [pip(0.42, ROAD_Y), pip(0.63, ROAD_Y)], one = [pip(0.525, -ROAD_Y)];
  return {
    group,
    set(s) {
      for (const d of two) d.material = s.out ? lit : dark;
      for (const d of one) d.material = s.outs[1] ? lit : dark;
    },
  };
}

/** Un filo qualunque, al posto del quale si può mettere un pezzo. */
function jumper(): Body {
  const group = new THREE.Group(), wire = rod(V(-0.78, 0, 0.36), V(0.78, 0, 0.36), 0.1, signal(0));
  group.add(wire);
  return { group, set: (s) => void (wire.material = signal(s.inputs[0])) };
}

/** Qualunque pezzo che può stare sul banco. color vale solo per i LED. */
export function pieceBody(t: Piece, tw: Tweens, color: string = C.coral, bench = true): Body {
  if (isGate(t)) return { group: gateBody(t, bench), set() {} };
  if (isTransistor(t)) return transistor(tw, t === 'PNP');
  if (t === 'PIU') return plus();
  if (isMachine(t)) return machineBody(t, tw);
  return t === 'DIODO' ? diode(tw) : t === 'LED' ? led(tw, color) : jumper();
}

export interface Leg {
  out: boolean;
  /** quale ingresso, o quale uscita, dall'alto in basso */
  n: number;
  y: number;
  /** fin dove entra nel corpo */
  x: number;
}
/** I piedini di un pezzo. */
export function legs(t: Piece | null, two: boolean, bridge: boolean): Leg[] {
  const side = (out: boolean, n: number, x = 0.72) => rowsOf(n).map((y, n) => ({ out, n, y, x }));
  if (isMachine(t)) return [...side(false, inputsOf(t)), ...side(true, outsOf({ id: '', type: t }).length)];
  if (bridge) return [...side(false, 2), { out: true, n: 0, y: ROAD_Y, x: 0.72 }];
  const x = t === 'OR' ? 0.62 : t && !isGate(t) ? 0.62 : 0.76;
  return [...side(false, two ? 2 : 1, x), ...side(true, 1, isGate(t) || !t ? 0.7 : 0.62)];
}

/** La pila, in piedi: la punta è il più. */
export function battery() {
  const g = new THREE.Group();
  const t = new Label(0.78, 0.36, 78).text('pila', '#ffffff'), plus = new Label(0.4, 0.4, 120).text('+');
  t.position.set(0, -0.2, 0.44);
  plus.position.set(0, 0.6, 0.44);
  g.add(
    mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.15, 28), mat(C.ink, { rough: 0.35 }), 0, -0.18, 0),
    mesh(new THREE.CylinderGeometry(0.425, 0.425, 0.42, 28), mat(C.on, { rough: 0.35 }), 0, 0.6, 0),
    mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.16, 20), metal('brass'), 0, 0.88, 0),
    t, plus,
  );
  return g;
}

/** Il pezzo fermo per le immagini della cassetta: il ponte mostra com'è quando al comando non arriva niente. */
export function still(t: Piece) {
  const b = pieceBody(t, new Tweens(), '#ff5a4d', false);
  b.set({ inputs: [0, 0, 0, 0], out: 0, outs: isGate(t) ? [0] : outsOf({ id: '', type: t }).map(() => 0 as Bit), cells: t === 'CASSETTI' ? [4, 2, 1, 4, 4, 2, 1, 4] : t === 'MEMORIA' ? [1, 0, 0, 1] : [], turned: false, closed: (t === 'PNP' ? 1 : 0) as Bit, lit: false }, true);
  return b.group;
}
/** Quanto rimpicciolire la figura di un pezzo alto perché stia nella stessa cornice degli altri. */
export const shrink = (t: Piece) => (isMachine(t) && HEIGHT[t] ? 1.5 / HEIGHT[t] : 1);
