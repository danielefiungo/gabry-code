// Gli spartiti: una canzone per ogni posto del gioco, scritte nota per nota.
// Le tonalità sono tutte vicine a Do, perché gli effetti del gioco suonano in Do e ci devono stare bene sopra.

export type Lead = 'marimba' | 'whistle' | 'bells' | 'pizz' | 'clarinet' | 'chip' | 'organ' | 'pan' | 'brass';
export type Drum = 'hat' | 'kick' | 'snare' | 'snap' | 'shaker' | 'cymbal' | 'block' | 'conga' | 'anvil';
export type SongId = 'officina' | 'curiosi' | 'detective' | 'lucine' | 'giostra' | 'attrezzi' | 'cantiere' | 'avventura';

interface Tune {
  /** Un accordo per battuta, oppure due separati da /. */
  chords: string;
  /** Una casella per croma, otto per battuta (sei nel valzer): una nota, «-» se la nota continua, «.» se c'è silenzio. */
  notes: string;
}
/** L'accompagnamento: una casella per croma. Uno schema lungo il doppio dura due battute. */
export interface Groove {
  /** r fondamentale, l quinta bassa (o la fondamentale del secondo accordo), t terza, f quinta, o ottava, a nota che porta all'accordo dopo, p spinta leggera */
  bass: string;
  /** d giù, u su, v su leggero, x accordo secco, * arpeggio veloce */
  comp: string;
  hand: 'uke' | 'pizz' | 'organ' | 'chip' | 'horn';
  /** da 1 a 9: 4 è il volume normale, 8 il doppio */
  drums: Partial<Record<Drum, string>>;
  /** legnetti: un tocco nel giro, e una rullata prima di cambiare parte */
  wood?: boolean;
  /** martello, chiave inglese e incudine rispondono alla melodia */
  tools?: boolean;
}
export interface Section extends Tune {
  lead: Lead;
  groove: Groove;
  /** Marimba che risponde alla melodia. */
  answer?: boolean;
  /** Semitoni in più. */
  up?: number;
  /** Battute prima che entri il basso. */
  late?: number;
}
export interface Song {
  bpm: number;
  /** Quanto arrivano in ritardo le crome pari: è il dondolio. */
  swing: number;
  /** Per avere tutte le canzoni allo stesso volume. */
  gain: number;
  /** Alla ripetizione gli strumenti della melodia si scambiano il posto. */
  leads: Lead[];
  sections: Section[];
}

// ---------- Officina: la canzone del titolo e della mappa ----------
const uke = { hand: 'uke', wood: true } as const, HAT = '44844484';
const LIGHT: Groove = { ...uke, bass: 'r...l...', comp: '..d...dv', drums: { hat: HAT } };
const HALF: Groove = { ...uke, bass: 'r...l..p', comp: '..d...dv', drums: { hat: HAT, kick: '4...4...', snare: '..4...4.' } };
const FULL: Groove = { ...HALF, comp: 'd.du.udu' };
const BENCH: Groove = { ...HALF, comp: '........', tools: true };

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
const officina: Song = {
  bpm: 120, swing: 0.16, gain: 1, leads: ['marimba', 'whistle', 'bells'],
  sections: [
    { ...INTRO, lead: 'bells', groove: LIGHT, late: 4 },
    { ...VERSE, lead: 'marimba', groove: LIGHT },
    { ...VERSE_HIGH, lead: 'marimba', groove: FULL },
    { ...CHORUS, lead: 'whistle', groove: FULL, answer: true },
    { ...VERSE_HIGH, lead: 'bells', groove: HALF },
    { ...BRIDGE, lead: 'whistle', groove: LIGHT, answer: true },
    { ...CHORUS, lead: 'marimba', groove: FULL },
    { ...WORKSHOP, lead: 'marimba', groove: BENCH },
    { ...VERSE_HIGH, lead: 'whistle', groove: FULL, up: 2 },
    { ...SOLO, lead: 'bells', groove: HALF, up: 2 },
    { ...CHORUS, lead: 'whistle', groove: FULL, answer: true, up: 2 },
    { ...VERSE_HIGH, lead: 'marimba', groove: FULL, up: 2 },
    { ...ENDING, lead: 'bells', groove: LIGHT },
  ],
};

