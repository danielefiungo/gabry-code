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

<div class="start">
  <h1>Officina delle invenzioni</h1>
  <div class="hole" bind:this={hole}></div>
  <button class="main" onclick={onplay}><Icon name="play" /> {resume ? 'Continua' : 'Gioca'}</button>
  <Install stars={resume} />
</div>

<style>
  .start { position: fixed; inset: 0; display: grid; grid-template-rows: auto minmax(0, 1fr) auto; justify-items: center; gap: 14px; padding: calc(4vh + var(--safe-t)) 16px calc(5vh + var(--safe-b)); pointer-events: none; }
  h1 { font-size: clamp(38px, 7.2vw, 88px); font-weight: 800; line-height: 1; color: var(--paper); text-align: center; text-wrap: balance; text-shadow: 0 5px 0 #3a1d0d, 0 14px 30px #1a0c04a0; letter-spacing: -0.02em; }
  .hole { width: min(1000px, 100%); }
  .start > .main { pointer-events: auto; font-size: 26px; font-weight: 800; min-height: 74px; padding: 14px 42px; border-radius: 24px; display: flex; align-items: center; gap: 12px; box-shadow: 0 7px 0 #b77e06, 0 18px 34px #1a0c0490; }
</style>
