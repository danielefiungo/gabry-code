<script lang="ts">
  import { tick, untrack } from 'svelte';
  import { MediaQuery } from 'svelte/reactivity';
  import type { Piece } from '../game/circuit';
  import { levelIndex, type Game } from '../game/game.svelte';
  import { PAGES, type Lock } from '../notes/pages';
  import Icon from './Icon.svelte';
  import Sheet from './Sheet.svelte';
  let { game, thumbs }: { game: Game; thumbs: Record<Piece, string> } = $props();

  /** con lo schermo largo il quaderno si apre su due pagine */
  const spread = new MediaQuery('(min-width: 1180px)');
  let at = $state(untrack(() => game.noteAt));
  /** per i grandi: tutte le pagine, anche quelle non ancora scoperte. Non si salva: vale finché il quaderno resta aperto */
  let all = $state(false);
  const first = $derived(spread.current ? at - (at % 2) : at), last = $derived(spread.current ? first + 1 : first);
  const has = (l?: Lock) => all || !l || game.hasStar(...l);
  let book: HTMLDivElement;
  /** nell'indice le pagine nuove restano segnate finché il quaderno è aperto */
  const fresh = new Set(untrack(() => PAGES.filter(game.isNew)));
  $effect(() => {
    const open = [PAGES[first], PAGES[last]];
    untrack(() => game.markRead(open));
  });

  async function go(i: number) {
    if (i < 0 || i >= PAGES.length) return;
    at = i;
    await tick();
    book.scrollTop = 0;
  }
  function print() {
    // il nome della pagina è quello che il browser propone per il PDF
    const title = document.title;
    document.title = 'Quaderno degli appunti';
    addEventListener('afterprint', () => (document.title = title), { once: true });
    window.print();
  }
  function keys(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowRight') go(last + 1);
    else if (e.key === 'ArrowLeft') go(first - (spread.current ? 2 : 1));
  }
</script>

<svelte:window onkeydown={keys} />

