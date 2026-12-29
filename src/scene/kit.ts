// Materiali, etichette, forme e animazioni condivise.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Bit, Gate } from '../game/circuit';

export const C = {
  ink: '#2a1a12', wood: '#e9bd7c', woodDark: '#b37a3f', table: '#8d5a30', board: '#17616a', deep: '#0c3a3f',
  coral: '#f0643f', sky: '#5cbbee', pink: '#f59ab8', white: '#fbf5ea', on: '#ffd52e', off: '#0a2b2f', unknown: '#5b9da2',
  leverA: '#b394ea', leverB: '#86d6a0', brass: '#d9a441', steel: '#c3cfcf',
};
export const GATE_COLOR: Record<Gate, string> = { AND: C.coral, OR: C.sky, NOT: C.pink, NAND: C.coral };

const mats = new Map<string, THREE.MeshStandardMaterial>();
export function mat(color: string, o: { rough?: number; metal?: number; glow?: number } = {}) {
  const k = [color, o.rough, o.metal, o.glow].join();
  let m = mats.get(k);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.5, metalness: o.metal ?? 0 });
    if (o.glow) {
      m.emissive = new THREE.Color(color);
      m.emissiveIntensity = o.glow;
    }
    mats.set(k, m);
  }
  return m;
}
export const signal = (v: Bit | null) => (v === null ? mat(C.unknown, { rough: 0.6 }) : v ? mat(C.on, { rough: 0.35, glow: 0.55 }) : mat(C.off, { rough: 0.45 }));

const texts = new Map<string, THREE.CanvasTexture>();
/** Etichetta di testo come texture trasparente. */
export function textTexture(text: string, color = C.ink, weight = 800, w = 256, h = 128, size = 88) {
  const k = [text, color, weight, w, h, size].join('|');
  let t = texts.get(k);
  if (!t) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d')!;
    g.font = `${weight} ${size}px Lexend, Verdana, sans-serif`;
    const lines = text.split('\n');
    const fit = Math.min(1, (w - 12) / Math.max(...lines.map((l) => g.measureText(l).width)));
    g.font = `${weight} ${size * fit}px Lexend, Verdana, sans-serif`;
    g.fillStyle = color;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * fit * 1.15 + size * fit * 0.05));
    t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    texts.set(k, t);
  }
  return t;
}
export class Label extends THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> {
  private key = '';
  constructor(private w: number, private h: number, private size = 88, private weight = 800) {
    super(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false }));
    this.visible = false;
  }
  text(t: string, color = C.ink) {
    if (this.key === t + color) return this;
    this.key = t + color;
    const r = 128;
    this.material.map = textTexture(t, color, this.weight, Math.round((r * this.w) / this.h), r, this.size);
    this.material.needsUpdate = true;
    this.visible = !!t;
    return this;
  }
}

export function mesh(geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  return o;
}
export const box = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0, r = 0.08) =>
  mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), m, x, y, z);
