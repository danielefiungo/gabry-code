// Suoni e musica sintetizzati al volo: nessun file da scaricare.
import type { Piece } from '../game/circuit';
import type { GameEvent } from '../game/game.svelte';
import type { View } from '../game/view';
import { HOME, type Mood } from './moments';
import { Music } from './music';
import type { SongId } from './songs';
import { hz, Synth } from './synth';

const MUSIC_VOLUME = 0.14;
/** Ogni pezzo ha la sua nota. */
const NOTE: Record<Piece, number> = { AND: 67, OR: 72, NOT: 76, NAND: 79, NPN: 72, PNP: 76, DIODO: 79, LED: 84, FILO: 60, PIU: 84, RICORDO: 79, FOTO: 76, CAMBIA: 79, OROLOGIO: 72, CONTA: 76, MEMORIA: 79, CASSETTI: 84 };

const siren = (kind: string) => kind === 'alarm' || kind === 'museum';

export class Sound {
  private ctx: AudioContext | null = null;
  private fx!: Synth;
  private music!: Music;
  private tune!: GainNode;
  private timer = 0;
  private when = 0;
  private bellTimer = 0;
  private wail = false;
  /** qui suona la macchina: la musica del gioco tace */
  private quiet = false;
  private hidden = false;
  private nap = 0;
  private list = HOME;
  private mood: Mood = 'play';
  musicOn = true;
  soundOn = true;

