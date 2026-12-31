// Le grandi macchine: passaggio a livello, autolavaggio, ascensore, lavatrice, rubinetto, bilancia e razzo.
import * as THREE from 'three';
import { halo, lens } from './components';
import { C, Label, box, disc, ease, mat, mesh, metal, rod } from './kit';
import { Drops, Light, doll, dot, slider, weld, type Make } from './objects';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
const backdrop = (color: string) => box(2.5, 2.9, 0.3, mat(color, { rough: 0.8 }), 0, 0.05, 0.15, 0.14);
/** Una ruota di gomma vista di fianco. */
const tyre = (r: number, x: number, y: number, z: number, w = 0.16) => [disc(r, w, mat('#22292b', { rough: 0.8 }), x, y, z, 24), disc(r * 0.5, w + 0.03, mat('#c9d2d4', { rough: 0.3, metal: 0.4 }), x, y, z, 18)];

/** Passaggio a livello: arriva il treno (A), e la sbarra sta su solo se la corrente la tiene alzata. */
const crossing: Make = (tw) => {
  const group = new THREE.Group(), steel = mat('#c9d2d4', { rough: 0.3, metal: 0.4 }), red = mat('#e2402c', { rough: 0.45 }), white = mat('#ffffff', { rough: 0.45 });
  group.add(backdrop('#a9def2'), box(2.5, 0.9, 0.36, mat('#6dbb55', { rough: 0.9 }), 0, -0.6, 0.2, 0.1), box(2.5, 0.2, 1.25, mat('#7d8689', { rough: 0.9 }), 0, -1.44, 0.66, 0.04));
  for (const [x, y, r] of [[-0.75, 1.08, 0.17], [-0.55, 1.14, 0.21], [-0.34, 1.07, 0.15]]) group.add(disc(r, 0.04, white, x, y, 0.32, 20));
  // rotaie e traversine
  for (let i = 0; i < 9; i++) group.add(box(0.12, 0.1, 0.36, mat(C.woodDark), -1.1 + i * 0.275, -0.95, 0.55, 0.02));
  for (const z of [0.46, 0.68]) group.add(box(2.46, 0.06, 0.05, steel, 0, -0.87, z, 0.01));
  // la colonnina della sbarra
  group.add(box(0.34, 0.86, 0.34, mat('#3c4448', { rough: 0.5 }), -0.98, -0.95, 1.05, 0.05), disc(0.12, 0.12, steel, -0.98, -0.62, 1.24, 20));
  weld(group);
  const arm = new THREE.Group();
  arm.position.set(-0.98, -0.62, 1.26);
  for (let i = 0; i < 7; i++) arm.add(box(0.3, 0.13, 0.08, i % 2 ? white : red, 0.2 + i * 0.295, 0, 0, 0.02));
  arm.add(box(0.3, 0.2, 0.12, mat('#3c4448', { rough: 0.5 }), -0.14, 0, 0, 0.03), dot(0.08, red, 2.13, 0, 0));
  group.add(weld(arm));
  const engine = new THREE.Group(), blue = mat('#3d6fc4', { rough: 0.35 }), brass = mat(C.brass, { rough: 0.3, metal: 0.5 }), black = mat('#22292b', { rough: 0.6 });
  const boiler = mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.92, 24), blue, -0.3, 0.02, 0);
  boiler.rotation.z = Math.PI / 2;
  engine.add(boiler, box(0.56, 0.84, 0.5, blue, 0.4, 0.2, 0, 0.05), box(0.68, 0.09, 0.6, red, 0.4, 0.64, 0, 0.03), box(0.3, 0.28, 0.02, mat('#ffe9a8', { glow: 0.35 }), 0.4, 0.32, 0.26, 0.02), box(1.44, 0.13, 0.46, red, -0.05, -0.27, 0, 0.03), mesh(new THREE.CylinderGeometry(0.12, 0.08, 0.32, 16), black, -0.55, 0.4, 0), dot(0.1, brass, -0.18, 0.28, 0), disc(0.09, 0.08, mat('#fff3b0', { glow: 0.6 }), -0.62, 0.02, 0.2, 16));
  for (const x of [-0.52, -0.12, 0.4]) engine.add(...tyre(x > 0.3 ? 0.21 : 0.16, x, x > 0.3 ? -0.3 : -0.35, 0.25, 0.08));
  group.add(weld(engine));
  const puffs = [0, 1, 2].map(() => {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0, roughness: 1 }));
    group.add(p);
    return p;
  });
  let here = 0;
  const arrive = slider(tw, 0.8, (x) => {
    here = x;
    engine.visible = x > 0.01;
    engine.position.set(1.1 - 0.95 * x, -0.32, 0.6);
    engine.scale.setScalar(Math.max(0.001, Math.min(1, x * 1.4)) * 0.92);
  });
  const lift = slider(tw, 0.7, (x) => (arm.rotation.z = 1.32 * x), ease.back);
  return {
    group,
    set(v, levers, instant) {
      arrive(levers[0], instant);
      lift(v, instant);
    },
    tick(_dt, t) {
      puffs.forEach((p, i) => {
        const k = tw.calm ? (i + 1) / 4 : (t * 0.6 + i / 3) % 1;
        p.position.set(engine.position.x - 0.5 + k * 0.3, 0.25 + k * 0.75, 0.6);
        p.scale.setScalar(0.5 + k);
        p.material.opacity = here > 0.95 ? 0.85 * Math.sin(k * Math.PI) : 0;
      });
      if (!tw.calm) engine.position.y = -0.32 + here * Math.abs(Math.sin(t * 8)) * 0.012;
    },
  };
};

