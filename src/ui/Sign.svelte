<script lang="ts">
  /** I segni delle storie, dove 0 e 1 non bastano: un colpo di pulsante, lampeggia, i numeri corrono, resta fermo, suona. */
  let { name, times = 1 }: { name: 'tap' | 'blink' | 'run' | 'still' | 'tune'; times?: number } = $props();
</script>

<svg viewBox="0 0 {name === 'tap' && times > 2 ? 24 + (times - 2) * 7 : 24} 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
  {#if name === 'tap'}
    {#each { length: times } as _, i}<circle cx={12 + (i - (times - 1) / 2) * 8 + (times > 2 ? (times - 2) * 3.5 : 0)} cy="8" r={times > 1 ? 3 : 4.5} fill="currentColor" stroke="none" />{/each}
  {:else if name === 'blink'}<path d="M2 13h4V3h5v10h5V3h6" />
  {:else if name === 'run'}<path d="M5 3l5 5-5 5M13 3l5 5-5 5" />
  {:else if name === 'still'}<rect x="7" y="3" width="10" height="10" rx="1.5" fill="currentColor" stroke="none" />
  {:else}<path d="M9 12.5V3l8-1v8.5" /><circle cx="7" cy="12.5" r="2" fill="currentColor" /><circle cx="15" cy="10.5" r="2" fill="currentColor" />{/if}
</svg>

<style>
  svg { display: block; height: 15px; width: auto; max-width: 100%; margin: auto; }
</style>