// ---------- Curiosi: saltella e fa domande, in Fa ----------
const HOP: Groove = { hand: 'pizz', bass: 'r...l...', comp: '..x...x.', drums: { shaker: '2.4.2.4.', block: '......4.......44' } };
const HOP_FULL: Groove = { ...HOP, comp: '..x...xx', drums: { ...HOP.drums, kick: '4...4...', snare: '..3...3.' } };
const TIPTOE: Groove = { hand: 'pizz', bass: 'r.f.l.f.', comp: '........', drums: { block: '4..34...', shaker: '2222222.' } };
const CUR_A: Tune = {
  chords: 'F F Gm C7 F Dm Gm/C7 F',
  notes: `C5 . F5 . A5 . F5 . | G5 F5 . D5 C5 . . . | D5 . G5 . Bb5 . G5 . | A5 G5 . E5 C5 . . .
    | C5 . F5 . A5 . C6 . | D6 C6 . A5 F5 . . . | G5 . Bb5 . Bb5 G5 E5 C5 | F5 . C5 . F5 . . .`,
};
const CUR_B: Tune = {
  chords: 'Bb F C7 F Bb Am Gm C7',
  notes: `F5 . . D5 F5 . Bb5 . | A5 . . F5 C5 . . . | E5 . . C5 E5 . G5 . | F5 . A5 . C6 . . .
    | D6 . . Bb5 F5 . D5 . | C6 . . A5 E5 . C5 . | Bb5 . G5 . D5 . G5 . | C6 Bb5 G5 E5 C5 . . .`,
};
const CUR_C: Tune = {
  chords: 'Dm Dm Gm Gm C7 C7 F C7',
  notes: `D5 . . . F5 . . . | E5 F5 A5 . D5 . . . | G5 . . . Bb5 . . . | A5 Bb5 D6 . G5 . . .
    | E5 . G5 . Bb5 . G5 . | C6 . Bb5 . G5 . E5 . | A5 . F5 . C6 . A5 . | G5 . . G5 C6 . . .`,
};
const curiosi: Song = {
  bpm: 132, swing: 0, gain: 1.04, leads: ['clarinet', 'pizz', 'marimba'],
  sections: [
    { chords: 'F F C7 F', notes: '. . . . . . . . | . . . . . . C5 . | E5 . . . . . C5 . | F5 . A5 . C6 . . .', lead: 'pizz', groove: HOP },
    { ...CUR_A, lead: 'clarinet', groove: HOP },
    { ...CUR_B, lead: 'pizz', groove: HOP_FULL },
    { ...CUR_A, lead: 'marimba', groove: HOP_FULL, answer: true },
    { ...CUR_C, lead: 'clarinet', groove: TIPTOE },
    { ...CUR_B, lead: 'marimba', groove: HOP_FULL },
    { ...CUR_C, lead: 'pizz', groove: TIPTOE, answer: true },
    { ...CUR_A, lead: 'clarinet', groove: HOP_FULL, up: 2 },
    { ...CUR_B, lead: 'clarinet', groove: HOP, up: 2 },
  ],
};

