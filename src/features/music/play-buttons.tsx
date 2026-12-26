'use client';

import { cn } from '@/lib/utils';
import { LoaderCircle, Pause, Play } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import type { Track } from '@/modules/catalog';
import { catalogClient } from '@/modules/catalog/client';
import { keptIn } from '@/modules/downloads/react';
import { albumKey, type Source } from '@/modules/playback';
import { getPlayback } from '@/modules/playback/react';
import { Swap } from '@/ui/swap';
import { Button } from '@/components/ui/button';
import { startLine, useLinePress } from './press';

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
  const { going: playing, press } = useLinePress(source.key);
  return (
    <Button
      size={size}
      disabled={!tracks.length}
      onClick={() => press({ tracks, source }, { shuffle: false })}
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
      onClick={() => startLine({ tracks, source }, { shuffle: true })}
    >
      Shuffle
    </Button>
  );
}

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
  const key = albumKey(albumRef);
  const { on, going: playing } = useLinePress(key);

  async function press() {
    if (on) {
      getPlayback().toggle();
      return;
    }
    const source = { label: title, key };
    if (!navigator.onLine) return startLine({ tracks: keptIn(key), source });
    setLoading(true);
    try {
      const album = await catalogClient.album(albumRef);
      if (!album.tracks.length) toast.error(`Nothing on “${title}” can be streamed.`);
      else startLine({ tracks: album.tracks, source });
    } catch {
      toast.error(`“${title}” could not be opened. Try again in a moment.`);
    } finally {
      setLoading(false);
    }
  }

  const Icon = loading ? LoaderCircle : playing ? Pause : Play;
  return (
    <Button
      variant="plain"
      size="none"
      onClick={() => void press()}
      aria-label={`${playing ? 'Pause' : 'Play'} ${title}`}
      className={cn(
        'size-10 shrink-0! press justify-center! rounded-full bg-glow text-night transition duration-300',
        className,
      )}
    >
      <Swap shown={loading ? 'loading' : playing ? 'pause' : 'play'}>
        <Icon className={cn('size-4.5', loading ? 'animate-spin' : 'fill-current')} />
      </Swap>
    </Button>
  );
}