  /** I browser permettono l'audio solo dopo un gesto: va chiamata da un clic. */
  unlock() {
    if (!this.ctx) {
      if (!this.musicOn && !this.soundOn) return;
      const c = (this.ctx = new AudioContext());
      const master = c.createDynamicsCompressor();
      master.connect(c.destination);
      const effects = c.createGain();
      effects.gain.value = 0.55;
      effects.connect(master);
      this.fx = new Synth(c, effects);
      this.tune = c.createGain();
      this.tune.gain.value = 0;
      this.tune.connect(master);
      this.music = new Music(c, this.tune);
      this.follow();
    }
    this.refresh();
  }
  set(music: boolean, sound: boolean) {
    this.musicOn = music;
    this.soundOn = sound;
    this.refresh();
  }
  /** Dove siamo e che cosa sta succedendo. Fuori dai livelli (null) continua la canzone che c'era. */
  moment(list: SongId[] | null, mood: Mood) {
    this.list = list ?? this.list;
    this.mood = mood;
    this.follow();
  }
  private follow() {
    if (!this.ctx) return;
    this.music.play(this.list);
    this.music.mood = this.mood;
  }
  /** Durante una fanfara la musica si fa da parte. */
  private duck(seconds: number) {
    if (!this.musicOn || this.quiet) return;
    const t = this.ctx!.currentTime, g = this.tune.gain;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(MUSIC_VOLUME * 0.3, t, 0.04);
    g.setTargetAtTime(MUSIC_VOLUME, t + seconds, 0.3);
  }
  pause(hidden: boolean) {
    this.hidden = hidden;
    this.power();
  }
  /** Il motore audio consuma anche quando tace: se non serve si ferma. */
  private power() {
    clearTimeout(this.nap);
    if (!this.ctx) return;
    if (this.hidden) void this.ctx.suspend();
    else if (this.musicOn || this.soundOn) void this.ctx.resume();
    else this.nap = window.setTimeout(() => void this.ctx?.suspend(), 2000); // prima la musica finisce di sfumare
  }
  /** La musica sfuma fino al volume che deve avere adesso. */
  private fade(seconds = 0.4) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, g = this.tune.gain;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(this.musicOn && !this.quiet ? MUSIC_VOLUME : 0, t, seconds);
  }
  private refresh() {
    const c = this.ctx;
    if (!c) return;
    if (this.musicOn && !this.timer) {
      this.fade();
      this.when = c.currentTime + 0.15;
      this.timer = window.setInterval(() => this.schedule(), 90);
    } else if (!this.musicOn && this.timer) {
      this.fade();
      clearInterval(this.timer);
      this.timer = 0;
    }
    this.power();
  }

  /** Prepara le note un attimo prima che servano, così il tempo resta preciso. */
  private schedule() {
    const now = this.ctx!.currentTime;
    if (this.when < now) this.when = now + 0.1;
    while (this.when < now + 0.35) this.when += this.music.step(this.when);
  }

  // ---------- effetti ----------
  play(e: GameEvent | 'snap' | 'say') {
    if (!this.ctx || !this.soundOn) return;
    const t = this.ctx.currentTime + 0.005;
    switch (e) {
      case 'lever': this.fx.knock(t, 1500, 0.7); this.fx.tone(210, t, 0.09, 0.4, { type: 'triangle', to: 130 }); break;
      case 'pick': this.fx.tone(420, t, 0.07, 0.16, { to: 560 }); break;
      // c'è qualcosa di nuovo da leggere
      case 'say': this.fx.marimba(79, t, 0.26); this.fx.marimba(84, t + 0.09, 0.26); break;
      case 'snap': this.fx.tone(1250, t, 0.05, 0.13); break;
      case 'turn': this.fx.knock(t, 1900, 0.5, 0.05); this.fx.tone(340, t, 0.2, 0.22, { type: 'triangle', to: 620 }); break;
      case 'connect': this.fx.knock(t, 2600, 0.5, 0.04); this.fx.tone(520, t, 0.14, 0.3, { type: 'triangle', to: 880 }); break;
      case 'cut': this.fx.tone(620, t, 0.14, 0.24, { type: 'triangle', to: 260 }); break;
      case 'place': this.fx.knock(t + 0.12, 700, 0.9, 0.1); this.fx.tone(150, t + 0.12, 0.16, 0.5, { to: 80 }); break;
      case 'remove': this.fx.tone(400, t, 0.2, 0.24, { to: 140 }); break;
      case 'box': this.fx.knock(t + 0.15, 500, 0.9, 0.12); this.fx.tone(120, t + 0.15, 0.2, 0.5, { to: 70 }); break;
      case 'off': this.fx.tone(520, t, 0.35, 0.16, { to: 140 }); break;
      case 'open': [67, 72, 76].forEach((n, i) => this.fx.marimba(n, t + i * 0.08, 0.35)); break;
      case 'do': this.chime(72, t); break;
      case 're': this.chime(74, t); break;
      case 'mi': this.chime(76, t); break;
      case 'tap': this.fx.tone(760, t, 0.05, 0.13); break;
      case 'probe': this.fx.marimba(84, t, 0.3); break;
      case 'step': this.fx.marimba(72, t, 0.22); break;
      case 'right': this.fx.marimba(76, t, 0.4); this.fx.marimba(83, t + 0.11, 0.4); break;
      case 'wrong': this.fx.tone(hz(60), t, 0.22, 0.26, { type: 'triangle' }); this.fx.tone(hz(57), t + 0.17, 0.32, 0.26, { type: 'triangle' }); break;
      case 'star': [84, 88, 91].forEach((n, i) => this.fx.marimba(n, t + 0.18 + i * 0.07, 0.24)); break;
      case 'win': this.duck(0.7); [67, 72, 76, 79].forEach((n, i) => this.fx.marimba(n, t + 0.05 + i * 0.085, 0.4)); break;
      case 'level': this.duck(1); [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => this.fx.marimba(n, t + 0.05 + i * 0.085, 0.42)); break;
      case 'chapter':
        this.duck(2.2);
        [60, 64, 67, 72, 67, 72, 76, 79, 76, 79, 84, 88].forEach((n, i) => this.fx.marimba(n, t + 0.05 + i * 0.1, 0.42));
        for (const n of [60, 67, 72, 76, 84]) this.fx.marimba(n, t + 1.35, 0.4);
        break;
    }
  }

  /** Una nota del carillon: una lamina di metallo. */
  private chime(n: number, t: number, v = 0.3) {
    for (const [m, k, long] of [[1, 1, 0.9], [3.01, 0.28, 0.4], [6.2, 0.1, 0.2]]) this.fx.tone(hz(n) * m, t, long, v * k);
  }
  /** Gli oggetti che vanno avanti da soli hanno un suono loro, piano: si ripete a ogni battito. */
  private alone(prev: View, now: View, t: number): boolean {
    const num = (v: View) => v.lamps.reduce((n, l) => 2 * n + (l.value ?? 0), 0), a = num(prev), b = num(now);
    switch (now.show ?? now.lamps[0]?.kind) {
      case 'car': if (a !== b) this.fx.knock(t, b ? 1500 : 1050, 0.4, 0.035); return true;
      case 'glowdie': if (a !== b) this.fx.tone(hz(72 + 2 * b), t, 0.07, 0.11, { type: 'triangle' }); return true;
      case 'turnstile': if (a !== b) { this.fx.knock(t, 900, 0.7, 0.06); this.fx.marimba(72 + b, t + 0.08, 0.28); } return true;
      // una pecora salta, atterra, e la luna conta
      case 'sheep': if (a !== b) { this.fx.tone(520, t, 0.1, 0.16, { to: 880 }); this.fx.knock(t + 0.34, 420, 0.5, 0.07); this.fx.marimba(72 + 2 * b, t + 0.4, 0.26); } return true;
      case 'marbles': if (now.count > prev.count) { this.fx.knock(t + 0.1, 2300, 0.5, 0.05); this.fx.tone(1480, t + 0.1, 0.09, 0.12, { to: 1100 }); this.fx.knock(t + 0.24, 2600, 0.25, 0.04); } return true;
      case 'photo': if (prev.levers[1]?.on && !now.levers[1]?.on) { this.fx.knock(t, 2400, 0.6, 0.03); this.fx.knock(t + 0.07, 1700, 0.5, 0.04); } return true;
      // ogni volta che si apre un cassetto suonano le campane accese, anche se sono le stesse di prima
      case 'musicbox': now.lamps.forEach((l, i) => l.value === 1 && (now.step !== prev.step || prev.lamps[i]?.value !== 1) && this.chime([72, 74, 76][i], t)); return true;
      default: return false;
    }
  }
  /** Confronta due stati del banco e fa suonare quello che è cambiato. */
  watch(prev: View | null, now: View) {
    if (this.quiet !== now.quiet) {
      this.quiet = now.quiet;
      this.fade(this.quiet ? 0.12 : 0.4);
    }
    const loud = now.lamps.find((l) => (l.kind === 'bell' || siren(l.kind)) && l.value === 1), bell = !!loud;
    if (bell && !this.bellTimer) {
      let n = 0;
      const ring = () => {
        // con il gioco in secondo piano il tempo dell'audio è fermo: le note si accumulerebbero
        if (!this.ctx || !this.soundOn || this.ctx.state !== 'running') return;
        const t = this.ctx.currentTime;
        // la sirena alterna due note, piano; dove l'allarme non smette mai, dopo un po' si sente appena
        if (siren(loud.kind)) return this.fx.tone((this.wail = !this.wail) ? 780 : 590, t, 0.38, n++ < 9 ? 0.1 : 0.025, { type: 'triangle' });
        for (const [m, v] of [[1, 0.2], [2.76, 0.09], [5.4, 0.04]]) this.fx.tone(1180 * m, t, 0.5, v);
      };
      ring();
      this.bellTimer = window.setInterval(ring, 420);
    } else if (!bell && this.bellTimer) {
      clearInterval(this.bellTimer);
      this.bellTimer = 0;
    }
    if (!prev || prev.key !== now.key || !this.ctx || !this.soundOn) return;
    const t = this.ctx.currentTime + 0.05;
    if (now.scene === 'bridges' && prev.scene === 'bridges')
      now.levers.forEach((l, i) => {
        if (l.on === prev.levers[i]?.on) return;
        const down = (now.gate === 'NOT' || now.gate === 'NAND') !== !!l.on;
        if (down) this.fx.knock(t + 0.15, 420, 0.9, 0.12);
        else this.fx.tone(180, t, 0.25, 0.16, { type: 'sawtooth', to: 260 });
      });
    let k = 0;
    if (now.scene === 'bench')
      for (const p of now.parts) {
        const q = prev.parts.find((x) => x.id === p.id);
        // l'orologio fa tic, e quello che gli va dietro non suona: sarebbe un tintinnio continuo
        if (p.type === 'OROLOGIO' && q && q.out !== p.out) this.fx.knock(t, p.out ? 2100 : 1700, 0.14, 0.025);
        if (now.timed) continue;
        if (p.type && p.out === 1 && q && q.out !== 1) this.fx.marimba(NOTE[p.type], t + k++ * 0.06, 0.24);
      }
    if (this.alone(prev, now, t)) return;
    for (const l of now.lamps) {
      const q = prev.lamps.find((x) => x.id === l.id);
      if (!q || q.value === l.value || l.kind === 'bell' || siren(l.kind)) continue;
      if (l.value === 1) {
        this.fx.marimba(l.id === 'L2' ? 79 : 84, t + 0.1, 0.34);
        this.fx.marimba(l.id === 'L2' ? 86 : 91, t + 0.18, 0.2);
      } else if (q.value === 1) this.fx.tone(330, t, 0.16, 0.14, { to: 190 });
    }
  }
}
