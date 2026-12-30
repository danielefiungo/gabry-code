// Quello che sta sul tavolo intorno al banco: solo cose da elettronica.
import * as THREE from 'three';
import { C, Label, ball, box, canvasTexture, disc, mat, mesh, metal, rod } from './kit';
import type { XY } from './layout';
import { bulbShape } from './objects';

const V = (x: number, y: number, z = 0) => new THREE.Vector3(x, y, z);
const TABLE = -0.6;
const DARK = '#2b272d';
const tube = (pts: THREE.Vector3[], r: number, m: THREE.Material, n = 40) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, 8), m);
/** Un solido di rotazione lungo l'asse y: coppie [raggio, altezza]. */
const turned = (pts: number[][], m: THREE.Material) => mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 32), m);
const band = (r: number, h: number, y: number, m: THREE.Material) => mesh(new THREE.CylinderGeometry(r, r, h, 28), m, 0, y);
const leg = (...pts: THREE.Vector3[]) => tube(pts, 0.032, metal('steel'), 20);

// ---------- i disegni ----------
/** I simboli dei circuiti, a penna su un foglio 900 × 640. */
class Pen {
  constructor(private g: CanvasRenderingContext2D) {}
  line(...p: XY[]) {
    this.g.beginPath();
    for (const [x, y] of p) this.g.lineTo(x, y);
    this.g.stroke();
  }
  ring(x: number, y: number, r: number) {
    this.g.beginPath();
    this.g.arc(x, y, r, 0, 7);
    this.g.stroke();
  }
  dot(x: number, y: number) {
    this.g.beginPath();
    this.g.arc(x, y, 11, 0, 7);
    this.g.fill();
  }
  /** resistenza, in orizzontale o in verticale: 150 di lunghezza */
  resistor(x: number, y: number, down = false) {
    this.line(...[[0, 0], [15, -28], [45, 28], [75, -28], [105, 28], [135, -28], [150, 0]].map(([a, b]): XY => (down ? [x + b, y + a] : [x + a, y + b])));
  }
  battery(x: number, y: number) {
    this.line([x - 50, y], [x + 50, y]);
    this.line([x - 28, y + 40], [x + 28, y + 40]);
  }
  lamp(x: number, y: number) {
    this.ring(x, y, 72);
    this.line([x - 50, y - 50], [x + 50, y + 50]);
    this.line([x + 50, y - 50], [x - 50, y + 50]);
  }
  /** interruttore aperto, largo 110 */
  gap(x: number, y: number) {
    this.ring(x, y, 8);
    this.ring(x + 110, y, 8);
    this.line([x + 6, y - 8], [x + 96, y - 65]);
  }
  /** diodo verso destra, largo 65 */
  diode(x: number, y: number) {
    this.line([x, y - 35], [x, y + 35], [x + 65, y], [x, y - 35]);
    this.line([x + 65, y - 35], [x + 65, y + 35]);
  }
  ground(x: number, y: number) {
    [40, 26, 12].forEach((w, i) => this.line([x - w, y + i * 16], [x + w, y + i * 16]));
  }
  /** transistor: base a sinistra in (x, y), gli altri due piedini a destra */
  transistor(x: number, y: number) {
    this.ring(x + 95, y, 80);
    this.line([x, y], [x + 70, y]);
    this.line([x + 70, y - 48], [x + 70, y + 48]);
    this.line([x + 70, y - 20], [x + 125, y - 62], [x + 125, y - 100]);
    this.line([x + 70, y + 20], [x + 125, y + 62], [x + 125, y + 100]);
    this.line([x + 96, y + 58], [x + 122, y + 60], [x + 115, y + 34]);
  }
}
const SHEETS = {
  // pila, due interruttori, lampada, resistenza e diodo
  blue: { paper: '#2f4c80', grid: '#ffffff1f', ink: '#ffffffd0', frame: true, draw(p: Pen) {
    p.battery(140, 285);
    p.line([140, 285], [140, 170], [248, 170]);
    p.gap(256, 170);
    p.line([374, 170], [478, 170]);
    p.gap(486, 170);
    p.line([604, 170], [740, 170], [740, 258]);
    p.lamp(740, 330);
    p.line([740, 402], [740, 500], [640, 500]);
    p.resistor(490, 500);
    p.line([490, 500], [390, 500]);
    p.diode(325, 500);
    p.line([325, 500], [140, 500], [140, 325]);
  } },
  // un transistor che accende una lampada
  squared: { paper: '#f3ead6', grid: '#5cbbee55', ink: '#33406e', frame: false, draw(p: Pen) {
    p.line([90, 330], [150, 330]);
    p.ring(80, 330, 10);
    p.resistor(150, 330);
    p.line([300, 330], [370, 330]);
    p.transistor(370, 330);
    p.line([495, 430], [495, 520]);
    p.ground(495, 520);
    p.line([495, 230], [495, 130], [560, 130]);
    p.lamp(632, 130);
    p.line([704, 130], [800, 130], [800, 285]);
    p.battery(800, 285);
    p.line([800, 325], [800, 520]);
    p.ground(800, 520);
  } },
  // un'onda, un diodo che ne taglia metà e una resistenza
  green: { paper: '#cfe3d2', grid: '#2b7e8833', ink: '#2a4a44', frame: false, draw(p: Pen) {
    p.ring(150, 320, 70);
    p.line(...Array.from({ length: 21 }, (_, i): XY => [110 + i * 4, 320 - Math.sin((i / 20) * Math.PI * 2) * 30]));
    p.line([150, 250], [150, 150], [310, 150]);
    p.diode(310, 150);
    p.line([375, 150], [720, 150]);
    p.dot(540, 150);
    p.line([540, 150], [540, 245]);
    p.resistor(540, 245, true);
    p.line([540, 395], [540, 500]);
    p.dot(540, 500);
    p.line([150, 390], [150, 500], [720, 500]);
    p.ring(732, 150, 10);
    p.ring(732, 500, 10);
    p.line(...Array.from({ length: 61 }, (_, i): XY => [640 + i * 3.4, 330 - Math.max(0, Math.sin((i / 60) * Math.PI * 4)) * 60]));
  } },
};
const drawn = new Map<string, THREE.Texture>();
/** Un foglio con un circuito, fermato con il nastro: lift tiene separati i fogli sovrapposti. */
function sheet(kind: keyof typeof SHEETS, lift = 0) {
  const g = new THREE.Group(), { paper, grid, ink, frame, draw } = SHEETS[kind];
  let t = drawn.get(kind);
  if (!t) {
    t = canvasTexture(900, 640, (c) => {
      c.fillStyle = paper;
      c.fillRect(0, 0, 900, 640);
      c.strokeStyle = grid;
      c.lineWidth = 2;
      for (let i = 0; i <= 900; i += 45) c.strokeRect(i, -5, 0, 650);
      for (let i = 5; i <= 640; i += 45) c.strokeRect(-5, i, 910, 0);
      c.strokeStyle = c.fillStyle = ink;
      c.lineWidth = 7;
      c.lineCap = c.lineJoin = 'round';
      if (frame) c.strokeRect(28, 28, 844, 584);
      draw(new Pen(c));
    });
    drawn.set(kind, t);
  }
  const page = mesh(new THREE.PlaneGeometry(4.5, 3.2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }), 0, 0, 0.02 + lift);
  page.castShadow = false;
  g.add(page);
  for (const [x, y, a] of [[-2.1, 1.48, 0.7], [2.1, 1.48, -0.7], [-2.1, -1.48, -0.7], [2.1, -1.48, 0.7]]) {
    const tape = box(0.8, 0.26, 0.015, mat('#e8d9b4', { rough: 0.8 }), x, y, 0.035 + lift, 0.005);
    tape.rotation.z = a;
    g.add(tape);
  }
  return g;
}

