import { BadgeCheck, ExternalLink } from 'lucide-react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { ArtistRow, FollowButton } from '@/features/music/artists';
import { PlayAll, ShuffleAll } from '@/features/music/play-buttons';
import { RadioButton } from '@/features/music/radio';
import { SleeveGrid } from '@/features/music/sleeve';
import { Tapes } from '@/features/music/tapes';
import { TrackList } from '@/features/music/track-list';
import { LightFrom } from '@/features/shell/world';
import { cn } from '@/lib/utils';
import { shareCard } from '@/lib/share-card';
import { sourceOf } from '@/modules/catalog';
import { catalog, CatalogError } from '@/modules/catalog/server';
import { Cover } from '@/ui/cover';
import { Empty } from '@/ui/empty';
import { count, shortNumber } from '@/ui/format';
import { Folded } from '@/ui/folded';
import { Section } from '@/ui/section';

type Props = PageProps<'/artist/[provider]/[id]'>;

const open = cache(async (provider: string, id: string) => {
  try {
    return await catalog.artist(`${provider}:${decodeURIComponent(id)}`);
  } catch (error) {
    if (error instanceof CatalogError && error.kind === 'not-found') notFound();
    throw error;
  }
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { provider, id } = await params;
  const artist = await open(provider, id);
  return {
    title: artist.name,
    description: artist.bio?.slice(0, 180) ?? `Listen to ${artist.name} on Gatefold.`,
    openGraph: shareCard(artist.image?.large),
  };
}

export default async function ArtistPage({ params }: Props) {
  const { provider, id } = await params;
  const artist = await open(provider, id);
  const from = sourceOf(artist.ref);
  const source = { label: artist.name, key: `artist:${artist.ref}` };
  const records = artist.albums.filter((album) => album.kind === 'album');
  const tapes = artist.albums.filter((album) => album.kind === 'live');

  return (
    <article>
      <LightFrom seed={artist.ref} />
      <header className="gutter pt-4 md:pt-6">
        <Folded text={artist.name} />
        {artist.banner && (
          <div className="bleed mt-8">
            <img
              src={artist.banner}
              alt=""
              className="h-40 w-full object-cover [clip-path:polygon(0_0,100%_1.25rem,100%_calc(100%-1.25rem),0_100%)] md:h-60"
            />
          </div>
        )}
        <div
          className={cn(
            'relative flex flex-col gap-x-10 gap-y-6 @2xl:flex-row @2xl:items-center',
            artist.banner ? '-mt-16' : 'mt-8',
          )}
        >
          {artist.image && (
            <span className="block size-52 shrink-0 bg-room p-1.5 lozenge md:size-64">
              <span className="block lozenge">
                <Cover
                  artwork={artist.image}
                  title={artist.name}
                  alt={`${artist.name}`}
                  sizes="256px"
                  eager
                />
              </span>
            </span>
          )}
          <div className={cn('min-w-0', artist.banner && '@2xl:pt-16')}>
            <p className="flex flex-wrap items-center gap-x-6 gap-y-1 text-lg font-medium">
              {artist.verified && (
                <span className="flex items-center gap-1.5">
                  <BadgeCheck className="size-5 text-label" /> Verified on {from.spoken}
                </span>
              )}
              {artist.followers !== null && (
                <span className="figures">{shortNumber(artist.followers)} followers</span>
              )}
              {artist.location && <span>{artist.location}</span>}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
              <PlayAll tracks={artist.topTracks} source={source} size="lg" />
              <ShuffleAll tracks={artist.topTracks} source={source} size="lg" />
              <RadioButton track={artist.topTracks[0]} name={artist.name} size="lg" />
              <FollowButton artistRef={artist.ref} name={artist.name} size="lg" />
            </div>
          </div>
        </div>
      </header>

      {artist.topTracks.length > 0 ? (
        <Section title={from.ranksTracks ? 'Most played' : 'Start here'}>
          <TrackList
            tracks={artist.topTracks.slice(0, 10)}
            source={source}
            numbered={from.ranksTracks}
            plays
            hideArtist={artist.name}
            columns
          />
        </Section>
      ) : (
        !artist.albums.length && (
          <div className="gutter">
            <Empty title="Nothing to stream yet">
              {artist.name} has not shared any tracks that can be played here.
            </Empty>
          </div>
        )
      )}
      {records.length > 0 && (
        <Section title="Albums">
          <SleeveGrid albums={records} />
        </Section>
      )}
      {tapes.length > 0 && (
        <Section title="Live tapes" note={count(tapes.length, 'recording')}>
          <Tapes tapes={tapes} />
        </Section>
      )}
      {(artist.bio || artist.website) && (
        <Section title="About">
          {artist.bio && <p className="max-w-2xl text-lg whitespace-pre-line">{artist.bio}</p>}
          <p className="mt-5 flex flex-wrap gap-6">
            {[
              ['Website', artist.website],
              [`On ${from.spoken}`, artist.sourceUrl],
            ].map(
              ([label, url]) =>
                url && (
                  <a
                    key={label}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="flex items-center gap-2 font-semibold underline underline-offset-4"
                  >
                    <ExternalLink className="size-4" />
                    {label}
                  </a>
                ),
            )}
          </p>
        </Section>
      )}
      {artist.related.length > 0 && (
        <Section title="In the same corner">
          <ArtistRow artists={artist.related.slice(0, 8)} />
        </Section>
      )}
    </article>
  );
}
