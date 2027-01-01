// Gli oggetti che vanno avanti da soli: la foto, la freccia dell'auto, la lampada da comodino, il tornello, il dado elettronico e le biglie.
import * as THREE from 'three';
import { halo, lens } from './components';
import { C, Label, ball, box, disc, ease, mat, mesh, metal, rod } from './kit';
import { numberOf } from './numbers';
import { Light, doll, dot, kitten, slider, star, weld, type Make } from './objects';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Il gatto si mette in posa (A), la macchina scatta (B), e la foto appesa al muro resta com'era. */
const photo: Make = (tw) => {
  const group = new THREE.Group(), gold = mat(C.brass, { rough: 0.3, metal: 0.5 }), wood = mat('#c79a63', { rough: 0.7 }), ink = mat('#23262b', { rough: 0.5 });
  group.add(box(2.7, 2.94, 0.2, mat('#5f8f96', { rough: 0.9 }), 0, 0.04, 0.12, 0.06), box(2.7, 0.14, 1.1, wood, 0, -1.42, 0.6, 0.04), box(2.7, 0.08, 0.05, mat('#e6cf9a', { rough: 0.5 }), 0, -1.22, 0.24, 0.02));
  // la foto: una cornice grande, perché è lei la lampada di questa macchina
  group.add(box(1.72, 1.4, 0.12, gold, 0, 0.66, 0.27, 0.05), box(1.5, 1.18, 0.06, mat('#fffaf0', { rough: 0.8 }), 0, 0.66, 0.33, 0.02));
  // il cuscino
  const pillow = dot(0.42, mat('#a63446', { rough: 0.9 }), -0.72, -1.29, 0.72);
  pillow.scale.set(1.2, 0.24, 0.9);
  group.add(pillow);
  // la macchina fotografica sul treppiede, di tre quarti, che guarda il gatto
  const stand = metal('steel');
  for (const x of [-0.22, 0.22]) group.add(rod(V(0.74, -0.72, 0.7), V(0.74 + x, -1.36, 0.74), 0.03, stand));
  weld(group);
  const camera = new THREE.Group(), cap = box(0.16, 0.1, 0.16, mat(C.coral, { rough: 0.35 }), 0.14, 0.27, 0, 0.03);
  camera.add(weld(new THREE.Group().add(box(0.62, 0.44, 0.3, ink, 0, 0, 0, 0.07), box(0.24, 0.12, 0.24, mat('#56658a', { rough: 0.5 }), -0.12, 0.26, 0, 0.03), disc(0.17, 0.16, mat('#8fa3a3', { metal: 0.5, rough: 0.3 }), 0, -0.01, 0.2, 26), disc(0.12, 0.18, mat('#1d4f78', { rough: 0.1 }), 0, -0.01, 0.21, 26))), cap);
  camera.position.set(0.74, -0.5, 0.78);
  camera.rotation.y = -0.75;
  group.add(camera);
  const flash = halo('#ffffff', 2.6, 0.2, true);
  flash.position.set(0.62, -0.2, 1);
  flash.visible = false;
  group.add(flash);

  const sky = mat('#bfe3e6', { rough: 0.9 }), print = new THREE.Group(), fur = mat('#e8923c', { rough: 0.9 }), pale = mat('#fbe3c2', { rough: 0.9 }), black = mat(C.ink, { rough: 0.5 });
  const back = box(1.34, 1.02, 0.03, mat('#9db7ba', { rough: 0.95 }), 0, 0.66, 0.36, 0.01);
  group.add(back);
  // nella foto il gatto è piatto: muso, orecchie e baffi
  print.add(disc(0.34, 0.02, fur, 0, 0, 0, 32), disc(0.15, 0.02, pale, 0, -0.14, 0.012, 24), disc(0.045, 0.02, mat(C.pink), 0, -0.07, 0.024, 14));
  for (const s of [-1, 1]) {
    const ear = mesh(new THREE.ConeGeometry(0.15, 0.28, 3), fur, s * 0.22, 0.31, 0);
    ear.scale.z = 0.08;
    ear.rotation.z = -s * 0.3;
    print.add(ear, disc(0.055, 0.02, black, s * 0.13, 0.05, 0.02, 16));
    for (const y of [-0.08, -0.16]) print.add(rod(V(s * 0.16, y, 0.02), V(s * 0.44, y - 0.03 + (y + 0.12) * 0.8, 0.02), 0.009, pale));
  }
  weld(print);
  print.position.set(0, 0.58, 0.39);
  group.add(print);

  const kitty = kitten();
  group.add(kitty);
  let there = 0;
  const pose = slider(tw, 0.5, (x) => {
    there = x;
    kitty.visible = x > 0.02;
    kitty.position.set(-1.25 + 0.53 * x, -1.26 + Math.sin(x * Math.PI) * 0.25, 0.8);
    kitty.scale.setScalar(0.76 * Math.max(0.01, Math.min(1, x * 1.5)));
  });
  const press = slider(tw, 0.08, (x) => (cap.position.y = 0.27 - 0.06 * x));
  let was: unknown = 0;
  group.scale.setScalar(0.94);
  return {
    group: new THREE.Group().add(group),
    set(v, levers, instant) {
      pose(levers[0], instant);
      press(levers[1], instant);
      // il lampo parte quando il pulsante torna su: è lì che si scatta
      if (was && !levers[1] && !instant && !tw.calm) {
        flash.visible = true;
        tw.run(0.4, (k) => (flash.material.opacity = 1 - k), { key: flash, ease: (t) => t, end: () => (flash.visible = false) });
      }
      was = levers[1];
      print.visible = !!v;
      back.material = v ? sky : mat('#9db7ba', { rough: 0.95 });
    },
    tick: (_dt, t) => void (kitty.rotation.y = tw.calm ? 0.3 : 0.3 * there + Math.sin(t * 1.6) * 0.12),
  };
};

