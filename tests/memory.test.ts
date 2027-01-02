import { describe, expect, it } from 'vitest';
import { simulate, type Circuit, type Piece } from '../src/game/circuit';
import { Game, LEVELS, levelIndex, type GameEvent } from '../src/game/game.svelte';
import { CHAPTERS, comicOf } from '../src/game/levels';
import { Layout } from '../src/scene/layout';

const start = (id: string, round = 0) => {
  const g = new Game(false);
  g.pace = 0;
  g.autoplay = false;
  g.start(levelIndex(id), round);
  return g;
};
/** Aspetta la fine della prova in corso, anche se il computer è lento. */
const tick = async (g: Game) => {
  do await new Promise((r) => setTimeout(r, 20));
  while (g.busy);
};
const wire = (g: Game, list: string) => list.split(' ').forEach((w) => g.connect(...(w.split('>') as [string, string])));
const test = async (g: Game) => {
  g.act('test');
  await tick(g);
  return g.phase === 'ok';
};
const lamps = (g: Game) => g.view.lamps.map((l) => l.value);
/** Le righe delle lampade nel quaderno, come si leggono: · è una casella ancora vuota. */
const film = (g: Game, i: number) => g.strips[i].rows.slice(g.leverCount).map((r) => r.cells.map((c) => (c.value === undefined ? '·' : (c.value ?? '?'))).join(''));
const MUSEUM = 'A>p1:0 p3>p1:1 B>p2:0 p1>p3:0 p2>p3:1 p3>L';
/** Sul banco dei quiz p1 (NOT) e p2 (AND) ci sono già: verde ferma viola. Qui si aggiunge l'altra metà. */
const QUIZ = 'B>p3:0 p4>p3:1 p2>p4:0 p3>p1:0 p3>L1';
const quiz = (...pieces: Piece[]) => {
  const g = start('primo', 1);
  (pieces.length ? pieces : (['AND', 'NOT'] as Piece[])).forEach((p) => g.place(p));
  return g;
};

describe('un filo che torna indietro', () => {
  it('il simulatore parte da com’era rimasta la macchina', () => {
    const c: Circuit = { parts: [{ id: 'p1', type: 'OR', x: 0, y: 0 }], wires: [{ from: 'A', to: 'p1:0' }, { from: 'p1', to: 'p1:1' }, { from: 'p1', to: 'L' }] };
    const before = simulate(c, [0]), during = simulate(c, [1], before.state), after = simulate(c, [0], during.state);
    expect([before, during, after].map((r) => r.values.L)).toEqual([0, 1, 1]);
  });
  it('gli altri livelli non ricordano niente', () => {
    for (const l of LEVELS.slice(0, levelIndex('indietro'))) {
      const g = start(l.id);
      expect([l.id, g.recalls, g.strips.length]).toEqual([l.id, false, 0]);
    }
  });
});

describe('l’allarme che ricorda', () => {
  it('senza il filo smette; con la leva due volte non basta; con il filo giusto ricorda', async () => {
    const g = start('indietro');
    g.flip(0);
    expect(lamps(g)).toEqual([1]);
    g.flip(0);
    expect(lamps(g)).toEqual([0]);
    wire(g, 'A>p1:1');
    expect(await test(g)).toBe(false);
    expect(g.message).toContain('«Il ladro scappa»: qui l’allarme fa 0. Deve fare 1.');
    expect([film(g, 0), g.strips[0].right, g.telling]).toEqual([['010'], false, null]);
    wire(g, 'p1>p1:1');
    expect(film(g, 0)).toEqual(['···']); // la macchina è cambiata: la storia è da rifare
    g.flip(0);
    g.flip(0);
    expect(lamps(g)).toEqual([1]); // la leva è giù, ma l'allarme suona ancora
    expect(await test(g)).toBe(true); // la storia ricomincia dalla macchina a riposo
    expect([film(g, 0), g.strips[0].right]).toEqual([['011'], true]);
  });
  it('la leva non lo spegne, staccare il filo sì', () => {
    const g = start('indietro', 1);
    expect([g.phase, g.turn]).toEqual(['quiz', { kind: 'levers', at: ['A'] }]);
    for (let i = 0; i < 3; i++) g.flip(0);
    expect(g.solved).toBe(false);
    g.flip(0);
    expect([g.solved, g.levers, lamps(g)]).toEqual([true, [0], [1]]);
    expect(film(g, 0)).toEqual(['01111']);
    g.act('question');
    expect([g.turn, g.view.probes.map((p) => p.letter), lamps(g)]).toEqual([{ kind: 'beads', at: ['p1'] }, ['C'], [1]]);
    g.probe('p1');
    expect([g.solved, lamps(g)]).toEqual([true, [0]]);
    expect(g.wires.map((w) => `${w.from}>${w.to}`)).toEqual(['A>p1:0', 'p1>L']);
    g.act('question');
    expect([g.phase, g.stars('indietro'), g.wires.length, lamps(g)]).toEqual(['ok', [false, true], 3, [0]]);
  });
});

