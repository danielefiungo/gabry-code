import { describe, expect, it } from 'vitest';
import { ROWS, allWired, currents, outputs, simulate, type Bit, type Circuit, type Gate, type Piece } from '../src/game/circuit';
import { Game, LEVELS, levelIndex, type GameEvent } from '../src/game/game.svelte';
import { TRICKS } from '../src/game/levels';

/** "P>p1:0 A>p1:1 p1>L" */
const circuit = (parts: (Piece | [Piece, 'turned'])[], wires: string, more: Partial<Circuit> = {}): Circuit => ({
  parts: parts.map((p, i) => ({ id: 'p' + (i + 1), type: Array.isArray(p) ? p[0] : p, x: 0, y: 0, turned: Array.isArray(p) })),
  wires: wires.split(' ').map((w) => ({ from: w.split('>')[0], to: w.split('>')[1] })),
  ...more,
});
const table = (c: Circuit, lamps = ['L'], n: 1 | 2 = 2) => ROWS[n].map((r) => outputs(c, r, lamps)?.join('') ?? '?').join(' ');

describe('componenti', () => {
  it('il diodo fa passare la corrente in un verso solo', () => {
    expect(table(circuit(['DIODO'], 'A>p1:0 p1>L'), ['L'], 1)).toBe('0 1');
    expect(table(circuit([['DIODO', 'turned']], 'A>p1:0 p1>L'), ['L'], 1)).toBe('0 0');
  });
  it('con i transistor si rifanno le porte logiche', () => {
    expect(table(circuit(['NPN', 'NPN'], 'P>p1:0 A>p1:1 p1>p2:0 B>p2:1 p2>L'))).toBe('0 0 0 1');
    const roads = 'P>p1:0 P>p2:0 A>p1:1 B>p2:1 p1>L p2>L';
    expect(table(circuit(['NPN', 'NPN'], roads))).toBe('0 1 1 1');
    expect(table(circuit(['PNP', 'PNP'], roads))).toBe('1 1 1 0');
    expect(table(circuit(['PNP'], 'P>p1:0 A>p1:1 p1>L'), ['L'], 1)).toBe('1 0');
  });
  it('dove due fili si incontrano la corrente torna indietro, se non c’è un diodo', () => {
    const wires = 'A>L1 A>p1:0 p1>L B>p2:0 p2>L B>L2';
    expect(table(circuit(['FILO', 'FILO'], wires), ['L1', 'L', 'L2'])).toBe('000 111 111 111');
    expect(table(circuit(['DIODO', 'DIODO'], wires), ['L1', 'L', 'L2'])).toBe('000 011 110 111');
    const c = circuit(['FILO', 'FILO'], wires), back = currents(c, [1, 0]).wires;
    expect(c.wires.filter((_, i) => back[i].back).map((w) => w.from + '>' + w.to)).toEqual(['B>p2:0', 'p2>L']);
    expect(currents(c, [1, 1]).wires.some((w) => w.back)).toBe(false);
  });
  it('un LED si accende solo se la corrente lo attraversa fino in fondo', () => {
    const row = (...parts: (Piece | [Piece, 'turned'])[]) => [...currents(circuit(parts, 'A>p1:0 p1>p2:0 p2>L'), [1, 0]).parts];
    expect(row('LED', 'LED').sort()).toEqual(['p1', 'p2']);
    expect(row('LED', ['LED', 'turned'])).toEqual([]);
  });
  it('il filo di un ponte aperto resta spento anche se la lampada è accesa', () => {
    const c = circuit(['NPN', 'NPN'], 'P>p1:0 P>p2:0 A>p1:1 B>p2:1 p1>L p2>L');
    const v = currents(c, [0, 1]).wires;
    expect(c.wires.map((w, i) => `${w.from}>${w.to}=${v[i].value}`)).toEqual(['P>p1:0=1', 'P>p2:0=1', 'A>p1:1=0', 'B>p2:1=1', 'p1>L=0', 'p2>L=1']);
  });
  it('la corrente piccola comanda un transistor ma non accende niente', () => {
    expect(table(circuit(['NPN'], 'A>L', { weak: true }), ['L'], 1)).toBe('0 0');
    expect(table(circuit(['NPN'], 'A>p1:0 A>p1:1 p1>L', { weak: true }), ['L'], 1)).toBe('0 0');
    expect(table(circuit(['NPN'], 'P>p1:0 A>p1:1 p1>L', { weak: true }), ['L'], 1)).toBe('0 1');
  });
  it('un transistor che si comanda da solo non si decide', () => {
    expect(outputs(circuit(['PNP'], 'P>p1:0 p1>p1:1 p1>L'), [0], ['L'])).toBeNull();
  });
  it('un pezzo guasto non cambia mai', () => {
    const c = circuit(['NAND'], 'A>p1:0 B>p1:1 p1>L');
    c.parts[0].stuck = 1;
    expect(table(c)).toBe('1 1 1 1');
    expect(simulate(c, [1, 1]).stable).toBe(true);
  });
  it('riconosce i morsetti senza filo', () => {
    expect(allWired(circuit(['NPN'], 'P>p1:0 p1>L'))).toBe(false);
    expect(allWired(circuit(['NPN'], 'P>p1:0 A>p1:1 p1>L'))).toBe(true);
  });
});