/** Autolavaggio: l'auto entra (A), e chi guida tiene il finestrino aperto (B). */
const carwash: Make = (tw) => {
  const group = new THREE.Group(), frame = mat('#3f8f9b', { rough: 0.5 }), dark = mat('#2c3a40', { rough: 0.7 });
  group.add(backdrop('#d7edf2'), box(2.5, 0.2, 1.3, mat('#8b9497', { rough: 0.9 }), 0, -1.44, 0.66, 0.04));
  for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) group.add(box(0.37, 0.4, 0.02, mat((x + y) % 2 ? '#bfe0e8' : '#e6f5f8', { rough: 0.35 }), -0.98 + x * 0.392, -1.0 + y * 0.43, 0.31, 0.01));
  for (const s of [-1, 1]) group.add(box(0.2, 2.4, 0.5, frame, s * 1.14, -0.15, 0.6, 0.05));
  group.add(box(2.5, 0.42, 0.62, frame, 0, 1.12, 0.62, 0.08));
  const name = new Label(2.0, 0.34, 88).text('AUTOLAVAGGIO', '#ffffff');
  weld(group);
  name.position.set(0, 1.12, 0.95);
  group.add(name);
  // spazzole: cilindri con le setole a strisce, in piedi ai lati e una sdraiata in alto
  const brush = (len: number) => {
    const g = new THREE.Group(), n = 14;
    g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, len + 0.1, 12), dark));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU, b = box(0.05, len, 0.16, mat(i % 2 ? '#3d8fe0' : '#f0643f', { rough: 0.9 }), Math.cos(a) * 0.13, 0, Math.sin(a) * 0.13, 0.02);
      b.rotation.y = -a + Math.PI / 2;
      g.add(b);
    }
    return weld(g);
  };
  const rollers = [-1, 1].map((s) => {
    const b = brush(1.75);
    b.position.set(s * 0.9, -0.36, 1.0);
    group.add(b);
    return b;
  });
  const top = new THREE.Group(), bar = brush(1.45);
  bar.rotation.z = Math.PI / 2;
  top.add(bar);
  top.position.set(0, 0.68, 0.72);
  group.add(top);
  // l'auto vista di fianco
  const car = new THREE.Group(), paint = mat(C.leverA, { rough: 0.3 });
  car.add(box(1.3, 0.36, 0.56, paint, 0, 0, 0, 0.14));
  const cab = new THREE.Shape([[-0.48, 0], [0.42, 0], [0.24, 0.42], [-0.32, 0.42]].map(([x, y]) => new THREE.Vector2(x, y)));
  car.add(mesh(new THREE.ExtrudeGeometry(cab, { depth: 0.42, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2 }), paint, 0, 0.12, -0.21), box(0.52, 0.29, 0.02, mat('#3b2a4a', { rough: 0.9 }), -0.03, 0.34, 0.25, 0.02));
  for (const x of [-0.4, 0.4]) car.add(...tyre(0.18, x, -0.2, 0.24, 0.12));
  car.add(dot(0.07, mat('#fff3b0', { glow: 0.5 }), 0.64, 0.02, 0.14), box(0.08, 0.1, 0.4, mat('#e2402c', { rough: 0.4 }), -0.64, 0.02, 0, 0.02));
  weld(car);
  const driver = doll('#ffd52e', '#5a3a24');
  driver.scale.set(0.42, 0.42, 0.12);
  driver.position.set(0, 0.04, 0.265);
  const pane = mesh(new THREE.PlaneGeometry(0.52, 0.29), new THREE.MeshStandardMaterial({ color: '#8fc9dc', roughness: 0.1, transparent: true, opacity: 0.78 }), -0.03, 0.34, 0.31);
  pane.castShadow = false;
  car.add(driver, pane);
  group.add(car);
  const enter = slider(tw, 0.7, (x) => {
    car.position.set(-0.62 * (1 - x), -1.12 + 0.02 * x, 1.42 - 0.72 * x);
    car.scale.setScalar(0.86 + 0.06 * x);
  });
  // il finestrino scende dentro la portiera, e chi guida si affaccia
  const wind = slider(tw, 0.45, (x) => {
    pane.scale.y = Math.max(0.02, 1 - x);
    pane.position.y = 0.34 - 0.145 * x;
    driver.position.set(-0.02, 0.02 + 0.03 * x, 0.265 + 0.07 * x);
  });
  const water = new Drops(tw, 60, 0.7, '#4aa8ff', (i, a, p, s) => {
    p.set(((i * 7) % 60) / 34 - 0.88, 0.75 - a * 1.75, 0.85 + ((i * 0.61) % 1) * 0.5);
    s.set(0.022, 0.07, 0.022);
  });
  const foam = new Drops(tw, 26, 1.6, '#ffffff', (i, a, p, s) => {
    p.set(Math.sin(i * 2.4) * 0.85 + Math.sin(a * 6 + i) * 0.06, -1.1 + ((i * 0.37) % 1) * 0.7 + a * 0.55, 1.05 + ((i * 0.29) % 1) * 0.3);
    s.setScalar(0.075 * Math.sin(a * Math.PI) + 0.001);
  });
  group.add(water.mesh, foam.mesh);
  let on = false, speed = 0;
  group.scale.setScalar(0.88); // più stretto: il morsetto di fianco deve restare in vista
  return {
    group: new THREE.Group().add(group),
    set(v, levers, instant) {
      on = !!v;
      if (instant) speed = on ? 1 : 0;
      enter(levers[0], instant);
      wind(levers[1], instant);
      water.set(on, instant);
      foam.set(on, instant);
    },
    tick(dt) {
      if (!tw.calm) {
        speed += ((on ? 1 : 0) - speed) * Math.min(1, dt * 4);
        rollers.forEach((r, i) => (r.rotation.y += (i ? -1 : 1) * speed * dt * 9));
        bar.rotateY(speed * dt * 9);
      }
      water.tick(dt);
      foam.tick(dt);
    },
  };
};

