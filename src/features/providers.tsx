'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { Tooltip } from 'radix-ui';
import { useEffect, useState, type ReactNode } from 'react';
import { Toaster, toast } from 'sonner';
import { connectMediaSession, getPlayback, usePlayback } from '@/modules/playback/react';
import { LibraryProvider, type Listener } from './library/library-provider';
import { Shortcuts } from './shell/shortcuts';

type Props = { listener: Listener; accountReady: boolean; children: ReactNode };

export function Providers({ listener, accountReady, children }: Props) {
  const [queries] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 60_000, retry: 1, refetchOnWindowFocus: false } },
      }),
  );
  return (
    <QueryClientProvider client={queries}>
      <MotionConfig reducedMotion="user" transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}>
        <Tooltip.Provider delayDuration={450} skipDelayDuration={150}>
          <LibraryProvider listener={listener} accountReady={accountReady}>
            {children}
            <PlaybackLife />
            <Shortcuts />
          </LibraryProvider>
        </Tooltip.Provider>
      </MotionConfig>
      <Toaster
        theme="dark"
        position="bottom-center"
        offset={{ bottom: 'calc(var(--player) + 1rem)' }}
        mobileOffset={{ bottom: 'calc(var(--tabs) + 5.25rem)' }}
        toastOptions={{
          unstyled: true,
          classNames: {
            toast:
              'mx-auto flex w-fit max-w-[92vw] items-center gap-3 rounded-press bg-ink px-5 py-3 text-sm font-medium text-room',
            error: 'bg-fault!',
            icon: 'hidden',
          },
        }}
      />
    </QueryClientProvider>
  );
}

function PlaybackLife() {
  const skipped = usePlayback((state) => state.skipped);

  useEffect(() => {
    const playback = getPlayback();
    void playback.restore();
    const flush = () => playback.flush();
    window.addEventListener('pagehide', flush);
    const disconnect = connectMediaSession(playback);
    return () => {
      window.removeEventListener('pagehide', flush);
      disconnect();
    };
  }, []);

  useEffect(() => {
    if (skipped) toast.error(`“${skipped.title}” would not play.`);
  }, [skipped]);

  return null;
}
