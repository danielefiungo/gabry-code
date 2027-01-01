<script lang="ts">
  import type { Game, Strip } from '../game/game.svelte';
  import Icon from './Icon.svelte';
  import Sign from './Sign.svelte';
  /** mini: nel taccuino del telefono ci sta una striscia sola, da guardare */
  let { game, mini = false }: { game: Game; mini?: boolean } = $props();
  const told = $derived(!!game.def?.stories);
  const shown = $derived(game.strips[game.strip]);
  /** nel taccuino le caselle sono sempre quante ne servono alla storia più lunga: la larghezza non cambia, e il banco accanto non si sposta */
  const room = $derived(told ? Math.max(3, ...game.strips.map((s) => s.rows[0].cells.length)) : 6);
  /** la storia a parole, per chi non vede le caselle */
  const words = (i: number) => {
    const s = game.strips[i], names = s.rows.slice(game.leverCount).map((r) => r.head);
    // dove conta il tempo un numero non dice tutto: si legge che cosa succede
    const scenes = game.def!.stories![i].scenes.map((x, k) => `${x.says}: ${x.look ? x.then : s.rows.slice(game.leverCount).map((r, n) => `${names[n]} ${r.cells[k].goal}`).join(', ')}`.replace(/\.$/, ''));
    return `Recita la storia «${s.name}». ${scenes.join('. ')}. ${s.right ? 'Riuscita.' : s.right === false ? 'Da rivedere.' : 'Da provare.'}`;
  };
  type Cell = Strip['rows'][number]['cells'][number];
  const tint = (c: Cell) => (c.taps ? 'tap' : c.value === undefined ? 'q' : (c.value || (c.mark && !c.wrong && c.mark !== 'still') ? 'y' : '') + (c.wrong ? ' no' : ''));
</script>

{#snippet film(s: Strip)}
  <!-- il tempo va da sinistra a destra: una colonna per momento -->
  <span class="film" style:--n={mini ? room : Math.max(s.rows[0].cells.length, 3)}>
    {#each s.rows as r, k}
      <b style:grid-row={k + 1}>{r.head}</b>
      {#each r.cells as c, i}<i class={[tint(c), i === s.now && 'now']} style:grid-row={k + 1}>{#if c.taps}<Sign name="tap" times={c.taps} />{:else if c.mark && !(c.mark === 'still' && c.value != null && game.def?.tally)}<Sign name={c.mark} />{:else}{c.value === undefined ? c.goal : (c.value ?? '?')}{/if}</i>{/each}
    {/each}
  </span>
{/snippet}

{#if mini}
  <div class="mini">
    <!-- i nomi stanno tutti nello stesso posto e se ne vede uno: anche questi non devono allargare il taccuino -->
    <p>{#each game.strips as s, i}<span class={{ off: s !== shown }} aria-hidden={s !== shown}>{#if told && game.strips.length > 1}<em>{i + 1}/{game.strips.length}</em>{/if}{s.name}</span>{/each}</p>
    {@render film(shown)}
  </div>
{:else}
  <div class="strips">
  {#each game.strips as s, i}
    {#if told}
      <!-- tutta la striscia si tocca -->
      <button class="strip" disabled={game.busy} aria-label={words(i)} onclick={() => game.tell(i)}>
        <span class="name"><Icon name="play" />{s.name}{#if s.right}<u><Icon name="check" /></u>{/if}</span>
        {@render film(s)}
      </button>
    {:else}
      <div class="strip"><span class="name">{s.name}</span>{@render film(s)}</div>
    {/if}
  {/each}
  </div>
{/if}

<style>
  .strip { display: block; width: 100%; min-height: 0; margin-bottom: 8px; padding: 6px 9px 8px; font-weight: 400; text-align: left; background: var(--paper2); border-radius: 12px; box-shadow: 0 3px 0 var(--edge); }
  button.strip:disabled { opacity: 1; }
  .name { display: flex; align-items: center; gap: 6px; min-height: 21px; margin-bottom: 4px; font-size: 15px; font-weight: 600; line-height: 1.1; }
  .name > :global(svg) { flex: none; width: 15px; height: 15px; }
  u { flex: none; display: grid; place-items: center; width: 21px; height: 21px; margin-left: auto; border-radius: 50%; background: #23794a; color: #fff; }
  u :global(svg) { width: 14px; height: 14px; }
  .film { display: grid; grid-template-columns: 64px repeat(var(--n), minmax(0, 1fr)); gap: 3px 4px; align-items: center; }
  .film b { grid-column: 1; font-size: 13.5px; font-weight: 600; line-height: 1; overflow: hidden; text-overflow: ellipsis; }
  i { position: relative; height: 22px; border-radius: 6px; background: var(--deep); color: #fff; font: 800 15px/22px Lexend, sans-serif; text-align: center; transition: background 0.2s; }
  i.tap { display: grid; color: var(--on); }
  i:has(> :global(svg)) { display: grid; place-items: center; }
  i.y { background: var(--on); color: var(--ink); }
  /* ancora da vedere: la cifra chiara dice che cosa deve fare */
  i.q { background: none; color: #2a1a12a8; box-shadow: inset 0 0 0 2px #2a1a1250; }
  i.now { outline: 3px solid var(--ink); outline-offset: -1px; }
  /* sbagliato: il colore del valore resta, con un bordo e una croce, come nella tabella */
  i.no { box-shadow: inset 0 0 0 3px var(--coral); }
  i.no::after { content: '×'; position: absolute; right: -5px; top: -7px; width: 18px; height: 18px; border-radius: 50%; background: var(--coral); color: var(--ink); font-size: 16px; line-height: 17px; }

  /* tablet in verticale: il quaderno è largo e basso, le storie stanno una accanto all'altra e il banco resta grande */
  @media (min-width: 600px) and (max-width: 899px) and (orientation: portrait) {
    .strips { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 10px; }
    .strips > :only-child { max-width: 420px; }
  }

  .mini p { display: grid; max-width: 172px; margin: 0 0 3px; font-size: 12px; font-weight: 600; line-height: 1.15; }
  .mini p span { grid-area: 1 / 1; }
  .mini .off { visibility: hidden; }
  .mini em { margin-right: 5px; padding: 0 5px; border-radius: 8px; background: var(--ink); color: #fff; font-style: normal; font-size: 11px; }
  .mini .film { grid-template-columns: auto repeat(var(--n), 26px); gap: 3px; justify-content: start; }
  .mini b { max-width: 54px; font-size: 11.5px; letter-spacing: -0.01em; }
  .mini i { height: 21px; border-radius: 6px; font-size: 14px; line-height: 21px; }
  .mini i.now { outline-width: 2px; }
  .mini i.no::after { right: -4px; top: -5px; width: 14px; height: 14px; font-size: 13px; line-height: 13px; }
  @media (max-height: 520px) and (orientation: landscape) {
    .mini .film { grid-template-columns: auto repeat(var(--n), minmax(0, 1fr)); }
    .mini b { max-width: 46px; font-size: 10.5px; }
  }
</style>
