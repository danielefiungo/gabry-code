// Il suonatore: legge gli spartiti di songs.ts una croma alla volta e li suona con strumenti sintetizzati.
import type { Mood } from './moments';
import { BARS, midi, SONGS, stepOf, type Bar, type Drum, type Groove, type Lead, type SongId } from './songs';
import { hz, Synth } from './synth';

/** A che punto è una scaletta: quale canzone, quale battuta. */
interface Place { n: number; bar: number }

/** Il timbro degli strumenti che tengono la nota: quanto è forte ogni armonica. */
const WAVES = {
  clarinet: [1, 0.04, 0.42, 0.03, 0.2, 0.02, 0.08],
  organ: [1, 0.55, 0.12, 0.34, 0, 0.1, 0, 0.12],
  chip: [1, 0, 0.33, 0, 0.2, 0, 0.12],
  brass: [1, 0.7, 0.55, 0.38, 0.26, 0.16, 0.1, 0.06],
};
interface Voice { vol: number; attack: number; release: number; vibrato?: number; /** la nota si spegne da sola */ fade?: boolean }

export class Music extends Synth {
  mood: Mood = 'play';
  /** quello che si sente adesso: una domanda aspetta la fine della battuta, le prove no */
  private now: Mood = 'play';
  /** la canzone che si sente adesso */
  song: SongId = 'officina';
  private list: SongId[] = ['officina'];
  private next: SongId[] | null = null;
  private place: Place = { n: 0, bar: 0 };
  private places = new Map<string, Place>();
  /** quante volte ogni canzone è già arrivata in fondo */
  private plays = new Map<SongId, number>();
  private i = 0;
  private roll = 0;
  private bus: GainNode;
  private strings = new Map<number, { buffer: AudioBuffer; rate: number }>();
  private waves = new Map<keyof typeof WAVES, PeriodicWave>();

  constructor(c: BaseAudioContext, out: AudioNode) {
    const bus = c.createGain();
    bus.connect(out);
    super(c, bus);
    this.bus = bus;
  }

  /** Da adesso si suona questa scaletta. Il cambio aspetta la fine della battuta. */
  play(list: SongId[]) {
    this.next = list.join() === this.list.join() ? null : list;
  }
  private change(list: SongId[]) {
    // chi torna qui riprende da dove era: dalla parte dopo, se questa l'ha già sentita
    const bars = BARS[this.song], now = bars[this.place.bar];
    let from = this.place.bar - now.index;
    if (now.index > 1) while (from < bars.length && bars[from].section === now.section) from++;
    const stopped = from < bars.length ? { n: this.place.n, bar: from } : { n: (this.place.n + 1) % this.list.length, bar: 0 };
    this.places.set(this.list.join(), stopped);
    const place = this.places.get(list.join()) ?? { n: 0, bar: 0 };
    // la stessa canzone in due scalette non ricomincia: va avanti
    this.place = list[place.n] === this.song ? { n: place.n, bar: this.place.bar } : { ...place };
    this.list = list;
    this.next = null;
  }

  /** Suona la prossima croma e dice quanto dura. */
  step(grid: number): number {
    if (!this.i && this.next) this.change(this.next);
    if (!this.i || this.mood === 'test' || this.now === 'test') this.now = this.mood;
    this.song = this.list[this.place.n];
    const bars = BARS[this.song], bar = bars[this.place.bar], size = bar.notes.length, step = stepOf(this.song);
    if (!this.i) this.bus.gain.setTargetAtTime(SONGS[this.song].gain, grid, 0.03);
    this.sound(bar, bars[(this.place.bar + 1) % bars.length], this.i, grid + (this.i % 2) * step * SONGS[this.song].swing, step);
    if (++this.i === size) {
      this.i = 0;
      if (++this.place.bar === bars.length) {
        this.plays.set(this.song, (this.plays.get(this.song) ?? 0) + 1);
        this.place = { n: (this.place.n + 1) % this.list.length, bar: 0 };
      }
    }
    return step;
  }

