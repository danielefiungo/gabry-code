// Gli oggetti che obbediscono a un indirizzo: la cassettiera, la casa con le quattro finestre e il carillon.
import * as THREE from 'three';
import { NOTE_TINTS } from './boxes';
import { halo } from './components';
import { C, Label, box, disc, ease, mat, mesh, metal, rod } from './kit';
import { doll, dot, slider, weld, type Make } from './objects';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** I quattro segni dei cassetti: cerchio, quadrato, triangolo e cuore. */
export function sign(i: number, r: number, m: THREE.Material) {
  if (i === 0) return disc(r * 0.9, 0.06, m, 0, 0, 0, 34);
  if (i === 1) return box(r * 1.6, r * 1.6, 0.06, m, 0, 0, 0, 0.02);
  const s = new THREE.Shape();
  if (i === 2) {
    s.moveTo(-r, -r * 0.82);
    s.lineTo(r, -r * 0.82);
    s.lineTo(0, r * 0.95);
  } else {
    s.moveTo(0, -r);
    s.bezierCurveTo(-r * 1.7, r * 0.15, -r * 0.75, r * 1.45, 0, r * 0.5);
    s.bezierCurveTo(r * 0.75, r * 1.45, r * 1.7, r * 0.15, 0, -r);
  }
  s.closePath();
  const g = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false, curveSegments: 18 }), m);
  g.geometry.translate(0, 0, -0.03);
  return g;
}
const SIGNS = ['#5cbbee', '#86d6a0', '#f5b638', '#f0567a'];

/** La cassettiera: il cassetto scelto si ribalta in avanti, e dentro c'è una sorpresa della sua forma. */
const chest: Make = (tw) => {
  const group = new THREE.Group(), wood = mat('#b9793f', { rough: 0.65 }), dark = mat('#4a2c16', { rough: 0.9 }), face = mat('#f2d9ab', { rough: 0.6 });
  group.add(box(2.7, 0.16, 1.0, wood, 0, 1.36, 0.5, 0.05), box(2.7, 0.16, 1.0, wood, 0, -1.28, 0.5, 0.05), box(0.14, 2.6, 0.9, wood, -1.25, 0.04, 0.5, 0.03), box(0.14, 2.6, 0.9, wood, 1.25, 0.04, 0.5, 0.03), box(0.12, 2.6, 0.86, wood, 0, 0.04, 0.5, 0.03), box(2.5, 0.12, 0.86, wood, 0, 0.04, 0.5, 0.03), box(2.5, 2.6, 0.1, dark, 0, 0.04, 0.12, 0.02));
  for (const x of [-1.05, 1.05]) group.add(box(0.24, 0.16, 0.3, wood, x, -1.42, 0.7, 0.04));
  weld(group);
  const drawers = [0, 1, 2, 3].map((i) => {
    const x = (i % 2 ? 1 : -1) * 0.62, y = i < 2 ? -0.62 : 0.7, hinge = new THREE.Group(), gift = sign(i, 0.34, mat(SIGNS[i], { rough: 0.3, glow: 0.35 })), back = new THREE.MeshStandardMaterial({ color: '#4a2c16', roughness: 0.9 });
    const front = new THREE.Group().add(box(1.08, 1.12, 0.1, face, 0, 0.56, 0, 0.05), sign(i, 0.32, mat(SIGNS[i], { rough: 0.4 })).translateY(0.62).translateZ(0.06), box(0.34, 0.07, 0.1, metal('steel'), 0, 0.15, 0.08, 0.03));
    hinge.add(front);
    hinge.position.set(x, y - 0.56, 0.98);
    gift.position.set(x, y + 0.08, 0.5);
    const glow = halo('#ffdf8a', 2.2, 0.2, true);
    glow.position.set(x, y, 0.4);
    group.add(mesh(new THREE.PlaneGeometry(1.06, 1.14), back, x, y, 0.18), gift, glow, hinge);
    const cold = new THREE.Color('#4a2c16'), warm = new THREE.Color('#ffe19a');
    return slider(tw, 0.34, (k) => {
      hinge.rotation.x = 1.38 * k;
      gift.visible = glow.visible = k > 0.05;
      gift.scale.setScalar(Math.max(0.01, k));
      glow.material.opacity = 0.5 * k;
      back.color.lerpColors(cold, warm, k);
    }, ease.out);
  });
  group.scale.setScalar(0.92);
  return {
    group: new THREE.Group().add(group),
    set: (_v, _levers, instant, all = []) => drawers.forEach((open, i) => open(all[i], instant)),
  };
};
/** La tesserina di un cassetto, accanto al suo morsetto. */
const tag = (i: number): Make => () => {
  const group = new THREE.Group(), dark = mat(C.ink, { rough: 0.35 }), lit = mat(C.on, { rough: 0.35, glow: 0.4 }), s = sign(i, 0.66, dark);
  s.position.z = 0.25;
  group.add(box(2.1, 2.1, 0.22, mat(C.white, { rough: 0.5 }), 0, 0, 0.11, 0.3), s);
  return { group, set: (v) => void (s.material = v ? lit : dark) };
};

