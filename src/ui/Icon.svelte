<script lang="ts">
  let { name, off = false }: { name: 'map' | 'music' | 'sound' | 'undo' | 'step' | 'play' | 'home'; off?: boolean } = $props();
  const paths = {
    map: 'M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14',
    music: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
    sound: 'M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7M19 6a9 9 0 0 1 0 12',
    undo: 'M9 7L4 12l5 5M4 12h10a5 5 0 0 1 0 10h-2',
    step: 'M5 5l8 7-8 7zM17 5v14',
    play: 'M7 4l13 8-13 8z',
    home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  };
</script>

<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d={paths[name]} fill={name === 'play' || name === 'step' ? 'currentColor' : 'none'} />
  {#if off}<path d="M3 3l18 18" stroke="var(--coral)" stroke-width="3.2" />{/if}
</svg>
