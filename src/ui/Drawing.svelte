<script lang="ts">
  import type { Drawing } from '../notes/plans';
  let { d, label, onflip }: { d: Drawing; label: string; /** una leva del disegno è stata toccata */ onflip?: (i: number) => void } = $props();
</script>

<!-- le leve si toccano anche qui; da tastiera si usano le righe della tabella -->
<svg viewBox="0 0 {d.w} {d.h}" style="max-width: {d.w / 18}em" role="img" aria-label={label}>
  {#each d.ink as i}
    {#if 'd' in i}<path d={i.d} fill={i.w ? 'none' : i.c} stroke={i.w ? i.c : 'none'} stroke-width={i.w} opacity={i.o} />
    {:else}<text x={i.x} y={i.y} font-size={i.s} fill={i.c} text-anchor={i.a}>{i.t}</text>{/if}
  {/each}
  {#if onflip}{#each d.balls as b}<circle cx={b.x} cy={b.y} r="24" role="presentation" onclick={() => onflip(b.i)} />{/each}{/if}
</svg>

<style>
  svg { display: block; width: 100%; height: auto; margin: 0 auto; overflow: visible; }
  path { stroke-linecap: round; stroke-linejoin: round; }
  circle { fill: transparent; cursor: pointer; }
</style>