{#snippet grown()}
  <div class="grown">
    <p><b>Per i grandi.</b> Per avere il PDF tocca «Stampa», poi scegli «Salva come PDF». Si stampano solo le pagine già scoperte.</p>
    <button aria-pressed={all} onclick={() => (all = !all)}><i></i>Apri tutte le pagine</button>
  </div>
{/snippet}

<div class={{ notes: true, onward: game.onward }}>
  <header>
    {#if game.onward}<button class="main on" onclick={() => game.goOn()}>{game.onwardLabel}<Icon name="next" /></button>
    {:else}<button class="ic" onclick={() => (game.screen = 'map')} aria-label="Torna ai livelli"><Icon name="map" /></button>{/if}
    <h1>Appunti</h1>
    <button class="print" onclick={print}><Icon name="print" />Stampa<span>&nbsp;o salva in PDF</span></button>
  </header>
  <div class="book" bind:this={book}>
    <div class="pages">
      {#each PAGES as page, i}
        <div class={{ leaf: true, shown: i === first || i === last, right: i === last && i !== first, skip: !has(page.lock) }}>
          <Sheet {page} {thumbs} {has} isNew={(p) => fresh.has(p)} levelOf={(l) => levelIndex(l[0]) + 1} onlevel={(l) => game.start(levelIndex(l[0]))} onpage={go} foot={i ? undefined : grown} />
        </div>
      {/each}
    </div>
  </div>
  <nav aria-label="Pagine">
    <button onclick={() => go(0)} disabled={first === 0}>Indice</button>
    <button class="ic back" onclick={() => go(first - (spread.current ? 2 : 1))} disabled={first === 0} aria-label="Pagina prima"><Icon name="next" /></button>
    <button class={{ ic: true, main: !game.onward }} onclick={() => go(last + 1)} disabled={last >= PAGES.length - 1} aria-label="Pagina dopo"><Icon name="next" /></button>
  </nav>
</div>

<style>
  .notes { --fs: 18px; position: fixed; inset: 0; display: grid; grid-template-rows: auto minmax(0, 1fr) auto; background: var(--veil); padding: calc(10px + var(--safe-t)) 0 0; }
  header, nav { display: flex; align-items: center; gap: 10px; width: 100%; max-width: 1300px; margin: 0 auto; padding: 0 max(3vw, 12px) 10px; }
  h1 { color: #fff; font-size: 26px; font-weight: 800; margin-right: auto; }
  .on { display: flex; align-items: center; gap: 8px; white-space: nowrap; font-weight: 800; }
  .print { display: flex; align-items: center; gap: 8px; }
  .print span { margin-left: -8px; }
  nav { justify-content: flex-end; padding-block: 10px calc(10px + var(--safe-b)); }
  nav button:first-child { margin-right: auto; }
  nav .ic { width: 64px; }
  .back :global(svg) { rotate: 180deg; }

  .book { overflow-y: auto; overscroll-behavior: contain; padding: 0 12px 14px; }
  .pages { container: book / inline-size; max-width: 640px; margin: 0 auto; filter: drop-shadow(0 6px 14px #0007); }
  .leaf { display: none; position: relative; min-height: 100%; }
  .leaf.shown { display: grid; animation: turn 0.22s ease-out; }
  .leaf :global(.sheet) { border-radius: 6px; }
  @keyframes turn { from { opacity: 0; transform: translateX(14px); } }

  .grown { margin-top: auto; padding: 1.2em 0 0.6em; font: 400 14px/1.4 Lexend, sans-serif; color: var(--ink); }
  .grown button { display: flex; align-items: center; gap: 10px; margin-top: 10px; font-size: 15px; background: var(--paper2); box-shadow: none; }
  .grown i { flex: none; width: 22px; height: 22px; border-radius: 6px; border: 2px solid var(--ink); }
  [aria-pressed='true'] i { background: var(--on) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%232a1a12' stroke-width='4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 13l5 5L19 7'/%3E%3C/svg%3E"); }

  /* aperto su due pagine, con la spirale in mezzo */
  @media (min-width: 1180px) {
    .notes { --fs: clamp(16px, (100vw - 110px) / 69, 18.5px); }
    .pages { display: grid; grid-template-columns: 1fr 1fr; max-width: calc(var(--fs) * 69); min-height: 100%; }
    .leaf :global(.sheet) { border-radius: 10px 0 0 10px; padding-right: 2.4em; min-height: 48em; }
    .leaf.right :global(.sheet) { border-radius: 0 10px 10px 0; padding-right: 1.6em; padding-left: 2.6em; }
    .leaf.right::before { content: ''; position: absolute; z-index: 1; left: -17px; top: 20px; bottom: 20px; width: 34px; background: radial-gradient(circle at 5px 17px, #3a2618 4px, #0000 4.6px), radial-gradient(circle at 29px 17px, #3a2618 4px, #0000 4.6px), linear-gradient(#0000 14px, #e4e8ea 14px, #8f999d 20px, #0000 20px) 5px 0 / 24px 34px no-repeat; background-size: 34px 34px, 34px 34px, 24px 34px; background-repeat: no-repeat round; }
  }
  @media (max-width: 479px) {
    .notes { --fs: 17.5px; }
    .print span { display: none; }
    h1 { font-size: 22px; }
    .onward h1 { visibility: hidden; width: 0; }
    .book { padding-inline: 8px; }
  }
  @media (prefers-reduced-motion: reduce) { .leaf.shown { animation: none; } }

  /* Sulla carta: un foglio A4 per pagina, solo le pagine scoperte. Le misure sono in centesimi della larghezza del foglio (cqw)
     e non in millimetri, perché in stampa Safari e Chrome non li fanno uguali. L'altezza di un A4 è 141,4. */
  @page { size: A4 portrait; margin: 0; }
  @media print {
    :global(html, body) { height: auto !important; overflow: visible !important; background: #fff !important; }
    :global(canvas), header, nav, .grown { display: none !important; }
    .notes { --fs: 2.8cqw; position: static; display: block; padding: 0; background: none; }
    .book { overflow: visible; padding: 0; }
    .pages { display: block; max-width: none; container: none; filter: none; min-height: 0; }
    .leaf, .leaf.shown { display: block; container: foglio / inline-size; animation: none; min-height: 0; break-after: page; break-inside: avoid; }
    .leaf:last-child { break-after: auto; }
    .leaf.skip { display: none; }
    .leaf.right::before { display: none; }
    .leaf :global(.sheet) { height: 140.6cqw; min-height: 0; border-radius: 0; padding: 5.7cqw 6.7cqw 6.7cqw 8.6cqw; overflow: hidden; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
  }
</style>
