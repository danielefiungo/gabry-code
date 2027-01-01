<script lang="ts">
  import { ROWS, type Bit } from '../game/circuit';
  import { upTo, type Table } from '../notes/pages';
  import { arrow } from '../notes/parts';
  import { COLOR, Pad, arc, rect, type P } from '../notes/pencil';
  import { PLANS, answer } from '../notes/plans';
  /** moves sono le mosse fatte fin qui, l'ultima è com'è adesso. Con onpick manca nel ripasso, dove la tabella si legge e basta; blank: da riempire a mano */
  let { t, moves, onpick, blank = false }: { t: Table; moves?: Bit[][]; onpick?: (moves: Bit[][]) => void; blank?: boolean } = $props();

  const E = 20; // unità del disegno in un em
  const heads = $derived(t.heads ?? ['A', 'B', 'C', 'D'].slice(0, t.levers));
  /** nelle storie la prima colonna dice che cosa succede */
  const off = $derived(t.story ? 1 : 0);
  const names = $derived([...(t.story ? [''] : []), ...heads, ...t.cols.map((c) => c[0]), ...(t.words ? [t.words[0]] : [])]);
  const wide = $derived(names.map((s, i) => (i < off ? Math.max(...t.story!.map((x) => x.says.length)) * 0.42 + 0.9 : i < off + heads.length && s.length < 3 ? 2.6 : Math.max(3, s.length * 0.42 + 0.95))));
  const rows = $derived((t.story ?? ROWS[t.levers].map((levers) => ({ says: '', levers, tap: undefined }))).map(({ says, levers: r, tap }, i) => {
    const path = t.story ? upTo(t.story, i) : [r];
    const out = t.cols.map(([, p, k]) => answer(PLANS[p], path[path.length - 1], path.slice(0, -1))[k]), word = t.words?.[1][i];
    return { r, out, path, tap, says, cells: [...(t.arrow ? [''] : r.map((v, n) => (n === tap ? '' : v))), ...(blank ? out.map(() => '') : out), ...(word ? [word] : [])] };
  }));
  const w = $derived(wide.reduce((a, b) => a + b, 0) * E), H = 1.95 * E;
  const h = $derived((rows.length + 1) * H);
  const picked = $derived.by(() => {
    if (!moves) return -1;
    const now = moves[moves.length - 1];
    return rows.findIndex(({ r, path }) => (t.story ? path.join('/') === moves.join('/') : r.every((x, i) => x === now[i])));
  });
  const xs = $derived(wide.reduce<number[]>((a, b) => [...a, a[a.length - 1] + b * E], [0]));

  const ink = $derived.by(() => {
    const p = new Pad(), thin = { w: 1.5 };
    if (!blank) rows.forEach(({ r, out }, i) => [...r, ...out].forEach((v, n) => v && p.fill(rect(xs[n + off] + 2, (i + 1) * H + 2, xs[n + off + 1] - xs[n + off] - 4, H - 4), COLOR.yellow, { gap: 5, o: 0.6 })));
    // un colpo di pulsante
    rows.forEach(({ tap }, i) => tap !== undefined && p.spot((xs[tap + off] + xs[tap + off + 1]) / 2, (i + 1.5) * H, 4.5));
    p.poly(rect(0, 0, w, h));
    for (let i = 1; i <= rows.length; i++) p.line([0, i * H], [w, i * H], i === 1 ? {} : thin);
    for (let k = 1; k < names.length; k++) p.line([xs[k], 0], [xs[k], h], k === heads.length + off ? { w: 2.6 } : thin);
    if (t.arrow) rows.forEach(({ r }, i) => arrow(p, xs[1] / 2, (i + 1.5) * H, r[0] ? 26 : -26));
    return p.ink;
  });
  /** la riga del disegno, cerchiata in rosso */
  const ring = $derived.by(() => {
    if (picked < 0) return [];
    const y = (picked + 1.5) * H, a = H * 0.56, end = arc(w - 6, y, 13, a, -90, 90), start = arc(6, y, 13, a, 90, 285);
    return new Pad().curve([[4, y - a] as P, ...end, ...start], { c: COLOR.red, w: 2.4 }).ink;
  });
</script>

{#snippet draw(list: typeof ink)}{#each list as i}{#if 'd' in i}<path d={i.d} fill="none" stroke={i.c} stroke-width={i.w} opacity={i.o} />{/if}{/each}{/snippet}

<div class="truth" style="--w: {w / E}; grid-template-columns: {wide.map((x) => x + 'em').join(' ')}">
  <svg viewBox="0 0 {w} {h}" aria-hidden="true">{@render draw(ink)}{@render draw(ring)}</svg>
  <div class="row head">{#each names as s}<b>{s}</b>{/each}</div>
  {#each rows as { r, cells, says, tap, path }, i}
    {#snippet line()}{#if says}<em>{says}</em>{/if}{#each cells as c}<span>{c}</span>{/each}{/snippet}
    {#if onpick}
      <button class="row" aria-pressed={i === picked} aria-label={[...(says ? [says] : []), ...names.slice(off).map((s, k) => `${s}: ${t.arrow && !k ? (r[0] ? 'verso la lampada' : 'al contrario') : k === tap ? 'un colpo' : cells[k]}`)].join(', ')} onclick={() => onpick(path)}>{@render line()}</button>
    {:else}<div class="row">{@render line()}</div>{/if}
  {/each}
</div>

<style>
  /* se non ci sta nel foglio si restringe tutta: 3.8em sono i margini della pagina */
  .truth { font-size: min(1em, (100cqw - 3.8em) / var(--w)); position: relative; display: grid; width: max-content; margin: 0 auto; grid-auto-rows: 1.95em; text-align: center; }
  svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
  path { stroke-linecap: round; stroke-linejoin: round; }
  .row { position: relative; grid-column: 1 / -1; display: grid; grid-template-columns: subgrid; align-items: center; }
  button.row { font: inherit; color: inherit; background: none; box-shadow: none; border-radius: 1em; padding: 0; min-height: 0; }
  button.row:active:not(:disabled) { transform: none; box-shadow: none; }
  b { font-weight: 400; }
  span { font-size: 1.2em; line-height: 1; }
  em { font-style: normal; text-align: left; padding-left: 0.5em; white-space: nowrap; }
</style>
