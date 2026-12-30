<script lang="ts">
  import { ALL_COMPS, ALL_GATES, COMPS, GATES, rowKey, type Bit, type Piece } from '../game/circuit';
  import { LEVELS, TRICKS, levelIndex, type Column, type Game, type Page } from '../game/game.svelte';
  import MiniTable from './MiniTable.svelte';
  import Star from './Star.svelte';
  import TrickPicture from './TrickPicture.svelte';
  let { game, thumbs }: { game: Game; thumbs: Record<Piece, string> } = $props();
  const pages: [Page, string][] = [['prove', 'Prove'], ['pezzi', 'Pezzi'], ['trucchi', 'Trucchi'], ['stelle', 'Stelle']];
  const tint = (c: Column, r: Bit[]) => {
    const v = game.cell(c, r) ?? null;
    if (v === null) return 'q';
    const wanted = game.goal(c, r);
    return (v ? 'y' : '') + (wanted !== null && v !== wanted ? ' no' : '');
  };
  const stars = $derived(game.stars(game.level.id));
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
      {#each pages as [id, label]}<button aria-pressed={game.page === id} data-tab={id} onclick={() => (game.page = id)} aria-label={id === 'stelle' ? `Stelle: ${stars.filter(Boolean).length} su ${stars.length}` : undefined}>{#if id === 'stelle'}{#each stars as s}<Star on={s} size={stars.length > 3 ? 14 : 17} />{/each}{:else}{label}{/if}</button>{/each}
    </div>
    <!-- le prove restano sempre al loro posto; in verticale le altre pagine ci scendono sopra -->
    <div class={{ page: true, under: game.page !== 'prove' }}>
        <table class={{ many: game.columns.length > 5 }}>
          <thead><tr>{#each game.columns as c, i (c.id + i)}<th class={{ hot: game.stepColumn === c.id }}>{game.columns.length > 4 ? c.head.replace('filo ', '') : c.head}{#if c.sub && game.columns.length < 6}<br />{c.sub}{/if}</th>{/each}</tr></thead>
          <tbody>
            {#each game.rows as r (rowKey(r))}
              <tr class={{ now: rowKey(r) === rowKey(game.levers) }} onclick={() => game.setRow(r)}>
                {#each game.columns as c, i (c.id + i)}
                  <td class={tint(c, r)}>{#if c.arrow}{game.cell(c, r) ? '→' : '←'}{:else}{game.cell(c, r) ?? '?'}{/if}</td>
                {/each}
              </tr>
            {/each}
          </tbody>
        </table>
        <p class="key">{game.counting ? 'A e B: 1 = su, 0 = giù. Le altre colonne contano.' : '1 = su, acceso. 0 = giù, spento.'}</p>
        {#if game.columns.some((c) => c.arrow)}<p class="key arrow">→ = la freccia guarda la lampada.</p>{/if}
        {#if canProbe}<p class="key"><b>Tocca una pallina con la lettera</b>: quel filo entra nel quaderno.</p>{/if}
    </div>
    {#if game.page !== 'prove'}
    {#key game.page}<!-- ogni pagina si apre dall'inizio -->
    <div class="page sheet">
      {#if game.page === 'pezzi'}
        <div class="cards">
          {#each ALL_GATES as g}
            <div>
              <img src={thumbs[g]} alt={g} />
              <MiniTable gate={g} known={game.knows(g)} />
              {#if game.knows(g)}<span>{GATES[g].meaning}</span>{:else}<button onclick={() => game.start(game.gateLevel(g))}>Livello {game.gateLevel(g) + 1}</button>{/if}
            </div>
          {/each}
          {#each ALL_COMPS as g}
            <div>
              {#if game.knows(g)}
                <img src={thumbs[g]} alt="" />
                <b>{COMPS[g].name}</b>
                <span>{COMPS[g].meaning}</span>
                <span class="where">{COMPS[g].where}</span>
              {:else}
                <i class="secret">?</i>
                <button onclick={() => game.start(game.gateLevel(g))}>Livello {game.gateLevel(g) + 1}</button>
              {/if}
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
    {/key}
    {/if}
  {/if}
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
  .tabs { display: grid; grid-template-columns: repeat(4, 1fr); gap: 5px; margin-bottom: 10px; }
  .tabs button { background: var(--paper2); box-shadow: none; padding: 6px 1px; min-height: 44px; font-size: 15px; }
  .tabs [data-tab='stelle'] { display: flex; align-items: center; justify-content: center; }
  .tabs [aria-pressed='true'] { background: var(--ink); color: #fff; }
  .tabs [data-tab='stelle'][aria-pressed='true'] { background: var(--wood); box-shadow: inset 0 0 0 2px var(--ink); }
  .under { display: none; }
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
  .key { font-size: 14px; margin: 6px 4px 0; line-height: 1.35; }
  .cards { display: grid; grid-template-columns: 1fr 1fr; gap: 14px 8px; text-align: center; font-size: 14px; line-height: 1.3; }
  .cards img { display: block; width: 92px; height: auto; margin: 0 auto 2px; }
  .cards span { display: block; margin-top: 5px; }
  .cards button { font-size: 15px; padding: 8px 12px; min-height: 44px; margin-top: 8px; background: var(--wood); }
  .cards b { display: block; font-weight: 800; line-height: 1.2; }
  .cards .where { opacity: 0.75; }
  .secret { display: grid; place-items: center; width: 76px; height: 50px; margin: 2px auto; border: 2px dashed #2a1a1255; border-radius: 12px; font: 800 24px Lexend, sans-serif; }
  .trick { font-size: 15px; line-height: 1.35; margin-bottom: 14px; }
  .trick b, .trick span { display: block; }
  .trick b { margin-top: 6px; }
  .trick.lock { border: 2px dashed #2a1a1255; border-radius: 12px; padding: 4px 12px 8px; }
  .shut { flex: 1; display: grid; place-items: center; align-content: center; gap: 14px; min-height: 150px; text-align: center; }
  .shut h3 { font-size: 19px; }
  .shut button { background: var(--wood); }
  .stars { list-style: none; margin: 0; padding: 0; font-size: 15px; line-height: 1.25; }
  .stars li { display: flex; align-items: center; gap: 8px; min-height: 34px; }
  .stars :global(svg) { flex: none; }
  .link { background: none; box-shadow: none; padding: 4px 0; min-height: 34px; font-weight: 400; font-size: 15px; text-align: left; text-decoration: underline; text-decoration-color: #2a1a1266; text-underline-offset: 4px; border-radius: 4px; }
  .link:active:not(:disabled) { box-shadow: none; }

  /* in verticale (le stesse misure di Play.svelte): attaccato al bordo in alto, con mappa e ingranaggio ai lati delle schede */
  @media (max-width: 899px) and (orientation: portrait), (max-width: 699px) and (min-height: 521px) {
    .book { padding: calc(6px + var(--safe-t)) 10px 8px; border-radius: 0 0 20px 20px; box-shadow: 0 5px 0 var(--edge), 0 12px 22px #0004; }
    .book::before { display: none; }
    .tabs { margin: 0 44px 4px; gap: 4px; }
    .tabs button { font-size: 14px; border-radius: 12px; }
    table { border-spacing: 4px 3px; }
    td { height: clamp(26px, 3.9vh, 42px); font-size: 17px; border-radius: 8px; }
    .key { font-size: 13px; margin-top: 3px; }
    .under { display: block; visibility: hidden; }
    .sheet { position: absolute; left: 0; right: 0; top: calc(52px + var(--safe-t)); min-height: calc(100% - 52px - var(--safe-t)); max-height: calc(var(--floor) - 96px - var(--safe-t)); padding: 8px 14px 14px; background: var(--paper); border-radius: 0 0 20px 20px; box-shadow: 0 5px 0 var(--edge), 0 18px 26px #0006; }
    .cards { grid-template-columns: repeat(4, 1fr); font-size: 13px; }
    .cards img { width: 100%; max-width: 92px; }
    .cards button { font-size: 13px; padding: 6px 4px; }
    .trick { display: grid; grid-template-columns: 150px 1fr; column-gap: 12px; }
    .trick :global(svg) { grid-row: span 2; }
    .trick.lock { display: block; }
    .stars { font-size: 16px; }
    .stars li { min-height: 40px; }
    .shut { flex: none; display: flex; justify-content: space-between; min-height: 44px; margin-inline: 48px; gap: 8px; }
    .shut h3 { font-size: 15px; text-align: left; }
    .shut button { font-size: 14px; min-height: 44px; padding: 6px 12px; box-shadow: none; }
  }
  @media (max-width: 349px) { .tabs button { font-size: 12.5px; } }
  /* schermi bassi: la spiegazione dei numeri lascia il posto al banco */
  @media (max-width: 599px) and (max-height: 739px), (max-height: 360px) { .key:not(.arrow) { display: none; } }
  @media (max-width: 599px) and (min-height: 521px) and (max-height: 639px) {
    .tabs { margin-bottom: 1px; }
    .tabs button { min-height: 40px; }
    table { border-spacing: 4px 2px; }
    td { height: 23px; font-size: 16px; border-radius: 7px; }
  }
  @media (min-width: 600px) and (max-width: 899px) and (orientation: portrait) {
    .book { padding-inline: 20px; }
    .tabs button { font-size: 17px; }
    td { font-size: 21px; }
    .key { font-size: 15px; }
    .cards { font-size: 15px; }
    .trick { grid-template-columns: 230px 1fr; font-size: 17px; align-content: center; }
  }
  @media (max-height: 520px) and (orientation: landscape) {
    .book { padding: 8px 10px 8px 22px; }
    .book::before { left: 5px; }
    .tabs { grid-template-columns: 1fr 1fr; gap: 4px; margin-bottom: 4px; }
    .tabs button { min-height: 36px; font-size: 14px; }
    table { border-spacing: 4px 3px; }
    th { font-size: 11px; }
    .many { border-spacing: 2px 3px; }
    .many th { font-size: 10px; }
    td { height: 29px; font-size: 17px; border-radius: 8px; }
    .key { font-size: 12.5px; margin-top: 3px; }
    .cards img { width: 100%; max-width: 92px; }
    .cards { font-size: 13px; }
    .shut { min-height: 0; }
  }
</style>
