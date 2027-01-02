// Gli oggetti degli esempi, le macchine da guardare e poi completare: il forziere, il castello, la torta, l'autobus, le pecorelle, l'asciugamani e il diario.
import * as THREE from 'three';
import { LEVER_TINTS } from '../game/view';
import { halo } from './components';
import { C, Label, box, disc, ease, mat, mesh, metal, rod } from './kit';
import { numberOf } from './numbers';
import { Light, doll, dot, slider, weld, type Make } from './objects';
import { sign } from './orders';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** Più piccolo, per stare nel suo posto sul banco. */
const fit = (g: THREE.Group, k: number) => {
  g.scale.setScalar(k);
  return new THREE.Group().add(g);
};

/** Il forziere dei pirati: sulla targa c'è il numero che fanno le leve. Il coperchio si alza, e il tesoro spunta fuori. */
const coffer: Make = (tw) => {
  const group = new THREE.Group(), wood = mat('#a8642f', { rough: 0.7 }), plank = mat('#8a4f22', { rough: 0.8 }), iron = metal('satin'), gold = mat('#ffcf3a', { rough: 0.25, metal: 0.35, glow: 0.18 });
  group.add(box(2.8, 0.1, 1.25, mat('#e8cf9a', { rough: 0.95 }), 0, -1.41, 0.72, 0.05), box(2.4, 1.06, 1.1, wood, 0, -0.82, 0.7, 0.06), box(2.42, 0.05, 1.12, plank, 0, -0.66, 0.7, 0.02), box(2.42, 0.05, 1.12, plank, 0, -1.0, 0.7, 0.02));
  for (const x of [-0.98, 0.98]) group.add(box(0.2, 1.12, 1.18, iron, x, -0.82, 0.7, 0.03));
  group.add(box(2.5, 0.12, 1.18, iron, 0, -0.32, 0.7, 0.03), box(0.96, 0.78, 0.1, mat(C.brass, { rough: 0.35, metal: 0.4 }), 0, -0.84, 1.28, 0.1), box(0.8, 0.62, 0.06, mat('#fff6e0', { rough: 0.5 }), 0, -0.84, 1.32, 0.06));
  weld(group);
  const plate = new Label(0.66, 0.58, 112);
  plate.position.set(0, -0.84, 1.365);
  // il coperchio, tondo, con il cardine dietro
  const lid = new THREE.Group(), round = new THREE.Shape(), half = (r: number) => {
    const s = new THREE.Shape();
    s.absarc(0, 0, r, 0, Math.PI, false);
    s.closePath();
    return s;
  };
  round.absarc(0, 0, 0.56, 0, Math.PI, false);
  const roll = (r: number, w: number, m: THREE.Material, x: number) => {
    const g = new THREE.ExtrudeGeometry(half(r), { depth: w, bevelEnabled: false, curveSegments: 18 });
    g.rotateY(Math.PI / 2);
    return mesh(g, m, x - w / 2, 0, 0.55);
  };
  lid.add(roll(0.56, 2.4, wood, 0), roll(0.6, 0.2, iron, -0.98), roll(0.6, 0.2, iron, 0.98), box(0.34, 0.36, 0.1, mat(C.brass, { rough: 0.35, metal: 0.4 }), 0, 0.06, 1.13, 0.05), box(0.08, 0.14, 0.04, mat(C.ink), 0, 0.03, 1.19, 0.02));
  weld(lid);
  lid.position.set(0, -0.26, 0.15);
  // monete e gemme
  const loot = new THREE.Group();
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4, r = 0.95 * Math.sqrt((i % 13) / 13), y = 0.3 * (1 - r) + (i > 12 ? 0.08 : 0);
    const c = mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 18), gold, Math.cos(a) * r, y, 0.5 + Math.sin(a) * r * 0.28);
    c.rotation.set(0.9 + Math.sin(i) * 0.5, 0, Math.cos(i * 1.7) * 0.7);
    loot.add(c);
  }
  for (const [x, y, c] of [[-0.5, 0.34, '#ff5a7a'], [0.34, 0.42, '#58d0f0'], [0.8, 0.2, '#86d66a']] as const) loot.add(mesh(new THREE.OctahedronGeometry(0.17), mat(c, { rough: 0.15, glow: 0.35 }), x, y, 0.78));
  weld(loot);
  const light = new Light(3.2, 5, 0.6);
  light.group.position.y = 0.1;
  group.add(plate, lid, loot, light.group);
  const open = slider(tw, 0.6, (x) => {
    lid.rotation.x = -1.25 * x;
    loot.position.y = -0.72 + 0.5 * Math.min(1, x * 1.4);
    loot.visible = x > 0.05;
    light.level(0.7 * x);
  }, ease.back);
  return {
    group: fit(group, 0.92),
    set(v, levers, instant) {
      plate.text(String(numberOf(levers) ?? 0));
      open(v, instant);
    },
  };
};

