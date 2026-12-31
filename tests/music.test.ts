import { describe, expect, it } from 'vitest';
import { CHAPTER, HOME, moodOf, playlist, type Mood } from '../src/audio/moments';
import { Music } from '../src/audio/music';
import { BARS, midi, secondsOf, SONGS, stepOf, type SongId } from '../src/audio/songs';
import { Game, levelIndex } from '../src/game/game.svelte';
import { CHAPTERS } from '../src/game/levels';

const IDS = Object.keys(SONGS) as SongId[];

/** Un audio finto, che accetta tutto e non suona niente. */
const nothing: any = new Proxy(function () {}, {
  get: (_, k) => (k === 'sampleRate' ? 8000 : k === 'getChannelData' ? () => new Float32Array(8000) : k === Symbol.toPrimitive ? () => 0 : nothing),
  set: () => true,
  apply: () => nothing,
});
class Player extends Music {
  heard: { song: SongId; bar: number }[] = [];
  time = 0;
  /** Suona per un po' e tiene il conto delle battute. */
  run(seconds: number) {
    for (const end = this.time + seconds; this.time < end - 1e-6; ) {
      const me = this as any, first = me.i === 0, step = this.step(this.time);
      if (first) this.heard.push({ song: this.song, bar: me.place.bar });
      this.time += step;
    }
    return this.heard;
  }
}
const player = () => new Player(nothing, nothing);

describe('spartiti', () => {
  it.each(IDS)('%s ha battute complete, con note, accordi e accompagnamento che esistono', (id) => {
    const size = BARS[id][0].notes.length;
    expect([6, 8]).toContain(size);
    for (const s of SONGS[id].sections) {
      expect(s.chords.trim().split(/\s+/)).toHaveLength(s.notes.split('|').length);
      expect(SONGS[id].leads).toContain(s.lead);
      const g = s.groove;
      expect(g.bass).toMatch(/^[rltfoap.]+$/);
      expect(g.comp).toMatch(/^[duvx*.]+$/);
      for (const p of [g.bass, g.comp, ...Object.values(g.drums)]) expect(p.length % size).toBe(0);
      for (const p of Object.values(g.drums)) expect(p).toMatch(/^[1-9.]+$/);
    }
    for (const b of BARS[id]) {
      expect(b.notes).toHaveLength(size);
      for (const n of b.notes) expect(n).toMatch(/^([A-G][#b]?[4-6]|[-.])$/);
      expect(b.chords.every(Boolean)).toBe(true);
    }
  });
  it('sul primo tempo la melodia non stona con l’accordo', () => {
    for (const id of IDS)
      for (const b of BARS[id]) {
        if (!/^[A-G]/.test(b.notes[0])) continue;
        const gap = b.chords[0].slice(2).map((n) => (midi(b.notes[0]) - n + 120) % 12);
        expect(gap, `${id}: ${b.notes.join(' ')}`).not.toContain(1); // un semitono sopra una nota dell'accordo stride
      }
  });
});

describe('musica nei momenti del gioco', () => {
  it('ogni capitolo ha la sua canzone, diversa da quella del capitolo prima', () => {
    CHAPTERS.forEach((c, i) => {
      expect(CHAPTER[c.name], c.name).toBeDefined();
      if (i) expect(CHAPTER[c.name][0]).not.toBe(CHAPTER[CHAPTERS[i - 1].name][0]);
    });
  });
  it('dentro un capitolo la scaletta è una sola: un livello nuovo non cambia canzone', () => {
    for (const c of CHAPTERS) for (let l = c.from; l < c.to; l++) expect(playlist(l)).toBe(CHAPTER[c.name]);
  });
  it('dura almeno tre minuti prima di ripetersi, dovunque si resti', () => {
    for (const list of Object.values(CHAPTER)) {
      expect(new Set(list).size).toBe(list.length);
      expect(list.reduce((n, id) => n + secondsOf(id), 0)).toBeGreaterThanOrEqual(180);
    }
  });
  it('chi resta a lungo sente tutte le canzoni della scaletta, poi si ricomincia con altri strumenti', () => {
    const p = player(), total = HOME.reduce((n, id) => n + secondsOf(id), 0);
    p.play(HOME);
    const songs = p.run(total + 1).map((h) => h.song);
    expect(songs.filter((s, i) => s !== songs[i - 1])).toEqual([...HOME, HOME[0]]);
    expect((p as any).player(SONGS[HOME[0]].leads[0])).not.toBe(SONGS[HOME[0]].leads[0]);
  });
  it('cambia canzone solo a fine battuta', () => {
    const p = player();
    p.play(['curiosi']);
    p.run(stepOf('curiosi') * 11);
    p.play(['giostra']);
    p.run(stepOf('curiosi') * 5);
    expect(p.song).toBe('curiosi');
    p.run(stepOf('giostra'));
    expect(p.song).toBe('giostra');
  });
  it('chi salta tra due capitoli non risente sempre lo stesso inizio', () => {
    const p = player(), starts: number[] = [];
    for (let k = 0; k < 4; k++) {
      p.play(playlist(0));
      p.run(9);
      starts.push(p.heard.filter((h) => h.song === 'officina').at(-1)!.bar);
      p.play(playlist(9));
      p.run(30);
    }
    expect(new Set(starts).size).toBe(4);
  });
  it('la melodia non si ferma né con una domanda né durante le prove', () => {
    const tune = (mood: Mood) => {
      const p = player() as any, played: number[] = [];
      p.lead = (_: unknown, n: number) => played.push(n);
      p.play(['curiosi']);
      p.mood = mood;
      p.run(60);
      return played;
    };
    expect(tune('think')).toEqual(tune('play'));
    expect(tune('test')).toEqual(tune('play'));
  });
  it('una domanda e le prove si riconoscono, il resto del gioco no', () => {
    const g = new Game(false);
    g.autoplay = false;
    expect(moodOf(g)).toBe('play');
    g.start(levelIndex('ponte'));
    expect(moodOf(g)).toBe('play');
    g.flip(0);
    g.act('close');
    expect(g.asking).toBe(true);
    expect(moodOf(g)).toBe('think');
    g.busy = true;
    expect(moodOf(g)).toBe('test');
    g.leave();
    expect(moodOf(g)).toBe('play');
  });
});
