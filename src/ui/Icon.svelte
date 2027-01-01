<script lang="ts">
  let { name, off = false }: { name: 'map' | 'music' | 'sound' | 'undo' | 'step' | 'play' | 'home' | 'gear' | 'check' | 'again' | 'next' | 'power' | 'bulb' | 'table' | 'box' | 'book' | 'close' | 'tidy' | 'comic' | 'print'; off?: boolean } = $props();
  const paths = {
    map: 'M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14',
    music: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
    sound: 'M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7M19 6a9 9 0 0 1 0 12',
    undo: 'M9 7L4 12l5 5M4 12h10a5 5 0 0 1 0 10h-2',
    step: 'M5 5l8 7-8 7zM17 5v14',
    play: 'M7 4l13 8-13 8z',
    check: 'M5 13l5 5L19 7',
    again: 'M19 12a7 7 0 1 1-2.2-5.1M19 3v5h-5',
    next: 'M4 12h15M13 5.5l6.5 6.5-6.5 6.5',
    power: 'M13.5 2.5L5 13.5h6l-1 8 8.5-11.5h-6z',
    bulb: 'M9.5 18.5h5M10.5 21.5h3M12 2.5a6.5 6.5 0 0 1 3.8 11.8c-.8.6-1.1 1.2-1.1 2H9.3c0-.8-.3-1.4-1.1-2A6.5 6.5 0 0 1 12 2.5z',
    table: 'M4 5h16v14H4zM4 10h16M4 14.5h16M12 5v14',
    box: 'M4 8l8-4.5L20 8v8.5L12 21l-8-4.5zM4 8l8 4.5L20 8M12 12.5V21',
    book: 'M7 3h12v18H7a2.5 2.5 0 0 1-2.5-2.5v-13A2.5 2.5 0 0 1 7 3zM9 3v18M12.5 8H16M12.5 12H16',
    tidy: 'M4.5 4h5a1.5 1.5 0 0 1 1.5 1.5v3A1.5 1.5 0 0 1 9.5 10h-5A1.5 1.5 0 0 1 3 8.5v-3A1.5 1.5 0 0 1 4.5 4zM4.5 14h5a1.5 1.5 0 0 1 1.5 1.5v3A1.5 1.5 0 0 1 9.5 20h-5A1.5 1.5 0 0 1 3 18.5v-3A1.5 1.5 0 0 1 4.5 14zM16 9h3.5A1.5 1.5 0 0 1 21 10.5v3a1.5 1.5 0 0 1-1.5 1.5H16a1.5 1.5 0 0 1-1.5-1.5v-3A1.5 1.5 0 0 1 16 9z',
    comic: 'M3 4h8v7H3zM13 4h8v7h-8zM3 13h18v7H3z',
    print: 'M7 9V3h10v6M7 17H4.5A1.5 1.5 0 0 1 3 15.5v-5A1.5 1.5 0 0 1 4.5 9h15a1.5 1.5 0 0 1 1.5 1.5v5a1.5 1.5 0 0 1-1.5 1.5H17M7 14h10v7H7z',
    close: 'M5.5 5.5l13 13M18.5 5.5l-13 13',
    home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
    gear: 'M10.1 5.0L10.3 2.1L13.7 2.1L13.9 5.0L15.6 5.6L17.8 3.8L20.2 6.2L18.4 8.4L19.0 10.1L21.9 10.3L21.9 13.7L19.0 13.9L18.4 15.6L20.2 17.8L17.8 20.2L15.6 18.4L13.9 19.0L13.7 21.9L10.3 21.9L10.1 19.0L8.4 18.4L6.2 20.2L3.8 17.8L5.6 15.6L5.0 13.9L2.1 13.7L2.1 10.3L5.0 10.1L5.6 8.4L3.8 6.2L6.2 3.8L8.4 5.6zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  };
</script>

<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d={paths[name]} fill={name === 'play' || name === 'step' || name === 'power' ? 'currentColor' : 'none'} />
  {#if off}<path d="M3 3l18 18" stroke="var(--coral)" stroke-width="3.2" />{/if}
</svg>