/** Il castello: le due guardie alzano la bandiera del loro colore, la regina arriva, e il portone si apre. */
const castle: Make = (tw) => {
  const group = new THREE.Group(), stone = mat('#b9b2a6', { rough: 0.95 }), dark = mat('#9a9387', { rough: 0.95 }), grass = mat('#6fae5c', { rough: 0.95 });
  group.add(box(2.8, 0.1, 1.3, grass, 0, -1.41, 0.68, 0.05), box(2.0, 1.9, 0.5, stone, 0, -0.44, 0.3, 0.02), box(2.1, 0.14, 0.56, dark, 0, 0.52, 0.3, 0.03));
  for (const x of [-0.7, -0.23, 0.23, 0.7]) group.add(box(0.28, 0.26, 0.5, stone, x, 0.7, 0.3, 0.03));
  for (const s of [-1, 1]) {
    group.add(mesh(new THREE.CylinderGeometry(0.36, 0.4, 2.3, 24), stone, s * 1.02, -0.24, 0.42), mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.14, 24), dark, s * 1.02, 0.92, 0.42), mesh(new THREE.ConeGeometry(0.48, 0.62, 24), mat('#c8503c', { rough: 0.7 }), s * 1.02, 1.28, 0.42));
    group.add(box(0.14, 0.3, 0.06, mat('#3b3530', { rough: 0.9 }), s * 1.02, 0.42, 0.82, 0.05));
  }
  // l'arco del portone
  const arch = (w: number, h: number) => {
    const s = new THREE.Shape();
    s.moveTo(-w, 0);
    s.lineTo(-w, h);
    s.absarc(0, h, w, Math.PI, 0, true);
    s.lineTo(w, 0);
    s.closePath();
    return s;
  };
  group.add(mesh(new THREE.ExtrudeGeometry(arch(0.56, 0.84), { depth: 0.1, bevelEnabled: false, curveSegments: 20 }), dark, 0, -1.36, 0.53));
  weld(group);
  const inside = new THREE.MeshStandardMaterial({ color: '#2a2220', roughness: 0.9 }), cold = new THREE.Color('#2a2220'), warm = new THREE.Color('#ffe19a'), black = new THREE.Color('#000'), hot = new THREE.Color('#ffb52e');
  group.add(mesh(new THREE.ShapeGeometry(arch(0.46, 0.84), 20), inside, 0, -1.36, 0.64));
  // due battenti di legno
  const wood = mat('#9a5a28', { rough: 0.7 }), nail = mat('#3b3530', { rough: 0.5, metal: 0.4 });
  const leaves = [-1, 1].map((s) => {
    const hinge = new THREE.Group(), leaf = new THREE.Group();
    const shape = new THREE.Shape(), r = 0.46, h = 0.84;
    shape.moveTo(0, 0);
    shape.lineTo(0, h + r);
    for (let i = 1; i <= 12; i++) {
      const a = Math.PI / 2 - (i / 12) * (Math.PI / 2);
      shape.lineTo(Math.cos(a) * r, h + Math.sin(a) * r);
    }
    shape.lineTo(r, 0);
    shape.closePath();
    const door = mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: false }), wood);
    if (s < 0) door.scale.x = -1;
    leaf.add(door, box(0.42, 0.06, 0.03, nail, s * 0.23, 0.3, 0.085, 0.01), box(0.42, 0.06, 0.03, nail, s * 0.23, 0.82, 0.085, 0.01), dot(0.045, mat(C.brass, { metal: 0.5, rough: 0.3 }), s * 0.08, 0.56, 0.1));
    leaf.position.x = -s * r;
    hinge.add(leaf);
    hinge.position.set(s * r, -1.36, 0.66);
    group.add(hinge);
    return hinge;
  });
  const light = new Light(2.6, 4, 0.7);
  light.group.position.y = -0.7;
  group.add(light.group);
  const open = slider(tw, 0.6, (x) => {
    leaves.forEach((g, i) => (g.rotation.y = (i ? 1 : -1) * 1.9 * x));
    inside.color.lerpColors(cold, warm, x);
    inside.emissive.lerpColors(black, hot, x * 0.7);
    light.level(0.6 * x);
  });
  // le guardie stanno sempre lì: dicono sì con la bandiera
  const flags = [-1, 1].map((s, i) => {
    const who = doll('#6b7f93', '#56616b'), x = s * 0.98;
    who.position.set(x, -1.36, 1.02);
    who.scale.setScalar(0.82);
    const pole = new THREE.Group(), cloth = new THREE.Shape();
    cloth.moveTo(0, 0);
    cloth.lineTo(0.52, -0.17);
    cloth.lineTo(0, -0.34);
    cloth.closePath();
    const rag = mesh(new THREE.ExtrudeGeometry(cloth, { depth: 0.03, bevelEnabled: false }), mat(LEVER_TINTS[i], { rough: 0.5, glow: 0.12 }), 0, 1.28, 0);
    if (s > 0) rag.scale.x = -1;
    pole.add(rod(V(0, 0, 0), V(0, 1.3, 0), 0.03, metal('steel')), rag);
    pole.position.set(x + s * 0.27, -1.3, 1.14);
    group.add(who, pole);
    return slider(tw, 0.35, (k) => {
      pole.visible = k > 0.03;
      pole.scale.setScalar(Math.max(0.01, k));
    }, ease.back);
  });
  const queen = new THREE.Group(), crown = mat('#ffcf3a', { rough: 0.25, metal: 0.4, glow: 0.2 });
  queen.add(doll(LEVER_TINTS[2], '#7a3f0e'), mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.1, 18, 1, true), crown, 0, 1.08, 0));
  for (let i = 0; i < 6; i++) queen.add(mesh(new THREE.ConeGeometry(0.05, 0.14, 8), crown, Math.cos(i * 1.047) * 0.16, 1.18, Math.sin(i * 1.047) * 0.16));
  group.add(queen);
  const come = slider(tw, 0.55, (k) => {
    queen.visible = k > 0.02;
    queen.position.set(0.3 * (1 - k), -1.36 + Math.abs(Math.sin(k * Math.PI * 2)) * 0.07, 1.16);
    queen.scale.setScalar(0.3 + 0.52 * k);
  });
  return {
    group: fit(group, 0.92),
    set(v, levers, instant) {
      flags.forEach((f, i) => f(levers[i], instant));
      come(levers[2], instant);
      open(v, instant);
    },
  };
};

