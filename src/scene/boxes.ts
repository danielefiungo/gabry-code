// Le macchine già costruite che tornano come pezzi: ognuna ha il suo colore, e sulla faccia c'è scritto che cosa entra e che cosa esce.
import * as THREE from 'three';
import type { Machine } from '../game/circuit';
import type { Body, PartState } from './components';
import { C, GLYPHS, Label, box, canvasTexture, disc, ease, mat, type Tweens } from './kit';
import { rowsOf } from './layout';

/** Quanto è alta la scatola di chi ha più di due morsetti per lato. */
export const HEIGHT: Partial<Record<Machine, number>> = { CONTA: 2.1, CASSETTI: 2.1, MEMORIA: 2.5 };
export const NOTE_TINTS = ['#ff6f61', '#f5b638', '#5aa9f0'];
const PX = 200, W = 1.6;
type Pen = CanvasRenderingContext2D;
/** Un segno disegnato accanto a un morsetto, in un quadrato di lato 1 con il centro in 0, 0. */
type Sign = (g: Pen) => void;

const PAPER = '#fffdf6';
const stroke = (g: Pen, w: number, color = PAPER) => {
  g.lineWidth = w;
  g.strokeStyle = color;
  g.lineCap = g.lineJoin = 'round';
  g.stroke();
};
const path = (g: Pen, ...p: [number, number][]) => {
  g.beginPath();
  p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
};
const pencil: Sign = (g) => {
  g.rotate(-Math.PI / 4);
  g.fillStyle = '#ffcf4a';
  g.fillRect(-0.28, -0.13, 0.56, 0.26);
  g.fillStyle = '#ff8fa0';
  g.fillRect(0.28, -0.13, 0.14, 0.26);
  g.fillStyle = '#f6dfb8';
  path(g, [-0.28, -0.13], [-0.5, 0], [-0.28, 0.13]);
  g.fill();
  g.fillStyle = '#2a1a12';
  path(g, [-0.41, -0.055], [-0.5, 0], [-0.41, 0.055]);
  g.fill();
};
const rubber: Sign = (g) => {
  g.rotate(-0.42);
  g.fillStyle = '#ff8fa0';
  g.beginPath();
  g.roundRect(-0.42, -0.2, 0.84, 0.4, 0.09);
  g.fill();
  g.fillStyle = '#5aa9f0';
  g.beginPath();
  g.roundRect(-0.06, -0.2, 0.48, 0.4, 0.09);
  g.fill();
};
const eye: Sign = (g) => {
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.ellipse(0, 0, 0.46, 0.29, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#2a1a12';
  g.beginPath();
  g.arc(0, 0, 0.17, 0, Math.PI * 2);
  g.fill();
};
const button: Sign = (g) => {
  g.fillStyle = '#e8e4da';
  g.beginPath();
  g.roundRect(-0.42, 0.08, 0.84, 0.28, 0.07);
  g.fill();
  g.fillStyle = '#ff5a4d';
  g.beginPath();
  g.roundRect(-0.26, -0.24, 0.52, 0.34, [0.16, 0.16, 0, 0]);
  g.fill();
};
const knock: Sign = (g) => {
  path(g, [-0.42, 0], [0.34, 0]);
  stroke(g, 0.15);
  path(g, [0.06, -0.28], [0.36, 0], [0.06, 0.28]);
  stroke(g, 0.15);
};
/** Una doppia freccia: su e giù, oppure da una parte all'altra. */
const between = (flat: boolean, color = PAPER): Sign => (g) => {
  if (flat) g.rotate(Math.PI / 2);
  path(g, [0, -0.38], [0, 0.38]);
  stroke(g, 0.13, color);
  for (const s of [-1, 1]) {
    path(g, [-0.2, s * 0.18], [0, s * 0.4], [0.2, s * 0.18]);
    stroke(g, 0.13, color);
  }
};
const light: Sign = (g) => {
  g.fillStyle = C.on;
  g.beginPath();
  g.arc(0, -0.08, 0.28, 0, Math.PI * 2);
  g.fill();
  g.fillRect(-0.12, 0.12, 0.24, 0.16);
  g.fillStyle = '#c3cfcf';
  g.fillRect(-0.12, 0.28, 0.24, 0.14);
};
// gli stessi segni accanto alle leve che arrivano a MEMORIA
GLYPHS.set('↕', between(false, C.ink)).set('↔', between(true, C.ink)).set('☀', light).set('✎', pencil);
/** Quanto vale un filo: tanti puntini quanti ne conta. */
export const DOTS: Record<number, [number, number][]> = { 1: [[0, 0]], 2: [[-0.24, 0], [0.24, 0]], 4: [[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]] };
const dots = (n: number): Sign => (g) => {
  g.fillStyle = PAPER;
  for (const [x, y] of DOTS[n]) {
    g.beginPath();
    g.arc(x, y, 0.16, 0, Math.PI * 2);
    g.fill();
  }
};
const bell = (color: string): Sign => (g) => {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(-0.38, 0.24);
  g.quadraticCurveTo(-0.24, 0.1, -0.24, -0.1);
  g.arc(0, -0.1, 0.24, Math.PI, 0);
  g.quadraticCurveTo(0.24, 0.1, 0.38, 0.24);
  g.closePath();
  g.fill();
  g.beginPath();
  g.arc(0, 0.32, 0.1, 0, Math.PI * 2);
  g.fill();
};

interface Look {
  color: string;
  word: string;
  /** i segni accanto ai morsetti che entrano e a quelli che escono */
  ins: Sign[];
  outs?: Sign[];
  /** altri disegni fermi */
  more?: (g: Pen) => void;
}
const faces = new Map<Machine, THREE.CanvasTexture>();
/** La faccia stampata, disegnata una volta sola per ogni macchina. */
function face(t: Machine, { word, ins, outs = [], more }: Look, h: number) {
  let map = faces.get(t);
  if (!map) {
    map = canvasTexture(W * PX, h * PX, (g) => {
      const at = (x: number, y: number, size: number, draw: (g: Pen) => void) => {
        g.save();
        g.translate((x + W / 2) * PX, (h / 2 - y) * PX);
        g.scale(size * PX, size * PX);
        draw(g);
        g.restore();
      };
      ins.forEach((s, i) => at(-0.53, rowsOf(ins.length)[i], 0.34, s));
      outs.forEach((s, i) => at(0.55, rowsOf(outs.length)[i], 0.34, s));
      at(0, 0, 1, (q) => more?.(q));
      g.fillStyle = '#ffffff';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = `800 ${(outs.length ? 0.18 : 0.2) * PX}px Lexend, sans-serif`;
      g.fillText(word, (W / 2 + (outs.length ? 0 : 0.14)) * PX, (h - 0.15) * PX, 1.16 * PX);
    });
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    faces.set(t, map);
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W, h), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }));
  m.position.z = 0.575;
  return m;
}

