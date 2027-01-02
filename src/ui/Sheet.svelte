<script lang="ts">
  import type { Bit, Piece } from '../game/circuit';
  import { PAGES, RECAP, opening, rowOf, type Lock, type Page } from '../notes/pages';
  import { COLOR, Pad } from '../notes/pencil';
  import { PLANS, answer, sketch, type Plan } from '../notes/plans';
  import { SKETCHES } from '../notes/sketches';
  import Drawing from './Drawing.svelte';
  import Truth from './Truth.svelte';

  let { page, thumbs, has, isNew, levelOf, onlevel, onpage, foot }: {
    page: Page;
    thumbs: Record<Piece, string>;
    /** la stella che apre una pagina o un riquadro è già stata presa? */
    has: (l?: Lock) => boolean;
    /** arrivata con un premio e mai aperta */
    isNew: (p: Page) => boolean;
    levelOf: (l: Lock) => number;
    onlevel: (l: Lock) => void;
    onpage: (i: number) => void;
    /** in fondo all'indice, solo a schermo */
    foot?: import('svelte').Snippet;
  } = $props();

  /** le mosse fatte fin qui: le macchine che ricordano le guardano tutte, le altre solo l'ultima */
  let made = $state.raw<Bit[][]>();
  const moves = $derived(made ?? opening(page));
  const levers = $derived(moves[moves.length - 1]), past = $derived(moves.slice(0, -1));
  const set = (i: number, v: Bit) => levers.map((x, k) => (k === i ? v : x));
  /** un pulsante si preme e si lascia, una leva cambia posto */
  const flip = (i: number) => (made = page.buttons?.includes(i) ? [...moves, set(i, 1), set(i, 0)] : [...moves, set(i, (1 - levers[i]) as Bit)]);
  /** una riga della tabella: le leve che non nomina restano dove sono */
  const pick = (path: Bit[][]) => (made = path.map((r) => levers.map((v, k) => r[k] ?? v)));

  const number = $derived(PAGES.indexOf(page) + 1);
  const open = $derived(has(page.lock));
  const live = $derived(open && page.blocks.some((b) => b.plan && has(b.lock)));
  const table = $derived(page.blocks.some((b) => b.table && has(b.lock)));
  /** c'è una riga cerchiata? Nelle storie manca se si è mossa una leva di testa propria */
  const ringed = $derived(page.blocks.some((b) => b.table && has(b.lock) && (!b.table.story || rowOf(b.table.story, moves) >= 0)));
  const hint = $derived(page.build ? `Tocca ${table ? 'una riga, o ' : ''}${page.touch ?? 'il pulsante: il LED risponde'}.` : !ringed && table ? 'Tocca una riga, o una leva.' : table ? 'Tocca un’altra riga, o una leva.' : page.buttons ? 'Tocca il pulsante: il disegno cambia.' : 'Tocca le leve: il disegno cambia.');
  const line = new Pad().line([2, 5], [298, 4], { c: COLOR.red, w: 2.6 }).ink;
  const squares = $props.id();
  const said = (id: keyof typeof PLANS) => {
    const p: Plan = PLANS[id], out = answer(p, levers, past).slice(-p.lamps.length);
    return `Disegno: ${p.lamps.map((l, i) => `${l.name} ${out[i] ? 'acces' : 'spent'}${p.real ? 'o' : 'a'}`).join(', ')}`;
  };
</script>