/** Una torta sola: le candeline le accende la macchina. I palloncini dicono quanti anni aveva, e se ne arriva uno in più. */
const birthday: Make = (tw) => {
  const group = new THREE.Group(), body = new THREE.Group(), cream = mat('#fff6e6', { rough: 0.55 }), sponge = mat('#e9b872', { rough: 0.85 }), icing = mat('#f59ab8', { rough: 0.45 });
  body.add(mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.8, 40), sponge, 0, -0.9, 0), mesh(new THREE.CylinderGeometry(1.12, 1.12, 0.15, 40), cream, 0, -0.94, 0), mesh(new THREE.CylinderGeometry(1.16, 1.14, 0.22, 40), icing, 0, -0.46, 0));
  for (let i = 0; i < 11; i++) {
    const a = ((i + 0.5) / 11) * Math.PI, long = [0.3, 0.18, 0.25][i % 3];
    body.add(mesh(new THREE.CapsuleGeometry(0.11, long, 4, 10), icing, Math.cos(a) * 1.11, -0.56 - long / 2, Math.sin(a) * 1.11));
  }
  body.scale.z = 0.34;
  body.position.z = 0.6;
  group.add(body, box(2.7, 0.14, 0.92, mat('#dfe5e6', { rough: 0.3 }), 0, -1.38, 0.6, 0.06));
  weld(group);
  const fire = new THREE.MeshStandardMaterial({ color: '#ffb52e', emissive: '#ff8a1e', emissiveIntensity: 1.4, roughness: 0.4 });
  const candles = Array.from({ length: 7 }, (_, i) => {
    const g = new THREE.Group(), f = mesh(new THREE.SphereGeometry(0.11, 14, 12), fire, 0, 0.62, 0), h = halo('#ffc14a', 0.62, 0, true);
    f.castShadow = false;
    // le candeline si devono contare: il bagliore di tutte insieme non le deve coprire
    (h.material as THREE.SpriteMaterial).opacity = 0.16;
    h.position.set(0, 0.62, 0.1);
    h.visible = true;
    g.add(mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.52, 14), mat(i % 2 ? '#ffffff' : C.coral, { rough: 0.4 }), 0, 0.22, 0), rod(V(0, 0.48, 0), V(0, 0.55, 0), 0.014, mat(C.ink)), f, h);
    g.position.set(0, -0.36, 0.72);
    group.add(g);
    return { g, f, pop: slider(tw, 0.3, (k) => {
      g.visible = k > 0.02;
      g.scale.setScalar(Math.max(0.01, k));
    }, ease.back) };
  });
  const balloon = (tint: string, x: number, y: number, r: number) => {
    const g = new THREE.Group(), skin = mesh(new THREE.SphereGeometry(r, 26, 20), mat(tint, { rough: 0.2 })), text = new Label(r * 1.5, r * 1.2, 108, 800);
    skin.scale.y = 1.12;
    text.position.set(0, 0, r + 0.02);
    g.add(skin, mesh(new THREE.ConeGeometry(0.06, 0.1, 10), mat(tint, { rough: 0.3 }), 0, -r * 1.16, 0), rod(V(0, -r * 1.2, 0), V(x > 0 ? 0.1 : -0.1, -r * 1.2 - 0.75, -0.1), 0.012, mat('#ffffff')), text);
    g.position.set(x, y, 0.3);
    group.add(g);
    return { g, text };
  };
  const age = balloon(LEVER_TINTS[0], -0.72, 1.14, 0.46), more = balloon(LEVER_TINTS[2], 0.76, 1.14, 0.46);
  more.text.text('+1');
  const arrive = slider(tw, 0.5, (k) => {
    more.g.visible = k > 0.02;
    more.g.position.y = 1.14 - 1.5 * (1 - k);
    more.g.scale.setScalar(Math.max(0.01, k));
  }, ease.back);
  const light = new Light(3, 5, 1.3);
  group.add(light.group);
  let lit = 0;
  return {
    group: fit(group, 0.9),
    set(_v, levers, instant, all = []) {
      const n = numberOf(all) ?? 0;
      age.text.text(String(2 * (levers[0] ?? 0) + (levers[1] ?? 0)));
      arrive(levers[2], instant);
      const gap = n > 5 ? 0.3 : 0.42;
      candles.forEach((c, i) => {
        if (i < n) c.g.position.x = (i - (n - 1) / 2) * gap;
        c.pop(i < n, instant);
      });
      lit = n;
      light.level(n ? 0.12 + 0.02 * n : 0);
    },
    tick(_dt, t) {
      if (tw.calm) return;
      if (lit) candles.forEach(({ f }, i) => f.scale.set(0.8 + 0.08 * Math.sin(t * 9 + i * 2), 1.5 + 0.16 * Math.sin(t * 13 + i * 1.7), 0.8));
      age.g.rotation.z = Math.sin(t * 1.1) * 0.05;
      more.g.rotation.z = Math.sin(t * 1.3 + 1) * 0.05;
    },
  };
};