const LOOKS: Record<Exclude<Machine, 'PIU'>, Look> = {
  RICORDO: { color: '#a8456b', word: 'RICORDO', ins: [pencil, rubber] },
  FOTO: { color: '#3d4b66', word: 'FOTO', ins: [eye, button] },
  CAMBIA: {
    color: '#2d8a66', word: 'CAMBIA', ins: [knock],
    more(g) {
      // due frecce che si rincorrono
      for (const s of [0, Math.PI]) {
        g.beginPath();
        g.arc(0.16, -0.1, 0.44, s + 0.35, s + Math.PI - 0.35);
        stroke(g, 0.07);
        const a = s + Math.PI - 0.3, x = 0.16 + 0.44 * Math.cos(a), y = -0.1 + 0.44 * Math.sin(a), d = a + Math.PI / 2;
        path(g, [x - 0.15 * Math.cos(d - 0.7), y - 0.15 * Math.sin(d - 0.7)], [x, y], [x - 0.15 * Math.cos(d + 0.7), y - 0.15 * Math.sin(d + 0.7)]);
        stroke(g, 0.07);
      }
    },
  },
  OROLOGIO: { color: '#c96f22', word: 'OROLOGIO', ins: [] },
  CONTA: { color: '#4f5fc4', word: 'CONTA', ins: [knock, rubber], outs: [dots(4), dots(2), dots(1)] },
  MEMORIA: { color: '#3b6ea8', word: 'MEMORIA', ins: [between(false), between(true), light, pencil] },
  CASSETTI: { color: '#96602f', word: 'CASSETTI', ins: [dots(4), dots(2), dots(1)], outs: NOTE_TINTS.map(bell) },
};
const shell = (t: Exclude<Machine, 'PIU'>) => {
  const g = new THREE.Group(), h = HEIGHT[t] ?? 1.46;
  g.add(box(W, h, 0.5, mat(LOOKS[t].color, { rough: 0.42 }), 0, 0, 0.32, 0.12), face(t, LOOKS[t], h));
  return g;
};