{#snippet secret(l: Lock)}
  <div class="secret"><i>?</i><span>Si scopre al livello {levelOf(l)}</span><button onclick={() => onlevel(l)}>Vai al livello</button></div>
{/snippet}

<article class={{ sheet: true, secretpage: !open, dense: page.dense, build: page.build }} aria-label={open ? page.title : 'Pagina segreta'}>
  <svg class="grid" aria-hidden="true"><pattern id={squares} width="0.65em" height="0.65em" patternUnits="userSpaceOnUse"><rect width="0.65em" height="0.05em" /><rect width="0.05em" height="0.65em" /></pattern><rect width="100%" height="100%" fill="url(#{squares})" /></svg>
  {#if !open}
    <h2>Pagina segreta</h2>
    {@render secret(page.lock!)}
  {:else}
    <header class={{ taped: page.photo }}>
      <h2>{page.title}</h2>
      <svg viewBox="0 0 300 9" preserveAspectRatio="none" aria-hidden="true">{#each line as i}{#if 'd' in i}<path d={i.d} fill="none" stroke={i.c} stroke-width={i.w} opacity={i.o} />{/if}{/each}</svg>
      {#if page.sub}<p class="sub">{page.sub}</p>{/if}
      {#if page.rule}<p class="rule"><mark>{page.rule}</mark></p>{/if}
      {#if page.photo}<img class="photo" src={thumbs[page.photo]} alt="" />{/if}
    </header>

    {#if page.id === 'indice'}
      <p class="owner">Questo quaderno è di <span></span></p>
      <ol class="contents" style="--rows: {Math.ceil((PAGES.length - 1) / 2)}">
        {#each PAGES as p, i}
          {#if i}<li class={{ no: !has(p.lock) }}><button onclick={() => onpage(i)}><span>{has(p.lock) ? p.title : 'Pagina segreta'}{#if isNew(p)}{' '}<em>nuova!</em>{/if}</span><i></i><b>{i + 1}</b></button></li>{/if}
        {/each}
      </ol>
      {@render foot?.()}
    {:else if page.id === 'ripasso'}
      <div class="recap">
        {#each RECAP as r}
          <section>
            {#if has(r.lock)}
              <Drawing d={SKETCHES[r.sketch]()} label={r.sketch} />
              <p>{r.short}</p>
              <Truth t={r.table} />
            {:else}{@render secret(r.lock)}{/if}
          </section>
        {/each}
        <section class="remember">
          <h3>Da ricordare</h3>
          <p>1 = su, acceso.<br />0 = giù, spento.</p>
          {#if has(['not', 0])}<p>La pallina bianca vuol dire «al contrario».</p>{/if}
          {#if has(['travestito', 1])}<p>Un NAND con gli ingressi uniti fa da NOT.</p>{/if}
          {#if has(['indietro', 1])}<p>Un filo che torna indietro è una memoria.</p>{/if}
        </section>
      </div>
    {:else if page.id === 'invenzione'}
      <p>Questa pagina si riempie a matita, dopo averla stampata.</p>
      <p class="fill">Si chiama</p>
      <p class="fill">Si accende quando</p>
      <p class="fill"></p>
      <h3>I pezzi e i fili</h3>
      <div class="frame"></div>
      <h3>La tabella di verità</h3>
      <Truth t={{ levers: 2, cols: [['lampada', 'andPonti', 0]] }} blank />
    {:else}
      <div class="blocks">
        {#each page.blocks as b}
          <section class={{ wide: b.wide, curio: b.curio, careful: b.careful }} style:--tall={b.tall}>
            <h3>{b.title}</h3>
            {#if has(b.lock)}
              {#if b.table}<Truth t={b.table} moves={live ? moves : undefined} onpick={live ? pick : undefined} />{/if}
              {#if b.plan}<Drawing d={sketch(PLANS[b.plan], levers, past)} label={said(b.plan)} onflip={flip} />{/if}
              {#if b.sketch}<Drawing d={SKETCHES[b.sketch]()} label={b.title ?? ''} />{/if}
              {#if b.steps}<ol class="steps">{#each b.steps as s}<li>{s}</li>{/each}</ol>{/if}
              {#if b.trouble}<dl>{#each b.trouble as [see, look]}<div><dt>{see}:</dt> <dd>{look}</dd></div>{/each}</dl>{/if}
              {#if b.note}<p>{b.note}</p>{/if}
            {:else}{@render secret(b.lock!)}{/if}
          </section>
        {/each}
      </div>
      {#if page.real && has(page.late)}<p class="real"><b>Nella vita vera:</b> {page.real}</p>{/if}
      {#if live}<p class={{ tip: true, screen: page.build }}>{ringed && !page.build ? 'I disegni mostrano la riga cerchiata.' : ''} <span>{hint}</span></p>{/if}
    {/if}
  {/if}
  <span class="num">{number}</span>
</article>

<style>
  /* Le misure sono in em: a schermo e sulla carta la pagina è la stessa, cambia solo --fs. Due quadretti fanno una riga. */
  .sheet { --q: calc(var(--fs) * 0.65); position: relative; font: 400 var(--fs) / calc(var(--q) * 2) 'Patrick Hand', 'Comic Sans MS', sans-serif; color: #26418f; background-color: #fffdf6; isolation: isolate; padding: calc(var(--q) * 3) 1.6em calc(var(--q) * 4); display: flex; flex-direction: column; }
  /* i quadretti sono un disegno, non uno sfondo CSS: Safari in stampa ne perdeva le righe orizzontali */
  .grid { position: absolute; inset: 0; z-index: -1; width: 100%; height: 100%; border-radius: inherit; }
  h2, h3 { font-weight: 400; }
  p { text-wrap: pretty; }
  h2 { font-size: 2.3em; line-height: calc(var(--q) * 4); color: #d8452f; }
  h3 { font-size: 1.12em; line-height: calc(var(--q) * 2); color: #d8452f; margin-bottom: calc(var(--q) * 0.6); }
  pattern rect { fill: #cfe0ef; }
  path { stroke-linecap: round; }
  header { position: relative; margin-bottom: calc(var(--q) * 1.5); }
  header svg { display: block; width: min(100%, 17em); height: 0.5em; overflow: visible; }
  .taped { min-height: 7em; padding-right: 10.5em; }
  .sub { font-size: 1.1em; }
  .rule { font-size: 1.2em; text-wrap: balance; line-height: calc(var(--q) * 2.4); margin-top: calc(var(--q) * 0.4); }
  /* l'evidenziatore è più basso della riga, se no copre le code delle lettere di quella sopra */
  mark { color: inherit; background: linear-gradient(100deg, #ffe45c00 0, #ffe45cc0 0.4em, #ffe45c99 calc(100% - 0.4em), #ffe45c00 100%) 0 62% / 100% 1em no-repeat; box-decoration-break: clone; -webkit-box-decoration-break: clone; padding: 0 0.35em; margin-left: -0.35em; }
  /* la figurina del pezzo, attaccata con lo scotch */
  .photo { position: absolute; right: 0; top: 0.3em; width: 9.4em; padding: 0.8em 0.6em; background: #fff; box-shadow: 0 0 0 1px #0001, 0 0.15em 0.5em #0004; rotate: 3deg; }
  .taped::after { content: ''; position: absolute; right: 3em; top: -0.5em; width: 3.6em; height: 1.4em; background: #e9d9a6b0; rotate: -4deg; }

  .blocks { display: grid; grid-auto-flow: row dense; grid-template-columns: 1fr; gap: calc(var(--q) * 2) 1.4em; }
  .blocks p, .recap p { margin-top: calc(var(--q) * 0.6); }
  /* i passi: il numero è cerchiato a mano, come si fa sul quaderno */
  .steps { list-style: none; margin: 0; padding: 0; display: grid; gap: calc(var(--q) * 0.5); counter-reset: passo; }
  .steps li { position: relative; padding-left: 1.9em; text-wrap: pretty; counter-increment: passo; }
  .steps li::before { content: counter(passo); position: absolute; left: 0; top: 0.02em; width: 1.3em; height: 1.3em; display: grid; place-items: center; line-height: 1; color: #d8452f; border: 0.1em solid; border-radius: 48% 52% 55% 45% / 52% 46% 54% 48%; }
  /* la curiosità: un biglietto giallo fermato con lo scotch */
  .curio { position: relative; align-self: start; padding: calc(var(--q) * 1.1) 1.1em calc(var(--q) * 1); background: #fff3b0; box-shadow: 0 0 0 1px #0000000d, 0 0.12em 0.4em #0003; rotate: -0.5deg; }
  .curio::before { content: ''; position: absolute; left: 50%; top: -0.55em; width: 3.6em; height: 1.1em; translate: -50% 0; background: #e9d9a6c0; rotate: -2deg; }
  .curio h3 { margin-bottom: 0; }
  .blocks .curio p { margin-top: 0; }
  /* un avviso vero: niente scotch, e un bordo rosso ripassato */
  .careful { align-self: start; padding: calc(var(--q) * 0.8) 1.1em; border: 0.16em solid #d8452f; border-radius: 0.7em 1.1em 0.6em 1.2em; background: #fff5f0; }
  .careful h3 { margin-bottom: 0; }
  .blocks .careful p { margin-top: 0; }
  dl { margin: 0; display: grid; gap: calc(var(--q) * 0.5); }
  dt, dd { display: inline; margin: 0; }
  dt { color: #d8452f; }
  .real { margin-top: calc(var(--q) * 2); }
  .real b { font-weight: 400; color: #d8452f; }
  .tip { margin-top: auto; padding-top: calc(var(--q) * 1.5); font-size: 0.94em; color: #6a6470; }
  .num { position: absolute; right: 1.3em; bottom: calc(var(--q) * 1.2); color: #6a6470; }

  .secret { display: grid; justify-items: center; gap: 0.3em; border: 2px dashed #8d8893; border-radius: 1em 1.4em 0.9em 1.6em; padding: 0.8em; text-align: center; }
  .secret i { font: 400 3em / 1 'Patrick Hand', sans-serif; color: #8d8893; }
  .secret button { font: 400 1em / 1.2 'Patrick Hand', sans-serif; color: inherit; background: none; box-shadow: none; text-decoration: underline; text-underline-offset: 0.2em; }
  .secretpage .secret { margin: 4em auto; width: min(100%, 20em); padding: 2em; }

  .owner { display: flex; gap: 0.5em; font-size: 1.2em; margin-bottom: var(--q); }
  .owner span { flex: 1; border-bottom: 2px dotted #8d8893; }
  /* su due colonne con la griglia: in stampa WebKit ignora `columns`, e l'indice usciva dal foglio */
  .contents { list-style: none; margin: 0; padding: 0; display: grid; align-content: start; column-gap: 2em; }
  li button { display: flex; align-items: baseline; gap: 0.5em; width: 100%; font: inherit; font-size: 1.15em; line-height: 1.2; color: inherit; background: none; box-shadow: none; padding: 0.3em 0.2em; min-height: 0; text-align: left; border-radius: 0.4em; }
  li i { flex: 1; border-bottom: 2px dotted #8d889399; }
  li b { font-weight: 400; }
  .no { color: #6a6470; }
  li em { font-style: normal; color: #d8452f; }

  .recap { display: grid; grid-template-columns: 1fr; gap: calc(var(--q) * 2.5) 1.4em; text-align: center; }
  .recap section > :global(svg) { width: 11em; }
  .recap p { margin-bottom: calc(var(--q) * 0.4); }
  .recap .remember { text-align: left; }
  .fill { display: flex; gap: 0.5em; margin-top: var(--q); font-size: 1.1em; }
  .fill::after { content: ''; flex: 1; min-height: 1.4em; border-bottom: 2px dotted #8d8893; }
  .fill + h3, .frame + h3 { margin-top: calc(var(--q) * 2); }
  .frame { flex: 1; min-height: 15em; border: 2px solid #8d8893; border-radius: 0.5em 0.9em 0.6em 1em; }

  @container book (max-width: 460px) {
    h2 { font-size: 2em; }
    .taped { padding-right: 7.6em; min-height: 6em; }
    .photo { width: 7.4em; padding: 0.6em 0.4em; }
    .taped::after { right: 2.2em; width: 3em; }
  }
  @container book (min-width: 560px) {
    .blocks, .recap { grid-template-columns: 1fr 1fr; }
    .blocks section { grid-row: span var(--tall, 1); }
    .wide { grid-column: 1 / -1; }
    .contents { grid-auto-flow: column; grid-template-rows: repeat(var(--rows), auto); grid-auto-columns: 1fr; }
  }
  @media print {
    .dense { --fs: 2.26cqw; }
    .build .blocks { row-gap: calc(var(--q) * 1.5); }
    .blocks, .recap { grid-template-columns: 1fr 1fr; }
    .blocks section { grid-row: span var(--tall, 1); }
    .wide { grid-column: 1 / -1; }
    .contents { grid-auto-flow: column; grid-template-rows: repeat(var(--rows), auto); grid-auto-columns: 1fr; }
    /* «nuova!» serve solo a schermo, e sulla carta porterebbe via mezza riga */
    .tip span, .tip.screen, .secret button, li em { display: none; }
    /* con quasi cinquanta pagine le righe dell'indice si stringono un poco, se no l'ultima esce dal foglio */
    .contents button { padding-block: 0.06em; }
  }
</style>
