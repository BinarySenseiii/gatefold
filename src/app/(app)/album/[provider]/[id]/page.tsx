import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { AlbumGatefold } from '@/features/music/gatefold';
import { AlbumTiles } from '@/features/music/tile';
import { TrackList } from '@/features/music/track-list';
import { shareCard } from '@/lib/share-card';
import { sourceOf } from '@/modules/catalog';
import { catalog, CatalogError } from '@/modules/catalog/server';
import { albumKey } from '@/modules/playback';
import { Empty } from '@/ui/empty';
import { count } from '@/ui/format';
import { Section } from '@/ui/section';

type Props = PageProps<'/album/[provider]/[id]'>;

const open = cache(async (provider: string, id: string) => {
  try {
    return await catalog.album(`${provider}:${decodeURIComponent(id)}`);
  } catch (error) {
    if (error instanceof CatalogError && error.kind === 'not-found') notFound();
    throw error;
  }
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { provider, id } = await params;
  const album = await open(provider, id);
  return {
    title: `${album.title} by ${album.artist.name}`,
    description:
      album.notes?.slice(0, 180) ??
      `${count(album.tracks.length, 'track')} by ${album.artist.name}.`,
    openGraph: shareCard(album.artwork?.large),
  };
}

export default async function AlbumPage({ params }: Props) {
  const { provider, id } = await params;
  const album = await open(provider, id);
  const more = album.artist.ref
    ? await catalog.artist(album.artist.ref).then(
        (artist) => artist.albums.filter((other) => other.ref !== album.ref).slice(0, 12),
        () => [],
      )
    : [];

  return (
    <article className="gutter">
      <AlbumGatefold album={album} />
      <div className="mt-9 grid grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-10 @4xl:grid-cols-[minmax(0,1fr)_14rem]">
        <div>
          {album.tracks.length > 0 ? (
            <TrackList
              tracks={album.tracks}
              source={{ label: album.title, key: albumKey(album.ref) }}
              art={false}
              hideArtist={album.artist.name}
            />
          ) : (
            <Empty title="Nothing here can be streamed">
              The artist sells or restricts every track on this one. You can still visit it at the
              source.
            </Empty>
          )}
          {album.withheld > 0 && album.tracks.length > 0 && (
            <p className="mt-4 text-dust">
              {count(album.withheld, 'more track')} on this album{' '}
              {album.withheld === 1 ? 'is' : 'are'} sold or restricted by the artist, so{' '}
              {album.withheld === 1 ? 'it is' : 'they are'} not listed.
            </p>
          )}
        </div>
        <aside aria-label="Liner notes" className="max-w-2xl space-y-6 @4xl:pt-3">
          {album.notes && <p className="whitespace-pre-line text-dust">{album.notes}</p>}
          <dl className="space-y-4">
            <Note term="Licence">
              {album.licence.url ? (
                <a
                  href={album.licence.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4"
                >
                  {album.licence.label}
                </a>
              ) : (
                album.licence.label
              )}
            </Note>
            <Note term="Kept at">
              <a
                href={album.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4"
              >
                {sourceOf(album.ref).name}
              </a>
            </Note>
            {album.tags.length > 0 && <Note term="Filed under">{album.tags.join(', ')}</Note>}
          </dl>
        </aside>
      </div>
      {more.length > 0 && (
        <div className="bleed">
          <Section title={`More from ${album.artist.name}`}>
            <AlbumTiles albums={more} row />
          </Section>
        </div>
      )}
    </article>
  );
}

function Note({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-dust">{term}</dt>
      <dd className="mt-0.5">{children}</dd>
    </div>
  );
}