/** Ascensore: la porta si chiude (A), qualcuno aspetta al piano di sopra (B). */
const lift: Make = (tw) => {
  const group = new THREE.Group(), wall = mat('#e7c9a0', { rough: 0.8 }), dark = mat('#4a4150', { rough: 0.9 }), steel = mat('#c9d2d4', { rough: 0.3, metal: 0.4 }), floor = mat('#9a6a45', { rough: 0.8 });
  const X = -0.42, LOW = -1.3, HIGH = -0.02;
  group.add(box(2.5, 2.9, 0.3, wall, 0, 0.05, 0.15, 0.06), box(1.16, 2.72, 0.06, dark, X, 0.02, 0.32, 0.02));
  for (const s of [-1, 1]) group.add(box(0.1, 2.8, 0.7, wall, X + s * 0.63, 0.05, 0.55, 0.02));
  for (const y of [-1.4, -0.12]) group.add(box(1.1, 0.14, 0.9, floor, 0.75, y, 0.7, 0.02));
  group.add(box(1.36, 0.2, 0.9, floor, X, -1.42, 0.7, 0.02), box(1.5, 0.24, 0.8, mat('#b5523c', { rough: 0.7 }), X, 1.5, 0.6, 0.05));
  // pianta al piano terra e quadro a quello di sopra
  group.add(mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.22, 16), mat(C.coral, { rough: 0.5 }), 0.98, -1.22, 0.75));
  for (const [x, y] of [[0.9, -0.96], [1.06, -0.98], [0.98, -0.84]]) group.add(dot(0.13, mat('#4e9a3e', { rough: 0.9 }), x, y, 0.75));
  weld(group);
  const button = disc(0.09, 0.06, lens('#ffd52e', false), 0.42, 0.42, 0.34, 18);
  group.add(button);
  const pulley = new THREE.Group();
  pulley.position.set(X, 1.5, 1.04);
  // cinque fori, e non una croce: sembrerebbe il «più» della pila
  pulley.add(disc(0.21, 0.08, metal('satin'), 0, 0, 0, 26), dot(0.05, steel, 0, 0, 0.05), ...Array.from({ length: 5 }, (_, i) => disc(0.04, 0.02, dark, Math.sin((i / 5) * TAU) * 0.13, Math.cos((i / 5) * TAU) * 0.13, 0.045, 14)));
  group.add(weld(pulley));
  const rope = mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 8), dark, X, 0, 0.6);
  group.add(rope);
  const cabin = new THREE.Group(), inside = new THREE.MeshStandardMaterial({ color: '#6f6478', roughness: 0.8 });
  cabin.add(box(1.02, 0.08, 0.56, steel, 0, 0, 0.62, 0.02), box(1.02, 0.08, 0.56, steel, 0, 1.12, 0.62, 0.02));
  for (const s of [-1, 1]) cabin.add(box(0.06, 1.12, 0.56, steel, s * 0.49, 0.56, 0.62, 0.02));
  weld(cabin);
  const rider = doll(C.leverA, '#c9772c');
  rider.scale.set(0.82, 0.82, 0.5);
  rider.position.set(0, 0.05, 0.6);
  cabin.add(mesh(new THREE.PlaneGeometry(0.94, 1.06), inside, 0, 0.56, 0.38), rider);
  cabin.position.x = X;
  const doors = [-1, 1].map((s) => {
    const d = new THREE.Group();
    d.add(box(0.47, 1.04, 0.05, mat('#e8b94a', { rough: 0.4, metal: 0.2 }), 0, 0, 0, 0.02), box(0.2, 0.4, 0.02, mat('#cfeaf2', { rough: 0.15 }), 0, 0.2, 0.03, 0.02));
    d.position.set(0, 0.56, 0.9);
    cabin.add(weld(d));
    return d;
  });
  group.add(cabin);
  const caller = doll(C.leverB, '#5a3a24');
  group.add(caller);
  const light = new Light(2.6, 4, 0.8);
  light.group.position.y = 0.6;
  cabin.add(light.group);
  const shut = slider(tw, 0.5, (x) => doors.forEach((d, i) => {
    const s = i ? 1 : -1;
    d.position.x = s * (0.24 + 0.2 * (1 - x));
    d.scale.x = 0.16 + 0.84 * x;
  }));
  const wait = slider(tw, 0.6, (x) => {
    caller.visible = x > 0.01;
    caller.position.set(1.15 - 0.35 * x, -0.05 + Math.abs(Math.sin(x * Math.PI * 3)) * 0.08, 0.85);
    caller.rotation.y = -0.4;
    caller.scale.setScalar(Math.max(0.001, Math.min(1, x * 1.5)) * 0.86);
  });
  let y = 0;
  const ride = slider(tw, 1.1, (x) => {
    y = x;
    cabin.position.y = LOW + (HIGH - LOW) * x;
    pulley.rotation.z = -x * 9;
    const from = cabin.position.y + 1.16;
    rope.scale.y = Math.max(0.01, 1.45 - from);
    rope.position.y = (1.45 + from) / 2;
    inside.emissive.set('#ffcf70');
    inside.emissiveIntensity = 0.45 * x;
    light.level(x * 0.3);
  });
  let on = false;
  return {
    group,
    set(v, levers, instant) {
      on = !!v;
      shut(levers[0], instant);
      wait(levers[1], instant);
      ride(v, instant);
      button.material = lens('#ffd52e', !!levers[1]);
    },
    tick: (_dt, t) => void (caller.rotation.z = on && y > 0.98 && !tw.calm ? Math.sin(t * 7) * 0.08 : 0),
  };
};

