import { describe, expect, it } from 'vitest';
import { cellsOf, instant, isOutput, outsOf, partOf, simulate, type Bit, type Circuit, type Machine, type Piece, type State } from '../src/game/circuit';
import { Game, LEVELS, levelIndex, type GameEvent } from '../src/game/game.svelte';
import { judge } from '../src/game/judge';
import { CHAPTERS, type Round } from '../src/game/levels';

const start = (id: string, round = 0, random = () => 0.5) => {
  const g = new Game(false, random);
  g.pace = 0;
  g.autoplay = false;
  g.start(levelIndex(id), round);
  return g;
};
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
const beats = (g: Game, n: number) => Array.from({ length: n }, () => (g.beat(), g.view.lamps.map((l) => l.value).join('')));
const number = (g: Game) => g.view.lamps.reduce((n, l) => 2 * n + l.value!, 0);
const lamp = (g: Game) => g.view.lamps[0].value;
const roundOf = (id: string, n = 0) => (LEVELS[levelIndex(id)] as { rounds: Round[] }).rounds[n];
const alone = (type: Machine, wires: string, extra: Piece[] = []): Circuit => ({
  parts: [type, ...extra].map((type, i) => ({ id: 'p' + (i + 1), type, x: 0, y: 0 })), wires: wires.split(' ').map((w) => ({ from: w.split('>')[0], to: w.split('>')[1] })),
});
/** Una fila di mosse, partendo dalla macchina appena accesa: le uscite del primo pezzo dopo ognuna. */
const play = (c: Circuit, moves: Bit[][]) => {
  let s: State = {};
  return moves.map((l) => {
    s = simulate(c, l, s).state;
    return outsOf(c.parts[0]).map((id) => s[id]).join('');
  }).join(' ');
};

// le soluzioni: servono solo ai test
const CLIC = 'A>p2:0 B>p2:1 p2>p4:0 A>p1:0 p1>p3:0 B>p3:1 p3>p4:1';
const BLINK = 'p2>p1:1 p1>p2:0 p1>L';
const BEDSIDE = 'A>p1:1 p1>p2:0 p2>p1:0';
const GATE = 'p1>L3 p1>p2:0 p2>L2 p2>p3:0 p3>L1';
const DIE = 'A>p1:0 p1>p2:0 p2>L1 p2.d>L2 p2.u>L3';
const SIX = 'p2>p3:0 p2.d>p3:1 p3>p2:1';
const BALLS = 'A>p1:0 p1>p2:0 p2>L p4>p1:1 p4>p3:1';
const DRAWERS = 'A>p5:0 p2>p5:1 A>p6:0 B>p6:1 p5>L3 p6>L4';
const ROOMS = 'A>p2:0 C>p2:1 p2>p4:1 p1>p3:0 C>p3:1 p3>p5:1';
const TUNE = 'p1>p2:0 p2>p3:0 p2.d>p3:1 p2.u>p3:2';

