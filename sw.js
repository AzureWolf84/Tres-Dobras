/* Service worker — cache versionado do "app shell". Os dados do casal ficam no IndexedDB, nunca aqui. */
const VERSION = '0.29.0';
const CACHE = 'tres-dobras-' + VERSION;
const ASSETS = ["./", "index.html", "manifest.webmanifest", "app.css", "css-temas.css", "js-config.js", "js-version.js", "js-util.js", "js-schema.js", "js-db.js", "js-biblia-blivre.js", "js-bible.js", "js-catalog.js", "js-content-tasks2.js", "js-engine.js", "js-tasks.js", "js-spirit-content.js", "js-content-devo2.js", "js-content-devo3.js", "js-plans.js", "js-spirit.js", "js-planview.js", "js-dates.js", "js-photos.js", "js-memories.js", "js-qr.js", "js-sync.js", "js-nuvem.js", "js-temas.js", "js-notif.js", "js-busca.js", "js-backup-cifra.js", "js-leitor-qr.js", "js-syncview.js", "js-reminders.js", "js-remview.js", "js-docs.js", "js-exportview.js", "js-app.js", "icon.svg", "icon-192.png", "icon-512.png", "icon-maskable-512.png"];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('tres-dobras-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

// Recebimento pelo menu Compartilhar do Android (share_target do manifesto): guarda o que chegou em um cache à parte
// (que a limpeza de versões não apaga) e redireciona para o app, que lê e mescla.
const INBOX = 'td-inbox';
const MAX_SHARED = 30 * 1024 * 1024;
async function handleShare(req) {
  const dest = new URL('./?compartilhado=1#/mais/sincronizar', self.registration.scope).href;
  try {
    const form = await req.formData();
    const cache = await caches.open(INBOX);
    const stamp = Date.now();
    let n = 0;
    const put = (text, name) => cache.put(new Request(new URL('inbox/' + stamp + '-' + (n++), self.registration.scope).href), new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Nome': encodeURIComponent(name || '') } }));
    for (const f of form.getAll('arquivo')) {
      if (f && typeof f === 'object' && typeof f.text === 'function' && f.size <= MAX_SHARED) await put(await f.text(), f.name);
    }
    for (const k of ['text', 'title']) {
      const v = form.get(k);
      if (typeof v === 'string' && v.includes('TD2.')) await put(v, '');
    }
  } catch (e) { /* segue para o app mesmo assim */ }
  return Response.redirect(dest, 303);
}

// Aviso do casal (Web Push). O aviso NÃO traz conteúdo: o texto é fixo e o app busca os dados como sempre.
self.addEventListener('push', (event) => {
  // O aviso chega cifrado e o navegador já o decifra: aqui só lemos o título e o corpo.
  // Se não houver conteúdo, vale o texto padrão (nunca nada do casal).
  let titulo = 'Três Dobras', corpo = 'Há novidades no casal.';
  try {
    const dados = event.data ? event.data.json() : null;
    if (dados && typeof dados.titulo === 'string') titulo = dados.titulo.slice(0, 60);
    if (dados && typeof dados.corpo === 'string') corpo = dados.corpo.slice(0, 120);
  } catch (e) { /* conteúdo ilegível: mostra o texto padrão */ }
  event.waitUntil(self.registration.showNotification(titulo, {
    body: corpo, icon: 'icon-192.png', badge: 'icon-192.png', tag: 'tres-dobras-casal', renotify: true
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    const aberta = list.find((c) => c.url.startsWith(self.registration.scope));
    if (aberta) return aberta.focus();
    return self.clients.openWindow(self.registration.scope);
  }));
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method === 'POST' && url.origin === self.location.origin && url.pathname === new URL('share-target', self.registration.scope).pathname) {
    event.respondWith(handleShare(req));
    return;
  }
  if (req.method !== 'GET') return;
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetch(req).catch(() => (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()));
    })
  );
});
