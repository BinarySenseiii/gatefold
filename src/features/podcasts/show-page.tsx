'use client';

import { Pause, Play } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { refPath, type Album } from '@/modules/catalog';
import { isUnderWay } from '@/modules/listening';
import { getPlayback } from '@/modules/playback/react';
import { Choices } from '@/ui/choices';
import { Cover } from '@/ui/cover';
import { Empty } from '@/ui/empty';
import { count } from '@/ui/format';
import { useEdits, useLibrary, useSaved } from '../library/library-provider';
import { GatefoldFrame } from '../music/gatefold';
import { useSourcePlaying } from '../music/play-buttons';
import { EmbedButton } from '../embed/embed-button';
import { copyLink } from '../music/track-menu';
import { LightFrom } from '../shell/world';
import { EpisodeList } from './episodes';

type Order = 'newest' | 'oldest';

export function ShowPage({ show }: { show: Album }) {
  const { ref, title, artist, tracks, notes, tags, trackCount, serial, sourceUrl } = show;
  const [order, setOrder] = useState<Order>(serial ? 'oldest' : 'newest');
  const episodes = order === 'newest' ? tracks : tracks.toReversed();
  const following = useSaved('album', ref);
  const { toggleSaved } = useEdits();
  const source = { label: title, key: `album:${ref}` };
  const total = Math.max(trackCount ?? 0, tracks.length);

  return (
    <article className="gutter">
      <LightFrom seed={ref} />
      <GatefoldFrame
        title={title}
        cover={
          <Cover
            artwork={show.artwork}
            title={title}
            alt={`Cover of ${title}`}
            sizes="22rem"
            eager
          />
        }
        actions={
          <>
            <PlayShow show={show} />
            <Button
              variant="outline"
              size="lg"
              aria-pressed={following}
              onClick={() => void toggleSaved('album', ref, title)}
            >
              {following ? 'Following' : 'Follow'}
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={() => void copyLink(refPath('album', ref))}
            >
              Copy link
            </Button>
            <EmbedButton path={refPath('album', ref)} title={title} size="lg" />
          </>
        }
      >
        <p className="pb-[0.08em] spine text-2xl wrap-break-word">{artist.name}</p>
        {notes && <Notes text={notes} />}
        <p className="mt-4 flex flex-wrap gap-x-6 text-dust">
          <span className="figures">{count(total, 'episode')}</span>
          {tags.length > 0 && <span>{tags.slice(0, 3).join(', ')}</span>}
          <a
            href={sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4 hover:text-ink"
          >
            The show’s own page
          </a>
        </p>
      </GatefoldFrame>
      <section className="mt-14">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <h2 className="spine text-3xl">Episodes</h2>
          {tracks.length > 1 && (
            <Choices<Order>
              label="Order"
              value={order}
              onChange={setOrder}
              options={[
                { value: 'newest', label: 'Newest first' },
                { value: 'oldest', label: 'Oldest first' },
              ]}
            />
          )}
        </div>
        {tracks.length ? (
          <EpisodeList key={order} episodes={episodes} source={source} />
        ) : (
          <Empty title="Nothing to play yet">
            This show has no episodes that can be played here. You can still visit its own page.
          </Empty>
        )}
        {tracks.length > 0 && total > tracks.length && (
          <p className="mt-6 text-dust">
            These are the latest {tracks.length}. Older ones are on the show’s own page.
          </p>
        )}
      </section>
    </article>
  );
}

function Notes({ text }: { text: string }) {
  const [whole, setWhole] = useState(false);
  const long = text.length > 280;
  return (
    <div className="mt-3 max-w-2xl">
      <p className={whole || !long ? 'whitespace-pre-line' : 'line-clamp-3'}>{text}</p>
      {long && (
        <Button
          variant="link"
          size="none"
          className="mt-1.5 text-dust"
          aria-expanded={whole}
          onClick={() => setWhole(!whole)}
        >
          {whole ? 'Show less' : 'Read more'}
        </Button>
      )}
    </div>
  );
}

function PlayShow({ show: { ref, title, tracks, serial } }: { show: Album }) {
  const { active, playing } = useSourcePlaying(`album:${ref}`);
  const places = useLibrary((state) => state.snapshot.places);
  const left = places.find(
    (place) => isUnderWay(place) && tracks.some((track) => track.ref === place.ref),
  );
  const line = serial ? tracks.toReversed() : tracks;
  const at = left ? line.findIndex((track) => track.ref === left.ref) : 0;
  const label = left ? 'Carry on' : serial ? 'Play from the start' : 'Play the latest';
  const Icon = playing ? Pause : Play;
  return (
    <Button
      size="lg"
      disabled={!tracks.length}
      onClick={() =>
        active
          ? getPlayback().toggle()
          : getPlayback().play(line, {
              at,
              shuffle: false,
              source: { label: title, key: `album:${ref}` },
            })
      }
    >
      <Icon className="size-4 fill-current" />
      {playing ? 'Pause' : label}
    </Button>
  );
}