describe('i pezzi che ricordano', () => {
  it('RICORDO: la matita scrive, la gomma cancella e vince', () => {
    expect(play(alone('RICORDO', 'A>p1:0 B>p1:1'), [[0, 0], [1, 0], [0, 0], [0, 1], [0, 0], [1, 1], [1, 0]])).toBe('0 1 1 0 0 0 1');
  });
  it('FOTO copia quando si lascia lo scatto, e non prima', () => {
    expect(play(alone('FOTO', 'A>p1:0 B>p1:1'), [[1, 0], [1, 1], [1, 0], [0, 0], [0, 1], [1, 1], [0, 1], [0, 0]])).toBe('0 0 1 1 1 1 1 0');
  });
  it('CAMBIA cambia a ogni colpo; CONTA arriva a 7, ricomincia, e la gomma lo azzera', () => {
    const taps = (n: number) => Array.from({ length: n }, () => [[1], [0]] as Bit[][]).flat();
    expect(play(alone('CAMBIA', 'A>p1:0'), taps(3))).toBe('0 1 1 0 0 1');
    const c = alone('CONTA', 'A>p1:0 B>p1:1');
    expect(play(c, taps(9)).split(' ').filter((_, i) => i % 2).map((x) => parseInt(x, 2))).toEqual([1, 2, 3, 4, 5, 6, 7, 0, 1]);
    expect(play(c, [[1, 0], [0, 0], [1, 0], [0, 0], [0, 1], [0, 0], [1, 0], [0, 0]])).toBe('000 001 001 010 000 000 000 001');
  });
  it('OROLOGIO batte solo finché riceve 1', () => {
    const c = alone('OROLOGIO', 'A>p1:0');
    let s = simulate(c, [0]).state;
    const seen = ([1, 1, 1, 1, 0, 0] as Bit[]).map((a) => (s = simulate(c, [a], s, true).state).p1);
    expect(seen).toEqual([1, 0, 1, 0, 0, 0]);
  });
  it('MEMORIA scrive nel posto scelto e non tocca gli altri; quello che esce è il posto che si guarda', () => {
    const c = alone('MEMORIA', 'A>p1:0 B>p1:1 C>p1:2 D>p1:3');
    let s: State = {};
    const go = (...l: Bit[]) => (s = simulate(c, l, s).state).p1 + ':' + cellsOf('p1', s).join('');
    expect([go(1, 0, 1, 0), go(1, 0, 1, 1), go(1, 0, 1, 0), go(0, 1, 1, 0), go(0, 1, 1, 1), go(0, 1, 1, 0), go(1, 0, 0, 1)]).toEqual(['0:0000', '0:0000', '1:0010', '0:0010', '0:0010', '1:0110', '1:0110']);
    expect(go(1, 0, 0, 0)).toBe('0:0100'); // si scrive quando si lascia, come con FOTO
  });
  it('l’ordine dei pezzi sul banco non cambia il risultato', () => {
    const parts = [['p1', 'RICORDO'], ['p2', 'OROLOGIO'], ['p3', 'CONTA'], ['p4', 'AND']].map(([id, type]) => ({ id, type: type as Piece, x: 0, y: 0 }));
    const wires = (BALLS + ' p2>p3:0 p3.d>p4:0 p3.u>p4:1').split(' ').map((w) => ({ from: w.split('>')[0], to: w.split('>')[1] }));
    const run = (list: typeof parts) => {
      let s: State = simulate({ parts: list, wires }, [0]).state, film = '';
      for (const [a, beat] of [[1, 0], [0, 0], ...Array(12).fill([0, 1])] as [Bit, number][]) {
        s = simulate({ parts: list, wires }, [a], s, !!beat).state;
        film += s.p2;
      }
      return film;
    };
    const all = (list: typeof parts): (typeof parts)[] => (list.length < 2 ? [list] : list.flatMap((p, i) => all(list.filter((_, k) => k !== i)).map((r) => [p, ...r])));
    expect(new Set(all(parts).map(run))).toEqual(new Set(['00101010000000']));
  });
  it('appena si accende la macchina nessuno conta niente, nemmeno con dei NOT in mezzo', () => {
    const c = alone('CAMBIA', 'A>p2:0 p2>p3:0 p3>p1:0', ['NOT', 'NOT']);
    expect(simulate(c, [0]).state.p1).toBe(0);
  });
  it('i morsetti delle tre uscite si riconoscono', () => {
    expect([outsOf({ id: 'p2', type: 'CONTA' }), isOutput('p2.d'), partOf('p2.d'), isOutput('p2:0')]).toEqual([['p2', 'p2.d', 'p2.u'], true, 'p2', false]);
  });
});