/** Una bobina coricata: le spire si vedono di fianco. */
function spool(wire: THREE.Material) {
  const g = new THREE.Group(), side = mat(DARK, { rough: 0.4 });
  const turns = 13, pts: number[][] = [];
  for (let i = 0; i <= turns * 8; i++) pts.push([0.52 + 0.045 * Math.abs(Math.sin((i / 8) * Math.PI)), -0.55 + (i / (turns * 8)) * 1.1]);
  g.add(turned(pts, wire));
  for (const y of [-0.62, 0.62]) g.add(band(0.78, 0.13, y, side), band(0.2, 0.15, y, metal('steel')));
  return g;
}

function resistor(colors: string[]) {
  const g = new THREE.Group();
  g.add(turned([[0, -0.52], [0.13, -0.51], [0.2, -0.44], [0.2, -0.28], [0.155, -0.2], [0.155, 0.2], [0.2, 0.28], [0.2, 0.44], [0.13, 0.51], [0, 0.52]], mat('#d8b384', { rough: 0.45 })));
  [-0.36, -0.1, 0.06, 0.36].forEach((y, i) => g.add(band(i % 3 ? 0.161 : 0.206, 0.08, y, colors[i] === 'oro' ? metal('brass') : mat(colors[i], { rough: 0.45 }))));
  g.add(leg(V(0, 0.5), V(0, 0.85), V(0.05, 1.2, -0.12)), leg(V(0, -0.5), V(0, -0.85), V(-0.07, -1.2, -0.12)));
  return g;
}

