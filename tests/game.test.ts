import { afterEach, describe, expect, it, vi } from 'vitest';
import { GATES, ROWS, innerSources, outputs, signalOrder, type Circuit, type Gate } from '../src/game/circuit';
import { Game, LEVELS, levelIndex, type GameEvent } from '../src/game/game.svelte';
import { CHAPTERS } from '../src/game/levels';
import { allStars, emptySave, loadSave, migrate, writeSave } from '../src/game/save';
import { TWIN_LAMP } from '../src/game/view';

const halfAdder4: Circuit = {
  parts: [
    { id: 'p1', type: 'OR', x: 0, y: 0 }, { id: 'p2', type: 'AND', x: 0, y: 1 },
    { id: 'p3', type: 'NOT', x: 0.5, y: 0.5 }, { id: 'p4', type: 'AND', x: 1, y: 0 },
  ],
  wires: [['A', 'p1:0'], ['B', 'p1:1'], ['A', 'p2:0'], ['B', 'p2:1'], ['p2', 'p3:0'], ['p1', 'p4:0'], ['p3', 'p4:1'], ['p4', 'L1'], ['p2', 'L2']].map(([from, to]) => ({ from, to })),
};

describe('simulatore', () => {
  it('rispetta le tabelle di verità', () => {
    const t = (g: Gate) => ROWS[2].map((r) => GATES[g].f(r[0], r[1])).join('');
    expect([t('AND'), t('OR'), t('NAND')]).toEqual(['0001', '0111', '1110']);
    expect([GATES.NOT.f(0, 0), GATES.NOT.f(1, 0)]).toEqual([1, 0]);
  });
  it('somma uno più uno con quattro pezzi', () => {
    expect(ROWS[2].map((r) => outputs(halfAdder4, r, ['L1', 'L2'])!.join(''))).toEqual(['00', '10', '10', '01']);
    expect(signalOrder(halfAdder4)).toEqual(['p1', 'p2', 'p3', 'p4']);
    expect(innerSources(halfAdder4)).toEqual(['p1', 'p2', 'p3']);
  });
  it('riconosce i circuiti che non si decidono', () => {
    const loop: Circuit = { parts: [{ id: 'p1', type: 'NOT', x: 0, y: 0 }], wires: [{ from: 'p1', to: 'p1:0' }, { from: 'p1', to: 'L' }] };
    expect(outputs(loop, [0], ['L'])).toBeNull();
    expect(signalOrder(loop)).toBeNull();
    // memoria: è stabile, ma il risultato dipende dal passato
    const latch: Circuit = { parts: [{ id: 'p1', type: 'OR', x: 0, y: 0 }], wires: [{ from: 'A', to: 'p1:0' }, { from: 'p1', to: 'p1:1' }, { from: 'p1', to: 'L' }] };
    expect(outputs(latch, [0], ['L'])).toBeNull();
  });
});

const game = () => {
  const g = new Game(false);
  g.pace = 0;
  g.autoplay = false;
  return g;
};
/** Aspetta la fine della prova in corso, anche se il computer è lento. */
const tick = async (g: Game) => {
  do await new Promise((r) => setTimeout(r, 20));
  while (g.busy);
};
const ids = (g: Game) => g.actions.map((a) => a.id);
const fillAll = (g: Game) => g.rows.forEach((r) => g.setRow(r));
/** Dall'inizio del livello alle prove da scegliere. */
const toCards = (g: Game, id: string) => {
  g.start(levelIndex(id));
  fillAll(g);
  g.act('close');
  if (!g.asking) g.act('ask');
};
/** Le prove in cui la lampada si accende davvero, o quelle in cui resta spenta. */
const lit = (g: Game, on = 1) => g.cards.flatMap((c, i) => (g.result(c.levers) === on ? [i] : []));