describe('ogni macchina nuova si può costruire, e senza i fili giusti non passa', () => {
  const solved: [string, number, string, string][] = [
    ['foto', 0, 'A>p1:0 B>p1:1 p1>L', 'p1>L'], ['foto', 1, CLIC, 'p3>p4:1'], ['freccia', 0, BLINK, 'p2>p1:1'], ['comodino', 0, BEDSIDE, 'p2>p1:0'], ['tornello', 0, GATE, 'p2>p3:0'],
    ['dadoluce', 0, DIE, 'p1>p2:0'], ['dadoluce', 1, SIX, 'p3>p2:1'], ['biglie', 0, BALLS, 'p4>p3:1'], ['cassetti', 0, DRAWERS, 'p2>p5:1'], ['finestre', 0, ROOMS, 'p1>p3:0'], ['carillon', 0, TUNE, 'p2.u>p3:2'],
  ];
  for (const [id, round, wires, last] of solved)
    it(`${id} ${round + 1}`, async () => {
      const g = start(id, round);
      wire(g, wires);
      g.disconnect(last);
      expect(await test(g)).toBe(false);
      expect(g.message).not.toContain('undefined');
      wire(g, last);
      expect(await test(g), g.message).toBe(true);
      expect(g.stars(id)[round]).toBe(true);
      expect(g.strips.every((s) => s.right)).toBe(true);
    });
});

describe('che cosa dice il gioco quando non va', () => {
  const says = async (id: string, round: number, wires: string) => {
    const g = start(id, round);
    wire(g, wires);
    expect(await test(g)).toBe(false);
    return g.message;
  };
  it('la freccia', async () => {
    expect(await says('freccia', 0, 'p1>L')).toBe('«Chi guida alza la leva»: qui la freccia resta spenta. Deve lampeggiare. Cambia qualcosa e riprova.');
    expect(await says('freccia', 0, 'p2>p1:1 p1>p2:0 p2>L')).toContain('«L’auto va dritta»: qui la freccia fa 1. Deve fare 0.');
    expect(await says('freccia', 0, 'p2>p2:0 p2>L')).toContain('qui la freccia lampeggia. Deve restare spenta.');
  });
  it('il tornello e il dado', async () => {
    expect(await says('tornello', 0, 'p1>L3 A>p2:0 p2>L2 p2>p3:0 p3>L1')).toContain('«Passa il primo visitatore»: qui il cartello dice 3. Deve dire 1.');
    expect(await says('dadoluce', 0, 'A>p1:0 p1>p2:0 p2>L3 p2.d>L2 p2.u>L1')).toContain('dopo lo 0 arriva il 4. Deve arrivare l’1.');
    expect(await says('dadoluce', 0, 'A>p2:0 p2>L1 p2.d>L2 p2.u>L3')).toContain('qui il dado sta fermo sullo 0.');
    expect(await says('dadoluce', 1, 'p2>p3:0 p2.u>p3:1 p3>p2:1')).toContain('dopo il 4 arriva lo 0. Deve arrivare il 5.');
  });
  it('le biglie e il carillon', async () => {
    expect(await says('biglie', 0, 'A>p1:0 p1>p2:0 p2>L')).toContain('scendono 7 biglie. Devono essere 3.');
    expect(await says('biglie', 0, 'A>p2:0 p2>L')).toMatch(/non scende nessuna biglia|scende una biglia sola/);
    expect(await says('biglie', 0, BALLS.replace(' p4>p3:1', ''))).toContain('«Premi un’altra volta»');
    expect(await says('carillon', 0, 'p1>p2:0 p2>p3:2 p2.d>p3:1 p2.u>p3:0')).toContain('le note escono in disordine');
    expect(await says('carillon', 0, 'p2>p3:0 p2.d>p3:1 p2.u>p3:2')).toContain('la musica resta ferma al primo cassetto');
  });
  it('chi ci arriva per una scorciatoia non passa, e legge che cosa non va', async () => {
    // la foto che compare solo quando si lascia lo scatto
    expect(await says('foto', 1, 'A>p2:0 B>p2:1 p2>p4:0 B>p4:1')).toContain('«Premi lo scatto»: finché premi, la foto fa 0. Deve fare 1.');
    // il dado con il puntino mosso dall'orologio: corre in fila, ma i numeri dispari non escono mai
    expect(await says('dadoluce', 0, 'A>p1:0 p1>p2:0 p2.d>L1 p2.u>L2 p1>L3')).toContain('può fermarsi solo sui numeri pari');
    // tre biglie per colpo, ma non si ferma mai
    expect(await says('biglie', 0, 'A>p1:0 p1>p2:0 p2>p4:0 p3>p4:1 p4>L')).toMatch(/«Aspetta un po’»: (scende un’altra biglia|scendono altre \d biglie)\. Senza un colpo non deve scendere niente\./);
    // la melodia ha due metà uguali: aprendo due volte i primi quattro cassetti le note escono giuste lo stesso
    expect(await says('carillon', 0, 'p1>p2:0 p2.d>p3:1 p2.u>p3:2')).toContain('qualche cassetto non si apre mai');
  });
  it('una macchina che si trova giusta per caso non passa', () => {
    const rules = { num: (o: number | null) => o, due: 0, before: 0, who: 'la luce' };
    expect(judge({ says: '', levers: [0], want: [0], beats: 6 }, [0, 1, 0, 1, 0, 1, 0], rules).ok).toBe(false);
    expect(judge({ says: '', levers: [0], want: [0], beats: 6 }, [1, 1, 0, 0, 0, 0, 0], rules).ok).toBe(true);
  });
});