describe('l’allarme del museo', () => {
  it('il ladro lo accende, il guardiano lo spegne; l’uscita si può prendere anche dall’OR', async () => {
    for (const last of ['p3>L', 'p1>L']) {
      const g = start('museo');
      wire(g, MUSEUM.replace('p3>L', last));
      expect(await test(g)).toBe(true);
      expect(g.strips.map((_, i) => film(g, i)[0])).toEqual(['11', '1100', '0011']);
    }
  });
  it('se il guardiano sta fuori dal giro, l’allarme riparte da solo', async () => {
    const g = start('museo');
    expect(g.wires.map((w) => `${w.from}>${w.to}`)).toEqual(['A>p1:0', 'p1>p1:1', 'p1>L']); // l'allarme del livello prima è già montato
    wire(g, 'B>p2:0 p1>p3:0 p2>p3:1 p3>L'); // ricorda l'OR, e l'AND lo zittisce soltanto
    expect(await test(g)).toBe(false);
    expect(g.message).toContain('«Il guardiano lascia il pulsante»: qui l’allarme fa 1. Deve fare 0.');
    expect(g.strips.map((s) => s.right)).toEqual([true, false, null]);
    expect(g.strip).toBe(1); // nel taccuino resta la storia sbagliata
  });
  it('una macchina che cambia sempre idea si ferma lo stesso, e lo dice', async () => {
    const g = start('museo');
    wire(g, 'A>p1:0 B>p1:1 p1>p3:0 p3>p2:0 p2>p3:1 p3>L');
    expect(await test(g)).toBe(false);
    expect(g.message).toContain('cambia idea di continuo');
    expect([lamps(g), film(g, 0)]).toEqual([[null], ['?·']]);
    // nei pezzi del giro una cifra ferma direbbe il falso; la leva invece è ferma davvero
    expect(g.view.parts.map((p) => [p.type, p.inputs, p.out])).toEqual([['OR', [1, 0], 1], ['NOT', [null, 0], null], ['AND', [1, null], null]]);
    g.act('hint');
    expect(g.message).toContain('tienilo fuori dal giro');
  });
  it('chi ha dimenticato il filo del ricordo riceve l’indizio giusto per quella storia', async () => {
    const g = start('museo');
    wire(g, 'B>p2:0 p1>p3:0 p2>p3:1 p3>L A>p1:1');
    expect(await test(g)).toBe(false);
    g.tell(0); // rivederla senza cambiare niente non fa sparire l'indizio
    await tick(g);
    g.act('hint');
    expect(g.message).toContain('si è dimenticato del ladro');
  });
  it('manca un filo alla lampada: nessuna storia comincia', () => {
    const g = start('museo');
    wire(g, 'B>p2:0 p1>p3:0 p2>p3:1');
    g.disconnect('p1>L');
    g.tell(1);
    expect([g.busy, g.message]).toEqual([false, 'Nessun filo arriva all’allarme. Porta un filo fin lì.']);
  });
});