/** Cilindro con l'asse verso chi guarda. */
export function disc(r: number, h: number, m: THREE.Material, x = 0, y = 0, z = 0, seg = 28) {
  const g = new THREE.CylinderGeometry(r, r, h, seg);
  g.rotateX(Math.PI / 2);
  return mesh(g, m, x, y, z);
}
export const ball = (r: number, m: THREE.Material, x = 0, y = 0, z = 0) => mesh(new THREE.SphereGeometry(r, 28, 20), m, x, y, z);
export function rod(a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material) {
  const g = new THREE.CylinderGeometry(r, r, a.distanceTo(b), 14);
  const o = mesh(g, m);
  o.position.copy(a).lerp(b, 0.5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return o;
}

export function gateShape(t: Gate) {
  const s = new THREE.Shape();
  if (t === 'AND' || t === 'NAND') {
    const d = t === 'NAND' ? -0.14 : 0;
    s.moveTo(-0.8 + d / 2, -0.66);
    s.lineTo(0.04 + d, -0.66);
    s.absarc(0.04 + d, 0, 0.66, -Math.PI / 2, Math.PI / 2, false);
    s.lineTo(-0.8 + d / 2, 0.66);
  } else if (t === 'OR') {
    s.moveTo(-0.84, -0.66);
    s.lineTo(-0.28, -0.66);
    s.bezierCurveTo(0.24, -0.66, 0.62, -0.32, 0.8, 0);
    s.bezierCurveTo(0.62, 0.32, 0.24, 0.66, -0.28, 0.66);
    s.lineTo(-0.84, 0.66);
    s.bezierCurveTo(-0.6, 0.28, -0.6, -0.28, -0.84, -0.66);
  } else {
    s.moveTo(-0.78, -0.68);
    s.lineTo(0.56, 0);
    s.lineTo(-0.78, 0.68);
  }
  s.closePath();
  return s;
}

/** Corpo di un pezzo: forma smussata, scritta e pallina del contrario. */
export function gateBody(t: Gate) {
  const g = new THREE.Group();
  const geo = new THREE.ExtrudeGeometry(gateShape(t), { depth: 0.36, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.09, bevelSegments: 4, curveSegments: 24 });
  g.add(mesh(geo, mat(GATE_COLOR[t], { rough: 0.38 }), 0, 0, 0.12));
  const l = new Label(t === 'NOT' ? 0.72 : 1.06, 0.4, 100).text(t);
  l.position.set({ AND: -0.12, OR: -0.1, NOT: -0.36, NAND: -0.24 }[t], 0, 0.585);
  g.add(l);
  if (t === 'NOT' || t === 'NAND') g.add(ball(0.17, mat('#ffffff', { rough: 0.25 }), t === 'NOT' ? 0.8 : 0.76, 0, 0.34));
  return g;
}

// ---------- animazioni ----------
export const ease = {
  out: (t: number) => 1 - (1 - t) ** 3,
  inOut: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  back: (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
  bounce: (t: number) => {
    const n = 7.5625, d = 2.75;
    if (t < 1 / d) return n * t * t;
    if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
    if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
    return n * (t -= 2.625 / d) * t + 0.984375;
  },
};
interface Tween { t: number; delay: number; dur: number; f: (k: number) => void; e: (t: number) => number; key?: unknown; end?: () => void }
export class Tweens {
  private list: Tween[] = [];
  calm = false;
  /** Con la stessa chiave la nuova animazione sostituisce la precedente. */
  run(dur: number, f: (k: number) => void, o: { ease?: (t: number) => number; delay?: number; key?: unknown; end?: () => void } = {}) {
    if (o.key !== undefined) this.list = this.list.filter((t) => t.key !== o.key);
    if (this.calm) {
      f(1);
      o.end?.();
      return;
    }
    this.list.push({ t: 0, delay: o.delay ?? 0, dur, f, e: o.ease ?? ease.out, key: o.key, end: o.end });
    if (!o.delay) f(0);
  }
  tick(dt: number) {
    for (const t of [...this.list]) {
      if ((t.delay -= dt) > 0) continue;
      t.t = Math.min(1, t.t + dt / t.dur);
      t.f(t.e(t.t));
      if (t.t >= 1) {
        this.list.splice(this.list.indexOf(t), 1);
        t.end?.();
      }
    }
  }
  clear() {
    this.list = [];
  }
  get busy() {
    return this.list.length > 0;
  }
}

// ---------- texture disegnate ----------
function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
/** Assi di legno con venature. */
export function woodTexture(base: string, vein: string, planks: number) {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  return canvasTexture(1024, 1024, (g) => {
    g.fillStyle = base;
    g.fillRect(0, 0, 1024, 1024);
    const h = 1024 / planks;
    for (let p = 0; p < planks; p++) {
      g.save();
      g.beginPath();
      g.rect(0, p * h, 1024, h);
      g.clip();
      g.fillStyle = vein;
      g.globalAlpha = rnd() * 0.16;
      g.fillRect(0, p * h, 1024, h);
      g.strokeStyle = vein;
      for (let i = 0; i < 26; i++) {
        const y = p * h + rnd() * h, a = 2 + rnd() * 7;
        g.globalAlpha = 0.08 + rnd() * 0.2;
        g.lineWidth = 0.8 + rnd() * 2.4;
        g.beginPath();
        for (let x = 0; x <= 1024; x += 32) g.lineTo(x, y + Math.sin((x / 1024) * Math.PI * 2 * (1 + (i % 2)) + i) * a);
        g.stroke();
      }
      g.restore();
      if (planks > 1) {
        g.globalAlpha = 0.45;
        g.fillStyle = '#2a1205';
        g.fillRect(0, p * h, 1024, 3);
      }
    }
  });
}
export const pegTexture = () =>
  canvasTexture(128, 128, (g) => {
    g.fillStyle = C.board;
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#0d434a';
    g.beginPath();
    g.arc(64, 64, 13, 0, 7);
    g.fill();
    g.strokeStyle = '#2b7e88';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(64, 65, 14, 0.3, Math.PI - 0.3);
    g.stroke();
  });
let water: THREE.CanvasTexture | undefined;
export const waterTexture = () =>
  (water ??= canvasTexture(128, 256, (g) => {
    g.fillStyle = '#2f9fd6';
    g.fillRect(0, 0, 128, 256);
    g.strokeStyle = '#8fdcf7';
    g.lineWidth = 7;
    g.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      for (let x = -10; x <= 138; x += 6) g.lineTo(x, 32 + i * 64 + Math.sin((x / 128) * Math.PI * 4 + i * 1.6) * 7);
      g.globalAlpha = i % 2 ? 0.55 : 0.9;
      g.stroke();
    }
  }));
export const glowTexture = () =>
  canvasTexture(256, 256, (g) => {
    const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    r.addColorStop(0, 'rgba(255,226,130,.95)');
    r.addColorStop(0.35, 'rgba(255,205,80,.42)');
    r.addColorStop(1, 'rgba(255,190,40,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 256, 256);
  });

export function dispose(o: THREE.Object3D) {
  o.traverse((m) => {
    if (m instanceof THREE.Mesh && !(m instanceof THREE.InstancedMesh)) m.geometry.dispose();
    if (m instanceof Label) m.material.dispose();
  });
  o.removeFromParent();
}
