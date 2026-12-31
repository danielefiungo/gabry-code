// Al luna park: ruota panoramica, castello stregato, lanterna, tiro ai barattoli, RIPROVA, tendone del circo, giostra dei cavalli e drago.
import * as THREE from 'three';
import { halo } from './components';
import { C, Label, box, disc, ease, mat, mesh, rod } from './kit';
import { Light, doll, dot, slider, star, weld, type Make } from './objects';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
/** Lampadine del luna park: spente sono ambrate, accese brillano. */
function bulbs(spots: [number, number, number][], r = 0.06) {
  const m = new THREE.MeshStandardMaterial({ color: '#8b7a66', roughness: 0.3 }), g = new THREE.Group();
  for (const [x, y, z] of spots) g.add(mesh(new THREE.SphereGeometry(r, 10, 8), m, x, y, z));
  const dim = new THREE.Color('#8b7a66'), lit = new THREE.Color('#fff0b0'), black = new THREE.Color('#000'), hot = new THREE.Color('#ffb52e');
  return {
    group: weld(g),
    level(x: number) {
      m.color.lerpColors(dim, lit, x);
      m.emissive.lerpColors(black, hot, x);
    },
  };
}
/** Il fondale dipinto: è spesso, così nasconde il filo che arriva da sinistra. */
const backdrop = (color: string) => box(2.5, 2.9, 0.3, mat(color, { rough: 0.8 }), 0, 0.05, 0.15, 0.14);

/** Ruota panoramica: qualcuno che sale (A) e il vento (B) la fanno stare ferma. */
const wheel: Make = (tw) => {
  const group = new THREE.Group(), steel = mat('#eef2f4', { rough: 0.3, metal: 0.3 }), post = mat('#5468a8', { rough: 0.6 });
  const Y = 0.28, R = 0.98;
  group.add(backdrop('#8fd0ee'), box(2.5, 0.26, 1.1, mat('#6dbb55', { rough: 0.9 }), 0, -1.42, 0.6, 0.06));
  for (const z of [0.45, 1.0]) for (const s of [-1, 1]) group.add(rod(V(s * 0.62, -1.32, z), V(0, Y, z), 0.05, post));
  group.add(rod(V(0, Y, 0.35), V(0, Y, 1.1), 0.09, post));
  // pedana per salire, e manica a vento
  group.add(box(0.72, 0.16, 0.5, mat(C.wood), -0.86, -1.24, 0.92, 0.04), rod(V(1.14, -1.3, 1.16), V(1.14, 0.1, 1.16), 0.03, steel));
  weld(group);
  const spin = new THREE.Group();
  spin.position.set(0, Y, 0);
  for (const z of [0.52, 0.94]) {
    spin.add(mesh(new THREE.TorusGeometry(R, 0.035, 8, 48), steel, 0, 0, z), mesh(new THREE.TorusGeometry(R * 0.55, 0.022, 8, 36), steel, 0, 0, z));
    for (let i = 0; i < 6; i++) spin.add(rod(V(0, 0, z), V(Math.cos((i / 6) * TAU) * R, Math.sin((i / 6) * TAU) * R, z), 0.025, steel));
  }
  weld(spin);
  const lamps = bulbs(Array.from({ length: 18 }, (_, i) => [Math.cos(((i + 0.5) / 18) * TAU) * R, Math.sin(((i + 0.5) / 18) * TAU) * R, 0.99]), 0.045);
  spin.add(lamps.group);
  group.add(spin);
  const tints = [C.coral, C.on, C.leverB, C.sky, C.pink, C.leverA];
  const cabins = tints.map((c) => {
    const g = new THREE.Group(), m = mat(c, { rough: 0.35 });
    g.add(box(0.38, 0.2, 0.34, m, 0, -0.3, 0, 0.06), box(0.42, 0.07, 0.38, m, 0, -0.03, 0, 0.03));
    for (const x of [-0.15, 0.15]) g.add(box(0.03, 0.26, 0.03, steel, x, -0.15, 0.13, 0.01));
    group.add(weld(g));
    return g;
  });
  const light = new Light(3.6, 6, 0.4);
  light.group.position.y = Y;
  const guest = doll(C.leverA, '#5a3a24'), sock = new THREE.Group();
  sock.position.set(1.14, 0.06, 1.16);
  for (let i = 0; i < 4; i++) {
    const r = mesh(new THREE.CylinderGeometry(0.1 - i * 0.015, 0.115 - i * 0.015, 0.17, 14), mat(i % 2 ? '#ffffff' : C.leverB, { rough: 0.6 }), 0, -0.09 - i * 0.165, 0);
    sock.add(r);
  }
  weld(sock);
  const gusts = [0, 1, 2, 3, 4].map((i) => {
    const m = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0 }), b = new THREE.Mesh(new THREE.PlaneGeometry(0.6 + (i % 2) * 0.3, 0.07), m);
    b.position.set(0, 1.2 - i * 0.5, 1.35);
    group.add(b);
    return b;
  });
  group.add(light.group, guest, sock);
  const lights = slider(tw, 0.3, (x) => {
    lamps.level(x);
    light.level(x * 0.35);
  }, ease.out);
  const board = slider(tw, 0.6, (x) => {
    guest.visible = x > 0.01;
    guest.position.set(-1.1 + 0.28 * x, -1.16 + Math.abs(Math.sin(x * Math.PI * 3)) * 0.08, 1);
    guest.scale.setScalar(Math.max(0.001, Math.min(1, x * 1.5)) * 0.72);
  });
  let wind = 0;
  const blow = slider(tw, 0.6, (x) => (wind = x));
  let on = false, speed = 0, turn = 0.3;
  const place = () => {
    spin.rotation.z = -turn;
    cabins.forEach((c, i) => {
      const a = (i / 6) * TAU - turn;
      c.position.set(Math.cos(a) * R, Y + Math.sin(a) * R, 0.73);
    });
  };
  place();
  return {
    group,
    set(v, levers, instant) {
      on = !!v;
      if (instant) speed = on ? 0.7 : 0;
      lights(v, instant);
      board(levers[0], instant);
      blow(levers[1], instant);
    },
    tick(dt, t) {
      const calm = tw.calm;
      if (!calm) {
        speed += ((on ? 0.7 : 0) - speed) * Math.min(1, dt * 2.5);
        turn = (turn + speed * dt) % TAU;
      }
      place();
      // la manica a vento si alza e sventola; senza vento pende
      sock.rotation.z = -wind * 1.45 + (calm ? 0 : wind * 0.12 * Math.sin(t * 9));
      gusts.forEach((g, i) => {
        const k = calm ? 0.5 : (t * 0.8 + i * 0.27) % 1;
        g.position.x = 0.95 - 1.9 * k; // soffia verso sinistra, come la manica
        g.material.opacity = wind * 0.9 * Math.sin(k * Math.PI);
      });
    },
  };
};

