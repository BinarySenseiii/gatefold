'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { catalogClient } from '@/modules/catalog/client';
import { tracksByRef } from '@/modules/catalog/react';
import { dailyMix, mixKey, mixReady, type MixCatalog } from '@/modules/mix';
import { getPlayback } from '@/modules/playback/react';
import { Blank, BlankRows } from '@/ui/blank';
import { Button } from '@/components/ui/button';
import { Folded } from '@/ui/folded';
import { clockTime } from '@/ui/format';
import { useEdits, useLibrary, useListener } from '../library/library-provider';
import { PlayAll, ShuffleAll } from '../music/play-buttons';
import { Shelf } from '../music/shelf';
import { TrackList } from '../music/track-list';

const SHOWN = 10;

const music: MixCatalog = {
  async tracks(refs) {
    const { here, outOfReach } = await tracksByRef.ask(refs);
    if (!here.length && outOfReach) throw new Error('The catalogue did not answer.');
    return here;
  },
  similar: catalogClient.similar,
};

export function MadeForYou() {
  const { listener } = useListener();
  const { createPlaylist } = useEdits();
  const snapshot = useLibrary((state) => state.snapshot);
  const ready = useLibrary((state) => state.status === 'ready') && mixReady(snapshot);
  const [now] = useState(() => Date.now());
  const [all, setAll] = useState(false);
  const { data, isPending } = useQuery({
    queryKey: ['mix', ...mixKey(listener?.id ?? '', snapshot, now)],
    queryFn: () => dailyMix(listener!.id, snapshot, music, now),
    enabled: listener !== null && ready,
    staleTime: Infinity,
  });
  if (!listener || !ready || data?.length === 0 || (!data && !isPending)) return null;

  const picks = data ?? [];
  const tracks = picks.map((pick) => pick.track);
  const reasons = new Map(picks.map((pick) => [pick.track.ref, pick.because.title]));
  const source = { label: 'Today’s mix', key: 'mix' };

  function save() {
    const day = new Date(now).toLocaleDateString('en', { day: 'numeric', month: 'long' });
    createPlaylist({
      title: `Mix from ${day}`,
      refs: tracks.map((track) => track.ref),
      open: true,
      said: 'Mix saved to your playlists',
    });
  }

  return (
    <section className="mt-3 gutter">
      <Folded as="h2" text="Today's mix" />
      <div className="mt-6 md:mt-8">
        {!data ? (
          <div className="bleed">
            <Blank className="h-(--shelf)" />
          </div>
        ) : (
          <Shelf
            records={picks.slice(0, SHOWN + 2).map(({ track, because }, at) => ({
              key: track.ref,
              title: track.title,
              by: track.artist.name,
              artwork: track.artwork,
              edge: clockTime(track.duration),
              note: `Because of ${because.title}`,
              label: `Play ${track.title} from today's mix`,
              onPress: () => getPlayback().play(tracks, { at, source }),
            }))}
          />
        )}
      </div>
      <div className="mt-7 mb-8 flex flex-wrap items-center gap-x-6 gap-y-1">
        <PlayAll tracks={tracks} source={source} />
        <ShuffleAll tracks={tracks} source={source} />
        <Button variant="outline" disabled={!tracks.length} onClick={save}>
          Save mix
        </Button>
        <p className="text-dust">Close to what you play, new every morning.</p>
      </div>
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
    </section>
  );
}