describe('livelli', () => {
  it('la lampada sul banco dice sempre quello che va scritto nel quaderno', () => {
    let seen = 0;
    /** Muove tutte le leve e confronta il disegno con il risultato della macchina. */
    const check = (g: Game, where: string) => {
      for (const r of g.rows) {
        g.setRow(r);
        const v = g.view, out = g.result(g.levers);
        if (g.hidden || g.dark || out === null) continue;
        const lamps = v.lamps.filter((l) => l.id !== TWIN_LAMP);
        expect(lamps.reduce((n, l, i) => n + (l.value! << i), 0), `${where}, leve ${g.levers.join('')}`).toBe(out);
        if (g.level.kind === 'mystery') expect(v.wires.find((w) => w.to === 'L')!.value, where).toBe(v.lamps[0].value);
        seen++;
      }
    };
    LEVELS.forEach((l, i) => {
      const rounds = l.kind === 'build' ? l.rounds.length : l.kind === 'explore' ? 1 + (l.use ? 1 : 0) : l.kind === 'free' ? 2 : 1;
      for (let round = 0; round < rounds; round++) {
        const g = game(), where = `${l.id}, prova ${round + 1}`;
        g.start(i, round);
        check(g, where);
        if (l.kind === 'mystery')
          for (let box = 0; box < 12; box++) {
            check(g, `${where}, scatola ${box + 1} (${g.truth})`);
            g.place(g.truth);
            check(g, `${where}, scatola ${box + 1} indovinata`);
            g.act('mystery');
          }
        else
          for (const type of g.tray) {
            g.start(i, round);
            g.place(type);
            if (g.loose) for (const [from, to] of [['A', 'p1:0'], ['B', 'p1:1'], ['p1', g.free && g.round ? 'L1' : 'L']]) g.connect(from, to);
            check(g, `${where}, con ${type}`);
          }
      }
    });
    expect(seen).toBeGreaterThan(300);
  });
  it('ogni livello di scoperta si completa, e il pezzo va subito al lavoro', async () => {
    for (const l of LEVELS) {
      if (l.kind !== 'explore' || !(l.gate === 'FILO' || l.gate in GATES)) continue; // diodo e transistor: components.test.ts
      const g = game(), events: GameEvent[] = [];
      g.on((e) => events.push(e));
      toCards(g, l.id);
      expect([g.view.lamps[0].value, g.view.hidden]).toEqual([null, true]); // la risposta non trapela dalla scena
      expect(g.view.parts.every((p) => p.out === null)).toBe(true);
      const good = lit(g);
      for (const i of good) {
        expect(g.asking).toBe(true);
        g.choose(i);
        expect([g.levers, g.view.lamps[0].value]).toEqual([[...g.cards[i].levers], 1]); // la macchina fa davvero la prova
      }
      expect(g.cards.map((c) => c.out)).toEqual(g.cards.map((c) => g.result(c.levers)));
      expect(g.stars(l.id).slice(0, 3)).toEqual([true, true, true]);
      expect(ids(g)[0]).toBe('next');
      expect(events).toContain('earn');
      if (!l.use) continue;
      g.act('next');
      expect([g.round, g.title]).toEqual([1, l.use.title]);
      expect(g.tray.at(-1)).toBe(l.gate); // solo i pezzi incontrati fin lì
      expect(g.columns.map((c) => c.id)).not.toContain('cmp');
      g.place(l.gate as Gate);
      g.act('test');
      await tick(g);
      expect(g.stars(l.id)).toEqual([true, true, true, true]);
      expect(events.at(-1)).toBe(l.id === 'nand' ? 'chapter' : 'level');
      g.act('next');
      expect(g.cur).toBe(levelIndex(l.id) + 1);
    }
  });

  it('una prova sbagliata apre la scatola e non si perde quello che è già trovato', () => {
    const g = game();
    toCards(g, 'or');
    const [first, ...others] = lit(g), [wrong] = lit(g, 0);
    g.choose(first);
    g.choose(wrong);
    expect([g.asking, g.view.scene, g.view.lamps[0].value]).toEqual([true, 'bridges', 0]);
    expect(g.cards[first].out).toBe(1);
    g.flip(0); // dopo l'errore si può curiosare con le leve
    expect(g.view.hidden).toBe(false);
    others.forEach((i) => g.choose(i));
    expect([g.asking, g.view.scene]).toEqual([false, 'bench']);
    expect(g.stars('or')).toEqual([true, true, false, false]);
    g.act('ask'); // «Ancora»: da capo, senza errori
    lit(g).forEach((i) => g.choose(i));
    expect(g.stars('or')).toEqual([true, true, true, false]);
  });

  it('muovere le leve prima di scegliere non svela la risposta', () => {
    const g = game();
    toCards(g, 'and');
    g.setRow([1, 1]);
    expect([g.view.lamps[0].value, g.asking]).toEqual([null, true]);
    g.choose(lit(g)[0]);
    expect(g.stars('and')).toEqual([true, true, true, false]);
  });

  it('sbirciare il quaderno toglie solo la terza stella', () => {
    const g = game();
    toCards(g, 'and');
    g.openBook();
    g.choose(lit(g)[0]);
    expect(g.stars('and')).toEqual([true, true, false, false]);
  });

  it('la scatola misteriosa non si vince tirando a caso', () => {
    for (let seed = 0; seed < 40; seed++) {
      const g = game();
      g.start(levelIndex('mistero'));
      const fits = () => (['AND', 'OR', 'NAND'] as Gate[]).filter((x) => g.rows.every((r) => !(r.join('') in g.seen) || GATES[x].f(r[0], r[1]) === g.seen[r.join('')]));
      if (fits().length > 1) {
        g.place(fits()[0]);
        expect(g.phase).toBe('try');
        g.setRow([1, 0]);
      }
      expect(fits()).toEqual([g.truth]);
      g.place(g.truth);
      expect(g.phase).toBe('right');
    }
  });

  it('la stessa scatola misteriosa non esce mai tre volte di seguito', () => {
    const g = new Game(false, () => 0.99);
    const seen: Gate[] = [];
    for (let i = 0; i < 9; i++) {
      g.start(levelIndex('mistero'));
      seen.push(g.truth);
    }
    expect(seen.some((x, i) => x === seen[i + 1] && x === seen[i + 2])).toBe(false);
  });

  it('nel livello del pezzo mancante una sola scelta è giusta', async () => {
    const i = levelIndex('oggetti');
    for (const [round, good] of (['OR', 'NAND', 'NOT', 'AND'] as Gate[]).entries())
      for (const gate of ['AND', 'OR', 'NOT', 'NAND'] as Gate[]) {
        const g = game();
        g.start(i, round);
        g.place(gate);
        g.act('test');
        await tick(g);
        expect(g.phase === 'ok', `${round} ${gate}`).toBe(gate === good);
      }
  });

  const wire = (g: Game, list: string) => list.split(' ').forEach((w) => g.connect(...(w.split('>') as [string, string])));
  it('smonta e rimonta: travestimento e doppio contrario', async () => {
    const g = game();
    g.start(levelIndex('travestito'));
    fillAll(g);
    expect(g.phase).toBe('quiz');
    g.flip(0);
    expect(g.solved).toBe(false);
    g.flip(0); // C acceso e D spento: non ci riesce nessuno
    expect(g.solved).toBe(true);
    g.act('question');
    expect(g.tray).toEqual(['AND', 'OR', 'NOT']);
    g.place('OR');
    await tick(g);
    expect([g.solved, g.busy, g.parts.at(-1)!.type]).toEqual([false, false, null]);
    g.place('NOT');
    await tick(g);
    expect(g.solved).toBe(true);
    g.act('question');
    expect(g.parts.length).toBe(1);
    expect(g.page).toBe('trucchi');
    g.act('next');
    wire(g, 'A>p1:0 A>p1:1 p1>L');
    g.act('test');
    await tick(g);
    g.act('next');
    fillAll(g);
    g.probe('p1');
    g.act('question');
    const out = g.columns.at(-1)!;
    expect([g.view.lamps[0].value, g.view.parts[1].out, g.cell(out, [1, 1])]).toEqual([null, null, undefined]);
    expect(g.view.probes[0].value).not.toBeNull(); // il filo C resta visibile
    g.choose(lit(g, 0)[0]);
    expect([g.solved, g.view.lamps[0].value, g.view.probes[0].value]).toEqual([false, 0, 1]);
    g.choose(lit(g)[0]);
    expect([g.solved, g.levers]).toEqual([true, [1, 1]]);
    g.act('question');
    g.place('AND');
    await tick(g);
    g.act('question');
    expect(g.stars('travestito')).toEqual([true, true, true, true]);
    const c = g.columns.find((c) => c.id === 'src:p1')!;
    expect(g.rows.map((r) => g.cell(c, r))).toEqual([1, 1, 1, 0]);
  });

  it('passo passo svela un valore alla volta', () => {
    const g = game();
    g.start(levelIndex('travestito'), 2);
    g.setRow([1, 1]);
    g.act('slow');
    expect(g.view.parts.map((p) => p.out)).toEqual([null, null]);
    g.act('slow-next');
    expect(g.view.parts.map((p) => p.out)).toEqual([0, null]);
    expect(g.message).toContain('NAND riceve 1 e 1: fa 0');
    expect(g.probes).toEqual(['p1']);
    g.act('slow-next');
    expect(g.view.lamps[0].value).toBeNull();
    g.act('slow-next');
    expect(g.view.lamps[0].value).toBe(1);
  });

  it('tutto con i NAND e la luce delle scale', async () => {
    const g = game();
    g.start(levelIndex('tuttonand'));
    wire(g, 'p1>p2:0 p1>p2:1 p2>L');
    g.act('test');
    await tick(g);
    g.act('next');
    wire(g, 'A>p1:0 A>p1:1 B>p2:0 B>p2:1 p1>p3:0 p2>p3:1 p3>L');
    g.act('test');
    await tick(g);
    expect(g.stars('tuttonand')).toEqual([true, true]);
    g.start(levelIndex('scale'));
    fillAll(g);
    g.probe('p1'); // il filo C è acceso: non è lui a fermare la luce
    expect([g.solved, g.selected]).toEqual([false, 'wp1>p3:0']);
    g.flip(0);
    g.touch('p2'); // con altre leve la risposta non vale: tornano al loro posto
    expect([g.solved, g.levers]).toEqual([false, [1, 1]]);
    g.touch('p2');
    g.act('question');
    g.touch('p1');
    g.act('question');
    expect(g.view.lamps[0].value).toBe(1);
    g.touch('p2');
    expect([g.solved, g.view.lamps[0].value, g.wires.length]).toEqual([true, 0, 6]);
    g.act('question');
    expect([g.phase, g.wires.length]).toEqual(['ok', 7]);
    g.act('next');
    wire(g, 'A>p1:0 B>p1:1 A>p2:0 B>p2:1 p1>p3:0 p2>p3:1 p3>L');
    g.act('test');
    await tick(g);
    expect(g.stars('scale')).toEqual([true, true, true]);
  });

  it('uno più uno: prima la lampada che vale 2, poi il conto; servono due macchine per tutte le stelle', async () => {
    const g = game();
    g.start(levelIndex('somma'));
    expect(g.view.lamps.map((l) => l.id)).toEqual(['L2']);
    expect(g.view.plates).toBeNull();
    g.place('AND');
    wire(g, 'A>p1:0 B>p1:1 p1>L2');
    g.act('test');
    await tick(g);
    expect(g.stars('somma')).toEqual([true, false, false, false]);
    const key = g.view.key;
    g.act('next');
    expect([g.view.key, g.view.lamps.length, g.parts.length]).toEqual([key, 2, 1]); // la macchina resta sul banco
    expect(g.message).toContain('la conosci già');
    g.act('clear');
    g.place('OR');
    g.place('AND');
    wire(g, 'A>p1:0 B>p1:1 A>p2:0 B>p2:1 p1>L1 p2>L2');
    g.act('test');
    await tick(g);
    expect(g.message).toContain('dice 3. Deve dire 2');
    g.act('clear');
    (['OR', 'AND', 'NOT', 'AND'] as Gate[]).forEach((x) => g.place(x));
    wire(g, 'A>p1:0 B>p1:1 A>p2:0 B>p2:1 p2>p3:0 p1>p4:0 p3>p4:1 p4>L1 p2>L2');
    g.act('test');
    await tick(g);
    expect(g.stars('somma')).toEqual([true, true, true, false]);
    g.act('clear');
    for (let i = 0; i < 5; i++) g.place('NAND');
    wire(g, 'A>p1:0 B>p1:1 A>p2:0 p1>p2:1 p1>p3:0 B>p3:1 p2>p4:0 p3>p4:1 p1>p5:0 p1>p5:1 p4>L1 p5>L2');
    g.act('test');
    await tick(g);
    expect(g.stars('somma')).toEqual([true, true, true, true]);
    g.undo();
    expect(g.wires.length).toBe(11);
  });

  it('sul banco libero c’è posto per una macchina di soli NAND', () => {
    const g = game();
    g.start(levelIndex('somma'), 0);
    for (let i = 0; i < 9; i++) g.place('NAND');
    expect(g.parts).toHaveLength(9);
    // chi tocca la cassetta e basta non deve mai trovare due pezzi uno sull'altro
    for (const a of g.parts) for (const b of g.parts) if (a !== b) expect(Math.abs(a.x - b.x) >= 0.4 || Math.abs(a.y - b.y) >= 0.24).toBe(true);
  });
  it('durante il collaudo «Annulla» non fa niente, e dopo funziona ancora', async () => {
    const g = game();
    g.start(levelIndex('inventa'));
    g.place('AND');
    wire(g, 'A>p1:0 B>p1:1 p1>L');
    g.act('test');
    for (let i = 0; i < 9; i++) g.undo();
    await tick(g);
    expect([g.wires.length, g.canUndo]).toEqual([3, true]);
    g.undo();
    expect(g.wires.length).toBe(2);
  });

  it('dalla mappa un livello riprende dal primo banco a cui manca la stella', () => {
    const g = game(), at = (id: string, ...stars: number[]) => {
      g.save.stars[id] = stars;
      return g.resume(levelIndex(id));
    };
    expect(at('and')).toBe(0);
    expect(at('and', 1, 1)).toBe(1); // manca solo la cassaforte
    expect(at('and', 1, 1, 0, 1)).toBe(0);
    expect(at('oggetti', 1, 1)).toBe(2);
    expect(at('travestito', 1, 1)).toBe(1);
    expect(at('guasto', 1, 1, 1)).toBe(0); // il guasto al primo tocco si ritenta dall'inizio
    expect(at('scale', 1, 1, 1)).toBe(0);
  });

  it('ogni richiesta ha un indizio, ogni domanda una frase per l’errore', () => {
    for (const l of LEVELS) {
      if (l.kind === 'build') expect(l.starRound.length).toBe(l.stars.length);
      const rounds = l.kind === 'build' ? l.rounds : l.kind === 'explore' && l.use ? [l.use] : [];
      for (const r of rounds) {
        expect(r.star).toBeLessThan(l.stars.length);
        if (r.want) expect(r.hint, r.intro).toBeTruthy();
        for (const q of r.quiz ?? []) {
          if (q.do === 'touch' || q.do === 'cards') expect(q.wrong, q.text).toBeTruthy();
          if (q.do === 'touch' || q.do === 'cut') expect(q.levers, q.text).toBeTruthy();
        }
      }
    }
    expect(CHAPTERS.map((c) => c.from)).toEqual([0, ...CHAPTERS.slice(0, -1).map((c) => c.to)]);
    expect(CHAPTERS.at(-1)!.to).toBe(LEVELS.length);
  });
});

