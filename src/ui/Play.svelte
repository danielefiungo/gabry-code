<script lang="ts">
  import { onDestroy, untrack } from 'svelte';
  import { fade } from 'svelte/transition';
  import { MediaQuery } from 'svelte/reactivity';
  import { COMPS, isGate, meaningOf, nameOf, type Piece } from '../game/circuit';
  import type { Game, Turn } from '../game/game.svelte';
  import type { Rect } from '../scene/stage';
  import Icon from './Icon.svelte';
  import LeverCard from './LeverCard.svelte';
  import MiniTable from './MiniTable.svelte';
  import Notebook from './Notebook.svelte';
  import Star from './Star.svelte';
  import { Cues, FADE } from './cues.svelte';

  let { game, thumbs, controls, onhole, ondrag, onsay, oncall }: {
    game: Game;
    thumbs: Record<Piece, string>;
    controls: import('svelte').Snippet;
    onhole: (r: Rect) => void;
    ondrag: (g: Piece, e: PointerEvent) => void;
    onsay: () => void;
    /** «tocca a te», per le cose che stanno sul banco */
    oncall: (t: Turn, strong: boolean) => void;
  } = $props();

  let hole: HTMLDivElement;
  /** dove finisce il banco: le pagine del quaderno che scendono si fermano prima */
  let floor = $state(0);
  $effect(() => {
    const report = () => {
      const r = hole.getBoundingClientRect();
      floor = r.bottom;
      onhole({ x: r.x, y: r.y, w: r.width, h: r.height });
    };
    const ro = new ResizeObserver(report);
    ro.observe(hole);
    ro.observe(document.body);
    report();
    return () => ro.disconnect();
  });

  // le stesse misure delle regole in fondo al file e in Notebook.svelte
  const upright = new MediaQuery('(max-width: 899px) and (orientation: portrait), (max-width: 699px) and (min-height: 521px)');
  const lying = new MediaQuery('(max-height: 520px) and (orientation: landscape)');
  const phone = $derived(upright.current || lying.current);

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

  /** Sul telefono le tabelle non stanno sotto i pezzi: sono già nella pagina «Pezzi» del quaderno. */
  function act(id: string) {
    if (id === 'tables' && phone) game.page = game.page === 'pezzi' ? 'prove' : 'pezzi';
    else game.act(id);
  }
  /** In verticale le altre pagine del quaderno scendono sopra il banco: un tocco sul banco le richiude. */
  function uncover(e: PointerEvent) {
    if (upright.current && game.page !== 'prove' && (e.target as HTMLElement).tagName === 'CANVAS') game.page = 'prove';
  }

  let root: HTMLDivElement, task: HTMLParagraphElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const glow = { background: '#ffd52e', color: '#2a1a12', boxShadow: '0 0 0 5px #ffd52e' };
  const cues = new Cues({
    say: () => onsay(),
    flash: () => task.animate(
      [{ ...glow }, { ...glow, offset: 0.8 }, {}],
      { duration: 1400 },
    ),
    call: (t, strong) => {
      const where = { action: `[data-act='${t.at[0]}']`, cards: '.cards [data-open]', tray: '.tray:not(.cards) button' }[t.kind as string];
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
  const bench = $derived(game.view.key + '/' + game.round);
  $effect(() => {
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

{#snippet pieces()}
  {#if game.cards.length}
    <div class="tray cards" style="--n:{game.cards.length}">
      {#each game.cards as c, i}
        <button data-open={c.out === null || undefined} class={{ lit: c.out === 1, dark: c.out === 0 }} aria-label="{c.wire === undefined ? game.describe(c.levers) : c.wire ? 'filo C acceso' : 'filo C spento'}{c.out === null ? '' : c.out ? ': accesa' : ': spenta'}" onclick={() => game.choose(i)}><LeverCard card={c} arrow={game.columns.some((c) => c.arrow)} /></button>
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
{/snippet}

<div class="play" bind:this={root} style:--floor="{floor}px">
  <aside><Notebook {game} {thumbs} /></aside>
  <nav>{@render controls()}</nav>

  <div class="hole" bind:this={hole}>
    {#if cues.stars.length}
      <div class="toast" out:fade={{ duration: FADE }}>{#each cues.stars as t}<span><Star on={true} size={34} /><i>Stella presa!<b>{t}</b></i></span>{/each}</div>
    {/if}
    <!-- le risposte del gioco, vicino a dove si guarda; in alto se quello di cui parlano sta in basso -->
    <div class={{ talk: true, top: game.twin || said?.up, count: game.counting, aside: pressing }} role="status">
      {#if said}
        {#key said.tone === 'calm' ? 'calm' : said.n + said.text}
          <button class={['bubble', said.tone]} onclick={() => cues.close()}>
            {#if said.tone === 'good' || said.tone === 'bad'}<u><Icon name={said.tone === 'good' ? 'check' : 'again'} /></u>{/if}
            <span>{said.text}{#if said.move}{' '}<b>{said.move}</b>{/if}</span>
          </button>
        {/key}
      {/if}
    </div>
  </div>

  {#if lying.current}<div class="left">{@render pieces()}</div>{/if}

  <footer>
    <div class="say">
      <div class="text">
        {#key game.title}<h2><small>{game.cur + 1}</small><b>{game.title}</b>{#if game.loose}<em>{game.parts.length === 1 ? '1 pezzo' : `${game.parts.length} pezzi`}</em>{/if}</h2>{/key}
        <p bind:this={task} class="task" aria-live="polite">{game.task}</p>
        {#if mystery}
          <div class="streak">Di fila {#each [0, 1, 2] as i}<u class={{ y: i < game.streak }}></u>{/each}</div>
        {/if}
        {#if game.counting && game.phase === 'ok'}
          <label>Come la chiami? <input name="nome-macchina" maxlength="12" autocomplete="off" bind:value={game.save.name} onchange={() => game.store()} /></label>
        {/if}
      </div>
      {#if game.actions.length || game.canSlow || game.loose}
        <div class="actions">
          {#each game.actions as a (a.id)}<button data-act={a.id} class={{ main: a.main, wait: a.wait }} style:--wait="{a.wait}ms" disabled={game.busy} onclick={() => act(a.id)}>{a.id === 'tables' && phone ? 'Tabelle' : a.label}</button>{/each}
          {#if game.canSlow || (game.stepped && game.busy && !game.twin)}<button class="tool" disabled={!game.canSlow} onclick={() => game.act('slow')}><Icon name="step" /><span>Passo passo</span></button>{/if}
          {#if game.loose}<button class="tool" disabled={!game.canUndo || game.busy || !!game.slow || !game.editable} onclick={() => game.undo()}><Icon name="undo" /><span>Annulla</span></button>{/if}
        </div>
      {/if}
    </div>
    {#if !lying.current}{@render pieces()}{/if}
  </footer>
</div>

<style>
  /* il quaderno di lato, il banco in mezzo; testi, pezzi e pulsanti in una fascia sola in basso */
  .play { position: fixed; inset: 0; display: grid; gap: 10px 16px; padding: calc(12px + var(--safe-t)) 16px 0; pointer-events: none; grid-template: 'hole nav' auto 'hole side' minmax(0, 1fr) 'dock dock' auto / minmax(0, 1fr) 316px; }
  .play > * > :global(*) { pointer-events: auto; }
  nav { grid-area: nav; z-index: 4; display: flex; justify-content: space-between; }
  aside { grid-area: side; display: flex; min-height: 0; padding-bottom: 8px; }
  aside > :global(*) { flex: 1; max-height: 100%; align-self: flex-start; }
  .hole { grid-area: hole; position: relative; pointer-events: none; }
  .hole > :global(*) { pointer-events: none !important; }
  .toast, .talk { position: absolute; inset: auto 0 10px; z-index: 4; display: grid; justify-items: center; gap: 6px; }
  .toast span { display: flex; align-items: center; gap: 8px; background: var(--paper); padding: 6px 18px 6px 10px; border-radius: 24px; box-shadow: 0 6px 18px #0006; animation: pop 0.5s cubic-bezier(0.3, 1.7, 0.5, 1) both; }
  .toast i { font: 400 14px/1.25 Lexend, sans-serif; }
  .toast b { display: block; font-size: 17px; font-weight: 600; }
  .talk.top { inset: 10px 0 auto; }
  .talk { transition: opacity 0.15s; }
  .talk.aside { opacity: 0.25; }
  .bubble { pointer-events: auto; position: relative; display: flex; align-items: center; gap: 10px; min-height: 0; max-width: min(100%, 660px); padding: 9px 18px 9px 10px; font-weight: 400; font-size: 18px; line-height: 1.32; text-align: left; border: 3px solid var(--on); border-radius: 18px; box-shadow: 0 8px 22px #0007; animation: pop 0.45s cubic-bezier(0.3, 1.7, 0.5, 1) both; }
  /* la punta verso la fascia da cui parla il gioco */
  .bubble::after { content: ''; position: absolute; left: 50%; bottom: -11px; width: 14px; height: 14px; margin-left: -8px; background: inherit; border: solid; border-color: inherit; border-width: 0 3px 3px 0; border-bottom-right-radius: 4px; transform: rotate(45deg); }
  .top .bubble::after, .calm::after { display: none; }
  .bubble b { display: inline-block; font-weight: 800; }
  .bubble u { flex: none; display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; color: #fff; text-decoration: none; }
  .bubble.info { padding-left: 18px; }
  /* tra i cartellini con i numeri */
  .count .bubble { max-width: max(300px, 52%); }
  .bubble.good { background: #ddf5d8; border-color: #2c8a55; }
  .good u { background: #2c8a55; }
  .bubble.bad { background: #ffe1d6; border-color: var(--coral); }
  .bad u { background: #c43f1c; }
  .bubble.calm { background: #0a2b2fe6; color: #fff; border: 0; padding: 8px 18px; box-shadow: none; animation: none; }
  @keyframes pop { from { transform: scale(0.3); opacity: 0; } }

  footer { grid-area: dock; display: flex; gap: 14px 24px; align-items: center; margin-inline: -16px; padding: 14px 20px calc(16px + var(--safe-b)); min-height: 124px; background: var(--deep); color: #fff; box-shadow: inset 0 3px 0 #1d5a61, 0 -10px 24px #0004; pointer-events: auto; }
  .say { flex: 1 1 420px; display: flex; flex-wrap: wrap; align-items: center; gap: 10px 20px; }
  .text { flex: 1 1 300px; }
  h2 { display: flex; align-items: center; gap: 9px; font-size: 20px; font-weight: 800; line-height: 1.2; margin-bottom: 4px; animation: title 0.45s cubic-bezier(0.3, 1.4, 0.5, 1) both; }
  @keyframes title { from { transform: translateX(28px); opacity: 0; } }
  h2 b { font-weight: inherit; }
  small { flex: none; display: inline-grid; place-items: center; min-width: 30px; height: 30px; border-radius: 15px; background: var(--on); color: var(--ink); font-size: 16px; }
  em { flex: none; font: 600 14px Lexend, sans-serif; background: #ffffff24; border-radius: 14px; padding: 5px 12px; margin-left: 4px; }
  p { font-size: 18px; line-height: 1.38; }
  .task { width: fit-content; border-radius: 4px; }
  .actions { display: flex; flex-wrap: wrap; gap: 10px; }
  .actions button { min-height: 54px; font-size: 18px; box-shadow: 0 4px 0 #06262a; }
  .actions .tool { display: flex; gap: 8px; align-items: center; font-size: 16px; background: #1d5a61; color: #fff; }
  /* il pulsante si riempie: quando è pieno si preme da solo */
  .actions .wait { background: linear-gradient(var(--on) 0 0) 0 0 / 100% 100% no-repeat #fff3b8; animation: fill var(--wait) linear; }
  @keyframes fill { from { background-size: 0% 100%; } }
  .streak { display: flex; gap: 6px; align-items: center; margin-top: 6px; font-size: 15px; }
  .streak u { width: 17px; height: 17px; border-radius: 50%; border: 2px solid #fff; }
  .streak u.y { background: var(--on); border-color: var(--on); }
  label { display: flex; align-items: center; gap: 8px; margin-top: 8px; font-size: 16px; white-space: nowrap; }
  input { font: 600 17px Lexend, sans-serif; flex: 0 1 9em; width: 0; padding: 6px 10px; border: 0; border-radius: 10px; text-transform: uppercase; color: var(--ink); background: #fff; }
  .tray { flex: 0 1 calc(var(--n) * 150px); display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: 10px; }
  .tray button { touch-action: none; cursor: grab; padding: 6px 6px 10px; font-weight: 400; font-size: 15px; line-height: 1.2; display: flex; flex-direction: column; align-items: center; gap: 2px; box-shadow: 0 4px 0 #06262a; }
  .tray.cards button { cursor: pointer; padding: 10px 8px; transition: background 0.2s; }
  .cards .lit { background: #fff3b8; }
  .cards .dark { background: #b9c4c2; }
  .tray img { width: 92px; max-width: 100%; height: auto; pointer-events: none; }

  @media (min-width: 700px) and (max-width: 1080px) and (orientation: landscape) {
    .play { grid-template-columns: minmax(0, 1fr) 280px; }
    .tray { flex-basis: calc(var(--n) * 116px); }
  }

  /* telefono e tablet in verticale: quaderno in alto, banco in mezzo, tutto quello che si legge e si tocca in basso */
  @media (max-width: 899px) and (orientation: portrait), (max-width: 699px) and (min-height: 521px) {
    .play { grid-template: 'side' auto 'hole' minmax(0, 1fr) 'dock' auto / minmax(0, 1fr); gap: 6px; padding: 0 8px; }
    aside { margin-inline: -8px; padding: 0; z-index: 3; }
    aside > :global(*) { align-self: stretch; }
    nav { grid-area: side; align-self: start; margin-inline: -8px; padding: calc(6px + var(--safe-t)) 6px 0; }
    nav > :global(.ic), nav :global(.menu > .ic) { width: 46px; min-height: 44px; background: none; box-shadow: none; }
    footer { flex-direction: column; align-items: stretch; gap: 10px; margin-inline: -8px; padding: 10px 12px calc(12px + var(--safe-b)); min-height: 0; border-radius: 20px 20px 0 0; }
    .say { display: contents; }
    .text { flex: none; min-height: 68px; }
    .tray { flex: none; order: 1; gap: 6px; }
    .actions { order: 2; gap: 8px; }
    h2 { font-size: 16px; margin-bottom: 3px; }
    h2 b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    small { min-width: 24px; height: 24px; font-size: 14px; }
    em { font-size: 13px; padding: 3px 10px; margin-left: auto; }
    p { font-size: 16px; line-height: 1.35; }
    .actions button { flex: 1 1 auto; min-height: 48px; font-size: 16px; padding: 6px 12px; }
    .actions .main { flex-grow: 3; }
    .actions .tool { flex-direction: column; justify-content: center; gap: 1px; font-size: 12px; padding: 4px 8px; }
    .actions .tool :global(svg) { width: 20px; height: 20px; }
    .tray button { font-size: 13px; padding: 3px 3px 7px; }
    .tray.cards button { padding: 7px 4px; }
    .tray img { width: 66px; }
  }
  /* telefoni bassi, o con le barre del browser aperte: prima di tutto il banco */
  @media (max-width: 599px) and (min-height: 521px) and (max-height: 699px) {
    footer { gap: 8px; padding: 8px 10px calc(10px + var(--safe-b)); }
    /* numero del livello e conto dei pezzi stanno dentro le righe del testo */
    .text { min-height: 42px; }
    p { font-size: 15.5px; line-height: 1.32; }
    h2 { display: contents; }
    h2 b { display: none; }
    small { float: left; min-width: 20px; height: 20px; font-size: 13px; margin: 0 7px 0 0; }
    em { float: right; padding: 0 9px; line-height: 20px; margin: 0 0 0 8px; }
    .streak, label { clear: both; margin-top: 4px; }
  }
  @media (max-width: 599px) and (min-height: 521px) and (max-height: 639px) {
    .mean { display: none; }
    .tray button { padding: 4px; min-height: 46px; justify-content: center; }
    .tray.cards button { padding: 4px; }
    .actions button { min-height: 44px; }
  }
  /* tablet in verticale: c'è posto per scritte più grandi */
  @media (min-width: 600px) and (max-width: 899px) and (orientation: portrait) {
    footer { padding-inline: 20px; }
    h2 { font-size: 20px; }
    p { font-size: 18px; }
    .tray button { font-size: 15px; }
    .tray img { width: 92px; }
  }

  /* telefono in orizzontale: pezzi a sinistra, banco in mezzo, quaderno a destra, testo in basso */
  @media (max-height: 520px) and (orientation: landscape) {
    .play { grid-template: 'nav hole side' auto 'left hole side' minmax(0, 1fr) 'dock dock side' auto / auto minmax(0, 1fr) 236px; gap: 6px 10px; padding: calc(8px + var(--safe-t)) max(10px, env(safe-area-inset-right, 0px)) 0 max(10px, env(safe-area-inset-left, 0px)); }
    nav { justify-content: flex-start; gap: 8px; }
    aside { padding-bottom: calc(10px + var(--safe-b)); }
    .left { grid-area: left; display: grid; align-content: center; gap: 6px; }
    footer { min-height: 58px; margin: 0; padding: 6px 8px 8px 14px; border-radius: 16px 16px 0 0; padding-bottom: calc(8px + var(--safe-b)); }
    .say { flex: 1; gap: 6px 10px; }
    .text { flex: 1 1 200px; }
    h2 { display: none; }
    p { font-size: 14.5px; line-height: 1.25; }
    .streak { margin-top: 2px; font-size: 12px; }
    .streak u { width: 13px; height: 13px; }
    label { margin-top: 3px; font-size: 14px; }
    input { padding: 2px 8px; font-size: 16px; }
    .actions { flex: 0 1 auto; flex-wrap: nowrap; gap: 6px; }
    .actions button { min-height: 44px; font-size: 14.5px; padding: 6px 12px; }
    .actions .tool { flex-direction: column; justify-content: center; gap: 0; font-size: 11px; padding: 3px 8px; }
    .actions .tool :global(svg) { width: 18px; height: 18px; }
    .tray { width: 142px; grid-template-columns: 1fr 1fr; gap: 6px; }
    .tray button { padding: 4px; min-height: 50px; justify-content: center; }
    .tray img { width: 62px; }
    .mean { display: none; }
    .tray button { font-size: 12px; }
    .tray.cards { width: 168px; }
    .tray.cards button { padding: 6px 4px; min-height: 56px; }
  }
  @media (max-width: 899px) and (orientation: portrait), (max-width: 699px), (max-height: 520px) {
    .bubble { font-size: 16px; padding: 7px 14px 7px 8px; gap: 8px; border-radius: 16px; }
    .bubble.info, .bubble.calm { padding-left: 14px; }
    .bubble u { width: 28px; height: 28px; }
    .bubble u :global(svg) { width: 20px; height: 20px; }
  }
  @media (max-height: 520px) and (orientation: landscape) {
    .bubble { font-size: 14.5px; line-height: 1.25; padding-block: 5px; border-width: 2px; }
    .bubble::after { border-width: 0 2px 2px 0; bottom: -9px; }
    .toast, .talk { bottom: 8px; }
    .talk.top { bottom: auto; top: 4px; }
  }
  @media (prefers-reduced-motion: reduce) { .toast span, .bubble, h2 { animation: none; } }
</style>
