import { z } from 'zod';
import { isRef, type Ref } from '@/modules/catalog';
import { isPosition } from './position';

const ref = z.custom<Ref>(isRef, 'Not a music reference');
const id = z.uuid();
const when = z.iso.datetime();
const position = z.string().max(200).refine(isPosition);
const title = z.string().trim().min(1, 'Give it a name').max(100);
const description = z.string().trim().max(500);
const slugs = z.array(z.string().max(40)).max(40);

export const PLAYLIST_LIMIT = 1000;
export const RECENT_LIMIT = 500;
export const EDITOR_LIMIT = 50;

const kind = z.enum(['track', 'album', 'artist']);
const newItem = z.object({ id, ref, position });
const person = z.object({ id, name: z.string() });
/** The secret in an invite link. Made in the owner's browser. */
const inviteKey = z.string().regex(/^[\w-]{32}$/);

/** What a smart playlist looks for. Every answer comes from the listener's own library. */
export const smartRules = z.object({
  from: z.enum(['liked', 'played', 'either']),
  heard: z.enum(['any', 'week', 'month', 'not-month', 'not-quarter', 'never']),
  /** Heard at least this many times. */
  times: z.number().int().min(0).max(100),
  genre: z.string().max(40).nullable(),
  length: z.enum(['any', 'short', 'long']),
  order: z.enum(['newest', 'most-played', 'longest-ago', 'shuffled']),
  limit: z.number().int().min(10).max(200),
});

const sharing = z.object({
  role: z.enum(['owner', 'editor', 'listener']),
  /** Null until the server has said. A listener's own new playlist starts that way. */
  owner: person.nullable(),
  /** Anyone with the link can listen. */
  open: z.boolean(),
  /** Only the owner is ever told the key. */
  key: inviteKey.nullable(),
  editors: z.array(person),
});
export type Sharing = z.infer<typeof sharing>;
export const UNSHARED: Sharing = {
  role: 'owner',
  owner: null,
  open: false,
  key: null,
  editors: [],
};

const snapshot = z.object({
  saved: z.array(z.object({ kind, ref, at: when })).max(20000),
  playlists: z
    .array(
      z.object({
        id,
        title,
        description,
        createdAt: when,
        updatedAt: when,
        items: z
          .array(newItem.extend({ at: when, by: id.nullable().default(null) }))
          .max(PLAYLIST_LIMIT),
        /** Set for a smart playlist, whose items are always empty. */
        rules: smartRules.nullable().default(null),
        sharing: sharing.default(UNSHARED),
      }),
    )
    .max(1000),
  /** Most recent first, each piece of music once, with how often it was heard. */
  recent: z
    .array(z.object({ ref, at: when, times: z.number().int().min(1).default(1) }))
    .max(RECENT_LIMIT),
  taste: z.object({ genres: slugs, moods: slugs, onboardedAt: when.nullable() }),
});

/** Every way the library can change. The browser and the server both read this. */
export const libraryChange = z.discriminatedUnion('type', [
  z.object({ type: z.literal('save'), kind, ref }),
  z.object({ type: z.literal('unsave'), kind, ref }),
  z.object({
    type: z.literal('playlist.create'),
    id,
    title,
    description: description.default(''),
    items: z.array(newItem).max(PLAYLIST_LIMIT).default([]),
    rules: smartRules.optional(),
  }),
  z.object({
    type: z.literal('playlist.edit'),
    id,
    title,
    description,
    rules: smartRules.optional(),
  }),
  z.object({ type: z.literal('playlist.delete'), id }),
  z.object({
    type: z.literal('playlist.add'),
    id,
    items: z.array(newItem).min(1).max(PLAYLIST_LIMIT),
  }),
  z.object({
    type: z.literal('playlist.remove'),
    id,
    itemIds: z.array(id).min(1).max(PLAYLIST_LIMIT),
  }),
  z.object({ type: z.literal('playlist.move'), id, itemId: id, position }),
  /** Turns the listening link on or off. */
  z.object({ type: z.literal('playlist.open'), id, open: z.boolean() }),
  /** Sets the invite key, replaces it, or takes it away. */
  z.object({ type: z.literal('playlist.invite'), id, key: inviteKey.nullable() }),
  /** Lets one editor go. If invites are on they move to `key`, so the old link stops working. */
  z.object({ type: z.literal('playlist.dismiss'), id, personId: id, key: inviteKey }),
  z.object({ type: z.literal('playlist.join'), id, key: inviteKey }),
  z.object({ type: z.literal('playlist.leave'), id }),
  z.object({ type: z.literal('listened'), ref, seconds: z.number().int().min(1).max(86400) }),
  z.object({ type: z.literal('history.clear') }),
  z.object({ type: z.literal('taste'), genres: slugs, moods: slugs }),
  z.object({ type: z.literal('import'), snapshot }),
]);

export const librarySnapshot = snapshot;
export const playlistSchema = snapshot.shape.playlists.element;
export type Snapshot = z.infer<typeof snapshot>;
export type LibraryChange = z.infer<typeof libraryChange>;
export type SavedKind = z.infer<typeof kind>;
export type Playlist = Snapshot['playlists'][number];
export type SmartRules = z.infer<typeof smartRules>;

export const EMPTY_LIBRARY: Snapshot = {
  saved: [],
  playlists: [],
  recent: [],
  taste: { genres: [], moods: [], onboardedAt: null },
};