function diode() {
  const g = new THREE.Group();
  g.add(band(0.19, 0.66, 0, mat('#1b181c', { rough: 0.35 })), band(0.195, 0.1, 0.2, mat('#d5dadb', { rough: 0.3 })));
  g.add(leg(V(0, 0.32), V(0, 0.7), V(-0.06, 1.05, -0.1)), leg(V(0, -0.32), V(0, -0.7), V(0.06, -1.05, -0.1)));
  return g;
}

const lens = new Map<string, THREE.Material>();
function led(color: string) {
  let m = lens.get(color);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: 0.12, transparent: true, opacity: 0.78, emissive: color, emissiveIntensity: 0.12 });
    lens.set(color, m);
  }
  const g = new THREE.Group(), dome: number[][] = [[0.36, -0.3], [0.36, -0.2], [0.29, -0.19], [0.29, 0.2]];
  for (let a = 0; a <= 8; a++) dome.push([0.29 * Math.cos((a / 8) * (Math.PI / 2)), 0.2 + 0.29 * Math.sin((a / 8) * (Math.PI / 2))]);
  g.add(turned([[0, -0.3], ...dome], m), box(0.05, 0.42, 0.05, metal('steel'), -0.08, -0.06, 0, 0.01), box(0.16, 0.34, 0.05, metal('steel'), 0.07, -0.08, 0, 0.02));
  g.add(leg(V(-0.1, -0.3), V(-0.11, -0.8), V(-0.16, -1.3, -0.2)), leg(V(0.1, -0.3), V(0.11, -0.7), V(0.15, -1.08, -0.2)));
  return g;
}

/** Il corpo a mezzaluna, coricato con la faccia piatta verso l'alto, e tre piedini. */
function transistor() {
  const g = new THREE.Group(), s = new THREE.Shape();
  s.absarc(0, 0, 0.36, Math.PI * 0.8, Math.PI * 2.2, false);
  s.closePath();
  const body = new THREE.ExtrudeGeometry(s, { depth: 0.62, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 24 });
  body.rotateX(Math.PI / 2);
  body.translate(0, 0.35, 0);
  const l = new Label(0.46, 0.23, 74, 600).text('NPN', '#b9b4bd');
  l.position.set(0, 0.03, 0.25);
  g.add(mesh(body, mat('#1f1b21', { rough: 0.42 })), l);
  for (const x of [-1, 0, 1]) g.add(leg(V(x * 0.14, -0.27, 0.05), V(x * 0.17, -0.55, 0.05), V(x * 0.27, -0.85), V(x * 0.27, -1.3, -0.2)));
  return g;
}

