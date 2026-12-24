'use client';

import { Trash2, X } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import { toSearch } from '@/lib/address';
import { isPodcast, type Track } from '@/modules/catalog';
import type { Download, DownloadSet, Going } from '@/modules/downloads';
import { download, getDownloads, useDownloads } from '@/modules/downloads/react';
import { BlankRows } from '@/ui/blank';
import { Confirm } from '@/ui/dialog';
import { Empty } from '@/ui/empty';
import { Folded } from '@/ui/folded';
import { count, fileSize } from '@/ui/format';
import { IconButton } from '@/ui/icon-button';
import { useOnline } from '@/ui/use-online';
import { PlayAll, ShuffleAll } from '../music/play-buttons';
import { TrackList } from '../music/track-list';
import { EpisodeList } from '../podcasts/episodes';
import { TROUBLE } from './download-button';
import { InstallRow } from './install';

const sizeOf = (downloads: Download[]) => downloads.reduce((sum, { size }) => sum + size, 0);

export function DownloadsPage() {
  const { status, downloads, sets, going } = useDownloads((state) => state);
  const online = useOnline();
  const known = new Map<string, Download>(downloads.map((one) => [one.ref, one]));
  const inSets = new Set<string>(sets.flatMap(({ tracks }) => tracks.map(({ ref }) => ref)));
  const single = downloads.filter(({ ref, alone }) => alone || !inSets.has(ref));
  const songs = downloads.filter(({ ref }) => !isPodcast(ref)).map(({ track }) => track);
  const everything = { label: 'Downloads', key: 'downloads' };
  const coming = Object.values(going);

  return (
    <div className="gutter pt-4 md:pt-6">
      <Folded text="Downloads" letter={0.74} />
      {status === 'closed' ? (
        <Empty title="This browser would not open its storage">
          Private windows turn it off, and so do some privacy settings. Open Gatefold in a normal
          window to keep music here.
        </Empty>
      ) : status === 'opening' ? (
        <div className="mt-8">
          <BlankRows />
        </div>
      ) : (
        <>
          <p className="mt-5 max-w-xl text-dust">
            {downloads.length > 0 && (
              <span className="font-medium text-ink figures">
                {fileSize(sizeOf(downloads))} on this device.{' '}
              </span>
            )}
            Downloads play with no internet. They stay in this browser, whoever is signed in.
          </p>
          {songs.length > 0 && (
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
              <PlayAll tracks={songs} source={everything} />
              <ShuffleAll tracks={songs} source={everything} />
              <span className="text-dust figures">{count(songs.length, 'song')}</span>
            </div>
          )}
          {coming.length > 0 && <Coming coming={coming} />}
          {!downloads.length && !coming.length && !sets.length && <Nothing online={online} />}
          <div className="mt-12 space-y-14">
            {sets.map((set) => (
              <OneSet key={set.key} set={set} known={known} going={going} online={online} />
            ))}
            {single.length > 0 && (
              <section>
                {sets.length > 0 && <h2 className="mb-3 spine text-3xl">One by one</h2>}
                <Tracks
                  tracks={single.map(({ track }) => track)}
                  source={{ label: 'Downloads', key: 'downloads:single' }}
                />
              </section>
            )}
          </div>
          <section className="mt-16 max-w-3xl">
            <InstallRow />
            {downloads.length > 0 && <Clear downloads={downloads} />}
          </section>
        </>
      )}
    </div>
  );
}

function Nothing({ online }: { online: boolean }) {
  return (
    <Empty
      title="Nothing downloaded yet"
      action={
        online && (
          <Link href={toSearch({ q: 'live', keep: 'download' })} className={buttonVariants()}>
            Find music to download
          </Link>
        )
      }
    >
      Records and live tapes from the Internet Archive can be kept here, and so can most podcast
      episodes. Audius lets other apps stream its songs, but not keep them.
    </Empty>
  );
}

function Tracks({ tracks, source }: { tracks: Track[]; source: { label: string; key: string } }) {
  const music = tracks.filter(({ ref }) => !isPodcast(ref));
  const episodes = tracks.filter(({ ref }) => isPodcast(ref));
  return (
    <>
      {music.length > 0 && <TrackList tracks={music} source={source} unmarked />}
      {episodes.length > 0 && (
        <EpisodeList
          episodes={episodes}
          source={{ ...source, key: `${source.key}:episodes` }}
          named
        />
      )}
    </>
  );
}

