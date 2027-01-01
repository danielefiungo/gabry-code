import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Sound } from '../src/audio/audio';
import { ALONE, GONE, pace, STILL, Watch, type Mood } from '../src/scene/rest';

describe('quanto spesso si disegna', () => {
  const mood = (m: Partial<Mood> = {}): Mood => ({ moving: false, backdrop: false, covered: false, quiet: 0, alone: 0, seen: 2, ...m });
  it('mentre si gioca si disegna a ogni fotogramma, anche dopo una lunga pausa', () => {
    expect(pace(mood({ moving: true }))).toBe(0);
    expect(pace(mood({ moving: true, alone: GONE + 1 }))).toBe(0);
  });
  it('più passa il tempo, meno si disegna', () => {
    const all = [mood(), mood({ quiet: STILL + 1, seen: 1 }), mood({ quiet: STILL + 1, alone: ALONE + 1, seen: 1 }), mood({ alone: GONE + 1, seen: 1 })].map(pace);
    expect(all).toEqual([...all].sort((a, b) => a - b));
    expect(new Set(all).size).toBe(4);
    expect(all[3]).toBe(Infinity);
  });
  it('un oggetto che gira resta fluido, la corrente da sola può rallentare', () => {
    const late = { quiet: STILL + 1, alone: ALONE + 1 };
    expect(pace(mood({ ...late, seen: 2 }))).toBeLessThan(pace(mood({ ...late, seen: 1 })));
  });
  it('sotto la mappa si finisce il movimento e poi ci si ferma', () => {
    expect(pace(mood({ covered: true, moving: true }))).toBeLessThan(100);
    expect(pace(mood({ covered: true }))).toBe(Infinity);
  });
});

describe('che cosa è cambiato sul banco', () => {
  const setup = () => {
    const root = new THREE.Group(), fan = new THREE.Group(), still = new THREE.Group(), w = new Watch();
    const blade = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
    blade.castShadow = true;
    const spark = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
    const beads = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 4);
    fan.add(blade);
    root.add(fan, spark, beads, still);
    beads.count = 0;
    const look = () => w.look(root, still);
    look();
    return { root, fan, still, blade, spark, beads, look };
  };
  it('se non si muove niente lo dice', () => {
    const { look } = setup();
    expect([look(), look()]).toEqual([0, 0]);
  });
  it('distingue la luce da quello che ha un’ombra', () => {
    const { look, fan, spark, blade } = setup();
    fan.rotation.z += 0.1;
    expect(look()).toBe(2);
    spark.scale.setScalar(1.1);
    expect(look()).toBe(1);
    blade.material.emissiveIntensity = 0.3;
    expect(look()).toBe(1);
    blade.material = new THREE.MeshStandardMaterial();
    expect(look()).toBe(1);
    expect(look()).toBe(0);
  });
  it('vede la corrente che scorre, e anche quando si spegne', () => {
    const { look, beads } = setup();
    beads.instanceMatrix.needsUpdate = true;
    expect(look()).toBe(0); // nessuna pallina in vista
    beads.count = 2;
    expect(look()).toBe(1);
    beads.instanceMatrix.needsUpdate = true;
    expect(look()).toBe(1);
    beads.count = 0;
    expect(look()).toBe(1);
    expect(look()).toBe(0);
  });
  it('vede chi compare e chi sparisce, non quello che succede dove non guarda', () => {
    const { look, root, fan, still } = setup(), extra = new THREE.Group();
    root.add(extra);
    expect(look()).toBe(2);
    fan.visible = false;
    expect(look()).toBe(2);
    still.position.x = 3;
    expect(look()).toBe(0);
  });
  it('un movimento lentissimo prima o poi si vede', () => {
    const { look, fan } = setup();
    let seen = 0;
    for (let i = 0; i < 20; i++) {
      fan.position.x += 0.0001;
      if (look()) seen++;
    }
    expect(seen).toBeGreaterThan(1);
    expect(seen).toBeLessThan(6);
  });
});

describe('il motore audio si ferma quando non serve', () => {
  const made: { state: string }[] = [];
  beforeEach(() => {
    vi.useFakeTimers();
    made.length = 0;
    const param = () => ({ value: 0, setTargetAtTime() {}, setValueAtTime() {}, cancelScheduledValues() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {} });
    const node = () => ({ gain: param(), frequency: param(), playbackRate: param(), Q: param(), connect: (x: unknown) => x, start() {}, stop() {}, setPeriodicWave() {} });
    vi.stubGlobal('window', globalThis);
    vi.stubGlobal('AudioContext', class {
      state = 'running'; currentTime = 0; sampleRate = 8000; destination = {};
      constructor() { made.push(this); }
      createGain = node; createDynamicsCompressor = node; createOscillator = node; createBufferSource = node; createBiquadFilter = node; createPeriodicWave = () => ({});
      createBuffer = (_: number, n: number) => ({ getChannelData: () => new Float32Array(Math.ceil(n)) });
      async suspend() { this.state = 'suspended'; }
      async resume() { this.state = 'running'; }
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  it('con tutto spento si ferma dopo la sfumatura, e riparte', () => {
    const s = new Sound();
    s.unlock();
    s.set(false, false);
    expect(made[0].state).toBe('running');
    vi.advanceTimersByTime(2500);
    expect(made[0].state).toBe('suspended');
    s.unlock(); // un tocco qualsiasi non lo riaccende
    expect(made[0].state).toBe('suspended');
    s.set(false, true);
    expect(made[0].state).toBe('running');
    vi.advanceTimersByTime(5000);
    expect(made[0].state).toBe('running');
    s.set(false, false);
  });
  it('dove suona la macchina la musica tace, anche con una fanfara', () => {
    const s = new Sound(), to: number[] = [];
    s.unlock();
    (s as any).tune.gain.setTargetAtTime = (v: number) => to.push(v);
    s.watch(null, { quiet: true, lamps: [] } as never);
    s.play('level');
    s.set(false, true);
    s.set(true, true);
    expect(new Set(to)).toEqual(new Set([0]));
    s.watch(null, { quiet: false, lamps: [] } as never);
    expect(to.at(-1)).toBeGreaterThan(0);
    s.set(false, false);
  });
  it('tornando al gioco con tutto spento resta fermo', () => {
    const s = new Sound();
    s.unlock();
    s.set(false, false);
    s.pause(true);
    s.pause(false);
    vi.advanceTimersByTime(2500);
    expect(made[0].state).toBe('suspended');
  });
  it('chi gioca in silenzio non lo accende nemmeno, finché non lo chiede', () => {
    const s = new Sound();
    s.set(false, false);
    s.unlock();
    expect(made).toHaveLength(0);
    s.set(true, false);
    s.unlock();
    expect(made[0].state).toBe('running');
    s.set(false, false);
  });
});