/** Il saldatore nel suo portasaldatore a molla: punta verso l'alto, cavo verso il basso. */
export function solderer() {
  const g = new THREE.Group(), steel = metal('steel'), rubber = mat(DARK, { rough: 0.6 }), z = 0.42;
  const iron = new THREE.Group();
  iron.position.z = z;
  iron.add(turned([[0, -2], [0.15, -1.98], [0.2, -1.8], [0.23, -1.2], [0.21, -0.75], [0, -0.75]], mat(C.sky, { rough: 0.35 })));
  iron.add(turned([[0.2, -0.8], [0.27, -0.76], [0.25, -0.62], [0.28, -0.5], [0.25, -0.38], [0.28, -0.26], [0.33, -0.12], [0.3, -0.04], [0, -0.04]], rubber));
  iron.add(band(0.16, 0.16, 0.03, steel), band(0.1, 1, 0.55, steel), band(0.13, 0.1, 1.02, steel), turned([[0.085, 1.05], [0.085, 1.2], [0.02, 1.46], [0, 1.47]], metal('copper')), ball(0.045, steel, 0, 1.46, 0));
  iron.add(turned([[0.1, -2.16], [0.12, -1.98], [0, -1.97]], rubber), tube([V(0, -2.1), V(0.05, -2.6, -0.2), V(0.7, -3.1, -0.36), V(1.9, -3, -0.36), V(3.4, -3.6, -0.36)], 0.075, rubber, 60));
  const coil: THREE.Vector3[] = [];
  for (let i = 0; i <= 9 * 12; i++) {
    const a = (i / 12) * Math.PI * 2, k = i / (9 * 12), r = 0.36 - 0.1 * k;
    coil.push(V(Math.cos(a) * r, 0.12 + k * 1.05, z + Math.sin(a) * r));
  }
  g.add(iron, tube(coil, 0.032, steel, 320), box(1.15, 1.5, 0.1, rubber, 0, 0.65, 0.06, 0.05));
  g.add(rod(V(0, 0.14, 0.08), V(0, 0.14, z - 0.34), 0.05, steel), rod(V(0, 1.14, 0.08), V(0, 1.14, z - 0.24), 0.05, steel));
  return g;
}

let scale: THREE.Texture | undefined;
const scaleTexture = () =>
  canvasTexture(256, 256, (g) => {
    g.fillStyle = DARK;
    g.fillRect(0, 0, 256, 256);
    g.translate(128, 128);
    g.lineWidth = 12;
    [C.white, C.white, C.sky, C.sky, C.leverB, C.leverB, C.coral, C.coral, C.coral, C.white].forEach((c, i) => {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      g.strokeStyle = c;
      g.beginPath();
      g.moveTo(Math.cos(a) * 98, Math.sin(a) * 98);
      g.lineTo(Math.cos(a) * 119, Math.sin(a) * 119);
      g.stroke();
    });
  });

/** Un puntale: impugnatura colorata e punta d'acciaio, verso l'alto. */
function probe(m: THREE.Material) {
  const g = new THREE.Group();
  g.add(turned([[0, -0.6], [0.07, -0.58], [0.1, -0.4], [0.11, 0.2], [0.17, 0.24], [0.17, 0.3], [0.07, 0.34], [0.045, 0.62], [0, 0.62]], m), band(0.022, 0.4, 0.78, metal('steel')));
  return g;
}

