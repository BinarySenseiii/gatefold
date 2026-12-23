import { byPosition } from './position';
import {
  RECENT_LIMIT,
  UNSHARED,
  type LibraryChange,
  type Playlist,
  type Sharing,
  type Snapshot,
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

/** What the library looks like after a change. Applying a change twice is safe. */
export function applyChange(snapshot: Snapshot, change: LibraryChange, at: string): Snapshot {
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
        items: change.items.map((item) => ({ ...item, at, by: null })).sort(byPosition),
        sharing: UNSHARED,
        createdAt: at,
        updatedAt: at,
      };
      return { ...snapshot, playlists: [made, ...snapshot.playlists] };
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
      // Only the server knows what is in it. The library reads it once the join is kept.
      return snapshot;
    case 'playlist.add':
      return editPlaylist(snapshot, change.id, at, ({ items }) => {
        const known = new Set(items.map((item) => item.id));
        const added = change.items
          .filter((item) => !known.has(item.id))
          .map((item) => ({ ...item, at, by: null }));
        return { items: [...items, ...added].sort(byPosition) };
      });
    case 'playlist.remove': {
      const gone = new Set(change.itemIds);
      return editPlaylist(snapshot, change.id, at, ({ items }) => ({
        items: items.filter((item) => !gone.has(item.id)),
      }));
    }
    case 'playlist.move':
      return editPlaylist(snapshot, change.id, at, ({ items }) => ({
        items: items
          .map((item) =>
            item.id === change.itemId ? { ...item, position: change.position } : item,
          )
          .sort(byPosition),
      }));
    case 'listened': {
      const before = snapshot.recent.find((item) => item.ref === change.ref)?.times ?? 0;
      return {
        ...snapshot,
        recent: [
          { ref: change.ref, at, times: before + 1 },
          ...snapshot.recent.filter((item) => item.ref !== change.ref),
        ].slice(0, RECENT_LIMIT),
      };
    }
    case 'history.clear':
      return { ...snapshot, recent: [] };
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
      const recent = new Set(snapshot.recent.map((item) => item.ref));
      const newest = (a: { at: string }, b: { at: string }) => (a.at < b.at ? 1 : -1);
      return {
        saved: [...snapshot.saved, ...incoming.saved.filter((item) => !saved.has(key(item)))].sort(
          newest,
        ),
        playlists: [
          ...snapshot.playlists,
          ...incoming.playlists
            .filter((item) => !playlists.has(item.id))
            .map((item) => ({ ...item, sharing: UNSHARED })),
        ],
        recent: [...snapshot.recent, ...incoming.recent.filter((item) => !recent.has(item.ref))]
          .sort(newest)
          .slice(0, RECENT_LIMIT),
        taste: snapshot.taste.onboardedAt ? snapshot.taste : incoming.taste,
      };
    }
  }
}