/**
 * La casa di sera: la cornice segna la finestra scelta dalle leve, le luci sono quelle che la memoria ricorda.
 * Prima ne ha due, una sopra l'altra, e le costruisce chi gioca; poi quattro. L'ordine delle stanze è quello in cui arrivano le luci.
 */
const home = (small: boolean): Make => (tw) => {
  const group = new THREE.Group(), wall = mat('#e07b54', { rough: 0.85 }), trim = mat('#fff6e6', { rough: 0.5 }), roof = new THREE.Shape();
  group.add(box(2.7, 0.14, 1.1, mat('#5f9b5a', { rough: 0.95 }), 0, -1.42, 0.6, 0.04), box(2.2, 2.2, 0.7, wall, 0, -0.26, 0.45, 0.03), box(2.3, 0.1, 0.76, trim, 0, -0.2, 0.45, 0.02));
  roof.moveTo(-1.34, 0);
  roof.lineTo(1.34, 0);
  roof.lineTo(0.72, 0.56);
  roof.lineTo(-0.72, 0.56);
  roof.closePath();
  group.add(mesh(new THREE.ExtrudeGeometry(roof, { depth: 0.78, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }), mat('#6b4fa6', { rough: 0.7 }), 0, 0.86, 0.08), box(0.26, 0.46, 0.26, mat('#a8553a', { rough: 0.9 }), 0.62, 1.42, 0.42, 0.03));
  // la porta: in mezzo, oppure accanto alla finestra
  const door = small ? 0.64 : 0;
  group.add(box(0.38, 0.72, 0.08, mat('#2f7d5b', { rough: 0.5 }), door, -1.0, 0.82, 0.05), dot(0.035, mat(C.brass, { metal: 0.5, rough: 0.3 }), door + 0.11, -1.0, 0.88));
  for (const x of [-1.16, 1.16]) group.add(dot(0.2, mat('#3f8a4f', { rough: 0.95 }), x, -1.22, 0.9));
  const at = (i: number): [number, number] => (small ? [-0.32, i ? -0.76 : 0.33] : [(i % 2 ? 1 : -1) * 0.62, i > 1 ? 0.33 : -0.76]), list = small ? [0, 1] : [0, 1, 2, 3];
  for (const i of list) group.add(box(0.76, 0.84, 0.08, trim, ...at(i), 0.82, 0.03));
  weld(group);
  const rooms = list.map((i) => {
    const [x, y] = at(i), pane = new THREE.MeshStandardMaterial({ color: '#22304f', roughness: 0.7 }), glow = halo('#ffcf5a', 1.9, 0.2, true);
    // chi abita qui si vede quando la luce è accesa
    const who = new THREE.Group(), shape = mat('#a8632a', { rough: 0.95 });
    who.add(disc(0.12, 0.01, shape, 0, 0.0, 0, 20), box(0.34, 0.24, 0.01, shape, 0, -0.2, 0, 0.005));
    if (i % 2) who.add(disc(0.05, 0.01, shape, -0.09, 0.1, 0, 12), disc(0.05, 0.01, shape, 0.09, 0.1, 0, 12));
    weld(who).position.set(x, y - 0.06, 0.885);
    glow.position.set(x, y, 1);
    group.add(mesh(new THREE.PlaneGeometry(0.62, 0.7), pane, x, y, 0.875), who, glow, box(0.04, 0.7, 0.03, trim, x, y, 0.9, 0.01));
    const night = new THREE.Color('#22304f'), warm = new THREE.Color('#ffd76a'), black = new THREE.Color('#000'), hot = new THREE.Color('#ffae2e');
    return slider(tw, 0.2, (k) => {
      pane.color.lerpColors(night, warm, k);
      pane.emissive.lerpColors(black, hot, k * 0.75);
      who.visible = glow.visible = k > 0.1;
      glow.material.opacity = 0.55 * k;
    });
  });
  const frame = new THREE.Group(), pink = mat('#58f0d0', { rough: 0.3, glow: 0.55 });
  for (const s of [-1, 1]) frame.add(box(0.98, 0.1, 0.12, pink, 0, s * 0.47, 0, 0.04), box(0.1, 1.04, 0.12, pink, s * 0.44, 0, 0, 0.04));
  weld(frame);
  group.add(frame);
  const seen = { k: 0 };
  let chosen = -1;
  group.scale.setScalar(0.94);
  return {
    group: new THREE.Group().add(group),
    set(_v, levers, instant, all = []) {
      rooms.forEach((light, i) => light(all[i], instant));
      const i = small ? (levers[0] ? 0 : 1) : 2 * (levers[0] ?? 0) + (levers[1] ?? 0);
      if (i === chosen && !instant) return;
      const [x0, y0] = at(Math.max(0, chosen)), [x, y] = at(i);
      chosen = i;
      const put = (k: number) => void frame.position.set(x0 + (x - x0) * k, y0 + (y - y0) * k, 0.92);
      if (instant) put(1); // nelle vignette il tempo non passa
      tw.run(instant ? 0.001 : 0.22, instant ? () => put(1) : put, { key: seen });
    },
  };
};
/** La tesserina di una finestra: la casetta in piccolo, e quale delle due è la sua. */
const room = (i: number): Make => () => {
  const group = new THREE.Group(), dark = mat(C.ink, { rough: 0.35 }), lit = mat(C.on, { rough: 0.35, glow: 0.4 }), pale = mat('#d8cdbb', { rough: 0.6 });
  const panes = [0.34, -0.44].map((y) => box(0.86, 0.6, 0.08, pale, 0, y, 0.25, 0.04));
  const roof = new THREE.Shape([new THREE.Vector2(-0.82, 0), new THREE.Vector2(0.82, 0), new THREE.Vector2(0, 0.24)]);
  group.add(box(2.1, 2.1, 0.22, mat(C.white, { rough: 0.5 }), 0, 0, 0.11, 0.3), ...panes, mesh(new THREE.ExtrudeGeometry(roof, { depth: 0.06, bevelEnabled: false }), pale, 0, 0.7, 0.22));
  return { group, set: (v) => void (panes[i].material = v ? lit : dark) };
};

