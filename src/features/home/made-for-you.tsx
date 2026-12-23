'use client';

import { useQuery } from '@tanstack/react-query';
import { ListPlus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { catalogClient } from '@/modules/catalog/client';
import { dailyMix, mixReady } from '@/modules/mix';
import { BlankRows } from '@/ui/blank';
import { Button } from '@/components/ui/button';
import { Section } from '@/ui/section';
import { useLibrary, useLibraryActions, useListener } from '../library/library-provider';
import { PlayAll, ShuffleAll } from '../music/play-buttons';
import { TrackList } from '../music/track-list';

const SHOWN = 10;

/** A mix a day, from what the listener likes and plays. Absent until there is something to go on. */
export function MadeForYou() {
  const router = useRouter();
  const { listener } = useListener();
  const { createPlaylist } = useLibraryActions();
  const snapshot = useLibrary((state) => state.snapshot);
  const ready = useLibrary((state) => state.status === 'ready') && mixReady(snapshot);
  const [now] = useState(() => Date.now());
  const [all, setAll] = useState(false);
  const { data, isPending } = useQuery({
    // The library is left out on purpose: playing the mix must not change it.
    queryKey: ['mix', listener?.id, new Date(now).toDateString()],
    queryFn: () => dailyMix(listener!.id, snapshot, catalogClient, now),
    enabled: listener !== null && ready,
    staleTime: Infinity,
  });
  if (!listener || !ready || data?.length === 0 || (!data && !isPending)) return null;

  const picks = data ?? [];
  const tracks = picks.map((pick) => pick.track);
  const reasons = new Map(picks.map((pick) => [pick.track.ref, pick.because.title]));
  const source = { label: 'Made for you', key: 'mix' };

  function save() {
    const day = new Date(now).toLocaleDateString('en', { day: 'numeric', month: 'long' });
    const id = createPlaylist(
      `Mix from ${day}`,
      tracks.map((track) => track.ref),
    );
    if (!id) return;
    router.push(`/playlist/${id}`);
    toast('Mix saved to your playlists');
  }

  return (
    <Section
      title="Made for you"
      note="Music close to what you like and play. There is a new mix every day."
      action={
        <>
          <PlayAll tracks={tracks} source={source} />
          <ShuffleAll tracks={tracks} source={source} />
          <Button variant="outline" disabled={!tracks.length} onClick={save}>
            <ListPlus className="size-4" />
            Save mix
          </Button>
        </>
      }
    >
      {!data ? (
        <BlankRows rows={6} />
      ) : (
        <>
          <TrackList
            tracks={all ? tracks : tracks.slice(0, SHOWN)}
            source={source}
            note={(track) => `close to ${reasons.get(track.ref)}`}
            columns
          />
          {tracks.length > SHOWN && (
            <Button
              variant="outline"
              className="mt-5"
              aria-expanded={all}
              onClick={() => setAll(!all)}
            >
              {all ? 'Show the first ten' : `Show all ${tracks.length}`}
            </Button>
          )}
        </>
      )}
    </Section>
  );
}