const game = (random?: () => number) => {
  const g = new Game(false, random);
  g.pace = 0;
  g.autoplay = false;
  return g;
};
/** Aspetta la fine della prova in corso, anche se il computer è lento. */
const tick = async (g: Game) => {
  do await new Promise((r) => setTimeout(r, 20));
  while (g.busy);
};
const wire = (g: Game, list: string) => list.split(' ').forEach((w) => g.connect(...(w.split('>') as [string, string])));
const at = (g: Game, id: string, round = 0) => {
  g.start(levelIndex(id), round);
  return g;
};
const test = async (g: Game) => {
  g.act('test');
  await tick(g);
  return g.phase === 'ok';
};
const lit = (g: Game, on = 1) => g.cards.flatMap((c, i) => (g.result(c.levers) === on ? [i] : []));
const ids = (g: Game) => g.actions.map((a) => a.id);

describe('dentro le scatole', () => {
  it('diodo: si gira toccandolo, e il quaderno mostra la freccia', () => {
    const g = at(game(), 'diodo');
    expect([g.view.levers.length, g.view.scene, g.view.parts[0].turned]).toEqual([1, 'bridges', true]);
    expect(g.columns.map((c) => [c.head, !!c.arrow])).toEqual([['A', false], ['freccia', true], ['lampada', false]]);
    g.flip(0);
    expect(g.view.lamps[0].value).toBe(0);
    g.tapPart('p1');
    expect([g.view.lamps[0].value, g.view.parts[0].turned]).toEqual([1, false]);
    g.flip(0);
    g.setRow([0, 0]);
    expect(g.phase).toBe('full');
    g.act('close');
    expect([g.view.scene, g.view.parts[0].type]).toEqual(['bench', 'DIODO']);
    expect(g.message).toBe('Questo pezzo si chiama DIODO.'); // il nome, e subito la domanda
    expect(g.cards.map((c) => c.levers.join('')).sort()).toEqual(['10', '11']); // si chiede solo della freccia
    expect([g.levers, g.view.lamps[0].value]).toEqual([[0, 0], null]);
    g.setRow([1, 1]);
    expect(g.view.lamps[0].value).toBeNull(); // girare e alzare non svela la risposta
    g.choose(lit(g)[0]);
    expect(g.stars('diodo')).toEqual([true, true, true, false]);
    expect(g.message).toContain('Il diodo adesso è tuo');
  });

  it('citofono: senza diodi si accendono tutte e due le lucine', async () => {
    const g = at(game(), 'diodo', 1);
    g.setRow([1, 0]);
    expect(g.view.lamps.map((l) => l.value)).toEqual([1, 1, 1]);
    expect(await test(g)).toBe(false);
    expect(g.message).toMatch(/«luce [AB]».*fa 1. Deve fare 0/);
    g.place('DIODO');
    g.place('DIODO');
    expect(g.parts.map((p) => !!p.turned)).toEqual([true, false]); // il primo arriva al contrario
    expect(await test(g)).toBe(false);
    g.tapPart('p1');
    expect(await test(g)).toBe(true);
    expect(g.stars('diodo')[3]).toBe(true);
  });
  it('un pezzo trascinato va nel posto più vicino', () => {
    const g = at(game(), 'diodo', 1);
    g.place('DIODO', { x: 0.5, y: 0.8 });
    expect(g.parts.map((p) => p.type)).toEqual(['FILO', 'DIODO']);
  });

  it('LED: la fila si accende girando quello sbagliato; poi il citofono con due pezzi', async () => {
    const g = at(game(), 'led');
    g.setRow([1]);
    expect(g.view.parts.map((p) => p.lit)).toEqual([false, false, false]);
    expect(g.view.wires.map((w) => w.value)).toEqual([1, 1, 0, 0]); // la corrente si ferma al secondo
    g.tapPart('p2');
    expect(g.view.parts.map((p) => p.lit)).toEqual([true, true, true]);
    expect(await test(g)).toBe(true);
    g.act('next');
    wire(g, 'A>p1:0 B>p2:0 p1>L p2>L');
    expect(g.wires.length).toBe(4); // due fili sullo stesso morsetto
    expect(await test(g)).toBe(false);
    g.tapPart('p2');
    g.setRow([1, 0]);
    expect(g.view.parts.map((p) => p.lit)).toEqual([true, false]);
    expect(await test(g)).toBe(true);
    expect(g.stars('led')).toEqual([true, true]);
  });

  it('transistor: livello di scoperta, poi la ventola', async () => {
    const g = at(game(), 'transistor'), events: GameEvent[] = [];
    g.on((e) => events.push(e));
    g.rows.forEach((r) => g.setRow(r));
    g.act('close');
    expect(g.view.parts[0].closed).toBeNull(); // il ponte è coperto
    // si chiede del ponte: a unirlo basta la leva B, anche se la lampada resta spenta
    const pick = (...l: number[]) => g.choose(g.cards.findIndex((c) => c.levers.join() === l.join()));
    pick(1, 0);
    expect([g.view.scene, g.asking]).toEqual(['bridges', true]);
    pick(0, 1);
    expect([g.asking, g.view.lamps[0].value]).toEqual([true, 0]);
    pick(1, 1);
    expect(g.asking).toBe(false);
    expect(events).toContain('earn');
    expect(g.stars('transistor')).toEqual([true, true, false, false]);
    g.act('next');
    wire(g, 'A>L');
    expect(await test(g)).toBe(false);
    expect(g.message).toContain('tutti i suoi morsetti');
    wire(g, 'A>p1:0 A>p1:1 p1>L');
    expect(await test(g)).toBe(false);
    expect(g.message).toContain('troppo piccola');
    g.act('restart');
    wire(g, 'P>p1:0 A>p1:1 p1>L');
    expect(await test(g)).toBe(true);
    expect(g.stars('transistor')[3]).toBe(true);
  });

  it('apri le scatole: AND, OR e NAND di transistor, e la scatola si richiude', async () => {
    const roads = 'P>p1:0 P>p2:0 A>p1:1 B>p2:1 p1>L p2>L';
    for (const [id, round, wires, name] of [['dentro', 0, 'A>p1:1 B>p2:1', 'AND'], ['dentro', 1, roads, 'OR'], ['dispettoso', 1, roads, 'NAND']] as const) {
      const g = at(game(), id, round);
      expect([g.view.battery, g.view.frame]).toEqual([true, name]);
      wire(g, wires);
      expect(await test(g), name).toBe(true);
      const before = g.rows.map((r) => g.result(r));
      g.act('pack');
      expect([g.view.parts.map((p) => p.type), g.view.battery, g.view.frame]).toEqual([[name], false, null]);
      expect(g.rows.map((r) => g.result(r))).toEqual(before);
      g.act('pack');
      expect(g.parts.length).toBe(2);
    }
  });

  it('lampione e semaforo', async () => {
    const g = at(game(), 'dispettoso');
    expect(g.tray).toEqual(['NPN', 'PNP']);
    g.place('NPN');
    expect(await test(g)).toBe(false);
    g.place('PNP');
    expect(await test(g)).toBe(true);
    at(g, 'dispettoso', 2);
    wire(g, 'P>p1:0 P>p2:0 A>p1:1 A>p2:1 p1>L2 p2>L1');
    expect(await test(g)).toBe(false); // luci scambiate
    g.act('restart');
    wire(g, 'P>p1:0 P>p2:0 A>p1:1 A>p2:1 p1>L1 p2>L2');
    expect(await test(g)).toBe(true);
    expect(g.stars('dispettoso')).toEqual([true, false, true]);
    expect(ids(g)).toEqual(['prize']); // la pagina «Nei computer veri»
  });
});