/** L'autobus: chi è a bordo preme, il cartello sul tetto si accende, e si spegne quando si aprono le porte. */
const bus: Make = (tw) => {
  const group = new THREE.Group(), coach = new THREE.Group(), paint = mat('#f28c38', { rough: 0.4 }), cream = mat('#fff6e6', { rough: 0.5 }), glass = mat('#bfe6ee', { rough: 0.15 }), dark = mat('#2b2f36', { rough: 0.7 });
  group.add(box(2.9, 0.12, 1.7, mat('#5b6169', { rough: 0.95 }), 0, -1.44, 0.8, 0.04));
  coach.add(box(2.66, 1.5, 1.0, paint, 0, -0.42, 0.6, 0.2), box(2.68, 0.18, 1.02, cream, 0, -0.78, 0.6, 0.04), box(2.5, 0.12, 0.9, cream, 0, 0.36, 0.6, 0.05));
  for (const x of [-0.86, -0.08]) coach.add(box(0.7, 0.66, 0.06, dark, x, -0.18, 1.09, 0.08), box(0.6, 0.56, 0.05, glass, x, -0.18, 1.11, 0.06));
  coach.add(box(0.66, 1.26, 0.06, dark, 0.76, -0.5, 1.09, 0.06), disc(0.07, 0.06, mat('#fff3b0', { glow: 0.5 }), 1.2, -0.92, 1.08));
  weld(coach);
  // dentro la porta aperta si vede la luce
  const hall = mat('#ffe9b0', { rough: 0.7, glow: 0.35 });
  coach.add(box(0.56, 1.16, 0.03, hall, 0.76, -0.5, 1.11, 0.03));
  const leaves = [-1, 1].map((s) => {
    const g = new THREE.Group();
    g.add(box(0.29, 1.18, 0.05, cream, 0, 0, 0, 0.03), box(0.2, 0.62, 0.05, glass, 0, 0.18, 0.012, 0.03));
    weld(g).position.set(0.76 + s * 0.145, -0.5, 1.16);
    coach.add(g);
    return { g, s };
  });
  const wheels = [-0.78, 0.18].map((x) => {
    const w = new THREE.Group();
    w.add(disc(0.28, 0.2, dark, 0, 0, 0, 30), disc(0.13, 0.22, metal('steel'), 0, 0, 0, 20));
    for (let i = 0; i < 4; i++) w.add(dot(0.03, dark, Math.cos(i * 1.57) * 0.09, Math.sin(i * 1.57) * 0.09, 0.12));
    w.position.set(x, -1.13, 1.06);
    coach.add(w);
    return w;
  });
  // chi vuole scendere, dietro il finestrino, e il pulsante che ha premuto
  const rider = new THREE.Group(), head = doll(LEVER_TINTS[0], '#5a3a24');
  head.scale.set(0.62, 0.62, 0.2);
  rider.add(head);
  rider.position.set(-0.86, -0.7, 1.14);
  const button = new THREE.Group(), red = new THREE.MeshStandardMaterial({ color: '#d8402f', roughness: 0.35 });
  button.add(box(0.2, 0.3, 0.05, mat('#ffd52e', { rough: 0.4 }), 0, 0, 0, 0.04), disc(0.06, 0.06, red, 0, 0.02, 0.03, 18));
  button.position.set(-0.39, -0.16, 1.15);
  coach.add(rider, button);
  // il cartello
  const board = new THREE.MeshStandardMaterial({ color: '#22383c', roughness: 0.5 }), says = new Label(2.2, 0.44, 78, 800);
  coach.add(box(2.5, 0.62, 0.3, dark, 0, 0.86, 0.7, 0.08), mesh(new THREE.PlaneGeometry(2.32, 0.48), board, 0, 0.86, 0.86), rod(V(-0.7, 0.4, 0.7), V(-0.7, 0.6, 0.7), 0.05, dark), rod(V(0.7, 0.4, 0.7), V(0.7, 0.6, 0.7), 0.05, dark));
  says.position.set(0, 0.86, 0.88);
  const light = new Light(3.2, 6, 0.9);
  light.group.position.y = 0.86;
  coach.add(says, light.group);
  group.add(coach);
  const marks = [0, 1, 2, 3].map((i) => {
    const m = box(0.42, 0.02, 0.1, cream, -1.2 + i * 0.8, -1.375, 1.5, 0.005);
    group.add(m);
    return m;
  });
  const doors = slider(tw, 0.45, (k) => leaves.forEach(({ g, s }) => {
    g.position.x = 0.76 + s * (0.145 + 0.16 * k);
    g.scale.x = 1 - 0.72 * k;
  }));
  const press = slider(tw, 0.15, (k) => {
    rider.position.y = -0.7 + 0.14 * k;
    red.emissive.set(k > 0.5 ? '#ff5030' : '#000');
  });
  let go = true;
  return {
    group: fit(group, 0.95),
    set(v, levers, instant) {
      board.color.set(v ? C.on : '#22383c');
      board.emissive.set(v ? '#ffb300' : '#000');
      board.emissiveIntensity = 0.45;
      says.text('FERMATA', v ? C.ink : '#4f6d72');
      light.level(v ? 0.55 : 0);
      press(levers[0], instant);
      doors(levers[1], instant);
      go = !levers[1];
    },
    tick(dt, t) {
      if (tw.calm || !go) return;
      wheels.forEach((w) => (w.rotation.z -= dt * 4));
      marks.forEach((m) => (m.position.x = ((m.position.x + 1.4 - dt * 1.1 + 2.8) % 2.8) - 1.4));
      coach.position.y = Math.sin(t * 9) * 0.008;
    },
  };
};

