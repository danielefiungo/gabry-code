import { describe, expect, it } from 'vitest';
import { partOf, type Machine, type Wire } from '../src/game/circuit';
import { Game, LEVELS, levelIndex } from '../src/game/game.svelte';
import { HEIGHT } from '../src/scene/boxes';
import { Layout } from '../src/scene/layout';
import { tidy } from '../src/scene/tidy';

/** larghezza su altezza dello spazio del banco: telefoni in verticale e in orizzontale */
const PHONES = [0.72, 0.9, 1.25, 1.55];
const close = (l: Layout, wide = 2, tall = 1.45) => {
  const at = l.view.parts.map((p) => l.part(p)), s = l.partScale;
  return at.flatMap((a, i) => at.slice(0, i).filter((b) => Math.abs(a[0] - b[0]) < wide * s && Math.abs(a[1] - b[1]) < tall * s)).length;
};
const bench = (wires: string, kinds: ('NAND' | 'AND' | 'OR' | 'NOT')[]) => {
  const g = new Game(false);
  g.start(levelIndex('somma'), 0);
  for (const k of kinds) g.place(k);
  for (const w of wires.split(' ').filter(Boolean)) g.connect(...(w.split('>') as [string, string]));
  return g;
};
const phone = (g: Game, aspect: number) => {
  const l = new Layout();
  l.view = g.view;
  l.resize(aspect, true);
  return l;
};
/** Sposta i pezzi come fa il banco quando si coprono, finché c'è qualcosa da spostare. */
const settled = (g: Game, aspect: number) => {
  const l = phone(g, aspect);
  let n = 0;
  for (; n < 5; n++) {
    const at = l.apart();
    if (!at.size) break;
    g.spread(at);
    l.view = g.view;
  }
  return { l, n };
};
const roundsOf = (i: number) => {
  const x = LEVELS[i];
  return x.kind === 'build' ? x.rounds.length : x.kind === 'free' || (x.kind === 'explore' && x.use) ? 2 : 1;
};
const crossings = (l: Layout) => [...l.tracks(l.view.wires).values()].reduce((n, t) => n + t.hops.length, 0);
// un circuito qualunque, che non risolve il livello
const SEVEN = 'A>p1:0 A>p1:1 B>p2:0 A>p2:1 p1>p3:0 A>p3:1 p1>p4:0 p3>p4:1 p3>p5:0 B>p5:1 B>p6:0 p4>p6:1 p2>p7:0 p5>p7:1 p6>L2 p7>L1';
const seven = () => bench(SEVEN, Array(7).fill('NAND'));
/** collegamenti a caso, ma sempre gli stessi */
const random = (parts: number, seed: number) => {
  const next = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const pick = (n: number) => ['A', 'B', ...Array.from({ length: n - 1 }, (_, i) => `p${i + 1}`)][Math.floor(next() * (n + 1))];
  return Array.from({ length: parts }, (_, i) => `${pick(i + 1)}>p${i + 1}:0 ${pick(i + 1)}>p${i + 1}:1`).join(' ') + ` p${parts}>L1 p${parts - 1}>L2`;
};

