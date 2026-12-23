'use client';

import { useState } from 'react';
import type { Track } from '@/modules/catalog';
import { Button } from '@/components/ui/button';
import { TrackList } from '../music/track-list';

export function Chart({ tracks }: { tracks: Track[] }) {
  const [all, setAll] = useState(false);
  const shown = all ? tracks : tracks.slice(0, 10);
  return (
    <>
      <TrackList
        tracks={shown}
        source={{ label: 'Trending this week', key: 'chart' }}
        numbered
        columns
      />
      {tracks.length > 10 && (
        <Button variant="outline" className="mt-5" aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? 'Show the first ten' : `Show all ${tracks.length}`}
        </Button>
      )}
    </>
  );
}
