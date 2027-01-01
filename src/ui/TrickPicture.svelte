<script lang="ts">
  import { inputsOf, isTransistor, type Piece } from '../game/circuit';
  import type { Trick } from '../game/levels';
  let { trick, thumbs }: { trick: Trick; thumbs: Record<Piece, string> } = $props();

  const W = 62, H = 37.2; // l'immagine del pezzo dentro lo schema
  const two = $derived(trick.wires.some((w) => w[0] === 'B'));
  const pila = $derived(trick.wires.some((w) => w[0] === 'P'));
  const from = (f: string | number): [number, number] => {
    if (f === 'P') return [16, 18];
    if (f === 'A') return [16, two ? (pila ? 56 : 30) : 60];
    if (f === 'B') return [16, pila ? 98 : 92];
    const [t, x, y] = trick.parts[f as number];
    return [x + 27, y - (isTransistor(t) ? 9 : 0)]; // la strada dei transistor passa in alto
  };
  const to = (p: number | 'L', n?: number): [number, number] => (p === 'L' ? [280, 60] : [trick.parts[p][1] - 27, trick.parts[p][2] + (inputsOf(trick.parts[p][0]) === 1 ? 0 : n ? 8 : -9)]);
  const path = (a: [number, number], b: [number, number]) => {
    // un filo che torna indietro gira intorno al pezzo: sopra se arriva in alto, sotto se arriva in basso
    if (b[0] < a[0]) {
      const y = b[1] < 50 ? 10 : 112;
      return `M${a}C${a[0] + 26},${a[1]} ${a[0] + 26},${y} ${a[0]},${y}L${b[0]},${y}C${b[0] - 26},${y} ${b[0] - 26},${b[1]} ${b}`;
    }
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
  {#if pila}
    <circle cx="16" cy="18" r="12" fill="#2a1a12" stroke="#ffd52e" stroke-width="3" />
    <text x="16" y="23" text-anchor="middle" font-size="16" font-weight="800" fill="#ffd52e">+</text>
  {/if}
  <circle cx="281" cy="60" r="11" fill="var(--on)" />
</svg>

<style>
  svg { display: block; width: 100%; }
</style>
