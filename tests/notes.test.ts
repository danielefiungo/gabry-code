import { describe, expect, it } from 'vitest';
import { GATES, ROWS, simulate, type Bit, type Circuit, type Gate, type Piece } from '../src/game/circuit';
import { LEVELS, levelIndex } from '../src/game/game.svelte';
import { CHAPTERS } from '../src/game/levels';
import { PAGES, RECAP, opening, upTo, type Lock } from '../src/notes/pages';
import { PLANS, answer, rows, sketch, type Plan } from '../src/notes/plans';
import { BOOLE, SKETCHES, air, cards, clock, counted, split } from '../src/notes/sketches';
import { BUILDS, copper, places, type BuildId, type Mount, type What } from '../src/notes/builds';
import { BANDS } from '../src/notes/workshop';
import { measure, type Trial } from './bench';

const plans = Object.entries(PLANS) as [keyof typeof PLANS, Plan][];
const column = (id: keyof typeof PLANS, k = 0) => rows(PLANS[id]).map((r) => answer(PLANS[id], r)[k]);
const truth = (g: Gate) => (GATES[g].inputs === 1 ? [[0], [1]] : [[0, 0], [0, 1], [1, 0], [1, 1]]).map(([a, b]) => GATES[g].f(a as Bit, (b ?? 0) as Bit));

describe('gli schemi del quaderno dicono il vero', () => {
  it.each([
    ['AND', ['andPonti', 'andDentro', 'andNand']],
    ['OR', ['orPonti', 'orDentro', 'orNand', 'citofono']],
    ['NOT', ['notPonti', 'notDentro', 'dispettoso', 'notNand', 'notVero']],
    ['NAND', ['nandPonti', 'nandDentro', 'nandVero']],
  ] as [Gate, (keyof typeof PLANS)[]][])('%s, in tutti i modi in cui è disegnato', (g, ids) => {
    for (const id of ids) expect(column(id), id).toEqual(truth(g));
  });
  it('gli altri', () => {
    for (const id of ['ponte', 'diodo', 'comando'] as const) expect(column(id), id).toEqual([0, 1]);
    expect([column('semaforo', 0), column('semaforo', 1)]).toEqual([[0, 1], [1, 0]]);
    expect([column('scale', 0), column('scale', 1), column('scale', 2)]).toEqual([truth('OR'), truth('NAND'), [0, 1, 1, 0]]);
    expect(rows(PLANS.somma).map((r) => { const [two, one] = answer(PLANS.somma, r); return two * 2 + one; })).toEqual([0, 1, 1, 2]);
  });
  it('nei circuiti dei computer l’uscita è attaccata alla pila oppure a terra, mai a tutte e due', () => {
    // la strada verso terra è fatta dai transistor normali in fila: è unita quando l'uscita è 0
    for (const r of rows(PLANS.nandVero)) expect(answer(PLANS.nandVero, r)[0]).toBe(r[0] && r[1] ? 0 : 1);
  });
});

const value = (bits: Bit[]) => bits.reduce<number>((n, b) => 2 * n + b, 0);
/** le mosse, con ogni colpo di pulsante aperto in due: giù e su */
const after = (id: keyof typeof PLANS, moves: Bit[][]) => answer(PLANS[id], moves[moves.length - 1], moves.slice(0, -1));

