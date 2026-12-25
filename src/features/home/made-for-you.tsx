'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { catalogClient } from '@/modules/catalog/client';
import { tracksByRef } from '@/modules/catalog/react';
import { dailyMix, mixKey, mixReady, type MixCatalog } from '@/modules/mix';
import { BlankTiles } from '@/ui/blank';
import { Button } from '@/components/ui/button';
import { Section } from '@/ui/section';
import { useEdits, useLibrary, useListener } from '../library/library-provider';
import { PlayAll, ShuffleAll } from '../music/play-buttons';
import { TrackTiles } from '../music/tile';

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
    <Section
      title="Today’s mix"
      note="Close to what you play, new every morning."
      action={
        <>
          <PlayAll tracks={tracks} source={source} />
          <ShuffleAll tracks={tracks} source={source} />
          <Button variant="outline" disabled={!tracks.length} onClick={save}>
            Save mix
          </Button>
        </>
      }
    >
      {data ? (
        <TrackTiles
          tracks={tracks}
          source={source}
          note={({ ref }) => `Close to ${reasons.get(ref)}`}
          row
        />
      ) : (
        <BlankTiles row />
      )}
    </Section>
  );
}
