import { refPath, type Artwork, type Track } from '@/modules/catalog';
import type { Snapshot } from '@/modules/library';

export type News = {
  id: string;
  kind: 'episode' | 'song' | 'joined' | 'added';
  at: string;
  title: string;
  note: string;
  href: string;
  seed: string;
  artwork: Artwork | null;
  fresh: boolean;
};

const DAY = 86_400_000;
const KEPT = 21 * DAY;
const FIRST_LOOK = 7 * DAY;
const MOST = 30;
const TOGETHER = 6 * 3_600_000;

type From = {
  snapshot: Pick<Snapshot, 'playlists' | 'seenAt'>;
  me: string;
  episodes: Track[];
  songs: Track[];
  now: number;
};

const songs = (count: number) => (count === 1 ? 'a song' : `${count} songs`);

export function newsFrom({ snapshot, me, episodes, songs: released, now }: From): News[] {
  const since = snapshot.seenAt ?? new Date(now - FIRST_LOOK).toISOString();
  const oldest = new Date(now - KEPT).toISOString();
  const latest = new Date(now).toISOString();
  type Told = Omit<News, 'fresh'>;

  const music = (kind: 'episode' | 'song', tracks: Track[]): Told[] =>
    tracks.flatMap((track) => {
      if (!track.releasedAt) return [];
      const page = track.album?.ref ?? track.artist.ref;
      return {
        id: `${kind} ${track.ref}`,
        kind,
        at: new Date(track.releasedAt).toISOString(),
        title: track.title,
        note:
          kind === 'episode' ? `New from ${track.artist.name}` : `New song by ${track.artist.name}`,
        href: page ? refPath(track.album ? 'album' : 'artist', page) : '/home',
        seed: track.ref,
        artwork: track.artwork,
      };
    });

  const people = snapshot.playlists.flatMap(({ id, title, sharing, items }): Told[] => {
    const names = new Map(
      [...sharing.editors, ...(sharing.owner ? [sharing.owner] : [])].map((one) => [
        one.id,
        one.name,
      ]),
    );
    const common = { title, href: `/playlist/${id}`, seed: id, artwork: null };
    const joined =
      sharing.role === 'owner'
        ? sharing.editors.flatMap(({ id: who, name, at }): Told[] =>
            at && who !== me
              ? [
                  {
                    ...common,
                    id: `joined ${id} ${who}`,
                    kind: 'joined',
                    at,
                    note: `${name} joined`,
                  },
                ]
              : [],
          )
        : [];
    const theirs = items
      .filter((item) => item.by && item.by !== me && names.has(item.by))
      .toSorted((a, b) => (a.at < b.at ? 1 : -1));
    const added: { told: Told; by: string; count: number }[] = [];
    for (const { by, at, id: item } of theirs) {
      const last = added.at(-1);
      if (last && last.by === by && Date.parse(last.told.at) - Date.parse(at) < TOGETHER) {
        last.count += 1;
        last.told.note = `${names.get(by)} added ${songs(last.count)}`;
      } else if (by)
        added.push({
          by,
          count: 1,
          told: {
            ...common,
            id: `added ${item}`,
            kind: 'added',
            at,
            note: `${names.get(by)} added a song`,
          },
        });
    }
    return [...joined, ...added.map(({ told }) => told)];
  });

  return [...music('episode', episodes), ...music('song', released), ...people]
    .filter(({ at }) => at > oldest && at <= latest)
    .toSorted((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : a.id < b.id ? -1 : 1))
    .slice(0, MOST)
    .map((told) => ({ ...told, fresh: told.at > since }));
}

export function howLongAgo(at: string, now: number): string {
  const minutes = Math.max(0, Math.round((now - Date.parse(at)) / 60_000));
  if (minutes < 1) return 'just now';
  const words = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  if (minutes < 60) return words.format(-minutes, 'minute');
  const hours = Math.round(minutes / 60);
  if (hours < 24) return words.format(-hours, 'hour');
  return words.format(-Math.round(hours / 24), 'day');
}