/** Castello stregato: aprendo la porta (A) dalle torri spunta il fantasma. */
const ghost: Make = (tw) => {
  const group = new THREE.Group(), stone = mat('#8d86a3', { rough: 0.9 }), dark = mat('#6f6887', { rough: 0.9 }), roof = mat('#5a3f8f', { rough: 0.6 });
  group.add(backdrop('#2b2f55'), box(2.5, 0.22, 1.1, mat('#3f5a48', { rough: 0.9 }), 0, -1.42, 0.6, 0.05));
  group.add(disc(0.24, 0.03, mat('#fff3c4', { glow: 0.5 }), 0.86, 1.16, 0.32), disc(0.2, 0.03, mat('#2b2f55', { rough: 0.8 }), 0.77, 1.21, 0.335));
  for (const [x, y] of [[-0.2, 1.3], [0.4, 1.36], [-1.08, 1.32], [1.1, 0.75]]) group.add(disc(0.028, 0.02, mat('#fff3c4', { glow: 0.6 }), x, y, 0.32, 8));
  group.add(box(1.7, 1.5, 0.4, stone, 0, -0.6, 0.85, 0.03));
  for (const x of [-0.45, 0, 0.45]) group.add(box(0.26, 0.24, 0.4, stone, x, 0.24, 0.85, 0.02));
  for (const s of [-1, 1]) {
    group.add(mesh(new THREE.CylinderGeometry(0.3, 0.34, 1.95, 18), stone, s * 0.9, -0.36, 0.85), mesh(new THREE.ConeGeometry(0.42, 0.62, 18), roof, s * 0.9, 0.92, 0.85), box(0.14, 0.26, 0.04, mat('#ffd98a', { glow: 0.5 }), s * 0.9, 0.18, 1.16, 0.02));
    for (const [y, w] of [[-0.2, 0.2], [-0.75, 0.16]]) group.add(box(w, 0.08, 0.02, dark, s * 0.62, y, 1.055, 0.01));
  }
  // la porta ad arco
  const arch = (w: number, h: number) => {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0);
    s.lineTo(w / 2, 0);
    s.lineTo(w / 2, h - w / 2);
    s.absarc(0, h - w / 2, w / 2, 0, Math.PI, false);
    s.closePath();
    return s;
  };
  const flat = (s: THREE.Shape, depth: number, m: THREE.Material, x: number, y: number, z: number) => mesh(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }), m, x, y, z);
  group.add(flat(arch(0.86, 1.1), 0.05, dark, 0, -1.33, 1.04), flat(arch(0.7, 1), 0.02, mat('#1d1830', { rough: 1 }), 0, -1.32, 1.085));
  weld(group);
  const hinge = new THREE.Group();
  hinge.position.set(-0.35, -1.32, 1.12);
  hinge.add(flat(arch(0.7, 1), 0.07, mat('#8a5a32', { rough: 0.7 }), 0.35, 0, 0), dot(0.05, mat(C.brass, { metal: 0.5, rough: 0.3 }), 0.58, 0.45, 0.1));
  for (const y of [0.22, 0.62]) hinge.add(box(0.62, 0.06, 0.02, mat('#3d3440', { rough: 0.6 }), 0.35, y, 0.08, 0.01));
  group.add(weld(hinge));
  // il fantasma: lenzuolo con il fondo a onde
  const boo = new THREE.Group(), sheet = mat('#d3dcf2', { rough: 0.7 }), ink = mat('#2a2440', { rough: 0.4 });
  const pts = [[0.001, 0.52], [0.2, 0.48], [0.35, 0.32], [0.4, 0.08], [0.42, -0.25], [0.48, -0.55]].map(([x, y]) => new THREE.Vector2(x, y));
  const cloth = new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(20), 40), at = cloth.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const y = at.getY(i), a = Math.atan2(at.getZ(i), at.getX(i)), k = Math.max(0, -y) / 0.55;
    at.setY(i, y + Math.sin(a * 7) * 0.09 * k);
  }
  cloth.computeVertexNormals();
  const skin = (sheet.clone() as THREE.MeshStandardMaterial);
  skin.side = THREE.DoubleSide;
  boo.add(mesh(cloth, skin), dot(0.08, ink, -0.14, 0.2, 0.31), dot(0.08, ink, 0.14, 0.2, 0.31));
  const mouth = dot(0.09, ink, 0, -0.02, 0.36);
  mouth.scale.set(0.8, 1.2, 0.5);
  boo.add(mouth);
  for (const s of [-1, 1]) {
    const arm = dot(0.11, skin, s * 0.46, 0.0, 0.12);
    arm.scale.set(1.3, 0.8, 0.8);
    arm.rotation.z = s * 0.7;
    boo.add(arm);
  }
  weld(boo);
  const shine = halo('#bfe4ff', 2.6, 0, true);
  shine.visible = true;
  shine.renderOrder = -1; // dietro al lenzuolo
  boo.add(shine);
  group.add(boo);
  const open = slider(tw, 0.55, (x) => (hinge.rotation.y = -1.9 * x));
  let up = 0;
  const rise = slider(tw, 0.7, (x) => {
    up = x;
    boo.visible = x > 0.02;
    boo.scale.setScalar(0.5 + 0.5 * Math.min(1.1, x));
    shine.material.opacity = 0.5 * Math.min(1, x);
  }, ease.back);
  const pose = (t: number) => boo.position.set(tw.calm ? 0 : Math.sin(t * 1.7) * 0.1 * up, -0.35 + up * 1.15 + (tw.calm ? 0 : Math.sin(t * 2.6) * 0.06 * up), 0.62 + 0.2 * up);
  pose(0);
  return {
    group,
    set(v, levers, instant) {
      open(levers[0], instant);
      rise(v, instant);
      if (instant) pose(0);
    },
    tick: (_dt, t) => pose(t),
  };
};