  private sound(bar: Bar, after: Bar, i: number, at: number, step: number) {
    const s = bar.section, g = s.groove, up = s.up ?? 0, size = bar.notes.length;
    const beat = bar.index * size + i, on = (pattern: string) => pattern[beat % pattern.length];
    const half = i < size / 2 ? 0 : 1, [bass, low, ...chord] = bar.chords[half];
    if (this.now !== 'test') this.roll = 0;

    // melodia
    const name = bar.notes[i];
    if (name !== '.' && name !== '-') {
      let long = 1;
      while (bar.notes[i + long] === '-') long++;
      this.lead(this.player(s.lead), midi(name) + up, at, long * step, step);
    }
    if (s.answer && i % 2 === 1) this.marimba(chord[[1, 2, 3, 2][i >> 1]] + up, at, 0.13);

    // basso
    const b = on(g.bass);
    if (b !== '.' && bar.index >= (s.late ?? 0)) {
      const minor = chord.some((n) => (n - bass) % 12 === 3), next = after.chords[0][0];
      const n = { r: bass, p: bass, l: half && bar.chords[0] !== bar.chords[1] ? bass : low, t: bass + (minor ? 3 : 4), f: bass + 7, o: bass + 12, a: next + (next > bass ? -1 : 1) }[b] ?? bass;
      this.bass(n + up, at, step * (b === 'p' ? 0.8 : 1.7), b === 'p' ? 0.6 : 1);
    }

    // accompagnamento
    const c = on(g.comp);
    if (c !== '.') this.comp(g.hand, c, chord.map((n) => n + up), i, at, step);

    this.beat(g, bar, i, at, step);
  }

  /** Alla ripetizione gli strumenti si scambiano: la stessa canzone non torna mai uguale subito. */
  private player(who: Lead): Lead {
    const all = SONGS[this.song].leads;
    return all[(all.indexOf(who) + (this.plays.get(this.song) ?? 0)) % all.length];
  }