// ---------- Detective: in punta di piedi, con lo schiocco delle dita ----------
const WALK: Groove = { hand: 'pizz', bass: 'r.t.f.a.', comp: '........', drums: { snap: '..4...4.', hat: '4..24..2' } };
const WALK_FULL: Groove = { ...WALK, comp: '...x...x', drums: { snap: '..4...4.', hat: '6..36..3', kick: '3...3...' } };
const SNEAK: Groove = { hand: 'pizz', bass: 'r.....l.', comp: '........', drums: { snap: '......4.', block: '4...2...' } };
const DET_A: Tune = {
  chords: 'Am Am Dm Am Am F E7 Am',
  notes: `A4 . C5 E5 . D5 C5 . | E5 . . . . . . . | D5 . F5 A5 . G5 F5 . | E5 . . . . . . .
    | A5 . G5 E5 . C5 E5 . | F5 . E5 C5 . A4 C5 . | B4 . D5 E5 . G#5 B5 . | A5 . E5 . A4 . . .`,
};
const DET_B: Tune = {
  chords: 'Dm Am Dm Am F C E7 E7',
  notes: `F5 - - - E5 D5 . . | E5 - - - C5 A4 . . | F5 - - - A5 F5 . . | E5 - - - - - . .
    | A5 - - - G5 F5 . . | G5 - - - E5 C5 . . | B4 . E5 . G#5 . B5 . | E6 . D6 . B5 . G#5 .`,
};
const DET_C: Tune = {
  chords: 'Am Am F F Dm Dm E7 E7',
  notes: `A5 . . . . . . . | . . C5 D5 E5 . . . | A5 . . . . . . . | . . F5 G5 A5 . . .
    | D6 . . . . . . . | . . D5 E5 F5 . A5 . | G#5 . . . B5 . . . | D6 . B5 . G#5 . E5 .`,
};
const detective: Song = {
  bpm: 120, swing: 0.3, gain: 1.05, leads: ['clarinet', 'bells', 'pizz'],
  sections: [
    { chords: 'Am Am Dm E7', notes: '. . . . . . . . | . . . . . . . . | . . . . . . . . | . . E5 . G#5 . B5 .', lead: 'bells', groove: WALK },
    { ...DET_A, lead: 'clarinet', groove: WALK },
    { ...DET_A, lead: 'pizz', groove: WALK_FULL },
    { ...DET_B, lead: 'clarinet', groove: WALK_FULL },
    { ...DET_C, lead: 'bells', groove: SNEAK },
    { ...DET_A, lead: 'bells', groove: WALK_FULL },
    { ...DET_B, lead: 'pizz', groove: WALK, answer: true },
    { ...DET_C, lead: 'clarinet', groove: SNEAK },
    { ...DET_A, lead: 'clarinet', groove: WALK_FULL, answer: true },
  ],
};

// ---------- Lucine: elettronica, per diodi, LED e transistor ----------
const BLINK: Groove = { hand: 'chip', bass: 'r.r.r.r.', comp: '********', drums: { shaker: '..4...4.' } };
const PULSE: Groove = { hand: 'chip', bass: 'r.orr.or', comp: '********', drums: { kick: '4...4...', snare: '..3...3.', shaker: '24242424' } };
const TWINKLE: Groove = { hand: 'chip', bass: 'r.......', comp: '*.*.*.*.', drums: { hat: '4...4...' } };
const LUC_A: Tune = {
  chords: 'C G Am F C G F F/G',
  notes: `G5 . E5 . G5 . C6 . | B5 . . G5 D5 . . . | A5 . E5 . A5 . C6 . | A5 . . F5 C5 . . .
    | G5 . E5 . G5 . C6 . | D6 . . B5 G5 . . . | C6 . A5 . F5 . A5 . | C6 . A5 . B5 . D6 .`,
};
const LUC_B: Tune = {
  chords: 'Am F C G Am F G C',
  notes: `E6 . . E6 . . C6 . | C6 . . C6 . . A5 . | G5 . . G5 . . E5 . | D5 . G5 . B5 . D6 .
    | E6 . . E6 . . C6 . | C6 . . A5 . . F5 . | B5 . D6 . B5 . G5 . | C6 . . G5 C6 . . .`,
};
const LUC_C: Tune = {
  chords: 'F G Em Am F G C C',
  notes: `A5 - - - C6 - - - | B5 - - - D6 - - - | B5 - - - G5 - - - | A5 - - - E5 - - -
    | A5 - - - F5 - - - | G5 - - - B5 - - - | C6 - - - - - G5 - | E5 - G5 - C6 - . .`,
};
const lucine: Song = {
  bpm: 128, swing: 0, gain: 1.13, leads: ['chip', 'bells', 'marimba'],
  sections: [
    { chords: 'C G Am F', notes: '. . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . C6 . A5 .', lead: 'bells', groove: BLINK },
    { ...LUC_A, lead: 'chip', groove: BLINK },
    { ...LUC_A, lead: 'marimba', groove: PULSE },
    { ...LUC_B, lead: 'chip', groove: PULSE },
    { ...LUC_C, lead: 'bells', groove: TWINKLE },
    { ...LUC_B, lead: 'bells', groove: PULSE, answer: true },
    { ...LUC_A, lead: 'chip', groove: PULSE },
    { ...LUC_C, lead: 'marimba', groove: BLINK, answer: true },
    { ...LUC_B, lead: 'chip', groove: PULSE, up: 2 },
  ],
};

