<script module lang="ts">
  /** le vignette già disegnate: riaprendo il fumetto non si rifanno */
  const drawn = new Map<string, string[]>();
</script>

<script lang="ts">
  import { onMount } from 'svelte';
  import { fade } from 'svelte/transition';
  import { LEVERS } from '../game/circuit';
  import type { Game } from '../game/game.svelte';
  import { comicOf, type Round, type Scene } from '../game/levels';
  import { LEVER_TINTS } from '../game/view';
  import Icon from './Icon.svelte';
  /** Che cosa deve fare la macchina, a vignette: si vede l'oggetto vero, e accanto come sono le leve. */
  let { game, onpanels }: { game: Game; onpanels: (r: Round, scenes: Scene[]) => string[] } = $props();
  const def = $derived(game.def!), key = $derived(`${game.cur}/${game.round}`);
  const rows = $derived(comicOf(def));
  const at = $derived(rows.map((_, i) => rows.slice(0, i).flat().length));
  let shots: string[] = $state.raw([]);
  onMount(() => {
    shots = drawn.get(key) ?? [];
    // prima compaiono le parole: a disegnare ci vuole un momento
    const t = setTimeout(() => {
      if (!drawn.has(key)) drawn.set(key, onpanels(def, rows.flat()));
      shots = drawn.get(key)!;
    }, 30);
    return () => clearTimeout(t);
  });
  /** nelle storie, le leve che si sono mosse rispetto alla vignetta prima; negli altri casi contano tutte */
  const moved = (scenes: Scene[], i: number, n: number) => !def.stories || scenes[i].levers[n] !== (scenes[i - 1]?.levers[n] ?? 0);
  /** quanti colpi si danno a questo pulsante */
  const tap = (s: Scene, n: number) => (s.taps?.[0] === n ? s.taps[1] : 0);
</script>