/** Il carillon: una manovella, la ballerina che gira, e tre campane appese a un arco, una per nota. */
const musicbox: Make = (tw) => {
  const group = new THREE.Group(), wood = mat('#8a4b9c', { rough: 0.45 }), gold = mat(C.brass, { rough: 0.3, metal: 0.5 }), trim = mat('#f4e3c0', { rough: 0.5 });
  group.add(box(2.5, 0.14, 1.1, trim, 0, -1.42, 0.6, 0.04), box(2.2, 0.66, 0.9, wood, 0, -1.04, 0.58, 0.08), box(2.3, 0.1, 1.0, trim, 0, -0.68, 0.58, 0.03), disc(0.5, 0.08, gold, 0, -0.6, 0.6, 34).rotateX(Math.PI / 2));
  for (const [x, c] of [[-0.66, NOTE_TINTS[0]], [0, NOTE_TINTS[1]], [0.66, NOTE_TINTS[2]]] as const) group.add(disc(0.14, 0.05, mat(c, { rough: 0.4 }), x, -1.04, 1.04, 22));
  const arch = new THREE.CatmullRomCurve3([V(-1.16, -0.7, 0.4), V(-1.18, 0.5, 0.4), V(-0.86, 1.26, 0.4), V(0, 1.5, 0.4), V(0.86, 1.26, 0.4), V(1.18, 0.5, 0.4), V(1.16, -0.7, 0.4)]);
  group.add(mesh(new THREE.TubeGeometry(arch, 50, 0.07, 10), gold));
  weld(group);
  const bells = [-0.74, 0, 0.74].map((x, i) => {
    const g = new THREE.Group(), y = i === 1 ? 1.44 : 1.3, m = new THREE.MeshStandardMaterial({ color: NOTE_TINTS[i], roughness: 0.3, metalness: 0.15 });
    g.add(rod(V(0, 0, 0), V(0, -0.16, 0), 0.025, gold), bellShape(0.3, m).translateY(-0.5));
    g.position.set(x, y, 0.5);
    const glow = halo(NOTE_TINTS[i], 1.7, 0.1, true);
    glow.position.set(x, y - 0.5, 0.9);
    group.add(g, glow);
    return { g, m, glow };
  });
  const dancer = new THREE.Group(), skirt = mesh(new THREE.ConeGeometry(0.42, 0.24, 24, 1, true), new THREE.MeshStandardMaterial({ color: '#ffd1e4', roughness: 0.8, side: THREE.DoubleSide }), 0, 0.36, 0);
  dancer.add(doll('#ff8fc0', '#5a3a24'), skirt);
  for (const s of [-1, 1]) dancer.add(rod(V(s * 0.12, 0.52, 0), V(s * 0.3, 0.92, 0), 0.035, mat('#f6d3a8')), rod(V(s * 0.3, 0.92, 0), V(s * 0.06, 1.16, 0), 0.035, mat('#f6d3a8')));
  dancer.position.set(0, -0.56, 0.62);
  dancer.scale.setScalar(0.94);
  const crank = new THREE.Group().add(rod(V(0, 0, 0), V(0, 0.34, 0), 0.045, metal('steel')), dot(0.09, mat(C.coral, { rough: 0.4 }), 0, 0.36, 0.05), disc(0.08, 0.12, gold, 0, 0, 0, 18));
  crank.position.set(1.2, -1.04, 0.95);
  group.add(dancer, crank);
  let going = false;
  group.scale.setScalar(0.94);
  return {
    group: new THREE.Group().add(group),
    set(_v, levers, instant, all = []) {
      going = !!levers[0];
      bells.forEach(({ g, m, glow }, i) => {
        const on = !!all[i];
        m.emissive.set(on ? NOTE_TINTS[i] : '#000');
        m.emissiveIntensity = on ? 0.7 : 0;
        if (on && !glow.visible && !instant && !tw.calm) tw.run(0.5, (k) => (g.rotation.z = Math.sin(k * Math.PI * 3) * 0.3 * (1 - k)), { key: g, ease: (t) => t });
        glow.visible = on;
      });
    },
    tick(dt) {
      if (!going || tw.calm) return;
      dancer.rotation.y += dt * 2.2;
      crank.rotation.z -= dt * 2.2;
    },
  };
};
/** Una campana appesa: la bocca in basso, il batacchio che spunta. */
function bellShape(r: number, m: THREE.Material) {
  const pts = [[0.001, 1.15], [0.4, 1.08], [0.6, 0.75], [0.66, 0.2], [0.82, -0.25], [1.1, -0.5], [1.1, -0.62], [0.9, -0.62]].map(([x, y]) => new THREE.Vector2(x * r, y * r)).reverse(); // dal basso in alto, se no la campana si vede al rovescio
  const g = new THREE.Group().add(mesh(new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(28), 28), m), dot(r * 0.2, mat(C.brass, { rough: 0.3, metal: 0.4 }), 0, -r * 0.74, 0));
  return g;
}
/** La tesserina di una nota: la campana e il suo nome. */
const bell = (i: number): Make => () => {
  const group = new THREE.Group(), dark = mat('#6b6258', { rough: 0.5 }), lit = mat(NOTE_TINTS[i], { rough: 0.35, glow: 0.45 }), shape = bellShape(0.92, dark);
  shape.position.set(0, -0.12, 0.3);
  shape.scale.z = 0.3;
  const name = new Label(1.5, 0.7, 116).text(['Do', 'Re', 'Mi'][i], '#ffffff');
  name.position.set(0, 0.02, 0.62);
  group.add(box(2.1, 2.1, 0.22, mat(C.white, { rough: 0.5 }), 0, 0, 0.11, 0.3), shape, name);
  return { group, set(v) {
    (shape.children[0] as THREE.Mesh).material = v ? lit : dark;
    name.text(['Do', 'Re', 'Mi'][i], v ? C.ink : '#ffffff');
  } };
};

export const ORDERS = { chest, tagDot: tag(0), tagBox: tag(1), tagTri: tag(2), tagHeart: tag(3), cottage: home(true), roomUp: room(0), roomDown: room(1), house: home(false), musicbox, bellDo: bell(0), bellRe: bell(1), bellMi: bell(2) };