describe('le macchine dei capitoli nuovi', () => {
  it('numeri e somme', () => {
    for (const r of rows(PLANS.luci)) expect(value(answer(PLANS.luci, r))).toBe(value(r));
    for (const id of ['piu', 'tre'] as const) for (const r of rows(PLANS[id])) expect(value(answer(PLANS[id], r)), id + r).toBe(r.filter(Boolean).length);
    for (const [a, b, c, d] of rows(PLANS.calcolatrice)) expect(value(answer(PLANS.calcolatrice, [a, b, c, d]))).toBe(2 * a + b + 2 * c + d);
  });
  it('un indirizzo apre un cassetto solo', () => {
    rows(PLANS.cassetti).forEach((r, i) => expect(answer(PLANS.cassetti, r)).toEqual([0, 1, 2, 3].map((k) => (k === i ? 1 : 0))));
  });
  it('le storie finiscono come nei livelli', () => {
    const told = Object.fromEntries(PAGES.flatMap((p) => p.blocks.flatMap((b) => (b.table?.story ? [[p.id, b.table.story.map((_, i) => after(b.table!.cols[0][1], upTo(b.table!.story!, i)).join(''))]] : []))));
    expect(told).toEqual({ ricordo: ['1', '1', '0', '0'], fermata: ['1', '0', '0', '1'], FOTO: ['0', '1', '1', '0'], pecore: ['01', '10', '11', '00'], MEMORIA: ['10', '10', '11', '01'], diario: ['0', '0', '1', '1'], 'allarme-vero': ['1', '1', '0', '0'] });
  });
  it('la scatola e la macchina che c’è dentro fanno la stessa cosa', () => {
    const story = (id: string) => PAGES.find((p) => p.id === id)!.blocks.find((b) => b.table?.story)!.table!.story!;
    for (const [id, box, inside] of [['ricordo', 'ricordo', 'museo'], ['FOTO', 'foto', 'fotoDentro']] as const)
      story(id).forEach((_, i) => expect(after(box, upTo(story(id), i)), id + i).toEqual(after(inside, upTo(story(id), i))));
  });
  it('l’allarme con un filo solo non smette più', () => {
    expect([[[0]], [[1]], [[1], [0]], [[1], [0], [1], [0]]].map((m) => after('indietro', m as Bit[][])[0])).toEqual([0, 1, 1, 1]);
  });
  it('ogni colpo conta uno, e dopo il sette si torna a zero', () => {
    const taps = (n: number) => [[0], ...Array.from({ length: n }, () => [[1], [0]]).flat()] as Bit[][];
    expect(Array.from({ length: 10 }, (_, n) => value(after('tornello', taps(n))))).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 0, 1]);
    expect([0, 1, 2, 3].map((n) => after('comodino', taps(n))[0])).toEqual([0, 1, 0, 1]);
  });
  it('i disegni del tempo', () => {
    const [lever, out] = clock();
    expect(out.join('')).toBe('00' + '10'.repeat(5) + '00');
    expect(lever.join('')).toBe('00' + '1'.repeat(10) + '00');
    const [, one, two, four] = counted();
    // dopo ogni colpo, cioè negli istanti in cui il pulsante è stato lasciato
    expect([0, 1, 2, 3, 4, 5, 6, 7].map((n) => value([four[2 * n + 1], two[2 * n + 1], one[2 * n + 1]]))).toEqual([1, 2, 3, 4, 5, 6, 7, 0]);
  });
});

describe('le pagine di tecniche', () => {
  it('il metodo della tabella: ogni AND riconosce una riga sola, e insieme fanno la luce delle scale', () => {
    expect([0, 1, 2].map((k) => column('metodo', k))).toEqual([[0, 0, 1, 0], [0, 1, 0, 0], column('scale', 2)]);
    expect(rows(PLANS.unaRiga).filter((r) => answer(PLANS.unaRiga, r)[0]).map(String)).toEqual(['1,0,1']);
  });
  it('nelle regole di Boole le due macchine vanno sempre d’accordo', () => {
    for (const id of ['doppioNot', 'nonTutte', 'raccogli'] as const) expect(column(id, 0), id).toEqual(column(id, 1));
    expect([new Set(column('doppioNot')).size, new Set(column('nonTutte')).size, new Set(column('raccogli')).size]).toEqual([2, 2, 2]);
    const term = (t: string, a: Bit): Bit => (t === 'A' ? a : t === 'NOT A' ? GATES.NOT.f(a, 0) : (Number(t) as Bit));
    for (const [left, right] of BOOLE) for (const a of [0, 1] as Bit[]) {
      const [, x, gate, y] = left.match(/^(A) (AND|OR) (.+)$/)!;
      expect(GATES[gate as Gate].f(term(x, a), term(y, a)), `${left} con A = ${a}`).toBe(term(right, a));
    }
  });
  it('dal numero alle cifre, e le carte che indovinano', () => {
    for (let n = 0; n < 16; n++) {
      const { steps } = split(n);
      expect([value(steps.map((s) => s.digit as Bit)), steps.at(-1)!.left]).toEqual([n, 0]);
      expect(cards().filter((c) => c.includes(n)).reduce((sum, c) => sum + c[0], 0)).toBe(n);
    }
  });
  it('le macchine furbe', () => {
    expect(column('bilancia')).toEqual(column('scale', 2));
    for (const r of rows(PLANS.giudici)) expect(answer(PLANS.giudici, r)[0], String(r)).toBe(r.filter(Boolean).length > 1 ? 1 : 0);
    const race = (...m: string[]) => after('primo', ['00', ...m].map((x) => [...x].map(Number) as Bit[])).join('');
    expect([race('10', '11'), race('01', '11'), race('10', '11', '01'), race('10', '11', '01', '11'), race('10', '00')]).toEqual(['10', '01', '01', '01', '00']);
  });
});

