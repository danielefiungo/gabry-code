<script lang="ts">
  import { untrack } from 'svelte';
  import { GATES, type Gate } from '../game/circuit';
  import type { Game } from '../game/game.svelte';
  import type { Rect } from '../scene/stage';
  import Icon from './Icon.svelte';
  import LeverCard from './LeverCard.svelte';
  import MiniTable from './MiniTable.svelte';
  import Notebook from './Notebook.svelte';
  import Star from './Star.svelte';

  let { game, thumbs, controls, onhole, ondrag }: {
    game: Game;
    thumbs: Record<Gate, string>;
    controls: import('svelte').Snippet;
    onhole: (r: Rect) => void;
    ondrag: (g: Gate, e: PointerEvent) => void;
  } = $props();

  let hole: HTMLDivElement;
  $effect(() => {
    const report = () => {
      const r = hole.getBoundingClientRect();
      onhole({ x: r.x, y: r.y, w: r.width, h: r.height });
    };
    const ro = new ResizeObserver(report);
    ro.observe(hole);
    ro.observe(document.body);
    report();
    return () => ro.disconnect();
  });

  const mystery = $derived(game.level.kind === 'mystery');

  // un tocco sulla cassetta aggiunge il pezzo; un trascinamento lo porta sul banco
  let start: [number, number] | null = null;
  let dragged = false;
  function press(g: Gate, e: PointerEvent) {
    dragged = false;
    start = [e.clientX, e.clientY];
    if (e.button || mystery) return;
    (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
    ondrag(g, e);
  }
  function slide(e: PointerEvent) {
    if (start && Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 8) dragged = true;
  }
  function tap(g: Gate) {
    if (!dragged) game.place(g);
    start = null;
    dragged = false;
  }

  let toast = $state<string[]>([]);
  let toastTimer: ReturnType<typeof setTimeout> | undefined;
  $effect(() => {
    if (!game.newStars.length) return;
    toast = [...untrack(() => toast), ...game.newStars].slice(-3);
    game.newStars = [];
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toast = []), 3200);
  });
</script>

