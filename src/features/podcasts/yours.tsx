'use client';

import { useQuery } from '@tanstack/react-query';
import { isPodcast } from '@/modules/catalog';
import { catalogClient } from '@/modules/catalog/client';
import { useAlbums, useTracks } from '@/modules/catalog/react';
import { isUnderWay } from '@/modules/listening';
import { getPlayback } from '@/modules/playback/react';
import { Section } from '@/ui/section';
import { useLibrary } from '../library/library-provider';
import { Shelf } from '../music/shelf';
import { EpisodeList } from './episodes';
import { howLong } from './words';

const CARRIED = 12;

export function CarryOn() {
  const places = useLibrary((state) => state.snapshot.places)
    .filter((place) => isPodcast(place.ref) && isUnderWay(place))
    .slice(0, CARRIED);
  const { here } = useTracks(places.map(({ ref }) => ref));
  if (!here.length) return null;
  const reached = new Map(places.map((place) => [place.ref, place]));
  const source = { label: 'Carry on listening', key: 'carry-on' };
  return (
    <Section title="Carry on listening">
      <Shelf
        records={here.map((episode, at) => ({
          key: episode.ref,
          title: episode.title,
          by: episode.artist.name,
          artwork: episode.artwork,
          note: howLong(episode, reached.get(episode.ref)),
          label: `Carry on with ${episode.title}`,
          onPress: () => getPlayback().play(here, { at, shuffle: false, source }),
        }))}
      />
    </Section>
  );
}

export function useFollowedShows() {
  return useLibrary((state) => state.snapshot.saved)
    .filter((item) => item.kind === 'album' && isPodcast(item.ref))
    .map((item) => item.ref);
}

export function useNewEpisodes() {
  const shows = useFollowedShows();
  return useQuery({
    queryKey: ['new-episodes', ...[...shows].sort()],
    queryFn: ({ signal }) => catalogClient.newEpisodes(shows, signal),
    enabled: shows.length > 0,
    staleTime: 5 * 60_000,
  });
}

export function NewFromYourShows() {
  const shows = useFollowedShows();
  const { here } = useAlbums(shows);
  const { data } = useNewEpisodes();
  if (!shows.length || !data?.length) return null;
  return (
    <Section
      title="New from your shows"
      note={here.length === 1 ? `You follow ${here[0]!.title}.` : undefined}
    >
      <EpisodeList
        episodes={data.slice(0, 8)}
        source={{ label: 'New from your shows', key: 'new-episodes' }}
        named
      />
    </Section>
  );
}