describe('ripara e costruisci', () => {
  it('ogni guasto possibile si può trovare, e solo con le leve che lo fanno vedere', () => {
    const i = levelIndex('guasto'), level = LEVELS[i];
    if (level.kind !== 'build') throw new Error();
    level.rounds.forEach((round, r) =>
      round.faults!.forEach((fault, k) => {
        const g = game(() => (k + 0.5) / round.faults!.length);
        g.start(i, r);
        const bad = 'p' + (fault[0] + 1), broken = g.parts[fault[0]];
        expect(broken.stuck, `${r} ${fault}`).toBe(fault[1]);
        expect(g.rows.some((l) => g.result(l) !== g.wanted(l)), `${r} ${fault}: si vede dalla lampada`).toBe(true);
        let found = 0;
        for (const l of g.rows) {
          if (g.phase === 'ok') break;
          g.setRow(l);
          for (const p of ['p1', 'p2', 'p3']) if (p !== bad && g.parts.some((q) => q.id === p)) g.tapPart(p);
          expect(g.phase).toBe('try'); // un pezzo sano non risulta mai guasto
          g.tapPart(bad);
          found++;
        }
        expect([g.phase, found > 0]).toEqual(['ok', true]);
        expect(g.rows.map((l) => g.result(l))).toEqual(g.rows.map((l) => g.wanted(l))); // riparata
        expect(g.stars('guasto')[3]).toBe(false); // toccati anche pezzi sani
      }),
    );
  });
  it('la stella del primo tocco chiede di non accusare pezzi sani, e i guasti cambiano', () => {
    const g = game(() => 0);
    g.start(levelIndex('guasto'));
    const first = g.parts.findIndex((p) => p.stuck !== undefined) + ':' + g.parts.find((p) => p.stuck !== undefined)!.stuck;
    expect(ids(g)).toEqual([]);
    g.tapPart('p1'); // all'inizio il pezzo rotto sembra sano: a caso non si trova
    expect(g.phase).toBe('try');
    g.setRow([0, 0]); // p1 è fermo su 0: con le leve giù si vede
    g.tapPart('p1');
    expect(g.stars('guasto')).toEqual([true, false, false, true]);
    expect(g.view.parts[0].rev).toBe(1);
    expect(ids(g)).toEqual(['next', 'restart']);
    g.act('restart');
    expect(g.parts.findIndex((p) => p.stuck !== undefined) + ':' + g.parts.find((p) => p.stuck !== undefined)!.stuck).not.toBe(first);
  });

  it('nessun guasto si vede con le leve di partenza', () => {
    const level = LEVELS[levelIndex('guasto')];
    if (level.kind !== 'build') throw new Error();
    level.rounds.forEach((round, r) =>
      round.faults!.forEach((fault, k) => {
        const g = game(() => (k + 0.5) / round.faults!.length);
        g.start(levelIndex('guasto'), r);
        g.tapPart('p' + (fault[0] + 1));
        expect(g.phase, `${r} ${fault}`).toBe('try');
      }),
    );
  });

  const build = (g: Game, parts: Gate[], wires: string) => {
    parts.forEach((p) => g.place(p));
    wire(g, wires);
  };
  it('antifurto, gattaiola e le due uguali', async () => {
    const g = at(game(), 'inventa');
    expect([g.parts.length, g.loose, g.tray]).toEqual([0, true, ['AND', 'OR', 'NOT']]);
    build(g, ['NOT', 'AND'], 'B>p1:0 p1>p2:1 A>p2:0 p2>L');
    expect(await test(g)).toBe(true);
    g.undo();
    expect(g.phase).toBe('ok'); // a macchina finita non si annulla per sbaglio
    at(g, 'inventa', 1);
    build(g, ['NOT', 'OR'], 'B>p1:0 p1>p2:1 A>p2:0 p2>L');
    expect(await test(g)).toBe(true);
    expect(g.stars('inventa')).toEqual([true, true]);
    at(g, 'uguali');
    build(g, ['OR', 'NAND', 'NAND'], 'A>p1:0 B>p1:1 A>p2:0 B>p2:1 p1>p3:0 p2>p3:1 p3>L');
    expect(await test(g)).toBe(true);
    expect(g.stars('uguali')).toEqual([true]);
    expect(g.save.bench.parts.length).toBe(0); // il banco di «Uno più uno» non si tocca
  });
  it('dopo «Uno più uno» si va alle due uguali', async () => {
    const g = at(game(), 'somma');
    build(g, ['AND'], 'A>p1:0 B>p1:1 p1>L2');
    expect(await test(g)).toBe(true);
    g.act('next');
    g.act('clear');
    build(g, ['OR', 'AND', 'NOT', 'AND'], 'A>p1:0 B>p1:1 A>p2:0 B>p2:1 p2>p3:0 p1>p4:0 p3>p4:1 p4>L1 p2>L2');
    expect(await test(g)).toBe(true);
    expect([ids(g), g.task]).toEqual([['prize', 'clear'], 'Fatto! C’è un premio per te: aprilo.']);
    g.act('prize');
    g.goOn();
    expect(g.level.id).toBe('uguali');
  });
});