// ---------- Giostra: il valzer del luna park, sei crome per battuta ----------
const WALTZ: Groove = { hand: 'organ', bass: 'r.....l.....', comp: '..x.x.', drums: { hat: '..4.4.' } };
const WALTZ_FULL: Groove = { hand: 'organ', bass: 'r.....l.....', comp: '..x.x.', drums: { kick: '4.....', snare: '..2.2.', hat: '..6.6.', cymbal: '4.......................' } };
const SPOOKY: Groove = { hand: 'pizz', bass: 'r.....l.....', comp: '..x.x.', drums: { block: '....3.', shaker: '2.....' } };
const GIO_A: Tune = {
  chords: 'C C G7 G7 G7 G7 C C C C7 F F G7 G7 C C',
  notes: `G5 . E5 . G5 . | C6 - - - G5 - | F5 . D5 . F5 . | B5 - - - F5 - | D5 . G5 . B5 . | D6 - B5 - G5 - | E5 . G5 . C6 . | G5 - - - . .
    | G5 . E5 . G5 . | C6 - - - Bb5 - | A5 . F5 . A5 . | C6 - - - A5 - | B5 . A5 . G5 . | F5 . D5 . B4 . | C5 . E5 . G5 . | C6 . . . . .`,
};
const GIO_B: Tune = {
  chords: 'F F C C G7 G7 C C7 F F C A7 Dm G7 C C',
  notes: `C6 A5 F5 A5 C6 A5 | D6 - C6 - A5 - | G5 E5 C5 E5 G5 E5 | C6 - G5 - E5 - | D5 G5 B5 G5 D6 B5 | F5 - D5 - G5 - | E5 G5 C6 G5 E6 C6 | Bb5 - G5 - E5 -
    | C6 A5 F5 A5 C6 A5 | D6 - C6 - A5 - | G5 E5 C5 E5 G5 C6 | C#6 - A5 - E5 - | F5 . A5 . D6 . | B5 . G5 . F5 . | E5 . G5 . C6 . | C6 . C6 . . .`,
};
const GIO_C: Tune = {
  chords: 'Am Am E7 E7 E7 E7 Am Am Dm Dm Am Am E7 E7 Am G7',
  notes: `A5 - - - E5 - | C6 - - - A5 - | B5 - - - G#5 - | E5 - - - - - | G#5 - - - E5 - | B5 - - - G#5 - | A5 - - - C6 - | E5 - - - - -
    | D6 - - - A5 - | F5 - - - A5 - | C6 - - - A5 - | E5 - - - A5 - | G#5 . B5 . D6 . | E6 . D6 . B5 . | C6 . A5 . E5 . | G5 . B5 . D6 .`,
};
const giostra: Song = {
  bpm: 176, swing: 0, gain: 1.04, leads: ['organ', 'bells', 'whistle'],
  sections: [
    { chords: 'C C G7 G7 C C G7 C', notes: '. . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | G5 . B5 . D6 . | C6 . . . . .', lead: 'bells', groove: WALTZ },
    { ...GIO_A, lead: 'organ', groove: WALTZ },
    { ...GIO_B, lead: 'bells', groove: WALTZ_FULL },
    { ...GIO_A, lead: 'whistle', groove: WALTZ_FULL, answer: true },
    { ...GIO_C, lead: 'organ', groove: SPOOKY },
    { ...GIO_B, lead: 'organ', groove: WALTZ_FULL },
    { ...GIO_C, lead: 'bells', groove: SPOOKY, answer: true },
    { ...GIO_A, lead: 'organ', groove: WALTZ_FULL, up: 2 },
    { ...GIO_B, lead: 'whistle', groove: WALTZ_FULL, up: 2 },
  ],
};

