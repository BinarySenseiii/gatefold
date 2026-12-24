'use client';

import { ArrowDownToLine, CircleAlert, CircleCheck, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { sourceOf, type Track } from '@/modules/catalog';
import type { Going, NewSet, Trouble } from '@/modules/downloads';
import {
  download,
  getDownloads,
  useDownloaded,
  useDownloads,
  useGoing,
} from '@/modules/downloads/react';
import { cn } from '@/lib/utils';
import { capital } from '@/ui/format';
import { IconButton } from '@/ui/icon-button';
import { MenuItem, type MenuKit } from '@/ui/menu';
import { useOnline } from '@/ui/use-online';

export const TROUBLE: Record<Trouble, string> = {
  blocked: 'The host of this podcast does not let other apps save its episodes.',
  full: 'There is no room left on this device.',
  lost: 'The connection dropped before it was saved.',
};

const isOnTheWay = (one: Going | undefined) => Boolean(one && one.is !== 'failed');

const shareOf = (one: Going | undefined) =>
  one?.is === 'going' && one.total ? Math.min(1, one.done / one.total) : 0;

function takeOff(tracks: Track[], set?: NewSet) {
  const downloads = getDownloads();
  const known = set && downloads.state.getState().sets.some(({ key }) => key === set.key);
  void (known ? downloads.removeSet(set.key) : downloads.remove(tracks.map(({ ref }) => ref)));
  toast('Removed from your downloads', {
    action: { label: 'Undo', onClick: () => void download(tracks, set) },
  });
}

export function DownloadAll({
  tracks,
  set,
  size = 'lg',
}: {
  tracks: Track[];
  set: NewSet;
  size?: 'default' | 'lg';
}) {
  const online = useOnline();
  const downloads = useDownloads((state) => state.downloads);
  const going = useDownloads((state) => state.going);
  const status = useDownloads((state) => state.status);
  if (!tracks.length || status === 'closed') return null;

  const allowed = tracks.filter((track) => track.downloadable);
  if (!allowed.length)
    return (
      <span
        title={`${capital(sourceOf(tracks[0]!.ref).spoken)} does not let other apps keep its music.`}
        className={cn('px-1.5 font-medium text-dust', size === 'lg' && 'text-lg')}
      >
        Streaming only
      </span>
    );

  const here = new Set<string>(downloads.map(({ ref }) => ref));
  const missing = allowed.filter(({ ref }) => !here.has(ref));
  const onTheWay = missing.filter(({ ref }) => isOnTheWay(going[ref]));

  if (!missing.length)
    return (
      <Button variant="outline" size={size} aria-pressed onClick={() => takeOff(allowed, set)}>
        <CircleCheck />
        Downloaded
      </Button>
    );
  if (onTheWay.length)
    return (
      <Button
        variant="outline"
        size={size}
        onClick={() => getDownloads().cancel(onTheWay.map(({ ref }) => ref))}
      >
        <Ring share={(allowed.length - missing.length) / allowed.length} />
        <span className="figures">
          Stop, {allowed.length - missing.length} of {allowed.length} saved
        </span>
      </Button>
    );
  const begun = missing.length < allowed.length;
  return (
    <Button
      variant="outline"
      size={size}
      disabled={!online}
      onClick={() => void download(allowed, set)}
    >
      <ArrowDownToLine />
      {begun
        ? `Download the other ${missing.length}`
        : allowed.length < tracks.length
          ? `Download ${allowed.length} of ${tracks.length}`
          : 'Download'}
    </Button>
  );
}

export function DownloadEpisode({ track }: { track: Track }) {
  const online = useOnline();
  const downloaded = useDownloaded(track.ref);
  const going = useGoing(track.ref);
  const onTheWay = isOnTheWay(going);
  const word = downloaded ? 'Remove the download of' : onTheWay ? 'Stop downloading' : 'Download';
  return (
    <IconButton
      label={`${word} ${track.title}`}
      tip={false}
      on={downloaded}
      disabled={!online && !downloaded && !onTheWay}
      onClick={() => {
        if (downloaded) takeOff([track]);
        else if (onTheWay) getDownloads().cancel([track.ref]);
        else void download([track]);
      }}
    >
      {downloaded ? (
        <CircleCheck className="size-5" />
      ) : onTheWay ? (
        <Ring share={shareOf(going)} className="size-5" />
      ) : (
        <ArrowDownToLine className="size-5" />
      )}
    </IconButton>
  );
}

export function DownloadMenuItem({ track, kit }: { track: Track; kit?: MenuKit }) {
  const online = useOnline();
  const downloaded = useDownloaded(track.ref);
  const going = useGoing(track.ref);
  const item = (icon: ReactNode, text: string, onSelect?: () => void) => (
    <MenuItem kit={kit} icon={icon} disabled={!onSelect} onSelect={onSelect}>
      {text}
    </MenuItem>
  );
  if (downloaded) return item(<CircleCheck />, 'Remove download', () => takeOff([track]));
  if (isOnTheWay(going))
    return item(<X />, 'Stop downloading', () => getDownloads().cancel([track.ref]));
  if (!track.downloadable)
    return item(<ArrowDownToLine />, `Streaming only on ${sourceOf(track.ref).spoken}`);
  return item(<ArrowDownToLine />, 'Download', online ? () => void download([track]) : undefined);
}

export function DownloadMark({ track }: { track: Track }) {
  const downloaded = useDownloaded(track.ref);
  const going = useGoing(track.ref);
  if (!downloaded && !going) return null;
  const said = downloaded
    ? 'Downloaded'
    : going?.is === 'failed'
      ? TROUBLE[going.why]
      : 'Downloading';
  return (
    <span
      role="img"
      aria-label={said}
      title={said}
      className="pointer-events-none grid size-5 shrink-0 place-items-center text-label"
    >
      {downloaded ? (
        <CircleCheck className="size-4" />
      ) : going?.is === 'failed' ? (
        <CircleAlert className="size-4 text-fault" />
      ) : (
        <Ring share={shareOf(going)} />
      )}
    </span>
  );
}

const ROUND = 2 * Math.PI * 7;

export function Ring({ share, className }: { share: number; className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 18 18"
      fill="none"
      strokeWidth="2.25"
      className={cn('size-4 -rotate-90', className)}
    >
      <circle cx="9" cy="9" r="7" className="stroke-current opacity-30" />
      <circle
        cx="9"
        cy="9"
        r="7"
        className="stroke-current transition-[stroke-dashoffset] duration-300"
        strokeDasharray={ROUND}
        strokeDashoffset={ROUND * (1 - Math.max(0.04, share))}
      />
    </svg>
  );
}