/** La lanterna del castello, appesa alla sua mensola. */
const lantern: Make = (tw) => {
  const group = new THREE.Group(), iron = mat('#3a3346', { rough: 0.45, metal: 0.3 });
  const glass = new THREE.MeshStandardMaterial({ color: '#9fb0b4', roughness: 0.15, transparent: true, opacity: 0.85 });
  group.add(box(0.2, 1.5, 0.3, iron, -0.85, 0.3, 0.2, 0.05), rod(V(-0.8, 0.95, 0.6), V(0.2, 0.95, 0.6), 0.055, iron), rod(V(-0.8, 0.45, 0.5), V(-0.2, 0.93, 0.58), 0.04, iron), box(0.2, 0.2, 0.5, iron, -0.82, 0.95, 0.4, 0.04));
  weld(group);
  const swing = new THREE.Group(), frame = new THREE.Group();
  swing.position.set(0.2, 0.95, 0.6);
  frame.add(rod(V(0, 0, 0), V(0, -0.22, 0), 0.03, iron), mesh(new THREE.ConeGeometry(0.52, 0.34, 6), iron, 0, -0.38, 0), mesh(new THREE.CylinderGeometry(0.4, 0.34, 0.1, 6), iron, 0, -1.4, 0));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + Math.PI / 6;
    frame.add(rod(V(Math.sin(a) * 0.4, -0.52, Math.cos(a) * 0.4), V(Math.sin(a) * 0.33, -1.38, Math.cos(a) * 0.33), 0.03, iron));
  }
  const pane = mesh(new THREE.CylinderGeometry(0.37, 0.31, 0.84, 6), glass, 0, -0.95, 0), light = new Light(4, 9, 0.2);
  light.group.position.set(0, -0.95, 0);
  swing.add(weld(frame), pane, light.group);
  group.add(swing);
  const off = new THREE.Color('#9fb0b4'), on = new THREE.Color('#fff0b0'), black = new THREE.Color('#000'), hot = new THREE.Color('#ff9d1e');
  let lit = 0;
  const shine = slider(tw, 0.35, (x) => {
    lit = x;
    glass.color.lerpColors(off, on, x);
    glass.emissive.lerpColors(black, hot, x * 0.8);
    light.level(x * 0.75);
  }, ease.out);
  return {
    group,
    set: (v, _l, instant) => shine(v, instant),
    tick(_dt, t) {
      if (tw.calm) return;
      swing.rotation.z = Math.sin(t * 1.3) * 0.05;
      if (lit > 0.5) light.level(lit * (0.72 + 0.06 * Math.sin(t * 11) + 0.04 * Math.sin(t * 17)));
    },
  };
};

/** Tenda a strisce, larga w, che sporge in avanti. */
function awning(w: number, y: number, z: number, color: string) {
  const g = new THREE.Group(), n = 7, q = w / n;
  g.position.set(0, y, z);
  g.rotation.x = -0.5;
  for (let i = 0; i < n; i++) {
    const m = mat(i % 2 ? C.white : color, { rough: 0.5 }), x = (i - (n - 1) / 2) * q;
    g.add(box(q, 0.44, 0.07, m, x, -0.2, 0, 0.02), disc(q / 2, 0.07, m, x, -0.42, 0, 20));
  }
  return g;
}

