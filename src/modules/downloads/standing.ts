import type { Track } from '@/modules/catalog';
import type { DownloadsState, Going, Trouble } from './types';

export type OnDevice =
  | { is: 'kept' }
  | { is: 'coming'; share: number }
  | { is: 'streaming-only' }
  | { is: 'closed' }
  | { is: 'offered'; now: boolean; failed: Trouble | null };

const shareOf = (one: Going) =>
  one.is === 'going' && one.total ? Math.min(1, one.done / one.total) : 0;

type Facts = { status: DownloadsState['status']; kept: boolean; going?: Going; online: boolean };

export function onDevice(
  { downloadable }: Pick<Track, 'downloadable'>,
  { status, kept, going, online }: Facts,
): OnDevice {
  if (kept) return { is: 'kept' };
  if (going && going.is !== 'failed') return { is: 'coming', share: shareOf(going) };
  if (!downloadable) return { is: 'streaming-only' };
  if (status === 'closed') return { is: 'closed' };
  return { is: 'offered', now: online, failed: going?.is === 'failed' ? going.why : null };
}

export type ListOnDevice = {
  is: OnDevice['is'] | 'empty';
  allowed: Track[];
  kept: Track[];
  coming: Track[];
  others: Track[];
  now: boolean;
};

export function listOnDevice(
  tracks: Track[],
  { status, downloads, going }: Pick<DownloadsState, 'status' | 'downloads' | 'going'>,
  online: boolean,
): ListOnDevice {
  const here = new Set<string>(downloads.map(({ ref }) => ref));
  const each = tracks.map((track) => ({
    track,
    is: onDevice(track, { status, kept: here.has(track.ref), going: going[track.ref], online }).is,
  }));
  const those = (...wanted: OnDevice['is'][]) =>
    each.filter(({ is }) => wanted.includes(is)).map(({ track }) => track);
  const [kept, coming, others, closed] = [
    those('kept'),
    those('coming'),
    those('offered'),
    those('closed'),
  ];
  const is = !tracks.length
    ? 'empty'
    : coming.length
      ? 'coming'
      : others.length
        ? 'offered'
        : closed.length
          ? 'closed'
          : kept.length
            ? 'kept'
            : 'streaming-only';
  return {
    is,
    allowed: those('kept', 'coming', 'offered', 'closed'),
    kept,
    coming,
    others,
    now: online,
  };
}