<div class="veil" transition:fade={{ duration: 160 }}>
  <div class="sheet" role="dialog" aria-modal="true" aria-label="Che cosa deve fare la macchina">
    <h2>Che cosa deve fare la macchina</h2>
    <div class={{ rows: true, two: rows.length > 1, night: (def.lamps?.length ?? 1) > 1 }}>
      {#each rows as r, k}
        <ol style:--n={r.length}>
          {#each r as s, i}
            <li style:--late="{(at[k] + i) * 0.35}s">
              <div class={['shot', s.want.some(Boolean) && 'on']}>
                {#if shots.length}<img src={shots[at[k] + i]} alt="" />{/if}
                <svg viewBox="0 0 {s.levers.length * 26 + 2} 56" style:--w={s.levers.length} aria-hidden="true">
                  {#each s.levers as on, n}
                    <g opacity={moved(r, i, n) || tap(s, n) ? 1 : 0.55}>
                    {#if def.buttons?.includes(n)}
                      <!-- un pulsante visto di fianco: giù quando si tiene premuto o si dà un colpo, e sotto quanti colpi -->
                      <rect x={n * 26 + 3} y="33" width="22" height="9" rx="3" fill="#c3cfcf" stroke="#2a1a12" stroke-width="1.5" />
                      <rect x={n * 26 + 4.5} y={on || tap(s, n) ? 21 : 11} width="19" height={on || tap(s, n) ? 13 : 23} rx="5" fill={LEVER_TINTS[n]} stroke="#2a1a12" stroke-width="2" />
                      {#if on || tap(s, n)}<path d="M{n * 26 + 14} 3v11M{n * 26 + 9} 9.5l5 5 5-5" fill="none" stroke={(def.lamps?.length ?? 1) > 1 ? '#fff' : '#2a1a12'} stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />{/if}
                      <text x={n * 26 + 14} y={on || tap(s, n) ? 27.5 : 22} class="s">{LEVERS[n]}</text>
                      {#each { length: tap(s, n) > 1 ? tap(s, n) : 0 } as _, k}<circle cx={n * 26 + 14 + (k - (tap(s, n) - 1) / 2) * 6} cy="49" r="2.4" fill="#ffd52e" stroke="#2a1a12" stroke-width="0.8" />{/each}
                    {:else}
                      <rect x={n * 26 + 5} y="4" width="18" height="48" rx="6" fill="#c3cfcf" stroke="#2a1a12" stroke-width="1.5" />
                      <rect x={n * 26 + 11} y="11" width="6" height="34" rx="3" fill="#1a2c2e" />
                      <circle cx={n * 26 + 14} cy={on ? 15 : 41} r="11.5" fill={LEVER_TINTS[n]} stroke="#2a1a12" stroke-width="2" />
                      <text x={n * 26 + 14} y={on ? 15.5 : 41.5}>{LEVERS[n]}</text>
                    {/if}
                    </g>
                  {/each}
                </svg>
              </div>
              <p><b>{s.says}.</b> {s.then}</p>
            </li>
          {/each}
        </ol>
      {/each}
    </div>
    <!-- svelte-ignore a11y_autofocus -->
    <button class="main" autofocus onclick={() => (game.comic = false)}>Ho capito<Icon name="next" /></button>
  </div>
</div>

<style>
  /* la pagina di gioco spegne i tocchi e li riaccende solo per gli elementi suoi: qui vanno riaccesi, se no passano al banco di sotto */
  .veil { pointer-events: auto; position: fixed; inset: 0; z-index: 20; display: grid; place-items: center; padding: calc(10px + var(--safe-t)) 10px calc(10px + var(--safe-b)); background: #1a0c04b8; }
  .sheet { position: relative; display: flex; flex-direction: column; gap: 14px; width: 100%; max-width: 1000px; max-height: 100%; padding: 18px 22px 20px; background: #fffdf6; border-radius: 6px; box-shadow: 0 1px 0 #d9c8a6, 0 16px 40px #0008; animation: put 0.3s cubic-bezier(0.3, 1.3, 0.5, 1) both; }
  .sheet::before, .sheet::after { content: ''; position: absolute; top: -9px; width: 74px; height: 22px; background: #e8d9b4d9; box-shadow: 0 1px 2px #0003; }
  .sheet::before { left: -14px; transform: rotate(-24deg); }
  .sheet::after { right: -14px; transform: rotate(24deg); }
  @keyframes put { from { transform: translateY(14px) scale(0.96); opacity: 0; } }
  h2 { font-size: 21px; font-weight: 800; line-height: 1.2; text-wrap: balance; }
  .rows { display: grid; gap: 14px 26px; min-height: 0; overflow-y: auto; }
  .two { grid-template-columns: 1fr 1fr; }
  ol { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 330px)); justify-content: center; gap: 12px; margin: 0; padding: 2px 2px 4px; list-style: none; }
  li { display: flex; flex-direction: column; gap: 7px; animation: pop 0.4s var(--late) cubic-bezier(0.3, 1.5, 0.5, 1) both; }
  @keyframes pop { from { transform: scale(0.8); opacity: 0; } }
  /* una vignetta: calda se la macchina è accesa */
  .shot { position: relative; display: grid; place-items: center; aspect-ratio: 1; overflow: hidden; background: #cddcdc; border: 3px solid var(--ink); border-radius: 8px; }
  .shot.on { background: #ffe58a; }
  img { position: absolute; right: 2%; bottom: 3%; width: 88%; height: 92%; object-fit: contain; object-position: bottom right; }
  /* più luci: al buio si vede quale è accesa */
  .night .shot { aspect-ratio: 1.15; background: #2b4650; }
  .night img { inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: center; }
  svg { position: absolute; left: 4px; top: 4px; width: calc(var(--w) * 15% + 2px); height: auto; }
  text { font: 800 15px Lexend, sans-serif; fill: #2a1a12; text-anchor: middle; dominant-baseline: central; }
  .s { font-size: 12.5px; }
  p { font-size: 17px; line-height: 1.3; text-wrap: balance; }
  b { font-weight: 700; }
  .main { align-self: flex-end; display: flex; align-items: center; gap: 9px; min-height: 58px; padding: 8px 26px; font-size: 21px; font-weight: 800; box-shadow: 0 6px 0 #b77e06; }
  .main:active { box-shadow: 0 2px 0 #b77e06; }

  @media (max-width: 699px) and (min-height: 521px) {
    .sheet { gap: 10px; padding: 14px 13px 16px; }
    h2 { font-size: 19px; }
    .two { grid-template-columns: 1fr; }
    ol { grid-template-columns: 1fr 1fr; gap: 10px; }
    p { font-size: 15px; }
    .main { align-self: stretch; justify-content: center; }
    /* tre vignette: la prima, dove non succede ancora niente, prende la riga da sola */
    li:first-child:nth-last-child(3) { grid-column: 1 / -1; flex-direction: row; align-items: center; }
    li:first-child:nth-last-child(3) .shot { flex: none; width: calc(50% - 5px); }
  }
  @media (max-width: 399px) and (max-height: 700px) {
    .shot { aspect-ratio: 1.35; }
    p { font-size: 13.5px; line-height: 1.25; }
    h2 { font-size: 18px; }
  }
  @media (max-height: 520px) {
    .sheet { gap: 8px; padding: 10px 16px 12px; max-width: 760px; }
    h2 { font-size: 17px; }
    .shot { aspect-ratio: 1.3; }
    p { font-size: 13.5px; line-height: 1.22; }
    ol { grid-template-columns: repeat(var(--n), minmax(0, 212px)); gap: 9px; }
    .main { position: absolute; right: 14px; top: 8px; min-height: 42px; padding: 4px 16px; font-size: 17px; border-radius: 12px; box-shadow: 0 4px 0 #b77e06; }
    h2 { min-height: 40px; display: flex; align-items: center; }
  }
  @media (prefers-reduced-motion: reduce) { .sheet, li { animation: none; } }
</style>