describe('contenuti', () => {
  it('ogni macchina nuova parte sbagliata, e i trucchi rimandano a stelle che esistono', () => {
    const g = game();
    LEVELS.forEach((l, i) => {
      if (l.kind !== 'build') return;
      l.rounds.forEach((r, k) => {
        if (r.quiz || r.stories || r.compose || !(r.want || r.lamps)) return;
        g.start(i, k);
        expect(g.rows.every((x) => g.result(x) === g.wanted(x)), `${l.id} ${k}`).toBe(false);
        for (const o of r.lamps ?? []) expect(o.want!.length).toBe(g.rows.length);
      });
    });
    for (const t of TRICKS) expect(LEVELS[levelIndex(t.level)].stars[t.star], t.name).toBeTruthy();
  });
  it('gli schemi dei trucchi con i componenti fanno quello che dicono', () => {
    const run = (name: string) => {
      const t = TRICKS.find((t) => t.name === name)!;
      const c = circuit(t.parts.map((p) => p[0]), t.wires.map(([f, to, n]) => `${typeof f === 'number' ? 'p' + (f + 1) : f}>${to === 'L' ? 'L' : `p${to + 1}:${n ?? 0}`}`).join(' '));
      return ROWS[2].map((r: Bit[]) => outputs(c, r, ['L'])![0]).join('');
    };
    expect([run('Dentro un AND'), run('Dentro un OR'), run('Dentro un NAND'), run('Il diodo tra due fili')]).toEqual(['0001', '0111', '1110', '0111']);
    expect([run('La scatola decide'), run('Ogni leva fa due lavori')]).toEqual(['0001', '0110']);
  });
});