describe('banco libero sul telefono', () => {
  it('le leve e le lampade stanno in alto, i pezzi sotto, e solo lì', () => {
    const g = seven();
    for (const aspect of PHONES) {
      const { l } = settled(g, aspect);
      expect(l.band).toBe(true);
      for (const p of l.view.parts) {
        const [x, y] = l.part(p);
        expect(y).toBeLessThan(l.top);
        expect(Math.abs(x)).toBeLessThan(l.W / 2);
      }
      for (const i of [0, 1]) expect(l.lever(i)[1]).toBeGreaterThan(l.top);
    }
    const l = phone(g, 0.9);
    l.resize(0.9, false);
    expect(l.band).toBe(false);
    const and = new Game(false);
    and.start(levelIndex('and'), 0);
    expect(phone(and, 0.9).band).toBe(false);
  });
  it('un posto sul banco e le sue coordinate salvate sono la stessa cosa', () => {
    for (const aspect of PHONES) {
      const l = phone(seven(), aspect);
      for (const p of [{ x: 0, y: 0 }, { x: 0.3, y: 0.8 }, { x: 1, y: 1 }]) {
        const q = l.norm(l.part(p));
        expect(q.x).toBeCloseTo(p.x, 5);
        expect(q.y).toBeCloseTo(p.y, 5);
      }
    }
  });
  it('anche con sette pezzi ognuno si prende dal centro', () => {
    for (const aspect of PHONES) {
      const { l } = settled(seven(), aspect);
      for (const p of l.view.parts) expect(l.grab(l.part(p))).toBe(p.id);
    }
  });
  it('un pezzo lasciato sopra un altro si mette accanto', () => {
    for (const aspect of PHONES) {
      const { l } = settled(seven(), aspect), at = l.settle(l.part(l.view.parts[2]), 'p5');
      for (const p of l.view.parts) {
        if (p.id === 'p5') continue;
        const o = l.part(p);
        expect(Math.abs(o[0] - at[0]) > 2 * l.partScale || Math.abs(o[1] - at[1]) > 1.45 * l.partScale).toBe(true);
      }
    }
  });
  it('fino a undici pezzi nessuno copre un altro, e dopo un passo il banco sta fermo', () => {
    for (const aspect of PHONES)
      for (let n = 2; n <= 11; n++) {
        const { l, n: steps } = settled(bench('', Array(n).fill('NAND')), aspect);
        expect([aspect, n, close(l, 2, n < 9 ? 1.45 : 1.2)]).toEqual([aspect, n, 0]);
        expect(steps).toBeLessThan(2);
      }
  });
  it('girare il telefono non fa perdere né pezzi né fili, e Annulla non se ne accorge', () => {
    const g = seven(), wires = JSON.stringify(g.wires);
    for (const aspect of [0.9, 1.55, 0.9]) expect(close(settled(g, aspect).l)).toBe(0);
    expect(g.parts).toHaveLength(7);
    expect(JSON.stringify(g.wires)).toBe(wires);
    g.undo(); // toglie l'ultimo filo collegato, non uno spostamento
    expect(g.wires).toHaveLength(15);
  });
  it('mentre i pezzi scivolano e si passano sopra, nessuno viene spostato', () => {
    const { l } = settled(seven(), 1.25), [a, b] = l.view.parts, p = l.part(a), q = l.part(b);
    l.shift = new Map([[a.id, [q[0] - p[0], q[1] - p[1]]]]);
    expect(l.part(a)).toEqual(l.part(b));
    expect(l.apart().size).toBe(0);
  });
  it('sui banchi del computer e del tablet i pezzi restano dove sono', () => {
    const l = new Layout();
    l.view = seven().view;
    l.resize(1.6, false);
    expect(l.apart().size).toBe(0);
    expect(l.flagged({ from: 'A' })).toBe(false);
  });
});

describe('livelli con tanti fili sul telefono', () => {
  const each = (f: (g: Game, name: string) => void) => {
    for (const id of ['tuttonand', 'scale', 'guasto']) {
      const g = new Game(false), at = levelIndex(id);
      g.start(at, 0);
      for (let r = 0; r < roundsOf(at); r++) {
        g.start(at, r);
        f(g, `${id} ${r}`);
      }
    }
  };
  it('leve in alto e bandierine, ma i pezzi restano al loro posto', () => each((g, name) => {
    for (const aspect of PHONES) {
      const l = phone(g, aspect);
      expect([name, l.band, l.view.loose, l.apart().size]).toEqual([name, true, false, 0]);
      expect([name, close(l, 2.4, 1.6)]).toEqual([name, 0]);
      for (const p of l.view.parts) {
        const [x, y] = l.part(p), left = l.flag(p.id + ':0')[0] - 0.36 * l.partScale;
        expect(left).toBeGreaterThan(l.left);
        expect(x + 1.5 * l.partScale).toBeLessThan(l.right);
        expect(y + 0.7 * l.partScale).toBeLessThan(l.top);
        expect(y - 0.7 * l.partScale - l.bottom).toBeGreaterThan(1.4); // sotto ci stanno i messaggi
      }
    }
  }));
  it('i fili che partono dalle leve sono tutti bandierine, gli altri si stendono', () => each((g, name) => {
    const l = phone(g, 0.9), flags = l.view.wires.filter((w) => l.flagged(w)), rest = l.view.wires.filter((w) => !l.flagged(w));
    expect([name, flags.every((w) => w.from === 'A' || w.from === 'B')]).toEqual([name, true]);
    expect([...l.tracks(l.view.wires).keys()].sort()).toEqual(rest.map((w) => `${w.from}>${w.to}`).sort());
  }));
  it('su tablet e computer il banco è quello di sempre', () => each((g) => {
    const l = new Layout();
    l.view = g.view;
    l.resize(1.6, false);
    expect([l.band, l.view.wires.some((w) => l.flagged(w))]).toEqual([false, false]);
  }));
  it('negli altri livelli non cambia niente nemmeno sul telefono', () => {
    const wide = LEVELS.flatMap((x, i) => {
      const g = new Game(false);
      g.start(i, 0);
      return Array.from({ length: roundsOf(i) }, (_, r) => (g.start(i, r), phone(g, 0.9).band ? x.id : ''));
    });
    expect([...new Set(wide)].filter(Boolean)).toEqual(['tuttonand', 'scale', 'guasto', 'inventa', 'somma', 'uguali', 'lavatrice', 'segreto', 'dado', 'castello', 'giudici', 'gommone', 'compleanno', 'calcolatrice', 'matta', 'museo', 'fermata', 'primo', 'foto', 'freccia', 'comodino', 'pecore', 'tornello', 'dadoluce', 'asciugamani', 'biglie', 'cassetti', 'diario', 'finestre', 'carillon']);
  });
});