/** Il multimetro è spento: sul tavolo le cifre 0 e 1 le danno solo il banco e il quaderno. */
function multimeter() {
  const g = new THREE.Group();
  scale ??= scaleTexture();
  const ring = mesh(new THREE.CircleGeometry(0.6, 40), new THREE.MeshStandardMaterial({ map: scale, roughness: 0.5 }), 0, -0.3, 0.575);
  ring.castShadow = false;
  g.add(box(1.74, 3, 0.5, mat('#56707c', { rough: 0.5 }), 0, 0, 0.26, 0.2), box(1.44, 2.7, 0.12, mat(DARK, { rough: 0.45 }), 0, 0, 0.51, 0.05), ring);
  g.add(box(1.28, 0.86, 0.05, mat('#141216', { rough: 0.3 }), 0, 0.84, 0.575, 0.02), box(1.12, 0.7, 0.02, mat('#7f8a76', { rough: 0.25 }), 0, 0.84, 0.602, 0.008));
  const knob = new THREE.Group();
  knob.position.set(0, -0.3, 0.65);
  knob.add(disc(0.4, 0.14, mat('#4a454f', { rough: 0.4 })), box(0.16, 0.76, 0.12, mat('#5d5763', { rough: 0.4 }), 0, 0, 0.1, 0.05), box(0.045, 0.24, 0.02, mat(C.white), 0, 0.24, 0.165, 0.008));
  g.add(knob);
  const black = mat('#141216', { rough: 0.45 }), red = mat(C.coral, { rough: 0.45 });
  for (const [x, m] of [[-0.42, red], [0, black], [0.42, red]] as const) g.add(disc(0.14, 0.08, m, x, -1.12, 0.59, 20), disc(0.06, 0.09, mat('#0c0a0d'), x, -1.12, 0.592, 16));
  // i cavi escono davanti e i puntali finiscono di lato, ognuno per conto suo
  const cable = (m: THREE.Material, x: number, at: XY, turn: number, ...mid: THREE.Vector3[]) => {
    const p = probe(m), end = V(at[0] + Math.sin(turn) * 0.58, at[1] - Math.cos(turn) * 0.58, 0.14);
    p.position.set(at[0], at[1], 0.14);
    p.rotation.z = turn;
    g.add(p, disc(0.09, 0.3, m, x, -1.12, 0.74, 16), tube([V(x, -1.12, 0.86), V(x, -1.42, 0.78), ...mid, end], 0.05, m, 70));
  };
  cable(black, 0, [-1.35, -0.2], 0.25, V(-0.15, -1.95, 0.1), V(-0.8, -1.75, 0.08));
  cable(red, 0.42, [1.45, 0.5], -0.35, V(0.5, -2.05, 0.1), V(1.15, -1.6, 0.08), V(1.05, -0.7, 0.1));
  return g;
}

let trace: THREE.Texture | undefined;
const traceTexture = () =>
  canvasTexture(640, 480, (g) => {
    g.fillStyle = '#0b2a25';
    g.fillRect(0, 0, 640, 480);
    g.strokeStyle = '#4f9a8455';
    g.lineWidth = 2;
    for (let i = 0; i <= 640; i += 64) g.strokeRect(i, -5, 0, 490);
    for (let i = 48; i <= 480; i += 64) g.strokeRect(-5, i, 650, 0);
    g.strokeStyle = '#8dffc8';
    g.lineCap = g.lineJoin = 'round';
    for (const [w, a] of [[22, 0.16], [12, 0.3], [6, 1]]) {
      g.lineWidth = w;
      g.globalAlpha = a;
      g.beginPath();
      for (let x = 24; x <= 616; x += 4) g.lineTo(x, 240 - Math.sin(((x - 24) / 592) * Math.PI * 5) * 128);
      g.stroke();
    }
  });
