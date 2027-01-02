import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ALL_COMPS, ALL_GATES, ALL_MACHINES, LEVERS, isElectric, isGate, isLever, isOutput, outsOf, partOf, wireId, type Bit, type Piece } from '../game/circuit';
import type { Turn } from '../game/game.svelte';
import type { Round, Scene } from '../game/levels';
import { LEVER_TINTS, TWIN_LAMP, type View } from '../game/view';
import { GONE, pace, Watch, type Change } from './rest';
import type { Track } from './route';
import { Bead, Bridges, Flag, Lever, PartActor, Pin, Plate, PushButton, WIRE_Z, WireActor, crate, ping, type Flow } from './actors';
import { battery, legs, shrink, still } from './components';
import { C, GATE_COLOR, Label, PITCH, Tweens, box, disc, dispose, ease, gateShape, holesTexture, planksTexture, mat, mesh, reflect, rod, signal } from './kit';
import { Layout, PHONE, RAIL, type XY } from './layout';
import type { Thing } from './objects';
import { BROAD, TALL, THINGS } from './things';
import { SPREAD, scenery, solderer } from './scenery';
import { tidy } from './tidy';

export interface StageEvents {
  /** il dito è arrivato su una leva o su un pulsante, e poi se n'è andato */
  press(i: number): void;
  release(i: number): void;
  connect(a: string, b: string): void;
  /** il filo «da>a» */
  disconnect(id: string): void;
  tapPin(t: string): void;
  probe(id: string): void;
  select(id: string | null): void;
  removeSelected(): void;
  movePart(id: string, x: number, y: number): void;
  /** pezzi finiti uno sull'altro: il posto libero più vicino */
  spread(at: Map<string, { x: number; y: number }>): void;
  removePart(id: string): void;
  place(type: Piece, at: { x: number; y: number }): void;
  drag(what: 'pick' | 'snap'): void;
  /** un filo toccato come risposta: arriva il pezzo da cui parte */
  touch(from: string): void;
  /** un pezzo toccato, da girare o da indicare come guasto */
  tapPart(id: string): void;
  /** lo spazio libero per il banco, misurato adesso; null se non c'è */
  hole(): Rect | null;
}
export type Party = 'small' | 'round' | 'level' | 'chapter';
/** Inquadratura: distanza della camera e spostamento in pixel. */
interface Shot { d: number; x: number; y: number }
export interface Rect { x: number; y: number; w: number; h: number }

/** by è il dito che trascina: gli altri, intanto, non contano. */
type Drag = { by: number } & (
  /** flag: si è toccata una bandierina, non un morsetto */
  | { kind: 'wire'; from: string; detached: string | null; target: string | null; p: XY; start: XY; moved: boolean; origin: string; close: string[]; flag: string | null }
  /** off: dal dito al centro del pezzo; grip: com'era quando lo si è preso */
  | { kind: 'part'; id: string; off: XY; grip: XY; p: XY; start: XY; moved: boolean }
  | { kind: 'tray'; type: Piece; p: XY; start: XY; moved: boolean }
);

const TILT = 0.44;
/** Il fondo delle vignette al buio: è lo stesso colore in Comic.svelte. */
const NIGHT = '#2b4650';
/** Quanto lontano da un morsetto si può toccare: il dito è meno preciso del mouse. */
const reach = (e: PointerEvent) => (e.pointerType === 'touch' ? 0.72 : 0.55);
const BEADS = 360;
/** Per quanto si rivedono i fili di una leva appena mossa, in secondi. */
const GLANCE = 1.3;
const tmp = new THREE.Vector3();
/** I punti del filo dove può stare la pallina, sul banco del telefono. */
const ALONG = [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74, 0.18, 0.82];
/** dove può stare una pallina rispetto al suo filo, dal più vicino */
const AROUND = [[0, 0], [0, 0.35], [0, -0.35], [0.5, 0], [-0.5, 0], [0, 0.65], [0, -0.65], [0.5, 0.5], [-0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]];

export class Stage {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(26, 1, 1, 120);
  private ray = new THREE.Raycaster();
  private tw = new Tweens();
  /** movimenti della camera e dei banchi: non si fermano quando cambiano i pezzi */
  private cam = new Tweens();
  private layout = new Layout();
  private view: View | null = null;
  private hole: Rect = { x: 0, y: 0, w: 1, h: 1 };
  private root = new THREE.Group();
  /** il banco con tutto quello che ci sta sopra: scorre via intero quando ne arriva un altro */
  private deck = new THREE.Group();
  private bench = new THREE.Group();
  private levers: (Lever | PushButton)[] = [];
  private links: THREE.Mesh[] = [];
  private show: Thing | null = null;
  private lampLinks = new Map<string, THREE.Mesh>();
  private lamps = new Map<string, { thing: Thing; ask: Label; holder: THREE.Group }>();
  private parts = new Map<string, PartActor>();
  private pins = new Map<string, Pin>();
  private wires = new Map<string, WireActor>();
  private beads = new Map<string, Bead>();
  private flags = new Map<string, Flag>();
  /** la leva di cui per un momento si rivedono i fili */
  private shown = { from: '', till: 0 };
  private bridges: Bridges | null = null;
  private plates: Plate[] = [];
  private pila: THREE.Group | null = null;
  /** il contorno della scatola aperta, intorno ai suoi transistor */
  private frameOf: THREE.Group | null = null;
  private cross = new THREE.Group();
  private temp: WireActor;
  private ghost: THREE.Object3D | null = null;
  private current: THREE.InstancedMesh;
  private confetti: { mesh: THREE.InstancedMesh; p: { x: THREE.Vector3; v: THREE.Vector3; r: THREE.Euler; s: number; wait: number }[]; t: number; life: number } | null = null;
  private drag: Drag | null = null;
  private key = '';
  private time = 0;
  private last = 0;
  private tick = 0;
  private slow = 0;
  private weak = 0;
  private stale = true;
  private frame = 0;
  private built = '';
  private sized = '';
  private shot: Shot | null = null;
  private aim: Shot | null = null;
  /** i fori della breadboard: zona di lavoro, plastica chiara, strisce + e − */
  private holes: Record<'work' | 'side' | 'rail', THREE.Material>;
  calm = false;
  /** la scena è coperta: finisce il movimento e poi si ferma */
  paused = false;
  /** la scena fa da sfondo al titolo */
  backdrop = false;
  /** secondi passati senza che si muova niente, a parte la corrente */
  private quiet = 0;
  private watch = new Watch();
  private seen: Change = 2;
  /** le ombre disegnate non sono più quelle giuste */
  private late = true;
  /** quando qualcuno ha toccato lo schermo l'ultima volta */
  private touched = performance.now();

  constructor(private canvas: HTMLCanvasElement, private ev: StageEvents) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.calm = this.tw.calm = this.cam.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

