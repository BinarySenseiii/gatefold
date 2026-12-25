import { BadgeCheck, ExternalLink } from 'lucide-react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { ArtistRow, FollowButton } from '@/features/music/artists';
import { PlayAll, ShuffleAll } from '@/features/music/play-buttons';
import { RadioButton } from '@/features/music/radio';
import { Tapes } from '@/features/music/tapes';
import { AlbumTiles } from '@/features/music/tile';
import { TrackList } from '@/features/music/track-list';
import { shareCard } from '@/lib/share-card';
import { sourceOf } from '@/modules/catalog';
import { catalog, CatalogError } from '@/modules/catalog/server';
import { Cover } from '@/ui/cover';
import { Empty } from '@/ui/empty';
import { count, shortNumber } from '@/ui/format';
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
      <header className="gutter pt-2">
        {artist.banner && (
          <img
            src={artist.banner}
            alt=""
            className="mb-7 h-32 w-full rounded-xl bg-panel object-cover md:h-44"
          />
        )}
        <div className="flex flex-col gap-x-8 gap-y-5 @2xl:flex-row @2xl:items-center">
          {artist.image && (
            <Cover
              artwork={artist.image}
              title={artist.name}
              alt={artist.name}
              sizes="192px"
              eager
              className="w-36! shrink-0 rounded-full @2xl:w-44!"
            />
          )}
          <div className="min-w-0">
            <h1 className="text-3xl heading wrap-break-word">{artist.name}</h1>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-dust">
              {artist.verified && (
                <span className="flex items-center gap-1.5">
                  <BadgeCheck className="size-5 text-label" /> Verified on {from.spoken}
                </span>
              )}
              {artist.followers !== null && <span>{shortNumber(artist.followers)} followers</span>}
              {artist.location && <span>{artist.location}</span>}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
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
          <AlbumTiles albums={records} />
        </Section>
      )}
      {tapes.length > 0 && (
        <Section title="Live tapes" note={count(tapes.length, 'recording')}>
          <Tapes tapes={tapes} />
        </Section>
      )}
      {(artist.bio || artist.website) && (
        <Section title="About">
          {artist.bio && <p className="max-w-2xl whitespace-pre-line">{artist.bio}</p>}
          <p className="mt-4 flex flex-wrap gap-5">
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
                    className="flex items-center gap-2 font-medium underline underline-offset-4"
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