describe('gli esempi, un passo alla volta', () => {
  const page = (id: string) => PAGES.find((p) => p.id === id)!;
  const open = (id: keyof typeof PLANS, k = 0) => rows(PLANS[id]).filter((r) => answer(PLANS[id], r)[k]).map((r) => r.join(''));
  it('le macchine fanno quello che dicono le frasi', () => {
    expect([open('cinque'), open('tre3')]).toEqual([['101'], ['011']]);
    for (const r of rows(PLANS.giorno)) {
      const [a, b, queen] = r;
      expect([answer(PLANS.giorno, r)[0], answer(PLANS.notte, r)[0]], String(r)).toEqual([(a && b) || queen ? 1 : 0, queen && (a || b) ? 1 : 0]);
      // qui le leve dicono gli anni, e uno in più
      const [carry, ...lamps] = answer(PLANS.piuUno, r);
      expect([value(lamps), carry]).toEqual([2 * a + b + queen, b && queen ? 1 : 0]);
    }
    expect(column('notFuori')).toEqual(column('notPonti'));
  });
  it('sono le stesse macchine dei livelli', () => {
    const same = (id: string, plan: keyof typeof PLANS, stories: string[][]) => {
      const l = LEVELS[levelIndex(id)], d = l.kind === 'build' ? l.rounds[0] : undefined;
      const circuit: Circuit = { parts: d!.parts!.map(([type, x, y], i) => ({ id: `p${i + 1}`, type: type as Piece, x, y })), wires: d!.wires!.map(([from, to]) => ({ from, to })) };
      const lamps = circuit.wires.filter((w) => w.to[0] === 'L').map((w) => w.to).sort();
      for (const moves of stories.map((s) => s.map((x) => [...x].map(Number) as Bit[]))) {
        let run = simulate(circuit, moves[0].map(() => 0 as Bit));
        for (const m of moves) run = simulate(circuit, m, run.state);
        const now = after(plan, [moves[0].map(() => 0 as Bit), ...moves]).slice(-lamps.length);
        expect(now, `${id} ${moves.join(' ')}`).toEqual(lamps.map((t) => run.values[t]));
      }
    };
    const all = ROWS[3].map((r) => [r.join('')]);
    same('segreto', 'cinque', all);
    same('castello', 'giorno', all);
    same('compleanno', 'piuUno', all);
    same('fermata', 'fermata', [['10'], ['10', '00'], ['10', '00', '01'], ['10', '00', '01', '00'], ['01', '11', '10']]);
    same('pecore', 'pecore', [1, 2, 3, 4, 5].map((n) => Array.from({ length: n }, () => ['1', '0']).flat()));
    same('diario', 'diario', [['010', '011', '010'], ['110', '111', '110'], ['110', '111', '110', '000'], ['100', '101', '100'], ['110', '111', '110', '100', '101', '100']]);
  });
  it('l’asciugamani si spegne al quarto battito', () => {
    const [button, on, beat] = air().map((r) => r.join(''));
    expect([button, on, beat]).toEqual(['0100000000000', '0111111110000', '0010101010000']);
  });
  it('ogni pagina che rilegge un livello ha la macchina, i passi e una curiosità', () => {
    const lessons = PAGES.filter((p) => p.invite && !p.build);
    expect(lessons.map((p) => [p.id, p.lock!.join(' ')])).toEqual([
      ['corrente', 'not 3'], ['segreto', 'segreto 1'], ['compleanno', 'compleanno 1'], ['castello', 'castello 1'], ['fermata', 'fermata 1'], ['pecore', 'pecore 1'], ['asciugamani', 'asciugamani 1'], ['diario', 'diario 1'],
    ]);
    for (const p of lessons) {
      expect(p.prize, p.id).toBeUndefined();
      expect(p.blocks.filter((b) => b.curio).length, p.id).toBe(1);
      const steps = p.blocks.flatMap((b) => b.steps ?? []);
      expect(steps.length, p.id).toBeGreaterThan(3);
      for (const s of steps) expect(s, p.id).toMatch(/[.!]$/);
      expect(p.blocks.some((b) => b.plan || b.sketch), p.id).toBe(true);
    }
  });
  it('la domanda sulla pila sta di fronte al NOT', () => {
    expect(PAGES.indexOf(page('NOT')) % 2).toBe(0);
    expect(PAGES.indexOf(page('corrente'))).toBe(PAGES.indexOf(page('NOT')) + 1);
  });
});

