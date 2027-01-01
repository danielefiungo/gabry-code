// Gli oggetti dei numeri e delle decisioni a tre leve: le torte con le candeline, il dado e il palco con i tre giudici.
import * as THREE from 'three';
import { LEVER_TINTS } from '../game/view';
import { halo } from './components';
import { C, Label, box, disc, ease, mat, mesh, metal, rod } from './kit';
import { Light, doll, dot, slider, weld, type Make } from './objects';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Una torta con le sue candeline: si accendono tutte insieme, e insieme fanno il numero. */
const cake = (n: 1 | 2 | 4, tint: string): Make => (tw) => {
  const group = new THREE.Group(), body = new THREE.Group(), cream = mat('#fff6e6', { rough: 0.55 }), sponge = mat('#e9b872', { rough: 0.85 }), icing = mat(tint, { rough: 0.45 });
  body.add(
    mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.86, 40), sponge, 0, -0.88, 0),
    mesh(new THREE.CylinderGeometry(1.12, 1.12, 0.16, 40), cream, 0, -0.92, 0),
    mesh(new THREE.CylinderGeometry(1.16, 1.14, 0.24, 40), icing, 0, -0.4, 0),
  );
  // la glassa che cola
  for (let i = 0; i < 11; i++) {
    const a = ((i + 0.5) / 11) * Math.PI, long = [0.34, 0.2, 0.28][i % 3];
    body.add(mesh(new THREE.CapsuleGeometry(0.11, long, 4, 10), icing, Math.cos(a) * 1.11, -0.5 - long / 2, Math.sin(a) * 1.11));
  }
  // il banco si guarda un po' dal basso: la torta è schiacciata e poggia su un vassoio che ne nasconde il fondo
  body.scale.z = 0.34;
  body.position.z = 0.5;
  group.add(body, box(2.7, 0.14, 0.92, mat('#dfe5e6', { rough: 0.3 }), 0, -1.38, 0.5, 0.06));
  weld(group);
  const flames = new THREE.Group(), fire = new THREE.MeshStandardMaterial({ color: '#ffb52e', emissive: '#ff8a1e', emissiveIntensity: 1.4, roughness: 0.4 });
  const spots = { 1: [0], 2: [-0.4, 0.4], 4: [-0.81, -0.27, 0.27, 0.81] }[n];
  const tips = spots.map((x, i) => {
    const z = 0.6;
    group.add(mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.78, 14), mat(i % 2 ? '#ffffff' : C.coral, { rough: 0.4 }), x, 0.08, z), rod(V(x, 0.46, z), V(x, 0.56, z), 0.018, mat(C.ink)));
    const f = mesh(new THREE.SphereGeometry(0.17, 14, 12), fire, x, 0.74, z);
    f.scale.set(0.8, 1.55, 0.8);
    f.castShadow = false;
    const h = halo('#ffc14a', 1.5, 0.3, true);
    h.position.set(x, 0.74, z + 0.1);
    flames.add(f, h);
    return f;
  });
  group.add(flames);
  const light = new Light(3.4, 6, 1.4);
  light.group.position.y = 0.7;
  group.add(light.group);
  let on = 0;
  const burn = slider(tw, 0.28, (x) => {
    on = x;
    flames.visible = x > 0.02;
    flames.scale.y = 0.4 + 0.6 * x;
    flames.position.y = 0.44 * (1 - x) * 0.6;
    light.level(x * 0.7);
  }, ease.out);
  return {
    group,
    set: (v, _levers, instant) => burn(v, instant),
    tick(_dt, t) {
      if (on && !tw.calm) tips.forEach((f, i) => f.scale.set(0.8 + 0.08 * Math.sin(t * 9 + i * 2), 1.55 + 0.16 * Math.sin(t * 13 + i * 1.7), 0.8));
    },
  };
};

