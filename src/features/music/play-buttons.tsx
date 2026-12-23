'use client';

import { cn } from '@/lib/utils';
import { LoaderCircle, Pause, Play, Shuffle } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import type { Track } from '@/modules/catalog';
import { catalogClient } from '@/modules/catalog/client';
import type { Source } from '@/modules/playback';
import { getPlayback, usePlayback } from '@/modules/playback/react';
import { Swap } from '@/ui/swap';
import { Button } from '@/components/ui/button';

export function useSourcePlaying(key: string) {
  const active = usePlayback((state) => state.source?.key === key);
  const playing = usePlayback(
    (state) => active && (state.status === 'playing' || state.status === 'loading'),
  );
  return { active, playing };
}

/** Plays a list, or pauses it if it is the one playing. */
export function PlayAll({
  tracks,
  source,
  label = 'Play',
  size = 'default',
}: {
  tracks: Track[];
  source: Source;
  label?: string;
  size?: 'default' | 'lg';
}) {
  const { active, playing } = useSourcePlaying(source.key);
  return (
    <Button
      size={size}
      disabled={!tracks.length}
      onClick={() =>
        active ? getPlayback().toggle() : getPlayback().play(tracks, { shuffle: false, source })
      }
    >
      {playing ? (
        <Pause className="size-4 fill-current" />
      ) : (
        <Play className="size-4 fill-current" />
      )}
      {playing ? 'Pause' : label}
    </Button>
  );
}

export function ShuffleAll({
  tracks,
  source,
  size = 'default',
}: {
  tracks: Track[];
  source: Source;
  size?: 'default' | 'lg';
}) {
  return (
    <Button
      variant="outline"
      size={size}
      disabled={tracks.length < 2}
      onClick={() => getPlayback().play(tracks, { shuffle: true, source })}
    >
      <Shuffle className="size-4" />
      Shuffle
    </Button>
  );
}

/** A round play button for a sleeve. Fetches the tracks when pressed. */
export function PlayAlbum({
  albumRef,
  title,
  className,
}: {
  albumRef: string;
  title: string;
  className?: string;
}) {
  const [loading, setLoading] = useState(false);
  const { active, playing } = useSourcePlaying(`album:${albumRef}`);

  async function press() {
    if (active) {
      getPlayback().toggle();
      return;
    }
    setLoading(true);
    try {
      const album = await catalogClient.album(albumRef);
      if (!album.tracks.length) toast.error(`Nothing on “${title}” can be streamed.`);
      else
        getPlayback().play(album.tracks, {
          shuffle: false,
          source: { label: album.title, key: `album:${albumRef}` },
        });
    } catch {
      toast.error(`“${title}” could not be opened. Try again in a moment.`);
    } finally {
      setLoading(false);
    }
  }

  const Icon = loading ? LoaderCircle : playing ? Pause : Play;
  return (
    <Button
      size="none"
      onClick={() => void press()}
      aria-label={`${playing ? 'Pause' : 'Play'} ${title}`}
      className={cn('size-12 hover:scale-105 active:scale-95', className)}
    >
      <Swap shown={loading ? 'loading' : playing ? 'pause' : 'play'}>
        <Icon className={cn('size-5', loading ? 'animate-spin' : 'fill-current')} />
      </Swap>
    </Button>
  );
}