describe('da costruire davvero', () => {
  const page = (id: string) => PAGES.find((p) => p.id === id)!, B: Record<BuildId, Mount[]> = BUILDS;
  const text = (id: string) => page(id).blocks.flatMap((b) => [b.note ?? '', ...(b.steps ?? []), ...(b.trouble ?? []).flat()]).join(' ').replace(/\u00a0/g, ' ');
  /** la pagina che spiega, quella che monta, la stella che le apre, e i circuiti che ci sono dentro */
  const SPREADS: [string, string, Lock, BuildId[]][] = [
    ['and-or-veri', 'and-or-montati', ['led', 1], ['and', 'or']],
    ['not-vero', 'not-montato', ['dispettoso', 0], ['not']],
    ['nand-vero', 'nand-montato', ['dispettoso', 1], ['nand']],
    ['allarme-vero', 'allarme-montato', ['museo', 0], ['allarme']],
    ['luci-vere', 'luci-montate', ['freccia', 0], ['lampeggio']],
  ];
  const STILL = { and: 'andMontato', or: 'orMontato', not: 'notMontato', nand: 'nandMontato' } as const;
  const LOW = 3.5, HIGH = 10.5; // milliampere: sotto il LED si vede poco, sopra si consuma

  it('le due pagine di un circuito stanno una di fronte all’altra, e si aprono con la stessa stella', () => {
    for (const [left, right, lock] of SPREADS) {
      const i = PAGES.indexOf(page(left));
      expect([i % 2, PAGES[i + 1].id, PAGES[i].build, PAGES[i + 1].build, PAGES[i].lock, PAGES[i + 1].lock], left).toEqual([0, right, 1, 2, lock, lock]);
    }
    expect(PAGES.filter((p) => p.build).length).toBe(SPREADS.length * 2);
    // ognuno ha il suo pulsante sul banco: due inviti sulla stessa stella se ne mangerebbero uno
    const invites = PAGES.filter((p) => p.invite).map((p) => p.lock!.join());
    expect(new Set(invites).size).toBe(invites.length);
    for (const [left] of SPREADS) expect(page(left).invite, left).toBeTruthy();
  });
  it('quello che si vede nei disegni è quello che si è scoperto giocando', () => {
    for (const [g, ids] of [['AND', ['andSchema', 'andMontato']], ['OR', ['orSchema', 'orMontato']], ['NOT', ['notSchema', 'notMontato']], ['NAND', ['nandSchema', 'nandMontato']]] as [Gate, (keyof typeof PLANS)[]][])
      for (const id of ids) expect(column(id), id).toEqual(truth(g));
    for (const id of ['luciSchema', 'luciMontate'] as const) expect(rows(PLANS[id]).map((r) => answer(PLANS[id], r)), id).toEqual([[1, 0], [0, 1]]);
    // l'allarme vero e quello del museo fanno la stessa cosa, finché non si preme tutto insieme
    for (const moves of [[[1, 0]], [[1, 0], [0, 0]], [[1, 0], [0, 0], [0, 1]], [[1, 0], [0, 0], [0, 1], [0, 0]], [[0, 1], [0, 0]]] as Bit[][][])
      for (const id of ['allarmeSchema', 'allarmeMontato'] as const) expect(after(id, moves), id + moves).toEqual(after('museo', moves));
  });

  // ---------- i buchi ----------
  it('in ogni buco c’è una gamba sola, anche nelle file + e –', () => {
    for (const [id, mounts] of Object.entries(B)) expect(new Set(places(mounts)).size, id).toBe(places(mounts).length);
  });
  it('i buchi del NOT fanno proprio i collegamenti dello schema', () => {
    const net = copper(B.not), nets = new Map<string, Set<string>>();
    for (const m of B.not) if (m.what !== 'filo') for (const [leg, hole] of m.legs) nets.set(net(hole), (nets.get(net(hole)) ?? new Set()).add(`${m.what} ${leg}`));
    expect([...nets.values()].map((n) => [...n].sort().join(', ')).sort()).toEqual([
      '10.000 1, BC557 B, pulsante 2', // il comando: il pulsante lo alza, la resistenza lo riporta giù
      '10.000 2, LED corta, pile -', // il ritorno alle pile
      '330 1, BC557 C',
      '330 2, LED lunga',
      'BC557 E, pile +, pulsante 1',
    ]);
  });
  it('i transistor con la faccia piatta verso il solco hanno i piedini E B C, da sinistra', () => {
    // davanti alla faccia piatta un BC547 o un BC557 mostra C B E; qui lo si guarda da sopra, con la faccia che guarda in là
    for (const m of Object.values(B).flat()) if (m.what.startsWith('BC')) {
      const at = m.legs.map(([, h]) => Number(h.slice(1)));
      expect([m.legs.map(([n]) => n).join(''), at[1] - at[0], at[2] - at[1], new Set(m.legs.map(([, h]) => h[0])).size]).toEqual(['EBC', 1, 1, 1]);
    }
  });
  it('le istruzioni nominano i buchi del disegno, e nessun altro', () => {
    for (const [, right, , ids] of SPREADS) {
      const mounts = ids.flatMap((id) => B[id]), drawn = new Set(mounts.flatMap((m) => m.legs.map(([, h]) => h)).filter((h) => h.length > 1));
      expect(new Set(text(right).match(/\b[a-j]\d+\b/g)), right).toEqual(drawn);
      const steps = page(right).blocks.flatMap((b) => b.steps ?? []), name = (h: string) => (h === '-' ? /–/ : h === '+' ? /\+/ : new RegExp(`\\b${h}\\b`));
      const word: Partial<Record<What, RegExp>> = { pulsante: /pulsanti?/, '330': /da 330/, '10.000': /da 10\.000/, LED: /LED/, '100 µF': /condensatore/, filo: /fil[oi]/ };
      for (const m of mounts) if (m.what !== 'pile') {
        const step = steps.find((s) => m.legs.every(([, h]) => name(h).test(s)) && (word[m.what] ?? /transistor|BC5/).test(s));
        expect(step, `${right}: ${m.what} ${m.legs.map(([, h]) => h)}`).toBeTruthy();
        // dove il verso conta, si dice in quale buco va la gamba lunga
        if (m.legs[0][0] === 'lunga') expect(step, right).toContain(`lunga in ${m.legs[0][1]}`);
        if (m.what === 'pulsante' && ids[0] !== 'not') expect(step, right).toContain(`${'AB'[m.as!]} in ${m.legs[0][1]}`);
      }
    }
  });
  it('nella spesa c’è tutto quello che si monta', () => {
    const list = { and: 'spesaAndOr', or: 'spesaAndOr', not: 'spesaNot', nand: 'spesaNand', allarme: 'spesaAllarme', lampeggio: 'spesaLuci' } as const, n = { quattro: 4, cinque: 5, sei: 6 };
    for (const [left, , , ids] of SPREADS) {
      const id = ids[ids.length - 1], many = (w: What) => B[id].filter((m) => m.what === w).length, words = SKETCHES[list[id]]().ink.flatMap((i) => ('t' in i ? [i.t] : []));
      const wants = ([['pulsante', 'pulsante'], ['BC547', 'BC547'], ['BC557', 'BC557'], ['LED', 'LED rosso'], ['100 µF', 'condensatore'], ['330', '330 ohm'], ['10.000', '10.000 ohm']] as [What, string][]).filter(([w]) => many(w));
      for (const [w, t] of wants) expect(words, `${left}: ${w}`).toContain(t);
      expect(words.filter((t) => t.endsWith('×')).sort(), left).toEqual(wants.map(([w]) => many(w)).filter((k) => k > 1).map((k) => `${k} ×`).sort());
      expect(n[text(left).match(/con (\w+) fili/)![1] as 'sei'], left).toBe(many('filo'));
    }
  });

  // ---------- le correnti vere ----------
  const lit = (mounts: Mount[], o: Trial = {}) => [[], [0], [1], [0, 1]].map((p) => measure(mounts, { ...o, press: () => p })[0].led[0]);
  /** pile quasi scariche o nuove, transistor che amplificano poco o tanto, LED diversi, resistenze imprecise */
  const corners = [3.6, 4.8].flatMap((volts) => [110, 800].flatMap((gain) => [1.7, 2.2].flatMap((led) => [0.95, 1.05].map((ohm): Trial => ({ volts, gain, led, ohm })))));
  it('il LED si accende quando deve, con la corrente giusta', () => {
    for (const [id, plan] of Object.entries(STILL) as ['and', 'andMontato'][]) {
      const want = [[0, 0], [1, 0], [0, 1], [1, 1]].map((l) => answer(PLANS[plan], l.slice(0, PLANS[plan].levers) as Bit[])[0]);
      for (const c of [{}, ...corners]) lit(B[id], c).forEach((mA, i) => expect(want[i] ? mA > LOW && mA < HIGH : mA < 0.01, `${id} ${i} ${JSON.stringify(c)}: ${mA} mA`).toBe(true));
    }
  });
  /** si cancella, si preme A, si lascia, si preme B, si lascia */
  const press = (t: number) => (t < 0.1 ? [1] : t < 0.2 ? [] : t < 0.3 ? [0] : t < 0.6 ? [] : t < 0.7 ? [1] : []);
  const told = (mounts: Mount[], o: Trial = {}) => {
    const all = measure(mounts, { ...o, press, seconds: 0.95 });
    return [0.15, 0.25, 0.55, 0.65, 0.9].map((t) => all.find((r) => r.t >= t)!.led[0]);
  };
  it('l’allarme vero si ricorda di A finché non si preme B', () => {
    for (const c of [{}, corners[0], corners[3], corners[12], corners[15]]) told(B.allarme, c).forEach((mA, i) => expect(i === 1 || i === 2 ? mA > LOW && mA < HIGH : mA < 0.01, `${i} ${JSON.stringify(c)}: ${mA} mA`).toBe(true));
  });
  /** quando si accende ogni LED, dopo i primi due secondi */
  const beats = (mounts: Mount[], o: Trial = {}) => {
    const all = measure(mounts, { ...o, seconds: 5 }).filter((r) => r.t > 2);
    const on = [0, 1].map((k) => all.flatMap((r, i) => (i && r.led[k] > 2 && all[i - 1].led[k] <= 2 ? [r.t] : [])));
    return { on, end: all[all.length - 1].led, every: on[0].length > 1 ? (on[0][on[0].length - 1] - on[0][0]) / (on[0].length - 1) : 0, all };
  };
  it('le due luci si danno il cambio circa una volta al secondo, e con condensatori più piccoli corrono il doppio', () => {
    for (const c of [{}, { volts: 3.6, gain: 110, ohm: 1.05, farad: 1.2 }, { volts: 4.8, gain: 800, ohm: 0.95, farad: 0.8 }] as Trial[]) {
      const { on, every, all } = beats(B.lampeggio, c), mixed = [...on[0].map((t) => [t, 0]), ...on[1].map((t) => [t, 1])].sort(([a], [b]) => a - b);
      expect(every, JSON.stringify(c)).toBeGreaterThan(0.7);
      expect(every, JSON.stringify(c)).toBeLessThan(1.4);
      mixed.forEach(([, k], i) => i && expect(k).not.toBe(mixed[i - 1][1]));
      // mai tutte e due spente, e nessuna giunzione oltre i 5 volt che sopporta al contrario
      expect([all.filter((r) => Math.max(...r.led) < 1).length, Math.max(...all.map((r) => r.reverse)) < 5, Math.max(...all.flatMap((r) => r.led)) < HIGH]).toEqual([0, true, true]);
    }
    expect(beats(B.lampeggio).every / beats(B.lampeggio, { farad: 0.47 }).every).toBeCloseTo(2.1, 1);
  }, 20000);

  // ---------- «Se qualcosa non va» ----------
  const where = (m: Mount, h: string) => m.legs.some(([, x]) => x === h);
  const without = (id: BuildId, h: string) => B[id].filter((m) => !where(m, h));
  /** lo stesso pezzo, girato */
  const turned = (id: BuildId, h: string) => B[id].map((m): Mount => (where(m, h) ? { ...m, legs: m.legs.map(([n], i) => [n, m.legs[m.legs.length - 1 - i][1]]) } : m));
  const swapped = (id: BuildId, a: What, b: What, only?: string) => B[id].map((m): Mount => (only && !where(m, only) ? m : m.what === a ? { ...m, what: b } : m.what === b ? { ...m, what: a } : m));
  const seen = (mA: number[]) => mA.map((x) => (x > LOW ? 'sì' : x > 0.05 ? 'poco' : 'no')).join(' ');
  it('i guasti fanno proprio quello che dice la pagina', () => {
    const says = (id: string, a: string, b: string) => expect(page(id).blocks.flatMap((x) => x.trouble ?? []).some(([see, look]) => see === a && look.replace(/\u00a0/g, ' ').includes(b)), `${id}: ${a}`).toBe(true);
    // in ordine: nessuno preme, A, B, tutti e due
    for (const [id, leg] of [['and', 'g12'], ['or', 'g12'], ['not', 'g13'], ['nand', 'g15']] as [BuildId, string][]) expect(seen(lit(turned(id, leg))), id).toBe('no no no no');
    says('and-or-montati', 'Nell’AND basta A', 'è finito in h8');
    expect(seen(lit(B.or.filter((m) => !where(m, 'j6'))))).toBe('no sì no sì');
    says('and-or-montati', 'Nell’OR funziona solo A', 'da j6 a +');
    says('not-montato', 'Fa poca luce', 'girato');
    for (const m of [turned('not', 'g7'), swapped('not', '330', '10.000')]) expect(seen(lit(m))).toBe('poco no poco no');
    says('not-montato', 'Si accende solo se premi', 'BC547');
    expect(seen(lit(swapped('not', 'BC557', 'BC547')))).toBe('no sì no sì');
    says('nand-montato', 'Fa poca luce', 'girato');
    expect(seen(lit(turned('nand', 'g4')))).toContain('poco');
    expect(seen(lit(swapped('nand', '330', '10.000')))).toBe('poco poco poco no');
    says('nand-montato', 'Si spegne con un pulsante solo', 'i11');
    for (const h of ['i5', 'j4']) expect(seen(lit(without('nand', h)))).toBe('sì sì no no');
    expect(seen(lit(without('nand', 'j10')))).toBe('sì no sì no');
    says('nand-montato', 'Resta acceso anche se premi A e B', 'BC547');
    for (const h of ['g4', 'g10']) expect(lit(swapped('nand', 'BC557', 'BC547', h))[3]).toBeGreaterThan(LOW);
    // l'allarme: dopo aver cancellato, mentre si preme A, dopo averlo lasciato
    expect(seen(told(turned('allarme', 'g14')))).toBe('no no no no no');
    says('allarme-montato', 'Quando lasci A si spegne, o quasi', 'da c4 a c10');
    for (const m of [swapped('allarme', 'BC547', 'BC557'), turned('allarme', 'g9'), without('allarme', 'c4')]) expect(seen(told(m).slice(1, 3))).toMatch(/^sì (no|poco)$/);
    says('allarme-montato', 'Fa sempre poca luce', 'da 10.000');
    expect(seen(told(swapped('allarme', '330', '10.000', 'i10')).slice(1, 3))).toBe('poco poco');
  });
  it('anche i guasti delle due luci', () => {
    const still = (mounts: Mount[]) => { const { on, end } = beats(mounts); return on.flat().length ? 'batte' : seen(end); };
    expect(still(swapped('lampeggio', 'BC547', 'BC557'))).toBe('no no');
    for (const h of ['f7', 'f12']) expect(still(without('lampeggio', h)), h).toBe('sì sì');
    for (const m of [turned('lampeggio', 'g2'), without('lampeggio', 'j6')]) expect(still(m)).toBe('no sì');
    // con un transistor girato una luce dura molto meno dell'altra
    const { all } = beats(turned('lampeggio', 'g6')), lasts = [0, 1].map((k) => all.reduce((s, r, i) => s + (i && r.led[k] > 2 ? r.t - all[i - 1].t : 0), 0)).sort((a, b) => a - b);
    expect(lasts[1] / lasts[0]).toBeGreaterThan(2);
  }, 20000);

  it('le fasce dicono il valore giusto, e le pagine avvisano dei pericoli', () => {
    const digit = ['#3a3640', '#8a5a34', '', '#f3953f'];
    for (const [ohm, [a, b, c]] of Object.entries(BANDS)) expect((digit.indexOf(a) * 10 + digit.indexOf(b)) * 10 ** digit.indexOf(c)).toBe(Number(ohm.replace('.', '')));
    for (const [left, right] of SPREADS) {
      const red = (id: string) => page(id).blocks.filter((b) => b.careful).map((b) => b.note!.replace(/\u00a0/g, ' '));
      expect(red(left).join(), left).toMatch(/Mai la presa di casa.*mai un filo da \+ a –/);
      // dove si salda c'è sempre l'avviso, e viene prima di dire come si fa
      if (right === 'and-or-montati') expect(text(right)).not.toMatch(/sald|stagno/);
      else expect(red(right).join(), right).toMatch(/adulto.*Occhiali.*finestra aperta.*senza piombo.*lavano le mani/);
    }
    const order = page('not-montato').blocks.map((b) => b.title);
    expect(order.indexOf('Il saldatore scotta!')).toBeLessThan(order.indexOf('E adesso si salda'));
  });
});