// ---------- Attrezzi: si batte, si svita e si rimonta ----------
const HAMMER: Groove = { hand: 'uke', bass: 'r..r..f.r..r.fo.', comp: '....d...', drums: { kick: '4..4....4..4..4.', block: '..4...4...4..44.', hat: '4.4.4.4.' } };
const HAMMER_FULL: Groove = { ...HAMMER, comp: '..d..ud.', drums: { ...HAMMER.drums, snare: '..4...4.', anvil: '......3.........' } };
const TOOLBOX: Groove = { ...HAMMER, comp: '........', tools: true };
const ATT_A: Tune = {
  chords: 'Dm G Dm G Dm G F/C Dm',
  notes: `D5 . . A4 D5 . F5 . | G5 . F5 . D5 . . . | D5 . . A4 D5 . F5 . | B5 . A5 . G5 . . .
    | A5 . . F5 A5 . C6 . | B5 . G5 . D5 . . . | F5 . A5 . G5 . E5 . | D5 . . . D5 D5 . .`,
};
const ATT_B: Tune = {
  chords: 'C G Dm Dm C G Am Am',
  notes: `E5 G5 . E5 . G5 C6 . | B5 . . G5 . D5 . . | D5 F5 . D5 . F5 A5 . | D6 . . A5 . F5 . .
    | E5 G5 . E5 . G5 C6 . | D6 . . B5 . G5 . . | C6 . A5 . E5 . A5 . | G5 . E5 . C5 . . .`,
};
const ATT_C: Tune = {
  chords: 'Dm Dm G G Dm Dm G Dm',
  notes: `D5 D5 . F5 . A5 . . | . . . . . . . . | G5 G5 . B5 . D6 . . | . . . . . . . .
    | A5 A5 . F5 . D5 . . | . . . . . . . . | G5 . F5 . D5 . B4 . | D5 . . D5 . D5 . .`,
};
const attrezzi: Song = {
  bpm: 116, swing: 0.2, gain: 1.03, leads: ['marimba', 'brass', 'clarinet'],
  sections: [
    { chords: 'Dm Dm Dm Dm', notes: '. . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . A4 .', lead: 'marimba', groove: HAMMER, late: 2 },
    { ...ATT_A, lead: 'marimba', groove: HAMMER },
    { ...ATT_B, lead: 'brass', groove: HAMMER_FULL },
    { ...ATT_C, lead: 'marimba', groove: TOOLBOX },
    { ...ATT_A, lead: 'clarinet', groove: HAMMER_FULL, answer: true },
    { ...ATT_B, lead: 'marimba', groove: HAMMER_FULL },
    { ...ATT_C, lead: 'brass', groove: TOOLBOX },
    { ...ATT_A, lead: 'brass', groove: HAMMER_FULL },
    { ...ATT_B, lead: 'clarinet', groove: HAMMER_FULL, answer: true },
  ],
};