describe('niente si perde e niente si spreca', () => {
  it('chi torna dopo un po’ può ricominciare il livello dalla prima prova', () => {
    const g = game(), i = levelIndex('scale');
    g.save.stars.scale = [1, 1, 0];
    g.start(i, g.resume(i));
    expect([g.round, ids(g).includes('first'), ids(g).includes('restart')]).toEqual([1, true, false]);
    g.connect('A', 'p1:0');
    expect([ids(g).includes('first'), ids(g).includes('restart')]).toEqual([false, true]); // c'è qualcosa da cancellare
    g.act('restart');
    g.act('first');
    expect([g.round, g.wires.length, g.save.stars.scale]).toEqual([0, 7, [1, 1, 0]]);
    // dal menu si ricomincia sempre, e nelle altre prove non resta niente di quello che c'era
    g.start(i, 1);
    g.connect('A', 'p1:0');
    g.restartLevel();
    expect(g.round).toBe(0);
    g.start(i, 1);
    expect(g.wires).toEqual([]);
  });
  it('ricominciare «Uno più uno» svuota il banco, ma la macchina si può riavere', () => {
    const g = game();
    g.start(levelIndex('somma'));
    g.place('AND');
    g.restartLevel();
    expect(g.parts).toEqual([]);
    g.undo();
    expect(g.parts).toHaveLength(1);
  });
  it('«Ricomincia» si annulla, e chi torna al livello ritrova la macchina', () => {
    const g = game();
    g.start(levelIndex('inventa'));
    g.place('AND');
    g.connect('A', 'p1:0');
    g.act('restart');
    expect([g.parts.length, g.canUndo]).toEqual([0, true]);
    g.undo();
    expect([g.parts.length, g.wires.length]).toEqual([1, 1]);
    g.leave();
    g.start(levelIndex('or'));
    g.start(levelIndex('inventa'));
    expect([g.parts.length, g.wires.length, g.canUndo]).toEqual([1, 1, false]);
  });
  it('l’indizio resta finché serve', async () => {
    const g = game();
    g.start(levelIndex('oggetti'));
    g.place('AND');
    g.act('test');
    await tick(g);
    g.flip(0);
    expect(ids(g)).toContain('hint');
    g.act('hint');
    g.place('OR');
    expect(ids(g)).toContain('hint');
    g.act('test');
    await tick(g);
    expect([g.phase, ids(g).includes('hint')]).toEqual(['ok', false]);
  });
  it('senza fili alla lampada non si collauda', () => {
    const g = game();
    g.start(levelIndex('inventa'));
    g.act('test');
    expect([g.busy, g.message]).toEqual([false, 'Il banco è ancora vuoto. Prendi un pezzo dalla cassetta.']);
    g.place('AND');
    g.act('test');
    expect([g.busy, g.message]).toEqual([false, 'Nessun filo arriva all’antifurto. Porta un filo fin lì.']);
  });
  it('un tocco durante il collaudo lo fa finire prima', async () => {
    const g = game();
    g.pace = 150;
    g.start(levelIndex('oggetti'));
    g.place('OR');
    g.act('test');
    g.act('test');
    await new Promise((r) => setTimeout(r, 200)); // con calma ci vorrebbero 600 ms
    expect(g.phase).toBe('ok');
  });
  it('la quinta stella: quattro macchine con il primo pezzo', async () => {
    const play = async (tries: Gate[][]) => {
      const g = game();
      for (const [r, list] of tries.entries()) {
        g.start(levelIndex('oggetti'), r);
        for (const t of list) {
          g.place(t);
          g.act('test');
          await tick(g);
        }
      }
      return g.stars('oggetti');
    };
    expect(await play([['OR'], ['NAND'], ['NOT'], ['AND']])).toEqual([true, true, true, true, true]);
    expect(await play([['OR'], ['AND', 'NAND'], ['NOT'], ['AND']])).toEqual([true, true, true, true, false]);
  });
  it('prima che una domanda sposti le leve si guarda l’ultima prova', () => {
    const g = game();
    g.start(levelIndex('scale'));
    for (const r of [[1, 1], [0, 1], [1, 0]] as const) g.setRow([...r]);
    expect([g.phase, g.levers, ids(g)]).toEqual(['quiz', [1, 0], ['question']]);
    g.act('question');
    expect([g.question, g.levers, g.solved]).toEqual([0, [1, 1], false]);
  });
});

