// Gli oggetti che la macchina fa funzionare: lampada, frigo, cassaforte, campanello, parcheggio, scale.
import * as THREE from 'three';
import type { Bit } from '../game/circuit';
import type { ObjectKind } from '../game/levels';
import { C, Label, ball, box, disc, ease, glowTexture, mat, mesh, type Tweens } from './kit';

export interface Thing {
  group: THREE.Group;
  set(value: Bit | null, levers: Bit[], instant: boolean): void;
  tick?(dt: number, time: number): void;
}

let glow: THREE.Texture;
class Light {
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

function bulb(tw: Tweens): Thing {
  const group = new THREE.Group();
  const off = new THREE.Color('#dcebe8'), on = new THREE.Color('#6b4c00'), black = new THREE.Color('#000'), hotc = new THREE.Color('#ffd94f');
  const glass = new THREE.MeshStandardMaterial({ color: off, roughness: 0.12, metalness: 0, transparent: true, opacity: 0.8 });
  const pts = [[0, 1.02], [0.3, 0.97], [0.58, 0.78], [0.72, 0.45], [0.7, 0.12], [0.52, -0.22], [0.34, -0.48], [0.3, -0.62]].map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(36), 36);
  group.add(mesh(g, glass, 0, 0, 0.72));
  const fil = new THREE.CatmullRomCurve3([[-0.14, -0.5], [-0.2, 0.1], [-0.07, 0.3], [0.07, 0.1], [0.2, 0.3], [0.14, -0.5]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
  const fm = new THREE.MeshStandardMaterial({ color: '#7b5a3a' });
  group.add(mesh(new THREE.TubeGeometry(fil, 40, 0.03, 8), fm, 0, 0, 0.72));
  for (let i = 0; i < 3; i++) {
    const r = mesh(new THREE.TorusGeometry(0.3 - i * 0.02, 0.075, 10, 28), mat('#8a979b', { rough: 0.3, metal: 0.8 }), 0, -0.68 - i * 0.14, 0.72);
    r.rotation.x = Math.PI / 2;
    group.add(r);
  }
  const base = mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.42, 24), mat('#6f7d82', { rough: 0.35, metal: 0.7 }), 0, -0.86, 0.72);
  group.add(base, box(0.9, 0.34, 0.5, mat(C.woodDark), 0, -1.1, 0.25));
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
  const brass = new THREE.MeshStandardMaterial({ color: C.brass, roughness: 0.28, metalness: 0.65, side: THREE.DoubleSide, emissive: '#ffb300', emissiveIntensity: 0 });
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

export const THINGS: Record<ObjectKind, (tw: Tweens) => Thing> = { bulb, fridge, safe, bell, park, stairs };

/** La cupola che nasconde la lampada durante le previsioni. */
export class Cover {
  group = new THREE.Group();
  private on = false;
  constructor(private tw: Tweens) {
    const g = new THREE.SphereGeometry(1.32, 36, 20, 0, Math.PI * 2, 0, Math.PI / 2);
    g.rotateX(Math.PI / 2);
    const dome = mesh(g, mat(C.coral, { rough: 0.35 }), 0, 0, 0.1);
    dome.scale.z = 1.35;
    const rim = mesh(new THREE.TorusGeometry(1.32, 0.09, 12, 44), mat(C.brass, { metal: 0.6, rough: 0.3 }), 0, 0, 0.14);
    const q = new Label(1.3, 1.3, 118).text('?', '#ffffff');
    q.position.set(0, -0.45, 1.86);
    q.rotation.x = 0.35;
    q.renderOrder = 5;
    q.material.depthTest = false;
    this.group.add(dome, rim, q);
    this.group.visible = false;
  }
  show(on: boolean, instant: boolean) {
    if (on === this.on && !instant) return;
    this.on = on;
    if (on) this.group.visible = true;
    this.tw.run(instant ? 0.001 : on ? 0.5 : 0.35, (k) => {
      const x = on ? 1 - k : k;
      this.group.position.z = x * 5;
      this.group.scale.setScalar(Math.max(0.001, 1 - x * 0.7));
    }, { key: this, ease: on ? ease.bounce : ease.inOut, end: () => (this.group.visible = on) });
  }
}