describe('i pulsanti', () => {
  it('restano giù finché non si lasciano; un tocco solo è un colpo intero', () => {
    const g = start('comodino');
    wire(g, BEDSIDE);
    const events: GameEvent[] = [];
    g.on((e) => events.push(e));
    g.press(0);
    expect([g.levers, lamp(g), g.view.levers[0].button]).toEqual([[1], 0, true]);
    g.release(0);
    expect([g.levers, lamp(g)]).toEqual([[0], 1]);
    g.flip(0);
    expect([g.levers, lamp(g), events]).toEqual([[0], 0, ['lever', 'lever']]);
  });
  it('un tocco velocissimo si vede lo stesso', async () => {
    const g = start('tornello');
    g.pace = 100;
    wire(g, GATE);
    g.press(0);
    g.release(0);
    expect(g.levers).toEqual([1]);
    await new Promise((r) => setTimeout(r, 90));
    expect([g.levers, number(g)]).toEqual([[0], 1]);
  });
  it('chi batte veloce non perde nessun colpo', async () => {
    const g = start('tornello');
    g.pace = 1000; // un colpo solo resterebbe giù per 300 millisecondi
    wire(g, GATE);
    for (let i = 0; i < 6; i++) {
      g.press(0);
      g.release(0);
    }
    expect([g.levers, number(g)]).toEqual([[1], 5]);
    await new Promise((r) => setTimeout(r, 360));
    expect([g.levers, number(g)]).toEqual([[0], 6]);
  });
  it('una leva normale risponde al dito come sempre, e lasciarla non fa niente', () => {
    const g = start('foto', 1);
    g.press(0);
    g.release(0);
    expect(g.levers).toEqual([1, 0]);
  });
});