/** Una pecora che guarda a destra, con le zampe a y=0. */
function lamb() {
  const g = new THREE.Group(), wool = mat('#fdfaf2', { rough: 0.95 }), face = mat('#4a4048', { rough: 0.7 });
  for (const [x, y, z, r] of [[0, 0.34, 0, 0.24], [-0.19, 0.36, 0.05, 0.17], [0.17, 0.38, 0.06, 0.17], [-0.06, 0.5, 0.04, 0.17], [0.09, 0.28, 0.12, 0.16], [-0.14, 0.26, 0.1, 0.15]]) g.add(dot(r, wool, x, y, z));
  const head = dot(0.13, face, 0.36, 0.48, 0.06);
  head.scale.set(1.15, 1, 0.9);
  g.add(head, dot(0.09, wool, 0.33, 0.6, 0.05), dot(0.025, mat('#ffffff'), 0.42, 0.52, 0.16), dot(0.013, mat(C.ink), 0.428, 0.52, 0.182));
  for (const x of [-0.14, -0.04, 0.1, 0.19]) g.add(box(0.06, 0.2, 0.06, face, x, 0.08, 0.06, 0.02));
  return weld(g);
}
/** La notte: a ogni colpo una pecora salta lo steccato, e la luna le conta. */
const sheep: Make = (tw) => {
  const group = new THREE.Group(), night = mat('#27315f', { rough: 0.95 }), hill = mat('#4d8f5a', { rough: 0.95 }), wood = mat('#d9a05f', { rough: 0.75 });
  group.add(box(2.8, 2.9, 0.1, night, 0, 0.12, 0, 0.14), box(2.8, 0.26, 1.5, hill, 0, -1.26, 0.72, 0.08));
  for (const [x, y, r] of [[-1.1, 1.2, 0.04], [-0.9, 0.5, 0.03], [1.14, 1.3, 0.04], [1.0, 0.4, 0.03], [-1.16, -0.1, 0.03], [0.95, -0.2, 0.025], [-0.7, 1.4, 0.03]]) group.add(mesh(new THREE.OctahedronGeometry(r * 1.6), mat('#fff3c0', { glow: 0.7 }), x, y, 0.08));
  for (const x of [-0.2, 0.14]) group.add(box(0.09, 0.6, 0.08, wood, x, -0.86, 1.0, 0.02));
  for (const y of [-0.98, -0.74]) group.add(box(0.52, 0.08, 0.06, wood, -0.03, y, 1.06, 0.02));
  weld(group);
  const moon = new THREE.Group(), glow = halo('#fff0b0', 2.4, 0.1, true), board = new Label(1.1, 1.0, 112);
  glow.visible = true;
  (glow.material as THREE.SpriteMaterial).opacity = 0.35;
  const face = disc(0.66, 0.12, mat('#fff3c4', { rough: 0.6, glow: 0.28 }), 0, 0, 0, 44);
  board.position.set(0, 0, 0.08);
  moon.add(glow, face, disc(0.09, 0.02, mat('#f0dfa0', { rough: 0.8 }), -0.44, 0.26, 0.06), disc(0.07, 0.02, mat('#f0dfa0', { rough: 0.8 }), 0.46, -0.24, 0.06), disc(0.05, 0.02, mat('#f0dfa0', { rough: 0.8 }), 0.4, 0.34, 0.06), board);
  moon.position.set(0, 0.68, 0.2);
  group.add(moon);
  // quelle già saltate dormono a destra, la prossima aspetta a sinistra
  const spots: [number, number, number, number][] = [[1.02, -1.12, 1.3, 0.72], [0.56, -1.12, 1.42, 0.72], [0.8, -1.12, 0.86, 0.66]];
  const done = spots.map(([x, y, z, k]) => {
    const s = lamb();
    s.position.set(x, y, z);
    s.scale.setScalar(k);
    s.visible = false;
    group.add(s);
    return s;
  });
  const next = lamb();
  next.position.set(-0.95, -1.12, 1.25);
  next.scale.setScalar(0.78);
  group.add(next);
  let was: number | null = null;
  return {
    group: fit(group, 0.94),
    set(_v, _levers, instant, all = []) {
      const n = numberOf(all), old = was;
      board.text(String(n ?? '?'));
      was = n;
      if (n === null || n === old) return;
      const jumper = n ? done[n - 1] : null, go = !instant && old !== null && !!jumper && !tw.calm;
      done.forEach((s, i) => (s.visible = i < n));
      if (!go) return done.forEach((s, i) => s.position.set(spots[i][0], spots[i][1], spots[i][2]));
      const [x, y, z, k] = spots[n - 1];
      tw.run(0.6, (t) => {
        jumper.position.set(-0.95 + (x + 0.95) * t, y + Math.sin(t * Math.PI) * 0.95, 1.25 + (z - 1.25) * t);
        jumper.rotation.z = Math.cos(t * Math.PI) * 0.45 * Math.sin(t * Math.PI);
        jumper.scale.setScalar(0.78 + (k - 0.78) * t);
      }, { key: jumper, ease: ease.inOut, end: () => (jumper.rotation.z = 0) });
      tw.run(0.5, (t) => next.position.setX(-1.5 + 0.55 * t), { key: next, ease: ease.out });
    },
    tick(_dt, t) {
      if (!tw.calm) moon.position.y = 0.68 + Math.sin(t * 0.9) * 0.02;
    },
  };
};