/** L'auto vista da dietro, con la sua freccia, e la strada che gira a destra. */
const car: Make = (tw) => {
  const group = new THREE.Group(), body = new THREE.Group(), paint = mat('#3d8fd6', { rough: 0.3 }), dark = mat('#1c2a33', { rough: 0.5 }), chrome = metal('steel');
  group.add(box(2.7, 0.12, 1.2, mat('#8b989c', { rough: 0.95 }), 0, -1.38, 0.7, 0.04));
  for (const x of [-0.95, 0, 0.95]) group.add(box(0.44, 0.03, 0.1, mat('#fffaf0', { rough: 0.8 }), x, -1.315, 1.2, 0.01));
  weld(group);
  const cab = new THREE.Shape();
  cab.moveTo(-0.92, 0);
  cab.lineTo(-0.66, 0.66);
  cab.quadraticCurveTo(-0.62, 0.74, -0.5, 0.74);
  cab.lineTo(0.5, 0.74);
  cab.quadraticCurveTo(0.62, 0.74, 0.66, 0.66);
  cab.lineTo(0.92, 0);
  cab.closePath();
  body.add(
    box(2.3, 0.86, 0.9, paint, 0, -0.42, 0.6, 0.22),
    mesh(new THREE.ExtrudeGeometry(cab, { depth: 0.5, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }), paint, 0, -0.06, 0.3),
    box(1.22, 0.46, 0.04, mat('#bfe6f2', { rough: 0.1 }), 0, 0.34, 0.86, 0.1),
    box(2.36, 0.2, 0.16, chrome, 0, -0.84, 1.02, 0.07),
    box(0.66, 0.24, 0.05, mat('#fffaf0', { rough: 0.5 }), 0, -0.52, 1.06, 0.03),
    box(0.44, 0.05, 0.05, dark, 0, -0.24, 1.06, 0.02),
  );
  for (const s of [-1, 1]) {
    body.add(box(0.4, 0.5, 0.5, dark, s * 0.78, -1.08, 0.6, 0.14), disc(0.15, 0.08, mat('#c22f26', { rough: 0.25 }), s * 0.66, -0.4, 1.06, 24));
    body.add(disc(0.2, 0.06, chrome, s * 0.95, -0.4, 1.04, 28));
  }
  // la testa di chi guida, dietro al vetro
  body.add(dot(0.15, mat('#5a3a24', { rough: 0.8 }), -0.3, 0.3, 0.885));
  weld(body);
  const glass = [-1, 1].map((s) => {
    const m = mesh(new THREE.SphereGeometry(0.17, 24, 16), lens('#ff9a1e', false), s * 0.95, -0.4, 1.06);
    m.scale.z = 0.5;
    body.add(m);
    return m;
  });
  // la freccia, accanto al fanale: dice da che parte si gira
  const arrow = new THREE.Shape();
  [[-0.34, 0.13], [0.06, 0.13], [0.06, 0.32], [0.44, 0], [0.06, -0.32], [0.06, -0.13], [-0.34, -0.13]].forEach(([x, y], i) => (i ? arrow.lineTo(x, y) : arrow.moveTo(x, y)));
  const faint = mat('#2c4a3c', { rough: 0.6 }), green = mat('#4dea7c', { rough: 0.35, glow: 0.7 }), sign = mesh(new THREE.ExtrudeGeometry(arrow, { depth: 0.05, bevelEnabled: false }), faint, 0, 1.2, 0.7);
  group.add(body, box(1.2, 0.82, 0.14, mat('#16262a', { rough: 0.5 }), 0, 1.2, 0.6, 0.14), sign);
  const shine = halo('#ffa52e', 2.6, 0.5, true), light = new Light(2.2, 7, 1.3);
  shine.position.set(0.95, -0.4, 1.2);
  light.group.position.set(0.95, -0.4, 0.4);
  body.add(shine, light.group);
  const turn = slider(tw, 0.5, (x) => {
    body.rotation.y = 0.28 * x;
    body.position.x = 0.1 * x;
  });
  group.scale.setScalar(0.96);
  return {
    group: new THREE.Group().add(group),
    set(v, levers, instant) {
      const on = !!v;
      glass[1].material = lens('#ff9a1e', on);
      sign.material = on ? green : faint;
      shine.visible = on;
      light.level(on ? 1 : 0);
      turn(levers[0], instant);
    },
    tick: (_dt, t) => void (body.position.y = tw.calm ? 0 : Math.sin(t * 16) * 0.008),
  };
};

