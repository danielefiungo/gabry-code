<script lang="ts">
  import type { SaveData } from '../game/save';
  import Icon from './Icon.svelte';
  let { save, toggle, restart }: { save: SaveData; toggle: (k: 'music' | 'sound') => void; /** dentro un livello */ restart?: () => void } = $props();
  const name = $derived(restart ? 'Musica, suoni e ricomincia' : 'Musica e suoni');
  let box: HTMLDivElement;
  let open = $state(false);
  /** il riquadro si apre verso il lato dove c'è posto */
  let left = $state(false);
  function show() {
    left = box.getBoundingClientRect().left < innerWidth / 2;
    open = !open;
  }
</script>

<svelte:window onpointerdowncapture={(e) => { if (open && !box.contains(e.target as Node)) open = false; }} onkeydown={(e) => { if (e.key === 'Escape') open = false; }} />
<div class="menu" bind:this={box}>
  <button class="ic" onclick={show} aria-expanded={open} aria-label={name}><Icon name="gear" /></button>
  {#if open}
    <div class={{ pop: true, left }} role="group" aria-label={name}>
      {#each [['music', 'Musica'], ['sound', 'Suoni']] as const as [k, label]}
        <button onclick={() => toggle(k)} aria-pressed={save[k]}><Icon name={k} off={!save[k]} />{label}<i></i></button>
      {/each}
      {#if restart}<button class="again" onclick={() => { open = false; restart(); }}><Icon name="again" />Ricomincia il livello</button>{/if}
    </div>
  {/if}
</div>

<style>
  .menu { position: relative; }
  .pop { position: absolute; top: calc(100% + 10px); right: 0; z-index: 6; display: grid; gap: 4px; width: 264px; padding: 8px; background: var(--paper); border-radius: 18px; box-shadow: 0 0 0 2px #2a1a1222, 0 14px 34px #0008; animation: open 0.16s ease-out; transform-origin: top right; }
  .left { right: auto; left: 0; transform-origin: top left; }
  @keyframes open { from { transform: scale(0.85); opacity: 0; } }
  .pop button { display: flex; align-items: center; gap: 12px; background: none; box-shadow: none; padding: 8px 10px; }
  .pop button:active { transform: none; background: var(--paper2); }
  .pop .again { border-top: 2px solid var(--paper2); border-radius: 0 0 12px 12px; margin-top: 2px; padding-top: 12px; }
  /* interruttore acceso o spento */
  i { margin-left: auto; width: 46px; height: 26px; border-radius: 13px; background: #2a1a1240; position: relative; transition: background 0.15s; }
  i::after { content: ''; position: absolute; left: 3px; top: 3px; width: 20px; height: 20px; border-radius: 50%; background: #fff; transition: transform 0.15s; }
  [aria-pressed='true'] i { background: var(--teal); }
  [aria-pressed='true'] i::after { transform: translateX(20px); }
  @media (prefers-reduced-motion: reduce) { .pop { animation: none; } i, i::after { transition: none; } }
</style>