describe('chi fa prima', () => {
  it('stesse leve, luci diverse: conta chi è arrivato primo', async () => {
    const g = quiz();
    wire(g, QUIZ);
    g.flip(0);
    g.flip(1);
    expect([g.levers, lamps(g)]).toEqual([[1, 1], [1, 0]]);
    g.flip(0);
    g.flip(1);
    g.flip(1);
    g.flip(0);
    expect([g.levers, lamps(g)]).toEqual([[1, 1], [0, 1]]);
    expect(await test(g)).toBe(true);
    expect(g.strips.map((_, i) => film(g, i))).toEqual([['1100', '0010'], ['0010', '1100']]);
  });
  it('prima si costruisce metà macchina: verde ferma viola, e verde vince sempre', async () => {
    const g = start('primo');
    wire(g, 'A>p2:0 A>p1:0 p1>p2:1 p2>L2');
    expect(await test(g)).toBe(false);
    wire(g, 'B>p1:0');
    expect([await test(g), g.stars('primo'), g.recalls]).toEqual([true, [true, false], false]);
    g.act('next');
    // al secondo banco la metà già fatta è al suo posto, e da sola non basta
    expect([g.round, g.recalls, g.parts.map((p) => p.type), g.wires.length]).toEqual([1, true, ['NOT', 'AND'], 5]);
    expect(await test(g)).toBe(false);
    expect(g.message).toContain('«Poi la alza anche verde»: qui la luce viola fa 0. Deve fare 1.');
  });
  it('una luce che ricorda anche a palette abbassate non passa, né per verde né per viola', async () => {
    // chi ha la memoria tutta sua resta acceso quando abbassa la paletta
    const sticky = (own: string, other: string, mine: string, his: string) => `${own}>p3:0 p2>p3:1 p3>p2:0 p1>p2:1 ${other}>p4:0 p5>p4:1 p2>p5:0 p4>p1:0 p2>${mine} p4>${his}`;
    for (const w of [sticky('B', 'A', 'L1', 'L2'), sticky('A', 'B', 'L2', 'L1')]) {
      const g = quiz('OR', 'AND', 'NOT');
      wire(g, w);
      expect([await test(g), g.strips.some((s) => s.right === false)], w).toEqual([false, true]);
      expect(g.message, w).toMatch(/fa 1\. Deve fare 0/);
    }
  });
  it('due luci che non si fermano a vicenda non bastano, e nemmeno una sola', async () => {
    const g = quiz('OR', 'OR');
    wire(g, 'A>p3:0 A>p3:1 p3>L2 B>p4:0 B>p4:1 p4>L1 p4>p1:0 p2>p2:1');
    expect(await test(g)).toBe(false);
    expect(g.message).toContain('«Poi la alza anche verde»: qui la luce verde fa 1. Deve fare 0.');
    const h = quiz();
    wire(h, QUIZ.replace('p3>p1:0 ', 'A>p2:1 ') + ' p3>p1:0'); // viola ferma verde, ma non il contrario
    expect(await test(h)).toBe(false);
    expect(h.strips.map((s) => s.right)).toEqual([true, false]);
    // chi corregge e riprova ricomincia da quella sbagliata
    wire(h, 'p1>p2:1');
    h.pace = 20;
    h.act('test');
    expect(h.telling!.story).toBe(1);
    h.leave();
  });
});

describe('le storie', () => {
  it('una storia toccata si recita da sola; quando tornano tutte il livello è fatto', async () => {
    const g = quiz(), events: GameEvent[] = [];
    g.on((e) => events.push(e));
    wire(g, QUIZ);
    g.tell(1);
    expect(g.telling).toEqual({ story: 1, scene: -1 });
    await tick(g);
    expect([g.phase, g.strips.map((s) => s.right), g.strip]).toEqual(['try', [null, true], 0]);
    g.tell(0);
    await tick(g);
    expect([g.phase, events.at(-1)]).toEqual(['ok', 'level']);
    g.tell(0); // dopo la vittoria si possono riguardare
    await tick(g);
    expect([g.phase, g.bubble!.text.includes('se lo ricorda')]).toEqual(['ok', true]);
  });
  it('mentre si recita le mani stanno ferme, e chi esce la interrompe', async () => {
    const g = quiz();
    wire(g, QUIZ);
    g.pace = 20;
    g.act('test');
    g.flip(0);
    g.tell(1);
    expect([g.levers, g.telling!.story, g.turn]).toEqual([[0, 0], 0, null]);
    g.leave();
    await tick(g);
    expect(g.phase).toBe('try');
    g.start(g.cur, 1);
    expect([g.telling, film(g, 0)]).toEqual([null, ['····', '····']]);
  });
  it('ogni storia parte a leve giù, ne muove una alla volta e ha un nome suo', () => {
    let n = 0;
    for (const l of LEVELS) if (l.kind === 'build') for (const r of l.rounds) {
      if (!r.stories) continue;
      expect(new Set(r.stories.map((s) => s.name)).size).toBe(r.stories.length);
      expect(r.hint, l.id).toBeTruthy();
      for (const s of r.stories) {
        let was = Array(r.levers).fill(0);
        for (const x of s.scenes) {
          expect([s.name, x.levers.length, x.want.length]).toEqual([s.name, r.levers, r.lamps?.length ?? 1]);
          // un colpo di pulsante è già una mossa: le leve restano ferme
          expect(x.levers.filter((v, i) => v !== was[i]).length, `${s.name}: ${x.says}`).toBeLessThanOrEqual(x.taps ? 0 : 1);
          if (x.taps) expect(r.buttons, s.name).toContain(x.taps[0]);
          was = x.levers;
          n++;
        }
      }
    }
    expect(n).toBe(83);
  });
  it('un circuito sbagliato non passa mai: con tre pezzi si provano tutti i collegamenti', () => {
    const l = LEVELS[levelIndex('museo')];
    if (l.kind !== 'build') throw new Error();
    const parts = (['OR', 'NOT', 'AND'] as Piece[]).map((type, i) => ({ id: 'p' + (i + 1), type, x: 0, y: 0 }));
    const from = ['A', 'B', 'p1', 'p2', 'p3'], to = ['p1:0', 'p1:1', 'p2:0', 'p3:0', 'p3:1', 'L'], good: string[] = [];
    for (let k = 0; k < from.length ** to.length; k++) {
      const pick = to.map((_, i) => Math.floor(k / from.length ** i) % from.length);
      if (pick[0] > pick[1] || pick[3] > pick[4]) continue; // con gli ingressi scambiati è lo stesso circuito
      const c: Circuit = { parts, wires: to.map((t, i) => ({ from: from[pick[i]], to: t })) }, rest = simulate(c, [0, 0]);
      const ok = l.rounds[0].stories!.every((s) => {
        let m = rest.state;
        return s.scenes.every((x) => {
          const r = simulate(c, x.levers, m);
          m = r.state;
          return r.stable && r.values.L === x.want[0];
        });
      });
      if (ok) good.push(pick.map((p) => from[p]).join(' '));
    }
    expect(good).toEqual(['A p3 B p1 p2 p1', 'A p3 B p1 p2 p3']);
  });
});