/** Il comodino di notte: la lampada con il paralume, il suo pulsante e un orsetto che la aspetta. */
const bedlamp: Make = (tw) => {
  const group = new THREE.Group(), wall = new THREE.MeshStandardMaterial({ color: '#2f3d6b', roughness: 0.95 }), wood = mat('#b9793f', { rough: 0.65 }), dark = mat('#8c5526', { rough: 0.7 });
  const back = box(2.7, 2.94, 0.2, wall, 0, 0.04, 0.12, 0.06);
  // la finestra con la luna
  group.add(box(0.8, 0.84, 0.08, mat('#f2ead8', { rough: 0.5 }), -0.84, 0.88, 0.25, 0.03), box(0.66, 0.7, 0.04, mat('#182349', { rough: 0.8 }), -0.84, 0.88, 0.28, 0.01), disc(0.14, 0.03, mat('#fff3c4', { glow: 0.5 }), -0.78, 0.98, 0.31, 22), star(0.05, mat('#fff3c4', { glow: 0.5 }), -1.02, 0.72, 0.31), star(0.04, mat('#fff3c4', { glow: 0.5 }), -0.66, 0.66, 0.31));
  // il comodino
  group.add(box(2.1, 0.14, 1.0, wood, 0, -0.5, 0.66, 0.04), box(1.8, 0.76, 0.84, wood, 0, -0.94, 0.62, 0.05), box(1.5, 0.5, 0.06, dark, 0, -0.9, 1.06, 0.04), dot(0.07, mat(C.brass, { metal: 0.5, rough: 0.3 }), 0, -0.9, 1.13));
  for (const x of [-0.8, 0.8]) group.add(box(0.16, 0.18, 0.16, dark, x, -1.38, 0.9, 0.03));
  // il piede della lampada
  group.add(disc(0.34, 0.1, mat(C.coral, { rough: 0.35 }), 0.3, -0.38, 0.66, 30).rotateX(Math.PI / 2), rod(V(0.3, -0.4, 0.66), V(0.3, 0.32, 0.66), 0.06, metal('steel')), dot(0.13, mat(C.coral, { rough: 0.35 }), 0.3, -0.1, 0.66));
  weld(group);
  group.add(back);
  const shade = new THREE.MeshStandardMaterial({ color: '#d9cbb0', roughness: 0.8, side: THREE.DoubleSide }), bulb = new THREE.MeshStandardMaterial({ color: '#dcebe8', roughness: 0.2 });
  group.add(mesh(new THREE.CylinderGeometry(0.36, 0.66, 0.78, 36, 1, true), shade, 0.3, 0.66, 0.66), ball(0.16, bulb, 0.3, 0.3, 0.66));
  const button = disc(0.11, 0.1, mat('#3ddc6a', { rough: 0.35, glow: 0.2 }), 0.62, -0.38, 1.04, 22);
  group.add(disc(0.16, 0.05, mat('#e8e4da', { rough: 0.4 }), 0.62, -0.38, 1.0, 24), button);
  // l'orsetto
  const teddy = new THREE.Group(), fur = mat('#c08a52', { rough: 0.95 }), pale = mat('#ecd0a4', { rough: 0.95 }), ink = mat(C.ink, { rough: 0.3 });
  teddy.add(dot(0.25, fur, 0, 0.22, 0), dot(0.15, pale, 0, 0.22, 0.14), dot(0.22, fur, 0, 0.6, 0.03), dot(0.09, pale, 0, 0.55, 0.2), dot(0.03, ink, 0, 0.58, 0.29));
  for (const s of [-1, 1]) teddy.add(dot(0.09, fur, s * 0.17, 0.79, 0), dot(0.1, fur, s * 0.2, 0.06, 0.16), dot(0.08, fur, s * 0.26, 0.32, 0.08));
  weld(teddy);
  const eyes = [-1, 1].map((s) => dot(0.032, ink, s * 0.08, 0.66, 0.225));
  teddy.add(...eyes);
  teddy.position.set(-0.56, -0.43, 0.74);
  group.add(teddy);
  const light = new Light(5, 13, 1.3);
  light.group.position.set(0.3, 0.55, 0);
  group.add(light.group);
  const night = new THREE.Color('#2f3d6b'), warm = new THREE.Color('#8d6a8c'), cloth = new THREE.Color('#d9cbb0'), lit = new THREE.Color('#ffdf8a'), black = new THREE.Color('#000'), hot = new THREE.Color('#ffb52e');
  const shine = slider(tw, 0.22, (x) => {
    wall.color.lerpColors(night, warm, x);
    shade.color.lerpColors(cloth, lit, x);
    shade.emissive.lerpColors(black, hot, x * 0.8);
    bulb.emissive.lerpColors(black, hot, x);
    light.level(x);
    eyes.forEach((e) => (e.scale.y = 0.25 + 0.75 * x)); // al buio ha gli occhi chiusi
  });
  const press = slider(tw, 0.08, (x) => (button.position.z = 1.04 - 0.05 * x));
  group.scale.setScalar(0.94);
  return {
    group: new THREE.Group().add(group),
    set(v, levers, instant) {
      shine(v, instant);
      press(levers[0], instant);
    },
  };
};