  // ---------- strumenti ----------
  private lead(who: Lead, n: number, at: number, dur: number, step: number) {
    const hold = Math.max(dur, step * 1.2);
    switch (who) {
      case 'marimba': return this.marimba(n, at, 0.46);
      case 'bells':
        this.tone(hz(n), at, 0.7, 0.24);
        this.tone(hz(n) * 2.76, at, 0.22, 0.07);
        this.tone(hz(n) * 2, at, 0.35, 0.08);
        return;
      case 'pizz':
        this.pluck(n, at, 0.7);
        this.tone(hz(n), at, 0.22, 0.2);
        return;
      case 'pan': // tamburo d'acciaio: l'ottava si sente quasi quanto la nota
        this.tone(hz(n), at, 0.6, 0.4, { type: 'triangle' });
        this.tone(hz(n) * 2.01, at, 0.42, 0.2);
        this.tone(hz(n) * 3.02, at, 0.16, 0.06);
        return;
      case 'clarinet': return this.sing('clarinet', n, at, hold * 0.95, { vol: 0.16, attack: 0.03, release: 0.05, vibrato: 0.004 });
      case 'organ':
        this.knock(at, 3200, 0.05, 0.03);
        return this.sing('organ', n, at, hold * 0.9, { vol: 0.165, attack: 0.018, release: 0.04, vibrato: 0.005 });
      case 'chip': return this.sing('chip', n, at, Math.max(hold, step * 1.8), { vol: 0.2, attack: 0.004, release: 0.05, fade: true });
      case 'brass':
        this.sing('brass', n, at, hold * 0.95, { vol: 0.15, attack: 0.035, release: 0.06, vibrato: 0.004 });
        return this.sing('brass', n - 12, at, hold * 0.95, { vol: 0.07, attack: 0.045, release: 0.06 });
      case 'whistle': return this.whistle(n, at, hold);
    }
  }
  private whistle(n: number, at: number, dur: number) {
    const c = this.c, a = c.createOscillator(), g = c.createGain(), wave = c.createOscillator(), depth = c.createGain(), end = at + dur;
    a.frequency.setValueAtTime(hz(n) * 0.97, at);
    a.frequency.exponentialRampToValueAtTime(hz(n), at + 0.05);
    wave.frequency.value = 5.6;
    depth.gain.setValueAtTime(0, at);
    depth.gain.linearRampToValueAtTime(hz(n) * 0.008, end);
    wave.connect(depth).connect(a.frequency);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(0.17, at + 0.03);
    g.gain.setValueAtTime(0.17, end - 0.08);
    g.gain.linearRampToValueAtTime(0, end);
    a.connect(g).connect(this.out);
    for (const o of [a, wave]) {
      o.start(at);
      o.stop(end + 0.02);
    }
    this.tone(hz(n) * 2, at, 0.12, 0.03);
  }
  /** Uno strumento che tiene la nota, con il timbro preso da WAVES. */
  private sing(kind: keyof typeof WAVES, n: number, at: number, dur: number, v: Voice) {
    const c = this.c, a = c.createOscillator(), g = c.createGain(), end = at + dur, full = Math.min(at + v.attack, end);
    let wave = this.waves.get(kind);
    if (!wave) this.waves.set(kind, (wave = c.createPeriodicWave(new Float32Array(WAVES[kind].length + 1), Float32Array.of(0, ...WAVES[kind]))));
    a.setPeriodicWave(wave);
    a.frequency.setValueAtTime(hz(n), at);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(v.vol, full);
    if (v.fade) g.gain.exponentialRampToValueAtTime(v.vol * 0.12, end);
    else g.gain.setValueAtTime(v.vol, Math.max(full, end - v.release));
    g.gain.linearRampToValueAtTime(0, end + (v.fade ? v.release : 0));
    a.connect(g).connect(this.out);
    a.start(at);
    a.stop(end + v.release + 0.02);
    if (v.vibrato && dur > 0.3) {
      const w = c.createOscillator(), depth = c.createGain();
      w.frequency.value = 5.4;
      depth.gain.setValueAtTime(0, at + 0.12);
      depth.gain.linearRampToValueAtTime(hz(n) * v.vibrato, end);
      w.connect(depth).connect(a.frequency);
      w.start(at);
      w.stop(end + 0.02);
    }
  }
  private bass(n: number, at: number, dur: number, soft = 1) {
    this.tone(hz(n), at, dur, 0.5 * soft, { type: 'triangle', attack: 0.012 });
    this.tone(hz(n) * 2, at, dur * 0.5, 0.12 * soft, { type: 'triangle' });
  }

  private comp(hand: Groove['hand'], how: string, chord: number[], i: number, at: number, step: number) {
    if (how === '*') {
      // due note per croma, su e giù per l'accordo
      for (const k of [0, 1]) this.sing('chip', chord[[0, 2, 1, 3][(i * 2 + k) % 4]] + (i % 4 === 3 ? 12 : 0), at + (k * step) / 2, step * 0.45, { vol: 0.055, attack: 0.004, release: 0.02, fade: true });
      return;
    }
    if (how !== 'x') {
      const upward = how !== 'd', notes = upward ? [...chord].reverse().slice(0, 3) : chord;
      return notes.forEach((n, k) => this.pluck(n, at + k * 0.011, { d: 0.24, u: 0.17, v: 0.14 }[how]!));
    }
    for (const n of chord.slice(1)) {
      if (hand === 'organ') this.sing('organ', n, at, step * 0.8, { vol: 0.05, attack: 0.01, release: 0.04 });
      else if (hand === 'horn') this.sing('brass', n, at, step * 0.8, { vol: 0.045, attack: 0.015, release: 0.05 });
      else this.pluck(n, at, 0.2);
    }
  }
  /** Corda pizzicata: un soffio di rumore che gira in tondo e si smorza (Karplus-Strong). */
  private pluck(n: number, at: number, vol: number) {
    const c = this.c;
    let s = this.strings.get(n);
    if (!s) {
      const size = Math.round(c.sampleRate / hz(n)), buffer = c.createBuffer(1, Math.round(c.sampleRate * 0.9), c.sampleRate), d = buffer.getChannelData(0);
      let mean = 0;
      for (let i = 0; i < size; i++) mean += (d[i] = (Math.random() * 2 - 1 + (d[i - 1] ?? 0)) / 2) / size;
      for (let i = 0; i < size; i++) d[i] -= mean;
      for (let i = size; i < d.length; i++) d[i] = 0.496 * (d[i - size] + (d[i - size - 1] ?? 0));
      const peak = d.reduce((m, v) => Math.max(m, Math.abs(v)), 0.01);
      for (let i = 0; i < d.length; i++) d[i] *= Math.min(1, (d.length - i) / 2000) / peak;
      this.strings.set(n, (s = { buffer, rate: (hz(n) * (size + 0.5)) / c.sampleRate }));
    }
    const a = c.createBufferSource(), g = c.createGain();
    a.buffer = s.buffer;
    a.playbackRate.value = s.rate;
    g.gain.setValueAtTime(vol, at);
    g.gain.setTargetAtTime(0, at + 0.16, 0.09);
    a.connect(g).connect(this.out);
    a.start(at);
    a.stop(at + 0.7);
  }

