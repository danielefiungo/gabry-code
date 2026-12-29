// La canzone dell'officina: ukulele, marimba, fischio, campanellini e attrezzi che battono il tempo.
import { hz, Synth } from './synth';

type Lead = 'marimba' | 'whistle' | 'bells';
interface Tune {
  /** Un accordo per battuta, oppure due separati da /. */
  chords: string;
  /** Otto crome per battuta: una nota, «-» se la nota continua, «.» se c'è silenzio. */
  notes: string;
}
interface Section extends Tune {
  lead: Lead;
  /** 0 niente ukulele, 1 leggero, 2 pieno. */
  strum: 0 | 1 | 2;
  /** 1 leggere, 2 piene, 3 attrezzi da officina. */
  drums: 1 | 2 | 3;
  /** Marimba che risponde alla melodia. */
  answer?: boolean;
  /** Semitoni in più: la seconda metà della canzone sale di un tono. */
  up?: number;
}

const INTRO: Tune = {
  chords: 'C F C G C F G C',
  notes: `. . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . .
    | . . E5 . G5 . . . | . . F5 . A5 . . . | . . G5 . B5 . . . | C6 . G5 . C6 . . .`,
};
const VERSE: Tune = {
  chords: 'C C F G C Am F/G C',
  notes: `G4 C5 E5 G5 . E5 G5 . | A5 . G5 E5 . C5 . . | A4 C5 F5 A5 . F5 A5 . | B5 . A5 G5 . D5 . .
    | G4 C5 E5 G5 . E5 G5 . | C6 . B5 A5 . E5 . . | F5 . A5 . G5 . F5 D5 | E5 . C5 . C5 . . .`,
};
const VERSE_HIGH: Tune = {
  chords: VERSE.chords,
  notes: `G4 C5 E5 G5 . E5 G5 . | A5 . G5 E5 . C5 . . | A4 C5 F5 A5 . F5 A5 . | B5 . A5 G5 . D5 . .
    | G4 C5 E5 G5 . E5 G5 . | C6 . B5 A5 . E5 . . | F5 A5 C6 A5 G5 B5 D6 B5 | C6 . G5 . C6 . . .`,
};
const CHORUS: Tune = {
  chords: 'F G Em Am F G C C',
  notes: `C6 . A5 . F5 . A5 C6 | . B5 . G5 . D5 . . | B5 . G5 . E5 . G5 B5 | . A5 . E5 . C5 . .
    | A5 . F5 . C5 . F5 A5 | . G5 . A5 . B5 . D6 | C6 . G5 . E5 . G5 . | C6 . C6 . C6 . . .`,
};
const BRIDGE: Tune = {
  chords: 'Am Em F C Am Em F G Dm G Em Am Dm Dm G G',
  notes: `E5 - - C5 - - A4 - | B4 - - E5 - - G5 - | A5 - - F5 - - C5 - | E5 - - G5 - - E5 -
    | C6 - - A5 - - E5 - | B5 - - G5 - - E5 - | A5 - - C6 - - A5 - | B5 - - D6 - - B5 -
    | D5 - F5 - A5 - F5 - | B4 - D5 - G5 - D5 - | E5 - G5 - B5 - G5 - | C5 - E5 - A5 - E5 -
    | F5 - A5 - D6 - A5 - | F5 . F5 . A5 . A5 . | G5 . B5 . D6 . B5 . | G5 A5 B5 C6 D6 . . .`,
};
const WORKSHOP: Tune = {
  chords: 'C C F F C C G A7',
  notes: `C5 . C5 . E5 G5 . . | . . . . . . . . | F5 . F5 . A5 C6 . . | . . . . . . . .
    | C5 . C5 . E5 G5 . . | . . . . . . . . | G4 . B4 . D5 . F5 . | A5 . . A5 . A5 . .`,
};
const SOLO: Tune = {
  chords: 'C Am F G C Am F/G C',
  notes: `E5 G5 C6 G5 E5 G5 C6 . | E5 A5 C6 A5 E5 A5 C6 . | F5 A5 C6 A5 F5 A5 C6 . | G5 B5 D6 B5 G5 B5 D6 .
    | E6 . C6 . G5 . E5 . | C6 . A5 . E5 . C5 . | A4 C5 F5 A5 B4 D5 G5 B5 | C6 . G5 . E5 . C5 .`,
};
const ENDING: Tune = {
  chords: 'G C F C Am Dm G C',
  notes: `D5 . G5 . B5 . G5 . | E5 . G5 . C6 . . . | C5 . F5 . A5 . F5 . | E5 . G5 . C6 . . .
    | A5 . E5 . C5 . E5 . | F5 . D5 . A4 . D5 . | G5 . F5 . D5 . B4 . | C5 . . G4 C5 . . .`,
};