/** Tiro ai barattoli: quando cadono tutti e due (A e B) salta fuori l'orsetto. */
const cans: Make = (tw) => {
  const group = new THREE.Group(), wood = mat(C.wood), dark = mat(C.woodDark);
  group.add(box(2.4, 2.6, 0.3, mat('#a2405a', { rough: 0.8 }), 0, 0.05, 0.15, 0.06), box(2.3, 0.12, 0.5, dark, 0, -0.38, 0.55, 0.03), box(2.44, 0.7, 0.9, wood, 0, -1.15, 0.6, 0.05), box(2.54, 0.12, 1.06, dark, 0, -0.78, 0.62, 0.03));
  for (const s of [-1, 1]) group.add(box(0.12, 2.3, 0.12, dark, s * 1.16, 0.2, 0.95, 0.03));
  for (const x of [-0.72, 0, 0.72]) group.add(star(0.2, mat(C.on, { rough: 0.4 }), x, -1.18, 1.03));
  group.add(awning(2.54, 1.5, 0.85, C.coral));
  weld(group);
  const fall = [C.leverA, C.leverB].map((c, i) => {
    const g = new THREE.Group(), s = i ? 1 : -1, tin = mat('#c9d2d4', { rough: 0.3, metal: 0.4 });
    g.add(mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.56, 24), mat(c, { rough: 0.4 })), mesh(new THREE.CylinderGeometry(0.265, 0.265, 0.06, 24), tin, 0, 0.28, 0), mesh(new THREE.CylinderGeometry(0.265, 0.265, 0.06, 24), tin, 0, -0.28, 0), star(0.15, mat('#ffffff', { rough: 0.4 }), 0, 0, 0.2));
    group.add(weld(g));
    return slider(tw, 0.6, (x) => {
      // vola indietro, gira e finisce sul bancone
      g.position.set(s * (0.72 + 0.1 * x), -0.02 + Math.sin(Math.min(1, x) * Math.PI) * 0.4 - 0.46 * x, 0.6 + 0.35 * x);
      g.rotation.z = -s * x * (Math.PI * 1.5);
    }, ease.out);
  });
  const bear = new THREE.Group(), fur = mat('#b9793f', { rough: 0.9 }), pale = mat('#f0d2a4', { rough: 0.9 }), ink = mat(C.ink, { rough: 0.3 });
  const body = dot(0.3, fur, 0, 0.26, 0);
  body.scale.set(1, 1.05, 0.8);
  bear.add(body, dot(0.17, pale, 0, 0.25, 0.14), dot(0.27, fur, 0, 0.74, 0.04), dot(0.115, pale, 0, 0.68, 0.26), dot(0.045, ink, 0, 0.73, 0.36), dot(0.036, ink, -0.11, 0.82, 0.26), dot(0.036, ink, 0.11, 0.82, 0.26));
  for (const s of [-1, 1]) bear.add(dot(0.1, fur, s * 0.21, 0.97, 0.02), dot(0.12, fur, s * 0.2, 0.02, 0.16), dot(0.1, fur, s * 0.32, 0.42, 0.1));
  for (const s of [-1, 1]) bear.add(dot(0.07, mat(C.coral, { rough: 0.4 }), s * 0.08, 0.5, 0.27));
  group.add(weld(bear));
  const light = new Light(3.2, 7, 0.4);
  light.group.position.y = 0.25;
  group.add(light.group);
  const win = slider(tw, 0.5, (x) => {
    bear.visible = x > 0.02;
    bear.position.set(0, -0.32 - (1 - x) * 0.3, 0.6);
    bear.scale.setScalar(Math.max(0.001, x) * 0.98);
    light.level(Math.min(1, x) * 0.7);
  }, ease.back);
  let on = false;
  return {
    group,
    set(v, levers, instant) {
      on = !!v;
      fall.forEach((f, i) => f(levers[i], instant));
      win(v, instant);
    },
    tick: (_dt, t) => void (bear.rotation.z = on && !tw.calm ? Math.sin(t * 5) * 0.08 : 0),
  };
};

/** Il cartello RIPROVA. */
const retry: Make = (tw) => {
  const group = new THREE.Group(), sign = new THREE.MeshStandardMaterial({ color: '#22383c', roughness: 0.5 }), txt = new Label(2.1, 0.56, 92);
  group.add(box(2.5, 0.9, 0.24, mat(C.coral, { rough: 0.4 }), 0, 0, 0.4), mesh(new THREE.PlaneGeometry(2.24, 0.64), sign, 0, 0, 0.53), txt);
  for (const x of [-0.8, 0.8]) group.add(box(0.14, 0.8, 0.14, mat(C.woodDark), x, -0.75, 0.32, 0.03));
  txt.position.set(0, 0, 0.55);
  const lamps = bulbs(Array.from({ length: 16 }, (_, i) => [((i % 8) - 3.5) * 0.31, i < 8 ? 0.385 : -0.385, 0.54]), 0.04), light = new Light(3, 5, 0.6);
  group.add(lamps.group, light.group);
  const shine = slider(tw, 0.25, (x) => {
    lamps.level(x);
    light.level(x * 0.5);
  }, ease.out);
  return {
    group,
    set(v, _l, instant) {
      sign.color.set(v ? C.on : '#22383c');
      sign.emissive.set(v ? '#ffb300' : '#000');
      sign.emissiveIntensity = 0.45;
      txt.text('RIPROVA', v ? C.ink : '#4f6d72');
      shine(v, instant);
    },
  };
};

