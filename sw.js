/* Analista - guarda a página e as bibliotecas no iPad para abrir sem internet.
   O modelo de IA é guardado pela própria biblioteca WebLLM, fora deste cache. */
const VERSAO = 'analista-2026-12-16a';
const PROPRIOS = ['./', './index.html', './manifest.webmanifest', './brasao.png', './icone-180.png', './icone-512.png'];
const BIBLIOTECAS = [
  'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs',
  'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs',
  'https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js',
  'https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.86/+esm'
];
const CDN = ['cdn.jsdelivr.net', 'cdnjs.cloudflare.com'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSAO);
    await c.addAll(PROPRIOS);
    await Promise.all(BIBLIOTECAS.map(u => fetch(u, { mode: 'cors' }).then(r => r.ok && c.put(u, r)).catch(() => {})));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('analista-') && k !== VERSAO) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  const proprio = u.origin === self.location.origin;
  if (!proprio && !CDN.includes(u.hostname)) return; // modelo (Hugging Face) e motor: a WebLLM cuida
  if (proprio && r.mode === 'navigate') {
    // Página: tenta a versão nova; sem internet, usa a guardada.
    e.respondWith(fetch(r).then(resp => {
      const copia = resp.clone();
      caches.open(VERSAO).then(c => c.put('./index.html', copia));
      return resp;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(r, { ignoreSearch: proprio }).then(achado => achado || fetch(r).then(resp => {
    if (resp.ok || resp.type === 'opaque') {
      const copia = resp.clone();
      caches.open(VERSAO).then(c => c.put(r, copia));
    }
    return resp;
  })));
});
