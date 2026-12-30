// La regia dei messaggi: una cosa alla volta, e se il gioco aspetta una mossa si vede quale.
import { reading, type Note, type Turn } from '../game/game.svelte';

/** Quello che il gioco ha da dire in questo momento. */
export interface Shown {
  /** cambia quando arriva un altro banco, o lo stesso da capo */
  bench: string;
  stars: string[];
  bubble: Note | null;
  task: string;
  turn: Turn | null;
}
interface Effects {
  /** un suono breve: c'è qualcosa di nuovo da leggere */
  say(): void;
  /** l'obiettivo è cambiato: la scritta si illumina */
  flash(): void;
  /** «tocca a te»: si muove quello che si può toccare; strong quando si aspetta già da un po' */
  call(t: Turn, strong: boolean): void;
}

/** Tempi in millisecondi. */
export const STAR = 1300, MORE = 350, ARRIVE = 800, THEN = 700, GLOW = 1100, IDLE = 6000, PATIENCE = 8000, REST = 15_000, FADE = 180;
type Slot = 'stars' | 'bubble' | 'flash' | 'call';

export class Cues {
  stars: string[] = $state.raw([]);
  bubble: Note | null = $state.raw(null);
  private was = { bench: '', bubble: '', task: '', turn: '', kind: '' };
  private turn: Turn | null = null;
  private timers = new Map<Slot, ReturnType<typeof setTimeout>>();
  /** quando finisce la stella: prima non parla nessuno */
  private quiet = 0;
  /** richiami già fatti senza che nessuno toccasse niente */
  private calls = 0;
  private words = '';

  constructor(private fx: Effects) {}

  private after(slot: Slot, ms: number, f: () => void) {
    this.drop(slot);
    if (ms <= 0) return f();
    this.timers.set(slot, setTimeout(() => {
      this.timers.delete(slot);
      f();
    }, ms));
  }
  private drop(slot: Slot) {
    clearTimeout(this.timers.get(slot));
    this.timers.delete(slot);
  }

  /** Da chiamare a ogni cambiamento: prima la stella, poi la risposta, poi l'obiettivo nuovo, poi il richiamo. */
  watch(s: Shown) {
    const now = Date.now(), { was } = this;
    const bubble = s.bubble ? `${s.bubble.n}|${s.bubble.text}` : '', turn = JSON.stringify(s.turn), kind = s.turn?.kind ?? '';
    const fresh = s.bench !== was.bench;
    if (fresh) for (const x of ['bubble', 'flash', 'call'] as const) this.drop(x);
    if (s.stars.length) {
      this.stars = [...this.stars, ...s.stars].slice(-3);
      this.quiet = now + STAR + MORE * (this.stars.length - 1);
      this.after('stars', this.quiet - now - FADE, () => (this.stars = []));
    }
    let wait = Math.max(0, this.quiet - now);

    const answers = bubble !== was.bubble, asks = fresh || s.task !== was.task;
    if (answers || asks) this.words = [answers && s.bubble ? s.bubble.text + ' ' + s.bubble.move : '', asks ? s.task : ''].join(' ').trim();
    if (answers) {
      this.bubble = null;
      if (!s.bubble) this.drop('bubble');
      else if (s.bubble.tone === 'calm') this.after('bubble', 0, () => (this.bubble = s.bubble));
      else {
        const late = wait > 0, { bubble: b } = s;
        // giusto e sbagliato hanno già il loro suono, se arrivano subito
        this.after('bubble', wait, () => {
          this.bubble = b;
          if (late || (b!.tone === 'info' && b!.n)) this.fx.say();
        });
        wait += THEN;
      }
    }
    if (asks) {
      const silent = fresh || (answers && !!s.bubble);
      this.after('flash', fresh ? Math.max(wait, ARRIVE) : wait, () => {
        this.fx.flash();
        if (!silent) this.fx.say();
      });
      wait = Math.max(wait, fresh ? ARRIVE : 0) + GLOW;
    }
    if (fresh || turn !== was.turn || answers) {
      this.turn = s.turn;
      this.calls = 0;
      // appena cambia che cosa toccare si fa vedere una volta, piano; poi solo se nessuno si muove
      if (s.turn && !s.turn.late && (fresh || kind !== was.kind)) this.after('call', Math.max(wait, THEN), () => this.call(false));
      else if (!this.timers.has('call') || turn !== was.turn || !s.turn) this.idle();
    }
    this.was = { bench: s.bench, bubble, task: s.task, turn, kind };
  }

  private call(strong: boolean) {
    if (this.turn) this.fx.call(this.turn, strong);
    if (strong) this.calls++;
    this.idle();
  }
  /** Il prossimo richiamo: prima si lascia il tempo di leggere, e dopo tre volte si insiste meno. */
  private idle() {
    this.drop('call');
    if (!this.turn) return;
    const ms = this.calls > 2 ? REST : this.calls ? IDLE : Math.min(PATIENCE, Math.max(IDLE, reading(this.words)));
    this.after('call', ms, () => this.call(true));
  }
  /** Chi gioca ha toccato qualcosa: si ricomincia ad aspettare. */
  touched() {
    this.calls = 0;
    this.idle();
  }
  close() {
    this.bubble = null;
  }
  stop() {
    for (const slot of [...this.timers.keys()]) this.drop(slot);
  }
}
