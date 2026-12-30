<script lang="ts">
  import { ALL_GATES, GATES, rowKey, type Bit, type Gate } from '../game/circuit';
  import { LEVELS, TRICKS, levelIndex, type Column, type Game, type Page } from '../game/game.svelte';
  import MiniTable from './MiniTable.svelte';
  import Star from './Star.svelte';
  import TrickPicture from './TrickPicture.svelte';
  let { game, thumbs }: { game: Game; thumbs: Record<Gate, string> } = $props();
  const pages: [Page, string][] = [['prove', 'Prove'], ['pezzi', 'Pezzi'], ['trucchi', 'Trucchi'], ['stelle', 'Stelle']];
  const tint = (c: Column, r: Bit[]) => {
    const v = game.cell(c, r) ?? null;
    if (v === null) return 'q';
    const wanted = c.id === 'out' ? game.wanted(r) : null;
    return wanted !== null && v !== wanted ? 'no' : v ? 'y' : '';
  };
  const canProbe = $derived(game.inner.some((i) => !game.probes.includes(i)));
</script>

<section class="book" aria-label="Quaderno">
  {#if game.bookHidden}
    <div class="shut">
      <h3>Il quaderno è chiuso</h3>
      <button onclick={() => game.openBook()}>Apri il quaderno</button>
    </div>
  {:else}
    <div class="tabs">
      {#each pages as [id, label]}<button class={{ small: id === 'stelle' }} aria-pressed={game.page === id} data-tab={id} onclick={() => (game.page = id)}>{label}</button>{/each}
    </div>
    <div class="page">
      {#if game.page === 'prove'}
        <table>
          <thead><tr>{#each game.columns as c, i (c.id + i)}<th class={{ hot: game.stepColumn === c.id }}>{game.columns.length > 4 ? c.head.replace('filo ', '') : c.head}{#if c.sub}<br />{c.sub}{/if}</th>{/each}</tr></thead>
          <tbody>
            {#each game.rows as r (rowKey(r))}
              <tr class={{ now: rowKey(r) === rowKey(game.levers) }} onclick={() => game.setRow(r)}>
                {#each game.columns as c, i (c.id + i)}
                  <td class={tint(c, r)}>{game.cell(c, r) ?? '?'}</td>
                {/each}
              </tr>
            {/each}
          </tbody>
        </table>
        <p class="key">1 = su, acceso. 0 = giù, spento.</p>
        {#if canProbe}<p class="key"><b>Tocca una pallina con la lettera</b>: quel filo entra nel quaderno.</p>{/if}
      {:else if game.page === 'pezzi'}
        <div class="cards">
          {#each ALL_GATES as g}
            <div>
              <img src={thumbs[g]} alt={g} />
              <MiniTable gate={g} known={game.knows(g)} />
              {#if game.knows(g)}<span>{GATES[g].meaning}</span>{:else}<button onclick={() => game.start(game.gateLevel(g))}>Livello {game.gateLevel(g) + 1}</button>{/if}
            </div>
          {/each}
        </div>
      {:else if game.page === 'stelle'}
        {@render goals()}
      {:else}
        {#each TRICKS as t}
          {#if game.hasTrick(t)}
            <div class="trick"><TrickPicture trick={t} {thumbs} /><b>{t.name}</b><span>{t.text}</span></div>
          {:else}
            <div class="trick lock"><b>Trucco segreto</b><span>Lo scopri al livello {levelIndex(t.level) + 1}.</span></div>
          {/if}
        {/each}
      {/if}
    </div>
  {/if}
  <div class="foot">{@render goals()}</div>
</section>

{#snippet goals()}
  <ul class="stars" aria-label="Stelle del livello">
    {#each LEVELS[game.cur].stars as s, i}
      <li>
        <Star on={game.hasStar(game.level.id, i)} />
        {#if game.starRound(i) !== null}<button class="link" onclick={() => game.openStar(i)}>{s}</button>{:else}<span>{s}</span>{/if}
      </li>
    {/each}
  </ul>
{/snippet}

<style>
  .book { display: flex; flex-direction: column; background: var(--paper); border-radius: 8px 20px 20px 8px; padding: 14px 14px 12px 30px; position: relative; box-shadow: 0 6px 0 var(--edge), 0 16px 30px #0005; min-height: 0; }
  .book::before { content: ''; position: absolute; left: 9px; top: 16px; bottom: 16px; width: 10px; background: radial-gradient(circle, var(--wood) 4px, #0000 4.6px) 0 0 / 10px 26px; }
  .page { overflow-y: auto; min-height: 0; overscroll-behavior: contain; padding: 2px; }
  .tabs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px; margin-bottom: 10px; }
  .tabs button { background: var(--paper2); box-shadow: none; padding: 6px 2px; min-height: 44px; font-size: 16px; }
  .tabs [aria-pressed='true'] { background: var(--ink); color: #fff; }
  table { width: 100%; table-layout: fixed; border-collapse: separate; border-spacing: 5px; text-align: center; }
  th { font-size: 13px; font-weight: 600; line-height: 1.15; vertical-align: bottom; padding: 2px 0; }
  th.hot { background: var(--ink); color: #fff; border-radius: 7px; }
  td { height: 42px; border-radius: 10px; font-size: 21px; font-weight: 800; background: var(--deep); color: #fff; transition: background 0.2s; }
  td.y { background: var(--on); color: var(--ink); }
  td.q { background: none; color: #2a1a1288; box-shadow: inset 0 0 0 2px #2a1a1250; }
  td.no { background: var(--coral); color: var(--ink); box-shadow: none; }
  tbody tr { cursor: pointer; }
  tr.now td { outline: 3px solid var(--ink); outline-offset: -1px; }
  .key { font-size: 14px; margin: 6px 4px 0; line-height: 1.35; }
  .cards { display: grid; grid-template-columns: 1fr 1fr; gap: 14px 8px; text-align: center; font-size: 14px; line-height: 1.3; }
  .cards img { display: block; width: 92px; height: auto; margin: 0 auto 2px; }
  .cards span { display: block; margin-top: 5px; }
  .cards button { font-size: 15px; padding: 8px 12px; min-height: 44px; margin-top: 8px; background: var(--wood); }
  .trick { font-size: 15px; line-height: 1.35; margin-bottom: 14px; }
  .trick b, .trick span { display: block; }
  .trick b { margin-top: 6px; }
  .trick.lock { border: 2px dashed #2a1a1255; border-radius: 12px; padding: 4px 12px 8px; }
  .shut { flex: 1; display: grid; place-items: center; align-content: center; gap: 14px; min-height: 150px; text-align: center; }
  .shut h3 { font-size: 19px; }
  .shut button { background: var(--wood); }
  .foot { flex: none; margin-top: 10px; padding-top: 8px; border-top: 2px dashed #2a1a1233; }
  .stars { list-style: none; margin: 0; padding: 0; font-size: 15px; line-height: 1.25; }
  .stars li { display: flex; align-items: center; gap: 8px; min-height: 34px; }
  .stars :global(svg) { flex: none; }
  .link { background: none; box-shadow: none; padding: 4px 0; min-height: 34px; font-weight: 400; font-size: 15px; text-align: left; text-decoration: underline; text-decoration-color: #2a1a1266; text-underline-offset: 4px; border-radius: 4px; }
  .link:active:not(:disabled) { box-shadow: none; }
  .small { display: none; }
  @media (max-width: 899px) and (orientation: portrait), (max-width: 699px), (max-height: 520px) and (orientation: landscape) {
    .book { padding: 8px 10px 8px 24px; }
    .book::before { left: 6px; }
    .foot { display: none; }
    .small { display: block; }
    .tabs { grid-template-columns: repeat(4, 1fr); margin-bottom: 6px; }
    .tabs button { font-size: 14.5px; min-height: 40px; }
    table { border-spacing: 4px 3px; }
    td { height: 29px; font-size: 17px; border-radius: 8px; }
    .cards { grid-template-columns: repeat(4, 1fr); font-size: 13px; }
    .cards img { width: 100%; max-width: 92px; }
    .trick { display: grid; grid-template-columns: 150px 1fr; column-gap: 12px; }
    .trick :global(svg) { grid-row: span 2; }
    .trick.lock { display: block; }
    .shut { min-height: 0; }
  }
  @media (min-width: 600px) and (max-width: 899px) and (orientation: portrait) {
    .tabs button { font-size: 17px; min-height: 46px; }
    td { height: 42px; font-size: 21px; }
    .cards { font-size: 15px; }
    .trick { grid-template-columns: 230px 1fr; font-size: 17px; align-content: center; }
  }
  @media (max-height: 520px) and (orientation: landscape) {
    th { font-size: 11px; }
    .tabs { grid-template-columns: 1fr 1fr; }
    .tabs button { min-height: 36px; }
    .cards { grid-template-columns: 1fr 1fr; }
    .trick { display: block; }
  }
</style>
