<script lang="ts">
  import { onDestroy, untrack } from 'svelte';
  import { fade } from 'svelte/transition';
  import { MediaQuery } from 'svelte/reactivity';
  import { COMPS, isGate, meaningOf, nameOf, type Piece } from '../game/circuit';
  import type { Game, Turn } from '../game/game.svelte';
  import type { Rect } from '../scene/stage';
  import type { Round, Scene } from '../game/levels';
  import Comic from './Comic.svelte';
  import Icon from './Icon.svelte';
  import LeverCard from './LeverCard.svelte';
  import MiniTable from './MiniTable.svelte';
  import Notebook from './Notebook.svelte';
  import Melody from './Melody.svelte';
  import Prize from './Prize.svelte';
  import Prove from './Prove.svelte';
  import Star from './Star.svelte';
  import Stories from './Stories.svelte';
  import Sums from './Sums.svelte';
  import Tune from './Tune.svelte';
  import { Cues, FADE } from './cues.svelte';

  let { game, thumbs, controls, onhole, ondrag, ontidy, onpanels, onsay, oncall }: {
    game: Game;
    thumbs: Record<Piece, string>;
    controls: import('svelte').Snippet;
    onhole: (r: Rect) => void;
    ondrag: (g: Piece, e: PointerEvent) => void;
    /** rimette in ordine i pezzi sul banco */
    ontidy: () => void;
    /** disegna le vignette del fumetto */
    onpanels: (r: Round, scenes: Scene[]) => string[];
    onsay: () => void;
    /** «tocca a te», per le cose che stanno sul banco */
    oncall: (t: Turn, strong: boolean) => void;
  } = $props();

  // le stesse misure delle regole in fondo al file e in Notebook.svelte
  const upright = new MediaQuery('(max-width: 899px) and (orientation: portrait), (max-width: 699px) and (min-height: 521px)');
  const lying = new MediaQuery('(max-height: 520px) and (orientation: landscape)');
  /** telefono in verticale */
  const slim = new MediaQuery('(max-width: 599px) and (min-height: 521px)');
  const phone = $derived(upright.current || lying.current);
  /** sui telefoni il quaderno è un taccuino piccolo, e si apre in grande solo quando serve: lo spazio è del banco */
  const folded = $derived(slim.current || lying.current);
  /** sul telefono, dove ci sono tanti fili, il banco si prende tutto lo spazio che c'è (vedi `band` in layout.ts) */
  const wide = $derived(folded && game.wide);

  let hole: HTMLDivElement, air: HTMLDivElement;
  /** sul telefono il banco è largo quanto lo schermo: lo spazio che avanza sopra è per le risposte, così non lo coprono */
  let room = $state(0);
  /** dove finisce il banco: le pagine del quaderno che scendono si fermano prima */
  let floor = $state(0);
  $effect(() => {
    const report = () => {
      const a = air.getBoundingClientRect();
      // dove il banco si prende tutto, resta solo il posto per il pomello delle leve quando sono su
      room = !slim.current ? 0 : wide ? 12 : Math.round(Math.max(0, Math.min(76, a.height - a.width * 0.8)));
      hole.style.marginTop = room + 'px';
      const r = hole.getBoundingClientRect();
      floor = r.bottom;
      onhole({ x: r.x, y: r.y, w: r.width, h: r.height });
    };
    const ro = new ResizeObserver(report);
    ro.observe(air);
    ro.observe(document.body);
    report();
    return () => ro.disconnect();
  });

  const mystery = $derived(game.level.kind === 'mystery');

  // un tocco sulla cassetta aggiunge il pezzo; un trascinamento lo porta sul banco
  let start: [number, number] | null = null;
  let dragged = false;
  function press(g: Piece, e: PointerEvent) {
    dragged = false;
    start = [e.clientX, e.clientY];
    if (e.button || mystery) return;
    (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
    ondrag(g, e);
  }
  function slide(e: PointerEvent) {
    if (start && Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 8) dragged = true;
  }
  function tap(g: Piece) {
    if (!dragged) game.place(g);
    start = null;
    dragged = false;
  }

  /** quando è arrivata la vittoria: «Avanti» compare dove un attimo prima c'era «Prova tutto» */
  let won = 0;
  $effect(() => {
    if (game.phase === 'ok') won = performance.now();
  });

  /** Sul telefono le tabelle non stanno sotto i pezzi: sono già nella pagina «Pezzi» del quaderno. */
  function act(id: string) {
    // il tocco era per le prove appena finite: finché i tocchi continuano, si aspetta
    const now = performance.now();
    if ((id === 'next' || id === 'prize') && now - won < 900) return void (won = Math.max(won, now - 400));
    if (id === 'tables' && folded) {
      game.page = 'pezzi';
      opened = true;
    } else if (id === 'tables' && phone) game.page = game.page === 'pezzi' ? 'prove' : 'pezzi';
    else game.act(id);
  }
  /** sul telefono: il quaderno grande, sopra il banco */
  let opened = $state(false);
  let bookButton: HTMLButtonElement | undefined = $state();
  $effect(() => {
    void [bench, game.bookHidden];
    opened = false;
  });
  // chi tocca una storia vuole vedere il banco; mentre si recita il quaderno si può riaprire
  const reciting = $derived(!!game.telling);
  $effect(() => {
    if (reciting) opened = false;
  });
  // un trucco nuovo non apre il quaderno da solo: si fa notare il suo pulsante
  $effect(() => {
    if (game.page === 'trucchi') untrack(() => bookButton && !opened && beckon(bookButton, true, 1600));
  });
  /** In verticale le altre pagine del quaderno scendono sopra il banco: un tocco sul banco le richiude. */
  function uncover(e: PointerEvent) {
    if ((e.target as HTMLElement).tagName !== 'CANVAS') return;
    if (folded) opened = false;
    else if (upright.current && game.page !== 'prove') game.page = 'prove';
  }

  let root: HTMLDivElement, order: HTMLElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const cues = new Cues({
    say: () => onsay(),
    // la scheda si solleva e l'evidenziatore ripassa la mossa da fare
    flash: () => {
      if (!still.matches) order.animate([{}, { transform: 'translateY(-3px) scale(1.012)', offset: 0.3 }, {}], { duration: 520, easing: 'ease-out' });
      order.querySelector('.move')?.animate([{ backgroundSize: still.matches ? '100% 100%' : '0% 100%' }, { backgroundSize: '100% 100%' }], { duration: 900, easing: 'ease-in-out' });
    },
    call: (t, strong) => {
      const where = { action: `[data-act='${t.at[0]}']`, cards: '.cards [data-open]', tray: '.tray:not(.cards) button, .notes [data-free]' }[t.kind as string];
      if (!where) return oncall(t, strong);
      root.querySelectorAll(where).forEach((el, i) => beckon(el, strong, i * 90));
    },
  });
  /** Un pulsante che si fa notare: due saltelli, tre e più alti se si aspetta da un po'. */
  function beckon(el: Element, strong: boolean, delay: number) {
    const s = getComputedStyle(el).boxShadow, up = strong ? 10 : 5, k = strong ? 1.1 : 1.05;
    const hop = (y: number, z: number) => (still.matches ? {} : { transform: `translateY(${-y}px) scale(${z})` });
    el.animate(
      [{ boxShadow: `${s}, 0 0 0 0 #fff`, ...hop(0, 1) }, { boxShadow: `${s}, 0 0 0 5px #fff`, ...hop(up, k), offset: 0.4 }, { boxShadow: `${s}, 0 0 0 11px #fff0`, ...hop(0, 1) }],
      { duration: 620, iterations: strong ? 3 : 2, delay, easing: 'ease-in-out' },
    );
  }
  const said = $derived(cues.bubble);
  /** L'obiettivo in due parti: prima il perché, poi la mossa, che è sempre l'ultima frase. Se è finito, «Fatto!» lo dice il timbro. */
  const goal = $derived.by(() => {
    const all = game.finished ? game.task.replace(/^Fatto! /, '') : game.task;
    const cut = all.match(/^(.*[.!?]»?)\s+(\S[^.!?]*[.!?]+)$/);
    return cut ? { why: cut[1], move: cut[2] } : { why: '', move: all };
  });
  /** la mossa è già scritta sulla scheda, e il pulsante è quello giallo: il foglietto non la ripete */
  const told = $derived(said?.tone !== 'bad' && game.turn?.kind === 'action');
  const ICONS: Record<string, 'power' | 'bulb' | 'table' | 'again' | 'box' | 'next' | 'check' | 'book'> = {
    test: 'power', hint: 'bulb', tables: 'table', restart: 'again', first: 'again', clear: 'again', ask: 'again', 'mystery-again': 'again', 'slow-restart': 'again', inside: 'box', pack: 'box', notes: 'book', 'slow-end': 'check',
  };
  const bench = $derived(game.view.key + '/' + game.round);
  $effect(() => {
    if (game.comic) return; // si parla dopo il fumetto
    const now = { bench, stars: [...game.newStars], bubble: game.bubble, task: game.task, turn: game.turn };
    untrack(() => {
      if (now.stars.length) game.newStars = [];
      cues.watch(now);
    });
  });
  onDestroy(() => cues.stop());

  /** Mentre si lavora sul banco la risposta si fa da parte; se diceva che qualcosa non va, l'ha letta chi si rimette all'opera. */
  let pressing = $state(false);
  function work(e: PointerEvent) {
    cues.touched();
    pressing = (e.target as HTMLElement).tagName === 'CANVAS';
    if (pressing && game.phase === 'try' && said?.tone === 'bad') cues.close();
  }
</script>

<svelte:window
  onpointermove={slide}
  onpointerdowncapture={work}
  onkeydowncapture={() => cues.touched()}
  onpointerup={() => { pressing = false; setTimeout(() => (dragged = false)); }}
  onpointercancel={() => (pressing = false)}
  onpointerdown={uncover}
/>

{#snippet peek()}
  <div class={{ peek: true, shut: game.bookHidden }} style:--rows={game.rows.length}>
    {#if game.bookHidden}<button onclick={() => game.openBook()}>Apri il quaderno</button>
    {:else}{#if game.sheet === 'stories'}<Stories {game} mini />{:else if game.sheet === 'sums'}<Sums {game} mini />{:else if game.sheet === 'tune'}<Tune {game} mini />{:else}<Prove {game} mini />{/if}<button class="cover" aria-label="Apri il quaderno grande" onclick={() => (opened = true)}></button>{/if}
  </div>
{/snippet}

<div class={{ play: true, boxed: game.boxed, wide, loose: game.loose, tune: game.sheet === 'tune' }} bind:this={root} style:--floor="{floor}px" style:--note="{[148, 168, 196][+(game.columns.length > 5) + +(game.columns.length > 7)]}px">
  <!-- la scheda di lavoro: che cosa c'è da fare, sempre qui -->
  <section class={{ order: true, done: game.finished }} bind:this={order}>
    <div class="text">
      {#if slim.current}
        {@render peek()}
      {:else}{#key game.title}<h2><small>{game.cur + 1}</small><b>{game.title}</b>{#if game.loose}<em>{game.parts.length === 1 ? '1 pezzo' : `${game.parts.length} pezzi`}</em>{/if}</h2>{/key}{/if}
      <p class="task" aria-live="polite">{#if goal.why}{goal.why}{' '}{/if}<b class="move">{goal.move}</b>{#if game.def?.comic && !game.finished}{' '}<button class="again" disabled={game.busy} onclick={() => (game.comic = true)}><Icon name="comic" />Guarda</button>{/if}</p>
      {#if mystery}
        <div class="streak">Di fila {#each [0, 1, 2] as i}<u class={{ y: i < game.streak }}></u>{/each}</div>
      {/if}
      {#if game.counting && game.phase === 'ok'}
        <label>Come la chiami? <input name="nome-macchina" maxlength="12" autocomplete="off" bind:value={game.save.name} onchange={() => game.store()} /></label>
      {/if}
    </div>
    {#if game.finished}<i class="stamp">Fatto!</i>{/if}
  </section>
  <nav>
    {@render controls()}
    {#if slim.current}
      <h2><small>{game.cur + 1}</small><span><b>{game.title}</b><i>{#each game.stars(game.level.id) as s}<Star on={s} size={14} />{/each}{#if game.loose}<em>{game.parts.length === 1 ? '1 pezzo' : `${game.parts.length} pezzi`}</em>{/if}</i></span></h2>
    {/if}
    {#if folded}
      <button class="ic flip" bind:this={bookButton} aria-label={opened ? 'Chiudi il quaderno' : 'Apri il quaderno'} aria-expanded={opened} onclick={() => (opened = !opened)}><Icon name={opened ? 'close' : 'book'} /></button>
    {/if}
  </nav>
  {#if lying.current}{@render peek()}{/if}

  {#if game.comic}{#key bench}<Comic {game} {onpanels} />{/key}{/if}
  {#if game.prize && game.gift}<Prize {game} page={game.gift} />{/if}
  <div class="hole" bind:this={hole}></div>
  <div class="air" bind:this={air}>
    {#if cues.stars.length}
      <div class="toast" out:fade={{ duration: FADE }}>{#each cues.stars as t}<span><Star on={true} size={34} /><i>Stella presa!<b>{t}</b></i></span>{/each}</div>
    {/if}
    <!-- le risposte stanno appena sotto la scheda; in basso se quello di cui parlano sta in alto -->
    <div class={{ talk: true, low: wide || (said?.low && room < 56), count: game.counting, aside: pressing }} role="status">
      {#if said}
        {#key said.tone === 'calm' ? 'calm' : said.n + said.text}
          <button class={['bubble', said.tone]} onclick={() => cues.close()}>
            {#if said.tone !== 'calm'}<u><Icon name={said.tone === 'good' ? 'check' : said.tone === 'bad' ? 'again' : 'bulb'} /></u>{/if}
            <span>{said.text}{#if said.move && !told}{' '}<b>{said.move}</b>{/if}</span>
          </button>
        {/key}
      {/if}
    </div>
  </div>

  <!-- la cassetta: quello che si può prendere o scegliere -->
  {#if game.sheet === 'tune'}
    <section class="box" aria-label={game.boxLabel}><h3>{game.boxLabel}</h3><Melody {game} /></section>
  {:else if game.cards.length || game.tray.length}
    <section class="box" aria-label={game.boxLabel}>
      <h3>{game.boxLabel}</h3>
      {#if game.cards.length}
        <div class="tray cards" style="--n:{game.cards.length}">
          {#each game.cards as c, i}
            <button data-open={c.out === null || undefined} class={{ lit: c.out === 1, dark: c.out === 0 }} aria-label="{c.wire === undefined ? game.describe(c.levers) : c.wire ? 'filo C acceso' : 'filo C spento'}{c.out === null ? '' : game.about === 'ponte' ? (c.out ? ': ponte unito' : ': ponte staccato') : c.out ? ': accesa' : ': spenta'}" onclick={() => game.choose(i)}><LeverCard card={c} arrow={game.columns.some((c) => c.arrow)} bridge={game.about === 'ponte'} /></button>
          {/each}
        </div>
      {/if}
      {#if game.tray.length}
        <div class="tray" style="--n:{game.tray.length}">
          {#each game.tray as g}
            <button aria-label="{nameOf(g)}: {meaningOf(g)}" disabled={game.busy || !!game.slow} onpointerdown={(e) => press(g, e)} onclick={() => tap(g)}>
              <img src={thumbs[g]} alt="" draggable="false" />
              {#if isGate(g)}<span class="mean">{mystery ? 'È ' + g : meaningOf(g)}</span>{:else}<span>{COMPS[g].name}</span>{/if}
              {#if game.tables && isGate(g) && !game.free && !phone}<MiniTable gate={g} known={game.knows(g)} />{/if}
            </button>
          {/each}
        </div>
      {/if}
    </section>
  {/if}

  <!-- non sta tra i pulsanti in basso: con l'indizio e «Ricomincia» sarebbero sei in fila -->
  {#if wide && game.loose && game.phase === 'try' && game.parts.length > 1 && game.wires.length}<button class="tidy" disabled={game.busy || !!game.slow || !game.editable} onclick={ontidy}><Icon name="tidy" />Riordina</button>{/if}

  <div class="side">
    {#if !folded || opened}<aside><Notebook {game} {thumbs} /></aside>{/if}
    <!-- i pulsanti stanno sempre qui: quello giallo porta avanti, gli altri aiutano -->
    <div class="actions">
      {#each game.actions as a (a.id)}
        <button data-act={a.id} class={{ main: a.main, wait: a.wait }} style:--wait="{a.wait}ms" disabled={game.busy && a.id !== 'test'} onclick={() => act(a.id)}>{#if a.main && a.id !== 'test'}<span>{a.label}</span><Icon name={a.id === 'prize' ? 'book' : 'next'} />{:else}<Icon name={ICONS[a.id] ?? 'next'} /><span>{a.id === 'tables' && phone ? 'Tabelle' : a.label}</span>{/if}</button>
      {/each}
      {#if game.canSlow || (game.stepped && game.busy && !game.twin)}<button disabled={!game.canSlow} onclick={() => game.act('slow')}><Icon name="step" /><span>Passo passo</span></button>{/if}
      {#if game.loose || game.def?.editable}<button disabled={!game.canUndo || game.busy || !!game.slow || !game.editable} onclick={() => game.undo()}><Icon name="undo" /><span>Annulla</span></button>{/if}
    </div>
  </div>
</div>

<style>
  /* Tutto sta appoggiato sul tavolo. Si legge sulla carta (la scheda in alto, il quaderno a destra), si prende dalla cassetta
     sotto il banco, si preme in basso a destra. */
  .play { --lift: 0 9px 20px #1a0c0470; position: fixed; inset: 0; display: grid; gap: 8px 16px; padding: calc(12px + var(--safe-t)) 16px calc(14px + var(--safe-b)); pointer-events: none; grid-template: 'order nav' auto 'order side' auto 'hole side' minmax(0, 1fr) 'box side' auto / minmax(0, 1fr) 316px; }
  .play > * { pointer-events: auto; }
  nav { grid-area: nav; z-index: 4; display: flex; justify-content: space-between; }
  .play > .side { grid-area: side; display: flex; flex-direction: column; gap: 18px; min-height: 0; pointer-events: none; }
  .side > * { pointer-events: auto; }
  aside { flex: 0 1 auto; display: flex; min-height: 0; }
  aside > :global(*) { flex: 1; max-height: 100%; }
  .hole, .air { grid-area: hole; position: relative; }
  .play > .hole, .play > .air, .air > :global(*) { pointer-events: none; }

  /* la scheda di lavoro: un cartellino di carta fermato con il nastro, come i disegni sul tavolo */
  .order { grid-area: order; position: relative; z-index: 3; display: flex; align-items: center; gap: 16px; min-height: 108px; margin: 6px 4px 0; padding: 13px 22px 15px 20px; background: #fffdf6; border-radius: 5px; box-shadow: 0 1px 0 #d9c8a6, var(--lift); }
  .order::before, .order::after { content: ''; position: absolute; top: -9px; width: 74px; height: 22px; background: #e8d9b4d9; box-shadow: 0 1px 2px #0003; }
  .order::before { left: -20px; transform: rotate(-24deg); }
  .order::after { right: -20px; transform: rotate(24deg); }
  .text { flex: 1; }
  h2 { display: flex; align-items: center; gap: 9px; font-size: 17px; font-weight: 600; line-height: 1.2; margin-bottom: 5px; }
  h2 b { font-weight: inherit; }
  small { flex: none; display: inline-grid; place-items: center; min-width: 27px; height: 27px; border-radius: 50%; background: var(--ink); color: #fff; font-size: 15px; font-weight: 800; }
  em { flex: none; font: 600 14px Lexend, sans-serif; background: var(--paper2); border-radius: 14px; padding: 4px 11px; margin-left: 4px; }
  .task { font-size: 19px; line-height: 1.42; text-wrap: pretty; }
  /* la mossa da fare, ripassata con l'evidenziatore */
  .move { font-weight: 600; padding: 1px 3px; margin-inline: -3px; border-radius: 3px; background: linear-gradient(#ffe36e, #ffe36e) 0 0 / 100% 100% no-repeat; }
  /* riapre il fumetto: è piccolo per stare in fondo alla frase, ma si tocca anche appena fuori */
  .again { position: relative; display: inline-flex; align-items: center; gap: 5px; min-height: 0; margin-left: 4px; padding: 3px 10px 3px 7px; font-size: 0.8em; border-radius: 9px; background: var(--paper2); box-shadow: 0 2px 0 var(--edge); vertical-align: 1px; white-space: nowrap; }
  .again::after { content: ''; position: absolute; inset: -9px -6px; }
  .again :global(svg) { width: 17px; height: 17px; }
  .stamp { flex: none; margin-right: 6px; padding: 5px 14px 6px; font: 800 25px/1 Lexend, sans-serif; color: #1f7a49; border: 4px solid; border-radius: 9px; transform: rotate(-9deg); animation: stamp 0.34s cubic-bezier(0.5, 0, 0.9, 0.6) both; }
  @keyframes stamp { from { transform: rotate(-20deg) scale(2.6); opacity: 0; } }
  .streak { display: flex; gap: 6px; align-items: center; margin-top: 7px; font-size: 15px; }
  .streak u { width: 18px; height: 18px; border-radius: 50%; border: 2px solid var(--ink); }
  .streak u.y { background: var(--on); }
  label { display: flex; align-items: center; gap: 8px; margin-top: 8px; font-size: 16px; white-space: nowrap; }
  input { font: 600 17px Lexend, sans-serif; flex: 0 1 9em; width: 0; padding: 6px 10px; border: 2px solid var(--ink); border-radius: 8px; text-transform: uppercase; color: var(--ink); background: #fff; }

  /* le risposte: foglietti appoggiati davanti alla scheda, con la sua stessa ombra */
  .toast, .talk { position: absolute; inset: 6px 0 auto; z-index: 4; display: grid; justify-items: center; gap: 6px; }
  .toast { z-index: 5; }
  .toast span { display: flex; align-items: center; gap: 8px; background: var(--paper); padding: 6px 18px 6px 10px; border-radius: 24px; box-shadow: 0 6px 18px #0006; animation: pop 0.5s cubic-bezier(0.3, 1.7, 0.5, 1) both; }
  .toast i { font: 400 14px/1.25 Lexend, sans-serif; }
  .toast b { display: block; font-size: 17px; font-weight: 600; }
  .talk { transition: opacity 0.15s; }
  .talk.low { inset: auto 0 8px; }
  .talk.aside { opacity: 0.25; }
  .bubble { pointer-events: auto; position: relative; display: flex; align-items: center; gap: 11px; min-height: 0; max-width: min(100%, 660px); padding: 10px 18px 10px 11px; font-weight: 400; font-size: 18px; line-height: 1.34; text-align: left; background: #fff3b8; border-radius: 5px; box-shadow: 0 1px 0 #0003, var(--lift); transform-origin: top; animation: slip 0.36s cubic-bezier(0.3, 1.4, 0.5, 1) both; }
  .bubble:active:not(:disabled) { box-shadow: 0 5px 12px #1a0c0480; }
  /* la punta verso la scheda da cui parla il gioco */
  .bubble::before { content: ''; position: absolute; left: 50%; top: -9px; margin-left: -12px; border: solid transparent; border-width: 0 12px 10px; border-bottom-color: #fff3b8; }
  /* tra i cartellini con i numeri */
  .count .bubble { max-width: max(300px, 54%); }
  .low .bubble { animation-name: pop; }
  .low .bubble::before, .calm::before { display: none; }
  @keyframes slip { from { transform: translateY(-8px) scale(0.92); opacity: 0; } }
  @keyframes pop { from { transform: scale(0.3); opacity: 0; } }
  .bubble b { font-weight: 800; }
  .bubble u { flex: none; display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: var(--ink); color: #fff; text-decoration: none; }
  .bubble.good { background: #d8f3d0; }
  .bubble.good::before { border-bottom-color: #d8f3d0; }
  .good u { background: #23794a; }
  .bubble.bad { background: #ffdccf; }
  .bubble.bad::before { border-bottom-color: #ffdccf; }
  .bad u { background: #bb3b19; }
  .bubble.calm { background: #2a1a12e0; color: #fff; padding: 7px 18px; border-radius: 18px; box-shadow: none; animation: none; }

  /* la cassetta dei pezzi, con l'etichetta di nastro */
  .box { grid-area: box; justify-self: center; position: relative; width: fit-content; max-width: 100%; margin-top: 12px; padding: 17px 12px 14px; background: #38302f; border-radius: 16px; box-shadow: inset 0 0 0 3px #564a47, inset 0 9px 14px #0008, 0 9px 20px #1a0c0480; }
  h3 { position: absolute; z-index: 1; pointer-events: none; left: 18px; top: -13px; padding: 3px 14px 4px; font-size: 15.5px; font-weight: 600; line-height: 1.25; background: #f0e2bd; box-shadow: 0 1px 3px #0006; transform: rotate(-1.2deg); white-space: nowrap; }
  .tray { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 158px)); gap: 10px; }
  .tray button { touch-action: none; cursor: grab; padding: 5px 6px 9px; font-weight: 600; font-size: 15px; line-height: 1.2; display: flex; flex-direction: column; align-items: center; gap: 1px; border-radius: 10px; box-shadow: 0 4px 0 #b99b6c; }
  .tray button:active:not(:disabled) { box-shadow: 0 1px 0 #b99b6c; }
  .tray.cards button { cursor: pointer; padding: 9px 8px; transition: background 0.2s; }
  .cards .lit { background: #fff0a0; }
  .cards .dark { background: #b9b2ad; }
  .tray img { width: 92px; max-width: 100%; height: auto; pointer-events: none; }

  .actions { flex: none; display: flex; flex-wrap: wrap; gap: 11px 10px; margin-top: auto; }
  .actions:empty { display: none; }
  .actions button { flex: 1 1 40%; min-width: min-content; white-space: nowrap; display: flex; align-items: center; justify-content: center; gap: 6px; min-height: 50px; padding: 6px 7px; font-size: 15.5px; line-height: 1.15; }
  .actions button :global(svg) { flex: none; width: 21px; height: 21px; }
  /* spento, ma sempre un oggetto pieno: il tavolo non si vede attraverso */
  .actions button:disabled { opacity: 1; background: #d9cdb8; color: #2a1a1273; }
  .actions .main:disabled { background: #e5cf7a; }
  .actions .main { order: -1; flex-basis: 100%; min-height: 66px; font-size: 22px; font-weight: 800; border-radius: 18px; box-shadow: 0 6px 0 #b77e06, 0 12px 20px #1a0c0460; }
  .actions .main:active:not(:disabled) { box-shadow: 0 2px 0 #b77e06; }
  .actions .main :global(svg) { width: 27px; height: 27px; }
  /* il pulsante si riempie: quando è pieno si preme da solo */
  .actions .wait { background: linear-gradient(var(--on) 0 0) 0 0 / 100% 100% no-repeat #fff3b8; animation: fill var(--wait) linear; }
  @keyframes fill { from { background-size: 0% 100%; } }

  /* rimette in ordine il banco: sta attaccato al banco, accanto all'etichetta della cassetta */
  .tidy { display: flex; align-items: center; justify-content: center; gap: 6px; font-size: 14px; padding: 2px 12px; }
  .tidy :global(svg) { width: 18px; height: 18px; }
  .tidy:disabled { opacity: 1; background: #d9cdb8; color: #2a1a1273; }

  /* il taccuino dei telefoni: piccolo, sempre in vista; un tocco lo apre in grande */
  .peek { position: relative; padding: 3px 3px 3px 14px; background: radial-gradient(circle, var(--wood) 2.6px, #0000 3.1px) 2px 3px / 9px 15px repeat-y, var(--paper2); border-radius: 5px 11px 11px 5px; box-shadow: 0 3px 0 var(--edge), 0 5px 10px #1a0c0433; }
  .peek.shut { display: grid; place-items: center; min-height: calc(var(--rows) * 24px + 22px); padding-right: 8px; }
  .shut button { padding: 6px 8px; min-height: 44px; font-size: 14px; background: var(--wood); box-shadow: 0 3px 0 var(--edge); }
  .cover { position: absolute; inset: 0; min-height: 0; padding: 0; background: none; box-shadow: none; border-radius: 11px; }
  .cover:active:not(:disabled) { transform: none; box-shadow: none; }
  @keyframes drop { from { transform: translateY(-14px); opacity: 0; } }

  /* il posto della cassetta resta libero anche quando non c'è: il banco non cambia misura */
  @media (min-width: 700px) and (min-height: 521px) and (orientation: landscape) { .boxed { grid-template-rows: auto auto minmax(0, 1fr) minmax(138px, auto); } }
  /* tablet bassi e finestre piccole */
  @media (min-width: 700px) and (min-height: 521px) and (max-height: 759px) and (orientation: landscape) {
    .play { gap: 6px 16px; padding-block: calc(10px + var(--safe-t)) calc(10px + var(--safe-b)); }
    .boxed { grid-template-rows: auto auto minmax(0, 1fr) minmax(112px, auto); }
    .order { min-height: 86px; padding: 8px 20px 10px; }
    h2 { margin-bottom: 2px; font-size: 15.5px; }
    .task { font-size: 17.5px; line-height: 1.34; }
    .box { margin-top: 10px; padding: 14px 10px 11px; }
    .tray img { width: 74px; }
    .side { gap: 12px; }
    .actions .main { min-height: 56px; font-size: 20px; }
    .actions button { min-height: 46px; }
  }
  @media (min-width: 700px) and (max-width: 1080px) and (orientation: landscape) { .play { grid-template-columns: minmax(0, 1fr) 280px; } }

  /* telefono e tablet in verticale: quaderno, scheda, banco, cassetta e pulsanti uno sotto l'altro */
  @media (max-width: 899px) and (orientation: portrait), (max-width: 699px) and (min-height: 521px) {
    /* il banco non scende mai sotto una misura che si può toccare: piuttosto si scorre il quaderno */
    .play { grid-template: 'book' minmax(0, auto) 'order' auto 'hole' minmax(150px, 1fr) 'box' auto 'act' auto / minmax(0, 1fr); gap: 5px; padding: 0 8px calc(9px + var(--safe-b)); }
    .play > .side { display: contents; }
    aside { grid-area: book; margin-inline: -8px; z-index: 4; }
    nav { grid-area: book; z-index: 5; align-self: start; margin-inline: -8px; padding: calc(6px + var(--safe-t)) 6px 0; }
    nav > :global(.ic), nav :global(.menu > .ic) { width: 46px; min-height: 44px; background: none; box-shadow: none; }
    .order { min-height: 0; margin: 5px 2px 0; padding: 7px 13px 9px; gap: 10px; }
    .order::before, .order::after { display: none; }
    h2 { font-size: 14.5px; margin-bottom: 3px; }
    h2 b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    small { min-width: 22px; height: 22px; font-size: 13px; }
    em { font-size: 13px; padding: 2px 10px; margin-left: auto; }
    .task { font-size: 16px; line-height: 1.34; }
    .stamp { font-size: 19px; padding: 4px 10px; border-width: 3px; margin-right: 0; }
    .box { margin-top: 7px; padding: 12px 7px 9px; border-radius: 14px; }
    h3 { font-size: 14px; top: -11px; left: 12px; padding: 2px 11px 3px; }
    .tray { grid-template-columns: repeat(var(--n), minmax(0, 132px)); gap: 6px; }
    .tray button { font-size: 13px; padding: 2px 3px 6px; }
    .tray.cards button { padding: 6px 4px; }
    .tray :global(svg) { margin-inline: auto; }
    .tray img { width: 66px; }
    .actions { grid-area: act; margin-top: 3px; flex-wrap: nowrap; gap: 7px; padding-bottom: 4px; }
    .actions button { flex: 1 1 auto; white-space: normal; flex-direction: column; gap: 2px; min-height: 52px; font-size: 12.5px; padding: 4px 7px; }
    .actions .main { flex: 3 1 auto; flex-direction: row; gap: 8px; min-height: 52px; font-size: 18px; padding: 6px 12px; border-radius: 15px; box-shadow: 0 5px 0 #b77e06; }
    .actions .main :global(svg) { width: 23px; height: 23px; }
    /* con tanti pulsanti in fila quello giallo tiene solo la scritta */
    .actions:has(:nth-child(4)) button { font-size: 12px; padding-inline: 5px; }
    .actions:has(:nth-child(4)) .main { font-size: 15.5px; padding-inline: 8px; }
    .actions:has(:nth-child(4)) .main :global(svg) { display: none; }
    /* a lavoro finito la cassetta lascia il posto al banco */
    .play:not(.tune) > .done ~ .box { display: none; }
    .actions:has(:nth-child(5)) button { font-size: 11.5px; padding-inline: 3px; }
    .actions:has(:nth-child(5)) .main { font-size: 15px; }
  }
  /* telefono in verticale: in alto un foglio solo, con l'obiettivo e il taccuino delle prove; tutto il resto è del banco */
  @media (max-width: 599px) and (min-height: 521px) {
    .play { grid-template: 'nav' auto 'order' auto 'hole' minmax(150px, 1fr) 'box' auto 'act' auto / minmax(0, 1fr); padding-bottom: calc(5px + var(--safe-b)); }
    nav { grid-area: nav; align-self: auto; align-items: center; justify-content: flex-start; padding: calc(3px + var(--safe-t)) 5px 0; background: #fffdf6; }
    nav h2 { order: 1; flex: 1; gap: 8px; margin: 0; font-size: 16px; }
    nav h2 small { min-width: 26px; height: 26px; font-size: 14.5px; }
    nav h2 span { display: grid; gap: 1px; }
    nav h2 i { display: flex; align-items: center; gap: 1px; height: 16px; font-style: normal; }
    nav em { margin-left: 8px; padding: 0 9px; font-size: 12.5px; line-height: 16px; }
    .flip { order: 2; }
    nav > :global(.menu) { order: 3; }
    .order { display: block; margin: -5px -8px 0; padding: 4px 12px 10px 15px; border-radius: 0 0 16px 16px; }
    .text { display: flow-root; }
    .task { font-size: 16px; line-height: 1.32; }
    .stamp { display: table; margin: 7px 0 0 6px; font-size: 18px; }
    /* il nome della macchina e il timbro stanno sulla stessa riga, sotto il taccuino */
    label { clear: both; font-size: 15px; padding-top: 6px; margin: 0 100px 0 0; }
    .text:has(label) + .stamp { position: absolute; right: 12px; bottom: 10px; margin: 0; }
    .peek { float: right; margin: 1px 0 3px 12px; }
    .peek.shut { width: 118px; }
    aside { position: absolute; z-index: 6; left: 0; right: 0; top: calc(52px + var(--safe-t)); max-height: calc(var(--floor) - 58px - var(--safe-t)); margin: 0; animation: drop 0.2s ease-out; }
    .box { margin-top: 8px; }
    .tune .box { justify-self: stretch; width: auto; }
    .wide.loose .mean { display: none; }
    .wide.loose .tray button { padding: 4px 3px 7px; }
    .wide.loose .box { margin-top: 15px; }
    .tidy { grid-area: box; align-self: start; justify-self: end; z-index: 3; position: relative; top: -5px; margin-right: 10px; min-height: 34px; }
    .tidy::after { content: ''; position: absolute; inset: -8px -8px -3px; }
  }
  @media (min-width: 360px) and (max-width: 599px) and (min-height: 521px) { .actions .main { white-space: nowrap; } }
  /* «Sto provando…» accanto ad altri due pulsanti */
  @media (max-width: 379px) and (min-height: 521px) { .actions .main { font-size: 17px; gap: 4px; } }
  @media (max-width: 599px) and (min-height: 521px) and (max-height: 699px) {
    .task { font-size: 15px; }
    .box { margin-top: 2px; padding: 6px 6px 9px; border-radius: 12px; }
    .wide.loose .box { margin-top: 22px; }
    .tidy { top: -6px; min-height: 32px; }
    h3 { display: none; }
    .tray img { width: 58px; }
    .actions button, .actions .main { min-height: 46px; }
  }
  @media (max-width: 599px) and (min-height: 521px) and (max-height: 639px) {
    .mean { display: none; }
    .tray button { padding: 4px; min-height: 44px; justify-content: center; }
    .tray.cards button { padding: 4px; }
    .actions button, .actions .main { min-height: 44px; }
  }
  /* tablet in verticale: c'è posto per scritte più grandi */
  @media (min-width: 600px) and (max-width: 899px) and (orientation: portrait) {
    .play { gap: 10px; padding-inline: 16px; }
    aside, nav { margin-inline: -16px; }
    .order { padding: 12px 20px 14px; }
    h2 { font-size: 17px; }
    small { min-width: 27px; height: 27px; font-size: 15px; }
    .task { font-size: 19px; }
    .stamp { font-size: 25px; }
    .box { justify-self: center; width: min(100%, 660px); margin-top: 10px; padding: 18px 12px 14px; }
    h3 { font-size: 15.5px; top: -13px; }
    .tray { gap: 10px; }
    .tray button { font-size: 15px; }
    .tray img { width: 92px; }
    .actions button { flex-direction: row; font-size: 16px; gap: 8px; min-height: 58px; padding: 6px 14px; }
    .actions .main { font-size: 21px; min-height: 58px; }
  }

  /* telefono in orizzontale: a sinistra si prende e si preme, in mezzo scheda e banco, a destra il taccuino delle prove */
  @media (max-height: 520px) and (orientation: landscape) {
    .play { grid-template: 'nav order book' auto 'box order book' auto 'box hole book' minmax(0, 1fr) 'act hole book' auto / 168px minmax(0, 1fr) var(--note); gap: 6px 10px; padding: calc(8px + var(--safe-t)) max(10px, env(safe-area-inset-right, 0px)) calc(8px + var(--safe-b)) max(10px, env(safe-area-inset-left, 0px)); }
    .play > .side { display: contents; }
    .peek { grid-area: book; align-self: start; box-shadow: 0 3px 0 var(--edge), var(--lift); }
    aside { position: absolute; z-index: 6; top: calc(8px + var(--safe-t)); right: max(10px, env(safe-area-inset-right, 0px)); width: 300px; max-height: calc(100% - 20px - var(--safe-t) - var(--safe-b)); animation: drop 0.2s ease-out; }
    nav { justify-content: flex-start; gap: 6px; }
    .flip { order: 1; }
    .order { align-self: start; min-height: 0; margin: 0; padding: 6px 12px 8px; gap: 10px; }
    .order::before, .order::after { display: none; }
    h2 { display: none; }
    .task { font-size: 14.5px; line-height: 1.32; }
    .stamp { font-size: 16px; padding: 3px 8px; border-width: 3px; margin: 0; }
    .streak { margin-top: 3px; font-size: 12px; }
    .streak u { width: 13px; height: 13px; }
    label { margin-top: 3px; font-size: 14px; }
    input { padding: 2px 8px; font-size: 16px; }
    .box { align-self: start; justify-self: stretch; width: auto; margin-top: 9px; padding: 12px 7px 8px; border-radius: 12px; }
    h3 { left: 8px; top: -9px; padding: 1px 8px 2px; font-size: 12px; max-width: calc(100% - 14px); overflow: hidden; text-overflow: ellipsis; }
    .tray { grid-template-columns: 1fr 1fr; gap: 6px; }
    .tray button { padding: 3px; min-height: 48px; justify-content: center; font-size: 12px; }
    .tray img { width: 62px; }
    .mean { display: none; }
    .tray.cards button { padding: 5px 4px; min-height: 48px; }
    .actions { grid-area: act; gap: 7px; padding-bottom: 3px; }
    .actions button { white-space: normal; flex-direction: column; min-height: 44px; font-size: 12px; padding: 3px 4px; gap: 1px; }
    .actions button :global(svg) { width: 17px; height: 17px; }
    .actions .main { flex-direction: row; gap: 6px; min-height: 46px; font-size: 15.5px; border-radius: 13px; box-shadow: 0 4px 0 #b77e06; }
    .actions .main :global(svg) { width: 20px; height: 20px; }
  }
  /* dove si costruisce da zero l'obiettivo sta sotto il taccuino: il banco arriva fino in cima */
  @media (max-height: 520px) and (orientation: landscape) {
    .wide { grid-template: 'nav hole book' auto 'box hole book' auto 'box hole order' auto 'box hole .' minmax(0, 1fr) 'act hole tidy' auto / 168px minmax(0, 1fr) var(--note); }
    /* i pulsanti stanno in fondo alla loro colonna, accanto all'obiettivo: con tre file non devono allungare la pagina */
    .wide .actions { grid-area: 3 / 1 / -1 / 2; align-self: end; }
    .tidy { grid-area: tidy; align-self: end; justify-self: end; width: 148px; max-width: 100%; min-height: 46px; margin-bottom: 3px; }
    .wide .order { margin-top: 2px; padding: 7px 9px 9px; }
    .wide .task { font-size: 13.5px; }
    /* la colonna è stretta: il campo del nome va a capo e il timbro sta a cavallo del bordo, senza togliere posto al testo */
    .wide .order { display: block; }
    .wide label { flex-wrap: wrap; gap: 3px 8px; margin-top: 6px; }
    .wide input { flex: 1 1 100%; }
    .wide .stamp { position: absolute; right: 8px; bottom: -27px; background: #fffdf6; }
    /* le note stanno in fila sotto il banco, che qui si guarda e basta */
    .tune { grid-template: 'nav hole book' auto 'act hole order' minmax(0, 1fr) 'box box order' auto / 168px minmax(0, 1fr) var(--note); }
    .tune nav { align-self: start; }
    .tune .actions { grid-area: act; }
    .tune .box { padding-top: 13px; }
  }
  @media (max-height: 369px) and (orientation: landscape) {
    h3 { display: none; }
    .box { margin-top: 2px; padding: 6px 6px 8px; }
    .tray button, .tray.cards button { min-height: 42px; }
    .tray img { width: 56px; }
  }
  @media (max-width: 899px) and (orientation: portrait), (max-width: 699px), (max-height: 520px) {
    .toast, .talk { top: 1px; }
    .talk.low { top: auto; }
    .bubble { font-size: 16px; padding: 6px 14px 7px 9px; gap: 9px; }
    .bubble.calm { padding-left: 14px; }
    .bubble u { width: 28px; height: 28px; }
    .bubble u :global(svg) { width: 20px; height: 20px; }
  }
  @media (max-height: 520px) and (orientation: landscape) { .bubble { font-size: 14.5px; line-height: 1.25; padding-block: 5px 6px; } }
  @media (prefers-reduced-motion: reduce) { .toast span, .bubble, .stamp, aside { animation: none; } }
</style>
