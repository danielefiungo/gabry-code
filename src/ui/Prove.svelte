<script lang="ts">
  import { rowKey, type Bit } from '../game/circuit';
  import type { Column, Game } from '../game/game.svelte';
  /** mini: la tabella nel taccuino del telefono, solo da guardare */
  let { game, mini = false }: { game: Game; mini?: boolean } = $props();
  const tint = (c: Column, r: Bit[]) => {
    const v = game.cell(c, r) ?? null;
    if (v === null) return 'q';
    const wanted = game.goal(c, r);
    return (v ? 'y' : '') + (wanted !== null && v !== wanted ? ' no' : '');
  };
  /** due uscite con un nome lungo: «fantasma» e «lanterna» devono stare una accanto all'altra */
  const tight = $derived(game.columns.length > 3 && game.columns.some((c) => c.head.split(' ').some((w) => w.length > 6)));
  const head = (c: Column) => (mini && c.id === 'want' && !game.counting ? 'deve' : mini || game.columns.length > 4 ? c.head.replace('filo ', '') : c.head);
</script>

<!-- le prove già fatte: una riga per ogni modo di mettere le leve -->
<table class={{ mini, tight, tall: game.rows.length > 4, five: game.columns.length === 5, many: game.columns.length > 5, lots: game.columns.length > 7 }}>
  <thead><tr>{#each game.columns as c, i (c.id + i)}<th class={{ hot: game.stepping(c) }}>{head(c)}{#if c.sub && !mini && game.columns.length < 6}<br />{c.sub}{/if}</th>{/each}</tr></thead>
  <tbody>
    {#each game.rows as r (rowKey(r))}
      <tr class={{ now: game.isNow(r) }} onclick={() => mini || game.setRow(r)}>
        {#each game.columns as c, i (c.id + i)}
          <td class={tint(c, r)}>{#if c.arrow}{game.cell(c, r) ? '→' : '←'}{:else}{game.cell(c, r) ?? '?'}{/if}</td>
        {/each}
      </tr>
    {/each}
  </tbody>
</table>

<style>
  table { width: 100%; table-layout: fixed; border-collapse: separate; border-spacing: 5px; text-align: center; }
  th { font-size: 13px; font-weight: 600; line-height: 1.15; vertical-align: bottom; padding: 2px 0; }
  th.hot { background: var(--ink); color: #fff; border-radius: 7px; }
  td { height: 42px; border-radius: 10px; font-size: 21px; font-weight: 800; background: var(--deep); color: #fff; transition: background 0.2s; }
  td.y { background: var(--on); color: var(--ink); }
  td.q { background: none; color: #2a1a1288; box-shadow: inset 0 0 0 2px #2a1a1250; }
  /* sbagliato: il colore del valore resta, con un bordo e una croce */
  td.no { position: relative; box-shadow: inset 0 0 0 4px var(--coral); }
  td.no::after { content: '×'; position: absolute; right: -5px; top: -7px; width: 21px; height: 21px; border-radius: 50%; background: var(--coral); color: var(--ink); font-size: 18px; line-height: 20px; }
  tbody tr { cursor: pointer; }
  tr.now td { outline: 3px solid var(--ink); outline-offset: -1px; }

  /* le stesse misure di Play.svelte e Notebook.svelte */
  @media (max-width: 899px) and (orientation: portrait), (max-width: 699px) and (min-height: 521px) {
    table { border-spacing: 4px 3px; }
    td { height: clamp(26px, 3.9vh, 42px); font-size: 17px; border-radius: 8px; }
  }
  @media (min-width: 600px) and (max-width: 899px) and (orientation: portrait) { td { font-size: 21px; } }
  @media (max-height: 520px) and (orientation: landscape) {
    table { border-spacing: 4px 3px; }
    th { font-size: 11px; }
    .many { border-spacing: 2px 3px; }
    .many th { font-size: 10px; }
    td { height: 29px; font-size: 17px; border-radius: 8px; }
  }

  /* con tre leve le righe sono otto: più basse, perché il banco resti grande */
  .tall { border-spacing: 5px 3px; }
  .tall td { height: 34px; font-size: 18px; border-radius: 8px; }
  @media (max-width: 899px) and (orientation: portrait), (max-width: 699px) and (min-height: 521px) { .tall td { height: 25px; font-size: 16px; } }
  @media (max-height: 520px) and (orientation: landscape) { .tall td { height: 22px; font-size: 14px; } }

  table.mini { width: auto; table-layout: auto; border-spacing: 3px; }
  .mini th { font-size: 11.5px; padding: 0 1px; line-height: 1.05; }
  .mini th.hot { border-radius: 4px; }
  .mini td { height: 21px; min-width: 29px; padding: 0; font-size: 14.5px; line-height: 1; border-radius: 6px; }
  .mini.many td { min-width: 26px; }
  .mini.lots td { min-width: 18px; font-size: 13px; }
  .mini.lots th { font-size: 10.5px; }
  .mini.tall { border-spacing: 3px 2px; }
  .mini.tall td { height: 16px; min-width: 25px; font-size: 12px; border-radius: 5px; }
  .mini td.no { box-shadow: inset 0 0 0 3px var(--coral); }
  .mini td.no::after { right: -4px; top: -5px; width: 14px; height: 14px; font-size: 13px; line-height: 13px; }
  .mini tr.now td { outline-width: 2px; }
  /* telefono in orizzontale: il taccuino ha una colonna sua, larga sempre uguale */
  @media (max-height: 520px) and (orientation: landscape) {
    table.mini { width: 100%; }
    .mini td { height: 24px; min-width: 22px; font-size: 15px; }
    .mini th { font-size: 11px; }
    .mini.many, .mini.five { border-spacing: 2px 3px; }
    .mini.five td { min-width: 18px; }
    .mini.five th, .mini.many th { font-size: 10px; }
    .mini.many td, .mini.tight td { min-width: 14px; font-size: 13px; border-radius: 4px; }
    .mini.tight { border-spacing: 2px 3px; }
    .mini.tight th { font-size: 9.5px; padding: 0; }
    .mini.tight.many th { hyphens: auto; }
    .mini.tall { border-spacing: 2px; }
    .mini.tall td { height: 14px; min-width: 18px; font-size: 11.5px; border-radius: 4px; }
  }
</style>
