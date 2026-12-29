<script lang="ts">
  let { on, size = 26 }: { on: boolean; size?: number } = $props();
</script>

<svg viewBox="-12 -12 24 24" width={size} height={size} role="img" aria-label={on ? 'stella presa' : 'stella da prendere'}>
  <path d="M0-10.5L3.1-3.6L10.5-2.9L4.9 2L6.6 9.3L0 5.4L-6.6 9.3L-4.9 2L-10.5-2.9L-3.1-3.6Z" fill={on ? '#ffd52e' : '#0000'} stroke="#2a1a12" stroke-width="1.7" stroke-linejoin="round" opacity={on ? 1 : 0.55} />
</svg>