  // ---------- ritmo ----------
  private beat(g: Groove, bar: Bar, i: number, at: number, step: number) {
    const size = bar.notes.length;
    if (this.now === 'test') {
      // la macchina fa le prove: una rullata che cresce
      const v = Math.min(0.9, 0.35 + 0.03 * this.roll++);
      for (const k of [0, 0.5]) this.hit('snare', at + k * step, (k ? 0.6 : i % 4 ? 0.85 : 1.2) * v);
      if (i % 4 === 0) this.hit('kick', at, v);
      return;
    }
    if (this.now === 'think') {
      // tic, tac: c'è una domanda, e i tamburi aspettano
      if (i % 2 === 0) this.hit('block', at, i % 4 ? 0.79 : 1.2);
      this.hit('shaker', at, i % 2 ? 0.6 : 1.2);
      return;
    }
    for (const [d, pattern] of Object.entries(g.drums) as [Drum, string][]) {
      const v = pattern[(bar.index * size + i) % pattern.length];
      if (v !== '.') this.hit(d, at, Number(v) / 4);
    }
    if (g.wood && (bar.last ? i > 4 : i === 3 && bar.index % 2 === 1)) this.wood(at, i % 2 ? 1050 : 820);
    if (g.tools && bar.index % 2 === 1 && !bar.last) {
      if (i === 0 || i === 2 || i === 3) this.wood(at, 640 + i * 130);
      if (i === 4 || i === 6) this.anvil(at, i === 4 ? 1568 : 2093, 1);
    }
  }
  private hit(d: Drum, at: number, v: number) {
    switch (d) {
      case 'hat': return this.knock(at, 6500, 0.1 * v, 0.05); // sonagli
      case 'kick': return this.tone(130, at, 0.16, 0.6 * v, { to: 48 });
      case 'snare': return this.knock(at, 1700, 0.42 * v, 0.11);
      case 'snap': this.knock(at, 2500, 0.5 * v, 0.045); return this.knock(at + 0.012, 1500, 0.25 * v, 0.06);
      case 'shaker': return this.knock(at, 8200, 0.13 * v, 0.045);
      case 'cymbal': return this.knock(at, 7200, 0.22 * v, 0.24);
      case 'block': return this.wood(at, v < 0.8 ? 820 : 1050, v);
      case 'conga': return this.tone(250, at, 0.14, 0.3 * v, { to: 170 });
      case 'anvil': return this.anvil(at, 2093, v);
    }
  }
  private anvil(at: number, f: number, v: number) {
    for (const [m, x] of [[1, 0.16], [2.4, 0.09], [3.9, 0.05]]) this.tone(f * m, at, 0.3, x * v);
  }
  private wood(at: number, f: number, v = 1) {
    this.tone(f, at, 0.07, 0.24 * v, { to: f * 0.8 });
    this.knock(at, f * 2, 0.16 * v, 0.03);
  }
}