describe('avanti da solo', () => {
  afterEach(() => void vi.useRealTimers());
  it('a quaderno pieno si passa da soli alla domanda, con due passaggi in meno', () => {
    vi.useFakeTimers();
    const g = new Game(false);
    g.start(levelIndex('and'));
    fillAll(g);
    expect(g.actions[0]).toMatchObject({ id: 'close', wait: expect.any(Number) });
    vi.advanceTimersByTime(g.actions[0].wait!);
    expect([g.phase, g.asking]).toEqual(['ask', true]);
    expect(g.message).toContain('si chiama AND');
  });
  const answered = () => {
    vi.useFakeTimers();
    const g = new Game(false);
    g.start(levelIndex('travestito'));
    fillAll(g);
    g.flip(0);
    g.flip(0);
    return g;
  };
  it('dopo una risposta giusta passa alla prossima', () => {
    const g = answered();
    const { id, wait } = g.actions[0];
    expect(id).toBe('question');
    vi.advanceTimersByTime(wait! - 1);
    expect(g.question).toBe(0);
    vi.advanceTimersByTime(1);
    expect([g.question, g.auto]).toEqual([1, null]);
  });
  it('chi muove le leve resta, e il pulsante aspetta', () => {
    const g = answered();
    g.flip(0);
    vi.advanceTimersByTime(60000);
    expect([g.question, g.actions[0].id, g.actions[0].wait]).toEqual([0, 'question', undefined]);
  });
  it('uscendo dal livello si ferma tutto', () => {
    const g = answered();
    g.leave();
    vi.advanceTimersByTime(60000);
    expect([g.screen, g.question]).toEqual(['map', 0]);
  });
});