describe('i disegni', () => {
  it('ogni tratto è un numero vero e sta nel foglio', () => {
    const all = [...plans.flatMap(([id, p]) => rows(p).map((r) => [id, sketch(p, r)] as const)), ...Object.entries(SKETCHES).map(([id, f]) => [id, f()] as const)];
    for (const [id, d] of all) {
      expect(d.ink.length, id).toBeGreaterThan(4);
      // un confronto solo per disegno: i numeri sono decine di migliaia, e un expect per ognuno è troppo lento
      const wrong = d.ink.flatMap((i): (string | number)[] => {
        const nums = 'd' in i ? (i.d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number) : [i.x, i.y];
        if ('d' in i && /NaN|Infinity/.test(i.d)) return [i.d];
        return nums.filter((v, k) => !(v > -8 && v < (k % 2 ? d.h : d.w) + 8));
      });
      expect(wrong, id).toEqual([]);
    }
  });
  it('se si muove una leva, quello che non cambia resta fermo', () => {
    const lines = (r: Bit[]) => sketch(PLANS.orDentro, r).ink.flatMap((i) => ('d' in i ? [i.d] : []));
    const before = lines([0, 0]), after = new Set(lines([1, 0]));
    expect(before.filter((d) => after.has(d)).length).toBeGreaterThan(before.length * 0.75);
  });
  it('ogni leva dello schema si può toccare', () => {
    for (const [id, p] of plans) expect(new Set(sketch(p, rows(p)[0]).balls.map((b) => b.i)).size, id).toBe(p.levers);
  });
});

