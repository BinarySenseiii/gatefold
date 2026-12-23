import type { LibraryChange, Playlist, Snapshot } from './types';

const RECENT_LIMIT = 60;

const byPosition = (a: { position: string }, b: { position: string }) =>
  a.position < b.position ? -1 : a.position > b.position ? 1 : 0;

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
      const { id, title, description } = change;
      const items = change.items.map((item) => ({ ...item, at })).sort(byPosition);
      return {
        ...snapshot,
        playlists: [
          { id, title, description, items, createdAt: at, updatedAt: at },
          ...snapshot.playlists,
        ],
      };
    }
    case 'playlist.edit':
      return editPlaylist(snapshot, change.id, at, () => ({
        title: change.title,
        description: change.description,
      }));
    case 'playlist.delete':
      return {
        ...snapshot,
        playlists: snapshot.playlists.filter((playlist) => playlist.id !== change.id),
      };
    case 'playlist.add':
      return editPlaylist(snapshot, change.id, at, ({ items }) => {
        const known = new Set(items.map((item) => item.id));
        const added = change.items
          .filter((item) => !known.has(item.id))
          .map((item) => ({ ...item, at }));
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
    case 'listened':
      return {
        ...snapshot,
        recent: [
          { ref: change.ref, at },
          ...snapshot.recent.filter((item) => item.ref !== change.ref),
        ].slice(0, RECENT_LIMIT),
      };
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
          ...incoming.playlists.filter((item) => !playlists.has(item.id)),
        ],
        recent: [...snapshot.recent, ...incoming.recent.filter((item) => !recent.has(item.ref))]
          .sort(newest)
          .slice(0, RECENT_LIMIT),
        taste: snapshot.taste.onboardedAt ? snapshot.taste : incoming.taste,
      };
    }
  }
}