function OneSet({
  set,
  known,
  going,
  online,
}: {
  set: DownloadSet;
  known: Map<string, Download>;
  going: Record<string, Going>;
  online: boolean;
}) {
  const here = set.tracks.flatMap(({ ref }) => known.get(ref) ?? []);
  const tracks = here.map(({ track }) => track);
  const missing = set.tracks.filter(({ ref }) => !known.has(ref));
  const idle = missing.filter(({ ref }) => !going[ref] || going[ref].is === 'failed');
  const source = { label: set.label, key: set.key };
  const { key, label, path } = set;
  return (
    <section aria-label={label}>
      <div className="mb-3 flex flex-wrap items-center gap-x-6 gap-y-2">
        <h2 className="min-w-0 spine text-3xl wrap-anywhere">
          {online ? (
            <Link href={path} className="wide hover:text-label">
              {label}
            </Link>
          ) : (
            label
          )}
        </h2>
        <span className="text-dust figures">
          {missing.length
            ? `${here.length} of ${count(set.tracks.length, 'track')}`
            : count(here.length, 'track')}
          {here.length > 0 && `, ${fileSize(sizeOf(here))}`}
        </span>
        <div className="flex items-center gap-4 sm:ml-auto">
          {idle.length > 0 && online && (
            <Button
              variant="outline"
              onClick={() => void download(set.tracks, { key, label, path })}
            >
              Download the other {idle.length}
            </Button>
          )}
          {tracks.length > 0 && <PlayAll tracks={tracks} source={source} />}
          <IconButton
            label={`Remove ${label} from downloads`}
            onClick={() => void getDownloads().removeSet(key)}
          >
            <Trash2 className="size-5" />
          </IconButton>
        </div>
      </div>
      <Tracks tracks={tracks} source={source} />
    </section>
  );
}

function Coming({ coming }: { coming: Going[] }) {
  const downloads = getDownloads();
  return (
    <section className="mt-10 max-w-3xl">
      <h2 className="mb-2 spine text-2xl">On the way</h2>
      <ul>
        {coming.map((one) => {
          const { track } = one;
          const share = one.is === 'going' && one.total ? one.done / one.total : 0;
          return (
            <li key={track.ref} className="flex items-center gap-4 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{track.title}</p>
                {one.is === 'failed' ? (
                  <p className="text-sm text-fault">{TROUBLE[one.why]}</p>
                ) : (
                  <>
                    <p className="text-sm text-dust figures">
                      {one.is === 'waiting'
                        ? 'Waiting'
                        : one.total
                          ? `${fileSize(one.done)} of ${fileSize(one.total)}`
                          : fileSize(one.done)}
                    </p>
                    <span
                      role="progressbar"
                      aria-label={`Downloading ${track.title}`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.round(share * 100)}
                      className="mt-1.5 block h-[3px] bg-crease"
                    >
                      <span
                        className="block h-full bg-ink transition-[width] duration-300"
                        style={{ width: `${(share * 100).toFixed(1)}%` }}
                      />
                    </span>
                  </>
                )}
              </div>
              {one.is === 'failed' && one.why !== 'blocked' && (
                <Button variant="outline" size="sm" onClick={() => void retry(one)}>
                  Try again
                </Button>
              )}
              <IconButton
                label={`${one.is === 'failed' ? 'Forget' : 'Stop downloading'} ${track.title}`}
                onClick={() => downloads.cancel([track.ref])}
              >
                <X className="size-5" />
              </IconButton>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function retry({ track }: Going) {
  const set = getDownloads()
    .state.getState()
    .sets.find(({ tracks }) => tracks.some(({ ref }) => ref === track.ref));
  return set ? download(set.tracks, set) : download([track]);
}

export function Clear({ downloads }: { downloads: Download[] }) {
  const [asking, setAsking] = useState(false);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-4">
        <div>
          <p className="text-lg font-semibold">Free the space</p>
          <p className="mt-0.5 text-dust figures">
            {count(downloads.length, 'download')}, {fileSize(sizeOf(downloads))}
          </p>
        </div>
        <Button variant="outline" onClick={() => setAsking(true)}>
          Remove all downloads
        </Button>
      </div>
      <Confirm
        open={asking}
        onOpenChange={setAsking}
        title="Remove all downloads?"
        description="The music stays in your library, and you can download it again while its source still offers it."
      >
        <div className="flex justify-end gap-3">
          <Button variant="ghost" onClick={() => setAsking(false)}>
            Keep them
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              setAsking(false);
              void getDownloads().clear();
            }}
          >
            Remove all
          </Button>
        </div>
      </Confirm>
    </>
  );
}
