import type { Playlist } from './types';

export type Seen = {
  may: {
    editTracks: boolean;
    editDetails: boolean;
    share: boolean;
    delete: boolean;
    leave: boolean;
  };
  madeTogether: boolean;
  live: boolean;
  byline?: string;
  company?: string;
  credit(item: Playlist['items'][number]): string | undefined;
  copy: { label: string; title: string; said: string };
};

export function seenBy({ title, rules, sharing }: Playlist, me: string | null): Seen {
  const { role, owner, editors, key } = sharing;
  const mine = role === 'owner';
  const inside = role !== 'listener';
  const people = owner ? [owner, ...editors] : editors;
  const madeTogether = inside && (role === 'editor' || editors.length > 0);

  function byline() {
    if (!inside) return owner ? `By ${owner.name}` : undefined;
    const names = people.map((one) => (one.id === me ? 'you' : one.name));
    if (names.length < 2) return undefined;
    const shown = names.length > 3 ? [...names.slice(0, 2), `${names.length - 2} others`] : names;
    return `By ${shown.slice(0, -1).join(', ')} and ${shown.at(-1)}`;
  }

  return {
    may: {
      editTracks: inside && !rules,
      editDetails: mine,
      share: mine && !rules,
      delete: mine,
      leave: role === 'editor',
    },
    madeTogether,
    live: madeTogether || (mine && key !== null),
    byline: byline(),
    company: !madeTogether
      ? undefined
      : role === 'editor' && owner
        ? `with ${owner.name}`
        : `${editors.length + 1} people`,
    credit({ by }) {
      if (!madeTogether || !by) return undefined;
      if (by === me) return 'added by you';
      const name = people.find((one) => one.id === by)?.name;
      return name && `added by ${name}`;
    },
    copy: mine
      ? {
          label: 'Duplicate',
          title: `${title} copy`.slice(0, 100),
          said: 'Playlist duplicated',
        }
      : { label: 'Save a copy', title, said: 'A copy is in your playlists' },
  };
}