/** L'oscilloscopio, appoggiato sul manico con lo schermo verso chi guarda. L'onda è ferma: non deve distrarre. */
function oscilloscope() {
  const g = new THREE.Group(), body = new THREE.Group(), steel = metal('steel'), dark = mat(DARK, { rough: 0.45 });
  trace ??= traceTexture();
  const screen = mesh(new THREE.PlaneGeometry(1.66, 1.24), new THREE.MeshBasicMaterial({ map: trace, toneMapped: false }), -0.62, 0.12, 0.685);
  screen.castShadow = false;
  body.add(box(3.3, 2.1, 1.2, mat('#aeb9b6', { rough: 0.5 }), 0, 0, 0, 0.14), box(3.06, 1.86, 0.08, mat('#e4e3d8', { rough: 0.55 }), 0, 0, 0.6, 0.03), box(1.86, 1.44, 0.08, dark, -0.62, 0.12, 0.63, 0.06), screen);
  const knob = (x: number, y: number, r: number, turn: number) => {
    const mark = box(0.035, r * 0.8, 0.02, mat(C.white), x - Math.sin(turn) * r * 0.5, y + Math.cos(turn) * r * 0.5, 0.8, 0.008);
    mark.rotation.z = turn;
    body.add(disc(r, 0.16, dark, x, y, 0.71, 24), mark);
  };
  knob(0.68, 0.56, 0.21, 0.6);
  knob(1.2, 0.56, 0.21, -0.9);
  knob(0.68, 0.02, 0.15, 2.4);
  knob(1.2, 0.02, 0.15, 0);
  [C.coral, C.sky, C.leverB].forEach((c, i) => body.add(box(0.2, 0.12, 0.06, mat(c, { rough: 0.45 }), 0.6 + i * 0.34, -0.34, 0.66, 0.03)));
  for (const x of [0.7, 1.18]) body.add(disc(0.13, 0.2, steel, x, -0.68, 0.72, 20), disc(0.06, 0.21, dark, x, -0.68, 0.725, 16));
  for (let i = 0; i < 5; i++) body.add(box(0.2, 0.09, 0.05, dark, -1.3 + i * 0.34, -0.76, 0.65, 0.02));
  body.position.set(0, 0, 0.95);
  body.rotation.x = 0.3;
  g.add(body);
  // la sonda
  g.add(tube([V(0.7, -0.52, 1.55), V(0.72, -1, 1.45), V(0.6, -1.5, 0.4), V(0.2, -1.75, 0.08), V(-0.5, -1.6, 0.08), V(-1.05, -1.8, 0.14)], 0.05, dark, 70));
  const tip = probe(dark);
  tip.position.set(-1.6, -1.98, 0.14);
  tip.rotation.z = 1.9;
  g.add(tip);
  return g;
}

/** Quanto sporgono dal banco le cose a destra e a sinistra, sommate: due tavoli che scorrono non si toccano. */
export const SPREAD = 9;

export interface Place {
  W: number;
  H: number;
  /** quanto tavolo si vede a destra del banco */
  room: number;
  /** schermata iniziale: davanti al banco non ci sono cartellini */
  start: boolean;
  /** schermo in verticale: il posto libero è sopra e sotto */
  upright: boolean;
}

