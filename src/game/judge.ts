import type { Scene } from './levels';

/** Quello che si è visto durante una scena, un valore per ogni istante: un bit per lampada, null se la macchina non si decide. */
export type Trail = (number | null)[];
export interface Verdict {
  ok: boolean;
  /** quello che resta scritto nel quaderno */
  value: number | null;
  /** che cosa non va, da dire dopo il nome della scena */
  wrong: string;
}
export interface Rules {
  /** il numero che fanno le lampade; dove non si conta è il valore così com'è */
  num: (o: number | null) => number | null;
  /** quello che devono fare alla fine, un bit per lampada */
  due: number;
  /** come si vedeva la macchina un attimo prima della scena */
  before: number | null;
  /** chi fa la cosa: «la freccia», «il dado» */
  who: string;
  /** che cosa c'è nei cassetti, in fila */
  notes?: number[];
  /** quale cassetto era aperto in ogni istante */
  doors?: number[];
}
/** «lo 0», «l’1», «il 2»: con «su» davanti diventa «sullo 0», «sull’1», «sul 2». */
const il = (n: number | null, su = false) => (n === 0 ? (su ? 'sullo ' : 'lo ') : n === 1 ? (su ? 'sull’' : 'l’') : su ? 'sul ' : 'il ') + n;
/** I valori uno dopo l'altro, senza ripetere quelli che restano fermi. */
const moves = (t: Trail) => t.filter((v, i) => !i || v !== t[i - 1]);
/** Quanti istanti resta ogni valore, senza contare il primo e l'ultimo: quelli possono essere tagliati a metà. */
const lasts = (t: Trail) => {
  const at = t.flatMap((v, i) => (i && v !== t[i - 1] ? [i] : []));
  return at.slice(1).map((x, i) => x - at[i]);
};
/** Dalle lampade alle note: la prima lampada vale 4. */
const chord = (o: number | null) => (o === null ? null : (o & 1 ? 4 : 0) | (o & 2 ? 2 : 0) | (o & 4 ? 1 : 0));

/** Dove conta il tempo non basta guardare come va a finire: si guarda tutta la scena. */
export function judge(s: Scene, trail: Trail, { num, due, before, who, notes, doors }: Rules): Verdict {
  const last = trail.at(-1) ?? null, no = (wrong: string): Verdict => ({ ok: false, value: last, wrong }), yes: Verdict = { ok: true, value: last, wrong: '' };
  const look = s.look, all = moves(trail).map(num);
  if (trail.includes(null)) return { ...no('qui la macchina cambia idea di continuo e non si ferma mai.'), value: null };
  // mentre il pulsante è giù si deve già vedere la cosa giusta: se arriva solo quando lo si lascia è un caso
  if (s.held && num(trail[0]) !== num(s.held.reduce((n: number, x, i) => n + (x << i), 0))) return no(`finché premi, ${who} fa ${num(trail[0])}. Deve fare ${s.held[0]}.`);
  if (look === 'blink') return new Set(trail.slice(-6)).size > 1 && all.length > 3 ? yes : no(`qui ${who} resta ${last ? 'accesa' : 'spenta'}. Deve lampeggiare.`);
  if (look === 'still') return all.length < 2 ? yes : no(`qui ${who} non si ferma.`);
  if (look === 'tune') {
    const step = (i: number) => Math.floor(i / 2) % notes!.length; // l'orologio dà un colpo ogni due battiti
    if (trail.every((o) => chord(o) === notes![0])) return no('la musica resta ferma al primo cassetto.');
    if (!trail.every((o, i) => chord(o) === notes![step(i)])) return no('le note escono in disordine. I cassetti si aprono in fila, dal primo all’ultimo.');
    // una melodia che si ripete può uscire giusta anche aprendo due volte gli stessi cassetti
    return !doors || doors.every((d, i) => d === step(i)) ? yes : no('le note sono giuste, ma qualche cassetto non si apre mai. Devono aprirsi tutti e otto, in fila.');
  }
  if (typeof look === 'object' && 'run' in look) {
    if (all.length < 2) return no(`qui ${who} sta fermo ${il(all[0], true)}.`);
    for (let i = 1; i < all.length; i++) {
      const next = (all[i - 1]! + 1) % look.run;
      if (all[i] !== next) return no(`dopo ${il(all[i - 1])} arriva ${il(all[i])}. Deve arrivare ${il(next)}.`);
    }
    if (all.length < look.run) return no(`${who} non arriva fino al ${look.run - 1}.`);
    // se il numero cambia a ogni battito, quando l'orologio si ferma ne può restare solo uno su due
    return lasts(trail).some((n) => n < 2) ? no(`${who} corre bene, ma quando lo lasci può fermarsi solo sui numeri pari. Deve potersi fermare su tutti.`) : yes;
  }
  if (typeof look === 'object') {
    const n = [before, ...trail].reduce((k: number, o, i, t) => k + (i && o && !t[i - 1] ? 1 : 0), 0);
    const wrong = look.balls
      ? `${n ? (n === 1 ? 'scende una biglia sola' : `scendono ${n} biglie`) : 'non scende nessuna biglia'}. Devono essere ${look.balls}.`
      : `${n === 1 ? 'scende un’altra biglia' : `scendono altre ${n} biglie`}. Senza un colpo non deve scendere niente.`;
    return { ok: n === look.balls, value: n, wrong };
  }
  // una macchina che lampeggia può trovarsi giusta per caso proprio alla fine: deve restarci
  if (s.beats && moves(trail.slice(-Math.ceil(trail.length / 2))).length > 1) return no(`qui ${who} lampeggia. Deve ${due ? 'restare accesa' : 'restare spenta'}.`);
  return last === due ? yes : no('');
}
