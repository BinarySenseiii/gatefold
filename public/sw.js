const SHELL = 'gatefold-shell-1';
const FILES = 'gatefold-files-1';
const HOME = '/downloads';
const PAGE = '/downloads?kept=page';
const FLIGHT = '/downloads?kept=flight';
const MOST_FILES = 400;
const NOT_OURS = /^\/(api|auth|embed)(\/|$)/;
const loose = { ignoreVary: true };

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const known = [SHELL, FILES];
      for (const name of await caches.keys())
        if (name.startsWith('gatefold-') && !known.includes(name)) await caches.delete(name);
      await self.registration.navigationPreload?.enable();
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'keep-shell') event.waitUntil(keepShell().catch(() => {}));
});

async function keepShell() {
  const [page, flight] = await Promise.all([
    fetch(HOME, { credentials: 'same-origin', cache: 'no-store' }),
    fetch(HOME, { credentials: 'same-origin', cache: 'no-store', headers: { rsc: '1' } }),
  ]);
  if (!page.ok || page.redirected) return;
  const text = await page.clone().text();
  const wanted = new Set(
    (text.match(/\/_next\/static\/[^"'\\\s)<>]+/g) ?? []).map((path) => path.replace(/&amp;/g, '&')),
  );
  const files = await caches.open(FILES);
  await Promise.all(
    [...wanted].map(async (path) => {
      if (await files.match(path, loose)) return;
      const file = await fetch(path);
      if (file.ok) await files.put(path, file);
    }),
  );
  const shell = await caches.open(SHELL);
  await shell.put(PAGE, page);
  if (flight.ok && new URL(flight.url).pathname === HOME)
    await shell.put(FLIGHT, new Response(flight.body, { headers: flight.headers }));
  await trim(files, wanted);
}

async function trim(files, wanted) {
  const keys = await files.keys();
  const old = keys.filter(({ url }) => {
    const { pathname, search } = new URL(url);
    return !wanted.has(pathname + search);
  });
  const extra = keys.length - MOST_FILES;
  for (const key of old.slice(0, Math.max(0, extra))) await files.delete(key);
}

async function file(event) {
  const files = await caches.open(FILES);
  const kept = await files.match(event.request, loose);
  if (kept) return kept;
  const fresh = await fetch(event.request);
  if (fresh.ok && fresh.type === 'basic')
    event.waitUntil(files.put(event.request, fresh.clone()).catch(() => {}));
  return fresh;
}

async function page(event, pathname) {
  try {
    return (await event.preloadResponse) ?? (await fetch(event.request));
  } catch (error) {
    const kept = await caches.match(PAGE, loose);
    if (!kept) throw error;
    return pathname === HOME ? kept : Response.redirect(HOME, 302);
  }
}

async function flight(event) {
  try {
    return await fetch(event.request);
  } catch (error) {
    const kept = await caches.match(FLIGHT, loose);
    if (!kept) throw error;
    return kept;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/_next/static/')) event.respondWith(file(event));
  else if (request.mode === 'navigate' && !NOT_OURS.test(url.pathname))
    event.respondWith(page(event, url.pathname));
  else if (url.pathname === HOME && request.headers.has('rsc')) event.respondWith(flight(event));
});