describe('le pagine', () => {
  it('ogni capitolo dopo il razzo ha almeno una pagina', () => {
    const from = PAGES.flatMap((p) => (p.lock ? [levelIndex(p.lock[0])] : []));
    for (const c of CHAPTERS.slice(8)) expect(from.some((i) => i >= c.from && i < c.to), c.name).toBe(true);
  });
  const locks = [...PAGES.flatMap((p) => [p.lock, ...p.blocks.map((b) => b.lock)]), ...RECAP.map((r) => r.lock)].filter((l): l is Lock => !!l);
  it('ogni pagina chiusa si apre con una stella che esiste', () => {
    for (const [id, star] of locks) expect(LEVELS[levelIndex(id)]?.stars[star], id + star).toBeTruthy();
  });
  it('un riquadro non si apre prima della sua pagina', () => {
    for (const p of PAGES) for (const b of p.blocks) if (p.lock && b.lock) expect(levelIndex(b.lock[0]), p.id).toBeGreaterThanOrEqual(levelIndex(p.lock[0]));
  });
  it('sono in numero pari, per il quaderno aperto su due pagine', () => {
    expect(PAGES.length % 2).toBe(0);
    expect(new Set(PAGES.map((p) => p.id)).size).toBe(PAGES.length);
  });
  it('la riga cerchiata all’inizio c’è nella tabella', () => {
    for (const p of PAGES) for (const b of p.blocks) if (b.table) {
      const now = opening(p), last = now[now.length - 1];
      expect(last.length, p.id).toBeGreaterThanOrEqual(b.table.levers);
      if (b.table.story) expect(now, p.id).toEqual(upTo(b.table.story, p.scene!));
    }
  });
});