/** Tendone del circo: entrano il clown (A) e il mago (B). */
const tent: Make = (tw) => {
  const group = new THREE.Group(), red = mat('#e2553d', { rough: 0.6 }), cream = mat(C.white, { rough: 0.6 }), Z = 0.62;
  group.add(backdrop('#33407e'), box(2.5, 0.24, 1.25, mat('#c79a5c', { rough: 0.9 }), 0, -1.43, 0.66, 0.05));
  for (const [x, y] of [[-1.05, 1.2], [-0.6, 1.36], [0.72, 1.3], [1.08, 0.9], [-1.1, 0.55]]) group.add(disc(0.028, 0.02, mat('#fff3c4', { glow: 0.6 }), x, y, 0.32, 8));
  // spicchi rossi e bianchi: solo la metà davanti
  const slice = (pts: [number, number][], i: number) => {
    const g = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 3, -Math.PI / 2 + (i / 10) * Math.PI, Math.PI / 10);
    const m = mesh(g, i % 2 ? cream : red, 0, 0, 0.3);
    m.scale.z = Z;
    return m;
  };
  for (let i = 0; i < 10; i++) group.add(slice([[0.98, -1.32], [1, -0.28]], i), slice([[1.16, -0.34], [0.62, 0.32], [0.05, 0.98]], i));
  for (let i = 0; i < 11; i++) {
    const a = -Math.PI / 2 + ((i + 0.5) / 11) * Math.PI;
    group.add(dot(0.13, i % 2 ? cream : red, Math.sin(a) * 1.12, -0.38, 0.3 + Math.cos(a) * 1.12 * Z));
  }
  group.add(rod(V(0, 0.9, 0.32), V(0, 1.2, 0.32), 0.03, cream));
  weld(group);
  const inside = new THREE.MeshStandardMaterial({ color: '#3a2030', roughness: 0.9 });
  const flap = new THREE.Shape([[-0.42, 0], [0.42, 0], [0, 1.0]].map(([x, y]) => new THREE.Vector2(x, y)));
  group.add(mesh(new THREE.ShapeGeometry(flap), inside, 0, -1.31, 0.3 + Z + 0.03));
  const gold = new THREE.MeshStandardMaterial({ color: '#8d7a45', roughness: 0.3, emissive: '#ffb300', emissiveIntensity: 0 });
  group.add(star(0.24, gold, 0, 1.28, 0.36));
  const lamps = bulbs(Array.from({ length: 15 }, (_, i) => {
    const a = -Math.PI / 2 + (i / 14) * Math.PI;
    return [Math.sin(a) * 0.9, 0.02 + 0.03 * Math.cos(i * Math.PI), 0.34 + Math.cos(a) * 0.9 * Z];
  }), 0.05), light = new Light(4, 9, 0.7);
  light.group.position.y = 1.1;
  group.add(lamps.group, light.group);
  const clown = doll(C.leverA, '#f0643f'), wizard = doll(C.leverB, '#2a3a6a');
  clown.add(dot(0.07, mat('#e8412c', { rough: 0.3 }), 0, 0.77, 0.24), dot(0.15, mat('#f0803c', { rough: 0.9 }), -0.24, 0.88, 0), dot(0.15, mat('#f0803c', { rough: 0.9 }), 0.24, 0.88, 0));
  const hat = mat('#2a3a6a', { rough: 0.5 });
  wizard.add(mesh(new THREE.ConeGeometry(0.2, 0.46, 18), hat, 0, 1.24, -0.02), mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.04, 22), hat, 0, 1.0, -0.02));
  const enter = [clown, wizard].map((d, i) => {
    const s = i ? 1 : -1;
    group.add(d);
    return slider(tw, 0.6, (x) => {
      d.visible = x > 0.01;
      d.position.set(s * (1.15 - 0.4 * x), -1.32 + Math.abs(Math.sin(x * Math.PI * 3)) * 0.1, 1.1);
      d.rotation.set(0, -s * 0.25, Math.sin(x * Math.PI * 3) * 0.12);
      d.scale.setScalar(Math.max(0.001, Math.min(1, x * 1.5)) * 0.78);
    });
  });
  const cold = new THREE.Color('#3a2030'), warm = new THREE.Color('#ffe19a'), black = new THREE.Color('#000'), hot = new THREE.Color('#ffb52e'), off = new THREE.Color('#8d7a45'), lit = new THREE.Color(C.on);
  let on = 0;
  const shine = slider(tw, 0.4, (x) => {
    on = x;
    lamps.level(x);
    inside.color.lerpColors(cold, warm, x);
    inside.emissive.lerpColors(black, hot, x * 0.7);
    gold.color.lerpColors(off, lit, x);
    gold.emissiveIntensity = 0.8 * x;
    light.level(x * 0.4);
  }, ease.out);
  return {
    group,
    set(v, levers, instant) {
      shine(v, instant);
      enter.forEach((e, i) => e(levers[i], instant));
    },
    tick(_dt, t) {
      if (tw.calm) return;
      clown.rotation.z = on * Math.sin(t * 6) * 0.1;
      wizard.rotation.z = on * Math.sin(t * 6 + 1.5) * 0.1;
    },
  };
};

