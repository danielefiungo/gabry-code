// Gli oggetti delle macchine che ricordano: il museo con il ladro e il guardiano, e i due banchetti del gioco a quiz.
import * as THREE from 'three';
import { halo, lens } from './components';
import { C, box, disc, ease, mat, mesh, metal, rod } from './kit';
import { Light, doll, dot, slider, weld, type Make } from './objects';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Museo di notte: arriva il ladro (A); dove c'è una seconda leva, il guardiano preme il suo pulsante (B). */
const museum: Make = (tw) => {
  const group = new THREE.Group(), wall = new THREE.MeshStandardMaterial({ color: '#5b4a78', roughness: 0.85 }), trim = mat('#e6cf9a', { rough: 0.5 }), marble = mat('#e9e4da', { rough: 0.4 }), gold = mat(C.brass, { rough: 0.3, metal: 0.5 });
  group.add(box(2.5, 0.16, 0.86, mat('#c79a63', { rough: 0.7 }), 0, -1.42, 0.52, 0.04), box(2.5, 0.1, 0.06, trim, 0, -1.2, 0.33, 0.02), box(2.5, 0.09, 0.08, trim, 0, 0.82, 0.33, 0.02));
  // un quadro da una parte: un tramonto sul mare
  group.add(box(0.62, 0.5, 0.06, gold, -0.82, 0.42, 0.32, 0.02), box(0.5, 0.38, 0.03, mat('#f7b267', { rough: 0.8 }), -0.82, 0.42, 0.35, 0.01), box(0.5, 0.14, 0.032, mat('#3f7fa6', { rough: 0.8 }), -0.82, 0.3, 0.351, 0.01), disc(0.07, 0.02, mat('#fff0b8', { rough: 0.8 }), -0.76, 0.44, 0.366, 18));
  // il piedistallo e il cuscino del diamante
  group.add(box(0.72, 0.12, 0.6, marble, 0, -1.29, 0.72, 0.03), box(0.54, 0.62, 0.46, marble, 0, -0.95, 0.72, 0.03), box(0.7, 0.1, 0.58, marble, 0, -0.6, 0.72, 0.03), box(0.4, 0.09, 0.34, mat('#a63446', { rough: 0.9 }), 0, -0.5, 0.72, 0.04));
  weld(group);
  const back = box(2.5, 2.9, 0.3, wall, 0, 0.05, 0.15, 0.06);
  group.add(back);
  const gem = new THREE.Group(), ice = new THREE.MeshStandardMaterial({ color: '#7fe0f5', roughness: 0.05, metalness: 0.1, emissive: '#2aa5c9', emissiveIntensity: 0.45, flatShading: true });
  gem.add(mesh(new THREE.CylinderGeometry(0.11, 0.2, 0.09, 8), ice, 0, 0.12, 0), mesh(new THREE.ConeGeometry(0.2, 0.24, 8).rotateX(Math.PI), ice, 0, -0.045, 0));
  gem.position.set(0, -0.28, 0.72);
  const glass = mesh(new THREE.BoxGeometry(0.6, 0.62, 0.5), new THREE.MeshStandardMaterial({ color: '#cfefff', roughness: 0.05, transparent: true, opacity: 0.22, depthWrite: false }), 0, -0.24, 0.72);
  glass.castShadow = false;
  group.add(gem, glass);

  // la sirena, in alto
  const siren = new THREE.Group(), red = new THREE.MeshStandardMaterial({ color: '#8f2f24', roughness: 0.2 });
  // la cupola guarda chi gioca: dal basso si vedrebbe solo la base
  siren.position.set(0, 1.22, 0.34);
  siren.add(disc(0.34, 0.1, mat('#e8e4da', { rough: 0.5 }), 0, 0, 0.02, 30), mesh(new THREE.SphereGeometry(0.27, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), red, 0, 0, 0.06));
  const glow = halo('#ff4a30', 3.6, 0.6, true);
  siren.add(glow);
  group.add(siren);
  const wave = new THREE.MeshBasicMaterial({ color: '#ff6a4a', transparent: true, opacity: 0 });
  for (const s of [0, Math.PI])
    for (const i of [0, 1]) {
      const a = new THREE.Mesh(new THREE.TorusGeometry(0.54 + i * 0.24, 0.045, 8, 18, 0.9), wave);
      a.position.set(0, 1.22, 0.6);
      a.rotation.z = s - 0.45;
      group.add(a);
    }

  // il ladro: mascherina sugli occhi, berretto e sacco
  const thief = new THREE.Group(), black = mat('#23262b', { rough: 0.8 });
  thief.add(doll('#4a4f58', '#23262b'), mesh(new THREE.TorusGeometry(0.2, 0.052, 8, 24, Math.PI), black, 0, 0.79, 0.03).rotateX(Math.PI / 2), dot(0.03, mat('#ffffff', { rough: 0.4 }), -0.085, 0.795, 0.25), dot(0.03, mat('#ffffff', { rough: 0.4 }), 0.085, 0.795, 0.25));
  const sack = new THREE.Group();
  sack.add(dot(0.22, mat('#b99763', { rough: 0.95 }), 0, 0, 0), dot(0.08, mat('#8c6d40', { rough: 0.95 }), 0.02, 0.21, 0));
  sack.position.set(-0.3, 0.32, 0.06);
  thief.add(sack);
  group.add(thief);
  let there = 0;
  const come = slider(tw, 0.55, (x) => {
    there = x;
    thief.visible = x > 0.02;
    thief.position.set(-1.3 + 0.6 * x, -1.33, 0.78);
    thief.scale.setScalar(0.95 * Math.max(0.01, Math.min(1, x * 1.5)));
  });

  // il guardiano e il suo pulsante sul muro
  const guard = new THREE.Group(), navy = mat('#2b4a8c', { rough: 0.6 });
  const button = new THREE.Group(), cap = disc(0.13, 0.12, mat('#3ddc6a', { rough: 0.35, glow: 0.25 }), 0, 0, 0.1, 24);
  button.add(box(0.4, 0.4, 0.1, mat('#d8dcdc', { rough: 0.4 }), 0, 0, 0.02, 0.05), cap);
  button.position.set(0.88, 0.1, 0.36);
  guard.add(doll('#3d6fc4', '#2b4a8c'), disc(0.2, 0.05, navy, 0, 0, 0, 24).rotateX(Math.PI / 2).translateZ(-0.98), dot(0.045, gold, 0, 0.98, 0.21), dot(0.04, gold, -0.1, 0.42, 0.2));
  const arm = new THREE.Group();
  arm.add(rod(V(0, 0, 0), V(0, 0.42, 0), 0.055, mat('#3d6fc4', { rough: 0.35 })), dot(0.075, mat('#f6d3a8'), 0, 0.46, 0));
  arm.position.set(0.12, 0.48, 0.1);
  guard.add(arm);
  guard.position.set(0.74, -1.33, 0.74);
  guard.scale.setScalar(0.95);
  group.add(guard, button);
  const push = slider(tw, 0.3, (x) => {
    arm.rotation.z = -2.5 * (1 - x) - 0.05;
    arm.scale.y = 0.75 + 0.75 * x;
    cap.position.z = -0.06 * x;
  });

  let on = false;
  const calm = new THREE.Color('#5b4a78'), hot = new THREE.Color('#b8404a');
  const shine = (k: number) => {
    red.color.set(k > 0.02 ? '#ff4a30' : '#8f2f24');
    red.emissive.set('#ff2a10');
    red.emissiveIntensity = k;
    glow.visible = k > 0.02;
    glow.material.opacity = 0.8 * k;
    wave.opacity = k * 0.9;
    wall.color.lerpColors(calm, hot, k * 0.75);
  };
  group.scale.setScalar(0.96);
  return {
    group: new THREE.Group().add(group),
    set(v, levers, instant) {
      on = !!v;
      guard.visible = button.visible = levers.length > 1;
      come(levers[0], instant);
      push(levers[1], instant);
      shine(on ? 0.8 : 0);
    },
    tick(_dt, t) {
      if (tw.calm) return;
      if (on) shine(0.55 + 0.45 * Math.sin(t * 7));
      gem.rotation.y = t * 0.8;
      // si guarda intorno, e se suona l'allarme trema
      thief.rotation.y = there * (on ? Math.sin(t * 22) * 0.12 : Math.sin(t * 1.7) * 0.35);
    },
  };
};

