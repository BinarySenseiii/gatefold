import { isPodcast, type Ref } from '@/modules/catalog';
import type { Library } from './library';
import { drop, positionsAfter } from './position';
import type { LibraryChange, Person, Playlist, SavedKind, SmartRules } from './types';

export type SignInReason =
  SavedKind | 'show' | 'episode' | 'playlist' | 'copy' | 'join' | 'taste' | 'change' | 'expired';

export interface EditHost {
  say(message: string): void;
  warn(message: string): void;
  signIn(reason: SignInReason, resume?: (edits: Edits) => void): void;
  openPlaylist(id: string): void;
}

export type NewPlaylist = {
  title: string;
  refs?: Ref[];
  description?: string;
  rules?: SmartRules;
  open?: boolean;
  said?: string;
};

export interface Edits {
  withAccount(reason: SignInReason, go: (edits: Edits) => void): void;
  toggleSaved(kind: SavedKind, ref: Ref, name: string): Promise<boolean>;
  keep(kind: SavedKind, ref: Ref, name: string): Promise<boolean>;
  createPlaylist(playlist: NewPlaylist): string | null;
  addTracks(playlist: Pick<Playlist, 'id' | 'title'>, refs: Ref[]): Promise<boolean>;
  removeTrack(playlistId: string, itemId: string): Promise<boolean>;
  moveTrack(playlistId: string, itemId: string, after: string | null): Promise<boolean>;
  editDetails(id: string, details: { title: string; description: string }): Promise<boolean>;
  changeRules(id: string, title: string, rules: SmartRules): Promise<boolean>;
  setOpen(id: string, open: boolean): Promise<boolean>;
  setInvites(id: string, on: boolean): Promise<boolean>;
  replaceInvite(id: string): Promise<boolean>;
  letGo(id: string, person: Person): Promise<boolean>;
  join(playlist: { id: string; title: string }, key: string): Promise<boolean>;
  leave(playlist: Pick<Playlist, 'id' | 'title'>): Promise<boolean>;
  deletePlaylist(playlist: Pick<Playlist, 'id' | 'title'>): Promise<boolean>;
  setTaste(taste: { genres: string[]; moods: string[] }): Promise<boolean>;
  clearHistory(): Promise<boolean>;
  refresh(id: string): Promise<void>;
}

const NOT_KEPT = 'That was not saved. Check your connection and try again.';

type Said = Record<SavedKind | 'show' | 'episode', (name: string) => string>;
const SAVED: Said = {
  track: () => 'Added to your liked songs',
  album: () => 'Added to your shelf',
  artist: (name) => `Following ${name}`,
  show: (name) => `Following ${name}`,
  episode: () => 'Episode saved to your library',
};
const REMOVED: Said = {
  track: () => 'Removed from your liked songs',
  album: () => 'Taken off your shelf',
  artist: (name) => `No longer following ${name}`,
  show: (name) => `No longer following ${name}`,
  episode: () => 'Episode taken out of your library',
};
const spokenKind = (kind: SavedKind, ref: Ref) =>
  !isPodcast(ref) ? kind : kind === 'album' ? 'show' : 'episode';

const newKey = () =>
  btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24))))
    .replaceAll('+', '-')
    .replaceAll('/', '_');

function newItems(refs: Ref[], after: string | null) {
  const positions = positionsAfter(after, refs.length);
  return refs.map((ref, at) => ({ id: crypto.randomUUID(), ref, position: positions[at]! }));
}

export function createEdits(library: Library, signedIn: boolean, host: EditHost): Edits {
  const snapshot = () => library.state.getState().snapshot;
  const itemsOf = (id: string) =>
    snapshot().playlists.find((playlist) => playlist.id === id)?.items ?? [];

  async function change(value: LibraryChange, said?: string): Promise<boolean> {
    if (!signedIn) {
      host.signIn('change');
      return false;
    }
    const outcome = await library.change(value);
    if (outcome.is === 'kept') {
      if (said) host.say(said);
      return true;
    }
    if (outcome.is === 'signed-out') host.signIn('expired');
    else host.warn(outcome.is === 'refused' ? outcome.reason : NOT_KEPT);
    return false;
  }

  const edits: Edits = {
    withAccount(reason, go) {
      if (signedIn) go(edits);
      else host.signIn(reason, go);
    },
    async toggleSaved(kind, ref, name) {
      if (!signedIn) {
        host.signIn(spokenKind(kind, ref), (theirs) => void theirs.keep(kind, ref, name));
        return false;
      }
      return snapshot().saved.some((item) => item.kind === kind && item.ref === ref)
        ? change({ type: 'unsave', kind, ref }, REMOVED[spokenKind(kind, ref)](name))
        : edits.keep(kind, ref, name);
    },
    keep: (kind, ref, name) =>
      change({ type: 'save', kind, ref }, SAVED[spokenKind(kind, ref)](name)),
    createPlaylist({ title, refs = [], description = '', rules, open, said }) {
      if (!signedIn) {
        host.signIn('playlist');
        return null;
      }
      const id = crypto.randomUUID();
      const items = rules ? [] : newItems(refs, null);
      void change({ type: 'playlist.create', id, title, description, items, rules }, said);
      if (open) host.openPlaylist(id);
      return id;
    },
    async addTracks({ id, title }, refs) {
      const items = newItems(refs, itemsOf(id).at(-1)?.position ?? null);
      return change({ type: 'playlist.add', id, items }, `Added to ${title}`);
    },
    removeTrack: (id, itemId) => change({ type: 'playlist.remove', id, itemIds: [itemId] }),
    async moveTrack(id, itemId, after) {
      const items = itemsOf(id);
      const moved = items.find((item) => item.id === itemId);
      const order = items.filter((item) => item !== moved);
      const at = after === null ? 0 : order.findIndex((item) => item.id === after) + 1;
      if (!moved || (after !== null && at === 0)) return false;
      if (items[at] === moved) return true;
      order.splice(at, 0, moved);
      const moves = drop(order, at).map((move) => ({ itemId: move.id, position: move.position }));
      return change({ type: 'playlist.move', id, moves });
    },
    editDetails: (id, details) => change({ type: 'playlist.edit', id, ...details }),
    async changeRules(id, title, rules) {
      const description =
        snapshot().playlists.find((playlist) => playlist.id === id)?.description ?? '';
      return change({ type: 'playlist.edit', id, title, description, rules });
    },
    setOpen: (id, open) => change({ type: 'playlist.open', id, open }),
    setInvites: (id, on) => change({ type: 'playlist.invite', id, key: on ? newKey() : null }),
    replaceInvite: (id) =>
      change({ type: 'playlist.invite', id, key: newKey() }, 'New link made. The old one is off.'),
    letGo: (id, person) =>
      change(
        { type: 'playlist.dismiss', id, personId: person.id, key: newKey() },
        `${person.name} can no longer edit`,
      ),
    async join({ id, title }, key) {
      const joined = await change({ type: 'playlist.join', id, key }, `You can now edit ${title}`);
      if (joined) await library.refresh(id);
      return joined;
    },
    leave: ({ id, title }) => change({ type: 'playlist.leave', id }, `Left ${title}`),
    deletePlaylist: ({ id, title }) => change({ type: 'playlist.delete', id }, `Deleted ${title}`),
    setTaste: ({ genres, moods }) => change({ type: 'taste', genres, moods }),
    clearHistory: () => change({ type: 'history.clear' }, 'History cleared'),
    refresh: (id) => library.refresh(id),
  };
  return edits;
}
