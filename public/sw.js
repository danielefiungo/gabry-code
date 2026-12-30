// Fa funzionare il gioco senza rete. La pagina si apre sempre dalla copia salvata; intanto, se c'è rete,
// si guarda se è uscita una versione nuova: si scarica tutta e vale dalla volta dopo.
const PAGE = new URL('./', self.location).href;
const ASSETS = new URL('./assets/', self.location).href;
// Il prefisso serve: su github.io la memoria è in comune con gli altri siti dello stesso utente.
const CACHE = 'officina-delle-invenzioni';

/** Scarica pagina e file insieme. Se qualcosa manca non cambia niente: resta la versione di prima. */
async function refresh() {
  const cache = await caches.open(CACHE);
  const page = await fetch(PAGE, { cache: 'no-cache' });
  if (!page.ok) throw new Error(`pagina non scaricata: ${page.status}`);
  const html = await page.clone().text();
  const files = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => new URL(m[1], PAGE).href).filter((u) => u.startsWith(ASSETS));
  if (!files.length) throw new Error('nella pagina non ci sono i file del gioco');

  const saved = await cache.match(PAGE);
  if (saved && (await saved.text()) === html) {
    // i file della versione di prima si tolgono solo adesso: prima poteva servirsene una pagina ancora in apertura
    for (const old of await cache.keys()) if (old.url !== PAGE && !files.includes(old.url)) await cache.delete(old);
    return;
  }
  await cache.addAll(files);
  await cache.put(PAGE, page);
}

self.addEventListener('install', (e) => e.waitUntil(refresh().then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('message', (e) => e.data === 'controlla' && e.waitUntil(refresh().catch(() => {})));

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = e.request.url.split(/[?#]/)[0];
  if (url === PAGE) e.waitUntil(refresh().catch(() => {}));
  else if (!url.startsWith(ASSETS)) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(url)).then((hit) => hit ?? fetch(e.request)));
});
