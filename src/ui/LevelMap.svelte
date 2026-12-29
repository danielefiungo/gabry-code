<script lang="ts">
  import { ALL_GATES, type Gate } from '../game/circuit';
  import { LEVELS, type Game } from '../game/game.svelte';
  import Star from './Star.svelte';
  let { game, thumbs, controls }: { game: Game; thumbs: Record<Gate, string>; controls: import('svelte').Snippet } = $props();
  const chapters = [
    { name: 'Scopri i pezzi', from: 0, to: 5 },
    { name: 'Fai il detective', from: 5, to: 6 },
    { name: 'Completa e smonta', from: 6, to: 10 },
    { name: 'Costruisci', from: 10, to: 11 },
  ];
  const done = (i: number) => game.stars(LEVELS[i].id).some(Boolean);
  const next = $derived(LEVELS.findIndex((_, i) => !done(i)));
  const total = $derived(LEVELS.reduce((n, l) => n + game.stars(l.id).filter(Boolean).length, 0));
  const all = LEVELS.reduce((n, l) => n + l.stars.length, 0);
</script>

<div class="map">
  <header>
    <h1>I tuoi livelli</h1>
    <span class="tot"><Star on={true} />{total} su {all}</span>
    <div class="controls">{@render controls()}</div>
  </header>
  <div class="list">
    {#each chapters as c}
      <section style="--n:{c.to - c.from}">
        <h2>{c.name}</h2>
        <div class="cards">
          {#each LEVELS.slice(c.from, c.to) as l, k}
            <button class={{ next: c.from + k === next }} onclick={() => game.start(c.from + k)}>
              <span class="n">{c.from + k + 1}</span>
              {#if l.kind === 'explore' && l.gate !== 'FILO' && done(c.from + k)}<img src={thumbs[l.gate]} alt={l.gate} />{/if}
              <span class="t">{l.title}</span>
              {#if l.kind === 'free'}<span class="kit">{#each ALL_GATES as g}<img src={thumbs[g]} alt="" />{/each}</span>{/if}
              {#if l.kind === 'free' && game.save.name && done(c.from + k)}<span class="name">{game.save.name}</span>{/if}
              <span class="s">{#each game.stars(l.id) as s}<Star on={s} size={22} />{/each}</span>
            </button>
          {/each}
        </div>
      </section>
    {/each}
  </div>
</div>

<style>
  .map { position: fixed; inset: 0; overflow-y: auto; background: #2a1505b8; color: #fff; padding: calc(18px + var(--safe-t)) max(4vw, 16px) calc(28px + var(--safe-b)); }
  header { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 20px; max-width: 1180px; margin: 0 auto 18px; }
  h1 { font-size: clamp(30px, 4.4vw, 46px); font-weight: 800; line-height: 1.05; }
  .tot { display: flex; align-items: center; gap: 6px; background: var(--paper); color: var(--ink); border-radius: 22px; padding: 6px 16px 6px 10px; font-weight: 600; }
  .controls { display: flex; gap: 8px; margin-left: auto; }
  .list { max-width: 1180px; margin: 0 auto; display: grid; grid-template-columns: repeat(5, 1fr); gap: 22px 16px; }
  section { grid-column: span var(--n); }
  section:last-child { grid-column: 1 / -1; }
  h2 { font-size: 20px; font-weight: 600; margin-bottom: 10px; }
  .cards { display: grid; grid-template-columns: repeat(var(--n), 1fr); gap: 16px; }
  .cards button { position: relative; min-height: 132px; padding: 14px 14px 12px; text-align: left; display: flex; flex-direction: column; gap: 6px; border-radius: 18px; box-shadow: 0 6px 0 var(--edge); }
  .cards button.next { background: var(--on); }
  .n { font-weight: 800; font-size: 26px; line-height: 1; }
  img { position: absolute; right: 8px; bottom: 5px; width: 88px; }
  .kit { position: absolute; right: 14px; top: 0; bottom: 0; display: flex; align-items: center; gap: 6px; }
  .kit img { position: static; width: 104px; }
  .t { font-size: 17px; line-height: 1.22; flex: 1; }
  .name { font-weight: 800; text-transform: uppercase; background: var(--coral); border-radius: 8px; padding: 3px 9px; align-self: flex-start; font-size: 15px; }
  .s { display: flex; gap: 2px; }
  @media (max-width: 1020px) {
    .list { display: block; }
    section { margin-bottom: 22px; }
    .cards { grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 14px 12px; }
    .t { font-size: 15.5px; }
    img { width: 66px; }
    .kit { display: none; }
  }
</style>
