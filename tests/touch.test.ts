import { expect, it } from 'vitest';
import play from '../src/ui/Play.svelte?raw';

const sources = import.meta.glob<string>('../src/ui/*.svelte', { query: '?raw', import: 'default', eager: true });

it('quello che si apre sopra il banco si può toccare', () => {
  // `.play` lascia passare i tocchi al banco, e `.play > *` li riaccende solo per gli elementi scritti in Play.svelte:
  // un componente messo lì dentro deve riaccenderli da solo
  expect(play).toMatch(/\.play \{[^}]*pointer-events: none/);
  const top = play.slice(play.indexOf('<div class={{ play: true'), play.indexOf('<style>'));
  const inside = [...top.matchAll(/^ {2}(?:\{[#:@][^\n<]*)?<([A-Z]\w+)/gm)].map((m) => m[1]);
  expect(inside).toContain('Comic');
  for (const name of inside) {
    const src = sources[`../src/ui/${name}.svelte`], root = src.slice(src.lastIndexOf('</script>')).match(/<\w+ class="(\w+)"/)![1];
    expect(src, `${name}: .${root}`).toMatch(new RegExp(`\\.${root} \\{[^}]*pointer-events: auto`));
  }
});
