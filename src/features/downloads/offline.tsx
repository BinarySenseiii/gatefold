'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { toast } from 'sonner';
import { getDownloads, openDownloads } from '@/modules/downloads/react';
import { useListener } from '../library/library-provider';
import { TROUBLE } from './download-button';
import { watchForInstall } from './install';

export const DOWNLOADS = '/downloads';
const OFFLINE = 'offline';
const KEPT_FOR = 'gatefold.kept-for';

let goThere = () => {};
const say = (message: string) =>
  toast(message, {
    id: OFFLINE,
    duration: 6000,
    action:
      location.pathname === DOWNLOADS
        ? undefined
        : { label: 'Open them', onClick: () => goThere() },
  });

const sayOffline = () => say('You are offline. Your downloads still play.');
export const sayNotHere = () => say('You are offline, and this one is not downloaded.');

export function Offline() {
  const router = useRouter();
  const { listener } = useListener();
  const id = listener?.id ?? null;

  useEffect(() => openDownloads(), []);
  useEffect(
    () =>
      getDownloads().state.subscribe(({ going }, before) => {
        for (const [ref, one] of Object.entries(going)) {
          if (one.is !== 'failed' || before.going[ref]?.is === 'failed') continue;
          toast.error(`“${one.track.title}” was not downloaded. ${TROUBLE[one.why]}`, {
            id: 'download-trouble',
          });
        }
      }),
    [],
  );
  useEffect(() => watchForInstall(), []);

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    if (!navigator.onLine) return;
    navigator.serviceWorker
      .register('/sw.js')
      .then(() => navigator.serviceWorker.ready)
      .then((ready) => {
        const who = id ?? 'guest';
        if (sessionStorage.getItem(KEPT_FOR) === who) return;
        ready.active?.postMessage('keep-shell');
        sessionStorage.setItem(KEPT_FOR, who);
      })
      .catch(() => {});
  }, [id]);

  useEffect(() => {
    goThere = () => router.push(DOWNLOADS);
    const lost = () => {
      sayOffline();
      if (location.pathname !== DOWNLOADS) router.prefetch(DOWNLOADS);
    };
    const back = () =>
      toast('You are back online.', { id: OFFLINE, duration: 3000, action: undefined });
    const press = (event: MouseEvent) => {
      if (navigator.onLine || event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!(link instanceof HTMLAnchorElement) || link.target === '_blank') return;
      const to = new URL(link.href);
      const samePage = to.pathname === location.pathname && to.search === location.search;
      if (to.origin !== location.origin || to.pathname === DOWNLOADS || samePage) return;
      event.preventDefault();
      event.stopPropagation();
      sayOffline();
    };
    window.addEventListener('offline', lost);
    window.addEventListener('online', back);
    document.addEventListener('click', press, true);
    return () => {
      window.removeEventListener('offline', lost);
      window.removeEventListener('online', back);
      document.removeEventListener('click', press, true);
    };
  }, [router]);

  return null;
}