export const SONG: Section[] = [
  { ...INTRO, lead: 'bells', strum: 1, drums: 1 },
  { ...VERSE, lead: 'marimba', strum: 1, drums: 1 },
  { ...VERSE_HIGH, lead: 'marimba', strum: 2, drums: 2 },
  { ...CHORUS, lead: 'whistle', strum: 2, drums: 2, answer: true },
  { ...VERSE_HIGH, lead: 'bells', strum: 1, drums: 2 },
  { ...BRIDGE, lead: 'whistle', strum: 1, drums: 1, answer: true },
  { ...CHORUS, lead: 'marimba', strum: 2, drums: 2 },
  { ...WORKSHOP, lead: 'marimba', strum: 0, drums: 3 },
  { ...VERSE_HIGH, lead: 'whistle', strum: 2, drums: 2, up: 2 },
  { ...SOLO, lead: 'bells', strum: 1, drums: 2, up: 2 },
  { ...CHORUS, lead: 'whistle', strum: 2, drums: 2, answer: true, up: 2 },
  { ...VERSE_HIGH, lead: 'marimba', strum: 2, drums: 2, up: 2 },
  { ...ENDING, lead: 'bells', strum: 1, drums: 1 },
];

/** Basso, basso alternato, poi le quattro corde dell'ukulele. */
const CHORDS: Record<string, number[]> = {
  C: [48, 43, 60, 64, 67, 72], F: [41, 48, 60, 65, 69, 72], G: [43, 50, 59, 62, 67, 71], Am: [45, 40, 60, 64, 69, 72],
  Em: [52, 47, 59, 64, 67, 71], Dm: [50, 45, 62, 65, 69, 74], A7: [45, 52, 61, 64, 67, 69],
};
const SEMITONE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = (s: string) => 12 * (Number(s[1]) + 1) + SEMITONE[s[0]];

export interface Bar {
  section: Section;
  /** Battuta dentro la sezione, e se è l'ultima. */
  index: number;
  last: boolean;
  /** L'accordo della prima e della seconda metà. */
  chords: [number[], number[]];
  notes: string[];
}
export const BARS: Bar[] = SONG.flatMap((section) => {
  const chords = section.chords.split(/\s+/);
  return section.notes.split('|').map((b, index, all) => {
    const [first, second = first] = (chords[index] ?? '').split('/');
    return { section, index, last: index === all.length - 1, chords: [CHORDS[first], CHORDS[second]] as [number[], number[]], notes: b.trim().split(/\s+/) };
  });
});

/** Durata di una croma, a 120 battiti al minuto. */
export const STEP = 60 / 120 / 2;
export const SONG_SECONDS = BARS.length * 8 * STEP;

export class Music extends Synth {
  private strings = new Map<number, { buffer: AudioBuffer; rate: number }>();

