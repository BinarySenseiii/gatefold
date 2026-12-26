'use client';

import { ArrowDownToLine, CircleAlert, CircleCheck, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { sourceOf, type Track } from '@/modules/catalog';
import type { NewSet, OnDevice, Trouble } from '@/modules/downloads';
import { download, getDownloads, useListOnDevice, useOnDevice } from '@/modules/downloads/react';
import { cn } from '@/lib/utils';
import { capital } from '@/ui/format';
import { IconButton } from '@/ui/icon-button';
import { MenuItem, type MenuKit } from '@/ui/menu';

export const TROUBLE: Record<Trouble, string> = {
  blocked: 'The host of this podcast does not let other apps save its episodes.',
  full: 'There is no room left on this device.',
  lost: 'The connection dropped before it was saved.',
};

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
  const { is, allowed, kept, coming, others, now } = useListOnDevice(tracks);
  if (is === 'empty' || is === 'closed') return null;
  if (is === 'streaming-only')
    return (
      <span
        title={`${capital(sourceOf(tracks[0]!.ref).spoken)} does not let other apps keep its music.`}
        className={cn('px-2 text-dust', size === 'lg' && 'px-3')}
      >
        Streaming only
      </span>
    );
  if (is === 'kept')
    return (
      <Button variant="outline" size={size} aria-pressed onClick={() => takeOff(allowed, set)}>
        <CircleCheck />
        Downloaded
      </Button>
    );
  if (is === 'coming')
    return (
      <Button
        variant="outline"
        size={size}
        onClick={() => getDownloads().cancel(coming.map(({ ref }) => ref))}
      >
        <Ring share={kept.length / allowed.length} />
        <span>
          Stop, {kept.length} of {allowed.length} saved
        </span>
      </Button>
    );
  return (
    <Button
      variant="outline"
      size={size}
      disabled={!now}
      onClick={() => void download(allowed, set)}
    >
      <ArrowDownToLine />
      {kept.length
        ? `Download the other ${others.length}`
        : allowed.length < tracks.length
          ? `Download ${allowed.length} of ${tracks.length}`
          : 'Download'}
    </Button>
  );
}

const EPISODE_WORDS: Record<OnDevice['is'], string> = {
  kept: 'Remove the download of',
  coming: 'Stop downloading',
  offered: 'Download',
  closed: 'Download',
  'streaming-only': 'Download',
};

function press(track: Track, { is }: OnDevice) {
  if (is === 'kept') takeOff([track]);
  else if (is === 'coming') getDownloads().cancel([track.ref]);
  else void download([track]);
}

const canPress = (standing: OnDevice) =>
  standing.is === 'offered' ? standing.now : standing.is === 'kept' || standing.is === 'coming';

export function DownloadEpisode({ track }: { track: Track }) {
  const standing = useOnDevice(track);
  return (
    <IconButton
      label={`${EPISODE_WORDS[standing.is]} ${track.title}`}
      tip={false}
      on={standing.is === 'kept'}
      disabled={!canPress(standing)}
      onClick={() => press(track, standing)}
    >
      {standing.is === 'kept' ? (
        <CircleCheck className="size-5" />
      ) : standing.is === 'coming' ? (
        <Ring share={standing.share} className="size-5" />
      ) : (
        <ArrowDownToLine className="size-5" />
      )}
    </IconButton>
  );
}

const menuWords = (track: Track): Record<OnDevice['is'], string> => ({
  kept: 'Remove download',
  coming: 'Stop downloading',
  offered: 'Download',
  closed: 'Downloads are off in this window',
  'streaming-only': `Streaming only on ${sourceOf(track.ref).spoken}`,
});

const MENU_ICONS: Partial<Record<OnDevice['is'], ReactNode>> = {
  kept: <CircleCheck />,
  coming: <X />,
};

export function DownloadMenuItem({ track, kit }: { track: Track; kit?: MenuKit }) {
  const standing = useOnDevice(track);
  return (
    <MenuItem
      kit={kit}
      icon={MENU_ICONS[standing.is] ?? <ArrowDownToLine />}
      disabled={!canPress(standing)}
      onSelect={() => press(track, standing)}
    >
      {menuWords(track)[standing.is]}
    </MenuItem>
  );
}

export function DownloadMark({ track }: { track: Track }) {
  const standing = useOnDevice(track);
  const failed = standing.is === 'offered' ? standing.failed : null;
  if (standing.is !== 'kept' && standing.is !== 'coming' && !failed) return null;
  const said = standing.is === 'kept' ? 'Downloaded' : failed ? TROUBLE[failed] : 'Downloading';
  return (
    <span
      role="img"
      aria-label={said}
      title={said}
      className="pointer-events-none grid size-5 shrink-0 place-items-center text-label"
    >
      {standing.is === 'kept' ? (
        <CircleCheck className="size-4" />
      ) : standing.is === 'coming' ? (
        <Ring share={standing.share} />
      ) : (
        <CircleAlert className="size-4 text-fault" />
      )}
    </span>
  );
}

const ROUND = 2 * Math.PI * 7;

function Ring({ share, className }: { share: number; className?: string }) {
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