it('il capitolo nuovo, e sul telefono i pezzi non si coprono', () => {
  const c = CHAPTERS.find((c) => c.name === 'La macchina che ricorda')!;
  expect([c.name, LEVELS.slice(c.from, c.to).map((l) => l.id)]).toEqual(['La macchina che ricorda', ['indietro', 'museo', 'fermata', 'primo', 'foto']]);
  const g = start('museo'), l = new Layout();
  wire(g, MUSEUM);
  l.view = g.view;
  for (const aspect of [0.72, 0.9, 1.25, 1.55]) {
    l.resize(aspect, true);
    expect([l.band, l.apart().size]).toEqual([true, 0]);
    expect(l.tracks(l.view.wires).size).toBe(4); // i fili delle leve sono bandierine; quello che torna indietro si stende
  }
});

describe('il fumetto che spiega l’obiettivo', () => {
  const rounds = LEVELS.flatMap((l) => (l.kind === 'build' ? l.rounds : l.kind === 'explore' && l.use ? [l.use] : []).map((r) => ({ l, r })));
  it('c’è in ogni macchina con le storie, e ogni vignetta dice anche che cosa fa la macchina', () => {
    for (const { l, r } of rounds.filter((x) => x.r.stories || x.r.comic)) {
      expect(r.comic?.length, l.id).toBeGreaterThan(0);
      const scenes = comicOf(r).flat();
      for (const s of scenes) expect([s.levers.length, s.want.every((v) => v === 0 || v === 1)], l.id).toEqual([r.levers, true]);
      expect(scenes.length, l.id).toBeLessThanOrEqual(4); // di più, sul telefono, non ci stanno
      for (const s of scenes) expect(s.then, `${l.id}: ${s.says}`).toMatch(/[.!]$/);
    }
  });
  it('si apre da solo finché manca la stella; dove non serve non c’è', () => {
    const g = start('museo');
    expect(g.comic).toBe(true);
    g.save.stars.museo = [1];
    g.start(levelIndex('museo'));
    expect(g.comic).toBe(false);
    expect([start('indietro', 1).comic, start('ruota').comic]).toEqual([false, false]);
  });
  it('accanto al fumetto l’obiettivo è corto', () => {
    for (const { l, r } of rounds.filter((x) => x.r.comic)) expect(r.intro.length, l.id).toBeLessThanOrEqual(135);
  });
  it('le vignette dicono quello che la macchina controlla davvero', () => {
    const seen = (id: string) => comicOf(rounds.find((x) => x.l.id === id && x.r.comic)!.r).flat().map((s) => s.levers.join('') + '>' + s.want.join('')).join(' ');
    expect(seen('lavatrice')).toBe('00>00 10>01 11>10'); // cestello, rubinetto
    expect(seen('razzo')).toBe('00>01 10>01 11>10'); // razzo, luce rossa
    expect(seen('ascensore')).toBe('10>0 01>0 11>1');
    expect(seen('inventa')).toBe('00>1 11>1 01>0');
  });
});