/** L'asciugamani: con l'aria accesa le gocce sulle mani spariscono. */
const dryer: Make = (tw) => {
  const group = new THREE.Group(), tile = mat('#d9ecec', { rough: 0.35 }), line = mat('#b7d3d4', { rough: 0.6 }), shell = mat('#fbf8f0', { rough: 0.25 }), trim = metal('steel');
  group.add(box(2.8, 3.0, 0.1, tile, 0, 0.05, 0, 0.06));
  for (const x of [-0.7, 0, 0.7]) group.add(box(0.02, 3.0, 0.02, line, x, 0.05, 0.055, 0.005));
  for (const y of [-0.95, -0.25, 0.45, 1.15]) group.add(box(2.8, 0.02, 0.02, line, 0, y, 0.055, 0.005));
  group.add(box(1.9, 1.34, 0.86, shell, 0, 0.72, 0.5, 0.26), box(1.6, 0.06, 0.06, trim, 0, 0.34, 0.94, 0.02), box(0.86, 0.3, 0.5, trim, 0, 0.02, 0.62, 0.08), box(0.7, 0.05, 0.34, mat('#2b2f36', { rough: 0.8 }), 0, -0.14, 0.62, 0.02));
  weld(group);
  const knob = new THREE.Group(), lamp = new THREE.MeshStandardMaterial({ color: '#5a3a33', roughness: 0.3 });
  knob.add(disc(0.34, 0.1, trim, 0, 0, 0, 34), disc(0.27, 0.16, mat(LEVER_TINTS[0], { rough: 0.3 }), 0, 0, 0.05, 32));
  knob.position.set(-0.3, 0.8, 0.95);
  group.add(knob, disc(0.1, 0.06, lamp, 0.52, 0.8, 0.96, 20));
  // due mani, con le gocce
  const skin = mat('#f6d3a8', { rough: 0.6 }), hands = new THREE.Group();
  for (const s of [-1, 1]) {
    const h = new THREE.Group(), palm = dot(0.24, skin, 0, 0, 0);
    palm.scale.set(1, 0.62, 0.7);
    h.add(palm, rod(V(0, -0.05, 0), V(s * 0.3, -0.5, 0.05), 0.12, skin), box(0.34, 0.26, 0.3, mat(s < 0 ? C.sky : C.sky, { rough: 0.7 }), s * 0.34, -0.56, 0.06, 0.08));
    for (let i = 0; i < 4; i++) h.add(rod(V((i - 1.5) * 0.1, 0.06, 0.02), V((i - 1.5) * 0.12 - s * 0.05, 0.3, 0.06), 0.048, skin));
    h.position.set(s * 0.32, -0.92, 0.74);
    hands.add(h);
  }
  weld(hands);
  group.add(hands);
  const water = mat('#58b8f0', { rough: 0.1, glow: 0.15 }), drops = [[-0.4, -0.66, 0.98], [-0.2, -0.8, 1.0], [0.24, -0.7, 0.98], [0.42, -0.84, 1.0], [-0.46, -0.96, 1.0], [0.3, -1.0, 0.98]].map(([x, y, z]) => {
    const d = dot(0.055, water, x, y, z);
    group.add(d);
    return d;
  });
  // l'aria: nastri caldi che scendono
  const air = [-0.28, 0, 0.28].map((x) => {
    const curve = new THREE.CatmullRomCurve3(Array.from({ length: 7 }, (_, i) => V(Math.sin(i * 1.4) * 0.05, -i * 0.085, 0))), m = new THREE.MeshBasicMaterial({ color: '#ffb54a', transparent: true, opacity: 0, depthWrite: false });
    const r = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.03, 8), m);
    r.position.set(x, -0.2, 1.02);
    group.add(r);
    return { r, m };
  });
  const press = slider(tw, 0.08, (k) => (knob.position.z = 0.95 - 0.07 * k));
  let on = 0, dry = 0;
  const blow = slider(tw, 0.25, (k) => {
    on = k;
    lamp.color.set(k > 0.5 ? '#ff6a3a' : '#5a3a33');
    lamp.emissive.set(k > 0.5 ? '#ff4a1a' : '#000');
    air.forEach(({ m }) => (m.opacity = 0.75 * k));
  });
  const wet = () => drops.forEach((d, i) => d.scale.setScalar(Math.max(0.001, Math.min(1, (1 - dry) * 1.6 - i * 0.1))));
  return {
    group: fit(group, 0.94),
    set(v, levers, instant) {
      press(levers[0], instant);
      blow(v, instant);
      if (instant) {
        dry = v ? 0.55 : 0;
        wet();
      }
    },
    tick(dt, t) {
      if (tw.calm) return;
      dry = Math.max(0, Math.min(1, dry + dt * (on > 0.5 ? 0.45 : -0.12)));
      wet();
      air.forEach(({ r }, i) => (r.position.y = -0.2 - ((t * 1.6 + i * 0.33) % 1) * 0.16));
      hands.position.x = on > 0.5 ? Math.sin(t * 7) * 0.03 : 0;
    },
  };
};

