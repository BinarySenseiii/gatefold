'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import { useEffect, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { connectMediaSession, getPlayback, usePlayback } from '@/modules/playback/react';
import { LibraryProvider, type Listener } from './library/library-provider';
import { Offline } from './downloads/offline';
import { useInside } from './shell/inside';
import { Shortcuts } from './shell/shortcuts';
import { ThemeProvider } from './theme/theme';

type Props = { listener: Listener; accountReady: boolean; children: ReactNode };

export function Providers({ listener, accountReady, children }: Props) {
  const [queries] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 60_000, retry: 1, refetchOnWindowFocus: false } },
      }),
  );
  return (
    <NuqsAdapter>
      <ThemeProvider>
        <QueryClientProvider client={queries}>
          <MotionConfig
            reducedMotion="user"
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          >
            <TooltipProvider>
              <LibraryProvider listener={listener} accountReady={accountReady}>
                {children}
                <PlaybackLife />
                <Offline />
                <Shortcuts />
              </LibraryProvider>
            </TooltipProvider>
          </MotionConfig>
          <Messages />
        </QueryClientProvider>
      </ThemeProvider>
    </NuqsAdapter>
  );
}

function Messages() {
  const inside = useInside();
  return (
    <Toaster
      position={inside ? 'bottom-center' : 'top-center'}
      offset={inside ? { bottom: 'calc(var(--hem) + 0.5rem)' } : undefined}
      mobileOffset={inside ? { bottom: 'calc(var(--strip) + 3rem)' } : undefined}
    />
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