    const s = this.scene;
    s.background = new THREE.Color(C.table);
    s.environmentIntensity = 0.42;
    this.mirror();
    s.add(new THREE.HemisphereLight('#fff4e0', '#8a6a50', 1.15));
    const sun = new THREE.DirectionalLight('#fff0d6', 2.5);
    sun.position.set(-7, 8, 15);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(2048);
    Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 10, bottom: -10, near: 2, far: 40 });
    sun.shadow.normalBias = 0.03;
    sun.shadow.radius = 4;
    s.add(sun, this.root);
    this.root.add(this.deck);
    this.deck.add(this.bench);

    const planks = planksTexture(C.table);
    planks.repeat.set(222 / 16, 150 / 16);
    const t = mesh(new THREE.PlaneGeometry(222, 150), new THREE.MeshStandardMaterial({ map: planks, roughness: 0.8 }), 0, 0, -0.62);
    t.castShadow = false;
    s.add(t);
    const pierced = (map: THREE.Texture) => new THREE.MeshStandardMaterial({ map, roughness: 0.75 });
    this.holes = {
      work: pierced(holesTexture(C.board, '#0d434a', '#2b7e88')),
      side: pierced(holesTexture(C.ivory, '#a8a394', '#dedacd')),
      rail: pierced(holesTexture(C.ivory, '#635f55', '#e4e0d4', 6)),
    };

    this.temp = new WireActor(this.tw);
    this.temp.group.visible = false;
    const x = new Label(0.5, 0.5, 118).text('×', '#ffffff');
    x.position.z = 0.08;
    this.cross.add(disc(0.34, 0.12, mat(C.coral, { rough: 0.35 })), x);
    this.cross.visible = false;
    this.current = new THREE.InstancedMesh(new THREE.SphereGeometry(0.085, 10, 8), new THREE.MeshBasicMaterial({ color: '#fffbe8', toneMapped: false }), BEADS);
    this.current.count = 0;
    this.current.frustumCulled = false;
    this.deck.add(this.temp.group, this.cross, this.current);

    canvas.addEventListener('pointerdown', this.down);
    canvas.addEventListener('pointermove', this.move);
    canvas.addEventListener('pointerup', this.up);
    canvas.addEventListener('pointercancel', this.cancel);
    // se il tablet ha buttato via la grafica per fare spazio, i riflessi vanno ridisegnati
    canvas.addEventListener('webglcontextrestored', this.mirror);
    this.frame = requestAnimationFrame(this.loop);
  }

  /** La stanza che illumina la scena e si riflette nei metalli. */
  private mirror = () => {
    this.scene.environment = new THREE.PMREMGenerator(this.renderer).fromScene(new RoomEnvironment(), 0.04).texture;
    reflect(this.scene.environment);
    this.stale = true;
  };

  /** Qualcuno ha toccato lo schermo o è tornato: la scena si sveglia. */
  wake() {
    this.touched = performance.now();
    this.stale = true;
  }
  /** Non c'è più nessuno davanti. */
  get asleep() {
    return performance.now() - this.touched > GONE * 1000;
  }

  destroy() {
    cancelAnimationFrame(this.frame);
    this.renderer.dispose();
  }

  /** Immagini dei pezzi per la cassetta e il quaderno, disegnate con gli stessi modelli. */
  static thumbs(): Record<Piece, string> {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.setSize(300, 180);
    r.toneMapping = THREE.NeutralToneMapping;
    const pm = new THREE.PMREMGenerator(r), room = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    reflect(room);
    const cam = new THREE.PerspectiveCamera(15.4, 300 / 180, 0.1, 50);
    cam.position.set(0, -2.6, 5.9);
    cam.lookAt(0, 0.04, 0.24);
    const out = {} as Record<Piece, string>;
    for (const t of [...ALL_GATES, ...ALL_COMPS, ...ALL_MACHINES]) {
      const s = new THREE.Scene(), body = new THREE.Group().add(still(t));
      body.scale.setScalar(shrink(t));
      const sun = new THREE.DirectionalLight('#fff4e0', 2.6);
      sun.position.set(-3, 4, 6);
      s.add(new THREE.HemisphereLight('#ffffff', '#b89a78', 2), sun, body);
      const m = mat('#24474b', { rough: 0.5 }), bridge = t === 'NPN' || t === 'PNP';
      for (const { out, x, y } of legs(t, isGate(t) && t !== 'NOT', bridge)) {
        const side = out ? 1 : -1;
        body.add(rod(new THREE.Vector3(side * 1.2, y, 0.3), new THREE.Vector3(side * x, y, 0.3), 0.075, m));
      }
      if (bridge) body.position.y = -0.03;
      r.render(s, cam);
      out[t] = r.domElement.toDataURL('image/png');
    }
    r.dispose();
    r.forceContextLoss();
    return out;
  }

  /** Quanto è grande un oggetto: gli aloni delle luci e le gocce d'acqua non contano. */
  private static bounds(list: THREE.Object3D[], into = new THREE.Box3()) {
    for (const g of list) {
      g.updateMatrixWorld(true);
      g.traverseVisible((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh || m instanceof THREE.InstancedMesh || (m.material as THREE.Material).depthWrite === false) return;
        m.geometry.computeBoundingBox();
        into.union(m.geometry.boundingBox!.clone().applyMatrix4(m.matrixWorld));
      });
    }
    return into;
  }
  /** Dove si fanno le foto agli oggetti: su fondo trasparente, oppure al buio, dove si vedono anche gli aloni delle luci. */
  private static studio(side: number, wide = 1, night = false) {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.setSize(side * wide, side);
    r.toneMapping = THREE.NeutralToneMapping;
    const pm = new THREE.PMREMGenerator(r);
    const s = new THREE.Scene(), sun = new THREE.DirectionalLight('#fff4e0', 2.6), cam = new THREE.PerspectiveCamera(15, wide, 0.1, 80);
    if (night) {
      s.background = new THREE.Color(NIGHT);
      cam.setViewOffset(side * wide, side, 0, -0.17 * side, side * wide, side); // in alto restano le leve
    }
    s.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    s.environmentIntensity = 0.5;
    sun.position.set(-3, 4, 6);
    s.add(new THREE.HemisphereLight('#ffffff', '#b89a78', 1.7), sun);
    return {
      /** Una foto per ogni corpo, tutte con la stessa inquadratura. */
      shoot(bodies: THREE.Object3D[], margin = 1): string[] {
        const off: THREE.Object3D[] = [];
        for (const body of bodies) {
          body.traverse((o) => ((o as THREE.Sprite).isSprite || (o as THREE.Light).isLight) && off.push(o));
          if (!night) for (const o of off) o.visible = false; // gli aloni sono fatti per il banco, non per la carta
        }
        const size = Stage.bounds(bodies), c = size.getCenter(new THREE.Vector3()), d = size.getSize(new THREE.Vector3());
        const far = (Math.max(d.x / wide, d.y + d.z * 0.4) * 0.54) / Math.tan(THREE.MathUtils.degToRad(7.5)) * margin;
        cam.position.set(c.x, c.y - far * 0.38, c.z + far * 0.925);
        cam.lookAt(c);
        return bodies.map((body) => {
          s.add(body);
          r.render(s, cam);
          s.remove(body);
          return r.domElement.toDataURL('image/png');
        });
      },
      close() {
        pm.dispose();
        r.dispose();
        r.forceContextLoss();
      },
    };
  }
  /** Le vignette del fumetto: gli oggetti di quella macchina come devono essere in ogni scena. */
  static panels(round: Round, scenes: Scene[]): string[] {
    const kinds = round.show ? [round.show] : (round.lamps?.map((l) => l.kind) ?? [round.object ?? 'bulb']);
    // con più luci si deve vedere quale è accesa: stanno al buio
    const { shoot, close } = kinds.length > 1 || round.show ? Stage.studio(340, 1.15, true) : Stage.studio(380);
    const all = scenes.map((x) => kinds.map((k, i) => {
      const t = THINGS[k](new Tweens());
      // un pulsante che si preme e si lascia, sulla carta si vede premuto
      const look = x.look, balls = typeof look === 'object' && 'balls' in look ? look.balls : 0;
      t.set(x.want[i], x.levers.map((v, n) => (x.taps?.[0] === n ? 1 : v)), true, x.want, balls);
      return t.group;
    }));
    // uno accanto all'altro, vicini: ognuno prende il posto che gli serve nella scena in cui è più largo
    let x = 0;
    kinds.forEach((_, i) => {
      const wide = Stage.bounds(all.map((list) => list[i]));
      for (const { [i]: g } of all) g.position.x += x - wide.min.x;
      x += wide.max.x - wide.min.x + 0.3;
    });
    const out = shoot(all.map((list) => new THREE.Group().add(...list)), round.show ? 1.3 : 1); // il dado è quadrato: più piccolo, le leve non lo coprono
    close();
    return out;
  }
  /** Le figure della mappa: di ogni livello, l'oggetto che si fa funzionare. Una alla volta, così intanto il gioco risponde. */
  static async pictures(ready: (id: string, src: string) => void) {
    const { shoot, close } = Stage.studio(200);
    const thing = (k: keyof typeof THINGS, levers: Bit[] = [1, 1], all?: Bit[], count?: number) => () => {
      const t = THINGS[k](new Tweens());
      t.set(1, levers, true, all, count);
      return t.group;
    };
    const nands = () => {
      const g = new THREE.Group();
      for (const [x, y] of [[-0.9, 0.95], [-0.9, -0.95], [1.05, 0]]) g.add(still('NAND').translateX(x).translateY(y));
      return g;
    };
    const levers = () => {
      const g = new THREE.Group();
      for (const i of [0, 1]) {
        const l = new Lever(i, new Tweens());
        l.set(1, [], true);
        g.add(l.group.translateX(i * 1.25 - 0.62));
      }
      return g;
    };
    // le lampade di «Uno più uno», ferme sull'1
    const lamps = () => {
      const g = new THREE.Group();
      for (const i of [0, 1]) {
        const t = THINGS.bulb(new Tweens());
        t.set(i ? 0 : 1, [1, 0], true);
        g.add(t.group.translateX(i * 1.7 - 0.85));
      }
      return g;
    };
    const what: Record<string, () => THREE.Object3D> = {
      ponte: thing('bulb'), and: thing('safe'), or: thing('bell'), not: thing('fridge'), nand: thing('park'), mistero: crate, oggetti: thing('door'),
      travestito: () => still('NAND'), tuttonand: nands, scale: thing('stairs'), guasto: solderer, inventa: thing('alarm'), somma: lamps, uguali: levers, diodo: () => still('DIODO'),
      led: thing('tree'), transistor: thing('fan'), dentro: () => still('NPN'), dispettoso: thing('lamppost'),
      ruota: thing('wheel'), fantasma: thing('ghost'), barattoli: thing('cans'), tendone: thing('tent'), cavalli: thing('horses', [0, 0]), drago: thing('dragon', [1, 0]),
      passaggio: thing('crossing', [0]), autolavaggio: thing('carwash', [1, 0]), ascensore: thing('lift'), lavatrice: thing('washer'), bilancia: thing('scales', [1, 0]), razzo: thing('rocket'),
      torta: thing('cake4'), segreto: thing('coffer', [1, 0, 1]), dado: thing('die', [], [1, 1, 0, 1]), castello: thing('castle', [1, 1, 1]), giudici: thing('talent', [1, 1, 0]), gommone: thing('dinghy', [1, 1, 1], [1, 1]), compleanno: thing('birthday', [0, 1, 1], [0, 1, 0]), calcolatrice: thing('calculator', [1, 0, 0, 1], [0, 1, 1]), matta: thing('calculator', [0, 1, 0, 1], [1, 0, 1]),
      indietro: thing('museum', [1]), museo: thing('museum', [0, 1]), fermata: thing('bus', [1, 0]), primo: thing('podiumA', [1, 0]),
      foto: thing('photo', [1]), freccia: thing('car', [1]), comodino: thing('bedlamp', [0]), pecore: thing('sheep', [], [1, 1]), tornello: thing('turnstile', [], [0, 1, 1]), dadoluce: thing('glowdie', [], [1, 0, 1]), asciugamani: thing('dryer', [0]), biglie: thing('marbles', [0], [], 3),
      cassetti: thing('chest', [], [0, 0, 0, 1]), diario: thing('diary', [1, 1, 0]), finestre: thing('house', [1, 1], [1, 0, 0, 1]), carillon: thing('musicbox', [], [0, 1, 0]),
    };
    for (const [id, make] of Object.entries(what)) {
      const [src] = shoot([make()]);
      ready(id, src);
      await new Promise((next) => setTimeout(next));
    }
    close();
  }

  // ---------- inquadratura ----------
  setHole(h: Rect) {
    this.hole = h;
    this.fit();
  }
  /**
   * La larghezza del banco si decide quando ne arriva uno nuovo o quando cambia la finestra.
   * Mentre si gioca il pannello può crescere e la cassetta sparire: si muove solo la camera.
   */
  private fit(fresh = false) {
    const vw = innerWidth, vh = innerHeight, h = this.hole;
    if (h.w < 40 || h.h < 40) return;
    this.stale = true;
    const win = `${vw}x${vh}`, resized = win !== this.sized;
    if (resized) {
      this.sized = win;
      this.renderer.setSize(vw, vh, false);
    }
    if (resized || fresh) this.layout.resize((h.w / h.h) * Math.cos(TILT), matchMedia(PHONE).matches);
    this.frameBench(resized);
    const sig = [this.layout.W, this.layout.H, this.layout.LW].map((n) => n.toFixed(2)).join();
    if (this.built === sig) return;
    this.built = sig;
    if (fresh) return;
    this.buildBench();
    if (this.view) {
      this.key = '';
      this.update(this.view);
    }
  }
  /** Trova la distanza a cui il banco riempie lo spazio libero e ci porta la camera. */
  private frameBench(jump: boolean) {
    const vw = innerWidth, vh = innerHeight, h = this.hole, { W, H } = this.layout;
    const corners = [[-W / 2, -H / 2, 0], [W / 2, -H / 2, 0], [-W / 2, H / 2, 0], [W / 2, H / 2, 0]].map(([x, y, z]) => new THREE.Vector3(x, y, z));
    this.camera.aspect = vw / vh;
    this.camera.clearViewOffset();
    const measure = (d: number) => {
      this.camera.position.set(0, -Math.sin(TILT) * d, Math.cos(TILT) * d);
      this.camera.lookAt(0, 0, 0);
      this.camera.updateProjectionMatrix();
      this.camera.updateMatrixWorld();
      const q = corners.map((c) => c.clone().project(this.camera));
      const xs = q.map((c) => ((c.x + 1) / 2) * vw), ys = q.map((c) => ((1 - c.y) / 2) * vh);
      return { l: Math.min(...xs), r: Math.max(...xs), t: Math.min(...ys), b: Math.max(...ys) };
    };
    let lo = 8, hi = 110;
    for (let i = 0; i < 24; i++) {
      const d = (lo + hi) / 2, m = measure(d);
      if (m.r - m.l > h.w || m.b - m.t > h.h) lo = d;
      else hi = d;
    }
    const m = measure(hi);
    const to: Shot = { d: hi, x: (m.l + m.r) / 2 - (h.x + h.w / 2), y: (m.t + m.b) / 2 - (h.y + h.h / 2) };
    const from = this.shot, same = !!this.aim && Math.abs(this.aim.d - to.d) + Math.abs(this.aim.x - to.x) + Math.abs(this.aim.y - to.y) < 0.02;
    this.aim = to;
    if (!from || jump) {
      this.cam.finish('shot');
      this.shoot(to);
    } else if (same) this.shoot(from); // le misure hanno spostato la camera: torna dov'era
    else this.cam.run(0.3, (k) => this.shoot({ d: from.d + (to.d - from.d) * k, x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k }), { key: 'shot', ease: ease.inOut });
  }
  private shoot(s: Shot) {
    this.shot = s;
    this.camera.position.set(0, -Math.sin(TILT) * s.d, Math.cos(TILT) * s.d);
    this.camera.lookAt(0, 0, 0);
    this.camera.setViewOffset(innerWidth, innerHeight, s.x, s.y, innerWidth, innerHeight);
    this.camera.updateMatrixWorld();
  }
  /** Dove si trova un pezzo sullo schermo, in pixel, anche se in quel momento la scatola è aperta. */
  partAt(id: string) {
    const p = this.view?.parts.find((p) => p.id === id);
    if (!p) return null;
    const q = new THREE.Vector3(...this.layout.part(p), 0.4).project(this.camera);
    return { x: ((q.x + 1) / 2) * innerWidth, y: ((1 - q.y) / 2) * innerHeight };
  }

  private buildBench() {
    const l = this.layout;
    dispose(this.bench);
    this.bench = new THREE.Group();
    this.deck.add(this.bench);
    const plastic = mat(C.ivory, { rough: 0.75 }), edge = mat('#0f4a51', { rough: 0.6 });
    /** una striscia di plastica forata, con i fori allineati ai bordi */
    const strip = (kind: 'work' | 'side' | 'rail', cols: number, rows: number, x: number, y: number, z: number) => {
      const g = new THREE.PlaneGeometry(cols * PITCH, rows * PITCH), uv = g.attributes.uv;
      // la ripetizione sta nella forma: mentre un banco scorre via, quello nuovo usa la stessa texture
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (kind === 'rail' ? cols / 6 : cols), uv.getY(i) * rows);
      const o = mesh(g, this.holes[kind], x, y, z);
      o.castShadow = false;
      this.bench.add(o);
    };
    const fit = (w: number) => Math.floor(w / PITCH);
    this.bench.add(box(l.W, l.H, 0.6, plastic, 0, 0, -0.3, 0.1));
    // gli incastri con cui le breadboard si uniscono tra loro
    for (const y of [-0.32, 0, 0.32]) this.bench.add(box(0.3, 0.5, 0.42, plastic, l.W / 2 + 0.02, y * l.H, -0.32, 0.05));
    for (const x of [-0.3, 0.3]) this.bench.add(box(0.5, 0.3, 0.42, plastic, x * l.W, -l.H / 2 - 0.02, -0.32, 0.05));
    // i fori della plastica chiara, sotto le leve e sotto le lampade
    const bw = l.right - l.left, bh = l.top - l.bottom, mid = (l.top + l.bottom) / 2, rows = fit(l.band ? l.H - 0.3 : bh);
    strip('side', fit(l.W - 0.3), rows, 0, 0, 0.004);
    // le strisce + e −
    if (!l.band) for (const s of [-1, 1]) {
      const y = s * (l.H / 2 - RAIL / 2 - 0.03), cols = Math.floor((l.W - 1.1) / PITCH / 6) * 6;
      strip('rail', cols, 2, PITCH / 2, y, 0.004); // l'ultima colonna di ogni gruppo è vuota
      for (const [d, c, sign] of [[1, '#dd4a3a', '+'], [-1, '#3d7fd6', '−']] as const) {
        const line = box(l.W - 1.1, 0.035, 0.012, mat(c, { rough: 0.5 }), 0, y + d * 0.23, 0.004, 0.005);
        line.castShadow = false;
        this.bench.add(line);
        for (const e of [-1, 1]) {
          const t = new Label(0.3, 0.3, 120).text(sign, c);
          t.position.set(e * (l.W / 2 - 0.32), y + d * 0.15, 0.02);
          this.bench.add(t);
        }
      }
    }
    // la zona di lavoro, con la scanalatura in mezzo
    this.bench.add(box(bw + 0.16, bh + 0.02, 0.12, edge, l.left + bw / 2, mid, 0, 0.05));
    const work = mesh(new THREE.PlaneGeometry(bw, bh - 0.14), mat(C.board, { rough: 0.75 }), l.left + bw / 2, mid, 0.062);
    work.castShadow = false;
    this.bench.add(work);
    const half = fit(bh / 2 - 0.22);
    for (const s of [-1, 1]) strip('work', fit(bw - 0.1), half, l.left + bw / 2, mid + s * (0.13 + (half * PITCH) / 2), 0.066);
    const groove = box(bw, 0.13, 0.01, mat('#0c3f46', { rough: 0.8 }), l.left + bw / 2, mid, 0.064, 0.004);
    groove.castShadow = false;
    this.bench.add(groove);
    const start = (this.view?.key ?? 'demo') === 'demo';
    this.bench.add(scenery({ W: l.W, H: l.H, room: this.room(), start, upright: innerHeight > innerWidth }));
  }

  /** Quanto tavolo resta a destra del banco, in unità della scena. */
  private room() {
    const h = this.hole, unit = innerHeight / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * this.aim!.d);
    return (innerWidth - h.x - h.w / 2) / unit - this.layout.W * 0.53; // il bordo vicino sembra un po' più largo
  }

  // ---------- disegno dello stato ----------
  update(v: View) {
    const fresh = v.key !== this.key, old = fresh ? null : this.view, was = new Map(old?.parts.map((p) => [p.id, this.layout.part(p)]));
    this.stale = true;
    this.view = v;
    this.layout.view = v;
    if (this.hole.w < 40 || !this.built) return;
    const instant = fresh && this.change(v.key);
    const l = this.layout;
    this.glide(v, was);
    const apart = this.drag ? null : l.apart();
    if (apart?.size) queueMicrotask(() => this.ev.spread(apart)); // prima del prossimo fotogramma
    if (l.band && v.hand) {
      // una leva mossa a mano fa rivedere per un momento i suoi fili
      v.levers.forEach((s, i) => old && old.levers[i]?.on !== s.on && (this.shown = { from: LEVERS[i], till: this.time + GLANCE }));
      // dove le bandierine s'incontrano per la prima volta si vede il filo, e poi la bandierina che resta al suo posto
      if (!v.loose && !old) this.shown = { from: LEVERS.join(''), till: this.time + 3 * GLANCE };
      else if (!v.loose) for (const w of v.wires) if (l.flagged(w) && !old!.wires.some((o) => wireId(o) === wireId(w))) this.shown = { from: w.from, till: this.time + GLANCE };
    }

    v.levers.forEach((s, i) => {
      if (!this.levers[i]) {
        this.levers[i] = new (s.button ? PushButton : Lever)(i, this.tw);
        this.deck.add(this.levers[i].group);
        const [x, y] = l.lever(i);
        this.links[i] = rod(l.band ? new THREE.Vector3(x, y - 0.6, 0.2) : new THREE.Vector3(x + 0.4, y, 0.2), new THREE.Vector3(...l.pin(LEVERS[i]), 0.2), 0.09, signal(0));
        this.deck.add(this.links[i]);
      }
      this.levers[i].group.position.set(...l.lever(i), 0);
      this.levers[i].group.scale.setScalar(l.leverScale);
      this.levers[i].set(s.on, s.label, instant, l.beside);
      this.links[i].visible = v.scene === 'bench';
      this.links[i].material = signal(s.on);
    });

    for (const [id, a] of this.lamps)
      if (!v.lamps.some((s) => s.id === id)) {
        dispose(a.holder);
        dispose(this.lampLinks.get(id)!);
        this.lamps.delete(id);
        this.lampLinks.delete(id);
      }
    if (v.show) {
      const { at, scale } = l.showcase;
      if (!this.show) {
        this.show = THINGS[v.show](this.tw);
        this.show.group.scale.setScalar(scale);
        this.show.group.position.set(...at, 0);
        this.deck.add(this.show.group);
      }
      this.show.set(null, v.levers.map((q) => q.on), instant, v.lamps.map((q) => q.value), v.count);
    }
    for (const s of v.lamps) {
      let a = this.lamps.get(s.id);
      const [x, y] = l.lamp(s.id);
      if (!a) {
        const holder = new THREE.Group();
        const thing = THINGS[s.kind](this.tw), ask = new Label(1.5, 1.5, 118).text('?');
        const k = v.show ? (l.band ? 0.3 : (l.narrow ? 0.25 : 0.32) * (v.lamps.length < 4 ? 1.2 : 1)) : l.band ? 0.56 : (l.narrow ? 0.82 : BROAD.has(s.kind) ? 0.96 : 1.08) * (s.size ?? (s.id === 'L1' ? 0.68 : s.id === 'L2' ? 0.86 : s.id === TWIN_LAMP ? 0.62 : 1));
        thing.group.scale.setScalar(k);
        ask.position.set(0, 0.25 * k, 2);
        ask.renderOrder = 6;
        ask.material.depthTest = false;
        ask.visible = false;
        const name = new Label(2.3, 0.52, 82, 600, C.white).text(s.label);
        const low = s.id === 'L' || TALL.has(s.kind); // il nome sta più in basso, e il filo parte da sotto il nome
        name.position.set(0, low ? -1.95 * k : -1.5 * k, 0.1);
        holder.add(thing.group, ask, name);
        holder.position.set(x, y, 0);
        this.deck.add(holder);
        this.lamps.set(s.id, (a = { thing, ask, holder }));
        if (!fresh) this.tw.run(0.45, (k) => holder.scale.setScalar(Math.max(0.001, k)), { key: holder, ease: ease.back });
        const link = rod(new THREE.Vector3(...l.pin(s.id), 0.2), v.show ? (l.band ? new THREE.Vector3(x, y - 0.32, 0.2) : new THREE.Vector3(x - 0.28, y, 0.2)) : l.band ? new THREE.Vector3(x, y - (low ? 1.38 : 1.14), 0.2) : new THREE.Vector3(x - 0.5, y, 0.2), 0.09, signal(0));
        this.lampLinks.set(s.id, link);
        this.deck.add(link);
      }
      a.thing.set(s.value, v.levers.map((q) => q.on), instant, v.cells ?? undefined, v.count);
      const ask = a.ask, asks = v.hidden && s.id === 'L';
      if (asks && !ask.visible) this.tw.run(0.45, (k) => ask.scale.setScalar(Math.max(0.001, k)), { key: ask, ease: ease.back });
      ask.visible = asks;
      this.lampLinks.get(s.id)!.material = signal(s.value);
    }

    // ponti oppure pezzi
    const bridging = v.scene === 'bridges';
    if (bridging && !this.bridges) {
      const b = (this.bridges = new Bridges(v.gate!, l, this.tw, v.levers.map((q) => q.on)));
      this.deck.add(b.group);
      if (!instant) this.tw.run(0.4, (k) => b.group.scale.setScalar(0.4 + 0.6 * k), { key: b.group, ease: ease.back });
    }
    if (!bridging && this.bridges) {
      const b = this.bridges;
      this.bridges = null;
      this.tw.run(0.3, (k) => b.group.scale.setScalar(Math.max(0.001, 1 - k)), { key: b.group, end: () => dispose(b.group) });
    }
    this.bridges?.set(v, instant);
    this.drawBattery(instant);

    const parts = bridging ? [] : v.parts;
    for (const [id, a] of this.parts)
      if (!parts.some((p) => p.id === id)) {
        this.parts.delete(id);
        this.tw.run(0.22, (k) => a.group.scale.setScalar(Math.max(0.001, (1 - k) * l.scaleOf(id))), { end: () => dispose(a.group) });
      }
    for (const p of parts) {
      let a = this.parts.get(p.id);
      const born = !a;
      if (!a) {
        a = new PartActor(this.tw);
        this.parts.set(p.id, a);
        this.deck.add(a.group);
      }
      a.set(p, l, instant);
      if (born) a.move(l.part(p), 0, true);
    }
    this.drawPins();
    this.drawWires();
    this.drawBeads();

    if (v.plates) {
      if (!this.plates.length) {
        this.plates = [new Plate('leve su', l.band ? 1.32 : Math.max(1.3, l.LW * 0.72), this.tw), new Plate(l.narrow ? 'dice' : 'la macchina dice', l.band ? 1.32 : l.RW * 0.74, this.tw)];
        const y = l.fromTop(0.845); // senza coprire la striscia di fori
        this.plates[0].group.position.set(l.left - l.LW / 2 + 0.14, y, 0);
        this.plates[1].group.position.set(l.right + l.RW / 2 - 0.13, y, 0);
        if (l.band) this.plates.forEach((p, i) => p.group.position.set(-1.55 + i * 1.5, l.H / 2 - 1.02, 0)); // tra le leve e le lampade
        this.deck.add(...this.plates.map((p) => p.group));
        if (!instant) for (const p of this.plates) this.tw.run(0.45, (k) => p.group.scale.setScalar(Math.max(0.001, k)), { key: p.group, ease: ease.back });
      }
      this.plates[0].set(v.plates.up, false, instant);
      this.plates[1].set(v.plates.says, v.plates.says !== null && v.plates.says !== v.plates.up, instant);
    }
    this.placeCross();
  }

  /** La pila e il contorno della scatola: arrivano con il banco, spariscono quando la scatola si chiude. */
  private drawBattery(instant: boolean) {
    const v = this.view!, l = this.layout;
    if (v.battery && !this.pila) {
      this.pila = battery();
      this.pila.rotation.z = -Math.PI / 2;
      this.pila.scale.setScalar(0.7);
      this.pila.position.set(...l.battery, 0.34);
      for (const c of this.pila.children) if (c instanceof Label) c.rotation.z = Math.PI / 2;
      this.deck.add(this.pila);
    }
    if (v.frame && !this.frameOf) {
      // la sagoma della porta logica, stirata su tutta la zona di lavoro
      const w = l.right - l.left, h = l.H - 2 * RAIL, sx = (w - 0.7) / 1.6, sy = (h - 0.34) / 1.34;
      const pts = gateShape(v.frame).getPoints(40).map((p) => new THREE.Vector3(p.x * sx + 0.12 * sx, p.y * sy, 0));
      const g = (this.frameOf = new THREE.Group()), color = GATE_COLOR[v.frame];
      const line = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0), 260, 0.06, 8, true), mat(color, { rough: 0.4 }), 0, 0, 0.12);
      const floor = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pts.map((p) => new THREE.Vector2(p.x, p.y)))), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.16, depthWrite: false }));
      floor.position.z = 0.075;
      const name = new Label(2.2, 0.62, 100).text(v.frame, color);
      name.position.set(0, v.frame === 'AND' ? -h / 2 + 0.62 : -0.5, 0.1); // dove non ci sono pezzi
      g.add(line, floor, name);
      if (v.frame === 'NAND') g.add(disc(0.24, 0.2, mat('#ffffff', { rough: 0.25 }), 0.86 * sx, 0, 0.16));
      g.position.x = (l.left + l.right) / 2;
      this.deck.add(g);
      if (!instant) this.tw.run(0.45, (k) => g.scale.set(Math.max(0.001, k), Math.max(0.001, k), 1), { key: g, ease: ease.out });
    }
    const leave = (g: THREE.Group) => this.tw.run(0.32, (k) => g.scale.setScalar(Math.max(0.001, 1 - k)), { key: g, end: () => dispose(g) });
    if (!v.battery && this.pila) {
      leave(this.pila);
      this.pila = null;
    }
    if (!v.frame && this.frameOf) {
      leave(this.frameOf);
      this.frameOf = null;
    }
  }

  /**
   * Arriva un altro banco. Se è solo la prossima prova dello stesso livello i pezzi cadono sul banco che c'è già.
   * Altrimenti il vecchio banco scorre via e il nuovo prende il suo posto. Dice se disegnare tutto già al suo posto.
   */
  private change(key: string) {
    const was = this.key;
    this.key = key;
    if (!was) {
      this.wipe();
      return true;
    }
    this.hole = this.ev.hole() ?? this.hole;
    const bench = (k: string) => k.split('/').slice(0, 2).join('/');
    if (bench(was) === bench(key)) {
      this.wipe();
      this.fit();
      return false;
    }
    this.cam.finish('slide');
    const old = this.deck, dir = key === 'demo' ? -1 : 1;
    this.deck = new THREE.Group();
    this.root.add(this.deck);
    this.bench = new THREE.Group();
    this.deck.add(this.temp.group, this.cross, this.current);
    this.forget();
    this.fit(true);
    this.buildBench();
    const next = this.deck, far = Math.max((innerWidth * this.layout.W) / this.hole.w, this.layout.W + SPREAD);
    this.cam.run(0.75, (k) => {
      const up = Math.sin(Math.PI * k) * 1.6;
      old.position.set(-dir * far * k, 0, up);
      next.position.set(dir * far * (1 - k), 0, up);
    }, { key: 'slide', ease: ease.inOut, end: () => dispose(old) });
    return true;
  }

  private wipe() {
    this.tw.clear();
    this.drag = null;
    for (const a of this.levers) dispose(a.group);
    for (const m of [...this.links, ...this.lampLinks.values()]) dispose(m);
    for (const a of this.lamps.values()) dispose(a.holder);
    for (const map of [this.parts, this.pins, this.wires, this.beads, this.flags]) {
      for (const a of map.values()) dispose(a.group);
      map.clear();
    }
    for (const p of this.plates) dispose(p.group);
    if (this.bridges) dispose(this.bridges.group);
    // eventuali gruppi rimasti a metà animazione
    for (const c of [...this.deck.children]) if (![this.bench, this.temp.group, this.cross, this.current].includes(c as never)) dispose(c);
    this.forget();
  }
  /** Lascia andare gli oggetti del banco senza cancellarli. */
  private forget() {
    this.drag = null;
    this.levers = [];
    this.links = [];
    this.plates = [];
    this.show = null;
    for (const m of [this.parts, this.pins, this.wires, this.beads, this.flags, this.lamps, this.lampLinks]) m.clear();
    this.layout.shift.clear();
    this.shown.from = '';
    this.bridges = null;
    this.pila = this.frameOf = null;
    this.temp.group.visible = false;
    if (this.ghost) dispose(this.ghost);
    this.ghost = null;
  }

  /** Posizione di un morsetto, tenendo conto del pezzo che si sta trascinando. */
  private pinAt(t: string): XY {
    const d = this.drag;
    return this.layout.pin(t, d?.kind === 'part' && d.moved && partOf(t) === d.id ? [d.p[0] + d.off[0], d.p[1] + d.off[1]] : undefined);
  }
  private lift(t: string) {
    const d = this.drag;
    return WIRE_Z + (d?.kind === 'part' && d.moved && partOf(t) === d.id ? 0.7 : 0);
  }
  private valueAt(t: string): Bit | null {
    const v = this.view!;
    if (t === 'P') return 1;
    if (isLever(t)) return v.levers[LEVERS.indexOf(t)].on || (v.wires.some((w) => w.from === t && w.back) ? 1 : 0);
    if (t[0] === 'L') return v.lamps.find((l) => l.id === t)!.value;
    const p = v.parts.find((p) => p.id === partOf(t))!;
    const n = t.split(':')[1];
    return n === undefined ? p.outs[outsOf(p).indexOf(t)] : p.inputs[Number(n)];
  }
  private drawPins() {
    const v = this.view!, on = v.scene === 'bench' ? this.layout.pins() : [];
    for (const [id, p] of this.pins)
      if (!on.includes(id)) {
        dispose(p.group);
        this.pins.delete(id);
      }
    const d = this.drag, from = d?.kind === 'wire' ? d.from : v.pending;
    for (const id of on) {
      let p = this.pins.get(id);
      if (!p) {
        this.pins.set(id, (p = new Pin()));
        this.deck.add(p.group);
      }
      const hot = v.editable && !!from && (id === from || isOutput(id) !== isOutput(from));
      p.set(this.pinAt(id), this.valueAt(id), v.digits, hot);
      p.group.position.z = this.lift(id) - WIRE_Z;
      p.group.scale.setScalar((this.layout.narrow ? 1.06 : 1) * (id[0] === 'p' ? this.layout.crowd : 1));
    }
  }
  private drawWires() {
    const v = this.view!, list = v.scene === 'bench' ? v.wires : [], id = wireId;
    for (const [k, a] of this.wires)
      if (!list.some((w) => id(w) === k)) {
        this.wires.delete(k);
        // il filo staccato cade e sparisce sotto il pannello
        if (a.group.visible && v.scene === 'bench') this.tw.run(0.3, (k) => a.group.position.set(0, -1.4 * k * k, -1.1 * k), { ease: ease.inOut, end: () => dispose(a.group) });
        else dispose(a.group);
      }
    const many = v.levers.length > 1 && v.parts.length > 1, tracks = this.tracks(list);
    const held = this.drag?.kind === 'part' && this.drag.moved ? this.drag.id : null;
    for (const w of list) {
      let a = this.wires.get(id(w));
      if (!a) {
        this.wires.set(id(w), (a = new WireActor(this.tw)));
        this.deck.add(a.group);
      }
      a.gauge(this.big(w.from));
      // mentre un pezzo si sposta i suoi fili sono morbidi; quando si posa tornano appoggiati
      const t = this.layout.shift.size || held && (partOf(w.from) === held || partOf(w.to) === held) ? null : tracks.get(id(w));
      if (t) a.track(t);
      else a.shape(this.pinAt(w.from), this.pinAt(w.to), this.lift(w.from), this.lift(w.to));
      a.mark(many && isLever(w.from) ? LEVER_TINTS[LEVERS.indexOf(w.from)] : null);
      a.back = w.back;
      a.set(w.value, w.travel, w.selected);
      a.group.visible = !this.pulled(w) && (!this.layout.flagged(w) || w.selected || w.travel || w.from === v.pending || this.shown.from.includes(w.from));
    }
    this.drawFlags(list);
  }
  /** Da questa uscita parte la corrente grande? null: in questo livello non conta, o il filo non parte ancora da nessuna parte. */
  private big(from: string | null) {
    return from ? (this.view?.big?.includes(from) ?? null) : null;
  }
  /** Il filo che si sta staccando dal suo morsetto. */
  private pulled(w: { from: string; to: string }) {
    return this.drag?.kind === 'wire' && this.drag.moved && this.drag.detached === wireId(w);
  }
  private drawFlags(list: View['wires']) {
    const l = this.layout, on = list.filter((w) => l.flagged(w) && !this.pulled(w));
    for (const [k, f] of this.flags)
      if (!on.some((w) => wireId(w) === k)) {
        dispose(f.group);
        this.flags.delete(k);
      }
    for (const w of on) {
      let f = this.flags.get(wireId(w));
      if (!f) {
        this.flags.set(wireId(w), (f = new Flag(w.from, this.tw, false)));
        this.deck.add(f.group);
      }
      const [x, y] = this.pinAt(w.to), p = l.pin(w.to), q = l.flag(w.to);
      f.set([x + q[0] - p[0], y + q[1] - p[1]], l.below(w.to) ? 0.82 : l.partScale, this.lift(w.to), w.value, l.below(w.to));
    }
  }
  /** Se cambiano posto più pezzi insieme, ci scivolano. */
  private glide(v: View, was: Map<string, XY>) {
    const l = this.layout, gap = new Map<string, XY>();
    this.tw.finish('glide');
    for (const p of v.parts) {
      const a = was.get(p.id), b = l.part(p);
      if (a && Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.5) gap.set(p.id, [a[0] - b[0], a[1] - b[1]]);
    }
    if (gap.size < 2 || this.drag) return;
    const step = (k: number) => {
      for (const [id, [x, y]] of gap) l.shift.set(id, [x * (1 - k), y * (1 - k)]);
    };
    const draw = () => {
      for (const p of this.view!.parts) this.parts.get(p.id)?.move(l.part(p), 0, true);
      this.drawPins();
      this.drawWires();
      this.drawBeads();
      this.placeCross();
    };
    step(0);
    this.tw.run(0.5, (k) => {
      step(k);
      if (k) draw();
    }, {
      key: 'glide', ease: ease.inOut,
      end: () => {
        l.shift.clear();
        draw();
      },
    });
  }
  /** Dove starebbero meglio i pezzi, con questi collegamenti. */
  tidy() {
    return tidy(this.layout);
  }
  private laid = { key: '', tracks: new Map<string, Track>() };
  /** Le strade dei fili appoggiati: si rifanno solo quando cambia qualcosa sul banco. */
  private tracks(list: View['wires']) {
    const l = this.layout;
    const key = [list.map(wireId).join(), l.W.toFixed(2), l.band, ...l.pins().map((t) => t + l.pin(t).map((n) => n.toFixed(2)))].join('|');
    if (key !== this.laid.key && !l.shift.size) this.laid = { key, tracks: l.tracks(list) };
    return this.laid.tracks;
  }
  private beadPoint(id: string, placed: THREE.Vector3[]) {
    const list = [...this.wires].filter(([k]) => k.startsWith(id + '>') && !k.includes('>L'));
    const same = new Set(list.map(([k]) => partOf(k.split('>')[1]))).size === 1;
    const use = same ? list : list.slice(0, 1);
    const p = new THREE.Vector3();
    for (const [, w] of use) p.add(w.curve.getPoint(0.5, tmp));
    p.divideScalar(use.length || 1);
    if (use.length) return this.freePoint(id, list.map(([, w]) => w), placed);
    // tra due pezzi vicini la pallina coprirebbe i morsetti: si mette sopra il filo
    const near = use.length && Math.min(...use.map(([, w]) => w.length)) < 1.9;
    const up = p.y > this.layout.H / 2 - 1.5 ? -1 : 1; // senza uscire dal banco
    return { at: p.add(new THREE.Vector3(0, near ? up * 0.62 * this.layout.crowd : 0, 0.12)), tip: null };
  }
  /** Con tanti pezzi la pallina cerca vicino al suo filo il punto che copre meno morsetti, pezzi, palline e altri fili. */
  private freePoint(id: string, own: WireActor[], placed: THREE.Vector3[]) {
    const v = this.view!, l = this.layout, k = l.crowd, r = 0.42 * l.bead, s = l.partScale, best = { at: new THREE.Vector3(), tip: new THREE.Vector3() };
    const pins = l.pins().map((x) => this.pinAt(x)), parts = v.parts.map((x) => l.part(x)), flags = v.wires.filter((w) => l.flagged(w)).map((w) => l.flag(w.to));
    const others = [...this.wires].filter(([x, w]) => !x.startsWith(id + '>') && w.group.visible).flatMap(([, w]) => [0.2, 0.35, 0.5, 0.65, 0.8].map((t) => w.curve.getPoint(t)));
    const loop = v.wires.some((w) => w.from === id && partOf(w.to) === id) ? l.part(v.parts.find((x) => x.id === id)!) : null;
    const hit = (need: number, x: number, y: number) => Math.max(0, need - Math.hypot(x, y)) / need;
    let least = Infinity;
    for (const w of own)
      for (const t of l.band ? ALONG : [0.5, 0.4, 0.6, 0.3, 0.7])
        for (const [dx, dy] of AROUND) {
          const tip = w.curve.getPoint(t), p = tip.clone().add(tmp.set(dx * k, dy * k, 0.12));
          if (Math.abs(p.y) > l.H / 2 - 0.6) continue;
          let cost = Math.abs(t - 0.5) * 0.4 + Math.hypot(dx, dy) * 0.5;
          if (l.band) cost += 9 * (Math.max(0, p.y - l.top + 0.75) + Math.max(0, Math.abs(p.x) - l.W / 2 + 0.6)); // né sui comandi né oltre il bordo
          for (const [x, y] of pins) cost += 3 * hit(r + 0.2 * k, p.x - x, p.y - y);
          for (const [x, y] of parts) cost += 3 * hit(r, Math.max(0, Math.abs(p.x - x) - 0.62 * s), Math.max(0, Math.abs(p.y - y) - 0.5 * s));
          // il filo che torna indietro passa proprio sotto il suo pezzo: la lettera, in alto a destra, non deve finirci sotto
          if (loop) cost += 6 * hit(0.3 * l.bead, Math.max(0, Math.abs(p.x + 0.38 * l.bead - loop[0]) - 0.7 * s), Math.max(0, Math.abs(p.y + 0.38 * l.bead - loop[1]) - 0.6 * s));
          if (l.band) {
            // anche la lettera, in alto a destra della pallina, deve lasciar leggere cifre e bandierine
            const cx = p.x + 0.38 * l.bead, cy = p.y + 0.38 * l.bead, c = 0.27 * l.bead;
            const flag = (need: number, x: number, y: number) => hit(need, Math.max(0, Math.abs(x) - 0.4 * s), Math.max(0, Math.abs(y) - 0.32 * s));
            for (const [x, y] of pins) cost += 3 * hit(c + 0.26 * k, cx - x, cy - y);
            for (const [x, y] of flags) cost += 4 * (flag(1.2 * r, p.x - x, p.y - y) + flag(c, cx - x, cy - y));
          }
          for (const q of placed) cost += 4 * hit(2.5 * r, p.x - q.x, p.y - q.y);
          for (const q of others) cost += 0.6 * hit(r, p.x - q.x, p.y - q.y);
          if (cost < least) {
            least = cost;
            best.at = p;
            best.tip = tip;
          }
        }
    return best;
  }
  private drawBeads() {
    const v = this.view!, list = v.scene === 'bench' ? v.probes : [], placed: THREE.Vector3[] = [];
    for (const [k, b] of this.beads)
      if (!list.some((p) => p.id === k)) {
        dispose(b.group);
        this.beads.delete(k);
      }
    for (const p of list) {
      let b = this.beads.get(p.id);
      if (!b) {
        this.beads.set(p.id, (b = new Bead(p.letter)));
        this.deck.add(b.group);
      }
      const { at, tip } = this.beadPoint(p.id, placed);
      placed.push(at);
      b.group.scale.setScalar(this.layout.bead);
      b.set(at, p.value, p.on, tip);
    }
  }
  private crossAt(): THREE.Vector3 | null {
    const v = this.view!;
    if (!v.editable || (this.drag && this.drag.moved)) return null;
    const p = v.parts.find((p) => p.selected);
    if (p) {
      const [x, y] = this.layout.part(p), s = this.layout.partScale;
      return new THREE.Vector3(x + 0.72 * s, y + 0.86 * s, 0.9);
    }
    const w = v.wires.find((w) => w.selected);
    return w ? this.wires.get(wireId(w))!.curve.getPoint(this.beads.has(w.from) ? 0.25 : 0.5).add(new THREE.Vector3(0, 0, 0.35)) : null;
  }
  private placeCross() {
    const p = this.crossAt();
    this.cross.visible = !!p;
    if (p) this.cross.position.copy(p);
  }

  // ---------- gesti ----------
  private at(e: { clientX: number; clientY: number }, z = WIRE_Z): XY {
    this.ray.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), this.camera);
    const { origin: o, direction: d } = this.ray.ray, k = (z - o.z) / d.z;
    return [o.x + d.x * k, o.y + d.y * k];
  }
  private near(p: XY, r: number, ok: (t: string) => boolean = () => true) {
    let best: string | null = null, d = r;
    for (const t of this.layout.pins()) {
      if (!ok(t)) continue;
      const [x, y] = this.pinAt(t), e = Math.hypot(x - p[0], y - p[1]);
      if (e < d) {
        d = e;
        best = t;
      }
    }
    return best;
  }
  /** I morsetti sotto il dito, dal più vicino. */
  private around(p: XY, r: number) {
    const far = (t: string) => Math.hypot(this.pinAt(t)[0] - p[0], this.pinAt(t)[1] - p[1]);
    return this.layout.pins().filter((t) => far(t) < r).sort((a, b) => far(a) - far(b));
  }
  private pick(e: PointerEvent): { kind: 'cross' | 'probe' | 'pin' | 'flag' | 'lever' | 'part' | 'tap' | 'wire' | 'touch' | 'none'; id: string } {
    const v = this.view, l = this.layout, p = this.at(e);
    const none = { kind: 'none' as const, id: '' };
    if (!v) return none;
    const over = (q: THREE.Vector3, r: number) => {
      const [x, y] = this.at(e, q.z);
      return Math.hypot(x - q.x, y - q.y) < r;
    };
    if (this.cross.visible && over(this.cross.position, 0.55)) return { kind: 'cross', id: '' };
    const pin = v.editable && v.scene === 'bench' ? this.near(p, reach(e)) : null, far = (q: XY) => Math.hypot(q[0] - p[0], q[1] - p[1]), gap = pin ? far(this.pinAt(pin)) : Infinity;
    for (const [id, b] of this.beads) if (over(b.group.position, 0.58) && (!v.loose || far([b.group.position.x, b.group.position.y]) < gap)) return { kind: 'probe', id };
    if (v.scene === 'bench' && v.editable) {
      const part = v.loose ? l.grab(p) : null;
      if (part) return { kind: 'part', id: part };
      for (const w of v.wires) if (l.flagged(w) && far(l.flag(w.to)) < Math.min(gap, 0.5)) return { kind: 'flag', id: wireId(w) };
    }
    if (pin) return { kind: 'pin', id: pin };
    // tra due leve vicine vince quella toccata davvero: la pallina di una leva alzata arriva fin sopra la base di quella prima
    const q = this.at(e, 0.6), levers = v.levers.flatMap((_, i) => {
      const [x, y] = l.lever(i), k = this.levers[i].knob, [kx, ky] = this.at(e, k.z), ball = Math.hypot(kx - k.x, ky - k.y);
      return ball < 0.5 || (Math.abs(q[0] - x) < (l.band ? 0.65 : 0.95) && Math.abs(q[1] - y) < 1.45) ? [{ i, far: Math.min(ball, Math.hypot(q[0] - x, q[1] - y)) }] : [];
    });
    if (levers.length) return { kind: 'lever', id: String(levers.reduce((a, b) => (b.far < a.far ? b : a)).i) };
    const b = this.bridges?.hit(p) ?? -1;
    if (b >= 0) return { kind: 'lever', id: String(b) };
    if (v.scene === 'bench' && v.tap)
      for (const q of v.parts) {
        const [x, y] = l.part(q), s = l.scaleOf(q.id);
        if (Math.abs(p[0] - x) < 0.95 * s && Math.abs(p[1] - y) < 0.8 * s) return { kind: 'tap', id: q.id };
      }
    const hit = (w: WireActor) => w.group.visible && (w.distance(this.at(e, 0.8)) < 0.32 || w.distance(p) < 0.24);
    if (v.scene === 'bench' && v.touch) for (const [k, w] of this.wires) if (k[0] === 'p' && hit(w)) return { kind: 'touch', id: k.split('>')[0] };
    if (v.scene === 'bench' && v.editable) for (const [k, w] of this.wires) if (hit(w)) return { kind: 'wire', id: 'w' + k };
    return none;
  }

  private down = (e: PointerEvent) => {
    if (e.button || this.drag || !this.view) return;
    this.cam.finish('slide'); // chi ha fretta non aspetta il banco
    const h = this.pick(e), p = this.at(e);
    if (h.kind === 'touch') return this.ev.touch(h.id);
    if (h.kind === 'tap') return this.ev.tapPart(h.id);
    if (h.kind === 'cross') return this.ev.removeSelected();
    if (h.kind === 'probe') return this.ev.probe(h.id);
    if (h.kind === 'lever') {
      const i = Number(h.id);
      if (!this.view.levers[i]?.button) return this.ev.press(i);
      this.held.set(e.pointerId, i);
      this.canvas.setPointerCapture(e.pointerId); // se il dito scivola via il pulsante torna su lo stesso
      return this.ev.press(i);
    }
    if (h.kind === 'wire') return this.ev.select(h.id);
    if (h.kind === 'none') return this.ev.select(null);
    const wire = { by: e.pointerId, kind: 'wire' as const, detached: null, target: null, p, start: [e.clientX, e.clientY] as XY, moved: false };
    if (h.kind === 'pin') this.drag = { ...wire, from: h.id, origin: h.id, close: this.around(p, reach(e)), flag: null };
    else if (h.kind === 'flag') {
      const to = h.id.split('>')[1];
      this.drag = { ...wire, from: to, origin: to, close: [to], flag: h.id };
    }
    else {
      const [x, y] = this.layout.part(this.view.parts.find((q) => q.id === h.id)!);
      this.drag = { by: e.pointerId, kind: 'part', id: h.id, off: [x - p[0], y - p[1]], grip: [x - p[0], y - p[1]], p, start: [e.clientX, e.clientY], moved: false };
    }
    this.canvas.setPointerCapture(e.pointerId);
  };

  /** Inizio del trascinamento di un pezzo dalla cassetta (che è HTML). Risolve true se è stato trascinato davvero. */
  dragFromTray(type: Piece, e: PointerEvent) {
    if (this.drag) return;
    this.cam.finish('slide');
    this.drag = { by: e.pointerId, kind: 'tray', type, p: this.at(e, 1), start: [e.clientX, e.clientY], moved: false };
    const move = (q: PointerEvent) => this.move(q);
    const end = (q: PointerEvent) => {
      if (q.pointerId !== e.pointerId) return;
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', end);
      removeEventListener('pointercancel', end);
      if (q.type === 'pointerup') this.up(q);
      else this.cancel(q);
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', end);
    addEventListener('pointercancel', end);
  }

  private move = (e: PointerEvent) => {
    const d = this.drag;
    if (!d) {
      if (e.pointerType === 'mouse' && e.currentTarget === this.canvas) {
        const k = this.pick(e).kind;
        this.canvas.style.cursor = k === 'none' ? '' : k === 'part' ? 'grab' : 'pointer';
      }
      return;
    }
    if (d.by !== e.pointerId) return;
    if (!d.moved) {
      if (Math.hypot(e.clientX - d.start[0], e.clientY - d.start[1]) < 8) return;
      d.moved = true;
      this.ev.drag('pick');
      if (d.kind === 'wire') this.take(d, d.origin);
    }
    d.p = this.at(e, d.kind === 'tray' ? 1 : WIRE_Z);
    // il pezzo sale un po' sopra il dito: così si vede dove va a finire
    const rise = e.pointerType === 'touch' && this.view!.loose ? Math.min(0.75, Math.hypot(e.clientX - d.start[0], e.clientY - d.start[1]) * 0.018) : 0;
    if (d.kind === 'part') d.off = [d.grip[0], d.grip[1] + rise];
    else if (d.kind === 'tray') d.p[1] += rise;
    if (d.kind === 'wire') {
      // con due morsetti sotto il dito, quello giusto si capisce da dove si va a finire
      const goal = d.close.length > 1 ? this.near(d.p, 1.05, (t) => !d.close.includes(t)) : null;
      const from = goal && d.close.find((t) => isOutput(t) !== isOutput(goal));
      if (from && from !== d.origin) this.take(d, from);
      const t = this.near(d.p, 1.05, (t) => isOutput(t) !== isOutput(d.from));
      if (t && t !== d.target) this.ev.drag('snap');
      d.target = t;
      const end = t ? this.pinAt(t) : d.p, a = this.pinAt(d.from), z = t ? WIRE_Z : 1;
      this.temp.gauge(this.big(isOutput(d.from) ? d.from : t));
      if (isOutput(d.from)) this.temp.shape(a, end, WIRE_Z, z);
      else this.temp.shape(end, a, z, WIRE_Z);
      this.temp.set(t ? 1 : null, false, !t);
      this.temp.group.visible = true;
    } else if (d.kind === 'part') {
      this.parts.get(d.id)?.move([d.p[0] + d.off[0], d.p[1] + d.off[1]], 0.7, true);
      this.drawBeads();
    } else {
      if (!this.ghost) {
        this.ghost = still(d.type);
        this.ghost.scale.setScalar(this.layout.partScale);
        this.deck.add(this.ghost);
      }
      this.ghost.position.set(d.p[0], d.p[1], 1);
    }
    this.drawPins();
    this.drawWires();
    if (d.kind === 'part') this.drawBeads();
    this.placeCross();
  };

  /** Il filo parte da questo morsetto. Se è un ingresso già occupato si stacca il suo; dove i fili possono incontrarsi se ne aggiunge un altro. */
  private take(d: Extract<Drag, { kind: 'wire' }>, pin: string) {
    const w = isOutput(pin) || isElectric(this.view!) ? undefined : this.view!.wires.find((w) => w.to === pin);
    d.origin = pin;
    d.from = w?.from ?? pin;
    d.detached = w ? wireId(w) : null;
  }

  /** I pulsanti tenuti giù, ognuno dal suo dito. */
  private held = new Map<number, number>();
  private letGo(e: PointerEvent) {
    const i = this.held.get(e.pointerId);
    if (i === undefined) return;
    this.held.delete(e.pointerId);
    this.ev.release(i);
  }
  private up = (e: PointerEvent) => {
    this.letGo(e);
    const d = this.drag;
    if (!d || d.by !== e.pointerId) return;
    this.endDrag();
    if (d.kind === 'wire') {
      if (!d.moved) return d.flag ? this.ev.select('w' + d.flag) : this.ev.tapPin(d.origin);
      if (d.detached && d.target && d.detached === d.from + '>' + d.target) return;
      if (d.detached) this.ev.disconnect(d.detached);
      if (d.target) this.ev.connect(d.from, d.target);
    } else if (d.kind === 'part') {
      if (!d.moved) return this.ev.select(d.id);
      const at: XY = [d.p[0] + d.off[0], d.p[1] + d.off[1]];
      if (this.layout.inside(at)) {
        const n = this.layout.norm(this.layout.settle(at, d.id));
        this.ev.movePart(d.id, n.x, n.y);
      } else this.ev.removePart(d.id);
    } else if (d.moved && this.layout.inside(d.p)) this.ev.place(d.type, this.layout.norm(this.view!.loose ? this.layout.settle(d.p) : d.p));
  };
  private cancel = (e: PointerEvent) => {
    this.letGo(e);
    if (this.drag?.by === e.pointerId) this.endDrag();
  };
  private endDrag() {
    this.drag = null;
    this.temp.group.visible = false;
    if (this.ghost) dispose(this.ghost);
    this.ghost = null;
    if (this.view) this.update(this.view);
  }

  // ---------- tocca a te ----------
  /** Il gioco aspetta una mossa: quello che si può toccare si muove e un anello gli si allarga intorno. */
  beckon({ kind, at }: Turn, strong: boolean) {
    const v = this.view, times = strong ? 3 : 2;
    if (!v || this.drag) return;
    for (const id of at) {
      const i = LEVERS.indexOf(id);
      let p: THREE.Vector3 | undefined, size = 0.8, body: THREE.Object3D | undefined;
      if (kind === 'levers') {
        p = this.levers[i]?.knob;
        this.levers[i]?.wave(times);
      } else if (kind === 'beads') {
        body = this.beads.get(id)?.group;
        p = body?.position.clone().add(new THREE.Vector3(0, 0, 0.5));
        size = 0.7;
      } else if (kind === 'pins') {
        if (this.pins.has(id)) p = new THREE.Vector3(...this.pinAt(id), this.lift(id) + 0.3);
        size = 0.5;
      } else if (this.bridges) {
        p = new THREE.Vector3(...this.bridges.spot(1), 0.9);
        size = 1.2;
      } else {
        const q = v.parts.find((q) => q.id === id);
        if (q) p = new THREE.Vector3(...this.layout.part(q), 0.9);
        body = this.parts.get(id)?.group;
        size = 1.15 * this.layout.scaleOf(id);
      }
      if (!p) continue;
      if (strong) size *= 1.2;
      if (body && !this.calm) {
        const s = kind === 'beads' ? 1 : this.layout.scaleOf(id), b = body;
        this.tw.run(0.5 * times, (k) => b.scale.setScalar(s * (1 + 0.13 * Math.abs(Math.sin(k * times * Math.PI)))), { key: 'call' + id, ease: (t) => t });
      }
      const rings = this.calm ? 1 : times;
      for (let n = 0; n < rings; n++) {
        const m = ping(p, size), end = () => {
          m.material.dispose();
          dispose(m);
        };
        this.deck.add(m);
        if (this.calm) setTimeout(end, 1600);
        else {
          m.visible = false;
          this.tw.run(0.8, (k) => {
            m.visible = true;
            m.scale.setScalar(size * (0.55 + 0.75 * k));
            m.material.opacity = Math.min(1, 2.2 * (1 - k));
          }, { delay: n * 0.5, end });
        }
      }
    }
  }

  // ---------- festa ----------
  /** Quattro misure: qualche scintilla dalla lampada, poi sempre più coriandoli. */
  celebrate(size: Party) {
    const small = size === 'small', n = { small: 22, round: 56, level: 130, chapter: 300 }[size];
    if (this.calm) return;
    if (this.confetti) dispose(this.confetti.mesh);
    const colors = [C.on, C.coral, C.sky, C.pink, C.leverA, C.leverB];
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.12, 0.02), new THREE.MeshStandardMaterial({ roughness: 0.5 }), n);
    m.frustumCulled = false;
    const lamp = this.layout.lamp(this.view?.lamps[0]?.id ?? 'L'), rnd = Math.random;
    const p = Array.from({ length: n }, (_, i) => {
      m.setColorAt(i, new THREE.Color(small ? C.on : colors[i % colors.length]));
      const side = i % 2 ? 1 : -1, turn = (i / n) * Math.PI * 2;
      return {
        x: small ? new THREE.Vector3(lamp[0], lamp[1], 1.4) : new THREE.Vector3(side * this.layout.W * 0.42, -this.layout.H * 0.35, 0.8),
        v: small ? new THREE.Vector3(Math.cos(turn) * (2.5 + rnd() * 2), Math.sin(turn) * (2.5 + rnd() * 2), 2 + rnd() * 2.5) : new THREE.Vector3(-side * (2 + rnd() * 7), 5 + rnd() * 7, 4 + rnd() * 6),
        r: new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6), s: small ? 0.8 + rnd() * 0.5 : 0.7 + rnd() * 0.8,
        wait: size === 'chapter' ? Math.floor(i / 100) * 0.7 : 0, // tre lanci
      };
    });
    this.root.add(m);
    this.confetti = { mesh: m, p, t: 0, life: { small: 1.3, round: 2.8, level: 3.6, chapter: 5 }[size] };
  }

  private loop = (now: number) => {
    this.frame = requestAnimationFrame(this.loop);
    const moving = this.tw.busy || this.cam.busy || !!this.drag || !!this.confetti, live = moving || this.stale;
    const gap = pace({ moving, backdrop: this.backdrop, covered: this.paused, quiet: this.quiet, alone: (now - this.touched) / 1000, seen: this.seen });
    if (!this.stale && now - this.last < gap - 4) return; // i fotogrammi non arrivano mai precisi al millisecondo
    const dt = Math.min(gap ? 0.1 : 0.05, (now - this.last) / 1000 || 0);
    this.last = now;
    this.time += dt;
    this.tw.tick(dt);
    this.cam.tick(dt);
    for (const a of this.lamps.values()) a.thing.tick?.(dt, this.time);
    this.show?.tick?.(dt, this.time);
    for (const b of this.beads.values()) b.tick(this.time, this.calm);
    if (!this.calm) this.bridges?.tick(this.time);
    if (this.shown.from && this.time > this.shown.till) {
      this.shown.from = '';
      if (this.view) this.drawWires();
    }
    this.runCurrent(live);
    if (this.confetti) this.runConfetti(dt);
    this.seen = this.watch.look(this.deck, this.bench);
    this.quiet = live ? 0 : this.quiet + dt;
    if (live || this.seen === 2) this.late = true;
    if (!live && !this.seen && !this.late) return; // è tutto come prima
    // le ombre si ridisegnano a ogni fotogramma solo quando si muove qualcosa
    if (this.late && (this.stale || (moving && this.weak < 2) || ++this.tick % (this.weak ? 8 : 3) === 0)) {
      this.renderer.shadowMap.needsUpdate = true;
      this.late = false;
    }
    this.stale = false;
    if (!gap) this.adapt(dt); // se i fotogrammi sono pochi apposta, non è lentezza
    this.renderer.render(this.scene, this.camera);
  };
  /** Sui dispositivi lenti riduce un po' alla volta la risoluzione e le ombre. */
  private adapt(dt: number) {
    this.slow = dt > 0.042 ? this.slow + 1 : Math.max(0, this.slow - 1);
    if (this.slow < 45 || this.weak >= 2) return;
    this.slow = 0;
    this.weak++;
    this.renderer.setPixelRatio(Math.min(this.weak === 1 ? 1.4 : 1, devicePixelRatio));
    this.fit();
  }
  private runCurrent(live: boolean) {
    const flows: Flow[] = [...(this.bridges?.flows() ?? []), ...[...this.wires.values()].filter((w) => w.value === 1 && !w.travelling && w.group.visible)];
    const m = new THREE.Matrix4();
    let i = 0;
    const ends = this.view?.digits ? 0.4 : 0; // non passare sopra le cifre dei morsetti
    for (const f of flows) {
      const size = f.size ?? 1;
      const n = f.even ? Math.ceil(f.length / 0.52) : Math.max(1, Math.round(f.length / 0.52)), gap = f.even ? 0.52 / f.length : 1 / n;
      const off = this.calm ? 0 : ((this.time * 1.25) / f.length) % gap;
      for (let k = 0; k < n && i < BEADS; k++) {
        const t = Math.min(1, k * gap + off);
        if (t * f.length < ends || (1 - t) * f.length < ends) continue;
        f.at(t, tmp);
        this.current.setMatrixAt(i++, m.makeScale(size, size, size).setPosition(tmp));
      }
    }
    if (!this.calm || live) this.current.instanceMatrix.needsUpdate = true;
    this.current.count = i;
  }
  private runConfetti(dt: number) {
    const c = this.confetti!, m = new THREE.Matrix4(), q = new THREE.Quaternion();
    c.t += dt;
    c.p.forEach((p, i) => {
      if (c.t < p.wait) return void c.mesh.setMatrixAt(i, m.makeScale(0, 0, 0));
      if (p.x.z > 0.12) {
        p.v.z -= 11 * dt;
        p.v.multiplyScalar(1 - 1.1 * dt);
        p.x.addScaledVector(p.v, dt);
        p.r.x += dt * 7;
        p.r.y += dt * 5;
      } else p.x.z = 0.12;
      const s = p.s * Math.max(0, Math.min(1, c.life - c.t));
      c.mesh.setMatrixAt(i, m.compose(p.x, q.setFromEuler(p.r), tmp.setScalar(Math.max(0.001, s))));
    });
    c.mesh.instanceMatrix.needsUpdate = true;
    if (c.t > c.life + 0.1) {
      dispose(c.mesh);
      c.mesh.removeFromParent();
      this.confetti = null;
    }
  }
}
