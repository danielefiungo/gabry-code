<script lang="ts">
  import { nameOf, type Piece } from '../game/circuit';
  import { LEVELS, type Game } from '../game/game.svelte';
  import { CHAPTERS, type Level } from '../game/levels';
  import { PAGES } from '../notes/pages';
  import Icon from './Icon.svelte';
  import Star from './Star.svelte';
  let { game, thumbs, pictures, controls }: { game: Game; thumbs: Record<Piece, string>; pictures: Record<string, string>; controls: import('svelte').Snippet } = $props();
  const done = (i: number) => game.stars(LEVELS[i].id).some(Boolean);
  const next = $derived(LEVELS.findIndex((_, i) => !done(i)));
  const total = $derived(LEVELS.reduce((n, l) => n + game.stars(l.id).filter(Boolean).length, 0));
  const piece = (l: Level): Piece | undefined => (l.kind === 'explore' ? (l.gate === 'FILO' ? undefined : l.gate) : l.piece);
  /** Un doppio tocco su «Gioca» non deve aprire il livello che si trova lì sotto. */
  const born = performance.now();
  const open = (i: number) => performance.now() - born > 400 && game.start(i, game.resume(i));
  /** Il livello da fare è in vista, e chi usa la tastiera parte da lì. */
  const here = (el: HTMLElement) => {
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: 'center' });
  };
  /** le pagine arrivate con un premio e mai aperte */
  const fresh = $derived(PAGES.filter(game.isNew));
  const all = LEVELS.reduce((n, l) => n + l.stars.length, 0);
</script>

<div class="map">
  <header>
    <h1>I tuoi livelli</h1>
    <span class="tot"><Star on={true} />{total} su {all}</span>
    <div class="controls">{@render controls()}</div>
  </header>
  <div class="list">
    {#each CHAPTERS as c}
      <section class={{ half: c.to - c.from < 3, roomy: c.to - c.from < 5 }} style="--n:{c.to - c.from}">
        <h2>{c.name}</h2>
        <div class="cards">
          {#each LEVELS.slice(c.from, c.to) as l, k}
            <button class={{ next: c.from + k === next }} {@attach c.from + k === next && here} onclick={() => open(c.from + k)}>
              <span class="n">{c.from + k + 1}</span>
              {#if pictures[l.id]}<img src={pictures[l.id]} alt= />{/if}
              <span class="t">{l.title}</span>
              {#if l.kind === 'free' && game.save.name && done(c.from + k)}<span class="name">{game.save.name}</span>{/if}
              <span class="s">{#each game.stars(l.id) as s}<Star on={s} size={22} />{/each}{#if done(c.from + k) && piece(l)}<img class="got" src={thumbs[piece(l)!]} alt={nameOf(piece(l)!)} />{/if}</span>
            </button>
          {/each}
        </div>
      </section>
    {/each}
  </div>
</div>
<!-- sempre in vista: la mappa si apre già scesa fino al livello da fare -->
<button class="notes" onclick={() => game.openNotes(Math.max(0, PAGES.indexOf(fresh[0])))}><Icon name="book" />Appunti{#if fresh.length}<em>{fresh.length > 1 ? 'pagine nuove!' : 'nuova pagina!'}</em>{/if}</button>

<style>
  .map { position: fixed; inset: 0; overflow-y: auto; background: var(--veil); color: #fff; padding: calc(18px + var(--safe-t)) max(4vw, 16px) calc(84px + var(--safe-b)); }
  header { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 20px; max-width: 1180px; margin: 0 auto 12px; }
  h1 { font-size: clamp(30px, 4.4vw, 46px); font-weight: 800; line-height: 1.05; }
  .tot { display: flex; align-items: center; gap: 6px; background: var(--paper); color: var(--ink); border-radius: 22px; padding: 6px 16px 6px 10px; font-weight: 600; }
  .controls { display: flex; gap: 8px; margin-left: auto; }
  .notes { position: fixed; right: max(4vw, 16px); bottom: calc(16px + var(--safe-b)); display: flex; align-items: center; gap: 8px; box-shadow: 0 4px 0 var(--edge), 0 6px 18px 4px #0009; }
  .notes em { position: absolute; right: -6px; top: -15px; padding: 2px 9px 3px; font: 600 14px/1.25 Lexend, sans-serif; white-space: nowrap; color: #fff; background: #bb3b19; border-radius: 11px; box-shadow: 0 2px 5px #0007; rotate: 3deg; }
  .list { max-width: 1180px; margin: 0 auto; display: grid; grid-template-columns: 1fr 1fr; gap: 12px 16px; }
  section { grid-column: 1 / -1; }
  .half { grid-column: auto; }
  h2 { font-size: 20px; font-weight: 600; margin-bottom: 7px; }
  .cards { display: grid; grid-template-columns: repeat(var(--n), 1fr); gap: 16px; }
  .cards button { position: relative; min-height: 116px; padding: 12px 14px 11px; text-align: left; display: flex; flex-direction: column; gap: 5px; border-radius: 18px; box-shadow: 0 6px 0 var(--edge); }
  .cards button.next { background: var(--on); }
  .n { font-weight: 800; font-size: 26px; line-height: 1; min-height: 40px; }
  img { position: absolute; right: 10px; top: 6px; width: 50px; }
  /* il pezzo che si è imparato qui */
  .got { right: 8px; top: auto; bottom: 7px; width: 48px; }
  .t { font-size: 17px; line-height: 1.22; flex: 1; }
  .name { font-weight: 800; text-transform: uppercase; background: var(--coral); border-radius: 8px; padding: 3px 9px; align-self: flex-start; font-size: 15px; }
  .s { display: flex; gap: 2px; }
  /* nelle file con pochi livelli i cartellini sono larghi: il titolo sta di fianco al numero */
  @media (min-width: 1021px) {
    .roomy button { display: grid; grid-template: auto 1fr / auto 1fr; gap: 4px 12px; min-height: 88px; }
    .roomy .t { padding: 5px 56px 0 0; }
    .roomy .s { grid-column: 1 / -1; align-self: end; }
    .roomy .name { position: absolute; right: 10px; bottom: 9px; }
  }
  @media (max-width: 1020px) {
    .list { display: block; }
    section { margin-bottom: 22px; }
    .cards { grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 14px 12px; }
    .t { font-size: 15.5px; }
  }
  @media (max-width: 479px) {
    header { flex-wrap: nowrap; gap: 10px; }
    h1 { font-size: 24px; }
    .tot { font-size: 15px; padding: 4px 12px 4px 7px; white-space: nowrap; }
  }
</style>
