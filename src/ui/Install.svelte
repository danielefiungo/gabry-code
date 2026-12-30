<script lang="ts">
  import { app, install } from '../pwa.svelte';
  let { stars }: { stars: boolean } = $props();
  let help: HTMLDialogElement;
</script>

{#if app.install}
  <button class="install" onclick={() => (app.install === 'ios' ? help.showModal() : install())}>Installa il gioco</button>
{/if}

<dialog bind:this={help} aria-labelledby="come" onclick={(e) => e.target === help && help.close()}>
  <div>
    <h2 id="come">Metti il gioco sulla schermata Home</h2>
    <ol>
      <li>
        Tocca
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 9H5v12h14V9h-3M12 15V2M8 6l4-4 4 4" /></svg>
        <b>Condividi</b>. Se non lo vedi, apri prima il menu del browser.
      </li>
      <li>Scorri e scegli <b>Aggiungi alla schermata Home</b>.</li>
      <li>Apri il gioco da lì una volta con internet: poi funziona anche senza.</li>
    </ol>
    {#if stars}<p>L'app comincia da capo: le stelle già prese restano qui nel browser.</p>{/if}
    <button class="main" onclick={() => help.close()}>Ho capito</button>
  </div>
</dialog>

<style>
  .install { pointer-events: auto; color: var(--paper); background: var(--veil); box-shadow: none; font-size: 16px; }
  .install:active:not(:disabled) { box-shadow: none; }
  dialog { pointer-events: auto; border: 0; padding: 0; border-radius: 24px; background: var(--paper); color: var(--ink); width: min(440px, calc(100vw - 32px)); max-height: calc(100dvh - 32px); }
  dialog::backdrop { background: var(--veil); }
  div { padding: 24px; display: grid; gap: 14px; }
  h2 { font-size: 23px; font-weight: 800; line-height: 1.15; }
  ol { margin: 0; padding-left: 24px; display: grid; gap: 10px; }
  li::marker { font-weight: 800; }
  svg { vertical-align: -5px; }
  p { font-size: 15.5px; }
  .main { justify-self: start; }
  @media (max-height: 520px) {
    dialog { width: min(640px, calc(100vw - 32px)); }
    div { padding: 18px 22px 20px; gap: 10px; }
    h2 { font-size: 20px; }
    ol { gap: 6px; font-size: 16px; }
  }
  /* in orizzontale lo spazio in altezza serve alla scena: il pulsante va nell'angolo */
  @media (orientation: landscape) {
    .install { position: absolute; right: max(16px, env(safe-area-inset-right, 0px)); bottom: calc(16px + var(--safe-b)); }
  }
</style>