// ---------- Cantiere: si costruisce al sole, con i tamburi d'acciaio ----------
const BEACH: Groove = { hand: 'uke', bass: 'r..l..f.', comp: '..d..ud.', drums: { shaker: '42434243', conga: '...4..44' } };
const BEACH_FULL: Groove = { ...BEACH, comp: 'd.du.udu', drums: { ...BEACH.drums, kick: '4...4...', snare: '...3..3.' } };
const SHADE: Groove = { hand: 'uke', bass: 'r.....l.', comp: 'd...d.u.', drums: { shaker: '4.2.4.2.', conga: '......44' } };
const CAN_A: Tune = {
  chords: 'G C D7 G G C D7 G',
  notes: `D5 . G5 . B5 . . D6 | . C6 . G5 E5 . . . | D5 . F#5 . A5 . . C6 | . B5 . A5 G5 . . .
    | D5 . G5 . B5 . . D6 | . E6 . C6 G5 . . . | C6 . A5 . F#5 . A5 . | G5 . . D5 G5 . . .`,
};
const CAN_B: Tune = {
  chords: 'C G D7 G C G D7 D7',
  notes: `E6 . . C6 . . G5 . | D6 . . B5 . . G5 . | C6 . . A5 . . F#5 . | B5 . D6 . B5 . . .
    | E6 . . C6 . . G5 . | D6 . . B5 . . G5 . | A5 . A5 C6 . A5 . F#5 | A5 . C6 . D6 . . .`,
};
const CAN_C: Tune = {
  chords: 'Em C G D7 Em C D7 G',
  notes: `E5 - G5 - B5 - - - | C6 - G5 - E5 - - - | D5 - G5 - B5 - - - | A5 - F#5 - D5 - - -
    | G5 - B5 - E6 - - - | E6 - C6 - G5 - - - | F#5 . A5 . C6 . A5 . | B5 . G5 . G5 . . .`,
};
const cantiere: Song = {
  bpm: 124, swing: 0, gain: 1.05, leads: ['pan', 'whistle', 'marimba'],
  sections: [
    { chords: 'G C D7 G', notes: '. . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . D5 . F#5 .', lead: 'pan', groove: BEACH, late: 2 },
    { ...CAN_A, lead: 'pan', groove: BEACH },
    { ...CAN_B, lead: 'pan', groove: BEACH_FULL },
    { ...CAN_C, lead: 'whistle', groove: SHADE },
    { ...CAN_A, lead: 'marimba', groove: BEACH_FULL },
    { ...CAN_B, lead: 'whistle', groove: BEACH_FULL, answer: true },
    { ...CAN_C, lead: 'pan', groove: SHADE, answer: true },
    { ...CAN_A, lead: 'whistle', groove: BEACH_FULL },
    { ...CAN_B, lead: 'pan', groove: BEACH_FULL },
  ],
};