/** Il tornello dello zoo: a ogni colpo gira di un posto e passa un visitatore. In alto, il cartello che li conta. */
const turnstile: Make = (tw) => {
  const group = new THREE.Group(), steel = metal('steel'), post = mat('#2f7d5b', { rough: 0.45 }), trim = mat('#f2ead8', { rough: 0.5 });
  group.add(box(2.7, 0.14, 1.4, mat('#cdb68c', { rough: 0.95 }), 0, -1.41, 0.72, 0.04));
  // l'ingresso: due pilastri, l'insegna e una giraffa che guarda chi entra
  for (const x of [-1.2, 1.2]) group.add(box(0.26, 1.96, 0.3, post, x, -0.36, 0.24, 0.05), box(0.34, 0.1, 0.38, trim, x, 0.64, 0.24, 0.03));
  const yellow = mat('#f2c14e', { rough: 0.8 }), spot = mat('#a8672a', { rough: 0.85 });
  group.add(rod(V(0.86, -1.3, 0.3), V(0.7, 0.28, 0.34), 0.13, yellow), dot(0.19, yellow, 0.62, 0.4, 0.42), dot(0.12, mat('#f7dfa2', { rough: 0.8 }), 0.5, 0.33, 0.52), dot(0.035, mat(C.ink), 0.6, 0.47, 0.6));
  for (const [x, y] of [[0.84, -0.9], [0.79, -0.5], [0.74, -0.1], [0.84, -0.2], [0.8, -1.15]]) group.add(dot(0.07, spot, x - 0.02, y, 0.42));
  for (const x of [0.6, 0.74]) group.add(rod(V(x, 0.5, 0.36), V(x + 0.02, 0.68, 0.34), 0.025, yellow), dot(0.045, spot, x + 0.02, 0.7, 0.34));
  // il cartello
  group.add(box(2.6, 1.0, 0.16, mat('#7c5cc4', { rough: 0.45 }), 0, 1.06, 0.34, 0.12), box(1.1, 0.84, 0.06, mat('#f7efdc', { rough: 0.5 }), 0, 1.06, 0.43, 0.08));
  for (const s of [-1, 1]) for (const [x, y, r] of [[0, -0.08, 0.13], [-0.14, 0.1, 0.06], [0, 0.16, 0.06], [0.14, 0.1, 0.06]]) group.add(disc(r, 0.04, trim, s * 0.92 + x, 1.06 + y, 0.43, 18)); // impronte
  // la colonnina del tornello
  group.add(box(0.34, 0.86, 0.36, mat('#56658a', { rough: 0.4 }), -0.1, -0.94, 1.12, 0.07));
  weld(group);
  const board = new Label(0.8, 0.8, 116);
  board.position.set(0, 1.05, 0.475);
  group.add(board);
  const arms = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + Math.PI / 2;
    arms.add(rod(V(0, 0, 0), V(Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0.1), 0.05, steel), dot(0.07, mat(C.coral, { rough: 0.4 }), Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0.1));
  }
  weld(arms).add(disc(0.14, 0.12, mat('#23262b', { rough: 0.4 }), 0, 0, 0.02, 24));
  arms.position.set(-0.1, -0.66, 1.36);
  group.add(arms);
  const colors: [string, string][] = [['#ff8fc0', '#5a3a24'], ['#5cbbee', '#c9772c'], ['#86d6a0', '#2a3a6a'], ['#f5b638', '#7a3f0e']];
  const people = colors.map(([c, h]) => {
    const who = doll(c, h);
    who.visible = false;
    group.add(who);
    return who;
  });
  let was: number | null = null, turns = 0;
  group.scale.setScalar(0.94);
  return {
    group: new THREE.Group().add(group),
    set(_v, _levers, instant, all = []) {
      const n = numberOf(all);
      board.text(String(n ?? '?'));
      const passed = was !== null && n !== null && n !== was && n !== 0;
      was = n;
      if (instant) { // fermo, con l'ultimo visitatore appena entrato
        people.forEach((w, i) => (w.visible = !!n && i === (n - 1) % 4));
        for (const w of people) w.position.set(-0.68, -1.34, 0.9);
        return;
      }
      if (!passed) return;
      const who = people[(n - 1) % 4], from = (-turns * Math.PI * 2) / 3, to = (-++turns * Math.PI * 2) / 3;
      tw.run(0.3, (k) => (arms.rotation.z = from + (to - from) * k), { key: arms, ease: ease.back });
      people.forEach((w) => w !== who && (w.visible = false));
      who.visible = true;
      tw.run(0.55, (k) => {
        who.position.set(1.15 - 1.83 * k, -1.34 + Math.abs(Math.sin(k * Math.PI * 3)) * 0.1, 0.9);
      }, { key: people, ease: ease.out });
    },
  };
};

