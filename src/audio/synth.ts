// Gli strumenti di base, uguali per effetti e musica: tutto sintetizzato, nessun file.
export const hz = (n: number) => 440 * 2 ** ((n - 69) / 12);

export interface ToneOptions { type?: OscillatorType; to?: number; attack?: number }

export class Synth {
  private noise: AudioBuffer;
  constructor(protected c: BaseAudioContext, protected out: AudioNode) {
    this.noise = c.createBuffer(1, c.sampleRate * 0.25, c.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  tone(f: number, at: number, dur: number, vol: number, o: ToneOptions = {}) {
    const a = this.c.createOscillator(), g = this.c.createGain();
    a.type = o.type ?? 'sine';
    a.frequency.setValueAtTime(f, at);
    if (o.to) a.frequency.exponentialRampToValueAtTime(o.to, at + dur);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(vol, at + (o.attack ?? 0.006));
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    a.connect(g).connect(this.out);
    a.start(at);
    a.stop(at + dur + 0.03);
  }
  knock(at: number, freq: number, vol: number, dur = 0.07) {
    const s = this.c.createBufferSource(), f = this.c.createBiquadFilter(), g = this.c.createGain();
    s.buffer = this.noise;
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = 1.4;
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    s.connect(f).connect(g).connect(this.out);
    s.start(at);
    s.stop(at + dur);
  }
  marimba(n: number, at: number, vol: number) {
    this.tone(hz(n), at, 0.55, vol);
    this.tone(hz(n) * 3.98, at, 0.12, vol * 0.28);
  }
}
