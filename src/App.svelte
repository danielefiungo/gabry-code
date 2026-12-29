<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { Sound } from './audio/audio';
  import type { Gate } from './game/circuit';
  import { Game, levelIndex } from './game/game.svelte';
  import type { View } from './game/view';
  import { Stage, type Rect } from './scene/stage';
  import Icon from './ui/Icon.svelte';
  import LevelMap from './ui/LevelMap.svelte';
  import Play from './ui/Play.svelte';
  import Start from './ui/Start.svelte';

  const game = new Game();
  const demo = new Game(false); // la macchina che si muove da sola dietro il titolo
  demo.start(levelIndex('or'));
  const sound = new Sound();
  sound.set(game.save.music, game.save.sound);

  let canvas: HTMLCanvasElement;
  let stage = $state.raw<Stage | null>(null);
  let thumbs = $state.raw<Record<Gate, string> | null>(null);
  let broken = $state(false);

  onMount(() => {
    try {
      thumbs = Stage.thumbs();
      stage = new Stage(canvas, {
        flip: (i) => game.flip(i),
        connect: (a, b) => game.connect(a, b),
        disconnect: (t) => game.disconnect(t),
        tapPin: (t) => game.tapPin(t),
        probe: (id) => game.probe(id),
        select: (id) => (id ? game.select(id) : ((game.selected = null), (game.pending = null))),
        removeSelected: () => game.removeSelected(),
        movePart: (id, x, y) => game.movePart(id, x, y),
        removePart: (id) => game.removePart(id),
        place: (g, at) => game.place(g, at),
        drag: (w) => sound.play(w),
      });
    } catch (e) {
      console.error(e);
      broken = true;
    }
    const auto = setInterval(() => game.screen !== 'play' && demo.flip(Math.floor(Math.random() * 2)), 1700);
    return () => {
      clearInterval(auto);
      stage?.destroy();
    };
  });

  game.on((e) => {
    sound.play(e);
    if (e === 'win') stage?.celebrate();
  });

  // la scena segue lo stato del gioco
  let last: View | null = null;
  $effect(() => {
    const playing = game.screen === 'play';
    const v = playing ? game.view : { ...demo.view, key: 'demo' };
    stage?.update(v);
    // fuori dal gioco nessun suono: il campanello, se suonava, si ferma
    untrack(() => sound.watch(playing && last?.key !== 'demo' ? last : null, v));
    last = v;
  });

  const hole = (r: Rect) => stage?.setHole(r);
  $effect(() => {
    if (stage && game.screen === 'map') stage.setHole({ x: innerWidth * 0.1, y: innerHeight * 0.1, w: innerWidth * 0.8, h: innerHeight * 0.8 });
  });

  function play() {
    sound.unlock();
    game.screen = 'map';
  }
  function toMap() {
    game.act('leave');
    game.screen = 'map';
  }
  function toggle(k: 'music' | 'sound') {
    game.save[k] = !game.save[k];
    game.store();
    sound.unlock();
    sound.set(game.save.music, game.save.sound);
  }

  function keys(e: KeyboardEvent) {
    if (game.screen !== 'play' || (e.target as HTMLElement).tagName === 'INPUT') return;
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === 'z') {
      e.preventDefault();
      game.undo();
    } else if (e.ctrlKey || e.metaKey || e.altKey) return;
    else if (k === 'a' || k === 'b') game.flip(k === 'a' ? 0 : 1);
    else if (k === 'delete' || k === 'backspace') game.removeSelected();
    else if (k === 'escape') game.selected = game.pending = null;
  }
</script>

<svelte:window onkeydown={keys} onpointerdown={() => sound.unlock()} />
<svelte:document onvisibilitychange={() => sound.pause(document.hidden)} />

<canvas bind:this={canvas} aria-label="Banco di lavoro. Tasti A e B per muovere le leve."></canvas>

{#snippet controls()}
  {#if game.screen === 'play'}<button class="ic" onclick={toMap} aria-label="Torna ai livelli"><Icon name="map" /></button>{/if}
  <button class="ic" onclick={() => toggle('music')} aria-pressed={game.save.music} aria-label="Musica"><Icon name="music" off={!game.save.music} /></button>
  <button class="ic" onclick={() => toggle('sound')} aria-pressed={game.save.sound} aria-label="Suoni"><Icon name="sound" off={!game.save.sound} /></button>
{/snippet}

{#if broken}
  <div class="broken"><p>Questo dispositivo non riesce a disegnare la scena 3D. Prova con un browser aggiornato.</p></div>
{:else if stage && thumbs}
  {#if game.screen === 'start'}
    <Start onplay={play} onhole={hole} resume={Object.keys(game.save.stars).length > 0} />
  {:else if game.screen === 'map'}
    <LevelMap {game} {thumbs} {controls} />
  {:else}
    <Play {game} {thumbs} {controls} onhole={hole} ondrag={(g, e) => stage?.dragFromTray(g, e)} />
  {/if}
{/if}

<style>
  canvas { position: fixed; inset: 0; width: 100%; height: 100%; touch-action: none; outline: none; }
  @media (max-height: 520px) and (orientation: landscape) { .ic { width: 44px; min-height: 44px; } }
  .ic { width: 48px; padding: 0; display: grid; place-items: center; }
  .broken { position: fixed; inset: 0; display: grid; place-items: center; background: var(--paper); padding: 24px; text-align: center; }
</style>
