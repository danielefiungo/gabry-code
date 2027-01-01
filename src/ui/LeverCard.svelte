<script lang="ts">
  import { LEVERS } from '../game/circuit';
  import { type Card } from '../game/game.svelte';
  import { LEVER_TINTS } from '../game/view';
  let { card, arrow = false, bridge = false }: { card: Card; arrow?: boolean; bridge?: boolean } = $props();
  const n = $derived(card.levers.length), at = (i: number) => (n === 1 ? 42 : n === 2 ? 22 + i * 40 : 13 + i * 27);
</script>

<!-- le leve viste di fronte, oppure la pallina di un filo; a destra la lampada (o il ponte, se si parla di lui), che risponde quando la prova è fatta -->
<svg viewBox="0 0 132 62" aria-hidden="true">
  {#if card.wire !== undefined}
    <path d="M6 31H78" stroke={card.wire ? '#e0a800' : '#0a2b2f'} stroke-width="8" stroke-linecap="round" />
    <circle cx="42" cy="31" r="21" fill={card.wire ? '#ffd52e' : '#0a2b2f'} stroke="#2a1a12" stroke-width="2.5" />
    <text x="42" y="32" style:fill={card.wire ? '#2a1a12' : '#fff'}>C</text>
  {:else}
    {#each arrow ? card.levers.slice(0, 1) : card.levers as on, i}
      <rect x={at(i) - 11} y="6" width="22" height="50" rx="7" fill="#c3cfcf" />
      <rect x={at(i) - 3.5} y="14" width="7" height="34" rx="3.5" fill="#1a2c2e" />
      <circle cx={at(i)} cy={on ? 17 : 45} r="13" fill={LEVER_TINTS[i]} stroke="#2a1a12" stroke-width="2" />
      <text x={at(i)} y={on ? 18 : 46} class="s">{LEVERS[i]}</text>
    {/each}
    {#if arrow}
      <!-- il diodo, con la freccia nel verso della prova -->
      <g transform="translate(61 31) rotate({card.levers[1] ? 0 : 180})">
        <path d="M-22 0H22" stroke="#7f8a90" stroke-width="4" />
        <rect x="-17" y="-12" width="34" height="24" rx="5" fill="#1f1b21" />
        <rect x="9" y="-12" width="4" height="24" fill="#d5dadb" />
        <path d="M-13 -3H-5V-8L6 0L-5 8V3H-13Z" fill="#fff" />
      </g>
    {/if}
  {/if}
  {#if bridge}
    <g transform="translate(108 36)" stroke="#2a1a12" stroke-linecap="round">
      <path d="M-15 0L{card.out === 0 ? '6 -22' : '15 0'}" stroke-width="10" stroke-dasharray={card.out === null ? '1 11' : undefined} />
      {#if card.out !== null}<path d="M-15 0L{card.out ? '15 0' : '6 -22'}" stroke={card.out ? '#ffd52e' : '#e98a5b'} stroke-width="5" />{/if}
      <circle cx="-15" r="6" fill="#c3cfcf" stroke-width="2.5" /><circle cx="15" r="6" fill="#c3cfcf" stroke-width="2.5" />
      {#if card.out === null}<text y="-18" class="s" stroke="none">?</text>{/if}
    </g>
  {:else if card.count !== undefined}
    <text x="108" y="31" style:font-size="32px">{card.count}</text>
  {:else}
  <g transform="translate(108 28)">
    {#if card.out}<circle r="22" fill="#ffd52e" opacity="0.45" />{/if}
    <path d="M-7 15C-7 9-14 6-14-4A14 14 0 0 1 14-4C14 6 7 9 7 15Z" fill={card.out ? '#ffd52e' : card.out === 0 ? '#0a2b2f' : '#fff'} stroke="#2a1a12" stroke-width="2.5" stroke-dasharray={card.out === null ? '4 4' : undefined} />
    <path d="M-6 20H6" stroke="#2a1a12" stroke-width="4" stroke-linecap="round" />
    {#if card.out === null}<text y="-1" class="s">?</text>{/if}
  </g>
  {/if}
</svg>

<style>
  svg { display: block; width: 100%; max-width: 150px; height: auto; }
  text { font: 800 21px Lexend, sans-serif; fill: #2a1a12; text-anchor: middle; dominant-baseline: central; }
  .s { font-size: 15px; }
</style>