/** I puntini del dado, un gruppo per lampada: due angoli, gli altri due, i due di lato, quello in mezzo. */
const PIPS: [number, number][][] = [[[1, 1], [-1, -1]], [[-1, 1], [1, -1]], [[-1, 0], [1, 0]], [[0, 0]]];
/** Una tesserina accanto al morsetto: fa vedere quali puntini accende. */
const tile = (n: number): Make => () => {
  const group = new THREE.Group(), faint = mat('#d9d2c4', { rough: 0.6 }), dark = mat(C.ink, { rough: 0.35 }), lit = mat(C.on, { rough: 0.35, glow: 0.4 });
  group.add(box(2.1, 2.1, 0.22, mat(C.white, { rough: 0.5 }), 0, 0, 0.11, 0.3));
  PIPS.forEach((list, i) => i !== n && list.forEach(([x, y]) => group.add(disc(0.14, 0.03, faint, x * 0.6, y * 0.6, 0.23, 16))));
  weld(group);
  const mine = PIPS[n].map(([x, y]) => disc(0.27, 0.06, dark, x * 0.6, y * 0.6, 0.24, 22));
  group.add(...mine);
  return { group, set: (v) => mine.forEach((m) => (m.material = v ? lit : dark)) };
};
/** Il dado grande: raccoglie tutti e quattro i fili. */
const die: Make = (tw) => {
  const group = new THREE.Group(), turn = new THREE.Group(), ink = mat('#17100c', { rough: 0.9 });
  turn.add(box(2.5, 2.5, 0.9, mat('#fffaf0', { rough: 0.35 }), 0, 0, 0.55, 0.42));
  const show = PIPS.map((list) => {
    const pips = list.map(([x, y]) => {
      turn.add(disc(0.25, 0.02, mat('#ece4d4', { rough: 0.7 }), x * 0.72, y * 0.72, 1.005, 24));
      const p = disc(0.29, 0.05, ink, x * 0.72, y * 0.72, 1.02, 28);
      turn.add(p);
      return p;
    });
    return slider(tw, 0.24, (x) => pips.forEach((p) => {
      p.visible = x > 0.02;
      p.scale.setScalar(Math.max(0.01, x));
    }), ease.back);
  });
  group.add(turn);
  const shake = { k: 0 };
  let was = '';
  return {
    group,
    set(_v, _levers, instant, all = []) {
      show.forEach((s, i) => s(all[i], instant));
      const now = all.join('');
      if (!instant && was && now !== was && !tw.calm) tw.run(0.4, (k) => (turn.rotation.z = Math.sin(k * Math.PI * 3) * 0.12 * (1 - k)), { key: shake, ease: (t) => t });
      was = now;
    },
  };
};