/** Un vetrino che si accende: dice che cosa sta ricordando il pezzo. */
function eyelet(r: number, x: number, y: number) {
  const g = new THREE.Group(), glass = disc(r, 0.08, mat(C.off), x, y, 0.62, 30);
  g.add(disc(r + 0.055, 0.06, mat('#e8e4da', { rough: 0.4 }), x, y, 0.595, 30), glass);
  return { g, set: (on: unknown) => void (glass.material = on ? mat(C.on, { rough: 0.3, glow: 0.6 }) : mat(C.off, { rough: 0.3 })) };
}

const counter = (): Body => {
  const group = shell('CONTA'), board = new Label(0.56, 0.56, 118);
  group.add(box(0.68, 0.82, 0.08, mat('#1d2350', { rough: 0.5 }), 0, 0.06, 0.6, 0.06), board);
  board.position.set(0, 0.05, 0.65);
  return { group, set: (s) => void board.text(s.outs.includes(null) ? '?' : String(s.outs.reduce((n: number, v) => 2 * n + v!, 0)), C.on) };
};
/** Un quadrante: la lancetta fa un passo a ogni battito. */
const clock = (tw: Tweens): Body => {
  const group = shell('OROLOGIO'), hand = new THREE.Group(), dial = mat('#fffaf0', { rough: 0.5 }), lit = mat(C.on, { rough: 0.4, glow: 0.4 });
  const plate = disc(0.48, 0.07, dial, 0, 0.12, 0.6, 36);
  group.add(disc(0.55, 0.06, mat('#7a3f0e', { rough: 0.5 }), 0, 0.12, 0.585, 36), plate);
  for (let i = 0; i < 8; i++) group.add(disc(i % 2 ? 0.025 : 0.045, 0.02, mat(C.ink), Math.sin((i * Math.PI) / 4) * 0.38, 0.12 + Math.cos((i * Math.PI) / 4) * 0.38, 0.64, 12));
  hand.add(box(0.075, 0.36, 0.05, mat(C.coral, { rough: 0.4 }), 0, 0.14, 0, 0.02), disc(0.075, 0.07, mat(C.ink, { rough: 0.4 }), 0, 0, 0, 18));
  hand.position.set(0, 0.12, 0.67);
  group.add(hand);
  let was: unknown = 0, step = 0;
  return {
    group,
    set(s, instant) {
      plate.material = s.out ? lit : dial;
      if (s.out === was) return;
      was = s.out;
      const from = (-step * Math.PI) / 4, to = (-++step * Math.PI) / 4;
      if (instant || tw.calm) hand.rotation.z = to;
      else tw.run(0.12, (k) => (hand.rotation.z = from + (to - from) * k), { key: hand, ease: ease.out });
    },
  };
};
/** Quattro finestrelle: la cornice sta intorno a quella scelta. */
const memory = (): Body => {
  const group = shell('MEMORIA'), on = mat(C.on, { rough: 0.35, glow: 0.5 }), off = mat('#13233a', { rough: 0.4 });
  const at = (i: number) => [0.02 + (i % 2) * 0.52, -0.1 + (i > 1 ? 0.56 : 0)] as const;
  const panes = [0, 1, 2, 3].map((i) => box(0.4, 0.42, 0.07, off, ...at(i), 0.6, 0.04)), frame = new THREE.Group();
  for (const s of [-1, 1]) frame.add(box(0.52, 0.055, 0.08, mat('#ffffff', { rough: 0.4, glow: 0.3 }), 0, s * 0.24, 0, 0.02), box(0.055, 0.53, 0.08, mat('#ffffff', { rough: 0.4, glow: 0.3 }), s * 0.235, 0, 0, 0.02));
  group.add(...panes, frame);
  return {
    group,
    set(s) {
      panes.forEach((p, i) => (p.material = s.cells[i] ? on : off));
      const [x, y] = at(2 * (s.inputs[0] ?? 0) + (s.inputs[1] ?? 0));
      frame.position.set(x, y, 0.62);
    },
  };
};
/** Otto cassettini in due colonne, con le loro note: quello aperto sporge. */
const drawers = (): Body => {
  const group = shell('CASSETTI'), front = mat('#e2b271', { rough: 0.7 }), open = mat(C.on, { rough: 0.45, glow: 0.35 }), empty = mat('#a9793f', { rough: 0.7 });
  const list = Array.from({ length: 8 }, (_, i) => {
    const g = new THREE.Group(), f = box(0.34, 0.27, 0.08, front, 0, 0, 0, 0.03), notes = NOTE_TINTS.map((c, n) => ({ full: mat(c, { rough: 0.4 }), d: disc(0.045, 0.03, empty, (n - 1) * 0.1, 0, 0.05, 14) }));
    g.add(f, ...notes.map((n) => n.d));
    g.position.set(i < 4 ? -0.18 : 0.19, 0.66 - (i % 4) * 0.34 + 0.02, 0.6);
    group.add(g);
    return { g, f, notes };
  });
  return {
    group,
    set(s) {
      const now = s.inputs.reduce((n: number, v) => 2 * n + (v ?? 0), 0);
      list.forEach(({ g, f, notes }, i) => {
        f.material = i === now ? open : front;
        g.position.z = i === now ? 0.68 : 0.6;
        notes.forEach(({ full, d }, n) => (d.material = (s.cells[i] ?? 0) & (4 >> n) ? full : empty));
      });
    },
  };
};

/** La scatola di una macchina; PIÙ, che non ricorda niente, sta con gli altri componenti. */
export function machineBody(t: Exclude<Machine, 'PIU'>, tw: Tweens): Body {
  if (t === 'CONTA') return counter();
  if (t === 'OROLOGIO') return clock(tw);
  if (t === 'MEMORIA') return memory();
  if (t === 'CASSETTI') return drawers();
  const group = shell(t), eye = t === 'FOTO' ? eyelet(0.3, 0.17, 0.12) : eyelet(t === 'CAMBIA' ? 0.2 : 0.32, 0.16, t === 'CAMBIA' ? 0.1 : 0.12);
  group.add(eye.g);
  // l'obiettivo della macchina fotografica
  if (t === 'FOTO') group.add(box(0.3, 0.14, 0.1, mat('#56658a', { rough: 0.5 }), 0.17, 0.6, 0.58, 0.04), disc(0.42, 0.05, mat('#1d2536', { rough: 0.35 }), 0.17, 0.12, 0.575, 36));
  return { group, set: (s: PartState) => eye.set(s.out) };
}