describe('salvataggio', () => {
  it('nessuna stella si perde passando alla nuova versione', () => {
    const old = { ...emptySave(), v: undefined, stars: { and: [1, 1, 0], manca: [1, 1, 0, 1], somma: [1, 0, 1], mistero: [1, 0, 0] } } as never;
    const now = migrate(old);
    expect(now.stars).toEqual({ and: [1, 1, 0, 1], not: [0, 0, 0, 1], nand: [0, 0, 0, 1], somma: [1, 1, 0, 1], mistero: [1, 0, 0] });
    expect(migrate(now)).toEqual(now);
  });
  it('«Le due uguali» diventa un livello, e chi l’aveva fatta ha già la stella', () => {
    const v2 = (inventa: number[]) => migrate({ ...emptySave(), v: 2, stars: { and: [1, 1], inventa } }).stars;
    expect(v2([1, 0, 1])).toEqual({ and: [1, 1], inventa: [1, 0], uguali: [1] });
    expect(v2([1, 1, 0])).toEqual({ and: [1, 1], inventa: [1, 1] });
  });
  it('due schede aperte non si cancellano le stelle, e una macchina rovinata non blocca il gioco', () => {
    expect(allStars({ and: [1, 0, 1], or: [1] }, { and: [0, 1], not: [1, 0] })).toEqual({ and: [1, 1, 1], or: [1], not: [1, 0] });
    const box = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => box.set(k, v) });
    writeSave({ ...emptySave(), stars: { and: [1, 0] } });
    writeSave({ ...emptySave(), stars: { or: [1] }, bench: { parts: [{ id: 'p1', type: 'BOH', x: 0, y: 0 }], wires: [] } as never });
    expect(loadSave()).toMatchObject({ stars: { and: [1, 0], or: [1] }, bench: { parts: [], wires: [] } });
    vi.unstubAllGlobals();
  });
});