/** Il banchetto di chi gioca al quiz: con la leva alza la paletta, e se è stato il primo la sua luce si accende. */
const podium = (i: 0 | 1): Make => (tw) => {
  const color = i ? C.leverB : C.leverA, dark = i ? '#3f8a5a' : '#6b4fa6';
  const group = new THREE.Group(), desk = mat(color, { rough: 0.45 }), wood = mat(C.white, { rough: 0.5 });
  group.add(box(2.4, 0.18, 0.8, mat('#c79a63', { rough: 0.7 }), 0, -1.3, 0.42, 0.05), box(1.9, 0.94, 0.4, desk, 0, -0.76, 0.56, 0.08), box(2.08, 0.13, 0.52, wood, 0, -0.26, 0.56, 0.04));
  weld(group);
  const player = doll(color, i ? '#5a3a24' : '#c9772c');
  player.position.set(-0.3, -0.16, 0.3);
  player.scale.set(1.3, 1.3, 0.7);
  group.add(player);
  // la paletta
  const arm = new THREE.Group();
  arm.add(rod(V(0, 0, 0), V(0, 0.72, 0), 0.05, metal('steel')), disc(0.33, 0.07, mat(color, { rough: 0.35 }), 0, 1.0, 0, 30), disc(0.24, 0.08, wood, 0, 1.0, 0.002, 30), disc(0.13, 0.09, mat(dark, { rough: 0.4 }), 0, 1.0, 0.004, 24), dot(0.09, mat('#f6d3a8'), 0, 0.04, 0));
  arm.position.set(0.55, -0.2, 0.5);
  group.add(arm);
  const raise = slider(tw, 0.32, (x) => {
    arm.rotation.z = -1.35 * (1 - x);
    arm.position.y = -0.08 + 0.12 * x;
  }, ease.back);
  // la luce davanti al banchetto
  const lamp = mesh(new THREE.SphereGeometry(0.36, 28, 18), lens('#ffd52e', false), 0, -0.76, 0.78);
  lamp.scale.z = 0.55;
  const light = new Light(4.2, 8, 1.2);
  light.group.position.y = -0.76;
  group.add(disc(0.45, 0.08, metal('steel'), 0, -0.76, 0.78), lamp, light.group);
  const shine = slider(tw, 0.25, (x) => light.level(x));
  let on = false;
  return {
    group,
    set(v, levers, instant) {
      on = !!v;
      raise(levers[i], instant);
      lamp.material = lens('#ffd52e', on);
      shine(on, instant);
    },
    tick(_dt, t) {
      if (!tw.calm) player.position.y = -0.16 + (on ? Math.abs(Math.sin(t * 6)) * 0.1 : 0); // chi ha vinto saltella
    },
  };
};

export const MEMORIES = { museum, podiumA: podium(0), podiumB: podium(1) };