/** Tutto sparso sul tavolo, come durante un lavoro. */
export function scenery({ W, H, room, start, upright }: Place) {
  const group = new THREE.Group(), glass = mat('#dcebe8', { rough: 0.1 }).clone();
  glass.transparent = true;
  glass.opacity = 0.55;
  const brown = '#8a4b22', night = '#1b181c', violet = '#7a3fa0';
  // ogni oggetto con l'altezza del suo centro sul tavolo
  const resist = (...c: string[]) => [resistor([...c, 'oro']), 0.22] as const;
  const light = (c: string) => [led(c), 0.34] as const;
  const dio = () => [diode(), 0.21] as const;
  const tran = () => [transistor(), 0.36] as const;
  const spare = () => [bulbShape(glass, mat('#7b5a3a')), 0.7] as const;
  const tin = () => [spool(metal('steel')), 0.78] as const;
  const flat = (o: THREE.Object3D) => [o, 0] as const;
  /** Un gruppo con l'origine in un angolo del banco. */
  const corner = (x: number, y: number) => (o: readonly [THREE.Object3D, number], dx: number, dy: number, turn: number, k = 0.66) => {
    o[0].scale.setScalar(k);
    o[0].position.set(x + dx, y + dy, TABLE + o[1] * k);
    o[0].rotation.z = turn;
    group.add(o[0]);
  };

  const right = corner(W / 2, -H / 2);
  if (room > 3.7) {
    // striscia larga e bassa, sotto il quaderno
    right(flat(sheet('squared', 0.02)), 1.5, 0.45, -0.3, 0.6);
    right(flat(sheet('blue')), 3.8, 0.95, 0.16, 0.66);
    right(flat(oscilloscope()), 3.3, 2.35, -0.08, 0.62);
    right(flat(multimeter()), 1.15, 2.35, 0.16, 0.6);
    right(flat(solderer()), 3.45, 0.6, -1.2, 0.56);
    right(tran(), 0.6, 0.35, 0.7, 0.58);
    right(resist(C.coral, violet, brown), 1.75, 0.55, 1.1, 0.58);
    right(light('#ff4b3a'), 0.5, 3.75, -0.3, 0.6);
    right(dio(), 4.35, -0.15, 1.2, 0.58);
  } else {
    // striscia stretta e alta
    right(flat(sheet('squared')), 2.1, 0.7, 0.2, 0.6);
    right(flat(oscilloscope()), 2.0, 3.9, -0.1, 0.62);
    right(flat(multimeter()), 2.35, 1.75, -0.2, 0.52);
    right(flat(solderer()), 0.85, 1.75, 0.15, 0.56);
    right(resist(C.coral, violet, brown), 1.5, 0.3, 1.2, 0.55);
    right(light('#ff4b3a'), 2.75, 0.3, -0.6, 0.55);
    right(tran(), 0.4, 3.55, 0.35, 0.55);
  }
  // accanto al quaderno e lungo i lati ne spunta uno ogni tanto
  right(flat(sheet('green')), 0.9, 7.2, 0.12, 0.6);
  right(resist(brown, night, C.coral), 0.55, 6.6, 0.12, 0.58);
  right(dio(), 0.5, 5.1, -0.3, 0.58);

  const left = corner(-W / 2, -H / 2);
  left(flat(sheet('squared')), -1.0, 6.3, -0.14, 0.66);
  left(flat(sheet('blue')), -1.5, 1.1, 0.24, 0.6);
  left(light(C.sky), -0.6, 7.2, 0.35, 0.62);
  left(resist(C.leverB, C.sky, brown), -0.55, 5.4, -0.18, 0.6);
  left(tran(), -0.6, 3.3, 0.25, 0.6);
  left(dio(), -0.45, 1.3, 0.2, 0.6);
  left(tin(), -2.1, 2.9, 0.35, 0.8);
  left(spare(), -2.2, 5.6, 0.5, 0.8);

  // davanti: durante il gioco solo agli angoli, dove i cartellini non arrivano
  const front = corner(0, -H / 2);
  front(resist(violet, C.coral, night), -W * 0.45, -0.75, 1.35, 0.6);
  front(light(C.leverB), W * 0.455, -0.72, -1.3, 0.6);
  if (start || upright) {
    front(tran(), -W * 0.27, -0.85, 0.5);
    front(dio(), W * 0.3, -0.7, -1.2);
  }
  if (start) {
    front(flat(sheet('green')), -W * 0.2, -1.5, 0.14, 0.62);
    front(flat(sheet('squared')), W * 0.27, -1.6, -0.12, 0.62);
    front(spare(), -W * 0.38, -1.75, 1.15, 0.74);
    front(light(C.sky), -W * 0.17, -1.55, 1.9);
    front(resist(brown, C.leverB, C.coral), W * 0.22, -1.6, 1.1);
    front(tran(), W * 0.39, -1.6, -0.5);
  }
  if (upright) {
    const back = corner(0, H / 2);
    back(flat(sheet('blue')), -W * 0.22, 1.5, 0.1, 0.62);
    back(flat(sheet('green')), W * 0.32, 1.3, -0.16, 0.62);
    back(dio(), -W * 0.36, 0.75, 1.25);
    back(light('#ff4b3a'), -W * 0.08, 0.85, 1.75);
    back(resist(C.sky, violet, brown), W * 0.24, 0.8, 1.7);
    back(tran(), W * 0.43, 1.05, 0.4);
  }
  return group;
}