/** Il palco dei talenti: davanti tre giudici con la paletta, dietro il sipario che si apre. */
const talent: Make = (tw) => {
  const group = new THREE.Group(), wood = mat('#c79a63', { rough: 0.7 }), gold = mat(C.brass, { rough: 0.3, metal: 0.5 }), night = mat('#33284f', { rough: 0.9 }), velvet = mat('#c23a4b', { rough: 0.75 }), fold = mat('#a02c3d', { rough: 0.8 });
  group.add(box(2.7, 0.2, 1.1, wood, 0, -0.86, 0.6, 0.04), box(2.7, 2.5, 0.12, night, 0, 0.36, 0.1, 0.05), box(0.16, 2.5, 0.3, gold, -1.32, 0.36, 0.34, 0.04), box(0.16, 2.5, 0.3, gold, 1.32, 0.36, 0.34, 0.04), box(2.8, 0.3, 0.34, gold, 0, 1.55, 0.36, 0.06));
  // la mantovana, a festoni
  for (let i = 0; i < 6; i++) group.add(disc(0.23, 0.1, i % 2 ? fold : velvet, -1.05 + i * 0.42, 1.32, 0.62, 20));
  for (const x of [-0.5, 0.1, 0.55]) group.add(mesh(new THREE.OctahedronGeometry(0.07), mat('#ffe9a8', { rough: 0.4, glow: 0.3 }), x, 0.95 - Math.abs(x) * 0.4, 0.2));
  weld(group);
  // chi canta, con il microfono
  const star = new THREE.Group();
  star.add(doll('#ff8fc0', '#5a3a24'), rod(V(0.3, 0, 0.12), V(0.3, 0.56, 0.12), 0.03, metal('steel')), dot(0.09, mat(C.ink, { rough: 0.3 }), 0.27, 0.64, 0.14));
  star.position.set(0, -0.76, 0.42);
  star.scale.setScalar(1.35);
  group.add(star);
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.78, 2.0, 28, 1, true), new THREE.MeshBasicMaterial({ color: '#fff0b0', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  cone.position.set(0, 0.3, 0.42);
  group.add(cone);
  const notes = [-0.62, 0.66].map((x, i) => {
    const g = new THREE.Group(), m = mat(i ? C.on : '#8fe0d8', { rough: 0.3, glow: 0.4 });
    g.add(dot(0.09, m, 0, 0, 0), rod(V(0.075, 0, 0), V(0.075, 0.32, 0), 0.02, m), box(0.14, 0.05, 0.03, m, 0.13, 0.3, 0, 0.01));
    g.position.set(x, 0.4, 0.66);
    group.add(g);
    return g;
  });
  // il sipario: due teli a pieghe che si stringono ai lati
  const curtains = [-1, 1].map((s) => {
    const g = new THREE.Group();
    for (let i = 0; i < 6; i++) g.add(mesh(new THREE.CylinderGeometry(0.13, 0.15, 2.06, 12), i % 2 ? fold : velvet, s * (0.11 + i * 0.205), 0, 0));
    weld(g);
    g.position.set(0, 0.28, 0.98);
    group.add(g);
    return g;
  });
  // i giudici, di spalle: ognuno alza la paletta del colore della sua leva
  const raise = [0, 1, 2].map((i) => {
    const x = (i - 1) * 0.82, who = doll(LEVER_TINTS[i], ['#5a3a24', '#c9772c', '#2a3a6a'][i]);
    who.position.set(x, -1.5, 1.3);
    who.scale.setScalar(0.78);
    who.rotation.y = Math.PI;
    const arm = new THREE.Group(), face = disc(0.24, 0.07, mat(LEVER_TINTS[i], { rough: 0.35 }), 0, 0.62, 0, 28);
    // la spunta bianca vuol dire sì
    arm.add(rod(V(0, 0, 0), V(0, 0.5, 0), 0.035, metal('steel')), face, rod(V(-0.1, 0.62, 0.05), V(-0.02, 0.53, 0.05), 0.03, mat('#ffffff')), rod(V(-0.02, 0.53, 0.05), V(0.12, 0.72, 0.05), 0.03, mat('#ffffff')));
    arm.position.set(x + 0.24, -1.2, 1.42);
    group.add(who, arm);
    return slider(tw, 0.3, (k) => {
      arm.rotation.z = -1.5 * (1 - k);
      arm.scale.setScalar(0.55 + 0.45 * k);
      arm.visible = k > 0.03;
    }, ease.back);
  });
  group.add(box(2.7, 0.34, 0.24, wood, 0, -1.42, 1.62, 0.05));
  let on = 0;
  const open = slider(tw, 0.7, (x) => {
    on = x;
    curtains.forEach((g, i) => {
      g.scale.x = 1 - 0.76 * x;
      g.position.x = (i ? 1 : -1) * 0.94 * x;
    });
    cone.material.opacity = 0.3 * x;
    notes.forEach((g) => (g.visible = x > 0.9));
  });
  group.scale.setScalar(0.94);
  return {
    group: new THREE.Group().add(group),
    set(v, levers, instant) {
      raise.forEach((f, i) => f(levers[i], instant));
      open(v, instant);
    },
    tick(_dt, t) {
      if (tw.calm) return;
      star.rotation.z = on > 0.9 ? Math.sin(t * 5) * 0.09 : 0;
      star.position.y = -0.76 + (on > 0.9 ? Math.abs(Math.sin(t * 5)) * 0.06 : 0);
      notes.forEach((g, i) => (g.position.y = 0.42 + ((t * 0.35 + i * 0.5) % 1) * 0.4));
    },
  };
};

/** Quanto vale un filo: tanti puntini quanti ne conta. */
const DOTS: Record<1 | 2 | 4, [number, number][]> = { 1: [[0, 0]], 2: [[-0.42, 0], [0.42, 0]], 4: [[-0.42, 0.42], [0.42, 0.42], [-0.42, -0.42], [0.42, -0.42]] };
const worth = (n: 1 | 2 | 4): Make => () => {
  const group = new THREE.Group(), dark = mat(C.ink, { rough: 0.35 }), lit = mat(C.on, { rough: 0.35, glow: 0.4 });
  group.add(box(2.1, 2.1, 0.22, mat(C.white, { rough: 0.5 }), 0, 0, 0.11, 0.3));
  const dots = DOTS[n].map(([x, y]) => disc(0.3, 0.06, dark, x, y, 0.24, 22));
  group.add(...dots);
  return { group, set: (v) => dots.forEach((m) => (m.material = v ? lit : dark)) };
};
/** Il numero scritto dalle lampade, dalla più grande a quella che vale uno. */
export const numberOf = (all: (0 | 1 | null)[]) => (all.includes(null) || !all.length ? null : all.reduce((n: number, v) => 2 * n + v!, 0));

/** Il gommone: chi sale lo decidono le leve, quanti sono lo dice la macchina, sul cartello. */
const dinghy: Make = (tw) => {
  const group = new THREE.Group(), boat = new THREE.Group(), rubber = mat('#ff8a3d', { rough: 0.45 }), stripe = mat('#ffffff', { rough: 0.5 }), sea = mat('#3aa6c9', { rough: 0.25 });
  // il bordo gonfio, visto di fianco: un salsicciotto con la prua che si alza
  const side = new THREE.CatmullRomCurve3([V(-1.2, 0.12, 0), V(-1.05, -0.12, 0), V(-0.4, -0.2, 0), V(0.5, -0.2, 0), V(1.05, -0.08, 0), V(1.32, 0.24, 0)]);
  for (const z of [0.28, 0.98]) boat.add(mesh(new THREE.TubeGeometry(side, 40, 0.25, 14), rubber, 0, -0.62, z), dot(0.25, rubber, -1.2, -0.5, z), dot(0.25, rubber, 1.32, -0.38, z));
  boat.add(box(0.1, 0.52, 0.06, stripe, -0.75, -0.8, 1.22, 0.02), box(0.1, 0.52, 0.06, stripe, 0.8, -0.79, 1.22, 0.02), box(2.1, 0.12, 0.7, mat('#b35a22', { rough: 0.8 }), 0, -0.76, 0.62, 0.04));
  weld(boat);
  const people = [0, 1, 2].map((i) => {
    const who = doll(LEVER_TINTS[i], ['#5a3a24', '#c9772c', '#2a3a6a'][i]);
    who.scale.setScalar(0.92);
    boat.add(who);
    return slider(tw, 0.45, (k) => {
      who.visible = k > 0.03;
      who.position.set((i - 1) * 0.66, -0.72 + Math.sin(k * Math.PI) * 0.55, 0.62); // sale con un saltello
      who.scale.setScalar(0.3 + 0.62 * k);
    });
  });
  // il cartello, piantato a poppa
  const board = new Label(0.84, 0.84, 112), pole = new THREE.Group();
  pole.add(rod(V(0, -0.8, 0), V(0, 0.7, 0), 0.05, metal('steel')), box(1.12, 1.0, 0.14, mat('#f7efdc', { rough: 0.5 }), 0, 1.05, 0, 0.1), box(1.24, 1.12, 0.1, mat('#7c5cc4', { rough: 0.45 }), 0, 1.05, -0.05, 0.12));
  board.position.set(0, 1.05, 0.09);
  pole.add(board);
  pole.position.set(0, 0.1, 0.16);
  boat.add(pole);
  const waves = [0, 1].map((n) => {
    const g = new THREE.Group();
    for (let i = 0; i < 7; i++) g.add(mesh(new THREE.SphereGeometry(0.3, 16, 10), n ? sea : mat('#2b8db0', { rough: 0.3 }), -1.35 + i * 0.45, 0, 0));
    weld(g);
    g.scale.y = 0.55;
    g.position.set(n ? 0 : 0.2, -1.12 + (n ? 0 : 0.07), n ? 1.5 : 1.25);
    group.add(g);
    return g;
  });
  group.add(boat, box(3, 0.36, 1.5, sea, 0, -1.3, 0.76, 0.08));
  group.scale.setScalar(0.92);
  return {
    group: new THREE.Group().add(group),
    set(_v, levers, instant, all = []) {
      people.forEach((f, i) => f(levers[i], instant));
      board.text(String(numberOf(all) ?? '?'));
    },
    tick(_dt, t) {
      if (tw.calm) return;
      boat.rotation.z = Math.sin(t * 1.4) * 0.03;
      boat.position.y = Math.sin(t * 1.9) * 0.035;
      waves.forEach((g, i) => (g.position.x = (i ? 0 : 0.2) + Math.sin(t * 1.1 + i * 2) * 0.08));
    },
  };
};

/** La calcolatrice: in alto il conto scritto dalle leve, sotto il risultato della macchina. */
const calculator: Make = () => {
  const group = new THREE.Group(), keys = [mat('#fffaf0', { rough: 0.5 }), mat('#ffb54a', { rough: 0.45 })];
  group.add(box(2.5, 3.0, 0.5, mat('#7c5cc4', { rough: 0.4 }), 0, 0, 0.3, 0.22), box(2.12, 1.62, 0.1, mat('#3b2a63', { rough: 0.5 }), 0, 0.5, 0.55, 0.1), box(1.98, 1.48, 0.06, mat('#d5e6c0', { rough: 0.35 }), 0, 0.5, 0.6, 0.08));
  for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) group.add(box(0.42, 0.36, 0.2, keys[c === 3 ? 1 : 0], -0.8 + c * 0.535, -0.68 - r * 0.46, 0.6, 0.08));
  weld(group);
  const sum = new Label(1.9, 0.52, 104, 700), out = new Label(1.9, 0.9, 122);
  sum.position.set(0, 0.91, 0.65);
  out.position.set(0, 0.25, 0.65);
  group.add(sum, out);
  return {
    group,
    set(_v, levers, _instant, all = []) {
      sum.text(`${2 * (levers[0] ?? 0) + (levers[1] ?? 0)} + ${2 * (levers[2] ?? 0) + (levers[3] ?? 0)}`);
      out.text('= ' + (numberOf(all) ?? '?'));
    },
  };
};

export const NUMBERS = {
  dots4: worth(4), dots2: worth(2), dots1: worth(1), dinghy, calculator, cake4: cake(4, LEVER_TINTS[0]), cake2: cake(2, LEVER_TINTS[1]), cake1: cake(1, LEVER_TINTS[2]), pips0: tile(0), pips1: tile(1), pips2: tile(2), pips3: tile(3), die, talent };
