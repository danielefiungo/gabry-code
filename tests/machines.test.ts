import { describe, expect, it } from 'vitest';
import { currents, outputs, type Bit, type Circuit, type Piece } from '../src/game/circuit';
import { Game, LEVELS, levelIndex, type GameEvent } from '../src/game/game.svelte';
import { CHAPTERS } from '../src/game/levels';

const start = (id: string, random?: () => number) => {
  const g = new Game(false, random);
  g.pace = 0;
  g.autoplay = false;
  g.start(levelIndex(id));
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
const PARK = ['ruota', 'fantasma', 'barattoli', 'tendone', 'cavalli', 'drago'];
const BIG = ['passaggio', 'autolavaggio', 'ascensore', 'lavatrice', 'bilancia', 'razzo'];

describe('al luna park', () => {
  it('la ruota: due posti, e un pezzo toccato torna nella cassetta', async () => {
    const g = start('ruota');
    expect(g.canSlow).toBe(false); // passo passo solo con i pezzi al loro posto
    g.place('OR');
    g.place('AND');
    expect(g.parts.map((p) => p.type)).toEqual(['OR', 'AND']);
    expect(await test(g)).toBe(false);
    expect(g.bubble!.move).toContain('Tocca un pezzo per toglierlo');
    expect(g.view.tap).toBe(true);
    g.tapPart('p2');
    expect([g.parts.map((p) => p.type), g.view.tap]).toEqual([['OR', null], true]);
    g.tapPart('p2'); // un posto vuoto non fa niente
    expect(await test(g)).toBe(false);
    g.place('NOT');
    // il NOT ha un ingresso solo: del doppio filo se ne vede uno
    expect(g.view.wires.map((w) => `${w.from}>${w.to}`)).toEqual(['A>p1:0', 'B>p1:1', 'p1>p2:0', 'p2>L']);
    g.act('slow');
    for (let i = 0; i < 3; i++) g.act('slow-next');
    expect(g.message).toContain('La ruota riceve 1.');
    g.act('slow-end');
    expect(await test(g)).toBe(true);
    expect(g.stars('ruota')).toEqual([true]);
  });
  it('la ruota: una soluzione è OR e NOT, l’altra usa il NAND come NOT', async () => {
    const all: Piece[] = ['AND', 'OR', 'NOT', 'NAND'], good: string[] = [];
    for (const a of all) for (const b of all) {
      const g = start('ruota');
      g.place(a);
      g.place(b);
      if (await test(g)) good.push(`${a} ${b}`);
    }
    expect(good).toEqual(['OR NOT', 'OR NAND']);
  });

  it('il fantasma: serve un diodo al posto giusto e con la freccia giusta', async () => {
    let g = start('fantasma');
    g.setRow([0, 1]);
    expect(g.view.lamps.map((l) => l.value)).toEqual([1, 1]); // il custode sveglia anche il fantasma
    g.place('DIODO', { x: 0.5, y: 0.9 });
    g.tapPart('p2');
    expect(g.parts.map((p) => [p.type, !!p.turned])).toEqual([['FILO', false], ['DIODO', false]]);
    expect(await test(g)).toBe(false);
    expect(g.message).toContain('«fantasma»');
    g = start('fantasma');
    g.place('DIODO');
    expect(g.parts[0].turned).toBe(true);
    expect(await test(g)).toBe(false);
    g.tapPart('p1'); // il diodo si gira, non si toglie
    expect(g.parts[0].type).toBe('DIODO');
    expect(await test(g)).toBe(true);
  });

  it('i barattoli: un filo solo per il premio e per RIPROVA', async () => {
    const g = start('barattoli');
    wire(g, 'A>p1:0 B>p1:1 p1>L1 p1>p2:0 p2>L2');
    expect(await test(g)).toBe(false); // scambiati
    g.act('restart');
    wire(g, 'A>p1:0 B>p1:1 p1>L2 p1>p2:0 p2>L1');
    g.setRow([1, 1]);
    g.act('slow');
    for (let i = 0; i < 3; i++) g.act('slow-next');
    expect(g.message).toContain('«premio» riceve 1, «riprova» riceve 0');
    g.act('slow-end');
    expect(await test(g)).toBe(true);
  });

  it('il tendone: si accende girando i due LED sbagliati', async () => {
    const g = start('tendone');
    for (const r of g.rows) {
      g.setRow(r);
      expect(g.view.lamps[0].value).toBe(0);
    }
    expect(g.turn!.kind).toBe('parts');
    g.tapPart('p3');
    g.setRow([1, 0]);
    expect(g.view.parts.map((p) => p.lit)).toEqual([true, false, true, false]);
    g.tapPart('p2');
    expect(await test(g)).toBe(true);
  });

  it('i cavalli: ogni guasto si trova, e non dà stelle che non ci sono', () => {
    const level = LEVELS[levelIndex('cavalli')];
    if (level.kind !== 'build') throw new Error();
    const faults = level.rounds[0].faults!;
    faults.forEach((fault, k) => {
      const g = start('cavalli', () => (k + 0.5) / faults.length), bad = `p${fault[0] + 1}`, good = bad === 'p1' ? 'p2' : 'p1';
      expect(g.parts[fault[0]].stuck).toBe(fault[1]);
      g.tapPart(bad);
      expect(g.phase).toBe('try'); // all'inizio il guasto non si vede
      for (const r of g.rows) {
        if (g.phase === 'ok') break;
        g.setRow(r);
        g.tapPart(good);
        expect(g.phase).toBe('try');
        g.tapPart(bad);
      }
      expect([g.phase, g.save.stars.cavalli, g.newStars]).toEqual(['ok', [1], ['Ripara la giostra']]);
    });
  });

  it('il drago: porte logiche e LED sullo stesso banco', async () => {
    const g = start('drago');
    wire(g, 'A>p2:0 B>p2:1 p2>p3:0 p3>L');
    expect(await test(g)).toBe(false);
    expect(g.message).toContain('tutti i suoi morsetti'); // manca il NOT
    wire(g, 'B>p1:0 p1>p2:1');
    expect(g.wires.filter((w) => w.to === 'p2:1').map((w) => w.from)).toEqual(['p1']); // a una porta logica un filo per ingresso
    g.setRow([1, 0]);
    expect([g.view.parts[2].lit, g.view.lamps[0].value]).toEqual([true, 1]); // il LED è acceso quando arriva la fiamma
    g.tapPart('p3');
    expect([g.view.parts[2].lit, g.view.lamps[0].value]).toEqual([false, 0]); // e gira come gli altri
    g.tapPart('p3');
    expect(g.canSlow).toBe(false);
    expect(await test(g)).toBe(true);
  });
});

describe('le grandi macchine', () => {
  it('il passaggio a livello: un solo modo di mettere i due transistor', async () => {
    const good: string[] = [];
    for (const a of ['NPN', 'PNP'] as const) for (const b of ['NPN', 'PNP'] as const) {
      const g = start('passaggio');
      expect(g.tray).toEqual(['NPN', 'PNP']);
      g.place(a);
      g.place(b);
      if (await test(g)) good.push(`${a} ${b}`);
    }
    expect(good).toEqual(['PNP NPN']);
  });

  it('l’autolavaggio: i due transistor vanno bene in tutti e due gli ordini, le leve no', async () => {
    const g = start('autolavaggio');
    wire(g, 'P>p1:0 p1>p2:0 p2>L B>p1:1 A>p2:1');
    expect(await test(g)).toBe(false);
    g.act('restart');
    wire(g, 'P>p1:0 p1>p2:0 p2>L A>p1:1 B>p2:1');
    expect(await test(g)).toBe(true);
    g.act('restart');
    g.start(levelIndex('autolavaggio'));
    wire(g, 'P>p2:0 p2>p1:0 p1>L A>p1:1 B>p2:1');
    expect(await test(g)).toBe(true);
  });

  it('l’ascensore: la scatola da sola non ce la fa, comanda il transistor', async () => {
    const g = start('ascensore');
    wire(g, 'A>p1:0 B>p1:1 p1>p2:0 p1>p2:1 p2>L'); // senza pila
    g.setRow([1, 1]);
    expect([g.view.lamps[0].value, g.view.wires.at(-1)!.value]).toEqual([0, 1]); // la corrente arriva, ma è piccola
    expect(await test(g)).toBe(false);
    expect(g.message).toContain('La corrente arriva all’ascensore, ma è troppo piccola');
    g.act('restart');
    wire(g, 'A>p1:0 B>p1:1 p1>p2:1 P>p2:0 p2>L');
    expect(await test(g)).toBe(true);
    expect(g.hasTrick({ level: 'ascensore', star: 0 } as never)).toBe(true);
  });

  it('i fili sono grossi solo dove corre la corrente della pila', () => {
    const g = start('ascensore');
    wire(g, 'A>p1:0 B>p1:1 p1>p2:1 p2>L');
    expect(g.view.big).toEqual(['P']); // il ponte non ha ancora la pila: da lì non parte niente di grande
    wire(g, 'P>p2:0');
    for (const row of [[0, 0], [1, 1]] as Bit[][]) {
      g.setRow(row);
      expect(g.view.big).toEqual(['P', 'p2']); // non dipende dalle leve
    }
    g.act('restart');
    wire(g, 'A>p1:0 B>p1:1 p1>p2:0 P>p2:1 p2>L'); // scambiati: sulla strada passa il segnale debole
    g.setRow([1, 1]);
    expect([g.view.big, g.view.lamps[0].value]).toEqual([['P'], 0]);
    g.act('restart');
    wire(g, 'A>p1:0 B>p1:1 p1>p2:1 P>p2:0 p2>L p1>L'); // un filo dell’AND che arriva all’ascensore resta sottile
    expect(g.view.big).toEqual(['P', 'p2']);
    // dove la quantità non conta i fili sono tutti uguali
    expect([start('passaggio').view.big, start('lavatrice').view.big]).toEqual([null, null]);
  });

  it('la lavatrice: due uscite, i pezzi li sceglie chi gioca', async () => {
    const g = start('lavatrice');
    expect([g.loose, g.tray, g.view.lamps.map((l) => l.id)]).toEqual([true, ['AND', 'OR', 'NOT'], ['L1', 'L2']]);
    (['AND', 'AND', 'NOT'] as Piece[]).forEach((p) => g.place(p));
    wire(g, 'A>p1:0 B>p1:1 p1>L1 A>p2:0 B>p2:1');
    g.act('test');
    expect(g.message).toContain('Nessun filo arriva a «rubinetto»');
    wire(g, 'p2>L2');
    expect(await test(g)).toBe(false);
    wire(g, 'B>p3:0 p3>p2:1');
    expect(await test(g)).toBe(true);
  });

  it('la bilancia: due transistor, senza pila', async () => {
    const g = start('bilancia');
    expect(g.view.battery).toBe(false);
    wire(g, 'A>p1:0 A>p1:1 B>p2:0 B>p2:1 p1>L p2>L');
    expect(await test(g)).toBe(false);
    g.act('restart');
    wire(g, 'A>p1:0 B>p1:1 B>p2:0 A>p2:1 p1>L p2>L');
    expect(await test(g)).toBe(true);
  });

  it('il razzo: un AND comanda due transistor, e finisce il capitolo', async () => {
    const g = start('razzo'), events: GameEvent[] = [];
    g.on((e) => events.push(e));
    wire(g, 'A>p1:0 B>p1:1 p1>p2:1 p1>p3:1 P>p2:0 P>p3:0 p2>L2 p3>L1');
    expect(await test(g)).toBe(false); // la luce al posto del razzo
    g.act('restart');
    wire(g, 'A>p1:0 B>p1:1 p1>p2:1 p1>p3:1 P>p2:0 P>p3:0 p2>L1 p3>L2');
    expect(await test(g)).toBe(true);
    expect(g.actions.map((a) => a.id)).toEqual(['next']);
    expect(events.at(-1)).toBe('chapter');
    expect(g.message).toContain('Decollo!');
  });
});

describe('porte logiche e componenti insieme', () => {
  const mixed = (parts: Piece[], wires: string, weak = false): Circuit => ({
    parts: parts.map((type, i) => ({ id: 'p' + (i + 1), type, x: 0, y: 0 })),
    wires: wires.split(' ').map((w) => ({ from: w.split('>')[0], to: w.split('>')[1] })), weak,
  });
  it('una porta logica accesa fa scorrere la corrente, una spenta no', () => {
    const c = mixed(['NOT', 'LED'], 'A>p1:0 p1>p2:0 p2>L');
    expect([...currents(c, [0]).parts]).toEqual(['p2']);
    expect([...currents(c, [1]).parts]).toEqual([]);
  });
  it('dove serve la pila, l’uscita di una porta logica non basta', () => {
    expect(outputs(mixed(['NOT', 'LED'], 'A>p1:0 p1>p2:0 p2>L', true), [0], ['L'])).toEqual([0]);
    expect(outputs(mixed(['NOT', 'NPN'], 'A>p1:0 p1>p2:1 P>p2:0 p2>L', true), [0], ['L'])).toEqual([1]);
  });
});

it('i dodici livelli nuovi stanno nei loro due capitoli', () => {
  const of = (name: string) => {
    const c = CHAPTERS.find((c) => c.name === name)!;
    return LEVELS.slice(c.from, c.to).map((l) => l.id);
  };
  expect([of('Al luna park'), of('Le grandi macchine')]).toEqual([PARK, BIG]);
});