/** Giostra dei cavalli: due bambini, che scendono (A e B) dal loro cavallo. */
const horses: Make = (tw) => {
  const group = new THREE.Group(), gold = mat('#e6b95f', { rough: 0.3, metal: 0.4 }), cream = mat(C.white, { rough: 0.5 }), RX = 0.86, RZ = 0.46, Z = 0.78;
  const flat = (o: THREE.Object3D) => {
    o.scale.z = 0.56;
    return o;
  };
  group.add(flat(mesh(new THREE.CylinderGeometry(1.24, 1.3, 0.22, 40), mat('#c2477c', { rough: 0.5 }), 0, -1.3, Z)), flat(mesh(new THREE.CylinderGeometry(1.27, 1.27, 0.05, 40), gold, 0, -1.18, Z)), mesh(new THREE.CylinderGeometry(0.17, 0.2, 1.9, 20), cream, 0, -0.25, Z));
  for (let i = 0; i < 5; i++) group.add(mesh(new THREE.TorusGeometry(0.19, 0.03, 8, 24).rotateX(Math.PI / 2), gold, 0, -0.95 + i * 0.36, Z));
  weld(group);
  // il tetto a spicchi gira insieme ai cavalli
  const roof = new THREE.Group(), tints = [mat(C.coral, { rough: 0.5 }), cream];
  for (let i = 0; i < 16; i++) roof.add(mesh(new THREE.LatheGeometry([[1.28, 0], [0.75, 0.36], [0.05, 0.72]].map(([x, y]) => new THREE.Vector2(x, y)), 2, (i / 16) * TAU, TAU / 16), tints[i % 2]), dot(0.1, tints[(i + 1) % 2], Math.sin(((i + 0.5) / 16) * TAU) * 1.24, -0.02, Math.cos(((i + 0.5) / 16) * TAU) * 1.24));
  weld(roof);
  const canopy = flat(new THREE.Group());
  canopy.position.set(0, 0.72, Z);
  canopy.add(roof, dot(0.1, gold, 0, 0.78, 0));
  group.add(canopy);
  const lamps = bulbs(Array.from({ length: 12 }, (_, i) => {
    const a = -Math.PI / 2 + ((i + 0.5) / 12) * Math.PI;
    return [Math.sin(a) * 1.2, 0.56, Z + Math.cos(a) * 0.68];
  }), 0.05), light = new Light(4, 6, 0.5);
  light.group.position.y = 0.5;
  group.add(lamps.group, light.group);
  const pony = (color: string, mane: string) => {
    const g = new THREE.Group(), m = mat(color, { rough: 0.5 }), h = mat(mane, { rough: 0.7 }), ink = mat(C.ink, { rough: 0.3 });
    const body = dot(0.17, m);
    body.scale.set(1.45, 0.9, 0.8);
    g.add(body, rod(V(0.14, 0.04, 0), V(0.29, 0.28, 0), 0.075, m));
    const head = dot(0.1, m, 0.36, 0.29, 0);
    head.scale.set(1.4, 0.85, 0.8);
    head.rotation.z = -0.5;
    g.add(head, dot(0.045, m, 0.29, 0.4, 0.04), dot(0.018, ink, 0.38, 0.33, 0.075));
    for (const [x, y] of [[0.24, 0.32], [0.18, 0.25], [0.13, 0.17]]) g.add(dot(0.06, h, x - 0.03, y, 0));
    const tail = rod(V(-0.22, 0.04, 0), V(-0.36, -0.14, 0), 0.04, h);
    for (const [x, d, z] of [[0.16, 0.1, 0.07], [0.13, -0.04, -0.07], [-0.14, 0.06, 0.07], [-0.16, -0.08, -0.07]]) g.add(rod(V(x, -0.08, z), V(x + d, -0.32, z), 0.032, m));
    g.add(tail, box(0.2, 0.05, 0.27, mat(C.coral, { rough: 0.4 }), -0.02, 0.14, 0, 0.02), rod(V(0, -0.72, 0), V(0, 1.1, 0), 0.022, gold));
    return weld(g);
  };
  const ponies = ([['#ffffff', C.leverA], ['#8a5a3a', C.on], ['#f2d6b0', C.leverB], ['#5b5668', C.pink]] as const).map(([a, b]) => {
    const p = pony(a, b);
    p.scale.setScalar(1.12);
    group.add(p);
    return p;
  });
  const down = [0, 0], kids = [C.leverA, C.leverB].map((c, i) => {
    const d = doll(c, i ? '#5a3a24' : '#c9772c');
    group.add(d);
    return { d, off: slider(tw, 0.6, (x) => (down[i] = x)) };
  });
  const lights = slider(tw, 0.3, (x) => {
    lamps.level(x);
    light.level(x * 0.35);
  }, ease.out);
  let on = false, speed = 0, turn = 0.55;
  const seat = (i: number) => {
    const a = turn + (i / 4) * TAU;
    return V(Math.sin(a) * RX, -0.5 + Math.sin(a * 2 + i * 1.6) * 0.1, Z + Math.cos(a) * RZ);
  };
  const place = () => {
    roof.rotation.y = turn;
    ponies.forEach((p, i) => {
      p.position.copy(seat(i));
      const a = turn + (i / 4) * TAU;
      p.rotation.y = Math.atan2(Math.sin(a) * RZ, Math.cos(a) * RX);
    });
    kids.forEach(({ d }, i) => {
      const s = seat(i * 2), x = down[i], to = V(i ? 0.95 : -0.95, -1.5, 1.45);
      d.position.set(s.x + (to.x - s.x) * x, s.y + 0.1 + (to.y - s.y - 0.1) * x + Math.sin(Math.min(1, Math.max(0, x)) * Math.PI) * 0.5, s.z + (to.z - s.z) * x);
      d.scale.setScalar(0.5 + 0.1 * x);
    });
  };
  place();
  return {
    group,
    set(v, levers, instant) {
      on = !!v;
      if (instant) speed = on ? 0.9 : 0;
      lights(v, instant);
      kids.forEach((k, i) => k.off(levers[i], instant));
      place();
    },
    tick(dt) {
      if (!tw.calm) {
        speed += ((on ? 0.9 : 0) - speed) * Math.min(1, dt * 2.5);
        turn = (turn + speed * dt) % TAU;
      }
      place();
    },
  };
};

