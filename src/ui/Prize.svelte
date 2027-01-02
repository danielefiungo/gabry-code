<script lang="ts">
  import { fade } from 'svelte/transition';
  import type { Game } from '../game/game.svelte';
  import { PAGES, type Page } from '../notes/pages';
  import { PLANS, sketch } from '../notes/plans';
  import { SKETCHES } from '../notes/sketches';
  import Drawing from './Drawing.svelte';
  import Icon from './Icon.svelte';
  /** Il premio di chi ha scoperto una cosa che esiste davvero: il suo nome, e la pagina degli Appunti che si è appena aperta. */
  let { game, page }: { game: Game; page: Page } = $props();
  const prize = $derived(page.prize!);
  const art = $derived.by(() => {
    if (typeof prize.art === 'string') return SKETCHES[prize.art]();
    const [plan, ...moves] = prize.art;
    return sketch(PLANS[plan], moves[moves.length - 1], moves.slice(0, -1));
  });
  /** chi tocca due volte «Apri il premio» non deve chiuderlo subito */
  const born = performance.now();
  const sure = (f: () => void) => () => performance.now() - born > 500 && f();
</script>

<div class="veil" transition:fade={{ duration: 160 }}>
  <div class="leaf" role="dialog" aria-modal="true" aria-labelledby="premio" style:--w="{art.w}px">
    <i class="tag">{prize.lock ? 'C’è una pagina nei tuoi Appunti!' : 'Una nuova pagina per i tuoi Appunti!'}</i>
    <h2 id="premio">{prize.title}</h2>
    <div class="art"><Drawing d={art} label="" /></div>
    <div class="words">
      <p>{prize.note}</p>
      <p><b>Nella vita vera:</b> {prize.real}</p>
    </div>
    <div class="ways">
      <button onclick={sure(() => game.goOn())}>{game.onwardLabel}</button>
      <!-- svelte-ignore a11y_autofocus -->
      <button class="main" autofocus onclick={sure(() => game.openNotes(PAGES.indexOf(page), true))}><Icon name="book" />Guarda la pagina</button>
    </div>
  </div>
</div>

<style>
  /* la pagina di gioco spegne i tocchi: qui vanno riaccesi, come nel fumetto */
  .veil { pointer-events: auto; position: fixed; inset: 0; z-index: 20; display: grid; place-items: center; overflow-y: auto; padding: calc(26px + var(--safe-t)) 14px calc(14px + var(--safe-b)); background: #1a0c04b8; }
  /* un foglio strappato dal quaderno a quadretti, scritto a matita */
  .leaf { --q: 13px; position: relative; display: grid; gap: 12px 26px; width: 100%; max-width: 560px; padding: 34px 28px 24px; font: 400 21px/1.3 'Patrick Hand', 'Comic Sans MS', sans-serif; color: #26418f; background: linear-gradient(#cfe0efa0 1px, #0000 1px) 0 0 / var(--q) var(--q), linear-gradient(90deg, #cfe0efa0 1px, #0000 1px) 0 0 / var(--q) var(--q), #fffdf6; border-radius: 5px; box-shadow: 0 16px 40px #0008; animation: give 0.7s cubic-bezier(0.25, 1.5, 0.45, 1) both; }
  @keyframes give { from { transform: translateY(70px) rotate(-9deg) scale(0.3); opacity: 0; } }
  .tag { position: absolute; left: 50%; top: -16px; translate: -50% 0; padding: 5px 18px 6px; font: 600 15.5px/1.3 Lexend, sans-serif; white-space: nowrap; color: #2a1a12; background: var(--on); box-shadow: 0 2px 5px #0005; rotate: -1.4deg; }
  h2 { font-size: 34px; font-weight: 400; line-height: 1.12; text-align: center; text-wrap: balance; color: #d8452f; }
  .art { width: min(100%, var(--w)); margin: 0 auto; }
  .words { display: grid; align-content: start; gap: 10px; }
  p { text-wrap: pretty; }
  b { font-weight: 400; color: #d8452f; }
  .ways { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; margin-top: 6px; }
  .ways button { flex: 1 1 auto; display: flex; align-items: center; justify-content: center; gap: 9px; min-height: 56px; padding: 8px 18px; font-size: 18px; white-space: nowrap; }
  .ways .main { flex-grow: 2; font-size: 20px; font-weight: 800; }

  @media (max-width: 479px) {
    .leaf { gap: 10px; padding: 30px 18px 18px; font-size: 19.5px; }
    h2 { font-size: 30px; }
    .ways { flex-direction: column-reverse; }
  }
  /* telefono piccolo: tutto un po' più stretto, così non si scorre */
  @media (max-height: 640px) and (orientation: portrait) {
    .veil { padding-top: calc(20px + var(--safe-t)); padding-bottom: calc(8px + var(--safe-b)); }
    .leaf { gap: 7px; padding: 24px 16px 14px; font-size: 18.5px; line-height: 1.25; }
    h2 { font-size: 27px; }
    .art :global(svg) { max-height: 160px; }
    .words { gap: 6px; }
    .ways { gap: 9px; margin-top: 2px; }
    .ways button { min-height: 50px; padding-block: 5px; }
  }
  /* telefono in orizzontale: il disegno di fianco alle parole, e più largo se ha le scritte piccole */
  @media (max-height: 520px) and (orientation: landscape) {
    .veil { padding-block: calc(20px + var(--safe-t)) calc(8px + var(--safe-b)); }
    .leaf { grid-template: 'art title' auto 'art words' 1fr 'ways ways' auto / clamp(250px, var(--w) * 0.78, 330px) minmax(0, 1fr); gap: 6px 24px; max-width: 760px; padding: 20px 22px 14px; font-size: 18px; line-height: 1.25; }
    .tag { top: -14px; font-size: 14px; padding-block: 3px 4px; }
    h2 { grid-area: title; font-size: 27px; text-align: left; }
    .art { grid-area: art; align-self: center; }
    .words { grid-area: words; gap: 6px; }
    .ways { grid-area: ways; }
    .ways button { min-height: 46px; padding-block: 4px; }
  }
  @media (prefers-reduced-motion: reduce) { .leaf { animation: none; } }
</style>