// ---------- Avventura: le grandi macchine si mettono in moto ----------
const MARCH: Groove = { hand: 'horn', bass: 'r.r.l.l.', comp: '..x...x.', drums: { kick: '4...4...', snare: '..34..3...34.333' } };
const MARCH_FULL: Groove = { hand: 'horn', bass: 'r.rrl.ll', comp: 'x..x..x.', drums: { kick: '4...4..4', snare: '..44..4...44.444', hat: '4.4.4.4.', cymbal: '4...............................................................' } };
const ENGINE: Groove = { hand: 'pizz', bass: 'rrrrrrrr', comp: '..x...x.', drums: { shaker: '42424242', block: '4...4...' } };
const AVV_A: Tune = {
  chords: 'C Bb F C C Bb F/G C',
  notes: `C5 . G5 - - - E5 G5 | F5 - D5 - Bb4 - - - | A4 . F5 - - - C5 F5 | E5 - - - G4 . C5 .
    | C5 . G5 - - - E5 G5 | Bb5 - F5 - D5 - - - | A5 - F5 - G5 - B5 - | C6 - - - C6 . . .`,
};
const AVV_B: Tune = {
  chords: 'Am F C G Am F G G',
  notes: `A5 - - E5 A5 - C6 - | A5 - - F5 C5 - F5 - | G5 - - E5 G5 - C6 - | B5 - - - D5 - G5 -
    | C6 - - A5 C6 - E6 - | C6 - - A5 F5 - A5 - | B5 - - G5 B5 - D6 - | G5 . G5 . B5 . D6 .`,
};
const AVV_C: Tune = {
  chords: 'C C F F Dm Dm G G',
  notes: `C5 . . . E5 . . . | G5 . . . C5 . . . | F5 . . . A5 . . . | C6 . . . F5 . . .
    | D5 . F5 . A5 . F5 . | D6 . A5 . F5 . A5 . | G5 . B5 . G5 . B5 . | D6 . B5 . D6 D6 D6 .`,
};
const avventura: Song = {
  bpm: 138, swing: 0, gain: 1.03, leads: ['brass', 'bells', 'whistle'],
  sections: [
    { chords: 'C C C G', notes: '. . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . G4 . B4 .', lead: 'brass', groove: ENGINE },
    { ...AVV_A, lead: 'brass', groove: MARCH },
    { ...AVV_B, lead: 'whistle', groove: MARCH },
    { ...AVV_A, lead: 'brass', groove: MARCH_FULL, answer: true },
    { ...AVV_C, lead: 'bells', groove: ENGINE },
    { ...AVV_B, lead: 'brass', groove: MARCH_FULL },
    { ...AVV_A, lead: 'whistle', groove: MARCH },
    { ...AVV_C, lead: 'whistle', groove: ENGINE, answer: true },
    { ...AVV_B, lead: 'bells', groove: MARCH_FULL, answer: true },
    { ...AVV_A, lead: 'brass', groove: MARCH_FULL, up: 2 },
  ],
};

export const SONGS: Record<SongId, Song> = { officina, curiosi, detective, lucine, giostra, attrezzi, cantiere, avventura };

/** Basso, quinta bassa, poi le quattro note dell'accordo. */
const CHORDS: Record<string, number[]> = {
  C: [48, 43, 60, 64, 67, 72], F: [41, 48, 60, 65, 69, 72], G: [43, 50, 59, 62, 67, 71], Am: [45, 40, 60, 64, 69, 72],
  Em: [52, 47, 59, 64, 67, 71], Dm: [50, 45, 62, 65, 69, 74], A7: [45, 52, 61, 64, 67, 69], Gm: [43, 50, 58, 62, 67, 70],
  Bb: [46, 53, 58, 62, 65, 70], C7: [48, 43, 58, 60, 64, 67], D7: [50, 45, 60, 62, 66, 69], E7: [40, 47, 59, 62, 64, 68], G7: [43, 50, 59, 62, 65, 67],
};
const SEMITONE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const midi = (s: string) => 12 * (Number(s.at(-1)) + 1) + SEMITONE[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0);

export interface Bar {
  section: Section;
  /** Battuta dentro la sezione, e se è l'ultima. */
  index: number;
  last: boolean;
  /** L'accordo della prima e della seconda metà. */
  chords: [number[], number[]];
  notes: string[];
}
const barsOf = (song: Song): Bar[] =>
  song.sections.flatMap((section) => {
    const chords = section.chords.trim().split(/\s+/);
    return section.notes.split('|').map((b, index, all) => {
      const [first, second = first] = (chords[index] ?? '').split('/');
      return { section, index, last: index === all.length - 1, chords: [CHORDS[first], CHORDS[second]] as [number[], number[]], notes: b.trim().split(/\s+/) };
    });
  });
export const BARS = Object.fromEntries(Object.entries(SONGS).map(([id, s]) => [id, barsOf(s)])) as Record<SongId, Bar[]>;

/** Durata di una croma. */
export const stepOf = (id: SongId) => 60 / SONGS[id].bpm / 2;
export const secondsOf = (id: SongId) => BARS[id].reduce((n, b) => n + b.notes.length, 0) * stepOf(id);