/** Drago: una piuma gli fa il solletico (A), oppure dorme (B). */
const dragon: Make = (tw) => {
  const group = new THREE.Group(), skin = mat('#4fae6a', { rough: 0.55 }), belly = mat('#f3e2a0', { rough: 0.7 }), spike = mat(C.coral, { rough: 0.5 }), ink = mat(C.ink, { rough: 0.3 }), white = mat('#ffffff', { rough: 0.3 });
  group.add(backdrop('#f3c98a'));
  const peak = (x: number, w: number, h: number, c: string) => mesh(new THREE.ExtrudeGeometry(new THREE.Shape([[-w, 0], [w, 0], [0, h]].map(([a, b]) => new THREE.Vector2(a, b))), { depth: 0.03, bevelEnabled: false }), mat(c, { rough: 0.9 }), x, -1.3, 0.3);
  group.add(peak(-0.45, 0.72, 1.9, '#d79a63'), peak(0.6, 0.6, 1.35, '#c98852'), box(2.5, 0.24, 1.2, mat('#a77b4e', { rough: 0.9 }), 0, -1.43, 0.64, 0.05));
  weld(group);
  const body = new THREE.Group(), trunk = dot(0.56, skin, -0.55, -0.72, 0.8), tum = dot(0.44, belly, -0.42, -0.74, 1.02);
  trunk.scale.set(1, 1.1, 0.85);
  tum.scale.set(0.9, 1.05, 0.72);
  const tail = new THREE.CatmullRomCurve3([[-0.85, -1.1, 0.7], [-1.1, -1.18, 0.95], [-0.8, -1.24, 1.25], [-0.3, -1.22, 1.38]].map(([x, y, z]) => V(x, y, z)));
  body.add(trunk, tum, mesh(new THREE.TubeGeometry(tail, 24, 0.12, 10), skin), mesh(new THREE.ConeGeometry(0.16, 0.26, 4).rotateZ(-Math.PI / 2), spike, -0.16, -1.2, 1.4));
  for (const x of [-0.72, -0.18]) body.add(dot(0.17, skin, x, -1.22, 1.08), dot(0.05, white, x + 0.05, -1.28, 1.24));
  for (const [x, y, a] of [[-1.1, -0.55, 1.2], [-1.05, -0.2, 0.9]]) {
    const s = mesh(new THREE.ConeGeometry(0.1, 0.24, 8), spike, x, y, 0.8);
    s.rotation.z = a;
    body.add(s);
  }
  group.add(weld(body));
  // ala piccola, che sbatte quando sputa fuoco
  const wing = new THREE.Group(), web = new THREE.Shape();
  web.moveTo(0, 0);
  web.quadraticCurveTo(-0.3, 0.5, -0.66, 0.6);
  web.quadraticCurveTo(-0.56, 0.36, -0.62, 0.2);
  web.quadraticCurveTo(-0.4, 0.2, -0.36, 0.02);
  web.quadraticCurveTo(-0.2, 0.08, 0, 0);
  wing.position.set(-0.74, -0.52, 0.5);
  wing.add(mesh(new THREE.ExtrudeGeometry(web, { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }), spike));
  group.add(wing);
  const head = new THREE.Group(), skull = dot(0.38, skin, 0, 0.42, 0), nose = dot(0.25, skin, 0.36, 0.3, 0.04);
  head.position.set(-0.52, -0.3, 0.86);
  nose.scale.set(1.25, 0.8, 0.95);
  const chin = dot(0.2, belly, 0.32, 0.2, 0.06);
  chin.scale.set(1.2, 0.6, 0.9);
  head.add(rod(V(-0.06, -0.2, 0), V(0, 0.3, 0), 0.24, skin), skull, nose, chin, dot(0.04, ink, 0.58, 0.4, 0.14), dot(0.04, ink, 0.58, 0.4, -0.06));
  for (const z of [0.15, -0.15]) {
    const horn = mesh(new THREE.ConeGeometry(0.08, 0.3, 10), belly, -0.16, 0.86, z);
    horn.rotation.z = 0.35;
    head.add(horn);
  }
  for (const [x, y, a] of [[-0.34, 0.6, 0.9], [-0.38, 0.3, 1.3], [-0.3, 0.0, 1.5]]) {
    const s = mesh(new THREE.ConeGeometry(0.09, 0.22, 8), spike, x, y, 0);
    s.rotation.z = a;
    head.add(s);
  }
  weld(head);
  // occhio aperto e palpebra: chiudendosi resta una riga
  const eye = new THREE.Group(), lid = mesh(new THREE.TorusGeometry(0.09, 0.022, 8, 16, Math.PI), ink, 0.16, 0.52, 0.34);
  lid.rotation.z = Math.PI;
  eye.position.set(0.16, 0.52, 0.29);
  eye.add(dot(0.12, white), dot(0.065, ink, 0.03, 0, 0.085), dot(0.022, white, 0.05, 0.03, 0.145));
  head.add(weld(eye), lid);
  group.add(head);
  const zeds = [0, 1, 2].map((i) => {
    const l = new Label(0.4, 0.4, 116).text('z', '#5b3a8c');
    l.scale.setScalar(0.7 + i * 0.25);
    group.add(l);
    return l;
  });
  // la piuma viola della leva A
  const feather = new THREE.Group(), vane = dot(0.2, mat(C.leverA, { rough: 0.6 }), 0, 0.42, 0);
  vane.scale.set(0.55, 1.75, 0.3);
  feather.add(rod(V(0, -0.3, 0), V(0, 0.72, 0), 0.025, white), vane);
  group.add(weld(feather));
  // la fiamma: tre gocce una dentro l'altra, dalla bocca verso destra
  const fire = new THREE.Group(), cones = ([['#ff6a1f', 0.3, 1.12], ['#ffb02e', 0.21, 0.84], ['#fff2a8', 0.12, 0.52]] as const).map(([c, r, h], i) => {
    const drop = new THREE.SplineCurve([[0.02, 0], [r * 0.5, h * 0.22], [r, h * 0.55], [r * 0.6, h * 0.8], [0.001, h]].map(([x, y]) => new THREE.Vector2(x, y)));
    const m = mesh(new THREE.LatheGeometry(drop.getPoints(20), 20).rotateZ(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, toneMapped: false }), 0, 0, i * 0.12);
    m.castShadow = m.receiveShadow = false;
    fire.add(m);
    return m;
  });
  const glow = halo('#ff8a2a', 2.8, 0.1, true);
  glow.position.x = 0.5;
  glow.visible = true;
  const lamp = new THREE.PointLight('#ff9a3a', 0, 7, 1.6);
  lamp.position.set(0.4, 0, 0.6);
  fire.add(glow, lamp);
  head.add(fire);
  fire.position.set(0.66, 0.26, 0.12);
  let sleep = 0, burn = 0, tickle = 0;
  const pose = (t: number) => {
    const calm = tw.calm, b = calm ? 0 : Math.sin(t * (sleep > 0.5 ? 1.6 : 2.6));
    head.rotation.z = -0.42 * sleep + 0.1 * burn + b * 0.03;
    head.position.y = -0.3 - 0.2 * sleep + b * 0.02;
    eye.scale.y = Math.max(0.001, 1 - sleep);
    eye.visible = sleep < 0.9;
    lid.visible = sleep > 0.6;
    wing.rotation.z = 0.25 - 0.35 * sleep + (calm ? 0 : burn * Math.sin(t * 14) * 0.3);
    zeds.forEach((z, i) => {
      const k = calm ? (i + 1) / 4 : (t * 0.35 + i / 3) % 1;
      z.position.set(-0.05 + k * 0.7, 0.35 + k * 0.85, 1.3);
      z.material.opacity = sleep * Math.sin(k * Math.PI);
    });
    feather.visible = tickle > 0.01;
    feather.position.set(0.95 - 0.55 * tickle, -1.0, 1.42);
    feather.rotation.z = 0.95 + (calm ? 0 : Math.sin(t * 9) * 0.16 * tickle);
    feather.scale.setScalar(Math.max(0.001, tickle) * 0.95);
    fire.visible = burn > 0.02;
    fire.rotation.z = -head.rotation.z;
    cones.forEach((c, i) => c.scale.set(Math.max(0.001, burn * (calm ? 1 : 0.92 + 0.12 * Math.sin(t * 23 + i * 2))), burn * (calm ? 1 : 0.92 + 0.12 * Math.sin(t * 31 + i)), 0.8));
    glow.material.opacity = 0.7 * burn;
    lamp.intensity = 7 * burn;
  };
  const nap = slider(tw, 0.6, (x) => (sleep = x)), blaze = slider(tw, 0.35, (x) => (burn = x), ease.out), tease = slider(tw, 0.45, (x) => (tickle = x));
  pose(0);
  return {
    group,
    set(v, levers, instant) {
      tease(levers[0], instant);
      nap(levers[1], instant);
      blaze(v, instant);
      if (instant) pose(0);
    },
    tick: (_dt, t) => pose(t),
  };
};

export const RIDES = { wheel, ghost, lantern, cans, retry, tent, horses, dragon };