/** Lavatrice: lo sportello si chiude (A), l'acqua è già dentro (B). */
const washer: Make = (tw) => {
  const group = new THREE.Group(), white = mat('#eef3f3', { rough: 0.3 }), grey = mat('#b9c6c8', { rough: 0.4 }), Y = -0.28, R = 0.78;
  group.add(box(2.3, 2.75, 0.9, white, 0, 0, 0.45, 0.12), box(2.1, 0.46, 0.06, mat('#d5e0e2', { rough: 0.4 }), 0, 1.05, 0.9, 0.03), box(0.72, 0.26, 0.05, white, -0.6, 1.05, 0.94, 0.03));
  for (const s of [-0.85, 0.85]) group.add(box(0.3, 0.14, 0.5, mat('#3c4448', { rough: 0.7 }), s, -1.42, 0.45, 0.03));
  group.add(mesh(new THREE.TorusGeometry(R, 0.09, 12, 48), grey, 0, Y, 0.92));
  weld(group);
  const knob = new THREE.Group();
  knob.position.set(0.72, 1.05, 0.96);
  knob.add(disc(0.16, 0.1, mat(C.coral, { rough: 0.4 })), box(0.05, 0.15, 0.03, white, 0, 0.06, 0.06, 0.01));
  group.add(weld(knob));
  const led = disc(0.06, 0.05, lens('#3ddc6a', false), 0.28, 1.05, 0.95, 16);
  group.add(led, disc(R - 0.05, 0.03, mat('#33424a', { rough: 0.7, metal: 0.2 }), 0, Y, 0.91, 40));
  const drum = new THREE.Group();
  drum.position.set(0, Y, 0.97);
  for (let i = 0; i < 3; i++) drum.add(box(0.08, 0.2, 0.05, mat('#8fa0a6', { rough: 0.4, metal: 0.3 }), -Math.sin((i / 3) * TAU) * 0.6, Math.cos((i / 3) * TAU) * 0.6, 0, 0.02).rotateZ((i / 3) * TAU));
  group.add(weld(drum));
  // il bucato: palle di stoffa colorate che rotolano
  const socks = [C.coral, C.on, C.leverA, C.pink, C.leverB, '#ffffff'].map((c, i) => {
    const o = dot(0.18, mat(c, { rough: 0.9 }));
    o.scale.set(1.15, 0.85, 0.5);
    group.add(o);
    return { o, a: (i / 6) * TAU, r: 0.28 + (i % 3) * 0.12 };
  });
  // l'acqua: un segmento di cerchio che sale
  const pool = (h: number) => {
    const s = new THREE.Shape(), r = R - 0.07, a = Math.asin(h / r);
    s.absarc(0, 0, r, Math.PI - a, Math.PI * 2 + a, false);
    s.closePath();
    return new THREE.ShapeGeometry(s, 28);
  };
  const wet = new THREE.Mesh(pool(-0.6), new THREE.MeshStandardMaterial({ color: '#3d9be0', roughness: 0.15, transparent: true, opacity: 0.62, depthWrite: false }));
  wet.position.set(0, Y, 1.12);
  wet.renderOrder = 1;
  group.add(wet);
  const hatch = new THREE.Group(), glass = mesh(new THREE.CircleGeometry(R - 0.12, 40), new THREE.MeshStandardMaterial({ color: '#d5f2fa', roughness: 0.05, transparent: true, opacity: 0.22, depthWrite: false }), R, 0, 0.02);
  glass.castShadow = false;
  glass.renderOrder = 2;
  const rim = new THREE.Group();
  rim.add(mesh(new THREE.TorusGeometry(R - 0.08, 0.09, 12, 44), mat('#8fa0a6', { rough: 0.3, metal: 0.4 }), R, 0, 0), box(0.14, 0.34, 0.12, mat(C.coral, { rough: 0.4 }), 2 * R - 0.12, 0, 0.08, 0.04));
  hatch.position.set(-R, Y, 1.17);
  hatch.add(weld(rim), glass);
  group.add(hatch);
  const shut = slider(tw, 0.55, (x) => (hatch.rotation.y = -1.75 * (1 - x)));
  let last = -1;
  const fill = slider(tw, 0.7, (x) => {
    wet.visible = x > 0.02;
    const h = Math.round((-0.6 + 0.55 * x) * 40) / 40;
    if (h === last) return;
    last = h;
    wet.geometry.dispose();
    wet.geometry = pool(h);
  });
  let on = false, speed = 0, turn = 0;
  const place = () => {
    drum.rotation.z = -turn;
    for (const { o, a, r } of socks) {
      // ferma: tutto in fondo al cestello; quando gira: tutto in tondo
      const k = speed, q = a - turn * (0.7 + r * 0.6), sx = Math.sin(a * 2.3) * 0.36, sy = -0.45 + Math.abs(Math.cos(a * 1.7)) * 0.18;
      o.position.set(sx + (Math.cos(q) * r - sx) * k, Y + sy + (Math.sin(q) * r - sy) * k, 1.04);
      o.rotation.z = q * k;
    }
    wet.rotation.z = Math.sin(turn * 2) * 0.12 * speed;
  };
  place();
  return {
    group,
    set(v, levers, instant) {
      on = !!v;
      if (instant) speed = on ? 1 : 0;
      led.material = lens('#3ddc6a', on);
      shut(levers[0], instant);
      fill(levers[1], instant);
      place();
    },
    tick(dt) {
      if (!tw.calm) {
        speed += ((on ? 1 : 0) - speed) * Math.min(1, dt * 3);
        turn += speed * dt * 4;
      }
      place();
    },
  };
};

