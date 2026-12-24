'use client';

import { useQuery } from '@tanstack/react-query';
import { Bell } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverPortal, PopoverTrigger } from '@/components/ui/popover';
import { menuSurface } from '@/components/ui/surface';
import { cn } from '@/lib/utils';
import { catalogClient } from '@/modules/catalog/client';
import { howLongAgo, newsFrom, type News } from '@/modules/news';
import { Cover } from '@/ui/cover';
import { Wings } from '@/ui/wings/wings';
import { useLibrary, useListener, useMarkSeen } from '../library/library-provider';
import { useNewEpisodes } from '../podcasts/yours';

const QUARTER = 15 * 60_000;

function useNews(): { news: News[]; now: number } {
  const { listener } = useListener();
  const playlists = useLibrary((state) => state.snapshot.playlists);
  const seenAt = useLibrary((state) => state.snapshot.seenAt);
  const saved = useLibrary((state) => state.snapshot.saved);
  const artists = saved.filter((item) => item.kind === 'artist').map((item) => item.ref);
  const { data: episodes } = useNewEpisodes();
  const { data: songs, dataUpdatedAt } = useQuery({
    queryKey: ['fresh', ...[...artists].sort()],
    queryFn: ({ signal }) => catalogClient.fresh(artists, signal),
    enabled: artists.length > 0,
    staleTime: QUARTER,
    refetchInterval: QUARTER,
  });
  const [opened] = useState(() => Date.now());
  const now = Math.max(opened, dataUpdatedAt);
  return useMemo(
    () => ({
      now,
      news: listener
        ? newsFrom({
            snapshot: { playlists, seenAt },
            me: listener.id,
            episodes: episodes ?? [],
            songs: songs ?? [],
            now,
          })
        : [],
    }),
    [listener, playlists, seenAt, episodes, songs, now],
  );
}

export function NewsMenu() {
  const { listener } = useListener();
  return listener ? <Menu /> : null;
}

function Menu() {
  const { news, now } = useNews();
  const markSeen = useMarkSeen();
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState<News[]>([]);
  const fresh = news.filter((one) => one.fresh).length;

  function change(next: boolean) {
    setOpen(next);
    if (!next) return;
    setShown(news);
    if (fresh) markSeen();
  }

  return (
    <Popover open={open} onOpenChange={change}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={fresh ? `News, ${fresh} new` : 'News'}
          className="relative"
        >
          <Bell className="size-5" />
          {fresh > 0 && (
            <span
              aria-hidden
              className="absolute top-1 right-0.5 grid size-5 place-items-center text-[0.625rem] leading-none font-bold text-room figures before:absolute before:inset-[2px] before:-z-1 before:rotate-45 before:bg-label"
            >
              {fresh > 9 ? '9+' : fresh}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverPortal>
        <PopoverContent
          align="end"
          aria-label="News"
          className={cn(menuSurface, 'max-h-[70dvh] w-[min(24rem,92vw)] overflow-y-auto p-5')}
        >
          <h2 className="mb-3 spine text-2xl">News</h2>
          {shown.length ? (
            <ul className="-mx-2">
              {shown.map((one) => (
                <li key={one.id}>
                  <Link
                    href={one.href}
                    onClick={() => setOpen(false)}
                    className="group flex items-center gap-3.5 px-2 py-2.5 -outline-offset-2 hover:bg-ink/6"
                  >
                    <span className="relative block size-13 shrink-0">
                      {one.artwork ? (
                        <Cover artwork={one.artwork} title={one.title} sizes="52px" />
                      ) : (
                        <Wings seed={one.seed} className="size-full" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 spine text-lg leading-[1.1] wrap-anywhere">
                        {one.title}
                      </span>
                      <span className="mt-0.5 block truncate text-sm">{one.note}</span>
                      <span className="block text-sm text-dust">{howLongAgo(one.at, now)}</span>
                    </span>
                    {one.fresh && (
                      <>
                        <span aria-hidden className="size-2.5 shrink-0 rotate-45 bg-label" />
                        <span className="sr-only">New</span>
                      </>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-dust">
              Nothing yet. Follow artists and podcasts, or make a playlist with friends, and what
              they do will show up here.
            </p>
          )}
        </PopoverContent>
      </PopoverPortal>
    </Popover>
  );
}
