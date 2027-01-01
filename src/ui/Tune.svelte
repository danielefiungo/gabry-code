<script lang="ts">
  import type { Game } from '../game/game.svelte';
  /** Quanto manca alla propria musica: i cassetti pieni, e quelli ascoltati. */
  let { game, mini = false }: { game: Game; mini?: boolean } = $props();
  const heard = $derived(game.phase === 'try' ? Math.min(8, game.heard) : 8);
</script>

<div class={{ mini }}>
  <p><span>Cassetti pieni</span><b class={{ y: game.filled >= 4 }}>{game.filled}</b></p>
  <p><span>Cassetti ascoltati</span><b class={{ y: heard >= 8 }}>{heard} su 8</b></p>
</div>

<style>
  div { display: grid; gap: 7px; padding: 2px; }
  p { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin: 0; font-size: 15px; font-weight: 600; line-height: 1.15; }
  b { flex: none; min-width: 34px; padding: 4px 9px; border-radius: 9px; background: var(--deep); color: #fff; font-weight: 800; text-align: center; }
  b.y { background: var(--on); color: var(--ink); }
  .mini { gap: 4px; }
  .mini p { font-size: 12.5px; }
  .mini b { min-width: 24px; padding: 3px 7px; border-radius: 7px; }
</style>