/** Il rubinetto: quando è aperto l'acqua scende nel secchio. */
const tap: Make = (tw) => {
  const group = new THREE.Group(), chrome = metal('steel');
  const pipe = new THREE.CatmullRomCurve3([[-1.0, 0.55, 0.5], [-0.3, 0.55, 0.6], [0.12, 0.52, 0.66], [0.25, 0.16, 0.66]].map(([x, y, z]) => V(x, y, z)));
  group.add(mesh(new THREE.TubeGeometry(pipe, 30, 0.15, 14), chrome), disc(0.24, 0.16, chrome, -0.95, 0.55, 0.4), mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.12, 20), chrome, 0.25, 0.14, 0.66), mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.34, 14), chrome, -0.25, 0.8, 0.6));
  group.add(mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.52, 28), mat(C.sky, { rough: 0.4 }), 0.25, -0.78, 0.66), mesh(new THREE.TorusGeometry(0.42, 0.045, 8, 32).rotateX(Math.PI / 2), mat('#ffffff', { rough: 0.4 }), 0.25, -0.52, 0.66));
  weld(group);
  const handle = new THREE.Group();
  handle.position.set(-0.25, 1.0, 0.6);
  for (let i = 0; i < 2; i++) handle.add(box(0.66, 0.1, 0.13, mat('#3d8fe0', { rough: 0.35 })).rotateY((i * Math.PI) / 2));
  handle.add(dot(0.11, chrome, 0, 0.03, 0));
  group.add(handle);
  const stream = mesh(new THREE.CylinderGeometry(0.1, 0.085, 1, 16).translate(0, -0.5, 0), new THREE.MeshStandardMaterial({ color: '#4aa8ff', roughness: 0.1, transparent: true, opacity: 0.85, emissive: '#2489dc', emissiveIntensity: 0.3 }), 0.25, 0.1, 0.66);
  const splash = new Drops(tw, 22, 0.55, '#4aa8ff', (i, a, p, s) => {
    const f = i * 2.4, r = 0.1 + a * 0.42;
    p.set(0.25 + Math.cos(f) * r, -0.52 + 1.5 * a - 1.9 * a * a, 0.75 + Math.abs(Math.sin(f)) * r);
    s.setScalar(0.045 * (1 - a * 0.5));
  });
  group.add(stream, splash.mesh);
  const flow = slider(tw, 0.35, (x) => {
    handle.rotation.y = 0.4 + x * 2.2;
    stream.visible = x > 0.02;
    stream.scale.set(0.5 + 0.5 * x, 0.72 * Math.max(0.01, x), 0.5 + 0.5 * x);
  }, ease.out);
  return {
    group,
    set(v, _l, instant) {
      flow(v, instant);
      splash.set(!!v, instant);
    },
    tick: (dt) => splash.tick(dt),
  };
};