/** Il diario: la chiave apre la fascetta, il timbro ha il cuore se la leva è su, e sulla pagina resta quello che è stato scritto. */
const diary: Make = (tw) => {
  const group = new THREE.Group(), book = new THREE.Group(), cover = mat('#8a5cc4', { rough: 0.5 }), page = mat('#fffaf0', { rough: 0.8 }), edge = mat('#e8dcc4', { rough: 0.9 }), gold = mat(C.brass, { rough: 0.3, metal: 0.45 });
  book.add(box(2.5, 2.1, 0.2, cover, 0, 0, 0.1, 0.12), box(2.3, 1.92, 0.16, edge, 0.02, 0, 0.24, 0.05), box(2.22, 1.84, 0.06, page, 0.02, 0, 0.33, 0.04));
  for (let i = 0; i < 6; i++) book.add(box(1.9, 0.014, 0.01, mat('#bcd3ea', { rough: 0.9 }), 0.06, 0.64 - i * 0.26, 0.365, 0.004));
  for (let i = 0; i < 7; i++) book.add(disc(0.045, 0.04, metal('steel'), -1.02, 0.78 - i * 0.26, 0.37, 14));
  weld(book);
  const heart = sign(3, 0.46, mat('#f0567a', { rough: 0.4, glow: 0.25 }));
  heart.position.set(0.1, -0.02, 0.4);
  book.add(heart);
  const glow = halo('#ff9ab8', 1.9, 0.45, true);
  glow.position.set(0.1, 0, 0.5);
  book.add(glow);
  // la fascetta con il lucchetto
  const strap = new THREE.Group(), lock = new THREE.Group(), key = new THREE.Group();
  strap.add(box(0.3, 2.2, 0.08, gold, 0, -1.1, 0, 0.03));
  lock.add(box(0.5, 0.46, 0.2, gold, 0, 0, 0, 0.08), disc(0.06, 0.04, mat(C.ink), 0, 0.04, 0.11, 16), box(0.05, 0.14, 0.04, mat(C.ink), 0, -0.05, 0.11, 0.01));
  lock.position.set(0, -1.9, 0.1);
  strap.add(lock);
  strap.position.set(0.86, 1.06, 0.48);
  key.add(mesh(new THREE.TorusGeometry(0.15, 0.05, 10, 22), mat(LEVER_TINTS[0], { rough: 0.3 }), 0, -0.36, 0), rod(V(0, -0.22, 0), V(0, 0.16, 0), 0.05, mat(LEVER_TINTS[0], { rough: 0.3 })), box(0.16, 0.06, 0.07, mat(LEVER_TINTS[0], { rough: 0.3 }), 0.07, 0.1, 0, 0.01), box(0.12, 0.06, 0.07, mat(LEVER_TINTS[0], { rough: 0.3 }), 0.06, -0.01, 0, 0.01));
  key.position.set(0.86, -1.16, 0.82);
  book.add(strap, key);
  book.position.set(0, -0.3, 0.3);
  book.rotation.x = -0.1;
  group.add(box(2.9, 0.12, 1.3, mat('#c79a63', { rough: 0.7 }), 0, -1.44, 0.6, 0.04), book);
  // il timbro
  const stamp = new THREE.Group(), face = new THREE.MeshStandardMaterial({ color: '#c9c2b4', roughness: 0.5 }), badge = sign(3, 0.2, face);
  badge.position.set(0, 0.16, 0.34);
  stamp.add(mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.22, 28), mat('#6a4a30', { rough: 0.6 }), 0, -0.34, 0), mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.44, 18), mat('#a8642f', { rough: 0.6 }), 0, -0.04, 0), dot(0.2, mat('#a8642f', { rough: 0.5 }), 0, 0.22, 0), badge);
  stamp.position.set(0.1, 1.12, 1.0);
  group.add(stamp);
  const turn = slider(tw, 0.5, (k) => {
    strap.rotation.z = 1.5 * k; // si sposta di lato, e la pagina è libera
    strap.scale.y = 1 - 0.35 * k;
    key.position.y = -1.16 + 0.16 * k;
    key.rotation.y = Math.PI * k;
    lock.rotation.z = 0.5 * k;
  });
  const ink = slider(tw, 0.25, (k) => {
    face.color.set(k > 0.5 ? '#f0567a' : '#c9c2b4');
    badge.scale.setScalar(0.85 + 0.25 * k);
  });
  let free = false;
  const press = slider(tw, 0.12, (k) => {
    const low = free ? 1 : 0.45; // senza chiave il timbro non arriva alla pagina
    stamp.position.y = 1.12 - 0.86 * low * k;
    stamp.position.z = 1.0 + 0.1 * k;
  });
  const write = slider(tw, 0.3, (k) => {
    heart.visible = glow.visible = k > 0.02;
    heart.scale.setScalar(Math.max(0.01, k));
    (glow.material as THREE.SpriteMaterial).opacity = 0.5 * k;
  }, ease.back);
  return {
    group: fit(group, 0.9),
    set(v, levers, instant) {
      free = !!levers[0];
      turn(levers[0], instant);
      ink(levers[1], instant);
      press(levers[2], instant);
      write(v, instant);
    },
  };
};

export const PRACTICE = { coffer, castle, birthday, bus, sheep, dryer, diary };