<svelte:window onpointermove={slide} onpointerup={() => setTimeout(() => (dragged = false))} />
<div class="play">
  <header>
    <div class="controls">
      {@render controls()}
      <span class="got">{#each game.stars(game.level.id) as s}<Star on={s} size={24} />{/each}</span>
    </div>
    <div class="panel">
      <div class="text">
        {#key game.title}<h2><small>{game.cur + 1}</small>{game.title}</h2>{/key}
        <p role="status">{game.message}</p>
        {#if mystery}
          <div class="streak">Di fila {#each [0, 1, 2] as i}<u class={{ y: i < game.streak }}></u>{/each}</div>
        {/if}
        {#if game.counting && game.phase === 'ok'}
          <label>Come la chiami? <input name="nome-macchina" maxlength="12" autocomplete="off" bind:value={game.save.name} onchange={() => game.store()} /></label>
        {/if}
      </div>
      {#if game.actions.length}
        <div class="actions">
          {#each game.actions as a (a.id)}<button class={{ main: a.main, wait: a.wait, tables: a.id === 'tables' }} style:--wait="{a.wait}ms" disabled={game.busy} onclick={() => game.act(a.id)}>{a.label}</button>{/each}
        </div>
      {/if}
    </div>
  </header>

  <div class="hole" bind:this={hole}>
    {#if toast.length}
      <div class="toast">{#each toast as t}<span><Star on={true} size={30} />{t}</span>{/each}</div>
    {/if}
  </div>

  <footer>
    {#if game.detailed}
      <div class="tools">
        <button class={{ gone: !game.canSlow && (!game.busy || game.twin) }} disabled={!game.canSlow} onclick={() => game.act('slow')}><Icon name="step" /> Passo passo</button>
        {#if game.free}
          <button disabled={!game.canUndo || game.busy || !!game.slow} onclick={() => game.undo()}><Icon name="undo" /> Annulla</button>
          <span>{game.parts.length === 1 ? '1 pezzo' : `${game.parts.length} pezzi`}</span>
        {/if}
      </div>
    {/if}
    {#if game.cards.length}
      <div class="tray cards" style="--n:{game.cards.length}">
        {#each game.cards as c, i}
          <button class={{ lit: c.out === 1, dark: c.out === 0 }} aria-label="{c.wire === undefined ? game.describe(c.levers) : c.wire ? 'filo C acceso' : 'filo C spento'}{c.out === null ? '' : c.out ? ': accesa' : ': spenta'}" onclick={() => game.choose(i)}><LeverCard card={c} /></button>
        {/each}
      </div>
    {/if}
    {#if game.tray.length}
      <div class="tray" style="--n:{game.tray.length}">
        {#each game.tray as g}
          <button aria-label="{g}: {GATES[g].meaning}" disabled={game.busy || !!game.slow} onpointerdown={(e) => press(g, e)} onclick={() => tap(g)}>
            <img src={thumbs[g]} alt="" draggable="false" />
            <span>{mystery ? 'È ' + g : GATES[g].meaning}</span>
            {#if game.tables && !game.free}<MiniTable gate={g} known={game.knows(g)} />{/if}
          </button>
        {/each}
      </div>
    {/if}
  </footer>
  <aside><Notebook {game} {thumbs} /></aside>
</div>

<style>
  .play { position: fixed; inset: 0; display: grid; gap: 10px 16px; padding: calc(12px + var(--safe-t)) 16px calc(14px + var(--safe-b)); pointer-events: none; grid-template: 'head side' auto 'hole side' minmax(0, 1fr) 'foot side' auto / minmax(0, 1fr) 316px; }
  .play > * > :global(*) { pointer-events: auto; }
  header { grid-area: head; display: flex; gap: 12px; align-items: stretch; }
  .controls { display: grid; grid-template-columns: 48px 48px; gap: 8px; align-content: start; }
  .got { display: none; }
  .panel { flex: 1; display: flex; flex-wrap: wrap; align-items: center; gap: 10px 16px; background: var(--deep); color: #fff; border-radius: 20px; padding: 12px 18px; min-height: 144px; box-shadow: 0 6px 0 #06262a, 0 14px 26px #0004; }
  .text { flex: 1 1 280px; }
  h2 { font-size: 21px; font-weight: 800; line-height: 1.2; margin-bottom: 3px; animation: title 0.45s cubic-bezier(0.3, 1.4, 0.5, 1) both; }
  @keyframes title { from { transform: translateX(28px); opacity: 0; } }
  small { display: inline-grid; place-items: center; min-width: 30px; height: 30px; border-radius: 15px; background: var(--on); color: var(--ink); font-size: 16px; margin-right: 9px; }
  p { font-size: 18px; line-height: 1.38; }
  .actions { display: flex; flex-wrap: wrap; gap: 10px; }
  .actions button { min-height: 54px; font-size: 18px; box-shadow: 0 4px 0 #06262a; }
  /* il pulsante si riempie: quando è pieno si preme da solo */
  .actions .wait { background: linear-gradient(var(--on) 0 0) 0 0 / 100% 100% no-repeat #fff3b8; animation: fill var(--wait) linear; }
  @keyframes fill { from { background-size: 0% 100%; } }
  .streak { display: flex; gap: 6px; align-items: center; margin-top: 6px; font-size: 15px; }
  .streak u { width: 17px; height: 17px; border-radius: 50%; border: 2px solid #fff; }
  .streak u.y { background: var(--on); border-color: var(--on); }
  label { display: flex; align-items: center; gap: 8px; margin-top: 8px; font-size: 16px; white-space: nowrap; }
  input { font: 600 17px Lexend, sans-serif; flex: 0 1 9em; width: 0; padding: 6px 10px; border: 0; border-radius: 10px; text-transform: uppercase; color: var(--ink); background: #fff; }
  .hole { grid-area: hole; position: relative; pointer-events: none; }
  .hole > :global(*) { pointer-events: none !important; }
  .toast { position: absolute; inset: auto 0 12px; display: grid; justify-items: center; gap: 6px; }
  .toast span { display: flex; align-items: center; gap: 8px; background: var(--paper); padding: 6px 16px 6px 8px; border-radius: 24px; font-weight: 600; box-shadow: 0 6px 18px #0006; animation: pop 0.5s cubic-bezier(0.3, 1.7, 0.5, 1) both; }
  @keyframes pop { from { transform: scale(0.3); opacity: 0; } }
  footer { grid-area: foot; display: flex; gap: 14px; justify-content: center; align-items: center; }
  .tools { display: flex; flex-wrap: wrap; gap: 8px 10px; align-items: center; justify-content: center; max-width: 236px; }
  .tools button { display: flex; gap: 8px; align-items: center; }
  .gone { visibility: hidden; }
  .tools span { background: #24122e; color: #fff; border-radius: 20px; padding: 6px 14px; font-size: 15px; }
  .tray { flex: 0 1 calc(var(--n) * 160px); display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: 10px; justify-content: center; }
  .tray button { touch-action: none; cursor: grab; padding: 6px 6px 10px; font-weight: 400; font-size: 15px; line-height: 1.2; display: flex; flex-direction: column; align-items: center; gap: 2px; }
  .tray.cards button { cursor: pointer; padding: 10px 8px; transition: background 0.2s; }
  .cards .lit { background: #fff3b8; }
  .cards .dark { background: #b9c4c2; }
  .tray img { width: 92px; max-width: 100%; height: auto; pointer-events: none; }
  aside { grid-area: side; display: flex; min-height: 0; }
  aside > :global(*) { flex: 1; max-height: 100%; align-self: flex-start; }

  /* telefono e tablet in verticale: tutto in colonna, quaderno in basso */
  @media (max-width: 899px) and (orientation: portrait), (max-width: 699px) {
    .play { grid-template: 'head' auto 'hole' minmax(200px, 1.25fr) 'foot' auto 'side' minmax(150px, 1fr) / minmax(0, 1fr); gap: 8px; padding-inline: 8px; }
    header { flex-direction: column; gap: 8px; }
    .controls { display: flex; align-items: center; }
    .got { display: flex; margin-left: auto; background: var(--paper); border-radius: 18px; padding: 5px 9px; }
    .panel { min-height: 104px; padding: 10px 14px; border-radius: 16px; gap: 8px 12px; }
    h2 { font-size: 18px; }
    p { font-size: 16px; }
    .text { flex-basis: 200px; }
    .actions { flex: 1 1 100%; }
    .actions button { min-height: 48px; font-size: 16px; padding: 8px 14px; }
    footer { flex-direction: column; align-items: stretch; gap: 8px; }
    .tools { max-width: none; }
    .tray { flex: none; gap: 6px; }
    .tray button { font-size: 13px; padding: 4px 4px 8px; }
    .tray img { width: 66px; }
    .tools button { min-height: 44px; font-size: 15px; padding: 8px 14px; }
    aside > :global(*) { align-self: stretch; }
  }
  @media (min-width: 700px) and (max-width: 1080px) and (orientation: landscape) {
    .play { grid-template-columns: minmax(0, 1fr) 270px; padding-inline: 12px; gap: 8px 12px; }
  }
  /* telefono in orizzontale: pezzi a sinistra, banco a tutta altezza */
  @media (max-height: 520px) and (orientation: landscape) {
    .play { grid-template: 'head head side' auto 'foot hole side' minmax(0, 1fr) / auto minmax(0, 1fr) 232px; gap: 8px 10px; padding: calc(8px + var(--safe-t)) max(10px, env(safe-area-inset-right, 0px)) calc(10px + var(--safe-b)) max(10px, env(safe-area-inset-left, 0px)); }
    header { flex-direction: row; gap: 8px; align-items: center; }
    .controls { display: flex; gap: 6px; }
    .got { display: none; }
    .panel { min-height: 56px; padding: 5px 8px 5px 14px; border-radius: 16px; gap: 4px 10px; }
    .text { flex: 1 1 190px; }
    .tables { display: none; }
    h2 { display: none; }
    p { font-size: 14px; line-height: 1.25; }
    .streak { margin-top: 2px; font-size: 12px; }
    .streak u { width: 13px; height: 13px; }
    label { margin-top: 3px; font-size: 14px; }
    input { padding: 2px 8px; font-size: 15px; }
    .actions { flex: 0 1 auto; gap: 6px; }
    .actions button { min-height: 44px; font-size: 14px; padding: 6px 12px; }
    footer { flex-direction: column; justify-content: center; gap: 8px; }
    .tools { max-width: 150px; gap: 6px; }
    .tools button { min-height: 42px; font-size: 13.5px; padding: 6px 10px; }
    .tools span { padding: 3px 10px; font-size: 13px; }
    .tray { flex: none; width: 150px; grid-template-columns: 1fr 1fr; gap: 6px; }
    .tray button { padding: 4px; min-height: 50px; justify-content: center; }
    .tray img { width: 62px; }
    .tray button span:not(:global(.mini)) { display: none; }
    .tray button :global(.mini) { display: none; }
  }
  @media (prefers-reduced-motion: reduce) { .toast span, h2 { animation: none; } }
</style>
