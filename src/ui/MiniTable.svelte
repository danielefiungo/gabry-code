<script lang="ts">
  import { GATES, ROWS, type Gate } from '../game/circuit';
  let { gate, known }: { gate: Gate; known: boolean } = $props();
  const g = $derived(GATES[gate]);
</script>

<span class="mini" style="--n:{g.inputs + 1}">
  {#each ['A', 'B'].slice(0, g.inputs) as h}<b>{h}</b>{/each}<b>=</b>
  {#each ROWS[g.inputs] as r}
    {#each r as x}<i class={{ y: x }}>{x}</i>{/each}
    {#if known}<i class={{ y: g.f(r[0], r[1] ?? 0) }}>{g.f(r[0], r[1] ?? 0)}</i>{:else}<i class="q">?</i>{/if}
  {/each}
</span>

<style>
  .mini { display: grid; grid-template-columns: repeat(var(--n), 24px); gap: 3px; justify-content: center; text-align: center; font-size: 14px; }
  b { font-weight: 600; line-height: 18px; }
  i { font-style: normal; font-weight: 600; line-height: 21px; border-radius: 6px; background: var(--deep); color: #fff; }
  .y { background: var(--on); color: var(--ink); }
  .q { background: none; color: var(--ink); box-shadow: inset 0 0 0 1.5px #2a1a1266; }
</style>
