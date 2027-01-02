<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { Sound } from './audio/audio';
  import { moodOf, playlist } from './audio/moments';
  import { LEVERS, type Piece } from './game/circuit';
  import { Game, levelIndex } from './game/game.svelte';
  import type { View } from './game/view';
  import { Stage, type Rect } from './scene/stage';
  import { comeBack } from './pwa.svelte';
  import Icon from './ui/Icon.svelte';
  import LevelMap from './ui/LevelMap.svelte';
  import Menu from './ui/Menu.svelte';
  import Notes from './ui/Notes.svelte';
  import Play from './ui/Play.svelte';
  import Start from './ui/Start.svelte';

  const game = new Game();
  const demo = new Game(false); // la macchina che si muove da sola dietro il titolo
  demo.start(levelIndex('or'));
  const sound = new Sound();
  sound.set(game.save.music, game.save.sound);

  let canvas: HTMLCanvasElement;
  let stage = $state.raw<Stage | null>(null);
  let thumbs = $state.raw<Record<Piece, string> | null>(null);
  let pictures = $state.raw<Record<string, string>>({});
  let broken = $state(false);
  /** il pezzo appena imparato, che vola nel quaderno */
  let earned = $state.raw<{ gate: Piece; x: number; y: number } | null>(null);

  onMount(() => {
    try {
      thumbs = Stage.thumbs();
      const s = new Stage(canvas, {
        press: (i) => game.press(i),
        release: (i) => game.release(i),
        connect: (a, b) => game.connect(a, b),
        disconnect: (t) => game.disconnect(t),
        tapPin: (t) => game.tapPin(t),
        probe: (id) => game.probe(id),
        select: (id) => (id ? game.select(id) : ((game.selected = null), (game.pending = null))),
        removeSelected: () => game.removeSelected(),
        movePart: (id, x, y) => game.movePart(id, x, y),
        spread: (at) => game.spread(at),
        removePart: (id) => game.removePart(id),
        place: (g, at) => game.place(g, at),
        drag: (w) => sound.play(w),
        touch: (from) => game.touch(from),
        tapPart: (id) => game.tapPart(id),
        hole: () => {
          const r = document.querySelector('.hole')?.getBoundingClientRect();
          return r ? { x: r.x, y: r.y, w: r.width, h: r.height } : null;
        },
      });
      stage = s;
      setTimeout(() => Stage.pictures((id, src) => (pictures = { ...pictures, [id]: src }))); // servono alla mappa: il titolo non le aspetta
    } catch (e) {
      console.error(e);
      broken = true;
    }
    const auto = setInterval(() => game.screen === 'start' && !stage?.asleep && demo.flip(Math.floor(Math.random() * 2)), 1700);
    return () => {
      clearInterval(auto);
      stage?.destroy();
    };
  });

  game.on((e) => {
    sound.play(e);
    if (e === 'right' || e === 'open') stage?.celebrate('small');
    else if (e === 'win') stage?.celebrate('round');
    else if (e === 'level' || e === 'chapter') stage?.celebrate(e);
    else if (e === 'earn') {
      const at = stage?.partAt('p1'), gate = game.view.parts[0]?.type;
      if (at && gate) earned = { gate, ...at };
    }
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

  // ogni capitolo ha le sue canzoni; sulla mappa continua quella che c'era
  $effect(() => sound.moment(game.screen === 'play' ? playlist(game.cur) : null, moodOf(game)));

  $effect(() => {
    if (!stage) return;
    stage.paused = game.screen === 'map' || game.screen === 'notes';
    stage.backdrop = game.screen === 'start';
  });

  // il tasto Indietro torna alla schermata di prima, invece di uscire dal gioco
  const DEPTH = { start: 0, map: 1, play: 2, notes: 2 };
  history.replaceState({ depth: 0 }, '');
  $effect(() => {
    const to = DEPTH[game.screen], from = history.state?.depth ?? 0;
    if (to > from) history.pushState({ depth: to }, '');
    else if (to < from) history.go(to - from);
  });
  function back(e: PopStateEvent) {
    const depth = e.state?.depth ?? 0;
    if (depth >= DEPTH[game.screen]) return;
    earned = null;
    if (game.screen === 'play') game.leave();
    else game.screen = 'map';
    if (!depth) game.screen = 'start';
  }

  const hole = (r: Rect) => stage?.setHole(r);
  $effect(() => {
    if (stage && game.screen === 'map') stage.setHole({ x: innerWidth * 0.1, y: innerHeight * 0.1, w: innerWidth * 0.8, h: innerHeight * 0.8 });
  });

  /** Dal banco alla pagina «Pezzi»: adesso quel pezzo è di chi gioca. */
  function fly(el: HTMLElement) {
    const frame = requestAnimationFrame(() => {
      const tab = document.querySelector('[data-tab="pezzi"]') ?? document.querySelector('nav .flip'), to = tab?.getBoundingClientRect();
      if (!to || stage?.calm) return void (earned = null);
      const place = (x: number, y: number, s: number) => `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${s})`;
      const { x, y } = earned!, tx = to.x + to.width / 2, ty = to.y + to.height / 2;
      const a = el.animate(
        [
          { transform: place(x, y, 0.7), opacity: 0 },
          { transform: place(x, y - 40, 1.25), opacity: 1, offset: 0.35 },
          { transform: place((x + tx) / 2, Math.max(90, Math.min(y, ty) - 60), 0.95), opacity: 1, offset: 0.7 },
          { transform: place(tx, ty, 0.2), opacity: 0.6 },
        ],
        { duration: 1500, easing: 'ease-in-out' },
      );
      a.onfinish = () => {
        earned = null;
        tab!.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)', background: '#ffd52e' }, { transform: 'scale(1)' }], { duration: 500, easing: 'ease-out' });
      };
    });
    return () => cancelAnimationFrame(frame);
  }

  function play() {
    sound.unlock();
    game.screen = 'map';
  }
  function toggle(k: 'music' | 'sound') {
    game.save[k] = !game.save[k];
    game.store();
    sound.set(game.save.music, game.save.sound);
    sound.unlock();
  }

  /** Le leve hanno il tasto con la loro lettera. */
  const lever = (k: string) => LEVERS.slice(0, game.leverCount).indexOf(k.toUpperCase());
  function keys(e: KeyboardEvent) {
    stage?.wake();
    if (game.screen !== 'play' || (e.target as HTMLElement).tagName === 'INPUT') return;
    if (e.repeat) return; // un tasto tenuto premuto vale una volta
    const k = e.key.toLowerCase();
    if (game.comic || game.prize) return void (k === 'escape' && (game.comic = game.prize = false)); // sotto il fumetto, o il premio, il banco sta fermo
    if ((e.ctrlKey || e.metaKey) && k === 'z') {
      e.preventDefault();
      game.undo();
    } else if (e.ctrlKey || e.metaKey || e.altKey) return;
    else if (lever(k) >= 0) game.press(lever(k));
    else if (/^[c-j]$/.test(k)) game.probe('p' + (k.charCodeAt(0) - 98));
    else if (/^[1-4]$/.test(k)) game.choose(Number(k) - 1);
    else if (k === 'delete' || k === 'backspace') game.removeSelected();
    else if (k === 'escape') game.selected = game.pending = null;
  }
</script>

<svelte:window onkeydown={keys} onkeyup={(e) => game.release(lever(e.key))} onblur={() => LEVERS.forEach((_, i) => game.release(i))} onpopstate={back} onpointerdown={() => { sound.unlock(); stage?.wake(); }} />
<svelte:document onvisibilitychange={() => { sound.pause(document.hidden); stage?.wake(); game.asleep = document.hidden; if (document.hidden) game.stay(); else comeBack(game.screen === 'play'); }} />

<canvas bind:this={canvas} aria-label="Banco di lavoro. Tasti A e B per muovere le leve."></canvas>

{#snippet controls()}
  {#if game.screen === 'play'}<button class="ic" onclick={() => { earned = null; game.leave(); }} aria-label="Torna ai livelli"><Icon name="map" /></button>{/if}
  <Menu save={game.save} {toggle} restart={game.screen === 'play' ? () => { earned = null; game.restartLevel(); } : undefined} />
{/snippet}

{#if broken}
  <div class="broken"><p>Questo dispositivo non riesce a disegnare la scena 3D. Prova con un browser aggiornato.</p></div>
{:else if stage && thumbs}
  {#if game.screen === 'start'}
    <Start onplay={play} onhole={hole} resume={Object.keys(game.save.stars).length > 0} />
  {:else if game.screen === 'map'}
    <LevelMap {game} {thumbs} {pictures} {controls} />
  {:else if game.screen === 'notes'}
    <Notes {game} {thumbs} />
  {:else}
    <Play {game} {thumbs} {controls} onhole={hole} ondrag={(g, e) => stage?.dragFromTray(g, e)} ontidy={() => stage && game.arrange(stage.tidy())} onpanels={Stage.panels} onsay={() => sound.play('say')} oncall={(t, strong) => stage?.beckon(t, strong)} />
    {#if earned}<img class="earned" src={thumbs[earned.gate]} alt="" {@attach fly} />{/if}
  {/if}
{/if}

<style>
  canvas { position: fixed; inset: 0; width: 100%; height: 100%; touch-action: none; outline: none; }
  .earned { position: fixed; left: 0; top: 0; width: 220px; opacity: 0; pointer-events: none; z-index: 5; filter: drop-shadow(0 12px 14px #0006); }
  .broken { position: fixed; inset: 0; display: grid; place-items: center; background: var(--paper); padding: 24px; text-align: center; }
</style>