/** Bilancia a due piatti: una mela a sinistra (A) e una a destra (B). */
const scales: Make = (tw) => {
  const ARM = 0.84; // più lungo, il piatto di sinistra coprirebbe il morsetto
  const group = new THREE.Group(), brass = metal('brass'), wood = mat(C.woodDark);
  group.add(box(1.5, 0.24, 1.0, wood, 0, -1.4, 0.62, 0.06), mesh(new THREE.CylinderGeometry(0.07, 0.13, 2.0, 18), brass, 0, -0.3, 0.6), mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.12, 24), brass, 0, -1.24, 0.6));
  weld(group);
  const beam = new THREE.Group();
  beam.position.set(0, 0.66, 0.6);
  beam.add(box(2 * ARM + 0.1, 0.11, 0.12, brass, 0, 0, 0, 0.04), disc(0.13, 0.2, brass));
  for (const s of [-1, 1]) beam.add(dot(0.08, brass, s * ARM, -0.02, 0));
  group.add(weld(beam));
  const apple = (c: string) => {
    const g = new THREE.Group(), m = mat(c, { rough: 0.35 });
    const b = dot(0.24, m);
    b.scale.set(1.06, 0.95, 1);
    const leaf = dot(0.08, mat('#4e9a3e', { rough: 0.7 }), 0.1, 0.29, 0);
    leaf.scale.set(1.3, 0.5, 0.7);
    g.add(b, rod(V(0, 0.18, 0), V(0.03, 0.34, 0), 0.02, wood), leaf);
    return weld(g);
  };
  const plates = [0, 1].map((i) => {
    const g = new THREE.Group(), fruit = apple(i ? '#6fbf3f' : '#e2402c'), pan = new THREE.Group();
    const dish = new THREE.LatheGeometry(new THREE.SplineCurve([[0.001, -0.14], [0.26, -0.1], [0.44, 0.02], [0.46, 0.03]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(16), 32);
    pan.add(mesh(dish, mat('#e6b95f', { rough: 0.3, metal: 0.5 }), 0, -0.98, 0), mesh(new THREE.TorusGeometry(0.45, 0.025, 8, 36).rotateX(Math.PI / 2), brass, 0, -0.95, 0));
    for (let k = 0; k < 3; k++) pan.add(rod(V(0, 0, 0), V(Math.sin((k / 3) * TAU + 0.5) * 0.44, -0.95, Math.cos((k / 3) * TAU + 0.5) * 0.44), 0.012, brass));
    weld(pan).scale.set(0.86, 1, 0.86);
    g.add(pan, fruit);
    group.add(g);
    return { g, fruit };
  });
  // la spia in cima
  const lamp = mesh(new THREE.SphereGeometry(0.27, 24, 16), lens('#ff4a3a', false), 0, 1.16, 0.6), glow = halo('#ff4a3a', 3.4, 0.7, true);
  glow.position.y = 1.16;
  group.add(mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.2, 20), wood, 0, 0.9, 0.6), lamp, glow);
  const load = [0, 0];
  let tilt = 0;
  const drop = plates.map(({ fruit }, i) => slider(tw, 0.5, (x) => {
    load[i] = x;
    fruit.visible = x > 0.02;
    fruit.position.set(0, -0.84 + (1 - x) * 1.0, 0.08);
    fruit.scale.setScalar(Math.max(0.001, Math.min(1, x * 1.6)));
  }, ease.bounce));
  const place = () => {
    beam.rotation.z = tilt;
    plates.forEach(({ g }, i) => g.position.set((i ? ARM : -ARM) * Math.cos(tilt), 0.64 + (i ? ARM : -ARM) * Math.sin(tilt), 0.6));
  };
  const goal = () => (load[0] - load[1]) * 0.27;
  place();
  return {
    group,
    set(v, levers, instant) {
      drop.forEach((d, i) => d(levers[i], instant));
      if (instant) tilt = goal();
      lamp.material = lens('#ff4a3a', !!v);
      glow.visible = !!v;
      place();
    },
    tick(dt) {
      tilt += (goal() - tilt) * (tw.calm ? 1 : Math.min(1, dt * 7));
      place();
    },
  };
};

