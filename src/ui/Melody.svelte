<script lang="ts">
  import type { Game } from '../game/game.svelte';
  /** La musica da scrivere: una colonna per cassetto, una riga per nota. Si accende la colonna che sta suonando. */
  let { game }: { game: Game } = $props();
  const NOTES = [[4, 'Do', '#ff6f61'], [2, 'Re', '#f5b638'], [1, 'Mi', '#5aa9f0']] as const;
  const list = $derived(game.drawers!), now = $derived(game.levers[0] ? game.view.step : null);
  /** «Tocca a te» indica il primo cassetto vuoto. */
  const free = $derived(list.indexOf(0));
</script>

<div class="notes" role="group" aria-label="Le note degli otto cassetti">
  {#each NOTES as [v, name, tint], r (v)}
    <b style:grid-row={r + 1}>{name}</b>
    {#each list as n, i (i)}
      <button style:grid-row={r + 1} style:--tint={tint} class={{ on: n & v, now: i === now }} data-free={i === free || undefined} aria-pressed={!!(n & v)} aria-label="Cassetto {i + 1}, {name}" onclick={() => game.setNote(i, v)}></button>
    {/each}
  {/each}
  <b style:grid-row="4" aria-hidden="true"></b>
  {#each list as _, i (i)}<i style:grid-row="4" class={{ now: i === now }} aria-hidden="true">{i + 1}</i>{/each}
</div>

<style>
  .notes { display: grid; grid-template-columns: 30px repeat(8, minmax(0, 64px)); gap: 5px; align-items: center; }
  b { color: #fff; font-size: 16px; font-weight: 800; text-align: center; }
  button { position: relative; min-height: 0; height: 40px; padding: 0; border-radius: 9px; background: #57494680; box-shadow: inset 0 0 0 2px #7d6c67; }
  button.on { background: var(--tint); box-shadow: inset 0 0 0 2px #fff8, 0 3px 0 #0006; }
  /* la nota si riconosce anche senza il colore */
  button.on::after { content: '♪'; position: absolute; inset: 0; display: grid; place-items: center; color: var(--ink); font: 800 21px/1 Lexend, sans-serif; }
  button.now { outline: 3px solid var(--on); outline-offset: 0; }
  i { color: #ffffffb8; font: 600 13px/1.1 Lexend, sans-serif; text-align: center; }
  i.now { border-radius: 6px; background: var(--on); color: var(--ink); }
  @media (max-width: 599px) {
    .notes { grid-template-columns: 24px repeat(8, minmax(0, 1fr)); gap: 4px 3px; }
    button { height: 42px; }
    b { font-size: 14px; }
  }
  @media (max-width: 599px) and (max-height: 699px) { button { height: 36px; } }
  @media (max-height: 520px) and (orientation: landscape) {
    .notes { grid-template-columns: 30px repeat(8, minmax(0, 1fr)); gap: 4px; }
    button { height: 31px; }
    /* i numeri dei cassetti qui non ci stanno: si accende la colonna */
    i, b[aria-hidden] { display: none; }
  }
</style>
