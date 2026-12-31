import '@fontsource/lexend/latin-400.css';
import '@fontsource/lexend/latin-600.css';
import '@fontsource/lexend/latin-800.css';
import '@fontsource/patrick-hand/latin-400.css';
import './app.css';
import { mount } from 'svelte';
import App from './App.svelte';
import { startPwa } from './pwa.svelte';

// Le scritte della scena 3D sono disegnate su canvas: servono i caratteri già pronti.
await Promise.race([
  Promise.all(['400', '600', '800'].map((w) => document.fonts.load(`${w} 40px Lexend`, 'Aà'))).catch(() => {}),
  new Promise((r) => setTimeout(r, 2500)),
]);
mount(App, { target: document.getElementById('app')! });
startPwa();
