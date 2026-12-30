// Il gioco come app: installazione, uso senza rete e aggiornamenti. Il resto è in public/sw.js.

interface InstallPrompt extends Event {
  prompt(): Promise<unknown>;
}
const nav = navigator as Navigator & { standalone?: boolean };
const installed = nav.standalone === true || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;

/** Come si installa qui: con la finestra del browser, a mano (iPhone e iPad), o in nessun modo. */
export const app = $state<{ install: 'prompt' | 'ios' | null }>({
  install: nav.standalone === false && navigator.maxTouchPoints > 0 ? 'ios' : null,
});

let ask: InstallPrompt | null = null;
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  ask = e as InstallPrompt;
  app.install = 'prompt';
});
addEventListener('appinstalled', () => {
  ask = null;
  app.install = null;
});

/** La finestra del browser si può aprire una volta sola: dopo, il pulsante torna quando il browser lo permette di nuovo. */
export async function install() {
  const e = ask;
  ask = null;
  app.install = null;
  await e?.prompt();
}

const running = [...document.querySelectorAll('script[src], link[href]')]
  .map((e) => e.getAttribute('src') ?? e.getAttribute('href')!)
  .filter((f) => f.startsWith('./assets/'));
/** Il service worker ha già messo da parte una versione diversa da questa? */
async function outdated() {
  const html = await (await caches.match('./'))?.text();
  return !!html && !running.every((f) => html.includes(f));
}

/** Chi torna sul gioco trova la versione nuova, se c'è, ma mai a metà di un livello. */
export async function comeBack(playing: boolean) {
  const worker = navigator.serviceWorker?.controller;
  if (!worker) return;
  if (!playing && (await outdated())) location.reload();
  else worker.postMessage('controlla');
}

/** Se iOS accorcia la pagina (vedi app.css), la barretta per uscire sta già nella fascia sotto: il margine per lei non serve. */
function trimBottom() {
  const root = document.documentElement, page = Math.min(innerHeight, root.clientHeight);
  const top = parseFloat(getComputedStyle(root).getPropertyValue('--safe-t')) || 0;
  // la pagina comincia sotto l'orologio (top) e non arriva in fondo: manca almeno l'altezza della barretta
  const short = innerHeight > innerWidth && top > 0 && screen.height - page > 24;
  if (short) root.style.setProperty('--safe-b', '0px');
  else root.style.removeProperty('--safe-b');
}

export function startPwa() {
  // iPhone e iPad: Safari non sempre dà retta alla pagina che chiede di non ingrandire
  for (const e of ['gesturestart', 'gesturechange']) addEventListener(e, (g) => g.preventDefault(), { passive: false });
  if (nav.standalone) {
    trimBottom();
    // all'avvio le misure giuste possono arrivare dopo, e non sempre con un «resize»
    new ResizeObserver(trimBottom).observe(document.documentElement);
    for (const e of ['resize', 'pageshow', 'load']) addEventListener(e, trimBottom);
    for (const ms of [300, 1500]) setTimeout(trimBottom, ms);
  }
  // un'app installata chiede al browser di non buttare via i progressi quando manca spazio
  if (installed) void navigator.storage?.persist?.();
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('Senza rete il gioco non si aprirà:', e));
}
