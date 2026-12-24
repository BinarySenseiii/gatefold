import { z } from 'zod';
import { isRef, type Ref } from '@/modules/catalog';
import { heardSchema, placeSchema, playSchema } from '@/modules/listening';
import { isPosition } from './position';

const ref = z.custom<Ref>(isRef, 'Not a music reference');
const id = z.uuid();
const when = z.iso.datetime();
const position = z.string().max(200).refine(isPosition);
const title = z.string().trim().min(1, 'Give it a name').max(100);
const description = z.string().trim().max(500);
const slugs = z.array(z.string().max(40)).max(40);

export const PLAYLIST_LIMIT = 1000;
export const EDITOR_LIMIT = 50;

const kind = z.enum(['track', 'album', 'artist']);
const newItem = z.object({ id, ref, position });
const person = z.object({ id, name: z.string() });
export type Person = z.infer<typeof person>;
const inviteKey = z.string().regex(/^[\w-]{32}$/);

export const smartRules = z.object({
  from: z.enum(['liked', 'played', 'either']),
  heard: z.enum(['any', 'week', 'month', 'not-month', 'not-quarter', 'never']),
  times: z.number().int().min(0).max(100),
  genre: z.string().max(40).nullable(),
  length: z.enum(['any', 'short', 'long']),
  order: z.enum(['newest', 'most-played', 'longest-ago', 'shuffled']),
  limit: z.number().int().min(10).max(200),
});

const sharing = z.object({
  role: z.enum(['owner', 'editor', 'listener']),
  owner: person.nullable(),
  open: z.boolean(),
  key: inviteKey.nullable(),
  editors: z.array(person.extend({ at: when.optional() })),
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
  saved: z.array(z.object({ kind, ref, at: when })),
  playlists: z.array(
    z.object({
      id,
      title,
      description,
      createdAt: when,
      updatedAt: when,
      items: z.array(newItem.extend({ at: when, by: id.nullable().default(null) })),
      rules: smartRules.nullable().default(null),
      sharing: sharing.default(UNSHARED),
    }),
  ),
  recent: z.array(heardSchema),
  places: z.array(placeSchema).default([]),
  seenAt: when.nullable().default(null),
  taste: z.object({ genres: slugs, moods: slugs, onboardedAt: when.nullable() }),
});

const importable = snapshot.refine(
  ({ saved, playlists, recent, places }) =>
    saved.length <= 20_000 &&
    playlists.length <= 1000 &&
    recent.length <= 1000 &&
    places.length <= 1000 &&
    playlists.every(({ items }) => items.length <= PLAYLIST_LIMIT),
  'That is too much to bring in at once.',
);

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
  z.object({
    type: z.literal('playlist.move'),
    id,
    moves: z
      .array(z.object({ itemId: id, position }))
      .min(1)
      .max(PLAYLIST_LIMIT),
  }),
  z.object({ type: z.literal('playlist.open'), id, open: z.boolean() }),
  z.object({ type: z.literal('playlist.invite'), id, key: inviteKey.nullable() }),
  z.object({ type: z.literal('playlist.dismiss'), id, personId: id, key: inviteKey }),
  z.object({ type: z.literal('playlist.join'), id, key: inviteKey }),
  z.object({ type: z.literal('playlist.leave'), id }),
  z.object({ type: z.literal('listened'), play: playSchema }),
  z.object({ type: z.literal('reached'), place: placeSchema }),
  z.object({ type: z.literal('seen'), at: when }),
  z.object({ type: z.literal('history.clear') }),
  z.object({ type: z.literal('taste'), genres: slugs, moods: slugs }),
  z.object({ type: z.literal('import'), snapshot: importable }),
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
  places: [],
  seenAt: null,
  taste: { genres: [], moods: [], onboardedAt: null },
};

export const REFUSALS = {
  full: `A playlist holds up to ${PLAYLIST_LIMIT.toLocaleString('en')} tracks.`,
  notYours: 'That playlist is not yours to change.',
  notEditable: 'You cannot change that playlist.',
  notShareable: 'That playlist cannot be shared.',
  badInvite: 'That invite no longer works.',
  crowded: `Up to ${EDITOR_LIMIT} people can edit a playlist.`,
  needsOthers: 'Sharing needs a database, and this copy of Gatefold has not connected one yet.',
} as const;