  /** Suona la croma numero `beat`. Dopo l'ultima la canzone ricomincia. */
  step(beat: number, grid: number) {
    const bar = BARS[Math.floor(beat / 8) % BARS.length], i = beat % 8, s = bar.section, up = s.up ?? 0;
    const at = grid + (i % 2) * STEP * 0.16; // le crome pari arrivano un po' dopo: è il dondolio
    const [bass, low, ...chord] = bar.chords[i < 4 ? 0 : 1];

    // melodia
    const name = bar.notes[i];
    if (name !== '.' && name !== '-') {
      let long = 1;
      while (bar.notes[i + long] === '-') long++;
      this.lead(s.lead, midi(name) + up, at, long * STEP);
    }
    if (s.answer && i % 2 === 1) this.marimba(chord[[1, 2, 3, 2][i >> 1]] + up, at, 0.13);

    // basso: uno-due, con una nota di spinta verso la battuta dopo
    if (s !== SONG[0] || bar.index > 3) {
      if (i === 0 || i === 4) this.bass((i && bar.chords[0] === bar.chords[1] ? low : bass) + up, at, STEP * 1.7);
      if (i === 7 && s.drums > 1) this.bass(bass + up, at, STEP * 0.8, 0.6);
    }

    // ukulele: giù, giù-su, su-giù-su
    if (s.strum === 2 && i !== 1 && i !== 4) this.strum(chord, up, at, i % 2 === 1, i % 2 ? 0.17 : 0.24);
    if (s.strum === 1 && (i === 2 || i === 6 || i === 7)) this.strum(chord, up, at, i === 7, i === 7 ? 0.14 : 0.24);

    this.drums(s.drums, bar, i, at);
  }

  private lead(who: Lead, n: number, at: number, dur: number) {
    if (who === 'marimba') this.marimba(n, at, 0.46);
    else if (who === 'bells') {
      this.tone(hz(n), at, 0.7, 0.24);
      this.tone(hz(n) * 2.76, at, 0.22, 0.07);
      this.tone(hz(n) * 2, at, 0.35, 0.08);
    } else {
      const c = this.c, a = c.createOscillator(), g = c.createGain(), wave = c.createOscillator(), depth = c.createGain();
      const end = at + Math.max(dur, STEP * 1.2);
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
  }
  private bass(n: number, at: number, dur: number, soft = 1) {
    this.tone(hz(n), at, dur, 0.5 * soft, { type: 'triangle', attack: 0.012 });
    this.tone(hz(n) * 2, at, dur * 0.5, 0.12 * soft, { type: 'triangle' });
  }

  private strum(chord: number[], up: number, at: number, upward: boolean, vol: number) {
    const notes = upward ? [...chord].reverse().slice(0, 3) : chord;
    notes.forEach((n, k) => this.pluck(n + up, at + k * 0.011, vol));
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

  private drums(kind: 1 | 2 | 3, bar: Bar, i: number, at: number) {
    this.knock(at, 6500, i % 4 === 2 ? 0.2 : 0.1, 0.05); // sonagli
    if (kind > 1) {
      if (i === 0 || i === 4) this.tone(130, at, 0.16, 0.6, { to: 48 });
      if (i === 2 || i === 6) this.knock(at, 1700, 0.42, 0.11);
    }
    // legnetti: un tocco nel giro, e una rullata prima di cambiare parte
    if (bar.last ? i > 4 : i === 3 && bar.index % 2 === 1) this.wood(at, i % 2 ? 1050 : 820);
    // martello, chiave inglese e incudine rispondono alla marimba
    if (kind === 3 && bar.index % 2 === 1 && !bar.last) {
      if (i === 0 || i === 2 || i === 3) this.wood(at, 640 + i * 130);
      if (i === 4 || i === 6) for (const [m, v] of [[1, 0.16], [2.4, 0.09], [3.9, 0.05]]) this.tone((i === 4 ? 1568 : 2093) * m, at, 0.3, v);
    }
  }
  private wood(at: number, f: number) {
    this.tone(f, at, 0.07, 0.24, { to: f * 0.8 });
    this.knock(at, f * 2, 0.16, 0.03);
  }
}
