import { describe, expect, it } from 'vitest';
import { BARS, SONG, SONG_SECONDS } from '../src/audio/music';

describe('musica', () => {
  it('dura almeno tre minuti prima di ricominciare', () => {
    expect(SONG_SECONDS).toBeGreaterThanOrEqual(180);
  });
  it('ha battute complete, con note e accordi che esistono', () => {
    for (const s of SONG) expect(s.chords.split(/\s+/)).toHaveLength(s.notes.split('|').length);
    for (const b of BARS) {
      expect(b.notes).toHaveLength(8);
      for (const n of b.notes) expect(n).toMatch(/^([A-G][4-6]|[-.])$/);
      expect(b.chords.every(Boolean)).toBe(true);
    }
  });
});