it('i morsetti di due pezzi diversi non si toccano, e nessuno finisce sopra un altro pezzo, in nessun formato', () => {
  const formats: [number, boolean][] = [...PHONES.map((a): [number, boolean] => [a, true]), [1.2, false], [1.4, false], [1.6, false], [1.9, false]];
  LEVELS.slice(levelIndex('foto')).forEach((x) => {
    for (let r = 0; r < roundsOf(levelIndex(x.id)); r++) {
      const g = new Game(false);
      g.start(levelIndex(x.id), r);
      for (const [aspect, small] of formats) {
        const l = new Layout();
        l.view = g.view;
        l.resize(aspect, small);
        const pins = l.pins().map((t) => ({ owner: t[0] === 'p' ? partOf(t) : t, at: l.pin(t) }));
        const near = pins.flatMap((a, i) => pins.slice(0, i).filter((b) => a.owner !== b.owner).map((b) => Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1])));
        expect(Math.min(...near), `${x.id} ${r}, ${aspect}`).toBeGreaterThan(0.5);
        for (const p of g.view.parts) {
          const [x0, y0] = l.part(p), k = l.scaleOf(p.id), high = HEIGHT[p.type as Machine] ?? 1.44;
          const over = pins.filter((q) => q.owner !== p.id && Math.abs(q.at[0] - x0) < 0.95 * k + 0.1 && Math.abs(q.at[1] - y0) < (high / 2) * k + 0.1).map((q) => q.owner);
          expect([x.id, r, aspect, p.id, over]).toEqual([x.id, r, aspect, p.id, []]);
        }
      }
    }
  });
});

describe('«Riordina»', () => {
  const sorted = (g: Game, aspect: number) => {
    const { l } = settled(g, aspect), before = crossings(l), at = tidy(l);
    g.arrange(at);
    l.view = g.view;
    return { l, at, before };
  };
  it('ogni pezzo ha il suo posto, sul banco, senza coprirne un altro', () => {
    for (const aspect of PHONES)
      for (const n of [2, 4, 7, 11]) {
        const { l } = sorted(bench(random(n, n * 7), Array(n).fill('NAND')), aspect);
        expect([aspect, n, close(l, 2, n < 9 ? 1.45 : 1.2), l.apart().size]).toEqual([aspect, n, 0, 0]);
        for (const p of l.view.parts) expect(Math.min(p.x, p.y, 1 - p.x, 1 - p.y)).toBeGreaterThanOrEqual(-1e-6);
      }
    // prova molte disposizioni per davvero: su un computer lento servono più dei 5 secondi soliti
  }, 30_000);
  it('i fili si incrociano meno di prima', () => {
    let before = 0, after = 0;
    for (const seed of [1, 2, 3, 4, 5]) {
      const r = sorted(bench(random(7, seed), Array(7).fill('NAND')), 0.9);
      before += r.before;
      after += crossings(r.l);
    }
    expect(after).toBeLessThan(before / 2);
  });
  it('premuto due volte non cambia più niente', () => {
    const g = seven(), { l, at } = sorted(g, 0.9);
    expect([...tidy(l)]).toEqual([...at]);
    g.arrange(tidy(l));
    expect(g.bubble?.text).toBe('I pezzi sono già in ordine.');
  });
  it('non tocca i collegamenti né le prove fatte, e Annulla rimette i pezzi dov’erano', () => {
    const g = seven();
    settled(g, 0.9);
    g.setRow([0, 1]);
    g.setRow([1, 1]);
    const seen = JSON.stringify(g.seen), wires = JSON.stringify(g.wires), was = JSON.stringify(g.parts);
    sorted(g, 0.9);
    expect(JSON.stringify(g.parts)).not.toBe(was);
    expect([JSON.stringify(g.seen), JSON.stringify(g.wires)]).toEqual([seen, wires]);
    g.undo();
    expect([JSON.stringify(g.parts), JSON.stringify(g.seen)]).toEqual([was, seen]);
  });
  it('Annulla su un filo, invece, chiede di rifare le prove', () => {
    const g = seven();
    g.disconnect('p7:1');
    g.setRow([1, 1]);
    g.undo();
    expect(Object.keys(g.seen).length).toBeLessThanOrEqual(1);
    expect(g.wires.some((w: Wire) => partOf(w.to) === 'p7' && w.to === 'p7:1')).toBe(true);
  });
});
