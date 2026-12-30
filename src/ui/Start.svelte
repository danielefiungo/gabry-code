<script lang="ts">
  import type { Rect } from '../scene/stage';
  import Icon from './Icon.svelte';
  import Install from './Install.svelte';
  let { onplay, onhole, resume }: { onplay: () => void; onhole: (r: Rect) => void; resume: boolean } = $props();
  let hole: HTMLDivElement;
  $effect(() => {
    const report = () => {
      const r = hole.getBoundingClientRect();
      onhole({ x: r.x, y: r.y, w: r.width, h: r.height });
    };
    const ro = new ResizeObserver(report);
    ro.observe(hole);
    report();
    return () => ro.disconnect();
  });
</script>

<!-- il puntino della «i» è un LED acceso, lo stesso dell'icona; sotto c'è la «ı» senza puntino -->
{#snippet i()}<span class="i">ı<svg viewBox="0 0 28 36"><path d="M9.5 28v8M18.5 28v8" stroke="#d5dedf" stroke-width="3.4" /><path d="M4 25V12a10 10 0 0 1 20 0v13z" fill="#ffdc4a" /><path d="M8.5 13c0-3.6 1.8-5.8 4.6-6.8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" /><rect y="22" width="28" height="7.5" rx="3" fill="#f5a81c" /></svg></span>{/snippet}

<div class="start">
  <h1 aria-label="Officina delle invenzioni"><span aria-hidden="true"><b>Off{@render i()}c{@render i()}na</b> <b>delle</b> <b>{@render i()}nvenz{@render i()}on{@render i()}</b></span></h1>
  <div class="hole" bind:this={hole}></div>
  <button class="main" onclick={onplay}><Icon name="play" /> {resume ? 'Continua' : 'Gioca'}</button>
  <Install stars={resume} />
</div>

<style>
  .start { position: fixed; inset: 0; display: grid; grid-template-rows: auto minmax(0, 1fr) auto; justify-items: center; gap: 14px; padding: calc(4vh + var(--safe-t)) 16px calc(5vh + var(--safe-b)); pointer-events: none; }
  h1 { font-size: clamp(38px, 7.2vw, 88px); font-weight: 800; line-height: 1.08; color: var(--paper); text-align: center; text-wrap: balance; filter: drop-shadow(0 5px 0 #3a1d0d) drop-shadow(0 12px 14px #1a0c0480); letter-spacing: -0.02em; }
  h1 b { font-weight: inherit; white-space: nowrap; }
  .i { position: relative; }
  .i svg { position: absolute; left: 50%; bottom: 0.79em; height: 0.38em; translate: -50% 0; overflow: visible; filter: drop-shadow(0 0 0.08em #ffd52ea0); }
  .i:first-child { margin-left: 0.1em; }
  .hole { width: min(1000px, 100%); }
  .start > .main { pointer-events: auto; font-size: 26px; font-weight: 800; min-height: 74px; padding: 14px 42px; border-radius: 24px; display: flex; align-items: center; gap: 12px; box-shadow: 0 7px 0 #b77e06, 0 18px 34px #1a0c0490; }
</style>
