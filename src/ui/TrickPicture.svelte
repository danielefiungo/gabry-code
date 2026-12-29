<script lang="ts">
  import type { Gate } from '../game/circuit';
  import type { Trick } from '../game/levels';
  let { trick, thumbs }: { trick: Trick; thumbs: Record<Gate, string> } = $props();

  const W = 62, H = 37.2; // l'immagine del pezzo dentro lo schema
  const two = $derived(trick.wires.some((w) => w[0] === 'B'));
  const from = (f: string | number): [number, number] => (f === 'A' ? [16, two ? 30 : 60] : f === 'B' ? [16, 92] : [trick.parts[f as number][1] + 27, trick.parts[f as number][2]]);
  const to = (p: number | 'L', n?: number): [number, number] => (p === 'L' ? [280, 60] : [trick.parts[p][1] - 27, trick.parts[p][2] + (n ? 8 : -9)]);
  const path = (a: [number, number], b: [number, number]) => {
    const h = Math.max(14, (b[0] - a[0]) / 2);
    return `M${a}C${a[0] + h},${a[1]} ${b[0] - h},${b[1]} ${b}`;
  };
</script>

<svg viewBox="0 0 300 122" aria-hidden="true">
  <rect width="300" height="122" rx="12" fill="var(--teal)" />
  {#each trick.wires as w}<path d={path(from(w[0]), to(w[1], w[2]))} fill="none" stroke="#a9d8d6" stroke-width="4" />{/each}
  {#each trick.parts as [g, x, y]}<image href={thumbs[g]} x={x - W / 2} y={y - H / 2} width={W} height={H} />{/each}
  {#each two ? ['A', 'B'] : ['A'] as l}
    <circle cx="16" cy={from(l)[1]} r="12" fill={l === 'A' ? '#b394ea' : '#86d6a0'} />
    <text x="16" y={from(l)[1] + 5} text-anchor="middle" font-size="14" font-weight="800" fill="#2a1a12">{l}</text>
  {/each}
  <circle cx="281" cy="60" r="11" fill="var(--on)" />
</svg>

<style>
  svg { display: block; width: 100%; }
</style>
