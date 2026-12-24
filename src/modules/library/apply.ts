import { carryOver, hear, reach } from '@/modules/listening';
import { byPosition } from './position';
import {
  UNSHARED,
  type LibraryChange,
  type Playlist,
  type Sharing,
  type Snapshot,
  type Person,
} from './types';

function editPlaylist(
  snapshot: Snapshot,
  id: string,
  at: string,
  edit: (playlist: Playlist) => Partial<Playlist>,
) {
  return {
    ...snapshot,
    playlists: snapshot.playlists.map((playlist) =>
      playlist.id === id ? { ...playlist, ...edit(playlist), updatedAt: at } : playlist,
    ),
  };
}

const editSharing = (
  snapshot: Snapshot,
  id: string,
  at: string,
  edit: (sharing: Sharing) => Partial<Sharing>,
) =>
  editPlaylist(snapshot, id, at, ({ sharing }) => ({ sharing: { ...sharing, ...edit(sharing) } }));

const without = (snapshot: Snapshot, id: string) => ({
  ...snapshot,
  playlists: snapshot.playlists.filter((playlist) => playlist.id !== id),
});

export const byNewest = (a: Playlist, b: Playlist) =>
  a.createdAt === b.createdAt ? (a.id < b.id ? -1 : 1) : a.createdAt < b.createdAt ? 1 : -1;

export function applyChange(
  snapshot: Snapshot,
  change: LibraryChange,
  at: string,
  who: Person | null = null,
): Snapshot {
  const by = who?.id ?? null;
  switch (change.type) {
    case 'save': {
      const { kind, ref } = change;
      if (snapshot.saved.some((item) => item.kind === kind && item.ref === ref)) return snapshot;
      return { ...snapshot, saved: [{ kind, ref, at }, ...snapshot.saved] };
    }
    case 'unsave':
      return {
        ...snapshot,
        saved: snapshot.saved.filter(
          (item) => item.kind !== change.kind || item.ref !== change.ref,
        ),
      };
    case 'playlist.create': {
      if (snapshot.playlists.some((playlist) => playlist.id === change.id)) return snapshot;
      const { id, title, description, rules = null } = change;
      const made: Playlist = {
        id,
        title,
        description,
        rules,
        items: rules ? [] : change.items.map((item) => ({ ...item, at, by })).sort(byPosition),
        sharing: { ...UNSHARED, owner: who },
        createdAt: at,
        updatedAt: at,
      };
      return { ...snapshot, playlists: [made, ...snapshot.playlists].sort(byNewest) };
    }
    case 'playlist.edit':
      return editPlaylist(snapshot, change.id, at, ({ rules }) => ({
        title: change.title,
        description: change.description,
        rules: rules && (change.rules ?? rules),
      }));
    case 'playlist.delete':
    case 'playlist.leave':
      return without(snapshot, change.id);
    case 'playlist.open':
      return editSharing(snapshot, change.id, at, () => ({ open: change.open }));
    case 'playlist.invite':
      return editSharing(snapshot, change.id, at, () => ({ key: change.key }));
    case 'playlist.dismiss':
      return editSharing(snapshot, change.id, at, ({ key, editors }) => ({
        key: key && change.key,
        editors: editors.filter((editor) => editor.id !== change.personId),
      }));
    case 'playlist.join':
      return snapshot;
    case 'playlist.add':
      return editPlaylist(snapshot, change.id, at, ({ items }) => {
        const known = new Set(items.map((item) => item.id));
        const added = change.items
          .filter((item) => !known.has(item.id))
          .map((item) => ({ ...item, at, by }));
        return { items: [...items, ...added].sort(byPosition) };
      });
    case 'playlist.remove': {
      const gone = new Set(change.itemIds);
      return editPlaylist(snapshot, change.id, at, ({ items }) => ({
        items: items.filter((item) => !gone.has(item.id)),
      }));
    }
    case 'playlist.move': {
      const moved = new Map(change.moves.map(({ itemId, position }) => [itemId, position]));
      return editPlaylist(snapshot, change.id, at, ({ items }) => ({
        items: items
          .map((item) => ({ ...item, position: moved.get(item.id) ?? item.position }))
          .sort(byPosition),
      }));
    }
    case 'listened':
      return { ...snapshot, recent: hear(snapshot.recent, change.play) };
    case 'reached':
      return { ...snapshot, places: reach(snapshot.places, change.place) };
    case 'seen':
      return snapshot.seenAt && snapshot.seenAt >= change.at
        ? snapshot
        : { ...snapshot, seenAt: change.at };
    case 'history.clear':
      return { ...snapshot, recent: [], places: [] };
    case 'taste':
      return {
        ...snapshot,
        taste: { genres: change.genres, moods: change.moods, onboardedAt: at },
      };
    case 'import': {
      const incoming = change.snapshot;
      const key = (item: { kind: string; ref: string }) => `${item.kind} ${item.ref}`;
      const saved = new Set(snapshot.saved.map(key));
      const playlists = new Set(snapshot.playlists.map((playlist) => playlist.id));
      const newest = (a: { at: string }, b: { at: string }) => (a.at < b.at ? 1 : -1);
      return {
        saved: [...snapshot.saved, ...incoming.saved.filter((item) => !saved.has(key(item)))].sort(
          newest,
        ),
        playlists: [
          ...snapshot.playlists,
          ...incoming.playlists
            .filter((item) => !playlists.has(item.id))
            .map((item) => ({
              ...item,
              items: item.rules ? [] : item.items.map((one) => ({ ...one, by })),
              sharing: { ...UNSHARED, owner: who },
            })),
        ].sort(byNewest),
        recent: carryOver(snapshot.recent, incoming.recent),
        places: reach(snapshot.places, ...incoming.places),
        seenAt: snapshot.seenAt,
        taste: snapshot.taste.onboardedAt ? snapshot.taste : incoming.taste,
      };
    }
  }
}
