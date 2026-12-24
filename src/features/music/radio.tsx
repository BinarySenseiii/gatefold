'use client';

import { LoaderCircle } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { isPodcast, type Track } from '@/modules/catalog';
import { usePlayback } from '@/modules/playback/react';
import { startRadio } from './track-menu';

export function RadioButton({
  track,
  name,
  size,
  quiet,
}: {
  track: Track | undefined;
  name?: string;
  size?: 'default' | 'lg';
  quiet?: boolean;
}) {
  const [finding, setFinding] = useState(false);
  const label = name ?? track?.title;
  const on = usePlayback((state) => state.source?.key === `radio:${track?.ref}`);
  if (!track || isPodcast(track.ref)) return null;
  return (
    <Button
      variant={quiet ? 'ghost' : 'outline'}
      size={size}
      disabled={finding}
      aria-pressed={on}
      aria-label={`Radio from ${label}`}
      className={cn(quiet && 'px-0')}
      onClick={() => {
        setFinding(true);
        void startRadio(track, label).finally(() => setFinding(false));
      }}
    >
      {finding && <LoaderCircle className="animate-spin" />}
      Radio
    </Button>
  );
}
