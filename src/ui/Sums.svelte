<script lang="ts">
  import { ROWS, rowKey, type Bit } from '../game/circuit';
  import type { Game } from '../game/game.svelte';
  /** La tabella delle addizioni: a sinistra il primo numero, in alto il secondo, nelle caselle quello che risponde la macchina. */
  let { game, mini = false }: { game: Game; mini?: boolean } = $props();
  const NUMBERS = ROWS[2];
  const out = $derived(game.columns.find((c) => c.id === 'out')!);
  const says = (l: Bit[]) => game.cell(out, l) ?? null;
  const tint = (l: Bit[]) => (says(l) === null ? 'q' : (says(l) ? 'y' : '') + (says(l) !== game.goal(out, l) ? ' no' : ''));
</script>

<table class={{ mini }}>
  <thead><tr><th class="plus">+</th>{#each NUMBERS as _, i (i)}<th>{i}</th>{/each}</tr></thead>
  <tbody>
    {#each NUMBERS as a, n (n)}
      <tr>
        <th>{n}</th>
        {#each NUMBERS.map((b) => [...a, ...b]) as l, i (i)}
          <td class={[tint(l), rowKey(l) === rowKey(game.levers) && 'now']}><button disabled={mini} tabindex={mini ? -1 : 0} aria-label="{n} più {i}{says(l) === null ? '' : `: fa ${says(l)}`}" onclick={() => game.setRow(l)}>{says(l) ?? '?'}</button></td>
        {/each}
      </tr>
    {/each}
  </tbody>
</table>

<style>
  table { width: 100%; table-layout: fixed; border-collapse: separate; border-spacing: 5px; text-align: center; }
  th { height: 34px; font-size: 19px; font-weight: 800; border-radius: 9px; background: var(--paper2); }
  .plus { background: none; font-size: 24px; }
  td { height: 44px; padding: 0; border-radius: 10px; background: var(--deep); color: #fff; transition: background 0.2s; position: relative; }
  td button { display: block; width: 100%; height: 100%; min-height: 0; padding: 0; background: none; box-shadow: none; color: inherit; font-size: 21px; font-weight: 800; opacity: 1; }
  td.y { background: var(--on); color: var(--ink); }
  td.q { background: none; color: #2a1a1288; box-shadow: inset 0 0 0 2px #2a1a1250; }
  td.no { box-shadow: inset 0 0 0 4px var(--coral); }
  td.no::after { content: '×'; position: absolute; right: -5px; top: -7px; width: 21px; height: 21px; border-radius: 50%; background: var(--coral); color: var(--ink); font-size: 18px; font-weight: 800; line-height: 20px; pointer-events: none; }
  td.now { outline: 3px solid var(--ink); outline-offset: -1px; }

  /* le stesse misure di Prove.svelte */
  @media (max-width: 899px) and (orientation: portrait), (max-width: 699px) and (min-height: 521px) {
    table { border-spacing: 4px 3px; }
    td, th { height: clamp(26px, 3.9vh, 42px); }
  }
  @media (max-height: 520px) and (orientation: landscape) {
    table { border-spacing: 4px 3px; }
    td, th { height: 30px; }
    td button { font-size: 17px; }
    th { font-size: 15px; }
  }
  table.mini { width: auto; border-spacing: 3px; }
  .mini th { height: 20px; width: 24px; font-size: 13px; border-radius: 5px; }
  .mini .plus { font-size: 16px; }
  .mini td { height: 21px; width: 29px; border-radius: 6px; }
  .mini td button { font-size: 14.5px; line-height: 1; }
  .mini td.no { box-shadow: inset 0 0 0 3px var(--coral); }
  .mini td.no::after { right: -4px; top: -5px; width: 14px; height: 14px; font-size: 13px; line-height: 13px; }
  .mini td.now { outline-width: 2px; }
  @media (max-height: 520px) and (orientation: landscape) {
    table.mini { width: 100%; }
    .mini td, .mini th { width: auto; height: 23px; }
  }
</style>