describe('il tempo passa da solo', () => {
  it('la freccia: la contraddizione fa il giro, un pezzo per battito', () => {
    const g = start('freccia');
    wire(g, BLINK);
    expect(new Set(beats(g, 6))).toEqual(new Set(['0']));
    g.flip(0);
    expect(beats(g, 8).join('')).toBe('11001100');
    g.flip(0);
    expect(beats(g, 8).slice(4).join('')).toBe('0000');
  });
  it('il dado corre finché si tiene premuto, poi resta dov’è', () => {
    const g = start('dadoluce');
    wire(g, DIE);
    g.press(0);
    for (let i = 0; i < 9; i++) g.beat();
    g.release(0);
    const n = number(g);
    expect(n).toBeGreaterThan(3);
    beats(g, 9);
    expect(number(g)).toBe(n);
  });
  it('chi cambia un filo riparte da zero', () => {
    const g = start('tornello');
    wire(g, GATE);
    for (let i = 0; i < 5; i++) g.flip(0);
    expect(number(g)).toBe(5);
    g.disconnect('p3>L1');
    expect(number(g)).toBe(0);
  });
  it('le biglie si contano da un colpo all’altro', () => {
    const g = start('biglie');
    wire(g, BALLS);
    g.flip(0);
    beats(g, 5);
    expect(g.view.count).toBe(3);
    beats(g, 9);
    expect(g.view.count).toBe(3);
    g.flip(0);
    expect(g.view.count).toBe(0);
    beats(g, 9);
    expect(g.view.count).toBe(3);
  });
  it('fuori dal livello l’orologio si ferma, e dove il tempo non passa un battito non fa niente', async () => {
    const g = new Game(false);
    g.start(levelIndex('freccia'));
    g.comic = false;
    wire(g, BLINK);
    g.flip(0);
    await new Promise((r) => setTimeout(r, 600));
    expect(lamp(g)).toBe(1);
    g.leave();
    const s = lamp(g);
    await new Promise((r) => setTimeout(r, 900));
    expect(lamp(g)).toBe(s);
    const h = start('museo');
    h.beat();
    expect(lamp(h)).toBe(0);
  });
  it('un istante guarda tutti i pezzi insieme', () => {
    const c = alone('CAMBIA', 'p2>p1:0 p3>p2:0 p2>p3:0', ['NOT', 'NOT']);
    expect(instant(c, [0], { p2: 0, p3: 0 })).toMatchObject({ p2: 1, p3: 1 });
  });
});

describe('le quattro finestre', () => {
  it('si scrive una finestra alla volta, e il quaderno mostra che cosa ricorda ognuna', () => {
    const g = start('finestre', 1);
    expect([g.phase, g.sheet, g.columns.map((c) => c.id), g.rows.length]).toEqual(['quiz', 'table', ['A', 'B', 'out'], 4]);
    const col = (id: string) => g.rows.map((r) => g.cell(g.columns.find((c) => c.id === id)!, r)).join('');
    expect(col('out')).toBe('0000');
    g.setRow([1, 1]); // una riga del quaderno sceglie la finestra, e lascia stare luce e pulsante
    g.flip(2);
    expect(g.levers).toEqual([1, 1, 1, 0]);
    g.flip(3);
    expect([g.solved, col('out'), g.view.cells]).toEqual([true, '0001', [0, 0, 0, 1]]);
    g.act('question');
    g.setRow([0, 0]);
    g.flip(3);
    g.act('question');
    expect(col('out')).toBe('1001');
    g.setRow([1, 1, 0]);
    g.flip(3);
    g.act('question');
    expect([g.phase, g.stars('finestre')]).toEqual(['ok', [false, true, false]]);
  });
  it('il disegno da copiare sta nel quaderno; quando invece bisogna trovare la finestra, il quaderno non dice quale', () => {
    const g = start('finestre', 2), want = g.columns.find((c) => c.id === 'want')!;
    expect(g.rows.map((r) => g.cell(want, r)).join('')).toBe('1001');
    g.setRow([0, 0, 1]);
    g.flip(3);
    expect([g.solved, g.message]).toEqual([false, 'Questa finestra è giusta. Guarda le altre nel quaderno.']);
    g.setRow([1, 1, 1]);
    g.flip(3);
    expect(g.solved).toBe(true);
  });
  it('chi scrive nella finestra sbagliata sa che cosa è successo, e come si rimedia', () => {
    const g = start('finestre', 1), write = (...l: Bit[]) => {
      g.setRow(l);
      g.press(3);
      expect(g.bubble).toBe(null);
      g.release(3);
      return g.message;
    };
    expect(write(0, 1, 0)).toBe('Hai scritto buio nella finestra in basso a destra, ma lo era già. Scegli la finestra con A e B, e la luce con C.');
    expect(write(1, 1, 0)).toBe('La finestra in alto a destra è ancora buia. Alza C e premi D.');
    expect(write(0, 0, 1)).toBe('La finestra in basso a sinistra non doveva accendersi. Abbassa C e premi D.');
    // anche accendendo quella giusta la domanda resta aperta: bisogna dire perché
    expect(write(1, 1, 1)).toBe('Questa è giusta. Ma la finestra in basso a sinistra non doveva accendersi. Sceglila con A e B, abbassa C e premi D.');
    expect(g.solved).toBe(false);
    write(0, 0, 0);
    expect(g.solved).toBe(true);
    g.act('question');
    write(0, 1, 1);
    expect(write(0, 1, 0)).toBe('La finestra in basso a destra adesso è a posto.');
    expect(write(1, 1, 0)).toBe('La finestra in alto a destra doveva restare accesa. Alza C e premi D.');
  });
  it('i disegni da copiare non sono mai già fatti', () => {
    for (const r of [1, 2]) {
      let was = '0000';
      for (const q of roundOf('finestre', r).quiz!) {
        if (q.do !== 'store') throw new Error();
        expect(q.cells.join('')).not.toBe(was);
        was = q.cells.join('');
      }
    }
  });
});

