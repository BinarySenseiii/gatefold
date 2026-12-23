import { BadgeCheck, ExternalLink } from 'lucide-react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { ArtistRow, FollowButton } from '@/features/music/artists';
import { PlayAll, ShuffleAll } from '@/features/music/play-buttons';
import { SleeveGrid } from '@/features/music/sleeve';
import { Tapes } from '@/features/music/tapes';
import { TrackList } from '@/features/music/track-list';
import { LightFrom } from '@/features/shell/room-light';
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
    openGraph: artist.image ? { images: [artist.image.large] } : undefined,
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
      <LightFrom artwork={artist.image} />
      <header className="relative">
        {artist.banner && (
          <img
            src={artist.banner}
            alt=""
            className="absolute inset-0 size-full mask-[linear-gradient(to_bottom,#000_30%,transparent)] object-cover opacity-20 dark:opacity-45"
          />
        )}
        <div className="relative flex flex-col gap-7 gutter pt-24 pb-8 sm:flex-row sm:items-end md:pt-44">
          {artist.image && (
            <Cover
              artwork={artist.image}
              title={artist.name}
              alt={`${artist.name}`}
              sizes="176px"
              eager
              className="w-32! shrink-0 rounded-press md:w-44!"
            />
          )}
          <div className="min-w-0">
            <h1 className="text-4xl spine wrap-break-word">{artist.name}</h1>
            <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-dust">
              {artist.verified && (
                <span className="flex items-center gap-1.5 text-ink">
                  <BadgeCheck className="size-4.5 text-label" /> Verified on {from.spoken}
                </span>
              )}
              {artist.followers !== null && (
                <span className="figures">{shortNumber(artist.followers)} followers</span>
              )}
              {artist.location && <span>{artist.location}</span>}
            </p>
          </div>
        </div>
      </header>

      <div className="flex flex-wrap gap-3 gutter">
        <PlayAll tracks={artist.topTracks} source={source} size="lg" />
        <ShuffleAll tracks={artist.topTracks} source={source} size="lg" />
        <FollowButton artistRef={artist.ref} name={artist.name} size="lg" />
      </div>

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
          {artist.bio && (
            <p className="max-w-2xl text-lg whitespace-pre-line text-dust">{artist.bio}</p>
          )}
          <p className="mt-5 flex flex-wrap gap-6 text-sm">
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
                    className="flex items-center gap-2 text-dust hover:text-ink"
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
