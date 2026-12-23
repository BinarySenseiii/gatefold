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

const kind = z.enum(['track', 'album', 'artist']);
const newItem = z.object({ id, ref, position });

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
        items: z.array(newItem.extend({ at: when })).max(PLAYLIST_LIMIT),
      }),
    )
    .max(1000),
  /** Most recent first, each piece of music once. */
  recent: z.array(z.object({ ref, at: when })).max(200),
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
  }),
  z.object({ type: z.literal('playlist.edit'), id, title, description }),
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
  z.object({ type: z.literal('listened'), ref, seconds: z.number().int().min(1).max(86400) }),
  z.object({ type: z.literal('history.clear') }),
  z.object({ type: z.literal('taste'), genres: slugs, moods: slugs }),
  z.object({ type: z.literal('import'), snapshot }),
]);

export const librarySnapshot = snapshot;
export type Snapshot = z.infer<typeof snapshot>;
export type LibraryChange = z.infer<typeof libraryChange>;
export type SavedKind = z.infer<typeof kind>;
export type Playlist = Snapshot['playlists'][number];

export const EMPTY_LIBRARY: Snapshot = {
  saved: [],
  playlists: [],
  recent: [],
  taste: { genres: [], moods: [], onboardedAt: null },
};