/** I sette LED del dado elettronico: quali si accendono per fare ogni numero. */
const LEDS: [number, number][] = [[-1, 1], [1, 1], [-1, 0], [0, 0], [1, 0], [-1, -1], [1, -1]];
const FACES = ['', '3', '06', '036', '0156', '01356', '012456', '0123456'];
const glowdie: Make = (tw) => {
  const group = new THREE.Group(), turn = new THREE.Group();
  turn.add(box(2.4, 2.1, 0.8, mat('#2b3350', { rough: 0.35 }), 0, 0.42, 0.5, 0.34), box(2.08, 1.78, 0.06, mat('#141a2e', { rough: 0.6 }), 0, 0.42, 0.9, 0.2), box(1.3, 0.78, 0.5, mat('#4f5fc4', { rough: 0.4 }), 0, -1.04, 0.42, 0.12), box(1.06, 0.58, 0.06, mat('#f7efdc', { rough: 0.5 }), 0, -1.04, 0.68, 0.08));
  weld(turn);
  const dim = mat('#3a2630', { rough: 0.4 }), lit = new THREE.MeshStandardMaterial({ color: '#ff5f4a', emissive: '#ff3a20', emissiveIntensity: 0.9, roughness: 0.3 });
  const leds = LEDS.map(([x, y]) => {
    const d = mesh(new THREE.SphereGeometry(0.2, 22, 14), dim, x * 0.64, 0.42 + y * 0.56, 0.93), h = halo('#ff6a4a', 0.95, 0.1, true);
    d.scale.z = 0.5;
    h.position.set(x * 0.64, 0.42 + y * 0.56, 1.05);
    turn.add(d, h);
    return { d, h };
  });
  const board = new Label(0.9, 0.56, 118);
  board.position.set(0, -1.05, 0.72);
  turn.add(board);
  group.add(turn);
  let was = '';
  return {
    group,
    set(_v, levers, instant, all = []) {
      const n = numberOf(all), on = n === null ? '' : FACES[n], now = String(n ?? '?');
      leds.forEach(({ d, h }, i) => {
        d.material = on.includes(String(i)) ? lit : dim;
        h.visible = on.includes(String(i));
      });
      board.text(now);
      // mentre i numeri corrono trema un po'
      if (!instant && was && now !== was && levers[0] && !tw.calm) tw.run(0.14, (k) => (turn.rotation.z = Math.sin(k * Math.PI * 2) * 0.03), { key: turn, ease: (t) => t });
      was = now;
    },
  };
};