/** Il razzo: due astronauti ai comandi (A e B). */
const rocket: Make = (tw) => {
  const group = new THREE.Group(), white = mat('#f4f6f8', { rough: 0.3 }), red = mat(C.coral, { rough: 0.35 }), steel = mat('#8a979b', { rough: 0.4, metal: 0.4 });
  group.add(backdrop('#232a55'), box(2.5, 0.22, 1.25, mat('#6d7480', { rough: 0.9 }), 0, -1.44, 0.66, 0.04), mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.14, 28), steel, 0, -1.28, 0.75));
  for (const [x, y, r] of [[-1.0, 1.25, 0.03], [-0.62, 0.75, 0.024], [0.75, 1.3, 0.03], [1.08, 0.5, 0.026], [-1.06, 0.1, 0.026], [0.6, 0.55, 0.022], [-0.35, 1.32, 0.022]]) group.add(disc(r, 0.02, mat('#fff3c4', { glow: 0.6 }), x, y, 0.32, 8));
  group.add(disc(0.2, 0.05, mat('#e9c27a', { rough: 0.7, glow: 0.12 }), 0.92, 0.98, 0.33, 24));
  const ring = mesh(new THREE.TorusGeometry(0.31, 0.03, 8, 36), mat('#f0dcb4', { rough: 0.6 }), 0.92, 0.98, 0.37);
  ring.scale.y = 0.32;
  ring.rotation.z = 0.35;
  group.add(ring);
  weld(group);
  const ship = new THREE.Group(), hull = [[0.001, 0.98], [0.13, 0.8], [0.27, 0.46], [0.33, 0.05], [0.29, -0.4], [0.22, -0.6]].map(([x, y]) => new THREE.Vector2(x, y));
  const nose = [[0.001, 1.0], [0.135, 0.81], [0.235, 0.58]].map(([x, y]) => new THREE.Vector2(x, y));
  ship.add(mesh(new THREE.LatheGeometry(new THREE.SplineCurve(hull).getPoints(28), 32), white), mesh(new THREE.LatheGeometry(new THREE.SplineCurve(nose).getPoints(12), 32), red), mesh(new THREE.CylinderGeometry(0.17, 0.23, 0.16, 24), steel, 0, -0.67, 0));
  ship.add(mesh(new THREE.TorusGeometry(0.15, 0.035, 10, 28), steel, 0, 0.2, 0.31), disc(0.14, 0.04, mat('#5cbbee', { rough: 0.1, glow: 0.2 }), 0, 0.2, 0.3, 24), mesh(new THREE.TorusGeometry(0.315, 0.025, 8, 36).rotateX(Math.PI / 2), red, 0, -0.18, 0));
  const fin = new THREE.Shape([[0, 0.3], [0.3, -0.16], [0.3, -0.44], [0, -0.16]].map(([x, y]) => new THREE.Vector2(x, y)));
  for (const a of [0, Math.PI, -Math.PI / 2]) {
    const f = new THREE.Group();
    f.add(mesh(new THREE.ExtrudeGeometry(fin, { depth: 0.06, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 }), red, 0.24, -0.38, -0.03));
    f.rotation.y = a;
    ship.add(f);
  }
  group.add(weld(ship));
  const flames = ([['#ff6a1f', 0.21, 0.85], ['#ffb02e', 0.15, 0.62], ['#fff2a8', 0.085, 0.4]] as const).map(([c, r, h], i) => {
    const m = mesh(new THREE.ConeGeometry(r, h, 18).rotateX(Math.PI).translate(0, -h / 2, 0), new THREE.MeshBasicMaterial({ color: c, toneMapped: false }), 0, -0.74, i * 0.09);
    m.castShadow = m.receiveShadow = false;
    ship.add(m);
    return m;
  });
  const glow = halo('#ff9a3a', 2.6, 0.1, true);
  glow.position.y = -1.0;
  glow.visible = true;
  const lamp = new THREE.PointLight('#ffa040', 0, 7, 1.6);
  lamp.position.set(0, -1.0, 0.6);
  ship.add(glow, lamp);
  const smoke = new Drops(tw, 30, 1.3, '#dfe4ea', (i, a, p, s) => {
    const side = i % 2 ? 1 : -1;
    p.set(side * (0.12 + a * 0.95), -1.22 + Math.sin(i * 1.7) * 0.05 + a * 0.18, 0.85 + ((i * 0.41) % 1) * 0.3);
    s.setScalar(0.05 + 0.14 * Math.sin(a * Math.PI));
  });
  group.add(smoke.mesh);
  // gli astronauti, ognuno con il suo pulsante
  const crew = [C.leverA, C.leverB].map((c, i) => {
    const s = i ? 1 : -1, g = new THREE.Group(), desk = new THREE.Group(), suit = doll('#eef2f4', '#eef2f4');
    const visor = dot(0.2, mat('#2a3f66', { rough: 0.1 }), 0, 0.8, 0.09);
    visor.scale.set(1, 0.85, 0.85);
    g.add(suit, mesh(new THREE.SphereGeometry(0.29, 22, 16), white, 0, 0.82, -0.05), visor, box(0.24, 0.16, 0.06, mat(c, { rough: 0.4 }), 0, 0.36, 0.23, 0.03));
    weld(g).scale.setScalar(0.7);
    desk.add(box(0.3, 0.34, 0.24, steel, 0, 0, 0, 0.04));
    const key = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.09, 20), mat(c, { rough: 0.35 }), 0, 0.2, 0);
    desk.add(key);
    desk.position.set(s * 0.56, -1.16, 1.24);
    group.add(g, desk);
    return slider(tw, 0.35, (x) => {
      g.position.set(s * (0.98 - 0.08 * x), -1.33 + Math.sin(Math.min(1, x) * Math.PI) * 0.16, 1.15);
      g.rotation.set(0, -s * 0.35, s * 0.2 * x);
      key.position.y = 0.2 - 0.06 * x;
    });
  });
  let up = 0, burn = 0;
  const ignite = slider(tw, 0.3, (x) => (burn = x), ease.out), climb = slider(tw, 1.1, (x) => (up = x));
  const pose = (t: number) => {
    const calm = tw.calm, shake = calm ? 0 : burn * (1 - 0.7 * up);
    ship.position.set(Math.sin(t * 47) * 0.012 * shake, -0.42 + 0.62 * up + (calm ? 0 : Math.sin(t * 2.4) * 0.04 * up), 0.75);
    flames.forEach((f, i) => {
      f.visible = burn > 0.02;
      f.scale.set(burn, burn * (calm ? 1 : 0.9 + 0.14 * Math.sin(t * 29 + i * 2)), burn);
    });
    glow.material.opacity = 0.65 * burn;
    lamp.intensity = 7 * burn;
  };
  pose(0);
  return {
    group,
    set(v, levers, instant) {
      crew.forEach((c, i) => c(levers[i], instant));
      ignite(v, instant);
      climb(v, instant);
      smoke.set(!!v, instant);
      if (instant) pose(0);
    },
    tick(dt, t) {
      pose(t);
      smoke.tick(dt);
    },
  };
};

export const MACHINES = { crossing, carwash, lift, washer, tap, scales, rocket };