describe('il carillon', () => {
  it('suona «Fra Martino», e ogni cassetto suona la sua nota', () => {
    const g = start('carillon');
    wire(g, TUNE);
    g.flip(0);
    const heard = Array.from({ length: 8 }, () => {
      const now = [g.view.step, g.view.lamps.map((l) => l.value).join('')];
      beats(g, 2);
      return now;
    });
    expect(heard).toEqual([[0, '100'], [1, '010'], [2, '001'], [3, '100'], [4, '100'], [5, '010'], [6, '001'], [7, '100']]);
  });
  it('la propria musica: quattro cassetti pieni e un giro intero, e si ritrova la volta dopo', () => {
    const g = start('carillon', 1), events: GameEvent[] = [];
    g.on((e) => events.push(e));
    expect([g.sheet, g.turn?.kind, g.actions]).toEqual(['tune', 'tray', []]);
    g.setNote(0, 4);
    g.setNote(2, 2);
    g.setNote(4, 1);
    g.flip(0);
    beats(g, 40);
    expect(g.phase).toBe('try'); // tre cassetti sono pochi
    g.setNote(6, 1);
    g.setNote(6, 4);
    g.setNote(6, 1);
    g.flip(0);
    g.beat();
    expect(g.turn).toEqual({ kind: 'levers', at: ['A'] });
    g.flip(0);
    beats(g, 12);
    expect(g.phase).toBe('try');
    beats(g, 6);
    expect([g.phase, g.stars('carillon')[1], events.at(-1)]).toEqual(['ok', true, 'chapter']);
    expect([g.save.tune, events.filter((e) => e === 'do' || e === 're' || e === 'mi')]).toEqual([[4, 0, 2, 0, 1, 0, 4, 0], ['do', 're', 'mi', 'mi', 'do']]);
    g.setNote(1, 2); // anche a lavoro finito si continua a comporre
    expect(g.drawers![1]).toBe(2);
    g.start(g.cur, 1);
    expect(g.drawers).toEqual([4, 2, 2, 0, 1, 0, 4, 0]);
  });
  it('a «Fra Martino» non si cambiano le note', () => {
    const g = start('carillon');
    g.setNote(0, 1);
    expect(g.drawers![0]).toBe(4);
  });
});

it('tre capitoli in fondo, cinquantasei livelli e centoquindici stelle', () => {
  expect(CHAPTERS.slice(-3).map((c) => [c.name, LEVELS.slice(c.from, c.to).map((l) => l.id)])).toEqual([
    ['La macchina che ricorda', ['indietro', 'museo', 'fermata', 'primo', 'foto']],
    ['Il tempo', ['freccia', 'comodino', 'pecore', 'tornello', 'dadoluce', 'asciugamani', 'biglie']],
    ['La macchina che obbedisce', ['cassetti', 'diario', 'finestre', 'carillon']],
  ]);
  expect([LEVELS.length, CHAPTERS.at(-1)!.to, LEVELS.reduce((n, l) => n + l.stars.length, 0)]).toEqual([56, 56, 115]);
});