/** Il distributore: la boccia piena di biglie, lo sportello, e la tazza dove cadono. */
const marbles: Make = (tw) => {
  const group = new THREE.Group(), red = mat('#d8402f', { rough: 0.35 }), tints = ['#5cbbee', '#f5b638', '#86d6a0', '#f59ab8', '#b394ea', '#ff7d5a'].map((c) => mat(c, { rough: 0.15 }));
  group.add(box(2.2, 0.14, 1.3, mat('#c79a63', { rough: 0.7 }), 0, -1.42, 0.7, 0.04));
  // la base, con il foro da cui escono
  group.add(box(1.5, 0.66, 0.9, red, 0, -0.16, 0.6, 0.14), box(0.5, 0.56, 0.1, mat('#2a1512', { rough: 0.8 }), 0, -0.24, 1.03, 0.05), box(0.32, 0.8, 0.5, red, -0.72, -0.98, 0.5, 0.06), box(0.32, 0.8, 0.5, red, 0.72, -0.98, 0.5, 0.06));
  group.add(disc(0.4, 0.14, red, 0, 1.3, 0.6, 30).rotateX(Math.PI / 2), dot(0.1, mat(C.brass, { metal: 0.5, rough: 0.3 }), 0, 1.42, 0.6));
  // le biglie nella boccia
  for (let i = 0; i < 30; i++) {
    const a = i * 2.4, r = 0.56 * Math.sqrt(((i * 7) % 30) / 30) * (i > 23 ? 0.75 : 1), y = 0.28 + (i / 30) * 0.84;
    group.add(dot(0.14, tints[i % 6], Math.cos(a) * r, y, 0.6 + Math.sin(a) * r * 0.5));
  }
  weld(group);
  const glass = mesh(new THREE.SphereGeometry(0.84, 30, 22), new THREE.MeshStandardMaterial({ color: '#dff4ff', roughness: 0.05, transparent: true, opacity: 0.24, depthWrite: false }), 0, 0.72, 0.6);
  glass.scale.set(1, 0.76, 0.75);
  glass.castShadow = false;
  group.add(glass);
  // lo sportello si alza, e una lucina dice che è aperto
  const flap = box(0.46, 0.5, 0.07, mat('#e8e4da', { rough: 0.4 }), 0, 0, 0, 0.04), lamp = disc(0.1, 0.06, lens('#ffd52e', false), 0.54, -0.16, 1.07, 20);
  const hinge = new THREE.Group().add(flap);
  flap.position.y = -0.25;
  hinge.position.set(0, 0.03, 1.1);
  group.add(hinge, lamp);
  const open = slider(tw, 0.1, (x) => (hinge.rotation.x = -1.5 * x));
  // la tazza
  const cup = mesh(new THREE.CylinderGeometry(0.5, 0.4, 0.4, 32, 1, true), new THREE.MeshStandardMaterial({ color: '#cfeaf5', roughness: 0.1, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }), 0, -1.14, 1.06);
  cup.castShadow = false;
  group.add(cup);
  const places = [[-0.24, 0, 0.1], [0.02, 0, 0.16], [0.27, 0, 0.1], [-0.13, 0.22, 0.12], [0.15, 0.22, 0.12], [0.01, 0.43, 0.12], [-0.25, 0.42, 0.06], [0.27, 0.42, 0.06]];
  const fallen = places.map(([x, y, z], i) => {
    const b = dot(0.14, tints[(i * 5 + 1) % 6], x, -1.2 + y, 1.06 + z);
    b.visible = false;
    group.add(b);
    return b;
  });
  let was = 0;
  group.scale.setScalar(0.94);
  return {
    group: new THREE.Group().add(group),
    set(v, _levers, instant, _all, count = 0) {
      const n = Math.min(count, places.length);
      lamp.material = lens('#ffd52e', !!v);
      open(v, instant);
      fallen.forEach((b, i) => (b.visible = i < n));
      // l'ultima arriva rotolando dallo sportello
      if (!instant && n > was && !tw.calm) {
        const b = fallen[n - 1], [x, y, z] = places[n - 1], to = V(x, -1.2 + y, 1.06 + z), from = V(0, -0.3, 1.16);
        tw.run(0.36, (k) => {
          b.position.lerpVectors(from, to, k);
        }, { key: b, ease: ease.bounce });
      }
      was = n;
    },
  };
};

export const TIME = { photo, car, bedlamp, turnstile, glowdie, marbles };
